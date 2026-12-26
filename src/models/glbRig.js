import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { toon } from './rig.js';
import { fetchBuffer } from './netLoad.js';
import { MATERIAL_TEXTURES } from './textures.js';
import { ORDO_METAL, applyOrdoMetal } from './metalShader.js';

// Rig a partir de um .glb feito no Blender (tools/blender/char_*.py).
// O esqueleto usa os MESMOS nomes de junta do rig procedural, então o Animator
// e todo o combate funcionam igual. A diferença é que aqui as juntas são ossos
// com orientação própria: aplicamos a rotação "no espaço do mundo de repouso",
//   local = inverso(repouso do pai) × rotação da pose × repouso do osso
// para que as mesmas poses sirvam para os dois tipos de rig.

// Os .glb saem comprimidos com meshopt (tools/optimize-glb.mjs): o decodificador descompacta no carregamento.
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();

// PELE: a luz colorida do cenário (o roxo das Ruínas) deixava as peles morenas rosadas. Na pele, a luz muda o
// BRILHO mas quase não muda o TOM: o resultado é puxado para a cor da própria pele com a mesma luminância (70%).
// O brilho do dano (emissive) é somado depois, sem ser tingido.
const SKIN_KEEP = 0.7;
const SKIN_CODE = `{
  vec3 litK = outgoingLight - totalEmissiveRadiance;
  float lumO = dot(litK, vec3(0.299, 0.587, 0.114));
  float lumA = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 1e-4);
  vec3 skinC = mix(litK, diffuseColor.rgb * (lumO / lumA), ${SKIN_KEEP.toFixed(2)});
  // LUZIDIO (pve/luzidio.js): a pele perde a cor e fica cinza-esverdeada, com a luz e o desenho do rosto no lugar
  outgoingLight = mix(skinC, vec3(0.92, 1.03, 0.90) * lumO * 0.62, uLuzidio) + totalEmissiveRadiance;
}
`;
function keepSkinHue(m) {
  m.userData.luzidio = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLuzidio = m.userData.luzidio;
    sh.fragmentShader = 'uniform float uLuzidio;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', SKIN_CODE + '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'skinKeep';
}
// cópia de um material que NÃO perde o tratamento da pele: Material.clone() não leva o onBeforeCompile, e o rosto e os braços trocados numa
// forma (Olhos Abertos do Dante, Carina dourada, Tuatha…) saíam alaranjados
export function cloneMat(src) {
  const m = src.clone();
  if (src.customProgramCacheKey() === 'skinKeep') keepSkinHue(m);
  return m;
}

// baixa pela fila com tempo limite e progresso (models/netLoad.js) e monta o .glb
export function loadGLB(url, opts) {
  if (!cache.has(url)) {
    const dir = url.slice(0, url.lastIndexOf('/') + 1);
    const p = fetchBuffer(url, opts).then((buf) => new Promise((resolve, reject) => loader.parse(buf, dir, resolve, reject)));
    // falhou: sai do cache para a próxima tentativa baixar de novo
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return cache.get(url);
}

// tenta de novo (servidor ocupado, rede instável, download parado): só desiste depois de RETRIES vezes
const RETRIES = 4;
export const forgetGLB = (url) => { for (const k of [...cache.keys()]) if (k.split('?')[0] === url) cache.delete(k); };
export async function loadGLBRetry(url, opts) {
  let last;
  for (let i = 0; i < RETRIES; i++) {
    try {
      return await loadGLB(i ? `${url}?r=${i}` : url, opts);
    } catch (e) {
      last = e;
      console.warn(`Download falhou (tentativa ${i + 1} de ${RETRIES}):`, url, e && e.message);
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw last;
}

const JOINT_ORDER = { sL: 'YXZ', eL: 'YXZ', sR: 'YXZ', eR: 'YXZ' };
const POSE_JOINTS = ['hip', 'sp', 'hd', 'sL', 'eL', 'sR', 'eR', 'lL', 'kL', 'lR', 'kR'];
const BONE_OF = { hip: 'hips' };

// Contorno estilo HQ que acompanha a deformação do esqueleto
function outlineMaterial(thickness) {
  const m = new THREE.MeshBasicMaterial({ color: 0x0a0a0c, side: THREE.BackSide });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <skinning_vertex>',
      `#include <skinning_vertex>
      #ifdef USE_SKINNING
        transformed += normalize( objectNormal ) * ${thickness.toFixed(4)};
      #endif`,
    );
  };
  m.customProgramCacheKey = () => `contornoPele${thickness.toFixed(4)}`; // sem isto, a espessura do primeiro lutador valia para todos
  return m;
}

// texturas pintadas em canvas: UMA por material, compartilhada por todas as cópias do personagem (lutadores, palco da
// seleção, retratos, clones). Antes cada cópia pintava as suas de novo — custava CPU na hora de montar o modelo e as
// texturas nunca eram liberadas (~40 a mais por luta: o celular ficava sem memória e travava)
const PAINTED = new Map();
function paintedTexture(key) {
  if (!MATERIAL_TEXTURES[key]) return null;
  if (!PAINTED.has(key)) PAINTED.set(key, MATERIAL_TEXTURES[key]());
  return PAINTED.get(key);
}

// libera a TEXTURA DE OSSOS de cada esqueleto (Skeleton.boneTexture): cada cópia de um modelo com esqueleto cria a sua e
// ela não sai com a geometria nem com o material — sem isto ficavam ~30 texturas na GPU a cada luta (o celular travava)
export function disposeSkeletons(root) {
  const done = new Set();
  root.traverse((o) => {
    if (!o.isSkinnedMesh || !o.skeleton || done.has(o.skeleton)) return;
    done.add(o.skeleton);
    o.skeleton.dispose();
  });
}

// libera um modelo de CÓPIA (Devorados menores, Embaralhar, hologramas, plateia): os materiais foram clonados para
// ela (todos são descartados) e as peças procedurais (arma, acessórios) nascem a cada buildModel — só a geometria do
// .glb (sharedGeometry) fica. Antes as cópias só soltavam os materiais e cada uma deixava ~20 geometrias na placa de
// vídeo; no Outro Lado a memória crescia sala após sala até o jogo travar no meio da partida (2026-11-07)
export function disposeClonedRig(root) {
  disposeSkeletons(root);
  root.traverse((o) => {
    if (o.geometry && !o.userData.sharedGeometry) o.geometry.dispose();
    if (!o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
  });
}

// troca a textura pintada de um material SÓ nesta cópia do modelo (cada cópia tem os seus materiais; a textura segue
// compartilhada). Uso: o Fernando na pose de vitória com os olhos AMARELOS quando quem fala é o Luciano (o mesmo corpo).
export function swapPaintedTexture(root, fromKey, toKey) {
  const tex = paintedTexture(toKey);
  const map = tex && !tex.isTexture ? tex.map : tex;
  if (!map) return false;
  map.flipY = false;
  map.needsUpdate = true;
  let done = false;
  root.traverse((o) => {
    if (!o.isMesh || !o.material || o.material.name.replace(/^MAT_[A-Z]+_/, '') !== fromKey) return;
    o.material.map = map;
    o.material.needsUpdate = true;
    done = true;
  });
  return done;
}

export function disposeRigResources(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse((o) => {
    if (o.geometry && !o.userData.sharedGeometry) geometries.add(o.geometry);
    if (!o.material) return;
    for (const material of Array.isArray(o.material) ? o.material : [o.material]) {
      materials.add(material);
      if (material.map && !material.userData.sharedMap) textures.add(material.map);
    }
  });
  disposeSkeletons(root);
  for (const geometry of geometries) geometry.dispose();
  for (const texture of textures) texture.dispose();
  for (const material of materials) material.dispose();
}

export function rigFromGLB(gltf, { scale = 1, outline = 0.012 } = {}) {
  const body = SkeletonUtils.clone(gltf.scene);
  const root = new THREE.Group();
  root.add(body);
  body.scale.setScalar(scale);
  root.updateMatrixWorld(true);

  const joints = {};
  for (const name of ['hips', 'sp', 'hd', 'sL', 'eL', 'sR', 'eR', 'lL', 'kL', 'lR', 'kR']) {
    const b = body.getObjectByName(name);
    if (!b) throw new Error(`Osso ausente no .glb: ${name}`);
    joints[name] = b;
  }
  joints.hip = joints.hips;
  // V4 etapa 12: ossos extras (root, chest, neck, handL/R, footL/R). Ainda não recebem pose (seguem o pai);
  // servem de ponto de encaixe — armas presas no osso da MÃO, mochila/capa no PEITO. .glb antigos funcionam sem eles.
  const extra = {};
  body.traverse((o) => { if (o.isBone && ['root', 'chest', 'neck', 'handL', 'handR', 'footL', 'footR'].includes(o.name)) extra[o.name] = o; });

  // dados de repouso
  const rest = {};
  for (const [name, b] of Object.entries(joints)) {
    const wq = b.getWorldQuaternion(new THREE.Quaternion());
    const pq = b.parent.getWorldQuaternion(new THREE.Quaternion());
    rest[name] = { A: pq.clone().invert(), B: wq, pos: b.position.clone() };
  }
  // ossos extras: repouso (para o pescoço e os pés automáticos)
  const extraRest = {};
  for (const [name, b] of Object.entries(extra)) {
    extraRest[name] = { A: b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(), B: b.getWorldQuaternion(new THREE.Quaternion()), local: b.quaternion.clone() };
  }
  const rootRestQ = root.getWorldQuaternion(new THREE.Quaternion());
  // altura do tornozelo em repouso (pé apoiado no chão)
  const ankleRestY = extra.footL ? extra.footL.getWorldPosition(new THREE.Vector3()).y - root.getWorldPosition(new THREE.Vector3()).y : 0;
  const hipsParentQ = joints.hips.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  const hipsParentScale = joints.hips.parent.getWorldScale(new THREE.Vector3());
  const upLocal = new THREE.Vector3(0, 1, 0).applyQuaternion(hipsParentQ).divide(hipsParentScale);

  // materiais → toon (mantendo cor/textura) + texturas pintadas pelo nome
  const mats = new Set();
  const convert = new Map();
  const meshes = [];
  body.traverse((o) => {
    if (!o.isMesh) return;
    meshes.push(o);
    o.castShadow = true;
    o.frustumCulled = false;
    const src = o.material;
    if (!convert.has(src)) {
      // nomes vêm como MAT_<CATEGORIA>_<nome> (V4); a textura é procurada pelo nome curto
      const key = src.name.replace(/^MAT_[A-Z]+_/, '');
      let tex = paintedTexture(key);
      let emissiveMap = null;
      let texEmissive = null;
      if (tex && !tex.isTexture) {
        emissiveMap = tex.emissiveMap || null;
        texEmissive = tex.emissive ?? null;
        tex = tex.map;
      }
      // o glTF usa UV com origem no topo: texturas de canvas não podem ser invertidas
      for (const t of [tex, emissiveMap]) {
        if (t && t.flipY) { t.flipY = false; t.needsUpdate = true; } // só na 1ª vez: antes cada cópia mandava as texturas de novo para a placa
      }
      const emissive = src.emissive && (src.emissive.r + src.emissive.g + src.emissive.b) > 0.01;
      const m = toon(tex ? 0xffffff : src.color, {
        map: tex || src.map || null,
        emissive: emissive ? src.emissive : new THREE.Color(texEmissive ?? 0),
        emissiveIntensity: emissive ? (src.emissiveIntensity || 1) * 1.5 : emissiveMap ? 1 : 0,
        emissiveMap,
        transparent: src.transparent,
        opacity: src.opacity,
        side: src.side,
      });
      m.name = src.name;
      if (/^MAT_SKIN_|arm_(caito|eloy|mosto)/.test(src.name)) keepSkinHue(m); // (o braço pintado desses três é pele, com nome de pano)
      if (ORDO_METAL.test(key)) applyOrdoMetal(m, { dark: key.endsWith('_dark') });
      if (emissive) m.userData.glow = true;
      if (emissiveMap) m.userData.baseEmissive = { color: new THREE.Color(texEmissive), intensity: 1 };
      convert.set(src, m);
    }
    o.material = convert.get(src);
    // cor por vértice (COLOR_0): o corpo esculpido do Deus da Morte (Lodo, cristas dos tendões e a espiral vermelha)
    if (o.geometry.attributes.color && !o.material.vertexColors) { o.material.vertexColors = true; o.material.needsUpdate = true; }
    // a geometria e as texturas vêm do .glb carregado UMA vez e são as mesmas em todas as cópias do personagem
    // (lutadores, palco da seleção, retratos): quem descarta uma cena não pode liberá-las (ver World.dispose)
    o.userData.sharedGeometry = true;
    o.material.userData.sharedMap = true;
    if (!o.material.userData.glow) mats.add(o.material);
  });
  // contornos
  const oMat = outlineMaterial(outline);
  for (const o of meshes) {
    // peças finas (material com 'fine_' no nome: grampos, mechas da franja) ficam sem contorno — o traço preto as engolia
    if (!o.isSkinnedMesh || o.material.userData.glow || /fine_/.test(o.material.name)) continue;
    const ol = new THREE.SkinnedMesh(o.geometry, oMat);
    ol.bind(o.skeleton, o.bindMatrix);
    ol.frustumCulled = false;
    ol.userData.isOutline = true;
    ol.userData.source = o; // o contorno de uma peça escondida (prop) continua escondido (Fighter.setOpacity)
    ol.userData.sharedGeometry = true;
    ol.raycast = () => {};
    o.parent.add(ol);
    o.userData.outlineMesh = ol;
  }

  // props vindos do Blender (objetos com nome prop_*). Um objeto com vários
  // materiais vira um grupo com várias malhas: registra só o objeto de cima,
  // para esconder/mostrar a peça inteira de uma vez.
  const props = {};
  body.traverse((o) => {
    if (!o.name.startsWith('prop_')) return;
    if (o.parent && o.parent.name.startsWith('prop_')) return;
    props[o.name.slice(5).replace(/_\d+$/, '')] = o;
  });

  // sockets alinhados ao mundo em repouso (mesma convenção do rig procedural)
  const wp = (name) => joints[name].getWorldPosition(new THREE.Vector3());
  const makeSocket = (bone, worldPos) => {
    const s = new THREE.Object3D();
    bone.add(s);
    s.position.copy(bone.worldToLocal(worldPos.clone()));
    s.quaternion.copy(bone.getWorldQuaternion(new THREE.Quaternion()).invert());
    s.scale.setScalar(1 / bone.getWorldScale(new THREE.Vector3()).x);
    return s;
  };
  const H = (wp('hd').y - wp('hips').y) / 0.73; // altura relativa ao padrão
  const sockets = {
    handR: makeSocket(extra.handR || joints.eR, wp('eR').add(new THREE.Vector3(0, -0.3 * H, 0))),
    handL: makeSocket(extra.handL || joints.eL, wp('eL').add(new THREE.Vector3(0, -0.3 * H, 0))),
    back: makeSocket(extra.chest || joints.sp, wp('sp').add(new THREE.Vector3(0, 0.35 * H, -0.13 * H))),
    chest: makeSocket(extra.chest || joints.sp, wp('sp').add(new THREE.Vector3(0, 0.35 * H, 0.1 * H))),
    mouth: makeSocket(joints.hd, wp('hd').add(new THREE.Vector3(0, 0.09 * H, 0.15 * H))),
    hip: makeSocket(joints.hips, wp('hips').add(new THREE.Vector3(0.18 * H, 0.02 * H, 0))),
    head: makeSocket(joints.hd, wp('hd')),
  };

  const qE = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const qN = new THREE.Quaternion();
  const qI = new THREE.Quaternion();
  const qT = new THREE.Quaternion();
  const qP = new THREE.Quaternion();
  const vF = new THREE.Vector3();
  const vR = new THREE.Vector3();
  const vU = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const H0 = H; // altura relativa do personagem
  const hipsRestInv = rest.hips.B.clone().invert();
  const NECK_SHARE = 0.4; // parte da rotação da cabeça que vai para o pescoço
  const FOOT_MAX = Math.PI / 4; // o pé "assenta" no chão até 45°
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // V4: movimento secundário automático dos ossos extras —
  //  pescoço: divide a rotação da cabeça (a cabeça não gira "solta" sobre o pescoço);
  //  tornozelos: com o pé perto do chão e o corpo em pé, o pé fica plano no chão em vez de inclinar com a canela.
  function secondary(p) {
    if (extra.neck) {
      const r = rest.hd;
      const n = extraRest.neck;
      eul.set(p.hd[0], p.hd[1], p.hd[2], 'XYZ');
      qE.setFromEuler(eul);
      qN.copy(qI.identity()).slerp(qE, NECK_SHARE);
      extra.neck.quaternion.copy(n.A).multiply(qN).multiply(n.B);
      qT.copy(qN).invert().multiply(qE); // o resto fica na cabeça
      joints.hd.quaternion.copy(r.A).multiply(qT).multiply(r.B);
    }
    if (!extra.footL && !extra.footR) return;
    root.updateMatrixWorld(true);
    const rootQ = root.getWorldQuaternion(qP);
    const baseY = root.getWorldPosition(vR).y;
    // contato com o chão: se a pose afunda um pé no piso, o quadril sobe o necessário (só no chão e em pé)
    if (rig.groundLock && extra.footL && extra.footR) {
      const low = Math.min(extra.footL.getWorldPosition(vF).y, extra.footR.getWorldPosition(vU).y) - baseY;
      const sink = (ankleRestY - low) / root.scale.y;
      if (sink > 0.002) {
        joints.hips.position.addScaledVector(upLocal, sink);
        root.updateMatrixWorld(true);
      }
    }
    // corpo em pé? (o "para cima" do quadril perto do vertical)
    // rotação atual do quadril em relação ao repouso, no espaço do personagem
    qT.copy(rootQ).invert().multiply(joints.hips.getWorldQuaternion(qN)).multiply(hipsRestInv);
    const upright = sstep(0.75, 0.95, vU.copy(UP).applyQuaternion(qT).y);
    for (const s of ['footL', 'footR']) {
      const b = extra[s];
      if (!b) continue;
      const e = extraRest[s];
      b.quaternion.copy(e.local);
      const rel = (b.getWorldPosition(vF).y - baseY) / H0;
      const w = upright * sstep(0.3, 0.08, rel);
      if (w <= 0.001) continue;
      // orientação de repouso do pé, só girada com o personagem
      qT.copy(rootQ).multiply(qN.copy(rootRestQ).invert()).multiply(e.B);
      const parentQ = b.parent.getWorldQuaternion(new THREE.Quaternion());
      qT.premultiply(parentQ.invert()); // → local
      const ang = e.local.angleTo(qT);
      const k = ang > FOOT_MAX ? FOOT_MAX / ang : 1;
      b.quaternion.copy(e.local).slerp(qT, w * k);
    }
  }
  const rig = {
    root, body, joints, sockets, props, bones: extra,
    rest, // repouso dos ossos (o ragdoll do nocaute acha o eixo do joelho/cotovelo: physics/ragdoll.js)
    autoSecondary: true, // pescoço/tornozelos automáticos (false = ossos extras parados)
    groundLock: false, // o Fighter liga quando está no chão: pés não afundam no piso
    hipHeight: rest.hips.pos.y,
    skinned: true,
    // prende um objeto numa junta com a orientação de repouso do mundo
    attach(jointName, obj) {
      const s = makeSocket(joints[jointName], wp(jointName));
      s.add(obj);
      return s;
    },
    showProp(name, v) {
      // 'a+b' mostra/esconde as duas peças (o Cristino guarda a peixeira E tira a espingarda das costas para atirar)
      if (name.includes('+')) { for (const n of name.split('+')) rig.showProp(n, v); return; }
      const p = props[name];
      if (!p) return;
      p.visible = v;
      p.traverse((o) => { if (o.userData.outlineMesh) o.userData.outlineMesh.visible = v; });
    },
    applyPose(p) {
      joints.hips.position.copy(rest.hips.pos).addScaledVector(upLocal, p.h);
      for (const j of POSE_JOINTS) {
        const bone = joints[BONE_OF[j] || j];
        const r = rest[BONE_OF[j] || j];
        const v = p[j];
        eul.set(v[0], v[1], v[2], JOINT_ORDER[j] || 'XYZ');
        qE.setFromEuler(eul);
        bone.quaternion.copy(r.A).multiply(qE).multiply(r.B);
      }
      if (rig.autoSecondary) secondary(p);
      else for (const [n, b] of Object.entries(extra)) b.quaternion.copy(extraRest[n].local);
    },
    finish() {
      rig._mats = [...mats];
      // materiais adicionados por props em código também recebem o "flash" de dano
      root.traverse((m) => { if (m.isMesh && m.material && m.material.isMeshToonMaterial && !m.material.userData.glow) mats.add(m.material); });
      rig._mats = [...mats];
      return rig;
    },
    // a pele cinza de quem leva o Símbolo (k 0..1); as criaturas, que não têm material de pele, escurecem por inteiro
    setLuzidio(k) {
      const skins = (rig._mats || []).filter((m) => m.userData.luzidio);
      for (const m of skins) m.userData.luzidio.value = k;
      if (skins.length) return;
      for (const m of rig._mats || []) {
        if (!m.color) continue;
        if (!m.userData.baseColor) m.userData.baseColor = m.color.clone();
        m.color.copy(m.userData.baseColor).lerp(new THREE.Color(0x8f988c), k * 0.7);
      }
    },
    setTint(color, amount) {
      for (const m of rig._mats || []) {
        if (m.userData.keepEmissive) continue;
        // materiais com brilho próprio (sigilos) voltam ao brilho base sem tinta
        if (m.userData.baseEmissive && amount <= 0) {
          m.emissive.copy(m.userData.baseEmissive.color);
          m.emissiveIntensity = m.userData.baseEmissive.intensity;
          continue;
        }
        m.emissive.set(color);
        m.emissiveIntensity = amount;
      }
    },
  };
  return rig;
}

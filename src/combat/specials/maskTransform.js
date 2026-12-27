import * as THREE from 'three';
import { Timeline, forwardFromYaw, yawTo } from '../../core/util.js';
import { faceClose, orbit, lowAngle, socketClose } from '../../camera/shots.js';
import { transform } from '../forms.js';
import { hostMask } from '../../models/weapons.js';
import { MATERIAL_TEXTURES } from '../../models/textures.js';
import { sigilMap } from '../../fx/vigiliaFx.js';
import { buildLupi } from '../../models/lupi.js';

// PÔR A MÁSCARA (transformação). Para os Mascarados a máscara é o momento em que a Intenção de Assassino desperta —
// só acontece aqui, na Transformação (Barra cheia + vida baixa, segurando △), nunca como habilidade comum:
// Labirinto → ??? (capacete) · Aguiar → Mutilador Noturno.
// A Erin (Ordo Realitas, NÃO é Mascarada) usa a mesma cena para pôr a máscara de gás e virar Em Nome do Caos.
//
// As cenas seguem as referências visuais de animação dos Mascarados (análise em
// Referencias visuais/ANALISE.md): quando a máscara encaixa, a cena fica VERMELHA (luz vermelha forte, clarão) e o
// assassino fica com uma AURA vermelha em volta até o fim do round.
//   sp.scene  'helmet' (Labirinto: segura o capacete no peito, ergue acima da cabeça e encaixa; o Dalmo usa a mesma
//             cena com o escafandro, troca a roupa e termina agachado de braços abertos — sp.swap / sp.finalAnim)
//             'mutilador' (Aguiar: close no olho, agacha com o machado esticado e leva a máscara ao rosto)
//             'gasmask' (Erin, que NÃO é Mascarada: ajoelha rindo com a mão no rosto, ergue-se levando a máscara de gás
//             ao rosto; verde no lugar do vermelho — referências do usuário)
//             'hood' (Jae → X: puxa o capuz, sorri e o rosto some com o X; sp.swap troca as peças do capuz)
//             'hate' (Juan → Ódio do Diabo: corta o braço, o sangue vira garras, puxa o capuz e o olho acende)
//             'eyes' (Dante → Olhos Abertos: de olhos fechados, o Lodo sobe do chão, ele ABRE OS OLHOS — pretos, as
//             faixas e as orelhas pontudas)
//             'leone' (Carina → Todos os Leone: concentra, a mecha e os olhos acendem dourados)
//             'watch' (Arnaldo → O Anfitrião: tira o relógio de bolso, abre a tampa, a Relíquia de Energia brilha lá
//             dentro e ele ergue o relógio; a Energia toma o corpo em roxo, rosa e azul)
//             'beast' (Raziel → O Verdadeiro Raziel: dobra-se com as garras no peito, joga a cabeça para trás e a LÍNGUA
//             desenrola da boca; agarra a gola e RASGA as vestes — sp.swap mostra o corpo descarnado — e urra)
//             omitido: concentra e o acessório aparece
//   sp.prop   acessório do modelo base que entra no rosto (helmetOn / maskOn)
//   sp.anim   animação da cena padrão (padrão 'concentrate')
//   sp.formBanner  letreiro ao virar a forma
//   sp.tint   cor da cena e da aura quando a máscara encaixa (padrão vermelho; Erin: verde)
const RED = 0xff1a1a;

// leva o acessório (que mora no osso da cabeça) para outro ponto do mundo sem tirá-lo do lugar: a cada quadro a peça
// fica no ponto de descanso + `offset` (em coordenadas do mundo); offset zero = encaixada no rosto
function carryProp(prop) {
  if (!prop) return null;
  const parts = prop.parts || [prop];
  // malha presa ao esqueleto (ex.: a máscara do Aguiar) não sai do rosto: ela só aparece quando a mão chega lá
  if (parts.some((m) => m.isSkinnedMesh)) return null;
  const rest = parts.map((m) => m.position.clone());
  const tmp = new THREE.Vector3();
  return {
    set(offset) {
      parts.forEach((m, i) => {
        const parent = m.parent;
        if (!parent) return;
        parent.updateWorldMatrix(true, false);
        tmp.copy(rest[i]);
        parent.localToWorld(tmp).add(offset);
        m.position.copy(parent.worldToLocal(tmp));
      });
    },
    reset() { parts.forEach((m, i) => m.position.copy(rest[i])); },
  };
}

// troca a textura do rosto do modelo (ex.: o sorriso da Jae debaixo do capuz); devolve a função que desfaz
const _faceTex = {};
export function swapFace(rig, from, to) {
  if (!MATERIAL_TEXTURES[to]) return () => {};
  if (!_faceTex[to]) {
    const t = MATERIAL_TEXTURES[to]();
    _faceTex[to] = t.isTexture ? t : t.map;
    _faceTex[to].flipY = false;
    _faceTex[to].needsUpdate = true;
  }
  const changed = [];
  rig.root.traverse((o) => {
    if (!o.isMesh || !o.material || o.userData.isOutline || !o.material.name || !o.material.name.endsWith('_' + from)) return;
    if (changed.some((c) => c.m === o.material)) return;
    changed.push({ m: o.material, map: o.material.map });
    o.material.map = _faceTex[to];
    o.material.needsUpdate = true;
  });
  return () => changed.forEach((c) => { c.m.map = c.map; c.m.needsUpdate = true; });
}

// a LÍNGUA da fera (cena 'beast'): um tubo afinando até a ponta, preso na boca, que desenrola para fora e cai pelo
// queixo; grow(k) revela de 0 a 1 do comprimento. Some quando o modelo da forma (que tem a língua dele) entra.
function beastTongue(len) {
  const pts = [[0, 0, 0], [0, -0.03, 0.09], [0.01, -0.12, 0.16], [-0.01, -0.26, 0.19], [0.015, -0.4, 0.15], [0, -0.5, 0.1]]
    .map(([x, y, z]) => new THREE.Vector3(x * len, y * len, z * len));
  const curve = new THREE.CatmullRomCurve3(pts);
  const TS = 40, RS = 10;
  const geo = new THREE.TubeGeometry(curve, TS, 0.065 * len, RS, false);
  // afina até a ponta (achata um pouco: a língua é larga e fina)
  const pos = geo.attributes.position;
  const c = new THREE.Vector3();
  for (let i = 0; i <= TS; i++) {
    curve.getPointAt(i / TS, c);
    const t = i / TS;
    const r = 1 - 0.85 * t * t;
    for (let j = 0; j <= RS; j++) {
      const n = i * (RS + 1) + j;
      pos.setXYZ(n, c.x + (pos.getX(n) - c.x) * r * 1.35, c.y + (pos.getY(n) - c.y) * r * 0.7, c.z + (pos.getZ(n) - c.z) * r * 0.7);
    }
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0x9a2030, roughness: 0.3, metalness: 0.05, emissive: 0x2a0008 });
  const mesh = new THREE.Mesh(geo, mat);
  const per = RS * 6;
  geo.setDrawRange(0, 0);
  return {
    mesh,
    tip() { const k = mesh.userData.k || 0; return mesh.localToWorld(curve.getPointAt(Math.max(0.02, k)).clone()); },
    grow(k) { mesh.userData.k = k; geo.setDrawRange(0, Math.round(Math.max(0, Math.min(1, k)) * TS) * per); },
    dispose() { if (mesh.parent) mesh.parent.remove(mesh); geo.dispose(); mat.dispose(); },
  };
}

// AS DUAS MÃOS GIGANTES DO ENIGMA DO MEDO (cena 'outroFinal' — Mia): descem DO CÉU (cânone: o Medo a tira da Realidade
// "de cima"), palma escura voltada para ela e cinco dedos compridos em garra. Eixos locais: +Y = para onde os dedos
// apontam, +Z = o lado da palma, X = a largura da mão (o polegar fica no lado −X·side). v6.1.0: refeita — a antiga
// espalhava os dedos na ESPESSURA da palma, tinha o tamanho de uma mão humana e ficava na altura do peito.
function enigmaHand(side = 1) {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x07050c, roughness: 0.75, metalness: 0.05, emissive: 0x2a1446, emissiveIntensity: 0.9, transparent: true, opacity: 0.96 });
  const rim = new THREE.MeshBasicMaterial({ color: 0x9a7aff, transparent: true, opacity: 0.34, wireframe: true });
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.7, 0.18), dark);
  g.add(palm);
  const palmRim = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.72, 0.2), rim);
  g.add(palmRim);
  // o pulso que some no céu (afina e sobe)
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 1.6, 10), dark);
  wrist.position.y = -1.1;
  g.add(wrist);
  // 4 dedos de três falanges, curvando para o lado da palma (+Z)
  const seg = (r, len) => new THREE.CapsuleGeometry(r, len, 3, 7);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.15;
    const len = [0.3, 0.36, 0.34, 0.26][i];
    let parent = g;
    let y0 = 0.35;
    for (let k = 0; k < 3; k++) {
      const j = new THREE.Group();
      j.position.set(k === 0 ? x : 0, y0, 0);
      j.rotation.x = k === 0 ? 0.25 : 0.42; // a garra se fecha a cada falange
      const ph = new THREE.Mesh(seg(0.05 - k * 0.008, len * (1 - k * 0.18)), dark);
      ph.position.y = (len * (1 - k * 0.18)) / 2 + 0.04;
      j.add(ph);
      parent.add(j);
      parent = j;
      y0 = len * (1 - k * 0.18) + 0.06;
    }
    // a unha/ponta acesa em roxo frio
    const nail = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 6), new THREE.MeshBasicMaterial({ color: 0x8a6aff }));
    nail.position.y = y0;
    parent.add(nail);
  }
  const thumbJ = new THREE.Group();
  thumbJ.position.set(side * -0.32, -0.05, 0.05);
  thumbJ.rotation.set(0.5, 0, side * 0.7);
  const thumb = new THREE.Mesh(seg(0.06, 0.34), dark);
  thumb.position.y = 0.22;
  thumbJ.add(thumb);
  g.add(thumbJ);
  g.userData.mats = [dark, rim];
  return g;
}

export const maskTransform = {
  // chain: a ficha já é uma forma e transforma mesmo assim (o Cathal e o Tadg, fichas do trio do Aed, viram Assombração)
  canStart: (f, sp) => !f.baseForm || !!(sp && sp.chain),
  blockMsg: 'JÁ TRANSFORMADO',
  start(f, sp, world) {
    // sp.randomForms: a transformação sorteia uma versão (Guizo — Distorcer Aparência: ET, bombado, velho...); cada uma
    // traz form / formBanner / swap / tint próprios. Math.random é o sorteio com semente durante a partida em rede.
    if (sp.randomForms && sp.randomForms.length) sp = { ...sp, ...sp.randomForms[Math.floor(Math.random() * sp.randomForms.length)] };
    const tl = new Timeline();
    const col = sp.color ?? f.def.energyColor ?? 0xffffff;
    const scene = sp.scene || null;
    // como o corpo entrou na cena: é assim que ele volta no próximo round (as versões da Vigília já começam de máscara)
    const antes = [sp.prop, ...(sp.swap || []).map(([p]) => p)].filter((p) => p && f.rig.props[p]).map((p) => [p, f.rig.props[p].visible !== false]);
    const devolve = (rig) => antes.forEach(([p, v]) => rig.showProp(p, v));
    const tint = sp.tint ?? RED;
    world.beginCinematic(f, null);
    f.vel.set(0, 0, 0);
    const head = () => f.rig.joints.hd.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.1, 0));
    const fwd = forwardFromYaw(f.yaw, new THREE.Vector3());
    const hy = head().y - f.pos.y; // altura do rosto deste personagem (os planos de câmera usam ela)
    const prop = sp.prop ? f.rig.props[sp.prop] : null;
    const carry = scene ? carryProp(prop) : null;
    const offset = new THREE.Vector3();
    let offsetFrom = null;
    let offsetTo = null;
    let tweenT = 0;
    let tweenDur = 0;
    const moveProp = (to, dur) => { offsetFrom = offset.clone(); offsetTo = to; tweenT = 0; tweenDur = dur; };

    // luz da cena: começa fraca na cor do poder e vira vermelho forte quando a máscara encaixa
    const light = new THREE.PointLight(col, 0, 9, 1.6);
    world.scene.add(light);
    let lightTo = 6;
    let lightColor = new THREE.Color(col);
    const aura = world.fx.emitter({ rate: 30, follow: () => f.chestPos(), particle: { color: col, speed: 1, up: 1, spread: 0.7, life: 0.6, size: 0.22 } });

    const maskOn = (big = true) => {
      if (prop) f.rig.showProp(sp.prop, true);
      // sp.swap: troca de roupa junto (Dalmo → Colosso: some a camisa, aparece o traje); sp.finalAnim: pose depois de
      // encaixar (o Colosso agacha de braços abertos e urra)
      for (const [p, v] of sp.swap || []) if (f.rig.props[p]) f.rig.showProp(p, v);
      if (sp.finalAnim) f.anim.play(sp.finalAnim, { restart: true, duration: 0.5 });
      world.audio.play(sp.sound || 'maskOn');
      world.fx.flash(head(), { color: tint, size: big ? 3 : 2, life: 0.22 });
      world.fx.burst(head(), { count: 50, color: tint, speed: 5, life: 0.7, size: 0.24, gravity: 3 });
      world.screenFlash && world.screenFlash('#' + new THREE.Color(tint).multiplyScalar(0.55).getHexString(), 0.25);
      world.cameraRig.shake(0.35, 0.3);
      lightColor = new THREE.Color(tint);
      lightTo = 14;
    };

    let total;
    let transformAt = null; // cena com epílogo: transforma antes do fim e mostra a forma nova (watch)
    let epilogue = null;
    let lateCleanup = false; // a cena guarda as peças até o fim do epílogo (kerberos)
    let late = [];
    const scrap = []; // peças temporárias da cena (removidas no fim ou se a cena for interrompida)
    if (scene === 'helmet') {
      // 1) segura o capacete sorridente no peito e olha por cima do ombro · 2) clarão · 3) ergue acima da cabeça e
      // encaixa · 4) a aura vermelha toma conta
      f.anim.play('mask_hold', { restart: true, duration: 0.5 });
      if (prop) f.rig.showProp(sp.prop, true);
      offset.copy(fwd).multiplyScalar(0.45).add(new THREE.Vector3(0, -0.55, 0));
      world.cameraRig.playShots([
        faceClose(f, { dur: 1.3, from: 2.9, to: 2.4, side: 0.7, height: hy - 0.3 }),
        lowAngle(f, { dur: 0.9, dist: 3.0, side: -0.6 }),
        faceClose(f, { dur: 1.0, from: 2.2, to: 1.6, side: 0.2, height: hy - 0.05 }),
      ]);
      tl.add(0.3, () => world.specialBanner(f, sp, sp.name));
      tl.add(1.1, () => { world.screenFlash && world.screenFlash('#300000', 0.15); world.fx.distort(f.chestPos(), { color: RED, radius: 1.8, life: 0.25 }); });
      tl.add(1.3, () => {
        f.anim.play('mask_lift', { restart: true, duration: 1.0 });
        moveProp(fwd.clone().multiplyScalar(0.12).add(new THREE.Vector3(0, 0.55, 0)), 0.55);
      });
      tl.add(1.95, () => moveProp(new THREE.Vector3(), 0.3));
      tl.add(2.3, () => maskOn(true));
      total = 3.1;
    } else if (scene === 'mutilador') {
      // 1) close no olho no escuro · 2) agacha baixo com o machado na corda esticado de lado · 3) a mão leva a máscara
      // branca ao rosto · 4) tudo fica vermelho
      f.anim.play('mutilador_mask', { restart: true, duration: 1.6 }); // a mão chega ao rosto junto com a máscara (1,5 s)
      offset.copy(fwd).multiplyScalar(0.4).add(new THREE.Vector3(0, -0.35, 0));
      lightTo = 2;
      world.cameraRig.playShots([
        faceClose(f, { dur: 0.7, from: 1.5, to: 1.25, side: 0.2, height: hy - 0.35, fov: 32 }), // ele já está abaixando
        lowAngle(f, { dur: 1.2, dist: 3.2, side: 1.3 }),
        faceClose(f, { dur: 1.0, from: 2.0, to: 1.5, side: -0.4, height: hy - 0.45 }),
      ]);
      tl.add(0.25, () => world.specialBanner(f, sp, sp.name));
      tl.add(0.75, () => {
        lightTo = 5;
        if (carry) { f.rig.showProp(sp.prop, true); moveProp(new THREE.Vector3(), 0.7); }
      });
      tl.add(1.5, () => maskOn(true));
      total = 2.6;
    } else if (scene === 'gasmask') {
      // 1) ajoelhada, a mão agarrando o rosto, rindo · 2) levanta levando a máscara de gás das mãos ao rosto ·
      // 3) as lentes acendem em verde
      f.anim.play('madness_kneel', { restart: true, duration: 1.2 });
      offset.copy(fwd).multiplyScalar(0.42).add(new THREE.Vector3(0, -0.45, 0));
      lightColor = new THREE.Color(tint);
      lightTo = 4;
      world.cameraRig.playShots([
        faceClose(f, { dur: 1.2, from: 2.0, to: 1.6, side: 0.45, height: hy * 0.62, fov: 40 }),
        faceClose(f, { dur: 1.3, from: 1.6, to: 1.15, side: -0.25, height: hy - 0.05, fov: 36 }),
      ]);
      world.audio.play('fearGaze', { volume: 0.7, pitch: 1.7 }); // a risada
      tl.add(0.3, () => world.specialBanner(f, sp, sp.name));
      tl.add(0.6, () => world.audio.play('fearGaze', { volume: 0.6, pitch: 1.9 }));
      tl.add(1.2, () => {
        f.anim.play('mask_lift', { restart: true, duration: 1.0 });
        if (carry) { f.rig.showProp(sp.prop, true); moveProp(new THREE.Vector3(), 0.6); }
      });
      tl.add(1.85, () => maskOn(true));
      total = 2.6;
    } else if (scene === 'hood') {
      // JAE → X (o gif "jae colocando mascara"): 1) segura o capuz caído pelas bordas, olhando para a câmera · 2) puxa
      // por cima da cabeça — o rosto ainda aparece, sorrindo debaixo do capuz · 3) "Shhh..." · 4) tudo fica vermelho, o
      // rosto some na escuridão e o X acende
      f.anim.play('hood_grab', { restart: true, duration: 0.5 });
      lightTo = 2;
      world.cameraRig.playShots([
        faceClose(f, { dur: 1.0, from: 1.7, to: 1.35, side: 0.15, height: hy - 0.2, fov: 36 }),
        faceClose(f, { dur: 1.1, from: 1.3, to: 0.95, side: -0.12, height: hy - 0.02, fov: 32 }),
        lowAngle(f, { dur: 1.0, dist: 2.9, side: 0.7 }),
      ]);
      tl.add(0.25, () => world.specialBanner(f, sp, sp.name));
      tl.add(0.8, () => {
        f.anim.play('hood_pull', { restart: true, duration: 0.6 });
        world.audio.play('swing', { volume: 0.5, pitch: 0.7 });
      });
      tl.add(1.15, () => {
        for (const [p, v] of sp.swap || []) if (f.rig.props[p]) f.rig.showProp(p, v);
      });
      // o sorriso aparece debaixo do capuz (o rosto ainda está à mostra até o X acender)
      tl.add(1.3, () => {
        if (sp.grin) { const undo = swapFace(f.rig, sp.grin[0], sp.grin[1]); scrap.push(undo); }
      });
      tl.add(1.5, () => world.audio.play('shhh', { volume: 1 }));
      tl.add(2.15, () => maskOn(true));
      total = 3.0;
    } else if (scene === 'unbag') {
      // MOSTO → SEM MÁSCARA (cânone: a Trocação Justa só vem depois de tirar o saco de pão): segura o saco pelas bordas,
      // arranca e joga para o lado — o rosto que o Colosso destruiu aparece, o olho vermelho acende e ele urra
      f.anim.play('hood_grab', { restart: true, duration: 0.5 });
      lightTo = 2;
      world.cameraRig.playShots([
        faceClose(f, { dur: 1.1, from: 1.9, to: 1.5, side: 0.2, height: hy - 0.15, fov: 36 }),
        faceClose(f, { dur: 1.0, from: 1.4, to: 1.0, side: -0.15, height: hy - 0.02, fov: 32 }),
        lowAngle(f, { dur: 1.0, dist: 3.0, side: 0.7 }),
      ]);
      tl.add(0.25, () => world.specialBanner(f, sp, sp.name));
      tl.add(0.9, () => {
        f.anim.play('hood_pull', { restart: true, duration: 0.5 });
        world.audio.play('swing', { volume: 0.6, pitch: 0.6 });
      });
      tl.add(1.2, () => {
        for (const [p, v] of sp.swap || []) if (f.rig.props[p]) f.rig.showProp(p, v);
        // o papel do saco rasgando: lascas pardas voando para o lado
        world.fx.burst(head(), { count: 22, color: 0xb08a58, speed: 3.2, life: 0.8, size: 0.12, gravity: 6 });
        world.audio.play('whip', { volume: 0.5, pitch: 0.6 });
      });
      tl.add(1.45, () => world.fx.flash(head(), { color: 0xff1a10, size: 0.8, life: 0.3 })); // o olho vermelho
      tl.add(2.1, () => maskOn(true));
      total = 3.0;
    } else if (scene === 'rage') {
      // CAÍTO → ÓDIO SUPRIMIDO (cânone: "ao explodir de raiva, assume uma forma demoníaca"; os braços abrem em cortes
      // profundos, o sangue cristaliza no pescoço e nas mãos, ri e berra com a voz duplicada): curva-se segurando a
      // cabeça, os dois braços rasgam de uma vez, o rosto troca (olhos pretos de íris vermelha) e ele urra
      const elbow = (s) => f.rig.joints[s].getWorldPosition(new THREE.Vector3());
      f.anim.play('madness_kneel', { restart: true, duration: 0.9 });
      lightTo = 3;
      world.cameraRig.playShots([
        faceClose(f, { dur: 1.1, from: 1.8, to: 1.3, side: 0.25, height: hy - 0.25, fov: 36 }),
        lowAngle(f, { dur: 1.0, dist: 2.6, side: -0.6 }),
        faceClose(f, { dur: 1.0, from: 1.3, to: 0.95, side: -0.1, height: hy - 0.02, fov: 32 }),
      ]);
      tl.add(0.2, () => world.specialBanner(f, sp, sp.name));
      tl.add(0.35, () => world.audio.play('heartbeat', { volume: 0.9, pitch: 0.8 }));
      tl.add(1.05, () => {
        // os cortes: os dois antebraços abrem de uma vez
        for (const j of ['eL', 'eR']) world.fx.burst(elbow(j), { count: 30, color: 0xb00018, speed: 3.4, life: 0.6, size: 0.15, gravity: 7 });
        world.audio.play('descarnar', { volume: 0.9, pitch: 0.9 });
        world.cameraRig.shake(0.4, 0.2);
      });
      tl.add(1.3, () => {
        for (const [p, v] of sp.swap || []) if (f.rig.props[p]) f.rig.showProp(p, v);
        f.anim.play('taunt_roar', { restart: true, duration: 1.0 });
        // a voz duplicada: dois urros desafinados um do outro
        world.audio.play('fearGaze', { volume: 0.8, pitch: 0.7 });
        world.audio.play('fearGaze', { volume: 0.6, pitch: 1.15 });
        world.fx.flash(head(), { color: 0xff1a10, size: 0.9, life: 0.3 });
      });
      tl.add(2.1, () => maskOn(true));
      total = 3.0;
    } else if (scene === 'hate') {
      // JUAN — ÓDIO DO DIABO (a arte "pose ultimate"): 1) ri baixo e corta o próprio antebraço com a Faca Predadora ·
      // 2) o sangue jorra e SOBE pelo braço, endurecendo nas garras (a faca cai e some no sangue) · 3) puxa o capuz
      // vermelho sobre a cabeça · 4) o olho que restou acende em vermelho e o ódio toma a cena
      const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
      f.anim.play('knife_1', { restart: true, duration: 0.5 });
      lightTo = 3;
      world.cameraRig.playShots([
        socketClose(f, hand, { dur: 1.0, dist: 1.3, side: 0.4 }),
        faceClose(f, { dur: 1.0, from: 1.5, to: 1.1, side: -0.2, height: hy - 0.08, fov: 34 }),
        lowAngle(f, { dur: 1.0, dist: 2.8, side: 0.7 }),
      ]);
      tl.add(0.2, () => world.specialBanner(f, sp, sp.name));
      tl.add(0.3, () => {
        world.audio.play('bladeHit', { volume: 0.9, pitch: 0.8 });
        world.fx.burst(hand(), { count: 40, color: 0xb00018, speed: 3.5, life: 0.6, size: 0.16, gravity: 6 });
      });
      let veins = null;
      tl.add(0.55, () => {
        f.anim.play('concentrate', { restart: true, duration: 0.6 });
        veins = world.fx.emitter({ rate: 70, follow: () => hand().lerp(f.rig.joints.eR.getWorldPosition(new THREE.Vector3()), Math.random()), particle: { color: 0xc01020, speed: 0.6, up: 0.4, spread: 0.2, life: 0.4, size: 0.13 } });
        scrap.push(() => veins && veins.stop());
      });
      tl.add(1.05, () => {
        for (const [p, v] of sp.swap || []) if (['bloodHand', 'knife'].includes(p) && f.rig.props[p]) f.rig.showProp(p, v);
        world.fx.flash(hand(), { color: 0xff1a30, size: 1.4, life: 0.18 });
        world.fx.burst(hand(), { count: 30, color: 0x9a0010, speed: 4, life: 0.5, size: 0.18 });
        world.audio.play('clawHit', { volume: 0.8, pitch: 0.7 });
        veins && veins.stop();
      });
      tl.add(1.35, () => {
        f.anim.play('hood_pull', { restart: true, duration: 0.6 });
        world.audio.play('swing', { volume: 0.5, pitch: 0.7 });
      });
      tl.add(1.7, () => { if (f.rig.props.hoodUp) f.rig.showProp('hoodUp', true); });
      tl.add(2.0, () => maskOn(true));
      total = 2.9;
    } else if (scene === 'calamity') {
      // KIAN — de Desconjuração a CALAMIDADE: 1) concentra, a escrita do corpo acende · 2) a BARBA CRESCE em duas etapas
      // (rala → média → cheia), com um clarão dourado a cada uma · 3) as faixas se enrolam nos antebraços · 4) a luz
      // dourada explode e ele se ergue mais forte
      // A ESCRITA TOMA O CORPO (2026-10-26): na pose `script_surge` os sigilos dourados SOBEM das mãos pelos antebraços e
      // braços até o peito e o rosto, e o corpo acende cada vez mais (glowTint) até o clarão final
      f.anim.play('script_surge', { restart: true, duration: 1.6 });
      lightTo = 4;
      world.cameraRig.playShots([
        lowAngle(f, { dur: 1.1, dist: 2.6, side: 0.5 }),
        faceClose(f, { dur: 1.0, from: 1.6, to: 1.1, side: 0.3, height: hy - 0.1, fov: 36 }),
        lowAngle(f, { dur: 1.0, dist: 3.0, side: 0.7 }),
      ]);
      {
        const J = (n) => () => (f.rig.joints[n] || f.rig.sockets[n]).getWorldPosition(new THREE.Vector3());
        // os caminhos da escrita: mão → cotovelo → ombro → peito → cabeça, dos dois lados
        const paths = ['R', 'L'].map((s) => [J('hand' + s), J('e' + s), J('s' + s), () => f.chestPos(), head]);
        const crawlers = [];
        for (const path of paths) {
          let u = 0;
          const at = () => {
            const seg = Math.min(path.length - 2, Math.floor(u));
            return path[seg]().lerp(path[seg + 1](), Math.min(1, u - seg));
          };
          const em = world.fx.emitter({ rate: 70, follow: at, particle: { color: tint, speed: 0.4, spread: 0.12, life: 0.7, size: 0.1 } });
          const runes = world.fx.runes(at, { color: tint, count: 3, radius: 0.16, size: 0.14 });
          crawlers.push({ em, runes, step: (dt) => { u = Math.min(path.length - 1, u + dt * 2.4); } });
        }
        // roda na linha do tempo da própria cena (no cinematic o mundo congela os tickers)
        let last = 0;
        let stopped = false;
        const stopAll = () => { if (stopped) return; stopped = true; crawlers.forEach((c) => { c.em.stop(); c.runes.stop(); }); };
        tl.each((tt) => {
          const dt = Math.max(0, tt - last);
          last = tt;
          if (tt > 0.2 && tt < 1.95) crawlers.forEach((c) => c.step(dt));
          if (tt < 2.6) f.glowTint = { color: tint, base: Math.min(0.45, tt * 0.25) };
          else if (f.glowTint && f.glowTint.color === tint) f.glowTint = null;
          if (tt >= 2.0) stopAll();
        });
        scrap.push(() => { stopAll(); if (f.glowTint && f.glowTint.color === tint) f.glowTint = null; });
      }
      tl.add(0.25, () => world.specialBanner(f, sp, sp.name));
      const glow = (big) => {
        world.fx.flash(head(), { color: tint, size: big ? 1.6 : 1.1, life: 0.15 });
        world.fx.burst(head(), { count: big ? 26 : 14, color: tint, speed: 2.2, life: 0.4, size: 0.12 });
        world.audio.play('ritual', { volume: 0.5, pitch: big ? 0.9 : 1.2 });
      };
      tl.add(0.6, () => { world.fx.distort(f.chestPos(), { color: tint, radius: 1.8, life: 0.3 }); world.fx.burst(f.chestPos(), { count: 40, color: tint, speed: 3, life: 0.6, size: 0.14 }); });
      tl.add(0.9, () => { f.rig.showProp('beard_m', true); glow(false); }); // da barba rala (pintada) para a média
      tl.add(1.35, () => { f.rig.showProp('beard_m', false); f.rig.showProp('beard_f', true); glow(true); });
      tl.add(1.7, () => {
        f.rig.showProp('wraps', true);
        for (const s of ['handL', 'handR']) world.fx.burst(f.rig.sockets[s].getWorldPosition(new THREE.Vector3()), { count: 18, color: 0xf0e8d8, speed: 2.5, life: 0.4, size: 0.12 });
        world.audio.play('swing', { volume: 0.6, pitch: 0.8 });
      });
      tl.add(2.0, () => maskOn(true));
      total = 3.0;
    } else if (scene === 'distort') {
      // GUIZO — DISTORCER APARÊNCIA (o ritual da wiki: muda altura, pele, cabelo, voz...): 1) concentra · 2) passa a
      // mão na frente do rosto e a imagem dele CHIA como uma fita (distorções em volta da cabeça) · 3) quando a mão
      // sai, o rosto é o do alienígena (o disfarce de ET das referências) · 4) ergue a câmera e se filma, empolgado
      f.anim.play('concentrate', { restart: true, duration: 0.5 });
      lightTo = 3;
      world.cameraRig.playShots([
        faceClose(f, { dur: 1.0, from: 2.0, to: 1.6, side: 0.4, height: hy - 0.15, fov: 38 }),
        faceClose(f, { dur: 1.3, from: 1.5, to: 1.1, side: -0.2, height: hy - 0.04, fov: 34 }),
        lowAngle(f, { dur: 0.9, dist: 2.8, side: 0.6 }),
      ]);
      tl.add(0.25, () => world.specialBanner(f, sp, sp.name));
      tl.add(0.5, () => {
        f.anim.play('face_wipe', { restart: true, duration: 0.8 });
        world.audio.play('blink', { volume: 0.8, pitch: 0.7 });
      });
      for (const t of [0.6, 0.72, 0.84, 0.96, 1.08]) {
        tl.add(t, () => {
          world.fx.distort(head(), { color: tint, radius: 0.9, life: 0.18 });
          world.fx.burst(head(), { count: 6, color: tint, speed: 2, life: 0.25, size: 0.08 });
        });
      }
      tl.add(0.95, () => world.screenFlash && world.screenFlash('#0a2a12', 0.12));
      tl.add(1.15, () => maskOn(true));
      total = 2.4;
    } else if (scene === 'eyes') {
      // DANTE — OLHOS ABERTOS (Calamidade): 1) de olhos fechados, concentra; o coração bate e o Lodo Preto sobe do chão
      // em volta dele · 2) close no rosto sereno · 3) ele ABRE OS OLHOS: pretos, as faixas e as tatuagens surgem, as
      // orelhas ficam pontudas — o clarão pálido e a névoa preta explodem em espiral
      f.anim.play('idle', { restart: true, blend: 0.2 }); // de pé e sereno, as mãos longe do rosto: a câmera vê os olhos fechados
      world.audio.play('heartbeat', { volume: 0.7 });
      lightTo = 2;
      world.cameraRig.playShots([
        faceClose(f, { dur: 1.3, from: 1.7, to: 1.15, side: 0.35, height: hy - 0.05, fov: 36 }),
        faceClose(f, { dur: 0.9, from: 1.2, to: 0.95, side: -0.12, height: hy, fov: 32 }),
        lowAngle(f, { dur: 1.0, dist: 3.0, side: 0.7 }),
      ]);
      tl.add(0.25, () => world.specialBanner(f, sp, sp.name));
      const lodo = world.fx.emitter({
        rate: 70,
        follow: () => { const a = Math.random() * Math.PI * 2; const r = 0.6 + Math.random() * 0.9; return new THREE.Vector3(f.pos.x + Math.cos(a) * r, 0.1, f.pos.z + Math.sin(a) * r); },
        particle: { color: 0x0c0a0e, kind: 'smoke', speed: 0.3, up: 1.6, spread: 0.2, life: 0.9, size: 0.6 },
      });
      scrap.push(() => lodo.stop());
      tl.add(0.5, () => world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: tint, radius: 1.6, life: 1.0 }));
      tl.add(0.9, () => {
        world.fx.distort(f.chestPos(), { color: tint, radius: 1.6, life: 0.4 });
        world.audio.play('ritual', { volume: 0.7, pitch: 0.6 });
        world.audio.play('heartbeat', { volume: 0.9 });
      });
      tl.add(1.6, () => {
        // os olhos abrem: troca o rosto ao vivo (o modelo da forma entra no fim da cena)
        scrap.push(swapFace(f.rig, 'face_dante', 'face_dante_open'));
        maskOn(true);
        lightTo = 4; // a luz pálida no máximo do maskOn (14) estourava o xale branco: fica fraca, e a névoa preta faz o resto
        world.fx.burst(head(), { count: 40, color: 0x0c0a0e, kind: 'smoke', speed: 3, life: 0.8, size: 0.6, grow: 1 });
      });
      tl.add(1.9, () => {
        lodo.stop();
        const p = f.chestPos();
        world.fx.burst(p, { count: 60, color: 0x0c0a0e, kind: 'smoke', speed: 5, life: 0.9, size: 0.7, grow: 1.2 });
        for (let i = 0; i < 2; i++) world.fx.ring(new THREE.Vector3(f.pos.x, 0.07, f.pos.z), { color: i ? 0x0c0a0e : tint, radius: 2.4 + i * 1.4, life: 0.6 + i * 0.1 });
        world.cameraRig.shake(0.4, 0.35);
      });
      total = 2.9;
    } else if (scene === 'leone') {
      // CARINA — TODOS OS LEONE (cânone: conectada com a Marca, ao entrar em combate os olhos ficam DOURADOS e a mecha
      // ciano vira um dourado brilhante): concentra de olhos fechados, close no rosto, a mecha acende, os olhos abrem
      // dourados e o brilho dourado explode
      f.anim.play('concentrate', { restart: true, duration: 1.6 });
      world.audio.play('heartbeat', { volume: 0.6 });
      lightTo = 3;
      world.cameraRig.playShots([
        orbit(f, { dur: 0.8, radius: 3.2, height: 1.3, a0: -0.5, a1: 0.15, lookH: 1.2 }),
        faceClose(f, { dur: 1.1, from: 1.5, to: 1.05, side: 0.25, height: hy, fov: 34 }),
        lowAngle(f, { dur: 0.9, dist: 3.0, side: -0.6 }),
      ]);
      tl.add(0.25, () => world.specialBanner(f, sp, sp.name));
      tl.add(0.9, () => world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: tint, radius: 1.6, life: 0.8 }));
      tl.add(1.3, () => {
        scrap.push(swapFace(f.rig, 'face_carina', 'face_carina_gold'));
        maskOn(true);
      });
      tl.add(1.6, () => {
        f.anim.play('charge_fists', { restart: true, duration: 0.8 });
        for (let i = 0; i < 2; i++) world.fx.ring(new THREE.Vector3(f.pos.x, 0.07, f.pos.z), { color: tint, radius: 2.2 + i * 1.3, life: 0.6 + i * 0.1 });
      });
      total = 2.5;
    } else if (scene === 'existida') {
      // BEATRICE — A EXISTIDA (cânone, Desconjuração ep. 11 "Lembrar"): o Orpheu cai (a morte dele era a barreira das
      // memórias) e as penas se espalham · ela leva as mãos à cabeça e TUDO volta: os textos sobem em volta dela ·
      // close no rosto: os olhos ficam brancos · a pele se enche de textos e o brilho amarelo explode
      f.anim.play('concentrate', { restart: true, duration: 1.7 });
      world.audio.play('heartbeat', { volume: 0.7 });
      lightTo = 3;
      world.cameraRig.playShots([
        orbit(f, { dur: 0.9, radius: 3.0, height: 1.3, a0: 0.5, a1: -0.1, lookH: 1.3 }),
        faceClose(f, { dur: 1.1, from: 1.5, to: 1.05, side: -0.25, height: hy, fov: 34 }),
        lowAngle(f, { dur: 0.9, dist: 3.0, side: 0.6 }),
      ]);
      tl.add(0.25, () => world.specialBanner(f, sp, sp.name));
      tl.add(0.45, () => {
        const sh = f.rig.joints.sL ? f.rig.joints.sL.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.25, 0)) : head();
        f.rig.showProp(sp.hideProps || '', false);
        world.fx.burst(sh, { count: 30, color: 0x8a7458, speed: 2, up: 0.5, life: 1.2, size: 0.1, gravity: 2 });
        world.audio.play('impact', { volume: 0.5, pitch: 1.6 });
      });
      const runes = world.fx.runes(() => f.chestPos(), { color: 0x1a1214, count: 10, radius: 1.1, size: 0.3 });
      scrap.push(() => runes.stop());
      tl.add(1.3, () => {
        scrap.push(swapFace(f.rig, 'face_beatrice', 'face_beatrice_existida'));
        maskOn(true);
        world.audio.play('fearGaze', { volume: 0.8, pitch: 0.7 });
      });
      tl.add(1.7, () => {
        runes.stop();
        world.fx.burst(f.chestPos(), { count: 50, color: tint, speed: 5, life: 0.7, size: 0.16 });
        for (let i = 0; i < 2; i++) world.fx.ring(new THREE.Vector3(f.pos.x, 0.07, f.pos.z), { color: tint, radius: 2.2 + i * 1.3, life: 0.6 + i * 0.1 });
        world.cameraRig.shake(0.3, 0.3);
      });
      total = 2.6;
    } else if (scene === 'watch') {
      // RELÍQUIA DE ENERGIA (Arnaldo → O Anfitrião) — uma cutscene de verdade, em nove fases:
      //  1 olha o relógio, que começa a brilhar · 2 o ambiente distorce (som estranho) · 3 a Relíquia se manifesta ·
      //  4 a Energia atravessa o corpo · 5 fios de Energia saltam do relógio para o corpo · 6 a máscara do Anfitrião
      //  aparece e se FUNDE ao rosto · 7 o corpo fica paranormal (roxo) · 8 a Energia explode · 9 surge o Anfitrião
      //  (a câmera mostra a forma nova rindo; o relógio gira sem parar)
      const watch = prop;
      const hand = () => (watch ? watch.getWorldPosition(new THREE.Vector3()) : f.chestPos());
      const COLORS = [0xb04aff, 0xff6ad0, 0x5aa0ff];
      if (watch) f.rig.showProp(sp.prop, true);
      f.anim.play('watch_open', { restart: true, duration: 0.9 });
      world.audio.play('heartbeat', { volume: 0.7 });
      lightTo = 1.5;
      world.cameraRig.playShots([
        faceClose(f, { dur: 0.9, from: 1.9, to: 1.5, side: 0.5, height: hy - 0.2, fov: 38 }),
        socketClose(f, hand, { dur: 1.3, dist: 0.85, side: 0.35, fov: 32 }),
        orbit(f, { dur: 1.1, radius: 2.6, height: 1.4, a0: -0.4, a1: 0.5, lookH: 1.4, fov: 46 }),
        faceClose(f, { dur: 1.0, from: 1.4, to: 1.0, side: 0.1, height: hy, fov: 34 }),
        lowAngle(f, { dur: 1.2, dist: 3.4, side: -0.8 }),
      ]);
      tl.add(0.3, () => world.specialBanner(f, sp, sp.name));
      // 1–2: o relógio acende; o ar em volta distorce e o som fica estranho
      let lidT = -1;
      tl.add(0.8, () => {
        lidT = 0;
        world.audio.play('ritual', { volume: 0.8, pitch: 1.3 });
        world.fx.flash(hand(), { color: tint, size: 1.2, life: 0.25 });
        lightColor = new THREE.Color(tint);
        lightTo = 5;
      });
      tl.add(1.2, () => {
        world.fx.distort(f.chestPos(), { color: tint, radius: 3.4, life: 0.8 });
        world.audio.play('fearGaze', { volume: 0.6, pitch: 0.35 });
        world.screenFlash && world.screenFlash('#14062a', 0.25);
      });
      // 3: a Relíquia se manifesta (núcleo em três cores girando)
      let sparks = null;
      tl.add(1.5, () => {
        sparks = world.fx.emitter({ rate: 70, follow: hand, particle: { color: COLORS[Math.floor(Math.random() * 3)], speed: 1.4, spread: 0.7, life: 0.45, size: 0.12 } });
        COLORS.forEach((c) => world.fx.ring(hand(), { color: c, radius: 0.6, life: 0.5, vertical: true, yaw: f.yaw }));
      });
      // 4: a Energia atravessa o corpo (sobe do braço para o peito e a cabeça)
      let body = null;
      tl.add(2.1, () => {
        f.anim.play('watch_raise', { restart: true, duration: 0.7 });
        const J = ['eL', 'sL', 'sp', 'hd', 'sR', 'eR', 'kL', 'kR'];
        body = world.fx.emitter({ rate: 110, follow: () => f.rig.joints[J[Math.floor(Math.random() * J.length)]].getWorldPosition(new THREE.Vector3()), particle: { color: COLORS[Math.floor(Math.random() * 3)], speed: 0.8, spread: 0.4, up: 0.6, life: 0.45, size: 0.16 } });
        f.glowTint = { color: tint, base: 0.15 };
      });
      // 5: fios de Energia saltam do relógio e se enrolam no corpo
      tl.add(2.6, () => {
        for (let i = 0; i < 10; i++) {
          const to = f.chestPos().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.4) * 1.4, (Math.random() - 0.5) * 0.8));
          world.fx.lightning(hand(), to, { color: [0xff4ad0, 0x4ab8ff, 0xffe04a, 0x5aff8a][i % 4], life: 0.6 });
        }
        world.audio.play('shockwave', { volume: 0.6, pitch: 1.6 });
      });
      // 6: a máscara surge na frente do rosto e se FUNDE a ele
      let ghostMask = null;
      tl.add(3.0, () => {
        ghostMask = hostMask();
        ghostMask.scale.setScalar(0.01);
        ghostMask.position.set(0, -0.02, 0.25);
        f.rig.sockets.mouth.add(ghostMask);
        const gm = ghostMask;
        scrap.push(() => gm.parent && gm.parent.remove(gm));
        world.audio.play('maskOn', { volume: 0.9, pitch: 0.7 });
      });
      tl.each((time) => {
        if (!ghostMask || time > 3.75) return;
        const k = Math.min(1, (time - 3.0) / 0.6);
        ghostMask.scale.setScalar(0.01 + k * 0.99);
        ghostMask.position.z = 0.25 * (1 - k * k) - 0.01;
        ghostMask.rotation.z = (1 - k) * 2.5;
      });
      // 7: o corpo vira matéria paranormal (o brilho roxo toma conta)
      tl.add(3.6, () => {
        f.glowTint = { color: tint, base: 0.5 };
        world.fx.flash(head(), { color: tint, size: 2.4, life: 0.25 });
        world.screenFlash && world.screenFlash('#3a0a5a', 0.2);
      });
      // 8: a Energia explode
      tl.add(4.0, () => {
        sparks && sparks.stop();
        body && body.stop();
        const p = f.chestPos();
        world.fx.flash(p, { color: 0xffffff, size: 5, life: 0.3 });
        COLORS.forEach((c) => world.fx.burst(p, { count: 50, color: c, speed: 8, life: 0.9, size: 0.28 }));
        for (let i = 0; i < 3; i++) world.fx.ring(new THREE.Vector3(f.pos.x, 0.07, f.pos.z), { color: COLORS[i], radius: 2.5 + i * 1.5, life: 0.6 + i * 0.1 });
        world.fx.distort(p, { color: tint, radius: 3.4, life: 0.5 });
        world.screenFlash && world.screenFlash('#ffffff', 0.25);
        world.cameraRig.shake(0.6, 0.45);
        world.audio.play('explosion', { volume: 0.9, pitch: 1.2 });
        lightTo = 16;
        if (ghostMask) { ghostMask.parent && ghostMask.parent.remove(ghostMask); ghostMask = null; }
        f.glowTint = null;
      });
      const lid = watch && watch.userData.lid;
      tl.each((time, dt) => {
        if (lid && lidT >= 0 && lidT < 1) { lidT = Math.min(1, lidT + dt / 0.3); lid.rotation.y = -2.3 * lidT; }
      });
      transformAt = 4.05;
      // 9: o Anfitrião aparece — câmera nele, risada (feito depois do transform, com o modelo novo)
      epilogue = () => {
        f.anim.play('host_laugh', { restart: true, duration: 0.9 });
        world.audio.play('fearGaze', { volume: 0.8, pitch: 1.5 });
        world.cameraRig.playShots([faceClose(f, { dur: 1.2, from: 2.2, to: 1.6, side: 0.4, height: hy, fov: 40 })]);
      };
      total = 5.3;
    } else if (scene === 'beast') {
      // RAZIEL → O VERDADEIRO RAZIEL (ep. 9, depois do tiro da Lena): 1) dobra-se, as garras cravadas no peito, o corpo
      // tremendo · 2) joga a cabeça para trás, a boca escancara e a LÍNGUA comprida desenrola para fora, babando sangue ·
      // 3) agarra a gola com as garras cruzadas e RASGA as vestes — os trapos voam e aparece o corpo descarnado ·
      // 4) o urro, tudo vermelho
      f.anim.play('raziel_hunch', { restart: true, duration: 1.0 });
      lightTo = 2;
      world.cameraRig.playShots([
        orbit(f, { dur: 1.0, radius: 3.0, height: 1.0, a0: -0.75, a1: -0.25, lookH: 1.2, fov: 42 }),
        faceClose(f, { dur: 1.15, from: 1.55, to: 1.1, side: 0.45, height: hy - 0.05, fov: 34 }),
        lowAngle(f, { dur: 1.55, dist: 3.3, side: -0.55 }),
      ]);
      world.audio.play('heartbeat', { volume: 0.8, pitch: 0.8 });
      world.audio.play(sp.startSound || 'fearGaze', { volume: 0.5, pitch: 0.5 });
      tl.add(0.3, () => world.specialBanner(f, sp, sp.name));
      // 2: a cabeça vai para trás e a língua sai
      const tongue = f.rig.sockets.mouth ? beastTongue(sp.tongueLen ?? 0.5) : null;
      let tongueT = -1;
      let drool = null;
      if (tongue) {
        tongue.mesh.position.set(0, sp.tongueY ?? -0.085, sp.tongueZ ?? -0.03);
        f.rig.sockets.mouth.add(tongue.mesh);
        scrap.push(() => tongue.dispose());
      }
      tl.add(1.0, () => {
        f.anim.play('raziel_tongue', { restart: true, duration: 0.7 });
        world.audio.play('fearGaze', { volume: 0.8, pitch: 0.75 });
        lightColor = new THREE.Color(0xc01020);
        lightTo = 5;
        tongueT = 0;
        if (tongue) {
          drool = world.fx.emitter({ rate: 26, follow: () => tongue.tip(), particle: { color: 0x8a0010, speed: 0.2, up: -1.5, spread: 0.05, life: 0.6, size: 0.06, gravity: 6 } });
          scrap.push(() => drool && drool.stop());
        }
      });
      tl.each((time, dt) => {
        if (!tongue || tongueT < 0 || tongueT >= 1) return;
        tongueT = Math.min(1, tongueT + dt / 0.55);
        const e = 1 - Math.pow(1 - tongueT, 3);
        tongue.grow(e);
        tongue.mesh.rotation.x = Math.sin(time * 18) * 0.06 * (1 - e * 0.5); // a ponta se debatendo
      });
      // 3: agarra a gola e rasga
      tl.add(2.15, () => f.anim.play('raziel_rip', { restart: true, duration: 0.8 }));
      tl.add(2.6, () => {
        world.audio.play('slashFinal', { volume: 0.9, pitch: 0.7 });
        const chest = f.chestPos();
        // os trapos do casaco, do colete e da camisa voando para os lados
        world.fx.burst(chest, { count: 40, color: 0x1a0a0e, speed: 6, up: 2.5, life: 1.0, size: 0.2, gravity: 7 });
        world.fx.burst(chest, { count: 18, color: 0x7a0c18, speed: 5, up: 2, life: 0.9, size: 0.16, gravity: 7 });
        world.fx.burst(chest, { count: 8, color: 0xd8b040, speed: 4, up: 2, life: 0.8, size: 0.08, gravity: 8 }); // as correntes
        if (drool) { drool.stop(); drool = null; }
        if (tongue) tongue.mesh.visible = false; // o corpo da forma mostra a língua dele
        maskOn(true);
      });
      total = 3.7;
    } else if (scene === 'kerberos') {
      // QUIBUNGO → KERBEROS (o fim de Hexatombe, a mesma cena do Outro Lado: pve/kerberosInferno.js): 1) urra para o céu
      // e tudo avermelha (a LUA DE SANGUE) · 2) a CHUVA DE SANGUE · 3) ele DERRETE numa gosma, os ossos furam o chão em
      // volta · 4) o KERBEROS sobe da gosma, desdobrando as seis patas, e as três cabeças uivam
      const root = f.rig.root;
      const sc = world.scene;
      const fog = sc.fog ? { c: sc.fog.color.clone(), dens: sc.fog.density } : null;
      const hemi = new THREE.HemisphereLight(0xff2a1a, 0x2a0002, 0);
      sc.add(hemi);
      scrap.push(() => { sc.remove(hemi); hemi.dispose && hemi.dispose(); });
      // o CÉU de sangue: um degradê vermelho no lugar do céu da arena (volta no fim)
      const bg0 = sc.background;
      const skyC = document.createElement('canvas');
      skyC.width = 4;
      skyC.height = 256;
      const sg = skyC.getContext('2d');
      const grd = sg.createLinearGradient(0, 0, 0, 256);
      [[0, '#0e0204'], [0.45, '#3a0608'], [0.8, '#7a1010'], [1, '#a82018']].forEach(([k, c]) => grd.addColorStop(k, c));
      sg.fillStyle = grd;
      sg.fillRect(0, 0, 4, 256);
      const skyTex = new THREE.CanvasTexture(skyC);
      skyTex.colorSpace = THREE.SRGBColorSpace;
      tl.add(0.5, () => { sc.background = skyTex; world.screenFlash && world.screenFlash('#3a0004', 0.3); });
      scrap.push(() => { if (sc.background === skyTex) sc.background = bg0; skyTex.dispose(); });
      let red = 0; // 0..1: a lua de sangue
      f.anim.play('taunt_roar', { restart: true, duration: 1.2 });
      lightTo = 3;
      lightColor = new THREE.Color(0xff2010);
      world.cameraRig.playShots([
        lowAngle(f, { dur: 1.3, dist: 3.6, side: 0.6 }),
        orbit(f, { dur: 1.6, radius: 5.2, height: 2.4, a0: -0.9, a1: -0.2, lookH: 0.6, fov: 48 }),
        orbit(f, { dur: 2.4, radius: 7, height: 2.2, a0: -0.2, a1: 0.5, lookH: 1.3, fov: 50 }),
      ]);
      world.audio.play('fearGaze', { volume: 0.9, pitch: 0.3 });
      tl.add(0.3, () => world.specialBanner(f, sp, sp.name));
      // a CHUVA: riscos vermelhos caindo em volta
      const N = 360;
      const rainGeo = new THREE.BufferGeometry();
      rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
      const rainMat = new THREE.LineBasicMaterial({ color: 0xb01418, transparent: true, opacity: 0, depthWrite: false });
      const rain = new THREE.LineSegments(rainGeo, rainMat);
      rain.frustumCulled = false;
      const drops = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 24, y: Math.random() * 14, z: (Math.random() - 0.5) * 24, v: 14 + Math.random() * 8 }));
      let raining = false;
      tl.add(1.0, () => {
        sc.add(rain);
        raining = true;
        world.audio.play('drain', { volume: 0.8, pitch: 0.35 });
      });
      scrap.push(() => { sc.remove(rain); rainGeo.dispose(); rainMat.dispose(); });
      // a GOSMA e os ossos
      const goo = new THREE.Group();
      goo.position.set(f.pos.x, 0.02, f.pos.z);
      const gooMat = new THREE.MeshToonMaterial({ color: 0x5a0408, emissive: 0x1a0002 });
      const puddle = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 8), gooMat);
      puddle.scale.set(0.01, 0.01, 0.01);
      goo.add(puddle);
      const boneMat = new THREE.MeshToonMaterial({ color: 0xd8c4a0 });
      const bones = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + Math.random() * 0.25;
        const s = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1, 6).translate(0, 0.5, 0), boneMat);
        s.position.set(Math.sin(a) * 1.9, 0, Math.cos(a) * 1.9);
        s.rotation.set(Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5);
        s.userData.h = 0.9 + Math.random() * 1.1;
        s.scale.set(1, 0.01, 1);
        goo.add(s);
        bones.push(s);
      }
      sc.add(goo);
      scrap.push(() => { sc.remove(goo); goo.traverse((o) => o.geometry && o.geometry.dispose()); gooMat.dispose(); boneMat.dispose(); });
      // 3: DERRETE (o modelo do Quibungo afunda e se espalha)
      let melt = -1;
      tl.add(1.6, () => {
        melt = 0;
        world.audio.play('fearGaze', { volume: 1, pitch: 0.22 });
        world.cameraRig.shake(0.3, 1.6);
      });
      // 4: o Kerberos sobe da gosma (o epílogo, já com o modelo novo)
      let rise = -1;
      transformAt = 3.3;
      epilogue = () => {
        rise = 0;
        f.rig.root.scale.set(1, 0.2, 1);
        f.anim.play('kb_roar', { restart: true, duration: 1.4 });
        world.audio.play('explosion', { volume: 0.7, pitch: 0.4 });
        world.audio.play('fearGaze', { volume: 1, pitch: 0.2 });
        world.cameraRig.shake(0.5, 1.0);
        world.cameraRig.playShots([orbit(f, { dur: 1.8, radius: 7.5, height: 2.0, a0: 0.3, a1: 0.7, lookH: 1.2, fov: 50 })]);
        return (dt) => { rainTick(dt); riseTick(dt); };
      };
      const rainTick = (dt) => {
        if (!raining) return;
          rainMat.opacity = Math.min(0.6, rainMat.opacity + dt * 0.6);
          const arr = rainGeo.attributes.position.array;
          drops.forEach((q, i) => {
            q.y -= q.v * dt;
            if (q.y < 0) q.y += 14;
            const x = f.pos.x + q.x, z = f.pos.z + q.z;
            arr.set([x, q.y, z, x + 0.03, q.y + 0.6, z], i * 6);
          });
          rainGeo.attributes.position.needsUpdate = true;
          if (Math.random() < 0.5) world.fx.burst(new THREE.Vector3(f.pos.x + (Math.random() - 0.5) * 10, 0.05, f.pos.z + (Math.random() - 0.5) * 10), { count: 2, color: 0x9a1014, speed: 1, up: 1.4, life: 0.3, size: 0.08, gravity: 9 });
      };
      const riseTick = (dt) => {
        if (rise < 0 || rise >= 1) return;
        rise = Math.min(1, rise + dt / 1.2);
        const e = 1 - (1 - rise) * (1 - rise);
        f.rig.root.scale.set(1, 0.2 + 0.8 * e, 1);
        f.rig.root.position.y = f.pos.y - 1.2 * (1 - e);
        puddle.scale.y = 0.4 * (1 - e) + 0.05;
        if (Math.random() < 0.7) world.fx.burst(new THREE.Vector3(f.pos.x + (Math.random() - 0.5) * 2, 0.4 + e * 1.5, f.pos.z + (Math.random() - 0.5) * 2), { count: 5, color: 0xa01018, speed: 3, up: 3, life: 0.6, size: 0.2, gravity: 9 });
      };
      tl.each((time, dt) => {
        red = Math.min(1, time / 1.2);
        hemi.intensity = 1.6 * red;
        if (fog && sc.fog) sc.fog.color.copy(fog.c).lerp(new THREE.Color(0x5a0a0c), red);
        rainTick(dt);
        if (melt >= 0 && melt < 1 && rise < 0) {
          melt = Math.min(1, melt + dt / 1.6);
          const e = melt * melt;
          f.rig.root.scale.set(1 + e * 0.5, Math.max(0.05, 1 - e * 0.95), 1 + e * 0.5);
          if (Math.random() < 0.6) world.fx.burst(f.chestPos().setY(0.3 + (1 - melt) * 1.2), { count: 4, color: 0xa01018, speed: 2, up: 1, life: 0.5, size: 0.18, gravity: 9 });
        }
        if (melt >= 0) {
          const g = Math.min(1, melt * 1.3);
          puddle.scale.set(0.2 + 2.2 * g, 0.18 + 0.25 * Math.sin(Math.min(1, melt) * Math.PI), 0.2 + 2.2 * g);
          for (const s of bones) s.scale.set(1, Math.max(0.01, Math.min(1, (melt - 0.35) / 0.5)) * s.userData.h, 1);
        }
      });
      // devolve o céu e o tamanho (o modelo novo volta inteiro; o do Quibungo fica guardado para o próximo round)
      const baseRoot = root;
      scrap.push(() => {
        if (fog && sc.fog) sc.fog.color.copy(fog.c);
        baseRoot.scale.set(1, 1, 1);
        f.rig.root.scale.set(1, 1, 1);
      });
      lateCleanup = true; // a chuva, a gosma e o céu vermelho ficam até o fim do epílogo
      total = 5.0;
    } else if (scene === 'outroFinal') {
      // MIA — O OUTRO FINAL ("Profecia do Desassombrado"):
      //  1) as duas mãos gigantes do Enigma do Medo surgem dos lados e se fecham em volta dela ·
      //  2) ela é APAGADA da Realidade (fica invisível no clarão frio) ·
      //  3) o LUPI — o único que lembra dela — entra latindo no centro enquanto o sigilo verde da Imersão acende ·
      //  4) as mãos se desfazem, ela volta transformada com as duas mechas brancas e ergue o Interventus
      const IM_GREEN = 0x6aff9a;
      const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
      const center = f.chestPos();
      f.anim.play('concentrate', { restart: true, duration: 1.5 });
      lightColor = new THREE.Color(0x8a6aff);
      lightTo = 3;
      world.audio.play('heartbeat', { volume: 0.7 });
      world.cameraRig.playShots([
        // de baixo, olhando para o céu: as mãos descendo sobre ela
        orbit(f, { dur: 1.45, radius: 5.2, height: 0.6, a0: -0.35, a1: 0.25, lookH: 3.6, fov: 62 }),
        faceClose(f, { dur: 1.2, from: 2.8, to: 1.8, side: 0.45, height: 0.7, fov: 42 }),
        lowAngle(f, { dur: 1.4, dist: 3.6, side: -0.5, fov: 60 }),
      ]);
      tl.add(0.25, () => world.specialBanner(f, sp, sp.name));
      // 1: as duas mãos gigantes se materializam nos lados e vão fechando
      // 1: as duas mãos gigantes (3,4×) descem do céu, uma de cada lado, dedos para baixo e palmas para ela
      const HAND_S = 3.4;
      const _hx = new THREE.Vector3(), _hy = new THREE.Vector3(), _hz = new THREE.Vector3(), _hm = new THREE.Matrix4();
      const leftH = enigmaHand(1);
      const rightH = enigmaHand(-1);
      const handAt = (h, sideK, k) => {
        // k 0→1: do alto (10 m, bem abertas) até fechar em concha logo acima dela (2,6 m, quase juntas)
        const e = 1 - (1 - k) * (1 - k);
        h.position.copy(center).addScaledVector(right, sideK * (3.0 - 1.9 * e)).setY(center.y + 10 - 7.4 * e);
        // base explícita: dedos (+Y) apontando para ela (de cima), palma (+Z) virada para o lado dela, pulso (−Y) subindo
        const Y = _hy.set(center.x, center.y + 0.6, center.z).sub(h.position).normalize();
        const Z = _hz.copy(right).multiplyScalar(-sideK);
        Z.addScaledVector(Y, -Z.dot(Y)).normalize();
        const X = _hx.crossVectors(Y, Z).normalize();
        h.quaternion.setFromRotationMatrix(_hm.makeBasis(X, Y, Z));
      };
      leftH.scale.setScalar(HAND_S);
      rightH.scale.setScalar(HAND_S);
      handAt(leftH, 1, 0);
      handAt(rightH, -1, 0);
      world.scene.add(leftH, rightH);
      // fragmentos do Perímetro soltos no vazio em volta (a Realidade se desfazendo)
      const shardMat = new THREE.MeshStandardMaterial({ color: 0x14101c, roughness: 0.9, emissive: 0x2a1640, emissiveIntensity: 0.35 });
      const shards = [];
      for (let i = 0; i < 14; i++) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.25 + Math.random() * 0.5, 0.04 + Math.random() * 0.08, 0.2 + Math.random() * 0.4), shardMat);
        const a = (i / 14) * Math.PI * 2;
        const r = 2.2 + Math.random() * 1.6;
        sh.position.set(center.x + Math.cos(a) * r, 0.1, center.z + Math.sin(a) * r);
        sh.userData.v = 0.6 + Math.random() * 1.2;
        sh.userData.spin = (Math.random() - 0.5) * 3;
        shards.push(sh);
        world.scene.add(sh);
      }
      scrap.push(() => {
        world.scene.remove(leftH); world.scene.remove(rightH);
        leftH.userData.mats.concat(rightH.userData.mats).forEach((mm) => mm.dispose());
        shards.forEach((sh) => { world.scene.remove(sh); sh.geometry.dispose(); });
        shardMat.dispose();
      });

      // sigilo da Imersão no chão
      const sGeo = new THREE.PlaneGeometry(3.8, 3.8);
      const sMat = new THREE.MeshBasicMaterial({ map: sigilMap(), color: IM_GREEN, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      const sigil = new THREE.Mesh(sGeo, sMat);
      sigil.rotation.x = -Math.PI / 2;
      sigil.position.set(f.pos.x, 0.06, f.pos.z);
      sigil.scale.setScalar(0.1);
      world.scene.add(sigil);
      scrap.push(() => { world.scene.remove(sigil); sGeo.dispose(); sMat.dispose(); });

      // Lupi temporário (ou separado do corpo dela que some na tela): fica no chão latindo pela dona
      const lupi = buildLupi();
      lupi.root.position.copy(f.pos).addScaledVector(right, 0.75).addScaledVector(fwd, 0.45);
      lupi.root.rotation.y = yawTo(lupi.root.position, f.pos);
      lupi.root.visible = false;
      world.scene.add(lupi.root);
      scrap.push(() => { world.scene.remove(lupi.root); lupi.dispose && lupi.dispose(); });

      let erased = false;
      let imPulse = 0;
      tl.each((time, dt) => {
        for (const sh of shards) { sh.position.y += sh.userData.v * dt; sh.rotation.x += sh.userData.spin * dt; sh.rotation.z += sh.userData.spin * 0.7 * dt; }
        if (time < 1.35) {
          const k = Math.min(1, time / 1.35);
          handAt(leftH, 1, k);
          handAt(rightH, -1, k);
        } else if (time < 2.95) {
          const shake = Math.sin(time * 28) * 0.05;
          handAt(leftH, 1, 1);
          handAt(rightH, -1, 1);
          leftH.position.y += shake;
          rightH.position.y -= shake;
          // depois que ela volta (o Lupi trouxe a dona), as mãos sobem de volta para o céu
          if (time > 2.5) {
            const up = (time - 2.5) * 9;
            leftH.position.y += up;
            rightH.position.y += up;
          }
          if (imPulse > 0) {
            imPulse += dt;
            sMat.opacity = Math.min(0.95, imPulse * 1.4);
            sigil.scale.setScalar(Math.min(1, 0.1 + imPulse * 1.1));
            sigil.rotation.z += dt * 0.6;
            lupi.update(dt, { gait: 0, crouch: 0, open: Math.abs(Math.sin(imPulse * 10)) });
          }
        }
      });
      // 2: as mãos fecham — a Mia é apagada da Realidade
      tl.add(1.35, () => {
        erased = true;
        if (f.rig.body) f.rig.body.visible = false;
        if (f.companion && f.companion.m) f.companion.m.root.visible = false;
        lupi.root.visible = true;
        world.fx.distort(center, { color: 0x8a6aff, radius: 3.0, life: 0.7 });
        world.fx.flash(center, { color: 0xffffff, size: 3.5, life: 0.25 });
        world.screenFlash && world.screenFlash('#0a0614', 0.22);
        world.audio.play('fearGaze', { volume: 0.75, pitch: 0.55 });
        lightTo = 1.5;
      });
      // 3: o Lupi late para trazer a dona de volta pela Imersão
      tl.add(1.85, () => {
        imPulse = 0.01;
        lightColor = new THREE.Color(IM_GREEN);
        lightTo = 8;
        world.audio.play('bark', { volume: 1.0, pitch: 1.0 });
        world.audio.play('ritual', { volume: 0.85, pitch: 1.25 });
        for (let i = 0; i < 3; i++) {
          world.fx.ring(lupi.root.position.clone().setY(0.45), { color: i === 1 ? IM_GREEN : 0xf4f2ee, radius: 0.8 + i * 0.7, life: 0.55 + i * 0.1 });
        }
      });
      tl.add(2.45, () => {
        world.audio.play('bark', { volume: 1.0, pitch: 1.1 });
        world.fx.burst(center, { count: 40, color: IM_GREEN, speed: 4.5, up: 1.5, life: 0.7, size: 0.2 });
      });
      // 4: as mãos se desfazem e ela volta em O Outro Final
      tl.add(2.95, () => {
        leftH.visible = false;
        rightH.visible = false;
        if (erased && f.rig.body) f.rig.body.visible = true;
        if (f.companion && f.companion.m) f.companion.m.root.visible = true;
        world.fx.burst(center, { count: 55, color: 0xf4f2ee, speed: 6, life: 0.8, size: 0.24 });
        world.fx.flash(center, { color: IM_GREEN, size: 4.2, life: 0.25 });
        world.screenFlash && world.screenFlash('#e8fff2', 0.2);
        world.audio.play('powerUp', { volume: 0.9 });
      });
      scrap.push(() => {
        if (f.rig && f.rig.body) f.rig.body.visible = true;
        if (f.companion && f.companion.m) f.companion.m.root.visible = true;
      });
      transformAt = 3.0;
      epilogue = () => {
        f.anim.play('victory', { restart: true, duration: 0.9 });
        world.fx.burst(f.chestPos(), { count: 25, color: 0x3a1a5a, speed: 3, life: 0.6, size: 0.18 });
        world.cameraRig.playShots([faceClose(f, { dur: 1.1, from: 2.1, to: 1.4, side: 0.3, height: hy, fov: 38 })]);
      };
      total = 4.15;
    } else {
      f.anim.play(sp.anim || 'concentrate', { restart: true, duration: 1.5 });
      world.cameraRig.playShots([
        orbit(f, { dur: 0.8, radius: 3.4, height: 1.3, a0: -0.6, a1: 0.1, lookH: 1.1 }),
        faceClose(f, { dur: 0.9, from: 1.9, to: 1.3, side: 0.2, height: hy }),
      ]);
      world.audio.play(sp.startSound || 'fearGaze', { volume: 0.6, pitch: 0.6 });
      tl.add(0.3, () => world.specialBanner(f, sp, sp.name));
      tl.add(0.95, () => maskOn(false));
      total = 1.55;
    }
    if (carry) carry.set(offset);

    let done = false;
    const cleanup = () => {
      aura.stop();
      world.scene.remove(light);
      if (carry) carry.reset();
      if (prop && prop.userData && prop.userData.lid) prop.userData.lid.rotation.y = 0; // relógio fechado de novo
      scrap.forEach((fn) => fn());
      scrap.length = 0;
      if (scene === 'watch') f.glowTint = null;
    };
    const finish = () => {
      if (done) return;
      done = true;
      if (lateCleanup) late = scrap.splice(0);
      cleanup();
      if (!epilogue) world.endCinematic();
      world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: tint, radius: 3, life: 0.5 });
      world.fx.burst(f.chestPos(), { count: 50, color: col, speed: 5, life: 0.7, size: 0.3 });
      const bonus = sp.bonusHealth || 0;
      const baseRig = f.rig;
      // sp.exhaust (Caíto — Ódio Suprimido, cânone: "ao término da explosão, ele fica exausto"): a forma com tempo acaba e
      // ele fica parado, ofegante, por sp.exhaust segundos
      const onEnd = sp.exhaust ? (g) => { g.notify('EXAUSTO', true); g.stun(sp.exhaust, 'breath'); } : null;
      transform(f, sp.form, { duration: sp.duration, health: f.health + bonus, bonusHealth: bonus, banner: sp.formBanner, onEnd });
      // o modelo base fica guardado para o próximo round: a máscara mostrada na cena tem que sair dele, senão o
      // personagem volta mascarado (a forma tem a máscara no próprio modelo)
      devolve(baseRig);
      f.invuln = Math.max(f.invuln, 0.8);
      f.energy = Math.max(f.energy, sp.energy ?? 40);
      // a aura da Intenção de Assassino (vermelha) fica em volta até o fim do round (os GIFs: contorno vermelho em
      // chamas); na Erin é o verde do Caos
      if (sp.redAura !== false && scene) {
        const red = world.fx.emitter({
          rate: 16,
          follow: () => new THREE.Vector3(f.pos.x + (Math.random() - 0.5) * 0.9, f.pos.y + 0.3 + Math.random() * 1.6, f.pos.z + (Math.random() - 0.5) * 0.9),
          particle: { color: tint, speed: 0.6, up: 1.4, spread: 0.3, life: 0.55, size: 0.2 },
        });
        f.addBuff({ type: 'killerIntent', time: Infinity, onEnd() { red.stop(); } });
      }
    };
    tl.add(transformAt ?? total - 0.1, () => {
      finish();
      if (!epilogue) return;
      // a troca de modelo (applyDef) descarta a sequência atual: o epílogo vira a sequência nova da forma, e é ELA que
      // encerra a cinematic (senão o mundo ficaria parado para sempre)
      const tick = epilogue();
      let et = 0;
      const rest = total - transformAt;
      const endLate = () => { late.forEach((fn) => fn()); late = []; };
      f.setState('special');
      f.seq = {
        update(dt) {
          et += dt;
          if (typeof tick === 'function') tick(dt);
          if (et >= rest) { endLate(); world.endCinematic(); return true; }
          return false;
        },
        cancel() { endLate(); world.endCinematic(); },
      };
    });
    tl.end(total);
    return {
      update: (dt) => {
        // acessório viajando das mãos até o rosto
        if (offsetTo) {
          tweenT += dt;
          const k = Math.min(1, tweenT / tweenDur);
          const e = k * k * (3 - 2 * k);
          offset.lerpVectors(offsetFrom, offsetTo, e);
          if (k >= 1) offsetTo = null;
        }
        if (carry && !done) carry.set(offset);
        // luz acompanha o rosto e vai para a cor/força pedida
        light.position.copy(head()).addScaledVector(fwd, 0.8);
        light.intensity += (lightTo - light.intensity) * Math.min(1, dt * 6);
        light.color.lerp(lightColor, Math.min(1, dt * 5));
        return tl.update(dt);
      },
      cancel: () => {
        cleanup();
        world.endCinematic();
        if (!done) devolve(f.rig); // cena interrompida: não fica mascarado sem transformar
      },
    };
  },
};

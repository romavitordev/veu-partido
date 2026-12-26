import * as THREE from 'three';
import { buildModel } from '../models/index.js';
import { disposeRigResources } from '../models/glbRig.js';
import { Animator } from '../anim/Animator.js';
import { buildNpcModel, ensureNpcModels } from '../models/npcRig.js';

// RETRATOS SEM CONGELAR A PÁGINA (dono, 2026-12-07: "enquanto a porcentagem de download está sendo exibida, os controles
// ficam bloqueados"): medido no navegador, os ~90 retratos levavam ~6 s SEGUIDOS na thread principal (bem mais em PC
// fraco) — nem o menu nem o controle respondiam. Agora sai um retrato por vez, devolvendo a vez ao navegador entre
// eles (o menu continua andando); onProgress(0..1) alimenta a tela de carregamento.
export async function renderPortraitsAsync(roster, renderer, opts = {}, { budget = 10, onProgress = null } = {}) {
  const out = {};
  let t0 = performance.now();
  for (let i = 0; i < roster.length; i++) {
    Object.assign(out, renderPortraits([roster[i]], renderer, opts));
    if (onProgress) onProgress((i + 1) / roster.length);
    if (performance.now() - t0 > budget) {
      await new Promise((r) => setTimeout(r, 0));
      t0 = performance.now();
    }
  }
  return out;
}

// Gera retratos dos personagens renderizando o modelo 3D uma vez (dataURL).
// Quando houver artes oficiais, basta trocar por <img> das artes.
export function renderPortraits(roster, renderer, { w = 300, h = 400, anim: animName = 'idle', animTime = 0.3, full = false, background = true, turn = 0.35 } = {}) {
  const target = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = null;
  scene.add(new THREE.HemisphereLight(0xc8b8ff, 0x201830, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(2, 3, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xa46bff, 2.5);
  rim.position.set(-3, 2, -3);
  scene.add(rim);
  const cam = new THREE.PerspectiveCamera(26, w / h, 0.1, 20);
  if (full) {
    // corpo inteiro (tela de vitória)
    cam.position.set(0.9, 1.3, 6.2);
    cam.lookAt(0, 1.0, 0);
  } else {
    cam.position.set(0.9, 1.5, 3.6);
    cam.lookAt(0, 1.15, 0);
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const pixels = new Uint8Array(w * h * 4);
  const out = {};
  const prevTarget = renderer.getRenderTarget();
  const prevClear = renderer.getClearAlpha();
  const prevClearColor = renderer.getClearColor(new THREE.Color());
  renderer.setClearColor(0x000000, 0);

  try {
    for (const def of roster) {
      // formas grandes (Deus da Morte = 2): a câmera afasta e sobe na mesma proporção
      const k = ((def.stats && def.stats.size) || 1) * ((!full && def.portrait && def.portrait.zoom) || 1); // zoom: modelos altos (os chifres do Portador do Trono)
      if (full) { cam.position.set(0.9 * k, 1.3 * k, 6.2 * k); cam.lookAt(0, 1.0 * k, 0); }
      else { cam.position.set(0.9 * k, 1.5 * k, 3.6 * k); cam.lookAt(0, 1.15 * k, 0); }
      cam.far = 20 * k;
      cam.updateProjectionMatrix();
      const rig = buildModel(def.model);
      try {
        const P = def.portrait; // a POSE própria do retrato (o Quibungo: de lado, curvado como um tigre, encarando)
        const anim = new Animator(rig, def.anims);
        anim.play((P && P.anim) || animName, { blend: 0 });
        anim.update(P && P.animTime != null ? P.animTime : animTime);
        rig.root.rotation.y = P && P.turn != null ? P.turn : turn;
        scene.add(rig.root);
        if (P && P.bones) posePortrait(rig, P.bones);
        // o CONTORNO de um acessório escondido (o pé de cabra da Mia fora do golpe) ficava aceso no retrato e virava uma
        // linha preta saindo do punho (dono, 2026-12-07); na luta o Fighter já esconde esses contornos
        rig.root.traverse((o) => {
          if (!o.userData || !o.userData.isOutline || !o.userData.source) return;
          for (let q = o.userData.source; q && q !== rig.root; q = q.parent) if (!q.visible) { o.visible = false; break; }
        });
        if (P && P.fit) {
          // enquadra o corpo inteiro pela caixa do modelo (a língua erguida, os braços compridos)
          rig.root.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(rig.root);
          const size = box.getSize(new THREE.Vector3());
          const c = box.getCenter(new THREE.Vector3());
          const half = THREE.MathUtils.degToRad(cam.fov / 2);
          const dist = (P.close ?? 1) * Math.max(size.y * 0.53 / Math.tan(half), (size.x * 0.53) / (Math.tan(half) * cam.aspect)) + size.z * 0.25; // close < 1: mais perto (as pontas dos braços do Carente saem do quadro)
          cam.position.set(c.x + dist * 0.12, c.y + size.y * 0.04, c.z + dist);
          cam.lookAt(c.x, c.y, c.z);
          cam.far = dist * 4;
          cam.updateProjectionMatrix();
        }
        // ENQUADRAMENTO pela altura real da cabeça (antes a câmera era fixa para todos e cortava a cabeça dos mais altos,
        // como o Kian): o busto vai de um pouco acima da cabeça (cabelo, chifres) até a cintura
        rig.root.updateMatrixWorld(true);
        const hd = rig.joints && rig.joints.hd;
        if (hd && !full && !(P && P.fit)) {
          const headY = hd.getWorldPosition(new THREE.Vector3()).y;
          const view = 2 * 3.6 * k * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); // altura visível na distância da câmera
          const yc = headY + 0.42 * k - view / 2; // o alto do quadro fica ~0,42 m acima do centro da cabeça (cabeças grandes, cabelo alto)
          cam.position.set(0.9 * k, yc + 0.35 * k, 3.6 * k);
          cam.lookAt(0, yc, 0);
        }
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(scene, cam);
        renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
        const img = ctx.createImageData(w, h);
        // WebGL lê de baixo para cima
        for (let y = 0; y < h; y++) {
          img.data.set(pixels.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
        }
        // o canvas é reaproveitado entre personagens: limpar antes, senão o fundo (semitransparente embaixo) deixava o
        // retrato anterior aparecer como um "fantasma" atrás do personagem
        ctx.clearRect(0, 0, w, h);
        if (background) paintBackground(ctx, w, h);
        const tmp = document.createElement('canvas');
        tmp.width = w;
        tmp.height = h;
        tmp.getContext('2d').putImageData(img, 0, 0);
        ctx.drawImage(tmp, 0, 0);
        out[def.id] = canvas.toDataURL('image/png');
      } finally {
        scene.remove(rig.root);
        disposeRigResources(rig.root);
      }
    }
    return out;
  } finally {
    try {
      renderer.setRenderTarget(prevTarget);
    } finally {
      try {
        renderer.setClearColor(prevClearColor, prevClear);
      } finally {
        target.dispose();
      }
    }
  }
}

// gira ossos do retrato em eixos do MUNDO: [osso, eixo, ângulo]; eixo 'up' (vertical), 'side' (o lado do corpo, para
// curvar para a frente) ou 'fwd' (para onde o corpo olha, para inclinar de lado)
export function posePortrait(rig, bones) {
  rig.root.updateMatrixWorld(true);
  const rq = rig.root.getWorldQuaternion(new THREE.Quaternion());
  const AX = {
    up: new THREE.Vector3(0, 1, 0),
    side: new THREE.Vector3(1, 0, 0).applyQuaternion(rq),
    fwd: new THREE.Vector3(0, 0, 1).applyQuaternion(rq),
  };
  for (const [name, ax, ang] of bones) {
    const b = rig.joints && rig.joints[name];
    if (!b) continue;
    b.updateMatrixWorld(true);
    const qw = b.getWorldQuaternion(new THREE.Quaternion());
    const pw = b.parent.getWorldQuaternion(new THREE.Quaternion());
    const turn = new THREE.Quaternion().setFromAxisAngle(AX[ax], ang);
    b.quaternion.copy(pw.invert().multiply(turn).multiply(qw));
    b.updateMatrixWorld(true);
  }
}

// Retrato de um NPC feito no Blender (um modelo fora do elenco jogável), usado no carregamento das fases de ondas.
// zoom < 1: mais perto (o bicho de patas compridas); ergue: a câmera mais alta; mira: o ponto olhado, em frações do tamanho [lado, altura]; pose(rig)
export async function renderNpcPortrait(id, renderer, { w = 300, h = 400, turn = 0.35, zoom = 1, ergue = 0.08, mira = [0, 0], noOutline = ['vein', 'fang', 'claw', 'gum', 'maw', 'spine', 'glow'], pose = null } = {}) {
  await ensureNpcModels([id]);
  const rig = buildNpcModel(id, { outline: 0.016, noOutline });
  if (!rig) return null;

  const target = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xc8b8ff, 0x201830, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(2, 3, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xa46bff, 2.5);
  rim.position.set(-3, 2, -3);
  scene.add(rim);
  const root = rig.root;
  pose?.(rig);
  root.rotation.y = turn;
  scene.add(root);
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const span = Math.max(size.x, size.y, size.z, 1);
  const cam = new THREE.PerspectiveCamera(28, w / h, 0.1, span * 8);
  const distance = (span * 0.62 * zoom) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  center.x += mira[0] * size.x; center.y += mira[1] * size.y;
  cam.position.set(center.x + distance * 0.16, center.y + size.y * ergue, center.z + distance);
  cam.lookAt(center.x, center.y, center.z);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const pixels = new Uint8Array(w * h * 4);
  const prevTarget = renderer.getRenderTarget();
  const prevClear = renderer.getClearAlpha();
  const prevClearColor = renderer.getClearColor(new THREE.Color());
  renderer.setClearColor(0x000000, 0);
  try {
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) img.data.set(pixels.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    paintBackground(ctx, w, h);
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    tmp.getContext('2d').putImageData(img, 0, 0);
    ctx.drawImage(tmp, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClearColor, prevClear);
    target.dispose();
    // buildNpcModel compartilha a geometria do GLB em cache com os NPCs da luta; aqui só liberamos materiais da instância.
    const materials = new Set();
    root.traverse((o) => {
      if (!o.material) return;
      for (const material of Array.isArray(o.material) ? o.material : [o.material]) materials.add(material);
    });
    for (const material of materials) material.dispose();
  }
}

// fundo ÚNICO para todos (v4.2.0, identidade VÉU PARTIDO — antes era a cor da equipe e a grade ficava colorida demais):
// preto arroxeado, o brilho roxo do Outro Lado atrás do personagem e uma linha carmesim no chão
function paintBackground(ctx, w, h) {
  const grd = ctx.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#24133a');
  grd.addColorStop(0.6, '#150c22');
  grd.addColorStop(1, '#0a0610');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, w, h);
  const rad = ctx.createRadialGradient(w / 2, h * 0.34, 0, w / 2, h * 0.34, Math.max(w, h) * 0.55);
  rad.addColorStop(0, '#8a4ce07a');
  rad.addColorStop(1, '#8a4ce000');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);
  const floor = ctx.createRadialGradient(w / 2, h, 0, w / 2, h, w * 0.6);
  floor.addColorStop(0, '#c8183a40');
  floor.addColorStop(1, '#c8183a00');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 0, w, h);
}

// um retrato em GRUPO (a tela de carregamento de uma fase sem chefe único, como as Assombrações do Samhain; dono,
// 2026-11-19: "faltou as imagens das assombrações na tela de carregamento, pode ter umas 3 juntas"): os modelos lado a
// lado, o do meio um passo à frente, no mesmo fundo dos retratos. `roots`: objetos já montados (o chamador os descarta).
// layout: false = quem chamou já posicionou cada um (bichos de tamanhos diferentes); camX: a câmera de lado
export function renderGroupPortrait(roots, renderer, { w = 300, h = 400, top = 2.3, bottom = 0.9, layout = true, camX = 0.25 } = {}) {
  const target = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xc8b8ff, 0x201830, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(2, 3, 4);
  const rim = new THREE.DirectionalLight(0xa46bff, 2.5);
  rim.position.set(-3, 2, -3);
  scene.add(key, rim);
  const n = roots.length;
  roots.forEach((r, i) => {
    if (layout) {
      const off = n > 1 ? i / (n - 1) - 0.5 : 0; // -0,5 … 0,5
      r.position.set(off * 0.9, 0, Math.abs(off) < 0.01 ? 0.35 : -0.25);
      r.rotation.y = -off * 0.9;
    }
    scene.add(r);
  });
  const cam = new THREE.PerspectiveCamera(26, w / h, 0.1, 30);
  const mid = (top + bottom) / 2;
  const dist = ((top - bottom) / 2) / Math.tan(THREE.MathUtils.degToRad(13)) + 1.4;
  cam.position.set(camX, mid + 0.2, dist);
  cam.lookAt(0, mid, 0);
  const prevTarget = renderer.getRenderTarget();
  const prevClear = renderer.getClearAlpha();
  const prevClearColor = renderer.getClearColor(new THREE.Color());
  renderer.setClearColor(0x000000, 0);
  try {
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, cam);
    const pixels = new Uint8Array(w * h * 4);
    renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) img.data.set(pixels.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    paintBackground(ctx, w, h);
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    tmp.getContext('2d').putImageData(img, 0, 0);
    ctx.drawImage(tmp, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    for (const r of roots) scene.remove(r);
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClearColor, prevClear);
    target.dispose();
  }
}

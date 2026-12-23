// OS PRINTS DA PÁGINA SOBRE (dev): lutas de verdade, com o HUD desligado, fotografadas no meio do golpe. No console do
// `npm run dev`: const A = await import('/src/dev/aboutShots.js'); A.sheet(await A.reel('luta'))  // escolher o quadro
//   await A.save('luta', (await A.reel('luta'))[1])  → public/previas/tmp_luta.webp (mover para public/sobre/ em 800 e 480 px)
import { T } from './testkit.js';
import { transform } from '../combat/forms.js';

const W = 1280, H = 720;
// a câmera de lado, perto, entre os dois (side: de que lado; back: distância)
const beside = (back, h, look, side = 1) => (cam, a, b) => {
  const mx = (a.pos.x + b.pos.x) / 2, mz = (a.pos.z + b.pos.z) / 2;
  const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, l = Math.hypot(dx, dz) || 1;
  cam.position.set(mx - (dz / l) * back * side - (dx / l) * 0.8, h, mz + (dx / l) * back * side - (dz / l) * 0.8);
  cam.fov = 40; cam.updateProjectionMatrix();
  cam.lookAt(mx, look, mz);
};
// a câmera no rosto de quem age
const face = (cam, a) => {
  const y = 1.62;
  cam.position.set(a.pos.x + Math.sin(a.yaw - 0.55) * 1.9, y, a.pos.z + Math.cos(a.yaw - 0.55) * 1.9);
  cam.fov = 34; cam.updateProjectionMatrix();
  cam.lookAt(a.pos.x, y + 0.04, a.pos.z);
};

export const SCENES = {
  // a = quem age, b = quem sofre; act: o que faz (roda antes de cada quadro, com o número dele); from/to/every: os fotografados
  luta: { a: 'gaius', b: 'raziel', arena: 'coliseu', dist: 1.5, tick: (f) => T.set(0, f % 14 < 4 ? { ranged: true } : {}), from: 12, to: 32, every: 4, cam: beside(3.6, 1.25, 1.1) },
  hipnose: { a: 'carnical', b: 'joui', arena: 'tipora', dist: 3, act: (m, a) => a.trySpecial(), from: 136, to: 166, every: 5 },
  aberto: { a: 'dante', b: 'arthur', arena: 'coliseu', dist: 5, act: (m, a) => { transform(a, 'dante_aberto'); }, from: 10, to: 70, every: 20, cam: face, raw: true },
};

export async function reel(name, over = {}) {
  const S = { ...SCENES[name], ...over };
  const g = window.__game;
  await g.load([S.a, S.b], S.arena);
  const [m, a, b] = T.setup(S.a, S.b, S.dist, S.arena);
  a.energy = a.maxEnergy;
  if (a.cooldowns) a.cooldowns.special = 0;
  const r = g.renderer;
  const out = [];
  S.act?.(m, a, b);
  for (let f = 0; f <= S.to; f++) {
    S.tick?.(f);
    g.step(1);
    if (f < S.from || (f - S.from) % S.every) continue;
    if (S.cam) S.cam(m.world.camera, a, b);
    // raw: sem o pós-processamento (de muito perto, a sombra de contato mancha o rosto)
    if (S.raw) { r.setRenderTarget(null); r.render(m.world.scene, m.world.camera); } else m.world.render();
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
    c.getContext('2d').drawImage(r.domElement, 0, 0, W, H);
    c.dataset.f = f;
    out.push(c);
  }
  return out;
}

export function sheet(list, cols = 4) {
  document.getElementById('__fases')?.remove();
  const box = Object.assign(document.createElement('div'), { id: '__fases' });
  box.style.cssText = `position:fixed;inset:0;z-index:99999;background:#111;display:grid;grid-template-columns:repeat(${cols},1fr);gap:3px;align-content:start;overflow:auto;color:#fff;font:11px sans-serif`;
  for (const c of list) { const d = document.createElement('div'); c.style.width = '100%'; d.append(c, c.dataset.f || ''); box.append(d); }
  document.body.append(box);
  return list.length;
}

export async function save(name, canvas) {
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/webp', 0.95));
  return (await fetch(`/__bake/previas/tmp_${name}.webp`, { method: 'POST', body: blob })).status;
}

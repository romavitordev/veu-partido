// MEDIDOR DE DESEMPENHO (dev, 2026-12-22): a MESMA cena desenhada N vezes seguidas com cada configuração, esperando a placa
// de vídeo terminar (readPixels). Serve para comparar antes/depois e achar o que mais pesa; não faz parte do jogo.
//   const B = await import('/src/dev/bench.js'); await B.fight('mansao_luta'); B.cost(); B.sim()
//   await B.dungeon('santo_berco'); B.cost()
import * as THREE from 'three';
import { newAttempt } from '../pve/save.js';

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const game = () => window.__game;

async function ready(ok) {
  const g = game();
  for (let w = 0; w < 350 && !ok(); w++) {
    if (g.state === 'loading' && g.screen?.go) { try { g.screen.go(); } catch { /* carregando */ } }
    await pause(100);
  }
  return ok();
}

export async function dungeon(id = 'santo_berco', charId = 'arthur') {
  const g = game();
  g.pve.data.attempt = newAttempt({ charId, team: [], difficulty: 'normal', dungeon: id });
  g.pve.startDungeon();
  await ready(() => g.state === 'fight' && g.match?.isDungeon && g.match.player);
  g.step(240);
  return g.state;
}

export async function fight(arenaId = 'mansao_luta', a = 'arthur', b = 'joui') {
  const g = game();
  await g.load([a, b], arenaId);
  const m = g.quick(a, b, true, arenaId);
  for (let i = 0; i < 30 && m.phase === 'intro'; i++) g.step(60);
  await pause(200);
  return m.phase;
}

const worldOf = (m) => m.world || m.w;

// tempo por quadro (ms): `cpu` = montar as chamadas; `total` = até a placa terminar
export function measure(n = 40, w = 1920, h = 1080, pr = null) {
  const m = game().match;
  const r = worldOf(m).renderer;
  const gl = r.getContext();
  const px = new Uint8Array(4);
  const pr0 = r.getPixelRatio();
  const s0 = r.getSize(new THREE.Vector2());
  if (pr) r.setPixelRatio(pr);
  r.setSize(w, h, false);
  const P = worldOf(m).post; // a do jogo (importar de novo aqui daria outra cópia do módulo no servidor de desenvolvimento)
  P.level = null; P.sync(); P.setSize(w, h);
  const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  for (let i = 0; i < 6; i++) m.render();
  sync();
  r.info.autoReset = false; r.info.reset();
  m.render();
  const calls = r.info.render.calls; const tris = r.info.render.triangles;
  r.info.autoReset = true;
  sync();
  const t0 = performance.now();
  let cpu = 0;
  for (let i = 0; i < n; i++) { const a = performance.now(); m.render(); cpu += performance.now() - a; }
  sync();
  const total = (performance.now() - t0) / n;
  r.setPixelRatio(pr0); r.setSize(s0.x, s0.y, false);
  P.setSize(s0.x, s0.y);
  return { total: +total.toFixed(2), cpu: +(cpu / n).toFixed(2), calls, tris: Math.round(tris / 1000) };
}

// o custo de cada coisa: desliga UMA por vez a partir da configuração de agora
export function cost({ n = 40, pr = 2, w = 1920, h = 1080 } = {}) {
  const G = worldOf(game().match).post.profile();
  const r = worldOf(game().match).renderer;
  const scene = worldOf(game().match).scene;
  const out = {};
  const run = (name, patch, p = pr) => {
    const old = { ...G };
    Object.assign(G, patch);
    out[name] = measure(n, w, h, p);
    Object.assign(G, old);
  };
  run('atual', {});
  run('sem AO', { ao: false });
  run('sem MSAA', { antialias: false });
  run('bloom metade', { post: 'light' });
  run('sem pós', { post: 'off' });
  const auto = r.shadowMap.autoUpdate;
  r.shadowMap.autoUpdate = false; run('sombra parada', {}); r.shadowMap.autoUpdate = auto;
  const hid = [];
  scene.traverse((o) => { if (o.userData.isOutline && o.visible) { o.visible = false; hid.push(o); } });
  run('sem contorno', {});
  hid.forEach((o) => { o.visible = true; });
  run('resolução 1,5', {}, 1.5);
  run('resolução 1', {}, 1);
  const P = worldOf(game().match).post; P.level = null; P.sync();
  return out;
}

// custo da simulação (ms por quadro de 1/60 s)
export function sim(n = 240) {
  const t0 = performance.now();
  game().step(n);
  return +((performance.now() - t0) / n).toFixed(2);
}

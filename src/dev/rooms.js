// VISTORIA DAS SALAS do Outro Lado (dev): cada sala da fase numa foto, com luz de vistoria (survey) ou a luz do jogo.
//   const R = await import('/src/dev/rooms.js'); await R.rooms('estrangeiro', { only: ['sino'], survey: false })
import { Explorer } from '../game/Explorer.js';
import { preloadPveArena } from '../arena/index.js';
import { DUNGEONS } from '../pve/dungeons.js';
import { isSpotFree } from '../combat/positioning.js';

export async function rooms(dungeon, { only = null, from = 0, n = 12, survey = true, w = 355, h = 237, corner = 0 } = {}) {
  const D = DUNGEONS[dungeon];
  await preloadPveArena(D.arena);
  const all = Object.values(D).find((v) => v && typeof v === 'object' && Object.values(v).some((x) => x && x.rects)) || {};
  const g = window.__game;
  const ex = new Explorer({ renderer: g.renderer, audio: { setAcoustics() {}, play() {} }, input: g.input, root: document.createElement('div'), arenaId: D.arena });
  const S = ex.world.scene;
  if (survey) {
    S.fog = null;
    let L = null;
    S.traverse((o) => { if (o.isHemisphereLight || o.isAmbientLight || (!L && o.isLight)) L = o; });
    if (L) { L.intensity = 3.2; L.color.set(0xffffff); if (L.groundColor) L.groundColor.set(0x887766); }
  }
  const box = document.getElementById('__lineup') || document.body.appendChild(Object.assign(document.createElement('div'), { id: '__lineup' }));
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;display:flex;flex-wrap:wrap;gap:2px;overflow:auto;color:#fff;font:12px sans-serif;align-content:flex-start';
  box.innerHTML = '';
  const cam = ex.world.camera;
  const info = {};
  for (const [k, R] of Object.entries(all).filter(([id, v]) => v.rects && (!only || only.includes(id))).slice(from, from + n)) {
    const q = R.rects[0];
    const [x0, x1] = corner % 2 ? [q.maxX - 0.5, q.minX * 0.65 + q.maxX * 0.35] : [q.minX + 0.5, q.minX * 0.35 + q.maxX * 0.65];
    const [z0, z1] = corner > 1 ? [q.minZ + 0.5, q.minZ * 0.35 + q.maxZ * 0.65] : [q.maxZ - 0.5, q.minZ * 0.65 + q.maxZ * 0.35];
    cam.fov = 70;
    cam.aspect = w / h;
    cam.position.set(x0, 2.4, z0);
    cam.lookAt(x1, 1, z1);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    for (let i = 0; i < 3; i++) if (ex.world.arena.update) ex.world.arena.update(0.05);
    g.renderer.info.autoReset = true;
    g.renderer.render(S, cam);
    info[k] = [g.renderer.info.render.calls, g.renderer.info.render.triangles];
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    c.getContext('2d').drawImage(g.renderer.domElement, 0, 0, w, h);
    const d = document.createElement('div');
    d.append(c, document.createElement('br'), k);
    box.append(d);
  }
  return info;
}

// dá para chegar? De cada entrada, anda pela sala em passos de 25 cm (corpo de 0,5 m) e mede a distância até cada porta,
// baú e gaveta. Devolve só o que ficou longe demais e a parte livre da sala.
export async function reach(dungeon) {
  const D = DUNGEONS[dungeon];
  await preloadPveArena(D.arena);
  const g = window.__game;
  const ex = new Explorer({ renderer: g.renderer, audio: { setAcoustics() {}, play() {} }, input: g.input, root: document.createElement('div'), arenaId: D.arena });
  const A = ex.world.arena;
  const out = {};
  for (const [id, R] of Object.entries(D.modules || {})) {
    if (!R.rects || !R.entry) continue;
    const S = 0.25;
    const key = (i, j) => `${i},${j}`;
    const ok = (i, j) => R.rects.some((q) => i * S >= q.minX && i * S <= q.maxX && j * S >= q.minZ && j * S <= q.maxZ) && isSpotFree(A, i * S, j * S, 0.42);
    const start = [Math.round(R.entry.x / S), Math.round(R.entry.z / S)];
    const seen = new Set([key(...start)]);
    const todo = [start];
    while (todo.length) {
      const [i, j] = todo.pop();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = key(i + a, j + b);
        if (!seen.has(k) && ok(i + a, j + b)) { seen.add(k); todo.push([i + a, j + b]); }
      }
    }
    const cells = [...seen].map((k) => k.split(',').map((v) => v * S));
    const far = [];
    const test = (name, p, max) => { const d = Math.min(...cells.map(([x, z]) => Math.hypot(x - p.x, z - p.z))); if (d > max) far.push(`${name} ${d.toFixed(1)}`); };
    for (const [k, e] of Object.entries(R.exits || {})) test(k, e, 1.3);
    (R.chests || []).forEach((c, i) => test(`bau${i}`, c, 1.5));
    (R.drawers || []).forEach((c, i) => test(`gaveta${i}`, c, 1.6));
    const area = R.rects.reduce((s, q) => s + (q.maxX - q.minX) * (q.maxZ - q.minZ), 0);
    out[id] = { entrada: ok(...start), livre: +((cells.length * S * S) / area).toFixed(2), ...(far.length && { longe: far }) };
  }
  return out;
}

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

// OS INTERIORES DA VILA de Santo Berço (Ferraria e Taverna) em vários ângulos, com a luz do jogo.
//   await R.interiors()  → { ferraria: [chamadas, triângulos], … }
export async function interiors({ w = 540, h = 400, exposure = 1 } = {}) {
  const { createInterior, INTERIORS } = await import('../pve/vilaInteriors.js');
  const THREE = await import('three');
  const g = window.__game;
  const box = document.getElementById('__lineup') || document.body.appendChild(Object.assign(document.createElement('div'), { id: '__lineup' }));
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;display:flex;flex-wrap:wrap;gap:2px;overflow:auto;align-content:flex-start';
  box.innerHTML = '';
  const info = {};
  const shots = { ferraria: [[0.5, 2.3, 3.6, -1.2, 1, -3], [5, 2.6, 3.4, -4, 0.8, -1.5]], taverna: [[0.5, 2.3, 4, -0.5, 1, -4], [5.5, 2.6, 4, -5, 0.8, 0]] };
  for (const id of Object.keys(shots)) {
    const S = new THREE.Scene();
    const A = createInterior(id);
    A.build(S);
    const O = INTERIORS[id].origin;
    for (const [x, y, z, tx, ty, tz] of shots[id]) {
      const cam = new THREE.PerspectiveCamera(62, w / h, 0.1, 80);
      cam.position.set(O.x + x, y, O.z + z);
      cam.lookAt(O.x + tx, ty, O.z + tz);
      const old = g.renderer.toneMappingExposure;
      g.renderer.toneMappingExposure = old * exposure;
      g.renderer.info.autoReset = true;
      g.renderer.render(S, cam);
      g.renderer.toneMappingExposure = old;
      info[id] = [g.renderer.info.render.calls, g.renderer.info.render.triangles];
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
      c.getContext('2d').drawImage(g.renderer.domElement, 0, 0, w, h);
      box.append(c);
    }
  }
  return info;
}

// PEÇAS SOLTAS (portas, armário, baús e poções de cada fase) numa prateleira só: await R.pieces()
export async function pieces({ w = 1060, h = 620 } = {}) {
  const THREE = await import('three');
  const { chestModel, pickupModel } = await import('../pve/lootModels.js');
  const { RoomDoor } = await import('../pve/roomDoors.js');
  const { Closet } = await import('../pve/espreitador.js');
  const g = window.__game;
  const S = new THREE.Scene();
  S.background = new THREE.Color(0x2a2830);
  S.add(new THREE.HemisphereLight(0xfff0e0, 0x40383a, 1.6));
  const sun = new THREE.DirectionalLight(0xffe0b0, 2.2);
  sun.position.set(-3, 5, 4);
  S.add(sun);
  const skins = [null, 'mansao', 'escola', 'tipora', 'sertao', 'vigilia', 'torre'];
  skins.forEach((k, i) => {
    const p = pickupModel('heal', k);
    p.scale.setScalar(1.6);
    p.position.set(-3 + i, 0.5, 2.2);
    S.add(p);
    const c = chestModel(k || 'mansao');
    const o = c.isObject3D ? c : c.group;
    o.position.set(-3.6 + i * 1.2, 0, 1);
    S.add(o);
  });
  const world = { scene: S, audio: { play() {} }, fx: new Proxy({}, { get: () => () => {} }), after() {}, arena: { colliders: [] }, time: 0 };
  const err = [];
  const tryAdd = (fn) => { try { fn(); } catch (e) { err.push(e.message); } };
  tryAdd(() => new RoomDoor(world, { x: -2.4, z: -1.2, face: 0, w: 1.3 }, {}));
  tryAdd(() => new RoomDoor(world, { x: 0, z: -1.2, face: 0, w: 1.3 }, { open: 1 }));
  if (Closet) tryAdd(() => { const c = new Closet(world, {}, { x: 2.6, z: -1.2, yaw: 0, face: 0 }, 0); if (c.group && !c.group.parent) S.add(c.group); });
  const cam = new THREE.PerspectiveCamera(42, w / h, 0.1, 80);
  cam.position.set(0, 2.4, 7);
  cam.lookAt(0, 0.8, 0);
  g.renderer.render(S, cam);
  const box = document.getElementById('__lineup') || document.body.appendChild(Object.assign(document.createElement('div'), { id: '__lineup' }));
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111';
  box.innerHTML = '';
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  c.getContext('2d').drawImage(g.renderer.domElement, 0, 0, w, h);
  box.append(c);
  return err;
}

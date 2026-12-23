// AS IMAGENS DA ESCOLHA DE FASE do Outro Lado (dono, 2026-12-23): o cenário DE VERDADE da fase com o chefe ou as criaturas
// dela, no desenho do jogo (luz, contorno e pós-processamento). A página Sobre usa as mesmas. Refazer quando um cenário ou
// um chefe mudar, no console do `npm run dev`:
//   const P = await import('/src/dev/phaseArt.js'); await P.bake()            // todas → public/previas/fase_<id>.webp
//   document.body.append(await P.shoot('tipora'))                              // só olhar uma
import * as THREE from 'three';
import { Explorer } from '../game/Explorer.js';
import { preloadPveArena } from '../arena/index.js';
import { ensureModels, buildModel } from '../models/index.js';
import { ensureNpcModels, preloadNpcModels, buildNpcModel } from '../models/npcRig.js';
import { buildAssombracao } from '../models/assombracao.js';
import { Animator } from '../anim/Animator.js';
import { posePortrait } from '../ui/portraits.js';
import { DUNGEONS, DUNGEON_ORDER } from '../pve/dungeons.js';
import { stillMob, stillWorld } from './mobSheet.js';
import espreitador from '../characters/bosses/espreitador.js';
import degolificada from '../characters/bosses/degolificada.js';
import estrangeiro from '../characters/bosses/estrangeiro.js';
import amigo from '../characters/bosses/amigo.js';
import quibungo from '../characters/quibungo.js';

const DEFS = { espreitador, degolificada, estrangeiro, amigo, quibungo };

// cam/look: a câmera; fov; mist: a neblina da fase; cast: quem aparece — boss (lutador), mob (src/dev/mobSheet.js), npc ou
// assombracao; at = [x, z], face = para onde olha ('cam' ou radianos); lights = [cor, força, x, y, z, alcance]
export const PHASES = {
  degolificada: { // no corredor da escola, com a neblina atrás
    cam: [-18.8, 1.35, 0.7], look: [-10, 1.45, -0.1], fov: 42, mist: true,
    cast: [{ boss: 'degolificada', at: [-14.6, -0.1], face: 'cam', anim: 'idle', time: 0.5 }],
    lights: [[0xbfd4c8, 14, -17.4, 2.6, 1.8, 9], [0x9fd0c8, 60, -12.6, 2.7, -0.3, 9], [0xc02020, 22, -11.5, 1.4, -1.6, 8]],
  },
  espreitador: { // no quarto, o covil dele
    cam: [47.4, 1.45, 5.4], look: [49.6, 1.5, -6], fov: 42,
    cast: [{ boss: 'espreitador', at: [48.6, 1.2], face: 'cam', anim: 'idle', time: 0.4 }],
    lights: [[0xffd9a0, 12, 47, 3, 4.6, 8], [0xffb060, 45, 50, 3.2, -6.2, 11], [0x7a5cff, 25, 51.6, 2.8, -1, 8]],
  },
  tipora: {
    cam: [-2.2, 1.5, 9.5], look: [0.6, 2.6, -14], fov: 46,
    cast: [
      { boss: 'amigo', at: [0, 3.2], face: 'cam' },
      { mob: 'tinta', at: [-3.6, 4.6], face: 0.7 }, { mob: 'javali', at: [2.5, 3.9], face: -0.7 },
    ],
    lights: [[0xffc890, 14, -2, 3.4, 8, 12], [0xff9040, 30, 1.6, 4, -0.5, 9]],
  },
  estrangeiro: { // na Sala do Sino
    cam: [75, 1.5, 5.2], look: [82.6, 2.25, -2.2], fov: 48,
    cast: [{ boss: 'estrangeiro', at: [78.1, 2.5], face: 'cam' }, { mob: 'rastropoda', at: [83.4, 2.6], face: -0.9 }],
    lights: [[0xe0ffd0, 16, 76, 2.8, 5, 8], [0x5aff6a, 40, 80, 3.4, -0.4, 9]],
  },
  sertao: {
    cam: [-1.5, 1.2, 10.5], look: [0.8, 2.6, -10], fov: 48,
    cast: [{ boss: 'quibungo', at: [1.4, 4.6], face: 'cam', turn: -0.6 }, { mob: 'felino', at: [-2.9, 5.6], face: 0.7 }],
    lights: [[0xbfd0ff, 20, -1, 3.6, 8, 12]],
  },
  samhain: { // as Assombrações em volta da Chama de Proteção
    cam: [-1.2, 1.5, 21], look: [-0.6, 3.6, 0], fov: 50,
    cast: [
      { ghost: ['Palha', 'Raizes'], at: [0.9, 17.6], face: 'cam', turn: -0.4 }, { ghost: ['Manto', 'Corvo'], at: [3.4, 13.4], face: 'cam', turn: -0.5 },
      { ghost: ['Manto', 'Bode'], at: [-3.4, 16.4], face: 'cam', turn: 0.4 },
    ],
    lights: [[0xbfe8ff, 34, -0.8, 2.4, 20.6, 10], [0xffb050, 50, -0.6, 3.6, 13.6, 9]],
  },
  santo_berco: { // a vaca Jennifer no pasto e as Criaturas do Lodo saindo da mata
    cam: [38.4, 1.6, 0.6], look: [43, 1.75, -9], fov: 50,
    cast: [
      { npc: 'jennifer', at: [41.8, -6], face: 0.1 }, { mob: 'cavalo', at: [45.6, -6.4], face: 'cam' },
      { mob: 'nidere', at: [43.2, -2.6], face: -0.7 }, { mob: 'vulto', at: [38.6, -4.4], face: 0.7 },
    ],
    lights: [[0xffd8a0, 9, 40.4, 2.4, -1.2, 9], [0x9a6aff, 45, 43, 3.2, -9.4, 11]],
  },
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function actor(c, world) {
  if (c.ghost) return buildAssombracao({ outfit: c.ghost[0], mask: c.ghost[1] }).root;
  if (c.npc) {
    const m = buildNpcModel(c.npc, { outline: 0.012, noOutline: ['glow'] });
    const scar = m.joint('cicatriz');
    if (scar) scar.visible = false;
    return m.root;
  }
  if (c.mob) return stillMob(c.mob, world, c).model.root;
  const def = DEFS[c.boss];
  const P = def.portrait || {};
  const rig = buildModel(def.model);
  const anim = new Animator(rig, def.anims);
  anim.play(c.anim || P.anim || 'idle', { blend: 0 });
  anim.update(c.time ?? 0.4);
  if (P.bones) posePortrait(rig, P.bones);
  rig.root.scale.multiplyScalar(def.stats?.size || 1);
  return rig.root;
}

export async function shoot(id, over = {}, { w = 960, h = 540 } = {}) {
  const S = { ...PHASES[id], ...over };
  const g = window.__game;
  const r = g.renderer;
  const arenaId = DUNGEONS[id].arena;
  await Promise.all([preloadPveArena(arenaId), ensureNpcModels(['jennifer', 'assombracao']), preloadNpcModels(),
    ensureModels(S.cast.filter((c) => c.boss).map((c) => DEFS[c.boss].model))]);
  const ex = new Explorer({ renderer: r, audio: new Proxy({}, { get: () => () => {}, set: () => true }), input: g.input, root: document.createElement('div'), arenaId });
  const { scene, arena, camera } = ex.world;
  const size = r.getSize(new THREE.Vector2());
  const ratio = r.getPixelRatio();
  try {
    camera.position.set(...S.cam);
    camera.fov = S.fov || 48;
    camera.aspect = w / h;
    camera.lookAt(...S.look);
    camera.updateProjectionMatrix();
    const main = S.cast[0].at;
    if (arena.focus !== undefined) arena.focus = { x: main[0], z: main[1] };
    if (S.mist) { // a neblina da própria fase (Dungeon.updateMist)
      const M = DUNGEONS[id].mist.to;
      scene.fog = new THREE.FogExp2(M.color, M.density);
      scene.background = new THREE.Color(M.color);
    }
    const fake = stillWorld(scene);
    for (const c of S.cast) {
      const root = actor(c, fake);
      const y = arena.groundAt ? arena.groundAt(c.at[0], c.at[1], 1) : 0;
      root.position.x = c.at[0]; root.position.z = c.at[1];
      root.position.y += (Number.isFinite(y) ? y : 0) + (c.y || 0);
      root.rotation.y = c.face === 'cam' ? Math.atan2(S.cam[0] - c.at[0], S.cam[2] - c.at[1]) + (c.turn || 0) : c.face || 0;
      if (c.scale) root.scale.multiplyScalar(c.scale);
      scene.add(root);
    }
    for (const [color, power, x, y, z, far] of S.lights || []) {
      const L = new THREE.PointLight(color, power, far, 1.4);
      L.position.set(x, y, z);
      scene.add(L);
    }
    r.setPixelRatio(1);
    r.setSize(w, h, false);
    for (let i = 0; i < 12; i++) { arena.update(0.12); ex.world.fx.update(0.12); }
    let c = null;
    for (let i = 0; i < 4; i++) { // o 1º quadro ainda compila os materiais
      ex.world.render();
      c = Object.assign(document.createElement('canvas'), { width: w, height: h });
      c.getContext('2d').drawImage(r.domElement, 0, 0, w, h);
      await wait(120);
    }
    return c;
  } finally {
    r.setPixelRatio(ratio);
    r.setSize(size.x, size.y, false);
    ex.dispose();
  }
}

export async function bake(ids = DUNGEON_ORDER) {
  const out = {};
  for (const id of ids) {
    const blob = await new Promise(async (ok) => (await shoot(id)).toBlob(ok, 'image/webp', 0.84));
    const res = await fetch(`/__bake/previas/fase_${id}.webp`, { method: 'POST', body: blob });
    if (!res.ok) throw new Error(`${id}: ${res.status}`);
    out[id] = Math.round(blob.size / 1024);
  }
  return out;
}

// para olhar todas juntas (ou só algumas) por cima do jogo
export async function sheet(ids = DUNGEON_ORDER, over = {}) {
  document.getElementById('__fases')?.remove();
  const box = Object.assign(document.createElement('div'), { id: '__fases' });
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;display:grid;grid-template-columns:1fr 1fr;gap:4px;align-content:start;overflow:auto';
  document.body.append(box);
  const errors = [];
  for (const id of ids) {
    try { const c = await shoot(id, over[id]); c.style.width = '100%'; box.append(c); } catch (e) { errors.push(`${id}: ${e.stack?.slice(0, 300)}`); }
  }
  return errors;
}

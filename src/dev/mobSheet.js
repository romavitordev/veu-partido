// A FOLHA DOS MOBS (só no `npm run dev`): todos os inimigos comuns lado a lado, na pose de jogo, para comparar com as
// artes da wiki. Console de npcs.html: await (await import('/src/dev/mobSheet.js')).mobSheet(['nidere', 'vulto'], { yaw: 0.6 })
import * as THREE from 'three';
import { preloadNpcModels } from '../models/npcRig.js';
import { Marionette, BloodZombie, InkZombie } from '../combat/npcs.js';
import { ExistidoMorte, InkBeast, InkSnake } from '../combat/beasts.js';
import { Vulto, ZumbiLodo, LodoBeast, LodoSnake } from '../combat/lodoBeasts.js';
import { Luzidio } from '../combat/luzidioFoe.js';
import { AraraBeast, FelinoBeast, FelinoInfernal } from '../combat/sertaoBeasts.js';
import { Assombracao } from '../combat/assombracao.js';
import { Rastropoda, Bilu } from '../combat/alheios.js';

const MAKE = {
  zumbi: [BloodZombie], forte: [BloodZombie, { strong: true }], tinta: [InkZombie, { kind: 'camisa' }], tintaB: [InkZombie, { kind: 'regata' }], javali: [InkBeast, { kind: 'javali' }], cao: [InkBeast, { kind: 'cao' }],
  cobra: [InkSnake], vulto: [Vulto], zumbiLodo: [ZumbiLodo], luzidio: [Luzidio, { outfit: 0 }], luzidioB: [Luzidio, { outfit: 1 }], cobraLodo: [LodoSnake], labra: [LodoSnake, { kind: 'labra' }], nidere: [LodoBeast, { kind: 'nidere' }],
  cavalo: [LodoBeast, { kind: 'cavalo' }], toupeira: [LodoBeast, { kind: 'toupeira' }], morcegosa: [LodoBeast, { kind: 'morcegosa' }], succ: [LodoBeast, { kind: 'succ' }],
  arara: [AraraBeast, { kind: 'devorada' }], araraInfernal: [AraraBeast, { kind: 'infernal' }], felino: [FelinoBeast], felinoInfernal: [FelinoInfernal],
  assombracao: [Assombracao], existido: [ExistidoMorte], marionete: [Marionette], rastropoda: [Rastropoda], bilu: [Bilu],
};
export const MOBS = Object.keys(MAKE);

const noop = () => {};
// o "mundo" falso dos mobs parados e um mob nele, já na pose (também usado por src/dev/phaseArt.js)
export const stillWorld = (scene) => ({ scene, npcs: [], cinematic: null, arena: { colliders: [], boxes: [], radius: 50 }, audio: { play: noop }, fx: new Proxy({}, { get: () => noop }), camera: new THREE.PerspectiveCamera() });
export function stillMob(id, world, { yaw = 0, state = 'chase', t = 0.4, alt = null, atk = null, st = 0 } = {}) {
  const owner = { yaw: 0, pos: new THREE.Vector3(0, 0, -20), state: 'idle', notify: noop, opponent: null };
  const [K, o] = MAKE[id];
  const z = new K(owner, world, new THREE.Vector3(0, 0, 0), { ...o });
  z.pool.visible = false;
  z.state = state; z.t = t; z.yaw = yaw;
  if (z.reveal !== undefined) z.reveal = 9;
  if (alt !== null) z.alt = alt;
  if (atk) { z.state = 'attack'; z.atk = { ...z.cfg.attacks[atk], name: atk }; z.stateT = st; }
  for (let k = 0; k < 60; k++) z.pose(); // (a arara pousa aos poucos)
  z.model.root.position.set(0, z.restY() + z.bob(), 0);
  return z;
}

export async function mobSheet(ids = MOBS, { yaw = 0.5, cols = 5, cell = 260, state = 'chase', t = 0.4, camY = 1.4, zoom = 1, alt = null, atk = null, st = 0 } = {}) {
  await preloadNpcModels();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x4a4a50);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x404048, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(3, 6, 5);
  scene.add(sun);
  const world = stillWorld(scene);
  const rows = Math.ceil(ids.length / cols);
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(cols * cell, rows * cell);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.setScissorTest(true);
  document.getElementById('__mobs')?.remove();
  const box = document.createElement('div');
  box.id = '__mobs';
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#222;overflow:auto;font:12px sans-serif;color:#fff';
  box.appendChild(r.domElement);
  document.body.appendChild(box);
  const errors = [];
  ids.forEach((id, i) => {
    try {
      const at = (v) => (Array.isArray(v) ? v[i % v.length] : v);
      const z = stillMob(id, world, { yaw: at(yaw), state, t, alt: at(alt), atk, st });
      const b = new THREE.Box3().setFromObject(z.model.root);
      const c = b.getCenter(new THREE.Vector3());
      const R = b.getSize(new THREE.Vector3()).length() / 2;
      const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
      const d = R / Math.sin(14 * Math.PI / 180) * 0.95 / zoom;
      cam.position.set(c.x, c.y + d * 0.22 * camY, c.z + d);
      cam.lookAt(c);
      const x = (i % cols) * cell, y = (rows - 1 - Math.floor(i / cols)) * cell;
      r.setViewport(x, y, cell, cell); r.setScissor(x, y, cell, cell);
      r.render(scene, cam);
      scene.remove(z.model.root); scene.remove(z.pool);
      const L = document.createElement('b');
      L.textContent = id;
      L.style.cssText = `position:absolute;left:${x + 6}px;top:${Math.floor(i / cols) * cell + 4}px`;
      box.appendChild(L);
    } catch (e) { errors.push(`${id}: ${e.message}`); }
  });
  return errors;
}

// O TESTE LONGO: cada mob luta `seconds` contra um alvo que anda em volta; devolve quantos ataques começou em cada quarto
// do tempo e quanto andou. Um zero no fim = travou. await (await import('/src/dev/mobSheet.js')).mobSoak()
export async function mobSoak(ids = MOBS, seconds = 80) {
  await preloadNpcModels();
  const noop = () => {};
  const out = {};
  for (const id of ids) {
    const world = { scene: new THREE.Scene(), npcs: [], projectiles: { spawn: noop, list: [] }, combatants: [], zones: [], after: noop, time: 0, cinematic: null, hitstop: noop, shake: noop, arena: { colliders: [], boxes: [], radius: 50 }, audio: { play: noop }, fx: new Proxy({}, { get: () => noop }), camera: new THREE.PerspectiveCamera() };
    const prey = {
      pos: new THREE.Vector3(0, 0, 5), vel: new THREE.Vector3(), radius: 0.4, height: 1.8, yaw: 0, state: 'idle', stateTime: 0, input: null, hp: 100, alive: true,
      setState(s) { this.state = s; this.stateTime = 0; }, isInvulnerable: () => true, chestPos() { return new THREE.Vector3(this.pos.x, 1, this.pos.z); }, notify: noop,
    };
    const owner = { yaw: 0, pos: new THREE.Vector3(0, 0, -20), state: 'idle', notify: noop, opponent: prey, def: {} };
    try {
      const [K, o] = MAKE[id];
      const z = new K(owner, world, new THREE.Vector3(), { ...o, duration: Infinity });
      z.dragTick = noop;
      const q = [0, 0, 0, 0];
      let was = z.state, walked = 0, grabs = 0;
      for (let i = 0; i < seconds * 60; i++) {
        const dt = 1 / 60, t = i * dt;
        world.time = t;
        prey.stateTime += dt;
        if (prey.state === 'grabbed' && prey.stateTime > 1.2) prey.setState('idle');
        if (prey.state !== 'grabbed') prey.pos.set(Math.sin(t * 0.5) * 7, 0, Math.cos(t * 0.35) * 7);
        const x = z.pos.x, y = z.pos.z;
        z.update(dt);
        walked += Math.hypot(z.pos.x - x, z.pos.z - y);
        if (z.state !== was) {
          if (!['chase', 'rise', 'recover'].includes(z.state)) q[Math.min(3, Math.floor((t / seconds) * 4))]++;
          if (z.state === 'drag') { grabs++; }
          was = z.state;
        }
        // o acerto de verdade precisa de um lutador inteiro: aqui o agarrão é forçado uma vez por quarto
        if (z.grab && z.atk?.hold && z.state === 'attack' && !z.held && z.stateT > z.atk.windup && prey.state !== 'grabbed') z.grab(prey);
      }
      out[id] = { ataques: q.join('/'), andou: Math.round(walked), agarrou: grabs, fim: z.state, ruim: !Number.isFinite(z.pos.x) || q[3] === 0 };
    } catch (e) { out[id] = 'ERRO ' + e.message; }
  }
  return out;
}

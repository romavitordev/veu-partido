import * as THREE from 'three';
import { yawTo } from '../core/util.js';

// VESTÍGIOS (a Liz de Iniciação): a ANÁLISE DE PISTAS do cânone ("fazendo desses vestígios enormes pistas"). Cada jeito
// DIFERENTE de acertar (golpe, tiro, habilidade, foto) deixa uma placa numerada de perícia no chão; com três, o CASO está
// RESOLVIDO: o adversário recebe mais dano por alguns segundos. Repetir o mesmo golpe não junta pista. Os números são PROPOSTA.
const YELLOW = 0xf2c21a;
const texCache = {};

function numberTexture(n) {
  if (texCache[n]) return texCache[n];
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = '#f2c21a'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#17160f'; g.font = 'bold 96px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(n), 64, 70);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return (texCache[n] = t);
}

// a placa: duas folhas em "A", com o número dos dois lados
export function evidenceTent(n) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: numberTexture(n), color: new THREE.Color(0.6, 0.6, 0.6), side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(0.26, 0.28);
  for (const s of [1, -1]) {
    const p = new THREE.Mesh(geo, mat);
    p.rotation.set(-0.42, 0, 0);
    const h = new THREE.Group();
    h.rotation.y = s > 0 ? 0 : Math.PI;
    p.position.set(0, 0.13, 0.058);
    h.add(p);
    g.add(h);
  }
  g.userData.placa = true; // o especial em equipe da Varredura esconde as da passiva e põe as dele
  g.userData.dispose = () => { geo.dispose(); mat.dispose(); };
  return g;
}

function dropTent(world, n, near, life) {
  const g = evidenceTent(n);
  const a = n * 2.1 + Math.random() * 0.6;
  g.position.set(near.x + Math.sin(a) * 0.9, 0, near.z + Math.cos(a) * 0.9);
  g.rotation.y = yawTo(g.position, near) + Math.PI;
  world.scene.add(g);
  let t = 0;
  world.addTicker({
    update(dt) {
      t += dt;
      const k = Math.min(1, t / 0.16);
      g.scale.setScalar(Math.max(0.001, k * Math.min(1, (life - t) / 0.3)));
      return t >= life;
    },
    dispose() { g.removeFromParent(); g.userData.dispose(); },
  });
}

export function collectEvidence(world, f, victim, kind) {
  const p = (f.def.passives || []).find((x) => x.type === 'vestigios');
  if (!p || !victim || victim.state === 'ko' || victim.findBuff('casoResolvido')) return;
  const got = f.vestigios || (f.vestigios = new Set());
  if (got.has(kind)) return;
  got.add(kind);
  if (!world.cinematic) dropTent(world, got.size, victim.pos, 5);
  if (got.size < 3) { f.notify(`VESTÍGIO ${got.size}/3`, true); return; }
  got.clear();
  victim.addBuff({ type: 'casoResolvido', name: 'CASO RESOLVIDO', time: p.duration, duration: p.duration, takenMult: p.takenMult, debuff: true });
  f.notify('CASO RESOLVIDO', true);
  world.audio.play('perfectBlock', { volume: 0.6, pitch: 1.3 });
  world.fx.ring(victim.chestPos(), { color: YELLOW, radius: 0.9, life: 0.5, vertical: true, yaw: f.yaw });
}

export const LIZ_PASSIVES = {
  vestigios: {
    onHitDealt({ attacker, victim, kind, dealt, world }) {
      if (dealt > 0 && ['melee', 'ranged', 'ability'].includes(kind)) collectEvidence(world, attacker, victim, kind);
    },
  },
};

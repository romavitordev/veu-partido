// AS CRIATURAS DO LODO de Santo Berço (O Segredo na Floresta) — os mobs do ATO 1, a Noite na Fazenda
// (docs/SANTO-BERCO-FASE.md, D30; modelos pelas miniaturas da wiki: tools/blender/npc_vulto.py, npc_cobra_lodo.py,
// npc_nidere.py, npc_cavalo_lodo.py). Saem da névoa da mata atrás da Fazenda e vão atrás de quem joga e da VACA
// JENNIFER (a presa: pve/jennifer.js; combat/npcs.js Marionette.pickPrey). Reaproveitam o corpo e a animação das
// criaturas da Ilha (mesmas juntas):
//  - VULTO: o Zumbi de Sangue (juntas do humanoide) — a silhueta de fumaça; arranha e dá o bote; some em fumaça;
//  - COBRA DE LODO: a Cobra Infectada — morde, dá o bote e se enrola; o crânio e as patas de osso;
//  - NIDERE: o cão da Tinta — o "Cão de Lodo", mais forte; mordidas e o salto;
//  - CAVALO DE LODO: o javali da Tinta — pesado, o coice de frente e a DISPARADA que derruba.
// PROPOSTA: todos os números (vida, dano, velocidade), e os ataques (a wiki só descreve a aparência).
import * as THREE from 'three';
import { BloodZombie } from './npcs.js';
import { InkBeast, InkSnake, INK_SNAKE } from './beasts.js';
import { buildExistido, buildInkBeast, buildInkSnake } from '../models/beasts.js';

const LODO = 0x0c0c0e;
const SMOKE = 0xd6dcc6;

export const VULTO = {
  name: 'VULTO', hp: 90, duration: 12, speed: 5.0, radius: 0.5, height: 2.0,
  element: 'morte', fxColor: 0xbfc6b0, poolColor: 0x0a080c, noPool: true,
  // ereto e leve (a fumaça não se curva como o zumbi)
  leg: [0.5, 0.48], crouch: { hip: -0.25, knee: 0.4, chest: 0.25, neck: -0.2 },
  attacks: {
    claw: { windup: 0.24, active: 0.12, recovery: 0.4, range: 1.9, arc: 140, damage: 11, cd: 1.1, knockback: 1.2 },
    bite: { windup: 0.32, active: 0.2, recovery: 0.55, range: 1.6, arc: 120, damage: 17, cd: 4, knockback: 2.5, dash: 12 }, // o bote: atravessa o ar
  },
  firstCd: { claw: 0.3, bite: 1 },
};

export const LODO_BEAST = {
  nidere: {
    name: 'NIDERE', hp: 130, duration: 12, speed: 6.4, radius: 0.55, height: 1.4,
    element: 'morte', fxColor: 0x6a6a66, poolColor: LODO, noPool: true,
    attacks: {
      bite: { windup: 0.2, active: 0.12, recovery: 0.35, range: 1.7, arc: 120, damage: 13, cd: 0.9, knockback: 1.2 },
      pounce: { windup: 0.3, active: 0.3, recovery: 0.45, range: 1.8, arc: 110, damage: 20, cd: 3.2, knockback: 2.8, dash: 13 },
    },
    firstCd: { bite: 0.3, pounce: 0.7 },
  },
  cavalo: {
    name: 'CAVALO DE LODO', hp: 300, duration: 12, speed: 4.6, radius: 0.85, height: 2.4,
    element: 'morte', fxColor: 0x6a5a50, poolColor: LODO, noPool: true,
    attacks: {
      gore: { windup: 0.38, active: 0.14, recovery: 0.5, range: 2.2, arc: 120, damage: 24, cd: 1.7, knockback: 4.5 }, // o coice de frente
      charge: { windup: 0.55, active: 0.5, recovery: 0.65, range: 2.0, arc: 100, damage: 34, cd: 5, knockback: 5.5, dash: 14, knockdown: true }, // a disparada
    },
    firstCd: { gore: 0.5, charge: 0.8 },
  },
  toupeira: {
    name: 'TOUPEIRA DE LODO', hp: 125, duration: 12, speed: 5.3, radius: 0.48, height: 0.9,
    element: 'morte', fxColor: 0x9d5360, poolColor: LODO, noPool: true,
    attacks: {
      swipe: { windup: 0.24, active: 0.16, recovery: 0.42, range: 1.65, arc: 150, damage: 12, cd: 1.25, knockback: 1.1 },
      burrow: { windup: 0.38, active: 0.55, recovery: 0.58, range: 2.0, arc: 110, damage: 20, cd: 3.6, knockback: 2.2, dash: 12, hits: [0.68] },
    },
    firstCd: { swipe: 0.35, burrow: 0.8 },
  },
  morcegosa: {
    name: 'MORCEGOSA (PROVISÓRIA)', hp: 78, duration: 12, speed: 6.2, radius: 0.45, height: 1.8,
    element: 'morte', fxColor: 0x8e587f, poolColor: LODO, noPool: true,
    attacks: {
      claw: { windup: 0.22, active: 0.14, recovery: 0.38, range: 1.7, arc: 140, damage: 10, cd: 1.0, knockback: 1.1 },
      leap: { windup: 0.34, active: 0.35, recovery: 0.48, range: 1.8, arc: 110, damage: 17, cd: 2.8, knockback: 2.2, dash: 12 },
    }, firstCd: { claw: 0.3, leap: 0.8 },
  },
  succ: {
    name: 'SUCC (EXEMPLO PROVISÓRIO)', hp: 180, duration: 12, speed: 4.8, radius: 0.7, height: 1.4,
    element: 'morte', fxColor: 0x77a994, poolColor: LODO, noPool: true,
    attacks: {
      bite: { windup: 0.3, active: 0.18, recovery: 0.5, range: 1.8, arc: 120, damage: 16, cd: 1.4, knockback: 1.4 },
      pounce: { windup: 0.48, active: 0.35, recovery: 0.7, range: 2.0, arc: 110, damage: 26, cd: 4.2, knockback: 3.2, dash: 13 },
    }, firstCd: { bite: 0.5, pounce: 1.1 },
  },
};

const COBRA_LODO = { ...INK_SNAKE, name: 'COBRA DE LODO', hp: 150, element: 'morte', fxColor: 0x6a6a66, poolColor: LODO };

// a FUMAÇA do Lodo subindo onde a criatura nasce ou morre (no lugar da poça de tinta da Ilha)
function lodoPuff(world, pos, size = 1, color = LODO) {
  world.fx.burst(new THREE.Vector3(pos.x, 0.3, pos.z), { count: Math.round(10 * size), color, kind: 'smoke', speed: 1.4 * size, up: 1.4, life: 0.8, size: 0.5 * size, grow: 1 });
  world.fx.burst(new THREE.Vector3(pos.x, 0.2, pos.z), { count: Math.round(14 * size), color: 0x1a1a1c, speed: 2.4 * size, up: 1.6, life: 0.5, size: 0.1 * size, gravity: 10 });
}

export class Vulto extends BloodZombie {
  configFor() { return { ...VULTO, attacks: Object.fromEntries(Object.entries(VULTO.attacks).map(([k, v]) => [k, { ...v }])) }; }
  buildModel() {
    this.strong = false;
    this.isMarionette = false;
    return buildExistido('vulto');
  }
  bob() { return Math.sin(this.t * 2.4 + this.seed) * 0.06; } // flutua de leve
  riseTime() { return 0.9; }
  // condensa da névoa: a fumaça junta e a silhueta cresce do chão
  risePose(k, restY) {
    const root = this.model.root;
    root.position.set(this.pos.x, restY, this.pos.z);
    root.scale.set(1, Math.max(0.05, k), 1);
    this.model.joints.body.rotation.x = 0;
    if (Math.random() < 0.5) this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.4 + k, this.pos.z), { count: 3, color: SMOKE, kind: 'smoke', speed: 0.8, up: 1, life: 0.6, size: 0.5 });
  }
  // morreu: desfaz em fumaça (sem a poça de sangue do zumbi)
  vanishPose(k, restY) {
    const root = this.model.root;
    if (this.state !== 'die') { root.position.y = restY - k * 2; return; }
    root.position.y = restY + k * 0.4;
    root.scale.set(1 + k * 0.6, Math.max(0.05, 1 - k), 1 + k * 0.6);
    if (Math.random() < 0.6) this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.5 + (1 - k) * 1.2, this.pos.z), { count: 4, color: SMOKE, kind: 'smoke', speed: 1.2, up: 1.2, life: 0.7, size: 0.6 });
  }
  swingFx(a) {
    this.world.fx.slash(new THREE.Vector3(this.pos.x, this.pos.y + 1.2, this.pos.z), this.yaw, { color: SMOKE, radius: a.range, arc: 2.4, life: 0.22, width: 0.3, roll: -0.2 });
  }
  attackSound(name) { return name === 'claw' ? 'swing' : 'fearGaze'; }
}

export class LodoBeast extends InkBeast {
  configFor(o) {
    const c = LODO_BEAST[o.kind] || LODO_BEAST.nidere;
    return { ...c, attacks: Object.fromEntries(Object.entries(c.attacks).map(([k, v]) => [k, { ...v }])) };
  }
  buildModel(o) {
    this.kind = LODO_BEAST[o.kind] ? o.kind : 'nidere';
    this.isMarionette = false;
    this.isInkBeast = true;
    const m = buildInkBeast(this.kind);
    return m;
  }
  pickAttack(d) {
    const c = this.cds;
    const A = this.cfg.attacks;
    const [near, far] = this.kind === 'cavalo' ? ['gore', 'charge'] : this.kind === 'toupeira' ? ['swipe', 'burrow'] : this.kind === 'morcegosa' ? ['claw', 'leap'] : ['bite', 'pounce'];
    if (d > (this.kind === 'toupeira' ? 2.1 : 2.6) && d < 9 && c[far] <= 0) return far;
    if (d < A[near].range - 0.1 && c[near] <= 0) return near;
    return null;
  }
  bob() { return this.kind === 'morcegosa' ? 0.75 + Math.sin(this.t * 4) * 0.16 : Math.abs(Math.sin(this.gait * (this.kind === 'cavalo' ? 2.4 : this.kind === 'toupeira' ? 5.4 : 4.5))) * (this.kind === 'toupeira' ? 0.035 : 0.05); }
  risePose(k) {
    const root = this.model.root;
    root.position.set(this.pos.x, (this.kind === 'toupeira' ? -0.75 : -1.0) * (1 - k), this.pos.z);
    root.scale.setScalar(1);
    if (Math.random() < 0.4) lodoPuff(this.world, this.pos, 0.4);
  }
  vanishPose(k) {
    const root = this.model.root;
    if (this.state !== 'die') { root.position.y = -k * (this.kind === 'toupeira' ? 1.0 : 1.4); return; }
    root.scale.set(1 + k * 0.4, Math.max(0.05, 1 - k * 0.95), 1 + k * 0.4);
    if (!this.melted) { this.melted = true; lodoPuff(this.world, this.pos, this.kind === 'cavalo' ? 1.6 : 1, this.kind === 'toupeira' ? 0x49343e : LODO); }
  }
  swingFx(a) {
    if (a.dash) return;
    this.world.fx.slash(new THREE.Vector3(this.pos.x, this.pos.y + this.height * 0.5, this.pos.z), this.yaw, { color: 0x3a3a3c, radius: a.range, arc: 2.0, life: 0.2, width: 0.25, roll: -0.2 });
  }
}

export class LodoSnake extends InkSnake {
  configFor() { return { ...COBRA_LODO, attacks: Object.fromEntries(Object.entries(COBRA_LODO.attacks).map(([k, v]) => [k, { ...v }])) }; }
  buildModel() {
    this.isMarionette = false;
    this.isInkBeast = true;
    this.kind = 'cobra';
    return buildInkSnake('cobra_lodo');
  }
  risePose(k) {
    const root = this.model.root;
    root.position.set(this.pos.x, -0.6 * (1 - k) + (this.lift || 0) * k, this.pos.z);
    root.scale.setScalar(1);
    if (Math.random() < 0.4) lodoPuff(this.world, this.pos, 0.35);
  }
  vanishPose(k) {
    const root = this.model.root;
    if (this.state !== 'die') { root.position.y = -k * 0.8; return; }
    root.scale.set(1 + k * 0.3, Math.max(0.05, 1 - k * 0.95), 1 + k * 0.3);
    if (!this.melted) { this.melted = true; lodoPuff(this.world, this.pos, 1.1); }
  }
  swingFx(a) {
    if (a.dash) return;
    this.world.fx.slash(new THREE.Vector3(this.pos.x, 0.7, this.pos.z), this.yaw, { color: 0x3a3a3c, radius: a.range, arc: 1.6, life: 0.18, width: 0.2, roll: -0.1 });
  }
}

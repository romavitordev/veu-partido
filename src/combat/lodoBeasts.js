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

// O ZUMBI DE LODO (Ato 4, a Caverna Central; tools/blender/npc_zumbi_lodo.py): atarracado e lento, com a boca enorme — a
// garra comprida e a MORDIDA que avança pouco e pesa muito. PROPOSTA: os números e os golpes
export const ZUMBI_LODO = {
  name: 'ZUMBI DE LODO', hp: 170, duration: 12, speed: 3.7, radius: 0.55, height: 1.9,
  element: 'morte', fxColor: 0x4a5054, poolColor: LODO, noPool: true,
  leg: [0.44, 0.42], crouch: { hip: -0.5, knee: 0.75, chest: 0.42, neck: -0.78 },
  attacks: {
    claw: { windup: 0.4, active: 0.14, recovery: 0.5, range: 2.2, arc: 130, damage: 16, cd: 1.5, knockback: 1.8 },
    bite: { windup: 0.55, active: 0.24, recovery: 0.75, range: 1.8, arc: 110, damage: 26, cd: 4.6, knockback: 3, dash: 9 },
  },
  firstCd: { claw: 0.5, bite: 1.4 },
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
    name: 'MORCEGOSA', hp: 78, duration: 12, speed: 6.2, radius: 0.45, height: 1.8,
    element: 'morte', fxColor: 0x8e587f, poolColor: LODO, noPool: true,
    attacks: {
      claw: { windup: 0.22, active: 0.14, recovery: 0.38, range: 1.7, arc: 140, damage: 10, cd: 1.0, knockback: 1.1 },
      leap: { windup: 0.34, active: 0.35, recovery: 0.48, range: 1.8, arc: 110, damage: 17, cd: 2.8, knockback: 2.2, dash: 12 },
    }, firstCd: { claw: 0.3, leap: 0.8 },
  },
  // O MINERADOR quando trai a equipe (Ato 2, sala dos cristais pretos; D17–D19): a IA das criaturas com a picareta —
  // o golpe de cima (bite) e a investida com o ombro (pounce). O corpo que aparece é o do guia (pve/minas.js anima o
  // modelo `minerador` por cima desta IA; a malha daqui fica escondida). PROPOSTA: os números
  minerador: {
    name: 'O MINERADOR', hp: 620, duration: 12, speed: 4.6, radius: 0.6, height: 2.1,
    element: 'fisico', fxColor: 0xff6a48, poolColor: 0x4a3a30, noPool: true, // (a poeira da caverna, não o Lodo preto)
    attacks: {
      bite: { windup: 0.42, active: 0.16, recovery: 0.55, range: 2.3, arc: 130, damage: 22, cd: 1.5, knockback: 2.6 },
      pounce: { windup: 0.5, active: 0.35, recovery: 0.75, range: 2.0, arc: 100, damage: 28, cd: 5, knockback: 4, dash: 12, knockdown: true },
    }, firstCd: { bite: 0.6, pounce: 2 },
  },
  // os dois chefes do Ato 4 (pve/caverna.js anima o corpo por cima, como o Minerador): o FERREIRO com a Consumidora e o
  // DEUS DA MORTE, que anda devagar e não para. PROPOSTA: os números
  ferreiro: {
    name: 'O FERREIRO', hp: 620, duration: 12, speed: 4.4, radius: 0.65, height: 2.2,
    element: 'morte', fxColor: 0xffa040, // vive do Lodo do coração: Energia e fogo batem mais nele (combat/foeWeak.js)
    poolColor: 0x4a3a30, noPool: true,
    attacks: {
      bite: { windup: 0.46, active: 0.18, recovery: 0.55, range: 2.8, arc: 150, damage: 24, cd: 1.6, knockback: 3 },
      pounce: { windup: 0.6, active: 0.32, recovery: 0.8, range: 2.6, arc: 110, damage: 32, cd: 5.2, knockback: 4.5, dash: 13, knockdown: true },
    }, firstCd: { bite: 0.7, pounce: 2.2 },
  },
  // o MANANCIAL da perseguição do Ato 1 (pve/manancial.js): fraco e confuso, arranha e se joga. PROPOSTA: os números
  manancial: {
    name: 'O MANANCIAL', hp: 420, duration: 12, speed: 4.2, radius: 0.5, height: 1.8,
    element: 'morte', fxColor: 0xb8b4ac, poolColor: LODO, noPool: true,
    attacks: {
      bite: { windup: 0.42, active: 0.14, recovery: 0.75, range: 1.8, arc: 130, damage: 15, cd: 1.7, knockback: 1.6 },
      pounce: { windup: 0.6, active: 0.3, recovery: 1.1, range: 1.9, arc: 100, damage: 20, cd: 4.5, knockback: 3, dash: 10 },
    }, firstCd: { bite: 0.8, pounce: 1.8 },
  },
  deusMorte: {
    name: 'O DEUS DA MORTE', hp: 900, duration: 12, speed: 2.5, radius: 1.0, height: 3.6,
    element: 'morte', fxColor: 0x6a6670, poolColor: LODO, noPool: true,
    attacks: {
      bite: { windup: 0.62, active: 0.2, recovery: 0.7, range: 3.6, arc: 150, damage: 30, cd: 2.0, knockback: 4.5 },
      pounce: { windup: 0.9, active: 0.2, recovery: 0.9, range: 3.8, arc: 360, damage: 36, cd: 6.5, knockback: 5.5, knockdown: true }, // a pisada (sem avanço: ele não corre)
    }, firstCd: { bite: 1, pounce: 3 },
  },
  // O CARENTE do Hotel (pve/hotelCarente.js): rápido e furioso, de Sangue (Morte bate mais nele). PROPOSTA: os números
  carente: {
    name: 'O CARENTE', hp: 700, duration: 12, speed: 4.9, radius: 0.8, height: 2.9,
    element: 'sangue', fxColor: 0xa01a1a, poolColor: 0x4a0a0c, noPool: true,
    attacks: {
      bite: { windup: 0.4, active: 0.18, recovery: 0.45, range: 2.8, arc: 150, damage: 22, cd: 1.5, knockback: 2.6 },
      pounce: { windup: 0.55, active: 0.32, recovery: 0.7, range: 2.4, arc: 110, damage: 28, cd: 5.5, knockback: 4, dash: 14, knockdown: true },
    }, firstCd: { bite: 0.7, pounce: 2.4 },
  },
  succ: {
    // "ágil e pouco resistente" (wiki, página Succ): menos vida que a Labra, mais rápido. O bote, a sucção e a ventosa no
    // rosto ficam em pve/minasFights.js
    name: 'O SUCC', hp: 460, duration: 12, speed: 5.6, radius: 0.8, height: 2.2,
    element: 'morte', fxColor: 0x77a994, poolColor: LODO, noPool: true,
    attacks: {
      bite: { windup: 0.3, active: 0.18, recovery: 0.5, range: 1.8, arc: 120, damage: 16, cd: 1.4, knockback: 1.4 },
      pounce: { windup: 0.48, active: 0.35, recovery: 0.7, range: 2.0, arc: 110, damage: 26, cd: 4.2, knockback: 3.2, dash: 13 },
    }, firstCd: { bite: 0.5, pounce: 1.1 },
  },
};

const COBRA_LODO = { ...INK_SNAKE, name: 'COBRA DE LODO', hp: 150, element: 'morte', fxColor: 0x6a6a66, poolColor: LODO };
// A LABRA (Ato 2, mina de cristais vermelhos; tools/blender/npc_labra.py): o verme de ~3 m de boca circular. A IA da
// cobra — a mordida e o bote que agarra (a "boca que engole") —, mais grossa, lenta e forte. PROPOSTA: os números
const LABRA = {
  ...INK_SNAKE, name: 'A LABRA', hp: 600, speed: 3.8, radius: 0.75, height: 1.0, element: 'morte', fxColor: 0xb0402a, poolColor: 0x4a3a30,
  attacks: {
    bite: { ...INK_SNAKE.attacks.bite, range: 2.6, damage: 20, cd: 1.5, knockback: 2.4 },
    strike: { ...INK_SNAKE.attacks.strike, range: 2.8, damage: 24, cd: 6, dash: 13, hold: 1.4, squeeze: 12 },
  },
};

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

// o ZUMBI DE LODO: brota do chão numa bolha de lodo, arrasta os braços e volta a ser poça quando morre
export class ZumbiLodo extends Vulto {
  configFor() { return { ...ZUMBI_LODO, attacks: Object.fromEntries(Object.entries(ZUMBI_LODO.attacks).map(([k, v]) => [k, { ...v }])) }; }
  buildModel() {
    this.strong = false;
    this.isMarionette = false;
    return buildExistido('zumbi_lodo');
  }
  bob() { return Math.abs(Math.sin(this.t * 2.2 + this.seed)) * 0.03; }
  // a boca nunca fecha: fica escancarada, e na mordida abre mais ainda antes de bater
  pose() {
    super.pose();
    const bite = this.state === 'attack' && this.atk?.name === 'bite' ? this.atk : null;
    this.model.joints.jaw.rotation.x = bite ? (this.stateT < bite.windup ? 0.62 + 0.35 * Math.min(1, this.stateT / bite.windup) : 0.12) : 0.62 + Math.sin(this.t * 1.7 + this.seed) * 0.07;
  }
  riseTime() { return 1.1; }
  risePose(k, restY) {
    const root = this.model.root;
    root.position.set(this.pos.x, restY - (1 - k) * 0.5, this.pos.z);
    root.scale.set(1.35 - 0.35 * k, Math.max(0.05, k), 1.35 - 0.35 * k);
    if (Math.random() < 0.3) lodoPuff(this.world, this.pos, 0.35);
  }
  vanishPose(k, restY) {
    const root = this.model.root;
    if (this.state !== 'die') { root.position.y = restY - k * 2; return; }
    root.scale.set(1 + k * 0.5, Math.max(0.05, 1 - k * 0.95), 1 + k * 0.5);
    if (!this.melted) { this.melted = true; lodoPuff(this.world, this.pos, 1.1); }
  }
  swingFx(a) {
    this.world.fx.slash(new THREE.Vector3(this.pos.x, this.pos.y + 1.0, this.pos.z), this.yaw, { color: 0x3a3e42, radius: a.range, arc: 2.2, life: 0.22, width: 0.3, roll: -0.2 });
  }
  attackSound() { return 'swing'; }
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
    const guided = ['minerador', 'ferreiro', 'deusMorte', 'manancial', 'carente'].includes(this.kind); // o corpo que aparece é o do guia (a fase anima)
    if (guided) this.noLeave = true; // o chefe só sai lutando
    const m = buildInkBeast(guided ? (this.kind === 'manancial' ? 'nidere' : 'succ') : this.kind);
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
  configFor(o) {
    const c = o && o.kind === 'labra' ? LABRA : COBRA_LODO;
    return { ...c, attacks: Object.fromEntries(Object.entries(c.attacks).map(([k, v]) => [k, { ...v }])) };
  }
  buildModel(o) {
    this.isMarionette = false;
    this.isInkBeast = true;
    this.kind = 'cobra';
    this.labra = !!(o && o.kind === 'labra');
    return buildInkSnake(this.labra ? 'labra' : 'cobra_lodo');
  }
  // o rabo da Cobra de Lodo termina em gancho; a LABRA abre e fecha a boca-túnel e sacode o chocalho erguido
  pose() {
    super.pose();
    const J = this.model.joints;
    if (!this.labra) {
      for (const [i, r] of [[6, 0.3], [7, 0.6], [8, 0.8], [9, 0.9]]) J.segs[i].rotation.x = r;
      return;
    }
    const a = this.state === 'attack' ? this.atk : null;
    const open = a ? (this.stateT > a.windup ? 1.16 : 1 - 0.14 * Math.min(1, this.stateT / a.windup)) : 1 + Math.sin(this.t * 2.6) * 0.045;
    J.head.scale.set(open, open, 2 - open);
    const shake = Math.sin(this.t * 46) * (a || this.state === 'chase' ? 0.16 : 0.05); // avisa como cascavel
    J.segs[7].rotation.x = 0.5;
    J.segs[8].rotation.set(0.75, shake, 0);
    J.segs[9].rotation.set(0.2, shake * 1.3, 0);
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

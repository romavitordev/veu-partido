import * as THREE from 'three';
import { yawTo, distXZ, angleDiff, forwardFromYaw, DEG } from '../core/util.js';
import { applyHit } from './damage.js';
import { buildModel } from '../models/index.js';
import { disposeClonedRig } from '../models/glbRig.js';
import { Animator } from '../anim/Animator.js';
import { buildMarionette, updateMarionetteStrings } from '../models/marionette.js';
import { buildBloodZombie, buildInkZombie } from '../models/bloodZombie.js';
import { addBloodPool } from './bloodPools.js';
import { inkSplash, inkTrail } from '../fx/inkFx.js';
import { resolveBody } from './positioning.js';
import { alvoDoInvocado, invocadoDoJogador, inimigos } from './alvos.js';

// NPCs: entidades que existem no campo além dos dois lutadores (clones do Trinitá, a Marionete).
// Interface usada pelo mundo e pelos golpes:
//   owner, pos, radius, height, alive, hp/maxHp, update(dt), hitBy(attacker, dmg, o), dispose()
// Golpes físicos e projéteis do ADVERSÁRIO do dono também acertam NPCs (ver Fighter.checkMeleeHit
// e projectiles.js). Tudo é removido no fim do round/partida (World.clearNpcs).

const v = new THREE.Vector3();

function hitTestNpc(n, p, r = 0) {
  const dy = p.y - n.pos.y;
  if (dy < -0.2 - r || dy > n.height + r) return false;
  return Math.hypot(p.x - n.pos.x, p.z - n.pos.z) <= n.radius + r;
}

// ================================================================== CLONES (Trinitá)
// Cópia do Dante com IA simples: cerca o adversário, ataca com palmas a 50% do dano do Dante.
export const CLONE = {
  hp: 60,
  damageMult: 0.5, // cada clone causa metade do dano do Dante
  targetLock: 0.6, // um mesmo alvo só pode tomar golpe de clone a cada 0,6 s (todos juntos)
  attackCd: [1.4, 2.1],
  speed: 6.5,
};

// o.restyle(mesh) troca o visual (no lugar da sombra translúcida do Dante), o.setup(rig) ajusta peças, o.strikes / o.hp /
// o.damageMult trocam o ataque e a vida, o.rise faz subir da sombra (as Máscaras da Magistrada usam tudo isso)
export class DanteClone {
  constructor(owner, world, idx, duration, o = {}) {
    this.o = o;
    this.owner = owner;
    this.world = world;
    this.idx = idx;
    this.isClone = true;
    this.radius = 0.45;
    this.height = 1.8;
    this.hp = o.hp ?? CLONE.hp;
    this.maxHp = this.hp;
    this.alive = true;
    this.t = 0;
    this.life = duration;
    this.yaw = owner.yaw;
    this.pos = owner.pos.clone();
    this.attack = null;
    this.cd = 0.5 + idx * 0.45;
    this.strikeIdx = idx;
    this.rig = buildModel(o.model || owner.def.model);
    this.rig.root.traverse((m) => {
      if (!m.isMesh || !m.material) return;
      m.material = m.material.clone();
      if (o.restyle) { o.restyle(m); return; }
      m.material.transparent = true;
      m.material.opacity = m.userData.isOutline ? 0.3 : 0.55;
      if (m.material.color && !m.userData.isOutline) m.material.color.multiplyScalar(0.4);
      m.castShadow = false;
    });
    if (o.setup) o.setup(this.rig);
    this.riseT = o.rise ? 0.45 : 0;
    this.anim = new Animator(this.rig, o.anims || owner.def.anims); // o.anims: invocação com animações próprias (Mananciais)
    this.anim.play('idle', { blend: 0 });
    world.scene.add(this.rig.root);
    this.flash = 0;
  }

  poof() {
    const p = v.set(this.pos.x, this.pos.y + 1, this.pos.z).clone();
    this.world.fx.burst(p, { count: 22, color: 0x0c0a0e, kind: 'smoke', speed: 2.2, life: 0.6, size: 0.7, grow: 1 });
    this.world.fx.burst(p, { count: 10, color: this.owner.def.energyColor, speed: 3, life: 0.3, size: 0.15 });
  }

  update(dt) {
    if (!this.alive) return;
    this.t += dt;
    const w = this.world;
    const target = alvoDoInvocado(this, dt); // no Outro Lado os de quem joga dividem os alvos (alvos.js)
    // sobe da sombra (Máscaras)
    if (this.riseT > 0) { this.riseT = Math.max(0, this.riseT - dt); this.rig.body.position.y = -1.8 * (this.riseT / 0.45); }
    if (this.t >= this.life || this.owner.state === 'ko' || !target) { this.kill(); return; }
    if (this.flash > 0) this.flash -= dt;
    // cerca o alvo: cada clone num ângulo, girando devagar (o.sludge: o que fica LONGE e atira Lodo — Manancial do Ferreiro)
    const S = this.o.sludge;
    const ang = this.idx * ((Math.PI * 2) / 3) + this.t * (S ? 0.25 : 0.6);
    const radius = S ? S.keep ?? 6 : this.attack ? 1.2 : 2.0;
    const want = v.set(target.pos.x + Math.sin(ang) * radius, 0, target.pos.z + Math.cos(ang) * radius);
    const dx = want.x - this.pos.x;
    const dz = want.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    const dTarget = distXZ(this.pos, target.pos);
    this.yaw = yawTo(this.pos, target.pos);
    if (this.attack && this.attack.ranged) {
      // arremesso de Lodo: prepara, solta a bola no alvo e recupera (não chega perto)
      const a = this.attack;
      a.t += dt;
      if (!a.fired && a.t >= a.windup) {
        a.fired = true;
        const from = new THREE.Vector3(this.pos.x, this.pos.y + 1.4, this.pos.z);
        const dir = target.chestPos().sub(from).normalize();
        w.projectiles.spawn(this.owner, { ...S.projectile, volley: 50000 + Math.floor(w.time * 10) + this.idx }, from, dir);
        if (S.flash) w.fx.burst(from.clone().addScaledVector(dir, 0.5), { count: 8, color: S.flash, speed: 2.4, life: 0.14, size: 0.12 }); // o clarão do cano
        w.audio.play(S.sound || 'drain', { volume: 0.5, pitch: S.pitch ?? 1.2 });
      }
      if (a.t >= a.dur) { this.attack = null; this.cd = S.cd ?? 3; this.anim.play('idle', { blend: 0.1 }); }
    } else if (this.attack) {
      // golpe: avança um pouco e acerta na janela ativa
      const a = this.attack;
      a.t += dt;
      if (a.t < a.active[0]) { this.pos.x += Math.sin(this.yaw) * 2.5 * dt; this.pos.z += Math.cos(this.yaw) * 2.5 * dt; }
      if (!a.hit && a.t >= a.active[0] && a.t <= a.active[1]) {
        const inArc = Math.abs(angleDiff(this.yaw, yawTo(this.pos, target.pos))) < 1.2;
        if (dTarget - target.radius <= a.range && inArc && !target.isInvulnerable() && w.time >= (target.cloneHitLock || 0)) {
          a.hit = true;
          target.cloneHitLock = w.time + CLONE.targetLock; // vários clones não acertam juntos
          if (target.npc) target.hurt(Math.round(a.damage * (this.o.damageMult ?? CLONE.damageMult)), this);
          else applyHit(w, this.owner, target, {
            damage: Math.round(a.damage * (this.o.damageMult ?? CLONE.damageMult)), kind: 'melee', element: this.o.element, knockback: 1.2, hitstun: 0.28,
            dir: forwardFromYaw(this.yaw, new THREE.Vector3()), sound: 'punch', color: 0x9a94ae, scale: 0.8, strike: { damage: a.damage, noPassive: true },
          });
        }
      }
      if (a.t >= a.dur) { this.attack = null; this.cd = CLONE.attackCd[0] + Math.random() * (CLONE.attackCd[1] - CLONE.attackCd[0]); this.anim.play('idle', { blend: 0.1 }); }
    } else {
      if (dist > 0.15) {
        const sp = Math.min(CLONE.speed, dist * 4);
        this.pos.x += (dx / dist) * sp * dt;
        this.pos.z += (dz / dist) * sp * dt;
        if (this.anim.currentName !== this.anim.resolve('run') && dist > 0.6) this.anim.play('run');
      } else if (this.anim.currentName !== this.anim.resolve('idle')) this.anim.play('idle', { blend: 0.15 });
      this.cd -= dt;
      if (S && this.cd <= 0 && dTarget < (S.range ?? 14) && target.state !== 'ko' && !target.volta) {
        this.attack = { ranged: true, t: 0, windup: S.windup ?? 0.35, dur: (S.windup ?? 0.35) + 0.35, fired: false };
        this.anim.play(S.anim || 'throw_r', { restart: true, duration: this.attack.dur }); // S.anim: quem atira com arma (Homens de Terno: 'point')
      } else if (!S && this.cd <= 0 && dTarget < 2.4 && target.state !== 'downed' && target.state !== 'ko') {
        const strikes = this.o.strikes || this.owner.def.melee.strikes;
        const s = strikes[this.strikeIdx++ % (this.o.strikes ? strikes.length : Math.min(3, strikes.length))];
        // golpe de vários acertos (actives: a Sequência nervosa do Chico) vira um acerto só, na 1ª janela
        this.attack = { t: 0, dur: s.dur, active: s.active || (s.actives && s.actives[0]) || [s.dur * 0.25, s.dur * 0.55], range: s.range + 0.2, damage: s.damage, hit: false };
        this.anim.play(s.anim, { restart: true, duration: s.dur });
        w.audio.play('swing', { volume: 0.4 });
      }
    }
    resolveBody(w.arena, this.pos, this.radius);
    this.anim.update(dt);
    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
    this.rig.setTint && this.rig.setTint(0xffffff, this.flash > 0 ? 0.5 : 0);
  }

  hitTest(p, r) { return this.alive && hitTestNpc(this, p, r); }

  hitBy(attacker, dmg) {
    if (!this.alive) return;
    this.hp -= dmg;
    this.flash = 0.1;
    this.world.fx.impact(v.set(this.pos.x, this.pos.y + 1.1, this.pos.z).clone(), 0x9a94ae, 0.8);
    this.world.audio.play('punch', { volume: 0.5 });
    if (this.hp <= 0) {
      if (this.o.onSlain) this.o.onSlain(this); // morreu apanhando (não por tempo)
      this.kill();
    }
  }

  kill() {
    if (!this.alive) return;
    this.alive = false;
    this.poof();
    this.dispose();
  }

  // Embaralhar com cópias que lutam (Trinitá do Dante): a cópia que levou o golpe no lugar dele se desfaz
  shatter() { this.kill(); }

  dispose() {
    this.alive = false;
    this.world.scene.remove(this.rig.root);
    // materiais clonados e peças procedurais deste clone (ver disposeClonedRig)
    if (!this.freed) {
      this.freed = true;
      disposeClonedRig(this.rig.root);
    }
  }
}

// ================================================================== A MARIONETE
// NPC autônomo: sobe do Lodo, persegue e ataca o adversário do Dante por um tempo limitado.
// Cânone (wiki): corpo esquelético flutuando, braços erguidos por fios invisíveis e a FOICE DE OSSOS no braço direito.
//  - Movimentos Desconexos: anda devagar e aos trancos (passos bruscos, juntas que estalam);
//  - Momento Passivo: atravessa obstáculos (só os limites da arena a seguram);
//  - Reflexos Perfeitos: quem chega perto leva um golpe na hora;
//  - Ironia do Destino: dois cortes da foice, agarra e arrasta a vítima — METADE do dano que a Marionete levar
//    enquanto segura vai para quem está preso;
//  - prefere caçar ENERGIA (com um adversário de Energia ela quase não se distrai com o Dante).
// Autônoma e instável: a cada troca de alvo pode se voltar contra o próprio Dante — bem mais provável quanto mais
// perto ele estiver dela (e se ele estiver mais perto que o adversário).
export const MARIONETTE = {
  hp: 350,
  duration: 20,
  speed: 3.6, // média dos trancos (anda aos pulos: para, avança rápido, para)
  radius: 0.6,
  height: 2.6,
  restY: 0.25, // flutua
  fxColor: 0x8ad8c0,
  poolColor: 0x050406,
  attacks: {
    reflex: { windup: 0.08, active: 0.1, recovery: 0.3, range: 1.9, arc: 220, damage: 16, cd: 1.6, knockback: 2.5 },
    quick: { windup: 0.3, active: 0.12, recovery: 0.45, range: 2.9, arc: 150, damage: 26, cd: 1.2, knockback: 2.5 },
    heavy: { windup: 0.6, active: 0.14, recovery: 0.65, range: 2.9, arc: 110, damage: 50, cd: 3.5, knockback: 4, knockdown: true },
    lunge: { windup: 0.32, active: 0.2, recovery: 0.5, range: 2.0, arc: 120, damage: 32, cd: 4.5, knockback: 5, dash: 12 },
    irony: { windup: 0.35, active: 0.5, recovery: 0.45, range: 2.6, arc: 150, damage: 18, cd: 11, knockback: 0.5, hits: [0.35, 0.62], grabAt: 0.82, hold: 1.1, release: 26, share: 0.5 },
    // FIOS DO LUTO (à distância, só com o Dante de OLHOS ABERTOS): os fios invisíveis que erguem o corpo dela são
    // lançados no alvo — se prendem, puxam a vítima até a frente da foice (o "arrasta a vítima consigo" da Ironia do
    // Destino) e o corte sai em seguida. Dá para esquivar (o fio voa) e defender (o fio bate e cai). Nunca no Dante.
    strings: { windup: 0.55, active: 0, recovery: 0.55, range: 13, speed: 26, damage: 10, cd: 5.5, pullDist: 1.7, pullTime: 0.35 },
  },
  firstCd: { reflex: 0.3, quick: 0.5, heavy: 1.5, lunge: 1.5, irony: 3, strings: 1.0 },
  // chance (por sorteio, a cada 2 s) de atacar o Dante: base + bônus de proximidade; × energia se o adversário é de Energia
  betray: { base: 0.08, near: 0.22, nearDist: 6, closer: 0.15, oppFar: 0.12, oppFarDist: 10, energia: 0.4 },
};

// ruído "em degraus": muda de valor de repente algumas vezes por segundo (os trancos da Marionete) — sem Math.random,
// então não mexe na sequência sorteada do netplay
function jerk(t, k, rate = 5) {
  const n = Math.floor(t * rate + k * 7.31);
  const x = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

// OS GOLPES DA MARIONETE em quadros: [instante (s), giro de cada junta]. Contas do modelo: a foice pende do cotovelo erguido, então eR[0]
// negativo a joga para a frente e para cima, sR[1] positivo varre da direita dela para a frente e sR[0] positivo derruba o cotovelo.
const MPOSE = { ch: [0, 0, 0], nk: [0, 0, 0], sL: [0, 0, 0], eL: [0, 0, 0], hL: [0, 0, 0], sR: [0, 0, 0], eR: [0, 0, 0], hR: [0, 0, 0] };
const M0 = {};
const MARIONETTE_FRAMES = {
  // estalo do braço da foice, quase sem preparo
  reflex: (a) => { const w = a.windup, f = w + a.active, e = f + a.recovery; return [[0, M0], [w, { ch: [0, -0.25, 0], sR: [0, -0.35, 0], eR: [-0.2, 0, 0] }], [w + 0.06, { ch: [0.1, 0.5, 0], sR: [0.1, 1.0, 0], eR: [-0.55, 0, 0.1] }], [f + a.recovery * 0.4, { ch: [0.08, 0.55, 0], sR: [0.1, 1.15, 0], eR: [-0.45, 0, 0.1] }], [e, M0]]; },
  // corte na horizontal: o corpo torce para trás e o braço inteiro varre a frente
  quick: (a) => { const w = a.windup, f = w + a.active, e = f + a.recovery; return [[0, M0], [w * 0.75, { ch: [-0.05, -0.55, 0.05], nk: [0, 0.4, 0], sR: [0, -0.6, 0], eR: [-0.45, 0, -0.25] }], [w, { ch: [-0.05, -0.6, 0.05], nk: [0, 0.4, 0], sR: [0, -0.65, 0], eR: [-0.5, 0, -0.25] }], [f, { ch: [0.18, 0.65, -0.05], nk: [0, -0.3, 0], sR: [0.25, 1.35, 0], eR: [-0.85, 0, 0.1], sL: [-0.2, 0.3, 0.2] }], [f + a.recovery * 0.35, { ch: [0.18, 0.75, -0.05], nk: [0, -0.3, 0], sR: [0.2, 1.5, 0], eR: [-0.7, 0, 0.1], sL: [-0.2, 0.3, 0.2] }], [e, M0]]; },
  // a foice sobe por cima da cabeça, para um instante, e crava à frente
  heavy: (a) => { const w = a.windup, f = w + a.active, e = f + a.recovery; return [[0, M0], [w * 0.65, { ch: [-0.22, -0.2, 0], nk: [-0.35, 0, 0], sR: [-0.15, 0.25, 0], eR: [-2.35, 0, 0], sL: [-0.2, 0.1, 0.1] }], [w, { ch: [-0.28, -0.22, 0], nk: [-0.4, 0, 0], sR: [-0.2, 0.25, 0], eR: [-2.6, 0, 0], sL: [-0.2, 0.1, 0.1] }], [w + a.active * 0.7, { ch: [0.42, 0.25, 0], nk: [0.1, 0, 0], sR: [0.95, 0.75, 0], eR: [-1.35, 0, 0.1], sL: [0.2, 0, 0] }], [f + a.recovery * 0.45, { ch: [0.46, 0.25, 0], nk: [0.15, 0, 0], sR: [1.0, 0.75, 0], eR: [-1.2, 0, 0.1], sL: [0.2, 0, 0] }], [e, M0]]; },
  // investida: os dois braços se abrem para trás e fecham na frente
  lunge: (a) => { const w = a.windup, f = w + a.active, e = f + a.recovery; return [[0, M0], [w, { ch: [-0.2, 0, 0], sL: [-0.2, 0.55, 0], eL: [-0.4, 0, 0], sR: [-0.2, -0.55, 0], eR: [-0.35, 0, 0] }], [w + 0.1, { ch: [0.4, 0, 0], nk: [-0.4, 0, 0], sL: [0.75, -0.75, 0], eL: [-1.75, 0, 0], hL: [-0.4, 0, 0], sR: [0.6, 0.8, 0], eR: [-1.35, 0, 0] }], [f + a.recovery * 0.35, { ch: [0.4, 0, 0], nk: [-0.4, 0, 0], sL: [0.75, -0.85, 0], eL: [-1.6, 0, 0], hL: [-0.4, 0, 0], sR: [0.6, 1.0, 0], eR: [-1.2, 0, 0] }], [e, M0]]; },
  // ironia do destino: corta, corta de volta e a mão de garras agarra
  irony: (a) => {
    const [h1, h2] = a.hits || [0.35, 0.62], g = a.grabAt || 0.82, vai = { ch: [0.15, 0.6, 0], sR: [0.2, 1.3, 0], eR: [-0.8, 0, 0.1] }, vem = { ch: [0.1, -0.35, 0], sR: [0.1, 0.05, 0], eR: [-0.95, 0, -0.3] };
    return [[0, M0], [h1 - 0.08, { ch: [-0.05, -0.55, 0], sR: [0, -0.6, 0], eR: [-0.5, 0, -0.25] }], [h1 + 0.03, vai], [h2 - 0.08, { ...vai, sR: [0.2, 1.45, 0] }], [h2 + 0.03, vem], [g - 0.1, { ...vem, sL: [-0.1, 0.35, 0], eL: [-0.5, 0, 0] }], [g, { ch: [0.35, -0.5, 0], nk: [-0.3, 0, 0], sR: [-0.1, 0.1, 0], eR: [-1.4, 0, 0], sL: [0.8, -0.95, 0], eL: [-1.8, 0, 0], hL: [-0.5, 0, 0] }], [g + 0.4, { ch: [0.3, -0.45, 0], sR: [-0.1, 0.1, 0], eR: [-1.2, 0, 0], sL: [0.8, -0.95, 0], eL: [-1.7, 0, 0] }], [g + 0.8, M0]];
  },
  // segurando a vítima: a garra na frente, a foice armada por cima, a boca escancarada
  drag: () => { const seg = { ch: [0.32, -0.45, 0], nk: [-0.35, 0, 0], sR: [-0.1, 0.35, 0], eR: [-2.2, 0, 0], sL: [0.8, -0.95, 0], eL: [-1.75, 0, 0], hL: [-0.5, 0, 0] }; return [[0, seg], [9, seg]]; },
  // Fios do Luto: os braços sobem com os fios e jogam tudo para a frente
  strings: (a) => { const w = a.windup, e = w + a.recovery; return [[0, M0], [w * 0.7, { ch: [-0.25, 0, 0], nk: [-0.45, 0, 0], sL: [-0.25, 0.2, 0.28], eL: [-0.3, 0, 0.6], sR: [-0.25, -0.2, -0.28], eR: [-0.3, 0, -0.35] }], [w, { ch: [-0.3, 0, 0], nk: [-0.5, 0, 0], sL: [-0.3, 0.25, 0.3], eL: [-0.35, 0, 0.7], sR: [-0.3, -0.25, -0.3], eR: [-0.35, 0, -0.4] }], [w + 0.1, { ch: [0.3, 0, 0], nk: [-0.3, 0, 0], sL: [0.6, -0.6, 0], eL: [-1.7, 0, 0], hL: [-0.4, 0, 0], sR: [0.35, 0.5, 0], eR: [-1.0, 0, 0] }], [e, M0]]; },
};
const M_ZERO = [0, 0, 0];
// interpola os quadros do golpe em `P` (a lista de quadros de cada golpe fica guardada no próprio golpe)
function marionetteFrame(name, a, st, P) {
  const make = MARIONETTE_FRAMES[name];
  if (!make) return;
  const F = a.framesOf === name ? a.frames : ((a.framesOf = name), (a.frames = make(a)));
  let i = 0;
  while (i < F.length - 2 && st >= F[i + 1][0]) i++;
  const u = Math.max(0, Math.min(1, (st - F[i][0]) / Math.max(1e-4, F[i + 1][0] - F[i][0])));
  const k = u * u * (3 - 2 * u), A = F[i][1], B = F[i + 1][1];
  for (const n in P) { const x = A[n] || M_ZERO, y = B[n] || M_ZERO; for (let q = 0; q < 3; q++) P[n][q] = x[q] + (y[q] - x[q]) * k; }
}

export class Marionette {
  constructor(owner, world, pos, o = {}) {
    const cfg = this.configFor(o);
    this.cfg = cfg;
    this.owner = owner;
    this.world = world;
    this.isMarionette = true;
    this.showBar = true;
    this.name = cfg.name || 'A MARIONETE';
    this.radius = cfg.radius;
    this.height = cfg.height;
    this.hp = o.hp ?? cfg.hp;
    this.maxHp = this.hp;
    this.alive = true;
    this.life = o.duration ?? cfg.duration;
    this.t = 0;
    this.seed = (pos.x * 3.7 + pos.z * 1.3) % 10;
    this.pos = pos.clone();
    this.yaw = owner.yaw;
    this.state = 'rise';
    this.stateT = 0;
    this.cds = {};
    for (const k in cfg.attacks) this.cds[k] = (cfg.firstCd && cfg.firstCd[k]) ?? 0.6;
    this.target = owner.opponent;
    this.retarget = 2;
    this.confusionLeft = 0;
    this.flash = 0;
    this.held = null; // quem ela está SEGURANDO (o agarrão)
    this.frozen = false; // parada numa cena (outra coisa: com um campo só para os dois, a cobra que enrolava alguém congelava para sempre)
    this.forceRanged = !!o.ranged; // invocada com o Dante transformado: já nasce com os Fios do Luto
    this.wasRanged = this.ranged;
    this.gait = 0;
    // Momento Passivo: só os limites da arena seguram (atravessa paredes, mesas, pilares)
    this.bounds = { colliders: [], boxes: [], bounds: world.arena.bounds, radius: world.arena.radius };
    this.model = this.buildModel(o);
    world.scene.add(this.model.root);
    this.pool = new THREE.Mesh(new THREE.CircleGeometry(cfg.radius * 2.3, 24), new THREE.MeshBasicMaterial({ color: cfg.poolColor, transparent: true, opacity: 0.85 }));
    this.pool.rotation.x = -Math.PI / 2;
    this.pool.position.set(pos.x, 0.03, pos.z);
    world.scene.add(this.pool);
    this.pool.visible = !cfg.noPool; // Zumbis: sobem de uma poça de sangue de verdade (bloodPools)
    this.model.root.position.copy(this.pos);
    this.model.root.position.y = -3;
  }

  configFor() { return MARIONETTE; }

  // FIOS DO LUTO: valem enquanto o Dante está de OLHOS ABERTOS (a forma transformada tem special.ranged) — também
  // quando ele se transforma com ela já em campo — ou quando ela foi invocada assim
  get ranged() {
    if (!this.isMarionette) return false;
    const o = this.owner;
    return this.forceRanged || !!(o && o.def && o.def.special && o.def.special.ranged) || !!(o && o.findBuff && o.findBuff('awakened'));
  }

  // surgir: sobe reta do Lodo, inclinada
  riseTime() { return 0.9; }
  risePose(k, restY) {
    const root = this.model.root;
    root.position.set(this.pos.x, -3 + k * (3 + restY), this.pos.z);
    this.model.joints.body.rotation.x = (1 - k) * 0.6;
    if (Math.random() < 0.5) this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.2, this.pos.z), { count: 3, color: this.cfg.poolColor, kind: 'smoke', speed: 1.5, up: 1.2, life: 0.6, size: 0.6 });
  }

  // ir embora / morrer: afunda de volta
  vanishPose(k, restY) {
    this.model.root.position.y = restY - k * 3.3;
    this.model.joints.body.rotation.x = k * 0.5;
  }
  buildModel() { return buildMarionette(); }
  restY() { return this.cfg.restY; }

  setState(s) {
    this.state = s;
    this.stateT = 0;
  }

  confuse(duration = 3) {
    if (!this.alive || this.state === 'die' || this.state === 'leave' || this.foe == null) return false;
    this.confusionLeft = Math.max(this.confusionLeft || 0, duration);
    this.retarget = 0;
    return true;
  }

  confusedTarget() {
    if (!(this.confusionLeft > 0)) return null;
    return this.world.npcs
      .filter((n) => n !== this && n.foe != null && n.alive && n.state !== 'die' && n.state !== 'leave' && n.state !== 'rise')
      .sort((a, b) => distXZ(this.pos, a.pos) - distXZ(this.pos, b.pos))[0] || null;
  }

  // a PRESA das fases de defesa (z.prey = () => alvo ou null; z.preyChance): ao nascer, a criatura decide se veio PELA
  // PRESA (a vaca Jennifer) — essas vão direto nela e só largam se alguém encostar (aí brigam com quem está na frente);
  // as outras caçam quem joga, como sempre
  pickPrey() {
    const c = this.prey && this.prey();
    if (!c || !c.alive) return;
    if (this.forPrey === undefined) this.forPrey = Math.random() < (this.preyChance ?? 0.5);
    if (!this.forPrey) return;
    const p = this.target;
    if (p && !p.isPrey && p.state !== 'ko' && distXZ(this.pos, p.pos) < 2.2) return;
    this.target = c;
  }

  chooseTarget() {
    if (this.confusionLeft > 0) { this.target = this.confusedTarget(); return; }
    const opp = this.owner.opponent;
    const dOpp = opp ? distXZ(this.pos, opp.pos) : 99;
    const dDante = distXZ(this.pos, this.owner.pos);
    // autônoma: às vezes vira contra o Dante (mais provável com ele por perto)
    const B = MARIONETTE.betray;
    let chance = B.base;
    if (dDante < B.nearDist) chance += B.near;
    if (dDante < dOpp) chance += B.closer;
    if (dOpp > B.oppFarDist) chance += B.oppFar;
    if (opp && opp.def && opp.def.element === 'energia') chance *= B.energia; // caça preferida: Energia
    if (this.owner.state !== 'ko' && Math.random() < chance) {
      if (this.target !== this.owner) this.owner.notify('A MARIONETE SE VOLTOU CONTRA VOCÊ!', true);
      this.target = this.owner;
      this.retarget = 5; // persegue o Dante até golpear (ou por até 5 s)
    } else this.target = opp;
  }

  // escolhe o golpe pela distância (null = continua andando)
  pickAttack(d) {
    const c = this.cds;
    if (d < 1.6 && c.reflex <= 0) return 'reflex';
    if (d < 2.4 && c.irony <= 0 && Math.random() < 0.3) return 'irony';
    if (d < 2.6 && c.heavy <= 0 && Math.random() < 0.35) return 'heavy';
    if (d < 2.8 && c.quick <= 0) return 'quick';
    // de longe: FIOS DO LUTO (puxa a vítima para a foice)
    if (!(this.confusionLeft > 0) && this.ranged && this.target !== this.owner && !this.target?.isPrey && d > 3.5 && d < this.cfg.attacks.strings.range - 1 && c.strings <= 0) return 'strings';
    if (d > 4 && d < 10 && c.lunge <= 0) return 'lunge';
    return null;
  }

  attackSound(name) { return name === 'irony' ? 'fearGaze' : 'swing'; }

  // passo aos trancos: avança rápido por um instante e quase para (média ≈ 1)
  stepSpeed(d) {
    const g = Math.max(0, Math.sin(this.t * 5.5 + this.seed)) ** 2 * 3.2 + 0.2;
    return this.cfg.speed * g * (d > 7 ? 1.35 : 1);
  }

  update(dt) {
    if (!this.alive) return;
    if (this.frozen && !['rise', 'die', 'leave'].includes(this.state)) { this.pose(dt); return; } // numa cena de entrada (pve/torreIntros.js): parado (mas termina de surgir)
    const w = this.world;
    this.t += dt;
    this.stateT += dt;
    this.confusionLeft = Math.max(0, (this.confusionLeft || 0) - dt);
    for (const k in this.cds) this.cds[k] = Math.max(0, this.cds[k] - dt);
    if (this.flash > 0) this.flash -= dt;
    const J = this.model.joints;
    const root = this.model.root;
    const restY = this.restY();
    // o CHEFE (o Quibungo e o Kerberos: noLeave) nunca vai embora sozinho — só cai lutando (dono, 2026-11-21: "ele fugiu
    // antes de morrer e apareceu A COROA DE ESPINHOS SOBREVIVEU não tem logica isso")
    if (!this.noLeave && this.state !== 'leave' && this.state !== 'die' && (this.t >= this.life || this.owner.state === 'ko')) {
      this.release(false);
      this.setState('leave');
      w.audio.play('drain');
    }

    // ---- surgir / ir embora (afunda na poça)
    if (this.state === 'rise') {
      const k = Math.min(1, this.stateT / this.riseTime());
      this.risePose(k, restY);
      if (k >= 1) { J.body.rotation.x = 0; this.setState('chase'); }
      this.pose(dt);
      return;
    }
    if (this.state === 'leave' || this.state === 'die') {
      const k = Math.min(1, this.stateT / 0.9);
      this.vanishPose(k, restY);
      this.pool.material.opacity = 0.85 * (1 - k);
      if (k >= 1) this.dispose();
      this.pose(dt);
      return;
    }
    // ---- IA: procura, aproxima, escolhe ataque, executa, reposiciona
    this.retarget -= dt;
    // troca de alvo só fora de um ataque (senão o golpe já mirado no outro erra e a "traição" se perde)
    if (this.state === 'chase' && (this.retarget <= 0 || !this.target || this.target.alive === false || this.target.state === 'ko' || this.target.state === 'die' || this.target.state === 'leave')) {
      this.retarget = this.confusionLeft > 0 ? 0.45 : 2;
      this.chooseTarget();
      if (!(this.confusionLeft > 0)) this.pickPrey();
    }
    // o invocado de quem joga escolhe o dele a cada passo (a Marionete que se voltou contra o dono continua nele)
    if (this.state === 'chase' && this.target !== this.owner && !(this.confusionLeft > 0) && invocadoDoJogador(this)) this.target = alvoDoInvocado(this, dt);
    const tg = this.target;
    if (!tg) return;
    // o Dante abriu os olhos com ela em campo: passa a cortar à distância (avisa uma vez)
    const rangedNow = this.ranged;
    if (rangedNow && !this.wasRanged) this.owner.notify('A MARIONETE LANÇA OS FIOS DO LUTO', true);
    this.wasRanged = rangedNow;
    // a PRESA (a vaca Jennifer no Ato 1 de Santo Berço) é grande: a distância conta até a borda dela
    let d = distXZ(this.pos, tg.pos) - (tg.isPrey ? tg.radius : 0);
    const face = yawTo(this.pos, tg.pos);
    const px = this.pos.x;
    const pz = this.pos.z;
    if (this.state === 'chase') {
      this.yaw = face;
      const pick = tg.state !== 'downed' ? this.pickAttack(d) : null;
      if (pick) {
        this.atk = { name: pick, ...this.cfg.attacks[pick], done: [], swung: [], vsOwner: tg === this.owner };
        this.setState('attack');
        w.audio.play(this.attackSound(pick), { volume: 0.7 });
      } else if (d > 1.4) {
        // anda em direção ao alvo, contornando um pouco
        const sp = this.stepSpeed(d);
        const g = this.route ? this.route(this.pos, tg.pos) : null; // há parede no meio (pve/caverna.js): o próximo ponto do caminho
        const go = g ? yawTo(this.pos, g) : face + 0.25;
        this.pos.x += Math.sin(go) * sp * dt;
        this.pos.z += Math.cos(go) * sp * dt;
      }
    } else if (this.state === 'attack' && this.atk.name === 'strings') {
      this.updateStrings(dt, tg, face);
    } else if (this.state === 'attack') {
      const a = this.atk;
      const t = this.stateT;
      if (t < a.windup || (a.hits && t < a.hits[a.hits.length - 1])) this.yaw = face;
      if (a.dash && t >= a.windup && t < a.windup + a.active + 0.1 && d > 1.4) {
        this.pos.x += Math.sin(this.yaw) * a.dash * dt;
        this.pos.z += Math.cos(this.yaw) * a.dash * dt;
        resolveBody(this.bounds, this.pos, this.radius);
        // Golpes de bote precisam checar a distância depois de avançar; usar o d do início do quadro fazia
        // a janela de contato falhar mesmo quando o modelo já tinha alcançado o alvo.
        d = distXZ(this.pos, tg.pos) - (tg.isPrey ? tg.radius : 0);
      }
      const hits = a.hits || [a.windup];
      const win = a.hits ? 0.1 : a.active;
      for (let i = 0; i < hits.length; i++) {
        if (t < hits[i] || t > hits[i] + win) continue;
        if (!a.swung[i]) { a.swung[i] = true; this.swingFx(a, i); }
        if (!a.done[i] && this.strike(a, tg, d)) a.done[i] = true;
      }
      // Ironia do Destino: depois dos dois cortes, agarra quem ainda estiver ao alcance
      if (!(this.confusionLeft > 0) && a.grabAt && !a.grabTried && t >= a.grabAt) {
        a.grabTried = true;
        if (!tg.isPrey && d - tg.radius <= a.range + 0.3 && !['ko', 'downed', 'grabbed', 'launched'].includes(tg.state) && !tg.isInvulnerable() && !w.cinematic) {
          this.grab(tg);
          return this.finishTick(px, pz);
        }
      }
      if (t >= a.windup + a.active + a.recovery) this.endAttack();
    } else if (this.state === 'drag') {
      const g = this.held;
      const a = this.atk;
      // apertar botões sem parar solta mais cedo (cada toque tira 0,15 s do agarrão)
      const inp = g && g.input;
      if (inp && (inp.pressed.physical || inp.pressed.jump || inp.pressed.dodge || inp.pressed.ranged)) a.hold -= 0.15;
      if (!g || g.state !== 'grabbed' || this.stateT >= a.hold) this.release(true);
      else if (this.dragTick) this.dragTick(dt, g, a); // o Carniçal da Esfinge segura dentro das costelas
      else {
        // arrasta a vítima de costas, aos trancos, segurando-a na frente
        const sp = 2.4 * (0.5 + Math.max(0, Math.sin(this.t * 9)));
        this.pos.x -= Math.sin(this.yaw) * sp * dt;
        this.pos.z -= Math.cos(this.yaw) * sp * dt;
        resolveBody(this.bounds, this.pos, this.radius);
        const f = forwardFromYaw(this.yaw, v);
        g.pos.x = this.pos.x + f.x * 1.15;
        g.pos.z = this.pos.z + f.z * 1.15;
        resolveBody(w.arena, g.pos, g.radius || 0.4);
        g.vel.set(0, 0, 0);
        g.yaw = this.yaw + Math.PI;
      }
    }
    return this.finishTick(px, pz);
  }

  finishTick(px, pz) {
    resolveBody(this.bounds, this.pos, this.radius);
    this.gait += Math.hypot(this.pos.x - px, this.pos.z - pz);
    const root = this.model.root;
    root.position.set(this.pos.x, this.restY() + this.bob(), this.pos.z);
    this.pose();
    this.scytheTrail(px, pz);
  }

  // a foice é a única coisa que toca o chão: risca o chão enquanto ela anda
  scytheTrail(px, pz) {
    const J = this.model.joints;
    if (!J.puppet || !J.blade) return;
    this.trailClock = (this.trailClock || 0) + 1;
    if (this.trailClock % 4 || Math.hypot(this.pos.x - px, this.pos.z - pz) < 1e-3) return;
    this.model.root.updateMatrixWorld(true);
    const tip = J.blade.localToWorld(v.set(0.86, -1.46, 0.58)); // a ponta da foice (tools/blender/npc_marionette.py)
    if (tip.y > 0.45) return;
    tip.y = 0.06;
    this.world.fx.burst(tip, { count: 2, color: 0x2a2630, kind: 'smoke', speed: 0.4, up: 0.3, life: 0.5, size: 0.22 });
    this.world.fx.burst(tip, { count: 1, color: 0x8ad8c0, speed: 0.8, up: 0.6, life: 0.25, size: 0.05 });
  }

  bob() { return Math.sin(this.t * 2.2) * 0.1 + jerk(this.t, 9, 3) * 0.04; }

  // FIOS DO LUTO: braços erguidos (preparo), o fio sai voando reto até onde o alvo estava; se pega, puxa e a foice corta
  stringsOrigin(out) {
    return out.set(this.pos.x, this.pos.y + 2.1, this.pos.z).addScaledVector(forwardFromYaw(this.yaw, v), 0.4);
  }

  updateStrings(dt, tg, face) {
    const a = this.atk;
    const w = this.world;
    const t = this.stateT;
    if (!a.thread) {
      this.yaw = face;
      if (t < a.windup) {
        // preparo: os fios brilham em volta dela (aviso para quem vai levar)
        if (Math.random() < 0.6) w.fx.burst(this.stringsOrigin(new THREE.Vector3()), { count: 2, color: 0xe8e2d6, speed: 1.2, up: 0.4, life: 0.3, size: 0.04 });
        return;
      }
      // lança: o fio voa reto até o peito do alvo (onde ele estava agora)
      const from = this.stringsOrigin(new THREE.Vector3());
      const dir = tg.chestPos().sub(from).normalize();
      const tip = from.clone();
      a.thread = { tip, dir, gone: 0, state: 'fly' };
      a.fx = w.fx.chain(() => this.stringsOrigin(new THREE.Vector3()), () => a.thread.tip.clone(), { rope: true, links: 26, thick: 0.01, color: 0xe8e2d6, glow: 0x8ad8c0 });
      w.audio.play('swing', { volume: 0.8, pitch: 1.4 });
      return;
    }
    const th = a.thread;
    if (th.state === 'fly') {
      const step = a.speed * dt;
      th.tip.addScaledVector(th.dir, step);
      th.gone += step;
      const c = tg.chestPos();
      const near = th.tip.distanceTo(c) <= (tg.radius || 0.4) + 0.55;
      if (near && !w.cinematic) {
        const res = applyHit(w, this.owner, tg, {
          damage: a.damage, kind: 'ability', element: 'morte', knockback: 0, dir: th.dir.clone().setY(0).normalize(), sound: 'chainPull', color: 0xe8e2d6, scale: 0.8,
        });
        if (typeof res === 'number' && res > 0 && tg.state !== 'ko' && tg.pullTo) {
          // preso: puxa a vítima até a frente da foice
          const F = forwardFromYaw(yawTo(this.pos, tg.pos), new THREE.Vector3());
          tg.pullTo(new THREE.Vector3(this.pos.x + F.x * a.pullDist, tg.pos.y, this.pos.z + F.z * a.pullDist), { time: a.pullTime, after: 0.55 });
          tg.notify && tg.notify('FIOS DO LUTO', true);
          a.fx.toFn = () => tg.chestPos();
          th.state = 'pull';
          th.t = 0;
        } else {
          th.state = 'back'; // defendeu / esquivou: o fio bate e volta
        }
        return;
      }
      if (th.gone >= a.range) th.state = 'back';
      return;
    }
    if (th.state === 'pull') {
      th.t += dt;
      this.yaw = face;
      if (th.t >= a.pullTime) {
        // chegou: o corte da foice sai na hora
        if (a.fx) a.fx.stop();
        this.cds.strings = a.cd;
        this.atk = { name: 'quick', ...this.cfg.attacks.quick, windup: 0.12, done: [], swung: [], vsOwner: false };
        this.setState('attack');
        w.audio.play('swing', { volume: 0.8 });
      }
      return;
    }
    // recolhe o fio e termina
    th.tip.lerp(this.stringsOrigin(new THREE.Vector3()), Math.min(1, dt * 10));
    th.t = (th.t || 0) + dt;
    if (th.t >= a.recovery) {
      if (a.fx) a.fx.stop();
      this.endAttack();
    }
  }

  strike(a, tg, d) {
    // a PRESA (pve/jennifer.js): não é lutador — só leva o dano (d já é até a borda dela)
    if (tg.isPrey) {
      if (d > a.range + 0.4) return false;
      tg.hurt(a.damage, this);
      this.world.fx.burst(tg.chestPos(new THREE.Vector3()), { count: 8, color: this.cfg.fxColor || 0x3a3a3a, speed: 2, up: 1, life: 0.4, size: 0.12 });
      return true;
    }
    const inArc = a.arc >= 360 || Math.abs(angleDiff(this.yaw, yawTo(this.pos, tg.pos))) <= (a.arc * DEG) / 2;
    if (!(d - tg.radius <= a.range && inArc && Math.abs(tg.pos.y - this.pos.y) < 2.2)) return false;
    if (this.confusionLeft > 0 && tg.foe != null && typeof tg.hitBy === 'function') {
      tg.hitBy(this, Math.max(1, Math.round(a.damage * 0.55)), { kind: 'melee', confused: true });
      return true;
    }
    const heavy = a.name === 'heavy' || a.name === 'slam';
    const res = applyHit(this.world, this.owner, tg, {
      damage: a.damage, kind: 'ability', element: this.cfg.element || 'morte', knockback: a.knockback, launch: !!a.knockdown, lowLaunch: !!a.knockdown,
      stun: a.stun, dir: forwardFromYaw(this.yaw, new THREE.Vector3()), sound: a.sound || (heavy ? 'heavyPunch' : 'bladeHit'), color: this.cfg.fxColor, scale: heavy ? 1.8 : 1.2,
    });
    if (typeof res === 'number' && a.stun && tg.state !== 'ko') tg.stun(a.stun, 'fear');
    return true;
  }

  swingFx(a, i) {
    if (a.name === 'lunge') return;
    const roll = a.name === 'heavy' ? 1.4 : a.name === 'irony' ? (i ? -0.5 : 0.5) : 0.2;
    this.world.fx.slash(new THREE.Vector3(this.pos.x, this.pos.y + 1.4, this.pos.z), this.yaw, { color: 0xbfe8dc, radius: a.range, arc: a.name === 'heavy' ? 2.2 : 2.8, life: 0.25, width: 0.35, roll });
  }

  endAttack() {
    const a = this.atk;
    this.cds[a.name] = a.cd;
    this.atk = null;
    this.setState('chase');
    if (a.vsOwner) { this.target = this.owner.opponent; this.retarget = 2; } // só um golpe "traidor"
  }

  grab(tg) {
    tg.cancelAction && tg.cancelAction();
    tg.setState('grabbed');
    tg.vel.set(0, 0, 0);
    this.held = tg;
    this.setState('drag');
    this.world.audio.play('chainPull', { volume: 0.8 });
    tg.notify && tg.notify('IRONIA DO DESTINO', true);
  }

  // solta quem está preso (hit = arremessa com o golpe final)
  release(hit) {
    const g = this.held;
    const a = this.atk;
    this.held = null;
    if (g && g.state === 'grabbed') {
      g.setState('idle');
      if (hit && a) {
        applyHit(this.world, this.owner, g, {
          damage: a.release, kind: 'ability', element: 'morte', knockback: 4.5, launch: true, lowLaunch: true,
          dir: forwardFromYaw(this.yaw, new THREE.Vector3()), sound: 'heavyPunch', color: this.cfg.fxColor, scale: 1.6,
        });
      }
    }
    if (this.state === 'drag' && a) this.endAttack();
  }

  // ---------------------------------------------------------------- animação procedural das juntas
  pose() {
    const J = this.model.joints;
    this.model.root.rotation.y = this.yaw;
    if (J.puppet) this.posePuppet(J);
    else this.poseLegacy(J);
    updateMarionetteStrings(this.model);
    this.updateFlash();
  }

  // pisca branco ao tomar dano
  updateFlash() {
    const fl = this.flash > 0;
    if (fl === this._fl) return;
    this._fl = fl;
    this.model.root.traverse((o) => {
      if (o.isMesh && o.material && o.material.emissive && !o.userData.isOutline && !o.material.userData.glow) o.material.emissive.setHex(fl ? 0x666666 : 0x000000);
    });
  }

  // modelo do Blender: com as juntas em zero ela JÁ está pendurada na pose da arte (cotovelos erguidos por fios que ninguém vê, a cabeça
  // tombada, a foice pendurada até o chão). Aqui entram os trancos dos fios e, por cima, os quadros de cada golpe
  posePuppet(J) {
    const t = this.t;
    const j = (k, r) => jerk(t, k + this.seed, r);
    const sway = Math.sin(t * 1.7);
    const P = MPOSE;
    for (const k in P) P[k][0] = P[k][1] = P[k][2] = 0;
    const a = this.atk;
    if (a && (this.state === 'attack' || this.state === 'drag')) marionetteFrame(this.state === 'drag' ? 'drag' : a.name, a, this.stateT, P);
    const solto = 1 - Math.min(1, Math.abs(P.eR[0]) + Math.abs(P.sR[1])); // no golpe, os fios puxam firme: menos tremor
    J.chest.rotation.set(0.04 + j(2) * 0.05 + P.ch[0], P.ch[1], sway * 0.05 + j(3) * 0.05 + P.ch[2]);
    J.neck.rotation.set(j(4) * 0.13 + P.nk[0], j(5) * 0.24 + P.nk[1], 0.1 + j(6) * 0.17 + P.nk[2]); // a cabeça pende e sacode
    J.jaw.rotation.x = -0.06 + Math.abs(Math.sin(t * 11)) * 0.13 * (j(12, 2) > 0 ? 1 : 0.15) + P.nk[0] * 0.3; // os dentes batendo
    // o cabelo cai reto, seja qual for o tranco da cabeça e do corpo
    J.hair.rotation.set(-J.neck.rotation.x - J.chest.rotation.x + Math.sin(t * 2.4) * 0.06, 0, -J.neck.rotation.z - J.chest.rotation.z + Math.sin(t * 1.9 + 1) * 0.05);
    for (const [i, l] of J.legs.entries()) {
      l.hip.rotation.set(Math.sin(t * 1.9 + i * 2) * 0.16 + j(13 + i) * 0.09 - J.chest.rotation.x * 0.8, 0, (i ? -1 : 1) * 0.04 + sway * 0.05);
      l.knee.rotation.x = 0.1 + Math.sin(t * 2.3 + i) * 0.14 + j(15 + i) * 0.1;
    }
    J.armL.sh.rotation.set(P.sL[0] + j(7) * 0.07, P.sL[1], P.sL[2] + sway * 0.04 + j(8) * 0.07);
    J.armL.el.rotation.set(P.eL[0] + Math.sin(t * 2.1) * 0.07, P.eL[1], P.eL[2] - sway * 0.05);
    J.armL.hand.rotation.set(P.hL[0] + Math.sin(t * 2.7 + 1) * 0.12, P.hL[1], P.hL[2] + j(17) * 0.1);
    J.armR.sh.rotation.set(P.sR[0] + j(9) * 0.05 * solto, P.sR[1], P.sR[2] + j(10) * 0.05 * solto);
    J.armR.el.rotation.set(P.eR[0] + Math.sin(t * 1.5) * 0.04 * solto, P.eR[1], P.eR[2] - sway * 0.03 * solto);
    J.armR.hand.rotation.set(P.hR[0], P.hR[1], P.hR[2]);
  }

  // modelo provisório (feito em código): a animação antiga
  poseLegacy(J) {
    const t = this.t;
    const sway = Math.sin(t * 1.7);
    J.chest.rotation.z = sway * 0.08;
    J.neck.rotation.x = 0.55 + Math.sin(t * 1.3) * 0.08;
    if (J.hair) J.hair.rotation.x = -0.2 + Math.sin(t * 2.4) * 0.1;
    for (const [i, l] of J.legs.entries()) { l.hip.rotation.x = Math.sin(t * 1.9 + i) * 0.25; l.knee.rotation.x = 0.3 + Math.sin(t * 2.3 + i) * 0.2; }
    let lx = -0.2 + sway * 0.1, lz = 0.5, rx = -0.3 - sway * 0.1, rz = -0.55, ex = -0.4;
    const a = this.atk;
    if ((this.state === 'attack' || this.state === 'drag') && a) {
      const k = Math.min(1, this.stateT / a.windup);
      const after = this.stateT > a.windup;
      if (a.name === 'quick' || a.name === 'reflex' || a.name === 'claw' || a.name === 'bite') { rx = after ? -1.6 : -0.6 - k * 1.4; rz = after ? 0.6 : -1.6 * k - 0.4; }
      if (a.name === 'heavy' || a.name === 'slam') { rx = after ? -0.4 : -2.9 * k; lx = after ? -0.4 : -2.9 * k; ex = after ? -0.1 : -0.8; }
      if (a.name === 'lunge' || a.name === 'irony') { rx = -1.5; lx = -1.5; ex = -0.1; }
    }
    J.chest.rotation.y = 0;
    J.armL.sh.rotation.set(lx, 0, lz);
    J.armR.sh.rotation.set(rx, 0, rz);
    J.armL.el.rotation.x = ex;
    J.armR.el.rotation.x = ex;
  }

  hitTest(p, r) { return this.alive && this.state !== 'rise' && this.state !== 'leave' && this.state !== 'die' && hitTestNpc(this, p, r); }

  hitBy(attacker, dmg) {
    if (!this.alive || this.state === 'die' || this.state === 'leave') return;
    if (this.bossBar) dmg *= 1 + (attacker?.pveMods?.bossDealt || 0); // Caça aos Chefes e Olho da Fresta: o chefe que é criatura também conta (damage.js cuida dos de luta)
    this.hp -= dmg;
    this.flash = 0.1;
    this.world.fx.impact(new THREE.Vector3(this.pos.x, this.pos.y + this.height * 0.55, this.pos.z), this.cfg.fxColor, 1);
    this.world.audio.play('punch', { volume: 0.6 });
    // Ironia do Destino: metade do dano vai para quem ela está segurando
    const g = this.held;
    if (g && this.state === 'drag' && g.state === 'grabbed' && this.atk && this.atk.share) {
      applyHit(this.world, this.owner, g, { damage: dmg * this.atk.share, kind: 'ability', element: 'morte', reaction: false, ignoreInvuln: true, knockback: 0, sound: 'bladeHit', color: this.cfg.fxColor, scale: 0.8 });
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.release(false);
      this.setState('die');
      this.world.audio.play('ko', { volume: 0.6 });
      this.world.fx.burst(new THREE.Vector3(this.pos.x, this.height * 0.5, this.pos.z), { count: 50, color: this.cfg.poolColor, kind: 'smoke', speed: 3, life: 1, size: 0.9 });
      this.onDestroyed(attacker);
    }
  }

  onDestroyed(attacker) { attacker && attacker.notify && attacker.notify('MARIONETE DESTRUÍDA!', true); }

  // some na hora (sem a animação de ir embora): o Outro Lado limpa assim os Zumbis de Sangue que sobram ao trocar de sala
  // e quando o chefe cai — sem isto o Dungeon.enterModule quebrava no meio da troca de sala
  kill() {
    if (!this.alive) return;
    this.dispose();
  }

  dispose() {
    if (!this.alive && !this.model.root.parent) return;
    this.release(false);
    this.alive = false;
    this.world.scene.remove(this.model.root);
    this.world.scene.remove(this.pool);
    this.pool.geometry.dispose();
    this.pool.material.dispose();
    // o modelo é todo dela: libera geometrias e materiais (para de consumir memória e GPU)
    this.model.root.traverse((o) => {
      if (o.geometry && !o.userData.sharedGeometry) o.geometry.dispose();
      if (o.material && !o.userData.isOutline) o.material.dispose();
    });
  }
}

// ================================================================== ZUMBIS DE SANGUE
// Senhor do Sangue (O Diabo, Portador do Trono): de uma poça de sangue sobem Zumbis de Sangue que lutam pelo Diabo
// por alguns segundos. Carne viva vermelha, sem olhos, a cabeça é quase só uma boca de presas. NUNCA traem o dono.
//  - FRACO: magro e rápido, garras e mordida em investida; morre fácil;
//  - FORTE: massa de músculo quase de quatro, lento, golpes pesados (pancada com os dois braços derruba).
export const BLOOD_ZOMBIE = {
  weak: {
    name: 'ZUMBI DE SANGUE', hp: 90, duration: 12, speed: 5.2, radius: 0.5, height: 2.0,
    element: 'sangue', fxColor: 0xc0202c, poolColor: 0x5a0008, noPool: true,
    leg: [0.5, 0.48], crouch: { hip: -0.75, knee: 1.25, chest: 0.62, neck: -0.75 },
    attacks: {
      claw: { windup: 0.22, active: 0.12, recovery: 0.4, range: 1.9, arc: 140, damage: 12, cd: 1.1, knockback: 1.5 },
      bite: { windup: 0.3, active: 0.2, recovery: 0.55, range: 1.6, arc: 120, damage: 20, cd: 4, knockback: 3, dash: 11 },
    },
    firstCd: { claw: 0.3, bite: 1 },
  },
  strong: {
    name: 'ZUMBI DE SANGUE FORTE', hp: 260, duration: 12, speed: 4.0, radius: 0.75, height: 2.5,
    element: 'sangue', fxColor: 0xc0202c, poolColor: 0x5a0008, noPool: true,
    leg: [0.46, 0.44], crouch: { hip: -0.85, knee: 1.35, chest: 0.95, neck: -0.85 },
    attacks: {
      claw: { windup: 0.3, active: 0.14, recovery: 0.45, range: 2.5, arc: 150, damage: 24, cd: 1.3, knockback: 2.5 },
      slam: { windup: 0.6, active: 0.14, recovery: 0.7, range: 2.6, arc: 120, damage: 42, cd: 4, knockback: 4, knockdown: true },
      bite: { windup: 0.35, active: 0.2, recovery: 0.6, range: 2.0, arc: 120, damage: 30, cd: 5, knockback: 4, dash: 10 },
    },
    firstCd: { claw: 0.5, slam: 1.5, bite: 2 },
  },
};

export class BloodZombie extends Marionette {
  configFor(o) { return BLOOD_ZOMBIE[o.strong ? 'strong' : 'weak']; }
  buildModel(o) {
    this.strong = !!o.strong;
    this.isMarionette = false;
    return buildBloodZombie(this.strong);
  }

  // agachado: a altura do quadril depende do quanto as pernas dobram (pés no chão)
  restY() {
    const J = this.model.joints;
    if (!J.zombie) return 0.1;
    const C = this.cfg.crouch;
    const [th, sh] = this.cfg.leg;
    return th * Math.cos(C.hip) + sh * Math.cos(C.hip + C.knee) - th - sh;
  }

  bob() { return Math.sin(this.t * 3) * 0.02; }

  // sobe rastejando da poça de sangue: primeiro as garras, depois o corpo
  riseTime() { return this.strong ? 1.1 : 0.8; }
  risePose(k, restY) {
    const root = this.model.root;
    const e = 1 - (1 - k) * (1 - k);
    root.position.set(this.pos.x, -2.4 * (1 - e) + restY * e, this.pos.z);
    root.scale.setScalar(1);
    this.model.joints.body.rotation.x = (1 - e) * 0.9;
    if (Math.random() < 0.4) this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.15, this.pos.z), { count: 4, color: 0x9a0010, speed: 1.6, up: 2.5, life: 0.5, size: 0.16, gravity: 8 });
  }

  // morreu: desmancha numa poça de sangue; acabou o tempo: afunda de volta
  vanishPose(k, restY) {
    const root = this.model.root;
    if (this.state !== 'die') return super.vanishPose(k, restY);
    root.position.y = restY * (1 - k);
    root.scale.set(1 + k * 0.5, Math.max(0.05, 1 - k * 0.95), 1 + k * 0.5);
    if (!this.melted) {
      this.melted = true;
      addBloodPool(this.world, this.owner, this.pos.x, this.pos.z, { radius: this.strong ? 1.6 : 1.1, life: 6 });
    }
    if (Math.random() < 0.5) this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.3 + (1 - k) * this.height * 0.5, this.pos.z), { count: 5, color: 0xa01018, speed: 2, up: 1, life: 0.5, size: 0.18, gravity: 9 });
  }

  // leal: sempre ataca o adversário do dono
  chooseTarget() {
    if (this.confusionLeft > 0) { this.target = this.confusedTarget(); return; }
    this.target = this.owner.opponent;
  }

  pickAttack(d) {
    const c = this.cds;
    const A = this.cfg.attacks;
    if (A.slam && d < 2.3 && c.slam <= 0 && Math.random() < 0.4) return 'slam';
    if (d < A.claw.range - 0.2 && c.claw <= 0) return 'claw';
    if (d > 2.5 && d < 7 && c.bite <= 0) return 'bite';
    return null;
  }

  attackSound(name) { return name === 'claw' ? 'swing' : 'bloodClaw'; }

  stepSpeed(d) { return this.cfg.speed * (d > 6 ? 1.25 : 1); }

  swingFx(a) {
    if (a.name === 'bite') return;
    this.world.fx.slash(new THREE.Vector3(this.pos.x, this.pos.y + this.height * 0.5, this.pos.z), this.yaw, { color: 0xd02030, radius: a.range, arc: 2.4, life: 0.22, width: 0.3, roll: a.name === 'slam' ? 1.4 : -0.3 });
  }

  onDestroyed() {}

  pose() {
    const J = this.model.joints;
    this.model.root.rotation.y = this.yaw;
    if (!J.zombie) { this.poseLegacy(J); updateMarionetteStrings(this.model); this.updateFlash(); return; }
    const t = this.t;
    const C = this.cfg.crouch;
    const ph = this.gait * (this.strong ? 2.6 : 3.4); // passada segue a distância andada
    const walk = this.state === 'chase' ? 1 : 0;
    const s1 = Math.sin(ph);
    let chest = C.chest + Math.sin(t * 3) * 0.03;
    let neck = C.neck;
    let jaw = 0.15 + Math.sin(t * 2.2) * 0.08;
    // braços: pendurados à frente (o forte apoia no chão), balançando ao contrário das pernas
    // (o de Tinta: braços PENDURADOS retos, colados ao corpo — cfg.armFwd/armOut/elbow)
    const armBase = -chest - (this.cfg.armFwd ?? (this.strong ? 0.45 : 0.25));
    const out = this.cfg.armOut ?? 0.25, sw = this.cfg.armSwing ?? 0.4;
    let la = [armBase - s1 * sw * walk, 0, out], ra = [armBase + s1 * sw * walk, 0, -out];
    let le = this.cfg.elbow ?? (this.strong ? -0.55 : -0.35), re = le;
    let twist = 0;
    const a = this.atk;
    if (a && this.state === 'attack') {
      const st = this.stateT;
      const k = Math.min(1, st / a.windup);
      const after = st > a.windup;
      const rec = after ? Math.min(1, (st - a.windup) / (a.active + 0.15)) : 0;
      if (a.name === 'claw') { // garrada com o braço direito, de cima para baixo na diagonal
        ra = after ? [armBase - 0.3 + rec * 0.6, 0, -0.6] : [armBase - 2.0 * k, 0, -0.6 * k - 0.25];
        re = after ? -0.15 : -1.2 * k;
        twist = after ? -0.45 : 0.35 * k;
        jaw = 0.5;
      } else if (a.name === 'slam') { // ergue os dois braços e martela o chão
        chest = after ? chest + 0.2 : chest - 0.55 * k;
        // ângulo no mundo: −2,7 = acima da cabeça, um pouco à frente (desconta a inclinação do tronco)
        const up = after ? armBase - 0.2 : armBase + (-2.7 - chest - armBase) * k;
        la = [up, 0, 0.3]; ra = [up, 0, -0.3];
        le = re = after ? -0.1 : -0.6 * k;
        jaw = 0.7;
      } else if (a.name === 'bite') { // investida de boca aberta e fecha
        chest += 0.15;
        neck = C.neck - 0.25;
        la = [armBase - 0.9, 0, 0.5]; ra = [armBase - 0.9, 0, -0.5];
        jaw = after && st > a.windup + a.active * 0.6 ? 0.05 : 0.9 * k;
      }
    }
    J.chest.rotation.set(chest, twist, Math.sin(t * 1.6) * 0.04);
    // pernas (filhas do tronco: desconta a inclinação dele): agachadas, passos alternados
    for (const [i, l] of J.legs.entries()) {
      const s = i ? -s1 : s1;
      l.hip.rotation.set(C.hip - chest + s * 0.45 * walk, 0, (i ? -1 : 1) * 0.08);
      l.knee.rotation.x = C.knee + Math.max(0, -s) * 0.5 * walk;
    }
    J.neck.rotation.set(neck - (chest - C.chest) * 0.6 + Math.sin(t * 4.1) * 0.05, Math.sin(t * 1.3) * 0.12, 0);
    if (J.jaw) J.jaw.rotation.x = jaw;
    J.armL.sh.rotation.set(la[0], la[1], la[2]);
    J.armR.sh.rotation.set(ra[0], ra[1], ra[2]);
    J.armL.el.rotation.x = le;
    J.armR.el.rotation.x = re;
    this.updateFlash();
  }
}

// ================================================================== O NINHO DE INTERFLORADOS (Estrangeiro)
// Interflorado (wiki): um Alheio PARASITA de Transmissão — o mesmo grupo do Estrangeiro. PROPOSTA (pedido do dono,
// 2026-11-06): o Estrangeiro planta um NINHO no chão — o limo verde com raízes e olhos — e, por a.life segundos, quando
// o adversário chega perto, um INTERFLORADO AFLORADO brota dele (corpo de gente comum, a cabeça estourada em dedos verdes
// cheios de olhos). Fracos e com pouca vida, mas atrapalham. O ninho tem vida: dá para destruí-lo.
export class InterfloradoNest {
  constructor(owner, world, pos, a) {
    this.owner = owner;
    this.world = world;
    this.a = a;
    this.pos = pos.clone();
    this.pos.y = 0;
    this.radius = 0.7;
    this.height = 0.6;
    this.hp = a.nestHp;
    this.maxHp = this.hp;
    this.alive = true;
    this.isNest = true;
    this.showBar = true;
    this.name = 'NINHO DE INTERFLORADOS';
    this.t = 0;
    this.cd = 0.6; // o primeiro brota rápido
    this.flash = 0;
    this.brood = [];
    const g = new THREE.Group();
    g.position.copy(this.pos);
    const slime = new THREE.MeshBasicMaterial({ color: 0x3a7a18, transparent: true, opacity: 0.85 });
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.85, 28), slime);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.03;
    g.add(pool);
    // o raio de "perto": um anel verde fraco no chão (o adversário vê onde não pisar)
    const ringM = new THREE.MeshBasicMaterial({ color: 0x7aff4a, transparent: true, opacity: 0.22, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(a.near - 0.08, a.near, 48), ringM);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    g.add(ring);
    // as raízes e os olhos que saem do limo
    const rootM = new THREE.MeshToonMaterial({ color: 0x3e4a26 });
    const eyeM = new THREE.MeshBasicMaterial({ color: 0xd8e050 });
    const pupM = new THREE.MeshBasicMaterial({ color: 0x050605 });
    this.roots = [];
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + Math.random() * 0.4;
      const r = 0.15 + Math.random() * 0.5;
      const h = 0.25 + Math.random() * 0.35;
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.035, h, 5), rootM);
      c.position.set(Math.sin(ang) * r, h / 2, Math.cos(ang) * r);
      c.rotation.set((Math.random() - 0.5) * 0.9, 0, (Math.random() - 0.5) * 0.9);
      g.add(c);
      this.roots.push(c);
      if (i % 2 === 0) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), eyeM);
        e.position.set(Math.sin(ang + 0.3) * r * 0.8, 0.06, Math.cos(ang + 0.3) * r * 0.8);
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), pupM);
        p.position.set(0, 0.035, 0);
        e.add(p);
        g.add(e);
      }
    }
    this.group = g;
    this.pool = pool;
    this.ring = ring;
    world.scene.add(g);
  }

  enemies() {
    const f = this.owner;
    return this.world.fighters.filter((x) => x !== f && !(f.team != null && x.team === f.team) && x.state !== 'ko' && x.visible !== false);
  }

  update(dt) {
    if (!this.alive) return;
    this.t += dt;
    this.cd -= dt;
    const a = this.a;
    this.brood = this.brood.filter((n) => n.alive);
    const k = 1 + Math.sin(this.t * 5) * 0.04;
    this.pool.scale.set(k, k, 1);
    this.ring.material.opacity = 0.16 + Math.sin(this.t * 3) * 0.06;
    for (const r of this.roots) r.rotation.y += dt * 0.6;
    if (this.flash > 0) this.flash -= dt;
    if (this.t >= a.life || this.owner.state === 'ko') { this.wither(); return; }
    // no Outro Lado as criaturas também fazem brotar (o ninho de quem joga)
    const vistos = invocadoDoJogador(this) ? inimigos(this.world) : this.enemies();
    const near = vistos.find((e) => distXZ(e.pos, this.pos) <= a.near);
    if (near && this.cd <= 0 && this.brood.length < a.max) {
      this.cd = a.every;
      this.spawn(near);
    }
  }

  spawn(target) {
    const a = this.a;
    const w = this.world;
    const ang = Math.random() * Math.PI * 2;
    const p = new THREE.Vector3(this.pos.x + Math.sin(ang) * 0.5, 0, this.pos.z + Math.cos(ang) * 0.5);
    resolveBody(w.arena, p, 0.45);
    w.fx.burst(new THREE.Vector3(p.x, 0.4, p.z), { count: 22, color: 0x5a9a2a, speed: 2.6, up: 2, life: 0.5, size: 0.14 });
    w.audio.play('fearGaze', { volume: 0.45, pitch: 1.6 }); // o GUINCHO agudo (wiki) quando aflora
    const npc = new DanteClone(this.owner, w, this.brood.length, a.brood.duration, {
      model: 'interflorado', hp: a.brood.hp, damageMult: 1, element: 'transmissao', rise: true, strikes: a.brood.strikes,
      restyle(m) { m.material.transparent = false; },
    });
    npc.isInterflorado = true;
    npc.pos.copy(p);
    npc.yaw = yawTo(p, target.pos);
    this.brood.push(npc);
    w.addNpc(npc);
  }

  hitTest(p, r) { return this.alive && hitTestNpc(this, p, r); }

  hitBy(attacker, dmg) {
    if (!this.alive) return;
    this.hp -= dmg;
    this.flash = 0.1;
    this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.3, this.pos.z), { count: 10, color: 0x5a9a2a, speed: 2.4, life: 0.35, size: 0.12 });
    this.world.audio.play('punch', { volume: 0.5, pitch: 0.7 });
    if (this.hp <= 0) {
      this.hp = 0;
      attacker && attacker.notify && attacker.notify('NINHO DESTRUÍDO!', true);
      this.wither();
    }
  }

  // o ninho seca e some (os Interflorados que já brotaram ficam até o tempo deles acabar)
  wither() {
    if (!this.alive) return;
    this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.3, this.pos.z), { count: 30, color: 0x2a3a14, kind: 'smoke', speed: 1.8, up: 1, life: 0.7, size: 0.4 });
    this.kill();
  }

  kill() { this.dispose(); }

  dispose() {
    if (!this.alive && !this.group.parent) return;
    this.alive = false;
    this.world.scene.remove(this.group);
    this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }
}

// o ZUMBI DE SANGUE GIGANTE: o minichefe das ondas da Ilha de Tipora (pedido do dono, 2026-11-18: "a cada X ondas vem
// um boss, um bicho mais forte sozinho"; o gigante é PROPOSTA). É o Zumbi Forte 1,45× maior, mais lento e mais pesado,
// com a vida própria (o Dungeon passa `hp`). O modelo é o mesmo, escalado na raiz.
const GIANT_SCALE = 1.45;
BLOOD_ZOMBIE.giant = {
  ...BLOOD_ZOMBIE.strong,
  name: 'ZUMBI DE SANGUE GIGANTE', hp: 900, speed: 3.7, radius: 1.05, height: 3.6,
  attacks: {
    // mais dano e o ARREMESSO longe (dono, 2026-11-19: "esses zumbis de sangue enormes deviam dar mais dano e te
    // arremessar pra longe"). PROPOSTA: os números.
    claw: { ...BLOOD_ZOMBIE.strong.attacks.claw, range: 3.3, damage: 40, cd: 1.5, knockback: 4.5 },
    slam: { ...BLOOD_ZOMBIE.strong.attacks.slam, range: 3.6, damage: 68, cd: 4.5, knockback: 11, knockdown: true },
    bite: { ...BLOOD_ZOMBIE.strong.attacks.bite, range: 2.8, damage: 48, cd: 6, knockback: 6 },
  },
};

export class GiantBloodZombie extends BloodZombie {
  configFor() { return BLOOD_ZOMBIE.giant; }
  buildModel(o) {
    const m = super.buildModel({ ...o, strong: true });
    this.giant = true;
    return m;
  }
  restY() { return super.restY() * GIANT_SCALE; }
  risePose(k, restY) {
    super.risePose(k, restY);
    this.model.root.scale.setScalar(GIANT_SCALE);
  }
  vanishPose(k, restY) {
    super.vanishPose(k, restY);
    this.model.root.scale.multiplyScalar(GIANT_SCALE);
  }
  // os golpes saem no alcance do corpo grande
  pickAttack(d) {
    const c = this.cds;
    const A = this.cfg.attacks;
    if (d < 3.2 && c.slam <= 0 && Math.random() < 0.4) return 'slam';
    if (d < A.claw.range - 0.2 && c.claw <= 0) return 'claw';
    if (d > 3.2 && d < 8 && c.bite <= 0) return 'bite';
    return null;
  }
}

// o ZUMBI DE TINTA (O Segredo na Ilha; wiki "Zumbi de Tinta"): um morador tomado pela Tinta — garras e MORDIDA (a
// mordida deixa a vítima derretendo um instante, como a Tinta). Sem rosto (um buraco de mordida sob o cabelo), curvado,
// a cabeça baixa; deixa um RASTRO DE TINTA por onde anda e morre numa poça de tinta. PROPOSTA: os números.
BLOOD_ZOMBIE.ink = {
  ...BLOOD_ZOMBIE.weak,
  name: 'ZUMBI DE TINTA', hp: 130, speed: 4.8, radius: 0.48, height: 1.9,
  element: 'tinta', fxColor: 0x8a4a22, poolColor: 0x2a1006,
  // a postura do dono: o corpo ENCURVADO, a CABEÇA PARA BAIXO (o cabelo cobre o buraco do rosto) e os BRAÇOS
  // PENDURADOS, balançando pouco
  crouch: { hip: -0.5, knee: 0.75, chest: 0.5, neck: 0.5 },
  armFwd: -0.05, armOut: 0.1, armSwing: 0.22, elbow: -0.15,
  attacks: {
    claw: { ...BLOOD_ZOMBIE.weak.attacks.claw, damage: 13 },
    bite: { ...BLOOD_ZOMBIE.weak.attacks.bite, damage: 18, melt: true },
  },
};

const INK_SPIT = { range: 11, keep: 6, windup: 0.5, cd: 3.2, speed: 13, damage: 9, sanity: 0.14 };
const INK_GLOB_MAT = new THREE.MeshBasicMaterial({ color: 0x1a0a04 });

export class InkZombie extends BloodZombie {
  configFor() { return BLOOD_ZOMBIE.ink; }
  buildModel(o) {
    this.strong = false;
    this.inkZombie = true;
    this.spitter = !!(o && o.spitter);
    this.globs = [];
    this.isMarionette = false;
    return buildInkZombie(o && o.kind);
  }
  strike(a, tg, d) {
    const ok = super.strike(a, tg, d);
    // a mordida da Tinta: a vítima fica derretendo (mais lenta e mais fraca por 2 s)
    if (ok && a.melt && tg.addBuff && tg.state !== 'ko') tg.addBuff({ type: 'lodoWeak', name: 'DERRETENDO (TINTA)', time: 2, duration: 2, mult: 0.9, affects: ['melee', 'ranged', 'ability'], speedMult: 0.85 });
    return ok;
  }
  // o que CUSPE TINTA de longe (dono, 2026-11-19: "devia ter alguns zumbis de tinta que jogam tinta em você à distancia
  // e essa tinta tira sua sanidade e um pouco de vida"; PROPOSTA: quanto e de quanto em quanto): fica a 6–11 m, prepara
  // 0,5 s (a cabeça sobe, a tinta borbulha na boca) e solta a bola de tinta no alvo; acertou → um pouco de vida, uma
  // mordida na SANIDADE e o derretendo. Os outros continuam no corpo a corpo.
  stepSpeed(d) {
    if (this.spitter && d < INK_SPIT.keep) return 0; // cuspidor: não chega perto
    return super.stepSpeed(d);
  }

  updateSpit(dt) {
    const S = INK_SPIT;
    this.spitCd = (this.spitCd ?? 1.5 + Math.random() * 2) - dt;
    const tg = this.target;
    if (this.spitWind != null) {
      this.spitWind -= dt;
      if (tg) this.yaw = yawTo(this.pos, tg.pos);
      if (Math.random() < dt * 20) this.world.fx.burst(new THREE.Vector3(this.pos.x, 1.5, this.pos.z), { count: 1, color: 0x1a0a04, speed: 0.6, up: 0.6, life: 0.3, size: 0.09 });
      if (this.spitWind <= 0) { this.spitWind = null; if (tg && tg.state !== 'ko') this.spit(tg); }
    } else if (tg && this.state === 'chase' && this.spitCd <= 0 && tg.state !== 'ko') {
      const d = distXZ(this.pos, tg.pos);
      if (d > 3.5 && d < S.range) { this.spitWind = S.windup; this.spitCd = S.cd + Math.random(); this.world.audio.play('drain', { volume: 0.45, pitch: 0.6 }); }
    }
    for (let i = this.globs.length - 1; i >= 0; i--) {
      const g = this.globs[i];
      g.t += dt;
      g.mesh.position.addScaledVector(g.vel, dt);
      g.vel.y -= 9 * dt;
      const tgt = g.tg;
      const hit = tgt && tgt.state !== 'ko' && tgt.chestPos().distanceTo(g.mesh.position) < 0.9;
      if (hit || g.mesh.position.y <= 0.05 || g.t > 2.5) {
        if (hit) {
          applyHit(this.world, this.owner, tgt, { damage: S.damage, kind: 'ability', element: 'tinta', knockback: 0.4, hitstun: 0.15, sound: 'clawHit', color: 0x2a1006, scale: 0.8 });
          if (tgt.energy !== undefined) tgt.energy = Math.max(0, tgt.energy - (tgt.maxEnergy || 100) * S.sanity);
          if (tgt.addBuff && tgt.state !== 'ko') tgt.addBuff({ type: 'lodoWeak', name: 'TINTA (SANIDADE)', time: 2, duration: 2, mult: 0.92, affects: ['melee', 'ranged', 'ability'], speedMult: 0.85 });
        }
        inkSplash(this.world, new THREE.Vector3(g.mesh.position.x, 0.05, g.mesh.position.z), { size: 0.7, life: 3 });
        this.world.scene.remove(g.mesh);
        g.mesh.geometry.dispose();
        this.globs.splice(i, 1);
      }
    }
  }

  spit(tg) {
    const S = INK_SPIT;
    const from = new THREE.Vector3(this.pos.x, 1.5, this.pos.z);
    const to = tg.chestPos();
    const T = Math.max(0.35, from.distanceTo(to) / S.speed);
    const vel = new THREE.Vector3((to.x - from.x) / T, (to.y - from.y) / T + 4.5 * T, (to.z - from.z) / T); // um arco curto
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), INK_GLOB_MAT);
    mesh.position.copy(from);
    this.world.scene.add(mesh);
    this.globs.push({ mesh, vel, tg, t: 0 });
    this.world.audio.play('swing', { volume: 0.5, pitch: 0.6 });
  }

  // o RASTRO de tinta: uma gota no chão a cada ~0,45 m andado
  update(dt) {
    if (this.spitter && this.alive && this.state !== 'die') this.updateSpit(dt);
    else if (this.globs && this.globs.length) this.updateSpit(dt);
    const r = super.update(dt);
    if (this.state === 'chase' || this.state === 'attack') {
      const lx = this.trailX ?? this.pos.x, lz = this.trailZ ?? this.pos.z;
      if (Math.hypot(this.pos.x - lx, this.pos.z - lz) > 0.45) {
        this.trailX = this.pos.x; this.trailZ = this.pos.z;
        inkTrail(this.world, this.pos);
      }
    }
    return r;
  }
  dispose() {
    for (const g of this.globs || []) { this.world.scene.remove(g.mesh); g.mesh.geometry.dispose(); }
    this.globs = [];
    super.dispose();
  }

  // morre numa poça de TINTA (não de sangue)
  vanishPose(k, restY) {
    if (this.state === 'die' && !this.melted) { this.melted = true; inkSplash(this.world, new THREE.Vector3(this.pos.x, 0.05, this.pos.z), { size: 1.1, life: 4 }); }
    super.vanishPose(k, restY);
  }
}

import * as THREE from 'three';
import { Timeline, yawTo, distXZ } from '../core/util.js';

// MIGUEL CARIAD (Equipe Kelvin; characters/miguel.js). Cânone: consegue tudo na conversa. A mecânica é PROPOSTA:
//  - BOA CONVERSA: quem está perto para para ouvir e fica DISTRAÍDO;
//  - a passiva `distraido`: o próximo golpe do Miguel nele dói mais e gasta a distração.
const seq = (tl) => ({ update: (dt) => tl.update(dt), cancel() {} });
const LINES = ['OPA, TUDO BEM?', 'BELA BOTA, HEIN?', 'SÓ UMA PERGUNTA.', 'EU CONHEÇO VOCÊ?'];
const marked = (f, v) => { const b = v && v.findBuff && v.findBuff('distraido'); return b && b.owner === f ? b : null; };

export const MIGUEL_TYPES = {
  boaConversa: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp && opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('mig_talk', { restart: true, duration: a.windup + a.recovery });
      f.notify(LINES[Math.floor(Math.random() * LINES.length)], true);
      world.audio.play('ready', { volume: 0.4, pitch: 0.9 });
      tl.add(a.windup, () => {
        if (!opp || opp.state === 'ko') return;
        if (distXZ(f.pos, opp.pos) - opp.radius > a.range) { f.notify('LONGE DEMAIS'); return; }
        if (opp.isInvulnerable()) return; // esquivou: nem ouviu
        const old = opp.findBuff('distraido');
        if (old) old.time = 0;
        opp.addBuff({ type: 'distraido', name: 'DISTRAÍDO', owner: f, time: a.duration, duration: a.duration, mult: a.mult, affects: ['melee', 'ranged', 'ability'], color: a.color });
        if (opp.state !== 'grabbed' && opp.state !== 'downed') opp.stun(a.stun, 'turn_look');
        opp.notify('DISTRAÍDO', true);
        const head = opp.chestPos();
        head.y += 0.75;
        world.fx.ring(head, { color: a.color, radius: 0.5, life: 0.5, vertical: true, yaw: opp.yaw, inner: 0.85 });
        world.fx.ring(new THREE.Vector3(opp.pos.x, opp.pos.y + 0.06, opp.pos.z), { color: a.color, radius: 1, life: 0.5, inner: 0.88 });
        world.onHit && world.onHit(f, opp, 0, { kind: 'ability', ability: a.id });
      });
      tl.end(a.windup + a.recovery);
      return seq(tl);
    },
  },
};

export const MIGUEL_PASSIVES = {
  distraido: {
    damageMod: ({ attacker, victim, kind, passive }) => (kind !== 'status' && kind !== 'burn' && marked(attacker, victim) ? passive.mult : 1),
    onHitDealt({ attacker, victim, kind }) {
      const b = kind !== 'status' && kind !== 'burn' && marked(attacker, victim);
      if (!b) return;
      b.owner = null;
      b.time = 0.01;
      attacker.notify('PEGUEI DISTRAÍDO!', true);
    },
  },
};

// CpuController: puxa conversa à meia distância, quando ninguém está batendo nele
export const miguelCpuPrior = (a, f, { distance, threat }) => (threat || marked(f, f.opponent) || distance > a.range - 0.5 ? 0 : distance < 1.6 ? 0.6 : 1.5);

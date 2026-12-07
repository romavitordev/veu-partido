import * as THREE from 'three';
import { yawTo, angleDiff, DEG } from '../core/util.js';
import { applyHit } from './damage.js';

// GAIUS — reformulação do kit (v6.5.0, docs/reanalise-kits-defasados.md §5). Cânone: a única habilidade dele (sem nome
// revelado) ANULAVA uma habilidade usada contra ele; o veterano cansado que sabe a força que tem; a maça de uma mão.
// PROPOSTA de jogo:
//  - ANULAR (nullWindow): uma janela curta (0,8 s). A habilidade que o acertar nela é DESFEITA — não causa nada, quem
//    usou é interrompido e a recarga dela dobra;
//  - FORMAÇÃO (formation): o velho legionário se planta e a maça rebate de volta os tiros que vêm de frente (sem escudo
//    no cânone: é a maça que bate no projétil);
//  - passiva VETERANO (veteranGrit): abaixo de 30% de vida, não recua dos golpes e bate mais forte.

const front = (victim, attacker, maxDeg) => Math.abs(angleDiff(victim.yaw, yawTo(victim.pos, attacker.pos))) <= maxDeg * DEG;

// damage.js: chamado antes do golpe entrar. true = a habilidade foi anulada (o golpe não entra)
export function nullifyCounter(world, attacker, victim, o) {
  const nw = victim.nullWindow;
  if (!nw || world.time > nw.until || o.kind !== 'ability' || !attacker || attacker !== victim.opponent) return false;
  victim.nullWindow = null;
  nw.hit = true;
  // a habilidade em andamento acaba aqui
  if (attacker.state === 'ability') attacker.cancelAction();
  attacker.stun(nw.stun ?? 0.6, 'stagger');
  const id = attacker.lastAbilityId;
  const ab = id && (attacker.def.abilities || []).find((x) => x.id === id);
  if (ab) attacker.cooldowns[id] = Math.max(attacker.cooldowns[id] || 0, ab.cooldown * (nw.cooldownMult ?? 2));
  victim.addEnergy(nw.refund ?? 10);
  const c = nw.color ?? 0x9a5aff;
  world.fx.ring(victim.chestPos(), { color: c, radius: 1.8, life: 0.4, vertical: true, yaw: victim.yaw });
  world.fx.ring(new THREE.Vector3(victim.pos.x, 0.06, victim.pos.z), { color: c, radius: 2.4, life: 0.45 });
  world.fx.burst(attacker.chestPos(), { count: 22, color: c, speed: 3, life: 0.5, size: 0.16 });
  world.audio.play('perfectBlock', { volume: 0.8, pitch: 0.6 });
  world.cameraRig.shake(0.18, 0.15);
  victim.notify('ANULADO!', true);
  attacker.notify(ab ? `${ab.name.toUpperCase()}: ANULADA` : 'ANULADA', true);
  return true;
}

// damage.js: na Formação, o tiro que vem de frente quica na maça e volta para quem atirou
export function formationDeflect(world, attacker, victim, o) {
  const fm = victim.findBuff && victim.findBuff('formation');
  if (!fm || !attacker || attacker === victim || o.reflected || o.grab) return false;
  const shot = o.kind === 'ranged' || (o.kind === 'ability' && o.pos);
  if (!shot || !front(victim, attacker, fm.arc ?? 80)) return false;
  const back = Math.round((o.damage || 0) * (fm.reflect ?? 1));
  const from = victim.chestPos();
  world.fx.flash(from, { color: fm.color, size: 1.2, life: 0.12 });
  world.fx.burst(from, { count: 10, color: 0xd8dde4, speed: 3, life: 0.25, size: 0.1 });
  world.audio.play('blockHit', { volume: 0.8, pitch: 1.3 });
  victim.anim.play('mace_side', { restart: true, duration: 0.3 });
  if (back > 0 && attacker.state !== 'ko') {
    world.fx.tracer(from, attacker.chestPos(), { color: fm.color, life: 0.18, width: 0.07 });
    world.after(0.12, () => {
      if (attacker.state === 'ko') return;
      applyHit(world, victim, attacker, { damage: back, kind: 'ranged', knockback: 1.4, hitstun: 0.4, reflected: true, color: fm.color, sound: 'heavyPunch' });
    });
  }
  if (!fm.said) { fm.said = true; victim.notify('VOLTA PRA VOCÊ!', true); }
  return true;
}

// damage.js: VETERANO — com pouca vida, o velho não recua (golpes fortes, lançamentos e agarrões ainda derrubam)
export function veteranHolds(victim, o, launch) {
  const p = (victim.def.passives || []).find((q) => q.type === 'veteranGrit');
  if (!p || o.kind === 'special' || o.grab || o.guardBreak || launch) return false;
  if (victim.health > victim.maxHealth * (p.below ?? 0.3)) return false;
  if (!victim.gritSaid) { victim.gritSaid = true; victim.notify('AINDA DOU CONTA!', true); }
  return true;
}

export const GAIUS_TYPES = {
  nullWindow: {
    start(f, a, world) {
      const opp = f.opponent;
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      const win = a.window ?? 0.8;
      f.anim.play(a.anim || 'counter_stance', { restart: true, duration: win + a.recovery });
      world.audio.play('ritual', { volume: 0.5, pitch: 0.8 });
      const nw = (f.nullWindow = { until: world.time + win, stun: a.stun, cooldownMult: a.cooldownMult, refund: a.refund, color: a.color, hit: false });
      // a aura roxa da memória dele: o Símbolo acende enquanto a janela está aberta
      world.fx.ring(f.chestPos(), { color: a.color, radius: 1.1, life: win, vertical: true, yaw: f.yaw });
      world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: 1.6, life: win });
      f.notify(a.label || 'ANULAR', true);
      let t = 0;
      const clear = () => { if (f.nullWindow === nw) f.nullWindow = null; };
      return {
        update(dt) {
          t += dt;
          f.vel.x = 0;
          f.vel.z = 0;
          if (nw.hit) { clear(); return t >= 0.25; } // anulou: o velho já está livre
          if (t > win && t - dt <= win) { clear(); f.notify(a.missLabel || 'NADA PARA ANULAR', true); }
          if (t >= win + a.recovery) { clear(); return true; }
          return false;
        },
        cancel: clear,
      };
    },
  },

  formation: {
    start(f, a, world) {
      const opp = f.opponent;
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'block_weapon', { restart: true, duration: a.duration + 0.1 });
      world.audio.play('blockHit', { volume: 0.6, pitch: 0.7 });
      world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: 1.4, life: 0.4 });
      f.notify(a.label || 'FORMAÇÃO!', true);
      const buff = { type: 'formation', name: a.label || 'FORMAÇÃO', time: a.duration, duration: a.duration, reflect: a.reflectMult, arc: a.arc, color: a.color, takenMult: a.takenMult, knockbackTakenMult: 0.3 };
      f.addBuff(buff);
      let t = 0;
      return {
        update(dt) {
          t += dt;
          f.vel.x = 0;
          f.vel.z = 0;
          // planta os pés virado para o adversário
          if (opp && opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
          if (t >= a.duration) { buff.done = true; return true; }
          return false;
        },
        cancel() { buff.done = true; },
      };
    },
  },
};

import * as THREE from 'three';
import { Timeline, yawTo, forwardFromYaw } from '../core/util.js';
import { applyHit } from './damage.js';
import { findSpotBehind } from './positioning.js';
import { openScene } from './passives.js';

// ARNALDO FRITZ — reformulação do kit (v6.5.0, docs/reanalise-kits-defasados.md §4). Ele é ATOR: a luta é uma cena.
// PROPOSTA de jogo (o cânone dá o ator famoso, o veterano dos Aniquiladores e a esgrima — não números):
//  - passiva ATOR (passives.js actorScene): a FINTA abre a cena; cada golpe que entra com a cena aberta enche o medidor
//    de CENA. Cheio, a próxima habilidade sai como ATO FINAL (dano dobrado);
//  - ENSAIO GERAL (rehearsedFall): "já ensaiou essa cena" — se for atingido na janela, cai de mentira, rola e reaparece
//    nas costas de quem bateu com um corte (reage ao GOLPE; a Aliança Falsa da Celestine reage igual, e usa o mesmo
//    gancho de damage.js, `allianceStance`);
//  - ANIQUILADOR (arnStance): uma postura que se alterna num botão — ATOR (finta, esquiva e a cena) ou ANIQUILADOR
//    (golpes físicos mais fortes e rápidos, firme no chão, mas sem finta e sem cena).

function setStanceLabel(f, a, inAnnihilator) {
  f.abilityLabel = { ...(f.abilityLabel || {}), [a.id]: inAnnihilator ? (a.backLabel || 'ATOR') : (a.label || 'ANIQUILADOR') };
}

export const ARNALDO_TYPES = {
  arnStance: {
    start(f, a, world) {
      const cur = f.findBuff('annihilator');
      f.vel.x = 0;
      f.vel.z = 0;
      if (cur) {
        // volta a ser o ATOR: a postura solta, a esquiva de volta
        cur.done = true;
        f.anim.play(a.backAnim || 'arn_bow', { restart: true, duration: 0.45 });
        if (a.refillDodges) f.dodges = Math.max(f.dodges, a.refillDodges);
        f.notify(a.backLabel || 'ATOR', true);
        world.audio.play('ready', { volume: 0.5, pitch: 1.3 });
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.backColor ?? 0xc0141c, radius: 1.1, life: 0.35 });
        setStanceLabel(f, a, false);
        return { update: (() => { let t = 0; return (dt) => (t += dt) >= 0.3; })(), cancel() {} };
      }
      // o veterano dos Aniquiladores aparece: mais baixo, olhar fixo
      f.anim.play(a.anim || 'arn_focus', { restart: true, duration: a.animTime ?? 0.55 });
      world.audio.play('perfectBlock', { volume: 0.5, pitch: 0.7 });
      world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: 1.4, life: 0.4 });
      f.notify(a.label || 'ANIQUILADOR', true);
      f.addBuff({
        type: 'annihilator', name: a.label || 'ANIQUILADOR', time: Infinity, duration: Infinity,
        mult: a.damageMult, affects: ['melee'], atkSpeed: a.atkSpeed, knockbackTakenMult: a.knockbackTakenMult,
        lockIds: a.lockIds, lockMsg: a.lockMsg, noScene: true,
        // virou O Anfitrião (kit novo): a postura de Aniquilador não vai junto
        onTick() { if (!(f.def.abilities || []).some((x) => x.type === 'arnStance')) this.done = true; },
        onEnd() { setStanceLabel(f, a, false); },
      });
      setStanceLabel(f, a, true);
      let t = 0;
      return { update: (dt) => (t += dt) >= (a.animTime ?? 0.55) * 0.7, cancel() {} };
    },
  },

  rehearsedFall: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp) return null;
      const [w0, w1] = a.window;
      const st = (f.allianceStance = { active: false, betrayed: null });
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'arn_guard', { restart: true, duration: w1 + a.recovery });
      if (a.sound) world.audio.play(a.sound, { volume: 0.6 });
      const clear = () => { if (f.allianceStance === st) f.allianceStance = null; };
      let t = 0;
      let fellAt = null;
      let end = w1 + a.recovery;
      let arc = null;
      const tl = new Timeline();
      const fall = () => {
        // a queda de mentira: o golpe "pega", ele voa para trás exagerado... e já está rolando
        fellAt = t;
        f.invuln = Math.max(f.invuln, a.fallTime + a.rollTime + 0.1);
        f.anim.play('launched', { restart: true, duration: a.fallTime });
        f.notify(a.fallLabel || 'AAAH!', true);
        world.audio.play('heavyPunch', { volume: 0.45, pitch: 1.2 });
        world.fx.burst(f.chestPos(), { count: 10, color: 0xd8dde4, speed: 2, life: 0.3, size: 0.12 });
        // o rolamento contorna o adversário (em arco, sem atravessar o corpo — senão o empurra junto) até as costas dele
        const a0 = Math.atan2(f.pos.x - opp.pos.x, f.pos.z - opp.pos.z);
        const backYaw = opp.yaw; // "as costas" de quando ele bateu (ele vira enquanto o Arnaldo rola)
        let da = Math.atan2(-Math.sin(backYaw), -Math.cos(backYaw)) - a0;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        arc = { backYaw, a0, da, r0: Math.max(1.3, Math.hypot(f.pos.x - opp.pos.x, f.pos.z - opp.pos.z)) };
        tl.add(a.fallTime, () => {
          f.anim.play('getup', { restart: true, duration: a.rollTime });
          world.audio.play('swing', { volume: 0.6, pitch: 0.8 });
        });
        tl.add(a.fallTime + a.rollTime, () => {
          const spot = findSpotBehind(world.arena, { x: opp.pos.x, z: opp.pos.z, yaw: arc.backYaw }, { distance: 1.4, radius: f.radius || 0.5 });
          if (spot) f.pos.set(spot.x, Math.max(0, opp.pos.y), spot.z);
          f.yaw = yawTo(f.pos, opp.pos);
          opp.surprised = Math.max(opp.surprised || 0, 0.5);
          f.notify(a.revealLabel || 'ERA ENSAIADO!', true);
          f.anim.play(a.strikeAnim || 'arn_bowcut', { restart: true, duration: 0.42 });
        });
        tl.add(a.fallTime + a.rollTime + 0.14, () => {
          if (opp.state === 'ko') return;
          world.fx.slash(f.chestPos(), f.yaw, { color: a.color, radius: 2.2, arc: 2.6, life: 0.3, width: 0.45, roll: -0.6 });
          const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', knockback: a.knockback ?? 2.6, hitstun: a.hitstun ?? 0.7, unblockable: true, color: a.color, sound: 'bladeHit', scale: 1.5, dir: forwardFromYaw(f.yaw) });
          if (typeof res === 'number' && res > 0) world.cameraRig.shake(0.22, 0.18);
          openScene(f, world); // a queda ensaiada também é uma finta: a cena abre
        });
        end = t + a.fallTime + a.rollTime + 0.14 + a.recovery;
      };
      return {
        update(dt) {
          t += dt;
          if (fellAt === null) {
            f.vel.x = 0;
            f.vel.z = 0;
            st.active = f.allianceStance === st && t >= w0 && t <= w1;
            if (t >= w0 && t - dt < w0) {
              f.notify(a.offerLabel || 'ENSAIO GERAL', true);
              world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: 1.2, life: w1 - w0 });
            }
            if (st.betrayed) { st.active = false; fall(); }
            else if (t > w1 && t - dt <= w1) f.notify(a.missLabel || 'SEM PLATEIA', true); // ninguém mordeu a isca
          } else {
            // o rolamento leva até as costas do adversário
            const k = (t - fellAt - a.fallTime) / a.rollTime;
            if (k > 0 && k < 1) {
              const e = k * k * (3 - 2 * k);
              const ang = arc.a0 + arc.da * e;
              const r = arc.r0 + (1.4 - arc.r0) * e;
              f.pos.x = opp.pos.x + Math.sin(ang) * r;
              f.pos.z = opp.pos.z + Math.cos(ang) * r;
            }
            f.vel.x = 0;
            f.vel.z = 0;
            tl.update(dt);
          }
          if (t >= end) { clear(); return true; }
          return false;
        },
        cancel: clear,
      };
    },
  },
};

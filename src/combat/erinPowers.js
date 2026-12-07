import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw } from '../core/util.js';
import { applyHit } from './damage.js';

// OS PODERES DA ERIN PARKER (v6.5.0 — reformulação do kit; characters/erin.js; docs/reanalise-kits-defasados.md §3).
// Cânone de base: a engenheira "com uma estranha admiração por explosões" e as granadas feitas por ela (Supernova,
// Nebulosa), o Amuleto Elétrico (choque em quem a toca). Os números e as mecânicas de jogo são PROPOSTA.
//  - CINTO DE GRANADAS: uma habilidade, três munições (cada tipo com cargas próprias que voltam devagar). Apertar
//    arremessa a selecionada; com o analógico PARA TRÁS troca o tipo. A HUD mostra o tipo e as cargas.
//  - GRANADA COZIDA: segura para cozinhar — quanto mais tempo, maior a explosão; passou do ponto, explode na mão.
//  - AMULETO ELÉTRICO (ativo): descarga em volta dela que empurra e atordoa; por alguns segundos, quem tentar agarrá-la
//    ou bater de perto leva o choque inteiro e fica atordoado (o agarrão não pega).

let TYPES = null;
export function linkErin(types) { TYPES = types; }

// as cargas do cinto (por lutador): recuperam uma por vez
function belt(f, a) {
  if (!f.belt || f.belt.def !== a) {
    f.belt = { def: a, sel: 0, ammo: a.grenades.map((g) => g.charges), regen: a.grenades.map(() => 0) };
  }
  return f.belt;
}

export function beltLabel(f, a) {
  const B = belt(f, a);
  const G = a.grenades[B.sel];
  return `${G.short} ${'●'.repeat(B.ammo[B.sel])}${'○'.repeat(G.charges - B.ammo[B.sel])}`;
}

// chamado todo quadro pelo Fighter (passiva 'grenadeBelt' no update): recarrega as cargas e atualiza o rótulo
export function tickBelt(f, dt) {
  const a = (f.def.abilities || []).find((x) => x.type === 'grenadeBelt');
  if (!a) return;
  const B = belt(f, a);
  a.grenades.forEach((G, i) => {
    if (B.ammo[i] >= G.charges) { B.regen[i] = 0; return; }
    B.regen[i] += dt;
    if (B.regen[i] >= G.reload) { B.regen[i] = 0; B.ammo[i]++; }
  });
  f.abilityLabel = { ...(f.abilityLabel || {}), [a.id]: beltLabel(f, a) };
}

export const ERIN_TYPES = {
  grenadeBelt: {
    start(f, a, world) {
      const B = belt(f, a);
      // analógico para trás: troca o tipo (rápido, sem gastar nada)
      if (f.input && f.input.moveY < -0.5) {
        B.sel = (B.sel + 1) % a.grenades.length;
        const G = a.grenades[B.sel];
        f.notify(`CINTO: ${G.name.toUpperCase()}`, true);
        world.audio.play('grenadePin', { volume: 0.5, pitch: 1.3 });
        f.abilityLabel = { ...(f.abilityLabel || {}), [a.id]: beltLabel(f, a) };
        f.cooldowns[a.id] = 0.25;
        f.energy = Math.min(f.maxEnergy, f.energy + (a.energyCost || 0)); // trocar não gasta sanidade
        return null;
      }
      // sem carga do tipo escolhido: passa para o próximo que tiver
      if (B.ammo[B.sel] <= 0) {
        const next = a.grenades.findIndex((_, i) => B.ammo[i] > 0);
        if (next < 0) { f.notify('CINTO VAZIO'); f.energy = Math.min(f.maxEnergy, f.energy + (a.energyCost || 0)); f.cooldowns[a.id] = 0.3; return null; }
        B.sel = next;
      }
      const G = a.grenades[B.sel];
      B.ammo[B.sel]--;
      f.abilityLabel = { ...(f.abilityLabel || {}), [a.id]: beltLabel(f, a) };
      // a marca no chão onde ela mira (o alvo agora)
      const opp = f.opponent;
      if (opp && opp.state !== 'ko') world.fx.ring(new THREE.Vector3(opp.pos.x, 0.06, opp.pos.z), { color: G.projectile.color, radius: G.projectile.explode.radius, life: 0.7 });
      return TYPES.throwProjectile.start(f, { ...a, ...G, id: a.id }, world);
    },
  },

  cookedGrenade: {
    start(f, a, world) {
      const C = a.cook;
      const cpu = f.input ? !!f.input.cpu : f.cpuEdge !== undefined;
      let t = 0;
      let thrown = null;
      let ticks = 0;
      f.vel.set(0, 0, 0);
      if (f.opponent) f.yaw = yawTo(f.pos, f.opponent.pos);
      if (a.hideProp) f.rig.showProp(a.hideProp, false);
      if (f.rig.props.grenade) f.rig.showProp('grenade', true);
      f.anim.play('concentrate', { restart: true, duration: C.fuse + 0.2 });
      world.audio.play('grenadePin', { volume: 0.8 });
      const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
      const spark = world.fx.emitter({ rate: 30, follow: hand, particle: { color: 0xffb040, speed: 1.2, up: 0.8, spread: 0.3, life: 0.25, size: 0.07 } });
      const restore = () => {
        spark.stop();
        if (f.rig.props.grenade) f.rig.showProp('grenade', false);
        if (a.hideProp) f.rig.showProp(a.hideProp, true);
      };
      const boomInHand = () => {
        restore();
        const p = hand();
        world.fx.play('FX_GROUND_SMASH', f.pos, { scale: 1 });
        world.fx.flash(p, { color: 0xff5030, size: 3, life: 0.2 });
        world.cameraRig.shake(0.4, 0.3);
        world.audio.play('explosion', { volume: 1 });
        f.notify('COZINHOU DEMAIS!', true);
        // ela leva parte; quem estiver colado leva a explosão inteira
        f.health = Math.max(1, f.health - (C.selfDamage ?? 40));
        const opp = f.opponent;
        if (opp && opp.state !== 'ko' && distXZ(opp.pos, f.pos) <= 2.4) applyHit(world, f, opp, { damage: C.damage[1], kind: 'ability', ability: a.id, element: f.def.element, knockback: 5, launch: true, color: 0xff5030, sound: 'explosion' });
        f.stun(0.5, 'stagger');
      };
      return {
        update(dt) {
          if (thrown) return thrown.update(dt);
          t += dt;
          // o tique do pavio acelera
          const k = Math.min(1, t / C.fuse);
          const every = 0.5 - 0.38 * k;
          if (t > ticks * every) { ticks++; world.audio.play('ready', { volume: 0.25, pitch: 1.5 + k }); }
          if (f.opponent && f.opponent.state !== 'ko') f.yaw = yawTo(f.pos, f.opponent.pos);
          f.vel.x = 0;
          f.vel.z = 0;
          if (t >= C.fuse) { boomInHand(); return true; }
          const held = cpu ? k < (C.ai ?? 0.6) : !!(f.input && f.input.held && f.input.held[a.holdKey || 'jump']);
          if (!held && t >= 0.1) {
            spark.stop();
            if (k >= 0.75) f.notify('NO PONTO!', true);
            const r = C.radius[0] + (C.radius[1] - C.radius[0]) * k;
            const dmg = Math.round(C.damage[0] + (C.damage[1] - C.damage[0]) * k);
            const opp = f.opponent;
            if (opp && opp.state !== 'ko') world.fx.ring(new THREE.Vector3(opp.pos.x, 0.06, opp.pos.z), { color: 0xff5030, radius: r, life: 0.6 });
            thrown = TYPES.throwProjectile.start(f, {
              ...a, windup: 0.16, recovery: 0.28, showProp: 'grenade', startSound: null,
              projectile: { ...a.projectile, explode: { ...a.projectile.explode, radius: r, damage: dmg, launch: k >= 0.75, knockback: 2 + 3 * k } },
            }, world);
          }
          return false;
        },
        cancel() { restore(); if (thrown && thrown.cancel) thrown.cancel(); },
      };
    },
  },

  amuletDischarge: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('concentrate', { restart: true, duration: 0.4 });
      world.audio.play('ritual', { volume: 0.5, pitch: 1.6 });
      tl.add(0.18, () => {
        const c = f.chestPos();
        world.fx.flash(c, { color: a.color, size: 3, life: 0.18 });
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: a.radius, life: 0.4 });
        world.fx.ring(c, { color: a.color, radius: a.radius * 0.7, life: 0.3, vertical: true, yaw: f.yaw });
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          world.fx.tracer(c, c.clone().add(new THREE.Vector3(Math.sin(ang) * a.radius, (Math.random() - 0.3) * 0.8, Math.cos(ang) * a.radius)), { color: a.color, life: 0.18, width: 0.03 });
        }
        world.audio.play('shock', { volume: 0.8 });
        const opp = f.opponent;
        if (opp && opp.state !== 'ko' && distXZ(opp.pos, f.pos) - opp.radius <= a.radius) {
          applyHit(world, f, opp, { damage: a.damage, kind: 'ability', ability: a.id, element: 'energia', unblockable: true, knockback: a.knockback, hitstun: 0.4, color: a.color, sound: 'shock', dir: forwardFromYaw(yawTo(f.pos, opp.pos)) });
          if (opp.state !== 'ko') opp.stun(a.stun, 'stagger');
        }
        // carregado: quem agarrar ou bater de perto nos próximos segundos leva o choque inteiro (damage.js)
        const aura = world.fx.emitter({ rate: 16, follow: () => f.chestPos(), particle: { color: a.color, speed: 1.4, spread: 0.5, life: 0.2, size: 0.07 } });
        f.addBuff({ type: 'amuletCharged', name: 'AMULETO CARREGADO', time: a.charged, duration: a.charged, amulet: { damage: a.counterDamage, stun: a.counterStun, color: a.color }, onEnd() { aura.stop(); } });
        f.notify('AMULETO CARREGADO', true);
      });
      tl.end(0.4);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};

// damage.js: o choque do amuleto carregado em quem agarra ou bate de perto. Devolve true se segurou o golpe.
export function amuletCounter(world, attacker, victim, o) {
  const b = victim.findBuff && victim.findBuff('amuletCharged');
  if (!b || attacker !== victim.opponent || !(o.grab || o.kind === 'melee')) return false;
  if (distXZ(attacker.pos, victim.pos) > 3) return false;
  b.time = 0;
  const A = b.amulet;
  world.fx.flash(victim.chestPos(), { color: A.color, size: 3, life: 0.2 });
  world.fx.tracer(victim.chestPos(), attacker.chestPos(), { color: A.color, life: 0.25, width: 0.05 });
  world.audio.play('shock', { volume: 1 });
  world.hitstop(0.1);
  victim.notify(o.grab ? 'O AMULETO NÃO DEIXA' : 'CHOQUE!', true);
  applyHit(world, victim, attacker, { damage: A.damage, kind: 'status', element: 'energia', unblockable: true, ignoreInvuln: true, knockback: 2.5, hitstun: 0.3, color: A.color, sound: 'shock' });
  if (attacker.state !== 'ko') attacker.stun(A.stun, 'stagger');
  return true;
}

import * as THREE from 'three';
import { Timeline } from '../core/util.js';

// DALMO MAGNO — reformulação da Glória (v6.5.x, docs/reanalise-kits-defasados.md, prioridade média). Cânone: o
// gladiador das arenas clandestinas, "o sangue podia até pagar bem, mas para Dalmo... a glória era viciante".
// PROPOSTA de jogo (o cânone dá a arena e o vício da glória — não números):
//  - passiva PLATEIA (passives.js arenaCrowd): o que a plateia quer ver enche o medidor — agarrão, golpe segurado,
//    derrubar ou tirar do chão (+16), soco que entra (+4), habilidade que entra (+6). Parado sem acertar, a plateia
//    esfria (perde 6 %/s depois de 4 s);
//  - A GLÓRIA ERA VICIANTE (arenaGlory): com a plateia em 50% ou mais, gasta o medidor e ele entra em GLÓRIA — a duração
//    vai de 4 s (50%) a 8 s (100%); bate mais forte e NÃO RECUA (aguenta golpes em vez de 3 golpes contados). Com menos
//    de 50% a plateia ainda não está com ele: não gasta nada.
// O Arnaldo é a "cena" (teatro); o Dalmo é a "plateia" (arena).

export const CROWD_MAX = 100;
const crowdOf = (f) => (f && f.def && (f.def.passives || []).find((p) => p.type === 'arenaCrowd')) || null;

export function crowdLabel(f) {
  const v = Math.round(f.crowd || 0);
  return v >= CROWD_MAX ? 'GLÓRIA! PLATEIA CHEIA' : `GLÓRIA · PLATEIA ${v}%`;
}

function refreshLabel(f) {
  const a = (f.def.abilities || []).find((x) => x.type === 'arenaGlory');
  if (!a) return;
  const lbl = f.findBuff && f.findBuff('gloria') ? 'EM GLÓRIA' : crowdLabel(f);
  if (!f.abilityLabel || f.abilityLabel[a.id] !== lbl) f.abilityLabel = { ...(f.abilityLabel || {}), [a.id]: lbl };
}

// a plateia reage: soma ao medidor (fora da Glória — durante ela o medidor está gasto)
export function addCrowd(f, n, world) {
  const p = crowdOf(f);
  if (!p || n <= 0 || f.findBuff('gloria')) return;
  const was = f.crowd || 0;
  f.crowd = Math.min(CROWD_MAX, was + n);
  f.crowdAt = world.time;
  if (was < CROWD_MAX && f.crowd >= CROWD_MAX) {
    f.notify('A PLATEIA ESTÁ DE PÉ!', true);
    world.audio.play('ready', { volume: 0.6, pitch: 0.8 });
    world.fx.burst(f.chestPos(), { count: 18, color: p.color ?? 0xc8281e, speed: 2.2, up: 1.6, life: 0.6, size: 0.14 });
  } else if (was < 50 && f.crowd >= 50) {
    f.notify('A PLATEIA GRITA O NOME DELE', true);
  }
  refreshLabel(f);
}

// a cada quadro (Fighter → PASSIVES.arenaCrowd.tick): a plateia esfria se ele fica sem acertar
export function crowdTick(f, p, dt) {
  if (!f.world || f.state === 'ko') return;
  if ((f.crowd || 0) > 0 && !f.findBuff('gloria') && f.world.time - (f.crowdAt || 0) > (p.coolAfter ?? 4)) {
    f.crowd = Math.max(0, f.crowd - (p.cool ?? 6) * dt);
  }
  refreshLabel(f);
}

// o que a plateia quer ver (chamado de PASSIVES.arenaCrowd.onHitDealt)
export function crowdOnHit(attacker, kind, o, world, p) {
  if (!o) return;
  const big = o.grab || o.launch || o.spike || o.lowLaunch || (o.strike && o.strike.finisher) || o.knockdown;
  const n = big ? (p.big ?? 16) : kind === 'melee' ? (p.hit ?? 4) : kind === 'ability' ? (p.ability ?? 6) : 0;
  addCrowd(attacker, n, world);
}

export const DALMO_GLORY_TYPES = {
  arenaGlory: {
    start(f, a, world) {
      const v = f.crowd || 0;
      const min = a.minCrowd ?? 50;
      if (f.findBuff('gloria')) { f.notify('JÁ ESTÁ EM GLÓRIA'); return null; }
      if (v < min) { f.notify(`A PLATEIA AINDA NÃO ESTÁ COM ELE (${Math.round(v)}%)`); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play(a.anim || 'taunt_roar', { restart: true, duration: a.animTime ?? 0.6 });
      world.audio.play(a.sound || 'powerUp', { volume: 0.8, pitch: 0.85 });
      const time = (a.minTime ?? 4) + ((a.maxTime ?? 8) - (a.minTime ?? 4)) * ((v - min) / Math.max(1, CROWD_MAX - min));
      tl.add(0.3, () => {
        f.crowd = 0;
        const armor = a.armor ?? 99; // não recua enquanto durar (damage.js gasta 1 por golpe)
        f.armorHits = (f.armorHits || 0) + armor;
        f.addBuff({
          type: 'gloria', name: a.label || 'A GLÓRIA ERA VICIANTE', time, duration: time,
          mult: a.damageMult ?? 1.2, affects: a.affects || ['melee', 'ability'], takenMult: a.takenMult ?? 0.9,
          onEnd() { f.armorHits = Math.max(0, (f.armorHits || 0) - armor); f.crowdAt = world.time; refreshLabel(f); },
        });
        f.notify(`EM GLÓRIA! ${time.toFixed(1)} s`, true);
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color ?? 0xc8281e, radius: 2.2, life: 0.55 });
        world.fx.burst(f.chestPos(), { count: 26, color: a.color ?? 0xc8281e, speed: 3, up: 1.2, life: 0.6, size: 0.16 });
        world.cameraRig && world.cameraRig.shake && world.cameraRig.shake(0.18, 0.25);
        refreshLabel(f);
      });
      tl.end(a.animTime ?? 0.6);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};

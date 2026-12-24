import { cena, rush } from './cenaPropria.js';
import { Menino, suga } from '../carentePowers.js';
import { faceClose, impactClose, lowAngle, orbit, twoShot } from '../../camera/shots.js';

// O CARENTE — NÃO VAI EMBORA: a criança para na frente da presa, pergunta, abraça; e cresce no meio do abraço. Os poderes são do
// cânone (a Forma Infantil, o abraço, os Braços Demais, o Ferrão e o Tentáculo); a cena é PROPOSTA.
const crianca = (c, on) => {
  if (on && !c.menino) c.menino = c.keep(new Menino(c.f, c.world));
  else if (!on && c.menino) { c.menino.stop(); c.menino = null; }
};
const mood = (c, m) => { c.f.carenteMood = m; };

export const naoVaiEmbora = cena({
  shares: [0.08, 0.08, 0.08, 0.1, 0.18, 0.48],
  length: 5.4,
  knockback: 8,
  miss: 'CADÊ VOCÊ?',
  before(c) { c.keep({ stop() { c.f.carenteMood = null; } }); },
  open: rush({ wind: 0.36, windAnim: 'db_charge', anim: 'dash_slash', speed: 23, maxTime: 0.55, contact: 2.3 }),
  during(c, dt) { if (c.menino) c.menino.update(0); if (c.abraco) { const y = c.opp.yaw; c.f.pos.set(c.opp.pos.x + Math.sin(y) * 0.42, c.opp.pos.y, c.opp.pos.z + Math.cos(y) * 0.42); } },
  steps: [
    [0.03, (c) => {
      c.around(0, 2.4);
      crianca(c, true);
      c.pose('turn_look');
      c.shots(faceClose(c.f, { dur: 1.05, from: 2.0, to: 1.35, side: 0.35, height: 1.05, fov: 42 }));
      c.play('heartbeat', 1, 1.2);
    }],
    [0.45, (c) => { c.say('MAMÃE?'); c.play('whisper', 1, 1.35); }],
    [1.15, (c) => {
      c.menino.play('run');
      c.shots(twoShot(c.f, c.opp, { dur: 0.95, dist: 3.4, height: 1.15, side: -1, fov: 44 }));
    }],
    [1.35, (c) => { c.opp.yaw = Math.atan2(c.f.pos.x - c.opp.pos.x, c.f.pos.z - c.opp.pos.z); c.abraco = true; c.f.yaw = c.opp.yaw + Math.PI; c.menino.play('head_hold'); c.pose('stagger'); c.play('heartbeat', 1, 1); }],
    [1.95, (c) => {
      c.abraco = false;
      c.around(0, 1.75);
      crianca(c, false);
      c.anim('taunt_roar', 0.7);
      mood(c, { foice: 1, garra: 1, louva: 1, tenta: 1 });
      c.shots(lowAngle(c.f, { dur: 0.85, dist: 3.6 }));
      c.play('scream', 1, 0.55);
      c.world.cameraRig.shake(0.6, 0.6);
      c.say('MAMÃE!');
      c.pose('forced_kneel');
    }],
    [2.75, (c) => { c.shots(orbit(c.f, { dur: 0.95, radius: 5, height: 2, a0: 1.3, a1: 0.5, lookH: 1.4, fov: 50 })); }],
    ...[0, 1, 2, 3].map((i) => [2.8 + i * 0.2, (c) => {
      c.anim(i % 2 ? 'db_claw_l' : 'db_claw_r', 0.22);
      mood(c, i % 2 ? { foice: 1.5, louva: -0.6 } : { garra: 1.5, louva: 1.5 });
      c.hit(i, { sound: 'clawHit', fx: { kind: 'claw', flip: !!(i % 2) }, pose: i % 2 ? 'stagger' : 'hit', scale: 1.1 + i * 0.12 });
    }]),
    [3.7, (c) => {
      c.around(0, 1.7);
      c.anim('db_rend', 0.5);
      mood(c, { ferrao: 1.6, garra: 1, tenta: 1 });
      c.shots(impactClose(c.f, c.opp, { dur: 0.8 }));
      c.play('fearGaze', 0.7, 1.3);
    }],
    [3.92, (c) => { const d = c.hit(4, { sound: 'clawHit', fx: { kind: 'stab' }, pose: 'stagger', scale: 1.7, push: 0, shake: 0.3 }); suga(c.world, c.f, c.opp, d, { drain: 0.6 }); }],
    [4.45, (c) => { c.anim('slash_h', 0.5); mood(c, { cauda: -1 }); c.shots(twoShot(c.f, c.opp, { dur: 1.0, dist: 5.4, height: 1.5, side: 1, fov: 48 })); c.say('NÃO VAI.'); }],
    [4.72, (c) => { mood(c, { cauda: 2.2, foice: 1 }); c.play('whip', 1, 0.6); c.puff(c.opp.pos.clone(), 0x7a5638, 16); c.hit(5, { sound: 'slashFinal', fx: { kind: 'cross', big: true }, pose: 'launched', scale: 2.3, push: 0.2, shake: 0.9 }); }],
  ],
});

import * as THREE from 'three';
import { cena, cast, rush, stance, jointPos } from './cenaPropria.js';
import { yawTo, forwardFromYaw } from '../../core/util.js';
import { notas } from '../nandoPowers.js';
import { gaiolaCai, redeAberta } from '../transtornadosPowers.js';
import { faceClose, orbit, twoShot } from '../../camera/shots.js';

// OS ESPECIAIS DOS TRANSTORNADOS (Giovanni, Cleo, Tarrafa, Nando) e do THIAGO DE INICIAÇÃO. As armas, os ofícios e os rituais são do
// cânone (wiki); as cenas e as falas são PROPOSTA.
const props = (c, map) => { for (const [k, on] of Object.entries(map)) if (c.f.rig.props[k]) c.f.rig.showProp(k, on); };
const keepProps = (c, names) => {
  const was = names.filter((n) => c.f.rig.props[n]).map((n) => [n, c.f.rig.props[n].visible]);
  c.keep({ stop() { for (const [n, on] of was) c.f.rig.showProp(n, on); } });
};
function shot(c, name, { sound = 'rifleShot', color = 0xffd27a, width = 0.04, pitch = 1 } = {}) {
  const p = c.f.rig.props[name];
  const m = p && p.userData.muzzle;
  const from = m ? m.getWorldPosition(new THREE.Vector3()) : jointPos(c.f, 'handR');
  c.f.anim.recoil = 1;
  c.world.fx.flash(from, { color, size: 0.9, life: 0.07 });
  c.world.fx.tracer(from, c.opp.chestPos(), { color, life: 0.1, width });
  c.play(sound, 0.75, pitch);
}

// GIOVANNI — A GAIOLA: a gaiola cai em volta do alvo, ele anda em volta batendo o cano nas barras, os arames entram por
// todos os lados e o revólver termina.
export const aGaiola = cena({
  range: 11,
  shares: [0.08, 0.08, 0.08, 0.08, 0.08, 0.6],
  length: 4.4,
  knockback: 8,
  miss: 'A PORTA FICOU ABERTA',
  before(c) { keepProps(c, ['revolver']); },
  open: cast({
    time: 0.66, anim: 'cast_up',
    fire(c) { c.play('chainThrow', 0.8, 0.8); c.world.fx.ring(c.opp.pos.clone().setY(0.06), { color: c.color, radius: 1.1, life: 0.35, inner: 0.85 }); },
  }),
  during(c, dt) { if (c.cage) c.cage.step(dt); },
  steps: [
    [0.02, (c) => {
      c.cage = c.keep(gaiolaCai(c.world, c.opp.pos, { hold: 99, r: 0.95, h: 2.6 }));
      c.shots(twoShot(c.f, c.opp, { dur: 0.9, dist: 5.4, height: 1.9, side: 1, fov: 48 }));
    }],
    [0.2, (c) => c.hit(0, { sound: 'chainPull', fx: null, pose: 'stagger', scale: 1, push: 0, shake: 0.35 })],
    [0.9, (c) => { props(c, { revolver: true }); c.around(0.9, 2.0); c.anim('point', 0.5); c.say('CANTA, PASSARINHO.'); c.play('perfectBlock', 0.5, 1.5); c.shots(faceClose(c.f, { dur: 1.0, from: 2.4, to: 1.6, side: 0.4 })); }],
    [1.4, (c) => { c.around(0.8, 2.0); c.play('perfectBlock', 0.5, 1.35); }],
    ...[0, 1, 2, 3].map((i) => [2.0 + i * 0.22, (c) => {
      if (!i) { c.anim('cast_up', 0.8); c.shots(orbit(c.opp, { dur: 1.2, radius: 3.6, a0: -0.8, a1: 0.8, height: 1.7 })); }
      const a = i * 2.4 + 0.5;
      const to = c.opp.chestPos();
      for (const s of [0, 0.7]) c.world.fx.tracer(new THREE.Vector3(c.opp.pos.x + Math.cos(a + s) * 2.4, 2.4 - s, c.opp.pos.z + Math.sin(a + s) * 2.4), to, { color: 0xe0ac48, life: 0.45, width: 0.03 });
      c.play('whip', 0.7, 0.9 + i * 0.08);
      c.hit(1 + i, { sound: 'bladeHit', fx: { kind: 'stab' }, pose: i === 3 ? 'forced_kneel' : 'stagger', push: 0 });
    }]),
    [3.1, (c) => { c.around(0.4, 2.3); c.anim('point', 0.7); c.say('O JOGO É MEU.'); c.shots(twoShot(c.f, c.opp, { dur: 1.3, dist: 4.4, height: 1.55, side: -1, fov: 44 })); }],
    [3.6, (c) => { shot(c, 'revolver', { sound: 'sniper', width: 0.07 }); c.hit(5, { sound: 'impact', fx: { kind: 'smash', big: true }, pose: 'launched', scale: 2.3, shake: 0.7 }); c.cage.obj.visible = false; c.world.fx.burst(c.opp.chestPos(), { count: 30, color: 0xe0ac48, speed: 7, up: 2, life: 0.6, size: 0.12 }); }],
  ],
});

// CLEO — CASO ENCERRADO: a abordagem inteira. Derruba com o pé de cabra, algema, lê os direitos e dispara três vezes.
export const casoEncerrado = cena({
  shares: [0.12, 0.14, 0.16, 0.1, 0.1, 0.38],
  length: 4.0,
  knockback: 6,
  miss: 'O SUSPEITO FUGIU',
  before(c) { keepProps(c, ['crowbar', 'pistol']); },
  open: rush({ wind: 0.34, windAnim: 'charge', anim: 'dash_heavy', speed: 23, maxTime: 0.55, contact: 2.0 }),
  steps: [
    [0.02, (c) => { c.anim('hammer_h', 0.4); c.say('POLÍCIA!'); c.shots(twoShot(c.f, c.opp, { dur: 1.1, dist: 4.4, height: 1.5, side: 1, fov: 46 })); }],
    [0.2, (c) => c.hit(0, { sound: 'heavyPunch', fx: { kind: 'punch' }, pose: 'hit' })],
    [0.6, (c) => c.anim('hammer_up', 0.4)],
    [0.78, (c) => c.hit(1, { sound: 'heavyPunch', fx: { kind: 'punch', flip: true }, pose: 'stagger', shake: 0.2 })],
    [1.2, (c) => { c.around(Math.PI, 1.0); c.anim('knee', 0.4); c.shots(orbit(c.opp, { dur: 1.2, radius: 3.1, a0: 0.6, a1: 1.5, height: 1.4 })); }],
    [1.36, (c) => { c.hit(2, { sound: 'kick', fx: { kind: 'punch' }, pose: 'forced_kneel', push: 0 }); c.play('chainPull', 0.7, 1.7); c.call('CLIC.'); }],
    [1.95, (c) => { props(c, { crowbar: false, pistol: true }); c.around(Math.PI, 2.6); c.anim('point', 0.9); c.say('VOCÊ TEM O DIREITO DE FICAR CALADO.'); c.shots(faceClose(c.f, { dur: 1.0, from: 2.3, to: 1.6, side: -0.4 })); }],
    ...[0, 1, 2].map((i) => [2.95 + i * 0.24, (c) => {
      if (!i) c.shots(twoShot(c.f, c.opp, { dur: 1.2, dist: 4.6, height: 1.5, side: -1, fov: 44 }));
      shot(c, 'pistol', { pitch: 1 + i * 0.05 });
      c.hit(3 + i, i < 2 ? { sound: 'impact', fx: null, pose: 'stagger', push: 0 } : { sound: 'impact', fx: { kind: 'smash', big: true }, pose: 'launched', scale: 2.1, shake: 0.55 });
    }]),
  ],
});

// TARRAFA — O QUE A REDE TROUXE: a rede fecha no alvo, ele puxa mão a mão até a ponta do arpão.
export const oQueARedeTrouxe = cena({
  range: 10,
  shares: [0.08, 0.1, 0.1, 0.16, 0.56],
  length: 3.9,
  knockback: 7,
  miss: 'A REDE VOLTOU VAZIA',
  before(c) { keepProps(c, ['spear', 'knife']); },
  open: cast({
    time: 0.62, anim: 'throw_l',
    fire(c, to) { c.play('chainThrow', 0.8, 1.2); c.world.fx.tracer(jointPos(c.f, 'handL'), to, { color: 0xcdbb94, life: 0.25, width: 0.03 }); },
  }),
  during(c, dt) {
    if (!c.net) return;
    c.net.position.set(c.opp.pos.x, c.opp.pos.y + 1.95, c.opp.pos.z);
    c.net.rotation.z += dt * 0.6;
    if (c.pull) { // arrasta o alvo até ele
      const d = Math.hypot(c.opp.pos.x - c.f.pos.x, c.opp.pos.z - c.f.pos.z);
      if (d > 2.1) c.opp.pos.lerp(new THREE.Vector3(c.f.pos.x, c.opp.pos.y, c.f.pos.z), Math.min(1, dt * 2.4));
    }
  },
  steps: [
    [0.02, (c) => {
      const n = redeAberta(1.15);
      n.rotation.x = -Math.PI / 2; // a boca da rede para baixo, em cima do alvo
      n.scale.z = 5;
      c.net = n;
      c.world.scene.add(n);
      c.keep(n);
      c.hit(0, { sound: 'whip', fx: null, pose: 'stagger', push: 0 });
      c.shots(twoShot(c.f, c.opp, { dur: 1.0, dist: 5.6, height: 1.8, side: 1, fov: 48 }));
    }],
    ...[0, 1].map((i) => [0.75 + i * 0.5, (c) => {
      c.pull = true;
      c.anim('chain_pull', 0.42);
      c.say(i ? 'MAIS.' : 'PUXA.');
      c.play('chainPull', 0.8, 0.9 + i * 0.1);
      c.world.fx.tracer(jointPos(c.f, 'handL'), c.opp.chestPos(), { color: 0xcdbb94, life: 0.4, width: 0.03 });
      c.hit(1 + i, { sound: 'whip', fx: null, pose: 'stagger', push: 0 });
    }]),
    [1.8, (c) => { c.pull = false; c.around(0, 1.5); c.anim('knife_1', 0.34); c.shots(faceClose(c.opp, { dur: 0.7, from: 2.5, to: 1.9, side: 0.5 })); }],
    [1.95, (c) => { c.hit(3, { sound: 'bladeHit', fx: { kind: 'slash', color: 0xc02028 }, pose: 'forced_kneel', push: 0 }); if (c.net) c.net.visible = false; }],
    [2.4, (c) => { c.around(0, 2.7); c.anim('spear_throw_hold', 0.5); c.shots(faceClose(c.f, { dur: 0.6, from: 2.6, to: 1.9, side: -0.5 })); }],
    [2.95, (c) => { c.anim('spear_lunge', 0.5); c.shots(twoShot(c.f, c.opp, { dur: 1.1, dist: 4.6, height: 1.5, side: -1, fov: 45 })); c.play('dash', 0.8); }],
    [3.2, (c) => c.hit(4, { sound: 'slashFinal', fx: { kind: 'stab', big: true }, pose: 'launched', scale: 2.3, shake: 0.65 })],
  ],
});

// THIAGO (Iniciação) — MANCHETE: três perguntas e, sem resposta, ele escreve a notícia do jeito dele.
export const manchete = cena({
  shares: [0.09, 0.1, 0.11, 0.14, 0.56],
  length: 4.2,
  knockback: 7,
  miss: 'SEM MATÉRIA HOJE',
  before(c) { keepProps(c, ['sword', 'pistol']); },
  open: rush({ wind: 0.34, windAnim: 'arn_open', anim: 'dash_slash', speed: 23, maxTime: 0.55, contact: 2.1 }),
  steps: [
    ...['QUEM?', 'QUANDO?', 'POR QUÊ?'].map((q, i) => [0.05 + i * 0.52, (c) => {
      c.around([0, 1.5, 1.7][i], 1.7);
      c.anim(['slash_h', 'slash_h_back', 'slash_up'][i], 0.36);
      c.say(q);
      if (i !== 1) c.shots(i ? orbit(c.opp, { dur: 1.1, radius: 3.6, a0: -0.7, a1: 0.6, height: 1.5 }) : twoShot(c.f, c.opp, { dur: 1.1, dist: 4.4, height: 1.5, side: 1, fov: 46 }));
    }]),
    ...[0, 1, 2].map((i) => [0.2 + i * 0.52, (c) => c.hit(i, { fx: { kind: 'slash', color: 0xe8ecf2, flip: i === 1 }, pose: i === 2 ? 'stagger' : 'hit' })]),
    [1.75, (c) => { props(c, { sword: false, pistol: true }); c.around(0.4, 2.3); c.anim('point', 0.7); c.say('SEM COMENTÁRIOS?'); c.shots(faceClose(c.f, { dur: 0.9, from: 2.3, to: 1.5, side: 0.4 })); }],
    [2.4, (c) => { shot(c, 'pistol'); c.hit(3, { sound: 'impact', fx: null, pose: 'forced_kneel', push: 0, shake: 0.2 }); }],
    [2.75, (c) => { props(c, { sword: true, pistol: false }); c.around(0, 3.2); c.anim('arn_bow', 0.5); c.say('ENTÃO EU ESCREVO.'); c.play('ready', 0.7, 1.1); }],
    [3.3, (c) => { c.around(0, 1.6); c.anim('slash_finisher', 0.5); c.play('dash', 0.7); c.shots(twoShot(c.f, c.opp, { dur: 1.0, dist: 4.3, height: 1.4, side: -1, fov: 45 })); }],
    [3.52, (c) => { c.hit(4, { sound: 'slashFinal', fx: { kind: 'cross', color: 0xe8ecf2, color2: 0xd01c30 }, pose: 'launched', scale: 2.3, shake: 0.65 }); c.world.fx.flash(c.opp.chestPos(), { color: 0xffffff, size: 3, life: 0.18 }); }],
  ],
});

// NANDO — EU NUNCA VOU MORRER: oferece o rosto (quem bate cai na cena), devolve dois tapas, vira as costas, atira por cima do
// ombro sem olhar e termina pelas costas, como fez com o Henri.
export const euNuncaVouMorrer = cena({
  range: 9,
  shares: [0.07, 0.09, 0.24, 0.6],
  length: 4.7,
  knockback: 8,
  miss: 'NINGUÉM TEVE CORAGEM',
  before(c) { keepProps(c, ['pistol']); },
  open: stance({ time: 0.5, anim: 'nando_bate', reach: 3.6, then: cast({
    time: 0.34, anim: 'point',
    fire(c, to) { props(c, { pistol: true }); c.play('sniper', 0.7, 1.2); c.world.fx.tracer(jointPos(c.f, 'handR'), to, { color: 0xffd27a, life: 0.12, width: 0.04 }); },
  }) }),
  during(c, dt) {
    if (!c.sai) return; // de costas, andando para longe
    c.f.yaw = yawTo(c.opp.pos, c.f.pos);
    c.f.pos.addScaledVector(forwardFromYaw(c.f.yaw), 1.5 * dt);
  },
  steps: [
    [0.02, (c) => { props(c, { pistol: false }); c.around(0, 0.95); c.anim('nando_bate', 0.4); c.pose('stagger'); c.say(c.countered ? 'SÓ ISSO?' : 'BATE. VAI.'); c.shots(twoShot(c.f, c.opp, { dur: 0.95, dist: 3.9, height: 1.55, side: 1, fov: 44 })); }],
    [0.8, (c) => c.anim('jab', 0.28)],
    [0.9, (c) => c.hit(0, { sound: 'punch', fx: { kind: 'punch' }, pose: 'hit', push: 0 })],
    [1.15, (c) => c.anim('hook_r', 0.3)],
    [1.27, (c) => c.hit(1, { sound: 'punch', fx: { kind: 'punch', flip: true }, pose: 'stagger', push: 0, shake: 0.12 })],
    [1.65, (c) => { c.sai = true; c.anim('nando_anda'); c.say('SABIA. NINGUÉM TEM CORAGEM.'); c.shots(faceClose(c.f, { dur: 1.1, from: 2.6, to: 1.9, side: 0.35 })); }],
    [2.6, (c) => { c.sai = false; props(c, { pistol: true }); c.face(); c.anim('point', 0.5); c.shots(twoShot(c.f, c.opp, { dur: 0.8, dist: 4.8, height: 1.5, side: -1, fov: 46 })); }],
    [2.75, (c) => { shot(c, 'pistol', { sound: 'sniper', pitch: 1.15 }); c.hit(2, { sound: 'impact', fx: null, pose: 'forced_kneel', push: 0, shake: 0.25 }); }],
    [3.3, (c) => { notas(c.world, c.f.chestPos(), { count: 26 }); c.around(Math.PI, 1.7); c.opp.yaw = yawTo(c.f.pos, c.opp.pos); c.anim('point', 1.2); c.say('EU NUNCA VOU MORRER.'); c.play('reload', 0.7, 1.2); c.shots(orbit(c.opp, { dur: 1.4, radius: 3.4, a0: 2.4, a1: 3.3, height: 1.5 })); }],
    [4.15, (c) => { shot(c, 'pistol', { sound: 'sniper', width: 0.08 }); c.hit(3, { sound: 'impact', fx: { kind: 'smash', big: true }, pose: 'launched', scale: 2.3, shake: 0.65 }); notas(c.world, c.opp.chestPos(), { count: 30 }); }],
  ],
});

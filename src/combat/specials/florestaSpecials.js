import * as THREE from 'three';
import { forwardFromYaw } from '../../core/util.js';
import { cena, cast, rush, allyIn, jointPos } from './cenaPropria.js';
import { igniteFighter } from '../burn.js';
import { lancaKelvin } from '../../models/florestaProps.js';
import { kenanCharge } from '../../models/kenanProps.js';
import { faceClose, impactClose, lowAngle, orbit, overShoulder, pullBack, twoShot } from '../../camera/shots.js';

// OS ESPECIAIS da MARIANA e do MIGUEL (Equipe Kelvin) e do TRIO MAIS NOVO de O Segredo na Floresta. As armas, o ofício e os nomes são do
// cânone; as cenas de luta e as falas são PROPOSTA.
const props = (c, map) => { for (const [k, on] of Object.entries(map)) if (c.f.rig.props[k]) c.f.rig.showProp(k, on); };
const keepProps = (c, names) => {
  const was = names.filter((n) => c.f.rig.props[n]).map((n) => [n, c.f.rig.props[n].visible]);
  c.keep({ stop() { for (const [n, on] of was) c.f.rig.showProp(n, on); } });
};
function shot(c, name, { sound = 'rifleShot', color = 0xffd27a, width = 0.04, spread = 0.2, pitch = 1 } = {}) {
  const p = c.f.rig.props[name];
  const m = p && p.userData.muzzle;
  const from = m ? m.getWorldPosition(new THREE.Vector3()) : jointPos(c.f, 'handR');
  const to = c.opp.chestPos();
  to.x += (Math.random() - 0.5) * spread;
  to.y += (Math.random() - 0.5) * spread;
  c.f.anim.recoil = 1;
  c.world.fx.flash(from, { color, size: 0.9, life: 0.07 });
  c.world.fx.tracer(from, to, { color, life: 0.1, width });
  c.play(sound, 0.7, pitch);
}

// MARIANA — ÚLTIMA SÉRIE: ela conta as repetições em voz alta. Três estocadas, as duas pistolas à queima-roupa e a lança que
// prende o alvo no chão.
export const ultimaSerie = cena({
  shares: [0.1, 0.11, 0.12, 0.05, 0.05, 0.05, 0.05, 0.47],
  length: 3.9,
  knockback: 6,
  miss: 'NÃO VALEU. DE NOVO.',
  before(c) {
    const b = c.f.findBuff('semLanca'); // a lança estava no chão: volta para a mão antes da cena
    if (b) { b.onEnd(); c.f.buffs.splice(c.f.buffs.indexOf(b), 1); }
    keepProps(c, ['spear', 'spearBack', 'gunR', 'gunL', 'knife']);
  },
  open: rush({ wind: 0.34, windAnim: 'idle_spear', anim: 'spear_lunge', speed: 23, maxTime: 0.55, contact: 2.3 }),
  steps: [
    ...['UMA.', 'DUAS.', 'TRÊS.'].map((n, i) => [0.08 + i * 0.44, (c) => {
      c.around([0, 0.7, -1.3][i], 1.9);
      c.anim(['spear_thrust', 'spear_over', 'spear_low'][i], 0.4);
      c.say(n);
      if (i !== 1) c.shots(i ? lowAngle(c.f, { dur: 0.6, dist: 2.8 }) : impactClose(c.f, c.opp, { dur: 0.85 }));
    }]),
    ...[0, 1, 2].map((i) => [0.25 + i * 0.44, (c) => c.hit(i, { fx: { kind: i === 1 ? 'stab' : 'slash', flip: i === 2, roll: i === 2 ? -1.2 : 0 }, pose: i === 2 ? 'stagger' : 'hit', scale: 1 + i * 0.15 })]),
    [1.5, (c) => {
      c.around(0.2, 1.7);
      props(c, { spear: false, spearBack: true, gunR: true, gunL: true });
      c.anim('dual_shoot', 0.75);
      c.shots(overShoulder(c.f, c.opp, { dur: 0.85, back: 1.7, side: 0.8, height: 1.75, fov: 48 }));
      c.say('NÃO SENTA.');
    }],
    ...[0, 1, 2, 3].map((i) => [1.7 + i * 0.13, (c) => {
      shot(c, i % 2 ? 'gunL' : 'gunR', { pitch: 1 + i * 0.05 });
      c.hit(3 + i, { sound: 'impact', fx: { kind: 'punch', color: 0xffd27a }, pose: i === 3 ? 'forced_kneel' : 'stagger', scale: 0.8 });
    }]),
    [2.35, (c) => {
      props(c, { gunR: false, gunL: false, spearBack: false, spear: true });
      c.around(0, 2.6);
      c.anim('spear_throw_hold');
      c.shots(faceClose(c.f, { dur: 0.55, from: 2.2, to: 1.5, side: 0.4 }));
      c.say('E MAIS UMA.');
    }],
    [2.92, (c) => { c.anim('spear_throw_release', 0.45); c.shots(twoShot(c.f, c.opp, { dur: 1.1, dist: 4.4, height: 1.6, side: -1, fov: 48 })); }],
    [3.02, (c) => {
      props(c, { spear: false });
      const m = lancaKelvin();
      const F = forwardFromYaw(c.f.yaw);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(F.x, -0.55, F.z).normalize());
      const p = c.opp.chestPos();
      m.position.set(p.x - F.x * 0.75, p.y + 0.5, p.z - F.z * 0.75);
      c.world.scene.add(m);
      c.keep(m);
      c.play('knifeThrow', 1, 0.7);
      c.puff(c.opp.pos.clone(), 0x9a8a72, 16);
      c.hit(7, { sound: 'slashFinal', fx: { kind: 'stab' }, pose: 'launched', scale: 2.2, push: 0.2, shake: 0.7 });
    }],
  ],
});

// MIGUEL — EU FALO, VOCÊS BATEM: ele distrai o alvo na conversa enquanto a Mariana entra de lança por um lado e o Kenan larga
// uma carga pelo outro. Depois o machado, e os três fecham juntos.
export const euFaloVocesBatem = cena({
  shares: [0.12, 0.15, 0.2, 0.06, 0.07, 0.4],
  length: 5.2,
  knockback: 8,
  miss: 'NEM ME DEIXOU TERMINAR.',
  before(c) { keepProps(c, ['magnum', 'axe', 'axeBack']); },
  open: rush({ wind: 0.4, windAnim: 'mig_talk', anim: 'dash', speed: 23, maxTime: 0.55, contact: 1.9 }),
  steps: [
    [0.05, (c) => {
      c.around(0, 2.7);
      c.pose('turn_look');
      c.anim('mig_talk', 0.95);
      c.shots(faceClose(c.f, { dur: 0.95, from: 2.1, to: 1.7, side: 0.9, height: 1.6, fov: 48 }));
      c.say('OPA. SÓ UMA PERGUNTA.');
    }],
    [1.0, (c) => {
      c.mari = allyIn(c, 'mariana', { a: 2.2, r: 2.4, anims: { idle: 'idle_spear' } });
      c.mari.act('spear_lunge', 0.55);
      c.shots(twoShot(c.f, c.opp, { dur: 0.95, dist: 6.4, height: 1.9, side: -1, fov: 50 }));
      c.say('MARI.');
    }],
    [1.26, (c) => c.hit(0, { sound: 'bladeHit', fx: { kind: 'stab' }, pose: 'stagger', scale: 1.3, push: 0 })],
    [1.75, (c) => {
      c.mari.act('idle_spear');
      c.kenan = allyIn(c, 'kenan_jovem', { a: -2.1, r: 2.7 });
      c.kenan.act('throw_r', 0.4);
      c.say('VOVÔ.');
    }],
    [2.0, (c) => {
      c.around(0, 3); // ele sai de perto antes
      c.shots(pullBack(c.f, c.opp, { dur: 0.95, from: 4.8, to: 6.4, height: 2.2 }));
      const m = kenanCharge();
      m.scale.setScalar(1.4);
      m.rotation.x = -Math.PI / 2;
      m.position.set(c.opp.pos.x, c.opp.pos.y + 0.1, c.opp.pos.z);
      c.world.scene.add(m);
      c.carga = c.keep(m);
      c.play('grenadePin', 0.9, 1.1);
    }],
    [2.4, (c) => {
      c.carga.visible = false;
      c.world.fx.play('FX_EXPLOSION', c.opp.pos.clone().setY(c.opp.pos.y + 0.4), { color: 0xffa040, scale: 1.7 });
      c.hit(1, { sound: 'explosion', fx: null, pose: 'stagger', push: 0, shake: 0.6 });
    }],
    [2.75, (c) => {
      props(c, { axeBack: false, axe: true });
      c.around(0, 1.55);
      c.anim('hammer_heavy', 0.72);
      c.shots(twoShot(c.f, c.opp, { dur: 0.85, dist: 3.6, height: 1.1, side: -1, fov: 48 }));
      c.play('carga', 0.6, 0.7);
    }],
    [3.17, (c) => { c.puff(c.opp.pos.clone(), 0x9a8a72, 14); c.hit(2, { sound: 'slashFinal', fx: { kind: 'slash', roll: 1.4 }, pose: 'forced_kneel', scale: 1.7, push: 0, shake: 0.4 }); }],
    [3.6, (c) => {
      props(c, { axe: false, axeBack: true, magnum: true });
      c.around(0, 3);
      c.anim('point');
      if (c.kenan.rig.props.glock) c.kenan.rig.showProp('glock', true);
      c.kenan.act('point');
      c.shots(faceClose(c.f, { dur: 0.7, from: 2.2, to: 1.8, side: 0.9, height: 1.55, fov: 46 }));
      c.say('RESPOSTA ERRADA.');
      c.play('ready', 0.9, 0.7);
    }],
    [4.2, (c) => { c.mari.act('spear_lunge', 0.5); c.shots(overShoulder(c.f, c.opp, { dur: 1.1, back: 2.4, side: 1.1, height: 2, fov: 58 })); }],
    [4.36, (c) => c.hit(3, { sound: 'bladeHit', fx: { kind: 'stab' }, pose: 'stagger', push: 0 })],
    [4.46, (c) => {
      const g = c.kenan.rig.props.glock;
      const from = (g || c.kenan.root).getWorldPosition(new THREE.Vector3());
      c.world.fx.flash(from, { color: 0xffd27a, size: 0.8, life: 0.07 });
      c.world.fx.tracer(from, c.opp.chestPos(), { color: 0xffd27a, life: 0.1, width: 0.04 });
      c.play('rifleShot', 0.7);
      c.hit(4, { sound: 'impact', fx: { kind: 'punch', color: 0xffd27a }, pose: 'stagger', push: 0 });
    }],
    [4.62, (c) => {
      shot(c, 'magnum', { sound: 'sniper', width: 0.11, spread: 0, pitch: 0.75 });
      c.world.fx.flash(c.opp.chestPos(), { color: 0xffb050, size: 1.4, life: 0.12 });
      c.hit(5, { sound: 'heavyPunch', fx: { kind: 'punch', big: true, color: 0xffb050 }, pose: 'launched', scale: 2.3, push: 0.2, shake: 0.9 });
    }],
  ],
});

// ARTHUR — SEIS BALAS DO BRÚLIO: a primeira abre a cena; as outras saem andando para cima, e a última é encostada no peito.
export const seisBalas = cena({
  range: 11,
  shares: [0.1, 0.1, 0.1, 0.11, 0.12, 0.47],
  length: 3.8,
  knockback: 9,
  miss: 'ERREI. DESCULPA, PAI.',
  before(c) { keepProps(c, ['magnum']); props(c, { magnum: true }); },
  open: cast({
    time: 0.55, anim: 'point',
    fire(c) { shot(c, 'magnum', { sound: 'sniper', width: 0.07 }); },
  }),
  steps: [
    [0.05, (c) => { c.around(0, 5.2); c.anim('point'); c.hit(0, { sound: 'heavyPunch', fx: { kind: 'punch', color: 0xffd27a }, pose: 'stagger' }); c.say('UMA.'); }],
    ...[1, 2, 3, 4].map((i) => [0.45 + (i - 1) * 0.42, (c) => {
      c.around(i % 2 ? 0.12 : -0.12, 5.2 - i * 0.85);
      c.anim('point', 0.4);
      if (i === 1) c.shots(overShoulder(c.f, c.opp, { dur: 0.85, back: 1.7, side: 0.75, height: 1.55, fov: 46 }));
      if (i === 3) c.shots(lowAngle(c.f, { dur: 0.9, dist: 2.7, side: 1 }));
      shot(c, 'magnum', { sound: 'sniper', width: 0.07, pitch: 1 - i * 0.03 });
      c.say(['', 'DUAS.', 'TRÊS.', 'QUATRO.', 'CINCO.'][i]);
      c.hit(i, { sound: 'heavyPunch', fx: { kind: 'punch', color: 0xffd27a, flip: i % 2 === 0 }, pose: i === 4 ? 'forced_kneel' : 'stagger', push: 0.04, shake: 0.2 });
    }]),
    [2.15, (c) => {
      c.around(0, 1.35);
      c.anim('point');
      c.shots(faceClose(c.f, { dur: 0.85, from: 2, to: 1.3, side: 0.45, height: 1.45 }));
      c.say('A SEXTA É DO VELHO.');
      c.play('ready', 0.9, 0.7);
    }],
    [2.98, (c) => { c.shots(twoShot(c.f, c.opp, { dur: 1, dist: 4, height: 1.5, side: 1, fov: 46 })); }],
    [3.06, (c) => {
      shot(c, 'magnum', { sound: 'sniper', width: 0.12, spread: 0, pitch: 0.75 });
      c.world.fx.flash(c.opp.chestPos(), { color: 0xffb050, size: 2.6, life: 0.16 });
      c.puff(c.opp.chestPos(), 0x8a8078, 24);
      c.hit(5, { sound: 'heavyPunch', fx: { kind: 'punch', big: true, color: 0xffb050 }, pose: 'launched', scale: 2.4, push: 0.3, shake: 1 });
    }],
  ],
});

// JOUI — RODOLFO, MATEO, TAKA: um golpe por amigo — a espingarda do Rodolfo, a ginástica com o Mateo, a katana pelo Taka.
export const nomeDosTres = cena({
  shares: [0.08, 0.2, 0.08, 0.12, 0.1, 0.42],
  length: 4.0,
  miss: 'DESCULPA, PESSOAL',
  before(c) { keepProps(c, ['soqueiraR', 'soqueiraL', 'katana', 'shotgun', 'shotgunBack']); },
  open: rush({ wind: 0.32, windAnim: 'concentrate', anim: 'dash', speed: 25, maxTime: 0.55, contact: 1.8, weave: 0.25 }),
  steps: [
    [0.05, (c) => { c.anim('dash_punch', 0.32); c.hit(0, { sound: 'punch', fx: { kind: 'punch' }, pose: 'stagger' }); }],
    [0.4, (c) => {
      c.around(0, 1.7);
      props(c, { shotgun: true, shotgunBack: false, soqueiraR: false, soqueiraL: false });
      c.anim('shoot_rifle', 0.6);
      c.say('RODOLFO!');
      c.shots(overShoulder(c.f, c.opp, { dur: 0.8, back: 1.7, side: 0.8, height: 1.65, fov: 48 }));
    }],
    [0.72, (c) => {
      for (let i = 0; i < 5; i++) shot(c, 'shotgun', { sound: i ? 'tick' : 'shotgun', spread: 0.7, width: 0.025, color: 0xffc27a });
      c.hit(1, { sound: 'heavyPunch', fx: { kind: 'punch', color: 0xffc27a }, pose: 'stagger', scale: 1.5, push: 0.15, shake: 0.4 });
    }],
    [1.2, (c) => {
      props(c, { shotgun: false, shotgunBack: true });
      c.around(1.1, 1.35);
      c.anim('kick_round', 0.34);
      c.say('MATEO!');
      c.shots(orbit(c.opp, { dur: 1.0, radius: 3.6, a0: -0.7, a1: 0.7, height: 1.5 }));
    }],
    [1.34, (c) => c.hit(2, { sound: 'kick', fx: { kind: 'punch' }, pose: 'hit' })],
    [1.58, (c) => { c.around(1.4, 1.35); c.anim('spin_kick', 0.44); }],
    [1.78, (c) => c.hit(3, { sound: 'heavyPunch', fx: { kind: 'punch', flip: true }, pose: 'forced_kneel', scale: 1.5, shake: 0.25 })],
    [2.2, (c) => {
      props(c, { katana: true });
      c.around(0, 3.4);
      c.anim('iai_ready');
      c.say('TAKA!');
      c.play('ready', 0.8, 1.2);
      c.shots(faceClose(c.f, { dur: 0.6, from: 2.3, to: 1.5, side: 0.4 }));
    }],
    [2.85, (c) => {
      c.around(0, 1.6);
      c.anim('iai_slash', 0.36);
      c.play('dash', 0.7);
      c.shots(twoShot(c.f, c.opp, { dur: 1.15, dist: 4.4, height: 1.5, side: -1, fov: 46 }));
      c.hit(4, { fx: { kind: 'slash', color: 0xe8ecf2 }, pose: 'stagger' });
    }],
    [3.12, (c) => {
      c.around(Math.PI, 1.9); // já passou para o outro lado
      c.anim('slash_finisher', 0.5);
      c.hit(5, { sound: 'slashFinal', fx: { kind: 'cross', color: 0xe8ecf2, color2: c.color }, pose: 'launched', scale: 2.3, shake: 0.7 });
    }],
  ],
});

// CESAR — APAGÃO: ele derruba a energia. No escuro só aparece a tela do celular; os cortes vêm de um lado diferente cada vez, e o
// cristal vermelho acende o alvo.
function blackout(c) {
  const g = new THREE.Group();
  const dark = (o) => new THREE.MeshBasicMaterial({ color: 0x030406, transparent: true, opacity: o, depthWrite: false, fog: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(16, 28, 16), Object.assign(dark(0.97), { side: THREE.BackSide }));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 40), dark(0.86));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.035;
  dome.renderOrder = -1;
  g.add(dome, floor);
  g.position.copy(c.opp.pos);
  c.world.scene.add(g);
  return c.keep({ stop() { g.removeFromParent(); g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); } });
}
export const apagao = cena({
  range: 9,
  shares: [0.06, 0.12, 0.13, 0.14, 0.55],
  length: 4.1,
  knockback: 7,
  miss: 'A LUZ VOLTOU CEDO DEMAIS',
  before(c) { keepProps(c, ['karambit', 'deagle', 'funda', 'celular']); props(c, { celular: true, karambit: false }); },
  open: cast({
    time: 0.6, anim: 'point',
    fire(c) { c.world.fx.flash(jointPos(c.f, 'handL'), { color: 0xdff4ff, size: 2.2, life: 0.2 }); c.play('blink', 0.9, 0.6); },
  }),
  steps: [
    [0.05, (c) => {
      c.dark = blackout(c);
      c.play('fearGaze', 0.6, 0.6);
      c.hit(0, { sound: 'impact', fx: null, pose: 'stagger', scale: 0.7, push: 0 });
      c.call('CADÊ A LUZ?');
      c.shots(faceClose(c.f, { dur: 0.8, from: 2.1, to: 1.5, side: 0.4 }));
    }],
    [0.8, (c) => { props(c, { celular: false, karambit: true }); c.f.setVisible(false); c.shots(orbit(c.opp, { dur: 1.7, radius: 3.6, a0: -0.8, a1: 0.9, height: 1.6 })); c.play('dash', 0.5, 1.3); }],
    ...[0, 1, 2].map((i) => [1.0 + i * 0.46, (c) => {
      c.f.setVisible(true);
      c.around([2.2, 2.0, 2.3][i], 1.35);
      c.anim(['dual_l', 'dual_alt', 'dual_l'][i], 0.3);
      c.play('blade', 0.6, 1 + i * 0.1);
    }]),
    ...[0, 1, 2].map((i) => [1.12 + i * 0.46, (c) => c.hit(1 + i, { fx: { kind: 'slash', color: 0xff4a4a, flip: i % 2 === 1, roll: 0.6 - i * 0.6 }, pose: i === 2 ? 'forced_kneel' : 'stagger', scale: 1.1 + i * 0.1 })]),
    ...[0, 1].map((i) => [1.34 + i * 0.46, (c) => c.f.setVisible(false)]),
    [2.5, (c) => {
      props(c, { karambit: false, funda: true });
      const st = c.f.rig.props.funda && c.f.rig.props.funda.userData.pedra;
      if (st) st.material.color.setHex(0xff3a3a);
      c.around(0, 3.8);
      c.anim('bow_aim');
      c.shots(overShoulder(c.f, c.opp, { dur: 0.75, back: 1.8, side: 0.7, height: 1.65, fov: 44 }));
      c.say('PEGA FOGO LOGO.');
      c.play('carga', 0.5, 1.4);
    }],
    [3.2, (c) => {
      const from = jointPos(c.f, 'handL');
      const to = c.opp.chestPos();
      c.anim('bow_shot', 0.35);
      c.world.fx.tracer(from, to, { color: 0xff3a3a, life: 0.14, width: 0.06 });
      c.dark.stop();
      c.play('knifeThrow', 0.9, 1.4);
      c.shots(pullBack(c.f, c.opp, { dur: 0.9, from: 4.4, to: 7, height: 2.2 }));
    }],
    [3.28, (c) => {
      const p = c.opp.chestPos();
      c.world.fx.burst(p, { count: 34, color: 0xff3a3a, speed: 7, up: 2, life: 0.6, size: 0.14, gravity: 8 });
      c.world.fx.play('FX_EXPLOSION', p, { color: 0xff5a2a, scale: 1.6 });
      c.hit(4, { sound: 'explosion', fx: null, pose: 'launched', scale: 2.3, shake: 0.9 });
    }],
  ],
  after: (c) => igniteFighter(c.world, c.f, c.opp, { dps: 8, duration: 3 }),
});

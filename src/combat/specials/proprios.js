import * as THREE from 'three';
import { forwardFromYaw, yawTo } from '../../core/util.js';
import { HoloCopy } from '../holo.js';
import { findFreeSpotNear } from '../positioning.js';
import { blindFighter } from '../abilities.js';
import { faceClose, lowAngle, orbit, overShoulder, pullBack, impactClose, twoShot } from '../../camera/shots.js';
import { kenanCharge } from '../../models/kenanProps.js';
import { cena, rush, cast, stance, jointPos, floorAt } from './cenaPropria.js';

// ESPECIAIS PRÓPRIOS (dono, 2026-12-22: "tem alguns personagens que ainda nao possuem especiais proprios"). Estes usavam
// o cinematicCombo comum (avança e dá a sequência). As cenas são PROPOSTA em cima do cânone de cada um:
//   vinteDoisAnos (LIZ) · dancaLeone (CARINA) · oitentaQuatro (THIAGO) · baralhoLukic (DAMIR) · outremSangue (ARTEMIS)
//   demolicaoControlada (KENAN, v7.16) · procedimento (O DOUTOR) · cristalNegro (MINERADOR) · dejaVu (JASER e O DESASSOMBRADO)
// Os da Vigília (Bran, Fergus, Marban, o trio) estão em propriosVigilia.js.

const BLOOD = 0xb0141a;

// LIZ — VINTE E DOIS ANOS: o SINALIZADOR acende em cima do alvo e o cega; no escuro, ela risca os anos no corpo dele
// como quem risca os dias na parede — cada corte vem mais rápido — e fecha com as duas foices.
export const vinteDoisAnos = cena({
  range: 10,
  shares: [0.08, 0.09, 0.09, 0.09, 0.09, 0.56],
  length: 3.4,
  miss: 'O SINALIZADOR PASSOU',
  before: ({ f }) => { if (f.rig.props.flareGun) f.rig.showProp('flareGun', true); },
  open: cast({
    time: 0.6, anim: 'point', shoot: 'shoot_rifle',
    fire(c, to, ok) {
      const from = jointPos(c.f, 'handR');
      c.world.fx.tracer(from, to, { color: 0xff6a3a, life: 0.25, width: 0.06 });
      c.world.fx.burst(to, { count: 26, color: 0xff6a3a, speed: 4, life: 0.6, size: 0.14, gravity: 5 });
      c.play('grenadePin', 0.9);
      if (c.f.rig.props.flareGun) c.f.rig.showProp('flareGun', false);
      if (ok) c.keep(c.world.fx.emitter({ rate: 40, follow: () => jointPos(c.opp, 'hd').add(new THREE.Vector3(0, 0.7, 0)), particle: { color: 0xff6a3a, speed: 0.7, spread: 0.15, life: 0.5, size: 0.12, gravity: 3 } }));
    },
  }),
  steps: [
    [0, (c) => { c.pose('stagger'); c.call('CEGO PELO CLARÃO'); c.anim('dash'); }],
    [0.3, (c) => { c.around(0, 1.35); c.face(); c.say('UM ANO.'); c.anim('dual_r', 0.26); c.hit(0); }],
    [0.72, (c) => { c.around(1.2, 1.35); c.anim('dual_l', 0.24); c.hit(1, { fx: { kind: 'slash', flip: true } }); }],
    [1.04, (c) => { c.around(1.2, 1.35); c.say('DEZ ANOS.'); c.anim('dual_alt', 0.22); c.hit(2); }],
    [1.28, (c) => { c.around(1.2, 1.35); c.anim('dual_l', 0.2); c.hit(3, { fx: { kind: 'slash', flip: true } }); }],
    [1.46, (c) => { c.around(1.2, 1.35); c.anim('dual_cross', 0.2); c.hit(4, { pose: 'forced_kneel' }); }],
    [1.75, (c) => { c.face(); c.anim('concentrate', 0.6); c.play('heartbeat', 1); c.shots(faceClose(c.f, { dur: 0.7, from: 2.2, to: 1.5 })); c.say('EU CONTEI CADA DIA.'); }],
    [2.5, (c) => { c.anim('dual_both', 0.55); c.shots(impactClose(c.f, c.opp, { dur: 0.9 })); }],
    [2.7, (c) => { c.hit(5, { sound: 'slashFinal', fx: { kind: 'cross', big: true }, pose: 'launched', scale: 2.2, push: 0.5, shake: 0.7 }); c.call('22 ANOS'); }],
  ],
  after: (c) => blindFighter(c.world, c.opp, 1.2),
});

// CARINA — DANÇA DOS LEONE (Fintar; Bater e Reposicionar: "o alvo não consegue esquivar nem revidar"): chega em
// zigue-zague e nunca fica onde bateu — cada golpe vem de um lado, a presa sempre vira para o lado errado.
export const dancaLeone = cena({
  shares: [0.1, 0.1, 0.12, 0.14, 0.1, 0.44],
  length: 3.2,
  miss: 'A FINTA FALHOU',
  open: rush({ wind: 0.35, windAnim: 'charge_fists', speed: 24, maxTime: 0.6, contact: 1.9, weave: 0.5 }),
  steps: (() => {
    const swap = (c, a, r) => {
      const from = c.f.chestPos();
      c.around(a, r);
      c.world.fx.tracer(from, c.f.chestPos(), { color: c.color, life: 0.25, width: 0.12 });
      c.play('dash', 0.6, 1.3);
      c.opp.yaw = yawTo(c.opp.pos, c.f.pos) + Math.PI * 0.8; // ainda procura no lugar de antes
    };
    const punch = { sound: 'heavyPunch', fx: { kind: 'punch' } };
    return [
      [0.25, (c) => { c.anim('slash_h', 0.24); c.hit(0, punch); }],
      [0.55, (c) => { swap(c, 2.3, 1.4); c.anim('slash_h_back', 0.24); c.hit(1, punch); c.call('PARA ONDE ELA FOI?'); }],
      [0.9, (c) => { swap(c, -1.9, 1.4); c.anim('slash_v', 0.3); c.hit(2, { sound: 'heavyPunch', fx: { kind: 'smash' }, pose: 'stagger' }); }],
      [1.3, (c) => { swap(c, 2.6, 1.3); c.anim('kick_round', 0.32); c.hit(3, { sound: 'punch', fx: { kind: 'punch' }, pose: 'forced_kneel' }); c.call('GUARDA ABERTA!'); }],
      [1.75, (c) => { // a faca de arremesso, de longe
        swap(c, 0.9, 3.6);
        c.anim('throw_r', 0.3);
        c.play('knifeThrow');
        c.world.fx.tracer(jointPos(c.f, 'handR'), jointPos(c.opp, 'hd'), { color: c.color, life: 0.16, width: 0.04 });
        c.hit(4, { fx: { kind: 'stab' }, push: 0 });
      }],
      [2.15, (c) => { swap(c, 0, 1.4); c.shots(impactClose(c.f, c.opp, { dur: 1.1, height: 1.2 })); c.opp.yaw = yawTo(c.opp.pos, c.f.pos); c.anim(c.sp.finalAnim || 'slash_finisher', 0.55); c.say('LEONE!'); }],
      [2.38, (c) => { c.hit(5, { sound: 'slashFinal', fx: { kind: 'smash', big: true }, pose: 'launched', scale: 2.2, push: 0.5, shake: 0.6 }); }],
    ];
  })(),
  after: (c) => c.debuff({ type: 'leoneDaze', name: 'DESNORTEADO', duration: 3, speedMult: 0.8 }),
});

// THIAGO — OITENTA E QUATRO ANOS (o fim dele em Santo Berço: agarrado pelo Deus da Morte, detona os explosivos no tempo
// parado para salvar a equipe): atravessa com o escudo, SEGURA o alvo, o tempo para e os explosivos estouram com os dois
// dentro. Ele também paga: perde vida (nunca morre disso).
function dynamite() {
  const g = new THREE.Group();
  const red = new THREE.MeshToonMaterial({ color: 0xa82a22 });
  const tape = new THREE.MeshToonMaterial({ color: 0x26221e });
  for (let i = -1; i <= 1; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 8), red);
    s.position.x = i * 0.072;
    g.add(s);
  }
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.05, 0.085), tape);
  g.add(b);
  return g;
}
export const oitentaQuatro = cena({
  shares: [0.12, 0.12, 0.76],
  length: 3.9,
  knockback: 8,
  miss: 'ELE ESCAPOU',
  open: rush({ wind: 0.4, windAnim: 'block', anim: 'shoulder_charge', speed: 22, maxTime: 0.6, contact: 1.9 }),
  steps: [
    [0.05, (c) => { c.anim('shoulder_bash', 0.36); c.hit(0, { sound: 'heavyPunch', fx: { kind: 'punch' }, pose: 'stagger' }); }],
    [0.45, (c) => { c.anim('slash_d', 0.36); c.hit(1); }],
    [0.9, (c) => {
      c.around(0, 0.85);
      c.anim('head_hold', 2);
      c.pose('grab');
      c.say('EU SEGURO ELE! VÃO!');
      for (const y of [0.05, -0.22]) {
        const d = dynamite();
        d.position.copy(c.opp.chestPos()).addScaledVector(forwardFromYaw(c.f.yaw), -0.24);
        d.position.y += y;
        d.rotation.y = c.f.yaw;
        c.world.scene.add(d);
        c.keep(d);
      }
      c.shots(orbit(c.f, { dur: 1.9, radius: 3.6, a0: 2.1, a1: 1.1, height: 1.4 }));
    }],
    // o tempo para: as batidas do relógio vão espaçando
    ...[1.15, 1.35, 1.65, 2.05, 2.55].map((t, i) => [t, (c) => {
      c.play('tick', 1, 1 - i * 0.13);
      c.world.fx.ring(floorAt(c.opp.pos), { color: 0xcfd6dc, radius: 3.4 - i * 0.5, life: 0.5, inner: 0.95 });
      if (i === 2) c.call('O TEMPO PAROU');
    }]),
    [2.7, (c) => c.shots(pullBack(c.f, c.opp, { dur: 1.2, from: 4.5, to: 8, height: 2.6 }))],
    [2.9, (c) => {
      const p = c.opp.chestPos();
      c.world.fx.play('FX_EXPLOSION', p, { color: 0xffa040, scale: 2.2 });
      c.world.fx.burst(p, { count: 50, color: 0x3a3634, kind: 'smoke', speed: 4, up: 2.5, life: 1.3, size: 1.5, grow: 1 });
      c.world.fx.burst(p, { count: 34, color: 0x6a5a48, speed: 7, up: 4, life: 0.8, size: 0.14, gravity: 12 });
      c.play('explosion', 1);
      c.hit(2, { sound: 'explosion', fx: null, pose: 'launched', scale: 2.4, push: 0.8, shake: 1 });
      c.call('84 ANOS');
      const cost = Math.min(c.f.health - 1, Math.round(c.f.maxHealth * (c.sp.selfCost ?? 0.04)));
      if (cost > 0) c.f.health -= cost;
      c.anim('stagger');
    }],
  ],
});

// KENAN — DEMOLIÇÃO CONTROLADA (o ofício dele: derrubar só o que tem que cair): a ombrada abre a guarda, ele dá a volta no
// alvo plantando cinco cargas, sai andando DE COSTAS e aperta o botão; o círculo estoura uma a uma e a última, embaixo.
const RING = [0, 1, 2, 3, 4].map((i) => (i * Math.PI * 2) / 5);
export const demolicaoControlada = cena({
  shares: [0.1, 0.1, 0.11, 0.12, 0.13, 0.44],
  length: 4.5,
  knockback: 8,
  miss: 'FORA DA PLANTA',
  open: rush({ wind: 0.35, windAnim: 'charge', anim: 'shoulder_charge', speed: 22, maxTime: 0.6, contact: 1.9 }),
  steps: [
    [0.05, (c) => { c.anim('shoulder_bash', 0.36); c.hit(0, { sound: 'heavyPunch', fx: { kind: 'punch' }, pose: 'stagger', push: 0 }); c.charges = []; }],
    ...RING.map((a, i) => [0.45 + i * 0.22, (c) => {
      if (i === 0) { c.a0 = Math.atan2(c.f.pos.x - c.opp.pos.x, c.f.pos.z - c.opp.pos.z); c.shots(orbit(c.opp, { dur: 1.3, radius: 4.6, a0: -0.5, a1: 0.9, height: 2.3 })); }
      const y = c.a0 + a;
      const d = kenanCharge();
      d.scale.setScalar(1.35);
      d.rotation.set(-Math.PI / 2, 0, y);
      d.position.set(c.opp.pos.x + Math.sin(y) * 1.35, c.opp.pos.y + 0.1, c.opp.pos.z + Math.cos(y) * 1.35);
      c.world.scene.add(d);
      c.charges.push(c.keep(d));
      c.f.pos.set(c.opp.pos.x + Math.sin(y) * 1.9, c.opp.pos.y, c.opp.pos.z + Math.cos(y) * 1.9);
      c.f.yaw = yawTo(c.f.pos, c.opp.pos);
      c.anim('sniper_kneel', 0.22);
      c.play('grenadePin', 0.7, 0.8 + i * 0.09);
      c.puff(d.position.clone(), 0x9a8a72, 5);
      if (i === 2) c.pose('stagger');
    }]),
    // vira de costas e sai andando, sem olhar
    [1.6, (c) => {
      c.around(0, 2.4);
      c.f.yaw = yawTo(c.opp.pos, c.f.pos);
      c.anim('walk');
      c.walking = true;
      if (c.f.rig.props.detonator) { c.f.rig.showProp('detonator', true); c.keep({ stop: () => c.f.rig.showProp('detonator', false) }); }
      c.shots(faceClose(c.f, { dur: 1.15, from: 3.2, to: 2.3, side: 0.75, height: 1.75, fov: 44 }));
      c.say('NÃO OLHA PRA TRÁS.');
    }],
    ...[1.75, 2.1, 2.45].map((t, i) => [t, (c) => c.play('tick', 0.9, 1 + i * 0.2)]),
    [2.7, (c) => { c.walking = false; c.anim('cast_up', 0.5); c.play('grenadePin', 1, 1.6); }],
    [2.8, (c) => c.shots(pullBack(c.f, c.opp, { dur: 1.7, from: 4.6, to: 8, height: 2.6 }))],
    ...[1, 2, 3, 4].map((i) => [2.75 + i * 0.16, (c) => {
      boom(c, c.charges[i], 1.3);
      c.hit(i, { sound: 'explosion', fx: null, pose: 'stagger', push: 0, shake: 0.35 });
    }]),
    [3.65, (c) => {
      boom(c, c.charges[0], 2.6);
      const p = c.opp.chestPos();
      c.world.fx.burst(p, { count: 46, color: 0x3a3634, kind: 'smoke', speed: 4, up: 2.5, life: 1.2, size: 1.4, grow: 1 });
      c.world.fx.burst(p, { count: 34, color: 0x6a5a48, speed: 7, up: 4, life: 0.8, size: 0.14, gravity: 12 });
      c.hit(5, { sound: 'explosion', fx: null, pose: 'launched', scale: 2.4, push: 0, shake: 1 });
      c.call('DEMOLIDO');
    }],
  ],
  during(c, dt) {
    if (!c.walking) return;
    // anda para longe só até onde o cenário deixa
    const s = findFreeSpotNear(c.world.arena, c.f.pos.x + Math.sin(c.f.yaw) * 1.3 * dt, c.f.pos.z + Math.cos(c.f.yaw) * 1.3 * dt, { radius: c.f.radius ?? 0.5 });
    if (s && Math.hypot(s.x - c.f.pos.x, s.z - c.f.pos.z) < 0.1) { c.f.pos.x = s.x; c.f.pos.z = s.z; }
  },
});
function boom(c, charge, scale) {
  const p = charge.position.clone().setY(charge.position.y + 0.35);
  charge.visible = false;
  c.world.fx.play('FX_EXPLOSION', p, { color: 0xffa040, scale });
  c.play('explosion', 0.9, scale > 2 ? 0.85 : 1.1);
}

// DAMIR — BARALHO DOS LUKIC (Cartas do Destino): três cartas sobem e VIRAM uma a uma sobre o alvo. O baralho anda: a
// cada uso saem as três cartas seguintes, e a última é a que fica valendo depois da cena.
const DECK = [
  { name: 'A TORRE', color: 0xd8902a, pose: 'stagger', after: { type: 'cardTower', name: 'A TORRE: MAIS FRÁGIL', duration: 4, takenMult: 1.12 } },
  { name: 'O ENFORCADO', color: 0x7a4a9a, pose: 'forced_kneel', after: { type: 'cardHanged', name: 'O ENFORCADO: LENTO', duration: 4, speedMult: 0.7 } },
  { name: 'A MORTE', color: 0x2a2630, pose: 'hit', bleed: { dps: 9, duration: 4 } },
  { name: 'A LUA', color: 0x3a6ab0, pose: 'fear', drain: 25 },
];
function card(color) {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.66, 0.012), new THREE.MeshToonMaterial({ color: 0xe8dcc0 }));
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.6, 0.016), new THREE.MeshToonMaterial({ color: 0x5a1e3a }));
  back.position.z = -0.004;
  const mark = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 24), new THREE.MeshToonMaterial({ color, emissive: color, emissiveIntensity: 0.5 }));
  mark.position.z = 0.012;
  const tri = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 4, 3), mark.material);
  tri.position.z = 0.012;
  g.add(face, back, mark, tri);
  return g;
}
const turnCard = (i) => (c) => {
  const k = c.draw[i];
  c.flip = { mesh: c.cards[i], t: 0 };
  c.anim(i === 1 ? 'slash_h_back' : 'slash_h', 0.34);
  c.play('whisper', 0.9, 1 + i * 0.12);
  c.say(k.name);
  c.world.fx.tracer(jointPos(c.f, 'handR'), c.opp.chestPos(), { color: 0xf2c230, life: 0.2, width: 0.05 });
  c.hit(i, { sound: 'heavyPunch', fx: { kind: 'punch', color: k.color }, pose: k.pose, push: 0 });
};
export const baralhoLukic = cena({
  range: 9,
  shares: [0.15, 0.16, 0.17, 0.52],
  length: 3.4,
  miss: 'A CARTA PASSOU',
  before(c) {
    const i = Math.max(0, (c.f.specialUses || 1) - 1);
    c.draw = [0, 1, 2].map((n) => DECK[(i * 3 + n) % DECK.length]);
    if (c.f.rig.props.notebook) { c.f.rig.showProp('notebook', true); c.keep({ stop: () => c.f.rig.showProp('notebook', false) }); }
  },
  open: cast({ time: 0.6, anim: 'cast_up', shoot: 'throw_r', fire(c, to) { c.world.fx.tracer(jointPos(c.f, 'handR'), to, { color: 0xf2c230, life: 0.2, width: 0.05 }); c.play('knifeThrow'); } }),
  steps: [
    [0, (c) => {
      c.pose('stagger');
      c.anim('cast_up', 0.4);
      const side = new THREE.Vector3(Math.cos(c.f.yaw), 0, -Math.sin(c.f.yaw));
      c.cards = c.draw.map((k, i) => {
        const m = card(k.color);
        m.position.copy(c.opp.pos).addScaledVector(side, (i - 1) * 0.62);
        m.position.y += 2.35;
        m.rotation.y = c.f.yaw; // de costas para quem joga
        c.world.scene.add(m);
        return c.keep(m);
      });
      c.shots(overShoulder(c.f, c.opp, { dur: 1.9, back: 2.4, side: 0.9, height: 1.7, fov: 52 }));
    }],
    [0.45, turnCard(0)], [0.95, turnCard(1)], [1.45, turnCard(2)],
    [2.0, (c) => { c.shots(faceClose(c.f, { dur: 0.6, from: 2.3, to: 1.6 })); c.anim('point', 0.9); c.say('SENTA.'); }],
    [2.6, (c) => {
      c.shots(impactClose(c.f, c.opp, { dur: 0.9 }));
      c.cards.forEach((m) => { c.world.fx.burst(m.position, { count: 14, color: 0xf2c230, speed: 3, life: 0.4, size: 0.12 }); m.visible = false; });
      c.hit(3, { sound: 'slashFinal', fx: { kind: 'smash', big: true }, pose: 'forced_kneel', scale: 2.2, push: 0, shake: 0.6 });
    }],
  ],
  during(c, dt) {
    if (!c.flip) return;
    c.flip.t = Math.min(1, c.flip.t + dt * 5);
    c.flip.mesh.rotation.y = c.f.yaw + Math.PI * c.flip.t;
  },
  after(c) {
    const k = c.draw[2];
    if (k.after) c.debuff(k.after);
    if (k.bleed) c.opp.applyBleed(k.bleed, c.f);
    if (k.drain) { c.opp.drainEnergy(k.drain); c.opp.notify('A LUA: SANIDADE DRENADA', true); }
  },
});

// ARTEMIS — GOSTOU DO QUE A MAMÃE FEZ? (Distorcer Aparência / "Transformar em Outrem": tomou o rosto da Patrizia e deixou
// uma casca de sangue): o alvo dá de cara com ELE MESMO, a casca estoura em sangue e ela já está nas costas dele.
export const outremSangue = cena({
  range: 8,
  shares: [0.12, 0.12, 0.14, 0.62],
  length: 3.3,
  miss: 'O ROSTO NÃO PEGOU',
  open: cast({ time: 0.6, anim: 'face_wipe', fire(c, to, ok) { c.world.fx.burst(c.f.chestPos(), { count: 40, color: BLOOD, speed: 3.5, life: 0.5, size: 0.18, gravity: 6 }); if (ok) c.world.fx.tracer(c.f.chestPos(), to, { color: BLOOD, life: 0.25, width: 0.08 }); c.play('drain', 0.8, 0.8); } }),
  steps: [
    [0, (c) => {
      const F = forwardFromYaw(c.f.yaw);
      const pos = c.opp.pos.clone().addScaledVector(F, -1.7);
      c.f.setVisible(false);
      // a casca: o corpo do PRÓPRIO adversário, tingido de sangue
      c.husk = new HoloCopy(c.opp, c.world, { mode: 'ghost', pos, yaw: c.f.yaw, life: 99, color: 0xc8283a, opacity: 0.96, fadeIn: 0.12 });
      c.keep({ update: (dt) => c.husk.alive && c.husk.update(dt), stop: () => c.husk.alive && c.husk.kill() });
      c.pose('fear');
      c.play('whisper', 1, 0.8);
      c.shots(twoShot(c.opp, { pos }, { dur: 1.2, dist: 3.3, height: 1.45, push: 0.7, fov: 42 }));
    }],
    [0.35, (c) => c.call('...EU?')],
    [1.15, (c) => {
      const p = c.husk.pos.clone().setY(c.opp.pos.y + 1);
      c.husk.kill();
      c.world.fx.burst(p, { count: 70, color: BLOOD, speed: 6, life: 0.7, size: 0.2, gravity: 9 });
      c.play('bloodClaw');
      const o = forwardFromYaw(c.opp.yaw);
      c.f.pos.copy(c.opp.pos).addScaledVector(o, -1.1);
      c.f.yaw = yawTo(c.f.pos, c.opp.pos);
      c.f.setVisible(true);
      c.hit(0, { sound: 'bloodClaw', fx: null, pose: 'stagger', push: 0 });
      c.shots(twoShot(c.f, c.opp, { dur: 2.2, dist: 3.8, height: 1.5, fov: 44 }));
    }],
    [1.45, (c) => { c.anim('knife_1', 0.28); c.hit(1); c.say('PEGA, GAMBÁ!'); }],
    [1.8, (c) => { c.anim('knife_2', 0.28); c.play('clawHit'); c.hit(2, { fx: { kind: 'claw' }, pose: 'forced_kneel' }); }],
    [2.35, (c) => { c.anim('knife_final', 0.5); c.say('GOSTOU?'); }],
    [2.55, (c) => { c.hit(3, { sound: 'shotgun', fx: { kind: 'stab', big: true }, pose: 'launched', scale: 2.2, push: 0.4, shake: 0.6 }); c.world.fx.burst(c.opp.chestPos(), { count: 50, color: BLOOD, speed: 6, life: 0.6, size: 0.18, gravity: 9 }); }],
  ],
  after: (c) => c.opp.applyBleed({ dps: 8, duration: 4 }, c.f),
});

// O DOUTOR — PROCEDIMENTO DE EMERGÊNCIA ("Onde foram os ferimentos?"): examina, acha os três pontos que doem e bate
// exatamente neles; os Cristais Verdes, em vez de curarem o paciente, curam o médico.
const exam = (i, joint, line, anim) => (c) => {
  const p = jointPos(c.opp, joint);
  c.anim(anim, 0.32);
  c.world.fx.ring(p, { color: c.color, radius: 0.5, life: 0.35, vertical: true, yaw: c.f.yaw });
  c.say(line);
  c.hit(i, { sound: 'heavyPunch', fx: { kind: 'punch' }, pose: i === 2 ? 'forced_kneel' : 'stagger' });
};
export const procedimento = cena({
  shares: [0.12, 0.14, 0.18, 0.56],
  length: 3.5,
  miss: 'O PACIENTE FUGIU',
  open: rush({ wind: 0.4, windAnim: 'point', speed: 21, maxTime: 0.55, contact: 1.7 }),
  steps: [
    [0.05, (c) => { c.around(0, 1.05); c.anim('grab_onearm', 0.5); c.pose('stagger'); c.say('ONDE FORAM OS FERIMENTOS?'); }],
    [0.6, exam(0, 'sL', 'AQUI?', 'jab')],
    [1.0, exam(1, 'sp', 'E AQUI?', 'body_blow')],
    [1.45, exam(2, 'hd', 'ACHEI.', 'headbutt')],
    [1.95, (c) => {
      if (c.f.rig.props.crystal) { c.f.rig.showProp('crystal', true); c.keep({ stop: () => c.f.rig.showProp('crystal', false) }); }
      c.anim('cast_up', 0.7);
      c.shots(lowAngle(c.f, { dur: 0.8, dist: 2.7, side: 1.1, fov: 46 }));
      c.play('ritual', 0.7, 1.4);
      c.keep(c.world.fx.emitter({ rate: 40, follow: () => jointPos(c.f, 'handL'), particle: { color: c.color, speed: 1, spread: 0.3, life: 0.4, size: 0.14 } }));
      c.say('AGORA O REMÉDIO.');
    }],
    [2.65, (c) => {
      c.shots(impactClose(c.f, c.opp, { dur: 0.9 }));
      c.anim('uppercut', 0.5);
      c.hit(3, { sound: 'slashFinal', fx: { kind: 'smash', big: true }, pose: 'launched', scale: 2.2, push: 0.4, shake: 0.6 });
      c.f.heal(Math.round(c.f.maxHealth * (c.sp.selfHeal ?? 0.05)));
      c.world.fx.burst(c.f.chestPos(), { count: 24, color: c.color, speed: 1.4, up: 1.6, life: 0.7, size: 0.14 });
      c.call('ALTA!');
    }],
  ],
});

// MINERADOR — O SEGREDO DAS MINAS (arrastou o Cesar até o Cristal Negro, o transe da espiral): crava a picareta no alvo,
// ARRASTA até o Cristal Negro que rompe o chão, a espiral prende a mente dele e a picareta estilhaça o cristal nele.
function blackCrystal() {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhongMaterial({ color: 0x120e18, emissive: 0x2a1440, emissiveIntensity: 0.6, specular: 0x9a7ac8, shininess: 60, flatShading: true });
  [[0, 0, 1.9, 0.42, 0], [0.42, 0.1, 1.15, 0.26, -0.35], [-0.4, 0.06, 1.3, 0.28, 0.32], [0.1, -0.36, 0.9, 0.22, 0.2], [-0.12, 0.38, 0.8, 0.2, -0.15]].forEach(([x, z, h, r, tilt]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, r, h, 6), mat);
    m.position.set(x, h / 2, z);
    m.rotation.z = tilt;
    g.add(m);
  });
  const pts = [];
  for (let i = 0; i < 60; i++) { const a = i * 0.32; pts.push(new THREE.Vector3(Math.cos(a) * i * 0.012, Math.sin(a) * i * 0.012, 0)); }
  const spiral = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.022, 5), new THREE.MeshBasicMaterial({ color: 0x9a6ae0 }));
  spiral.position.set(0, 1.25, 0.6);
  g.add(spiral);
  g.userData.spiral = spiral;
  return g;
}
export const cristalNegro = cena({
  shares: [0.16, 0.1, 0.14, 0.6],
  length: 3.9,
  miss: 'A PICARETA PEGOU PEDRA',
  open: rush({ wind: 0.5, windAnim: 'taunt_roar', anim: 'shoulder_charge', speed: 20, maxTime: 0.6, contact: 2.2 }),
  steps: [
    [0.05, (c) => { c.anim('hammer_h', 0.42); c.hit(0, { sound: 'heavyPunch', fx: { kind: 'smash' }, pose: 'forced_kneel' }); c.say('VEM CÁ VER UMA COISA...'); }],
    [0.55, (c) => { // o arrasto, para trás de quem puxa
      c.anim('chain_pull', 0.7);
      c.play('chainPull', 0.8, 0.7);
      const B = forwardFromYaw(c.f.yaw).multiplyScalar(-1);
      c.drag = { B, left: 2.4 };
      const g = blackCrystal();
      g.position.copy(c.opp.pos).addScaledVector(B, -1.35);
      c.crystal = g;
    }],
    [1.25, (c) => {
      c.drag = null;
      const F = forwardFromYaw(c.f.yaw);
      c.crystal.position.copy(c.opp.pos).addScaledVector(F, 1.35);
      c.crystal.rotation.y = c.f.yaw + Math.PI;
      c.crystal.scale.set(1, 0.01, 1);
      c.world.scene.add(c.crystal);
      c.keep(c.crystal);
      c.world.fx.play('FX_GROUND_SMASH', c.crystal.position, { scale: 1.3 });
      c.play('impact', 1, 0.7);
      c.opp.yaw = c.f.yaw; // de frente para o cristal
      c.pose('gaze');
      c.hit(1, { sound: 'fearGaze', fx: null, pose: null, push: 0 });
      c.call('A ESPIRAL...');
      c.shots(twoShot(c.opp, { pos: c.crystal.position }, { dur: 1.3, dist: 3.4, height: 1.5, push: 0.6, fov: 46 }));
    }],
    [1.9, (c) => { c.hit(2, { sound: 'whisper', fx: null, pose: 'fear', push: 0 }); if (c.opp.state !== 'ko') c.opp.drainEnergy(15); }],
    [2.45, (c) => { c.shots(impactClose(c.f, c.opp, { dur: 1.4, side: 4.8, height: 1.3 })); c.anim('hammer_heavy', 0.75); c.say('MEU SANTO!'); }],
    [2.9, (c) => {
      const p = c.crystal.position.clone().setY(c.crystal.position.y + 1);
      c.crystal.visible = false;
      c.world.fx.burst(p, { count: 60, color: 0x3a2850, speed: 8, up: 2, life: 0.8, size: 0.2, gravity: 12 });
      c.play('trapSnap', 1, 0.6);
      c.hit(3, { sound: 'slashFinal', fx: { kind: 'smash', big: true }, pose: 'launched', scale: 2.3, push: 0.3, shake: 0.9 });
    }],
  ],
  during(c, dt) {
    if (c.drag && c.drag.left > 0) {
      const d = Math.min(c.drag.left, dt * 3.8);
      c.drag.left -= d;
      const to = c.f.pos.clone().addScaledVector(c.drag.B, d);
      const free = findSpot(c, to);
      if (free) { c.f.pos.x += c.drag.B.x * d; c.f.pos.z += c.drag.B.z * d; c.opp.pos.x += c.drag.B.x * d; c.opp.pos.z += c.drag.B.z * d; }
      c.puff(new THREE.Vector3(c.opp.pos.x, 0.15, c.opp.pos.z), 0x7a6a5a, 2);
    }
    if (c.crystal && c.crystal.parent) {
      c.crystal.scale.y = Math.min(1, c.crystal.scale.y + dt * 4);
      c.crystal.userData.spiral.rotation.z += dt * 5;
    }
  },
  after: (c) => c.debuff({ type: 'blackTrance', name: 'TRANSE DA ESPIRAL', duration: 3, speedMult: 0.75 }),
});
// o arrasto não atravessa parede: só anda enquanto o lugar de trás é livre
function findSpot(c, p) {
  const s = findFreeSpotNear(c.world.arena, p.x, p.z, { radius: c.f.radius ?? 0.5 });
  return s && Math.hypot(s.x - p.x, s.z - p.z) < 0.15;
}

// JASER — ESSE FINAL... MAIS UMA VEZ (A Visão; "afinal, já aconteceu"): espera parado. Quem atacar é pego antes do golpe
// sair; quem não atacar é buscado pelas correntes que ele vê. Aí a mesma cena RECOMEÇA três vezes — tudo volta para o
// lugar e os mesmos dois cortes caem de novo, mais rápido — até o final que ele já conhecia.
// O DESASSOMBRADO (sp.escolha): livre das correntes, na terceira volta ele para, e ESCOLHE outro final: um corte só.
const loopCut = (i, anim, dur) => (c) => { c.anim(anim, dur); c.hit(i, { fx: { kind: 'slash', flip: i % 2 === 1 }, push: 0.12 }); };
const rewind = (line) => (c) => {
  c.f.pos.copy(c.mark.f);
  c.opp.pos.copy(c.mark.o);
  c.face();
  c.pose('hit');
  c.anim('counter_stance', 0.2);
  c.play('radioRewind', 0.9);
  c.world.screenFlash && c.world.screenFlash('#c8f0e0', 0.1);
  c.world.fx.distort(c.opp.chestPos(), { color: c.color, radius: 1.8, life: 0.3 });
  if (line) c.say(line);
};
export const dejaVu = cena({
  range: 9,
  shares: [0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.52],
  length: 3.7,
  miss: 'ISSO... NÃO ACONTECEU',
  open: stance({
    time: 0.7,
    then: cast({ time: 0.3, anim: 'point', fire(c, to) { c.play('chainThrow'); c.chain = c.keep(c.world.fx.chain(() => jointPos(c.f, 'handL'), () => (c.t > 0.5 ? c.opp.chestPos() : to), { links: 30, sag: 0.05 })); } }),
  }),
  steps: [
    [0, (c) => {
      c.pose('stagger');
      c.call(c.countered ? 'EU JÁ SABIA' : 'PRESO PELAS CORRENTES');
      if (!c.countered) { c.anim('chain_pull', 0.35); c.play('chainPull'); }
    }],
    [0.35, (c) => {
      c.around(0, 1.5);
      c.face();
      c.mark = { f: c.f.pos.clone(), o: c.opp.pos.clone() };
      if (c.chain) c.chain.stop();
      loopCut(0, 'slash_h', 0.3)(c);
    }],
    [0.68, loopCut(1, 'slash_h_back', 0.3)],
    [1.05, rewind('DE NOVO.')],
    [1.2, loopCut(2, 'slash_h', 0.24)], [1.44, loopCut(3, 'slash_h_back', 0.24)],
    [1.7, rewind('DE NOVO.')],
    [1.82, loopCut(4, 'slash_h', 0.18)], [2.0, loopCut(5, 'slash_h_back', 0.18)],
    [2.22, (c) => {
      rewind()(c);
      c.anim('iai_ready');
      c.say(c.sp.escolha ? 'Não. Dessa vez eu escolho.' : 'E eu me lembro de todas as vezes.');
      c.shots(faceClose(c.f, { dur: 0.65, from: 2.2, to: 1.5 }));
    }],
    [2.85, (c) => { c.shots(impactClose(c.f, c.opp, { dur: 0.9 })); c.anim('iai_slash', 0.5); }],
    [2.98, (c) => {
      c.around(Math.PI, 1.8); // já passou por ele
      c.f.yaw += Math.PI;
      c.hit(6, { sound: 'slashFinal', fx: { kind: 'slash', big: true, wide: true }, pose: 'launched', scale: 2.3, push: 0, shake: 0.6 });
      if (c.sp.escolha) { c.world.fx.burst(c.f.chestPos(), { count: 30, color: 0xd8dce0, speed: 6, life: 0.6, size: 0.1, gravity: 9 }); c.play('trapSnap', 0.8, 1.4); }
    }],
  ],
  after(c) {
    if (c.sp.escolha) c.f.addEnergy(20); // as correntes se partiram: volta com fôlego
    else c.debuff({ type: 'dejaVu', name: 'JÁ ACONTECEU', duration: 3.5, takenMult: 1.1 });
  },
});

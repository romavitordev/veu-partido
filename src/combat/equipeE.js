import * as THREE from 'three';
import { twoShot, overShoulder, lowAngle, faceClose } from '../camera/shots.js';

// ESPERANÇA — o Especial em Equipe da EQUIPE E (O Segredo na Floresta): Liz, Thiago, Cristopher, Joui, Kaiser e Arthur. Fatos
// do cânone: a Liz acha o ponto fraco, o Cris põe o corpo na frente, o Cesar atira pelo pai, o Joui entrou no fogo contra o
// Esqueleto de Lodo, o Arthur não erra de longe e o Thiago fecha. A cena e as falas são PROPOSTA.
// O Arthur, o Kaiser e o Joui aparecem com a aparência de agora: as versões novas da época ainda não existem no elenco.
// helpers = as ferramentas de coreografia de teamSpecials.js (recebidas, para não importar em círculo)
const HOPE = 0x8fd4a8; // o verde claro da floresta
const FIRE = 0xff7a2a;
const ORDER = ['liz', 'cristopher', 'kaiser', 'joui', 'arthur', 'thiago'];
const HITS = { liz: 2, cristopher: 1, kaiser: 3, joui: 2, arthur: 1, thiago: 1 };
export const EQUIPE_E_LENGTH = 7.6;

export function equipeE({ tl, S, f, opp, world, crew, guests, crewTotal, live }, { choreographyTools, sayer, propSwapper, splitDamage }) {
  const END = S + EQUIPE_E_LENGTH;
  const tools = choreographyTools({ f, opp, world, crew, guests, live, end: END });
  const cast = Object.fromEntries(ORDER.map((id) => [id, tools.get(id)]));
  const { liz, thiago, cristopher, joui, kaiser, arthur } = cast;
  const here = ORDER.filter((id) => cast[id]);
  const pool = splitDamage(crewTotal, here.reduce((n, id) => n + HITS[id], 0) || 1);
  const say = sayer(world);
  const prop = propSwapper();
  const cut = (shot) => world.cameraRig.playShots([{ ...shot, cut: true }]);
  const when = (t, fn) => tl.add(t, () => { if (live()) fn(); });
  const hit = (actor, o) => tools.impact(actor, pool.pop() || 0, o);
  const muzzle = (actor) => (actor.rig && actor.rig.muzzle ? actor.rig.muzzle.getWorldPosition(new THREE.Vector3()) : actor.chest());
  const bullet = (actor, to, color, width = 0.04) => {
    const from = muzzle(actor);
    actor.face(opp);
    world.fx.flash(from, { color, size: 0.7, life: 0.06 });
    world.fx.tracer(from, to, { color, life: 0.12, width });
  };
  const has = (actor, ...names) => names.find((n) => actor.rig && actor.rig.props && actor.rig.props[n]);

  // 1. a LIZ lê o corpo do alvo e marca com dois tiros onde bater (qualquer uma das três versões dela)
  if (liz) {
    const gun = has(liz, 'pistol', 'glock');
    when(S, () => {
      tools.enter(liz, -0.5, 5.2);
      for (const n of ['foiceR', 'foiceL', 'knife']) prop(liz, n, false);
      if (gun) prop(liz, gun, true);
      liz.play('point', 1.3);
      say(liz, 'Costela esquerda. Joelho direito. Agora!', 0);
      cut(faceClose(liz, { dur: 0.7, from: 2.2, to: 1.5 }));
    });
    [[S + 0.72, 1.25], [S + 0.96, 0.5]].forEach(([t, y]) => when(t, () => {
      const at = opp.pos.clone().setY(y);
      if (y > 1) cut(overShoulder(liz, opp, { dur: 0.6, back: 2, side: 0.7, height: 1.6, fov: 44 }));
      bullet(liz, at, 0xffe08a);
      world.audio.play('rifleShot', { volume: 0.6, pitch: y > 1 ? 1 : 1.1 });
      world.fx.ring(at, { color: HOPE, radius: 0.55, life: 0.7, vertical: true, yaw: liz.yaw });
      hit(liz, { sound: 'impact', color: HOPE });
    }));
  }
  // 2. o CRISTOPHER entra de ombro e segura o alvo
  if (cristopher) {
    when(S + 1.3, () => {
      tools.enter(cristopher, 0.35, 1.5);
      cristopher.play('shoulder_bash', 0.6);
      say(cristopher, 'Fica atrás de mim, filho!', 1);
      cut(twoShot(cristopher, opp, { dur: 0.9, dist: 3.4, height: 1.5, side: 1, fov: 44 }));
    });
    when(S + 1.62, () => {
      world.fx.play('FX_DUST', opp.pos, { scale: 1.2 });
      hit(cristopher, { sound: 'heavyPunch', color: 0xd9822b });
      world.cameraRig.shake(0.35, 0.25);
    });
    when(S + 1.85, () => cristopher.play('block', 1));
  }
  // 3. o KAISER atira por cima do ombro do pai
  if (kaiser) {
    when(S + 2.15, () => {
      tools.enter(kaiser, 0.0, 4.6);
      kaiser.play('shoot_rifle', 0.9);
      say(kaiser, 'Abaixa, pai!', 0);
      cut(overShoulder(kaiser, opp, { dur: 0.95, back: 2.1, side: 0.7, height: 1.7, fov: 46 }));
    });
    for (let i = 0; i < 3; i++) {
      when(S + 2.42 + i * 0.15, () => {
        bullet(kaiser, opp.chestPos(), 0xa865ff, 0.05);
        world.audio.play('m4', { volume: 0.6 });
        hit(kaiser, { sound: 'impact', color: 0xa865ff });
      });
    }
  }
  // 4. o JOUI atravessa o alvo com a katana em chamas
  if (joui) {
    const blade = () => (joui.rig && joui.rig.sockets && joui.rig.sockets.handR ? joui.rig.sockets.handR.getWorldPosition(new THREE.Vector3()) : joui.chest());
    let burning = false;
    when(S + 3.1, () => {
      tools.enter(joui, -0.9, 3.4);
      burning = true;
      joui.play('counter_stance', 0.5);
      say(joui, 'O fogo não me assusta!', 1);
      cut(lowAngle(joui, { dur: 0.55, dist: 2.8, fov: 50 }));
    });
    let tick = 0;
    tl.each((time, dt) => {
      if (!burning || !live()) return;
      if (time > S + 4.5) { burning = false; return; }
      tick += dt || 1 / 60;
      if (tick < 0.05) return;
      tick = 0;
      world.fx.burst(blade(), { count: 4, color: FIRE, speed: 0.6, up: 1.8, life: 0.4, size: 0.24 });
    });
    [[S + 3.6, -0.9, 'iai_slash', 0.4], [S + 4.0, 2.2, 'slash_finisher', -0.7]].forEach(([t, a, anim, roll]) => {
      when(t, () => {
        const at = tools.around(joui, a, 1.5);
        joui.pos.set(at.x, 0, at.z);
        joui.face(opp);
        joui.play(anim, 0.42);
        world.audio.play('swing', { volume: 0.5 });
      });
      when(t + 0.2, () => {
        world.fx.slash(opp.chestPos(), joui.yaw, { color: FIRE, radius: 1.8, arc: 2.8, life: 0.32, width: 0.45, roll });
        world.fx.burst(opp.chestPos(), { count: 20, color: FIRE, speed: 4, up: 1.4, life: 0.5, size: 0.22 });
        hit(joui, { sound: 'slashFinal', color: FIRE });
      });
    });
  }
  // 5. o ARTHUR, de longe: um tiro só
  if (arthur) {
    when(S + 4.6, () => {
      tools.enter(arthur, 0.7, 6.2);
      arthur.play('shoot_sniper', 0.8);
      say(arthur, 'Tá na mira.', 0);
      cut(overShoulder(arthur, opp, { dur: 0.8, back: 1.8, side: 0.6, height: 1.6, fov: 38 }));
    });
    when(S + 5.05, () => {
      bullet(arthur, opp.chestPos(), 0x3aff6a, 0.07);
      world.audio.play('sniper', { volume: 0.75 });
      world.fx.flash(opp.chestPos(), { color: 0x3aff6a, size: 1.6, life: 0.18 });
      hit(arthur, { sound: 'impact', color: 0x3aff6a });
    });
  }
  // 6. a equipe inteira lado a lado, andando; o THIAGO sai do meio e fecha com a espada
  const lead = thiago || cristopher || liz || here.map((id) => cast[id])[0];
  const F = S + 6.75;
  when(S + 5.4, () => {
    const line = here.map((id) => cast[id]).filter((a) => a !== lead);
    line.forEach((a, i) => {
      const k = i - (line.length - 1) / 2;
      const at = tools.around(a, k * 0.24 + (k < 0 ? -0.1 : 0.1), 4.6);
      a.show(END, at);
      a.pos.set(at.x, 0, at.z);
      a.face(opp);
      a.play('walk', 1.2);
    });
    tools.enter(lead, 0, 4.0);
    lead.play('walk', 0.8);
    say(lead, 'Ninguém fica para trás. Hoje, não.', 0);
    cut(lowAngle(lead, { dur: 1.0, dist: 4.4, side: 0.5, fov: 60 })); // de frente para o grupo, que vem andando
  });
  when(S + 6.35, () => {
    const at = tools.around(lead, 0, 1.6);
    lead.pos.set(at.x, 0, at.z);
    lead.face(opp);
    lead.play(lead === thiago ? 'slash_finisher' : lead.def.melee.strikes.at(-1).anim, 0.6);
    world.audio.play('swing', { volume: 0.6 });
    cut(twoShot(lead, opp, { dur: 1.1, dist: 5, height: 1.7, side: -1, fov: 46 }));
  });
  tl.add(F - 0.05, () => {
    if (!live()) return;
    world.fx.slash(opp.chestPos(), lead.yaw, { color: HOPE, radius: 2.3, arc: 3, life: 0.4, width: 0.55, roll: 0.9 });
    world.fx.burst(opp.chestPos(), { count: 34, color: HOPE, speed: 5, up: 1.4, life: 0.7, size: 0.18 });
    tools.impact(lead, pool.reduce((a, b) => a + b, 0), { sound: 'slashFinal', color: HOPE });
    pool.length = 0;
  });
  tl.add(END, () => {
    prop.undo();
    if (world.ui && world.ui.subtitle) world.ui.subtitle(null);
  });
  return F;
}

import * as THREE from 'three';
import { twoShot, overShoulder, lowAngle, faceClose } from '../camera/shots.js';

// ESPERANÇA — o Especial em Equipe da EQUIPE E (O Segredo na Floresta): Liz, Thiago, Cristopher, Joui, Kaiser e Arthur. Fatos
// do cânone: a Liz acha o ponto fraco, o Cris põe o corpo na frente, o Cesar atira pelo pai, o Joui entrou no fogo contra o
// Esqueleto de Lodo, o Arthur não erra de longe e o Thiago fecha. A cena e as falas são PROPOSTA.
// O Arthur, o Joui e o Cesar entram na versão de O Segredo na Floresta quando não foram escolhidos (teamLinks.js, `as`), com as
// armas da época: a Desert Eagle e a funda de cristal, a katana de cabo preto e a Magnum do pai. O cristal do Cesar põe fogo no
// alvo e o Joui passa por dentro das chamas. Quem escolheu a versão de Desconjuração continua com a sniper, o rifle e a katana.
// helpers = as ferramentas de coreografia de teamSpecials.js (recebidas, para não importar em círculo)
const HOPE = 0x8fd4a8; // o verde claro da floresta
const FIRE = 0xff7a2a;
const ORDER = ['liz', 'cristopher', 'kaiser', 'joui', 'arthur', 'thiago'];
const HITS = { liz: 2, cristopher: 1, kaiser: 3, joui: 2, arthur: 1, thiago: 1 };
const LENGTH = 7.6;
const AMBER = 0xc98a4a;
const CRYSTAL = 0xff3a3a;
const young = (actor) => !!actor && /_osnf$/.test(actor.def.id);

export function equipeE({ tl, S, f, opp, world, crew, guests, crewTotal, live }, { choreographyTools, sayer, propSwapper, splitDamage }) {
  const wait = crew.concat({ def: f.def }).some((x) => x.def.id === 'cesar_osnf') ? 0.5 : 0; // o tempo do cristal da funda
  const END = S + LENGTH + wait;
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
  // o alvo em chamas, do cristal do Cesar até o golpe do Joui
  let flames = false, lick = 0;
  tl.each((time, dt) => {
    if (!flames || !live()) return;
    if (time > S + 4.75) { flames = false; return; }
    lick += dt || 1 / 60;
    if (lick < 0.05) return;
    lick = 0;
    // sem brilho aditivo: no chão claro ele vira um clarão branco
    const a = time * 23, at = opp.pos.clone();
    at.set(at.x + Math.cos(a) * 0.32, at.y + 0.3 + ((time * 7) % 1.2), at.z + Math.sin(a) * 0.32);
    world.fx.flash(at, { tex: 'fire', color: FIRE, size: 0.75, life: 0.34, grow: 0.5, blending: THREE.NormalBlending });
  });
  const has = (actor, ...names) => names.find((n) => actor.rig && actor.rig.props && actor.rig.props[n]);

  // quem lidera começa perto do alvo, na frente da câmera de quem atira: abre para o lado até a vez dele
  const lead0 = here.map((id) => cast[id]).find((a) => a.rig === f.rig);
  const aside = (t, actor) => when(t, () => { const at = tools.around(actor, -1.35, 4.4); actor.pos.set(at.x, 0, at.z); actor.face(opp); });
  if (lead0) aside(S, lead0);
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
  if (liz) aside(S + 2.12, liz);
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
    // sai da linha de tiro
    if (kaiser) when(S + 2.36, () => { const at = tools.around(cristopher, -1.7, 2.4); cristopher.pos.set(at.x, 0, at.z); cristopher.face(opp); });
  }
  // 3. o KAISER atira por cima do ombro do pai
  if (young(kaiser)) {
    when(S + 2.15, () => {
      tools.enter(kaiser, 0.0, 4.6);
      kaiser.play('point', 0.7);
      say(kaiser, 'Sai da frente, velho!', 0);
      cut(overShoulder(kaiser, opp, { dur: 0.75, back: 2.1, side: 0.7, height: 1.7, fov: 46 }));
    });
    [S + 2.42, S + 2.66].forEach((t) => when(t, () => {
      bullet(kaiser, opp.chestPos(), 0xffe08a, 0.05);
      world.audio.play('sniper', { volume: 0.6 });
      hit(kaiser, { sound: 'impact', color: 0xffe08a });
    }));
    // a funda: um cristal vermelho, e o alvo pega fogo
    when(S + 2.9, () => {
      prop(kaiser, 'karambit', false);
      prop(kaiser, 'deagle', false);
      prop(kaiser, 'funda', true);
      const stone = kaiser.rig?.props?.funda?.userData.pedra;
      if (stone) stone.material.color.setHex(CRYSTAL);
      kaiser.play('bow_aim', 0.3);
      world.audio.play('carga', { volume: 0.35, pitch: 1.5 });
      cut(overShoulder(kaiser, opp, { dur: 0.32, back: 1.1, side: -0.75, height: 1.62, fov: 48 }));
    });
    when(S + 3.22, () => {
      kaiser.play('bow_shot', 0.3);
      world.audio.play('knifeThrow', { volume: 0.8, pitch: 1.5 });
      world.fx.tracer(kaiser.chest(), opp.chestPos(), { color: CRYSTAL, life: 0.14, width: 0.08 });
      cut(twoShot(kaiser, opp, { dur: 0.5, dist: 4.6, height: 1.6, side: 1, fov: 46 }));
    });
    when(S + 3.34, () => {
      flames = true;
      world.fx.burst(opp.chestPos(), { count: 26, color: CRYSTAL, speed: 4.5, up: 1, life: 0.45, size: 0.16 });
      hit(kaiser, { sound: 'impact', color: FIRE });
    });
  } else if (kaiser) {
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
    if (young(joui)) when(S + 3.05 + wait, () => { for (const n of ['soqueiraR', 'soqueiraL', 'shotgun']) prop(joui, n, false); prop(joui, 'katana', true); });
    when(S + 3.1 + wait, () => {
      tools.enter(joui, -0.9, 3.4);
      burning = true;
      joui.play('counter_stance', 0.5);
      say(joui, 'O fogo não me assusta!', 1);
      cut(lowAngle(joui, { dur: 0.55, dist: 2.8, fov: 50 }));
    });
    let tick = 0;
    tl.each((time, dt) => {
      if (!burning || !live()) return;
      if (time > S + 4.5 + wait) { burning = false; return; }
      tick += dt || 1 / 60;
      if (tick < 0.05) return;
      tick = 0;
      world.fx.burst(blade(), { count: 4, color: FIRE, speed: 0.6, up: 1.8, life: 0.4, size: 0.24 });
    });
    [[S + 3.6 + wait, -0.9, 'iai_slash', 0.4], [S + 4.0 + wait, 2.2, 'slash_finisher', -0.7]].forEach(([t, a, anim, roll]) => {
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
    const pai = young(arthur); // a Magnum .44 que era do Brúlio
    when(S + 4.6 + wait, () => {
      tools.enter(arthur, 0.7, pai ? 4.9 : 6.2);
      if (pai) prop(arthur, 'magnum', true);
      arthur.play(pai ? 'point' : 'shoot_sniper', 0.8);
      say(arthur, pai ? 'Meu velho não errava. Eu também não.' : 'Tá na mira.', 0);
      cut(overShoulder(arthur, opp, { dur: 0.8, back: 1.8, side: 0.6, height: 1.6, fov: 38 }));
    });
    when(S + 5.05 + wait, () => {
      const c = pai ? AMBER : 0x3aff6a;
      bullet(arthur, opp.chestPos(), c, 0.07);
      world.audio.play('sniper', { volume: 0.75 });
      world.fx.flash(opp.chestPos(), { color: c, size: 1.6, life: 0.18 });
      hit(arthur, { sound: 'impact', color: c });
    });
  }
  // 6. a equipe inteira lado a lado, andando; o THIAGO sai do meio e fecha com a espada
  const lead = thiago || cristopher || liz || here.map((id) => cast[id])[0];
  const F = S + 6.75 + wait;
  when(S + 5.4 + wait, () => {
    const line = here.map((id) => cast[id]).filter((a) => a !== lead);
    line.forEach((a, i) => {
      const k = i - (line.length - 1) / 2;
      const at = tools.around(a, k * 0.2 + (k < 0 ? -0.1 : 0.1), 4.6);
      a.show(END, at);
      a.pos.set(at.x, 0, at.z);
      a.face(opp);
      a.play('walk', 1.2);
    });
    tools.enter(lead, 0, 4.0);
    lead.play('walk', 0.8);
    say(lead, 'Ninguém fica para trás. Hoje, não.', 0);
    cut(lowAngle(lead, { dur: 1.0, dist: 3.4, side: 0.1, fov: 64 })); // de frente para o grupo, que vem andando
  });
  when(S + 6.35 + wait, () => {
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

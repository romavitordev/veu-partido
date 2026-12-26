import { smooth } from '../core/util.js';
import { palco, reta, V } from './cenaEquipe.js';
import { notas } from './nandoPowers.js';
import { redeAberta } from './transtornadosPowers.js';
import { cercaDeArame } from '../models/transtornadosProps.js';
import { spikedLantern } from '../models/weapons.js';

// NINGUÉM SAI — o Especial em Equipe dos TRANSTORNADOS. Do cânone: o Giovanni conduz o jogo do Hexatombe; a base deles era cercada de
// barricadas e arame farpado; o Mosto barra quem passa pela porta; o Nando aposta em tudo e atira pelas costas; a Cleo é da polícia e foi
// jogada ali à força; o Tarrafa tem a rede; o Cristino não se mistura, espalha lampiões e detona todos com um tiro.
// PROPOSTA (a cena e as falas): uma cerca de arame dourado sobe em volta do alvo e ele TENTA FUGIR. Cada lado tem alguém: a porta (Mosto),
// a aposta (Nando), a lei (Cleo) e, quando ele pula por cima, a rede (Tarrafa). Enquanto isso, no fundo de cada plano, o Cristino pendura
// um lampião por vez no arame. No fim o Giovanni fecha a mão, o arame encolhe trazendo os lampiões e o Cristino atira.
const RAIO = 2.9; // da cerca aberta
const FECHADO = 0.27; // a fração do raio com o arame fechado no corpo
const ORO = 0xe0ac48;
const FOGO = 0xff7a2a;
const CORDA = 0xcdbb94;
export const ORDEM = ['giovanni', 'mosto', 'nando', 'cleo', 'tarrafa', 'cristino'];
// o lado de cada um em volta da cerca (0 = de onde a equipe veio) e a que distância do arame
const LADO = { giovanni: [0, 0.75], mosto: [2.15, -0.5], nando: [-0.88, 0.75], cleo: [1.0, -0.5], tarrafa: [-2.25, 0.8] };

export function equipeTranstornados(ctx, helpers) {
  const { tl, S, opp, world } = ctx;
  const F = S + 7.35;
  const { tools, cast, here, say, prop, no, bate, bateResto, C, y0, volta, plano, poe, boca, papel, poeNaCena, tira, explode, poeira, bala, vai } = palco(ctx, helpers, { ids: ORDEM, F, raio: RAIO + 0.7 });
  const { giovanni, mosto, nando, cleo, tarrafa, cristino } = cast;

  // ---- o que existe só na cena
  let cerca = null, sobe = 0, aperto = 1, apertando = false, rede = null, corda = null;
  const lampioes = []; // { obj, ang }
  const naCerca = (a) => volta(a, RAIO * aperto, 1.42);
  const pendura = (a) => {
    const obj = poeNaCena(spikedLantern());
    obj.scale.setScalar(1.9);
    obj.position.copy(naCerca(a));
    lampioes.push({ obj, ang: a });
    world.audio.play('chainPull', { volume: 0.35, pitch: 1.8 });
  };
  tl.each((_t, dt) => {
    if (cerca) {
      sobe = Math.min(1, sobe + dt / 0.5);
      cerca.position.y = C.y - 1.95 * (1 - smooth(sobe));
      if (apertando) aperto = Math.max(FECHADO, aperto - dt / 0.34);
      cerca.scale.set(aperto, 1, aperto);
    }
    lampioes.forEach((L, i) => { L.obj.position.copy(naCerca(L.ang)); L.obj.rotation.z = Math.sin(world.time * 3 + i * 2) * 0.12; });
    if (rede) rede.position.set(opp.pos.x, opp.pos.y + 1.95, opp.pos.z);
  });

  // 1. a cerca sobe com os seis em volta; o dono da casa avisa
  no(S, () => {
    opp.pos.copy(C);
    opp.yaw = y0;
    opp.anim.play('turn_look', { restart: true, blend: 0.05 });
    cerca = poeNaCena(cercaDeArame(RAIO));
    cerca.position.set(C.x, C.y - 1.95, C.z);
    cerca.rotation.y = y0 + 0.337; // o giro em que nenhuma estaca tapa um rosto nos planos abaixo
    for (const id of here) {
      if (id === 'cristino') continue;
      tools.enter(cast[id], LADO[id][0], RAIO + LADO[id][1]);
      poe(cast[id], LADO[id][0], RAIO + LADO[id][1]);
      if (id !== 'giovanni') cast[id].play('idle');
    }
    if (cristino) {
      tools.enter(cristino, 1.75, RAIO + 0.55);
      prop(cristino, 'peixeira', false);
      prop(cristino, 'lanternHip', false);
      prop(cristino, 'lantern', true);
      poe(cristino, 1.75, RAIO + 0.55);
      cristino.play('idle');
    }
    if (giovanni) giovanni.play('cast_up', 0.9);
    world.audio.play('chainThrow', { volume: 0.9, pitch: 0.7 });
    for (let i = 0; i < 10; i++) world.fx.burst(volta(i * 0.628, RAIO, 0.1), { count: 5, color: 0x8a7a66, kind: 'smoke', speed: 1.4, up: 0.7, life: 0.6, size: 0.6, grow: 1 });
    say(giovanni || cast[here[0]], 'As portas já fecharam. Pode correr.', 0);
    plano(1.2, 42, (k) => volta(-0.6 + k * 0.05, 7.4 - k * 0.5, 3.0), volta(0, 0, 0.85));
  });
  no(S + 0.42, () => world.audio.play('chainPull', { volume: 0.9, pitch: 0.8 }));

  // o Cristino dá a volta por fora e deixa um lampião em cada parada (aparece no fundo dos planos dos outros)
  // [instante, ângulo, ele aparece ali?]; o último é o do plano só dele
  const PARADAS = [[0.5, 1.75, true], [1.45, 2.85, true], [3.3, -2.75, true], [5.2, -1.6], [5.2, -0.5], [5.2, 0.55, true]];
  if (cristino) PARADAS.forEach(([t, a, ali]) => no(S + t, () => { pendura(a); if (!ali) return; poe(cristino, a, RAIO + 0.55, { pos: C }); cristino.play('point', 0.5); }));
  else no(S + 5.1, () => PARADAS.forEach(([, a]) => pendura(a)));

  // 2. a porta: ele corre para um lado e o Mosto está nele
  no(S + 1.2, () => {
    vai(opp, volta(LADO.mosto[0], RAIO - 1.45), 0.52, { k: reta });
    opp.anim.play('run', { restart: true, blend: 0.05 });
    if (mosto) { poe(mosto, LADO.mosto[0], RAIO - 0.5); say(mosto, 'Não.', 1); }
    plano(0.85, 38, (k) => volta(LADO.mosto[0] + Math.PI - 0.6, 2.7 - k * 0.5, 1.5), volta(LADO.mosto[0], RAIO - 0.7, 1.35));
  });
  if (mosto) no(S + 1.56, () => mosto.play('headbutt', 0.46));
  no(S + 1.74, () => {
    if (mosto) bate(mosto, { sound: 'heavyPunch', color: 0x8a2a20, pose: 'stagger' });
    world.audio.play('land', { volume: 0.7, pitch: 0.7 });
    vai(opp, C, 0.34, { vira: false });
    opp.yaw = y0 + LADO.mosto[0];
  });

  // 3. a aposta: do outro lado, por cima do arame, o Nando atira nas costas dele
  no(S + 2.1, () => {
    if (!nando) return;
    nando.face(opp);
    nando.play('nando_chama', 0.62);
    say(nando, 'Dez mil que não escapa.', 0);
    const de = LADO.nando[0], r = RAIO + LADO.nando[1];
    plano(0.62, 32, (k) => volta(de - 0.5, r - 2.75 + k * 0.2, 1.62), volta(de, r, 1.5));
  });
  no(S + 2.72, () => {
    if (!nando) return;
    prop(nando, 'pistol', true);
    nando.play('point', 0.7);
    plano(0.75, 34, (k) => volta(LADO.nando[0] + 0.1, RAIO + 2.9 - k * 0.2, 1.8), volta(0, 0, 1.0)); // do lado da arma
  });
  no(S + 2.9, () => {
    if (!nando) return;
    bala(boca(nando), opp.chestPos());
    world.audio.play('sniper', { volume: 0.7, pitch: 1.2 });
    bate(nando, { sound: 'impact', color: 0xc02028, pose: 'forced_kneel' });
    notas(papel, nando.chest().add(V(0, 0.4, 0)), { count: 20, life: 1.6 });
  });

  // 4. a lei: a Cleo entra de pé de cabra e manda ele para o outro lado
  no(S + 3.35, () => {
    if (!cleo) return;
    poe(cleo, LADO.cleo[0], 2.0);
    vai(cleo, volta(LADO.cleo[0], 1.15), 0.22);
    cleo.face(opp);
    cleo.play('hammer_up', 0.5);
    say(cleo, 'Polícia. Ninguém sai da cena.', 1);
    world.audio.play('swing', { volume: 0.7 });
    plano(0.85, 36, (k) => volta(LADO.cleo[0] - 1.42, 4.3 - k * 0.2, 1.4), () => opp.pos.clone().lerp(cleo.pos, 0.5).setY(C.y + 1.05));
  });
  no(S + 3.6, () => {
    if (cleo) bate(cleo, { sound: 'heavyPunch', color: 0x5a6a2a, pose: 'stagger' });
    vai(opp, volta(LADO.tarrafa[0], 1.15), 0.4, { vira: false });
  });

  // 5. ele pula por cima do arame; a rede fecha no ar e o Tarrafa puxa de volta
  no(S + 4.12, () => {
    vai(opp, volta(LADO.tarrafa[0], RAIO + 0.2), 0.78, { alto: 1.75, k: reta });
    opp.anim.play('launched', { restart: true, blend: 0.06 });
    world.audio.play('dash', { volume: 0.8 });
    if (tarrafa) {
      poe(tarrafa, LADO.tarrafa[0] - 0.45, RAIO + 1.0);
      prop(tarrafa, 'knife', false);
      tarrafa.play('throw_l', 0.5);
      say(tarrafa, 'Olha o peixe pulando.', 0);
    }
    if (cristino) poe(cristino, 2.75, RAIO + 0.55, { pos: C }); // já está do outro lado
    plano(1.15, 46, (k) => volta(LADO.tarrafa[0] + 0.95 - k * 0.1, RAIO + 2.7, 1.0), () => (tarrafa ? opp.pos.clone().lerp(tarrafa.pos, 0.4) : opp.pos.clone()).setY(C.y + 1.1 + (opp.pos.y - C.y) * 0.85));
  });
  no(S + 4.4, () => {
    if (!tarrafa) return;
    rede = poeNaCena(redeAberta(1.1));
    rede.rotation.x = -Math.PI / 2; // a boca para baixo, em cima dele
    rede.scale.z = 4.6;
    const mao = () => (tarrafa.rig.sockets?.handL ? tarrafa.rig.sockets.handL.getWorldPosition(V()) : tarrafa.chest());
    corda = world.fx.chain(mao, () => opp.pos.clone().add(V(0, 1.9, 0)), { rope: true, thick: 0.014, color: CORDA, links: 16, sag: 0.05 });
    world.audio.play('whip', { volume: 0.8, pitch: 0.8 });
    world.hitstop(0.07);
  });
  no(S + 4.5, () => {
    if (tarrafa) { tarrafa.face(opp); tarrafa.play('chain_pull', 0.42); }
    vai(opp, C, 0.32, { vira: false, k: (q) => q * q });
  });
  no(S + 4.82, () => {
    if (tarrafa) bate(tarrafa, { sound: 'heavyPunch', color: CORDA, pose: 'downed' });
    poeira(C, 1.5);
    world.cameraRig.shake(0.4, 0.25);
    if (corda) { corda.stop(); corda = null; }
  });

  // 6. o Cristino pendura o último, com todo mundo fazendo barulho em volta
  no(S + 5.2, () => {
    if (!cristino) return;
    const a = PARADAS.at(-1)[1];
    prop(cristino, 'lantern', false); // era o último
    say(cristino, 'Eu odeio gente barulhenta.', 1);
    plano(0.95, 32, (k) => volta(a + 0.6, RAIO - 1.75 + k * 0.1, 1.6), volta(a, RAIO + 0.4, 1.5));
  });
  // 7. todos para fora; o Giovanni fecha a mão e o arame encolhe com os lampiões
  no(S + 6.1, () => {
    for (const id of here) if (id !== 'cristino' && id !== 'giovanni') { poe(cast[id], LADO[id][0], RAIO + 0.9); cast[id].play('idle'); }
    if (cristino) poe(cristino, 0.62, RAIO + 1.3);
    if (giovanni) {
      poe(giovanni, 0, RAIO + 0.75);
      giovanni.play('grab', 0.9);
      say(giovanni, 'Canta, passarinho.', 0);
      plano(0.34, 32, (k) => volta(0.55, RAIO - 1.95 + k * 0.1, 1.55), volta(0, RAIO + 0.7, 1.62));
    }
    if (rede) { tira(rede); rede = null; }
    opp.anim.play('getup', { restart: true, duration: 0.5, blend: 0.08 });
    opp.yaw = y0;
  });
  no(S + 6.38, () => {
    apertando = true;
    plano(0.9, 38, (k) => volta(-0.42 + k * 0.2, 7.0 - k * 0.6, 2.7), volta(0, 0, 0.95));
    cerca.userData.estacas.visible = false;
    for (let i = 0; i < 8; i++) world.fx.burst(volta(i * 0.785, RAIO, 0.15), { count: 4, color: 0x8a7a66, kind: 'smoke', speed: 1, up: 0.5, life: 0.5, size: 0.5, grow: 1 });
    world.audio.play('chainPull', { volume: 1, pitch: 0.6 });
    if (cristino) {
      prop(cristino, 'gunBack', false);
      prop(cristino, 'socadeira', true);
      cristino.play('shoot_rifle', 1.4);
    }
  });
  no(S + 6.7, () => { bate(giovanni || cast[here[0]], { sound: 'bladeHit', color: 0x8a5a18, pose: 'forced_kneel' }); });
  // 8. o tiro, e o fogo pula de um para o outro
  no(S + 6.92, () => {
    const alvo = lampioes[0] ? lampioes[0].obj.position.clone() : opp.chestPos();
    if (cristino) {
      bala(boca(cristino), alvo);
      plano(1.3, 40, (k) => volta(0.36, RAIO + 3.4 + k * 0.7, 2.1), volta(0, 0, 1.15));
    }
    world.audio.play('shotgun', { volume: 1 });
  });
  for (let i = 0; i < PARADAS.length - 1; i++) no(S + 7.0 + i * 0.06, () => {
    const L = lampioes[i];
    if (!L) return;
    L.obj.visible = false;
    explode(L.obj.position.clone(), 0.55);
    world.audio.play('explosion', { volume: 0.5, pitch: 1 + i * 0.07 });
  });
  no(F - 0.02, () => {
    if (cerca) cerca.visible = false;
    for (const L of lampioes) L.obj.visible = false;
    explode(volta(0, 0, 0.9), 1.9);
    world.fx.burst(volta(0, 0, 1.1), { count: 40, color: ORO, speed: 8, up: 2, life: 0.6, size: 0.1, gravity: 9 }); // o arame em pedaços
    world.audio.play('explosion', { volume: 1.2, pitch: 0.85 });
    bate(cristino || cast[here[0]], { sound: 'heavyPunch', color: FOGO, pose: 'launched' });
    bateResto(giovanni || cast[here[0]], { color: FOGO, pose: 'launched' });
    world.cameraRig.shake(0.8, 0.45);
  });
  ctx.aoFim(() => corda && corda.stop());
  return F;
}

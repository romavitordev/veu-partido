import * as THREE from 'three';
import { palco, reta, V } from './cenaEquipe.js';
import { localRandom } from '../core/localRandom.js';
import { lancaKelvin } from '../models/florestaProps.js';
import { kenanCharge } from '../models/kenanProps.js';
import { molotov } from '../models/weapons.js';

// O DE SEMPRE — o Especial em Equipe da EQUIPE KELVIN. Do cânone: os três são amigos, têm a mesma tatuagem no braço direito e são tidos como
// a equipe mais eficiente do país; o Miguel fala e segura no braço, a Mariana é a da lança e o Kenan é o dos explosivos.
// PROPOSTA (a cena e as falas): três armas viram UMA SÓ, a lança-bomba. Os punhos se juntam; o Kenan prende a carga na lança da Mariana; o
// Miguel agarra o alvo enquanto o molotov do Kenan fecha a saída com fogo; ela sobe no ombro do Miguel, salta e crava a lança com a carga; e
// os três ficam de costas para o alvo, posando, até o Kenan apertar o botão.
const FOGO = 0xff7a2a;
const LED = 0xff3a1c;
const AZUL = 0x5a8cff; // a cor da Mariana
export const ORDEM = ['miguel', 'mariana', 'kenan_thomas'];
const ALVO_Z = -1.5; // onde o alvo é jogado e fica preso (o centro da cena é onde ele estava)
const HASTE = 1.85; // da mão até o alvo: a ponta entra e a carga fica para fora do peito
const FOGO_R = 1.7; // a cortina de fogo atrás dele
const FOGO_LADO = 1.15; // metade da abertura da cortina, em radianos

export function equipeKelvin(ctx, helpers) {
  const { tl, S, opp, world } = ctx;
  const F = S + 6.4;
  const { tools, cast, here, say, prop, no, bate, bateResto, C, y0, alto, em, plano, fica, vivos, poeNaCena, tira, explode, poeira, vai } = palco(ctx, helpers, { ids: ORDEM, F, raio: 3.4 });
  const { miguel, mariana, kenan_thomas: kenan } = cast;
  const lider = cast[here[0]];
  const PONTA = V(0, -1, 0); // a lança aponta para o −Y do modelo

  // ---- a lança-bomba e o fogo
  let presa = null, carga = null, bipe = 0.5, prox = 0;
  const ponta = () => (carga ? carga.getWorldPosition(V()) : opp.chestPos());
  const voa = (obj, de, para, dur, { arco = 0, gira = 0, fim }) => {
    let t = 0;
    const dir = para.clone().sub(de).normalize();
    poeNaCena(obj);
    vivos.push({
      step(dt) {
        t += dt;
        const q = Math.min(1, t / dur);
        obj.position.lerpVectors(de, para, q);
        obj.position.y += Math.sin(Math.PI * q) * arco;
        if (gira) obj.rotation.x = q * gira; else obj.quaternion.setFromUnitVectors(PONTA, dir);
        if (q >= 1) fim();
        return q >= 1;
      },
      stop() {},
    });
  };
  // labaredas em mistura NORMAL (no chão claro o brilho aditivo vira um clarão branco)
  const cortina = () => {
    const c = em(0, ALVO_Z);
    let acc = 0, t = 0;
    vivos.push({
      step(dt) {
        t += dt;
        acc += dt * 130;
        for (; acc >= 1; acc--) { // só visual
          const a = y0 + Math.PI + (localRandom() * 2 - 1) * FOGO_LADO * Math.min(1, t / 0.35);
          const alto = localRandom();
          const p = V(c.x + Math.sin(a) * FOGO_R, c.y + 0.25 + alto * 1.15, c.z + Math.cos(a) * FOGO_R);
          world.fx.flash(p, { tex: 'fire', color: alto < 0.4 ? 0xff9a30 : 0xe8541c, size: 1.4 - alto * 0.6, life: 0.4, grow: 0.5, blending: THREE.NormalBlending });
          if (localRandom() < 0.08) world.fx.burst(p.setY(c.y + 1.5), { count: 1, color: 0x2a2220, kind: 'smoke', speed: 0.3, up: 1.5, life: 0.8, size: 0.8, grow: 1 });
        }
        return false;
      },
      stop() {},
    });
  };
  tl.each((t, dt) => {
    if (!carga) return;
    prox -= dt;
    const led = carga.userData.led;
    if (led) led.scale.setScalar(prox > bipe * 0.5 ? 2.6 : 1);
    if (presa && prox <= 0) { // o bipe acelera depois que a lança crava
      prox = bipe;
      bipe = Math.max(0.09, bipe * 0.82);
      world.audio.play('tick', { volume: 0.8, pitch: 1.7 });
    } else if (prox <= 0) prox = bipe;
  });

  // 1. "o de sempre": os três punhos, cada corpo acompanhando a própria mão até o centro
  let punhos = false;
  const mao = V();
  tl.each(() => {
    if (!punhos) return;
    for (const id of here) {
      const a = cast[id], h = a.rig.sockets && a.rig.sockets.handR;
      if (!h) continue;
      h.getWorldPosition(mao);
      const alvo = em(0, 4.4), d = V(a.pos.x - alvo.x, 0, a.pos.z - alvo.z).setLength(0.1);
      a.pos.x += alvo.x + d.x - mao.x;
      a.pos.z += alvo.z + d.z - mao.z;
    }
  });
  no(S, () => {
    opp.pos.copy(C);
    opp.yaw = y0;
    opp.anim.play('stagger', { restart: true, blend: 0.05 });
    for (const id of here) tools.enter(cast[id], 0, 4);
    const meio = em(0, 4.4);
    fica(miguel, 0, 5.15, meio);
    fica(mariana, 0.66, 4.02, meio);
    fica(kenan, -0.66, 4.02, meio);
    prop(mariana, 'spear', false);
    prop(mariana, 'spearBack', true);
    for (const id of here) cast[id].play('point', 1.6);
    say(miguel, 'Plano?', 0);
    punhos = true;
    plano(1.15, 36, (k) => em(0.3 - k * 0.15, 7.5 - k * 0.3, 1.9), em(0, 4.3, 1.42)); // pelo vão entre o Miguel e a Mariana
  });
  no(S + 0.3, () => world.audio.play('fistClang', { volume: 0.6, pitch: 0.8 }));
  no(S + 0.48, () => say(kenan, 'Explodir.', 1));
  no(S + 0.9, () => say(mariana, 'O de sempre, então.', 0));

  // 2. a carga do Kenan vai na lança da Mariana
  no(S + 1.15, () => {
    punhos = false;
    prop(mariana, 'spearBack', false);
    prop(mariana, 'spear', true);
    fica(mariana, 0.35, 4.1);
    if (mariana) mariana.play('idle_spear');
    fica(kenan, -0.95, 2.85, em(0.2, 2.95));
    if (kenan) kenan.play('grab', 0.6);
    const lanca = mariana && mariana.rig.props.spear;
    if (lanca) {
      carga = poeNaCena(kenanCharge());
      carga.scale.setScalar(0.95);
      carga.position.y = -1.3;
      lanca.add(carga);
    }
    world.audio.play('grenadePin', { volume: 0.9, pitch: 1.3 });
    fica(miguel, 0.9, 5.4);
    plano(0.7, 34, (k) => em(2.3 - k * 0.2, 1.3, 1.5), () => ponta().lerp(em(0, 3.4, 1.35), 0.4));
  });

  // 3. o Miguel chega na conversa, agarra e ergue
  no(S + 1.85, () => {
    if (!miguel) return;
    fica(miguel, 0.1, 3.2);
    vai(miguel, em(0, 0.95), 0.36, { k: reta });
    miguel.play('dash', 0.36);
    say(miguel, 'Vem cá, vem!', 1);
    world.audio.play('dash', { volume: 0.7 });
    plano(0.7, 38, (k) => em(4.4 - k * 0.3, 1.5, 1.3), em(0, 0.7, 1.05));
  });
  no(S + 2.21, () => {
    if (!miguel) return;
    miguel.play('head_hold', 1.4);
    opp.anim.play('fear', { restart: true, blend: 0.05 });
    vai(opp, em(0, 0.1), 0.3, { vira: false, y: 0.42 });
    world.audio.play('impact', { volume: 0.7, pitch: 0.7 });
    world.cameraRig.shake(0.2, 0.15);
  });
  //    o Kenan fecha a saída
  no(S + 2.55, () => {
    if (!kenan) return;
    fica(kenan, -2.3, 2.7, em(0, ALVO_Z - FOGO_R));
    fica(mariana, 1.4, 5.4);
    prop(kenan, 'molotov', true);
    kenan.play('throw_r', 0.5);
    say(kenan, 'Por ali, não.', 0);
    plano(0.85, 40, (k) => em(-2.1, 5.9 + k * 0.2, 1.9), em(-0.35, -0.5, 0.95));
  });
  no(S + 2.78, () => {
    if (!kenan) return;
    prop(kenan, 'molotov', false);
    const g = molotov();
    voa(g, kenan.chest().add(V(0, 0.5, 0)), em(0, ALVO_Z - FOGO_R, 0.1), 0.34, { arco: 1.2, gira: 9, fim() {
      tira(g);
      world.audio.play('explosion', { volume: 0.45, pitch: 1.5 });
      world.fx.burst(em(0, ALVO_Z - FOGO_R, 0.2), { count: 26, color: FOGO, speed: 3.4, up: 2.2, life: 0.5, size: 0.4 });
    } });
  });
  no(S + 3.1, cortina); // atrás de onde ele vai cair
  no(S + 3.3, () => {
    if (!miguel) return;
    miguel.play('throw_grab', 0.5);
    world.audio.play('swing', { volume: 0.8, pitch: 0.7 });
    plano(0.7, 46, (k) => em(4.6 - k * 0.2, 0.6, 1.2), em(0, -0.7, 1.25));
  });
  no(S + 3.42, () => { vai(opp, em(0, ALVO_Z), 0.3, { alto: 0.5, vira: false, k: reta }); opp.anim.play('launched', { restart: true, blend: 0.05 }); });
  no(S + 3.72, () => {
    if (miguel) bate(miguel, { sound: 'heavyPunch', color: 0xc8a050, pose: 'downed' });
    poeira(em(0, ALVO_Z), 1.3);
    world.cameraRig.shake(0.4, 0.2);
  });

  // 4. ela sobe no ombro dele, salta e crava a lança
  no(S + 4.0, () => {
    fica(miguel, 0, 1.55, em(0, 6));
    if (miguel) { miguel.play('forced_kneel', 0.3); say(miguel, 'Sobe!', 1); }
    fica(mariana, 0, 4.2);
    fica(kenan, -1.4, 5.8);
    if (mariana) { vai(mariana, em(0, 2.0), 0.3, { k: reta, y: 0.75 }); mariana.play('run'); }
    opp.anim.play('getup', { restart: true, duration: 0.45, blend: 0.08 });
    opp.yaw = y0;
    plano(1.02, 44, (k) => em(5.6 - k * 0.3, 1.9, 0.8), () => (mariana ? mariana.pos.clone().lerp(opp.pos, 0.35) : opp.pos.clone()).setY(C.y + 1.15 + (mariana ? (mariana.pos.y - C.y) * 0.6 : 0)));
  });
  no(S + 4.3, () => {
    if (!mariana) return;
    vai(mariana, em(0, 0.75), 0.8, { alto: 1.75, k: reta });
    mariana.play('spear_throw_hold', 0.4);
    world.audio.play('jump', { volume: 0.8 });
  });
  no(S + 4.68, () => {
    if (!mariana) return;
    mariana.play('spear_throw_release', 0.4);
    world.audio.play('knifeThrow', { volume: 1, pitch: 0.7 });
    const de = mariana.chest().add(V(0, 0.4, 0));
    prop(mariana, 'spear', false);
    presa = lancaKelvin();
    if (carga) presa.add(carga);
    const peito = opp.pos.clone().add(V(0, 0.9, 0));
    const ate = peito.clone().addScaledVector(peito.clone().sub(de).normalize(), -HASTE); // a ponta entra e a carga para no peito dele
    voa(presa, de, ate, 0.13, { fim() {
      bate(mariana, { sound: 'bladeHit', color: AZUL, pose: 'forced_kneel' });
      world.audio.play('impact', { volume: 0.8, pitch: 0.6 });
      world.fx.burst(em(0, ALVO_Z, 0.1), { count: 12, color: 0x8a7a66, kind: 'smoke', speed: 1.6, up: 0.6, life: 0.6, size: 0.6, grow: 1 });
      const peitoral = opp.rig.sockets && opp.rig.sockets.chest;
      if (peitoral) peitoral.attach(presa); // a lança acompanha o corpo que cai de joelhos
      prox = 0;
      plano(0.55, 36, (k) => em((2.6 - k * 0.2) * alto, ALVO_Z + 2.6 * alto, 1.5), () => opp.pos.clone().add(V(0, 0.95 * alto, 0)));
    } });
  });

  // 5. de costas para ele, os três posam
  no(S + 5.3, () => {
    const frente = em(0, 12);
    fica(miguel, 0.85, 3.5, frente);
    fica(kenan, -0.72, 3.6, frente);
    fica(mariana, -1.7, 3.4, frente);
    if (miguel) { miguel.play('mig_flex', 1.2); say(miguel, 'Fala alguma coisa bonita, Kenan.', 1); }
    prop(kenan, 'detonator', true);
    if (kenan) kenan.play('idle');
    const det = kenan && kenan.rig.props && kenan.rig.props.detonator;
    if (det) { const x = det.rotation.x; det.rotation.x = 1.45; ctx.aoFim(() => { det.rotation.x = x; }); } // em pé no punho, com o botão para cima
    if (mariana) mariana.play('mar_ouvidos', 0.45); // ela já sabe o que vem
    plano(1.4, 38, (k) => em(0.05, 7.6 - k * 0.5, 1.55), em(-0.15, 2.5, 1.2));
  });
  no(S + 5.95, () => {
    if (!kenan) return;
    kenan.play('arn_emit', 0.45); // a mão esquerda com o detonador, para a frente
    say(kenan, 'Bum.', 0);
    plano(0.32, 34, (k) => em(-0.1, 6.05 - k * 0.1, 1.6), em(-0.62, 3.6, 1.55));
  });
  no(S + 6.18, () => world.audio.play('button', { volume: 1 }));
  no(S + 6.3, () => plano(1.1, 38, (k) => em(0.05, 7.1 + k * 0.4, 1.55), em(-0.15, 2.5, 1.2)));
  no(F - 0.02, () => {
    if (presa) presa.visible = false;
    explode(opp.pos.clone().add(V(0, 0.8, 0)), 1.8);
    world.audio.play('explosion', { volume: 1.2, pitch: 0.8 });
    bate(kenan || lider, { sound: 'heavyPunch', color: FOGO, pose: 'launched' });
    bateResto(lider, { color: FOGO, pose: 'launched' });
    world.cameraRig.shake(0.9, 0.5);
  });
  return F;
}

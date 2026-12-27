import * as THREE from 'three';
import { fleshCut, rawFlesh } from './specials/ritual.js';
import { forwardFromYaw } from '../core/util.js';
import { faceClose, twoShot } from '../camera/shots.js';
import { inkSplash } from '../fx/inkFx.js';

// CENAS DE AGARRÃO (Defesa + ○): cada personagem agarra do seu jeito e fecha com um golpe dos SEUS poderes.
// Passada a janela de escape (Fighter.tryGrab), a cena roda: dois golpes (`beats`, com as animações do próprio kit) e
// o FINALIZADOR (`fin`), que arremessa. O dano total continua o do agarrão (70: 20% + 20% + 60%); o efeito extra do
// finalizador é pequeno (sangramento curto, um pouco de sanidade, lentidão) — o agarrão não pode virar ritual.
//
//   beats: [{ t, anim, dur, fx: { kind: 'slash'|'punch'|'stab'|'claw'|'smash'|'cross', ... }, sound }]
//   fin:   { t, anim, dur, fx: nome em FINISHERS, sound, bleed, drain, heal, slow }

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const ground = (f) => v(f.pos.x, 0.06, f.pos.z);

// efeitos visuais dos finalizadores (rodam DURANTE a cena; o mundo está parado, só os efeitos andam)
export const FINISHERS = {
  // Kaiser — Acácia (Dissipar Espíritos): explosão de energia roxa com raios em volta do alvo
  acacia(w, a, b, col) {
    const c = b.chestPos();
    w.fx.play('FX_EXPLOSION', c, { color: col, scale: 0.9 });
    for (let i = 0; i < 6; i++) { const ang = (i / 6) * Math.PI * 2; w.fx.lightning(c, c.clone().add(v(Math.sin(ang) * 1.6, (i % 2) * 0.8 - 0.3, Math.cos(ang) * 1.6)), { color: col, life: 0.25 }); }
    w.fx.burst(c, { count: 20, color: 0xb8b4c0, kind: 'smoke', speed: 2, life: 0.8, size: 0.6, grow: 1 });
  },
  // Arthur — Arma de Sangue: a garra de sangue nasce do ombro que ele perdeu e rasga
  bloodClaw(w, a, b, col) {
    w.fx.slash(b.chestPos(), a.yaw, { color: col, radius: 1.9, roll: 1.1, life: 0.4, width: 0.6 });
    w.fx.slash(b.chestPos(), a.yaw, { color: 0x7a0010, radius: 1.6, roll: 0.7, life: 0.35, width: 0.45 });
    w.fx.play('FX_BLOOD', b.chestPos(), { color: 0x9a0010 });
    w.fx.burst(b.chestPos(), { count: 26, color: 0x9a0010, speed: 4, life: 0.5, size: 0.14, gravity: 8 });
  },
  // Joui — sombras: o alvo afunda numa poça de sombra e a espada corta em X
  shadow(w, a, b, col) {
    w.fx.shadowDisc(ground(b), { radius: 1.6, life: 0.9 });
    w.fx.burst(b.chestPos(), { count: 30, color: 0x0a0810, kind: 'smoke', speed: 2.5, up: 1, life: 0.9, size: 0.7, grow: 1 });
    w.fx.slash(b.chestPos(), a.yaw, { color: col, radius: 1.8, roll: 0.8, life: 0.35, width: 0.5 });
    w.fx.slash(b.chestPos(), a.yaw, { color: col, radius: 1.8, roll: -0.8, flip: true, life: 0.35, width: 0.5 });
  },
  // Aghata / Xande — Descarnar: a carne se abre em sangue (sigilo de Sangue + jorro)
  descarnar(w, a, b, col) {
    w.fx.ring(b.chestPos(), { color: col, radius: 0.9, life: 0.5, vertical: true, yaw: a.yaw });
    w.fx.play('FX_BLOOD', b.chestPos(), { color: 0x9a0010 });
    w.fx.burst(b.chestPos(), { count: 40, color: 0x9a0010, speed: 5, up: 1.5, life: 0.6, size: 0.16, gravity: 9 });
    for (const j of ['sp', 'sL', 'sR']) if (b.rig.joints[j]) fleshCut(w, b.rig.joints[j], { life: 2 });
    rawFlesh(w, b, { base: 0.35, time: 1 });
  },
  // Dante — Tentáculos de Lodo: o Lodo sobe do chão em colunas e aperta o alvo
  lodo(w, a, b) {
    const g = ground(b);
    w.fx.shadowDisc(g, { radius: 1.8, life: 1.0 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const p = v(g.x + Math.sin(ang) * 0.7, 0.2, g.z + Math.cos(ang) * 0.7);
      w.fx.burst(p, { count: 8, color: 0x07060a, kind: 'smoke', speed: 0.6, up: 4, spread: 0.1, life: 0.7, size: 0.4 });
    }
    w.fx.distort(b.chestPos(), { color: 0x3a3442, radius: 2, life: 0.5 });
  },
  // Erin — Explosões: a bomba vai junto e explode no alvo
  explosion(w, a, b, col) {
    w.fx.play('FX_EXPLOSION', b.chestPos(), { color: col, scale: 1.1 });
    w.fx.burst(b.chestPos(), { count: 30, color: 0x2a2420, kind: 'smoke', speed: 3, up: 2, life: 1, size: 0.8, grow: 1.2 });
  },
  // Gal — Controle Mental + correntes: sigilo dourado na cabeça e as correntes apertam
  mind(w, a, b, col) {
    const head = () => b.rig.joints.hd.getWorldPosition(new THREE.Vector3()).add(v(0, 0.45, 0));
    const r = w.fx.runes(head, { color: col, count: 6, radius: 0.4, size: 0.22 });
    w.after(0.6, () => r.stop());
    for (const s of ['handR', 'handL']) {
      const ch = w.fx.chain(() => a.rig.sockets[s].getWorldPosition(new THREE.Vector3()), () => b.chestPos(), { links: 12, sag: 0.05 });
      w.after(0.4, () => ch.stop());
    }
    w.fx.ring(b.chestPos(), { color: col, radius: 1.2, life: 0.4 });
  },
  // Kian — Inexistir em pequeno: a escrita sobe pelo corpo do alvo e brilha
  sigils(w, a, b, col) {
    const r = w.fx.runes(() => b.chestPos(), { color: col, count: 8, radius: 0.55, size: 0.24 });
    w.after(0.7, () => r.stop());
    w.fx.flash(b.chestPos(), { color: col, size: 2.4, life: 0.2 });
    w.fx.burst(b.chestPos(), { count: 40, color: col, speed: 5, life: 0.5, size: 0.16 });
  },
  // Aguiar — Mutilador: o machado desce na nuca
  axe(w, a, b) {
    w.fx.slash(b.chestPos().add(v(0, 0.3, 0)), a.yaw, { color: 0xc01818, radius: 1.7, roll: 1.5, life: 0.35, width: 0.55 });
    w.fx.play('FX_BLOOD', b.chestPos(), { color: 0x9a0010 });
    w.fx.burst(b.chestPos().add(v(0, 0.3, 0)), { count: 34, color: 0x9a0010, speed: 4.5, up: 2, life: 0.6, size: 0.15, gravity: 9 });
  },
  // Labirinto — Rajada Caótica: raios caem em cima do alvo
  chaos(w, a, b, col) {
    const c = b.chestPos();
    for (let i = 0; i < 4; i++) w.fx.lightning(c.clone().add(v((i - 1.5) * 0.4, 6, (i % 2) * 0.4)), c, { color: col, life: 0.3 });
    w.fx.ring(ground(b), { color: col, radius: 1.6, life: 0.5 });
    w.fx.distort(c, { color: col, radius: 2, life: 0.4 });
  },
  // Anfitrião — VISÃO TRAUMÁTICA: a máscara colada no rosto do alvo, a tela escurece e a mente quebra (sem sangue):
  // dano de sanidade, desorientação (controles invertidos) e um instante atordoado
  trauma(w, a, b, col) {
    const c = b.chestPos();
    w.screenFlash && w.screenFlash('#000000', 0.55);
    w.fx.distort(c, { color: col, radius: 2.6, life: 0.6 });
    w.fx.distort(a.chestPos(), { color: 0x5aa0ff, radius: 1.6, life: 0.5 });
    for (let i = 0; i < 3; i++) w.fx.ring(c, { color: [0xb04aff, 0xff6ad0, 0x5aa0ff][i], radius: 1.2 + i * 0.5, life: 0.5, vertical: true, yaw: a.yaw });
    w.audio.play('fearGaze', { volume: 1, pitch: 0.7 });
  },
  // Lírio / Balu — pancada no chão: levanta e enterra o alvo com o martelo / o machado
  slam(w, a, b, col) {
    w.fx.play('FX_GROUND_SMASH', ground(b), { color: col, scale: 1.2 });
    w.fx.play('FX_DUST', ground(b), { scale: 1.4 });
  },
  // Ferreiro — Espada Consumidora: a lâmina consome, o Lodo espirala
  consume(w, a, b, col) {
    w.fx.slash(b.chestPos(), a.yaw, { color: 0x2a2632, radius: 2.1, roll: 1.4, life: 0.45, width: 0.7 });
    for (let i = 0; i < 3; i++) w.fx.ring(b.chestPos(), { color: 0x1a1620, radius: 0.5 + i * 0.5, life: 0.5, vertical: true, yaw: a.yaw });
    w.fx.burst(b.chestPos(), { count: 24, color: col, kind: 'smoke', speed: 2, life: 0.8, size: 0.5, grow: 1 });
  },
  // Juan — Faca Predadora no pescoço: o sangue sobe para a faca
  throat(w, a, b) {
    const neck = b.rig.joints.hd.getWorldPosition(new THREE.Vector3()).add(v(0, -0.15, 0));
    w.fx.tracer(neck.clone().addScaledVector(forwardFromYaw(a.yaw + Math.PI / 2), -0.6), neck.clone().addScaledVector(forwardFromYaw(a.yaw + Math.PI / 2), 0.6), { color: 0xc01828, life: 0.2, width: 0.05 });
    w.fx.play('FX_BLOOD', neck, { color: 0x9a0010 });
    w.fx.burst(neck, { count: 30, color: 0x9a0010, speed: 3.5, life: 0.6, size: 0.14, gravity: 8 });
  },
  // Kemi — tiro à queima-roupa: a pistola no peito, a espiral de Morte sai pelas costas
  pointBlank(w, a, b, col) {
    const c = b.chestPos();
    const F = forwardFromYaw(a.yaw);
    w.fx.flash(c.clone().addScaledVector(F, -0.3), { color: 0xfff0c0, size: 1.4, life: 0.1 });
    w.fx.tracer(c, c.clone().addScaledVector(F, 3), { color: col, life: 0.15, width: 0.04 });
    for (let i = 0; i < 3; i++) w.fx.ring(c.clone().addScaledVector(F, 0.6 + i * 0.5), { color: 0x1a1620, radius: 0.3 + i * 0.2, life: 0.45, vertical: true, yaw: a.yaw });
  },
  // Diabo — as garras rasgam e espinhos de sangue saem do chão
  devil(w, a, b, col) {
    w.fx.slash(b.chestPos(), a.yaw, { color: col, radius: 2, roll: 0.9, life: 0.4, width: 0.6 });
    w.fx.slash(b.chestPos(), a.yaw, { color: col, radius: 2, roll: -0.9, flip: true, life: 0.4, width: 0.6 });
    w.fx.play('FX_GROUND_SMASH', ground(b), { color: 0x9a0010, scale: 1 });
    w.fx.burst(b.chestPos(), { count: 40, color: 0x9a0010, speed: 5, life: 0.6, size: 0.16, gravity: 8 });
  },
  // Amigo Imaginário — a tinta do rosto despeja e espirra marrom por todo lado
  ink(w, a, b) {
    inkSplash(w, b.chestPos(), { size: 1.4 });
    w.fx.slash(b.chestPos(), a.yaw, { color: 0x5a2410, radius: 2, roll: 0.9, life: 0.4, width: 0.6 });
    w.fx.slash(b.chestPos(), a.yaw, { color: 0x5a2410, radius: 2, roll: -0.9, flip: true, life: 0.4, width: 0.6 });
  },
  // Fantasma — as faixas enrolam e a sniper dispara colada
  bands(w, a, b, col) {
    w.fx.burst(b.chestPos(), { count: 34, color: 0x0a0810, kind: 'smoke', speed: 2, life: 0.9, size: 0.6, grow: 1 });
    for (let i = 0; i < 4; i++) w.fx.ring(b.chestPos().add(v(0, (i - 1.5) * 0.35, 0)), { color: 0xd8ccb0, radius: 0.45, life: 0.4 });
    FINISHERS.pointBlank(w, a, b, col);
  },
  // Deus da Morte — a mão enorme esmaga o alvo no chão e o Lodo engole
  crush(w, a, b, col) {
    w.fx.play('FX_GROUND_SMASH', ground(b), { color: col, scale: 1.6 });
    FINISHERS.lodo(w, a, b, col);
  },
};

const S = (anim, dur = 0.28) => ({ anim, dur });
// t dos golpes e do finalizador em segundos desde o começo da cena
const scene = (b1, b2, fin) => ({
  beats: [{ t: 0.12, ...b1 }, { t: 0.48, ...b2 }],
  fin: { t: 0.9, dur: 0.5, ...fin },
});

export const GRAB_SCENES = {
  kaiser: scene({ ...S('jab'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('cross'), fx: { kind: 'punch' }, sound: 'punch' }, { anim: 'heavy_punch', fx: 'acacia', sound: 'explosion', drain: 15 }),
  arthur: scene({ ...S('knee'), fx: { kind: 'punch' }, sound: 'kick' }, { ...S('kick_low'), fx: { kind: 'punch' }, sound: 'kick' }, { anim: 'claw_raise_L', fx: 'bloodClaw', sound: 'bloodClaw', bleed: { dps: 4, duration: 2 } }),
  joui: scene({ ...S('slash_h'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('slash_d'), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'slash_finisher', fx: 'shadow', sound: 'slashFinal' }),
  aghata: scene({ ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('thrust'), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'knife_final', fx: 'descarnar', sound: 'descarnar', bleed: { dps: 4, duration: 2 } }),
  dante: scene({ ...S('jab'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('shove'), fx: { kind: 'punch' }, sound: 'punch' }, { anim: 'wave_punch', fx: 'lodo', sound: 'drain', slow: { mult: 0.75, time: 2 } }),
  erin: scene({ ...S('dual_r'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('dual_l'), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'dual_both', fx: 'explosion', sound: 'explosion' }),
  gal_sal: scene({ ...S('dual_r'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('dual_l'), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'chain_sweep', fx: 'mind', sound: 'chainPull', drain: 15 }),
  kian: scene({ ...S('body_blow'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('hook_l'), fx: { kind: 'punch' }, sound: 'punch' }, { anim: 'heavy_punch', fx: 'sigils', sound: 'ritual' }),
  aguiar: scene({ ...S('slash_h'), fx: { kind: 'slash' }, sound: 'axeHit' }, { ...S('kick_front'), fx: { kind: 'punch' }, sound: 'kick' }, { anim: 'slash_v', fx: 'axe', sound: 'axeHit', bleed: { dps: 5, duration: 2 } }),
  labirinto: scene({ ...S('thrust'), fx: { kind: 'stab' }, sound: 'bladeHit' }, { ...S('slash_h'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { anim: 'slash_d', fx: 'chaos', sound: 'shockwave' }),
  xande: scene({ ...S('slash_h'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('slash_h_back'), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'slash_finisher', fx: 'descarnar', sound: 'descarnar', bleed: { dps: 4, duration: 2 } }),
  // DARA: dois socos e a lanterna UV na cara antes do empurrão
  dara: scene({ ...S('body_blow'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('hook_l'), fx: { kind: 'punch' }, sound: 'punch' }, { anim: 'heavy_punch', fx: 'slam', sound: 'heavyPunch' }),
  // MORATO: cotovelada, soco no corpo e o direto pesado de agente
  morato: scene({ ...S('cross'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('body_blow'), fx: { kind: 'punch' }, sound: 'punch' }, { anim: 'heavy_punch', fx: 'slam', sound: 'heavyPunch' }),
  // CHICO: dois socos e a chave inglesa na cabeça
  chico: scene({ ...S('jab'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('body_blow'), fx: { kind: 'punch' }, sound: 'punch' }, { anim: 'heavy_punch', fx: 'slam', sound: 'heavyPunch' }),
  lirio: scene({ ...S('hammer_h', 0.34), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { ...S('hammer_diag', 0.34), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { anim: 'hammer_ground', fx: 'slam', sound: 'heavyPunch' }),
  // CARINA: dois giros do nunchaku, o chute circular e a faca no olho antes do empurrão
  carina: scene({ ...S('slash_h'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('slash_h_back'), fx: { kind: 'punch', flip: true }, sound: 'punch' }, { anim: 'spin_kick', fx: 'slam', sound: 'kick', bleed: { dps: 3, duration: 2 } }),
  // BRAN: o broquel na cara, a estocada da Justiça e o pisão do vigia
  bran: scene({ ...S('shoulder_bash', 0.32), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('spear_thrust', 0.3), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'stomp', fx: 'slam', sound: 'heavyPunch' }),
  // MAEL: o talho da machadinha, o gancho de esquerda e a machadada que derruba
  mael: scene({ ...S('slash_h', 0.3), fx: { kind: 'slash' }, sound: 'axeHit' }, { ...S('hook_l', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'slash_finisher', fx: 'slam', sound: 'slashFinal' }),
  gwayne: scene({ ...S('knee', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('thrust', 0.3), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'knife_final', fx: 'throat', sound: 'slashFinal' }),
  // ZURI: o corte curto, a joelhada e a faca no ponto que ela leu; EILEEN: o talho, o chute baixo e a colheita da foice
  zuri: scene({ ...S('slash_h', 0.3), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('knee', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'knife_final', fx: 'throat', sound: 'slashFinal' }),
  // MAEDB: a ombrada, o cabo do machado na cara e o Racha-Tora por cima
  // FERGUS: o escudo na cara, o corte curto e a estocada
  // MARBAN: o cajado na barriga, a varrida e a batida da ametista no chão
  // AED · CATHAL · TADG: o Aed com o arco, o Cathal com o cutelo e o Tadg com a espada (cada ficha agarra do seu jeito)
  aed: scene({ ...S('bow_swipe', 0.32), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('knee', 0.32), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'side_kick', fx: 'slam', sound: 'kick' }),
  cathal: scene({ ...S('headbutt', 0.32), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('slash_h', 0.34), fx: { kind: 'slash' }, sound: 'axeHit' }, { anim: 'shoulder_bash', fx: 'slam', sound: 'heavyPunch' }),
  tadg: scene({ ...S('slash_h', 0.3), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('slash_h_back', 0.3), fx: { kind: 'slash' }, sound: 'bladeHit' }, { anim: 'thrust', fx: 'slam', sound: 'slashFinal' }),
  marban: scene({ ...S('hammer_h', 0.34), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('hammer_diag', 0.34), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'hammer_ground', fx: 'slam', sound: 'slashFinal' }),
  fergus: scene({ ...S('hook_l', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('slash_h', 0.3), fx: { kind: 'slash' }, sound: 'bladeHit' }, { anim: 'thrust', fx: 'slam', sound: 'slashFinal' }),
  // JASER: segura pelo ombro sem expressão, dois cortes curtos e o corte de saque (o mesmo da Catedral)
  // CAÍTO: segura pela camiseta, coronhada, joelhada e o tiro à queima-roupa (os Sacrifícios, 2026-12-12)
  caito: scene({ ...S('cross', 0.28), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('kick_front', 0.3), fx: { kind: 'punch' }, sound: 'kick' }, { anim: 'shoot_rifle', fx: 'slam', sound: 'sniper' }),
  // CAÍTO (ÓDIO SUPRIMIDO): duas garras e a mordida no pescoço (o Eloy, cânone)
  caito_odio: scene({ ...S('ai_claw_r', 0.28), fx: { kind: 'slash' }, sound: 'clawHit' }, { ...S('ai_claw_l', 0.28), fx: { kind: 'slash' }, sound: 'clawHit' }, { anim: 'raziel_bite', fx: 'slam', sound: 'slashFinal' }),
  // DAMIR (HEXATOMBE): segura pela gola, duas bengaladas e o "SENTA." com a bengala na nuca
  damir_hexatombe: scene({ ...S('slash_h', 0.32), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('slash_h_back', 0.32), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'slash_v', fx: 'slam', sound: 'slashFinal' }),
  // MOSTO: duas cutiladas segurando pela gola e a cabeçada com o saco de pão
  mosto: scene({ ...S('slash_h', 0.3), fx: { kind: 'slash' }, sound: 'axeHit' }, { ...S('slash_h_back', 0.3), fx: { kind: 'slash' }, sound: 'axeHit' }, { anim: 'headbutt', fx: 'slam', sound: 'heavyPunch' }),
  jaser: scene({ ...S('slash_h', 0.3), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('thrust', 0.3), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'iai_slash', fx: 'slam', sound: 'slashFinal' }),
  mia: scene({ ...S('slash_h', 0.28), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('side_kick', 0.3), fx: { kind: 'punch' }, sound: 'kick' }, { anim: 'slash_finisher', fx: 'slam', sound: 'slashFinal' }),
  maedb: scene({ ...S('shoulder_bash', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('slash_h', 0.3), fx: { kind: 'slash' }, sound: 'axeHit' }, { anim: 'slash_v', fx: 'slam', sound: 'slashFinal' }),
  eileen: scene({ ...S('slash_h', 0.3), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('kick_low', 0.3), fx: { kind: 'punch' }, sound: 'kick' }, { anim: 'slash_finisher', fx: 'slam', sound: 'slashFinal' }),
  // RUBENS: duas marteladas curtas e a martelada no chão
  rubens: scene({ ...S('hammer_h', 0.3), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { ...S('hammer_diag', 0.3), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { anim: 'hammer_ground', fx: 'slam', sound: 'heavyPunch' }),
  // FERNANDO: dois cortes nervosos do canivete e o empurrão; LUCIANO: o corte seco, a cotovelada e a estocada
  fernando: scene({ ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('knife_2'), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'shove', fx: 'slam', sound: 'punch' }),
  luciano: scene({ ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('sway_elbow'), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'knife_final', fx: 'slam', sound: 'slashFinal', bleed: { dps: 3, duration: 2 } }),
  // TRISTAN: o jab, o direto e a cotovelada que derruba (briga de ex-militar)
  tristan: scene({ ...S('jab'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('hook_r'), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'sway_elbow', fx: 'slam', sound: 'heavyPunch' }),
  ivete: scene({ ...S('jab'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('headbutt'), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'kick_front', fx: 'slam', sound: 'heavyPunch' }),
  beatrice: scene({ ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('knife_2'), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'knife_final', fx: 'slam', sound: 'slashFinal' }),
  balu: scene({ ...S('hammer_h', 0.34), fx: { kind: 'smash' }, sound: 'axeHit' }, { ...S('hammer_diag', 0.34), fx: { kind: 'smash' }, sound: 'axeHit' }, { anim: 'hammer_ground', fx: 'slam', sound: 'heavyPunch' }),
  ferreiro: scene({ ...S('slash_h', 0.32), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('slash_h_back', 0.32), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'slash_finisher', fx: 'consume', sound: 'slashFinal' }),
  dalmo: scene({ ...S('body_blow', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('headbutt', 0.34), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { anim: 'hammer_ground', fx: 'slam', sound: 'heavyPunch' }),
  colosso: scene({ ...S('hook_r', 0.3), fx: { kind: 'punch', paranormal: true }, sound: 'heavyPunch' }, { ...S('headbutt', 0.34), fx: { kind: 'punch', paranormal: true }, sound: 'heavyPunch' }, { anim: 'stomp', fx: 'slam', sound: 'shockwave' }),
  guizo: scene({ ...S('knife_1', 0.26), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('knife_2', 0.26), fx: { kind: 'slash' }, sound: 'bladeHit' }, { anim: 'knife_final', fx: 'lodo', sound: 'slashFinal' }),
  guizo_et: scene({ ...S('knife_1', 0.26), fx: { kind: 'slash', paranormal: true }, sound: 'bladeHit' }, { ...S('thrust', 0.28), fx: { kind: 'slash', paranormal: true }, sound: 'bladeHit' }, { anim: 'knife_final', fx: 'sigils', sound: 'ritual' }),
  juan: scene({ ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('knife_2'), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'thrust', fx: 'throat', sound: 'slashFinal', heal: 15 }),
  kemi: scene({ ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('shoulder_bash'), fx: { kind: 'punch' }, sound: 'punch' }, { anim: 'thrust', fx: 'pointBlank', sound: 'sniper' }),
  arnaldo: scene({ ...S('slash_h'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('thrust'), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'slash_finisher', fx: 'sigils', sound: 'slashFinal' }),
  // Nubi: prende com a bengala, uma pancada curta no tronco e a batida de baixo para cima com o Lodo respingando
  nubi: scene({ ...S('slash_h'), fx: { kind: 'slash' }, sound: 'heavyPunch' }, { ...S('thrust'), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'slash_up', fx: 'slam', sound: 'drain' }),
  // DAMIR: o castão no rosto, a ponta no peito e o "SENTA!" — o alvo cai de joelhos (fx sigils de Conhecimento)
  damir: scene({ ...S('slash_h'), fx: { kind: 'slash' }, sound: 'heavyPunch' }, { ...S('thrust'), fx: { kind: 'stab' }, sound: 'heavyPunch' }, { anim: 'point', fx: 'sigils', sound: 'ritual', drain: 15 }),
  // BORIS: agarra com uma mão, o cabo da gadanha no estômago e a ceifa que joga longe
  boris: scene({ ...S('body_blow', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('hammer_diag', 0.36), fx: { kind: 'slash' }, sound: 'bladeHit' }, { anim: 'hammer_finisher', fx: 'slam', sound: 'slashFinal', bleed: { dps: 4, duration: 2 } }),
  // ARTEMIS: soqueira, a lâmina do Apache e o tiro colado (o Gambá morde no meio: o sangramento)
  artemis: scene({ ...S('jab'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { anim: 'knife_final', fx: 'pointBlank', sound: 'shotgun', bleed: { dps: 4, duration: 2 } }),
  // ELOY: o Moeller Method no agarrão — dois socos no tempo e a baqueta cravada de cima (sangra)
  eloy: scene({ ...S('jab'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('hook_r'), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'dual_both', fx: 'slam', sound: 'slashFinal', bleed: { dps: 4, duration: 2 } }),
  // CINDY: o corpo do baixo na cara, o salto alto cravado e o tiro colado do Fuzil Baixo (sangra)
  // CAIO: a lâmina farpada, o microfone na cara e o BERRÃO colado no ouvido (sangra)
  caio: scene({ ...S('hammer_h'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('hammer_v'), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { anim: 'taunt_roar', fx: 'trauma', sound: 'scream', bleed: { dps: 4, duration: 2 } }),
  cindy: scene({ ...S('hammer_h'), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { ...S('thrust'), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'shoot_bass', fx: 'pointBlank', sound: 'rifleShot', bleed: { dps: 4, duration: 2 } }),
  // FRANCO: o corpo da guitarra, a ponta do V e o bafo do lança-chamas colado (queima e sangra)
  ale: scene({ ...S('hammer_h'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('thrust'), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'hammer_finisher', fx: 'trauma', sound: 'slashFinal', bleed: { dps: 4, duration: 2 } }),
  franco: scene({ ...S('hammer_h'), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { ...S('thrust'), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'shoot_bass', fx: 'pointBlank', sound: 'explosion', bleed: { dps: 4, duration: 2 } }),
  // SABARA: a espada no pescoço, a adaga curva no lado e a mordida (cânone: o Aguiar no ep. 4)
  alvira: scene({ ...S('hammer_h'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('thrust'), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'raziel_bite', fx: 'consume', sound: 'clawHit', bleed: { dps: 4, duration: 2.5 } }),
  // VELISAR: as garras longas abrem as entranhas e ele suga (cânone: o Dalmo); ZÉFERO: unhadas e a dentada (o Alê)
  velisar: scene({ ...S('db_claw_r'), fx: { kind: 'slash' }, sound: 'clawHit' }, { ...S('db_cross'), fx: { kind: 'slash' }, sound: 'clawHit' }, { anim: 'raziel_feast', fx: 'consume', sound: 'clawHit', bleed: { dps: 4, duration: 2.5 } }),
  zefero: scene({ ...S('db_claw_r'), fx: { kind: 'slash' }, sound: 'clawHit' }, { ...S('db_claw_l'), fx: { kind: 'slash' }, sound: 'clawHit' }, { anim: 'raziel_bite', fx: 'consume', sound: 'clawHit', bleed: { dps: 5, duration: 2.5 } }),
  sabara: scene({ ...S('dual_r'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('dual_l'), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'knife_final', fx: 'throat', sound: 'slashFinal', bleed: { dps: 4, duration: 2.5 } }),
  // Cristino: segura pela gola, dois golpes de peixeira e a lâmina no pescoço ("Eu odeio gente barulhenta" — o Caíto)
  cristino: scene({ ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('thrust'), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'knife_final', fx: 'throat', sound: 'slashFinal', bleed: { dps: 4, duration: 2.5 } }),
  // Cristopher: soco no estômago, cabeçada e o suplex de dublê no chão
  cristopher: scene({ ...S('body_blow', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('headbutt', 0.34), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { anim: 'hammer_ground', fx: 'slam', sound: 'heavyPunch' }),
  jae: scene({ ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('knife_2'), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'dual_cross', fx: 'throat', sound: 'slashFinal', bleed: { dps: 4, duration: 2 } }),
  // Calisto (SDOL): dois socos de quem não luta direito e o uppercut cafeinado
  calisto: scene({ ...S('jab'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('body_blow'), fx: { kind: 'punch' }, sound: 'punch' }, { anim: 'uppercut', fx: 'slam', sound: 'heavyPunch' }),
  // Calisto, o Obcecado: a Interventus duas vezes e a pistola colada no peito
  calisto_enigma: scene({ ...S('slash_h', 0.28), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('thrust', 0.3), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'point', fx: 'pointBlank', sound: 'rifleShot' }),
  verissimo: scene({ ...S('thrust'), fx: { kind: 'stab' }, sound: 'bladeHit' }, { ...S('slash_h_back'), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'slash_v', fx: 'pointBlank', sound: 'shotgun' }),
  // Visão Traumática: chicotada de cabo, puxa o rosto do alvo para perto da máscara (a câmera fecha na máscara, que
  // enche a tela) e a Energia empurra a mente para longe
  anfitriao: {
    beats: [{ t: 0.12, ...S('host_lash', 0.32), fx: { kind: 'slash' }, sound: 'whip' }, { t: 0.5, ...S('host_tilt', 0.5), fx: { kind: 'punch' }, sound: 'fearGaze' }],
    fin: { t: 1.15, dur: 0.45, anim: 'wave_punch', fx: 'trauma', sound: 'shockwave', drain: 20, invert: 1.8 },
    shots: (a, b) => [
      twoShot(a, b, { dur: 0.5, dist: 2.8, height: 1.5, push: 0.5, side: 1, lookH: 1.3 }),
      faceClose(a, { dur: 1.3, from: 1.0, to: 0.5, side: 0.05, height: 1.62, fov: 30 }),
    ],
  },
  diabo: scene({ ...S('db_claw_r'), fx: { kind: 'claw' }, sound: 'clawHit' }, { ...S('db_claw_l'), fx: { kind: 'claw', flip: true }, sound: 'clawHit' }, { anim: 'db_rend', fx: 'devil', sound: 'bloodClaw', bleed: { dps: 5, duration: 2 } }),
  jae_x: scene({ ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('knife_3'), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'dual_cross', fx: 'shadow', sound: 'slashFinal', bleed: { dps: 5, duration: 2.5 } }),
  fantasma: scene({ ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('shoulder_bash'), fx: { kind: 'punch' }, sound: 'punch' }, { anim: 'thrust', fx: 'bands', sound: 'sniper' }),
  cristino_desertor: scene({ ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('thrust'), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'knife_final', fx: 'throat', sound: 'slashFinal', bleed: { dps: 5, duration: 3 } }),
  // RAZIEL: as duas garras e a MORDIDA no pescoço (bebe o sangue); na forma verdadeira devora mais fundo
  raziel: scene({ ...S('db_claw_r'), fx: { kind: 'claw' }, sound: 'clawHit' }, { ...S('db_claw_l'), fx: { kind: 'claw', flip: true }, sound: 'clawHit' }, { anim: 'raziel_bite', fx: 'consume', sound: 'clawHit', bleed: { dps: 4, duration: 2.5 } }),
  raziel_verdadeiro: scene({ ...S('db_claw_r'), fx: { kind: 'claw' }, sound: 'clawHit' }, { ...S('db_cross'), fx: { kind: 'claw', flip: true }, sound: 'clawHit' }, { anim: 'raziel_bite', fx: 'consume', sound: 'bloodClaw', bleed: { dps: 5, duration: 3 } }),
  // CELESTINE: as duas machadinhas e a corrente passada no pescoço; como a Magistrada, a Máscara olha de perto
  celestine: scene({ ...S('dual_r'), fx: { kind: 'slash' }, sound: 'axeHit' }, { ...S('dual_l'), fx: { kind: 'slash', flip: true }, sound: 'axeHit' }, { anim: 'chain_sweep', fx: 'axe', sound: 'chainPull', bleed: { dps: 4, duration: 2 } }),
  celestine_magistrada: scene({ ...S('dual_r'), fx: { kind: 'slash' }, sound: 'axeHit' }, { ...S('dual_cross'), fx: { kind: 'slash', flip: true }, sound: 'axeHit' }, { anim: 'slash_finisher', fx: 'shadow', sound: 'slashFinal' }),
  deus_morte: scene({ ...S('dm_slap', 0.34), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { ...S('dm_hook', 0.34), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { anim: 'dm_smash', fx: 'crush', sound: 'heavyPunch' }),
};
// GAIUS: a maça de ferro curta e pesada (dois golpes e o esmagar por cima); o AMPHITRUO agarra como o Anfitrião
GRAB_SCENES.gaius = scene({ ...S('slash_h', 0.32), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { ...S('slash_h_back', 0.32), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { anim: 'slash_v', fx: 'slam', sound: 'heavyPunch' });
// AMALIA: chuta, gira o arco e crava a flecha à queima-roupa
GRAB_SCENES.amalia = scene({ ...S('kick_front', 0.3), fx: { kind: 'punch' }, sound: 'kick' }, { ...S('slash_h', 0.3), fx: { kind: 'slash' }, sound: 'blade' }, { anim: 'bow_shot', fx: 'slam', sound: 'sniper' });
// ORDO CALAMITAS (v5.32.0): cada um agarra com a arma dele
GRAB_SCENES.veritus = scene({ ...S('slash_h', 0.34), fx: { kind: 'slash' }, sound: 'blade' }, { ...S('slash_h_back', 0.34), fx: { kind: 'slash', flip: true }, sound: 'blade' }, { anim: 'slash_finisher', fx: 'slam', sound: 'slashFinal' });
GRAB_SCENES.veritus_rancor = scene({ ...S('body_blow', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('hook_l', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'meteor_punch', fx: 'slam', sound: 'heavyPunch', bleed: { dps: 4, duration: 2 } });
GRAB_SCENES.nero = scene({ ...S('shoulder_bash', 0.32), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { ...S('slash_h', 0.32), fx: { kind: 'slash' }, sound: 'blade' }, { anim: 'slash_v', fx: 'slam', sound: 'slashFinal' });
GRAB_SCENES.faustus = scene({ ...S('slash_h', 0.3), fx: { kind: 'slash' }, sound: 'blade' }, { ...S('onearm_elbow', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'ver_thrust', fx: 'slam', sound: 'slashFinal' });
GRAB_SCENES.marius = scene({ ...S('body_blow', 0.32), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('hook_l', 0.32), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { anim: 'meteor_punch', fx: 'slam', sound: 'heavyPunch' });
GRAB_SCENES.remus = scene({ ...S('hook_r', 0.26), fx: { kind: 'claw' }, sound: 'bladeHit' }, { ...S('hook_l', 0.26), fx: { kind: 'claw', flip: true }, sound: 'bladeHit' }, { anim: 'uppercut', fx: 'slam', sound: 'slashFinal', bleed: { dps: 4, duration: 2 } });
GRAB_SCENES.cascadia = scene({ ...S('dual_r', 0.28), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('dual_l', 0.28), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'dual_both', fx: 'slam', sound: 'slashFinal' });
GRAB_SCENES.cornelius = scene({ ...S('shoulder_bash', 0.32), fx: { kind: 'smash' }, sound: 'heavyPunch' }, { ...S('thrust', 0.3), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'arn_lunge', fx: 'slam', sound: 'slashFinal' });
GRAB_SCENES.karise = scene({ ...S('knife_1', 0.24), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('knife_2', 0.24), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'knife_final', fx: 'slam', sound: 'slashFinal', bleed: { dps: 4, duration: 2 } });
GRAB_SCENES.marcellus = scene({ ...S('thrust', 0.24), fx: { kind: 'stab' }, sound: 'bladeHit' }, { ...S('ver_thrust', 0.24), fx: { kind: 'stab' }, sound: 'bladeHit' }, { anim: 'arn_lunge', fx: 'slam', sound: 'slashFinal' });
GRAB_SCENES.amphitruo = GRAB_SCENES.anfitriao;
GRAB_SCENES.kian_calamidade = GRAB_SCENES.kian; // a forma de Calamidade agarra igual (só mais forte)
GRAB_SCENES.magistrada = GRAB_SCENES.arnaldo; // a bengala em esgrima, como a espada do Arnaldo
GRAB_SCENES.o_diabo = GRAB_SCENES.diabo;
GRAB_SCENES.guizo_velho = GRAB_SCENES.guizo; // o Guizo velho agarra igual
GRAB_SCENES.guizo_bombado = GRAB_SCENES.kian; // o bombado agarra no soco
GRAB_SCENES.estrangeiro = GRAB_SCENES.diabo;
// Amigo Imaginário: duas garras secas e o capuz se curva sobre o rosto da vítima — a tinta escorre (Derreter)
GRAB_SCENES.amigo = scene({ ...S('ai_claw_r', 0.34), fx: { kind: 'claw' }, sound: 'clawHit' }, { ...S('ai_claw_l', 0.34), fx: { kind: 'claw', flip: true }, sound: 'clawHit' }, { anim: 'ai_tear', fx: 'ink', sound: 'drain', slow: { mult: 0.8, time: 2 } });
GRAB_SCENES.bran_inquebravel = GRAB_SCENES.bran; // O Inquebrável agarra como o Bran
GRAB_SCENES.mael_heroi = GRAB_SCENES.mael; // o Herói da Vigília agarra como o Mael
GRAB_SCENES.gwayne_morto = GRAB_SCENES.gwayne; // O Morto que Caminha agarra como o Gwayne
GRAB_SCENES.zuri_guerreira = GRAB_SCENES.zuri; // a Guerreira da Vigília agarra como a Zuri
GRAB_SCENES.maedb_assombracao = GRAB_SCENES.maedb;
GRAB_SCENES.fergus_assombracao = GRAB_SCENES.fergus; // a Assombração agarra como o Fergus
GRAB_SCENES.marban_tuatha = GRAB_SCENES.marban; // a forma real agarra como o Marban
GRAB_SCENES.mia_outro_final = GRAB_SCENES.mia;
GRAB_SCENES.jaser_desassombrado = GRAB_SCENES.jaser;
GRAB_SCENES.thiago_luzidio = GRAB_SCENES.thiago;
GRAB_SCENES.mosto_sem_mascara = GRAB_SCENES.mosto; // sem o saco, agarra do mesmo jeito // o Desassombrado agarra como o Jaser
GRAB_SCENES.aed_assombracao = GRAB_SCENES.aed; // a Assombração agarra como o Aed
GRAB_SCENES.eileen_fantasia = GRAB_SCENES.eileen; // a Eileen fantasiada agarra como a Eileen
GRAB_SCENES.juan_odio = GRAB_SCENES.juan; // o Ódio do Diabo agarra como o Juan (as garras no lugar da faca)
// CARNIÇAL: as duas garras e, com a vítima presa, encara de perto — a espiral da testa entra na mente — e rasga
// DEGOLIFICADA: os braços pendentes batem, o cabelo enrola no pescoço e esmaga a cabeça
GRAB_SCENES.degolificada = scene({ ...S('ai_claw_r', 0.34), fx: { kind: 'claw' }, sound: 'clawHit' }, { ...S('ai_lash', 0.34), fx: { kind: 'claw', flip: true }, sound: 'whip' }, { anim: 'ai_down', fx: 'crush', sound: 'heavyPunch' });
// ESPREITADOR: duas pancadas dos braços longos e, colado na vítima, o olho de dentro da boca encara — a mente racha
GRAB_SCENES.espreitador = scene({ ...S('db_claw_r'), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('db_claw_l'), fx: { kind: 'punch', flip: true }, sound: 'punch' }, { anim: 'db_rend', fx: 'mind', sound: 'fearGaze' });
// QUIBUNGO: as garras de cima rasgam, as de baixo seguram, e a bocarra morde (o banquete do chefe do Sertão)
GRAB_SCENES.quibungo = scene({ ...S('db_claw_r'), fx: { kind: 'claw' }, sound: 'clawHit' }, { ...S('db_claw_l'), fx: { kind: 'claw', flip: true }, sound: 'clawHit' }, { anim: 'raziel_feast', fx: 'crush', sound: 'heavyPunch' });
// SUCC: duas mordidas e, com a vítima presa, GRUDA no rosto e suga o ar (cânone)
GRAB_SCENES.succ = scene({ ...S('succ_bite_l'), fx: { kind: 'claw' }, sound: 'clawHit' }, { ...S('succ_bite_r'), fx: { kind: 'claw', flip: true }, sound: 'clawHit' }, { anim: 'succ_latch', fx: 'mind', sound: 'drain' });
// MINERADOR: ombrada, o cabo da picareta e a picareta desce no chão com a vítima debaixo
GRAB_SCENES.minerador = scene({ ...S('shoulder_bash', 0.34), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('hammer_h', 0.36), fx: { kind: 'smash', flip: true }, sound: 'axeHit' }, { anim: 'hammer_ground', fx: 'slam', sound: 'heavyPunch' });
// PORTEIRO: dois cortes curtos e a faca entra — "descansa"
GRAB_SCENES.porteiro = scene({ ...S('knife_1'), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('knife_2'), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'thrust', fx: 'throat', sound: 'bladeHit' });
// DOUTOR: apalpa as costelas, acha onde dói e a cabeçada
GRAB_SCENES.doutor = scene({ ...S('jab', 0.28), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('hook_r', 0.34), fx: { kind: 'punch', flip: true }, sound: 'heavyPunch' }, { anim: 'headbutt', fx: 'slam', sound: 'heavyPunch' });
// THIAGO: corte, corte de volta e a ombrada que abre caminho
GRAB_SCENES.thiago = scene({ ...S('slash_h', 0.3), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('slash_h_back', 0.3), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'shoulder_bash', fx: 'slam', sound: 'heavyPunch' });
// KENAN: cotovelada, joelhada e o chute que afasta — ele não gosta de ninguém colado
GRAB_SCENES.kenan_thomas = scene({ ...S('sway_elbow', 0.28), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('knee', 0.32), fx: { kind: 'punch', flip: true }, sound: 'heavyPunch' }, { anim: 'kick_front', fx: 'slam', sound: 'heavyPunch' });
GRAB_SCENES.kenan_velho = GRAB_SCENES.kenan_thomas;
GRAB_SCENES.mariana = scene({ ...S('knee', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('hook_l', 0.3), fx: { kind: 'punch', flip: true }, sound: 'punch' }, { anim: 'throw_grab', fx: 'slam', sound: 'heavyPunch' });
// O CARENTE: duas garradas de braços demais e o ferrão
GRAB_SCENES.carente = scene({ ...S('db_claw_r'), fx: { kind: 'claw' }, sound: 'clawHit' }, { ...S('db_claw_l'), fx: { kind: 'claw', flip: true }, sound: 'clawHit' }, { anim: 'db_rend', fx: 'crush', sound: 'clawHit' });
// MIGUEL: gancho no fígado, cruzado e o uppercut — o boxe do Fritz
GRAB_SCENES.miguel = scene({ ...S('body_blow', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('hook_l', 0.3), fx: { kind: 'punch', flip: true }, sound: 'punch' }, { anim: 'uppercut', fx: 'slam', sound: 'heavyPunch' });
GRAB_SCENES.arthur_osnf = scene({ ...S('headbutt', 0.32), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('body_blow', 0.3), fx: { kind: 'punch', flip: true }, sound: 'punch' }, { anim: 'heavy_punch', fx: 'slam', sound: 'heavyPunch' });
GRAB_SCENES.joui_osnf = scene({ ...S('knee', 0.28), fx: { kind: 'punch' }, sound: 'kick' }, { ...S('cross', 0.26), fx: { kind: 'punch' }, sound: 'punch' }, { anim: 'spin_kick', fx: 'slam', sound: 'heavyPunch' });
GRAB_SCENES.cesar_osnf = scene({ ...S('sway_elbow', 0.28), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('dual_l', 0.28), fx: { kind: 'slash' }, sound: 'bladeHit' }, { anim: 'point', fx: 'pointBlank', sound: 'sniper' });
GRAB_SCENES.liz_iniciacao = scene({ ...S('sway_elbow', 0.28), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('kick_low', 0.3), fx: { kind: 'punch' }, sound: 'kick' }, { anim: 'point', fx: 'pointBlank', sound: 'rifleShot' });
GRAB_SCENES.liz_desconjuracao = scene({ ...S('sway_elbow', 0.28), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('slash_d', 0.3), fx: { kind: 'slash' }, sound: 'bladeHit' }, { anim: 'thrust', fx: 'throat', sound: 'slashFinal' });
GRAB_SCENES.liz = scene({ ...S('dual_r', 0.28), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('dual_l', 0.28), fx: { kind: 'slash', flip: true }, sound: 'bladeHit' }, { anim: 'dual_both', fx: 'slam', sound: 'slashFinal' });
GRAB_SCENES.carnical = scene({ ...S('db_claw_r'), fx: { kind: 'claw' }, sound: 'clawHit' }, { ...S('db_claw_l'), fx: { kind: 'claw', flip: true }, sound: 'clawHit' }, { anim: 'db_rend', fx: 'mind', sound: 'clawHit' });
// os Mascarados já com a máscara (selectableForms.js) agarram como o personagem
// os Transtornados e o Thiago de Iniciação (2026-12-24)
GRAB_SCENES.nando = scene({ ...S('jab', 0.26), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('hook_r', 0.3), fx: { kind: 'punch', flip: true }, sound: 'punch' }, { anim: 'point', fx: 'slam', sound: 'sniper' });
GRAB_SCENES.escarlata = scene({ ...S('dual_r', 0.28), fx: { kind: 'claw' }, sound: 'clawHit' }, { ...S('dual_l', 0.28), fx: { kind: 'claw', flip: true }, sound: 'clawHit' }, { anim: 'dual_cross', fx: 'throat', sound: 'slashFinal' });
GRAB_SCENES.giovanni = scene({ ...S('hook_r', 0.3), fx: { kind: 'punch' }, sound: 'bladeHit' }, { ...S('knee', 0.3), fx: { kind: 'punch', flip: true }, sound: 'kick' }, { anim: 'headbutt', fx: 'slam', sound: 'heavyPunch' });
GRAB_SCENES.cleo = scene({ ...S('knee', 0.28), fx: { kind: 'punch' }, sound: 'kick' }, { ...S('sway_elbow', 0.3), fx: { kind: 'punch', flip: true }, sound: 'punch' }, { anim: 'mace_final', fx: 'slam', sound: 'heavyPunch' });
GRAB_SCENES.tarrafa = scene({ ...S('slash_h_L', 0.3), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('knee', 0.3), fx: { kind: 'punch' }, sound: 'kick' }, { anim: 'spear_lunge', fx: 'slam', sound: 'bladeHit' });
GRAB_SCENES.thiago_iniciacao = scene({ ...S('slash_h', 0.3), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('kick_front', 0.32), fx: { kind: 'punch', flip: true }, sound: 'kick' }, { anim: 'arn_final', fx: 'slam', sound: 'slashFinal' });
GRAB_SCENES.aguiar_mutilador = GRAB_SCENES.aguiar;
GRAB_SCENES.labirinto_elmo = GRAB_SCENES.labirinto;
// as Espiãs (2026-12-25): a Clarissa e a de Calamidade fecham com as armas encostadas, a Alexia com o choque, a Sam com a faca
GRAB_SCENES.clarissa = scene({ ...S('knee', 0.28), fx: { kind: 'punch' }, sound: 'kick' }, { ...S('kick_low', 0.28), fx: { kind: 'punch', flip: true }, sound: 'kick' }, { anim: 'espia_despede', fx: 'slam', sound: 'pistolaSilenciada' });
GRAB_SCENES.clarissa_calamidade = scene({ ...S('hook_r', 0.3), fx: { kind: 'punch' }, sound: 'heavyPunch' }, { ...S('knee', 0.3), fx: { kind: 'punch', flip: true }, sound: 'kick' }, { anim: 'espia_despede', fx: 'slam', sound: 'uzi' });
GRAB_SCENES.alexia = scene({ ...S('jab', 0.26), fx: { kind: 'punch' }, sound: 'punch' }, { ...S('knee', 0.28), fx: { kind: 'punch', flip: true }, sound: 'kick' }, { anim: 'espia_choque', fx: 'slam', sound: 'shock' });
GRAB_SCENES.samantha = scene({ ...S('knife_1', 0.28), fx: { kind: 'slash' }, sound: 'bladeHit' }, { ...S('knee', 0.28), fx: { kind: 'punch', flip: true }, sound: 'kick' }, { anim: 'knife_final', fx: 'slam', sound: 'slashFinal' });
GRAB_SCENES.aaron = scene({ ...S('knee', 0.28), fx: { kind: 'punch' }, sound: 'kick' }, { ...S('aaron_cotovelo', 0.3), fx: { kind: 'punch', flip: true }, sound: 'punch' }, { anim: 'shove', fx: 'slam', sound: 'silenciador' });

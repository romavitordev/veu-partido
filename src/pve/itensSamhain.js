// OS ITENS DA VIGÍLIA no Samhain (só na Árvore Anciã, a parte 3). Pedidos do dono, 2026-11-19:
//   "pode ter alguns itens que podem ser encontrados na fase como a lanterna de porco que é como uma flashbang nos
//    monstros, mas tem que atear fogo nela"; "para fontes de fogo pra lanterna o player tem que achar oque a eileen usa
//    pra atear fogo no chão … criando uma area de fogo no chão que protege a porta, depois ele tem que achar a lanterna
//    de porco"; "no ep 3 o gwayne acha um combustivel … e quem coloca fogo é a eileen … pode ser algum npc que vem de
//    tempos em tempos trazendo alguns itens".
// Cânone (A Vigília ep. 3): o combustível, o fogo no chão como barreira e a lanterna do crânio de porco que, quebrada
// no fogo, afasta as Assombrações. PROPOSTA: o ALDEÃO MENSAGEIRO que sai do abrigo (uma casa acesa ou o alçapão da
// Árvore) com a CAIXA DA VIGÍLIA, a ordem dos itens, o alcance, os tempos e o dano.
//
// O ciclo: COMBUSTÍVEL (□ derrama o jarro: uma poça no chão) → TOCHA (encostar a tocha na poça ATEIA FOGO: a barreira
// que as Assombrações não atravessam e que queima quem fica nela) → LANTERNA DO CRÂNIO DE PORCO (levar ao fogo para
// acender; □ arremessa: o clarão OFUSCA as Assombrações em volta). Uma coisa nas mãos por vez; pega encostando.
// Depois da lanterna (v6.7.0, TODO "O Sino Amaldiçoado e o jarro de abelhas como itens"; cânone do ep. 3: na defesa
// da Árvore o Sino Amaldiçoado ATRAI as Assombrações e o grupo usa o jarro de abelhas da Eileen, a apicultora):
//   SINO AMALDIÇOADO — □ crava o sino no chão à frente: enquanto toca, as Assombrações em volta largam o alvo e vão
//   até ele (dá para puxá-las para dentro da barreira de fogo); JARRO DE ABELHAS — □ arremessa: o enxame fica no lugar,
//   fere e deixa LENTAS as Assombrações dentro dele. PROPOSTA: alcance, tempos e dano.
import * as THREE from 'three';
import { molotov } from '../models/weapons.js';
import { glowMat } from '../models/rig.js';
import { actionLabel } from '../ui/labels.js';
import { chargeBar } from '../fx/chargeBar.js';
import { buildModel, isModelLoaded } from '../models/index.js';
import { disposeClonedRig } from '../models/glbRig.js';
import { Animator } from '../anim/Animator.js';
import { ROSTER } from '../characters/index.js';

export const ITEMS = {
  courierFirst: 14, // s até o 1º aldeão sair do abrigo
  courierEvery: 26, // s entre um aldeão e o próximo (depois que a caixa anterior foi aberta)
  oil: { radius: 3.4, life: 70 }, // a poça de combustível (espera a tocha)
  // a barreira de fogo: maior e QUEIMA quem encosta na borda; fica acesa até a lanterna acender e depois dura
  // `after` s (dono, 2026-11-19: "o fogo deveria ficar no chão até eu acender a lanterna e devia ser maior para dar
  // dano nas assombrações")
  fire: { radius: 4.2, after: 12, dps: 60, band: 0.9 },
  flash: { radius: 7.5, blind: 4.2, damage: 70 }, // o clarão da lanterna
  // o Sino Amaldiçoado: quanto tempo toca. O chamado alcança O MAPA TODO (dono, 2026-12-13: "range do sino de treb ciach
  // deve alcançar o mapa todo, para atrair as assombrações"); antes eram 14 m. `wave` é só o anel visual da primeira badalada
  // SEGURAR PARA LANÇAR LONGE (dono, 2026-12-13: "deve ser possivel segurar o lançamento para joga-lo mais longe, assim
  // como as flechas"): o toque crava à frente (`toss`); segurando, a barra enche em `charge` s até `tossMax`. PROPOSTA.
  bell: { lure: Infinity, wave: 22, life: 8, toss: 4, tossMax: 16, charge: 1.0 },
  bees: { radius: 3.2, life: 6, dps: 26, sting: 4 }, // o enxame do jarro de abelhas: quem passa nele sai PICADO (sting s)
  order: ['oil', 'torch', 'lantern', 'bell', 'bees'],
};
const NAMES = { oil: 'COMBUSTÍVEL', torch: 'TOCHA', lantern: 'LANTERNA DO CRÂNIO DE PORCO', bell: 'SINO AMALDIÇOADO', bees: 'JARRO DE ABELHAS' };
const COLORS = { oil: '#c8a040', torch: '#ff9a3a', lantern: '#ffe7a8', bell: '#9ad8ff', bees: '#ffc83a' };
const FIRE = 0xff6a1a;

const toon = (c) => new THREE.MeshToonMaterial({ color: c });

// ---------------------------------------------------------------- os modelos (código; PROPOSTA de forma)
function fuelJar() {
  const g = new THREE.Group();
  const m = molotov(); // o vidro com o pano: o mesmo jarro do coquetel, maior e sem a chama
  m.userData.flame.visible = false;
  m.rotation.x = Math.PI; // o gargalo para cima
  m.scale.setScalar(2.6);
  m.position.y = 0.42;
  g.add(m);
  return g;
}

function torch() {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.7, 7), toon(0x5a3a22));
  stick.position.y = 0.35;
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.16, 8), toon(0x3a2a1c));
  wrap.position.y = 0.72;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 8), glowMat(0xffa030, 0.95));
  flame.position.y = 0.92;
  g.add(stick, wrap, flame);
  g.userData.flame = flame;
  return g;
}

// o crânio de porco oco com a vela dentro: o focinho, as órbitas, as orelhas, as presas e a alça de ferro
function pigLantern() {
  const g = new THREE.Group();
  const bone = toon(0xe6dcc4);
  const dark = new THREE.MeshBasicMaterial({ color: 0x120c08 });
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), bone);
  skull.scale.set(1, 0.86, 1.3);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.17, 10), bone);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.03, 0.25);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.083, 12), toon(0xcfc2a6));
  disc.position.set(0, -0.03, 0.336);
  g.add(skull, snout, disc);
  for (const s of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.CircleGeometry(0.018, 8), dark);
    nostril.position.set(s * 0.032, -0.03, 0.338);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), bone);
    ear.position.set(s * 0.11, 0.13, -0.04);
    ear.rotation.z = -s * 0.5;
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.07, 5), toon(0xf4ecd8));
    tusk.position.set(s * 0.07, -0.08, 0.27);
    tusk.rotation.x = -0.4;
    g.add(nostril, ear, tusk);
  }
  // as órbitas: escuras apagada; acesa, a luz da vela passa por elas
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), dark);
    e.position.set(s * 0.075, 0.04, 0.17);
    e.scale.z = 0.5;
    g.add(e);
    eyes.push(e);
  }
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 16, Math.PI), toon(0x3a3632));
  handle.position.y = 0.13;
  g.add(handle);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glowMat(0xff7a10, 0.55));
  glow.position.set(0, 0.0, 0.08);
  glow.visible = false;
  g.add(glow);
  g.userData.eyes = eyes;
  g.userData.glow = glow;
  g.userData.dark = dark;
  g.scale.setScalar(1.7);
  return g;
}

// o SINO AMALDIÇOADO: bronze escurecido com a boca para baixo, o badalo e a argola; símbolos riscados em azul frio
function cursedBell() {
  const g = new THREE.Group();
  const bronze = toon(0x6a5430);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.26, 0.42, 14, 1, true), bronze);
  body.material.side = THREE.DoubleSide;
  body.position.y = 0.3;
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), bronze);
  top.position.y = 0.51;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 6, 18), toon(0x4a3a20));
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.09;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12), toon(0x2e2a26));
  ring.position.y = 0.66;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), toon(0x2e2a26));
  clapper.position.y = 0.14;
  const rune = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.008, 4, 18), glowMat(0x9ad8ff, 0.75));
  rune.rotation.x = Math.PI / 2;
  rune.position.y = 0.26;
  g.add(body, top, lip, ring, clapper, rune);
  g.userData.clapper = clapper;
  g.userData.rune = rune;
  g.scale.setScalar(1.5);
  return g;
}

// o JARRO DE ABELHAS: vidro com favo e mel, tampa de pano amarrada; as abelhas zunindo dentro
function beeJar() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.36, 12), new THREE.MeshToonMaterial({ color: 0xd8c890, transparent: true, opacity: 0.45 }));
  glass.position.y = 0.2;
  const honey = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.14, 12), glowMat(0xffa818, 0.7));
  honey.position.y = 0.09;
  const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.06, 12), toon(0xd8ccb0));
  cloth.position.y = 0.4;
  const string = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 4, 14), toon(0x6a4a2c));
  string.rotation.x = Math.PI / 2;
  string.position.y = 0.37;
  g.add(glass, honey, cloth, string);
  const bees = [];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 4), toon(i % 2 ? 0x1a1408 : 0xffc020));
    b.userData.ph = i * 1.3;
    g.add(b);
    bees.push(b);
  }
  g.userData.bees = bees;
  g.scale.setScalar(1.6);
  return g;
}

// a CAIXA DA VIGÍLIA: tábuas com o símbolo pintado em amarelo
function supplyCrate() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.5), toon(0x6a4a2c));
  box.position.y = 0.25;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.54), toon(0x553a22));
  lid.position.y = 0.52;
  g.add(box, lid);
  for (const x of [-0.3, 0.3]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.52), toon(0x2e2a26));
    band.position.set(x, 0.26, 0);
    g.add(band);
  }
  const sign = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.1, 16), glowMat(0xffd84a, 0.9));
  sign.position.set(0, 0.27, 0.256);
  g.add(sign);
  return g;
}

// o ALDEÃO MENSAGEIRO (PROPOSTA): capa com capuz, rosto à sombra, carrega a caixa na frente
function courierModel() {
  const g = new THREE.Group();
  const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.3, 10, 1, true), toon(0x4a3f34));
  cloak.position.y = 0.72;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.0, 10), toon(0x5a4c3e));
  body.position.y = 0.75;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), toon(0xd8b896));
  head.position.y = 1.5;
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), toon(0x3e342a));
  hood.position.set(0, 1.53, -0.02);
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 6), toon(0x2a221c));
    leg.position.set(s * 0.1, 0.22, 0);
    g.add(leg);
    legs.push(leg);
  }
  const crate = supplyCrate();
  crate.scale.setScalar(0.62);
  crate.position.set(0, 0.86, 0.32);
  g.add(cloak, body, head, hood, crate);
  g.userData.legs = legs;
  g.userData.crate = crate;
  return g;
}

// QUEM TRAZ A CAIXA (TODO "Gwayne e Eileen como modelos"; PROPOSTA): no cânone a Vigília se tranca no arsenal sob a
// Árvore — então quem sobe pelo alçapão com os suprimentos é o GWAYNE ou a EILEEN, revezando (quem está jogando com um
// deles recebe o outro; jogando com os dois, volta o aldeão de capuz). O modelo do elenco correndo, a caixa na frente.
const COURIERS = ['gwayne', 'eileen'];
function heroCourier(id) {
  const def = ROSTER.find((c) => c.id === id);
  if (!def || !isModelLoaded(def.model)) return null;
  const rig = buildModel(def.model);
  const anim = new Animator(rig, def.anims);
  anim.play('run', { blend: 0 });
  const g = new THREE.Group();
  g.add(rig.root);
  const crate = supplyCrate();
  crate.scale.setScalar(0.62);
  crate.position.set(0, 1.0, 0.42);
  g.add(crate);
  g.userData = { legs: [], crate, anim, rig, name: def.name };
  return g;
}

// halo dourado no chão + coluna de luz: dá para achar a caixa/o item no meio da luta
function beacon(color = 0xffd84a) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 5, 12, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  pillar.position.y = 2.5;
  g.add(ring, pillar);
  g.userData.ring = ring;
  g.userData.pillar = pillar;
  return g;
}

// ---------------------------------------------------------------- os itens
export class SamhainItems {
  // shelters(): os abrigos de onde o aldeão sai e para onde volta ([{x, z}]); dropAt(from): onde ele deixa a caixa
  constructor(d, { shelters, dropAt, first = ITEMS.courierFirst }) {
    this.d = d;
    this.w = d.world;
    this.shelters = shelters;
    this.dropAt = dropAt;
    this.next = first;
    this.step = 0; // a vez de qual item (ITEMS.order)
    this.items = []; // no chão ou nas mãos
    this.pools = []; // poças de combustível
    this.fires = []; // barreiras de fogo
    this.flying = [];
    this.courier = null;
    this.firstFire = false;
    this.bells = []; // sinos tocando no chão
    this.swarms = []; // enxames das abelhas
  }

  // a vez de qual item. A lanterna só vem depois do 1º fogo (dono: "depois ele tem que achar a lanterna de porco"):
  // sem fogo ainda, a vez dela volta para o combustível
  nextKind() {
    if (!this.firstFire && ITEMS.order[this.step % ITEMS.order.length] === 'lantern') this.step++;
    return ITEMS.order[this.step % ITEMS.order.length];
  }

  // ------------------------------------------------ o aldeão que traz a caixa
  spawnCourier() {
    const list = this.shelters();
    if (!list.length) return false;
    const s = list[Math.floor(Math.random() * list.length)];
    const to = this.dropAt(s);
    // a vez de quem traz: o Gwayne e a Eileen revezando, menos quem já está jogando
    const playing = new Set(this.d.players.filter(Boolean).map((p) => (p.baseForm ? p.baseForm.def : p.def).baseId || (p.baseForm ? p.baseForm.def : p.def).skinOf || (p.baseForm ? p.baseForm.def : p.def).id));
    const free = COURIERS.filter((id) => !playing.has(id));
    this.who = (this.who ?? -1) + 1;
    let g = null;
    try { g = free.length ? heroCourier(free[this.who % free.length]) : null; } catch (e) { console.warn('mensageiro', e); g = null; }
    g = g || courierModel();
    g.position.set(s.x, 0, s.z);
    this.w.scene.add(g);
    const kind = this.nextKind();
    this.step++;
    this.courier = { g, from: new THREE.Vector3(s.x, 0, s.z), to: new THREE.Vector3(to.x, 0, to.z), t: 0, leg: 'out', kind };
    const who = g.userData.name ? g.userData.name.toUpperCase() : 'UM ALDEÃO';
    this.d.hud.callout(`${who} TRAZ SUPRIMENTOS`, '#ffd84a');
    this.d.popup(0, `${g.userData.name ? who : 'O ALDEÃO'} TRAZ: ${NAMES[kind]}`, COLORS[kind]);
    this.d.audio.play('creak', { volume: 0.5, pitch: 1.1 });
    return true;
  }

  updateCourier(dt) {
    const C = this.courier;
    if (!C) return;
    const sp = 4.2;
    const tgt = C.leg === 'out' ? C.to : C.from;
    const g = C.g;
    const dx = tgt.x - g.position.x;
    const dz = tgt.z - g.position.z;
    const dist = Math.hypot(dx, dz);
    C.t += dt;
    g.rotation.y = Math.atan2(dx, dz);
    for (const [i, leg] of g.userData.legs.entries()) leg.rotation.x = Math.sin(C.t * 11 + i * Math.PI) * 0.6;
    if (g.userData.anim) g.userData.anim.update(dt);
    else g.position.y = Math.abs(Math.sin(C.t * 11)) * 0.05;
    if (dist > 0.15) {
      const k = Math.min(1, (sp * dt) / dist);
      g.position.x += dx * k;
      g.position.z += dz * k;
      return;
    }
    if (C.leg === 'out') {
      C.leg = 'back';
      g.userData.crate.visible = false;
      this.dropCrate(C.to.x, C.to.z, C.kind);
      return;
    }
    this.dropCourier(g);
    this.courier = null;
  }

  dropCourier(g) {
    this.w.scene.remove(g);
    if (g.userData.rig) { try { disposeClonedRig(g.userData.rig.root); } catch { /* já liberado */ } }
  }

  // o aldeão LARGA O ITEM NO CHÃO e volta para dentro (dono, 2026-11-19: "melhor o aldeão vir e dropar o item no chão
  // e voltar pra dentro e nao ter que clicar nele pra pegar o item"): passar por cima pega; a coluna de luz mostra onde
  dropCrate(x, z, kind) {
    const model = { oil: fuelJar, torch, lantern: pigLantern, bell: cursedBell, bees: beeJar }[kind] || pigLantern;
    const it = { kind, g: model(), holder: null, lit: false, lightT: 0, beacon: beacon() };
    it.g.position.set(x, 0, z);
    it.beacon.position.set(x, 0, z);
    this.w.scene.add(it.g, it.beacon);
    this.items.push(it);
    this.w.fx.burst(new THREE.Vector3(x, 0.4, z), { count: 10, color: 0xffd84a, speed: 1.5, up: 1.5, life: 0.5, size: 0.12 });
    this.d.audio.play('impact', { volume: 0.35, pitch: 1.4 });
  }

  // ------------------------------------------------ pegar e usar (antes do mundo andar: Dungeon.update)
  input(V) {
    const p = V.p;
    if (p.state === 'ko' || p.state === 'intro') {
      for (const it of this.items) if (it.holder === p && it.charge) { it.charge.bar.dispose(); it.charge = null; } // caiu carregando
      return;
    }
    const pr = V.inp.pressed || {};
    const busy = ['hitstun', 'stun', 'grabbed', 'downed', 'launched'].includes(p.state);
    const held = this.items.find((it) => it.holder === p);
    const btn = actionLabel(V.i, 'ranged', V.inp.source);
    if (held) {
      const what = held.kind === 'oil' ? 'Derramar o combustível' : held.kind === 'torch' ? (this.pools.length ? 'Leve a tocha até a poça' : 'Arremessar a tocha') : held.kind === 'bell' ? 'Cravar o sino (segure: mais longe)' : held.kind === 'bees' ? 'Arremessar o jarro' : held.lit ? 'Arremessar a lanterna' : 'Acenda no fogo';
      const canThrow = held.kind !== 'lantern' || held.lit;
      V.prompt && V.prompt.show(p.pos, 2.5, canThrow ? `${btn}|${what}` : `🔥|${what}`);
      if (held.kind === 'bell') { this.chargeBell(held, p, V, pr, busy); return; }
      if (canThrow && pr.ranged && !busy) {
        pr.ranged = false;
        this.throwItem(held, p);
      }
      return;
    }
    if (busy) return;
    for (const it of this.items) {
      if (it.holder || it.flying) continue;
      if (Math.hypot(it.g.position.x - p.pos.x, it.g.position.z - p.pos.z) > 1.3) continue;
      this.pick(it, p, V.i);
      return;
    }
  }

  // o sino carregado: aperta → a barra aparece em cima de quem segura e enche; solta (ou leva um golpe) → lança
  chargeBell(it, p, V, pr, busy) {
    const B = ITEMS.bell;
    if (!it.charge) {
      if (!pr.ranged || busy) return;
      pr.ranged = false;
      it.charge = { t0: this.w.time, bar: chargeBar(this.w, p, { color: 0x9ad8ff }), full: false };
    }
    const c = it.charge;
    const k = Math.min(1, (this.w.time - c.t0) / B.charge);
    c.bar.set(k);
    c.bar.update(1 / 60);
    if (k >= 1 && !c.full) { c.full = true; this.d.audio.play('ready', { volume: 0.6 }); }
    const holding = V.inp.held && V.inp.held.ranged;
    if (holding && !busy) return;
    c.bar.dispose();
    it.charge = null;
    this.throwItem(it, p, k);
  }

  pick(it, p, i) {
    it.holder = p;
    if (it.beacon) { this.w.scene.remove(it.beacon); it.beacon = null; }
    if (it.fresh !== false) { it.fresh = false; this.next = Math.max(this.next, ITEMS.courierEvery); }
    this.d.audio.play('pickup', { volume: 0.7, pitch: 0.9 });
    const tip = it.kind === 'oil' ? 'DERRAME PERTO DE UMA PORTA' : it.kind === 'torch' ? 'ENCOSTE A TOCHA NA POÇA DE COMBUSTÍVEL' : it.kind === 'bell' ? 'CRAVE PERTO DO FOGO: O SINO ATRAI AS ASSOMBRAÇÕES' : it.kind === 'bees' || it.lit ? 'ARREMESSE NAS ASSOMBRAÇÕES' : 'LEVE AO FOGO PARA ACENDER';
    this.d.popup(i, `${NAMES[it.kind]}: ${tip}`, COLORS[it.kind]);
  }

  // o arremesso (a mira ajuda: a Assombração mais perto num cone de 70° à frente, até 12 m)
  throwItem(it, p, k = 0) {
    let yaw = p.aimYaw ?? p.yaw;
    let dist = it.kind === 'oil' ? 2.2 : it.kind === 'bell' ? ITEMS.bell.toss + (ITEMS.bell.tossMax - ITEMS.bell.toss) * k : 6;
    if (it.kind !== 'oil' && it.kind !== 'bell') {
      let best = null;
      let bd = 12;
      for (const z of this.d.copias || []) {
        if (!z.alive || z.state === 'die' || z.state === 'leave') continue;
        const d = Math.hypot(z.pos.x - p.pos.x, z.pos.z - p.pos.z);
        let dy = Math.atan2(z.pos.x - p.pos.x, z.pos.z - p.pos.z) - yaw;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        if (d < bd && Math.abs(dy) < 1.22) { bd = d; best = z; }
      }
      if (best) { yaw = Math.atan2(best.pos.x - p.pos.x, best.pos.z - p.pos.z); dist = bd; }
    }
    it.holder = null;
    it.flying = true;
    const from = new THREE.Vector3(p.pos.x + Math.sin(yaw) * 0.5, 1.6, p.pos.z + Math.cos(yaw) * 0.5);
    const to = new THREE.Vector3(p.pos.x + Math.sin(yaw) * dist, 0.05, p.pos.z + Math.cos(yaw) * dist);
    this.flying.push({ it, from, to, t: 0, T: 0.25 + dist * 0.045 });
    this.d.audio.play('swing', { volume: 0.7, pitch: 0.8 });
  }

  land(it, at) {
    this.items.splice(this.items.indexOf(it), 1);
    this.w.scene.remove(it.g);
    if (it.kind === 'oil') {
      this.addPool(at.x, at.z);
      this.w.fx.burst(new THREE.Vector3(at.x, 0.2, at.z), { count: 18, color: 0x8a6a20, speed: 2.4, up: 1.2, life: 0.5, size: 0.14, gravity: 9 });
      this.d.audio.play('impact', { volume: 0.5, pitch: 1.6 });
      return;
    }
    if (it.kind === 'torch') {
      const pool = this.pools.find((q) => Math.hypot(q.x - at.x, q.z - at.z) < ITEMS.oil.radius + 0.6);
      if (pool) this.ignite(pool);
      else this.w.fx.burst(new THREE.Vector3(at.x, 0.3, at.z), { count: 12, color: FIRE, speed: 1.5, up: 2, life: 0.5, size: 0.2 });
      return;
    }
    if (it.kind === 'bell') { this.plantBell(at, it.g); return; }
    if (it.kind === 'bees') { this.releaseBees(at); return; }
    this.flash(at);
  }

  // ------------------------------------------------ o sino e as abelhas
  // o alvo falso que o sino oferece às Assombrações (Assombracao.strike reconhece `isLure`: arranham o bronze)
  plantBell(at, g) {
    g.position.set(at.x, 0, at.z);
    g.rotation.set(0, 0, 0);
    this.w.scene.add(g);
    const lure = { isLure: true, pos: new THREE.Vector3(at.x, 0, at.z), radius: 0.4, state: 'idle', isInvulnerable: () => true, chestPos: (v = new THREE.Vector3()) => v.set(at.x, 0.6, at.z) };
    const light = new THREE.PointLight(0x9ad8ff, 3, 9, 1.6);
    light.position.set(at.x, 1.1, at.z);
    this.w.scene.add(light);
    this.bells.push({ g, lure, light, t: 0, ring: 0 });
    if (this.d.stats) this.d.stats.bells = (this.d.stats.bells || 0) + 1; // a conquista do sino (5 numa tentativa)
    this.d.audio.play('bellToll', { volume: 0.9, pitch: 0.7 });
    this.d.hud.callout('O SINO AMALDIÇOADO TOCA', '#9ad8ff');
    this.w.fx.ring(new THREE.Vector3(at.x, 0.1, at.z), { color: 0x9ad8ff, radius: ITEMS.bell.wave, life: 1.1, inner: 0.95 });
  }

  releaseBees(at) {
    const B = ITEMS.bees;
    this.w.fx.burst(new THREE.Vector3(at.x, 0.3, at.z), { count: 20, color: 0xd8c890, speed: 3, up: 1.5, life: 0.5, size: 0.1, gravity: 9 }); // o vidro
    this.w.fx.burst(new THREE.Vector3(at.x, 0.2, at.z), { count: 12, color: 0xffa818, speed: 1.5, up: 0.5, life: 0.8, size: 0.16, gravity: 6 }); // o mel
    const ring = new THREE.Mesh(new THREE.RingGeometry(B.radius - 0.15, B.radius, 32), new THREE.MeshBasicMaterial({ color: 0xffc83a, transparent: true, opacity: 0.35, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(at.x, 0.05, at.z);
    this.w.scene.add(ring);
    this.swarms.push({ x: at.x, z: at.z, t: 0, ring });
    this.d.audio.play('impact', { volume: 0.6, pitch: 1.7 });
    this.d.hud.callout('O ENXAME SE SOLTOU', '#ffc83a');
  }

  updateBells(dt, t) {
    const L = ITEMS.bell;
    for (let i = this.bells.length - 1; i >= 0; i--) {
      const b = this.bells[i];
      b.t += dt;
      b.g.rotation.z = Math.sin(t * 9) * 0.18 * (1 - b.t / L.life);
      b.g.userData.rune.material.opacity = 0.5 + 0.4 * Math.sin(t * 6);
      b.ring -= dt;
      if (b.ring <= 0) {
        b.ring = 1.6;
        this.d.audio.play('bellToll', { volume: 0.55, pitch: 0.7 });
        this.w.fx.ring(new THREE.Vector3(b.lure.pos.x, 0.1, b.lure.pos.z), { color: 0x9ad8ff, radius: 2.5, life: 0.6, inner: 0.85 });
      }
      // o chamado: a Assombração em volta larga o alvo (casa, aldeão, quem joga) e vai até o sino
      for (const z of this.d.copias || []) {
        if (!z.alive || ['die', 'leave', 'rise', 'blind'].includes(z.state) || z.state === 'drag' || z.held) continue;
        if (L.lure !== Infinity && Math.hypot(z.pos.x - b.lure.pos.x, z.pos.z - b.lure.pos.z) > L.lure) continue;
        if (z.state === 'chase' || z.target === b.lure) { z.target = b.lure; z.retarget = 0.5; }
      }
      if (b.t >= L.life) {
        for (const z of this.d.copias || []) if (z.target === b.lure) { z.target = null; z.retarget = 0; }
        this.w.scene.remove(b.g, b.light);
        this.w.fx.burst(new THREE.Vector3(b.lure.pos.x, 0.5, b.lure.pos.z), { count: 14, color: 0x6a5430, speed: 2, up: 1.5, life: 0.5, size: 0.12, gravity: 9 });
        this.bells.splice(i, 1);
      }
    }
  }

  // as picadas: dano a cada 0,5 s e as abelhas em volta de quem foi picado
  updateStings(dt) {
    const B = ITEMS.bees;
    this.stingTick = (this.stingTick || 0) + dt;
    const tick = this.stingTick >= 0.5;
    if (tick) this.stingTick = 0;
    for (const z of this.d.copias || []) {
      if (!(z.beesT > 0) || !z.alive || ['die', 'leave'].includes(z.state)) continue;
      if (Math.random() < dt * 14) this.w.fx.burst(new THREE.Vector3(z.pos.x + (Math.random() - 0.5) * 0.9, 1 + Math.random() * 1.1, z.pos.z + (Math.random() - 0.5) * 0.9), { count: 1, color: Math.random() < 0.6 ? 0xffc020 : 0x1a1408, speed: 2, life: 0.3, size: 0.06 });
      if (tick) z.hitBy(this.d.player, Math.round(B.dps * 0.5), { kind: 'ability' });
    }
  }

  updateSwarms(dt) {
    const B = ITEMS.bees;
    for (let i = this.swarms.length - 1; i >= 0; i--) {
      const s = this.swarms[i];
      s.t += dt;
      if (Math.random() < dt * 40) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * B.radius;
        this.w.fx.burst(new THREE.Vector3(s.x + Math.cos(a) * r, 0.6 + Math.random() * 1.4, s.z + Math.sin(a) * r), { count: 1, color: Math.random() < 0.6 ? 0xffc020 : 0x1a1408, speed: 2.2, life: 0.35, size: 0.07 });
      }
      // as abelhas GRUDAM em quem passa: a Assombração sai picada, LENTA (Assombracao.stepSpeed) e ferida por B.sting s,
      // mesmo depois de sair da nuvem (atravessar o enxame em meio segundo não a livrava)
      for (const z of this.d.copias || []) {
        if (!z.alive || ['die', 'leave'].includes(z.state)) continue;
        if (Math.hypot(z.pos.x - s.x, z.pos.z - s.z) > B.radius + (z.radius || 0.45)) continue;
        z.beesT = Math.max(z.beesT || 0, B.sting);
      }
      s.ring.material.opacity = 0.35 * Math.max(0, 1 - s.t / B.life);
      if (s.t >= B.life) {
        this.w.scene.remove(s.ring);
        s.ring.geometry.dispose();
        s.ring.material.dispose();
        this.swarms.splice(i, 1);
      }
    }
  }

  // ------------------------------------------------ poça, fogo e clarão
  addPool(x, z) {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(ITEMS.oil.radius, 28), new THREE.MeshBasicMaterial({ color: 0x2a1e0c, transparent: true, opacity: 0.7, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.035, z);
    mesh.scale.setScalar(0.2);
    this.w.scene.add(mesh);
    this.pools.push({ x, z, mesh, t: 0 });
  }

  ignite(pool) {
    this.pools.splice(this.pools.indexOf(pool), 1);
    this.w.scene.remove(pool.mesh);
    pool.mesh.geometry.dispose();
    pool.mesh.material.dispose();
    const R = ITEMS.fire.radius;
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0xff5a10, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pool.x, 0.045, pool.z);
    const light = new THREE.PointLight(0xff7a2a, 6, 13, 1.6);
    light.position.set(pool.x, 1.2, pool.z);
    // as LÍNGUAS DE FOGO: cones que tremulam espalhados pela poça (o disco sozinho ficava chapado)
    const tongues = new THREE.Group();
    const tMat = glowMat(0xff8a2a, 0.85);
    const cMat = glowMat(0xffd070, 0.9);
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * R * 0.9;
      const big = i < 16;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(big ? 0.22 : 0.13, big ? 0.9 : 0.55, 6), big ? tMat : cMat);
      cone.position.set(pool.x + Math.cos(a) * r, (big ? 0.45 : 0.28), pool.z + Math.sin(a) * r);
      cone.userData.ph = Math.random() * 10;
      cone.userData.h = cone.position.y;
      tongues.add(cone);
    }
    this.w.scene.add(mesh, light, tongues);
    this.fires.push({ x: pool.x, z: pool.z, R, mesh, light, tongues, t: 0, tick: 0, hold: true }); // hold: espera a lanterna
    this.w.fx.burst(new THREE.Vector3(pool.x, 0.4, pool.z), { count: 40, color: FIRE, speed: 3.5, up: 3, life: 0.7, size: 0.4 });
    this.d.audio.play('explosion', { volume: 0.6, pitch: 1.2 });
    this.d.hud.callout('BARREIRA DE FOGO', '#ff9a3a');
    this.d.popup(0, 'AS ASSOMBRAÇÕES NÃO ATRAVESSAM O FOGO', '#ff9a3a');
    this.firstFire = true;
  }

  // o clarão: ofusca (Assombracao.blind) e fere quem está perto; Broén aguenta metade do tempo
  flash(at) {
    const F = ITEMS.flash;
    const c = new THREE.Vector3(at.x, 1.2, at.z);
    this.w.fx.burst(c, { count: 60, color: 0xfff4d0, speed: 7, up: 2, life: 0.5, size: 0.35 });
    this.w.fx.burst(c, { count: 24, color: 0xe6dcc4, speed: 4, up: 3, life: 0.8, size: 0.1, gravity: 9 }); // os cacos do crânio
    const light = new THREE.PointLight(0xfff0c0, 40, 22, 1.4);
    light.position.copy(c);
    this.w.scene.add(light);
    let t = 0;
    this.w.addTicker({ update: (dt) => { t += dt; light.intensity = 40 * Math.max(0, 1 - t / 0.45); return t > 0.45; }, dispose: () => this.w.scene.remove(light) });
    this.d.audio.play('guardBreak', { volume: 0.9, pitch: 1.5 });
    this.d.audio.play('explosion', { volume: 0.5, pitch: 1.8 });
    let n = 0;
    for (const z of this.d.copias || []) {
      if (!z.alive || z.state === 'die' || z.state === 'leave') continue;
      if (Math.hypot(z.pos.x - at.x, z.pos.z - at.z) > F.radius) continue;
      n++;
      if (z.blind) z.blind(F.blind, at);
      z.hitBy(this.d.player, F.damage);
    }
    this.d.hud.callout(n ? `${n} OFUSCADA${n === 1 ? '' : 'S'}` : 'O CLARÃO SE PERDEU', '#fff4d0');
  }

  // ------------------------------------------------ o quadro
  update(dt) {
    const t = this.w.time || 0;
    if (!this.courier && !this.items.some((it) => it.beacon)) {
      this.next -= dt;
      if (this.next <= 0) { if (!this.spawnCourier()) this.next = 3; else this.next = ITEMS.courierEvery; }
    }
    this.updateCourier(dt);
    for (const it of this.items) {
      if (!it.beacon) continue;
      it.beacon.userData.ring.material.opacity = 0.35 + Math.sin(t * 4) * 0.2;
      it.beacon.userData.pillar.material.opacity = 0.09 + Math.sin(t * 4) * 0.04;
    }
    // nas mãos: acima da cabeça (vê-se de longe); a lanterna acende dentro do fogo
    for (const it of this.items) {
      if (it.flying) continue;
      const p = it.holder;
      if (p && (p.state === 'ko' || !this.d.players.includes(p))) { it.holder = null; it.g.position.set(p.pos.x, 0, p.pos.z); }
      if (it.holder) {
        it.g.position.set(it.holder.pos.x, it.holder.pos.y + 2.05, it.holder.pos.z);
        it.g.rotation.y = it.holder.yaw;
      } else it.g.rotation.y += dt;
      if (it.kind === 'torch' && it.holder) {
        it.g.userData.flame.scale.setScalar(0.9 + Math.sin(t * 20) * 0.15);
        const pool = this.pools.find((q) => Math.hypot(q.x - it.holder.pos.x, q.z - it.holder.pos.z) < ITEMS.oil.radius + 0.3);
        if (pool) {
          const who = it.holder;
          this.items.splice(this.items.indexOf(it), 1);
          this.w.scene.remove(it.g);
          this.ignite(pool);
          this.d.popup(this.d.players.indexOf(who), 'A TOCHA ATEOU FOGO NA POÇA', '#ff9a3a');
          break;
        }
      }
      if (it.kind === 'lantern' && !it.lit) {
        const pos = it.holder ? it.holder.pos : it.g.position;
        const inFire = this.fires.some((f) => Math.hypot(f.x - pos.x, f.z - pos.z) < f.R + 0.4);
        it.lightT = inFire ? it.lightT + dt : Math.max(0, it.lightT - dt);
        if (it.lightT >= 0.8) {
          it.lit = true;
          for (const f of this.fires) if (f.hold) { f.hold = false; f.t = 0; } // a lanterna acesa: o fogo começa a apagar
          it.g.userData.glow.visible = true;
          for (const e of it.g.userData.eyes) e.material = glowMat(0xff8a1a, 0.9);
          this.w.fx.burst(new THREE.Vector3(pos.x, 2, pos.z), { count: 20, color: 0xffc040, speed: 2, up: 1.5, life: 0.5, size: 0.2 });
          this.d.audio.play('pickup', { volume: 0.9, pitch: 0.6 });
          if (it.holder) this.d.popup(this.d.players.indexOf(it.holder), 'A LANTERNA ACENDEU: ARREMESSE NAS ASSOMBRAÇÕES', '#ffe7a8');
        }
      }
      if (it.lit) it.g.userData.glow.scale.setScalar(0.9 + Math.sin(t * 13) * 0.1);
      if (it.kind === 'bees') for (const b of it.g.userData.bees) b.position.set(Math.sin(t * 9 + b.userData.ph) * 0.09, 0.22 + Math.sin(t * 13 + b.userData.ph * 2) * 0.08, Math.cos(t * 11 + b.userData.ph) * 0.09);
    }
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const F = this.flying[i];
      F.t += dt;
      const u = Math.min(1, F.t / F.T);
      F.it.g.position.lerpVectors(F.from, F.to, u);
      F.it.g.position.y += Math.sin(u * Math.PI) * 1.4;
      F.it.g.rotation.x += dt * 10;
      if (u >= 1) { this.flying.splice(i, 1); F.it.flying = false; F.it.g.rotation.x = 0; this.land(F.it, F.to); }
    }
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const q = this.pools[i];
      q.t += dt;
      q.mesh.scale.setScalar(Math.min(1, 0.2 + q.t * 3));
      if (q.t > ITEMS.oil.life) { this.w.scene.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh.material.dispose(); this.pools.splice(i, 1); }
    }
    this.updateFires(dt, t);
    this.updateBells(dt, t);
    this.updateSwarms(dt);
    this.updateStings(dt);
  }

  updateFires(dt, t) {
    const FI = ITEMS.fire;
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i];
      f.t += dt;
      const k = f.hold ? 0 : f.t / FI.after;
      f.mesh.scale.setScalar(f.R * (f.hold ? Math.min(1, f.t / 0.25) : 1));
      f.mesh.material.opacity = 0.5 * (k > 0.8 ? (1 - k) / 0.2 : 1) * (0.85 + 0.15 * Math.sin(t * 17));
      f.light.intensity = 5 * (k > 0.8 ? (1 - k) / 0.2 : 1) * (0.85 + 0.15 * Math.sin(t * 23));
      const fade = k > 0.8 ? (1 - k) / 0.2 : f.hold ? Math.min(1, f.t / 0.3) : 1;
      for (const c of f.tongues.children) {
        const fl = 0.75 + 0.35 * Math.sin(t * 14 + c.userData.ph) + 0.15 * Math.sin(t * 31 + c.userData.ph * 2);
        c.scale.set(fade, Math.max(0.05, fade * fl), fade);
        c.position.y = c.userData.h * fade * fl;
      }
      if (Math.random() < dt * 34 * (1 - k * 0.5)) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * f.R * 0.95;
        this.w.fx.burst(new THREE.Vector3(f.x + Math.cos(a) * r, 0.1, f.z + Math.sin(a) * r), { count: 2, color: Math.random() < 0.5 ? FIRE : 0xffd070, speed: 0.6, up: 3, life: 0.5, size: 0.36 });
      }
      if (Math.random() < dt * 4) this.w.fx.burst(new THREE.Vector3(f.x, 0.8, f.z), { count: 1, color: 0x2a2220, kind: 'smoke', speed: 0.4, up: 1.4, life: 1.1, size: 0.9, grow: 1 });
      // a BARREIRA: Assombração não entra (é empurrada para a borda) e queima enquanto encosta
      f.tick += dt;
      const burn = f.tick >= 0.5;
      if (burn) f.tick = 0;
      for (const z of this.d.copias || []) {
        if (!z.alive || z.state === 'die' || z.state === 'leave') continue;
        const dx = z.pos.x - f.x;
        const dz = z.pos.z - f.z;
        const d = Math.hypot(dx, dz) || 0.01;
        const edge = f.R + (z.radius || 0.45);
        if (d >= edge + FI.band) continue; // a faixa da borda também queima (empurrada para a borda, antes nunca queimava)
        if (d < edge) {
          z.pos.x = f.x + (dx / d) * edge;
          z.pos.z = f.z + (dz / d) * edge;
          if (z.model && z.model.root) { z.model.root.position.x = z.pos.x; z.model.root.position.z = z.pos.z; }
        }
        if (burn) {
          z.hitBy(this.d.player, Math.round(FI.dps * 0.5), { kind: 'ability', fire: true });
          this.w.fx.burst(new THREE.Vector3(z.pos.x, 1.2, z.pos.z), { count: 3, color: FIRE, speed: 1.2, up: 2, life: 0.35, size: 0.25 });
        }
      }
      if (!f.hold && f.t >= FI.after) {
        this.w.scene.remove(f.mesh, f.light, f.tongues);
        f.tongues.children.forEach((c) => c.geometry.dispose());
        f.mesh.geometry.dispose();
        f.mesh.material.dispose();
        this.fires.splice(i, 1);
      }
    }
  }

  dispose() {
    const S = this.w.scene;
    if (this.courier) this.dropCourier(this.courier.g);
    for (const it of this.items) { S.remove(it.g); if (it.beacon) S.remove(it.beacon); if (it.charge) it.charge.bar.dispose(); }
    for (const q of this.pools) S.remove(q.mesh);
    for (const f of this.fires) S.remove(f.mesh, f.light, f.tongues);
    for (const b of this.bells) { S.remove(b.g, b.light); for (const z of this.d.copias || []) if (z.target === b.lure) z.target = null; }
    for (const s of this.swarms) S.remove(s.ring);
    this.bells = [];
    this.swarms = [];
    this.courier = null;
    this.items = [];
    this.pools = [];
    this.fires = [];
    this.flying = [];
  }
}

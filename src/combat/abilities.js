import { mudCoat } from './mudCoat.js';
import { localRandom } from '../core/localRandom.js';
import { CAST_FX, emberBurst } from '../fx/vigiliaFx.js';
import * as THREE from 'three';
import { acaciaStorm, showPolaroid } from '../fx/acacia.js';
import { BEATS } from '../config/elements.js';
import { Timeline, yawTo, distXZ, forwardFromYaw, angleDiff, turnTowards, DEG } from '../core/util.js';
import { COMBAT } from '../config/combat.js';
import { findSpotBehind, findFreeSpotNear } from './positioning.js';
import { applyHit } from './damage.js';
import { splitDamage } from './specials/common.js';
import { fleshCut, rawFlesh } from './specials/ritual.js';
import { hasPassive, betray, addMarks } from './passives.js';
import { isHealer, nearbyAlly, healAlly } from './healers.js';
import { chargeBar } from '../fx/chargeBar.js';
import { startSelfHarmTrance } from './selfHarm.js';
import { swapFace } from './specials/maskTransform.js';
import { DanteClone, CLONE, BloodZombie, InterfloradoNest } from './npcs.js';
import { FelinoBeast, AraraBeast } from './sertaoBeasts.js';

// ARMA AMALDIÇOADA: o que cada elemento faz nos golpes (lido em damage.js) e as cores
export const CURSE_ELEMENTS = {
  sangue: { label: 'SANGUE', color: 0xe0204a, drip: 0x9a0010, bleed: { dps: 4, duration: 3 } },
  morte: { label: 'MORTE', color: 0x8a8494, drip: 0x16141a, bleed: { dps: 3, duration: 4, color: 0x2a2632 }, slow: { mult: 0.85, time: 1.2 } },
  conhecimento: { label: 'CONHECIMENTO', color: 0xf2c230, drip: 0xf2c230, drain: 6 },
  energia: { label: 'ENERGIA', color: 0xa865ff, drip: 0xc89aff, shock: { chance: 0.3, damage: 14 } },
};

// o elemento da maldição: a.adaptive escolhe o que SUPERA o adversário de agora (fora do ciclo: a.element)
import { foeElement } from './foeWeak.js';
export function pickCurseElement(f, a = {}) {
  let el = a.element || (a.adaptive ? 'sangue' : f.def.element) || 'sangue';
  const opp = f.opponent;
  const near = a.adaptive ? foeElement(f) : null; // no Outro Lado: o bicho mais perto, ou o elemento da fase
  if (a.adaptive && (near || (opp && opp.def))) {
    const foe = near || (opp.baseForm && opp.baseForm.def ? opp.baseForm.def.element : opp.def.element);
    const beater = Object.keys(BEATS).find((k) => BEATS[k] === foe);
    if (beater) el = beater;
  }
  return CURSE_ELEMENTS[el] ? el : 'sangue';
}

// aplica a ARMA AMALDIÇOADA em `f` (habilidade ou assistência): cobre as armas com a textura do elemento e dá o buff
// com os efeitos. props: nomes das armas; sem lista, usa as armas que estão nas mãos (a Leonora do Lírio, as facas...);
// quem luta de mãos vazias recebe o efeito mesmo assim (o brilho fica no punho).
export function applyWeaponCurse(world, f, el, { duration = 8, props = null, bleed = null, announce = true, label = null } = {}) {
  const C = CURSE_ELEMENTS[el] || CURSE_ELEMENTS.sangue;
  const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
  let weapons = props ? props.map((n) => f.rig.props[n]).filter(Boolean) : [];
  if (!props) {
    const socks = [f.rig.sockets.handR, f.rig.sockets.handL].filter(Boolean);
    weapons = Object.values(f.rig.props || {}).filter((p) => p && p.isObject3D && p.visible && socks.includes(p.parent));
  }
  const coats = weapons.map((w) => elementCoat(w, el));
  const drip = world.fx.emitter({ rate: 18, follow: hand, particle: { color: C.drip, kind: el === 'morte' ? 'smoke' : undefined, speed: 0.4, spread: 0.2, life: 0.6, size: 0.12, gravity: el === 'energia' || el === 'conhecimento' ? -1 : 6 } });
  if (announce) f.notify(label || `ARMA AMALDIÇOADA: ${C.label}`, true);
  let flick = 0;
  f.addBuff({
    type: 'curse',
    name: `ARMA AMALDIÇOADA (${C.label})`,
    element: el,
    bleed: el === 'sangue' ? (bleed || C.bleed) : C.bleed,
    slow: C.slow,
    drain: C.drain,
    shock: C.shock,
    time: duration,
    duration,
    onTick(dt) {
      // a Energia pisca; o Conhecimento pulsa devagar
      flick += dt;
      for (const c of coats) {
        const b = c.mat.userData.baseGlow;
        if (el === 'energia') c.mat.emissiveIntensity = b * (Math.random() < 0.15 ? 2.2 : 0.7 + Math.random() * 0.5);
        else if (el === 'conhecimento') c.mat.emissiveIntensity = b * (0.75 + 0.25 * Math.sin(flick * 4));
      }
      if (el === 'energia' && Math.random() < 0.08) world.fx.burst(hand(), { count: 2, color: 0xc89aff, speed: 2.5, life: 0.15, size: 0.06 });
    },
    onEnd() { drip.stop(); coats.forEach((c) => c.undo()); },
  });
  return C;
}

export { DanteClone }; // o Embaralhar do Dante (guizoAbilities.js) usa as cópias que lutam
import { buildHuntingDog } from '../models/dog.js';
import { buildOrpheu } from '../models/orpheu.js';
import { bloodCoat, elementCoat, SEITA_MASKS } from '../models/weapons.js';
import { addBloodPool, poolsOf, splatGeo } from './bloodPools.js';
import { inscribe } from './kianPowers.js';
import { teamScene } from './teamSpecials.js';
import { AMIGO_TYPES } from './amigoPowers.js';
import { MIA_TYPES } from './miaPowers.js';
import { collectEvidence } from './lizPowers.js';
import { CANON_TYPES } from './canonPowers.js';
import { VERISSIMO_TYPES } from './verissimoPowers.js';
import { BORIS_TYPES, linkBoris } from './borisPowers.js';
import { ERIN_TYPES, linkErin } from './erinPowers.js';
import { KAISER_TYPES } from './kaiserPowers.js';
import { ARNALDO_TYPES } from './arnaldoPowers.js';
import { GAIUS_TYPES } from './gaiusPowers.js';
import { DALMO_GLORY_TYPES } from './dalmoPowers.js';
import { KEMI_TYPES, linkKemi } from './kemiPowers.js';
import { BALU_TYPES } from './baluPowers.js';
import { CELESTINE_TYPES } from './celestinePowers.js';
import { JOUI_TYPES } from './jouiPowers.js';
import { AGHATA_TYPES, linkAghata } from './aghataPowers.js';
import { CARNICAL_TYPES } from './carnicalPowers.js';
import { SANTO_BERCO_TYPES } from './santoBercoPowers.js';
import { CALISTO_TYPES } from './calistoPowers.js';
import { CINCO_TYPES, linkCinco } from './cincoPowers.js';
import { KENAN_TYPES } from './kenanPowers.js';
import { FLORESTA_TYPES, marteloFloresta } from './florestaPowers.js';
import { MIGUEL_TYPES } from './miguelPowers.js';
import { TRANSTORNADOS_TYPES } from './transtornadosPowers.js';
import { NANDO_TYPES } from './nandoPowers.js';
import { COURACAS_TYPES } from './couracasPowers.js';
import { AARON_TYPES, linkAaron } from './aaronPowers.js';
import { ESPIAS_TYPES, linkEspias } from './espiasPowers.js';
import { CARENTE_TYPES } from './carentePowers.js';
import { LABIRINTO_TYPES, linkLabirinto } from './labirintoAbilities.js';
import { SACRIFICE_TYPES } from './sacrificePowers.js';
import { ExistidoMorte, InkBeast } from './beasts.js';
import { inkSplash, inkTentacle } from '../fx/inkFx.js';
import { transform, revertForm } from './forms.js';

// Paga um custo em vida (rituais de Sangue) sem nunca se matar
function payHealth(f, n) {
  // AFINIDADE COM SANGUE (Arthur de Olhos Sempre Abertos, cânone de Calamidade: rituais de Sangue "sem necessitar de
  // ingredientes"): o próprio sangue não é mais gasto
  if (hasPassive(f, 'bloodAffinity')) {
    f.world.fx.burst(f.chestPos(), { count: 8, color: 0xff1a30, speed: 1.5, up: 1, life: 0.4, size: 0.12 });
    return 0;
  }
  const paid = Math.min(n, Math.max(0, f.health - 1));
  f.health -= paid;
  f.world.fx.burst(f.chestPos(), { count: 12, color: 0x9a0010, speed: 2, life: 0.6, size: 0.18, gravity: 7 });
  return paid;
}

// Habilidades fora de físico / principal / especial, registradas por tipo.
// Um personagem novo pode reutilizar qualquer tipo daqui só configurando dados.
// Cada tipo: start(fighter, cfg, world) → { update(dt)→done, cancel(), cancelable()? } ou null (falhou, sem custo)

const v = new THREE.Vector3();

export function vanishFx(world, pos, color) {
  const p = v.set(pos.x, pos.y + 1.0, pos.z).clone();
  world.fx.burst(p, { count: 26, color: 0x0c0608, speed: 3, life: 0.6, size: 0.8, kind: 'smoke', spread: 1, grow: 1.2, jitter: 0.6 });
  world.fx.burst(p, { count: 20, color, speed: 6, life: 0.35, size: 0.2, jitter: 0.5 });
  world.fx.flash(p, { color, size: 2.2, life: 0.12 });
}

// Alvo dentro de alcance e de um cone à frente?
function inCone(f, target, range, arc) {
  if (!target || target.state === 'ko') return false;
  if (distXZ(f.pos, target.pos) > range) return false;
  return Math.abs(angleDiff(f.yaw, yawTo(f.pos, target.pos))) <= (arc * DEG) / 2;
}

// No Outro Lado, hipnose/confusão pode escolher um mob comum próximo no cone do golpe.
// Chefes e NPCs aliados não entram na lista; em lutas normais o caminho original permanece intacto.
function startMobConfusion(f, a, world, kind) {
  if (!f.pveMods || !world.hostileNpcs) return null;
  const mob = world.hostileNpcs(f)
    .filter((n) => n.foe && n.alive && n.confuse && n.state !== 'die' && n.state !== 'leave'
      && distXZ(f.pos, n.pos) <= a.range && inCone(f, n, a.range, a.arc ?? 360)
      && world.npcs.some((other) => other !== n && other.foe != null && other.alive && other.state !== 'die' && other.state !== 'leave' && other.state !== 'rise'))
    .sort((x, y) => distXZ(f.pos, x.pos) - distXZ(f.pos, y.pos))[0];
  if (!mob) return null;
  const tl = new Timeline();
  f.vel.set(0, 0, 0);
  f.yaw = yawTo(f.pos, mob.pos);
  f.anim.play('point', { restart: true, duration: a.windup + a.recovery });
  if (a.showProp) f.rig.showProp(a.showProp, true);
  world.audio.play('fearGaze', { pitch: kind === 'hypno' ? 0.8 : 1.3 });
  world.fx.ring(mob.pos.clone().setY(0.07), { color: a.color || 0x9a80cc, radius: 1.1, life: a.windup, inner: 0.85 });
  tl.add(a.windup, () => {
    if (!mob.alive || mob.state === 'die' || mob.state === 'leave'
      || distXZ(f.pos, mob.pos) > a.range || !inCone(f, mob, a.range, a.arc ?? 360)) {
      f.notify('ERROU', true);
      return;
    }
    mob.confuse(a.duration);
    world.fx.ring(mob.pos.clone().setY(0.07), { color: a.color || 0x9a80cc, radius: 1.25, life: Math.min(a.duration, 1.5), inner: 0.9 });
    world.fx.burst(mob.pos.clone().setY(0.7), { count: 18, color: a.color || 0x9a80cc, kind: 'smoke', speed: 1.4, up: 0.8, life: 0.6, size: 0.18 });
    f.notify('HIPNOTIZADO · ATACA OS OUTROS MOBS', true);
  });
  const hide = () => a.showProp && f.rig.showProp(a.showProp, false);
  tl.add(a.windup + a.recovery - 0.02, hide);
  tl.end(a.windup + a.recovery);
  return seqFrom(tl, { cancel: hide });
}

// Armadura de Sangue de QUEM CONJURA o ritual (a.bloodArm): o braço vira uma arma de sangue — golpes físicos mais
// fortes e o braço de sangue aparece (Fighter.updateBloodShell). Recebida por assistência, só dá a resistência.
function bloodArmBuff(a) {
  return a.bloodArm ? { bloodArmSide: a.bloodArm.side, mult: a.bloodArm.meleeMult, affects: ['melee'] } : {};
}

function seqFrom(tl, extra = {}) {
  return { update: (dt) => tl.update(dt), ...extra };
}

// MAGRAS (Lírio): voltas de tripa que se enrolam no corpo do alvo e apertam enquanto ele está preso; no fim
// soltam junto com a corda (ropes)
function wrapCoils(world, opp, hold, ropes) {
  const mat = new THREE.MeshToonMaterial({ color: 0xa8343c, emissive: 0x4a0008, emissiveIntensity: 0.4 });
  const geo = new THREE.TorusGeometry(1, 0.08, 6, 20);
  const coils = [0.55, 0.95, 1.3].map((y, i) => {
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = Math.PI / 2 + (i - 1) * 0.25;
    m.userData.y = y;
    world.scene.add(m);
    return m;
  });
  let t = 0;
  const sz = opp.size || 1;
  const r0 = 0.9 * sz;
  const r1 = (opp.radius || 0.45) * 0.8;
  world.addTicker({
    update(dt) {
      t += dt;
      const k = Math.min(1, t / 0.16);
      const r = r0 + (r1 - r0) * k;
      coils.forEach((c, i) => {
        c.position.set(opp.pos.x, opp.pos.y + c.userData.y * sz, opp.pos.z);
        c.scale.set(r, r, r);
        c.rotation.z += dt * (i % 2 ? 2 : -2);
      });
      return t >= hold || opp.state === 'ko';
    },
    dispose() {
      coils.forEach((c) => world.scene.remove(c));
      geo.dispose();
      mat.dispose();
      if (ropes) ropes.forEach((r) => r.alive && r.stop());
      world.fx.burst(new THREE.Vector3(opp.pos.x, 1, opp.pos.z), { count: 14, color: 0x9a0010, speed: 2.5, life: 0.5, size: 0.14, gravity: 8 });
    },
  });
}

// FAIXAS DA FANTASMA como MÚMIA (adaptação — a wiki só registra as faixas melhorando as habilidades dela e puxando o
// rifle; enrolar o alvo combina com a personagem, que domina e amarra os alvos): as faixas cobrem o corpo do alvo dos
// pés ao rosto, faixa por faixa, e o prendem. Apertar os botões sem parar solta mais cedo (−0,15 s por toque).
function mummyWrap(world, opp, hold, ropes, { color = 0xd8ccb0 } = {}) {
  const tex = (() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 32;
    const g = c.getContext('2d');
    g.fillStyle = '#d8ccb0'; g.fillRect(0, 0, 128, 32);
    g.strokeStyle = 'rgba(60,50,40,0.45)'; g.lineWidth = 1;
    for (let y = 4; y < 32; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y + 2); g.stroke(); } // trama do pano
    g.fillStyle = 'rgba(40,30,25,0.25)';
    for (let i = 0; i < 30; i++) g.fillRect(Math.random() * 128, Math.random() * 32, 3 + Math.random() * 6, 2); // sujeira
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(3, 1);
    return t;
  })();
  const mat = new THREE.MeshToonMaterial({ color, map: tex, side: THREE.DoubleSide });
  const sz = opp.size || 1;
  const N = 10;
  const bands = [];
  for (let i = 0; i < N; i++) {
    const y = (0.12 + (i / (N - 1)) * 1.62) * sz; // dos pés (0,12) até o rosto (1,74)
    const r = (i >= N - 2 ? 0.17 : i < 3 ? 0.2 : 0.27) * sz; // pernas e cabeça mais finas que o tronco
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, 0.2 * sz, 18, 1, true), mat);
    m.userData = { y, tilt: (i % 2 ? 1 : -1) * 0.22, at: i * 0.04 };
    m.visible = false;
    world.scene.add(m);
    bands.push(m);
  }
  // pontas soltas balançando
  const tails = [0.9, 1.5].map((y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.08 * sz, 0.4 * sz), mat);
    m.userData = { y: y * sz };
    m.visible = false;
    world.scene.add(m);
    return m;
  });
  let t = 0;
  const startY = opp.pos.y;
  world.addTicker({
    update(dt) {
      t += dt;
      // a vítima se debate: cada botão apertado tira um pouco do tempo preso
      const inp = opp.input;
      if (inp && opp.state === 'stun' && (inp.pressed.physical || inp.pressed.jump || inp.pressed.dodge || inp.pressed.ranged || inp.pressed.carga)) {
        opp.stunTime = Math.max(opp.stateTime + 0.05, opp.stunTime - 0.15);
        world.fx.burst(opp.chestPos(), { count: 3, color, speed: 2, life: 0.3, size: 0.06 });
      }
      for (const b of bands) {
        const on = t >= b.userData.at;
        b.visible = on;
        if (!on) continue;
        const k = Math.min(1, (t - b.userData.at) / 0.12); // cada faixa chega aberta e aperta
        b.position.set(opp.pos.x, (opp.pos.y || startY) + b.userData.y, opp.pos.z);
        b.rotation.set(b.userData.tilt, opp.yaw, b.userData.tilt * 0.5);
        b.scale.set(1.6 - 0.6 * k, 1, 1.6 - 0.6 * k);
      }
      tails.forEach((m, i) => {
        m.visible = t > 0.3;
        m.position.set(opp.pos.x + Math.sin(opp.yaw + 1.6) * 0.28, opp.pos.y + m.userData.y - 0.15, opp.pos.z + Math.cos(opp.yaw + 1.6) * 0.28);
        m.rotation.set(0, opp.yaw + Math.PI / 2, Math.sin(t * 7 + i) * 0.4);
      });
      return t >= 0.3 && (opp.state !== 'stun' || t >= hold + 0.1);
    },
    dispose() {
      // rasga: tiras voando
      world.fx.burst(new THREE.Vector3(opp.pos.x, opp.pos.y + 1, opp.pos.z), { count: 40, color, speed: 4, up: 2, life: 0.6, size: 0.1, gravity: 6 });
      for (const b of bands) { world.scene.remove(b); b.geometry.dispose(); }
      for (const m of tails) { world.scene.remove(m); m.geometry.dispose(); }
      mat.dispose();
      tex.dispose();
      if (ropes) ropes.forEach((r) => r.alive && r.stop());
    },
  });
}

// ARMADURA DE SANGUE (Juan / Henri), seguindo o GIF de referência do usuário: o sangue EXPLODE do ombro esquerdo em
// espinhos que se espalham para fora e para cima, e endurece na casca (Fighter.updateBloodShell) — fundo vermelho.
function bloodEruption(f, world) {
  const sh = f.rig.joints.sL ? f.rig.joints.sL.getWorldPosition(new THREE.Vector3()) : f.chestPos();
  const side = new THREE.Vector3(Math.cos(f.yaw), 0, -Math.sin(f.yaw)); // esquerda do personagem
  for (let i = 0; i < 9; i++) {
    const dir = side.clone().multiplyScalar(0.6 + Math.random() * 0.6).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.9, (Math.random() - 0.5) * 0.6)).normalize();
    world.fx.tracer(sh, sh.clone().addScaledVector(dir, 0.7 + Math.random() * 0.9), { color: i % 3 ? 0x9a0010 : 0xff2030, life: 0.35, width: 0.035 + Math.random() * 0.03 });
  }
  world.fx.burst(sh, { count: 45, color: 0xa01018, speed: 6, life: 0.6, size: 0.16, gravity: 9 });
  world.fx.burst(sh, { count: 14, color: 0x3a0006, kind: 'smoke', speed: 1.5, life: 0.7, size: 0.5 });
  world.fx.flash(sh, { color: 0xff1a1a, size: 1.8, life: 0.15 });
  world.screenFlash && world.screenFlash('#6a0000', 0.15);
  world.cameraRig.shake(0.25, 0.2);
  world.audio.play('descarnar', { volume: 0.6, pitch: 0.7 });
}

export const ABILITY_TYPES = {
  // DESVIO IMPERTURBÁVEL (Nubi): uma janela curta parada e atenta; o golpe que chegar nela é desviado pela Substituição
  // do jogo (damage.js, victim.calmEvade). Não é automático (precisa de tempo certo) e não vale contra especiais
  calmEvade: {
    start(f, a, world) {
      const tl = new Timeline();
      const opp = f.opponent;
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('idle', { restart: true, duration: a.window + 0.15 });
      f.calmEvade = { until: world.time + a.window, label: (a.label || a.name).toUpperCase() };
      world.fx.ring(new THREE.Vector3(f.pos.x, 0.05, f.pos.z), { color: 0x2a2430, radius: 1.1, life: a.window });
      tl.add(a.window, () => { f.calmEvade = null; });
      tl.end(a.window + 0.12);
      return seqFrom(tl, { cancel: () => { f.calmEvade = null; } });
    },
  },
  // ESPECIAL EM EQUIPE (Barra de Equipe cheia + △ △ △ ○): a cinemática da equipe inteira (combat/teamSpecials.js)
  teamSpecial: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || !f.assists || opp.state === 'ko') return null;
      const scene = teamScene(f, world, COMBAT.teamSpecial);
      return seqFrom(scene.tl, { cancel: () => scene.cancel() });
    },
  },
  // ------------------------------------------------------------------ JOUI
  // Teleporte das Sombras: afunda na própria sombra e surge atrás do inimigo.
  teleportBehind: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp) return null;
      const target = () => ({ x: opp.pos.x, z: opp.pos.z, yaw: opp.yaw });
      const first = findSpotBehind(world.arena, target(), { distance: a.distance, radius: f.radius });
      if (!first) {
        f.notify('SEM ESPAÇO PARA TELEPORTAR');
        return null;
      }
      const tl = new Timeline();
      const sink = a.vanishTime;
      f.vel.set(0, 0, 0);
      // a.rope (Cristino — Corda do Telhado): em vez de afundar na sombra, laça uma corda no alto, SOBE por ela e cai
      // atrás do alvo (a Igreja de Sangue: subiu na parede da capela e desceu pela corda no meio do combate)
      const rope = !!a.rope;
      f.anim.play(rope ? 'jump' : 'vanish', { restart: true, duration: sink });
      if (rope) {
        const hand = f.rig.sockets.handL ? f.rig.sockets.handL.getWorldPosition(new THREE.Vector3()) : f.chestPos();
        world.fx.tracer(hand, new THREE.Vector3(f.pos.x, f.pos.y + 9, f.pos.z), { color: 0xb89a6a, life: sink + 0.1, width: 0.035 });
        world.fx.play('FX_DUST', f.pos, { scale: 0.7 });
        world.audio.play('chainThrow', { volume: 0.6, pitch: 0.8 });
      } else world.fx.shadowDisc(f.pos, { radius: 1.1, life: sink + 0.35, rim: a.color });
      // a.vanishFx: 'sigil' (Magistrada — a Dimensão das Sombras distorce a realidade com os Sigilos dourados) ·
      // 'signal' (Estrangeiro — some numa interferência de sinal)
      const vanishFx = (p) => {
        if (!a.vanishFx) return;
        const c = new THREE.Vector3(p.x, 1.1, p.z);
        world.fx.distort(c, { color: a.color, radius: 1.6, life: 0.4 });
        if (a.vanishFx === 'sigil') world.fx.ring(new THREE.Vector3(p.x, 0.05, p.z), { color: a.color, radius: 1.6, life: 0.5 });
        // 'blood' (Artemis — Distorcer Aparência: o corpo antigo se desfaz numa casca de sangue)
        if (a.vanishFx === 'blood') { world.fx.burst(c, { count: 26, color: 0x8a0a12, speed: 2.4, life: 0.7, size: 0.18, gravity: 6 }); world.fx.play('FX_BLOOD', c, { scale: 1.2 }); }
        if (a.vanishFx === 'signal') for (let i = 0; i < 4; i++) world.fx.lightning(c.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.2)), c.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.2)), { color: a.color, life: 0.18 });
      };
      vanishFx(f.pos);
      if (!rope) world.audio.play('teleport');
      f.invuln = sink + 0.05;
      tl.each((time) => {
        // afunda na sombra (ou sobe pela corda)
        if (time <= sink) f.rig.body.position.y = rope ? 5.5 * (time / sink) ** 1.6 : -1.9 * (time / sink);
      });
      tl.add(sink, () => {
        f.setVisible(false);
        if (!rope) world.fx.burst(new THREE.Vector3(f.pos.x, 0.2, f.pos.z), { count: 18, color: 0x0c0608, kind: 'smoke', speed: 2, up: 1, life: 0.6, size: 0.7 });
      });
      tl.add(sink + 0.06, () => {
        const spot = findSpotBehind(world.arena, target(), { distance: a.distance, radius: f.radius }) || first;
        f.pos.set(spot.x, Math.max(0, opp.pos.y), spot.z);
        f.yaw = yawTo(f.pos, opp.pos);
        if (!rope) world.fx.shadowDisc(f.pos, { radius: 1.1, life: 0.45, rim: a.color });
        else world.fx.tracer(new THREE.Vector3(f.pos.x, f.pos.y + 9, f.pos.z), new THREE.Vector3(f.pos.x, f.pos.y + 1.6, f.pos.z), { color: 0xb89a6a, life: 0.25, width: 0.035 });
        vanishFx(f.pos);
        f.rig.body.position.y = rope ? 3.2 : -1.6;
        f.setVisible(true);
        f.invuln = 0.12;
        // o adversário demora um instante para perceber de onde ele veio (Precognição evita)
        if (!hasPassive(opp, 'precognition')) opp.surprised = a.surpriseTime ?? 0.45;
      });
      // emerge da sombra já pronto para atacar
      tl.each((time) => {
        if (time > sink + 0.06) f.rig.body.position.y = rope ? Math.max(0, 3.2 - ((time - sink - 0.06) / 0.1) * 3.2) : Math.min(0, -1.6 + ((time - sink - 0.06) / 0.1) * 1.6);
      });
      tl.add(sink + 0.16, () => {
        f.rig.body.position.y = 0;
        if (rope) { world.fx.play('FX_DUST', f.pos, { scale: 0.9 }); world.audio.play('heavyPunch', { volume: 0.4, pitch: 0.7 }); }
        world.fx.burst(f.chestPos(), { count: 14, color: a.color, speed: 4, life: 0.3, size: 0.2 });
        f.anim.play(a.strike ? a.strike.anim || 'thrust' : 'idle', { restart: true, blend: 0.05, duration: a.strike ? a.strike.dur || 0.32 : undefined });
      });
      // a.strike (Jae — Assassinato Furtivo / Cruel): já surge apunhalando as costas (o bônus de assassina vale)
      const st = a.strike;
      if (st) {
        tl.add(sink + 0.16 + (st.at ?? 0.1), () => {
          if (opp.state === 'ko' || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > (st.range ?? 1.9)) return;
          const res = applyHit(world, f, opp, {
            damage: st.damage, kind: 'ability', element: st.element, knockback: st.knockback ?? 1, hitstun: st.hitstun ?? 0.5,
            sound: st.sound || 'bladeHit', color: a.color, scale: st.big ? 2 : 1.5, dir: forwardFromYaw(f.yaw),
          });
          if (typeof res !== 'number' || res <= 0) return;
          if (st.bleed && opp.state !== 'ko') opp.applyBleed(st.bleed, f);
          const p = opp.chestPos();
          world.fx.slash(p, f.yaw, { color: a.color, radius: 1.6, arc: 2.2, life: 0.3, width: 0.4, roll: 0.8 });
          world.fx.slash(p, f.yaw, { color: a.color, radius: 1.6, arc: 2.2, life: 0.3, width: 0.4, roll: -0.8 });
          world.fx.burst(p, { count: st.big ? 40 : 22, color: 0xa00818, speed: 5, life: 0.5, size: 0.18, gravity: 4 });
          if (st.big) { world.cameraRig.shake(0.35, 0.25); world.screenFlash && world.screenFlash('#5a0008', 0.15); }
        });
      }
      tl.end(sink + 0.22 + (st ? (st.dur || 0.32) : 0));
      return seqFrom(tl, {
        cancel: () => { f.setVisible(true); f.rig.body.position.y = 0; },
        cancelable: () => tl.time > sink + 0.1,
        finish: () => { f.rig.body.position.y = 0; },
      });
    },
  },

  // Olhar do Desespero: encara o adversário e libera uma manifestação de medo.
  fearGaze: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'gaze', { restart: true, duration: a.windup + a.recovery }); // a.anim: o grito da Cindy (Silenciar)
      world.audio.play(a.sound || 'fearGaze');
      if (a.shout) f.notify(a.shout, true);
      const head = () => f.rig.joints.hd.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.15, 0));
      const eyes = world.fx.emitter({ rate: 40, follow: head, particle: { color: a.color, speed: 0.5, spread: 0.3, life: 0.3, size: 0.15 } });
      tl.add(a.windup, () => {
        eyes.stop();
        // a.selfBuff (Beatrice Existida — o Brilho Enlouquecedor vira FORTALECIMENTO PARANORMAL): o estado vem com o brilho
        if (a.selfBuff && !f.findBuff(a.selfBuff.buffType)) applySelfBuff(f, a.selfBuff, world);
        const F = forwardFromYaw(f.yaw);
        // onda de medo em cone
        for (let i = 1; i <= 4; i++) {
          const p = head().addScaledVector(F, i * 1.6);
          world.fx.ring(p, { color: 0x1a0610, radius: 0.8 + i * 0.5, life: 0.35 + i * 0.05, vertical: true, yaw: f.yaw + Math.PI / 2, inner: 0.85, opacity: 0.9 });
          world.fx.ring(p, { color: a.color, radius: 0.7 + i * 0.5, life: 0.3, vertical: true, yaw: f.yaw + Math.PI / 2, inner: 0.92 });
        }
        world.fx.flash(head(), { color: a.color, size: 1.2, life: 0.2 });
        if (inCone(f, opp, a.range, a.arc) && !opp.isInvulnerable()) {
          // a.lookArc (o Drenar Energia do Espreitador: só pega quem está OLHANDO para ele)
          if (a.lookArc && Math.abs(angleDiff(opp.yaw, yawTo(opp.pos, f.pos))) > (a.lookArc * DEG) / 2) { opp.notify('NÃO OLHOU PARA ELE', true); return; }
          // a.drain: o olhar suga a Sanidade (a barra de energia) — o que sai da vítima vai para quem olha; a.damage: dano
          if (a.drain && opp.drainEnergy) {
            const got = opp.drainEnergy(a.drain);
            if (got > 0) { f.addEnergy(got * (a.drainGain ?? 1)); opp.notify(`SANIDADE DRENADA −${Math.round(got)}`, true); }
          }
          // a.earsCover (o Berrão do Caio — cânone: "tampar os ouvidos reduz o dano"): quem está DEFENDENDO leva só a
          // fração e não treme nem solta a arma
          if (a.earsCover && opp.isGuarding()) {
            if (a.damage) applyHit(world, f, opp, { damage: Math.round(a.damage * a.earsCover), kind: 'ability', ability: a.id, element: a.element, unblockable: true, reaction: false, knockback: 0, hitstun: 0, color: a.color, sound: 'drain', scale: 0.6 });
            opp.notify('TAMPOU OS OUVIDOS', true);
            world.onHit && world.onHit(f, opp, 0, { kind: 'ability', ability: a.id });
            return;
          }
          if (a.damage) applyHit(world, f, opp, { damage: a.damage, kind: 'ability', ability: a.id, element: a.element, unblockable: true, reaction: false, knockback: 0, hitstun: 0, color: a.color, sound: 'drain', scale: 0.8 });
          // a.resist (cânone: "caso o alvo consiga resistir, ele fica esmorecido"): quem está DEFENDENDO resiste — não
          // fica paralisado, só esmorecido
          if (a.resist && a.wither && opp.isGuarding()) {
            const old = opp.findBuff('withered');
            if (old) old.time = a.wither.duration;
            else opp.addBuff({ type: 'withered', name: 'ESMORECIDO', time: a.wither.duration, duration: a.wither.duration, mult: a.wither.mult, affects: ['melee', 'ranged', 'ability', 'special'] });
            world.fx.burst(opp.chestPos(), { count: 14, color: 0x1a0610, kind: 'smoke', speed: 1.5, life: 0.7, size: 0.5, grow: 1 });
            opp.notify('RESISTIU — ESMORECIDO', true);
            world.onHit && world.onHit(f, opp, 0, { kind: 'ability', ability: a.id });
            return;
          }
          opp.stun(a.stun, 'fear');
          world.fx.burst(opp.chestPos(), { count: 30, color: 0x1a0610, kind: 'smoke', speed: 2, life: 1.0, size: 0.8, grow: 1 });
          world.fx.burst(opp.chestPos(), { count: 16, color: a.color, speed: 3, life: 0.6, size: 0.2 });
          opp.notify(a.hitLabel || 'DESESPERO', true);
          // a.disarm (o Berrão do Caio — cânone: o alvo SOLTA o que estiver segurando): fica sem o ataque à distância
          if (a.disarm && opp.cooldowns) {
            opp.cooldowns.ranged = Math.max(opp.cooldowns.ranged || 0, a.disarm);
            world.after(0.3, () => { if (opp.state !== 'ko') opp.notify('SOLTOU A ARMA', true); });
          }
          // a.wither (Joui com a Shi no Kage — cânone do Olhar do Desespero: "paralisa... ou torna-o ESMORECIDO"): passada a
          // paralisia, o alvo fica esmorecido — bate mais fraco por alguns segundos
          if (a.wither) {
            const old = opp.findBuff('withered');
            if (old) old.time = a.wither.duration;
            else opp.addBuff({ type: 'withered', name: 'ESMORECIDO', time: a.wither.duration, duration: a.wither.duration, mult: a.wither.mult, affects: ['melee', 'ranged', 'ability', 'special'] });
            world.after(a.stun, () => { if (opp.state !== 'ko') opp.notify('ESMORECIDO', true); });
          }
          // a.silence (Cindy — Silenciar, cânone: o alvo fica em silêncio total, perde a determinação, fica fraco em
          // Força/Agilidade e TRÊMULO): passado o tremor (a.stun), não usa habilidades, bate mais fraco e anda mais devagar
          if (a.silence) {
            const sl = a.silence;
            const old = opp.findBuff('silenced');
            if (old) old.time = sl.duration;
            else opp.addBuff({ type: 'silenced', name: 'SILENCIADO', time: sl.duration, duration: sl.duration, noAbilities: true, lockMsg: 'SILENCIADO', mult: sl.mult ?? 0.85, affects: ['melee', 'ranged', 'ability', 'special'], speedMult: sl.speedMult ?? 0.85 });
            world.after(a.stun, () => { if (opp.state !== 'ko') opp.notify('SILENCIADO', true); });
          }
          world.onHit && world.onHit(f, opp, 0, { kind: 'ability', ability: a.id });
        }
      });
      tl.end(a.windup + a.recovery);
      return seqFrom(tl, { cancel: () => eyes.stop() });
    },
  },

  // ------------------------------------------------------------------ KAISER
  // Baforada Cinerária: sopra uma nuvem de névoa que controla o espaço.
  mistCloud: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      const opp = f.opponent;
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('breath', { restart: true, duration: 0.7 });
      world.audio.play('smoke');
      const mouth = () => f.rig.sockets.mouth.getWorldPosition(new THREE.Vector3());
      const F = forwardFromYaw(f.yaw);
      const breath = world.fx.emitter({ rate: 90, follow: mouth, particle: { color: a.color, kind: 'smoke', speed: 5, spread: 0.25, life: 0.7, size: 0.4, grow: 2.5, dir: F.clone().multiplyScalar(1.2) } });
      // a.cone (Fumaça do Apicultor da Eileen — dono, 2026-11-28: "deve soltar mais fumaça pra mais longe, como em cone, e
      // essa fumaça deve dar debuff no inimigo"): o fumegador abana a fumaça para a FRENTE num cone que abre; as nuvens
      // ficam no chão e quem está dentro fica ESFUMAÇADO (a.cone.debuff: tosse — bate mais fraco e mais devagar)
      if (a.cone) {
        breath.stop();
        const C = a.cone;
        const hand = () => (f.rig.sockets.handL || f.rig.sockets.handR).getWorldPosition(new THREE.Vector3());
        const gust = world.fx.emitter({ rate: 160, follow: hand, particle: { color: a.color, kind: 'smoke', speed: 9, spread: 0.55, life: 0.9, size: 0.55, grow: 3, dir: F.clone().multiplyScalar(1.4) } });
        world.audio.play('smoke', { volume: 0.8, pitch: 0.8 });
        const zones = [];
        const n = C.puffs ?? 4;
        for (let i = 0; i < n; i++) {
          const d = 1.4 + (C.length - 1.4) * (i / (n - 1));
          const r = C.r0 + (C.r1 - C.r0) * (i / (n - 1));
          tl.add(0.25 + i * 0.08, () => {
            const center = new THREE.Vector3(f.pos.x + F.x * d, 0, f.pos.z + F.z * d);
            zones.push({ center, r });
            createMistZone(world, f, { center: () => center, radius: r, duration: a.duration, slow: a.enemySlow, eatsProjectiles: a.eatsProjectiles, color: a.color, density: (a.smokeIntensity ?? 1) * 1.4 });
          });
        }
        tl.add(0.25 + n * 0.08, () => gust.stop());
        const D = C.debuff;
        if (D) {
          f.addBuff({
            type: 'smokeCone', time: a.duration + 0.6, duration: a.duration + 0.6, hidden: true,
            onTick() {
              const o = f.opponent;
              if (!o || o.state === 'ko') return;
              if (!zones.some((z) => distXZ(o.pos, z.center) < z.r + (o.radius || 0.4))) return;
              const old = o.findBuff('smoked');
              if (old) { old.time = Math.max(old.time, D.linger); return; }
              o.addBuff({ type: 'smoked', name: D.label || 'ESFUMAÇADO', time: D.linger, duration: D.linger, mult: D.damageMult, affects: ['melee', 'ranged', 'ability'], atkSpeed: D.atkSpeed, takenMult: D.takenMult });
              o.notify(D.label || 'ESFUMAÇADO', true);
            },
          });
        }
        tl.end(0.25 + n * 0.08 + 0.2);
        return seqFrom(tl, { cancel: () => gust.stop() });
      }
      tl.add(0.4, () => {
        breath.stop();
        const center = new THREE.Vector3(f.pos.x + F.x * a.distance, 0, f.pos.z + F.z * a.distance);
        createMistZone(world, f, { center: () => center, radius: a.radius, duration: a.duration, slow: a.enemySlow, enemyRegen: a.enemyRegen, eatsProjectiles: a.eatsProjectiles, color: a.color, density: a.smokeIntensity ?? 1 });
      });
      tl.end(0.7);
      return seqFrom(tl, { cancel: () => breath.stop() });
    },
  },

  // ------------------------------------------------------------------ ARTHUR
  // Rebirth: a arma fica temporariamente amaldiçoada (estado da arma).
  weaponState: {
    start(f, a, world) {
      if (f.findBuff('weaponState')) {
        f.notify('REBIRTH JÁ ATIVO');
        return null;
      }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('rebirth', { restart: true, duration: 0.9 });
      world.audio.play('rebirth');
      const body = world.fx.emitter({
        rate: 70,
        follow: () => new THREE.Vector3(f.pos.x + (Math.random() - 0.5) * 0.6, f.pos.y + Math.random() * 1.8, f.pos.z + (Math.random() - 0.5) * 0.6),
        particle: { color: a.color, speed: 1.5, up: 1.2, spread: 0.3, life: 0.5, size: 0.2 },
      });
      tl.add(0.3, () => {
        for (let i = 0; i < 6; i++) {
          const c = f.chestPos();
          world.fx.lightning(c, c.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2)), { color: a.color, life: 0.25 });
        }
      });
      tl.add(0.65, () => {
        body.stop();
        const back = () => f.rig.sockets.back.getWorldPosition(new THREE.Vector3());
        const runes = world.fx.runes(() => {
          const muzzle = f.rig.props.sniperHand && f.rig.props.sniperHand.visible ? f.rig.muzzle.getWorldPosition(new THREE.Vector3()) : back();
          return muzzle;
        }, { color: a.color, count: 6, radius: 0.5, shape: 'skull', size: 0.24 });
        const arma = f.rig.props.sniperHand && f.rig.props.sniperHand.userData.rebirth; // os raios agarrados no cano enquanto dura
        if (arma) arma(true);
        f.rig.showProp('eyes', true);
        world.fx.flash(back(), { color: a.color, size: 2.5, life: 0.2 });
        let tick = 0;
        f.addBuff({
          type: 'weaponState',
          name: 'REBIRTH',
          shots: a.shots,
          bonusDamage: a.bonusDamage,
          time: a.duration,
          duration: a.duration,
          projectile: a.projectile,
          onTick(dt) {
            tick += dt;
            if (tick > 0.12) {
              tick = 0;
              const p = back();
              world.fx.lightning(p, p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.9)), { color: a.color, life: 0.08 });
            }
          },
          onEnd() {
            runes.stop();
            if (arma) arma(false);
            f.rig.showProp('eyes', false);
            world.fx.burst(back(), { count: 16, color: a.color, speed: 2, life: 0.4, size: 0.2 });
          },
        });
      });
      tl.end(0.9);
      return seqFrom(tl, { cancel: () => body.stop() });
    },
  },

  // ------------------------------------------------------------------ AGHATA
  // Descarnar: ritual de Sangue que arranca a pele e abre a carne do alvo à distância (sem raio: a carne abre sozinha).
  ritualCuts: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('point', { restart: true, duration: a.windup + 0.35 });
      const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
      const glow = world.fx.emitter({ rate: 80, follow: hand, particle: { color: a.color, speed: 1, spread: 0.6, life: 0.35, size: 0.22, jitter: 0.1 } });
      f.glowTint = { color: a.color, base: 0.12 };
      world.audio.play('ritual', { volume: 0.6 });
      const parts = splitDamage(a.damage, Array(a.cuts).fill(1));
      let connected = false;
      tl.add(a.windup, () => {
        glow.stop();
        f.glowTint = null;
        connected = inCone(f, opp, a.range, a.arc) && !opp.isInvulnerable();
        world.audio.play('descarnar');
        if (connected) rawFlesh(world, opp, { base: 0.35, time: a.cuts * a.interval + 1 });
        else world.fx.burst(hand(), { count: 10, color: 0x5a0008, kind: 'debris', speed: 1.5, life: 0.5, size: 0.08, gravity: 9 }); // errou: o sangue escorre da mão
      });
      for (let i = 0; i < a.cuts; i++) {
        tl.add(a.windup + 0.05 + i * a.interval, () => {
          if (!connected || opp.state === 'ko') return;
          const joints = ['sp', 'hd', 'sL', 'sR', 'eL', 'eR', 'lL', 'lR', 'kL', 'kR'];
          const j = opp.rig.joints[joints[(i * 3 + 1) % joints.length]];
          const p = fleshCut(world, j, { life: 2 });
          const last = i === a.cuts - 1;
          applyHit(world, f, opp, {
            damage: parts[i], kind: 'ability', reaction: last, knockback: 2, hitstun: 0.45,
            sound: 'bladeHit', color: a.color, scale: 0.6, ignoreInvuln: !last, pos: p,
          });
          if (!last && opp.state !== 'ko' && opp.state !== 'block') opp.anim.play('hit', { restart: true });
          // a.bleed: a HEMORRAGIA SEVERA do Descarnar (cânone: o alvo segue sangrando depois dos cortes) — o Xande
          if (last && a.bleed && opp.state !== 'ko') { opp.applyBleed(a.bleed, f); opp.notify(a.label || 'HEMORRAGIA SEVERA', true); }
        });
      }
      tl.end(a.windup + 0.05 + a.cuts * a.interval + 0.15);
      return seqFrom(tl, { cancel: () => { glow.stop(); f.glowTint = null; } });
    },
  },

  // SUGADA MORTAL (Gal Sal, cânone: "retira permanentemente 2 pontos da constituição de seu alvo"; ele sabe o ritual mas
  // nunca o usou na série — o efeito no jogo é PROPOSTA): a mão aberta puxa um fio dourado do peito do alvo; se pega,
  // a VIDA MÁXIMA dele cai a.maxCut (fração) até o fim do round — acumula até a.stacks vezes — e leva a.damage
  vitalDrain: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('point', { restart: true, duration: a.windup + 0.5 });
      const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
      const glow = world.fx.emitter({ rate: 70, follow: hand, particle: { color: a.color, speed: 0.8, spread: 0.5, life: 0.4, size: 0.2, jitter: 0.1 } });
      f.glowTint = { color: a.color, base: 0.12 };
      world.audio.play('ritual', { volume: 0.6, pitch: 0.8 });
      let thread = null;
      let sip = null;
      const drop = () => { thread?.stop(); sip?.stop(); thread = sip = null; };
      tl.add(a.windup, () => {
        glow.stop();
        f.glowTint = null;
        if (!opp || !inCone(f, opp, a.range, a.arc) || opp.isInvulnerable() || opp.state === 'ko') {
          world.fx.burst(hand(), { count: 12, color: a.color, speed: 1.6, life: 0.4, size: 0.1 });
          return;
        }
        thread = world.fx.chain(() => opp.chestPos(), hand, { links: 16, sag: 0.12, rope: true, color: a.color, glow: 0x7a5a10, thick: 0.012, twist: 0.02 });
        world.audio.play('descarnar', { pitch: 1.3 });
        applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, reaction: true, hitstun: 0.6, knockback: 0, sound: 'bladeHit', color: a.color, scale: 0.7 });
        if (opp.state === 'ko') return;
        const n = opp.vitalDrained || 0;
        if (n < a.stacks) {
          opp.vitalDrained = n + 1;
          const cut = Math.round((opp.baseMaxHealth ?? opp.maxHealth) * a.maxCut);
          if (opp.baseMaxHealth == null) opp.baseMaxHealth = opp.maxHealth;
          opp.maxHealth = Math.max(1, opp.maxHealth - cut);
          opp.health = Math.min(opp.health, opp.maxHealth);
          opp.notify(`${a.label} · −${cut} VIDA MÁX.`, true);
        } else opp.notify(a.label, true);
        sip = world.fx.emitter({ rate: 60, follow: () => opp.chestPos(), particle: { color: a.color, speed: 2, spread: 0.4, life: 0.5, size: 0.16, jitter: 0.1 } });
      });
      tl.add(a.windup + 0.5, drop);
      tl.end(a.windup + 0.6);
      return seqFrom(tl, { cancel: () => { glow.stop(); f.glowTint = null; drop(); } });
    },
  },

  // AMALDIÇOAR ARMA: a arma fica coberta pelo ELEMENTO do ritual (textura própria de cada um) e os golpes levam o efeito
  // dele. a.adaptive (Xande, o ocultista que amaldiçoa com vários elementos): escolhe o elemento que SUPERA o do
  // adversário de agora (Sangue → Morte, Morte → Energia, Energia → Conhecimento, Conhecimento → Sangue); contra quem
  // está fora do ciclo usa a.element. Efeitos (damage.js): Sangue sangra; Morte apodrece (dano contínuo) e deixa lento
  // por um instante; Conhecimento drena a sanidade; Energia às vezes descarrega um choque extra. Os golpes físicos da
  // arma amaldiçoada também levam a vantagem do elemento.
  curseWeapon: {
    start(f, a, world) {
      if (f.findBuff('curse')) {
        f.notify('ARMA JÁ AMALDIÇOADA');
        return null;
      }
      const el = pickCurseElement(f, a);
      const C = CURSE_ELEMENTS[el] || CURSE_ELEMENTS.sangue;
      const color = a.adaptive || !a.color ? C.color : a.color;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('concentrate', { restart: true, duration: 0.6 });
      world.audio.play('ritual', { volume: 0.5 });
      const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
      // o elemento sobe do chão em espiral até a arma
      const swirl = world.fx.emitter({
        rate: 90,
        follow: () => {
          const t = performance.now() / 120;
          return new THREE.Vector3(f.pos.x + Math.sin(t) * 0.7, f.pos.y + 0.2 + (t % 1) * 1.2, f.pos.z + Math.cos(t) * 0.7);
        },
        particle: { color, kind: el === 'morte' ? 'smoke' : undefined, speed: 0.8, up: 1.2, spread: 0.2, life: 0.5, size: 0.18 },
      });
      tl.add(0.5, () => {
        swirl.stop();
        world.fx.burst(hand(), { count: 30, color, speed: 4, life: 0.5, size: 0.2 });
        world.fx.flash(hand(), { color, size: 1.4, life: 0.15 });
        applyWeaponCurse(world, f, el, { duration: a.duration, props: a.props || ['knife', 'knifeThrow'], bleed: a.bleed, announce: a.adaptive });
      });
      tl.end(0.6);
      return seqFrom(tl, { cancel: () => swirl.stop() });
    },
  },

  // ------------------------------------------------------------------ INJUSTIÇA
  // Corrente: prende no inimigo e puxa o PRÓPRIO Injustiça até ele (aproximação).
  chainSelfPull: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || distXZ(f.pos, opp.pos) > a.range) {
        f.notify('ALVO FORA DE ALCANCE');
        return null;
      }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('chain_throw', { restart: true, duration: 0.4 });
      world.audio.play('chainThrow');
      const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
      const tip = hand();
      let phase = 'throw';
      let t = 0;
      const chain = world.fx.chain(hand, () => tip.clone(), { links: 30, sag: 0.08 });
      const finish = () => { chain.stop(); f.vel.set(0, 0, 0); };
      return {
        update(dt) {
          t += dt;
          if (phase === 'throw') {
            const goal = opp.chestPos();
            const dir = goal.clone().sub(tip);
            const step = a.chainSpeed * dt;
            if (dir.length() <= step + 0.3) {
              if (opp.isInvulnerable() || opp.state === 'ko') { phase = 'retract'; t = 0; return false; }
              phase = 'fly';
              t = 0;
              world.audio.play('chainPull');
              f.anim.play('chain_fly', { restart: true });
              world.fx.burst(goal, { count: 14, color: a.color, speed: 4, life: 0.3, size: 0.2 });
            } else tip.addScaledVector(dir.normalize(), step);
            if (t > 1) { phase = 'retract'; t = 0; }
            return false;
          }
          if (phase === 'fly') {
            tip.copy(opp.chestPos());
            f.yaw = yawTo(f.pos, opp.pos);
            const F = forwardFromYaw(f.yaw);
            f.vel.x = F.x * a.flySpeed;
            f.vel.z = F.z * a.flySpeed;
            world.fx.burst(f.chestPos(), { count: 2, color: a.color, speed: 1, life: 0.25, size: 0.3 });
            if (distXZ(f.pos, opp.pos) <= 1.5 || t > 0.8) {
              f.vel.set(0, 0, 0);
              chain.stop();
              f.anim.play('dual_cross', { restart: true, duration: 0.42 });
              world.audio.play('blade');
              world.fx.slash(opp.chestPos(), f.yaw, { color: a.color, radius: 1.8, roll: 0.8, life: 0.3 });
              world.fx.slash(opp.chestPos(), f.yaw, { color: a.color, radius: 1.8, roll: -0.8, flip: true, life: 0.3 });
              applyHit(world, f, opp, { damage: a.damage, kind: 'ability', knockback: 1.5, hitstun: a.hitstun, sound: 'bladeHit', dir: F.clone() });
              phase = 'recover';
              t = 0;
            }
            return false;
          }
          if (phase === 'retract') {
            const back = hand().sub(tip);
            if (back.length() < 0.5 || t > 0.5) { finish(); return true; }
            tip.addScaledVector(back.normalize(), a.chainSpeed * dt);
            return false;
          }
          if (phase === 'recover') return t > 0.3;
          return true;
        },
        cancel: finish,
      };
    },
  },

  // ------------------------------------------------------------------ KIAN
  // Teletransporte: some numa distorção e reaparece numa posição válida.
  blink: {
    start(f, a, world) {
      const opp = f.opponent;
      const dir = f.moveInputWorld(new THREE.Vector3());
      let want;
      // a.away (Caíto — Covardia): foge sempre para longe do adversário, não importa a direção apertada
      if (a.away && opp) dir.set(f.pos.x - opp.pos.x, 0, f.pos.z - opp.pos.z);
      if (dir.length() > 0.3) {
        dir.normalize();
        want = { x: f.pos.x + dir.x * a.distance, z: f.pos.z + dir.z * a.distance };
      } else if (opp) {
        // sem direção: surge ao lado do adversário
        const side = yawTo(opp.pos, f.pos) + Math.PI / 2;
        want = { x: opp.pos.x + Math.sin(side) * a.flankDistance, z: opp.pos.z + Math.cos(side) * a.flankDistance };
      } else {
        want = { x: f.pos.x, z: f.pos.z };
      }
      const others = opp ? [{ x: opp.pos.x, z: opp.pos.z, r: 0.6 }] : [];
      const spot = findFreeSpotNear(world.arena, want.x, want.z, { radius: f.radius, others });
      if (!spot) {
        f.notify('SEM ESPAÇO');
        return null;
      }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('vanish', { restart: true, duration: a.vanishTime });
      world.audio.play('blink');
      world.fx.distort(f.chestPos(), { color: a.color, radius: 1.8, life: 0.35 });
      f.invuln = a.vanishTime + 0.12;
      // rastro no ponto de partida, com a cara de quem some (a.residue): sigilos dourados (Kian), fumaça das faixas (Fantasma)
      const origin = new THREE.Vector3(f.pos.x, 0.06, f.pos.z);
      if (a.residue === 'sigil') {
        world.fx.ring(origin, { color: a.color, radius: 0.9, life: 1.2 });
        world.fx.ring(origin, { color: a.color, radius: 0.5, life: 1.0 });
        world.fx.burst(origin.clone().setY(0.4), { count: 26, color: a.color, speed: 0.6, up: 1.2, life: 1.1, size: 0.08 });
      } else if (a.residue === 'glitch') {
        // Salto Fantasma (Rubens): a estática elétrica rosa, azul, ciano e verde que fica onde ele estava
        for (const c of [0xff4ab0, 0x3a6aff, 0x4ae0ff, 0x4aff8a]) {
          world.fx.burst(origin.clone().setY(0.9), { count: 10, color: c, speed: 2.4, up: 0.6, life: 0.5, size: 0.1 });
          world.fx.tracer(origin.clone().setY(0.3 + Math.random() * 1.4), origin.clone().set(origin.x + (Math.random() - 0.5) * 1.4, 0.3 + Math.random() * 1.4, origin.z + (Math.random() - 0.5) * 1.4), { color: c, life: 0.25, width: 0.02 });
        }
      } else if (a.residue === 'smoke') {
        world.fx.burst(origin.clone().setY(0.9), { count: 30, color: 0x0e0c12, kind: 'smoke', speed: 0.5, up: 0.4, life: 1.3, size: 0.6, grow: 0.8 });      } else if (a.residue === 'feathers') {
        // Voo do Corvo (Bran, O Inquebrável): a revoada de penas escuras e cinza-azuladas caindo devagar onde ele estava
        for (const c of [0x14141a, 0x5a6a76, 0x2a2e38]) world.fx.burst(origin.clone().setY(1.1), { count: 14, color: c, speed: 2.2, up: 1.4, life: 1.2, size: 0.16, gravity: 1.2, drag: 1.5 });
      } else if (a.residue === 'leaves') {
        // Capa de Folhas (Mael, Herói da Vigília): o redemoinho de folhas secas caindo onde ele estava
        for (const c of [0x8a6a2a, 0xb0903a, 0x5a4a1e]) world.fx.burst(origin.clone().setY(1.1), { count: 14, color: c, speed: 2.6, up: 1.6, life: 1.3, size: 0.14, gravity: 1.1, drag: 1.5 });
      } else if (a.residue === 'mist') {
        // Passo do Morto (Gwayne, O Morto que Caminha): a NÉVOA AZUL do Samhain fica rasteira onde ele estava
        world.fx.burst(origin.clone().setY(0.5), { count: 26, color: 0x6a8ac8, kind: 'smoke', speed: 0.7, up: 0.2, life: 1.4, size: 0.7, grow: 1.0 });
        world.fx.burst(origin.clone().setY(1.0), { count: 12, color: 0xa8c8ff, speed: 1.4, up: 0.8, life: 0.8, size: 0.1 });
      }
      tl.add(a.vanishTime * 0.6, () => f.setVisible(false));
      tl.add(a.vanishTime, () => {
        f.pos.set(spot.x, 0, spot.z);
        if (opp) f.yaw = yawTo(f.pos, opp.pos);
        f.setVisible(true);
        world.fx.distort(f.chestPos(), { color: a.color, radius: 2.2, life: 0.4 });
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: 2.2, life: 0.35 });
        world.fx.burst(f.chestPos(), { count: 20, color: a.color, speed: 5, life: 0.35, size: 0.2 });
        f.anim.play('idle', { restart: true, blend: 0.05 });
        // a.strike (Kian): surge do lado do adversário já socando
        if (a.strike && opp && opp.state !== 'ko' && distXZ(f.pos, opp.pos) - opp.radius <= a.strike.range) {
          f.anim.play(a.strike.anim || 'dash_punch', { restart: true, duration: 0.3 });
          world.audio.play('swing');
          world.after(0.12, () => {
            if (opp.state === 'ko' || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > a.strike.range + 0.4) return;
            const r = applyHit(world, f, opp, { damage: a.strike.damage, kind: 'ability', element: f.def.element, knockback: 1.6, hitstun: 0.45, sound: 'heavyPunch', color: a.color, scale: 1.2, dir: new THREE.Vector3().subVectors(opp.pos, f.pos).setY(0).normalize() });
            if (typeof r === 'number' && a.strike.script) inscribe(world, f, opp, a.strike.script);
          });
        }
      });
      tl.end(a.vanishTime + (a.strike ? 0.45 : 0.15));
      // a.recastWindow (Kian de Calamidade: ele se teleporta sem esforço): depois deste salto, um SEGUNDO sai de graça
      // apertando de novo dentro da janela (Fighter.useAbility chama recast enquanto a habilidade recarrega)
      if (a.recastWindow && !a._second) f.blinkRecast = { until: world.time + a.recastWindow, id: a.id };
      return seqFrom(tl, { cancel: () => f.setVisible(true), cancelable: () => tl.time > a.vanishTime + 0.02 });
    },
    recast(f, a, world) {
      const r = f.blinkRecast;
      if (!r || r.id !== a.id || world.time > r.until) return null;
      f.blinkRecast = null;
      return ABILITY_TYPES.blink.start(f, { ...a, _second: true }, world);
    },
  },

  // LEVITAÇÃO (Kian, cânone: move objetos erguendo a mão): pedras sobem do chão e giram em volta dele; depois voam,
  // uma a cada a.interval, para onde o alvo ESTÁ naquele instante (dá para defender ou sair da frente).
  levitation: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      const total = a.windup + a.stones * a.interval + a.recovery;
      f.anim.play('point', { restart: true, duration: total });
      world.audio.play('fearGaze', { volume: 0.5, pitch: 1.8 });
      const col = a.color ?? 0xffd88a;
      const mat = new THREE.MeshStandardMaterial({ color: 0x6a6460, roughness: 0.95, emissive: col, emissiveIntensity: 0.08 });
      const stones = [];
      for (let i = 0; i < a.stones; i++) {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + (i % 3) * 0.04, 0), mat);
        m.userData = { ang: (i / a.stones) * Math.PI * 2, r: 1.1 + (i % 2) * 0.25, h: 1.3 + (i % 3) * 0.3, flying: false, done: false, vel: new THREE.Vector3() };
        m.position.set(f.pos.x + Math.sin(m.userData.ang) * m.userData.r, 0.1, f.pos.z + Math.cos(m.userData.ang) * m.userData.r);
        world.scene.add(m);
        stones.push(m);
        world.fx.play('FX_DUST', m.position, { scale: 0.4 });
      }
      let t = 0;
      world.addTicker({
        update(dt) {
          t += dt;
          for (const m of stones) {
            const u = m.userData;
            if (u.done) continue;
            if (u.falling) {
              // interrompido: a pedra que ainda não tinha saído perde a força e cai
              u.vel.y -= 22 * dt;
              m.position.addScaledVector(u.vel, dt);
              m.rotation.x += dt * 6;
              if (m.position.y <= 0.12) {
                u.done = true;
                world.fx.burst(m.position, { count: 8, color: 0x6a6460, speed: 2.4, life: 0.35, size: 0.1, gravity: 9 });
                world.scene.remove(m);
                m.geometry.dispose();
              }
              continue;
            }
            if (!u.flying) {
              // sobem e giram em volta da mão erguida
              u.ang += dt * 3.4;
              const rise = Math.min(1, t / a.windup);
              m.position.set(f.pos.x + Math.sin(u.ang) * u.r, f.pos.y + 0.1 + (u.h - 0.1) * rise + Math.sin(t * 5 + u.ang) * 0.05, f.pos.z + Math.cos(u.ang) * u.r);
              m.rotation.x += dt * 2;
              m.rotation.y += dt * 3;
              continue;
            }
            m.position.addScaledVector(u.vel, dt);
            m.rotation.x += dt * 12;
            u.life -= dt;
            if (Math.random() < 0.5) world.fx.burst(m.position, { count: 1, color: col, speed: 0.2, life: 0.25, size: 0.08 });
            const c = opp.chestPos();
            if (opp.state !== 'ko' && !opp.isInvulnerable() && m.position.distanceTo(c) < 0.75) {
              const hitRes = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: f.def.element, knockback: 0.8, hitstun: 0.28, sound: 'impact', color: col, scale: 0.8, dir: u.vel.clone().setY(0).normalize() });
              if (typeof hitRes === 'number' && a.script) inscribe(world, f, opp, a.script); // cada pedra deixa uma marca da Escrita
              u.done = true;
            } else if (u.life <= 0 || m.position.y < 0.05) u.done = true;
            if (u.done) {
              world.fx.burst(m.position, { count: 10, color: 0x6a6460, speed: 3, life: 0.4, size: 0.1, gravity: 9 });
              world.scene.remove(m);
              m.geometry.dispose();
            }
          }
          return stones.every((m) => m.userData.done) || t > total + 3;
        },
        dispose() {
          for (const m of stones) if (!m.userData.done) { world.scene.remove(m); m.geometry.dispose(); }
          mat.dispose();
        },
      });
      // uma a uma, as pedras partem para onde o alvo está agora
      for (let i = 0; i < a.stones; i++) {
        tl.add(a.windup + i * a.interval, () => {
          const m = stones[i];
          if (!m || m.userData.done) return;
          const to = opp.chestPos();
          m.userData.vel.subVectors(to, m.position).normalize().multiplyScalar(a.speed);
          m.userData.life = a.range / a.speed;
          m.userData.flying = true;
          world.audio.play('swing', { volume: 0.4, pitch: 1.3 });
        });
      }
      tl.end(total);
      // interrompido (apanhou, foi agarrado, caiu...): as pedras que ainda giravam caem na hora — as que já partiram
      // seguem o voo
      const drop = () => {
        for (const m of stones) {
          const u = m.userData;
          if (u.done || u.flying) continue;
          u.falling = true;
          u.vel.set((Math.random() - 0.5) * 1.5, 1.2, (Math.random() - 0.5) * 1.5);
        }
      };
      return seqFrom(tl, { cancel: drop });
    },
  },

  // Transcendência: exposição total; golpes físicos atravessam a defesa por alguns segundos.
  transcend: {
    start(f, a, world) {
      if (f.findBuff('transcend')) {
        f.notify('JÁ EM TRANSCENDÊNCIA');
        return null;
      }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('charge_fists', { restart: true, duration: 0.7 });
      world.audio.play('rebirth', { volume: 0.7 });
      world.fx.distort(f.chestPos(), { color: a.color, radius: 2.4, life: 0.5 });
      tl.add(0.45, () => {
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: 4, life: 0.6 });
        world.fx.burst(f.chestPos(), { count: 50, color: a.color, speed: 7, life: 0.6, size: 0.25 });
        world.screenFlash && world.screenFlash('#fff2c8', 0.06);
        const glow = world.fx.emitter({
          rate: 50,
          follow: () => new THREE.Vector3(f.pos.x + (Math.random() - 0.5) * 0.8, f.pos.y + Math.random() * 1.9, f.pos.z + (Math.random() - 0.5) * 0.8),
          particle: { color: a.color, speed: 0.6, up: 1.2, spread: 0.3, life: 0.5, size: 0.14 },
        });
        f.buffTint = { color: a.color, base: 0.3 };
        f.addBuff({
          type: 'transcend',
          name: 'TRANSCENDÊNCIA',
          time: a.duration,
          duration: a.duration,
          noRegen: true, // transcender cobra sanidade: não regenera enquanto dura...
          onEnd() { glow.stop(); f.buffTint = null; f.drainEnergy(a.endDrain || 0); }, // ...e drena no fim
        });
      });
      tl.end(0.7);
      return seqFrom(tl);
    },
  },

  // Lâmina do Medo: manifestação translúcida na mão para um golpe devastador.
  fearBlade: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp && distXZ(f.pos, opp.pos) < 8) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'fear_blade', { restart: true, duration: a.duration });
      world.audio.play('fearGaze', { volume: 0.6 });
      f.rig.showProp('fearBlade', true);
      const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
      // a.melody (Kian de Calamidade — cânone: a lâmina "ecoa uma melodia impossível no ambiente"): enquanto prepara, anéis
      // de som translúcidos saem da mão em ondas e a nota sobe em tom
      if (a.melody) {
        const waves = Math.max(3, Math.round(a.active[0] / 0.1));
        for (let i = 0; i < waves; i++) {
          tl.add((i / waves) * a.active[0], () => {
            const p = hand();
            world.fx.ring(p, { color: a.color, radius: 0.5 + i * 0.12, life: 0.45, vertical: true, yaw: f.yaw, inner: 0.9, opacity: 0.55 });
            world.fx.ring(p, { color: a.color, radius: 0.4 + i * 0.1, life: 0.45, vertical: true, yaw: f.yaw + Math.PI / 2, inner: 0.9, opacity: 0.4 });
            world.audio.play('fearGaze', { volume: 0.25, pitch: 1.4 + i * 0.12 });
          });
        }
      }
      const aura = world.fx.emitter({ rate: 70, follow: hand, particle: { color: a.color, speed: 1, spread: 0.6, life: 0.4, size: 0.25 } });
      let hit = false;
      tl.each((time) => {
        // avanço curto durante o golpe
        if (time > a.active[0] - 0.1 && time < a.active[1]) {
          const F = forwardFromYaw(f.yaw);
          const close = opp && distXZ(f.pos, opp.pos) < 1.2;
          f.vel.x = close ? 0 : F.x * 7;
          f.vel.z = close ? 0 : F.z * 7;
        } else {
          f.vel.x = 0;
          f.vel.z = 0;
        }
        if (!hit && time >= a.active[0] && time <= a.active[1] && opp && opp.state !== 'ko') {
          const d = distXZ(f.pos, opp.pos) - opp.radius;
          if (d <= a.range && Math.abs(angleDiff(f.yaw, yawTo(f.pos, opp.pos))) <= (a.arc * DEG) / 2) {
            hit = true;
            const res = applyHit(world, f, opp, {
              damage: a.damage, kind: 'ability', guardBreak: true, element: 'medo', knockback: 9, launch: true, hitstun: a.hitstun,
              sound: 'fearBlade', color: a.color, scale: 2.2, dir: forwardFromYaw(f.yaw),
            });
            if (typeof res === 'number' && res > 0) world.fx.distort(opp.chestPos(), { color: a.color, radius: 2.6, life: 0.45 });
            // a.dying (Kian de Calamidade — cânone: "ao perfurar um alvo deixa o mesmo MORRENDO no mesmo instante"):
            // o alvo fica MORRENDO — sangra medo por alguns segundos e a sanidade dele não regenera
            if (a.dying && typeof res === 'number' && res > 0 && opp.state !== 'ko') {
              opp.applyBleed({ dps: a.dying.dps, duration: a.dying.duration, color: a.color }, f);
              const old = opp.findBuff('dying');
              if (old) old.time = a.dying.duration;
              else opp.addBuff({ type: 'dying', name: 'MORRENDO', time: a.dying.duration, duration: a.dying.duration, noRegen: true });
              opp.notify('MORRENDO', true);
            }
          }
        }
      });
      tl.add(a.active[0], () => {
        world.audio.play('fearBlade');
        world.fx.slash(f.chestPos(), f.yaw, { color: a.color, radius: 2.6, arc: 2.8, life: 0.4, width: 0.6, roll: 0.4 });
        world.fx.slash(f.chestPos(), f.yaw, { color: 0x000000, radius: 2.4, arc: 2.6, life: 0.3, width: 0.25, roll: 0.4 });
      });
      tl.add(a.active[1] + 0.1, () => { f.rig.showProp('fearBlade', false); aura.stop(); });
      // errar deixa o Kian exposto por mais tempo
      tl.end(a.duration + a.whiffRecovery);
      return {
        update: (dt) => {
          const done = tl.update(dt);
          return done || (hit && tl.time >= a.duration);
        },
        cancel: () => { f.rig.showProp('fearBlade', false); aura.stop(); },
      };
    },
  },
};

// ------------------------------------------------------------------ NOVAS (cânone)
Object.assign(ABILITY_TYPES, {
  // Kaiser — Dissipar Espíritos "Acácia": chuva de pequenas flores roxas sobre o alvo.
  flowerRain: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || distXZ(f.pos, opp.pos) > a.range) {
        f.notify('ALVO LONGE DEMAIS');
        return null;
      }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'cast_up', { restart: true, duration: a.castTime + 0.25 }); // a.anim: a Amalia atira para o alto
      world.audio.play(a.sound || 'rebirth', { volume: 0.5, pitch: 1.4 });
      const center = new THREE.Vector3(opp.pos.x, 0, opp.pos.z);
      // a.warn (Amalia): a ÁREA aparece em volta do alvo e fica marcada o tempo da subida das flechas — dá para sair do
      // círculo ou defender antes que elas caiam
      const warn = a.warn ?? 0;
      world.fx.ring(new THREE.Vector3(center.x, 0.06, center.z), { color: a.color, radius: a.radius, life: a.castTime + 0.2 });
      if (warn) {
        // a ÁREA fica marcada no chão (borda forte + fundo fraco, pulsando cada vez mais rápido) até a chuva acabar
        const total = a.castTime + warn + 0.35 + a.hits * a.interval;
        const area = new THREE.Group();
        const edgeMat = new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
        const fillMat = edgeMat.clone();
        area.add(new THREE.Mesh(new THREE.RingGeometry(a.radius * 0.92, a.radius, 48), edgeMat));
        area.add(new THREE.Mesh(new THREE.CircleGeometry(a.radius * 0.92, 48), fillMat));
        area.rotation.x = -Math.PI / 2;
        area.position.set(center.x, 0.05, center.z);
        area.renderOrder = 2;
        world.scene.add(area);
        let at = 0;
        world.addTicker({
          update(dt) {
            at += dt;
            const fade = Math.min(1, at * 5) * Math.min(1, (total - at) / 0.3);
            const falling = at > a.castTime + warn;
            const pulse = 0.5 + 0.5 * Math.sin(at * (falling ? 10 : 4 + at * 6));
            edgeMat.opacity = fade * (0.6 + 0.4 * pulse);
            fillMat.opacity = fade * (falling ? 0.22 : 0.08 + 0.1 * pulse);
            return at >= total;
          },
          // sai também na troca de round (World descarta os tickers)
          dispose() {
            world.scene.remove(area);
            area.children.forEach((c) => c.geometry.dispose());
            edgeMat.dispose();
            fillMat.dispose();
          },
        });
      }
      let rain = null;
      // a.flowers (Kaiser, cânone): a polaroide com o Símbolo na mão erguida; os olhos abrem ROXOS e ele sussurra
      // "Acácia." — aí as flores de verdade envolvem o alvo (fx/acacia.js)
      if (a.flowers) {
        showPolaroid(world, f, a.castTime + 0.2, a.color);
        const head = () => (f.rig.joints.hd ? f.rig.joints.hd.getWorldPosition(new THREE.Vector3()) : f.chestPos()).add(new THREE.Vector3(0, 0.1, 0));
        tl.add(a.castTime * 0.6, () => {
          const eyes = world.fx.emitter({ rate: 30, follow: head, particle: { color: a.color, speed: 0.3, spread: 0.15, life: 0.35, size: 0.1 } });
          world.after(0.6, () => eyes.stop());
        });
      }
      tl.add(a.castTime, () => {
        if (a.flowers) {
          f.notify('"ACÁCIA."', true);
          return;
        }
        world.fx.flash(f.chestPos(), { color: a.color, size: 1.6, life: 0.15 });
        // a salva para o céu (as flechas sobem e somem lá em cima)
        if (warn) {
          const from = f.chestPos().add(new THREE.Vector3(0, 0.3, 0));
          for (let i = 0; i < 3; i++) world.fx.tracer(from, from.clone().add(new THREE.Vector3((i - 1) * 0.8, 14, 0)), { color: a.color, life: 0.35, width: 0.05 });
        }
      });
      // a queda é agendada no mundo: com o aviso, quem lançou já volta a agir enquanto as flechas sobem
      const fall = () => {
        rain = a.flowers ? acaciaStorm(world, {
          center: () => center,
          wrap: () => (opp.state !== 'ko' && distXZ(opp.pos, center) <= a.radius + opp.radius ? opp : null),
          radius: a.radius, duration: 0.15 + a.hits * a.interval, rate: 120, color: a.color,
        }) : world.fx.emitter({
          rate: 120,
          follow: () => {
            const ang = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random()) * a.radius;
            return new THREE.Vector3(center.x + Math.sin(ang) * r, 4 + Math.random() * 1.5, center.z + Math.cos(ang) * r);
          },
          particle: { color: a.color, speed: 0.4, up: -5, spread: 0.2, life: 0.9, size: 0.16, gravity: 2 },
        });
        // a chuva continua sozinha depois que o Kaiser volta a agir
        for (let i = 0; i < a.hits; i++) {
          world.after(0.15 + i * a.interval, () => {
            if (opp.state === 'ko' || distXZ(opp.pos, center) > a.radius + opp.radius) return;
            applyHit(world, f, opp, {
              // a.vsElement (Kaiser — Acácia, cânone: "grande dano em entidades formadas pelo Elemento de Energia"): o dano
              // multiplica contra quem é daquele elemento
              damage: (a.damage / a.hits) * ((a.vsElement && a.vsElement[opp.def.element]) || 1), kind: 'ability', knockback: 0.6, hitstun: 0.28, sound: 'clawHit',
              // com o aviso (Amalia), as flechas vêm de quem atirou: de frente para ela, a defesa segura
              color: a.color, scale: 0.8, dir: warn ? undefined : new THREE.Vector3().subVectors(opp.pos, center).setY(0).normalize(), hitstop: 0.03,
            });
          });
        }
        world.after(0.35 + a.hits * a.interval, () => rain && rain.stop());
      };
      tl.add(a.castTime, () => (warn ? world.after(warn, fall) : fall()));
      tl.add(a.castTime + 0.2, () => f.anim.play('idle', { blend: 0.1 }));
      tl.end(a.castTime + 0.3);
      return seqFrom(tl, { cancel: () => rain && rain.stop() });
    },
  },

  // Arthur — Paralisia de Sangue "Dystopia": suja o símbolo com o próprio sangue e paralisa o alvo.
  bloodParalysis: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      payHealth(f, a.healthCost);
      f.anim.play('gaze', { restart: true, duration: a.windup + a.recovery });
      world.audio.play('bloodClaw', { volume: 0.8 });
      const head = () => f.rig.joints.hd.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.12, 0));
      const eyes = world.fx.emitter({ rate: 40, follow: head, particle: { color: a.color, speed: 0.4, spread: 0.2, life: 0.3, size: 0.12 } });
      tl.add(a.windup, () => {
        eyes.stop();
        world.fx.flash(head(), { color: a.color, size: 1.4, life: 0.2 });
        world.screenFlash && world.screenFlash('#5a0008', 0.05);
        if (inCone(f, opp, a.range, a.arc) && !opp.isInvulnerable()) {
          opp.stun(a.stun, 'stagger');
          const p = opp.chestPos();
          world.fx.ring(p, { color: a.color, radius: 1.6, life: 0.6, vertical: true, yaw: f.yaw });
          world.fx.ring(new THREE.Vector3(opp.pos.x, 0.06, opp.pos.z), { color: a.color, radius: 1.4, life: a.stun });
          world.fx.burst(p, { count: 24, color: 0x9a0010, speed: 2, life: 0.8, size: 0.2, gravity: 5 });
          opp.notify('DYSTOPIA', true);
          world.onHit && world.onHit(f, opp, 0, { kind: 'ability', ability: a.id });
        }
      });
      tl.end(a.windup + a.recovery);
      return seqFrom(tl, { cancel: () => eyes.stop() });
    },
  },

  // Arthur — Arma de Sangue: projeta uma lâmina do próprio sangue (golpes com mais alcance e sangramento).
  bloodBlade: {
    start(f, a, world) {
      if (f.findBuff('bloodBlade')) {
        f.notify('LÂMINA JÁ ATIVA');
        return null;
      }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      payHealth(f, a.healthCost);
      f.anim.play('charge', { restart: true, duration: 0.5 });
      world.audio.play('bloodClaw');
      const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
      tl.add(0.3, () => {
        world.fx.burst(hand(), { count: 26, color: a.color, speed: 4, life: 0.4, size: 0.2 });
        const drip = world.fx.emitter({ rate: 35, follow: hand, particle: { color: a.color, speed: 0.4, spread: 0.15, life: 0.45, size: 0.14, gravity: 4 } });
        // a arma fica coberta de sangue (mesmo material da Arma de Sangue do Arthur)
        const uncoat = (a.props || ['knife', 'knifeThrow']).map((n) => f.rig.props[n]).filter((k) => k && k.traverse).map((k) => bloodCoat(k));
        // a.showProp: a lâmina aparece por inteiro enquanto dura (Arthur: o braço de sangue no ombro que ele perdeu)
        if (a.showProp && f.rig.props[a.showProp]) f.rig.showProp(a.showProp, true);
        // a.melee (Arthur): enquanto dura, o físico vira a sequência de cortes com a lâmina (troca a ficha só deste
        // lutador; volta no fim — se ele se transformou no meio, a forma nova fica como está)
        let bladeDef = null;
        const prevDef = f.def;
        if (a.melee) {
          bladeDef = { ...f.def, melee: a.melee };
          f.def = bladeDef;
          f.combo && (f.combo.chain = -1);
        }
        f.addBuff({
          type: 'bloodBlade', name: 'ARMA DE SANGUE', time: a.duration, duration: a.duration,
          rangeBonus: a.rangeBonus, bleed: a.bleed,
          onEnd() {
            drip.stop();
            uncoat.forEach((u) => u());
            if (a.showProp && f.rig.props[a.showProp]) f.rig.showProp(a.showProp, false);
            if (bladeDef && f.def === bladeDef) {
              f.def = prevDef;
              f.combo && (f.combo.chain = -1);
            }
          },
        });
      });
      tl.end(0.5);
      return seqFrom(tl);
    },
  },

  // Arthur — Ódio Incontrolável "Templo do Ódio": força sobre-humana temporária. Cânone (Calamidade): o afetado "não pode
  // conjurar rituais" e precisa atacar — aqui não defende (noBlock) nem conjura rituais (noRituals); atirar e bater pode.
  hatredTemple: {
    start(f, a, world) {
      const target = a.target || f; // a assistência pode aplicar em outro lutador
      if (target.findBuff('hatred')) {
        f.notify('JÁ COM ÓDIO');
        return null;
      }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (a.healthCost) payHealth(f, a.healthCost);
      f.anim.play('gaze', { restart: true, duration: 0.5 });
      world.audio.play('bloodClaw');
      tl.add(0.3, () => {
        const head = () => target.rig.joints.hd.getWorldPosition(new THREE.Vector3());
        world.fx.burst(head(), { count: 24, color: a.color, speed: 3, life: 0.5, size: 0.18 });
        const veins = world.fx.emitter({ rate: 30, follow: () => target.chestPos(), particle: { color: a.color, speed: 0.8, up: 0.5, spread: 0.5, life: 0.4, size: 0.14 } });
        const prevTint = target.buffTint;
        target.buffTint = { color: a.color, base: 0.18 };
        target.addBuff({
          type: 'hatred', name: 'ÓDIO', time: a.duration, duration: a.duration,
          mult: a.damageMult, affects: ['melee'], speedMult: a.speedMult, noBlock: true, noRituals: true,
          onEnd() { veins.stop(); if (target.buffTint && target.buffTint.color === a.color) target.buffTint = prevTint || null; },
        });
        target.notify('ÓDIO INCONTROLÁVEL', true);
      });
      tl.end(0.5);
      return seqFrom(tl);
    },
  },

  // Kian — Toque da Morte: toca o alvo e o envelhece rápido (ritual de MORTE): bate mais fraco,
  // fica mais lento e definha por alguns segundos. Curto alcance e lento para sair — dá para esquivar.
  deathTouch: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp && distXZ(f.pos, opp.pos) < 6) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: a.windup + a.recovery });
      world.audio.play('drain', { volume: 0.7 });
      if (a.shout) f.notify(a.shout, true); // a fala antes do toque (ex.: "Você é um morto que caminha." do Marban)
      const frozen = !!(a.onFrozen && opp && opp.state === 'stun' && distXZ(f.pos, opp.pos) < a.onFrozen.reach);
      const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
      const aura = world.fx.emitter({ rate: 40, follow: hand, particle: { color: 0x2a2632, kind: 'smoke', speed: 0.4, spread: 0.2, life: 0.5, size: 0.25 } });
      tl.each((t) => {
        // passo curto à frente durante a investida; a.onFrozen (Estrangeiro): o alvo paralisado não foge, ele vai até lá
        const far = frozen ? 0.3 : 0.12;
        if (t > a.windup - far && t < a.windup + 0.06 && opp && distXZ(f.pos, opp.pos) > 1.1) {
          const F = forwardFromYaw(f.yaw);
          f.vel.x = F.x * (frozen ? 14 : 6);
          f.vel.z = F.z * (frozen ? 14 : 6);
        } else { f.vel.x = 0; f.vel.z = 0; }
      });
      tl.add(a.windup, () => {
        aura.stop();
        if (!opp || opp.state === 'ko' || opp.isInvulnerable()) return;
        if (distXZ(f.pos, opp.pos) - opp.radius > a.range) { f.notify('ERROU', true); return; }
        const res = applyHit(world, f, opp, { damage: Math.round(a.damage * (frozen ? a.onFrozen.mult : 1)), kind: 'ability', element: a.element || 'morte', unblockable: true, knockback: 1.5, hitstun: 0.4, sound: 'drain', color: 0x8a8090, scale: 1.2 });
        if (typeof res !== 'number' || opp.state === 'ko') return;
        world.fx.burst(opp.chestPos(), { count: 30, color: 0x8a8090, kind: 'smoke', speed: 1.5, up: 0.6, life: 1, size: 0.5 });
        const old = opp.findBuff('aging');
        if (old) old.time = a.duration;
        else {
          let acc = 0;
          const prevTint = opp.buffTint;
          opp.buffTint = { color: 0x5a5660, base: 0.25 };
          opp.addBuff({
            type: 'aging', name: 'ENVELHECENDO', time: a.duration, duration: a.duration,
            mult: a.weaken, affects: ['melee', 'ranged', 'ability'], speedMult: a.slow,
            onTick(dt) {
              if (opp.state === 'ko') return;
              acc += a.dps * dt;
              if (acc >= 1) { const n = Math.floor(acc); acc -= n; opp.takeDamage(n); opp.flash = 0; }
              if (Math.random() < 0.15) world.fx.burst(opp.chestPos(), { count: 1, color: 0x8a8090, kind: 'smoke', speed: 0.3, up: 0.5, life: 0.6, size: 0.3 });
            },
            onEnd() { if (opp.buffTint && opp.buffTint.color === 0x5a5660) opp.buffTint = prevTint || null; },
          });
        }
        // marca permanente: o alvo fica FRACO até o fim do round (não acumula; sai no próximo round)
        if (a.roundWeaken && !opp.findBuff('deathMark')) {
          opp.addBuff({ type: 'deathMark', name: 'TOQUE DA MORTE', time: Infinity, duration: Infinity, mult: a.roundWeaken, affects: ['melee', 'ranged', 'ability', 'special'] });
          world.fx.ring(new THREE.Vector3(opp.pos.x, 0.06, opp.pos.z), { color: 0x8a8090, radius: 2.4, life: 0.6 });
        }
        // a.drainAll (Kian de Calamidade — cânone: o corpo "tem praticamente a vida sugada"): a sanidade do alvo é
        // sugada até zero e não regenera enquanto ele envelhece
        if (a.drainAll) {
          opp.energy = 0;
          const ag = opp.findBuff('aging');
          if (ag) ag.noRegen = true;
          world.fx.chain(() => opp.chestPos(), () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3()), { color: 0x8a8090, life: 0.5 });
          opp.notify('SANIDADE SUGADA', true);
        }
        // a.execute (Beatrice Existida — Olha pra Mim): quem já está com essa fração da vida ou menos não aguenta o toque
        if (a.execute && opp.state !== 'ko' && opp.health <= opp.maxHealth * a.execute) {
          applyHit(world, f, opp, { damage: opp.health + 1, kind: 'ability', element: a.element || 'morte', unblockable: true, ignoreInvuln: true, knockback: 1, hitstun: 0.6, sound: 'drain', color: a.color, scale: 1.6 });
          world.fx.burst(opp.chestPos(), { count: 40, color: a.color || 0x8a8090, speed: 2.5, up: 1, life: 1, size: 0.3 });
          return;
        }
        opp.notify(a.label || 'TOQUE DA MORTE', true);
      });
      tl.end(a.windup + a.recovery);
      return seqFrom(tl, { cancel: () => aura.stop() });
    },
  },

  // Gal — Controle Mental: sigilo dourado sobre o alvo; por alguns segundos o corpo dele obedece ao contrário
  // (direções invertidas). À distância, em cone — esquivar na hora escapa.
  // HIPNOSE ESPIRAL do CARNIÇAL (wiki: "assim que é feito o contato visual, controla a vítima telepaticamente... as faz
  // atacar a si mesmas, como na morte de Brúlio"; os controlados "expelem Lodo Preto pelos olhos, como lágrimas"). O
  // Símbolo da testa acende; quem está OLHANDO para ele entra em transe e se golpeia a.hits vezes; ao sair, fica LENTO.
  spiralSelfHarm: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: a.windup + a.recovery });
      world.audio.play('fearGaze', { pitch: 0.7 });
      const head = (x) => x.rig.joints.hd.getWorldPosition(new THREE.Vector3());
      world.fx.flash(head(f), { color: a.color, size: 1.1, life: a.windup });
      tl.add(a.windup, () => {
        if (!opp || opp.state === 'ko' || opp.isInvulnerable() || !inCone(f, opp, a.range, a.arc)) { f.notify('ERROU', true); return; }
        if (Math.abs(angleDiff(opp.yaw, yawTo(opp.pos, f.pos))) > (a.lookArc * DEG) / 2) { opp.notify('NÃO OLHOU PARA A ESPIRAL', true); return; }
        startSelfHarmTrance(world, f, opp, { ...a, label: 'HIPNOSE ESPIRAL' }, (source, target, hit) => applyHit(world, source, target, hit));
      });
      tl.end(a.windup + a.recovery);
      return seqFrom(tl);
    },
  },

  mindControl: {
    start(f, a, world) {
      const mobCast = startMobConfusion(f, a, world, 'control');
      if (mobCast) return mobCast;
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('point', { restart: true, duration: a.windup + a.recovery });
      world.audio.play('fearGaze', { pitch: 1.3 });
      // o aviso: um anel fecha no chão em volta do alvo durante a preparação (dá tempo de esquivar)
      if (opp && inCone(f, opp, a.range, a.arc)) world.fx.ring(opp.pos.clone().setY(0.07), { color: a.color, radius: 1.1, life: a.windup, inner: 0.85 });
      tl.add(a.windup, () => {
        if (!inCone(f, opp, a.range, a.arc) || opp.isInvulnerable()) { f.notify('ERROU', true); return; }
        const head = () => opp.rig.joints.hd.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.45, 0));
        world.fx.ring(head(), { color: a.color, radius: 0.6, life: a.duration, vertical: false });
        const sig = world.fx.emitter({ rate: 30, follow: head, particle: { color: a.color, speed: 0.3, spread: 0.3, life: 0.4, size: 0.12 } });
        const old = opp.findBuff('mindControl');
        // a.strings (Alvira, Titereira de Sangue): CORDAS DE SANGUE das mãos de quem controla até os pulsos e a cabeça
        // do alvo, enquanto o controle dura
        const cords = [];
        if (a.strings && !old) {
          const node = (fi, j) => (fi.rig.sockets && fi.rig.sockets[j]) || fi.rig.joints[j];
          const jp = (fi, j) => () => (fi.state === 'ko' ? null : node(fi, j) ? node(fi, j).getWorldPosition(new THREE.Vector3()) : fi.chestPos());
          for (const [from, to] of [['handR', 'handR'], ['handL', 'handL'], ['handR', 'hd']]) {
            cords.push(world.fx.chain(jp(f, from), jp(opp, to), { rope: true, thick: 0.018, color: a.color, glow: 0xff2030, sag: 0.18, links: 18 }));
          }
        }
        if (old) old.time = a.duration;
        // a.walkTo: o corpo obedece a quem controla — anda sozinho até ele (em vez de inverter as direções, que fazia
        // o alvo FUGIR do Gal, que luta de perto); a.noBlock: também não consegue defender enquanto dura
        else opp.addBuff({ type: 'mindControl', name: a.buffName || 'CONTROLADO', time: a.duration, duration: a.duration, invertMove: !a.walkTo, walkTo: a.walkTo ? f : null, noBlock: !!a.noBlock, onEnd() { sig.stop(); for (const c of cords) c.stop(); } });
        opp.notify(a.notifyText || 'CONTROLE MENTAL', true);
        world.onHit && world.onHit(f, opp, 0, { kind: 'ability', ability: a.id });
        // a.struggle: a vítima RESISTE — cada botão apertado encurta o controle (o escape de quem apanha)
        if (a.struggle) {
          const buff = opp.findBuff('mindControl');
          world.addTicker({
            update() {
              if (!opp.buffs.includes(buff) || opp.state === 'ko') return true;
              const p = opp.input && opp.input.pressed;
              if (p && Object.keys(p).some((k) => p[k])) {
                buff.time -= a.struggle;
                world.fx.burst(head(), { count: 4, color: a.color, speed: 1.5, life: 0.25, size: 0.1 });
                // a.struggleDamage (Alvira, cânone: "cortar as cordas de sangue machuca"): cada puxão custa vida
                if (a.struggleDamage) {
                  opp.takeDamage(a.struggleDamage);
                  world.onHit && world.onHit(f, opp, a.struggleDamage, { kind: 'ability', ability: a.id });
                }
              }
              return false;
            },
          });
        }
      });
      tl.end(a.windup + a.recovery);
      return seqFrom(tl);
    },
  },

  // TEMPESTADE CAÓTICA (Labirinto, com o Capacete): a parabólica da Antena chama uma tempestade em cima do alvo — um
  // círculo avisa a área e raios caóticos caem nela por alguns segundos (parte deles mira onde o alvo está AGORA).
  // Diferente dos tiros que perseguem: é controle de área, para sair de baixo.
  chaosStorm: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      if (distXZ(f.pos, opp.pos) > a.range) { f.notify('LONGE DEMAIS'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: a.windup + 0.4 });
      world.audio.play('shockwave', { volume: 0.7, pitch: 0.7 });
      const col = a.color ?? 0x9a6aff;
      tl.add(a.windup, () => {
        const c = new THREE.Vector3(opp.pos.x, 0.06, opp.pos.z);
        world.fx.ring(c, { color: col, radius: a.radius, life: a.warn + a.duration });
        world.fx.ring(c, { color: col, radius: a.radius * 0.5, life: a.warn });
        let t = 0;
        let next = a.warn;
        let n = 0;
        world.addTicker({
          update(dt) {
            t += dt;
            while (t >= next && n < a.bolts) {
              n++;
              next += a.duration / a.bolts;
              // metade mira o alvo (se ainda estiver na área), o resto cai ao acaso dentro do círculo
              const aim = n % 2 === 0 && opp.state !== 'ko' && Math.hypot(opp.pos.x - c.x, opp.pos.z - c.z) <= a.radius;
              const ang = Math.random() * Math.PI * 2;
              const r = Math.sqrt(Math.random()) * a.radius;
              const p = aim ? new THREE.Vector3(opp.pos.x, 0.05, opp.pos.z) : new THREE.Vector3(c.x + Math.sin(ang) * r, 0.05, c.z + Math.cos(ang) * r);
              world.fx.lightning(p.clone().setY(9), p, { color: col, life: 0.18 });
              world.fx.ring(p, { color: col, radius: a.boltRadius, life: 0.3 });
              world.fx.burst(p.clone().setY(0.3), { count: 14, color: col, speed: 4, up: 2, life: 0.35, size: 0.14 });
              world.audio.play('impact', { volume: 0.4, pitch: 1.4 });
              if (opp.state !== 'ko' && !opp.isInvulnerable() && Math.hypot(opp.pos.x - p.x, opp.pos.z - p.z) <= a.boltRadius + opp.radius && opp.pos.y < 2.5) {
                applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element || 'energia', knockback: 0.8, hitstun: 0.3, dir: new THREE.Vector3().subVectors(opp.pos, p).setY(0).normalize(), sound: 'impact', color: col, scale: 0.9 });
              }
            }
            return n >= a.bolts;
          },
        });
      });
      tl.end(a.windup + 0.4);
      return seqFrom(tl);
    },
  },

  // HIPNOSE ESPIRAL (Ferreiro — a espiral do Parasita de Dimensões): o Lodo desenha uma espiral no chão e o alvo é
  // puxado ANDANDO EM CÍRCULOS até o centro (fica a 1,6 m dele, do lado do Ferreiro: uma isca). Os comandos do alvo
  // quase não valem enquanto isso; chegando no centro (ou no fim do tempo) fica parado, hipnotizado.
  hypnoSpiral: {
    start(f, a, world) {
      const mobCast = startMobConfusion(f, a, world, 'hypno');
      if (mobCast) return mobCast;
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('point', { restart: true, duration: a.windup + a.recovery });
      world.audio.play('fearGaze', { pitch: 0.8 });
      tl.add(a.windup, () => {
        if (!inCone(f, opp, a.range, a.arc) || opp.isInvulnerable()) { f.notify('ERROU', true); return; }
        const toF = new THREE.Vector3().subVectors(f.pos, opp.pos).setY(0).normalize();
        const c = { x: opp.pos.x + toF.x * a.offset, z: opp.pos.z + toF.z * a.offset };
        // a espiral de Lodo no chão (tubo achatado em espiral, preto e brilhante)
        const pts = [];
        for (let i = 0; i <= 60; i++) {
          const t = i / 60;
          const ang = t * Math.PI * 6;
          const r = 0.1 + t * (a.offset + 0.6);
          pts.push(new THREE.Vector3(c.x + Math.sin(ang) * r, 0.05, c.z + Math.cos(ang) * r));
        }
        const mat = new THREE.MeshStandardMaterial({ color: 0x0a0810, roughness: 0.1, metalness: 0.4, emissive: a.color ?? 0x6a6670, emissiveIntensity: 0.25, transparent: true, opacity: 0.9 });
        const spiral = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.07, 5, false), mat);
        spiral.scale.y = 0.25;
        world.scene.add(spiral);
        const eyes = world.fx.emitter({ rate: 24, follow: () => opp.rig.joints.hd.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.35, 0)), particle: { color: a.color ?? 0x6a6670, speed: 0.3, spread: 0.3, life: 0.4, size: 0.1 } });
        const old = opp.findBuff('hypno');
        if (old) old.done = true;
        let t = 0;
        let ended = false;
        const finish = () => {
          if (ended) return;
          ended = true;
          const b = opp.findBuff('hypno');
          if (b) b.done = true;
          if (opp.state !== 'ko' && !opp.isInvulnerable()) opp.stun(a.stun, 'stagger');
          world.fx.burst(new THREE.Vector3(c.x, 0.3, c.z), { count: 30, color: 0x1a1620, kind: 'smoke', speed: 2, up: 1, life: 0.6, size: 0.4 });
        };
        opp.addBuff({ type: 'hypno', name: 'HIPNOSE ESPIRAL', time: a.duration, duration: a.duration, spiralTo: c, noBlock: true, onEnd() { eyes.stop(); } });
        opp.notify('HIPNOTIZADO', true);
        world.addTicker({
          update(dt) {
            t += dt;
            mat.opacity = 0.9 * Math.min(1, t / 0.2) * (t > a.duration ? Math.max(0, 1 - (t - a.duration) / 0.4) : 1);
            spiral.rotation.y = 0; // a espiral fica parada; quem gira é o alvo
            if (!ended && (Math.hypot(opp.pos.x - c.x, opp.pos.z - c.z) < 0.5 || t >= a.duration || opp.state === 'ko')) finish();
            return t >= a.duration + 0.4;
          },
          dispose() {
            // fim do round no meio da hipnose: só limpa (sem atordoar)
            const b = opp.findBuff('hypno');
            if (b) b.done = true;
            world.scene.remove(spiral);
            spiral.geometry.dispose();
            mat.dispose();
          },
        });
        world.onHit && world.onHit(f, opp, 0, { kind: 'ability', ability: a.id });
      });
      tl.end(a.windup + a.recovery);
      return seqFrom(tl);
    },
  },

  // Gal — Teletransporte: some em faíscas douradas e surge atrás do alvo.
  sparkTeleport: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp) return null;
      const spot = findSpotBehind(world.arena, { x: opp.pos.x, z: opp.pos.z, yaw: opp.yaw }, { distance: a.distance, radius: f.radius });
      if (!spot) {
        f.notify('SEM ESPAÇO PARA TELEPORTAR');
        return null;
      }
      const tl = new Timeline();
      const sparks = (p) => {
        world.fx.burst(p, { count: 34, color: a.color, speed: 5, life: 0.45, size: 0.14, gravity: 3 });
        world.fx.flash(p, { color: a.color, size: 1.8, life: 0.12 });
      };
      f.vel.set(0, 0, 0);
      f.anim.play('vanish', { restart: true, duration: a.vanishTime });
      world.audio.play('blink', { pitch: 1.3 });
      f.invuln = a.vanishTime + 0.1;
      tl.add(a.vanishTime * 0.5, () => { sparks(f.chestPos()); f.setVisible(false); });
      tl.add(a.vanishTime, () => {
        f.pos.set(spot.x, Math.max(0, opp.pos.y), spot.z);
        f.yaw = yawTo(f.pos, opp.pos);
        f.setVisible(true);
        sparks(f.chestPos());
        if (!hasPassive(opp, 'precognition')) opp.surprised = a.surpriseTime ?? 0.35;
        f.anim.play('idle', { restart: true, blend: 0.05 });
      });
      tl.end(a.vanishTime + 0.12);
      return seqFrom(tl, { cancel: () => f.setVisible(true), cancelable: () => tl.time > a.vanishTime + 0.02, finish: () => {} });
    },
  },

  // Joui (mascarado) — PORTAL DAS SOMBRAS (cânone, wiki "Joui Jouki", Calamidade: "um ritual que criava um portal pelas
  // sombras; um objeto, como sua katana, seria transportado para sua mão"). Ele crava a katana na PRÓPRIA SOMBRA; um
  // portal de sombra abre debaixo do adversário (o aviso: o disco escuro de borda vermelha, a.warn s) e a lâmina SOBE dele
  // cortando e lançando — quem sair de cima a tempo escapa; depois a katana volta para a mão dele por outro portal.
  shadowPortal: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      if (distXZ(f.pos, opp.pos) > a.range) { f.notify('LONGE DEMAIS'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'shadow_plunge', { restart: true, duration: 0.45 });
      world.audio.play('teleport', { volume: 0.7, pitch: 0.8 });
      const prop = a.prop || 'katana'; // o objeto que atravessa (a Magistrada manda a bengala)
      const katana = f.rig.props[prop];
      const mine = new THREE.Vector3(f.pos.x, 0, f.pos.z);
      const spot = new THREE.Vector3(opp.pos.x, 0, opp.pos.z);
      // 1) a lâmina afunda na sombra dele
      tl.add(0.2, () => {
        world.fx.shadowDisc(mine.clone().add(forwardFromYaw(f.yaw).multiplyScalar(0.7)), { radius: 0.8, life: 0.5, rim: a.color });
        if (katana) f.rig.showProp(prop, false);
        world.fx.burst(new THREE.Vector3(mine.x, 0.3, mine.z), { count: 18, color: 0x0a0608, kind: 'smoke', speed: 1.2, up: 0.6, life: 0.6, size: 0.5 });
      });
      // 2) o portal abre debaixo do adversário (onde ele ESTAVA) — dá para sair de cima
      tl.add(0.25, () => world.fx.shadowDisc(spot, { radius: a.radius, life: a.warn + 0.45, rim: a.color, grow: true }));
      // 3) a lâmina sobe do portal cortando
      tl.add(0.25 + a.warn, () => {
        const top = new THREE.Vector3(spot.x, 1.2, spot.z);
        world.fx.slash(top, f.yaw + Math.PI / 2, { color: a.color, radius: 1.6, arc: 2.2, life: 0.3, width: 0.5, roll: 1.55 });
        world.fx.burst(top, { count: 26, color: 0x0a0608, kind: 'smoke', speed: 3, up: 2, life: 0.6, size: 0.5 });
        world.audio.play('slashFinal', { volume: 0.9 });
        const inside = distXZ(opp.pos, spot) <= a.radius + opp.radius * 0.5;
        if (!inside || opp.state === 'ko' || opp.state === 'dodge' || opp.isInvulnerable()) { f.notify('ERROU O PORTAL', true); return; }
        applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, launch: true, high: true, hitstun: 0.9, knockback: 0.4, unblockable: true, color: a.color, sound: 'bladeHit', scale: 1.5, dir: new THREE.Vector3(0, 1, 0) });
      });
      // 4) a katana volta para a mão pelo portal
      tl.add(0.6 + a.warn, () => {
        if (katana) f.rig.showProp(prop, true);
        world.fx.burst(f.rig.sockets.handR.getWorldPosition(new THREE.Vector3()), { count: 14, color: 0x0a0608, kind: 'smoke', speed: 1, life: 0.4, size: 0.3 });
      });
      tl.end(0.7 + a.warn);
      return seqFrom(tl, { cancel: () => { if (katana) f.rig.showProp(prop, true); } });
    },
  },

  // Kian — REJEITAR NÉVOA (cânone, wiki "Rituais": "em um raio de 20 metros a névoa é dissipada, fazendo com que todos
  // os rituais nesse raio demorem muito mais para serem conjurados, e rituais de conjuração instantânea se tornam
  // rituais de conjuração contínua"). Cria por a.duration s uma área de raio a.radius em volta de onde ele está:
  //  - todo RITUAL (habilidade △/R2) que o adversário começar lá dentro vira CONJURAÇÃO CONTÍNUA: ele fica a.conjure s
  //    parado conjurando (o sigilo aparece) antes do ritual sair, e um golpe nesse meio tempo INTERROMPE (a sanidade
  //    gasta não volta) — Fighter.useAbility, `rejectMistFor`;
  //  - o que sair de dentro sai enfraquecido (a.weaken, só rituais: `ritualWeak` em 'ability');
  //  - a névoa da Kaiser (Baforada e Cinerária) que tocar a área se dissipa na hora (a interação do cânone com as
  //    Máscaras/névoa continua).
  // Não afeta golpes físicos, tiros comuns, o especial nem a Transformação (não são rituais conjurados) — contrajogo:
  // sair da área, lutar sem rituais ou bater no Kian.
  rejectMist: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('charge_fists', { restart: true, duration: 0.6 });
      world.audio.play('blink', { pitch: 0.7 });
      tl.add(0.3, () => {
        if (f.rejectMistZone) f.rejectMistZone.end();
        const c = new THREE.Vector3(f.pos.x, 0, f.pos.z);
        world.fx.ring(new THREE.Vector3(c.x, 0.06, c.z), { color: a.color, radius: a.radius, life: 0.6 });
        world.fx.distort(f.chestPos(), { color: a.color, radius: a.radius * 0.6, life: 0.5 });
        // a borda da área no chão (fica enquanto dura) e a névoa dourada se desfazendo para fora
        const mat = new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
        const edge = new THREE.Mesh(new THREE.RingGeometry(a.radius - 0.18, a.radius, 64), mat);
        edge.rotation.x = -Math.PI / 2;
        edge.position.set(c.x, 0.05, c.z);
        world.scene.add(edge);
        const glyphs = world.fx.emitter({
          rate: 26,
          follow: () => { const ang = Math.random() * Math.PI * 2; return new THREE.Vector3(c.x + Math.sin(ang) * a.radius, 0.2 + Math.random() * 0.8, c.z + Math.cos(ang) * a.radius); },
          particle: { color: a.color, speed: 0.3, up: 0.8, spread: 0.3, life: 0.9, size: 0.18 },
        });
        let t = 0;
        let cleared = 0;
        const zone = world.addZone({ owner: f, center: () => c, radius: a.radius, rejectMist: { conjure: a.conjure ?? 0.7, color: a.color } });
        zone.end = () => {
          if (!zone.alive) return;
          zone.alive = false;
          glyphs.stop();
          world.scene.remove(edge);
          edge.geometry.dispose();
          mat.dispose();
          if (f.rejectMistZone === zone) f.rejectMistZone = null;
        };
        f.rejectMistZone = zone;
        world.addTicker({
          update(dt) {
            if (!zone.alive) return true;
            t += dt;
            mat.opacity = Math.min(0.55, t * 3) * (t > a.duration - 0.5 ? Math.max(0, (a.duration - t) / 0.5) : 1);
            // dissipa as zonas paranormais do inimigo que tocarem a área (a névoa da Kaiser)
            for (const z of world.zones) {
              if (z === zone || z.owner === f || !z.alive || z.rejectMist) continue;
              const zc = z.center();
              if (Math.hypot(zc.x - c.x, zc.z - c.z) <= a.radius + (z.radius || 0)) {
                if (z.end) z.end();
                else z.alive = false;
                cleared++;
                f.notify('NÉVOA REJEITADA', true);
              }
            }
            // os rituais que saem de dentro saem enfraquecidos
            for (const o of world.fighters || []) {
              if (o === f || o.state === 'ko' || (o.team && o.team === f.team)) continue;
              if (Math.hypot(o.pos.x - c.x, o.pos.z - c.z) > a.radius) continue;
              const old = o.findBuff('ritualWeak');
              if (old) old.time = 0.25;
              else o.addBuff({ type: 'ritualWeak', name: 'RITUAIS ENFRAQUECIDOS', time: 0.25, duration: 0.25, mult: a.weaken, affects: ['ability'], silent: true });
            }
            if (t >= a.duration || f.state === 'ko') { zone.end(); return true; }
            return false;
          },
          dispose() { zone.end(); },
        });
        const opp = f.opponent;
        if (opp && opp.state !== 'ko' && distXZ(opp.pos, f.pos) <= a.radius) {
          opp.notify('REJEITAR NÉVOA: RITUAIS LENTOS', true);
          // a.dispel (Kian de Calamidade): os rituais que ele JÁ TEM ATIVOS se desfazem (estados de reforço: dano, defesa,
          // velocidade, escudo, alcance). A Transformação e o reforço da equipe não são rituais e ficam.
          if (a.dispel) {
            let n = 0;
            for (const bf of opp.buffs) {
              if (bf.type === 'awakened' || bf.teamEmpower || bf.duration === Infinity || !(bf.time > 0)) continue;
              const good = (bf.mult && bf.mult > 1) || (bf.takenMult && bf.takenMult < 1) || (bf.speedMult && bf.speedMult > 1) || bf.shield || bf.rangeBonus || (bf.atkSpeed && bf.atkSpeed > 1);
              if (good) { bf.time = 0; n++; }
            }
            if (n) {
              opp.notify('RITUAIS DESFEITOS', true);
              world.fx.burst(opp.chestPos(), { count: 30, color: a.color, speed: 3, life: 0.6, size: 0.18 });
            }
          }
        }
      });
      tl.end(0.6);
      return seqFrom(tl);
    },
  },
});

// ------------------------------------------------------------------ DANTE (Morte)
Object.assign(ABILITY_TYPES, {
  // Embaralhar "Trinitá": vira vulto, troca de lugar e cria 3 CLONES (Dante + 3 = 4 em campo).
  // Cada clone tem IA própria, pode ser destruído e causa METADE do dano do Dante (combat/npcs.js).
  shadowClones: {
    start(f, a, world) {
      if (world.npcs.some((n) => n.isClone && n.owner === f && n.alive)) {
        f.notify('CÓPIAS JÁ EM CAMPO');
        return null;
      }
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('vanish', { restart: true, duration: 0.25 });
      world.audio.play('teleport');
      f.invuln = 0.35;
      const smoke = (p) => {
        world.fx.burst(new THREE.Vector3(p.x, 1.0, p.z), { count: 28, color: 0x0c0a0e, kind: 'smoke', speed: 2.5, life: 0.6, size: 0.8, grow: 1.2 });
        world.fx.burst(new THREE.Vector3(p.x, 1.1, p.z), { count: 12, color: f.def.energyColor, speed: 4, life: 0.35, size: 0.16 });
      };
      tl.add(0.12, () => {
        smoke(f.pos);
        const origin = f.pos.clone();
        // troca de lugar: passo para o lado em relação ao adversário
        const fwd = opp ? new THREE.Vector3().subVectors(opp.pos, f.pos).setY(0).normalize() : forwardFromYaw(f.yaw);
        const side = new THREE.Vector3(-fwd.z, 0, fwd.x).multiplyScalar(Math.random() < 0.5 ? 1 : -1);
        const others = opp ? [{ x: opp.pos.x, z: opp.pos.z, r: 0.6 }] : [];
        const spot = findFreeSpotNear(world.arena, f.pos.x + side.x * a.sidestep, f.pos.z + side.z * a.sidestep, { radius: f.radius, others });
        if (spot) f.pos.set(spot.x, 0, spot.z);
        if (opp) f.yaw = yawTo(f.pos, opp.pos);
        smoke(f.pos);
        for (let k = 0; k < a.clones; k++) {
          // a.copyOpponent (a Cópia Observada do Espreitador): as cópias são CINZENTAS de quem ele observa — o modelo, os
          // golpes e as animações do adversário, sem cor (os Devorados)
          const copy = a.copyOpponent && opp ? {
            model: opp.def.model, anims: opp.def.anims, strikes: opp.def.melee?.strikes, hp: a.hp,
            restyle: (m) => { m.material.transparent = true; m.material.opacity = m.userData.isOutline ? 0.5 : 0.85; if (m.material.color && !m.userData.isOutline) m.material.color.setHex(a.copyColor ?? 0x8a8478); if (m.material.map) m.material.map = null; if (m.material.emissive) m.material.emissive.setHex(0); m.castShadow = false; },
          } : {};
          const cl = new DanteClone(f, world, k, a.duration, copy);
          cl.pos.copy(k === 0 ? origin : f.pos).add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 0, (Math.random() - 0.5) * 1.2));
          world.addNpc(cl);
          smoke(cl.pos);
        }
        f.notify(a.label || 'TRINITÁ', true);
      });
      tl.add(0.25, () => f.anim.play('idle', { restart: true, blend: 0.05 }));
      tl.end(0.3);
      return seqFrom(tl);
    },
  },
  // Tentáculos de Lodo: tentáculos pretos brotam do chão embaixo do inimigo, prendem e comprimem.
  lodoTentacles: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || distXZ(f.pos, opp.pos) > a.range) {
        f.notify('ALVO LONGE DEMAIS');
        return null;
      }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('concentrate', { restart: true, duration: a.castTime + 0.2 });
      world.audio.play('drain', { volume: 0.8 });
      const center = new THREE.Vector3(opp.pos.x, 0, opp.pos.z);
      world.fx.ring(new THREE.Vector3(center.x, 0.06, center.z), { color: 0x2a2632, radius: a.radius, life: a.castTime + 0.1 });
      world.fx.burst(new THREE.Vector3(center.x, 0.1, center.z), { count: 20, color: 0x0c0a0e, kind: 'smoke', speed: 1.5, up: 0.5, life: a.castTime, size: 0.6 });
      tl.add(a.castTime, () => {
        // os TENTÁCULOS (pedido do dono, 2026-11-06: iguais aos do Amigo Imaginário — fx/inkFx.js inkTentacle): brotam do
        // chão em volta do alvo, arqueiam e, se pegam, ENROLAM nele; na cor do Lodo Preto
        const caught = opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(opp.pos, center) <= a.radius + opp.radius;
        const n = 6;
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2 + Math.random() * 0.4;
          const r = a.radius * (0.55 + Math.random() * 0.4);
          const from = new THREE.Vector3(center.x + Math.sin(ang) * r, 0.02, center.z + Math.cos(ang) * r);
          const k = i % 3;
          const end = caught
            ? () => new THREE.Vector3(opp.pos.x, opp.pos.y + 0.5 + k * 0.45, opp.pos.z)
            : new THREE.Vector3(center.x + Math.sin(ang) * r * 0.3, 1.2 + k * 0.4, center.z + Math.cos(ang) * r * 0.3);
          inkTentacle(world, from, end, { grow: 0.16, hold: Math.max(0.2, a.hold - 0.16), retract: 0.3, coil: caught, radius: 0.1, arc: 0.6, color: a.color ?? 0x0e0c10, emissive: 0x0a0812 });
        }
        world.audio.play('chainPull', { pitch: 0.6 });
        world.fx.burst(new THREE.Vector3(center.x, 0.3, center.z), { count: 30, color: 0x0c0a0e, kind: 'smoke', speed: 3, up: 1, life: 0.7, size: 0.7 });
        tl.add(a.castTime + 0.12, () => {
          if (!caught || opp.state === 'ko' || opp.isInvulnerable()) return;
          const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', knockback: 0, hitstun: 0.3, sound: 'clawHit', color: 0x6a6478, scale: 1.4, reaction: false });
          if (typeof res === 'number' && opp.state !== 'ko') {
            opp.stun(a.stun, 'stagger');
            opp.notify(a.caughtLabel || 'PRESO NO LODO', true);
          }
        });
      });
      // eco do Trinitá: um clone (o mais perto do alvo) repete com metade do dano e área menor
      const echo = world.npcs.filter((n) => n.isClone && n.owner === f && n.alive).sort((x, y) => distXZ(x.pos, opp.pos) - distXZ(y.pos, opp.pos))[0];
      if (echo) {
        tl.add(a.castTime + 0.35, () => {
          if (!echo.alive || opp.state === 'ko' || opp.isInvulnerable()) return;
          world.fx.burst(new THREE.Vector3(opp.pos.x, 0.3, opp.pos.z), { count: 20, color: 0x0c0a0e, kind: 'smoke', speed: 2, up: 1, life: 0.6, size: 0.6 });
          applyHit(world, f, opp, { damage: Math.round(a.damage * CLONE.damageMult), kind: 'ability', knockback: 0, hitstun: 0.25, sound: 'clawHit', color: 0x6a6478, scale: 1, reaction: false, element: 'morte' });
        });
      }
      tl.end(a.castTime + 0.25);
      return seqFrom(tl);
    },
  },

  // Cicatrização "Paradiso": névoa preta em espiral que cicatriza as feridas aos poucos.
  // CURA AO LONGO DO TEMPO — cada ritual com a cara e a regra dele (a.style):
  //  'mist'    Paradiso do Dante (Morte): névoa preta em espiral; PARADO cura mais (a.stillBonus)
  //  'ash'     Black Hole da Erin: cinzas humanas assopradas ficam pretas e fecham a ferida numa espiral (o mais forte)
  //  'blood'   Cicatrização do Xande (Sangue): fios de sangue se fecham sobre o corpo
  //  'comfort' Conforto de Santo Berço (Ferreiro): luz dourada da "tarde perfeita"; a ilusão QUEBRA se apanhar (a.breakOnHit)
  healOverTime: {
    start(f, a, world) {
      // COOP (combat/healers.js): o curandeiro perto do amigo ferido cura o AMIGO enquanto segura o botão
      const ally = isHealer(f.def) ? nearbyAlly(world, f) : null;
      if (ally) {
        const tl = new Timeline();
        f.vel.set(0, 0, 0);
        f.yaw = yawTo(f.pos, ally.pos);
        f.anim.play('breath', { restart: true, duration: 0.6 });
        world.audio.play('ritual', { volume: 0.6, pitch: 1.3 });
        const H = a.heal * (hasPassive(f, 'curandeira') ? 1.25 : 1);
        tl.add(0.3, () => {
          if (a.cleanse) for (const bf of ally.buffs) if (bf.time > 0 && CLEANSE.has(bf.type)) bf.time = 0;
          healAlly(world, f, ally, a, H);
        });
        tl.end(0.6);
        return seqFrom(tl);
      }
      if (f.findBuff('healing')) {
        f.notify('JÁ CICATRIZANDO');
        return null;
      }
      if (f.health >= f.maxHealth) {
        f.notify('VIDA CHEIA');
        return null;
      }
      const style = a.style || 'mist';
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play(a.anim || 'breath', { restart: true, duration: 0.6 });
      if (a.showProp) { f.rig.showProp(a.showProp, true); world.after(0.9, () => f.rig.showProp(a.showProp, false)); } // o Cristal Verde na mão (Thiago, Porteiro)
      world.audio.play(style === 'comfort' ? 'ritual' : 'smoke', { volume: 0.7, pitch: style === 'comfort' ? 1.3 : 1 });
      tl.add(0.3, () => {
        // a.cleanse (Mateo do Joui com a Shi no Kage — cânone: o Envelhecimento Localizado ACELERA A CICATRIZAÇÃO da ferida):
        // o tempo corre só ali e as feridas FECHAM — sangramento, MORRENDO, envelhecimento, queimadura, cegueira, surdez,
        // ferida aberta e enfraquecimentos saem na hora
        if (a.cleanse) {
          let n = 0;
          for (const bf of f.buffs) {
            if (!(bf.time > 0) || !CLEANSE.has(bf.type)) continue;
            bf.time = 0;
            n++;
          }
          if (n) f.notify('FERIDAS FECHADAS', true);
        }
        let given = 0;
        let ang = 0;
        const emitters = [];
        if (style === 'ash') {
          // o sopro: as cinzas saem da mão já pretas
          const F = forwardFromYaw(f.yaw, new THREE.Vector3());
          world.fx.burst(f.chestPos().addScaledVector(F, 0.4), { count: 40, color: 0x0a0a0c, kind: 'smoke', speed: 2.5, up: 0.4, life: 0.8, size: 0.3 });
          emitters.push(world.fx.emitter({
            rate: 90,
            follow: () => {
              ang += 0.55;
              const r = 0.18 + ((ang * 0.04) % 0.4); // espiral apertada no peito: a cicatriz em espiral
              const c = f.chestPos();
              return new THREE.Vector3(c.x + Math.sin(ang) * r, c.y + Math.cos(ang * 0.5) * 0.25, c.z + Math.cos(ang) * r);
            },
            particle: { color: 0x0a0a0c, kind: 'smoke', speed: 0.05, up: 0.1, spread: 0.02, life: 0.45, size: 0.14 },
          }));
        } else if (style === 'blood') {
          emitters.push(world.fx.emitter({
            rate: 50,
            follow: () => {
              ang += 0.9;
              const c = f.chestPos();
              return new THREE.Vector3(c.x + Math.sin(ang) * 0.6, c.y - 0.6 + Math.random() * 1.2, c.z + Math.cos(ang) * 0.6);
            },
            // os fios correm para o corpo
            particle: { color: a.color ?? 0xc01830, speed: -1.6, spread: 0.05, life: 0.35, size: 0.07 },
          }));
        } else if (style === 'lodo') {
          // BANHO DE LODO (Ferreiro; dono, 2026-12-24): o lodo cai em cima dele, escorre e fecha as feridas
          const top = f.chestPos().setY(f.pos.y + 2.3);
          world.fx.burst(top, { count: 34, color: 0x17151d, speed: 2.2, up: -1.5, life: 0.7, size: 0.26, gravity: 9 });
          world.fx.ring(new THREE.Vector3(f.pos.x, f.pos.y + 0.05, f.pos.z), { color: 0x3a3246, radius: 1.5, life: 0.6 });
          emitters.push(mudCoat(world, () => f.pos, a.duration || 6, () => f.state !== 'ko'));
          f.buffTint = { color: 0x17151d, base: 0.35 };
        } else if (style === 'comfort') {
          emitters.push(world.fx.emitter({
            rate: 40,
            follow: () => new THREE.Vector3(f.pos.x + (Math.random() - 0.5) * 1.6, f.pos.y + Math.random() * 2.2, f.pos.z + (Math.random() - 0.5) * 1.6),
            particle: { color: 0xffe0a0, speed: 0.15, up: 0.6, spread: 0.2, life: 0.9, size: 0.12 },
          }));
          f.buffTint = { color: 0xffd890, base: 0.14 };
        } else {
          emitters.push(world.fx.emitter({
            rate: 60,
            follow: () => {
              ang += 0.35;
              const r = 0.7 + Math.sin(ang * 0.3) * 0.2;
              return new THREE.Vector3(f.pos.x + Math.sin(ang) * r, f.pos.y + 0.3 + ((ang * 0.08) % 1.6), f.pos.z + Math.cos(ang) * r);
            },
            particle: { color: a.color ?? 0x141018, kind: 'smoke', speed: 0.2, up: 0.4, spread: 0.1, life: 0.6, size: 0.35 },
          }));
        }
        let last = f.health;
        const label = (a.label || a.name).toUpperCase();
        f.addBuff({
          type: 'healing', name: label, time: a.duration, duration: a.duration,
          onTick(dt) {
            if (f.state === 'ko') return;
            // Conforto de Santo Berço: apanhou → a ilusão se quebra
            if (a.breakOnHit && f.health < last - 0.5) {
              this.done = true;
              f.notify(style === 'lodo' ? 'O LODO SE SOLTOU' : 'O CONFORTO SE QUEBROU');
              world.fx.burst(f.chestPos(), { count: 24, color: 0x8a8090, kind: 'smoke', speed: 2, life: 0.5, size: 0.3 });
              return;
            }
            const still = Math.hypot(f.vel.x, f.vel.z) < 0.5 && ['idle', 'block', 'charging', 'ability'].includes(f.state);
            const k = a.stillBonus && still ? a.stillBonus : 1;
            const H = a.heal * (hasPassive(f, 'curandeira') ? 1.25 : 1); // CURANDEIRA (Zuri): as curas rendem mais
            const n = Math.min(H * (a.stillBonus || 1) - given, (H / a.duration) * k * dt);
            if (n > 0) {
              given += n;
              f.health = Math.min(f.maxHealth, f.health + n);
            }
            last = f.health;
          },
          onEnd() {
            emitters.forEach((e) => e.stop());
            if (f.buffTint && f.buffTint.color === (style === 'lodo' ? 0x17151d : 0xffd890)) f.buffTint = null;
          },
        });
      });
      tl.end(0.6);
      return seqFrom(tl);
    },
  },
});

// ------------------------------------------------------------------ ERIN PARKER e AGUIAR
Object.assign(ABILITY_TYPES, {
  // ALIANÇA FALSA (Celestine — a Sala da Morte de Calamidade: "forma alianças e trai em seguida"): baixa as machadinhas e
  // estende a mão. Quem atacar na janela (a.window) cai na armadilha (damage.js → allianceStance): ela escapa, surge nas
  // COSTAS dele e crava as duas machadinhas — a traição soma a.stacks dados do Nada Pessoal. Ninguém atacou: ela debocha
  // e fica aberta na recuperação
  falseAlliance: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp) return null;
      const [w0, w1] = a.window;
      const st = (f.allianceStance = { active: false, betrayed: null });
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.offerAnim || 'point', { restart: true, duration: w1 + a.recovery });
      let t = 0;
      let strikeAt = null;
      let end = w1 + a.recovery;
      const clear = () => { if (f.allianceStance === st) f.allianceStance = null; };
      const trap = () => {
        // escapa: some numa fumaça escura e aparece atrás de quem confiou nela
        world.fx.burst(f.chestPos(), { count: 16, color: 0x0c0a0e, kind: 'smoke', speed: 1.6, life: 0.4, size: 0.45 });
        const spot = findSpotBehind(world.arena, { x: opp.pos.x, z: opp.pos.z, yaw: opp.yaw }, { distance: 1.3, radius: f.radius });
        if (spot) f.pos.set(spot.x, Math.max(0, opp.pos.y), spot.z);
        f.yaw = yawTo(f.pos, opp.pos);
        f.invuln = 0.35;
        opp.surprised = 0.5;
        f.notify(a.betrayLabel || 'NADA PESSOAL', true);
        world.audio.play('teleport', { volume: 0.6 });
        f.anim.play(a.strikeAnim || 'dual_cross', { restart: true, duration: 0.42 });
        strikeAt = t + 0.16;
        end = t + 0.16 + a.recovery;
      };
      return {
        update(dt) {
          t += dt;
          f.vel.x = 0;
          f.vel.z = 0;
          if (strikeAt === null) {
            st.active = f.allianceStance === st && t >= w0 && t <= w1;
            if (t >= w0 && t - dt < w0) { f.notify(a.offerLabel || 'ALIANÇA?', true); world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: 1.3, life: w1 - w0 }); }
            if (st.betrayed) { st.active = false; trap(); }
            else if (t > w1 && t - dt <= w1) f.notify(a.missLabel || 'CHATO!', true); // ninguém caiu: o deboche
          } else if (t >= strikeAt && t - dt < strikeAt && opp.state !== 'ko') {
            applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, knockback: a.knockback ?? 2.4, hitstun: a.hitstun ?? 0.7, unblockable: true, color: a.color, sound: 'axeHit', scale: 1.4, dir: forwardFromYaw(f.yaw) });
            world.fx.burst(opp.chestPos(), { count: 20, color: a.color, speed: 4, life: 0.4, size: 0.2 });
            world.cameraRig.shake(0.25, 0.2);
            betray(f, a.stacks ?? 2);
          }
          if (t >= end) { clear(); return true; }
          return false;
        },
        cancel: clear,
      };
    },
  },
  // Arremessa um objeto (granada, machado na corda...) usando um projétil configurado em `projectile`.
  throwProjectile: {
    start(f, a, world) {
      const tl = new Timeline();
      const opp = f.opponent;
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'throw_r', { restart: true, duration: a.windup + a.recovery });
      if (a.hideProp) f.rig.showProp(a.hideProp, false);
      if (a.showProp) f.rig.showProp(a.showProp, true);
      if (a.startSound) world.audio.play(a.startSound);
      const restore = () => {
        if (a.showProp) f.rig.showProp(a.showProp, false);
        if (a.hideProp) f.rig.showProp(a.hideProp, true);
      };
      tl.add(a.windup, () => {
        if (a.showProp) f.rig.showProp(a.showProp, false); // o objeto sai da mão
        // a.hand 'L': sai da mão esquerda (a Carina tira a faca do lado esquerdo do cinto e arremessa com ela)
        const origin = f.rig.sockets[a.hand === 'L' ? 'handL' : 'handR'].getWorldPosition(new THREE.Vector3());
        origin.y = Math.max(origin.y, 1.3);
        const target = opp && opp.state !== 'ko' ? opp.chestPos() : origin.clone().add(forwardFromYaw(f.yaw).multiplyScalar(10));
        const dir = target.sub(origin).normalize();
        world.projectiles.spawn(f, { ...a.projectile, element: a.element }, origin, dir);
        world.audio.play(a.sound || 'knifeThrow');
      });
      tl.add(a.windup + a.recovery - 0.02, () => { if (a.hideProp) f.rig.showProp(a.hideProp, true); });
      tl.end(a.windup + a.recovery);
      return seqFrom(tl, { cancel: restore });
    },
  },

  // Aguiar — coloca a máscara do Mutilador Noturno: mais dano, mais rápido, aguenta golpes e
  // cada golpe físico faz sangrar. Mas a intenção assassina toma conta: não consegue defender.
  maskForm: {
    start(f, a, world) {
      if (f.findBuff('mask')) {
        f.notify('JÁ MASCARADO');
        return null;
      }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('concentrate', { restart: true, duration: 0.75 });
      if (!a.noMask) world.audio.play('maskOn');
      // a.wild (Eloy — Focinheira): depois de trancar a máscara ele RUGE e muda de postura (a.idleAnim) até ela sair
      if (a.wild) tl.add(0.5, () => { f.anim.play(a.wild.anim || 'taunt_roar', { restart: true, duration: 0.25 }); world.audio.play('drain', { volume: 0.6, pitch: 0.55 }); if (a.wild.shout) f.notify(a.wild.shout, true); });
      const face = () => f.rig.joints.hd.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.15, 0));
      tl.add(0.45, () => {
        if (f.rig.props.maskOn && !a.noMask) f.rig.showProp('maskOn', true);
        world.fx.burst(face(), { count: 30, color: a.color, speed: 3, life: 0.6, size: 0.2, gravity: 5 });
        world.fx.flash(face(), { color: a.color, size: 1.6, life: 0.15 });
        world.cameraRig.shake(0.2, 0.2);
        const prevTint = f.buffTint;
        f.buffTint = { color: a.color, base: 0.1 };
        f.armorHits = (f.armorHits || 0) + (a.armor || 0);
        const aura = world.fx.emitter({ rate: 14, follow: () => f.chestPos(), particle: { color: 0x5a0008, kind: 'smoke', speed: 0.3, up: 0.6, spread: 0.4, life: 0.8, size: 0.5 } });
        // os olhos brancos brilhando e o vapor da raiva saindo da focinheira
        const eyes = a.wild ? world.fx.emitter({ rate: 18, follow: () => f.rig.joints.hd.getWorldPosition(new THREE.Vector3()), particle: { color: a.wild.color ?? 0xd01a1a, speed: 0.5, up: 1.2, spread: 0.25, life: 0.45, size: 0.18 } }) : null;
        const prevMap = f.anim.animMap;
        if (a.idleAnim) f.anim.animMap = { ...prevMap, idle: a.idleAnim };
        f.addBuff({
          type: 'mask', name: a.label || 'MUTILADOR NOTURNO', time: a.duration, duration: a.duration,
          mult: a.damageMult, affects: ['melee', 'ranged'], speedMult: a.speedMult, noBlock: a.noBlock,
          meleeBleed: a.bleed, atkSpeed: a.atkSpeed,
          onEnd() {
            aura.stop();
            if (eyes) eyes.stop();
            // o despertar que veste a mesma máscara (Eloy — O Show Não Para) segura a máscara e a postura
            const aw = f.findBuff('awakened');
            if (a.idleAnim) f.anim.animMap = { ...f.anim.animMap, idle: aw?.idleAnim || prevMap.idle };
            if (f.rig.props.maskOn && !a.noMask && !aw?.keepProps?.includes('maskOn')) f.rig.showProp('maskOn', false);
            f.armorHits = 0;
            if (f.buffTint && f.buffTint.color === a.color) f.buffTint = prevTint || null;
          },
        });
        f.notify(a.label || 'MUTILADOR NOTURNO', true);
      });
      tl.end(0.75);
      return seqFrom(tl);
    },
  },

  // Aguiar — Armadilha de urso: arma no chão à frente; quem pisa fica preso (atordoado), toma dano e sangra.
  // Só uma armadilha por vez; some depois de um tempo.
  bearTrap: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('sniper_kneel', { restart: true, duration: 0.55 });
      tl.add(0.35, () => {
        if (f.trap) f.trap.remove();
        const F = forwardFromYaw(f.yaw);
        const pos = new THREE.Vector3(f.pos.x + F.x * (a.distance ?? 1.4), 0.03, f.pos.z + F.z * (a.distance ?? 1.4));
        const mesh = new THREE.Group();
        const steel = new THREE.MeshStandardMaterial({ color: 0x6a6460, metalness: 0.8, roughness: 0.45 });
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.04, 10), steel);
        mesh.add(base);
        const jaws = [];
        for (const s of [-1, 1]) {
          const jaw = new THREE.Group();
          const arc = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.02, 4, 18, Math.PI), steel);
          arc.rotation.x = -Math.PI / 2;
          jaw.add(arc);
          for (let k = 1; k < 8; k++) {
            const ang = (k / 8) * Math.PI;
            const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 4), steel);
            tooth.position.set(Math.cos(ang) * 0.34, 0.04, Math.sin(ang) * 0.34 * -1);
            jaw.add(tooth);
          }
          jaw.rotation.order = 'YXZ';
          jaw.rotation.y = s > 0 ? 0 : Math.PI;
          mesh.add(jaw);
          jaws.push(jaw);
        }
        mesh.position.copy(pos);
        world.scene.add(mesh);
        world.audio.play('grenadePin', { volume: 0.6 });
        let t = 0;
        let sprung = false;
        let shut = 0;
        let done = false;
        const self = {
          update(dt) {
            t += dt;
            if (done) return true;
            const opp = f.opponent;
            if (sprung) {
              shut = Math.min(1.45, shut + dt * 20);
              for (const j of jaws) j.rotation.x = -shut; // as duas mandíbulas sobem e se fecham
              if (t > 1.2) done = true;
              return done;
            }
            if (t > (a.life ?? 14)) return (done = true);
            if (t < (a.armTime ?? 0.4) || !opp || opp.state === 'ko' || !opp.onGround || opp.isInvulnerable()) return false;
            if (Math.hypot(opp.pos.x - pos.x, opp.pos.z - pos.z) > (a.radius ?? 0.7)) return false;
            // fecha!
            sprung = true;
            t = 0;
            world.audio.play('trapSnap');
            world.fx.burst(new THREE.Vector3(pos.x, 0.3, pos.z), { count: 26, color: 0x9a0010, speed: 4, up: 1.5, life: 0.6, size: 0.2, gravity: 8 });
            const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', knockback: 0, hitstun: 0.3, reaction: false, sound: 'bladeHit', color: 0x9a0010, pos: new THREE.Vector3(pos.x, 0.4, pos.z), unblockable: true });
            if (typeof res === 'number' && opp.state !== 'ko') {
              opp.stun(a.stun ?? 1.2, 'stagger');
              opp.vel.set(0, 0, 0);
              if (a.bleed) opp.applyBleed(a.bleed, f);
              opp.notify('PRESO NA ARMADILHA', true);
            }
            return false;
          },
          dispose() { world.scene.remove(mesh); mesh.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); if (f.trap === self) f.trap = null; },
          remove() { done = true; },
        };
        f.trap = self;
        world.addTicker(self);
      });
      tl.end(0.55);
      return seqFrom(tl);
    },
  },

  // Aguiar — Predador de Sangue: memoriza o cheiro do alvo; por alguns segundos todos os ataques
  // contra ele ficam mais fortes e o rastro de sangue dele fica visível.
  predatorScent: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      if (f.findBuff('scent')) {
        f.notify('JÁ FAREJANDO');
        return null;
      }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('breath', { restart: true, duration: 0.55 });
      world.audio.play('heartbeat', { volume: 0.8 });
      tl.add(0.3, () => {
        const trail = world.fx.emitter({ rate: 10, follow: () => opp.chestPos(), particle: { color: 0xb0101c, speed: 0.2, spread: 0.3, life: 1.2, size: 0.16, gravity: 2 } });
        world.fx.ring(opp.chestPos(), { color: a.color, radius: 1.2, life: 0.5, vertical: true, yaw: f.yaw });
        f.addBuff({
          type: 'scent', name: 'PREDADOR DE SANGUE', time: a.duration, duration: a.duration,
          mult: a.damageMult, affects: ['melee', 'ranged', 'ability'], speedMult: a.speedMult,
          onEnd() { trail.stop(); },
        });
        opp.notify('FAREJADO', true);
      });
      tl.end(0.55);
      return seqFrom(tl);
    },
  },

  // Erin — Bênção Maldita: perto de eletricidade, a mão brilha em ciano e ela vê o futuro:
  // recupera todas as esquivas e os próximos ataques ficam mais fortes por alguns segundos.
  blessing: {
    start(f, a, world) {
      if (f.findBuff('blessing')) {
        f.notify('JÁ ABENÇOADA');
        return null;
      }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('concentrate', { restart: true, duration: 0.6 });
      world.audio.play('ritual', { volume: 0.6 });
      const hand = () => f.rig.sockets.handL.getWorldPosition(new THREE.Vector3());
      const sparks = world.fx.emitter({ rate: 40, follow: hand, particle: { color: a.color, speed: 1.4, spread: 0.5, life: 0.25, size: 0.1 } });
      tl.add(0.4, () => {
        for (let k = 0; k < 5; k++) world.fx.lightning(hand(), hand().add(new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2)), { color: a.color, life: 0.2 });
        world.fx.flash(f.chestPos(), { color: a.color, size: 2.2, life: 0.18 });
        f.dodges = Math.max(f.dodges, a.dodges ?? 4);
        f.addBuff({
          type: 'blessing', name: 'BÊNÇÃO MALDITA', time: a.duration, duration: a.duration,
          mult: a.damageMult, affects: ['melee', 'ranged', 'ability'],
          onEnd() { sparks.stop(); },
        });
        f.notify('BÊNÇÃO MALDITA', true);
      });
      tl.end(0.6);
      return seqFrom(tl, { cancel: () => sparks.stop() });
    },
  },
});

// ------------------------------------------------------------------ LABIRINTO e XANDE
Object.assign(ABILITY_TYPES, {
  // Labirinto — Labirinto Mental: prende a mente do alvo num labirinto; por alguns segundos ele anda numa
  // direção que muda sozinha. Com o capacete vira Labirinto Abissal (dura mais).
  mentalMaze: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('point', { restart: true, duration: a.windup + a.recovery });
      world.audio.play('fearGaze', { pitch: 0.8 });
      tl.add(a.windup, () => {
        if (!inCone(f, opp, a.range, a.arc) || opp.isInvulnerable()) { f.notify('ERROU', true); return; }
        const abyss = !!f.findBuff('helmet');
        const dur = a.duration * (abyss ? a.helmetMult ?? 1.6 : 1);
        const head = () => opp.rig.joints.hd.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0));
        const glyph = world.fx.emitter({ rate: 26, follow: head, particle: { color: a.color, speed: 0.3, spread: 0.35, life: 0.45, size: 0.12 } });
        world.fx.ring(new THREE.Vector3(opp.pos.x, 0.06, opp.pos.z), { color: a.color, radius: 1.6, life: 0.6 });
        const old = opp.findBuff('maze');
        if (old) old.time = dur;
        else {
          let k = 0;
          const buff = {
            type: 'maze', name: abyss ? 'LABIRINTO ABISSAL' : 'LABIRINTO MENTAL', time: dur, duration: dur, mazeMove: true, mazeAngle: Math.PI * 0.75,
            pullTo: abyss ? f : null, // Abissal: a direção é escolhida pelo Labirinto (anda até ele)
            onTick(dt) {
              k += dt;
              // a cada meio segundo o "corredor" vira para outro lado
              if (k > 0.5) { k = 0; buff.mazeAngle = (Math.random() < 0.5 ? 1 : -1) * (Math.PI * (0.5 + Math.random() * 0.5)); }
            },
            onEnd() { glyph.stop(); },
          };
          opp.addBuff(buff);
        }
        opp.notify(abyss ? 'LABIRINTO ABISSAL' : 'LABIRINTO MENTAL', true);
        world.onHit && world.onHit(f, opp, 0, { kind: 'ability', ability: a.id });
      });
      tl.end(a.windup + a.recovery);
      return seqFrom(tl);
    },
  },

  // Labirinto — Consumir Momento: marca o chão onde o alvo está com uma espiral; ao estalar os dedos,
  // a espiral estoura e destrói a área (dano de Morte). Dá para sair de cima se perceber a marca.
  consumeMoment: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('concentrate', { restart: true, duration: 0.5 });
      const helmet = !!f.findBuff('helmet');
      const R = a.radius * (helmet ? 1.35 : 1);
      const dmg = Math.round(a.damage * (helmet ? 1.3 : 1));
      const center = new THREE.Vector3(opp.pos.x, 0.05, opp.pos.z);
      // espiral no chão
      const spiral = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });
      for (let i = 0; i < 4; i++) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(R * (0.25 + i * 0.25) - 0.06, R * (0.25 + i * 0.25), 40, 1, i * 0.8, Math.PI * 1.6), mat);
        ring.rotation.x = -Math.PI / 2;
        spiral.add(ring);
      }
      spiral.position.copy(center);
      world.scene.add(spiral);
      let t = 0;
      world.addTicker({
        update(dt) {
          t += dt;
          mat.opacity = Math.min(0.85, t * 1.6);
          spiral.rotation.y += dt * (1 + t * 3);
          return t >= a.delay;
        },
        dispose() { world.scene.remove(spiral); mat.dispose(); },
      });
      // a explosão acontece depois: o Labirinto já fica livre para agir enquanto a espiral gira
      world.after(a.delay - 0.15, () => { if (f.state === 'idle') f.anim.play('point', { restart: true, duration: 0.3 }); world.audio.play('chainPull', { volume: 0.5 }); });
      world.after(a.delay, () => {
        world.fx.flash(center.clone().setY(1), { color: a.color, size: R * 2, life: 0.2 });
        world.fx.ring(center, { color: a.color, radius: R, life: 0.45 });
        world.fx.burst(center.clone().setY(0.6), { count: 50, color: 0x0c0a0e, kind: 'smoke', speed: 4, up: 1.5, life: 0.9, size: 0.8, grow: 1 });
        world.fx.burst(center.clone().setY(0.6), { count: 40, color: a.color, speed: 8, life: 0.5, size: 0.25 });
        world.audio.play('explosion', { volume: 0.8 });
        world.cameraRig.shake(0.3, 0.2);
        if (opp.state !== 'ko' && !opp.isInvulnerable() && Math.hypot(opp.pos.x - center.x, opp.pos.z - center.z) <= R + opp.radius) {
          applyHit(world, f, opp, { damage: dmg, kind: 'ability', element: 'morte', knockback: 3, launch: true, lowLaunch: true, color: a.color, sound: 'heavyPunch', scale: 1.5, pos: opp.chestPos() });
        }
      });
      tl.end(0.5);
      return seqFrom(tl);
    },
  },

  // Labirinto — Capacete do ???: põe o elmo do sorriso; por alguns segundos os rituais ficam mais fortes
  // (Rajada Caótica vira Tempestade Caótica, Labirinto Mental vira Abissal, Consumir Momento cresce).
  helmetForm: {
    start(f, a, world) {
      if (f.findBuff('helmet')) { f.notify('JÁ COM O CAPACETE'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('concentrate', { restart: true, duration: 0.7 });
      world.audio.play('maskOn', { pitch: 0.8 });
      tl.add(0.4, () => {
        const head = f.rig.joints.hd.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.15, 0));
        if (f.rig.props.helmetOn) f.rig.showProp('helmetOn', true);
        world.fx.burst(head, { count: 24, color: a.color, speed: 3, life: 0.5, size: 0.18 });
        world.fx.flash(head, { color: a.color, size: 1.6, life: 0.15 });
        const aura = world.fx.emitter({ rate: 16, follow: () => f.chestPos(), particle: { color: a.color, speed: 0.6, up: 0.6, spread: 0.6, life: 0.6, size: 0.14 } });
        f.addBuff({
          type: 'helmet', name: 'CAPACETE DO ???', time: a.duration, duration: a.duration,
          mult: a.damageMult, affects: ['ranged', 'ability'],
          onEnd() { aura.stop(); if (f.rig.props.helmetOn) f.rig.showProp('helmetOn', false); },
        });
        f.notify('???', true);
      });
      tl.end(0.7);
      return seqFrom(tl);
    },
  },

  // Kaiser — Dendrobium: raízes roxas e uma flor brotam do chão sob o alvo e o prendem (ritual de Energia)
  rootTrap: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('ALVO LONGE DEMAIS'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('point', { restart: true, duration: a.delay + 0.2 });
      world.audio.play('ritual', { volume: 0.5, pitch: 1.5 });
      const c = new THREE.Vector3(opp.pos.x, 0.05, opp.pos.z);
      world.fx.ring(c, { color: a.color, radius: a.radius, life: a.delay + 0.1 });
      // a.organic (Marban, v6.1.0 — "raízes orgânicas como os tentáculos do Lodo, verdes e com flores"): as raízes são
      // tentáculos vivos (inkTentacle) que brotam do chão, arqueiam e ENROLAM no alvo; flores abrem em volta da base
      if (a.organic) {
        tl.add(a.delay, () => {
          const caught = opp.state !== 'ko' && !opp.isInvulnerable() && Math.hypot(opp.pos.x - c.x, opp.pos.z - c.z) <= a.radius + opp.radius;
          const n = 7;
          const greens = a.rootColors || [0x3f7a2a, 0x2f5f22, 0x4f8a34, 0x5a4a24];
          for (let i = 0; i < n; i++) {
            const ang = (i / n) * Math.PI * 2 + Math.random() * 0.4;
            const r = a.radius * (0.6 + Math.random() * 0.4);
            const from = new THREE.Vector3(c.x + Math.sin(ang) * r, 0.02, c.z + Math.cos(ang) * r);
            const k = i % 3;
            const end = caught
              ? () => new THREE.Vector3(opp.pos.x, opp.pos.y + 0.35 + k * 0.42, opp.pos.z)
              : new THREE.Vector3(c.x + Math.sin(ang) * r * 0.3, 1.1 + k * 0.4, c.z + Math.cos(ang) * r * 0.3);
            inkTentacle(world, from, end, { grow: 0.2, hold: Math.max(0.2, a.hold - 0.1), retract: 0.35, coil: caught, radius: 0.085 + (i % 2) * 0.03, arc: 0.7, wiggle: 0.08, color: greens[i % greens.length], emissive: 0x0e2a08 });
          }
          // as FLORES do druida: abrem em volta da base e murcham quando as raízes descem
          const flowers = new THREE.Group();
          const petalCols = a.petals || [0xf4e0f0, 0xffd84a, 0xe86aa0, 0xffffff];
          const mats = [];
          for (let i = 0; i < 10; i++) {
            const fl = new THREE.Group();
            const pm = new THREE.MeshToonMaterial({ color: petalCols[i % petalCols.length], emissive: 0x201810, emissiveIntensity: 0.3 });
            mats.push(pm);
            for (let p = 0; p < 5; p++) {
              const pet = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), pm);
              pet.scale.set(1, 0.35, 0.55);
              const pa = (p / 5) * Math.PI * 2;
              pet.position.set(Math.cos(pa) * 0.06, 0, Math.sin(pa) * 0.06);
              pet.rotation.y = -pa;
              fl.add(pet);
            }
            const core = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffc840 }));
            fl.add(core);
            const ang = Math.random() * Math.PI * 2;
            const r = a.radius * (0.4 + Math.random() * 0.75);
            fl.position.set(c.x + Math.sin(ang) * r, 0.08 + Math.random() * 0.12, c.z + Math.cos(ang) * r);
            fl.rotation.set((Math.random() - 0.5) * 0.5, Math.random() * 6, (Math.random() - 0.5) * 0.5);
            fl.scale.setScalar(0.01);
            fl.userData.d = Math.random() * 0.25;
            flowers.add(fl);
          }
          world.scene.add(flowers);
          let t = 0;
          world.addTicker({
            update(dt) {
              t += dt;
              for (const fl of flowers.children) {
                const k = t < a.hold + 0.2 ? Math.min(1, Math.max(0, (t - fl.userData.d) * 5)) : Math.max(0, 1 - (t - a.hold - 0.2) * 3);
                fl.scale.setScalar(Math.max(0.01, k * 1.6));
              }
              return t > a.hold + 0.6;
            },
            dispose() { world.scene.remove(flowers); flowers.traverse((o) => o.geometry && o.geometry.dispose()); mats.forEach((mm) => mm.dispose()); },
          });
          world.audio.play('chainPull', { pitch: 0.75 });
          world.fx.burst(c.clone().setY(0.4), { count: 26, color: 0x6aa84a, speed: 3, up: 1.6, life: 0.6, size: 0.14 }); // folhas
          world.fx.burst(c.clone().setY(0.5), { count: 12, color: 0xf4e0f0, speed: 2, up: 2, life: 0.8, size: 0.08 }); // pétalas
          tl.add(a.delay + 0.15, () => {
            if (!caught || opp.state === 'ko' || opp.isInvulnerable()) return;
            const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', knockback: 0, hitstun: 0.3, reaction: false, color: a.color, sound: 'clawHit', element: a.element });
            if (typeof res === 'number' && opp.state !== 'ko') { opp.stun(a.hold, 'stagger', { bind: true }); opp.vel.set(0, 0, 0); opp.notify('PRESO PELAS RAÍZES', true); }
          });
        });
        tl.end(a.delay + 0.2);
        return seqFrom(tl);
      }
      tl.add(a.delay, () => {
        // raízes subindo em volta (efeito) + flor no centro
        const roots = new THREE.Group();
        // a.rootColor / a.flower false: as raízes de madeira do Mael (Raízes de Treb Ciach) sem a flor de muitos olhos do Kaiser
        const mat = new THREE.MeshStandardMaterial({ color: a.rootColor ?? 0x4a2a6a, roughness: 0.8, emissive: a.color, emissiveIntensity: 0.25 });
        for (let i = 0; i < 9; i++) {
          const ang = (i / 9) * Math.PI * 2;
          const root = new THREE.Mesh(new THREE.ConeGeometry(0.07, 1.4 + Math.random() * 0.6, 5), mat);
          root.position.set(Math.sin(ang) * 0.55, 0.6, Math.cos(ang) * 0.55);
          root.rotation.set(Math.cos(ang) * -0.5, 0, Math.sin(ang) * 0.5);
          roots.add(root);
        }
        const flower = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: a.color }));
        flower.scale.set(1.3, 0.5, 1.3);
        flower.position.y = 1.9;
        if (a.flower !== false) roots.add(flower);
        roots.position.copy(c);
        roots.scale.setScalar(0.01);
        world.scene.add(roots);
        let t = 0;
        world.addTicker({
          update(dt) { t += dt; roots.scale.setScalar(Math.min(1, t * 6)); if (t > a.hold) roots.position.y -= dt * 4; return t > a.hold + 0.4; },
          dispose() { world.scene.remove(roots); roots.traverse((o) => o.geometry && o.geometry.dispose()); mat.dispose(); },
        });
        world.fx.burst(c.clone().setY(0.5), { count: 30, color: a.color, speed: 4, up: 2, life: 0.5, size: 0.18 });
        if (!opp.isInvulnerable() && Math.hypot(opp.pos.x - c.x, opp.pos.z - c.z) <= a.radius + opp.radius) {
          const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', knockback: 0, hitstun: 0.3, reaction: false, color: a.color, sound: 'clawHit' });
          if (typeof res === 'number' && opp.state !== 'ko') { opp.stun(a.hold, 'stagger', { bind: true }); opp.vel.set(0, 0, 0); opp.notify(a.label || 'PRESO PELAS RAÍZES', true); }
        }
      });
      tl.end(a.delay + 0.2);
      return seqFrom(tl);
    },
  },

  // Kaiser — Balas Amaldiçoadas: saca a Desert Eagle e dispara uma rajada de balas carregadas de Energia
  cursedShots: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'shoot_rifle', { restart: true, duration: a.windup + a.count * a.interval + 0.2 });
      const restore = () => {
        if (a.showProp) f.rig.showProp(a.showProp, false);
        if (a.hideProp) f.rig.showProp(a.hideProp, true);
      };
      if (a.showProp) f.rig.showProp(a.showProp, true);
      if (a.hideProp) f.rig.showProp(a.hideProp, false);
      tl.add(a.windup + a.count * a.interval + 0.18, restore);
      for (let i = 0; i < a.count; i++) {
        tl.add(a.windup + i * a.interval, () => {
          const from = f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
          from.y = Math.max(from.y, 1.2);
          const target = f.opponent && f.opponent.state !== 'ko' ? f.opponent.chestPos() : from.clone().add(forwardFromYaw(f.yaw).multiplyScalar(10));
          const dir = target.sub(from).normalize();
          // leque: cada tiro sai um pouco aberto para os lados (spread em graus)
          if (a.spread) dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), ((i - (a.count - 1) / 2) / Math.max(1, a.count - 1)) * a.spread * DEG);
          world.projectiles.spawn(f, { ...a.projectile, volley: (f.cursedVolley = (f.cursedVolley || 0) + (i === 0 ? 1 : 0)) + 10000 }, from, dir);
          world.fx.flash(from, { color: a.projectile.color, size: 1, life: 0.08 });
          world.audio.play(a.shotSound || 'sniper', { volume: 0.5, pitch: 1.4 });
        });
      }
      // a.emptyClick (Caíto, cânone: sem munição na hora de atirar no Henri): depois da última bala, o clique do tambor vazio
      if (a.emptyClick) tl.add(a.windup + a.count * a.interval + 0.05, () => { f.notify('*CLIQUE*'); world.audio.play('reload', { volume: 0.6, pitch: 1.6 }); });
      tl.end(a.windup + a.count * a.interval + 0.2);
      return seqFrom(tl, { cancel: restore });
    },
  },

  // Golpe giratório em volta do corpo (Gal — Corrente Giratória): vários acertos numa área, o último lança
  sweepStrike: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      const total = a.windup + a.hits * a.interval + a.recovery;
      f.anim.play(a.anim || 'spin_kick', { restart: true, duration: total });
      world.audio.play(a.startSound || 'swing', { volume: 0.8 });
      const parts = splitDamage(a.damage, Array(a.hits).fill(1));
      for (let i = 0; i < a.hits; i++) {
        tl.add(a.windup + i * a.interval, () => {
          // a.pull: no 1º giro as correntes laçam quem estiver até a.pull metros além do raio e o arrastam para dentro
          if (i === 0 && a.pull && opp && opp.state !== 'ko' && !opp.isInvulnerable() && Math.abs(opp.pos.y - f.pos.y) < 2) {
            const d = distXZ(f.pos, opp.pos);
            if (d > 1.4 && d - opp.radius <= a.radius + a.pull) {
              const k = (d - 1.4) / d;
              opp.pos.x -= (opp.pos.x - f.pos.x) * k;
              opp.pos.z -= (opp.pos.z - f.pos.z) * k;
              opp.vel.set(0, opp.vel.y, 0);
              world.fx.lightning(new THREE.Vector3(f.pos.x, f.pos.y + 1.1, f.pos.z), opp.chestPos(), { color: a.color, life: 0.15 });
              world.audio.play('chainPull', { volume: 0.6 });
            }
          }
          const c = new THREE.Vector3(f.pos.x, f.pos.y + 1.1, f.pos.z);
          world.fx.slash(c, f.yaw + i * 2.1, { color: a.color, radius: a.radius, arc: 6.2, life: 0.25, width: 0.4, roll: 0.15 * (i % 2 ? 1 : -1) });
          world.audio.play(a.hitSound ? 'swing' : 'blade', { volume: 0.5 });
          if (!opp || opp.state === 'ko' || opp.isInvulnerable()) return;
          if (distXZ(f.pos, opp.pos) - opp.radius > a.radius || Math.abs(opp.pos.y - f.pos.y) > 2) return;
          const last = i === a.hits - 1;
          applyHit(world, f, opp, {
            damage: parts[i], kind: 'ability', element: a.element, knockback: last ? a.knockback : 0.6, hitstun: last ? 0.6 : 0.35,
            launch: last && !!a.launch, lowLaunch: last && !!a.launch, sound: a.hitSound || 'bladeHit', color: a.color, scale: last ? 1.6 : 0.8,
            dir: new THREE.Vector3(opp.pos.x - f.pos.x, 0, opp.pos.z - f.pos.z).normalize(),
          });
        });
      }
      tl.end(total);
      return seqFrom(tl);
    },
  },

  // Investida com corte (Joui — Corte das Sombras): avança rápido em linha reta e corta o primeiro que encontrar
  dashStrike: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      if (a.shout) f.notify(a.shout, true); // o grito antes de se jogar (ex.: "EU TOMO A FRENTE!" do Fergus)
      const dashTime = a.distance / a.speed;
      // prelude: um gesto antes do avanço (ex.: a provocação teatral da Finta do Arnaldo)
      if (a.preludeAnim) {
        f.anim.play(a.preludeAnim, { restart: true, duration: a.windup });
        tl.add(a.windup, () => f.anim.play(a.anim || 'dash_slash', { restart: true, duration: dashTime + a.recovery }));
      } else f.anim.play(a.anim || 'dash_slash', { restart: true, duration: a.windup + dashTime + a.recovery });
      world.audio.play(a.startSound || 'blink', { volume: 0.7 });
      const trail = world.fx.emitter({ rate: 90, follow: () => f.chestPos(), particle: { color: a.color, kind: a.trailKind || 'smoke', speed: 0.5, spread: 0.3, life: 0.35, size: 0.35 } });
      trail.visible = false;
      let hit = false;
      let done = false;
      tl.each((t) => {
        const dashing = t >= a.windup && t < a.windup + dashTime && !done;
        trail.visible = dashing;
        if (!dashing) { f.vel.x = 0; f.vel.z = 0; return; }
        const F = forwardFromYaw(f.yaw);
        f.vel.x = F.x * a.speed;
        f.vel.z = F.z * a.speed;
        f.invuln = Math.max(f.invuln, a.iframes ? 0.05 : 0);
        if (!hit && opp && opp.state !== 'ko' && distXZ(f.pos, opp.pos) - opp.radius <= a.range && Math.abs(angleDiff(f.yaw, yawTo(f.pos, opp.pos))) < 1.2) {
          hit = true;
          done = true;
          world.fx.slash(f.chestPos(), f.yaw, { color: a.color, radius: 2.2, arc: 2.6, life: 0.3, width: 0.45, roll: 0.5 });
          // o corte em X (Punhal X): segundo risco cruzando o primeiro
          if (a.xSlash) world.fx.slash(f.chestPos(), f.yaw, { color: a.color, radius: 2.2, arc: 2.6, life: 0.3, width: 0.45, roll: -0.5 });
          if (!opp.isInvulnerable()) {
            const res = applyHit(world, f, opp, {
              damage: a.damage, kind: 'ability', element: a.element, knockback: a.knockback, hitstun: a.hitstun ?? 0.6,
              launch: !!a.launch, lowLaunch: !!a.launch, guardCrush: a.guardCrush, guardBreak: a.guardBreak, sound: a.hitSound || 'bladeHit', color: a.color, scale: 1.6, dir: forwardFromYaw(f.yaw),
            });
            if (a.blind && typeof res === 'number' && res > 0) blindFighter(world, opp, a.blind); // Punhal X (Jae)
            if (a.bleed && typeof res === 'number' && res > 0 && opp.state !== 'ko') opp.applyBleed(a.bleed, f); // Vulto Retalhador (Raziel)
            // a.reposition (Carina — Bater e Reposicionar): no mesmo movimento ela rola para as costas do alvo, que fica
            // desprevenido (a Precognição não deixa)
            if (a.reposition && typeof res === 'number' && res > 0 && opp.state !== 'ko') {
              const F = forwardFromYaw(f.yaw);
              const spot = findSpotBehind(world.arena, { x: opp.pos.x, z: opp.pos.z, yaw: yawTo(f.pos, opp.pos) + Math.PI }, { distance: a.reposition, radius: f.radius || 0.5 });
              const to = spot ? new THREE.Vector3(spot.x, f.pos.y, spot.z) : new THREE.Vector3(opp.pos.x + F.x * a.reposition, f.pos.y, opp.pos.z + F.z * a.reposition);
              world.fx.burst(f.chestPos(), { count: 14, color: a.color, kind: 'smoke', speed: 1.6, life: 0.4, size: 0.3 });
              f.pos.copy(to);
              f.yaw = yawTo(f.pos, opp.pos);
              if (!hasPassive(opp, 'precognition')) opp.surprised = Math.max(opp.surprised || 0, 0.6);
            }
          }
        }
      });
      tl.add(a.windup + dashTime, () => { trail.stop(); if (!hit) world.fx.slash(f.chestPos(), f.yaw, { color: a.color, radius: 2, arc: 2.4, life: 0.25, width: 0.35 }); });
      tl.end(a.windup + dashTime + a.recovery);
      return seqFrom(tl, { cancel: () => trail.stop() });
    },
  },

  // ------------------------------------------------------------------ LÍRIO
  // GOLPE PESADO: prepara → concentra → desloca o corpo → golpe → impacto → recupera. Difícil de acertar (preparação
  // visível e alcance curto), muito recompensador quando acerta. Resiste a UM golpe pequeno depois que já concentrou.
  heavyBlow: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp && distXZ(f.pos, opp.pos) < 8) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'hammer_heavy', { restart: true, duration: a.duration });
      world.audio.play('carga', { volume: 0.6, pitch: 0.7 });
      // a.showProp / a.hideProp: a peça na mão só durante o golpe (o taco de sinuca da Ivete); volta no fim e se cancelar
      const props = f.rig && f.rig.props ? f.rig.props : {};
      const swap = (on) => {
        if (a.showProp && props[a.showProp]) f.rig.showProp(a.showProp, on);
        for (const n of (a.hideProp || '').split('+').filter(Boolean)) if (props[n]) f.rig.showProp(n, !on);
      };
      swap(true);
      const now = world.time;
      f.superArmor = { from: now + a.armorFrom, to: now + a.impact, max: a.armorMax ?? 45, hits: a.armorHits ?? 1 };
      let hit = false;
      tl.add(a.armorFrom, () => {
        // concentração: pés fincados levantam poeira
        world.fx.play('FX_DUST', f.pos, { scale: 0.6 });
        world.audio.play('heavyPunch', { volume: 0.3, pitch: 0.5 });
      });
      // a.hop (o SALTO do Quibungo): o passo vira um pulo de verdade — sobe a.hop m/s e cai em cima na hora do golpe
      const air = a.hop ? (2 * a.hop) / COMBAT.gravity : 0;
      let hopped = false;
      tl.each((t) => {
        // a.track (Decepar): continua virando para o alvo durante a preparação
        if (a.track && t < a.impact && opp && opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
        if (a.hop && !hopped && t >= a.impact - air) {
          hopped = true;
          f.vel.y = a.hop;
          f.onGround = false;
          world.fx.play('FX_DUST', f.pos, { scale: 1.0 });
          world.audio.play('jump', { volume: 0.9, pitch: 0.6 });
        }
        // no ar, segue a presa: a distância que falta vira a velocidade (até a.step)
        if (a.hop && hopped && t < a.impact) {
          const F = forwardFromYaw(f.yaw);
          const left = opp ? Math.max(0, distXZ(f.pos, opp.pos) - 1.1) : a.step * air;
          const sp = Math.min(a.step, left / Math.max(0.05, a.impact - t));
          f.vel.x = F.x * sp;
          f.vel.z = F.z * sp;
          return;
        }
        // deslocamento do corpo à frente logo antes do golpe
        if (!a.hop && t > a.impact - (a.stepTime ?? 0.2) && t < a.impact && !(opp && distXZ(f.pos, opp.pos) < 1.3)) {
          const F = forwardFromYaw(f.yaw);
          f.vel.x = F.x * a.step;
          f.vel.z = F.z * a.step;
        } else { f.vel.x = 0; f.vel.z = 0; }
      });
      tl.add(a.impact, () => {
        const F = forwardFromYaw(f.yaw);
        const at = new THREE.Vector3(f.pos.x + F.x * a.range * 0.7, 0, f.pos.z + F.z * a.range * 0.7);
        world.fx.play('FX_GROUND_SMASH', at, { scale: 1.2 });
        world.cameraRig.shake(0.55, 0.35);
        world.audio.play('heavyPunch', { volume: 1.1, pitch: 0.6 });
        if (!opp || opp.state === 'ko') return;
        const d = distXZ(f.pos, opp.pos) - opp.radius;
        const inArc = Math.abs(angleDiff(f.yaw, yawTo(f.pos, opp.pos))) <= (a.arc * DEG) / 2;
        // a.grazeOnDodge (Bote Retalhador do Raziel — cânone: "se o alvo conseguir desviar, toma metade"): quem está
        // esquivando (invulnerável) dentro do alcance ainda leva a fração do golpe
        if (a.grazeOnDodge && d <= a.range && inArc && opp.isInvulnerable()) {
          hit = true;
          const res = applyHit(world, f, opp, { damage: Math.round(a.damage * a.grazeOnDodge), kind: 'ability', element: a.element, knockback: a.knockback * 0.5, hitstun: 0.4, ignoreInvuln: true, sound: a.hitSound || 'heavyPunch', scale: 1.4, dir: F.clone() });
          if (typeof res === 'number') f.notify('PEGOU DE RASPÃO', true);
          return;
        }
        if (d <= a.range && inArc && Math.abs(opp.pos.y - f.pos.y) < 1.6) {
          hit = true;
          // a.downBonus (Decepar do Cristino): no alvo atordoado, agarrado ou puxado o golpe entra mais fundo
          const helpless = ['stun', 'grabbed', 'pulled'].includes(opp.state);
          let dmg = a.downBonus && helpless ? Math.round(a.damage * a.downBonus) : a.damage;
          if (a.downBonus && helpless) f.notify(a.downLabel || 'GOLPE CERTEIRO', true);
          // a.lowBonus (Decepar do Joui — cânone: "se o dano for suficiente para matar, pode decapitar"): no alvo com a
          // vida baixa (já "morrendo") o corte vai no pescoço
          if (a.lowBonus && opp.health <= opp.maxHealth * a.lowBonus.below) {
            dmg = Math.round(dmg * a.lowBonus.mult);
            f.notify(a.lowBonus.label || 'DECAPITOU', true);
          }
          // a.stun (Pressão Atmosférica do Dalmo): o alvo fica ATORDOADO no lugar em vez de ser lançado
          const res = applyHit(world, f, opp, {
            damage: dmg, kind: 'ability', element: a.element, knockback: a.knockback, hitstun: 1.0,
            launch: !a.stun, lowLaunch: !a.stun, stun: a.stun, guardCrush: a.guardCrush, guardBreak: !!a.guardBreak, sound: a.hitSound || 'heavyPunch', scale: 2.2, hitstop: 0.14,
            dir: F.clone(), strike: { impactFx: 'smash' },
          });
          if (a.stun && typeof res === 'number' && opp.state !== 'ko') opp.stun(a.stun);
          if (a.bleed && typeof res === 'number' && opp.state !== 'ko') opp.applyBleed(a.bleed, f);
          // a.drain (Devorar do Kerberos): parte do dano volta como vida
          if (a.drain && typeof res === 'number' && res > 0) {
            f.health = Math.min(f.maxHealth, f.health + res * a.drain);
            world.fx.burst(f.chestPos(), { count: 12, color: 0xff3040, speed: 2, up: 1.5, life: 0.6, size: 0.2 });
          }
          // a.noHeal (Decepar): FERIDA ABERTA — o alvo não se cura por um tempo
          if (a.noHeal && typeof res === 'number' && opp.state !== 'ko') {
            opp.blockHealing(a.noHeal);
            opp.notify('FERIDA ABERTA: SEM CURA', true);
          }
          // a.wound (Minerador, cânone: arrancou o braço do Arthur): o braço ferido bate mais fraco por um tempo
          if (a.wound && typeof res === 'number' && res > 0 && opp.state !== 'ko') {
            const old = opp.findBuff('bracoFerido');
            if (old) old.time = a.wound.duration;
            else opp.addBuff({ type: 'bracoFerido', name: 'BRAÇO FERIDO', time: a.wound.duration, duration: a.wound.duration, mult: a.wound.mult, affects: ['melee', 'ranged'] });
            opp.notify('BRAÇO FERIDO', true);
          }
        }
        // a.embers (Mael — Machadada): a Chama de Proteção estoura em brasas amarelas onde a machadinha desce
        if (a.embers) emberBurst(world, at.clone().setY(0.5), { big: true, color: a.color });
        // a.pressure: o soco solta uma onda de pressão atmosférica (distorção do ar e anel de choque à frente)
        if (a.pressure) {
          const c = new THREE.Vector3(f.pos.x + F.x * 1.2, 1.2, f.pos.z + F.z * 1.2);
          world.fx.distort(c, { color: a.color ?? 0xffb070, radius: a.pressure, life: 0.4 });
          world.fx.ring(c, { color: a.color ?? 0xffb070, radius: a.pressure, life: 0.35, vertical: true, yaw: f.yaw });
          world.fx.ring(new THREE.Vector3(f.pos.x + F.x * 1.5, 0.06, f.pos.z + F.z * 1.5), { color: a.color ?? 0xffb070, radius: a.pressure * 1.2, life: 0.45 });
          world.audio.play('shockwave', { volume: 0.7, pitch: 0.8 });
        }
      });
      // errou: fica cravado no chão por mais tempo (a recuperação anda devagar) — abertura para o adversário
      tl.add(a.impact + 0.02, () => { if (!hit) f.anim.speed = a.duration / (a.duration + (a.whiffRecovery || 0)); });
      tl.end(a.duration);
      let t = 0;
      return {
        update(dt) {
          t += dt;
          tl.update(dt);
          const done = t >= a.duration + (hit ? 0 : a.whiffRecovery || 0);
          if (done) { f.anim.speed = 1; swap(false); }
          return done;
        },
        cancel: () => { f.anim.speed = 1; swap(false); },
      };
    },
  },

  // CAI DENTRO: Lírio chama a atenção do inimigo e assume o confronto. Longe: avança correndo (pesado, sem
  // teletransporte) e dá uma ombrada; perto: só o grito. O inimigo fica PROVOCADO (só consegue atacar no corpo a
  // corpo por alguns segundos) e o Lírio se prepara para apanhar (recebe menos dano).
  caiDentro: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      let phase = distXZ(f.pos, opp.pos) > a.near ? 'run' : 'roar';
      let t = 0;
      let roarAt = 0;
      const dust = world.fx.emitter({ rate: 30, follow: () => new THREE.Vector3(f.pos.x, 0.2, f.pos.z), particle: { color: 0x9a8a72, kind: 'smoke', speed: 0.8, up: 0.4, life: 0.5, size: 0.45, grow: 1 } });
      dust.visible = phase === 'run';
      if (phase === 'run') {
        f.anim.play('dash_heavy', { restart: true });
        f.superArmor = { from: world.time, to: world.time + a.runTime + 0.3, max: 40, hits: 1 };
        world.audio.play('jump', { volume: 0.6, pitch: 0.7 });
      }
      const roar = () => {
        phase = 'roar';
        roarAt = t;
        dust.visible = false;
        f.vel.set(0, 0, 0);
        f.yaw = yawTo(f.pos, opp.pos);
        f.anim.play('taunt_roar', { restart: true, duration: a.roarTime });
        world.audio.play('fearGaze', { volume: 0.5, pitch: 0.55 });
        world.audio.play('heavyPunch', { volume: 0.4, pitch: 0.5 });
        world.fx.play('FX_DUST', f.pos, { scale: 1.3 });
        world.fx.ring(f.chestPos(), { color: 0xe8e0c8, radius: 2.6, life: 0.4, vertical: true, yaw: f.yaw });
        world.cameraRig.shake(0.2, 0.25);
        if (opp.state !== 'ko' && distXZ(f.pos, opp.pos) <= a.provokeRange) {
          const old = opp.findBuff('provoked');
          if (old) old.time = a.duration;
          else opp.addBuff({ type: 'provoked', name: 'PROVOCADO (CAI DENTRO)', time: a.duration, duration: a.duration, by: f });
          opp.notify('PROVOCADO!', true);
        }
        const mine = f.findBuff('caiDentro');
        if (mine) mine.time = a.duration;
        else f.addBuff({ type: 'caiDentro', name: 'CAI DENTRO', time: a.duration, duration: a.duration, takenMult: a.takenMult });
        f.notify('CAI DENTRO!', true);
      };
      if (phase === 'roar') roar();
      return {
        update(dt) {
          t += dt;
          if (phase === 'run') {
            f.yaw = yawTo(f.pos, opp.pos);
            const F = forwardFromYaw(f.yaw);
            f.vel.x = F.x * a.runSpeed;
            f.vel.z = F.z * a.runSpeed;
            const d = distXZ(f.pos, opp.pos);
            if (d <= 1.5 || t >= a.runTime) {
              f.vel.set(0, 0, 0);
              if (d <= 1.9 && !opp.isInvulnerable()) {
                // ombrada: empurra e desequilibra, abrindo espaço
                f.anim.play('shoulder_charge', { restart: true, duration: 0.4 });
                applyHit(world, f, opp, { damage: a.bashDamage, kind: 'ability', knockback: 4.5, hitstun: 0.5, stun: 0.3, sound: 'heavyPunch', scale: 1.4, dir: F.clone() });
                world.fx.play('FX_DUST', opp.pos, { scale: 0.9 });
                phase = 'bash';
                roarAt = t;
              } else roar();
            }
            return false;
          }
          if (phase === 'bash') {
            if (t - roarAt >= 0.35) roar();
            return false;
          }
          if (t - roarAt >= a.roarTime) { dust.stop(); return true; }
          return false;
        },
        cancel: () => dust.stop(),
      };
    },
  },

  // AMARRAS DE SANGUE "Magras": corda de tripas entrelaçadas que estala até o alvo e o prende por um instante.
  // Ritual de Sangue (mais forte contra Conhecimento pelo ciclo dos elementos).
  bloodBind: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('throw_r', { restart: true, duration: a.windup + 0.35 });
      world.audio.play('chainThrow', { volume: 0.7, pitch: 0.8 });
      const hand = () => f.rig.sockets.handL.getWorldPosition(new THREE.Vector3());
      let tip = null;
      let rope = null;
      let caught = false;
      tl.add(a.windup, () => {
        const connected = opp && opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(f.pos, opp.pos) <= a.range
          && Math.abs(angleDiff(f.yaw, yawTo(f.pos, opp.pos))) <= (a.arc * DEG) / 2;
        // errou: a ponta vai até o alcance (ou até bater num obstáculo no caminho)
        let end = connected ? opp.chestPos() : null;
        if (!end) {
          const from = hand();
          const fwd = forwardFromYaw(f.yaw);
          end = from.clone();
          for (let d = 0.5; d <= a.range; d += 0.5) {
            const pnt = from.clone().addScaledVector(fwd, d);
            if (world.arena.blocksPoint(pnt, 0.1)) break;
            end = pnt;
          }
        }
        tip = end.clone();
        const toFn = () => (caught && opp.state !== 'ko' ? opp.chestPos() : tip);
        if (a.gut) {
          // MAGRAS: duas cordas de tripas carnudas trançadas uma na outra
          rope = [0, Math.PI].map((phase) => world.fx.chain(hand, toFn, { rope: true, links: 44, thick: 0.034, twist: 0.035, turns: 7, phase, color: 0xa8343c, glow: 0x4a0008, sag: 0.12 }));
        } else rope = [world.fx.chain(hand, toFn, { rope: true, links: 26, thick: a.ropeThick, color: a.ropeColor ?? 0x8a1018, glow: a.ropeGlow ?? 0x3a0004, sag: 0.08 })];
        const stopRope = () => { if (rope) { rope.forEach((x) => x.alive && x.stop()); rope = null; } };
        if (!connected) {
          // a corda estica até a ponta e VOLTA para a mão; só então some (não fica presa no cenário)
          const out = 0.14;
          const back = 0.3;
          let t = 0;
          world.addTicker({
            update(dt) {
              t += dt;
              const h = hand();
              if (t < out) tip.lerpVectors(h, end, t / out);
              else tip.lerpVectors(end, h, Math.min(1, (t - out) / back));
              return t >= out + back;
            },
            dispose: stopRope,
          });
          return;
        }
        const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element || 'sangue', knockback: 0, hitstun: 0.3, reaction: false, sound: 'chainPull', color: a.ropeColor ?? 0xc01828, scale: 1 });
        if (typeof res === 'number' && opp.state !== 'ko') {
          caught = true;
          // feitas para prender criaturas de Conhecimento: seguram mais tempo quem é de Conhecimento
          const hold = opp.stun(a.hold * (opp.def.element === 'conhecimento' ? (a.vsConhecimento || 1) : 1), 'stagger', { bind: true });
          if (a.gut) wrapCoils(world, opp, hold, rope);
          else if (a.mummy) mummyWrap(world, opp, hold, rope, { color: a.ropeColor });
          else world.after(hold * 0.85, stopRope);
          opp.vel.set(0, 0, 0);
          opp.notify(a.caughtMsg || 'PRESO PELAS AMARRAS', true);
          world.fx.burst(opp.chestPos(), { count: 18, color: 0x9a0010, speed: 3, life: 0.5, size: 0.18, gravity: 8 });
        } else stopRope(); // acertou mas não prendeu (defendeu, por exemplo): a corda some
      });
      // a.buff (Morato): depois de estalar as Magras, engole a Calabresa — o ódio vale acertando ou não
      if (a.buff) tl.add(a.windup + 0.05, () => { if (!f.findBuff(a.buff.buffType)) applySelfBuff(f, { name: a.name, ...a.buff }, world); });
      tl.end(a.windup + 0.35);
      // interrompida antes do arremesso: não sobra corda (depois dele, quem cuida é o ticker/temporizador acima)
      return seqFrom(tl, { cancel: () => { if (rope && !caught && tl.time < a.windup) rope.forEach((x) => x.stop()); } });
    },
  },

  // KAISER — FOTO COM FLASH (pedido de 2026-10-27): ergue a câmera fotográfica, recua um passo e dispara o flash. Quem
  // está à frente dele e OLHANDO para ele fica CEGO (como a granada de luz da Erin: a guarda cai e fica desprevenido).
  // De costas, ou esquivando na hora, escapa. Não dá dano.
  // LUZ NA CARA (Farol da Van, flashes, Lanterna UV, Clarão dos LEDs). Pedido do dono (2026-11-06): a luz CEGA e
  // ATORDOA EM ÁREA — todo inimigo no cone (o adversário e os bichos/cópias dele), no modo de luta e no Outro Lado.
  photoFlash: {
    start(f, a, world) {
      const opp0 = f.opponent;
      const oppOk = (o) => o && !o.lurking && o.state !== 'ko' && (o.visible ?? true);
      const hostileNpcs = () => world.npcs.filter((n) => n.alive && n.pos && !n.isCloset && n.owner !== f && !(f.assists || []).some((s) => s === n.owner));
      if (!oppOk(opp0) && !hostileNpcs().length) { f.notify('NINGUÉM PARA OFUSCAR'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      // mira: a câmera do Outro Lado (aimYaw), senão o adversário, senão o bicho mais perto
      const near = hostileNpcs().sort((x, y) => distXZ(x.pos, f.pos) - distXZ(y.pos, f.pos))[0];
      f.yaw = f.aimYaw != null ? f.aimYaw : oppOk(opp0) ? yawTo(f.pos, opp0.pos) : yawTo(f.pos, near.pos);
      const cam = f.rig.props.photoCamera;
      const lantern = !cam && f.rig.props.lanternHand;
      const flashColor = a.color ?? 0xffffff;
      const swap = (on) => {
        if (cam) {
          cam.visible = on;
          if (f.rig.props.karambit) f.rig.props.karambit.visible = !on;
          if (a.hideProp) f.rig.showProp(a.hideProp, !on);
        } else if (lantern) {
          if (on && lantern.userData && lantern.userData.lens) lantern.userData.lens.material.color.setHex(flashColor);
          f.rig.showProp('lanternHand', on);
        }
      };
      swap(true);
      f.anim.play(cam ? 'film_cam' : a.anim || 'point', { restart: true, duration: a.windup + 0.35 });
      world.audio.play('ready', { volume: 0.5, pitch: 1.6 });
      tl.each((t) => {
        // o passo para trás enquanto ergue a câmera
        if (t < a.windup * 0.8) {
          const F = forwardFromYaw(f.yaw);
          f.vel.x = -F.x * (a.step ?? 3);
          f.vel.z = -F.z * (a.step ?? 3);
        } else { f.vel.x = 0; f.vel.z = 0; }
      });
      tl.add(a.windup, () => {
        const at = cam && cam.userData.flash
          ? cam.userData.flash.getWorldPosition(new THREE.Vector3())
          : lantern && lantern.userData && lantern.userData.lens
            ? lantern.userData.lens.getWorldPosition(new THREE.Vector3())
            : a.from === 'head' ? f.chestPos().add(new THREE.Vector3(0, 0.55, 0)) : f.chestPos(); // o Minerador: o cristal do capacete
        world.fx.flash(at, { color: flashColor, size: 5, life: 0.18 });
        world.fx.burst(at, { count: 22, color: flashColor === 0xffffff ? 0xfff8e0 : flashColor, speed: 6, life: 0.25, size: 0.1 });
        world.audio.play('blink', { volume: 0.9, pitch: 1.8 });
        if (world.screenFlash) world.screenFlash('#' + new THREE.Color(flashColor).getHexString(), 0.05);
        const inCone = (pos) => distXZ(f.pos, pos) <= a.range && Math.abs(angleDiff(f.yaw, yawTo(f.pos, pos))) <= (a.arc * DEG) / 2;
        const stunT = a.flashStun ?? Math.min(1.2, (a.blind || 1.2) * 0.6); // o atordoamento da luz
        let hits = 0;
        const opp = f.opponent;
        if (oppOk(opp) && inCone(opp.pos)) {
          // a luz paranormal (Mia) revela quem estava escondido na furtividade (Jae)
          const veil = opp.findBuff && opp.findBuff('veil');
          if (veil && a.color) {
            veil.time = 0;
            opp.notify('REVELADO!', true);
            world.fx.burst(opp.chestPos(), { count: 16, color: flashColor, speed: 3, life: 0.4, size: 0.18 });
            hits++;
          }
          const looking = Math.abs(angleDiff(opp.yaw, yawTo(opp.pos, f.pos))) <= ((a.lookArc ?? 110) * DEG) / 2;
          if (opp.isInvulnerable() || !looking) opp.notify(looking ? 'DESVIOU DO FLASH' : 'DE COSTAS PARA O FLASH', true);
          else {
            blindFighter(world, opp, a.blind);
            opp.stun(stunT, 'stagger');
            opp.notify('OFUSCADO!', true);
            if (a.evidence) collectEvidence(world, f, opp, 'photo'); // a foto da perita vale como vestígio
            world.fx.flash(opp.headPos ? opp.headPos() : opp.chestPos(), { color: flashColor, size: 2.4, life: 0.25 });
            hits++;
          }
        }
        // os bichos e cópias do outro lado no cone também ficam parados, ofuscados
        for (const n of hostileNpcs()) {
          if (!inCone(n.pos)) continue;
          stunNpc(world, n, stunT * 1.4);
          hits++;
        }
        if (!hits) f.notify('FORA DA LUZ');
      });
      tl.add(a.windup + 0.35, () => swap(false));
      tl.end(a.windup + 0.35);
      return seqFrom(tl, { cancel: () => swap(false) });
    },
  },

  // PROTEÇÃO PESADA: veste o capacete azul e se fecha: recebe menos dano e aguenta alguns golpes sem recuar,
  // mas fica um pouco mais lento.
  heavyProtection: {
    start(f, a, world) {
      const label = a.label || a.name.toUpperCase();
      if (f.findBuff('heavyProtection')) { f.notify(label + ' JÁ ATIVA'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play(f.def.anims.block || 'block', { restart: true, duration: 0.5 });
      world.audio.play('blockHit', { volume: 0.8, pitch: 0.7 });
      tl.add(0.3, () => {
        if (a.prop) f.rig.showProp(a.prop, true);
        f.armorHits = (f.armorHits || 0) + a.armor;
        world.fx.play('FX_DUST', f.pos, { scale: 0.8 });
        if (a.bloodArmor) bloodEruption(f, world);
        f.addBuff({
          type: 'heavyProtection', name: label, time: a.duration, duration: a.duration, takenMult: a.takenMult, speedMult: a.speedMult, bloodArmor: !!a.bloodArmor,
          ...bloodArmBuff(a),
          // a peça que o despertar veste até o fim do round fica (a jaqueta do Veríssimo)
          onEnd() { if (a.prop && !f.findBuff('awakened')?.keepProps?.includes(a.prop)) f.rig.showProp(a.prop, false); f.armorHits = Math.max(0, (f.armorHits || 0) - a.armor); },
        });
        f.notify(label, true);
      });
      tl.end(0.5);
      return seqFrom(tl);
    },
  },

  // ------------------------------------------------------------------ DEUS DA MORTE
  // ESPIRAL DESCENDENTE: agarra a vítima e a prende no tempo — ela envelhece rápido (dano contínuo, fica lenta e perde
  // sanidade). Não dá para defender; esquivar escapa.
  timelockGrab: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('grab', { restart: true, duration: a.windup + 0.2 });
      world.audio.play('drain', { volume: 0.7, pitch: 0.7 });
      let caught = false;
      tl.each((t) => {
        if (t < a.windup && opp && distXZ(f.pos, opp.pos) > a.range * 0.7) {
          const F = forwardFromYaw(f.yaw);
          f.vel.x = F.x * a.lunge;
          f.vel.z = F.z * a.lunge;
        } else { f.vel.x = 0; f.vel.z = 0; }
      });
      tl.add(a.windup, () => {
        if (!opp || opp.state === 'ko' || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > a.range) { f.notify('ERROU', true); return; }
        caught = true;
        opp.stun(a.hold, 'stagger');
        opp.vel.set(0, 0, 0);
        opp.notify('ESPIRAL DESCENDENTE', true);
        world.audio.play('fearGaze', { volume: 0.8, pitch: 0.5 });
        for (let i = 0; i < 5; i++) world.after(i * (a.hold / 5), () => world.fx.ring(opp.chestPos(), { color: 0x6a6670, radius: 1.8 - i * 0.3, life: 0.4, vertical: true, yaw: f.yaw }));
      });
      const ticks = 6;
      for (let i = 1; i <= ticks; i++) {
        tl.add(a.windup + (a.hold * i) / ticks, () => {
          if (!caught || opp.state === 'ko') return;
          applyHit(world, f, opp, { damage: a.damage / ticks, kind: 'ability', element: 'morte', reaction: false, ignoreInvuln: true, unblockable: true, sound: 'drain', color: 0x6a6670, scale: 0.7 });
          opp.drainEnergy && opp.drainEnergy(a.energyDrain / ticks);
          world.fx.burst(opp.chestPos(), { count: 4, color: 0x8a8090, kind: 'smoke', speed: 0.6, up: 0.6, life: 0.8, size: 0.4 });
        });
      }
      tl.add(a.windup + a.hold, () => {
        if (!caught || opp.state === 'ko') return;
        if (!opp.findBuff('aging')) opp.addBuff({ type: 'aging', name: 'ENVELHECIDO', time: a.slowTime, duration: a.slowTime, speedMult: a.slow });
        opp.react({ dir: forwardFromYaw(f.yaw), knockback: 5, hitstun: 0.6, launch: true, lowLaunch: true });
      });
      tl.end(a.windup + a.hold + 0.2);
      return seqFrom(tl);
    },
  },

  // CONTROLAR MORTOS: o Lodo do chão obedece — mãos de Lodo brotam sob o inimigo, uma atrás da outra (a última lança)
  deadHands: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('cast_up', { restart: true, duration: a.windup + 0.4 });
      world.audio.play('drain', { volume: 0.6, pitch: 0.8 });
      for (let i = 0; i < a.count; i++) {
        const t0 = a.windup + i * a.interval;
        let at = null;
        tl.add(t0 - 0.35, () => {
          // marca onde vai brotar (segue o inimigo até o aviso)
          at = opp ? new THREE.Vector3(opp.pos.x, 0.06, opp.pos.z) : f.pos.clone();
          world.fx.ring(at, { color: 0x2a2632, radius: a.radius, life: 0.4 });
        });
        tl.add(t0, () => {
          world.fx.burst(new THREE.Vector3(at.x, 0.4, at.z), { count: 30, color: 0x0a080c, kind: 'smoke', speed: 2, up: 4, life: 0.8, size: 0.7, grow: 1 });
          const hands = new THREE.Group();
          const mat = new THREE.MeshToonMaterial({ color: 0x141216 });
          for (let k = 0; k < 5; k++) {
            const ang = (k / 5) * Math.PI * 2;
            const fing = new THREE.Mesh(new THREE.ConeGeometry(0.09, 1.3 + Math.random() * 0.5, 5), mat);
            fing.position.set(Math.sin(ang) * 0.35, 0.6, Math.cos(ang) * 0.35);
            fing.rotation.set(Math.cos(ang) * 0.4, 0, -Math.sin(ang) * 0.4);
            hands.add(fing);
          }
          hands.position.copy(at);
          hands.scale.setScalar(0.01);
          world.scene.add(hands);
          let t = 0;
          world.addTicker({
            update(dt) { t += dt; hands.scale.setScalar(Math.min(1, t * 8)); if (t > 0.5) hands.position.y -= dt * 4; return t > 0.9; },
            dispose() { world.scene.remove(hands); hands.traverse((o) => o.geometry && o.geometry.dispose()); mat.dispose(); },
          });
          const last = i === a.count - 1;
          if (opp && opp.state !== 'ko' && !opp.isInvulnerable() && Math.hypot(opp.pos.x - at.x, opp.pos.z - at.z) <= a.radius + opp.radius) {
            applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'morte', knockback: last ? 3 : 0.5, hitstun: 0.5, launch: last, lowLaunch: last, sound: 'clawHit', color: 0x6a6670, scale: 1.2, dir: new THREE.Vector3(0, 0, 0).subVectors(opp.pos, f.pos).setY(0).normalize() });
          }
        });
      }
      tl.end(a.windup + a.count * a.interval + 0.2);
      return seqFrom(tl);
    },
  },

  // SENHOR DO TEMPO: distorce o tempo do inimigo — ele fica muito lento por alguns segundos
  timeWarp: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('concentrate', { restart: true, duration: 0.6 });
      world.audio.play('fearGaze', { volume: 0.6, pitch: 0.4 });
      tl.add(0.4, () => {
        world.fx.distort(f.chestPos(), { color: 0x6a6670, radius: 4, life: 0.6 });
        if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('LONGE DEMAIS', true); return; }
        const old = opp.findBuff('timeWarp');
        if (old) old.time = a.duration;
        else opp.addBuff({ type: 'timeWarp', name: 'TEMPO DISTORCIDO', time: a.duration, duration: a.duration, speedMult: a.slow });
        for (let i = 0; i < 4; i++) world.after(i * 0.12, () => world.fx.ring(opp.chestPos(), { color: 0x6a6670, radius: 2.2 - i * 0.4, life: 0.5, vertical: true, yaw: f.yaw }));
        opp.notify('TEMPO DISTORCIDO', true);
      });
      tl.end(0.6);
      return seqFrom(tl);
    },
  },

  // ------------------------------------------------------------------ JUAN
  // VÍNCULO DE SANGUE: marca o próprio corpo e o do alvo com dois símbolos — por alguns segundos, parte do dano que o
  // Juan recebe é replicada no alvo (ver damage.js)
  bloodLink: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('point', { restart: true, duration: a.windup + 0.3 });
      world.audio.play('descarnar', { volume: 0.6, pitch: 1.2 });
      tl.add(a.windup, () => {
        world.fx.ring(f.chestPos(), { color: 0xc01828, radius: 0.9, life: 0.5, vertical: true, yaw: f.yaw });
        if (!inCone(f, opp, a.range, a.arc) || opp.isInvulnerable()) { f.notify('ERROU O SÍMBOLO', true); return; }
        world.fx.ring(opp.chestPos(), { color: 0xc01828, radius: 0.9, life: 0.5, vertical: true, yaw: f.yaw + Math.PI });
        world.fx.tracer(f.chestPos(), opp.chestPos(), { color: 0xc01828, life: 0.3, width: 0.05 });
        const old = f.findBuff('bloodLink');
        if (old) { old.time = a.duration; old.target = opp; }
        else f.addBuff({ type: 'bloodLink', name: 'VÍNCULO DE SANGUE', time: a.duration, duration: a.duration, target: opp, ratio: a.ratio });
        opp.notify('VÍNCULO DE SANGUE', true);
      });
      tl.end(a.windup + 0.3);
      return seqFrom(tl);
    },
  },

  // VAMPIRISMO (Alvira, cânone: o ritual que AMALDIÇOA um corpo — quem o devora absorve as intenções dele). No jogo
  // (PROPOSTA): a cruz de sangue marca o alvo; enquanto dura, parte de TODO dano que quem marcou causa nele volta como
  // vida (damage.js lê o buff 'vampirismo' da vítima)
  vampirismo: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'cast_up', { restart: true, duration: a.windup + 0.3 });
      world.audio.play('ritual', { volume: 0.6, pitch: 0.8 });
      tl.add(a.windup, () => {
        const col = a.color ?? 0xa01018;
        world.fx.ring(f.chestPos(), { color: col, radius: 0.8, life: 0.4, vertical: true, yaw: f.yaw });
        if (!opp || opp.state === 'ko' || !inCone(f, opp, a.range, a.arc) || opp.isInvulnerable()) { f.notify('NINGUÉM MARCADO', true); return; }
        const c = opp.chestPos();
        // a cruz de sangue no peito do alvo
        world.fx.tracer(c.clone().add(new THREE.Vector3(0, 0.35, 0)), c.clone().add(new THREE.Vector3(0, -0.35, 0)), { color: col, life: 0.6, width: 0.07 });
        world.fx.tracer(c.clone().add(new THREE.Vector3(-0.2, 0.12, 0)), c.clone().add(new THREE.Vector3(0.2, 0.12, 0)), { color: col, life: 0.6, width: 0.07 });
        world.fx.burst(c, { count: 14, color: col, speed: 2.5, life: 0.5, size: 0.14, gravity: 6 });
        const old = opp.findBuff('vampirismo');
        if (old) { old.time = a.duration; old.owner = f; }
        else {
          const sig = world.fx.emitter({ rate: 12, follow: () => (opp.state === 'ko' ? null : opp.chestPos()), particle: { color: col, speed: 0.4, spread: 0.25, life: 0.5, size: 0.1, gravity: 4 } });
          opp.addBuff({ type: 'vampirismo', name: 'VAMPIRISMO', time: a.duration, duration: a.duration, owner: f, ratio: a.ratio ?? 0.3, color: col, onEnd() { sig.stop(); } });
        }
        opp.notify('VAMPIRISMO', true);
        if (a.damage) applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'sangue', knockback: 0, hitstun: 0.15, sound: 'clawHit', color: col, scale: 0.8 });
        else world.onHit && world.onHit(f, opp, 0, { kind: 'ability', ability: a.id });
      });
      tl.end(a.windup + 0.3);
      return seqFrom(tl);
    },
  },

  // PERTURBAÇÃO DISCENTE: uma ordem simples a quem está perto — "PARE!" (paralisa), "VENHA!" (puxa) ou "AJOELHE!" (derruba)
  command: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('point', { restart: true, duration: a.windup + 0.3 });
      world.audio.play('fearGaze', { volume: 0.6, pitch: 1.1 });
      tl.add(a.windup, () => {
        if (!opp || opp.state === 'ko' || opp.isInvulnerable() || distXZ(f.pos, opp.pos) > a.range) { f.notify('NINGUÉM OUVIU', true); return; }
        // a.orders: as ordens possíveis (o Damir só tem a Perturbação "SENTA!")
        const orders = a.orders || ['PARE!', 'VENHA!', 'AJOELHE!'];
        const o = orders[Math.floor(Math.random() * orders.length)];
        world.fx.ring(opp.chestPos(), { color: a.color ?? 0xc01828, radius: 1.4, life: 0.4, vertical: true, yaw: f.yaw });
        f.notify(o, true);
        opp.notify(o, true);
        if (o === 'PARE!') opp.stun(a.stun, 'stagger');
        else if (o === 'SENTA!' || o === 'DE JOELHOS!') { opp.stun(a.stun, 'forced_kneel'); if (a.damage) applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element || 'conhecimento', knockback: 0, hitstun: 0.1, sound: 'heavyPunch', color: a.color, scale: 0.8 }); }
        else if (o === 'VENHA!') {
          const F = forwardFromYaw(f.yaw);
          opp.pullTo(new THREE.Vector3(f.pos.x + F.x * 1.4, opp.pos.y, f.pos.z + F.z * 1.4), { time: 0.25, after: 0.4 });
        } else applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'sangue', knockback: 1, hitstun: 0.8, launch: true, lowLaunch: true, sound: 'heavyPunch', color: 0xc01828, scale: 1 });
      });
      tl.end(a.windup + 0.3);
      return seqFrom(tl);
    },
  },

  // ------------------------------------------------------------------ KEMI / A FANTASMA
  // DISPARO DA MORTE: Kemi ajoelha e o tempo desacelera em volta do alvo (fica lento) — ela mira com calma e dispara um
  // tiro certeiro de Morte (a.projectile; com execute, é o Sniper da Morte: a espiral termina quem já está morrendo)
  deathShot: {
    // A MIRA COM BARRA (dono, 2026-11-28: "essa linha é feia, pode mudar para uma barra se enchendo assim como a do Bran"):
    // em vez do laser até o alvo, a barrinha de carga (fx/chargeBar.js) enche em cima do atirador durante a.windup.
    //  · a barra ENCHE SOZINHA (dono, 2026-11-28: "não deveria precisar segurar, só deveria carregar sozinha a barra e caso
    //    ele ande, cancela o ataque"): com a barra cheia o tiro sai com +10% de dano ("TIRO PERFEITO");
    //  · ANDAR (o analógico) durante a mira cancela o tiro;
    //  · ATINGIDO antes de a barra encher: a mira treme e o tiro sai com METADE do dano (ele aguenta a.aimArmor golpes
    //    sem largar a mira; um golpe a mais derruba e o tiro se perde).
    start(f, a, world) {
      const opp = f.opponent;
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      const AIM = a.windup;
      f.anim.play(a.aimAnim || 'sniper_kneel', { restart: true, duration: AIM }); // a.aimAnim: o arco da Amalia
      if (a.showProp) f.rig.showProp(a.showProp, true);
      if (a.hideProp) f.rig.showProp(a.hideProp, false);
      world.audio.play('fearGaze', { volume: 0.5, pitch: 0.5 });
      // o tempo lento da Kemi (a.slow): o alvo fica lento enquanto ela mira
      if (opp && opp.state !== 'ko' && a.slow) {
        world.fx.distort(opp.chestPos(), { color: 0xa7a3ad, radius: 3, life: 0.6 });
        const old = opp.findBuff('deathAim');
        if (old) old.time = a.slowTime;
        else opp.addBuff({ type: 'deathAim', name: 'TEMPO LENTO', time: a.slowTime, duration: a.slowTime, speedMult: a.slow });
        for (let i = 0; i < 3; i++) world.after(i * 0.12, () => world.fx.ring(opp.chestPos(), { color: 0xa7a3ad, radius: 1.8 - i * 0.4, life: 0.5, vertical: true, yaw: f.yaw }));
      }
      const color = a.aimColor ?? 0xd8d4dc;
      const bar = chargeBar(world, f, { color });
      const armor = a.aimArmor ?? 2;
      f.armorHits = (f.armorHits || 0) + armor;
      const cpu = !!(f.input && f.input.cpu);
      let t = 0;
      let fullT = 0;
      let still = false; // o analógico já voltou ao centro (quem apertou andando não cancela no mesmo instante)
      let hurt = false;
      let lastHp = f.health;
      let fired = false;
      let endAt = Infinity;
      let cleaned = false;
      const restore = () => {
        if (cleaned) return;
        cleaned = true;
        bar.dispose();
        f.armorHits = Math.max(0, (f.armorHits || 0) - armor);
        if (a.showProp) f.rig.showProp(a.showProp, false);
        if (a.hideProp) f.rig.showProp(a.hideProp, true);
      };
      const fire = (k) => {
        fired = true;
        const full = k >= 1;
        let mult = full && !hurt ? 1.1 : 0.6 + 0.4 * k;
        if (hurt) mult = 0.5;
        const from = f.rig.muzzle ? f.rig.muzzle.getWorldPosition(new THREE.Vector3()) : f.chestPos();
        const o = f.opponent;
        const target = o && o.state !== 'ko' ? o.chestPos() : from.clone().add(forwardFromYaw(f.yaw).multiplyScalar(10));
        const P = a.projectile;
        world.projectiles.spawn(f, { ...P, element: a.element, damage: Math.round(P.damage * mult), impactScale: (P.impactScale || 1) * (full && !hurt ? 1.25 : 1) }, from, target.sub(from).normalize());
        world.fx.flash(from, { color, size: full && !hurt ? 2 : 1.4, life: 0.1 });
        world.audio.play('sniper');
        if (full && !hurt) f.notify('TIRO PERFEITO! +10%', true);
        else if (hurt) f.notify('MIRA ABALADA: METADE DO DANO');
        f.anim.play(a.fireAnim || 'sniper_fire', { restart: true, duration: a.recovery + 0.1 });
        bar.dispose();
        endAt = t + a.recovery;
      };
      return {
        update(dt) {
          t += dt;
          if (fired) {
            if (t >= endAt) { restore(); return true; }
            return false;
          }
          const o = f.opponent;
          if (o && o.state !== 'ko') f.yaw = turnTowards(f.yaw, yawTo(f.pos, o.pos), dt * 6);
          f.vel.set(0, 0, 0);
          // apanhou antes de a barra encher: a mira fica abalada
          if (f.health < lastHp - 0.5 && t < AIM && !hurt) {
            hurt = true;
            f.notify('MIRA ABALADA!');
            world.fx.burst(f.chestPos(), { count: 10, color: 0x8a8090, speed: 2, life: 0.35, size: 0.12 });
          }
          lastHp = f.health;
          const k = Math.min(1, t / AIM);
          bar.set(k);
          bar.update(dt);
          if (k >= 1) {
            if (fullT === 0) { world.audio.play('ready', { volume: 0.7 }); world.fx.flash(f.chestPos(), { color, size: 1.4, life: 0.15 }); }
            fullT += dt;
          }
          // andou: a mira se desfaz e o tiro não sai
          if (!cpu && f.input) {
            const mag = Math.hypot(f.input.moveX || 0, f.input.moveY || 0);
            if (mag < 0.3) still = true;
            if (mag > 0.5 && (still || t >= 0.2)) {
              f.notify('MIRA CANCELADA');
              f.anim.play('idle', { restart: true });
              restore();
              return true;
            }
          }
          if (k >= 1) fire(1);
          return false;
        },
        cancel: restore,
      };
    },
  },

  // QUEIMA-ROUPA (Rubens, cânone): saca a pistola COLADA no adversário e dispara — só vale de perto (a.range); longe
  // demais nem sai. O tiro não dá para esquivar a essa distância, mas a guarda segura
  pointBlank: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      if (distXZ(f.pos, opp.pos) - opp.radius > a.range) { f.notify('LONGE DEMAIS'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: a.windup + a.recovery });
      if (a.showProp) f.rig.showProp(a.showProp, true);
      if (a.hideProp) f.rig.showProp(a.hideProp, false);
      world.audio.play('swing');
      tl.add(a.windup, () => {
        const from = f.rig.muzzle ? f.rig.muzzle.getWorldPosition(new THREE.Vector3()) : f.chestPos();
        world.fx.flash(from, { color: a.color ?? 0xffe08a, size: 1.6, life: 0.1 });
        world.audio.play(a.sound || 'sniper', { volume: 0.7 });
        if (opp.state === 'ko' || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > a.range + 0.6) return;
        world.fx.tracer(from, opp.chestPos(), { color: a.color ?? 0xffe08a, life: 0.1, width: 0.04 });
        applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: f.def.element, knockback: a.knockback ?? 2.4, hitstun: a.hitstun ?? 0.55, sound: 'impact', color: a.color, scale: 1.4, launch: a.launch, dir: new THREE.Vector3().subVectors(opp.pos, f.pos).setY(0).normalize() });
      });
      const restore = () => {
        if (a.showProp) f.rig.showProp(a.showProp, false);
        if (a.hideProp) f.rig.showProp(a.hideProp, true);
      };
      tl.add(a.windup + a.recovery - 0.02, restore);
      tl.end(a.windup + a.recovery);
      return seqFrom(tl, { cancel: restore });
    },
  },

  // PERITA / ANALÍTICA: estuda o alvo e acha os pontos fracos — por a.duration ele recebe a.takenMult de dano
  analyze: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'turn_look', { restart: true, duration: 0.5 });
      tl.add(0.3, () => {
        if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('LONGE DEMAIS', true); return; }
        const type = a.buffType || 'analyzed';
        const old = opp.findBuff(type);
        if (old) old.time = a.duration;
        else opp.addBuff({ type, name: a.label || 'ANALISADO', time: a.duration, duration: a.duration, takenMult: a.takenMult, takenKinds: a.takenKinds, noBlock: a.noBlock }); // a.noBlock (Thiago, Lábia Confiante): confiante demais, abaixa a guarda
        // ANÁLISE (Zuri): estudar o adversário também dá marcadores de Análise (passives.js → combatReading)
        if (a.analysisMarks) addMarks(f, 'analise', a.analysisMarks, 3, 'ANÁLISE');
        world.fx.ring(opp.chestPos(), { color: a.color ?? 0xe8c070, radius: 0.9, life: 0.5, vertical: true, yaw: f.yaw });
        world.fx.ring(new THREE.Vector3(opp.pos.x, 0.06, opp.pos.z), { color: a.color ?? 0xe8c070, radius: 1.2, life: 0.6 });
        opp.notify(a.label || 'ANALISADO', true);
      });
      tl.end(0.5);
      return seqFrom(tl);
    },
  },

  // ------------------------------------------------------------------ O DIABO (Portador do Trono)
  // SENHOR DO SANGUE: abre poças de sangue perto do adversário e delas sobem Zumbis de Sangue que lutam pelo Diabo.
  // A horda é sorteada: 1, 2 ou 3 zumbis FRACOS, ou 2 fracos + 1 FORTE (a.hordes). Uma horda por vez.
  // ABDUÇÃO (Estrangeiro): um ritual comum, mais fraco que a ultimate. O círculo verde marca o chão debaixo do
  // adversário (dá para sair dele ou esquivar); a luz desce e o ERGUE no ar, e logo depois o CRAVA de volta no chão.
  // Pouco dano, mas abre para o combo.
  abductBeam: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      if (distXZ(f.pos, opp.pos) > (a.range ?? 14)) { f.notify('LONGE DEMAIS'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: a.windup + 0.2 });
      world.audio.play('fearGaze', { volume: 0.7, pitch: 0.8 });
      const spot = new THREE.Vector3(opp.pos.x, 0, opp.pos.z);
      const R = a.radius ?? 1.4;
      // a.sigils (Kian — Levitação: Suspender): em vez do feixe de luz do Estrangeiro, os SIGILOS DE CONHECIMENTO sobem do
      // chão em volta do alvo e giram em volta dele enquanto ele fica suspenso
      if (a.sigils) {
        const runes = world.fx.runes(() => new THREE.Vector3(spot.x, 0.4, spot.z), { color: a.color, count: 8, radius: R, size: 0.3 });
        const glyphs = world.fx.emitter({ rate: 40, follow: () => { const ang = Math.random() * Math.PI * 2; return new THREE.Vector3(spot.x + Math.sin(ang) * R, 0.1, spot.z + Math.cos(ang) * R); }, particle: { color: a.color, speed: 0.2, up: 2.6, spread: 0.1, life: 0.8, size: 0.14 } });
        world.after(a.windup, () => { runes.stop(); glyphs.stop(); });
        world.after(a.windup + 0.05, () => {
          if (opp.state === 'ko') return;
          const held = world.fx.runes(() => opp.chestPos(), { color: a.color, count: 6, radius: 0.9, size: 0.28 });
          world.after(a.drop ?? 0.65, () => held.stop());
        });
      }
      // O FEIXE (Estrangeiro): o cone de luz verde desce do céu — a luz larga por fora, o miolo forte por dentro e o
      // disco aceso lá em cima; partículas sobem por dentro. a.follow: no aviso o feixe ANDA atrás do alvo (mais devagar
      // que uma corrida — dá para escapar)
      const drop = a.drop ?? 0.65;
      const HB = 14;
      const mkBeam = (r0, r1) => new THREE.Mesh(
        new THREE.CylinderGeometry(r0, r1, HB, 28, 1, true),
        new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      );
      const beam = new THREE.Group();
      const outer = mkBeam(R * 0.7, R * 1.05);
      const core = mkBeam(R * 0.2, R * 0.42);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(R * 0.85, 32), new THREE.MeshBasicMaterial({ color: 0xeafff0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      outer.position.y = core.position.y = HB / 2;
      disc.rotation.x = Math.PI / 2;
      disc.position.y = HB;
      beam.add(outer, core, disc);
      beam.position.set(spot.x, 0, spot.z);
      const motes = a.sigils ? null : world.fx.emitter({ rate: 55, follow: () => { const ang = Math.random() * Math.PI * 2, r = Math.random() * R * 0.9; return new THREE.Vector3(spot.x + Math.sin(ang) * r, 0.1 + Math.random() * 0.8, spot.z + Math.cos(ang) * r); }, particle: { color: a.color, speed: 0.2, up: 3.4, spread: 0.08, life: 1.1, size: 0.12 } });
      if (!a.sigils) {
        world.scene.add(beam);
        world.audio.play('signalStatic', { volume: 0.6 }); // a interferência das abduções
      }
      const total = a.windup + drop + 0.5;
      let life = 0;
      world.addTicker({
        update(dt) {
          life += dt;
          if (a.follow && life < a.windup && opp.state !== 'ko') {
            const dx = opp.pos.x - spot.x, dz = opp.pos.z - spot.z, d = Math.hypot(dx, dz);
            const step = Math.min(d, a.follow * dt);
            if (d > 0.01) { spot.x += (dx / d) * step; spot.z += (dz / d) * step; }
            beam.position.set(spot.x, 0, spot.z);
          }
          const k = life < a.windup ? 0.35 + 0.4 * (life / a.windup) : life < a.windup + drop ? 1 : Math.max(0, 1 - (life - a.windup - drop) / 0.5);
          const flick = 0.85 + Math.random() * 0.15; // a luz treme (o sinal)
          outer.material.opacity = 0.16 * k * flick;
          core.material.opacity = 0.32 * k * flick;
          disc.material.opacity = 0.7 * k;
          core.rotation.y += dt * 3;
          if (life >= total) {
            if (motes) motes.stop();
            world.scene.remove(beam);
            for (const m of [outer, core, disc]) { m.geometry.dispose(); m.material.dispose(); }
            return true;
          }
          return false;
        },
      });
      // o círculo pulsando no chão (o aviso; segue o feixe)
      for (let i = 0; i < 4; i++) tl.add(i * (a.windup / 4), () => world.fx.ring(new THREE.Vector3(spot.x, 0.07, spot.z), { color: a.color, radius: R, life: 0.25, inner: 0.82 }));
      tl.add(a.windup, () => {
        const inside = distXZ(opp.pos, spot) <= R + opp.radius * 0.5;
        if (!inside || opp.state === 'ko' || opp.state === 'dodge' || opp.isInvulnerable()) { f.notify(a.missLabel || 'ESCAPOU DA LUZ', true); return; }
        world.fx.distort(opp.chestPos(), { color: a.color, radius: 1.6, life: 0.35 });
        world.audio.play('teleport', { volume: 0.7, pitch: 0.6 });
        opp.notify(a.hitLabel || 'ABDUZIDO', true); // a.hitLabel / a.missLabel: os textos de quem usa (Kian: SUSPENSO)
        applyHit(world, f, opp, { damage: Math.round(a.damage * 0.4), kind: 'ability', element: a.element, launch: true, high: true, hitstun: a.lift ?? 0.9, knockback: 0.2, unblockable: true, color: a.color, sound: 'impact', scale: 1.1, dir: forwardFromYaw(f.yaw) });
        // a.hover: a vítima FLUTUA girando no meio do feixe (puxada para o centro, a uma altura fixa), com a interferência
        // estalando em volta
        if (a.hover) {
          world.audio.play('signalStatic', { volume: 0.8, pitch: 0.8 });
          let ht = 0;
          world.addTicker({
            update(dt) {
              ht += dt;
              if (ht >= drop || opp.state === 'ko') return true;
              const rise = Math.min(1, ht / 0.25);
              opp.vel.set((spot.x - opp.pos.x) * 5, (a.hover * rise - opp.pos.y) * 6 + COMBAT.gravity * dt, (spot.z - opp.pos.z) * 5);
              opp.yaw += dt * 9;
              if (Math.random() < dt * 10) {
                const c = opp.chestPos();
                world.fx.lightning(c.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.4)), c.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.4)), { color: a.color, life: 0.12 });
              }
              return false;
            },
          });
        }
        // e cospe de volta no chão
        world.after(drop, () => {
          if (opp.state === 'ko' || opp.pos.y < 0.3) return;
          world.fx.burst(opp.chestPos(), { count: 24, color: a.color, speed: 3, life: 0.4, size: 0.16 });
          applyHit(world, f, opp, { damage: Math.round(a.damage * 0.6), kind: 'ability', element: a.element, launch: true, spike: true, juggle: true, knockback: 1, hitstun: 0.6, unblockable: true, ignoreInvuln: true, color: a.color, sound: 'heavyPunch', scale: 1.4, dir: forwardFromYaw(f.yaw) });
          // a.forget: a volta da abdução — o alvo não lembra o que houve: perde sanidade e fica DESORIENTADO (o movimento
          // invertido) por um tempo
          if (a.forget && opp.state !== 'ko') {
            if (a.forget.sanity && opp.drainEnergy) opp.drainEnergy(a.forget.sanity);
            if (a.forget.time) opp.addBuff({ type: 'chaosInvert', name: 'ESQUECIDO', time: a.forget.time, duration: a.forget.time, invertMove: true });
            opp.notify('O QUE ACONTECEU?', true);
          }
        });
      });
      tl.end(a.windup + 0.25);
      return seqFrom(tl);
    },
  },

  // CHAMAR AS MÁSCARAS (Magistrada): membros da Seita das Máscaras sobem das sombras em volta do adversário e lutam por
  // ela — túnica branca com partes pretas, a corda de forca, cada um com a sua máscara (um deles é o NATHANIEL). Socos e
  // empurrões de sombra; somem nas sombras no fim do tempo ou quando apanham demais.
  summonMasks: {
    start(f, a, world) {
      if (world.npcs.some((n) => n.alive && n.owner === f && n.isSeita)) { f.notify('AS MÁSCARAS JÁ ESTÃO AQUI'); return null; }
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('cast_up', { restart: true, duration: 0.7 });
      world.audio.play('fearGaze', { volume: 0.7, pitch: 0.6 });
      const masks = SEITA_MASKS; // o Nathaniel primeiro
      tl.add(0.4, () => {
        const base = opp ? opp.pos : f.pos;
        const back = Math.atan2(f.pos.x - base.x, f.pos.z - base.z);
        const taken = [{ x: base.x, z: base.z, r: 0.8 }, { x: f.pos.x, z: f.pos.z, r: 0.7 }];
        for (let i = 0; i < a.count; i++) {
          const ang = back + Math.PI + (i - (a.count - 1) / 2) * 1.2; // do outro lado do alvo: cercam
          const want = { x: base.x + Math.sin(ang) * 2.2, z: base.z + Math.cos(ang) * 2.2 };
          const spot = findFreeSpotNear(world.arena, want.x, want.z, { radius: 0.5, others: taken }) || want;
          taken.push({ x: spot.x, z: spot.z, r: 0.5 });
          world.fx.shadowDisc(new THREE.Vector3(spot.x, 0, spot.z), { radius: 1.0, life: 0.9, rim: a.color });
          world.fx.distort(new THREE.Vector3(spot.x, 1.1, spot.z), { color: a.color, radius: 1.4, life: 0.4 });
          const mask = masks[i % masks.length];
          const npc = new DanteClone(f, world, i, a.duration, {
            hp: a.hp, damageMult: 1, element: 'conhecimento', rise: true, strikes: a.strikes,
            // modelo próprio (tools/blender/char_seita.py): túnica branca com as regiões pretas, capuz, forca e corda
            model: 'seita',
            restyle() {}, // sem o tom de clone: as cores são as da túnica
            setup(rig) { rig.showProp('mask_' + mask, true); },
          });
          npc.isSeita = true;
          npc.pos.set(spot.x, 0, spot.z);
          world.addNpc(npc);
        }
        f.notify(`AS MÁSCARAS ×${a.count} — NATHANIEL ENTRE ELAS`, true);
      });
      tl.end(0.7);
      return seqFrom(tl);
    },
  },

  // AMALIA — ALTRUÍSMO (wiki: "pode sacrificar 1 ponto de sua própria existência para recuperar 1 ponto de qualquer
  // aliado"): paga um pedaço da vida e devolve aos aliados — na batalha em equipe as ASSISTÊNCIAS voltam na hora e a
  // Barra de Equipe enche um pouco; sozinha, o que volta é a sanidade e as esquivas (a existência dela vira fôlego)
  altruism: {
    start(f, a, world) {
      if (f.health <= f.maxHealth * (a.healthCost + 0.02)) { f.notify('POUCA VIDA PARA SACRIFICAR'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('concentrate', { restart: true, duration: 0.6 });
      world.audio.play('ritual', { volume: 0.6, pitch: 1.3 });
      tl.add(0.3, () => {
        f.health -= Math.round(f.maxHealth * a.healthCost);
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: 2.4, life: 0.6 });
        world.fx.burst(f.chestPos(), { count: 30, color: a.color, speed: 3, up: 1.5, life: 0.6, size: 0.16 });
        if (f.assists && f.assists.length) {
          for (const as of f.assists) as.cooldown = 0;
          f.addTeamGauge(a.teamGauge ?? 15);
          f.notify('ALTRUÍSMO — AS ASSISTÊNCIAS VOLTARAM', true);
        } else {
          f.energy = Math.min(f.maxEnergy, f.energy + a.energy);
          if (a.refillDodges) f.dodges = Math.max(f.dodges, a.refillDodges);
        // a.orderAllies (Veríssimo — Inteligência Estratégica: "dar comandos para seus aliados, que, ao ouvirem a ordem,
        // ganham um ataque extra"): na batalha em equipe as assistências ficam prontas na hora
        if (a.orderAllies && f.assists) {
          let ready = 0;
          for (const as of f.assists) if (as && !as.active && as.cooldown > 0) { as.cooldown = 0; ready++; }
          if (ready) f.notify('AGENTES, AGORA!', true);
        }
          f.notify('ALTRUÍSMO', true);
        }
      });
      tl.end(0.6);
      return seqFrom(tl);
    },
  },

  // ESTRANGEIRO — OS HOMENS DE TERNO: os Doppelgangers (Alheios que tomam o corpo de gente morta; wiki "Doppelganger")
  // chegam numa interferência de sinal em volta do adversário — ternos e chapéus, a cara rachada ao meio. Os de FUZIL
  // ALHEIO ficam longe e atiram o plasma verde; o COMBATENTE (a.brawlers) chega perto e bate com os punhos.
  // "Somos Todos Um": quando um cai, os outros atiram mais rápido.
  summonDoppels: {
    start(f, a, world) {
      if (world.npcs.some((n) => n.alive && n.owner === f && n.isDoppel)) { f.notify('OS HOMENS DE TERNO JÁ ESTÃO AQUI'); return null; }
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('point', { restart: true, duration: 0.7 });
      world.audio.play('teleport', { volume: 0.7, pitch: 0.7 });
      tl.add(0.4, () => {
        const base = opp ? opp.pos : f.pos;
        const back = Math.atan2(f.pos.x - base.x, f.pos.z - base.z);
        const taken = [{ x: base.x, z: base.z, r: 0.8 }, { x: f.pos.x, z: f.pos.z, r: 0.7 }];
        const squad = [];
        for (let i = 0; i < a.count; i++) {
          const gunner = i >= (a.brawlers ?? 0);
          const ang = back + Math.PI + (i - (a.count - 1) / 2) * 1.3;
          const far = gunner ? a.gun.keep ?? 6 : 2.2;
          const want = { x: base.x + Math.sin(ang) * far, z: base.z + Math.cos(ang) * far };
          const spot = findFreeSpotNear(world.arena, want.x, want.z, { radius: 0.5, others: taken }) || want;
          taken.push({ x: spot.x, z: spot.z, r: 0.5 });
          const p = new THREE.Vector3(spot.x, 1.1, spot.z);
          world.fx.distort(p, { color: a.color, radius: 1.5, life: 0.4 });
          world.fx.burst(p, { count: 18, color: a.color, speed: 2.6, life: 0.35, size: 0.12 });
          const gun = gunner ? { ...a.gun } : null;
          const npc = new DanteClone(f, world, i, a.duration, {
            model: 'doppel', hp: a.hp, damageMult: 1, element: 'transmissao', strikes: a.strikes, sludge: gun,
            restyle(m) { m.material.transparent = false; },
            setup(rig) { rig.showProp('pistol', gunner); },
            onSlain() {
              for (const o of squad) if (o.alive && o.o.sludge) o.o.sludge.cd = Math.max(1, (o.o.sludge.cd ?? 3) * 0.7);
              f.notify('SOMOS TODOS UM', true);
            },
          });
          npc.isDoppel = true;
          npc.pos.set(spot.x, 0, spot.z);
          squad.push(npc);
          world.addNpc(npc);
        }
        f.notify(`OS HOMENS DE TERNO ×${a.count}`, true);
      });
      tl.end(0.7);
      return seqFrom(tl);
    },
  },

  // ESTRANGEIRO — O NINHO DE INTERFLORADOS (PROPOSTA; o Interflorado é um Alheio, como ele): planta o ninho no chão à
  // frente, entre ele e o adversário; por a.life s, quem chega perto faz brotar um Interflorado (npcs.js InterfloradoNest)
  interfloradoNest: {
    start(f, a, world) {
      const old = world.npcs.find((n) => n.alive && n.owner === f && n.isNest);
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('point', { restart: true, duration: 0.6 });
      world.audio.play('fearGaze', { volume: 0.6, pitch: 0.8 });
      tl.add(0.35, () => {
        if (old) old.wither(); // um ninho por vez: o novo toma o lugar do velho
        const opp = f.opponent;
        const fw = forwardFromYaw(f.yaw);
        let want = { x: f.pos.x + fw.x * a.ahead, z: f.pos.z + fw.z * a.ahead };
        // (feedback do dono, 2026-11-14: "os Interflorados não funcionam") antes o ninho ia 3 m à frente DELE e só
        // brotava se o adversário chegasse perto — quase nunca. Agora o limo se abre AOS PÉS do adversário (até a.range;
        // um pouco para o lado do Estrangeiro), ele já começa dentro do anel e o primeiro Interflorado brota logo
        if (opp && opp.state !== 'ko') {
          const d = distXZ(f.pos, opp.pos);
          const k = Math.max(0, Math.min(a.range, d - 0.9)) / Math.max(d, 0.01);
          want = { x: f.pos.x + (opp.pos.x - f.pos.x) * k, z: f.pos.z + (opp.pos.z - f.pos.z) * k };
        }
        const spot = findFreeSpotNear(world.arena, want.x, want.z, { radius: 0.7, others: [] }) || want;
        const p = new THREE.Vector3(spot.x, 0, spot.z);
        world.fx.burst(p.clone().setY(0.3), { count: 26, color: 0x5a9a2a, speed: 2.2, up: 1.5, life: 0.6, size: 0.16 });
        world.fx.ring(p.clone().setY(0.06), { color: a.color, radius: a.near, life: 0.6, inner: 0.9 });
        world.addNpc(new InterfloradoNest(f, world, p, a));
        f.notify('NINHO DE INTERFLORADOS', true);
      });
      tl.end(0.6);
      return seqFrom(tl);
    },
  },

  // FERREIRO — CHAMAR OS MANANCIAIS: os filhos do Ferreiro (presos nas salas brancas da Caverna para alimentar o Santo)
  // sobem do chão marcado pelo Símbolo Espiral em volta do adversário e lutam por ele — enlouquecidos: arranham,
  // agarram e se jogam em cima. Quando um Manancial MORRE, Santo Berço solta a SIRENE e a escuridão pesa: o Santo se
  // alimenta e o Ferreiro recupera sanidade (a.feed).
  summonMananciais: {
    start(f, a, world) {
      if (world.npcs.some((n) => n.alive && n.owner === f && n.isManancial)) { f.notify('OS MANANCIAIS JÁ ESTÃO AQUI'); return null; }
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('point', { restart: true, duration: 0.7 });
      world.audio.play('ritual', { volume: 0.7, pitch: 0.55 });
      tl.add(0.4, () => {
        const base = opp ? opp.pos : f.pos;
        const back = Math.atan2(f.pos.x - base.x, f.pos.z - base.z);
        const taken = [{ x: base.x, z: base.z, r: 0.8 }, { x: f.pos.x, z: f.pos.z, r: 0.7 }];
        // às vezes (a.sludgeChance) um deles é o Manancial que fica LONGE e atira o Lodo que tira sanidade
        const sludgeIdx = a.sludge && Math.random() < (a.sludgeChance ?? 0) ? 0 : -1;
        for (let i = 0; i < a.count; i++) {
          const ang = back + Math.PI + (i - (a.count - 1) / 2) * 1.1;
          const far = i === sludgeIdx ? a.sludge.keep ?? 6 : 2.2;
          const want = { x: base.x + Math.sin(ang) * far, z: base.z + Math.cos(ang) * far };
          const spot = findFreeSpotNear(world.arena, want.x, want.z, { radius: 0.5, others: taken }) || want;
          taken.push({ x: spot.x, z: spot.z, r: 0.5 });
          // o Símbolo Espiral se abre no chão e o Manancial sobe dele
          const g = new THREE.Vector3(spot.x, 0.07, spot.z);
          for (let k = 0; k < 3; k++) world.after(k * 0.08, () => world.fx.ring(g, { color: 0xe8e4dc, radius: 0.5 + k * 0.35, life: 0.6, inner: 0.86 }));
          world.fx.burst(g.clone().setY(0.3), { count: 24, color: 0x2a2632, kind: 'smoke', speed: 1.6, up: 1.5, life: 0.8, size: 0.5 });
          const npc = new DanteClone(f, world, i, a.duration, {
            model: 'manancial', hp: a.hp, damageMult: 1, element: 'morte', rise: true, strikes: a.strikes, sludge: i === sludgeIdx ? a.sludge : null,
            anims: { idle: 'man_idle', run: 'man_run' },
            restyle(m) { m.material.transparent = false; },
            onSlain(n) {
              // a SIRENE de Santo Berço: a noite pesa e o Santo se alimenta do filho morto
              world.audio.play('siren', { volume: 0.8 });
              world.screenFlash && world.screenFlash('#05040a', 0.35);
              world.fx.burst(new THREE.Vector3(n.pos.x, 1, n.pos.z), { count: 30, color: 0xe8e4dc, speed: 2, up: 1, life: 0.7, size: 0.2 });
              if (f.state !== 'ko') {
                f.energy = Math.min(f.maxEnergy, f.energy + (a.feed ?? 10));
                f.notify('UM MANANCIAL MORREU — O SANTO SE ALIMENTA', true);
              }
            },
          });
          npc.isManancial = true;
          npc.pos.set(spot.x, 0, spot.z);
          world.addNpc(npc);
        }
        f.notify(sludgeIdx >= 0 ? `OS MANANCIAIS ×${a.count} — UM FICA LONGE COM O LODO` : `OS MANANCIAIS ×${a.count}`, true);
      });
      tl.end(0.7);
      return seqFrom(tl);
    },
  },

  // DEUS DA MORTE — EXISTIDO DE MORTE: do Lodo sobe um Existido de Morte (só UM por vez) e caça o adversário: Pancada,
  // Distorção Temporal (deixa o alvo lento), Aceleração e o andar errático, lento ↔ rápido (combat/beasts.js)
  summonExistido: {
    start(f, a, world) {
      if (world.npcs.some((n) => n.alive && n.owner === f && n.isExistido)) { f.notify('O EXISTIDO JÁ ESTÁ AQUI'); return null; }
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('cast_up', { restart: true, duration: 0.8 });
      world.audio.play('drain', { volume: 0.9, pitch: 0.5 });
      tl.add(0.45, () => {
        const base = opp ? opp.pos : f.pos;
        const back = Math.atan2(f.pos.x - base.x, f.pos.z - base.z);
        const want = { x: base.x + Math.sin(back + 1.2) * 2.4, z: base.z + Math.cos(back + 1.2) * 2.4 };
        const spot = findFreeSpotNear(world.arena, want.x, want.z, { radius: 0.6, others: [{ x: base.x, z: base.z, r: 0.8 }, { x: f.pos.x, z: f.pos.z, r: 1.4 }] }) || want;
        world.fx.ring(new THREE.Vector3(spot.x, 0.07, spot.z), { color: 0xff2a1a, radius: 1.2, life: 0.8, inner: 0.85 });
        world.fx.burst(new THREE.Vector3(spot.x, 0.4, spot.z), { count: 40, color: 0x0a080c, kind: 'smoke', speed: 2, up: 2, life: 1, size: 0.8 });
        world.addNpc(new ExistidoMorte(f, world, new THREE.Vector3(spot.x, 0, spot.z), { duration: a.duration, hp: a.hp }));
        f.notify('EXISTIDO DE MORTE', true);
      });
      tl.end(0.8);
      return seqFrom(tl);
    },
  },

  // AMIGO IMAGINÁRIO — OS BICHOS DA ILHA: o Sino chama os animais de Tipora infectados pela Tinta (javalis e cães
  // selvagens) — saem de poças de tinta em volta do adversário e atacam descontrolados (combat/beasts.js)
  summonInkBeasts: {
    start(f, a, world) {
      if (world.npcs.some((n) => n.alive && n.owner === f && n.isInkBeast)) { f.notify('OS BICHOS JÁ ESTÃO AQUI'); return null; }
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('gaze', { restart: true, duration: 0.8 });
      world.audio.play('bellToll', { volume: 0.6, pitch: 1.3 });
      const packs = a.packs || [['javali'], ['cao', 'cao']];
      const pack = packs[Math.floor(Math.random() * packs.length)];
      tl.add(0.45, () => {
        const base = opp ? opp.pos : f.pos;
        const back = Math.atan2(f.pos.x - base.x, f.pos.z - base.z);
        const taken = [{ x: base.x, z: base.z, r: 0.8 }, { x: f.pos.x, z: f.pos.z, r: 0.8 }];
        pack.forEach((kind, i) => {
          const ang = back + Math.PI + (i - (pack.length - 1) / 2) * 1.0;
          const want = { x: base.x + Math.sin(ang) * 2.6, z: base.z + Math.cos(ang) * 2.6 };
          const r = kind === 'javali' ? 0.8 : 0.5;
          const spot = findFreeSpotNear(world.arena, want.x, want.z, { radius: r, others: taken }) || want;
          taken.push({ x: spot.x, z: spot.z, r });
          inkSplash(world, new THREE.Vector3(spot.x, 0.05, spot.z), { size: kind === 'javali' ? 1.5 : 1.1, life: 1.5 });
          world.addNpc(new InkBeast(f, world, new THREE.Vector3(spot.x, 0, spot.z), { kind, duration: a.duration }));
        });
        const n = { javali: pack.filter((k) => k === 'javali').length, cao: pack.filter((k) => k === 'cao').length };
        f.notify([n.javali && `JAVALI${n.javali > 1 ? 'S' : ''} INFECTADO${n.javali > 1 ? 'S' : ''}`, n.cao && `${n.cao > 1 ? n.cao + ' CÃES' : 'CÃO'} DA ILHA`].filter(Boolean).join(' + '), true);
      });
      tl.end(0.8);
      return seqFrom(tl);
    },
  },

  summonBlood: {
    start(f, a, world) {
      if (world.npcs.some((n) => n.alive && n.owner === f && n.bloodHorde)) { f.notify('A HORDA JÁ ESTÁ EM CAMPO'); return null; }
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('cast_up', { restart: true, duration: 0.7 });
      world.audio.play('ritual', { volume: 0.7, pitch: 0.7 });
      const hordes = a.hordes || [['weak']];
      const horde = hordes[Math.floor(Math.random() * hordes.length)];
      tl.add(0.4, () => {
        const base = opp ? opp.pos : f.pos;
        const back = Math.atan2(f.pos.x - base.x, f.pos.z - base.z);
        const taken = [{ x: base.x, z: base.z, r: 0.8 }, { x: f.pos.x, z: f.pos.z, r: 0.7 }];
        horde.forEach((kind, i) => {
          // em leque do lado do Diabo, em volta do adversário
          const ang = back + (i - (horde.length - 1) / 2) * 0.9;
          const want = { x: base.x + Math.sin(ang) * 2.3, z: base.z + Math.cos(ang) * 2.3 };
          const strong = kind === 'strong';
          const spot = findFreeSpotNear(world.arena, want.x, want.z, { radius: strong ? 0.8 : 0.55, others: taken }) || want;
          taken.push({ x: spot.x, z: spot.z, r: strong ? 0.8 : 0.55 });
          world.fx.burst(new THREE.Vector3(spot.x, 0.4, spot.z), { count: strong ? 50 : 30, color: 0x9a0010, speed: 4, up: 4, life: 0.7, size: 0.22, gravity: 8 });
          const at = new THREE.Vector3(spot.x, 0, spot.z);
          const beast = kind === 'felino' ? new FelinoBeast(f, world, at, { duration: a.duration })
            : kind === 'arara' ? new AraraBeast(f, world, at, { duration: a.duration }) : new BloodZombie(f, world, at, { duration: a.duration, strong });
          beast.bloodHorde = true;
          world.addNpc(beast);
          addBloodPool(world, f, spot.x, spot.z, { radius: strong ? 1.5 : 1.1, life: a.duration }); // poça de onde ele sobe
        });
        f.notify(horde.includes('strong') ? 'SENHOR DO SANGUE — A HORDA E O BRUTO' : `SENHOR DO SANGUE ×${horde.length}`, true);
      });
      tl.end(0.7);
      return seqFrom(tl);
    },
  },

  // SANGUE NOS ARREDORES: o chão em volta do Diabo começa a jorrar sangue — gêiseres em ondas machucam e deixam lento
  // quem estiver perto; o Diabo se alimenta do sangue derramado
  bloodGeysers: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('powerup', { restart: true, duration: 0.6 });
      world.audio.play('ritual', { volume: 0.7, pitch: 0.6 });
      const center = new THREE.Vector3(f.pos.x, 0.06, f.pos.z);
      // as ondas continuam depois da animação (o Diabo já pode agir): agenda no mundo
      const wave = () => {
          world.fx.ring(center, { color: 0x9a0010, radius: a.radius, life: 0.5 });
          for (let i = 0; i < 9; i++) {
            const ang = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random()) * a.radius;
            world.fx.burst(new THREE.Vector3(center.x + Math.sin(ang) * r, 0.2, center.z + Math.cos(ang) * r), { count: 10, color: 0xb01020, speed: 1.5, up: 7, spread: 0.2, life: 0.8, size: 0.2, gravity: 10 });
          }
          const opp = f.opponent;
          if (opp && opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(center, opp.pos) <= a.radius + opp.radius) {
            const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'sangue', knockback: 1.2, hitstun: 0.35, sound: 'clawHit', color: 0xb01020, scale: 1, dir: new THREE.Vector3().subVectors(opp.pos, center).setY(0).normalize() });
            if (typeof res === 'number' && res > 0) {
              f.health = Math.min(f.maxHealth, f.health + Math.round(res * a.drain));
              if (!opp.findBuff('bloodMire')) opp.addBuff({ type: 'bloodMire', name: 'SANGUE ATÉ OS JOELHOS', time: 1.5, duration: 1.5, speedMult: a.slow });
            }
          }
      };
      tl.add(0.35, () => { for (let w = 0; w < a.waves; w++) world.after(w * a.interval, wave); });
      // o sangue derramado fica: poças em volta (passagem do Transportar e regeneração mais rápida)
      if (a.pools) {
        world.after(0.35 + a.waves * a.interval, () => {
          for (let i = 0; i < a.pools; i++) {
            const ang = (i / a.pools) * Math.PI * 2 + f.yaw;
            const r = a.radius * 0.6;
            const spot = findFreeSpotNear(world.arena, center.x + Math.sin(ang) * r, center.z + Math.cos(ang) * r, { radius: 0.6 });
            if (spot) addBloodPool(world, f, spot.x, spot.z, { radius: 1.1, life: 10 });
          }
        });
      }
      tl.end(0.6);
      return seqFrom(tl);
    },
  },

  // MACHADO DEMÔNIO (Balu — cânone): crava o pomo de pantera do machado no próprio peito; o sangue escorre e vira uma
  // MAÇA-ESTRELA no lugar da lâmina. Custa VIDA (ele repudia rituais e paga com o próprio sangue), não sanidade.
  // Usa o mesmo estado da Arma de Sangue (bloodBlade: mais alcance e sangramento) + dano físico maior e armadura.
  demonAxe: {
    start(f, a, world) {
      if (f.findBuff('bloodBlade')) { f.notify('O MACHADO DEMÔNIO JÁ ESTÁ ATIVO'); return null; }
      if (f.health - a.hpCost < f.maxHealth * 0.1) { f.notify('SEM SANGUE PARA O MACHADO DEMÔNIO'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play(a.anim || 'concentrate', { restart: true, duration: 0.8 });
      world.audio.play('bladeHit', { volume: 0.9, pitch: 0.6 });
      tl.add(0.3, () => {
        // o pomo no peito: sangue jorra e paga o preço
        f.health = Math.max(1, f.health - a.hpCost);
        world.fx.burst(f.chestPos(), { count: 40, color: 0xb01020, speed: 4, life: 0.6, size: 0.2, gravity: 8 });
        f.notify(`MACHADO DEMÔNIO −${a.hpCost}`, true);
      });
      tl.add(0.55, () => {
        f.rig.showProp(a.fromProp || 'axe', false);
        f.rig.showProp(a.toProp || 'demonMace', true);
        f.propLock = { ...(f.propLock || {}), [a.fromProp || 'axe']: true }; // o machado não volta enquanto a maça estiver na mão
        const hand = f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
        world.fx.burst(hand, { count: 50, color: 0xff2030, speed: 5, life: 0.5, size: 0.25 });
        world.audio.play('ritual', { volume: 0.6, pitch: 0.6 });
        f.armorHits = (f.armorHits || 0) + (a.armor || 0);
        const drip = world.fx.emitter({ rate: 14, follow: () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -0.6, 0)), particle: { color: 0xa01018, speed: 0.3, up: -0.5, life: 0.5, size: 0.1, gravity: 9 } });
        f.addBuff({
          type: 'bloodBlade', name: 'MACHADO DEMÔNIO', time: a.duration, duration: a.duration,
          rangeBonus: a.rangeBonus, bleed: a.bleed, mult: a.damageMult, affects: ['melee'],
          onEnd() {
            drip.stop();
            f.armorHits = Math.max(0, (f.armorHits || 0) - (a.armor || 0));
            if (f.propLock) delete f.propLock[a.fromProp || 'axe'];
            f.rig.showProp(a.toProp || 'demonMace', false);
            // a arma no ar (o machado ou a maça arremessada) volta sozinha; o machado aparece quando ela voltar
            const flying = f.world.projectiles.list.some((p) => p.owner === f && (p.ability.returnsProp === (a.fromProp || 'axe') || p.ability.returnsProp === (a.toProp || 'demonMace')));
            if (!flying) f.rig.showProp(a.fromProp || 'axe', true);
          },
        });
      });
      tl.end(0.8);
      return seqFrom(tl);
    },
  },

  // PASSAGEM DE CONHECIMENTO (Aghata — cânone: troca completa de mentes com outra pessoa): as duas mentes trocam de
  // corpo por um instante — na luta, ela e o alvo TROCAM DE LUGAR e o alvo sai desorientado (não sabe de onde veio).
  mindSwap: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      if (distXZ(f.pos, opp.pos) > a.range) { f.notify('LONGE DEMAIS'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('concentrate', { restart: true, duration: a.windup + 0.3 });
      world.audio.play('ritual', { volume: 0.6, pitch: 1.3 });
      const col = a.color ?? 0xe8c070;
      tl.add(a.windup, () => {
        if (opp.state === 'ko' || opp.isInvulnerable() || world.cinematic) { f.notify('PASSAGEM FALHOU'); return; }
        world.fx.lightning(f.chestPos(), opp.chestPos(), { color: col, life: 0.3 });
        const a0 = f.pos.clone();
        const b0 = opp.pos.clone();
        for (const p of [a0, b0]) world.fx.burst(new THREE.Vector3(p.x, 1.1, p.z), { count: 30, color: col, speed: 3, life: 0.5, size: 0.16 });
        f.pos.set(b0.x, b0.y, b0.z);
        opp.pos.set(a0.x, a0.y, a0.z);
        f.vel.set(0, 0, 0);
        opp.vel.set(0, 0, 0);
        f.yaw = yawTo(f.pos, opp.pos);
        opp.yaw = yawTo(opp.pos, f.pos) + Math.PI; // a mente do alvo volta "de costas"
        if (opp.state !== 'ko') {
          opp.stun(a.stun, 'stagger');
          opp.surprised = a.surprise;
        }
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: col, radius: 1.2, life: 0.5 });
        opp.notify('DESORIENTADO (PASSAGEM)', true);
      });
      tl.end(a.windup + 0.3);
      return seqFrom(tl);
    },
  },

  // VEIAS DE SANGUE (Diabo — cânone: "prende pessoas manipulando o Sangue nas veias do próprio indivíduo, formando uma
  // espécie de corrente em torno delas"): nada sai da mão do Diabo — o sangue rompe a pele do ALVO e vira correntes que
  // saem do peito dele e se cravam no chão em volta, prendendo-o no lugar.
  veinChains: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: a.windup + 0.4 });
      // a.palette (as Correntes do Perímetro do Jaser): as mesmas correntes em outra cor, elemento e rótulos
      const C = { el: 'sangue', hit: 0xc01828, burst: 0xb01020, chain: 0x8a0a14, glow: 0x4a0006, drip: 0xa01018, miss: 'VEIAS DE SANGUE (ERROU)', held: 'PRESO PELAS PRÓPRIAS VEIAS', ...(a.palette || {}) };
      world.audio.play('fearGaze', { volume: 0.6, pitch: 0.7 });
      tl.add(a.windup, () => {
        const ok = opp && opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(f.pos, opp.pos) <= a.range
          && Math.abs(angleDiff(f.yaw, yawTo(f.pos, opp.pos))) <= (a.arc * DEG) / 2;
        if (!ok) {
          f.notify(C.miss);
          return;
        }
        const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: C.el, knockback: 0, hitstun: 0.3, reaction: false, sound: 'chainPull', color: C.hit, scale: 1 });
        if (typeof res !== 'number' || opp.state === 'ko') return;
        opp.stun(a.hold, 'stagger', { bind: true });
        opp.vel.set(0, 0, 0);
        opp.notify(C.held, true);
        world.fx.burst(opp.chestPos(), { count: 40, color: C.burst, speed: 4, life: 0.6, size: 0.2, gravity: 8 });
        // correntes: do peito (acompanha o alvo) até âncoras fixas no chão em volta dele
        const base = opp.pos.clone();
        const chains = [];
        for (let i = 0; i < (a.chains ?? 4); i++) {
          const ang = opp.yaw + (i / (a.chains ?? 4)) * Math.PI * 2 + 0.4;
          const anchor = new THREE.Vector3(base.x + Math.sin(ang) * 1.4, 0.05, base.z + Math.cos(ang) * 1.4);
          const h = 0.7 + (i % 2) * 0.45;
          chains.push(world.fx.chain(() => opp.pos.clone().setY(opp.pos.y + h), () => anchor, { links: 18, color: C.chain, glow: C.glow, sag: 0.05 }));
          world.fx.burst(anchor, { count: 8, color: C.burst, speed: 2, up: 2, life: 0.4, size: 0.16, gravity: 8 });
        }
        // sangue escorrendo das veias enquanto está preso
        let t = 0;
        world.addTicker({
          update(dt) {
            t += dt;
            if (opp.state !== 'ko' && Math.random() < 0.4) world.fx.burst(opp.pos.clone().setY(opp.pos.y + 0.6 + Math.random() * 0.9), { count: 1, color: C.drip, speed: 0.5, life: 0.4, size: 0.1, gravity: 9 });
            return t >= a.hold * 0.9 || opp.state === 'ko';
          },
          dispose() { chains.forEach((c) => c.alive && c.stop()); },
        });
      });
      tl.end(a.windup + 0.4);
      return seqFrom(tl);
    },
  },

  // ÓDIO DO DIABO (cânone: faz o ALVO sentir um ódio paranormal extremo, ficando mais forte): o adversário na mira fica
  // CEGO DE ÓDIO — bate um pouco mais forte, mas não defende, não usa rituais nem tiros e leva mais dano. O Diabo se
  // alimenta do ódio (mais dano e velocidade enquanto durar). Errou a mira: só o Diabo se alimenta do próprio ódio.
  devilHate: {
    start(f, a, world) {
      if (f.findBuff('hateFeed')) { f.notify('JÁ ATIVO'); return null; }
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'powerup', { restart: true, duration: 0.6 });
      world.audio.play('fearGaze', { volume: 0.7, pitch: 0.55 });
      tl.add(0.3, () => {
        const col = a.color ?? 0xff2a3d;
        const feed = world.fx.emitter({ rate: 26, follow: () => f.chestPos(), particle: { color: col, speed: 0.5, up: 1, spread: 0.4, life: 0.45, size: 0.16 } });
        f.addBuff({ type: 'hateFeed', name: 'PRÍNCIPE DO ÓDIO', time: a.duration, duration: a.duration, mult: a.selfMult, speedMult: a.selfSpeed, affects: ['melee', 'ranged', 'ability'], onEnd() { feed.stop(); } });
        const hits = opp && opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(f.pos, opp.pos) <= a.range
          && Math.abs(angleDiff(f.yaw, yawTo(f.pos, opp.pos))) <= (a.arc * DEG) / 2;
        if (!hits) { f.notify('ÓDIO DO DIABO (ERROU)'); return; }
        world.fx.lightning(f.chestPos(), opp.chestPos(), { color: col, life: 0.25 });
        world.fx.burst(opp.chestPos(), { count: 36, color: col, speed: 4, life: 0.6, size: 0.22 });
        const rage = world.fx.emitter({ rate: 30, follow: () => opp.chestPos(), particle: { color: 0xb01020, kind: 'smoke', speed: 0.6, up: 1.2, spread: 0.4, life: 0.5, size: 0.35 } });
        if (opp.state === 'block') opp.setState('idle');
        const old = opp.findBuff('enraged');
        if (old) old.done = true;
        opp.addBuff({
          type: 'enraged', name: 'CEGO DE ÓDIO', time: a.duration, duration: a.duration,
          noBlock: true, meleeOnly: true, lockMsg: 'CEGO DE ÓDIO: SÓ NO CORPO A CORPO',
          takenMult: a.takenMult, mult: a.enragedMult, affects: ['melee'],
          onEnd() { rage.stop(); },
        });
        opp.notify('CEGO DE ÓDIO', true);
      });
      tl.end(0.6);
      return seqFrom(tl);
    },
  },

  // TRANSPORTAR PELO SANGUE (cânone: "através de fendas ou grandes poças de Sangue", e pode levar outro ser junto):
  // afunda e sai pela poça dele mais perto do adversário — ou por uma fenda atrás dele. Com o adversário colado,
  // ARRASTA-O junto: os dois somem e ele é cuspido de outra poça, caído e sangrando.
  bloodTransport: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp) return null;
      const drag = opp.state !== 'ko' && !opp.isInvulnerable() && !world.cinematic && distXZ(f.pos, opp.pos) <= a.dragRange && Math.abs(opp.pos.y - f.pos.y) < 1;
      // destino: poça do Diabo mais perto do adversário (arrastando: a mais LONGE de onde estão)
      const pools = poolsOf(world, f).filter((p) => distXZ(p, f.pos) > 3);
      let dest = null;
      if (pools.length) {
        pools.sort((p, q) => (drag ? distXZ(q, f.pos) - distXZ(p, f.pos) : distXZ(p, opp.pos) - distXZ(q, opp.pos)));
        dest = pools[0];
      }
      const behind = () => findSpotBehind(world.arena, { x: opp.pos.x, z: opp.pos.z, yaw: opp.yaw }, { distance: a.distance, radius: f.radius });
      if (!dest && !drag && !behind()) { f.notify('SEM ESPAÇO PARA TELEPORTAR'); return null; }
      const tl = new Timeline();
      const sink = a.vanishTime;
      f.vel.set(0, 0, 0);
      f.anim.play('vanish', { restart: true, duration: sink });
      addBloodPool(world, f, f.pos.x, f.pos.z, { radius: 1.2, life: 6 });
      world.audio.play('teleport', { pitch: 0.7 });
      f.invuln = sink + 0.1;
      if (drag) {
        if (opp.cancelAction) opp.cancelAction();
        opp.setState('grabbed');
        opp.vel.set(0, 0, 0);
        opp.notify('ARRASTADO PELO SANGUE', true);
      }
      const held = () => drag && opp.state === 'grabbed';
      tl.each((time) => {
        if (time <= sink) {
          f.rig.body.position.y = -1.9 * (time / sink);
          if (held()) opp.rig.body.position.y = -1.9 * (time / sink);
        }
      });
      tl.add(sink, () => {
        f.setVisible(false);
        if (held()) opp.setVisible(false);
        world.fx.burst(new THREE.Vector3(f.pos.x, 0.2, f.pos.z), { count: 26, color: 0x9a0010, speed: 3, up: 3, life: 0.6, size: 0.22, gravity: 8 });
      });
      tl.add(sink + 0.08, () => {
        let to = dest;
        if (!to && drag) {
          // sem poça: abre uma fenda a ~6 m, para o lado com mais espaço
          for (const ang of [Math.PI, Math.PI / 2, -Math.PI / 2, 0]) {
            const y = f.yaw + ang;
            const sp = findFreeSpotNear(world.arena, f.pos.x + Math.sin(y) * 6, f.pos.z + Math.cos(y) * 6, { radius: 0.8 });
            if (sp) { to = sp; break; }
          }
          to = to || { x: f.pos.x, z: f.pos.z };
          addBloodPool(world, f, to.x, to.z, { radius: 1.4, life: 6 });
        }
        if (drag) {
          // o Diabo sai de pé na borda da poça; o adversário é cuspido no meio dela, caído
          const yaw = Math.atan2(to.x - f.pos.x, to.z - f.pos.z) || f.yaw;
          const fs = findFreeSpotNear(world.arena, to.x - Math.sin(yaw) * 1.4, to.z - Math.cos(yaw) * 1.4, { radius: f.radius }) || to;
          f.pos.set(fs.x, 0, fs.z);
          if (opp.state === 'grabbed') {
            opp.pos.set(to.x, 0, to.z);
            opp.rig.body.position.y = 0;
            opp.setVisible(true);
            opp.setState('idle');
            applyHit(world, f, opp, { damage: a.dragDamage, kind: 'ability', element: 'sangue', knockback: 2.5, launch: true, lowLaunch: true, dir: new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), sound: 'clawHit', color: 0xb01020, scale: 1.4, ignoreInvuln: true });
            if (opp.state !== 'ko') opp.applyBleed({ dps: 5, duration: 2.5 }, f);
            world.fx.burst(new THREE.Vector3(to.x, 0.4, to.z), { count: 40, color: 0xb01020, speed: 4, up: 5, life: 0.7, size: 0.24, gravity: 9 });
          }
        } else if (dest) {
          f.pos.set(dest.x, 0, dest.z);
        } else {
          const spot = behind();
          if (spot) f.pos.set(spot.x, Math.max(0, opp.pos.y), spot.z);
          if (!hasPassive(opp, 'precognition')) opp.surprised = 0.45;
        }
        f.yaw = yawTo(f.pos, opp.pos);
        world.fx.burst(new THREE.Vector3(f.pos.x, 0.3, f.pos.z), { count: 20, color: 0x9a0010, speed: 3, up: 3, life: 0.5, size: 0.2, gravity: 8 });
        f.rig.body.position.y = -1.6;
        f.setVisible(true);
        f.invuln = 0.12;
      });
      tl.each((time) => {
        if (time > sink + 0.08) f.rig.body.position.y = Math.min(0, -1.6 + ((time - sink - 0.08) / 0.12) * 1.6);
      });
      tl.add(sink + 0.2, () => {
        f.rig.body.position.y = 0;
        f.anim.play('idle', { restart: true, blend: 0.05 });
      });
      tl.end(sink + 0.26);
      const restore = () => {
        f.setVisible(true);
        f.rig.body.position.y = 0;
        if (drag) {
          opp.rig.body.position.y = 0;
          opp.setVisible(true);
          if (opp.state === 'grabbed') opp.setState('idle');
        }
      };
      return seqFrom(tl, { cancel: restore, cancelable: () => tl.time > sink + 0.15, finish: restore });
    },
  },

  // Aguiar — Cães de Caça (cânone: os Rottweilers do acampamento atendem ao ASSOBIO; pedido do dono: vêm DOIS por assobio).
  // Saem um de cada lado do Aguiar e cercam a vítima por ângulos diferentes: o primeiro que chega morde e PRENDE; o
  // segundo chega pelo flanco, morde e faz sangrar (sem prender de novo). Depois os dois voltam correndo e somem.
  huntingDog: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('point', { restart: true, duration: 0.45 });
      world.audio.play('fearGaze', { pitch: 2.2, volume: 0.5 }); // assobio
      const count = a.count || 1;
      let held = false; // só um cão prende por assobio
      const spawn = (side, delay) => tl.add(0.2 + delay, () => {
        const dog = buildHuntingDog();
        const R = new THREE.Vector3(Math.cos(f.yaw), 0, -Math.sin(f.yaw));
        const pos = f.pos.clone().addScaledVector(R, 0.9 * side);
        dog.root.position.copy(pos);
        world.scene.add(dog.root);
        world.fx.burst(pos.clone().setY(0.5), { count: 14, color: 0x2a2420, kind: 'smoke', speed: 1.5, life: 0.5, size: 0.5 });
        let t = 0;
        let phase = 'run';
        let biteT = 0;
        let hold = 0;
        const away = new THREE.Vector3();
        const flank = new THREE.Vector3();
        world.addTicker({
          update(dt) {
            t += dt;
            const target = f.opponent;
            if (phase === 'run') {
              if (!target || target.state === 'ko' || t > a.maxRun) { phase = 'leave'; away.copy(dog.root.position).sub(f.pos).setY(0).normalize(); t = 0; return false; }
              // corre em curva: mira um ponto ao lado da vítima (o lado de onde saiu) e fecha nela no fim
              const to = new THREE.Vector3(target.pos.x - pos.x, 0, target.pos.z - pos.z);
              const d = to.length();
              flank.set(-to.z, 0, to.x).normalize().multiplyScalar(side * Math.min(1.6, d * 0.35));
              const aim = to.clone().add(flank);
              dog.root.rotation.y = Math.atan2(aim.x, aim.z);
              if (d <= 0.9) {
                if (!target.isInvulnerable()) {
                  const first = !held;
                  const res = applyHit(world, f, target, { damage: first ? a.damage : (a.damage2 ?? a.damage), kind: 'ability', knockback: 0, hitstun: 0.4, reaction: false, sound: 'bladeHit', color: 0x9a0010, pos: target.chestPos() });
                  if (typeof res === 'number' && target.state !== 'ko') {
                    if (first) { held = true; target.stun(a.hold, 'stagger'); target.notify('MORDIDO', true); }
                    if (a.bleed) target.applyBleed(a.bleed, f);
                  }
                  world.fx.burst(target.chestPos(), { count: 18, color: 0x9a0010, speed: 3, life: 0.5, size: 0.16, gravity: 7 });
                  hold = first ? a.hold : 0.35;
                }
                phase = 'bite';
                biteT = 0;
                return false;
              }
              pos.addScaledVector(aim.normalize(), Math.min(d - 0.85, a.speed * dt));
            } else if (phase === 'bite') {
              biteT += dt;
              if (biteT > hold) { phase = 'leave'; away.set(-Math.sin(dog.root.rotation.y), 0, -Math.cos(dog.root.rotation.y)); t = 0; }
            } else {
              pos.addScaledVector(away, a.speed * dt);
              dog.root.rotation.y = Math.atan2(away.x, away.z);
              if (t > 0.7) {
                world.fx.burst(pos.clone().setY(0.5), { count: 10, color: 0x2a2420, kind: 'smoke', speed: 1.5, life: 0.5, size: 0.5 });
                return true;
              }
            }
            dog.root.position.copy(pos);
            dog.update(world.time, phase !== 'bite', phase === 'bite');
            return false;
          },
          dispose() { world.scene.remove(dog.root); dog.dispose(); },
        });
      });
      for (let i = 0; i < count; i++) spawn(i % 2 ? -1 : 1, i * (a.stagger ?? 0.18));
      tl.end(0.45 + (count - 1) * (a.stagger ?? 0.18));
      return seqFrom(tl);
    },
  },

  // VOO DO ORPHEU (Beatrice; pedido do dono: o urutau voa e ataca o inimigo): ele sai do ombro, voa em volta da cabeça
  // do adversário dando a.hits bicadas/garradas (a última deixa CEGO por a.blind) e volta para o ombro. Enquanto ele voa
  // a Beatrice luta normalmente; o ombro fica vazio (a.shoulderProps) até ele voltar
  orpheuFlight: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      if (f.orpheuOut) { f.notify('O ORPHEU JÁ ESTÁ VOANDO'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: 0.4 });
      world.audio.play('swing', { pitch: 1.7, volume: 0.6 });
      tl.add(0.15, () => {
        const shoulder = () => (f.rig.joints.sL ? f.rig.joints.sL.getWorldPosition(new THREE.Vector3()) : f.chestPos()).add(new THREE.Vector3(0, 0.25, 0));
        const bird = buildOrpheu();
        bird.root.position.copy(shoulder());
        world.scene.add(bird.root);
        f.rig.showProp(a.shoulderProps, false);
        f.orpheuOut = true;
        world.fx.burst(bird.root.position, { count: 10, color: 0x8a7458, speed: 1.6, life: 0.5, size: 0.08, gravity: 3 });
        let t = 0, phase = 'go', hits = 0, cd = 0.2;
        const home = () => {
          f.orpheuOut = false;
          if (f.def.id === a.ownerId && f.state !== 'ko') f.rig.showProp(a.shoulderProps, true);
        };
        world.addTicker({
          update(dt) {
            t += dt;
            cd -= dt;
            const target = f.opponent;
            if (phase !== 'back' && (!target || target.state === 'ko' || f.state === 'ko' || t > a.maxTime)) phase = 'back';
            let goal;
            if (phase === 'back') goal = shoulder();
            else {
              const hp = target.chestPos().add(new THREE.Vector3(0, 0.45, 0));
              goal = cd > 0.12 ? hp.clone().add(new THREE.Vector3(Math.sin(t * 6) * 0.8, 0.35, Math.cos(t * 6) * 0.8)) : hp; // circula e mergulha
              if (cd <= 0 && bird.root.position.distanceTo(hp) < 0.55) {
                cd = a.interval;
                hits++;
                if (!target.isInvulnerable()) {
                  const res = applyHit(world, f, target, { damage: a.damage, kind: 'ability', element: f.def.element, knockback: 0.3, hitstun: 0.28, sound: 'bladeHit', color: 0x8a7458, scale: 0.8, pos: hp, dir: new THREE.Vector3().subVectors(target.pos, f.pos).setY(0).normalize() });
                  world.fx.burst(hp, { count: 8, color: 0x8a7458, speed: 2.2, life: 0.5, size: 0.08, gravity: 4 });
                  if (typeof res === 'number' && hits >= a.hits && a.blind) { blindFighter(world, target, a.blind); target.notify('CEGO', true); }
                }
                if (hits >= a.hits) phase = 'back';
              }
            }
            const to = goal.clone().sub(bird.root.position);
            const d = to.length();
            const step = (phase === 'back' ? a.speed * 1.3 : a.speed) * dt;
            if (phase === 'back' && d < Math.max(0.15, step)) { home(); return true; }
            bird.root.position.addScaledVector(to.normalize(), Math.min(d, step));
            bird.root.lookAt(goal);
            bird.update(world.time, 1);
            return false;
          },
          dispose() {
            if (f.orpheuOut) home();
            world.scene.remove(bird.root);
            bird.dispose();
          },
        });
      });
      tl.end(0.4);
      return seqFrom(tl);
    },
  },

  // Xande — Polarização Caótica: aura magnética. Alvo LONGE é puxado até ele; alvo PERTO é repelido e cai.
  polarize: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'cast_up', { restart: true, duration: a.windup + a.recovery });
      world.audio.play('shockwave', { pitch: 1.3 });
      // Emissor de Pulsos (Arnaldo): a caixa aparece na mão e acende
      const prop = a.prop && f.rig.props[a.prop];
      if (prop) f.rig.showProp(a.prop, true);
      const glow = prop && prop.userData.glow;
      if (glow) glow.material.opacity = 0.9;
      const src = () => (prop ? prop.getWorldPosition(new THREE.Vector3()) : f.chestPos());
      const aura = world.fx.emitter({ rate: 60, follow: src, particle: { color: a.color, speed: 2, spread: 1, life: 0.3, size: 0.12 } });
      const hideProp = () => { if (prop) { f.rig.showProp(a.prop, false); if (glow) glow.material.opacity = 0; } };
      tl.add(a.windup, () => {
        aura.stop();
        const d = distXZ(f.pos, opp.pos);
        if (d > a.range || opp.isInvulnerable()) { f.notify('FORA DE ALCANCE', true); return; }
        // a onda paranormal: anéis saindo do Emissor (atrai: fecham sobre o alvo; repele: abrem a partir dele)
        const pull = d > a.near;
        for (let k = 0; k < 5; k++) {
          world.after(k * 0.05, () => {
            const p = pull ? opp.chestPos() : src();
            world.fx.ring(p, { color: a.color, radius: pull ? 2.6 - k * 0.4 : 0.6 + k * 0.6, life: 0.3, vertical: true, yaw: f.yaw, inner: 0.85 });
          });
        }
        world.fx.distort(pull ? opp.chestPos() : src(), { color: a.color, radius: 1.8, life: 0.3 });
        if (d > a.near) {
          // atrai: puxa para a frente dele
          const F = new THREE.Vector3().subVectors(opp.pos, f.pos).setY(0).normalize();
          const res = applyHit(world, f, opp, { damage: a.pullDamage, kind: 'ability', knockback: 0, hitstun: 0.5, reaction: false, color: a.color, sound: 'chainPull' });
          if (typeof res === 'number') {
            opp.pullTo(new THREE.Vector3(f.pos.x + F.x * 1.5, opp.pos.y, f.pos.z + F.z * 1.5), { time: 0.3, after: 0.5 });
            // atrair → posicionar → atacar: a espada já está pronta quando o alvo chega (a.follow = golpe físico)
            if (a.follow) f.followStrike = a.follow; // sai no fim da habilidade (onDone), quando o alvo chegou
          }
          opp.notify('ATRAÍDO', true);
        } else {
          // repele: empurra para longe e derruba
          applyHit(world, f, opp, { damage: a.pushDamage, kind: 'ability', knockback: 9, launch: true, lowLaunch: true, color: a.color, sound: 'shockwave', scale: 1.4 });
          world.fx.ring(f.chestPos(), { color: a.color, radius: 2.4, life: 0.35, vertical: true, yaw: f.yaw });
          opp.notify('REPELIDO', true);
        }
      });
      tl.end(a.windup + Math.max(a.recovery, a.follow ? 0.32 : 0));
      return seqFrom(tl, { cancel: () => { aura.stop(); hideProp(); f.followStrike = null; }, onDone: () => { hideProp(); if (f.followStrike) { const s = f.followStrike; f.followStrike = null; f.startStrike(s); } } });
    },
  },

  // Xande — Tela de Ruído: película de Energia que absorve dano físico e de projétil (escudo de vida extra)
  noiseScreen: {
    start(f, a, world) {
      const buffType = a.buffType || 'noise';
      const label = a.label || 'TELA DE RUÍDO';
      if (f.findBuff(buffType)) { f.notify(label + ' JÁ ATIVA'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('concentrate', { restart: true, duration: 0.5 });
      world.audio.play('ritual', { volume: 0.5, pitch: 1.4 });
      tl.add(0.3, () => {
        const film = world.fx.emitter({ rate: 30, follow: () => f.chestPos().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, (Math.random() - 0.3) * 1.6, (Math.random() - 0.5) * 1.2)), particle: { color: a.color, speed: 0.1, spread: 0.05, life: 0.25, size: 0.09 } });
        world.fx.ring(f.chestPos(), { color: a.color, radius: 1.3, life: 0.4, vertical: true, yaw: f.yaw });
        f.addBuff({ type: buffType, name: label, time: a.duration, duration: a.duration, shield: a.shield, shieldKinds: a.shieldKinds || ['melee', 'ranged'], color: a.color, ...bloodArmBuff(a), onEnd() { film.stop(); } });
        f.notify(label, true);
      });
      tl.end(0.5);
      return seqFrom(tl);
    },
  },

  // Buff simples em si mesmo (ex.: Velocidade Mortal do Xande)
  // ------------------------------------------------------------------ O ANFITRIÃO
  // REGRA DO JOGO: ergue o relógio e impõe uma regra sorteada por alguns segundos, ANUNCIADA na tela. Como no cânone,
  // a regra vale para os DOIS — quem quebrar leva o castigo (um raio da Energia); o Anfitrião conhece o jogo e leva
  // só uma parte (a.ownerMult). Regras: proibido pular, defender, correr (dash) ou ficar parado.
  gameRule: {
    start(f, a, world) {
      if (world.activeRule) { f.notify('JÁ HÁ UMA REGRA EM JOGO'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      const opp = f.opponent;
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('cast_up', { restart: true, duration: a.windup + 0.3 });
      world.audio.play('heartbeat', { volume: 0.8 });
      const hand = () => f.rig.sockets.handL.getWorldPosition(new THREE.Vector3());
      const glow = world.fx.emitter({ rate: 50, follow: hand, particle: { color: a.color, speed: 1, spread: 0.5, life: 0.35, size: 0.16 } });
      tl.add(a.windup, () => {
        glow.stop();
        const RULES = a.rules || ['jump', 'block', 'dash', 'still'];
        const rule = RULES[Math.floor(Math.random() * RULES.length)];
        const TEXT = { jump: 'PROIBIDO PULAR', block: 'PROIBIDO DEFENDER', dash: 'PROIBIDO CORRER', still: 'PROIBIDO FICAR PARADO' };
        world.showBanner(TEXT[rule], f.def.color);
        world.audio.play('ritual', { volume: 0.9, pitch: 0.8 });
        world.fx.flash(hand(), { color: a.color, size: 3, life: 0.25 });
        world.screenFlash && world.screenFlash('#2a0a40', 0.15);
        const both = [f, opp].filter(Boolean);
        both.forEach((x) => x.notify('REGRA: ' + TEXT[rule], true));
        const st = new Map(both.map((x) => [x, { jumps: x.jumps || 0, dashes: x.dashes || 0, still: 0, guard: 0 }]));
        let t = 0;
        let pulse = 0;
        const punish = (x, dmg) => {
          const d = Math.round(dmg * (x === f ? a.ownerMult ?? 0.5 : 1));
          const p = x.chestPos();
          world.fx.lightning(p.clone().add(new THREE.Vector3(0, 5, 0)), p, { color: a.color, life: 0.3 });
          world.fx.burst(p, { count: 18, color: a.color, speed: 4, life: 0.4, size: 0.18 });
          world.audio.play('impact', { volume: 0.8, pitch: 1.4 });
          x.notify('QUEBROU A REGRA!', true);
          applyHit(world, f, x, { damage: d, kind: 'ability', element: 'energia', reaction: x !== f, hitstun: 0.25, knockback: 0.5, ignoreInvuln: true, unblockable: true, sound: 'impact', color: a.color, noWeakFx: true });
        };
        world.activeRule = rule;
        world.addTicker({
          update(dt) {
            t += dt;
            pulse -= dt;
            if (pulse <= 0) {
              pulse = 0.45;
              for (const x of both) if (x.state !== 'ko') world.fx.ring(new THREE.Vector3(x.pos.x, 0.06, x.pos.z), { color: a.color, radius: 1.1, life: 0.4, inner: 0.85 });
            }
            for (const x of both) {
              if (x.state === 'ko' || world.cinematic) continue;
              const s0 = st.get(x);
              if (rule === 'jump' && (x.jumps || 0) > s0.jumps) { s0.jumps = x.jumps; punish(x, a.damage); }
              if (rule === 'dash' && (x.dashes || 0) > s0.dashes) { s0.dashes = x.dashes; punish(x, a.damage); }
              if (rule === 'block') {
                s0.guard = x.isGuarding() ? s0.guard + dt : 0;
                if (s0.guard >= 0.6) { s0.guard = 0; punish(x, a.damage * 0.6); }
              }
              if (rule === 'still') {
                const moving = Math.hypot(x.vel.x, x.vel.z) > 0.6 || !x.onGround || x.state !== 'idle';
                s0.still = moving ? 0 : s0.still + dt;
                if (s0.still >= 1.2) { s0.still = 0; punish(x, a.damage * 0.6); }
              }
            }
            return t >= a.duration || both.some((x) => x.state === 'ko');
          },
          dispose() { world.activeRule = null; },
        });
      });
      tl.end(a.windup + 0.3);
      return seqFrom(tl, { cancel: () => glow.stop() });
    },
  },

  // FERNANDO ↔ LUCIANO (pedido do dono, 2026-11-02; cânone de Desconjuração): o casal divide o MESMO corpo (o do Luciano).
  // Quem está no controle aparece nos olhos — rosa no Fernando, amarelo no Luciano — e a troca é na hora: os olhos
  // acendem, o corpo muda de postura e de kit. Não gasta a barra de transformação; a vida é a mesma (mesmo corpo).
  // a.to: a forma para onde vai; sem a.to (ou já nela), volta para a forma base.
  partnerSwap: {
    start(f, a, world) {
      // a.lockBelow: com a vida abaixo dessa fração não dá para trocar (o Fernando apavorado não volta; ver panicSwap)
      if (a.lockBelow && f.health < f.maxHealth * a.lockBelow) { f.notify(a.lockText || 'NÃO DÁ AGORA'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play(a.anim || 'concentrate', { restart: true, duration: a.time ?? 0.4 });
      const head = () => f.rig.joints.hd.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.08, 0.1));
      world.fx.flash(head(), { color: a.color, size: 0.9, life: 0.25 });
      world.audio.play('ready', { volume: 0.5, pitch: a.pitch ?? 1 });
      tl.add(a.swapAt ?? 0.22, () => {
        const hp = f.health;
        if (a.to && !(f.form && f.form.id === a.to)) transform(f, a.to, { health: hp });
        else { revertForm(f); f.health = Math.min(f.maxHealth, hp); }
        world.fx.burst(head(), { count: 14, color: a.color, speed: 1.6, life: 0.35, size: 0.1 });
        if (a.shout) f.notify(a.shout, true);
        if (a.grace) f.invuln = Math.max(f.invuln || 0, a.grace);
        // a habilidade de voltar (com o nome do outro) começa em recarga: sem trocar duas vezes no mesmo segundo
        if (a.pairWith) f.cooldowns[a.pairWith] = f.cooldownMax[a.pairWith] ?? a.cooldown;
        // a.syncSwaps (Aed · Cathal · Tadg): TODAS as trocas da ficha nova entram em recarga juntas
        if (a.syncSwaps) for (const ab of f.def.abilities) if (ab.type === 'partnerSwap') f.cooldowns[ab.id] = f.cooldownMax[ab.id] ?? ab.cooldown;
        // a.entry (Aed · Cathal · Tadg): quem entra já chega golpeando, se o adversário estiver perto. A troca passa pelo
        // transform(), que descarta a sequência em curso — por isso o golpe de entrada é uma SEQUÊNCIA NOVA da ficha nova
        const en = a.entry;
        const opp = f.opponent;
        if (!en || !opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) - opp.radius > en.range) return;
        const t2 = new Timeline();
        const d0 = Math.max(0, (en.at ?? 0.3) - (a.swapAt ?? 0.22));
        t2.add(d0, () => {
          f.yaw = yawTo(f.pos, opp.pos);
          f.anim.play(en.anim || 'slash_h', { restart: true, duration: en.dur || 0.34 });
        });
        t2.add(d0 + 0.12, () => {
          if (opp.state === 'ko' || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > en.range + 0.4) return;
          applyHit(world, f, opp, { damage: en.damage, kind: 'ability', element: f.def.element, knockback: 1.6, hitstun: 0.45, sound: 'heavyPunch', color: a.color, scale: 1.1, dir: new THREE.Vector3().subVectors(opp.pos, f.pos).setY(0).normalize() });
        });
        t2.end(d0 + (en.dur || 0.34));
        f.setState('ability');
        f.seq = seqFrom(t2);
      });
      tl.end(a.time ?? 0.4);
      return seqFrom(tl);
    },
  },

  selfBuff: {
    start(f, a, world) {
      if (f.findBuff(a.buffType)) { f.notify('JÁ ATIVO'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      const castT = a.animTime ?? 0.45;
      f.anim.play(a.anim || 'concentrate', { restart: true, duration: castT });
      world.audio.play(a.sound || 'ritual', { volume: 0.5 });
      // a.showProp: o objeto aparece enquanto conjura (Aghata: o grimório aberto na Leitura de Rituais)
      const prop = a.showProp && f.rig.props[a.showProp];
      const hide = () => prop && f.rig.showProp(a.showProp, false);
      if (prop) f.rig.showProp(a.showProp, true);
      // a.coin (Beatrice — Vício em Adrenalina: ela joga a moeda e o resultado decide): { heads, tails } com os campos do
      // estado de cada lado; a moeda sobe dourada da mão e o lado que saiu aparece em cima dela
      tl.add(Math.min(0.25, castT * 0.6), () => {
        let A = a;
        if (a.coin) {
          const side = Math.random() < 0.5 ? a.coin.heads : a.coin.tails;
          A = { ...a, ...side };
          const hand = f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
          world.fx.tracer(hand, hand.clone().add(new THREE.Vector3(0, 0.9, 0)), { color: 0xf2c230, life: 0.3, width: 0.03 });
          world.fx.burst(hand.add(new THREE.Vector3(0, 0.9, 0)), { count: 10, color: 0xf2c230, speed: 1.4, life: 0.4, size: 0.08 });
          world.audio.play('ready', { volume: 0.5, pitch: 2 });
        }
        applySelfBuff(f, A, world);
      });
      tl.add(castT, hide);
      tl.end(castT);
      return seqFrom(tl, { cancel: hide });
    },
  },

  // CARINA — GRIMÓRIO DE ARNALDO (só na forma Todos os Leone). Cânone (Calamidade): ao completar o grimório as páginas
  // ficam pretas com os sigilos dourados, ela sente "o próprio Outro Lado nas mãos" e TOMA OS RITUAIS do Kian; os olhos
  // ficam COMPLETAMENTE BRANCOS e ela solta um grito ensurdecedor. No jogo: traz o livro fechado para a frente, ABRE, os
  // sigilos acendem e o brilho dourado cresce; os olhos ficam brancos, ela ERGUE o livro e grita. Altera a realidade,
  // então NÃO TEM DISTÂNCIA (pedido do dono, 2026-11-02): vale em qualquer lugar do mapa — a guarda não segura, o alvo
  // fica SURDO, perde as habilidades por alguns segundos e ela fica muito mais forte enquanto o Outro Lado está nas mãos
  leoneGrimoire: {
    start(f, a, world) {
      const tl = new Timeline();
      const opp = f.opponent;
      const col = a.color ?? 0xf2c230;
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      const castT = a.castTime ?? 1.2;
      const openT = castT * 0.75; // o tempo de abrir e ler
      f.anim.play('grimoire_open', { restart: true, duration: openT });
      const book = f.rig.props.grimoireArnaldo;
      const bookPos = () => (book && book.visible ? book.getWorldPosition(new THREE.Vector3()) : f.chestPos());
      if (book) {
        f.rig.showProp('grimoireArnaldo', true);
        book.userData.setOpen && book.userData.setOpen(0);
        book.userData.setGlow && book.userData.setGlow(0);
      }
      world.audio.play('ritual', { volume: 0.8, pitch: 0.7 });
      // a capa abre (0,25–0,6 do preparo) e o brilho sobe até o grito
      for (let t = 0; t <= castT + 0.001; t += 0.04) {
        tl.add(t, () => {
          if (!book || !book.userData.setOpen) return;
          book.userData.setOpen((t / openT - 0.25) / 0.35);
          book.userData.setGlow(Math.max(0, (t / castT - 0.35) / 0.65) * (0.85 + 0.15 * Math.sin(t * 30)));
        });
      }
      let glow = null;
      let runes = null;
      tl.add(openT * 0.6, () => {
        // as páginas abertas: os sigilos dourados acendem e o brilho sobe do livro
        world.audio.play('fearGaze', { volume: 0.45, pitch: 1.4 });
        world.fx.flash(bookPos(), { color: col, size: 1.4, life: 0.2 });
        glow = world.fx.emitter({ rate: 70, follow: bookPos, particle: { color: col, speed: 0.9, up: 1.8, spread: 0.35, life: 0.6, size: 0.14 } });
        runes = world.fx.runes(bookPos, { color: col, count: 6, radius: 0.55, size: 0.2 });
      });
      let undoFace = null;
      const end = () => {
        if (glow) glow.stop();
        if (runes) runes.stop();
        glow = runes = null;
        if (undoFace) undoFace();
        undoFace = null;
        if (book) {
          book.userData.setGlow && book.userData.setGlow(0);
          book.userData.setOpen && book.userData.setOpen(0);
          f.rig.showProp('grimoireArnaldo', false);
        }
      };
      tl.add(openT, () => {
        undoFace = swapFace(f.rig, 'face_carina', 'face_carina_white'); // os olhos completamente brancos
        world.fx.flash(bookPos(), { color: 0xffffff, size: 2.4, life: 0.25 });
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.05, f.pos.z), { color: col, radius: 1.8, life: 0.6 });
        world.audio.play('heartbeat', { volume: 0.8 });
        f.anim.play('grimoire_raise', { restart: true, duration: castT - openT + 0.7 });
      });
      tl.add(castT, () => {
        // o GRITO ensurdecedor com o livro erguido
        f.invuln = Math.max(f.invuln, 0.35);
        world.audio.play('shockwave', { volume: 1 });
        world.screenFlash && world.screenFlash('#fff4d0', 0.25);
        world.cameraRig.shake(0.5, 0.4);
        world.fx.flash(bookPos(), { color: col, size: 3.2, life: 0.3 });
        for (let i = 0; i < 3; i++) world.fx.ring(new THREE.Vector3(f.pos.x, 0.06 + i * 0.4, f.pos.z), { color: i === 1 ? 0xffffff : col, radius: 3.5 + i * 1.75, life: 0.5 + i * 0.1 });
        world.fx.burst(bookPos(), { count: 70, color: col, speed: 6, life: 0.7, size: 0.24 });
        // sem distância: a realidade muda em volta do alvo, onde quer que ele esteja
        if (opp && opp.state !== 'ko' && !opp.isInvulnerable()) {
          const at = opp.chestPos();
          world.fx.tracer(bookPos(), at, { color: col, life: 0.25, width: 0.05 });
          world.fx.flash(at, { color: col, size: 2.2, life: 0.25 });
          for (let i = 0; i < 2; i++) world.fx.ring(new THREE.Vector3(opp.pos.x, 0.06, opp.pos.z), { color: i ? 0xffffff : col, radius: 1.6 + i * 0.8, life: 0.5 });
          const res = applyHit(world, f, opp, {
            damage: a.damage, kind: 'ability', element: 'conhecimento', knockback: a.knockback ?? 4, hitstun: 0.8, launch: true,
            guardBreak: true, sound: 'shockwave', color: col, scale: 2, dir: new THREE.Vector3().subVectors(opp.pos, f.pos).setY(0).normalize(),
          });
          if (typeof res === 'number' && res >= 0 && opp.state !== 'ko') {
            deafFighter(world, opp, a.deaf ?? 3);
            const old = opp.findBuff('ritualsTaken');
            if (old) old.time = a.lock;
            else opp.addBuff({ type: 'ritualsTaken', name: 'RITUAIS TOMADOS', time: a.lock, duration: a.lock, noAbilities: true, lockMsg: 'RITUAIS TOMADOS: SEM HABILIDADES' });
            opp.notify('RITUAIS TOMADOS!', true);
          }
        }
        // o Outro Lado nas mãos: mais forte e mais rápida enquanto dura
        const aura = world.fx.emitter({ rate: 22, follow: () => f.chestPos(), particle: { color: col, speed: 0.8, up: 1.4, spread: 0.6, life: 0.5, size: 0.18 } });
        f.addBuff({ type: 'grimorioArnaldo', name: 'O OUTRO LADO NAS MÃOS', time: a.duration, duration: a.duration, mult: a.damageMult, speedMult: a.speedMult, takenMult: a.takenMult, onEnd() { aura.stop(); } });
        f.notify('O OUTRO LADO NAS MÃOS', true);
      });
      tl.add(castT + 0.7, end);
      tl.end(castT + 0.8);
      return seqFrom(tl, { cancel: end });
    },
  },
});

// o efeito do selfBuff (também usado pelo bloodBind com a.buff: o Morato estala as Magras e engole a Calabresa)
export function applySelfBuff(f, a, world) {
  const trail = a.trail === false ? null : world.fx.emitter({ rate: 24, follow: () => f.chestPos(), particle: { color: a.color, speed: 0.4, spread: 0.4, life: 0.4, size: 0.16 } });
  if (a.refillDodges) f.dodges = Math.max(f.dodges, a.refillDodges);
  // a.energy: recupera sanidade na hora (Carina — Pergaminho da Pertinácia, "+PE temporário")
  if (a.energy) f.energy = Math.min(f.maxEnergy, f.energy + a.energy);
  // a.orderAllies (Veríssimo — Inteligência Estratégica: "dar comandos para seus aliados, que, ao ouvirem a ordem,
  // ganham um ataque extra"): na batalha em equipe as assistências ficam prontas na hora
  if (a.orderAllies && f.assists) {
    let ready = 0;
    for (const as of f.assists) if (as && !as.active && as.cooldown > 0) { as.cooldown = 0; ready++; }
    if (ready) f.notify('AGENTES, AGORA!', true);
  }
  if (a.armor) f.armorHits = (f.armorHits || 0) + a.armor; // estabilidade: aguenta golpes sem recuar
  // a.props [[peça, visível], ...]: troca peças do modelo enquanto dura (o Faustus tira o elmo — Tirar Capacete / Arriscar
  // Tudo); tudo volta no fim
  const swaps = (a.props || []).filter(([p]) => f.rig && f.rig.props && f.rig.props[p]).map(([p, v]) => { const was = f.rig.props[p].visible; f.rig.showProp(p, v); return [p, was]; });
  // a.redAura (Joui — Tomado pelo Ódio): a aura vermelha dos Mascarados em volta do corpo enquanto dura, e o
  // clarão vermelho ao ativar; a.meleeBleed: os golpes físicos fazem sangrar (damage.js)
  const aura = a.redAura ? world.fx.emitter({ rate: 34, follow: () => f.chestPos(), particle: { color: a.redAura, speed: 1, up: 1.2, spread: 0.6, life: 0.55, size: 0.2 } }) : null;
  if (a.redAura) {
    world.fx.flash(f.chestPos(), { color: a.redAura, size: 2.2, life: 0.2 });
    world.screenFlash && world.screenFlash('#3a0606', 0.12);
    world.audio.play('maskOn', { volume: 0.6, pitch: 0.9 });
  }
  // a.castFx (Mael — o Chamado e a Chama de Proteção): a cena própria do poder (fx/vigiliaFx.js), parada no fim
  const castFx = a.castFx && CAST_FX[a.castFx] ? CAST_FX[a.castFx](world, f, a) : null;
  f.addBuff({ type: a.buffType, name: a.label || a.name.toUpperCase(), time: a.duration, duration: a.duration, speedMult: a.speedMult, mult: a.damageMult, affects: a.affects, takenMult: a.takenMult, takenKinds: a.takenKinds, extraHit: a.extraHit, atkSpeed: a.atkSpeed, knockbackTakenMult: a.knockbackTakenMult, idleAnim: a.idleAnim, meleeBleed: a.meleeBleed, rangedPatch: a.rangedPatch, unbreakable: a.unbreakable, reflect: a.reflect, mindCost: a.mindCost, color: a.color, onEnd() { trail && trail.stop(); aura && aura.stop(); castFx && castFx(); for (const [p, v] of swaps) f.rig.showProp(p, v); if (a.armor) f.armorHits = Math.max(0, (f.armorHits || 0) - a.armor); } });
  f.notify(a.label || a.name.toUpperCase(), true);
}

// REJEITAR NÉVOA (Kian): o que não é ritual não passa pela conjuração contínua — técnicas de arma, granadas, armadilhas
// mecânicas, golpes de força e o Especial em Equipe. `a.ritual === false` numa habilidade também tira ela da regra.
const NOT_RITUAL = new Set(['brutalCharge', 'alienFlight', 'throwProjectile', 'bearTrap', 'heavyBlow', 'sweepStrike', 'calmEvade', 'arenaGrab', 'stompQuake', 'arenaCounterStance', 'teamSpecial', 'rejectMist', 'verOrders', 'guardBreach', 'interceptStance', 'flankStep', 'chargedBlow', 'trapezeVault', 'helmetForm', 'grenadeBelt', 'cookedGrenade', 'arnStance', 'rehearsedFall', 'formation', 'paramedic', 'scannerMine', 'energyScan', 'suppressFire', 'arenaGlory', 'revolverDrum', 'peritaMark', 'imposingSpeech', 'codeWhisper', 'ritualCopy', 'latchBite', 'danteGlock', 'danteKnife']);

// os estados ruins que o Mateo (Joui com a Shi no Kage) fecha na hora
const CLEANSE = new Set(['silenced', 'bleed', 'noHeal', 'dying', 'aging', 'burn', 'blind', 'deaf', 'ritualWeak', 'curseSlow', 'lodoWeak', 'withered', 'deathMark', 'impaled', 'grabSlow', 'chaosSlow']);

// a área de Rejeitar Névoa de um ADVERSÁRIO em que f está agora (ou null)
export function rejectMistFor(world, f, a) {
  if (!a || a.ritual === false || NOT_RITUAL.has(a.type)) return null;
  for (const z of world.zones || []) {
    if (!z.alive || !z.rejectMist || z.owner === f || (z.owner && z.owner.team && z.owner.team === f.team)) continue;
    const c = z.center();
    if (Math.hypot(f.pos.x - c.x, f.pos.z - c.z) <= z.radius) return z;
  }
  return null;
}

// CONJURAÇÃO CONTÍNUA: f fica parado conjurando (o sigilo dourado gira em volta dele) por z.rejectMist.conjure s antes
// de o ritual sair; um golpe cancela (cancelAction → cancel). Sai: chama start() e passa a sequência dele adiante.
export function conjureSeq(f, z, start) {
  const world = f.world;
  const R = z.rejectMist;
  f.vel.set(0, 0, 0);
  f.anim.play('concentrate', { restart: true, duration: R.conjure });
  world.audio.play('ritual', { volume: 0.5, pitch: 0.8 });
  const runes = world.fx.runes(() => f.chestPos(), { color: R.color, count: 6, radius: 0.7, size: 0.26 });
  f.notify('CONJURAÇÃO CONTÍNUA', true);
  let t = 0;
  return {
    update(dt) {
      t += dt;
      if (t < R.conjure) return false;
      runes.stop();
      const seq = start();
      if (seq) f.seq = seq; // o loop do Fighter mantém a sequência nova
      return true;
    },
    cancel() {
      runes.stop();
      f.notify('RITUAL INTERROMPIDO', true);
    },
  };
}

// Zona de névoa da Kaiser (usada pela Baforada e pelo especial Cinerária)
export function createMistZone(world, owner, o) {
  const zone = world.addZone({
    owner, center: o.center, radius: o.radius, slow: o.slow, enemyRegen: o.enemyRegen,
    projectileSlow: o.projectileSlow, eatsProjectiles: o.eatsProjectiles,
  });
  const smoke = world.fx.emitter({
    rate: 22 * (o.density ?? 1) * (o.radius / 3),
    follow: () => {
      const c = o.center();
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * o.radius;
      return new THREE.Vector3(c.x + Math.sin(a) * r, 0.3 + Math.random() * 1.2, c.z + Math.cos(a) * r);
    },
    particle: { color: o.color, kind: 'smoke', speed: 0.3, up: 0.2, spread: 0.3, life: 2.2, size: 2.4, grow: 0.9, drag: 0.5 },
  });
  const ring = world.fx.emitter({
    rate: 14,
    follow: () => {
      const c = o.center();
      const a = Math.random() * Math.PI * 2;
      return new THREE.Vector3(c.x + Math.sin(a) * o.radius, 0.1, c.z + Math.cos(a) * o.radius);
    },
    particle: { color: o.color, speed: 0.3, up: 0.6, spread: 0.1, life: 0.9, size: 0.25 },
  });
  // poça no chão (Poça de Lodo do Dante): mancha preta e brilhante de contorno irregular, com bolhas estourando
  let bubbles = null;
  if (o.pool) {
    const c0 = o.center();
    const mesh = new THREE.Mesh(splatGeo(c0.x, c0.z), new THREE.MeshStandardMaterial({ color: o.pool.color ?? 0x07060a, roughness: 0.06, metalness: 0.45, emissive: o.pool.glow ?? 0x08201c, emissiveIntensity: 0.6, transparent: true, opacity: 0, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(c0.x, 0.04, c0.z);
    mesh.renderOrder = 1;
    world.scene.add(mesh);
    let t = 0;
    const life = o.duration || 6;
    world.addTicker({
      update(dt) {
        t += dt;
        const k = t / life;
        mesh.scale.setScalar(o.radius * Math.min(1, 0.4 + t / 0.3));
        mesh.material.opacity = 0.92 * Math.min(1, t / 0.15) * (k > 0.85 ? (1 - k) / 0.15 : 1);
        return t >= life;
      },
      dispose() { world.scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); },
    });
    bubbles = world.fx.emitter({
      rate: 10 * (o.radius / 3),
      follow: () => {
        const c = o.center();
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * o.radius * 0.85;
        return new THREE.Vector3(c.x + Math.sin(a) * r, 0.08, c.z + Math.cos(a) * r);
      },
      particle: { color: Math.random() < 0.2 ? 0x58d0b8 : 0x16131c, speed: 0.1, up: 0.5, spread: 0.05, life: 0.5, size: 0.14 },
    });
  }
  const end = () => {
    zone.alive = false;
    smoke.stop();
    ring.stop();
    if (bubbles) bubbles.stop();
  };
  if (o.duration) world.after(o.duration, end);
  zone.end = end;
  return zone;
}

// ------------------------------------------------------------------ JAE (X)
// CEGO (Punhal X, Zona das Sombras): por um instante o alvo não consegue se defender nem se virar (fica desprevenido —
// o bônus de assassina da Jae vale). Precognição evita o "desprevenido", não a cegueira.
// um bicho/cópia ofuscado: fica parado (o World pula o update dele) e solta faíscas de atordoamento
export function stunNpc(world, n, time) {
  if (!n || !n.alive) return;
  n.stunT = Math.max(n.stunT || 0, time);
  const at = new THREE.Vector3(n.pos.x, (n.pos.y || 0) + 1.6, n.pos.z);
  world.fx.flash(at, { color: 0xffffff, size: 1.8, life: 0.22 });
  world.fx.burst(at, { count: 10, color: 0xfff2b0, speed: 2, life: 0.5, size: 0.08 });
}

export function blindFighter(world, victim, time) {
  if (!victim || victim.state === 'ko' || time <= 0) return;
  const cur = victim.findBuff('blind');
  if (cur) cur.time = Math.max(cur.time, time);
  else {
    // a névoa escura em volta da cabeça enquanto dura: no P1 vs P2 os dois jogadores enxergam quem está cego
    const smoke = world.fx.emitter({ rate: 40, follow: () => (victim.headPos ? victim.headPos() : victim.chestPos().add(new THREE.Vector3(0, 0.45, 0))), particle: { color: 0x0a0608, kind: 'smoke', speed: 0.3, spread: 0.22, life: 0.55, size: 0.48 } });
    victim.addBuff({ type: 'blind', name: 'CEGO', time, duration: time, noBlock: true, onEnd() { smoke.stop(); } });
  }
  if (victim.state === 'block') victim.setState('idle'); // a guarda cai
  if (!hasPassive(victim, 'precognition')) victim.surprised = Math.max(victim.surprised || 0, time);
  victim.notify('CEGO!', true);
  world.fx.burst(victim.headPos ? victim.headPos() : victim.chestPos(), { count: 10, color: 0x0a0608, kind: 'smoke', speed: 1.2, life: 0.5, size: 0.5 });
}

// SURDO (Zona das Sombras do X): não ouve mais a Jae chegando — perde o rastro dela (não se vira sozinho para ela;
// a CPU fica perdida) e os golpes dela entram como assassinato
export function deafFighter(world, victim, time) {
  if (!victim || victim.state === 'ko' || time <= 0) return;
  const cur = victim.findBuff('deaf');
  if (cur) cur.time = Math.max(cur.time, time);
  else {
    // chiado cinza em volta da cabeça (sem som não dá para mostrar a surdez — o efeito precisa aparecer)
    const head = () => (victim.headPos ? victim.headPos() : victim.chestPos().add(new THREE.Vector3(0, 0.45, 0)));
    let ang = 0;
    const hiss = world.fx.emitter({ rate: 20, follow: () => { ang += 0.9; const c = head(); return c.add(new THREE.Vector3(Math.sin(ang) * 0.32, 0, Math.cos(ang) * 0.32)); }, particle: { color: 0x9a96a4, speed: 0.15, spread: 0.05, life: 0.3, size: 0.07 } });
    victim.addBuff({ type: 'deaf', name: 'SURDO', time, duration: time, onEnd() { hiss.stop(); } });
  }
  victim.notify('SURDO!', true);
}

// FURTIVIDADE (todas as habilidades que deixam invisível: Shhh... da Jae, Furtividade da Carina, Oblívio, Sombra da
// Ordo, a Zona das Sombras da Jae X). Pedido do dono (2026-11-20): "ao usar, o seu personagem desvia dos proximos 2
// ataques ou um especial, caso alguém queria usar um especial em você invisivel, você irá desviar, ou ele bate duas
// vezes e usa o especial depois".
//  - quase invisível, mais rápido, o adversário perde o rastro (a mira e os teleguiados não acham, Fighter.untrackable);
//  - CARGAS: os 2 próximos ataques que o acertariam passam direto (damage.js veilEvade) — um ataque de vários golpes
//    conta uma vez; um ESPECIAL mirado nele também erra, mas gasta a furtividade inteira;
//  - acabaram as cargas (ou o tempo), ele reaparece. Atacar NÃO revela: o primeiro ataque sai do escuro e pega o alvo
//    DESPREVENIDO (bônus de assassina). Dano que passa direto (veneno, queimadura) ainda revela.
export function veilFighter(world, f, a) {
  const time = a.duration ?? 6;
  const dodges = a.dodges ?? 2;
  const cur = f.findBuff('veil');
  if (cur) { cur.time = Math.max(cur.time, time); cur.dodges = Math.max(cur.dodges || 0, dodges); return; }
  // stealth: a transparência depende de QUEM está vendo (Fighter.stealthOpacity) — quem controla a Jae a vê como
  // silhueta com um anel no chão; o adversário (CPU ou outra tela no online) quase não a vê
  const buff = { type: 'veil', name: 'FURTIVO', time, duration: time, dodges, opacity: a.opacity ?? 0.12, stealth: true, speedMult: a.speedMult ?? 1.15, noLock: true };
  f.addBuff(buff);
  world.fx.shadowDisc(f.pos, { radius: 1.1, life: 0.6 });
  world.fx.burst(f.chestPos(), { count: 22, color: 0x0a0608, kind: 'smoke', speed: 1.6, up: 0.8, life: 0.7, size: 0.7, grow: 1 });
  f.notify(`FURTIVO: DESVIA ${dodges} GOLPES`, false);
  const ACT = ['attack', 'ability', 'ranged', 'grab', 'specialStart', 'special'];
  let busy = ACT.includes(f.state); // a própria habilidade que o escondeu não conta
  let struck = false;
  let hp = f.health;
  world.addTicker({
    update() {
      if (buff.time <= 0 || !f.buffs.includes(buff)) {
        if (f.state !== 'ko') world.fx.burst(f.chestPos(), { count: 16, color: 0x0a0608, kind: 'smoke', speed: 2.2, life: 0.5, size: 0.6 });
        return true;
      }
      if (f.state === 'ko' || f.health < hp - 0.01) { buff.time = 0; return false; }
      hp = f.health;
      const now = ACT.includes(f.state);
      if (now && !busy && !struck) {
        struck = true;
        const opp = f.opponent;
        if (opp && opp.state !== 'ko' && !hasPassive(opp, 'precognition')) opp.surprised = Math.max(opp.surprised || 0, a.surprise ?? 0.5);
      }
      busy = now;
      return false;
    },
  });
}

// marca do X no chão (Zona dos Sussurros / Zona das Sombras): dois riscos de pincel cruzados
const _markTex = {};
function groundMarkTexture(color, style = 'x') {
  const key = `${color}:${style}`;
  if (_markTex[key]) return _markTex[key];
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const col = new THREE.Color(color);
  const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = `rgba(${rgb},0.78)`;
  g.fillStyle = `rgba(${rgb},0.5)`;
  if (style === 'x') {
    // Marca do X: riscos largos e irregulares, exclusiva da Jae.
    for (const [x0, y0, x1, y1] of [[40, 50, 216, 210], [216, 46, 44, 214]]) {
      for (let k = 0; k < 6; k++) {
        g.strokeStyle = `rgba(${rgb},${0.25 + k * 0.12})`;
        g.lineWidth = 26 - k * 4;
        g.beginPath();
        g.moveTo(x0 + (localRandom() - 0.5) * 6, y0 + (localRandom() - 0.5) * 6);
        g.quadraticCurveTo(128 + (localRandom() - 0.5) * 18, 128 + (localRandom() - 0.5) * 18, x1, y1);
        g.stroke();
      }
    }
  } else if (style === 'fear') {
    // Forma simplificada da Marca do Medo, baseada no símbolo local de public/sobre/elementos/medo.webp.
    g.lineWidth = 12;
    g.beginPath(); g.moveTo(105, 26); g.quadraticCurveTo(82, 104, 103, 222); g.stroke();
    g.beginPath(); g.moveTo(103, 28); g.bezierCurveTo(210, 8, 205, 72, 139, 83); g.stroke();
    g.beginPath(); g.moveTo(100, 130); g.quadraticCurveTo(163, 126, 174, 174); g.stroke();
    g.beginPath(); g.moveTo(174, 174); g.quadraticCurveTo(104, 173, 89, 226); g.stroke();
    g.lineWidth = 8;
    g.beginPath(); g.arc(139, 83, 12, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(174, 174, 11, 0, Math.PI * 2); g.stroke();
  } else if (style === 'knowledgeFear') {
    // Olho/espiral (Conhecimento) atravessado pelo gancho curvo do Medo: silhueta distinta do X e da Marca do Medo.
    g.lineWidth = 8;
    g.beginPath(); g.moveTo(32, 128); g.quadraticCurveTo(128, 44, 224, 128); g.quadraticCurveTo(128, 212, 32, 128); g.stroke();
    g.beginPath(); g.arc(128, 128, 26, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(128, 128, 9, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(125, 28); g.bezierCurveTo(218, 10, 215, 76, 157, 83); g.quadraticCurveTo(202, 106, 198, 154); g.stroke();
    g.beginPath(); g.arc(157, 83, 9, 0, Math.PI * 2); g.stroke();
  } else if (style === 'shadow') {
    // Armadilha da Jae: quase apagada, feita de arcos interrompidos e um núcleo em estrela (não um X).
    g.lineWidth = 5;
    for (let i = 0; i < 8; i++) {
      const start = i * Math.PI / 4 + 0.12;
      g.beginPath(); g.arc(128, 128, 88 + (i % 2) * 12, start, start + 0.48); g.stroke();
    }
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 12 : 32;
      const a = -Math.PI / 2 + i * Math.PI / 4;
      const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
      if (!i) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath(); g.stroke();
    g.beginPath(); g.arc(128, 128, 5, 0, Math.PI * 2); g.fill();
  }
  // borda do círculo da zona
  g.strokeStyle = `rgba(${rgb},0.35)`;
  g.lineWidth = 4;
  g.beginPath(); g.arc(128, 128, 122, 0, Math.PI * 2); g.stroke();
  _markTex[key] = new THREE.CanvasTexture(c);
  return _markTex[key];
}

export function groundMark(world, pos, radius, color, opacity, style = 'x') {
  const mat = new THREE.MeshBasicMaterial({ map: groundMarkTexture(color, style), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(pos.x, 0.04, pos.z);
  m.renderOrder = 2;
  world.scene.add(m);
  return { mesh: m, mat, dispose() { world.scene.remove(m); m.geometry.dispose(); mat.dispose(); } };
}

Object.assign(ABILITY_TYPES, {
  // ZONA DOS SUSSURROS: marca um X no chão onde ela está; dentro da área ela bate mais forte e anda mais rápido
  whisperZone: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('sniper_kneel', { restart: true, duration: 0.5 });
      world.audio.play('ritual', { volume: 0.7 });
      tl.add(0.3, () => {
        if (f.whisperZone) f.whisperZone.remove();
        const pos = new THREE.Vector3(f.pos.x, 0, f.pos.z);
        const mark = groundMark(world, pos, a.radius, a.color, 0);
        world.fx.burst(new THREE.Vector3(pos.x, 0.3, pos.z), { count: 30, color: a.color, speed: 4, up: 0.6, life: 0.6, size: 0.25 });
        let t = 0;
        let done = false;
        const self = {
          update(dt) {
            t += dt;
            if (done || t > a.duration || f.state === 'ko') { done = true; return true; }
            mark.mat.opacity = Math.min(0.85, t * 4) * (t > a.duration - 0.8 ? (a.duration - t) / 0.8 : 1);
            mark.mesh.rotation.z += dt * 0.15;
            const inside = Math.hypot(f.pos.x - pos.x, f.pos.z - pos.z) <= a.radius;
            const buff = f.findBuff('whisperZone');
            if (inside && !buff) f.addBuff({ type: 'whisperZone', name: 'ZONA DOS SUSSURROS', time: 0.3, duration: 0.3, mult: a.mult, affects: ['melee', 'ranged', 'ability'], speedMult: a.speedMult });
            else if (inside && buff) buff.time = 0.3;
            return false;
          },
          dispose() { mark.dispose(); if (f.whisperZone === self) f.whisperZone = null; },
          remove() { done = true; },
        };
        f.whisperZone = self;
        world.addTicker(self);
      });
      tl.end(0.5);
      return seqFrom(tl);
    },
  },

  // "SHHH...": leva o dedo aos lábios, sussurra e some nas sombras (veilFighter)
  shadowVeil: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('shh', { restart: true, duration: 0.45 });
      world.audio.play('shhh', { volume: 0.9 });
      tl.add(0.22, () => veilFighter(world, f, a));
      tl.end(0.4);
      return seqFrom(tl);
    },
  },

  // ZONA DAS SOMBRAS: armadilha de Conhecimento quase invisível no chão; quem pisa toma dano e fica CEGO
  shadowTrap: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('sniper_kneel', { restart: true, duration: 0.5 });
      // a.blood (Jaser — a Marca do Medo, riscada com o PRÓPRIO SANGUE como na cena dele criança): gotas caindo da mão
      // enquanto ajoelha e desenha
      if (a.blood) {
        for (const at of [0.08, 0.17, 0.26]) {
          tl.add(at, () => {
            const F0 = forwardFromYaw(f.yaw);
            world.fx.burst(new THREE.Vector3(f.pos.x + F0.x * 0.9, 0.35, f.pos.z + F0.z * 0.9), { count: 8, color: 0x8a0c14, speed: 1.2, life: 0.5, size: 0.07, up: -0.6 });
          });
        }
        if (a.selfCost) f.health = Math.max(1, f.health - a.selfCost);
      }
      tl.add(0.3, () => {
        if (f.shadowTrap) f.shadowTrap.remove();
        const F = forwardFromYaw(f.yaw);
        // a.atTarget (Joui com a Shi no Kage): o Símbolo é riscado DEBAIXO do adversário (até a.atTarget m) — o aviso
        // aparece e arma em 0,6 s (dá para sair de cima)
        const opp0 = f.opponent;
        const far = a.atTarget && opp0 && opp0.state !== 'ko' && distXZ(f.pos, opp0.pos) <= a.atTarget;
        const pos = far ? new THREE.Vector3(opp0.pos.x, 0, opp0.pos.z) : new THREE.Vector3(f.pos.x + F.x * 1.6, 0, f.pos.z + F.z * 1.6);
        const markStyle = a.markStyle || (a.blood ? 'fear' : a.stun ? 'knowledgeFear' : 'shadow');
        const mark = groundMark(world, pos, a.radius, a.color, 0.5, markStyle);
        world.audio.play('grenadePin', { volume: 0.5 });
        let t = 0;
        let sprung = false;
        let done = false;
        const self = {
          update(dt) {
            t += dt;
            if (done) return true;
            if (sprung) { mark.mat.opacity = Math.max(0, mark.mat.opacity - dt * 2); return (done = t > 0.6); }
            // depois de armada fica quase invisível (só um brilho fraco pulsando)
            mark.mat.opacity = t < 0.6 ? 0.5 : 0.08 + Math.sin(t * 3) * 0.04;
            if (t > a.life) return (done = true);
            const opp = f.opponent;
            if (t < 0.6 || !opp || opp.state === 'ko' || !opp.onGround || opp.isInvulnerable()) return false;
            if (Math.hypot(opp.pos.x - pos.x, opp.pos.z - pos.z) > a.radius) return false;
            sprung = true;
            t = 0;
            mark.mat.opacity = 1;
            world.audio.play('explosion', { volume: 0.5, pitch: 1.3 });
            world.fx.play('FX_ENERGY', new THREE.Vector3(pos.x, 0.6, pos.z), { color: a.color, scale: 2.2 });
            world.fx.burst(new THREE.Vector3(pos.x, 0.4, pos.z), { count: 22, color: 0x0a0608, kind: 'smoke', speed: 3, up: 1.6, life: 0.9, size: 0.9, grow: 1 });
            const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, knockback: 0.5, hitstun: 0.4, sound: 'bladeHit', color: a.color, pos: new THREE.Vector3(pos.x, 0.5, pos.z), unblockable: true });
            if (typeof res === 'number' && opp.state !== 'ko') {
              if (a.blind) blindFighter(world, opp, a.blind);
              if (a.deaf) deafFighter(world, opp, a.deaf); // X: cego e SURDO
              // a.stun (Joui — Pavor Anormal): o Símbolo de Conhecimento e Medo paralisa quem pisa nele
              if (a.stun) { opp.stun(a.stun, 'stagger'); opp.notify(a.label || 'PARALISADO', true); }
            }
            return false;
          },
          dispose() { mark.dispose(); if (f.shadowTrap === self) f.shadowTrap = null; },
          remove() { done = true; },
        };
        f.shadowTrap = self;
        world.addTicker(self);
        if (a.veil) veilFighter(world, f, a.veil);
      });
      tl.end(0.5);
      return seqFrom(tl);
    },
  },
});

// ------------------------------------------------------------------ DALMO / COLOSSO
// AGARRÃO DE ARENA (Dalmo) / ESMAGAR O CRÂNIO (Colosso): avança, agarra o adversário PELA CABEÇA com as duas mãos
// (a luta com o Mosto), acerta cabeçadas/socos segurando e termina batendo o corpo no chão. a.blows = golpes segurando;
// a.final = 'slam' (crava no chão) ou 'throw' (arremessa). Não dá para defender (é agarrão), mas a esquiva escapa.
export const DALMO_TYPES = {
  arenaGrab: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('grab', { restart: true, duration: a.windup + 0.15 });
      world.audio.play('swing', { volume: 0.7, pitch: 0.7 });
      let caught = false;
      const F = () => forwardFromYaw(f.yaw);
      tl.each((t) => {
        if (t < a.windup && opp && distXZ(f.pos, opp.pos) > a.range * 0.7) {
          const d = F();
          f.vel.x = d.x * a.lunge;
          f.vel.z = d.z * a.lunge;
        } else { f.vel.x = 0; f.vel.z = 0; }
        // segurando: o adversário fica preso na frente, na altura das mãos
        if (caught && opp.state !== 'ko' && t < a.windup + a.hold) {
          const d = F();
          opp.pos.set(f.pos.x + d.x * 1.05, f.pos.y + 0.25, f.pos.z + d.z * 1.05);
          opp.vel.set(0, 0, 0);
          opp.yaw = yawTo(opp.pos, f.pos);
        }
      });
      tl.add(a.windup, () => {
        if (!opp || opp.state === 'ko' || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > a.range || opp.state === 'dodge') { f.notify('ERROU', true); return; }
        caught = true;
        opp.stun(a.hold + 0.3, 'hit');
        opp.notify(a.label || 'AGARRADO!', true);
        f.anim.play('head_hold', { restart: true, duration: 0.25 });
        world.audio.play('heavyPunch', { volume: 0.6, pitch: 0.6 });
      });
      const blows = a.blows || 2;
      for (let i = 0; i < blows; i++) {
        const at = a.windup + 0.25 + (i * (a.hold - 0.35)) / blows;
        const anim = (a.blowAnims || ['headbutt', 'hook_r'])[i % (a.blowAnims || ['headbutt', 'hook_r']).length];
        tl.add(at, () => { if (caught && opp.state !== 'ko') f.anim.play(anim, { restart: true, duration: 0.32 }); });
        tl.add(at + 0.14, () => {
          if (!caught || opp.state === 'ko') return;
          applyHit(world, f, opp, { damage: a.blowDamage, kind: 'ability', element: a.element, reaction: false, ignoreInvuln: true, unblockable: true, sound: a.hitSound || 'heavyPunch', color: a.color, scale: 1.4, hitstop: 0.08 });
          world.fx.play('FX_HIT_HEAVY', opp.chestPos().add(new THREE.Vector3(0, 0.3, 0)), { color: 0xf0e0c0, scale: 1.2 });
          if (a.pressure) world.fx.distort(opp.chestPos(), { color: a.color, radius: 1.6, life: 0.3 });
          world.cameraRig.shake(0.25, 0.15);
        });
      }
      const endAt = a.windup + a.hold;
      tl.add(endAt, () => {
        if (!caught || opp.state === 'ko') return;
        f.anim.play(a.final === 'throw' ? 'throw_grab' : 'hammer_ground', { restart: true, duration: 0.45 });
      });
      tl.add(endAt + 0.16, () => {
        if (!caught || opp.state === 'ko') return;
        const d = F();
        opp.pos.set(f.pos.x + d.x * 1.3, f.pos.y, f.pos.z + d.z * 1.3);
        applyHit(world, f, opp, {
          damage: a.finalDamage, kind: 'ability', element: a.element, ignoreInvuln: true, unblockable: true, knockback: a.final === 'throw' ? 7 : 1.5, hitstun: 0.8,
          launch: a.final === 'throw', lowLaunch: a.final === 'throw', spike: a.final !== 'throw', sound: a.hitSound || 'heavyPunch', color: a.color, scale: 2, hitstop: 0.14, dir: d,
        });
        world.fx.play('FX_GROUND_SMASH', opp.pos.clone().setY(0), { scale: 1.3 });
        world.cameraRig.shake(0.55, 0.3);
        if (a.pressure) {
          world.fx.ring(new THREE.Vector3(opp.pos.x, 0.06, opp.pos.z), { color: a.color, radius: 3.5, life: 0.5 });
          world.audio.play('shockwave', { volume: 0.8, pitch: 0.7 });
        }
      });
      tl.end(endAt + 0.6);
      return seqFrom(tl, { cancel: () => { f.anim.speed = 1; } });
    },
  },

  // PISÃO DO COLOSSO: ergue o joelho e crava a bota de cobre no chão — onda de choque em volta (derruba quem estiver
  // perto; quem está no ar não é atingido). Com super-armadura durante a subida do pé.
  stompQuake: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'stomp', { restart: true, duration: a.duration ?? 0.75 });
      world.audio.play('carga', { volume: 0.6, pitch: 0.6 });
      const now = world.time;
      f.superArmor = { from: now, to: now + a.impact, max: a.armorMax ?? 60, hits: 2 };
      tl.add(a.impact, () => {
        const c = new THREE.Vector3(f.pos.x, 0.05, f.pos.z);
        world.fx.play('FX_GROUND_SMASH', c, { scale: 1.8 });
        for (let i = 0; i < 3; i++) world.after(i * 0.08, () => world.fx.ring(c, { color: a.color, radius: a.radius * (0.5 + i * 0.3), life: 0.45 }));
        world.fx.distort(new THREE.Vector3(f.pos.x, 0.8, f.pos.z), { color: a.color, radius: a.radius, life: 0.4 });
        world.cameraRig.shake(0.8, 0.4);
        // a bota de cobre cravando no chão: pancada seca e grave, não explosão
        world.audio.play('heavyPunch', { volume: 1.2, pitch: 0.55 });
        world.audio.play('impact', { volume: 0.9, pitch: 0.7 });
        if (!opp || opp.state === 'ko' || opp.isInvulnerable()) return;
        const d = distXZ(f.pos, opp.pos) - opp.radius;
        if (d <= a.radius && opp.pos.y < 0.6) {
          applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, knockback: 4, hitstun: 0.8, launch: true, lowLaunch: true, guardCrush: true, sound: a.hitSound || 'heavyPunch', color: a.color, scale: 1.8, dir: new THREE.Vector3().subVectors(opp.pos, f.pos).setY(0).normalize() });
        }
      });
      tl.end(a.duration ?? 0.75);
      return seqFrom(tl);
    },
  },

  // "PODE VIR!" (o □ do Dalmo / Colosso — ele não arremessa nada): se planta de braços abertos e chama. Na janela
  // (a.window), um golpe físico ou habilidade do adversário vindo da frente é SEGURADO (damage.js → Fighter.arenaRiposte):
  // ele agarra quem bateu e devolve (a.riposte, um arenaGrab). Ninguém bateu: fica aberto na recuperação.
  arenaCounterStance: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      const [w0, w1] = a.window;
      const st = (f.counterStance = { active: false, reach: a.reach, def: a });
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.stanceAnim || 'arena_wall', { restart: true, duration: w1 + a.recovery });
      world.audio.play('carga', { volume: 0.5, pitch: 0.55 });
      tl.each((t) => {
        f.vel.x = 0;
        f.vel.z = 0;
        st.active = f.counterStance === st && t >= w0 && t <= w1;
        if (opp && t < w1) f.yaw = turnTowards(f.yaw, yawTo(f.pos, opp.pos), 0.12);
        if (st.active && Math.random() < 0.35) world.fx.burst(f.chestPos(), { count: 2, color: a.color, speed: 1.2, life: 0.3, size: 0.14 });
      });
      tl.add(w0, () => {
        if (f.counterStance !== st) return;
        f.notify(a.taunt || a.label || 'PODE VIR!', true);
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: 1.6, life: 0.4 });
      });
      tl.add(w1, () => { st.active = false; });
      tl.end(w1 + a.recovery);
      const clear = () => { if (f.counterStance === st) f.counterStance = null; };
      return { update: (dt) => { const done = tl.update(dt); if (done) clear(); return done; }, cancel: clear };
    },
  },
};
Object.assign(ABILITY_TYPES, DALMO_TYPES);
Object.assign(ABILITY_TYPES, AMIGO_TYPES);
Object.assign(ABILITY_TYPES, MIA_TYPES);
Object.assign(ABILITY_TYPES, CANON_TYPES); // Quibungo, Estrangeiro e Jaser: os poderes da wiki que faltavam
Object.assign(ABILITY_TYPES, VERISSIMO_TYPES);
Object.assign(ABILITY_TYPES, BORIS_TYPES); // o Boris: Ataque Volátil carregado, Salto do Trapezista e o Elmo Sangrento (combat/borisPowers.js)
linkBoris(ABILITY_TYPES);
Object.assign(ABILITY_TYPES, ERIN_TYPES); // a Erin: Cinto de Granadas, Granada Cozida e o Amuleto Elétrico (combat/erinPowers.js)
linkErin(ABILITY_TYPES);
Object.assign(ABILITY_TYPES, CINCO_TYPES); // Os Cinco: Paramédico, mina e Scanner do Chico, Supressão (combat/cincoPowers.js)
linkCinco(ABILITY_TYPES);
Object.assign(ABILITY_TYPES, SACRIFICE_TYPES); // os Sacrifícios do Hexatombe: o Globo da Morte do Caíto e a Dama da Culpa do Damir (combat/sacrificePowers.js)
Object.assign(ABILITY_TYPES, KEMI_TYPES); // a Kemi: tambor do .38 e o ponto fraco da Perita (combat/kemiPowers.js)
linkKemi(ABILITY_TYPES);
Object.assign(ABILITY_TYPES, BALU_TYPES); // o Balu: a Fala Imponente vira zona (combat/baluPowers.js)
Object.assign(ABILITY_TYPES, CELESTINE_TYPES); // a Celestine: o Código troca os botões (combat/celestinePowers.js)
Object.assign(ABILITY_TYPES, JOUI_TYPES); // o Joui: o iai do Tomado pelo Ódio (combat/jouiPowers.js)
Object.assign(ABILITY_TYPES, SANTO_BERCO_TYPES); // Thiago, Minerador, Porteiro e Succ (combat/santoBercoPowers.js)
Object.assign(ABILITY_TYPES, FLORESTA_TYPES, { marteloFloresta: marteloFloresta(ABILITY_TYPES) }); // a Mariana e o trio da Floresta (combat/florestaPowers.js)
Object.assign(ABILITY_TYPES, TRANSTORNADOS_TYPES); // o Giovanni: Passarinho na Gaiola
Object.assign(ABILITY_TYPES, COURACAS_TYPES); // a Escarlata: o fio, a ordem, a saia e os espinhos (combat/couracasPowers.js)
Object.assign(ABILITY_TYPES, NANDO_TYPES); // o Nando: o desafio, o estigma que passa, a aposta e as notas
Object.assign(ABILITY_TYPES, AARON_TYPES); // o Aaron: o tiro no braço, o gancho, o cabo e a fumaça (combat/aaronPowers.js)
linkAaron(createMistZone);
Object.assign(ABILITY_TYPES, ESPIAS_TYPES); // as três Espiãs e a Clarissa de Calamidade (combat/espiasPowers.js)
linkEspias(blindFighter);
Object.assign(ABILITY_TYPES, MIGUEL_TYPES); // o Miguel: a Boa Conversa (combat/miguelPowers.js)
Object.assign(ABILITY_TYPES, CARENTE_TYPES); // o Carente: ferrão, rasteira, braços, forma infantil e o abraço (combat/carentePowers.js)
Object.assign(ABILITY_TYPES, LABIRINTO_TYPES); // o Labirinto: os golpes da Antena (combat/labirintoAbilities.js)
linkLabirinto(ABILITY_TYPES);
Object.assign(ABILITY_TYPES, KENAN_TYPES); // o Kenan: cargas, detonador e Recuo Minado (combat/kenanPowers.js)
Object.assign(ABILITY_TYPES, CARNICAL_TYPES); // o Carniçal: o bote que gruda e morde (combat/carnicalPowers.js)
Object.assign(ABILITY_TYPES, CALISTO_TYPES); // o Calisto de Enigma do Medo: o ritual Explosão (combat/calistoPowers.js)
Object.assign(ABILITY_TYPES, AGHATA_TYPES); // a Aghata: a Leitura de Rituais copia o ritual do adversário (combat/aghataPowers.js)
linkAghata(ABILITY_TYPES, (a) => !!a && a.ritual !== false && !NOT_RITUAL.has(a.type) && a.type !== 'ritualCopy');
Object.assign(ABILITY_TYPES, DALMO_GLORY_TYPES); // o Dalmo: A Glória Era Viciante gasta a PLATEIA (combat/dalmoPowers.js)
Object.assign(ABILITY_TYPES, GAIUS_TYPES); // o Gaius: Anular (janela) e Formação (combat/gaiusPowers.js)
Object.assign(ABILITY_TYPES, ARNALDO_TYPES); // o Arnaldo: a postura Ator/Aniquilador e o Ensaio Geral (combat/arnaldoPowers.js)
Object.assign(ABILITY_TYPES, KAISER_TYPES); // o Kaiser: Sentir Através compartilha a visão (combat/kaiserPowers.js) // o Veríssimo: Ordens, Brecha na Guarda, Em Seu Caminho e Estrategista (combat/verissimoPowers.js) // a Mia: o Déjà Vu e o latido do Lupi (combat/miaPowers.js)

// ------------------------------------------------------------------ OS LUKIC E A ARTEMIS (Escriptas, 2026-11-12)
Object.assign(ABILITY_TYPES, {
  // BLACKOUT (Damir, cânone: o ritual de Conhecimento que apaga a mente do alvo — confuso, se defendendo, FRUSTRADO):
  // aponta a bengala, um clarão escuro fecha nos olhos do alvo (dá para esquivar no instante do clarão). Quem estava
  // atacando ou andando fica CONFUSO (os comandos invertidos); quem estava na defesa fica FRUSTRADO (perde sanidade e a
  // guarda cai). Adaptação do jogo (PROPOSTA): os dois estados e os números
  blackout: {
    start(f, a, world) {
      const mobCast = startMobConfusion(f, a, world, 'blackout');
      if (mobCast) return mobCast;
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: a.windup + a.recovery });
      if (a.showProp) f.rig.showProp(a.showProp, true);
      world.audio.play('fearGaze', { volume: 0.6, pitch: 0.6 });
      tl.add(a.windup * 0.4, () => opp && opp.state !== 'ko' && world.fx.ring(opp.chestPos(), { color: a.color, radius: 2.2, life: a.windup * 0.6, vertical: true, yaw: f.yaw }));
      tl.add(a.windup, () => {
        if (!opp || opp.state === 'ko' || opp.isInvulnerable() || distXZ(f.pos, opp.pos) > a.range) { f.notify('ERROU O BLACKOUT', true); return; }
        const head = opp.chestPos().add(new THREE.Vector3(0, 0.5, 0));
        world.fx.burst(head, { count: 22, color: 0x0a0a10, kind: 'smoke', speed: 1.6, life: 0.7, size: 0.32 });
        world.fx.flash(head, { color: a.color, size: 1.6, life: 0.15 });
        world.audio.play('ritual', { volume: 0.6, pitch: 0.7 });
        if (opp.state === 'block') {
          if (opp.drainEnergy) opp.drainEnergy(a.drain ?? 25);
          opp.stun(a.frustrate ?? 0.7, 'stagger');
          opp.notify('FRUSTRADO', true);
        } else {
          const old = opp.findBuff('blackout');
          if (old) old.time = a.duration;
          else opp.addBuff({ type: 'blackout', name: 'CONFUSO', time: a.duration, duration: a.duration, invertMove: true });
          opp.notify('CONFUSO', true);
        }
      });
      const hide = () => a.showProp && f.rig.showProp(a.showProp, false);
      tl.add(a.windup + a.recovery - 0.02, hide);
      tl.end(a.windup + a.recovery);
      return seqFrom(tl, { cancel: hide });
    },
  },

  // GAMBÁ! (Artemis, PROPOSTA; o saruê é cânone): ela aponta e o Gambá salta de onde estiver e morde forte — atordoa e
  // faz sangrar. Precisa do alvo perto; sem o companheiro (escondido no bolso) não sai
  gambaCall: {
    start(f, a, world) {
      const opp = f.opponent;
      const c = f.companion;
      if (!c || c.mode === 'bolso' || c.bite) { f.notify(a.busy || 'O GAMBÁ ESTÁ ESCONDIDO'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('point', { restart: true, duration: 0.45 });
      f.notify(a.shout || 'PEGA, GAMBÁ!', true);
      tl.add(0.15, () => {
        if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) return;
        // a.herd (o Din da Maedb, PROPOSTA): a mordida PASTOREIA — puxa o alvo até a frente dela
        c.leap(opp, { damage: a.damage, bleed: a.bleed, stun: a.stun, label: a.label || 'MORDIDA DO GAMBÁ', herd: a.herd, element: a.element });
        c.cd = Math.max(c.cd, 3);
      });
      tl.end(0.45);
      return seqFrom(tl);
    },
  },
});

// ------------------------------------------------------------------ SABARA (Vampiros, 2026-11-14)
Object.assign(ABILITY_TYPES, {
  // DANÇA DAS LÂMINAS (cânone: "gira para trás atirando várias adagas"): salta de costas — intocável no salto — e,
  // no ar, solta um leque de facas dos cintos na direção do alvo
  bladeDance: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      const F = forwardFromYaw(f.yaw);
      f.anim.play(a.anim || 'dual_spin', { restart: true, duration: a.duration });
      world.audio.play('swing', { volume: 0.7, pitch: 1.2 });
      f.invuln = Math.max(f.invuln || 0, a.iframes ?? 0.35);
      if (a.showProp) f.rig.showProp(a.showProp, true);
      tl.each((t) => {
        if (t < (a.backTime ?? 0.3)) {
          f.vel.x = -F.x * (a.back ?? 9);
          f.vel.z = -F.z * (a.back ?? 9);
        } else { f.vel.x = 0; f.vel.z = 0; }
        if (opp && opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
      });
      const n = a.count ?? 5;
      for (let i = 0; i < n; i++) {
        tl.add(a.throwAt + i * (a.interval ?? 0.05), () => {
          const origin = f.chestPos().add(new THREE.Vector3(0, 0.15, 0));
          const target = opp && opp.state !== 'ko' ? opp.chestPos() : origin.clone().add(forwardFromYaw(f.yaw).multiplyScalar(10));
          const dir = target.sub(origin).normalize();
          const ang = ((i - (n - 1) / 2) / Math.max(1, n - 1)) * (a.fan ?? 0.5);
          dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
          world.projectiles.spawn(f, { ...a.projectile, element: a.element }, origin, dir);
          world.audio.play(a.shotSound || 'knifeThrow', { volume: 0.6, pitch: 1 + i * 0.05 }); // a.shotSound: a Pirueta da Cindy atira
        });
      }
      const hide = () => a.showProp && f.rig.showProp(a.showProp, false);
      tl.add(a.duration - 0.02, hide);
      tl.end(a.duration);
      return seqFrom(tl, { cancel: hide });
    },
  },
});

// AS LUTAS E OS FINAIS DA CAVERNA CENTRAL (pve/caverna.js; docs/SANTO-BERCO-FASE.md D6, D11, D25 e D27).
// O FERREIRO implora pela vila (cânone) e luta com a ARMADURA que forjou, uma segunda vida por cima da dele: ela cede nas
// brechas (a espada presa na pedra, a investida que acaba num tentáculo). Na metade da vida implora de novo e o lodo costura
// a armadura de volta, com golpes novos (PROPOSTA).
// O DEUS DA MORTE se refaz de tudo: não cai na mão. Agarra e ENVELHECE quem não escapa (cânone: a Espiral Descendente), está
// em mais de um instante, manda nos mortos e para o tempo; na 1ª vez que chega ao piso, refaz o corpo inteiro e fica mais
// rápido. O lodo que o sustenta SE ESGOTA depois de alguns golpes, e sempre que ele para o tempo: é a fraqueza (dono,
// 2026-12-23). Aguentando ou batendo até o piso de novo, o KENAN enlouquece, corre para explodir com ele e FALHA: o Deus para
// até o fogo do pavio. Aí o portador do Símbolo pega a BOMBA: ou a acende em si mesmo, agarrado ao Deus, enquanto o parceiro
// foge do círculo; ou leva o DETONADOR até a boca da caverna, com o Deus andando atrás (nunca
// corre: para o tempo e já está perto). Agarrado: quem bate no crânio solta; se ninguém soltar, o portador fica no tempo
// parado e detona com ele (sacrifício). Se chegar à boca, a explosão pega só o Deus (saída) — e o portador, ligado ao
// Santo, morre junto com o Santo Berço. PROPOSTA: os números e as falas.
import { mudCoat } from '../combat/mudCoat.js';
import { storyName } from '../characters/storyName.js';
import * as THREE from 'three';
import { buildModel, isModelLoaded } from '../models/index.js';
import { Animator } from '../anim/Animator.js';
import { t, tPhrase } from '../i18n/index.js';
import { resolveBody } from '../combat/positioning.js';
import { MinasCutscene, orbitShot as orbit, warnK } from './minasFights.js';
import { bossRage, caveRage, enrage } from './minas.js';
import { at, CAVERNA, HEART, TENT } from './caverna.js';
import { alive, dist2, Escape, floorMark, freeMark, Golpes, inShape } from './cavernaGolpes.js';
import { ageVictim } from '../combat/specials/ageGrab.js';
import { Pickup } from './pickups.js';
import { buildNpcModel } from '../models/npcRig.js';
import { Rastejantes } from './lodoRasteja.js';

const tb = (text) => tPhrase('sb3.', text);
// A DIFICULDADE DESTES DOIS (dono, 2026-12-23, depois de jogar no Super Difícil: "tive que reviver duas vezes pra chegar no Deus
// da Morte e já morrer no começo"). Medido com o robô (src/dev/cavernaBot.js): 9 quedas no Ferreiro. Os golpes próprios já tiram
// uma fração grande da vida, então a dificuldade pesa menos neles do que nas criaturas das Minas. PROPOSTA: os números
export const cavernaRage = (d) => {
  const R = bossRage(caveRage(d)), soft = (v, k) => (v > 1 ? 1 + (v - 1) * k : v);
  return { ...R, pct: soft(R.pct, 0.4), every: R.every < 1 ? 1 - (1 - R.every) * 0.5 : R.every, windup: R.windup < 1 ? 1 - (1 - R.windup) * 0.6 : R.windup };
};
const calmWarn = (k) => (k < 1 ? 1 - (1 - k) * 0.7 : k); // os avisos também encurtam menos
const lz = (p) => p.z - CAVERNA.origin.z; // o z local (lido na hora: caverna.js e este arquivo se importam)

export const FERREIRO = {
  plea: 0.5, // implora de novo nesta fração da vida
  armor: 0.45, relodo: 0.3, // a ARMADURA e a que o lodo costura depois do pedido, em fração da vida
  closed: 0.55, open: 1.5,  // o quanto do golpe passa com ele fechado, e na brecha
  lodoTouch: 0.035,         // sanidade perdida por golpe corpo a corpo na armadura de lodo
  broken: 4.5,              // s atordoado quando ela rompe
  first: 3, every: 3.6,     // o 1º golpe próprio e o intervalo entre eles
  strike: { windup: 1.0, lock: 0.65, stuck: 1.7, len: 12, half: 1, dmg: 0.2, near: 11 },
  rush: { windup: 1.05, speed: 17, len: 30, half: 1.1, dmg: 0.22, crack: 0.35, crash: 3.4, wall: 1.5 },
  leap: { windup: 1.25, r: 3.1, dmg: 0.24, ring: 11, ringDmg: 0.1, recover: 1 },
  mud: { n: 2, windup: 0.95, r: 1.9, dmg: 0.1 },
  bath: { at: 0.8, every: 24, warn: 1.1, time: 3.2, heal: 0.09, break: 0.05, stun: 2.4, max: 3 }, // BANHO DE LODO: cura até `heal` da vida em `time` s; `break` (fração da vida) de dano nele solta o lodo
  pull: { time: 2.6, reach: 16, force: 2.7, r: 5, dmg: 0.32, recover: 2 },
  fury: { speed: 1.15, every: 0.75, fan: [-0.5, 0, 0.5] }, // depois do pedido: três talhos em leque
};
export const DEUS = {
  height: 3.7,
  floor: 0.35, time: 80,          // cada uma das duas formas: até este piso de vida, ou este tempo (s)
  open: 1.4,                      // o golpe nele durante a brecha
  // A FRAQUEZA: a cada `after` golpes próprios (e sempre depois do Tempo Parado) o lodo borbulha `warn` s e se esgota: ele cai de
  // joelhos com o peito aberto, não se refaz e leva `taken` vezes o dano
  weak: { after: 4, warn: 1.1, time: 4.6, taken: 2, ring: 7, ringDmg: 0.06 },
  bomb: { near: 6, hold: 1.1, fuse: 7, r: 10, wait: 10, left: 0.1 }, // a bomba no portador: o pavio só corre com o grupo fora do círculo (espera até `wait` s)
  dmgK: 0.88, // (o robô ainda caía 2 a 5 vezes no Super Difícil: os golpes dele tiram um pouco menos, em todas as dificuldades)
  first: 4, every: 3.2, fast: 0.72, // o 1º golpe próprio, o intervalo e o quanto encurta na 2ª forma
  hand: { mark: 1.1, windup: 0.72, r: 2.7, miss: 1.5, need: 4, time: 1.15, slips: { easy: 3, normal: 2, hard: 2, superhard: 2, annihilation: 1 }, breakDmg: 0.035, free: 2.6 },
  old: { mult: 0.7, speed: 0.78, dmg: 0.12, time: { easy: 16, normal: 24, hard: 28, superhard: 32, annihilation: 50 } },
  dust: { easy: 0.35, normal: 0.55, hard: 0.65, superhard: 0.75, annihilation: 0.85 }, // envelhecido DE NOVO: a vida que vai embora
  echo: { away: 4.2, windup: 0.85, gap: 0.55, len: 8.5, half: 1.15, dmg: 0.15 },
  hands: { n: 3, windup: 0.8, gap: 0.6, r: 1.6, dmg: 0.08, stun: 0.6, drain: 0.15, dead: 2 },
  chain: { windup: 1, len: 8.5, time: 1.25, dmg: 0.17 },
  flood: { windup: 1.2, fan: 0.42, len: 17, half: 1, dmg: 0.18 },
  still: { each: 5, windup: 4, r: 2.2, dmg: 0.25 },
  remake: { time: 2.6, hp: 0.9, speed: 1.2, heal: 0.35 },
  regen: { every: 8, amount: 0.07 },
  walk: 2.7, slow: 0.35, slowT: 0.8, // (fuga) o passo dele; apanhando, anda mais devagar
  skip: { first: 6, every: 8.5, chase: 5.5, windup: 1.1, leave: 5.5, ahead: 6, min: 8 }, // para o tempo e reaparece a `leave` m do portador
  grab: { r: 2.7, windup: 0.8, hold: 4.5, breakDmg: 0.045, cd: 5, need: 5,
    // FALHAR NÃO ACABA A FASE (dono, 2026-12-23: "caso falhem, o player sai deles e depois de um tempo acontece de novo uma
    // oportunidade para tentar de novo, nesse tempo o player tem que sobreviver"): dano, e o próximo bote só depois de `again` s
    fail: 0.22, again: 9, ring: 0.1, thiago: 3 }, // thiago: com o Símbolo com ele, na 3ª falha ELE decide ficar com a bomba
};
// as placas que caem juntas, da primeira para a última
const SETS = [['legL', 'legR'], ['armL', 'armR'], ['shL', 'shR'], ['hips', 'chest']];
// atrás de cada tentáculo, do lado de fora do coração
export const shelter = () => TENT.map(([x, z]) => { const L = Math.hypot(x - HEART.x, z - HEART.z); return [x + ((x - HEART.x) / L) * 2.7, z + ((z - HEART.z) / L) * 2.7]; });

// os planos de câmera daqui desviam também dos tentáculos do coração (da base até onde o arco passa da altura da câmera)
const orbitShot = (act, c, yaw, dist, h, lookH, avoid = []) => orbit(act, c, yaw, dist, h, lookH, [...avoid, ...TENT.flatMap(([x, z]) => [at(x, z), at(x * 0.78, z * 0.78 + HEART.z * 0.22)])]);

// ninguém na frente da câmera
const crowd = (act) => [...act.d.players, act.kenan, act.d.thiago].filter(Boolean).map((q) => q.pos);
// abre uma cena assim que a conversa da vez (subir de nível, outra fala) terminar
function cutscene(act, make) {
  if (act.d.disposed || act.d.phase === 'dead') return;
  if (act.d.dialogue) { act.w.after(0.25, () => cutscene(act, make)); return; }
  const B = act.fight?.guide, T = act.d.thiago; // o Thiago não fica na frente do chefe durante a cena
  if (B && T?.rig && dist2(B.pos, T.pos) < 3) {
    const L = act.d.player.pos, a = Math.atan2(L.x - B.pos.x, L.z - B.pos.z) - 1.9;
    T.pos.set(B.pos.x + Math.sin(a) * 3.2, 0, B.pos.z + Math.cos(a) * 3.2);
    resolveBody(act.A, T.pos, 0.35);
    T.yaw = Math.atan2(B.pos.x - T.pos.x, B.pos.z - T.pos.z);
    T.rig.root.position.copy(T.pos);
    T.rig.root.rotation.y = T.yaw;
  }
  act.d.dialogue = make();
  act.d.waveObjective();
}

// o corpo que se vê (o da criatura fica escondido): o modelo do elenco, animado aqui
function body(act, model, pos, yaw, height = 0, dress = null) {
  const G = { pos: pos.clone(), yaw, rig: null, anim: null, clip: '' };
  if (isModelLoaded(model)) {
    G.rig = buildModel(model);
    dress?.(G.rig); // (ainda de pé, em repouso)
    if (height) {
      const h = new THREE.Box3().setFromObject(G.rig.root).getSize(new THREE.Vector3()).y;
      G.scale = height / (h || height);
      G.rig.root.scale.multiplyScalar(G.scale);
    }
    G.anim = new Animator(G.rig, model === 'deus_morte' ? { idle: 'idle_hunch', walk: 'dm_walk', run: 'dm_walk' } : {});
    G.anim.play('idle', { blend: 0 });
    act.w.scene.add(G.rig.root);
    place(G);
  }
  return G;
}
function place(G) {
  if (!G.rig) return;
  G.rig.root.position.copy(G.pos);
  G.rig.root.rotation.y = G.yaw;
}

class BossFight {
  constructor(act) {
    this.act = act;
    this.d = act.d;
    this.w = act.w;
    this.k = calmWarn(warnK(this.d));
    this.boss = null;
    this.done = false;
    this.golpes = null;
    this.move = null; // o golpe próprio da vez (um gerador: cada `yield` é um quadro)
    this.open = 0;    // s de brecha
    this.lift = 0;
    this.dt = 0;
  }

  // ------------------------------------------------------------------ os golpes próprios
  begin(move) { this.boss.frozen = true; this.move = move; }
  runMove(dt) {
    this.dt = dt;
    if (!this.move.next().done) return;
    this.move = null;
    this.lift = 0;
    this.moveT = this.rest();
    if (this.boss) this.boss.frozen = false;
  }
  stopMove() {
    this.move = null;
    this.lift = 0;
    this.golpes?.clear();
    if (this.boss) this.boss.frozen = false;
  }
  * wait(t) { while (t > 0) { t -= this.dt; yield; } }
  look(p) { this.guide.yaw = this.boss.yaw = Math.atan2(p.x - this.boss.pos.x, p.z - this.boss.pos.z); }
  playOn(G, name) { if (G.anim && G.clip !== name) { G.clip = name; G.anim.play(name, { blend: 0.12, restart: true }); } }

  spawn(type, name, G) {
    const B = this.d.spawnFoe(type, G.pos.clone());
    enrage(B, cavernaRage(this.d));
    B.name = B.barName = tb(name);
    B.bossBar = true;
    B.barOwner = '';
    B.barStyle = 'blood';
    B.yaw = G.yaw;
    if (G.rig) B.model.root.traverse((o) => { if (o.isMesh || o.isSprite || o.isLight) o.visible = false; });
    if (B.pool) B.pool.visible = false;
    if (B.state === 'rise') B.setState('chase');
    this.boss = B;
    this.max = B.maxHp || B.hp || 1;
    return B;
  }

  play(name) { this.playOn(this.guide, name); }

  // todos olham para o chefe quando a cena abre; quem está colado dá uns passos para trás
  face(pos, away = 3) {
    for (const q of this.d.players) {
      if (!alive(q)) continue;
      const dx = q.pos.x - pos.x, dz = q.pos.z - pos.z, L = Math.hypot(dx, dz) || 1;
      if (L < away) { q.pos.x = pos.x + (dx / L) * away; q.pos.z = pos.z + (dz / L) * away; resolveBody(this.act.A, q.pos, 0.45); }
      q.yaw = Math.atan2(pos.x - q.pos.x, pos.z - q.pos.z);
      if (q.rig) { q.rig.root.position.copy(q.pos); q.rig.root.rotation.y = q.yaw; }
    }
  }

  lodo(pos, n = 20, y = 0.4) { this.w.fx.burst(new THREE.Vector3(pos.x, y, pos.z), { count: n, color: 0x08080a, kind: 'smoke', speed: 1.8, up: 0.9, life: 1.1, size: 0.6, grow: 1 }); }

  dispose() {
    this.done = true;
    this.stopMove();
    if (this.boss) { this.boss.onDestroyed = () => {}; this.boss.dispose?.(); this.boss = null; }
    if (this.guide?.rig) this.w.scene.remove(this.guide.rig.root);
    if (this.act.guide === this.guide) this.act.guide = null;
  }
}

// ================================================================================================== O FERREIRO
export class FerreiroFight extends BossFight {
  constructor(act) {
    super(act);
    const p = this.d.player.pos;
    // entra pelo corredor; se alguém está bem ali, aparece do outro lado do coração
    const pos = lz(p) > -42 ? at(0, -56) : at(0, -34);
    this.guide = act.guide = body(act, 'ferreiro', pos, Math.atan2(p.x - pos.x, p.z - pos.z), 0, (rig) => this.dress(rig));
    cutscene(act, () => {
      this.face(pos, 4);
      const G = this.guide, yaw = G.yaw;
      return new MinasCutscene(act, {
        anim: 'idle',
        lines: [
          { who: 'ferreiro', text: 'Parem. Eu estou pedindo. Tem quarenta famílias dormindo lá em cima.' },
          { who: 'kenan', text: 'Miguel. Olha só. Você não envelheceu um dia. Eu envelheci todos.' },
          { who: 'ferreiro', text: 'Se o Santo morrer, eles queimam junto. O padeiro. As crianças da Fazendeira. Todos.' },
          { who: 'player', text: 'E quantos ainda vão entrar naquelas celas para eles continuarem dormindo?' },
          { who: 'ferreiro', text: 'Quantos forem precisos. Me perdoem por isso.' },
        ],
        shots: [
          orbitShot(act, G.pos, yaw + 0.3, 2.6, 1.7, 1.6),
          act.kenan ? orbitShot(act, act.kenan.pos, act.kenan.yaw + 0.4, 2.4, 1.5, 1.35, [G.pos]) : orbitShot(act, G.pos, yaw - 0.5, 3, 1.4, 1.5),
          orbitShot(act, G.pos, yaw - 0.35, 2.2, 1.55, 1.6),
          orbitShot(act, this.d.player.pos, this.d.player.yaw + 0.5, 2.6, 1.5, 1.35, [G.pos]),
          orbitShot(act, G.pos, yaw + 0.8, 4.2, 0.9, 1.5),
        ],
        beats: { 4: () => { act.playGuide('charge'); this.w.audio.play('blade', { volume: 0.8 }); } },
        onEnd: () => this.start(),
      });
    });
  }

  // veste as placas (public/npcs/armadura_ferreiro.glb): cada junta presa no osso certo
  dress(rig) {
    const A = buildNpcModel('armadura_ferreiro', { outline: 0.008 });
    if (!A) return;
    const J = rig.joints, bones = { chest: rig.sockets.chest?.parent, shL: J.sL, shR: J.sR, armL: J.eL, armR: J.eR, legL: J.kL, legR: J.kR, hips: J.hips };
    rig.root.updateMatrixWorld(true);
    A.root.updateMatrixWorld(true);
    this.armor = {};
    for (const [k, bone] of Object.entries(bones)) {
      const o = A.joint(k);
      if (!o || !bone) continue;
      bone.attach(o);
      this.armor[k] = { o, bone, pos: o.position.clone(), rot: o.quaternion.clone(), scale: o.scale.clone(), off: null };
    }
  }

  start() {
    const B = this.spawn('ferreiroChefe', 'O FERREIRO', this.guide);
    const destroyed = B.onDestroyed;
    B.onDestroyed = () => { destroyed(); this.boss = null; if (!this.done) this.death(); };
    // A SOBREVIDA: a armadura é outra barra, cinza, por cima da vida (ui/HUD.js). Fechado ela segura parte do golpe; na
    // brecha (espada presa, batida no tentáculo) leva tudo e mais um pouco
    const hit = B.rawHit;
    B.armor = B.armorMax = Math.round(this.max * FERREIRO.armor);
    B.hitBy = (who, dmg, info) => {
      if (!B.alive || dmg <= 0) return;
      dmg *= B.weak(who, info);
      if (this.open > 0) dmg *= FERREIRO.open;
      if (B.armor <= 0) return hit(who, dmg, info);
      this.chip(this.open > 0 || info?.blast ? dmg : dmg * FERREIRO.closed); // a dinamite racha a armadura fechada
      if (this.lodoOn && info?.kind === 'melee' && who?.drainEnergy) who.drainEnergy(who.maxEnergy * FERREIRO.lodoTouch); // encostou no lodo
    };
    this.golpes = new Golpes(this.act, B.rage?.pct || 1);
    this.moveT = FERREIRO.first;
    this.act.callout('O FERREIRO', '#ff8a3a');
    this.act.hint('A armadura segura os golpes: bata quando a espada dele ficar presa, ou faça ele correr contra um tentáculo', 9);
    this.d.waveObjective();
  }

  // ------------------------------------------------------------------ a armadura
  chip(n) {
    const B = this.boss;
    B.armor = Math.max(0, B.armor - n);
    B.flash = 0.1;
    this.w.fx.burst(new THREE.Vector3(B.pos.x, 1.5, B.pos.z), { count: 8, color: this.lodoOn ? 0x15161c : 0xffc890, speed: 3.5, life: 0.25, size: 0.1 });
    this.w.audio.play('blockHit', { volume: 0.55, pitch: this.lodoOn ? 0.6 : 0.85 });
    this.plates();
    if (B.armor > 0) return;
    this.lodoOn = false;
    this.act.callout('ARMADURA ROMPIDA', '#c8ccd4');
    this.w.audio.play('metalPunch', { volume: 1, pitch: 0.7 });
    this.w.cameraRig?.shake?.(0.35, 0.4);
    this.stopMove();
    this.move = this.stagger(FERREIRO.broken);
  }
  // as placas caem aos pares conforme a barra desce: pernas, braços, ombros e, por fim, o peito
  plates() {
    const A = this.armor;
    if (!A) return;
    const left = Math.ceil((this.boss.armor / this.boss.armorMax) * SETS.length);
    SETS.forEach((set, i) => { if (SETS.length - i > left) for (const k of set) this.fling(A[k]); });
  }
  fling(P) {
    if (!P || P.off) return;
    P.off = { t: 0, vx: (Math.random() - 0.5) * 5, vz: (Math.random() - 0.5) * 5, vy: 3 + Math.random() * 2 };
    this.act.group.attach(P.o);
  }
  stepPlates(dt) {
    for (const P of Object.values(this.armor || {})) {
      const F = P.off;
      if (!F || !P.o.visible) continue;
      F.t += dt;
      F.vy -= 14 * dt;
      P.o.position.x += F.vx * dt;
      P.o.position.y += F.vy * dt;
      P.o.position.z += F.vz * dt;
      P.o.rotation.x += F.vz * dt * 0.8;
      if (F.t > 1.1) P.o.visible = false;
    }
  }
  // o lodo costura a armadura de volta, preta (PROPOSTA; o Santo segura quem luta por ele)
  relodo() {
    const B = this.boss;
    B.armor = B.armorMax = Math.round(this.max * FERREIRO.relodo);
    this.lodoOn = true;
    for (const P of Object.values(this.armor || {})) {
      P.bone.add(P.o);
      P.o.position.copy(P.pos); P.o.quaternion.copy(P.rot); P.o.scale.copy(P.scale);
      P.o.visible = true;
      P.off = null;
      P.o.traverse((o) => { if (o.isMesh && !o.userData.isOutline && o.material.color) { o.material = this.lodoMat ||= new THREE.MeshStandardMaterial({ color: 0x17191f, roughness: 0.4, metalness: 0.15 }); } });
    }
    this.lodo(B.pos, 30, 1.2);
  }

  guideFor(T) { return T === this.act.kenan ? (this.act.steer(T.pos, at(-20, -36)) || at(-20, -36)) : null; }
  target() { return null; }

  update(dt) {
    const G = this.guide, B = this.boss;
    if (G.anim) { G.anim.speed = 1; G.anim.update(dt); }
    this.stepPlates(dt);
    if (!B) return;
    if (!B.alive || B.state === 'die') { this.stopMove(); this.play('ko'); return; }
    this.clock = (this.clock || 0) + dt;
    this.open = Math.max(0, this.open - dt);
    if (!this.pleaded && B.hp <= this.max * FERREIRO.plea && !this.d.dialogue) { this.stopMove(); this.plea(); return; }
    this.golpes.update(dt);
    if (!B.alive || !this.boss) return;
    const moved = dist2(B.pos, G.pos) > 0.01;
    if (this.move) this.runMove(dt);
    else {
      G.yaw = B.yaw;
      this.play(B.state === 'attack' && B.atk ? (B.atk.name === 'pounce' ? 'dash_slash' : 'slash_h') : B.flash > 0 && B.armor <= 0 ? 'stagger' : moved ? 'walk' : 'idle');
      this.moveT -= dt;
      const n = this.act.nearestPlayer(B.pos);
      if (this.moveT <= 0 && B.state === 'chase' && n.p) this.choose(this.d.players.filter(alive)[Math.floor(Math.random() * this.d.players.filter(alive).length)] || n.p);
    }
    G.pos.set(B.pos.x, this.lift, B.pos.z);
    place(G);
  }

  // ferido e sem armadura, de tempos em tempos (e no máximo `max` vezes): o banho vem antes dos outros golpes
  wantsBath() {
    const X = FERREIRO.bath, B = this.boss;
    return B.armor <= 0 && B.hp < this.max * X.at && (this.baths || 0) < X.max && (this.clock || 0) >= (this.bathAt || 0);
  }

  choose(p) {
    if (this.wantsBath()) { this.last = 'banho'; this.begin(this.banho()); return; }
    const d = dist2(p.pos, this.boss.pos);
    const pool = [d < FERREIRO.strike.near && 'talho', d < FERREIRO.strike.near && 'talho', d > 4 && 'investida', d > 3 && 'salto', this.pleaded && 'lama', this.pleaded && d < 14 && 'espiral'].filter((k) => k && k !== this.last);
    const k = pool[Math.floor(Math.random() * pool.length)];
    if (!k) { this.last = null; this.moveT = 0.6; return; }
    this.last = k;
    this.begin(this[k](p));
  }
  rest() { return FERREIRO.every * (this.boss?.rage?.every || 1) * (this.pleaded ? FERREIRO.fury.every : 1); }

  * stagger(t) {
    this.open = t;
    this.play('stagger');
    let k = 0.9;
    while (t > 0) { t -= this.dt; k -= this.dt; if (k <= 0) { k = 0.9; this.guide.clip = ''; this.play('stagger'); } yield; }
  }

  // O TALHO: faixas no chão; a Consumidora entra na pedra e fica presa. É a brecha
  * talho(p) {
    const X = FERREIRO.strike, G = this.guide, wind = X.windup * this.k;
    const once = new Set();
    const S = (this.pleaded ? FERREIRO.fury.fan : [0]).map((a) => ({ a, o: this.golpes.add({ shape: 'strip', once, x: G.pos.x, z: G.pos.z, yaw: G.yaw + a, len: X.len, half: X.half, wind, dmg: X.dmg, onFire: (o) => this.sparks(o) }) }));
    this.play('charge');
    this.w.audio.play('chargeHum', { volume: 0.6 });
    for (let t = 0; t < wind; t += this.dt) {
      if (t < wind * X.lock && alive(p)) this.look(p.pos);
      for (const s of S) { s.o.yaw = G.yaw + s.a; this.golpes.draw(s.o); }
      yield;
    }
    this.play('slash_finisher');
    this.w.audio.play('slashFinal', { volume: 0.9 });
    this.w.cameraRig?.shake?.(0.25, 0.3);
    yield* this.wait(0.35);
    this.open = X.stuck; // a lâmina presa na pedra
    if (!this.toldStuck) { this.toldStuck = true; this.act.callout('A ESPADA PRENDEU', '#ffd84a'); }
    if (G.anim) G.anim.speed = 0;
    for (let t = 0; t < X.stuck; t += this.dt) { if (G.anim) G.anim.speed = 0; yield; }
  }
  sparks(o) {
    for (let k = 1.5; k < o.len; k += 1.6) this.w.fx.burst(new THREE.Vector3(o.x + Math.sin(o.yaw) * k, 0.3, o.z + Math.cos(o.yaw) * k), { count: 5, color: 0xff8a30, speed: 2.6, up: 1.6, life: 0.4, size: 0.2 });
  }

  // A INVESTIDA DE OMBRO: não para até bater. Num tentáculo, a armadura racha e o coração sente
  * investida(p) {
    const X = FERREIRO.rush, G = this.guide, B = this.boss, wind = X.windup * this.k;
    const o = this.golpes.add({ shape: 'strip', ghost: true, x: G.pos.x, z: G.pos.z, yaw: G.yaw, len: X.len, half: X.half, wind, color: 0xffa040 });
    this.play('charge');
    this.w.audio.play('fearGaze', { volume: 0.5, pitch: 0.7 });
    for (let t = 0; t < wind; t += this.dt) {
      if (t < wind * 0.6 && alive(p)) this.look(p.pos);
      o.yaw = G.yaw;
      this.golpes.draw(o);
      yield;
    }
    this.play('shoulder_charge');
    this.w.audio.play('steps', { volume: 1, pitch: 0.6 });
    const sx = Math.sin(G.yaw), cz = Math.cos(G.yaw), hit = new Set();
    let gone = 0, wall = null;
    while (gone < X.len && !wall) {
      const s = X.speed * this.dt, nx = B.pos.x + sx * s, nz = B.pos.z + cz * s;
      gone += s;
      const T = TENT.findIndex(([x, z]) => Math.hypot(nx - at(x, z).x, nz - at(x, z).z) < 1.95);
      if (T >= 0) wall = 'tentaculo';
      else if (!this.act.inside(nx, nz)) wall = 'pedra';
      else { B.pos.x = nx; B.pos.z = nz; }
      for (const q of this.d.players) if (!hit.has(q) && dist2(q.pos, B.pos) < 1.55 && this.golpes.hurt(q, X.dmg, { stun: 0.8 })) hit.add(q);
      if (Math.random() < 0.5) this.w.fx.burst(new THREE.Vector3(B.pos.x, 0.2, B.pos.z), { count: 3, color: 0x4a3c30, kind: 'smoke', speed: 1, life: 0.6, size: 0.4 });
      yield;
    }
    if (!wall) { yield* this.wait(0.5); return; }
    this.w.cameraRig?.shake?.(0.5, 0.5);
    this.w.audio.play('metalPunch', { volume: 1, pitch: 0.6 });
    this.w.fx.burst(new THREE.Vector3(B.pos.x + sx, 1.3, B.pos.z + cz), { count: 26, color: wall === 'pedra' ? 0x6a5a48 : 0xff4a30, speed: 4, life: 0.6, size: 0.18 });
    if (wall === 'tentaculo') {
      this.act.A.pulse = 1;
      this.w.audio.play('scream', { volume: 0.5, pitch: 0.4 });
      if (!this.toldCrash) { this.toldCrash = true; this.act.callout('ELE BATEU NO TENTÁCULO', '#ffd84a'); }
      if (B.armor > 0) { this.chip(B.armorMax * X.crack); if (B.armor <= 0) return; }
    }
    yield* this.stagger(wall === 'tentaculo' ? X.crash : X.wall);
  }

  // O SALTO: cai em cima do círculo, e a pancada corre pelo chão
  * salto(p) {
    const X = FERREIRO.leap, G = this.guide, B = this.boss, wind = X.windup * this.k;
    const o = this.golpes.add({ shape: 'circle', x: p.pos.x, z: p.pos.z, r: X.r, wind, dmg: X.dmg, stun: 0.8 });
    const from = { x: B.pos.x, z: B.pos.z };
    this.play('charge');
    for (let t = 0; t < wind; t += this.dt) {
      const k = Math.max(0, (t / wind - 0.45) / 0.55);
      if (k === 0 && alive(p)) { o.x = p.pos.x; o.z = p.pos.z; this.look(p.pos); }
      if (k > 0) {
        if (!this.lift) { this.play('slash_v'); this.w.audio.play('jump', { volume: 0.8, pitch: 0.6 }); }
        B.pos.x = from.x + (o.x - from.x) * k;
        B.pos.z = from.z + (o.z - from.z) * k;
        this.lift = Math.max(0.01, Math.sin(k * Math.PI) * 3.4);
      }
      yield;
    }
    this.lift = 0;
    B.pos.set(o.x, 0, o.z);
    resolveBody(this.act.A, B.pos, 0.65);
    this.w.audio.play('shockwave', { volume: 0.9, pitch: 0.8 });
    this.w.cameraRig?.shake?.(0.45, 0.4);
    this.golpes.ring({ x: o.x, z: o.z, from: X.r * 0.7, to: X.ring, speed: 11, dmg: X.ringDmg });
    this.w.fx.burst(new THREE.Vector3(o.x, 0.3, o.z), { count: 30, color: 0x5a4a3a, kind: 'smoke', speed: 3, life: 0.9, size: 0.7, grow: 1 });
    this.open = X.recover;
    yield* this.wait(X.recover);
  }

  // (com o lodo) ARREMESSA o lodo do chão: vira poça onde cai
  * lama() {
    const X = FERREIRO.mud;
    for (let n = 0; n < X.n; n++) {
      this.guide.clip = '';
      this.play('throw_r');
      this.w.audio.play('swing', { volume: 0.7, pitch: 0.6 });
      for (const p of this.d.players.filter(alive)) {
        this.look(p.pos);
        const x = p.pos.x + (p.vel?.x || 0) * 0.45, z = p.pos.z + (p.vel?.z || 0) * 0.45;
        this.golpes.add({ shape: 'circle', x, z, r: X.r, wind: X.windup * this.k, dmg: X.dmg, stun: 0.4, color: 0x8a5cff, onFire: (o) => { this.act.splat(o.x, o.z, X.r); this.lodo(o, 12, 0.3); } });
      }
      yield* this.wait(0.55);
    }
    yield* this.wait(0.6);
  }

  // BANHO DE LODO (dono, 2026-12-24: "pode jogar lodo nele mesmo para usar como cura"): para, joga o Lodo por cima e as feridas
  // vão fechando. É a hora de bater: juntou dano bastante, o lodo se solta e ele fica atordoado
  * banho() {
    const X = FERREIRO.bath, B = this.boss, G = this.guide;
    this.baths = (this.baths || 0) + 1;
    this.bathAt = (this.clock || 0) + X.every;
    this.play('charge');
    this.act.callout('O FERREIRO SE CURA: BATA NELE', '#8a5cff');
    this.w.audio.play('drain', { volume: 0.9, pitch: 0.6 });
    yield* this.wait(X.warn * this.k);
    this.lodo(B.pos, 34, 0.7);
    const mud = mudCoat(this.w, () => G.pos, X.time, () => !this.done && !!this.boss);
    const goal = X.heal * this.max;
    let given = 0, hurt = 0, last = B.hp;
    for (let t = 0; t < X.time; t += this.dt) {
      if (B.hp < last) hurt += last - B.hp;
      if (hurt > this.max * X.break) {
        mud.stop();
        this.act.callout('O LODO SE SOLTOU', '#ffd84a');
        this.w.audio.play('guardBreak', { volume: 0.9 });
        this.lodo(B.pos, 40, 1.4);
        yield* this.stagger(X.stun);
        return;
      }
      const n = Math.min(goal - given, (goal / X.time) * this.dt, this.max - B.hp);
      if (n > 0) { B.hp += n; given += n; }
      last = B.hp;
      this.w.fx.burst(new THREE.Vector3(G.pos.x + (Math.random() - 0.5) * 0.9, 1 + Math.random() * 1.4, G.pos.z + (Math.random() - 0.5) * 0.9), { count: 1, color: 0x15161c, speed: 0.3, up: -1.2, life: 0.6, size: 0.24 });
      yield;
    }
    yield* this.wait(0.4);
  }

  // (com o lodo) A ESPIRAL debaixo do peitoral puxa todo mundo para perto dele; corra para fora do círculo
  * espiral() {
    const X = FERREIRO.pull, B = this.boss;
    this.golpes.add({ shape: 'circle', x: B.pos.x, z: B.pos.z, r: X.r, wind: X.time, dmg: X.dmg, stun: 0.9, color: 0xff5ad0 });
    this.play('charge');
    this.act.callout('A ESPIRAL PUXA', '#ff4a3a');
    this.w.audio.play('ritual', { volume: 0.7, pitch: 0.6 });
    for (let t = 0; t < X.time; t += this.dt) {
      for (const p of this.d.players) {
        const dd = dist2(p.pos, B.pos);
        if (!alive(p) || dd < 1.6 || dd > X.reach) continue;
        p.pos.x += ((B.pos.x - p.pos.x) / dd) * X.force * this.dt;
        p.pos.z += ((B.pos.z - p.pos.z) / dd) * X.force * this.dt;
        resolveBody(this.act.A, p.pos, 0.45);
      }
      yield;
    }
    this.act.A.pulse = 1;
    this.w.audio.play('explosion', { volume: 0.7, pitch: 1.2 });
    this.lodo(B.pos, 40, 0.8);
    yield* this.stagger(X.recover);
  }

  plea() {
    this.pleaded = true;
    const B = this.boss, G = this.guide;
    B.frozen = true;
    cutscene(this.act, () => {
      this.face(G.pos, 3.4);
      const p = this.act.nearestPlayer(G.pos).p || this.d.player;
      const yaw = G.yaw = Math.atan2(p.pos.x - G.pos.x, p.pos.z - G.pos.z);
      place(G);
      return new MinasCutscene(this.act, {
        anim: 'stagger',
        lines: [
          { who: 'ferreiro', text: 'Eu forjei cada fechadura daquela vila. Sei o nome de quem dorme atrás de cada porta.' },
          { who: 'kenan', text: 'Também sabia o da Mariana. E atirou.' },
          { who: 'ferreiro', text: 'Todo dia eu escuto aquele tiro. Todo dia. Agora saiam da frente do meu Santo!' },
        ],
        shots: [orbitShot(this.act, G.pos, yaw + 0.35, 2.9, 1.5, 1.75), this.act.kenan ? orbitShot(this.act, this.act.kenan.pos, this.act.kenan.yaw - 0.4, 2.2, 1.5, 1.4, [G.pos]) : orbitShot(this.act, G.pos, yaw, 3, 1.5, 1.5), orbitShot(this.act, G.pos, yaw - 0.7, 3.4, 0.8, 1.6)],
        beats: { 2: () => { this.act.playGuide('charge'); this.w.audio.play('powerUp', { volume: 0.8, pitch: 0.7 }); } },
        onEnd: () => {
          B.cfg.speed *= FERREIRO.fury.speed;
          B.frozen = false;
          this.moveT = 1.5;
          this.relodo();
          this.act.callout('O LODO VESTE O FERREIRO', '#ff4a2a');
          this.act.hint('A armadura de lodo tira sanidade de quem bate de perto', 6);
        },
      });
    });
  }

  death() {
    this.golpes?.clear();
    this.move = null;
    for (const P of Object.values(this.armor || {})) if (P.off) P.o.visible = false;
    const G = this.guide;
    this.act.deadAt = { pos: G.pos.clone(), yaw: G.yaw };
    this.play('ko');
    for (let k = 0; k < 30; k++) G.anim?.update(0.1); // a cena já abre com ele no chão
    cutscene(this.act, () => {
      this.face(G.pos, 5);
      const act = this.act;
      const cut = new MinasCutscene(act, {
        lines: [
          { who: 'ferreiro', text: 'Apaguem... a forja. Alguém tem que apagar a forja.' },
          { who: 'kenan', text: 'Adeus, Miguel. Ei. O lodo. Por que o lodo está indo para ele?' },
          { who: 'kenan', text: 'Vem de todo canto! Não pisa neles! Eles não querem a gente, querem o corpo!' },
        ],
        hush: { 1: 1.6 }, // o primeiro lodo aparece antes de alguém falar
        shots: [
          orbitShot(act, G.pos, G.yaw + 0.6, 3.4, 1.9, 0.4, crowd(act)),
          orbitShot(act, G.pos, G.yaw - 0.5, 8.5, 1.5, 0.5, crowd(act)), // rente ao chão: eles passam pela câmera
          orbitShot(act, G.pos, G.yaw + 1.3, 7, 5.2, 0.2, crowd(act)),
        ],
        beats: {
          1: () => { act.nasce ||= new Rastejantes(act, G.pos); act.infect(0.7); this.w.audio.play('drain', { volume: 1, pitch: 0.6 }); this.w.cameraRig?.shake?.(0.3, 1); },
          2: () => { act.infect(0.9); this.w.audio.play('drain', { volume: 1, pitch: 0.4 }); },
        },
        onEnd: () => act.startDeus(false),
      });
      cut.tick = (dt) => act.nasce?.update(dt);
      return cut;
    });
  }

  dispose() {
    for (const P of Object.values(this.armor || {})) P.o.removeFromParent();
    this.lodoMat?.dispose();
    super.dispose();
  }
}

// ================================================================================================== O DEUS DA MORTE
export class DeusFight extends BossFight {
  constructor(act, { resumed = false } = {}) {
    super(act);
    const D = act.deadAt || { pos: at(0, -56), yaw: 0 };
    this.guide = act.guide = body(act, 'deus_morte', D.pos, D.yaw, DEUS.height);
    this.phase = 'nasce';
    this.t = 0;
    this.regenT = DEUS.regen.every;
    this.slowT = 0;
    this.time = document.createElement('div'); // o tempo parado: a cor some da tela
    this.time.className = 'sb-cav-time';
    (this.d.pveHud?.root || document.body).appendChild(this.time);
    this.spent = 0;
    if (resumed) { this.start(); return; }
    // NASCE DO MONTE DE LODO que cobriu o Ferreiro: primeiro o monte pulsa em silêncio, depois ele se ergue de dentro
    const G = this.guide, deep = -DEUS.height - 0.3, N = act.nasce ||= new Rastejantes(act, G.pos);
    G.pos.y = deep;
    act.infect(1);
    cutscene(act, () => {
      const p = this.d.player.pos;
      const yaw = G.yaw = Math.atan2(p.x - G.pos.x, p.z - G.pos.z), c = G.pos.clone().setY(0);
      this.face(G.pos, 5.5);
      place(G);
      N.finish();
      let up = 0, roar = false;
      const cut = new MinasCutscene(act, {
        anim: 'dm_charge',
        lines: [
          { who: 'player', text: 'Isso não é mais o Ferreiro.' },
          { who: 'kenan', text: 'É ele. O que eles rezam. O Santo sem o coração em volta.' },
          { who: 'player', text: 'Atirem nele até ele parar!' },
        ],
        hush: { 0: 4.4 },
        shots: [[0.35, 7.6, 1.3, 1.7], [-0.2, 5, 0.9, 2.9], [0.9, 7.5, 2.4, 2]].map(([a, far, h, look]) => orbitShot(act, c, yaw + a, far, h, look, crowd(act))),
        onEnd: () => { G.pos.y = 0; this.start(); },
      });
      this.w.audio.play('heartbeat', { volume: 1, pitch: 0.5 });
      cut.tick = (dt, t) => {
        N.update(dt);
        up = cut.i > 0 ? 1 : Math.max(0, Math.min(1, (t - 1) / 2.6));
        G.pos.y = deep * (1 - up * up * (3 - 2 * up));
        N.open(Math.max(0, (up - 0.35) / 0.65));
        place(G);
        if (up > 0 && up < 1) this.lodo(c, 3, 0.4 + up * 2);
        if (up > 0.45 && !roar) { roar = true; this.w.audio.play('scream', { volume: 0.9, pitch: 0.4 }); this.w.cameraRig?.shake?.(0.5, 1.4); act.A.pulse = 1; }
      };
      return cut;
    });
  }

  start() {
    this.act.nasce?.dispose();
    this.act.nasce = null;
    this.guide.pos.y = 0;
    this.act.infect(0.34);
    const B = this.spawn('deusMorteChefe', 'O DEUS DA MORTE', this.guide);
    B.barStyle = 'lodo'; // a vida preta, pingando (ui/HUD.js)
    const hit = B.rawHit;
    // não morre na mão: a vida para no piso; e quem bate no crânio durante o agarrão solta quem está preso
    B.hitBy = (who, dmg, info) => {
      dmg *= B.weak(who, info);
      if (this.weak) dmg *= DEUS.weak.taken; else if (this.open > 0) dmg *= DEUS.open;
      const cap = Math.max(0, B.hp - this.floor());
      if (this.grab?.held && who !== this.grab.who) this.grab.dmg += dmg;
      this.slowT = DEUS.slowT;
      return hit(who, Math.min(dmg, cap), info);
    };
    this.golpes = new Golpes(this.act, (B.rage?.pct || 1) * DEUS.dmgK);
    this.ghosts = [0, 1].map(() => this.ghost());
    this.phase = 'luta';
    this.form = 1;
    this.moveT = DEUS.first;
    this.flasks(); // quem saiu do Ferreiro no fim da vida respira antes
    this.bag = ['agarrao', 'maos', 'correntes', 'ecos']; // (sai do fim) ninguém é agarrado logo de cara
    this.act.callout('O DEUS DA MORTE', '#c8c4d4');
    this.act.hint('Não fique no círculo quando ele aparecer: agarrado, você envelhece', 8);
    this.d.waveObjective();
  }
  // um frasco por pessoa, espalhado pelas bordas
  flasks() {
    this.d.players.forEach((_, i) => { const v = at((i ? 1 : -1) * 15, -37); this.d.pickups.push(new Pickup(this.w, { kind: 'heal', skin: 'caverna', pos: { x: v.x, z: v.z }, amount: DEUS.remake.heal })); });
  }
  floor() { return this.max * (this.phase === 'luta' ? DEUS.floor : 0.1); }
  tune(table) { return table[this.d.run?.difficulty] ?? table.normal; }

  // um eco dele em outro instante: o mesmo corpo, desbotado
  ghost() {
    const E = body(this.act, 'deus_morte', at(0, HEART.z), 0, DEUS.height);
    if (!E.rig) return E;
    E.rig.root.visible = false;
    E.rig.root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = false;
      if (o.userData.isOutline) { o.visible = false; return; }
      o.material = [].concat(o.material).map((m) => { const c = m.clone(); c.transparent = true; c.opacity = 0.5; c.color?.lerp(new THREE.Color(0xb8b4d0), 0.55); return c; });
      if (o.material.length === 1) o.material = o.material[0];
    });
    return E;
  }

  // ------------------------------------------------------------------ OS GOLPES
  choose() {
    const up = this.d.players.filter(alive);
    if (!up.length) return;
    if (this.spent >= DEUS.weak.after) { this.begin(this.fraqueza()); return; }
    this.spent++;
    this.n = (this.n || 0) + 1;
    if (this.form === 2 && this.n % DEUS.still.each === 1) { this.begin(this.parado()); return; }
    if (!this.bag?.length) {
      this.bag = ['agarrao', 'ecos', 'maos', 'correntes', ...(this.form === 2 ? ['onda', 'agarrao'] : [])];
      for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
    }
    this.begin(this[this.bag.pop()](up[Math.floor(Math.random() * up.length)]));
  }
  rest() { return DEUS.every * (this.boss?.rage?.every || 1) * (this.form === 2 ? DEUS.fast : 1); }

  // A FRAQUEZA: o lodo que o sustenta se esgota. Borbulha antes; depois ele cai de joelhos e o peito abre com o que sobrou do
  // Ferreiro aceso lá dentro. A tela limpa junto. No fim ele se levanta com uma onda: saia de perto
  * fraqueza() {
    const X = DEUS.weak, B = this.boss, k = 1 / Math.sqrt(B.rage?.pct || 1); // mais curta nas dificuldades altas
    this.spent = 0;
    this.guide.clip = '';
    this.play('dm_charge');
    this.w.audio.play('drain', { volume: 0.9, pitch: 0.5 });
    for (let t = 0; t < X.warn; t += this.dt) { this.lodo(B.pos, 2, 0.3 + 2.4 * (t / X.warn)); yield; }
    this.weak = true;
    this.open = X.time * k;
    this.showCore();
    this.act.infect(0.08);
    this.w.audio.play('guardBreak', { volume: 1, pitch: 0.7 });
    this.w.cameraRig?.shake?.(0.3, 0.4);
    this.lodo(B.pos, 46, 1.6);
    this.guide.clip = '';
    this.play('forced_kneel');
    this.act.callout('O LODO SE ESGOTOU: ATAQUE!', '#ffd84a');
    if (!this.toldWeak) { this.toldWeak = true; this.act.hint('Depois de alguns golpes o lodo dele acaba. Parar o tempo gasta tudo de uma vez', 6); }
    let beat = 0;
    for (let t = 0; t < X.time * k; t += this.dt) {
      beat -= this.dt;
      if (beat <= 0) { beat = 0.7; this.w.audio.play('heartbeat', { volume: 0.8, pitch: 1.2 }); }
      this.moveCore(t, X.time * k);
      yield;
    }
    this.endWeak();
    this.guide.clip = '';
    this.play('dm_smash');
    this.lodo(B.pos, 30, 1);
    this.golpes.ring({ x: B.pos.x, z: B.pos.z, from: 1, to: X.ring, speed: 9, dmg: X.ringDmg, color: 0xd8d4e4 });
    yield* this.wait(0.5);
  }
  showCore() {
    const g = this.core = new THREE.Group(), hot = new THREE.MeshBasicMaterial({ color: 0xff8a3a, fog: false }), halo = new THREE.MeshBasicMaterial({ color: 0xffc050, transparent: true, opacity: 0.32, depthWrite: false, fog: false });
    g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 2), hot), new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), halo));
    this.coreMark = floorMark(this.act.group, new THREE.RingGeometry(0.92, 1, 56), 0xffd84a, 0.9);
    this.act.w.scene.add(g);
    this.moveCore(0, 1);
  }
  moveCore(t, total) {
    const G = this.guide, B = this.boss, c = G.rig?.sockets?.chest, v = this.core.position;
    if (c) c.getWorldPosition(v); else v.set(G.pos.x, 1.9, G.pos.z);
    v.x += Math.sin(G.yaw) * 0.42; v.z += Math.cos(G.yaw) * 0.42;
    this.core.scale.setScalar(1 + 0.16 * Math.sin(t * 9));
    this.coreMark.position.set(B.pos.x, 0.08, B.pos.z);
    this.coreMark.scale.setScalar(1.2 + 1.7 * (1 - t / total)); // o anel fecha conforme o tempo acaba
  }
  endWeak() {
    this.weak = false;
    if (!this.core) return;
    this.core.removeFromParent();
    this.core.children.forEach((m) => { m.geometry.dispose(); m.material.dispose(); });
    this.core = null;
    freeMark(this.coreMark);
    this.act.infect(this.form === 2 ? 0.46 : 0.34);
    this.open = 0;
  }

  // ele não corre: some de um instante e está em outro
  blink(x, z, look) {
    const B = this.boss;
    this.lodo(B.pos, 22, 1.4);
    B.pos.set(x, 0, z);
    resolveBody(this.act.A, B.pos, 1);
    if (look) this.look(look);
    this.guide.pos.set(B.pos.x, 0, B.pos.z);
    this.lodo(B.pos, 22, 1.4);
    this.w.audio.play('blink', { volume: 0.8, pitch: 0.6 });
  }

  // A ESPIRAL DESCENDENTE (cânone: agarra, para o tempo da pessoa e ela envelhece na mão dele)
  * agarrao(p) {
    const X = DEUS.hand, B = this.boss;
    this.play('dm_point');
    this.w.audio.play('fearGaze', { volume: 0.7, pitch: 0.5 });
    this.act.callout('ELE ESCOLHEU ALGUÉM', '#d8d4e4');
    const m = this.golpes.add({ shape: 'circle', ghost: true, x: p.pos.x, z: p.pos.z, r: 0.95, wind: X.mark * this.k, color: 0xd8d4e4 });
    for (let t = 0; t < X.mark * this.k; t += this.dt) { m.x = p.pos.x; m.z = p.pos.z; yield; }
    if (!alive(p)) return;
    const a = p.yaw + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6); // de lado, mas à vista: nas costas ele tapava a câmera
    this.blink(p.pos.x + Math.sin(a) * 2, p.pos.z + Math.cos(a) * 2, p.pos);
    this.guide.clip = '';
    this.play('dm_grab');
    this.golpes.add({ shape: 'circle', ghost: true, x: B.pos.x, z: B.pos.z, r: X.r, wind: X.windup * this.k, color: 0xe8e4f4 });
    yield* this.wait(X.windup * this.k);
    const q = this.d.players.filter((o) => alive(o) && dist2(o.pos, B.pos) <= X.r && !o.isInvulnerable()).sort((u, v) => dist2(u.pos, B.pos) - dist2(v.pos, B.pos))[0];
    if (!q) { this.open = X.miss; yield* this.wait(X.miss); return; } // errou: a brecha
    const free = yield* this.clutch(q, X.need);
    if (free) yield* this.dazed(X.free); else yield* this.wait(1);
  }

  // PRESO: um botão por vez. Quem está perto e bate no crânio também solta
  * clutch(p, need) {
    const B = this.boss, X = DEUS.hand;
    const E = this.escape = new Escape(this.act, p, { need: need + (B.rage?.pct > 1.15 ? 1 : 0), miss: this.tune(X.slips), time: X.time * Math.min(1.1, this.k), min: 0.48 });
    this.grab = { held: true, dmg: 0, who: p };
    p.cancelAction?.();
    p.setState('grabbed');
    p.anim?.play('hit', { restart: true });
    this.time.classList.add('on');
    this.w.audio.play('ritual', { volume: 0.8, pitch: 0.5 });
    this.act.callout('ESCAPE', '#ffd84a');
    if (this.d.players.length > 1) this.act.hint('Bata no crânio dele para soltar!', 4);
    let r = null, tick = 0;
    while (!r) {
      this.hold(p);
      r = !alive(p) ? 'lost' : this.grab.dmg >= this.max * X.breakDmg ? 'free' : E.step(this.dt);
      tick -= this.dt;
      if (tick <= 0) { tick = 0.35; this.w.fx.burst(p.chestPos(), { count: 5, color: 0x9a948a, kind: 'smoke', speed: 0.7, up: 0.8, life: 0.8, size: 0.3 }); this.w.fx.ring(new THREE.Vector3(p.pos.x, 1.5, p.pos.z), { color: 0x6a6670, radius: 1.5, life: 0.4, vertical: true, yaw: B.yaw }); }
      if (!r) yield;
    }
    this.release();
    if (r === 'free') { this.act.callout('SOLTOU', '#7dffb0'); p.invuln = Math.max(p.invuln || 0, 0.8); return true; }
    this.age(p);
    return false;
  }
  hold(p) {
    const B = this.boss, y = B.yaw;
    if (!alive(p)) return;
    if (p.state !== 'grabbed') p.setState('grabbed');
    p.stateTime = 0;
    p.vel.set(0, 0, 0);
    p.pos.set(B.pos.x + Math.sin(y) * 1.7, 0.85, B.pos.z + Math.cos(y) * 1.7);
    p.yaw = y + Math.PI;
    // a câmera de quem está preso dá a volta: a pessoa de costas e ele inteiro por cima
    const V = this.d.views.find((o) => o.p === p);
    if (V) { const t = y + 0.45 - V.rig.yaw; V.rig.yaw += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, (this.dt || 0.016) * 6); }
  }
  // larga quem está na mão, do jeito que estiver
  release() {
    const p = this.grab?.who;
    this.escape?.close();
    this.escape = null;
    this.grab = null;
    this.time.classList.remove('on');
    if (!p) return;
    p.pos.y = 0;
    p.buffered = null; // os botões do escape não viram golpe
    if (p.state === 'grabbed') p.setState('idle');
  }

  // VELHO: cabelo branco, curvado e fraco por um tempo. Já velho, vira pó
  age(p) {
    if (!alive(p)) return;
    this.w.fx.burst(p.chestPos(), { count: 46, color: 0x8a8478, kind: 'smoke', speed: 3, life: 1, size: 0.6, grow: 1 });
    this.w.audio.play('drain', { volume: 1, pitch: 0.45 });
    if (p.findBuff('aged')) {
      this.act.callout('VIRANDO PÓ', '#ff5a3a');
      this.golpes.hurt(p, this.tune(DEUS.dust) / this.golpes.pct, { stun: 0.9, sure: true });
      return;
    }
    ageVictim(this.w, p, { aged: { mult: DEUS.old.mult, speedMult: DEUS.old.speed }, note: tb('VOCÊ ENVELHECEU') });
    const b = p.findBuff('aged');
    if (b) b.time = b.duration = this.tune(DEUS.old.time);
    this.golpes.hurt(p, DEUS.old.dmg, { stun: 0.7, sure: true });
  }

  * dazed(t) {
    this.open = t;
    this.w.audio.play('guardBreak', { volume: 0.8 });
    this.lodo(this.boss.pos, 20, 3);
    this.guide.clip = '';
    this.play('dm_hit');
    yield* this.wait(t);
  }

  // ECOS (cânone: anda pelo tempo e está em mais de um lugar): três dele, um golpe depois do outro
  * ecos(p) {
    const X = DEUS.echo, B = this.boss, bodies = [this.guide, ...this.ghosts], side = Math.random() < 0.5 ? -1 : 1;
    this.act.callout('ECOS DO TEMPO', '#d8d4e4');
    const spots = bodies.map((_, i) => {
      const a = p.yaw + (i - 1) * 1.25 * side, v = at(0, 0).set(p.pos.x + Math.sin(a) * X.away, 0, p.pos.z + Math.cos(a) * X.away);
      resolveBody(this.act.A, v, 1);
      return v;
    });
    for (let i = 0; i < bodies.length; i++) {
      if (!alive(p)) break;
      const E = bodies[i], v = spots[i], yaw = Math.atan2(p.pos.x - v.x, p.pos.z - v.z);
      if (i) { E.pos.copy(v); E.yaw = yaw; place(E); if (E.rig) E.rig.root.visible = true; this.lodo(v, 14, 1.4); } else this.blink(v.x, v.z, p.pos);
      const wind = X.windup * this.k;
      E.clip = '';
      this.playOn(E, 'dm_charge');
      this.golpes.add({ shape: 'strip', x: v.x, z: v.z, yaw, len: X.len, half: X.half, wind, dmg: X.dmg, stun: 0.45, color: 0xb8b0e0, onFire: () => { this.playOn(E, 'dm_hook'); this.w.audio.play('swing', { volume: 0.8, pitch: 0.5 }); } });
      yield* this.wait(X.gap * this.k);
    }
    yield* this.wait(X.windup * this.k);
    for (const E of this.ghosts) if (E.rig) { this.lodo(E.pos, 10, 1.4); E.rig.root.visible = false; }
    this.open = 0.8;
    yield* this.wait(0.8);
  }

  // OS MORTOS OBEDECEM (cânone): mãos de lodo debaixo dos pés, e quem ficou naquele chão levanta
  * maos() {
    const X = DEUS.hands;
    this.play('dm_cast');
    this.act.callout('OS MORTOS OBEDECEM', '#b48aff');
    for (let n = 0; n < X.n + (this.form === 2 ? 1 : 0); n++) {
      for (const p of this.d.players.filter(alive)) this.golpes.add({
        shape: 'circle', x: p.pos.x, z: p.pos.z, r: X.r, wind: X.windup * this.k, dmg: X.dmg, stun: X.stun, jump: true, color: 0x8a5cff,
        onHit: (q) => q.drainEnergy(q.maxEnergy * X.drain),
        onFire: (o) => { this.lodo(o, 10, 0.4); this.w.audio.play('drain', { volume: 0.5, pitch: 0.8 }); if (n % 2) this.act.splat(o.x, o.z, X.r, 8); },
      });
      yield* this.wait(X.gap * this.k);
    }
    if (this.form === 2) {
      const up = (this.d.copias || []).filter((z) => z !== this.boss && z.alive).length;
      for (let i = up; i < X.dead; i++) { const a = Math.random() * 6.28, v = this.boss.pos.clone().add(new THREE.Vector3(Math.sin(a) * 4, 0, Math.cos(a) * 4)); resolveBody(this.act.A, v, 0.6); this.d.spawnFoe('zumbiLodo', v); }
    }
    yield* this.wait(0.7);
  }

  // AS CORRENTES da cintura: uma volta inteira rente ao chão; pule quando ela passar
  * correntes() {
    const X = DEUS.chain, B = this.boss, turns = this.form === 2 ? 2 : 1;
    this.golpes.add({ shape: 'circle', ghost: true, x: B.pos.x, z: B.pos.z, r: X.len, wind: X.windup * this.k, color: 0x9aa0b0 });
    this.play('dm_charge');
    this.w.audio.play('chargeHum', { volume: 0.6, pitch: 0.7 });
    yield* this.wait(X.windup * this.k);
    const C = this.chain = new THREE.Group(), link = new THREE.TorusGeometry(0.17, 0.055, 6, 10), iron = new THREE.MeshStandardMaterial({ color: 0x9aa0aa, metalness: 0.6, roughness: 0.4 });
    for (let i = 0; i < X.len / 0.26; i++) { const l = new THREE.Mesh(link, iron); l.position.z = 0.6 + i * 0.26; l.rotation.set(0, Math.PI / 2, (i % 2) * Math.PI / 2, 'YXZ'); C.add(l); }
    C.position.set(B.pos.x, 0.42, B.pos.z);
    this.act.group.add(C);
    for (let n = 0; n < turns; n++) {
      const dir = n % 2 ? -1 : 1, a0 = B.yaw + Math.PI * 0.75 * dir, hit = new Set();
      this.guide.clip = '';
      this.play('dm_hook');
      this.w.audio.play('swing', { volume: 1, pitch: 0.45 });
      for (let k = 0, was = 0; k < 1; was = k) {
        k = Math.min(1, k + this.dt / X.time);
        C.rotation.y = a0 + dir * k * Math.PI * 2;
        for (const p of this.d.players) {
          const dd = dist2(p.pos, B.pos);
          if (hit.has(p) || dd > X.len + 0.3 || dd < 0.7) continue;
          const at0 = (((Math.atan2(p.pos.x - B.pos.x, p.pos.z - B.pos.z) - a0) * dir) % 6.2832 + 6.2832) % 6.2832 / 6.2832;
          if (at0 < was || at0 > k) continue;
          hit.add(p);
          this.golpes.hurt(p, X.dmg, { stun: 0.7, jump: true });
        }
        yield;
      }
      yield* this.wait(0.35);
    }
    this.dropChain();
    this.open = 1;
    yield* this.wait(1);
  }
  dropChain() { if (this.chain) { this.act.group.remove(this.chain); this.chain.children[0]?.geometry.dispose(); this.chain.children[0]?.material.dispose(); this.chain = null; } }

  // (2ª forma) A ONDA DE LODO: faixas que saem dele e deixam o chão preto
  * onda(p) {
    const X = DEUS.flood, B = this.boss;
    this.look(p.pos);
    this.play('dm_cast');
    this.w.audio.play('ritual', { volume: 0.7, pitch: 0.7 });
    const once = new Set();
    for (let i = -2; i <= 2; i++) this.golpes.add({
      shape: 'strip', once, x: B.pos.x, z: B.pos.z, yaw: B.yaw + i * X.fan, len: X.len, half: X.half, wind: X.windup * this.k, dmg: X.dmg, color: 0x8a5cff,
      onFire: (o) => { if (i % 2 === 0) for (const f of [6, 11]) { const x = o.x + Math.sin(o.yaw) * f, z = o.z + Math.cos(o.yaw) * f; if (this.act.inside(x, z)) this.act.splat(x, z, 1.8, 9); } this.lodo({ x: o.x + Math.sin(o.yaw) * 4, z: o.z + Math.cos(o.yaw) * 4 }, 12, 0.4); },
    });
    yield* this.wait(X.windup * this.k);
    this.guide.clip = '';
    this.play('dm_smash');
    this.w.cameraRig?.shake?.(0.35, 0.4);
    this.open = 1.2;
    yield* this.wait(1.2);
  }

  // (2ª forma) O TEMPO PARADO: para tudo o que não estiver atrás de um tentáculo, onde o coração faz sombra
  * parado() {
    const X = DEUS.still, B = this.boss, wind = X.windup * Math.max(0.85, this.k);
    this.blink(at(0, 0).x, at(0, HEART.z + 7).z, this.act.nearestPlayer(B.pos).p?.pos);
    this.play('dm_lift');
    this.time.classList.add('on');
    this.act.callout('O TEMPO VAI PARAR', '#ff5a3a');
    this.act.hint('Corra para os círculos verdes, atrás dos tentáculos', 4);
    this.w.audio.play('scream', { volume: 0.7, pitch: 0.35 });
    const safe = shelter().map(([x, z]) => ({ shape: 'circle', ghost: true, x: at(x, z).x, z: at(x, z).z, r: X.r, wind, color: 0x3aff9a }));
    for (const s of safe) {
      this.golpes.add(s);
      // a coluna: o abrigo fica atrás do tentáculo e o círculo sozinho some de longe
      const c = new THREE.Mesh(new THREE.CylinderGeometry(X.r, X.r, 5, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0x3aff9a, transparent: true, opacity: 0.32, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      c.position.y = 2.5;
      s.m.add(c);
    }
    let beat = 0;
    for (let t = 0; t < wind; t += this.dt) { beat -= this.dt; if (beat <= 0) { beat = 0.75 - 0.45 * (t / wind); this.act.A.pulse = 1; this.w.audio.play('heartbeat', { volume: 1, pitch: 0.7 + t / wind * 0.6 }); } yield; }
    this.guide.clip = '';
    this.play('dm_smash');
    this.w.cameraRig?.shake?.(0.7, 0.7);
    this.w.audio.play('shockwave', { volume: 1, pitch: 0.5 });
    this.w.fx.ring(new THREE.Vector3(B.pos.x, 0.3, B.pos.z), { color: 0xd8d4e4, radius: 30, life: 0.7 });
    for (const p of this.d.players) if (alive(p) && !safe.some((s) => inShape(s, p.pos, 0.35))) { this.golpes.hurt(p, X.dmg, { stun: 0.8, sure: true }); this.age(p); }
    this.time.classList.remove('on');
    yield* this.fraqueza(); // parar o tempo gasta todo o lodo
  }

  // CHEGOU AO PISO a 1ª vez: ele costura o corpo inteiro de volta e muda de passo
  * refaz() {
    const B = this.boss, from = B.hp, T = DEUS.remake;
    this.act.callout('ELE SE REFAZ INTEIRO', '#ff5a3a');
    this.act.say('kenan', tb('Não adianta! Ele costura tudo de volta! Eu vi! Trinta e seis anos vendo!'), 5);
    this.play('dm_lift');
    this.w.audio.play('rebirth', { volume: 1, pitch: 0.6 });
    for (let t = 0; t < T.time; t += this.dt) {
      B.hp = from + (this.max * T.hp - from) * (t / T.time);
      if (Math.random() < 0.5) { const a = Math.random() * 6.28, r = 1 + Math.random() * 4; this.lodo({ x: B.pos.x + Math.sin(a) * r, z: B.pos.z + Math.cos(a) * r }, 2, 0.3); }
      yield;
    }
    B.hp = this.max * T.hp;
    this.flasks(); // antes da segunda metade
    this.form = 2;
    this.spent = 0;
    this.act.infect(0.46);
    this.t = 0;
    this.n = 0;
    this.bag = null;
    B.cfg.speed *= T.speed;
    this.golpes.ring({ x: B.pos.x, z: B.pos.z, from: 1, to: 14, speed: 12, dmg: 0.1, color: 0xd8d4e4 });
    this.w.cameraRig?.shake?.(0.5, 0.6);
    this.moveT = 1;
  }
  stopMove() {
    super.stopMove();
    if (this.phase === 'luta' || !this.grab?.m) this.release();
    this.dropChain();
    this.endWeak();
    for (const E of this.ghosts || []) if (E.rig) E.rig.root.visible = false;
  }

  objective() {
    if (this.phase === 'detonador') return tb('Quem tem o Símbolo pega a bomba do Kenan');
    if (this.phase === 'fuga') return tb(this.act.carrierIsThiago() ? 'Proteja o Thiago até a boca da caverna' : 'Exploda junto com ele, ou leve o detonador até a boca da caverna');
    if (this.phase === 'bomba') return tb(this.others().length ? 'Saia do círculo: a bomba vai explodir' : 'Segure o Deus da Morte até a bomba explodir');
    return tb('Resista ao Deus da Morte');
  }
  target() {
    if (this.phase === 'detonador') return this.item?.pos || null;
    return this.phase === 'fuga' || (this.phase === 'bomba' && this.others().length) ? at(0, CAVERNA.exitZ + 1) : null;
  }
  items(p) {
    if (this.act.carrierIsThiago() || p !== this.act.carrier()) return [];
    if (this.phase === 'detonador' && this.item) return [this.item];
    if (this.phase !== 'fuga' || this.grab?.held || dist2(p.pos, this.boss.pos) > DEUS.bomb.near) return [];
    // A BOMBA EM SI MESMO, com ele por perto. strict: só o botão de interagir (o de bater segue sendo golpe)
    if (this.self?.pos !== p.pos) this.self = Object.assign(this.act.hold(p.pos, tb('Segure: acender a bomba em você'), DEUS.bomb.hold, () => this.ignite()), { strict: true });
    return [this.self];
  }
  // quem não leva a marca: o parceiro e o Thiago
  others() { const C = this.act.carrier(); return [...this.d.players.filter((q) => alive(q) && !q.coffin), this.d.thiago].filter((q) => q && q !== C); }

  // quem anda com o grupo: o Kenan fica longe; o Thiago com o Símbolo vai ao detonador e depois à saída
  guideFor(T) {
    if (T === this.act.kenan) return this.act.steer(T.pos, at(-20, -38)) || at(-20, -38);
    if (this.phase === 'bomba') return this.act.steer(T.pos, at(0, -8)) || at(0, -8);
    if (!T.errand) return null;
    if (this.grab?.held || this.blocked(T)) return T.pos.clone();
    const goal = this.phase === 'detonador' ? this.item.pos : at(0, CAVERNA.exitZ + 1.5);
    return this.act.steer(T.pos, goal) || goal;
  }
  blocked(T) { return (this.d.copias || []).some((z) => z !== this.boss && z.alive && z.state !== 'die' && dist2(z.pos, T.pos) < 1.7); }

  update(dt) {
    const G = this.guide, B = this.boss;
    if (G.anim) { G.anim.speed = this.grab?.held ? 0.15 : 1; for (const E of this.ghosts || []) if (E.rig?.root.visible) E.anim.update(dt); G.anim.update(dt); }
    if (!B || this.done) return;
    this.t += dt;
    this.slowT = Math.max(0, this.slowT - dt);
    this.open = Math.max(0, this.open - dt);
    this.golpes.update(dt);
    if (this.phase === 'luta') {
      this.regenT -= dt;
      if (this.regenT <= 0) {
        this.regenT = DEUS.regen.every;
        if (B.hp < this.max * 0.97 && this.open <= 0 && !this.weak) {
          B.hp = Math.min(this.max, B.hp + this.max * DEUS.regen.amount);
          this.lodo(B.pos, 18, 1.8);
          this.w.audio.play('rebirth', { volume: 0.5, pitch: 0.7 });
          if (!this.told) { this.told = true; this.act.callout('ELE SE REFAZ', '#c8c4d4'); }
        }
      }
      if ((B.hp <= this.floor() + 1 || this.t > DEUS.time) && !this.remaking && !this.grab) {
        if (this.form === 2) { this.madness(); return; }
        this.remaking = true;
        this.stopMove();
        this.begin(this.refaz());
      }
      if (this.move) { this.runMove(dt); if (this.form === 2) this.remaking = false; G.pos.set(B.pos.x, 0, B.pos.z); place(G); return; }
      this.moveT -= dt;
      if (this.moveT <= 0 && B.state === 'chase') { this.choose(); place(G); return; }
      const moved = dist2(B.pos, G.pos) > 0.004;
      G.pos.set(B.pos.x, 0, B.pos.z);
      G.yaw = B.yaw;
      this.play(B.state === 'attack' && B.atk ? (B.atk.name === 'pounce' ? 'dm_stomp' : 'dm_hook') : moved ? 'dm_walk' : 'idle_hunch');
    } else if (this.phase === 'detonador' || this.phase === 'fuga') this.chase(dt);
    else if (this.phase === 'bomba') this.stepBomb(dt);
    place(G);
  }

  // O KENAN ENLOUQUECE (cânone, D25): acende a dinamite toda no próprio peito e corre para cima dele. FALHA (dono, 2026-12-23):
  // o Deus para o tempo, o pavio apaga, e ele só cai depois de cumprir o papel: a bomba fica para quem tem a marca
  madness() {
    this.stopMove();
    this.phase = 'kenan';
    const B = this.boss, G = this.guide, act = this.act, K = act.kenan;
    B.frozen = true;
    for (const z of this.d.copias || []) if (z !== B && z.alive) z.hitBy(this.d.player, 9999, { kind: 'assist' });
    if (K) K.posed = true; // as poses dele são da cena
    cutscene(act, () => {
      this.face(G.pos, 6);
      this.play('idle_hunch');
      const from = at(-9, -36), yaw = Math.atan2(G.pos.x - from.x, G.pos.z - from.z), L = dist2(from, G.pos);
      const reach = from.clone().lerp(G.pos.clone().setY(0), Math.max(0, 1 - 1.9 / L)), fell = from.clone().lerp(reach, Math.max(0, 1 - 4.5 / Math.max(5, L)));
      const put = (v) => { if (!K) return; K.pos.copy(v); K.yaw = yaw; if (K.rig) { K.rig.root.position.copy(v); K.rig.root.rotation.y = yaw; } };
      put(from);
      G.yaw = B.yaw = yaw + Math.PI;
      place(G);
      let run = -1, stop = -1, hit = false, lit = true;
      const chest = () => new THREE.Vector3(K?.pos.x ?? from.x, 1.25, K?.pos.z ?? from.z);
      const strike = () => {
        if (hit) return;
        hit = true;
        this.play('dm_hook');
        this.w.audio.play('metalPunch', { volume: 1, pitch: 0.6 });
        this.w.cameraRig?.shake?.(0.4, 0.4);
        K?.anim?.play('ko', { restart: true });
      };
      const cut = new MinasCutscene(act, {
        lines: [
          { who: 'kenan', text: 'Trinta e seis anos contando os tijolos. Sabe quantos são? Nenhum! É tudo almofada!' },
          { who: 'player', text: 'Kenan, larga isso. Kenan!' },
          { who: 'kenan', text: 'Mariana, tampa o ouvido!' },
          { who: 'kenan', text: 'Apagou. Ele parou... até o fogo. Pega. Quem tem a marca. Só ela aguenta o tempo dele.' },
          { who: 'kenan', text: 'De longe, é o botão. De perto... é só não soltar ele.' },
        ],
        hush: { 3: 2.4 },
        shots: [
          orbitShot(act, from, yaw + 0.4, 2.3, 1.45, 1.4, [G.pos]), orbitShot(act, this.d.player.pos, this.d.player.yaw + 0.5, 2.6, 1.5, 1.35, [G.pos, from]),
          orbitShot(act, from.clone().lerp(reach, 0.7), yaw + 1.2, 6.5, 1.7, 1.5), orbitShot(act, reach, yaw + 1.35, 5.2, 1.5, 1.7, crowd(act)),
          orbitShot(act, fell, yaw + 0.8, 2.4, 1.3, 0.4, [G.pos]),
        ],
        beats: {
          0: () => { K?.anim?.play('victory', { restart: true }); this.w.audio.play('heartbeat', { volume: 0.9, pitch: 1.3 }); },
          2: () => { run = 0; K?.anim?.play('run', { restart: true }); this.w.audio.play('steps', { volume: 1, pitch: 1.2 }); },
          3: () => {
            run = 9;
            stop = 0;
            lit = false;
            put(reach);
            this.time.classList.add('on');
            this.play('dm_point');
            this.w.audio.play('ritual', { volume: 1, pitch: 0.45 });
          },
          4: strike,
        },
        onEnd: () => { strike(); this.time.classList.remove('on'); put(fell); this.afterMadness(fell); },
      });
      cut.tick = (dt) => {
        if (run >= 0 && run < 9) { run = Math.min(1, run + (dt * 5.2) / Math.max(2, L)); put(from.clone().lerp(reach, run)); }
        if (lit && cut.i >= 1 && Math.random() < 0.7) this.w.fx.burst(chest(), { count: 3, color: 0xffc060, speed: 1.4, up: 0.8, life: 0.3, size: 0.09 });
        if (stop >= 0) {
          stop += dt;
          if (stop > 1.3) strike();
          if (hit) { this.time.classList.remove('on'); put(reach.clone().lerp(fell, Math.min(1, Math.max(0, stop - 1.3) * 2.6))); }
        }
        if (stop < 0 || hit) K?.anim?.update(dt); // no tempo parado ele não se mexe
      };
      return cut;
    });
  }

  afterMadness(from) {
    if (this.done) return;
    const act = this.act, K = act.kenan;
    // o corpo fica; ele não anda mais com o grupo
    if (K) { act.kenan = null; act.fallen = K; K.anim?.play('ko', { blend: 0 }); for (let k = 0; k < 30; k++) K.anim?.update(0.1); }
    this.boss.hp = Math.max(this.boss.hp, this.max * 0.6);
    this.phase = 'detonador';
    act.setStage('fim');
    const box = new THREE.Group();
    // o colete de dinamite do Kenan com o detonador preso nele
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.24), new THREE.MeshStandardMaterial({ color: 0x3a3630, roughness: 0.6 }));
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a20 }));
    b.position.y = 0.1;
    l.position.set(0, 0.17, 0.06);
    const red = new THREE.MeshStandardMaterial({ color: 0x9a2c1c, roughness: 0.6 }), rod = new THREE.CylinderGeometry(0.045, 0.045, 0.4, 9).rotateX(Math.PI / 2);
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(rod, red); m.position.x = (i - 2) * 0.1; box.add(m); }
    box.add(b, l);
    const spot = from.clone().add(new THREE.Vector3(1.1, 0, 0.5));
    box.position.copy(spot).setY(0.12);
    act.group.add(box);
    this.box = box;
    this.item = act.hold(spot, tb('Segure: pegar a bomba do Kenan'), 0.6, () => this.take());
    if (act.carrierIsThiago()) { this.d.thiago.errand = true; act.say('thiago', tb('O Símbolo está comigo. A bomba também tem que estar.'), 5); }
    act.callout('PEGUEM A BOMBA', '#ff5a3a');
    this.grabCd = 6; // um respiro: parar o tempo gastou o lodo dele
    this.skipT = DEUS.skip.first;
    this.stunT = 4;
    this.rockT = 2;
    this.d.waveObjective();
  }

  take() {
    if (this.phase !== 'detonador') return;
    this.phase = 'fuga';
    this.act.group.remove(this.box);
    this.skipT = this.act.carrierIsThiago() ? DEUS.skip.first : DEUS.skip.chase * 0.5;
    this.grabCd = Math.min(this.grabCd, 2.5); // o respiro da explosão acaba quando a corrida começa
    this.w.audio.play('confirm', { volume: 0.7 });
    const T = this.act.carrierIsThiago();
    this.act.callout(T ? 'PARA A BOCA DA CAVERNA' : 'EXPLODA COM ELE OU FUJA', '#ff5a3a');
    this.act.hint(T ? 'Abra caminho para o Thiago; se o Deus da Morte agarrar, bata nele' : 'Perto dele, segure interagir para acender a bomba em você. Ou corra até a boca da caverna e detone de longe', 10);
    this.d.waveObjective();
  }

  // ELE ANDA ATRÁS DO PORTADOR: devagar, sempre; o tempo é que pula
  chase(dt) {
    this.passMark();
    const act = this.act, B = this.boss, G = this.guide, C = act.carrier(), X = DEUS;
    B.frozen = true;
    const cp = C.pos;
    // a caverna já está cedendo
    this.rockT -= dt;
    if (this.rockT <= 0) {
      this.rockT = 2.2 + Math.random() * 1.6;
      this.w.cameraRig?.shake?.(0.16, 0.4);
      this.w.fx.burst(new THREE.Vector3(cp.x + (Math.random() - 0.5) * 5, 3, cp.z + (Math.random() - 0.5) * 5), { count: 10, color: 0x4a3c30, kind: 'smoke', speed: 1, up: -1, life: 1, size: 0.4 });
    }
    // o Thiago pega o detonador sozinho
    if (this.phase === 'detonador' && act.carrierIsThiago() && dist2(cp, this.item.pos) < 0.9) this.take();
    if (this.phase === 'fuga') {
      const z = lz(cp);
      if (z > CAVERNA.exitZ && !this.grab?.held) { this.finish('saida'); return; }
      if (!this.p1 && z > -20) { this.p1 = true; act.pack(1, [[-1.2, -4], [1.2, -8], [0, -1]]); }
      if (!this.p2 && z > 4) { this.p2 = true; act.pack(3, [[-3, 18], [3, 19], [0, 24]]); }
    }
    if (this.stunT > 0) { this.stunT -= dt; this.play(this.phase === 'detonador' ? 'forced_kneel' : 'dm_hit'); return; }
    if (this.grab) { this.stepGrab(dt, C); return; }
    this.grabCd -= dt;
    this.skipT -= dt;
    const dd = dist2(B.pos, cp);
    if (this.grabCd <= 0 && dd < X.grab.r * 0.95 && alive(C)) { this.startGrab(); return; }
    // PAROU O TEMPO: a cor some, e ele já está perto
    if (this.skip) {
      this.skip.t += dt;
      this.play('dm_point');
      if (this.skip.t < X.skip.windup * this.k) return;
      this.skip = null;
      this.skipT = (C === this.d.thiago ? X.skip.every : X.skip.chase) * (B.rage?.every || 1);
      this.time.classList.remove('on');
      // um sim, um não, ele já está NA FRENTE de quem corre (cânone: está em mais de um instante): espere o bote passar
      this.skips = (this.skips || 0) + 1;
      const ahead = this.skips % 2 === 1 && C !== this.d.thiago;
      const to = ahead ? act.along(at(0, CAVERNA.exitZ + 1), cp, X.skip.ahead) : act.along(B.pos, cp, X.skip.leave);
      if (to) {
        this.lodo(B.pos, 24, 1.4);
        B.pos.set(to.x, 0, to.z);
        this.lodo(B.pos, 24, 1.4);
        this.w.audio.play('blink', { volume: 0.8, pitch: 0.6 });
      }
      if (ahead && to && this.grabCd <= 0) { this.look(cp); G.pos.set(B.pos.x, 0, B.pos.z); this.startGrab(); return; } // o bote já vem: seguir reto é cair na mão dele
      this.grabCd = Math.max(this.grabCd, 0.8);
    } else if (this.phase === 'fuga' && this.skipT <= 0 && dd > X.skip.min) {
      this.skip = { t: 0 };
      this.time.classList.add('on');
      this.w.audio.play('fearGaze', { volume: 0.7, pitch: 0.5 });
    }
    const g = act.steer(B.pos, cp, 0.9) || cp;
    const dx = g.x - B.pos.x, dz = g.z - B.pos.z, L = Math.hypot(dx, dz) || 1;
    const s = Math.min(L, X.walk * (this.slowT > 0 ? X.slow : 1) * dt);
    if (dd > 1.8) { B.pos.x += (dx / L) * s; B.pos.z += (dz / L) * s; }
    B.yaw = G.yaw = Math.atan2(dx, dz);
    G.pos.set(B.pos.x, 0, B.pos.z);
    this.play('dm_walk');
  }

  // quem levava o Símbolo morreu de vez (o caixão): a marca passa para o parceiro. Sem isto ninguém mais podia pegar o
  // detonador e a fase não acabava
  passMark() {
    const d = this.d, C = this.act.carrier(), mate = d.players.find((p) => p !== C);
    if (!C.coffin || !mate || mate.coffin || this.grab) return;
    d.run.simbolo = mate === d.players[0] ? 'p1' : 'p2';
    d.simboloName = storyName(mate.def);
    d.bearer = mate === d.players[0] ? 0 : 1; // quem fala como 'bearer'
    d.hud.callout(t('simb.done', { name: storyName(mate.def) }), '#b48aff');
  }

  startGrab() {
    const m = floorMark(this.act.group, new THREE.RingGeometry(0.9, 1, 48), 0xd8d4e4);
    m.position.set(this.boss.pos.x, 0.07, this.boss.pos.z);
    m.scale.setScalar(DEUS.grab.r);
    this.grab = { t: 0, m, held: false, dmg: 0, tick: 0, who: this.act.carrier() };
    this.play('dm_grab');
    this.w.audio.play('chargeHum', { volume: 0.7, pitch: 0.6 });
  }
  stepGrab(dt, C) {
    const R = this.grab, X = DEUS.grab, B = this.boss, isPlayer = C !== this.d.thiago;
    R.t += dt;
    R.m.material.opacity = R.held ? 0.7 : 0.25 + 0.6 * Math.min(1, R.t / (X.windup * this.k));
    if (!R.held) {
      if (R.t < X.windup * this.k) return;
      if (!alive(C) || dist2(B.pos, C.pos) > X.r || (isPlayer && C.isInvulnerable?.())) { this.endGrab(false); return; }
      R.held = true;
      R.t = 0;
      this.time.classList.add('on');
      this.w.audio.play('ritual', { volume: 0.8, pitch: 0.5 });
      if (isPlayer) {
        this.escape = new Escape(this.act, C, { need: X.need, miss: this.tune(DEUS.hand.slips), time: DEUS.hand.time * Math.min(1.1, this.k), min: 0.48 });
        C.cancelAction?.();
        this.look(C.pos);
        this.hold(C);
        C.anim?.play('hit', { restart: true });
      }
      this.act.callout('O TEMPO PAROU', '#d8d4e4');
      if (!isPlayer || this.d.players.length > 1) this.act.hint('Bata no crânio dele para soltar!', 4);
      return;
    }
    R.tick -= dt;
    if (R.tick <= 0) {
      R.tick = 0.4;
      this.w.fx.ring(new THREE.Vector3(C.pos.x, 1.2, C.pos.z), { color: 0x6a6670, radius: 1.6, life: 0.4, vertical: true, yaw: B.yaw });
    }
    // com o Símbolo na mão de quem joga: os botões. Falhou, é arremessado e tem de sobreviver até o próximo bote
    if (R.dmg >= this.max * X.breakDmg) { this.endGrab(true); return; }
    if (isPlayer) {
      this.hold(C);
      const r = alive(C) ? this.escape.step(dt) : 'lost';
      if (!r) return;
      if (r === 'free') this.endGrab(true); else this.failGrab(C, true);
      return;
    }
    if (R.t >= X.hold) this.failGrab(C, false);
  }
  // não soltou a tempo: ele larga a pessoa longe e o bote demora a voltar
  failGrab(C, isPlayer) {
    const X = DEUS.grab, B = this.boss;
    this.fails = (this.fails || 0) + 1;
    if (!isPlayer && this.fails >= X.thiago) { this.finish('sacrificio'); return; }
    this.endGrab(false);
    this.grabCd = X.again;
    this.skipT = Math.max(this.skipT, X.again * 0.6);
    this.stunT = 1.1; // o instante de sair de perto
    this.lodo(B.pos, 20, 2);
    this.w.audio.play('drain', { volume: 0.9, pitch: 0.5 });
    if (isPlayer && alive(C)) {
      const y = B.yaw; // arremessado para a frente dele, até onde a parede deixar
      for (let k = 0; k < 8; k++) { C.pos.x += Math.sin(y) * 0.5; C.pos.z += Math.cos(y) * 0.5; resolveBody(this.act.A, C.pos, C.radius || 0.5); }
      if (!this.saved && this.d.thiago) { this.saved = true; this.act.say('thiago', tb('Solta! Corre, eu seguro ele um segundo!'), 3.5); } // na 1ª vez o Thiago chega antes do pior
      else this.golpes.hurt(C, X.fail, { stun: 0.5, sure: true });
      C.invuln = Math.max(C.invuln || 0, 1.2);
    } else this.golpes.ring({ x: B.pos.x, z: B.pos.z, to: 8, dmg: X.ring, color: 0xd8d4e4 });
    this.act.callout('ARREMESSADO', '#ff5a3a');
    this.act.hint('Ele vai tentar agarrar de novo', 5);
  }
  endGrab(broke) {
    const R = this.grab;
    freeMark(R.m);
    this.release();
    this.grabCd = DEUS.grab.cd;
    this.time.classList.remove('on');
    if (!broke) return;
    this.stunT = 2;
    this.w.audio.play('guardBreak', { volume: 0.8 });
    this.lodo(this.boss.pos, 20, 3);
    this.act.callout('SOLTOU', '#7dffb0');
  }

  // A BOMBA ACESA NO PORTADOR: ele agarra o Deus e não solta. O pavio só corre com os outros fora do círculo; quem insiste em
  // ficar é atingido e sai com o fim da vida
  ignite() {
    if (this.phase !== 'fuga') return;
    const X = DEUS.bomb, C = this.act.carrier(), B = this.boss;
    if (this.grab?.m) freeMark(this.grab.m);
    this.release();
    this.skip = null;
    this.time.classList.remove('on');
    this.phase = 'bomba';
    const m = floorMark(this.act.group, new THREE.RingGeometry(0.965, 1, 72), 0xff3a20, 0.95);
    m.position.set(B.pos.x, 0.08, B.pos.z);
    m.scale.setScalar(X.r);
    const fill = floorMark(m, new THREE.CircleGeometry(1, 64), 0xff3a20, 0.16);
    this.fuse = { t: X.fuse, wait: X.wait, beat: 0, warn: 0, m, fill };
    this.look(C.pos);
    this.guide.pos.set(B.pos.x, 0, B.pos.z);
    C.cancelAction?.();
    this.play('dm_grab');
    this.hold(C);
    C.anim?.play('hit', { restart: true });
    this.w.audio.play('chargeHum', { volume: 0.9, pitch: 1.2 });
    this.act.callout('A BOMBA ESTÁ ACESA', '#ff5a3a');
    if (this.others().length) this.act.hint('Quem não tem o Símbolo sai do círculo vermelho! O pavio espera por você', 7);
    this.d.waveObjective();
  }
  stepBomb(dt) {
    const F = this.fuse, X = DEUS.bomb, C = this.act.carrier(), B = this.boss;
    B.frozen = true;
    C.invuln = Math.max(C.invuln || 0, 0.5);
    this.hold(C);
    const near = this.others().filter((q) => dist2(q.pos, B.pos) < X.r);
    if (near.length && F.wait > 0) {
      F.wait -= dt;
      F.warn -= dt;
      if (F.warn <= 0) { F.warn = 3; this.act.callout('SAIA DO CÍRCULO!', '#ffd84a'); }
    } else F.t -= dt;
    F.fill.material.opacity = 0.12 + 0.14 * (1 - F.t / X.fuse) + 0.06 * Math.sin(this.t * 10);
    F.beat -= dt;
    if (F.beat <= 0) { F.beat = 0.22 + 0.7 * Math.max(0, F.t / X.fuse); this.w.audio.play('select', { volume: 0.8, pitch: 1.5 }); this.act.A.pulse = 1; }
    this.w.fx.burst(C.chestPos(), { count: 2, color: 0xffc060, speed: 1.6, up: 0.6, life: 0.3, size: 0.1 });
    if (F.t > 0) return;
    for (const q of near) if (q !== this.d.thiago) q.health = Math.max(1, Math.min(q.health, Math.round(q.maxHealth * X.left)));
    this.byBomb = true;
    this.finish('sacrificio');
  }
  dropFuse() { if (this.fuse) { freeMark(this.fuse.m); this.fuse = null; } }

  finish(kind) {
    this.dropFuse();
    this.act.infect(0);
    if (this.grab) freeMark(this.grab.m);
    const stopped = this.time.classList.contains('on');
    this.release();
    if (stopped) this.time.classList.add('on'); // o sacrifício acontece no tempo parado
    this.golpes.clear();
    this.skip = null;
    if (kind === 'saida') this.time.classList.remove('on');
    this.phase = 'fim';
    this.act.end(kind);
  }

  dispose() {
    this.dropFuse();
    this.endWeak();
    this.act.infect(0);
    if (this.grab?.m) freeMark(this.grab.m);
    this.release();
    for (const E of this.ghosts || []) if (E.rig) this.w.scene.remove(E.rig.root);
    for (const p of this.d.players) { const b = p.findBuff?.('aged'); if (b) b.time = 0; } // a velhice acaba com ele
    this.time.remove();
    if (this.d.thiago) this.d.thiago.errand = false;
    super.dispose();
  }
}

// ================================================================================================== OS FINAIS
export function runEnding(act, kind) {
  const { d, w } = act;
  const F = act.fight, byThiago = act.carrierIsThiago(), C = act.carrier();
  const who = byThiago ? 'thiago' : 'bearer';
  // quem sobra para contar: o jogador, o parceiro ou o Thiago
  const left = byThiago || C !== d.players[0] ? 'player' : d.players[1] ? 'team2' : d.thiago ? 'thiago' : null;
  const corpse = byThiago ? d.thiago.rig?.root : C.rig?.root;
  for (const z of [...(d.copias || [])]) if (z !== F.boss && z.alive) z.hitBy(d.player, 9999, { kind: 'assist' });
  const white = document.createElement('div');
  white.className = 'sb-cav-flash';
  (d.pveHud?.root || document.body).appendChild(white);
  act.flash = white;

  const blast = () => {
    white.classList.add('on');
    w.audio.play('explosion', { volume: 1 });
    w.audio.play('shockwave', { volume: 1, pitch: 0.6 });
    w.cameraRig?.shake?.(1, 1.6);
    F.time.classList.remove('on');
    w.after(1.6, epilogue);
  };

  const epilogue = () => {
    if (d.disposed) return;
    F.dispose();
    act.fight = null;
    act.guide = { pos: C.pos.clone(), yaw: 0, rig: null, anim: null };
    act.burning(true); // lá fora, a vila em chamas (pve/caverna.js)
    d.revivePlayers();
    d.players.forEach((p, i) => {
      p.pos.copy(at(i ? 1.3 : -0.4, 31.5));
      p.yaw = 0;
      if (p.rig) { p.rig.root.position.copy(p.pos); p.rig.root.rotation.y = 0; }
    });
    if (d.thiago) { d.thiago.pos.copy(at(0.9, 32.3)); d.thiago.yaw = 0; if (d.thiago.rig) { d.thiago.rig.root.position.copy(d.thiago.pos); d.thiago.rig.root.rotation.y = 0; } }
    const S = byThiago ? d.thiago : C; // quem levou a marca
    if (kind === 'sacrificio' && corpse) corpse.visible = false;
    white.classList.remove('on');
    const lines = [];
    if (kind === 'saida') {
      lines.push({ who, text: 'Acabou. Olha só. Dá para ver a vila daqui.' }, { who, text: 'Está quente. Engraçado. Eu achei que ia doer.' });
      if (left) lines.push({ who: left, text: 'Não. Não, não. Fica comigo. Fica!' });
    } else if (left) lines.push({ who: left, text: F.byBomb ? 'Deu tempo. Por causa de quem ficou lá dentro, deu tempo.' : 'Para ele foram décadas. Para nós, uma corrida até a porta.' });
    if (left) lines.push({ who: left, text: 'Os Luzidios queimaram todos na mesma hora. Ninguém gritou.' }, { who: left, text: 'Vamos pela floresta. E ninguém olha para trás.' });
    if (!lines.length) lines.push({ who, text: 'Agora. Que seja o último nome que este lugar come.' });
    const c = kind === 'saida' ? S.pos : (left === 'thiago' ? d.thiago.pos : d.player === C ? d.players[1]?.pos || C.pos : d.player.pos);
    const L = left === 'thiago' ? d.thiago?.pos : left === 'team2' ? d.players[1]?.pos : left ? d.player.pos : null; // quem fica
    const near = orbitShot(act, c, 0.35, 2.6, 1.5, 1.45), stay = L && L !== c ? orbitShot(act, L, -0.35, 2.6, 1.5, 1.45, [c]) : near, wide = { pos: at(-2.6, 26.8, 1.9), look: at(0.6, 38, 1.7) };
    const burnAt = kind === 'saida' ? 1 : -1;
    // no sacrifício, quem não levava a marca sai correndo da caverna que desaba, vivo
    const RUN = 1.9, run = kind === 'sacrificio' && L ? (left === 'thiago' ? d.thiago : left === 'team2' ? d.players[1] : d.player) : null, goal = run?.pos.clone();
    run?.anim?.play('run', { blend: 0, restart: true });
    cutscene(act, () => {
      const cut = new MinasCutscene(act, {
        lines,
        shots: lines.map((_, i) => (i === lines.length - 1 || i === 0 ? wide : i > 1 ? stay : near)),
        hush: run ? { 0: RUN } : {},
        onEnd: () => {
          if (corpse) corpse.visible = false;
          act.ended = kind;
          d.finishStorm(tb(kind === 'saida' ? 'SANTO BERÇO EM CHAMAS' : 'O ÚLTIMO SACRIFÍCIO'), '#ff8a3a');
        },
      });
      cut.tick = (dt, t) => {
        if (run?.rig) {
          const k = Math.min(1, t / RUN), was = cut.ran || 0;
          run.rig.root.position.set(goal.x, goal.y, goal.z - 7.5 * (1 - k));
          if (k >= 1 && was < 1) run.anim?.play('idle', { blend: 0.25, restart: true });
          if (k < 1 && Math.random() < 0.6) w.fx.burst(at((Math.random() - 0.5) * 4, lz(goal) - 7.5 * (1 - k) - 2.5, 2.6), { count: 5, color: 0x4a3c30, kind: 'smoke', speed: 1.4, up: -1.6, life: 0.9, size: 0.6, grow: 1 });
          cut.ran = k;
          run.anim?.update(dt);
        }
        if (Math.random() < 0.5) w.fx.burst(at((Math.random() - 0.5) * 5, 38.5, 0.3 + Math.random() * 2), { count: 2, color: 0xff7a20, speed: 0.8, up: 1.6, life: 0.7, size: 0.3 });
        // a marca se apaga em fogo, e ele com ela
        if (burnAt >= 0 && cut.i >= burnAt && corpse?.visible) {
          cut.fire = (cut.fire || 0) + dt;
          w.fx.burst(new THREE.Vector3(S.pos.x, 0.3 + Math.random() * 1.4, S.pos.z), { count: 3, color: Math.random() < 0.5 ? 0xff7a20 : 0xffc050, speed: 0.7, up: 1.8, life: 0.5, size: 0.28 });
          if (cut.i > burnAt) { corpse.visible = false; w.fx.burst(new THREE.Vector3(S.pos.x, 1, S.pos.z), { count: 40, color: 0x3a3634, kind: 'smoke', speed: 1, up: 0.8, life: 1.6, size: 0.5, grow: 1 }); }
        }
      };
      return cut;
    });
  };

  const G = F.guide, yaw = Math.atan2(C.pos.x - G.pos.x, C.pos.z - G.pos.z);
  if (kind === 'sacrificio') {
    // agarrado, no tempo parado: para ele passam décadas; para os outros, a corrida até a saída
    cutscene(act, () => {
      const cut = new MinasCutscene(act, {
        lines: F.byBomb ? [
          { who, text: 'Você me marcou para me achar em qualquer lugar. Achou.' },
          { who, text: 'Para o tempo. Pode parar. Em mim ele já não pega.' },
          { who, text: left ? 'Corre e não olha para trás! Eu seguro ele!' : 'Isto é pelo Kenan.' },
          { who, text: 'Pronto. Agora.' },
        ] : [
          { who, text: 'Ele parou tudo. Só eu e ele. Vocês estão correndo tão devagar.' },
          { who, text: 'Já contei uns dez invernos. O meu cabelo ficou branco. Vocês deram três passos.' },
          { who, text: 'Sem pressa. Eu espero vocês saírem.' },
          { who, text: 'Pronto. Agora.' },
        ],
        shots: [
          orbitShot(act, C.pos, yaw + 1.2, 3.2, 1.6, 1.5, [G.pos]), orbitShot(act, C.pos, yaw - 1, 2.2, 1.5, 1.45, [G.pos]),
          orbitShot(act, G.pos, yaw + 0.9, 5.5, 1.2, 2.2), orbitShot(act, C.pos, yaw + 0.5, 1.9, 1.5, 1.5, [G.pos]),
        ],
        beats: { 1: () => w.audio.play('heartbeat', { volume: 1, pitch: 0.6 }), 3: () => w.audio.play('select', { volume: 1, pitch: 0.6 }) },
        onEnd: blast,
      });
      cut.tick = () => { if (Math.random() < 0.2) w.fx.burst(new THREE.Vector3(C.pos.x, 1.9, C.pos.z), { count: 1, color: 0xd8d8dc, speed: 0.3, up: 0.4, life: 1.4, size: 0.12 }); };
      return cut;
    });
    return;
  }
  cutscene(act, () => new MinasCutscene(act, {
    lines: [
      { who, text: 'Longe o bastante. Ele ainda vem andando. Nem agora ele corre.' },
      { who, text: 'Pelo Kenan. Pela Mariana. Por todo mundo que contou os dias aí dentro.' },
    ],
    shots: [{ pos: at(-1.6, 36.4, 1.7), look: at(0, 20, 1.6) }, orbitShot(act, C.pos, Math.PI + 0.4, 2.2, 1.5, 1.5)],
    beats: { 1: () => w.audio.play('select', { volume: 1, pitch: 0.6 }) },
    onEnd: blast,
  }));
}

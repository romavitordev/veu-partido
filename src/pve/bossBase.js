import * as THREE from 'three';
import { buildModel, isModelLoaded } from '../models/index.js';
import { Animator } from '../anim/Animator.js';
import { tPhrase } from '../i18n/index.js';
import { resolveBody } from '../combat/positioning.js';
import { alive, dist2 } from './cavernaGolpes.js';

// A BASE DAS LUTAS DE CHEFE de Santo Berço (a caverna e o Hotel): a raiva pela dificuldade, o tempo de aviso, a troca para
// cena e o BossFight. Este arquivo NÃO importa nada das fases: caverna.js, minas.js, vila.js e hotel.js se importam em
// círculo, e uma classe que herda (`extends BossFight`) precisa da base pronta antes de tudo.
const tb = (text) => tPhrase('sb3.', text);

// A AGRESSIVIDADE das criaturas das Minas (dono, 2026-12-18: "devem ser mais agressivas, não se trata de quantidade e sim
// dificuldade… não estou vendo muita diferença na dificuldade normal para aniquilação"). Por cima da vida e do dano da
// dificuldade: dmg: o dano dos golpes; cd: a espera entre eles; windup: o aviso antes de bater; speed: o passo; chain: a
// chance de emendar outro golpe logo depois. Nos golpes próprios do Succ
// e do Minerador (pve/minasFights.js): pct = o dano deles (fração da vida), every = o intervalo. PROPOSTA: os números.
// Medido com a CPU Difícil no nível 1, a 1ª onda da sala verde (vida perdida): Fácil 4%, Normal 16% (antes 9%), Difícil 33%,
// Super Difícil ~110%, Aniquilação ~170% (antes 37%)
export const CAVE_RAGE = {
  easy: { dmg: 1.2, cd: 1, windup: 1.1, speed: 1, chain: 0, pct: 0.8, every: 1.15 },
  normal: { dmg: 1.6, cd: 0.8, windup: 0.95, speed: 1.08, chain: 0.1, pct: 1, every: 1 },
  hard: { dmg: 1.7, cd: 0.7, windup: 0.85, speed: 1.16, chain: 0.18, pct: 1.2, every: 0.85 },
  superhard: { dmg: 1.8, cd: 0.6, windup: 0.75, speed: 1.25, chain: 0.26, pct: 1.35, every: 0.74 },
  annihilation: { dmg: 1.9, cd: 0.5, windup: 0.65, speed: 1.35, chain: 0.35, pct: 1.5, every: 0.62 },
};
export const caveRage = (d) => CAVE_RAGE[d?.run?.difficulty] || CAVE_RAGE.normal;

// os dois CHEFES já têm muita vida e golpes próprios: nos golpes comuns a agressividade entra mais leve
export const bossRage = (R) => ({ ...R, dmg: 1 + (R.dmg - 1) * 0.35, cd: 1 - (1 - R.cd) * 0.6, chain: R.chain * 0.5 });

// deixa uma criatura no ponto da dificuldade (os números são só dela: combat/lodoBeasts.js copia os golpes em cada uma)
export function enrage(z, R) {
  const C = { ...z.cfg, speed: z.cfg.speed * R.speed, attacks: {} };
  for (const [k, a] of Object.entries(z.cfg.attacks)) {
    const cut = a.windup * (1 - R.windup); // tudo o que vem depois do aviso adianta junto
    C.attacks[k] = { ...a, damage: Math.round(a.damage * R.dmg), cd: a.cd * R.cd, windup: a.windup - cut, recovery: a.recovery * (0.5 + R.cd * 0.5) };
    if (a.hits) C.attacks[k].hits = a.hits.map((h) => h - cut);
    if (a.grabAt) C.attacks[k].grabAt = a.grabAt - cut;
    if (a.squeeze) C.attacks[k].squeeze = Math.round(a.squeeze * R.dmg);
    if (a.release) C.attacks[k].release = Math.round(a.release * R.dmg);
  }
  z.cfg = C;
  z.rage = R; // os golpes próprios do Succ e do Minerador leem daqui
  const end = z.endAttack.bind(z);
  z.endAttack = () => { end(); if (Math.random() < R.chain) for (const k in z.cds) z.cds[k] = Math.min(z.cds[k], 0.12); };
  return z;
}

// o tempo de aviso pela dificuldade: Normal = 1 (warnMult 0,9); Fácil ~1,4; Aniquilação 0,5 (antes 0,67: "não estou vendo
// muita diferença na dificuldade", dono, 2026-12-18)
export const warnK = (d) => Math.max(0.45, Math.min(1.3, d?.diff?.warnMult ?? 0.9)) / 0.9;

// A DIFICULDADE DESTES DOIS (dono, 2026-12-23, depois de jogar no Super Difícil: "tive que reviver duas vezes pra chegar no Deus
// da Morte e já morrer no começo"). Medido com o robô (src/dev/cavernaBot.js): 9 quedas no Ferreiro. Os golpes próprios já tiram
// uma fração grande da vida, então a dificuldade pesa menos neles do que nas criaturas das Minas. PROPOSTA: os números
export const cavernaRage = (d) => {
  const R = bossRage(caveRage(d)), soft = (v, k) => (v > 1 ? 1 + (v - 1) * k : v);
  return { ...R, pct: soft(R.pct, 0.4), every: R.every < 1 ? 1 - (1 - R.every) * 0.5 : R.every, windup: R.windup < 1 ? 1 - (1 - R.windup) * 0.6 : R.windup };
};
export const calmWarn = (k) => (k < 1 ? 1 - (1 - k) * 0.7 : k); // os avisos também encurtam menos

// abre uma cena assim que a conversa da vez (subir de nível, outra fala) terminar
export function cutscene(act, make) {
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
export function body(act, model, pos, yaw, height = 0, dress = null) {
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
export function place(G) {
  if (!G.rig) return;
  G.rig.root.position.copy(G.pos);
  G.rig.root.rotation.y = G.yaw;
}

export class BossFight {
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

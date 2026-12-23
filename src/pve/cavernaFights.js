// AS LUTAS E OS FINAIS DA CAVERNA CENTRAL (pve/caverna.js; docs/SANTO-BERCO-FASE.md D6, D11, D25 e D27).
// O FERREIRO implora pela vila (cânone), luta e, pela metade da vida, implora de novo; o talho dele avisa com faixas no chão.
// O DEUS DA MORTE se refaz de tudo: não cai na mão. Aguentando ou batendo até o piso, o KENAN enlouquece com os explosivos,
// joga um nele e morre. Aí o portador do Símbolo leva o DETONADOR até a boca da caverna, com o Deus andando atrás (nunca
// corre: para o tempo e já está perto). Agarrado: quem bate no crânio solta; se ninguém soltar, o portador fica no tempo
// parado e detona com ele (sacrifício). Se chegar à boca, a explosão pega só o Deus (saída) — e o portador, ligado ao
// Santo, morre junto com o Santo Berço. PROPOSTA: os números e as falas.
import * as THREE from 'three';
import { buildModel, isModelLoaded } from '../models/index.js';
import { Animator } from '../anim/Animator.js';
import { t, tPhrase } from '../i18n/index.js';
import { resolveBody } from '../combat/positioning.js';
import { MinasCutscene, orbitShot as orbit, warnK } from './minasFights.js';
import { bossRage, caveRage, enrage } from './minas.js';
import { at, CAVERNA, TENT } from './caverna.js';

const tb = (text) => tPhrase('sb3.', text);
const lz = (p) => p.z - CAVERNA.origin.z; // o z local (lido na hora: caverna.js e este arquivo se importam)

export const FERREIRO = {
  plea: 0.5, // implora de novo nesta fração da vida
  strike: { first: 4, every: 6.5, windup: 1.0, lock: 0.65, recover: 0.7, len: 11, half: 0.95, dmg: 0.2, near: 12 },
  fury: { speed: 1.15, every: 0.7, fan: [-0.5, 0, 0.5] }, // depois do pedido: três talhos em leque
};
export const DEUS = {
  height: 3.7,
  floor: 0.35, time: 80,          // a luta "sem fim": até este piso de vida, ou este tempo (s)
  regen: { every: 8, amount: 0.07 },
  walk: 2.7, slow: 0.35, slowT: 0.8, // (fuga) o passo dele; apanhando, anda mais devagar
  skip: { first: 6, every: 8.5, windup: 1.1, leave: 5.5, min: 8 }, // para o tempo e reaparece a `leave` m do portador
  grab: { r: 2.7, windup: 0.8, hold: 4.5, breakDmg: 0.045, cd: 5 },
};

// os planos de câmera daqui desviam também dos tentáculos do coração (da base até onde o arco passa da altura da câmera)
const orbitShot = (act, c, yaw, dist, h, lookH, avoid = []) => orbit(act, c, yaw, dist, h, lookH, [...avoid, ...TENT.flatMap(([x, z]) => [at(x, z), at(x * 0.78, z * 0.78 - 8.4)])]);

const alive = (p) => p && p.state !== 'ko';
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function floorMark(group, geo, color) {
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
  m.renderOrder = 3;
  group.add(m);
  return m;
}
function freeMark(m) {
  if (!m) return;
  m.parent?.remove(m);
  m.geometry.dispose();
  m.material.dispose();
}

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
function body(act, model, pos, yaw, height = 0) {
  const G = { pos: pos.clone(), yaw, rig: null, anim: null, clip: '' };
  if (isModelLoaded(model)) {
    G.rig = buildModel(model);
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
    this.k = warnK(this.d);
    this.boss = null;
    this.done = false;
  }

  spawn(type, name, G) {
    const B = this.d.spawnFoe(type, G.pos.clone());
    enrage(B, bossRage(caveRage(this.d)));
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

  play(name) { const G = this.guide; if (G.anim && G.clip !== name) { G.clip = name; G.anim.play(name, { blend: 0.12, restart: true }); } }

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
    const pos = lz(p) > -32 ? at(0, -44) : at(0, -28.5);
    this.guide = act.guide = body(act, 'ferreiro', pos, Math.atan2(p.x - pos.x, p.z - pos.z));
    this.strikeT = FERREIRO.strike.first;
    this.marks = [];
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

  start() {
    const B = this.spawn('ferreiroChefe', 'O FERREIRO', this.guide);
    const destroyed = B.onDestroyed;
    B.onDestroyed = () => { destroyed(); this.boss = null; if (!this.done) this.death(); };
    this.act.callout('O FERREIRO', '#ff8a3a');
    this.act.hint('As faixas no chão mostram o talho: saia de cima delas', 7);
    this.d.waveObjective();
  }

  guideFor(T) { return T === this.act.kenan ? (this.act.steer(T.pos, at(-12.5, -34)) || at(-12.5, -34)) : null; }
  target() { return null; }

  update(dt) {
    const G = this.guide, B = this.boss;
    if (G.anim) { G.anim.speed = 1; G.anim.update(dt); }
    if (!B) return;
    if (!B.alive || B.state === 'die') { this.clear(); this.play('ko'); return; }
    if (!this.pleaded && B.hp <= this.max * FERREIRO.plea && !this.strike && !this.d.dialogue) { this.plea(); return; }
    const moved = dist2(B.pos, G.pos) > 0.01;
    G.pos.set(B.pos.x, 0, B.pos.z);
    if (this.strike) this.stepStrike(dt);
    else {
      G.yaw = B.yaw;
      this.play(B.state === 'attack' && B.atk ? (B.atk.name === 'pounce' ? 'dash_slash' : 'slash_h') : B.flash > 0 ? 'stagger' : moved ? 'walk' : 'idle');
      this.strikeT -= dt;
      const n = this.act.nearestPlayer(B.pos);
      if (this.strikeT <= 0 && B.state === 'chase' && n.p && n.d < FERREIRO.strike.near) this.startStrike(n.p);
    }
    place(G);
  }

  startStrike(p) {
    const X = FERREIRO.strike;
    this.boss.frozen = true;
    this.strike = { t: 0, p, hit: false };
    this.guide.yaw = Math.atan2(p.pos.x - this.guide.pos.x, p.pos.z - this.guide.pos.z);
    this.marks = (this.pleaded ? FERREIRO.fury.fan : [0]).map((a) => {
      const geo = new THREE.PlaneGeometry(X.half * 2, X.len);
      const m = floorMark(this.act.group, geo, 0xff3a20);
      geo.translate(0, 0, X.len / 2);
      m.userData.a = a;
      return m;
    });
    this.play('charge');
    this.w.audio.play('chargeHum', { volume: 0.6 });
  }
  stepStrike(dt) {
    const X = FERREIRO.strike, S = this.strike, G = this.guide, wind = X.windup * this.k;
    S.t += dt;
    if (S.t < wind * X.lock && alive(S.p)) G.yaw = Math.atan2(S.p.pos.x - G.pos.x, S.p.pos.z - G.pos.z);
    this.boss.yaw = G.yaw;
    for (const m of this.marks) {
      m.position.set(G.pos.x, 0.07, G.pos.z);
      m.rotation.y = G.yaw + m.userData.a;
      m.material.opacity = S.t < wind ? 0.22 + 0.4 * (S.t / wind) : Math.max(0, 0.6 - (S.t - wind) * 2);
    }
    if (!S.hit && S.t >= wind) {
      S.hit = true;
      this.play('slash_finisher');
      this.w.audio.play('slashFinal', { volume: 0.9 });
      this.w.cameraRig?.shake?.(0.25, 0.3);
      for (const m of this.marks) {
        const a = G.yaw + m.userData.a, sx = Math.sin(a), cz = Math.cos(a);
        for (let k = 1.5; k < X.len; k += 1.6) this.w.fx.burst(new THREE.Vector3(G.pos.x + sx * k, 0.3, G.pos.z + cz * k), { count: 5, color: 0xff8a30, speed: 2.6, up: 1.6, life: 0.4, size: 0.2 });
        for (const p of this.d.players) {
          if (!alive(p) || p.isInvulnerable?.() || S.struck?.has(p)) continue;
          const dx = p.pos.x - G.pos.x, dz = p.pos.z - G.pos.z, f = dx * sx + dz * cz;
          if (f < 0 || f > X.len || Math.abs(dx * cz - dz * sx) > X.half + 0.25) continue;
          (S.struck ||= new Set()).add(p);
          p.takeDamage(Math.round(p.maxHealth * X.dmg * (this.boss.rage?.pct || 1)));
          if (p.stun) p.stun(0.5, 'stagger');
        }
      }
    }
    if (S.t >= wind + X.recover) {
      this.clear();
      this.strikeT = X.every * (this.boss.rage?.every || 1) * (this.pleaded ? FERREIRO.fury.every : 1);
      this.boss.frozen = false;
    }
  }
  clear() { for (const m of this.marks) freeMark(m); this.marks = []; this.strike = null; }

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
          this.strikeT = 1.5;
          this.act.callout('O FERREIRO NÃO RECUA', '#ff4a2a');
        },
      });
    });
  }

  death() {
    this.clear();
    const G = this.guide;
    this.act.deadAt = { pos: G.pos.clone(), yaw: G.yaw };
    this.play('ko');
    for (let k = 0; k < 30; k++) G.anim?.update(0.1); // a cena já abre com ele no chão
    cutscene(this.act, () => {
      this.face(G.pos, 3.2);
      const cut = new MinasCutscene(this.act, {
        lines: [
          { who: 'ferreiro', text: 'Apaguem... a forja. Alguém tem que apagar a forja.' },
          { who: 'kenan', text: 'Adeus, Miguel. Ei. O lodo. Por que o lodo está indo para ele?' },
        ],
        shots: [orbitShot(this.act, G.pos, G.yaw + 0.6, 3.4, 1.9, 0.4, crowd(this.act)), orbitShot(this.act, G.pos, G.yaw - 0.5, 5.5, 2.2, 0.8, crowd(this.act))],
        beats: { 1: () => { this.w.audio.play('drain', { volume: 1, pitch: 0.6 }); this.w.cameraRig?.shake?.(0.3, 1); } },
        onEnd: () => this.act.startDeus(false),
      });
      // o lodo da sala escorre para o corpo
      cut.tick = () => {
        if (cut.i < 1) return;
        const a = Math.random() * 6.28, r = 1 + Math.random() * 4;
        this.lodo({ x: G.pos.x + Math.sin(a) * r, z: G.pos.z + Math.cos(a) * r }, 2, 0.2);
      };
      return cut;
    });
  }

  dispose() { this.clear(); super.dispose(); }
}

// ================================================================================================== O DEUS DA MORTE
export class DeusFight extends BossFight {
  constructor(act, { resumed = false } = {}) {
    super(act);
    const D = act.deadAt || { pos: at(0, -31), yaw: 0 };
    this.guide = act.guide = body(act, 'deus_morte', D.pos, D.yaw, DEUS.height);
    this.phase = 'nasce';
    this.t = 0;
    this.regenT = DEUS.regen.every;
    this.slowT = 0;
    this.time = document.createElement('div'); // o tempo parado: a cor some da tela
    this.time.className = 'sb-cav-time';
    (this.d.pveHud?.root || document.body).appendChild(this.time);
    if (resumed) { this.start(); return; }
    const G = this.guide, base = G.rig ? G.rig.root.scale.clone() : null;
    if (base) G.rig.root.scale.copy(base).multiplyScalar(0.3);
    cutscene(act, () => {
      const p = this.d.player.pos;
      const yaw = G.yaw = Math.atan2(p.x - G.pos.x, p.z - G.pos.z);
      this.face(G.pos, 5);
      place(G);
      const cut = new MinasCutscene(act, {
        anim: 'idle',
        lines: [
          { who: 'player', text: 'Isso não é mais o Ferreiro.' },
          { who: 'kenan', text: 'É ele. O que eles rezam. O Santo sem o coração em volta.' },
          { who: 'player', text: 'Atirem nele até ele parar!' },
        ],
        shots: [[0.5, 6.5, 1.1, 1.8], [-0.2, 5, 0.9, 2.9], [0.9, 7.5, 2.4, 2]].map(([a, far, h, look]) => orbitShot(act, G.pos, yaw + a, far, h, look, crowd(act))),
        onEnd: () => { if (base) G.rig.root.scale.copy(base); this.start(); },
      });
      this.w.audio.play('scream', { volume: 0.8, pitch: 0.4 });
      cut.tick = (dt, t) => {
        const k = Math.min(1, t / 2.4);
        if (base) G.rig.root.scale.copy(base).multiplyScalar(0.3 + 0.7 * k * k * (3 - 2 * k));
        if (k < 1) this.lodo(G.pos, 3, 0.5 + k * 2);
      };
      return cut;
    });
  }

  start() {
    const B = this.spawn('deusMorteChefe', 'O DEUS DA MORTE', this.guide);
    const hit = B.hitBy.bind(B);
    // não morre na mão: a vida para no piso; e quem bate no crânio durante o agarrão solta o portador
    B.hitBy = (who, dmg, info) => {
      const cap = Math.max(0, B.hp - this.floor());
      if (this.grab?.held && who !== this.act.carrier()) this.grab.dmg += dmg;
      this.slowT = DEUS.slowT;
      return hit(who, Math.min(dmg, cap), info);
    };
    this.phase = 'luta';
    this.act.callout('O DEUS DA MORTE', '#c8c4d4');
    this.d.waveObjective();
  }
  floor() { return this.max * (this.phase === 'luta' ? DEUS.floor : 0.1); }

  objective() {
    if (this.phase === 'detonador') return tb('Quem tem o Símbolo pega o detonador');
    if (this.phase === 'fuga') return tb(this.act.carrierIsThiago() ? 'Proteja o Thiago até a boca da caverna' : 'Leve o detonador até a boca da caverna');
    return tb('Resista ao Deus da Morte');
  }
  target() {
    if (this.phase === 'detonador') return this.item?.pos || null;
    return this.phase === 'fuga' ? at(0, CAVERNA.exitZ + 1) : null;
  }
  items(p) { return this.phase === 'detonador' && this.item && !this.act.carrierIsThiago() && p === this.act.carrier() ? [this.item] : []; }

  // quem anda com o grupo: o Kenan fica longe; o Thiago com o Símbolo vai ao detonador e depois à saída
  guideFor(T) {
    if (T === this.act.kenan) return this.act.steer(T.pos, at(-12.5, -36)) || at(-12.5, -36);
    if (!T.errand) return null;
    if (this.grab?.held || this.blocked(T)) return T.pos.clone();
    const goal = this.phase === 'detonador' ? this.item.pos : at(0, CAVERNA.exitZ + 1.5);
    return this.act.steer(T.pos, goal) || goal;
  }
  blocked(T) { return (this.d.copias || []).some((z) => z !== this.boss && z.alive && z.state !== 'die' && dist2(z.pos, T.pos) < 1.7); }

  update(dt) {
    const G = this.guide, B = this.boss;
    if (G.anim) { G.anim.speed = this.grab?.held ? 0.15 : 1; G.anim.update(dt); }
    if (!B || this.done) return;
    this.t += dt;
    this.slowT = Math.max(0, this.slowT - dt);
    if (this.phase === 'luta') {
      this.regenT -= dt;
      if (this.regenT <= 0) {
        this.regenT = DEUS.regen.every;
        if (B.hp < this.max * 0.97) {
          B.hp = Math.min(this.max, B.hp + this.max * DEUS.regen.amount);
          this.lodo(B.pos, 18, 1.8);
          this.w.audio.play('rebirth', { volume: 0.5, pitch: 0.7 });
          if (!this.told) { this.told = true; this.act.callout('ELE SE REFAZ', '#c8c4d4'); this.act.say('kenan', tb('Não adianta! Ele costura tudo de volta! Eu vi! Trinta e seis anos vendo!'), 5); }
        }
      }
      if (B.hp <= this.floor() + 1 || this.t > DEUS.time) { this.madness(); return; }
      const moved = dist2(B.pos, G.pos) > 0.004;
      G.pos.set(B.pos.x, 0, B.pos.z);
      G.yaw = B.yaw;
      this.play(B.state === 'attack' && B.atk ? (B.atk.name === 'pounce' ? 'dm_stomp' : 'dm_hook') : moved ? 'dm_walk' : 'idle_hunch');
    } else if (this.phase === 'detonador' || this.phase === 'fuga') this.chase(dt);
    place(G);
  }

  // O KENAN ENLOUQUECE (cânone, D25): a dinamite toda, aos risos. Só cai depois de jogar
  madness() {
    this.phase = 'kenan';
    const B = this.boss, G = this.guide, act = this.act, K = act.kenan;
    B.frozen = true;
    for (const z of this.d.copias || []) if (z !== B && z.alive) z.hitBy(this.d.player, 9999, { kind: 'assist' });
    if (K) K.posed = true; // as poses dele são da cena
    cutscene(act, () => {
      this.face(G.pos, 6);
      this.play('idle_hunch');
      const from = at(-7, -30), yaw = Math.atan2(G.pos.x - from.x, G.pos.z - from.z);
      if (K) { K.pos.copy(from); K.yaw = yaw; K.rig?.root.position.copy(from); if (K.rig) K.rig.root.rotation.y = yaw; }
      const kp = K ? K.pos : from;
      let blown = false;
      const cut = new MinasCutscene(act, {
        lines: [
          { who: 'kenan', text: 'Trinta e seis anos contando os tijolos. Sabe quantos são? Nenhum! É tudo almofada!' },
          { who: 'player', text: 'Kenan, larga isso. Kenan!' },
          { who: 'kenan', text: 'Mariana, tampa o ouvido!' },
          { who: 'kenan', text: 'O detonador... quem tem a marca. Só ela aguenta o tempo dele. Vão...' },
        ],
        shots: [
          orbitShot(act, kp, yaw + 0.4, 2.3, 1.45, 1.4, [G.pos]), orbitShot(act, this.d.player.pos, this.d.player.yaw + 0.5, 2.6, 1.5, 1.35, [G.pos, kp]),
          orbitShot(act, kp, yaw + Math.PI - 0.5, 4.5, 2, 1.5), orbitShot(act, kp, yaw + 0.8, 2.4, 1.3, 0.4, [G.pos]),
        ],
        beats: {
          0: () => { K?.anim?.play('victory', { restart: true }); this.w.audio.play('heartbeat', { volume: 0.9, pitch: 1.3 }); },
          2: () => { K?.anim?.play('throw_r', { restart: true }); },
          3: () => {
            blown = true;
            this.blast(G.pos, 1.3);
            this.play('dm_hit');
            K?.anim?.play('ko', { restart: true });
          },
        },
        onEnd: () => { if (!blown) this.blast(G.pos, 1); this.afterMadness(from); },
      });
      cut.tick = (dt) => { K?.anim?.update(dt); };
      return cut;
    });
  }
  blast(pos, size) {
    this.w.audio.play('explosion', { volume: 1 });
    this.w.cameraRig?.shake?.(0.6, 0.8);
    const c = new THREE.Vector3(pos.x, 1.6, pos.z);
    this.w.fx.burst(c, { count: 50, color: 0xff8a30, speed: 7 * size, life: 0.6, size: 0.55 * size });
    this.w.fx.burst(c, { count: 36, color: 0x2a221e, kind: 'smoke', speed: 3.2, up: 1.4, life: 1.6, size: 1.2, grow: 1 });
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
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.24), new THREE.MeshStandardMaterial({ color: 0x3a3630, roughness: 0.6 }));
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a20 }));
    l.position.set(0, 0.07, 0.06);
    box.add(b, l);
    const spot = from.clone().add(new THREE.Vector3(1.1, 0, 0.5));
    box.position.copy(spot).setY(0.12);
    act.group.add(box);
    this.box = box;
    this.item = act.hold(spot, tb('Segure: pegar o detonador'), 0.6, () => this.take());
    if (act.carrierIsThiago()) { this.d.thiago.errand = true; act.say('thiago', tb('O Símbolo está comigo. O detonador também tem que estar.'), 5); }
    act.callout('PEGUEM O DETONADOR', '#ff5a3a');
    this.grabCd = 6; // um respiro: atordoado com a explosão
    this.skipT = DEUS.skip.first;
    this.stunT = 4;
    this.rockT = 2;
    this.d.waveObjective();
  }

  take() {
    if (this.phase !== 'detonador') return;
    this.phase = 'fuga';
    this.act.group.remove(this.box);
    this.skipT = DEUS.skip.first;
    this.w.audio.play('confirm', { volume: 0.7 });
    this.act.callout('PARA A BOCA DA CAVERNA', '#ff5a3a');
    this.act.hint(this.act.carrierIsThiago() ? 'Abra caminho para o Thiago; se o Deus da Morte agarrar, bata nele' : 'Não deixe que ele agarre você; saia do círculo quando ele parar', 8);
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
    if (this.stunT > 0) { this.stunT -= dt; this.play('dm_hit'); return; }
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
      this.skipT = X.skip.every * (B.rage?.every || 1);
      this.time.classList.remove('on');
      const to = act.along(B.pos, cp, X.skip.leave);
      if (to) {
        this.lodo(B.pos, 24, 1.4);
        B.pos.set(to.x, 0, to.z);
        this.lodo(B.pos, 24, 1.4);
        this.w.audio.play('blink', { volume: 0.8, pitch: 0.6 });
      }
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
    d.simboloName = mate.def.name;
    d.bearer = mate === d.players[0] ? 0 : 1; // quem fala como 'bearer'
    d.hud.callout(t('simb.done', { name: mate.def.name }), '#b48aff');
  }

  startGrab() {
    const m = floorMark(this.act.group, new THREE.RingGeometry(0.9, 1, 48), 0xd8d4e4);
    m.position.set(this.boss.pos.x, 0.07, this.boss.pos.z);
    m.scale.setScalar(DEUS.grab.r);
    this.grab = { t: 0, m, held: false, dmg: 0, tick: 0 };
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
      if (isPlayer) { R.buff = { type: 'cavernaTempo', name: tb('TEMPO PARADO'), time: 30, duration: 30, speedMult: 0.02 }; C.addBuff(R.buff); }
      this.grabs = (this.grabs || 0) + 1;
      this.act.callout('O TEMPO PAROU', '#d8d4e4');
      if (!isPlayer || this.d.players.length > 1) this.act.hint('Bata no crânio dele para soltar!', 4);
      return;
    }
    R.tick -= dt;
    if (R.tick <= 0) {
      R.tick = 0.4;
      if (isPlayer && C.stun) C.stun(0.5, 'stagger');
      this.w.fx.ring(new THREE.Vector3(C.pos.x, 1.2, C.pos.z), { color: 0x6a6670, radius: 1.6, life: 0.4, vertical: true, yaw: B.yaw });
    }
    // sozinho e com o Símbolo: o Thiago solta uma vez. Na segunda, ninguém chega a tempo
    const saved = isPlayer && this.d.thiago && this.grabs === 1 && R.t > 2.4;
    if (saved) this.act.say('thiago', tb('Solta! Corre, eu seguro ele um segundo!'), 3.5);
    if (saved || R.dmg >= this.max * X.breakDmg) { this.endGrab(true); return; }
    if (R.t >= X.hold) this.finish('sacrificio');
  }
  endGrab(broke) {
    const R = this.grab;
    freeMark(R.m);
    if (R.buff) R.buff.time = 0;
    this.grab = null;
    this.grabCd = DEUS.grab.cd;
    this.time.classList.remove('on');
    if (!broke) return;
    this.stunT = 2;
    this.w.audio.play('guardBreak', { volume: 0.8 });
    this.lodo(this.boss.pos, 20, 3);
    this.act.callout('SOLTOU', '#7dffb0');
  }

  finish(kind) {
    if (this.grab) { freeMark(this.grab.m); if (this.grab.buff) this.grab.buff.time = 0; this.grab = null; }
    this.skip = null;
    if (kind === 'saida') this.time.classList.remove('on');
    this.phase = 'fim';
    this.act.end(kind);
  }

  dispose() {
    if (this.grab) { freeMark(this.grab.m); if (this.grab.buff) this.grab.buff.time = 0; this.grab = null; }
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
    } else if (left) lines.push({ who: left, text: 'Para ele foram décadas. Para nós, uma corrida até a porta.' });
    if (left) lines.push({ who: left, text: 'Os Luzidios queimaram todos na mesma hora. Ninguém gritou.' }, { who: left, text: 'Vamos pela floresta. E ninguém olha para trás.' });
    if (!lines.length) lines.push({ who, text: 'Agora. Que seja o último nome que este lugar come.' });
    const c = kind === 'saida' ? S.pos : (left === 'thiago' ? d.thiago.pos : d.player === C ? d.players[1]?.pos || C.pos : d.player.pos);
    const L = left === 'thiago' ? d.thiago?.pos : left === 'team2' ? d.players[1]?.pos : left ? d.player.pos : null; // quem fica
    const near = orbitShot(act, c, 0.35, 2.6, 1.5, 1.45), stay = L && L !== c ? orbitShot(act, L, -0.35, 2.6, 1.5, 1.45, [c]) : near, wide = { pos: at(-2.6, 26.8, 1.9), look: at(0.6, 38, 1.7) };
    const burnAt = kind === 'saida' ? 1 : -1;
    cutscene(act, () => {
      const cut = new MinasCutscene(act, {
        lines,
        shots: lines.map((_, i) => (i === lines.length - 1 || (i === 0 && kind === 'saida') ? wide : i > 1 ? stay : near)),
        onEnd: () => {
          if (corpse) corpse.visible = false;
          act.ended = kind;
          d.finishStorm(tb(kind === 'saida' ? 'SANTO BERÇO EM CHAMAS' : 'O ÚLTIMO SACRIFÍCIO'), '#ff8a3a');
        },
      });
      cut.tick = (dt, t) => {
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
        lines: [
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

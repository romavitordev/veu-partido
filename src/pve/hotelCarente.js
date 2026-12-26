// O CARENTE NO HOTEL: a cena da porta e a luta no saguão, no escuro (a missão: pve/hotel.js; o corpo: tools/blender/char_carente.py
// e char_carente_menino.py). CÂNONE dos poderes (wiki, O Carente): as Garras de Sangue, o Ferrão da boca e a Sugada Mortal, o
// Tentáculo de chicote e a Rasteira, os Braços Demais, a Forma Infantil (encolhe para fugir e explode ao crescer), o abraço de
// "Você é Minha Mamãe?" que paralisa e só Energia solta, e a Regeneração abaixo de metade da vida, que dano de Energia encerra.
// PROPOSTA: os números, o assoalho que cede e a regeneração que também para um pouco enquanto ele apanha (sem ninguém de
// Energia no grupo a luta não teria fim).
import * as THREE from 'three';
import { resolveBody } from '../combat/positioning.js';
import { INTERIORS } from './vilaInteriors.js';
import { quartoX } from './hotelSalas.js';
import { MinasCutscene } from './minasFights.js';
import { BossFight, body, cutscene, place } from './bossBase.js';
import { alive, dist2, Escape, Golpes } from './cavernaGolpes.js';

export const CARENTE = {
  first: 2.4, every: 2.5, fury: 0.72, // o 1º golpe próprio, o intervalo, e o quanto encurta abaixo de metade da vida
  open: 1.35,                         // o golpe nele durante a brecha
  ferrao: { windup: 0.85, lock: 0.7, len: 9, half: 0.75, speed: 24, dmg: 0.17, suck: 0.035, stuck: 1.5 },
  chicote: { n: 3, windup: 0.62, gap: 0.42, len: 8.5, half: 0.7, dmg: 0.1 },
  rasteira: { windup: 0.8, to: 9, speed: 8.5, dmg: 0.09, stun: 0.9, gap: 0.62 },
  salto: { windup: 1.0, r: 2.5, dmg: 0.2, ring: 6.5, ringDmg: 0.08, recover: 1.1 },
  bracos: { windup: 1.05, r: 3.6, hits: 4, gap: 0.2, dmg: 0.075, recover: 1.5 },
  crianca: { shrink: 0.7, speed: 6.4, time: 5, reach: 1.05, taken: 1.25, need: 4, slips: { easy: 3, normal: 2, hard: 2, superhard: 2, annihilation: 1 }, press: 1.15, breakDmg: 0.03, dmg: 0.22, suck: 0.06, grow: 0.9, r: 3.3, burst: 0.18, stun: 2.6 },
  regen: { at: 0.5, perSec: 0.011, quiet: 1.4 },
};
const ALTURA = 1.42; // a forma infantil
const energia = (who, info) => info?.element === 'energia' || ((info?.kind === 'melee' || info?.kind === 'ranged') && who?.findBuff?.('curse')?.element === 'energia') || ((info?.kind === 'ability' || info?.kind === 'special') && !info.element && who?.def?.element === 'energia');

export class CarenteFight extends BossFight {
  constructor(act, { id, who }) {
    super(act);
    const H = this.hotel = this.d.vila.hotel;
    H.emCima = true;
    this.eyes = new THREE.PointLight(0xff3020, 0, 7, 1.5); // o vermelho dele no escuro
    this.w.scene.add(this.eyes);
    const O = INTERIORS.hotel_alto.origin, cx = O.x + quartoX(id), cz = O.z + 1.5, P = H.salas.alto.portas[id];
    this.who = this.d.players[who] || this.d.player;
    // a criança parada no corredor, de frente para o quarto; quem abriu, a dois passos da porta
    const M = this.menino = body(act, 'carente_menino', new THREE.Vector3(cx, 0, cz + 0.95), Math.PI, ALTURA);
    const C = this.corpo = body(act, 'carente', new THREE.Vector3(cx, 0, cz + 1.75), Math.PI);
    this.limbs = C.rig?.carente || null;
    if (C.rig) C.rig.root.visible = false;
    this.guide = act.guide = M;
    this.playOn(M, 'idle');
    const p = this.who;
    p.pos.set(cx - 0.15, 0, cz - 1.75); p.vel.set(0, 0, 0); p.yaw = 0; p.setState('idle');
    if (p.rig) { p.rig.root.position.copy(p.pos); p.rig.root.rotation.y = 0; }
    act.d.audio?.play('creak', { volume: 0.9, pitch: 0.7 });
    const shot = (x, y, z, lx, ly, lz) => ({ pos: new THREE.Vector3(cx + x, y, cz + z), look: new THREE.Vector3(cx + lx, ly, cz + lz) });
    cutscene(act, () => {
      const cut = new MinasCutscene(act, {
        lines: [
          { who: 'crianca', text: 'Mamãe?' },
          { who: 'player', text: 'Ei… calma. Você se perdeu? Cadê todo mundo?' },
          { who: 'crianca', text: 'Você não é a minha mamãe.' },
          { who: 'carente', text: 'MAMÃE.' },
          { who: 'player', text: 'O chão! Segura em alguma coi…' },
        ],
        hush: { 0: 1.9, 3: 2.1 },
        shots: [
          shot(0.9, 1.55, -2.9, 0, 0.95, 0.9),   // por cima do ombro: a porta abrindo e a silhueta
          shot(0.25, 1.2, 0.2, -0.2, 1.42, -1.75), // o rosto de quem abriu
          shot(0.18, 1.12, -0.35, 0, 1.12, 0.95), // de perto: não há rosto nenhum
          shot(0.35, 0.55, -1.35, 0, 1.9, 1.7),   // de baixo: ele enche o corredor
          shot(1.0, 2.5, -3.0, 0, 0.7, 0.4),
        ],
        beats: {
          3: () => {
            this.shrinkT = 0; this.changing = true;
            this.w.audio.play('scream', { volume: 1, pitch: 0.55 });
            this.w.audio.play('bloodClaw', { volume: 0.8, pitch: 0.6 });
            this.w.cameraRig?.shake?.(0.5, 1.2);
          },
          4: () => { this.w.audio.play('guardBreak', { volume: 1, pitch: 0.5 }); this.w.cameraRig?.shake?.(0.7, 1.4); this.tabuas(new THREE.Vector3(cx, 0, cz - 1), 40); },
        },
        onEnd: () => this.cai(),
      });
      cut.tick = (dt, t) => {
        P.g.rotation.y = 1.75 * Math.min(1, Math.max(0, (t - 0.35) / 1.5)) ** 0.7; // a porta gira sozinha
        this.eyes.position.set(cx - 0.5, 0.9, cz + 0.1);
        for (const q of act.d.players) { q.camFade = 1; q.setOpacity?.(1); } // a câmera de jogo, colada nele no quarto, o deixava transparente
        if (this.changing) this.cresce(dt);
        for (const G of [M, C]) if (G !== act.guide && G.anim && G.rig.root.visible) G.anim.update(dt);
        this.limbs?.update(dt);
        this.eyes.intensity = this.changing ? 4 + Math.sin(t * 9) : 0.6;
      };
      return cut;
    });
    this.w.cameraRig?.shake?.(0.05, 0.2);
    P.fecha(false); P.g.rotation.y = 0;
  }

  // A TRANSFORMAÇÃO: a criança estica e estoura, e o corpo grande cresce do mesmo lugar
  cresce(dt) {
    const M = this.menino, C = this.corpo, k = this.shrinkT = Math.min(1, this.shrinkT + dt / 0.9);
    if (M.rig) { M.rig.root.visible = k < 0.42; M.rig.root.scale.setScalar((M.scale || 1) * (1 + k * 0.9)); M.rig.root.scale.y *= 1 + k * 0.6; }
    if (C.rig) {
      C.rig.root.visible = k >= 0.36;
      const q = Math.max(0, (k - 0.36) / 0.64), e = 1 - (1 - q) ** 3;
      C.rig.root.scale.setScalar(0.4 + 0.6 * e);
    }
    if (k > 0.3 && k < 0.8) this.sangue(M.pos, 5, 1.1);
    if (k > 0.45 && this.act.guide !== C) { this.guide = this.act.guide = C; this.playOn(C, 'taunt_roar'); this.limbs?.set('foice', 1); this.limbs?.set('garra', 0.8); this.limbs?.set('tenta', 1); }
  }
  sangue(pos, n = 16, y = 1) { this.w.fx.burst(new THREE.Vector3(pos.x, y, pos.z), { count: n, color: 0x7a0f12, speed: 3, up: 1.2, life: 0.6, size: 0.16 }); }
  tabuas(pos, n = 24) {
    this.w.fx.burst(new THREE.Vector3(pos.x, 0.3, pos.z), { count: n, color: 0x7a5638, speed: 4.5, up: 3, life: 0.9, size: 0.16 });
    this.w.fx.burst(new THREE.Vector3(pos.x, 0.4, pos.z), { count: n, color: 0x6a5c4a, kind: 'smoke', speed: 2, up: 1, life: 1.3, size: 0.8, grow: 1 });
  }

  // O ASSOALHO CEDE: a tela pisca preta e todo mundo está no saguão
  cai() {
    const d = this.d, H = this.hotel;
    this.limbs?.calm();
    d.pveHud.fade(true, 0.18);
    this.w.audio.play('impact', { volume: 1, pitch: 0.5 });
    d.partSwap = true;
    this.w.after(0.4, () => {
      if (d.disposed || !d.vila || this.done) return;
      H.emCima = false;
      H.salas.baixo.desaba(true);
      H.guarda(true);
      if (this.menino.rig) { this.menino.rig.root.visible = false; this.menino.rig.root.scale.setScalar(this.menino.scale || 1); }
      const O = INTERIORS.hotel.origin, C = this.corpo;
      C.pos.set(O.x - 3.4, 0, O.z + 1.2); C.yaw = Math.PI / 2;
      C.rig?.root.scale.setScalar(1);
      if (C.rig) C.rig.root.visible = true;
      place(C);
      d.players.forEach((p, i) => { d.placeOne(i, O.x + 1.6, 0, O.z + 1.4 + (i ? 1.6 : 0), -Math.PI / 2); p.invuln = 1.6; });
      this.tabuas(new THREE.Vector3(O.x - 1.6, 0, O.z + 0.6), 50);
      d.pveHud.fade(false, 0.5);
      this.w.audio.play('shockwave', { volume: 1, pitch: 0.6 });
      this.w.cameraRig?.shake?.(0.7, 0.8);
      if (d.thiago) { d.thiago.pos.set(O.x + 2.6, 0, O.z - 2.2); d.bark('thiago', H.fala('Que barulho foi es… sai de perto dele!'), 3.5); }
      this.start();
      this.w.after(0.6, () => { d.partSwap = false; });
    });
  }

  start() {
    const d = this.d, R = this.act.A;
    if (d.enemy) d.enemy.cpuEdge = { dealt: d.scale.dealt, taken: 1 };
    const B = this.spawn('carenteChefe', 'O CARENTE', this.corpo);
    B.prey = null; B.preyChance = 0;
    B.bounds = { colliders: [], boxes: R.boxes, bounds: R.bounds, radius: R.radius };
    B.onDestroyed = () => { d.onZombieSlain(B); this.death(); };
    const hit = B.rawHit;
    B.hitBy = (who, dmg, info) => {
      dmg *= B.weak(who, info);
      if (this.small) dmg *= CARENTE.crianca.taken; else if (this.open > 0) dmg *= CARENTE.open;
      this.quiet = CARENTE.regen.quiet;
      const en = energia(who, info);
      if (this.grab?.held && who !== this.grab.who) { this.grab.dmg += dmg; if (en) this.grab.dmg = Infinity; } // ENERGIA solta na hora
      if (en && this.regen && !this.cauterized) {
        this.cauterized = true;
        this.act.callout('A CARNE PAROU DE FECHAR', '#ffd84a');
        this.w.audio.play('guardBreak', { volume: 0.8 });
      }
      return hit(who, dmg, info);
    };
    this.golpes = new Golpes(this.act, B.rage?.pct || 1);
    this.moveT = CARENTE.first;
    this.quiet = 0;
    this.act.callout('O CARENTE', '#ff4a3a');
    d.waveObjective();
  }

  tune(table) { return table[this.d.run?.difficulty] ?? table.normal; }
  rest() { return CARENTE.every * (this.boss?.rage?.every || 1) * (this.half ? CARENTE.fury : 1); }

  choose() {
    const up = this.d.players.filter(alive);
    if (!up.length) return;
    const p = up[Math.floor(Math.random() * up.length)], d = dist2(p.pos, this.boss.pos);
    if (this.half && !this.hugged) { this.hugged = true; this.last = 'mamae'; this.begin(this.mamae(p)); return; } // na metade, sempre
    const pool = [d > 2.5 && 'ferrao', d > 2.5 && 'ferrao', d > 3 && 'salto', 'chicote', 'rasteira', d < 4.2 && 'bracos', d < 4.2 && 'bracos', this.half && 'mamae'].filter((k) => k && k !== this.last);
    this.last = pool[Math.floor(Math.random() * pool.length)];
    this.begin(this[this.last](p));
  }
  mood(o = {}) { if (!this.limbs) return; this.limbs.calm(); for (const k in o) this.limbs.set(k, o[k]); }
  again(name) { this.guide.clip = ''; this.play(name); }

  // O FERRÃO: a boca abre, ele atravessa a sala com o ferrão na frente e, se pega, SUGA
  * ferrao(p) {
    const X = CARENTE.ferrao, G = this.guide, B = this.boss, wind = X.windup * this.k;
    const o = this.golpes.add({ shape: 'strip', ver: 'corpo', ghost: true, x: B.pos.x, z: B.pos.z, yaw: G.yaw, len: X.len, half: X.half, wind, color: 0xff5a3a });
    this.play('charge');
    this.mood({ tenta: 1, louva: 1 });
    this.w.audio.play('fearGaze', { volume: 0.5, pitch: 1.3 });
    for (let t = 0; t < wind; t += this.dt) {
      if (t < wind * X.lock && alive(p)) this.look(p.pos);
      o.yaw = G.yaw; this.golpes.draw(o);
      yield;
    }
    this.again('dash_slash');
    this.mood({ ferrao: 1, foice: 0.6, garra: 1 });
    this.w.audio.play('swing', { volume: 1, pitch: 0.6 });
    const sx = Math.sin(G.yaw), cz = Math.cos(G.yaw);
    let pego = null;
    for (let gone = 0; gone < X.len && !pego;) {
      const s = X.speed * this.dt, nx = B.pos.x + sx * s, nz = B.pos.z + cz * s;
      gone += s;
      if (!this.act.inside(nx, nz)) break;
      B.pos.x = nx; B.pos.z = nz;
      resolveBody(this.act.A, B.pos, 0.7);
      pego = this.d.players.find((q) => alive(q) && dist2(q.pos, B.pos) < 1.45 && this.golpes.hurt(q, X.dmg, { stun: 1.1 }));
      yield;
    }
    if (pego) {
      this.suga(pego, X.suck);
      yield* this.wait(0.7);
      this.mood();
      return;
    }
    // errou: o ferrão fica cravado no assoalho
    this.open = X.stuck;
    this.again('stagger');
    if (!this.toldStuck) { this.toldStuck = true; this.act.callout('O FERRÃO PRENDEU', '#ffd84a'); }
    this.w.audio.play('metalPunch', { volume: 0.7, pitch: 0.8 });
    yield* this.wait(X.stuck);
    this.mood();
  }
  // a SUGADA MORTAL: fecha as feridas dele e leva sanidade
  suga(p, frac) {
    const B = this.boss;
    B.hp = Math.min(this.max, B.hp + this.max * frac);
    p.drainEnergy?.(p.maxEnergy * 0.12);
    this.w.audio.play('drain', { volume: 0.9, pitch: 0.8 });
    for (let i = 0; i < 6; i++) this.w.after(i * 0.08, () => { if (!this.done) this.w.fx.burst(new THREE.Vector3(p.pos.x + (B.pos.x - p.pos.x) * i / 6, 1.2 + i * 0.16, p.pos.z + (B.pos.z - p.pos.z) * i / 6), { count: 5, color: 0x9a1418, speed: 0.6, life: 0.4, size: 0.16 }); });
  }

  // O TENTÁCULO: chicotadas seguidas, cada uma em quem está mais perto
  * chicote() {
    const X = CARENTE.chicote, G = this.guide, B = this.boss, n = X.n + (this.half ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const p = this.act.nearestPlayer(B.pos).p;
      if (!p) break;
      this.look(p.pos);
      this.mood({ cauda: -0.6 });
      this.again('db_claw_r');
      const wind = X.windup * this.k;
      this.golpes.add({ shape: 'strip', ver: 'chicote', alto: 1.5, x: B.pos.x, z: B.pos.z, yaw: G.yaw, len: X.len, half: X.half, wind, dmg: X.dmg, stun: 0.45, color: 0xff7a4a,
        onFire: () => { this.mood({ cauda: 1.8 }); this.w.audio.play('whip', { volume: 0.9, pitch: 0.8 }); this.w.cameraRig?.shake?.(0.12, 0.15); },
        onHit: (q) => { q.vel.x += Math.sin(G.yaw) * 6; q.vel.z += Math.cos(G.yaw) * 6; } });
      yield* this.wait(wind + X.gap * this.k);
    }
    this.mood();
    yield* this.wait(0.5);
  }

  // A RASTEIRA: o tentáculo varre o chão em círculo; pule (abaixo de metade da vida, vem outra atrás)
  * rasteira() {
    const X = CARENTE.rasteira, B = this.boss;
    this.play('charge');
    this.mood({ cauda: 1 });
    this.golpes.add({ shape: 'circle', ver: 'corpo', ghost: true, x: B.pos.x, z: B.pos.z, r: 1.6, wind: X.windup * this.k, color: 0xff8a30 });
    if (!this.toldJump) { this.toldJump = true; this.act.hint('Pule a rasteira do tentáculo', 4); }
    yield* this.wait(X.windup * this.k);
    this.again('slash_h');
    for (let i = 0; i < (this.half ? 2 : 1); i++) {
      this.w.audio.play('whip', { volume: 1, pitch: 0.6 });
      this.mood({ cauda: i ? -1 : 2 });
      this.golpes.ring({ x: B.pos.x, z: B.pos.z, from: 1.2, to: X.to, speed: X.speed, dmg: X.dmg, stun: X.stun, color: 0xc8321e });
      yield* this.wait(X.gap);
    }
    this.mood();
    yield* this.wait(0.5);
  }

  // O SALTO: some no escuro do teto e cai em cima
  * salto(p) {
    const X = CARENTE.salto, B = this.boss, wind = X.windup * this.k;
    const o = this.golpes.add({ shape: 'circle', ver: 'corpo', x: p.pos.x, z: p.pos.z, r: X.r, wind, dmg: X.dmg, stun: 0.8 });
    const from = { x: B.pos.x, z: B.pos.z };
    this.play('charge');
    this.mood({ foice: 1, garra: 1 });
    let jumped = false;
    for (let t = 0; t < wind; t += this.dt) {
      const k = Math.max(0, (t / wind - 0.4) / 0.6);
      if (k === 0 && alive(p)) { o.x = p.pos.x; o.z = p.pos.z; this.look(p.pos); }
      if (k > 0) {
        if (!jumped) { jumped = true; this.again('slash_v'); this.w.audio.play('jump', { volume: 0.9, pitch: 0.7 }); }
        B.pos.x = from.x + (o.x - from.x) * k; B.pos.z = from.z + (o.z - from.z) * k;
        this.lift = Math.max(0.01, Math.sin(k * Math.PI) * 1.9);
      }
      yield;
    }
    this.lift = 0;
    B.pos.set(o.x, 0, o.z);
    resolveBody(this.act.A, B.pos, 0.7);
    this.w.audio.play('shockwave', { volume: 0.9, pitch: 0.8 });
    this.w.cameraRig?.shake?.(0.4, 0.35);
    this.tabuas(B.pos, 12);
    this.golpes.ring({ x: B.pos.x, z: B.pos.z, from: X.r * 0.7, to: X.ring, speed: 9, dmg: X.ringDmg, color: 0xc8321e });
    this.open = X.recover;
    this.mood();
    yield* this.wait(X.recover);
  }

  // BRAÇOS DEMAIS: todos os braços em todas as direções; saia de perto e volte quando ele ofegar
  * bracos() {
    const X = CARENTE.bracos, B = this.boss, wind = X.windup * this.k;
    this.play('charge');
    this.mood({ foice: 1, garra: 1, louva: 1 });
    this.w.audio.play('bloodClaw', { volume: 0.7, pitch: 0.7 });
    this.golpes.add({ shape: 'circle', ver: 'corpo', ghost: true, x: B.pos.x, z: B.pos.z, r: X.r, wind, color: 0xff4a30 });
    yield* this.wait(wind);
    for (let i = 0; i < X.hits; i++) {
      this.again(i % 2 ? 'db_claw_l' : 'db_claw_r');
      this.mood(i % 2 ? { foice: 1.4, louva: -0.6 } : { garra: 1.4, louva: 1.4 });
      this.w.audio.play('clawHit', { volume: 0.6, pitch: 0.8 + i * 0.08 });
      for (let a = 0; a < 3; a++) this.w.fx.slash(new THREE.Vector3(B.pos.x, 1 + a * 0.5, B.pos.z), B.yaw + a * 2.1 + i, { color: 0xa01a1a, radius: X.r, arc: 2.2, life: 0.18, width: 0.3, roll: a * 0.3 - 0.3 });
      this.golpes.add({ shape: 'circle', ver: 'corpo', x: B.pos.x, z: B.pos.z, r: X.r, wind: 0.02, dmg: X.dmg, stun: 0.3, color: 0xff4a30 });
      yield* this.wait(X.gap);
    }
    this.mood();
    this.open = X.recover;
    this.again('stagger');
    yield* this.wait(X.recover);
  }

  // "VOCÊ É MINHA MAMÃE?": encolhe, corre atrás de alguém e abraça. Escapar (ou o parceiro bater, ou Energia) solta; sem pegar
  // ninguém, ele cresce de uma vez e machuca quem estiver perto
  * mamae(p) {
    const X = CARENTE.crianca, B = this.boss, M = this.menino, C = this.corpo;
    this.play('charge');
    this.w.audio.play('whisper', { volume: 1, pitch: 1.3 });
    for (let t = 0; t < X.shrink; t += this.dt) { C.rig?.root.scale.setScalar(1 - 0.62 * (t / X.shrink)); if (Math.random() < 0.4) this.sangue(B.pos, 2, 1); yield; }
    this.forma(true);
    this.d.bark('crianca', this.hotel.fala('Você é a minha mamãe?'), 3);
    let pego = null;
    for (let t = 0; t < X.time && !pego; t += this.dt) {
      const q = alive(p) ? p : this.act.nearestPlayer(B.pos).p;
      if (!q) break;
      p = q;
      this.look(q.pos);
      this.play('run');
      const s = X.speed * this.dt;
      B.pos.x += Math.sin(B.yaw) * s; B.pos.z += Math.cos(B.yaw) * s;
      resolveBody(this.act.A, B.pos, 0.35);
      if (dist2(q.pos, B.pos) < X.reach && q.pos.y < 0.7 && !q.isInvulnerable?.()) pego = q;
      yield;
    }
    if (pego) {
      const free = yield* this.abraco(pego);
      this.forma(false);
      if (free) { this.open = X.stun; this.again('stagger'); this.sangue(B.pos, 24, 1.2); yield* this.wait(X.stun); return; }
      yield* this.wait(0.8);
      return;
    }
    this.again('idle');
    this.golpes.add({ shape: 'circle', ver: 'corpo', x: B.pos.x, z: B.pos.z, r: X.r, wind: X.grow * this.k, dmg: X.burst, stun: 0.9, color: 0xff3a2a });
    this.w.audio.play('scream', { volume: 0.7, pitch: 1.2 });
    yield* this.wait(X.grow * this.k);
    this.forma(false);
    this.again('taunt_roar');
    this.mood({ foice: 1, garra: 1, louva: 1, tenta: 1 });
    this.w.cameraRig?.shake?.(0.4, 0.4);
    this.sangue(B.pos, 40, 1.3);
    yield* this.wait(0.9);
    this.mood();
  }
  forma(small) {
    this.small = small;
    const G = small ? this.menino : this.corpo;
    G.pos.copy(this.guide.pos); G.yaw = this.guide.yaw;
    if (this.menino.rig) this.menino.rig.root.visible = small;
    if (this.corpo.rig) { this.corpo.rig.root.visible = !small; this.corpo.rig.root.scale.setScalar(1); }
    this.guide = this.act.guide = G;
    G.clip = '';
    if (this.boss) { this.boss.height = small ? ALTURA : 2.9; this.boss.radius = small ? 0.45 : 0.8; }
    this.lodo(G.pos, 10, 0.8);
  }
  * abraco(p) {
    const X = CARENTE.crianca, B = this.boss;
    const E = this.escape = new Escape(this.act, p, { need: X.need + (B.rage?.pct > 1.15 ? 1 : 0), miss: this.tune(X.slips), time: X.press * Math.min(1.1, this.k), min: 0.48 });
    this.grab = { held: true, dmg: 0, who: p };
    p.cancelAction?.();
    p.setState('grabbed');
    p.anim?.play('hit', { restart: true });
    this.w.audio.play('heartbeat', { volume: 1, pitch: 1.2 });
    this.act.callout('ESCAPE', '#ffd84a');
    if (this.d.players.length > 1) this.act.hint('Bata nele para soltar! Energia solta na hora', 4);
    this.play('throw_grab');
    let r = null;
    while (!r) {
      if (alive(p)) {
        if (p.state !== 'grabbed') p.setState('grabbed');
        p.stateTime = 0; p.vel.set(0, 0, 0);
        p.yaw = Math.atan2(B.pos.x - p.pos.x, B.pos.z - p.pos.z);
        const y = Math.atan2(p.pos.x - B.pos.x, p.pos.z - B.pos.z);
        this.guide.yaw = B.yaw = y;
        B.pos.set(p.pos.x - Math.sin(y) * 0.5, 0, p.pos.z - Math.cos(y) * 0.5);
      }
      r = !alive(p) ? 'lost' : this.grab.dmg >= this.max * X.breakDmg ? 'free' : E.step(this.dt);
      if (!r) yield;
    }
    this.solta();
    if (r === 'free') { this.act.callout('SOLTOU', '#7dffb0'); p.invuln = Math.max(p.invuln || 0, 0.8); return true; }
    if (this.golpes.hurt(p, X.dmg, { stun: 1.2, sure: true })) this.suga(p, X.suck);
    return false;
  }
  solta() {
    const p = this.grab?.who;
    this.escape?.close(); this.escape = null; this.grab = null;
    if (!p) return;
    p.buffered = null;
    if (p.state === 'grabbed') p.setState('idle');
  }
  stopMove() { this.solta(); super.stopMove(); }

  // a REGENERAÇÃO abaixo de metade da vida
  feche(dt) {
    const B = this.boss, X = CARENTE.regen;
    this.quiet = Math.max(0, this.quiet - dt);
    if (!this.half && B.hp <= this.max * X.at) {
      this.half = this.regen = true;
      this.act.callout('A CARNE ESTÁ FECHANDO', '#ff4a3a');
      this.act.hint('Não pare de bater: ele se refaz quando respira. Energia acaba com isso', 6);
      this.w.audio.play('scream', { volume: 0.8, pitch: 0.7 });
    }
    if (!this.regen || this.cauterized || this.quiet > 0 || this.grab) return;
    B.hp = Math.min(this.max, B.hp + this.max * X.perSec * dt);
    if (Math.random() < dt * 7) this.w.fx.burst(new THREE.Vector3(B.pos.x + (Math.random() - 0.5), 0.8 + Math.random() * 1.6, B.pos.z + (Math.random() - 0.5)), { count: 3, color: 0xb0201c, speed: 0.5, up: 1.1, life: 0.6, size: 0.18 });
  }

  update(dt) {
    const G = this.guide, B = this.boss;
    if (G?.anim) { G.anim.speed = 1; G.anim.update(dt); }
    if (this.corpo.rig?.root.visible) this.limbs?.update(dt);
    if (this.boss || this.dead) this.eyes.position.set(this.guide.pos.x + Math.sin(this.guide.yaw) * 1.9, 1.0, this.guide.pos.z + Math.cos(this.guide.yaw) * 1.9);
    this.eyes.intensity = this.dead ? Math.max(0, this.eyes.intensity - dt * 4) : 4 + Math.sin((this.clock = (this.clock || 0) + dt) * 3) * 0.7;
    if (!B || this.done) return;
    if (!B.alive || B.state === 'die') { this.stopMove(); return; }
    this.open = Math.max(0, this.open - dt);
    this.golpes.update(dt);
    if (!B.alive || !this.boss) return;
    this.feche(dt);
    const moved = dist2(B.pos, G.pos) > 0.01;
    if (!this.d.players.some(alive)) this.stopMove();
    else if (this.move) this.runMove(dt);
    else {
      G.yaw = B.yaw;
      const atk = B.state === 'attack' && B.atk;
      this.play(atk ? (atk.name === 'pounce' ? 'dash_slash' : 'db_claw_r') : moved ? 'walk' : 'idle');
      this.mood(atk ? { foice: 1.2, louva: 1, garra: atk.name === 'pounce' ? 1 : 0 } : {});
      this.moveT -= dt;
      if (this.moveT <= 0 && B.state === 'chase') this.choose();
    }
    const F = this.guide;
    F.pos.set(B.pos.x, this.lift, B.pos.z);
    F.yaw = B.yaw;
    place(F);
  }

  death() {
    if (this.dead || this.done) return;
    this.dead = true;
    this.stopMove();
    if (this.small) this.forma(false);
    this.mood({ foice: -0.4, garra: -0.4, tenta: -0.6 });
    this.again('ko');
    this.w.audio.play('scream', { volume: 0.9, pitch: 0.45 });
    this.sangue(this.guide.pos, 60, 1.2);
    this.boss = null;
    const O = INTERIORS.hotel.origin, G = this.guide.pos;
    this.hotel.won({ x: Math.max(O.x - 4, Math.min(O.x + 3, G.x + 1.4)), z: Math.max(O.z - 3.4, Math.min(O.z + 4.6, G.z + 0.8)) });
  }

  dispose() {
    super.dispose();
    for (const G of [this.menino, this.corpo]) if (G?.rig) this.w.scene.remove(G.rig.root);
    this.w.scene.remove(this.eyes);
    this.act.guide = null;
  }
}

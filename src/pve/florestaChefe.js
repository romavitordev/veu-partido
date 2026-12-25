// A ARACNASITA na Floresta das Aranhas (docs/FLORESTA-DAS-ARANHAS.md, trechos 5 a 8): o corpo dela, a cena do brilho vermelho, a
// PERSEGUIÇÃO pela trilha e o DUELO nos fundos do bar. Cânone (wiki): a Cobaia 02 tem uma bolsa na barriga onde guarda gente viva, crava a
// pata com lodo, prende com teia, solta as filhas, sente quem mexe na teia dela e só cai com um tiro de sinalizador na boca. A decisão do
// dono: quem joga salva o Thiago. PROPOSTA: a pata que fica presa no chão, a ordem dos golpes e todos os números.
import { nearFade } from '../render/nearFade.js';
import * as THREE from 'three';
import { angleDiff } from '../core/util.js';
import { aranhaRig, posar } from '../models/aranhaRig.js';
import { BossFight, body, cutscene } from './bossBase.js';
import { MinasCutscene } from './minasFights.js';
import { Escape, alive, dist2 } from './cavernaGolpes.js';
import { QUEDAS, TRECHOS, noCaminho, ponto } from './florestaMapa.js';

export const ARA = {
  scale: 2.5,
  fuga: { speed: 9.8, slow: 4.2, gap: 5, start: 10, pega: 2.7, escape: { need: 4, miss: 2, time: 1.15, min: 0.6 }, dmg: 0.22, recua: 6, wind: 0.85, every: 2.6, r: 1.35, golpe: 0.1 },
  diff: { easy: 0.86, normal: 0.94, hard: 1, superhard: 1.04, annihilation: 1.08 }, // o passo dela atrás do grupo
  de_pe: 0.42, atras: 1, caida: 1.6, longe: 0.75, // quanto do dano entra: de pé, na barriga por trás, caída, de longe
  estocada: { wind: 0.95, len: 6.8, half: 0.8, dmg: 0.13, stun: 0.7, presa: 3.6, hold: 1, tira: 0.06 },
  mordida: { wind: 0.85, r: 2.3, dmg: 0.05, fim: 0.2, escape: { need: 4, miss: 2, time: 1.1, min: 0.55 } },
  teia: { wind: 0.95, len: 13, half: 0.75, dmg: 0.03, hold: 2 },
  pisada: { wind: 1.1, speed: 9, dmg: 0.11, to: 13 },
  ninhada: { n: { easy: 1, normal: 2, hard: 2, superhard: 3, annihilation: 3 }, max: 5 },
  queda: 7, patas: 2,        // s caída; a cada quantas patas arrancadas ela cai
  fim: 0.07,                 // nesta fração da vida ela cai de vez: só o sinalizador resolve
  bolsa: 2.4, tiro: 0.7, tiroCedo: 2.2, levanta: 20, volta: 0.16,
};
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------------------------------------ O CORPO QUE SE VÊ
export class Fera {
  constructor(act) {
    this.act = act; this.w = act.w; this.t = 0; this.ph = 0; this.pos = v3(0, 0, 0); this.yaw = 0; this.P = {}; this.vista = false;
    this.R = aranhaRig('aracnasita', ARA.scale, 0.01);
    this.last = v3(0, 0, 0);
    this.lost = 0;
    if (!this.R) return;
    this.w.scene.add(this.R.root);
    this.R.root.visible = false;
    this.R.meshes?.forEach?.((m) => { m.castShadow = true; });
    this.R.root.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) nearFade(m, 1.6, 3.6); }); // a pata colada na câmera some
    // quem está na bolsa, encolhido
    this.dentro = new THREE.Group();
    this.dentro.scale.setScalar(0.27);
    this.dentro.position.set(0, -0.17, 0);
    this.R.J.sac?.add(this.dentro);
    this.preso = body(act, act.vitima.model, v3(0, 0, 0), 0);
    if (this.preso.rig) { this.dentro.add(this.preso.rig.root); this.preso.anim?.play('cower', { blend: 0 }); }
  }
  mostra(x, z, yaw) { this.vista = true; this.pos.set(x, 0, z); this.last.copy(this.pos); this.yaw = yaw; this.P = {}; if (this.R) this.R.root.visible = true; this.update(0); }
  some() { this.vista = false; if (this.R) this.R.root.visible = false; this.act.mata.red.intensity = 0; }
  // um ponto do corpo dela no mundo (y em metros)
  em(f, y, lado = 0) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return v3(this.pos.x + s * f + c * lado, y, this.pos.z + c * f - s * lado); }
  pata(l) { return this.em(Math.cos(l.out) * 4.4, 0, Math.sin(l.out) * 4.4); }
  grito(pitch = 0.55, volume = 1) { this.w.audio.play('scream', { volume, pitch }); this.act.tremorPerto(this.pos, 0.5, 26); }
  update(dt) {
    if (!this.vista) return;
    this.t += dt;
    const mv = Math.hypot(this.pos.x - this.last.x, this.pos.z - this.last.z), v = dt > 0 ? mv / dt : 0;
    this.last.copy(this.pos);
    this.ph += mv * 1.5;
    this.anda = (this.anda || 0) + (Math.min(1, v / 2) - (this.anda || 0)) * Math.min(1, dt * 8);
    const red = this.act.mata.red;
    red.position.copy(this.em(0.2, 3.4));
    red.intensity = this.aberta ? 0 : 34 + Math.sin(this.t * 2.4) * 9;
    if (!this.R) return;
    const R = this.R, P = this.P;
    R.root.position.set(this.pos.x, (P.y || 0), this.pos.z);
    R.root.rotation.set(0, this.yaw, 0);
    R.scene.position.z = P.avanca || 0;
    posar(R, { t: this.t, ph: this.ph, walk: this.anda, dt, fast: P.fast || 9, ...P });
    if (this.preso.anim && !this.aberta) this.preso.anim.update(dt);
    if (this.passo && dt && Math.floor(this.ph / Math.PI) !== this.pisou) { this.pisou = Math.floor(this.ph / Math.PI); this.w.audio.at(this.pos, () => this.w.audio.play('impact', { volume: 0.45, pitch: 0.55 })); this.act.tremorPerto(this.pos, 0.14, 16); }
  }
  // a bolsa aberta: some o brilho e quem estava dentro
  abre() {
    this.aberta = true;
    this.dentro && (this.dentro.visible = false);
    const s = this.R?.J.sac;
    if (s) s.scale.set(1.05, 0.35, 1.05);
    const p = this.em(0.2, 2.2);
    this.w.fx.burst(p, { count: 46, color: 0x6a1410, speed: 3.4, up: 2.4, life: 0.9, size: 0.22, gravity: 9 });
    this.w.fx.burst(p, { count: 20, color: 0x140a0c, kind: 'smoke', speed: 1.6, up: 1, life: 1.2, size: 0.8, grow: 1 });
  }
  dispose() {
    this.some();
    if (this.R) this.w.scene.remove(this.R.root);
    if (this.preso?.rig) this.preso.rig.root.removeFromParent();
  }
}

// ------------------------------------------------------------------------------------------------ O BRILHO VERMELHO (a cena)
export function cenaBrilho(act, then) {
  const T = TRECHOS, F = act.fera, a = ponto(T.brilho[0] + 9, -4.2), saida = T.brilho[1] - 1.5, q = ponto(saida);
  F.mostra(a.x, a.z, a.yaw + 2.4);
  F.P = { low: 0.35, jaw: 0.5, hx: 0.5 };
  const passa = () => act.d.players.forEach((p, i) => { // o grupo atravessa por trás dela
    const u = ponto(saida - i * 0.9, i ? 1.1 : -0.2);
    p.pos.set(u.x, 0, u.z); p.vel.set(0, 0, 0); p.yaw = u.yaw;
    if (p.state !== 'ko') p.setState('idle');
    if (p.rig) { p.rig.root.position.copy(p.pos); p.rig.root.rotation.y = p.yaw; }
  });
  const ela = act.vitima.id === 'liz';
  act.cena([
    { who: 'player', text: 'Apaga a lanterna. Aquele vermelho não é fogo.' },
    { who: 'player', text: ela ? 'Tem alguém dentro dela. É a Liz. Ela está se mexendo.' : 'Tem alguém dentro dela. É o Thiago. Ele está se mexendo.' },
    { who: 'player', text: 'Ela está comendo. Dá para passar por trás. Pisa onde eu pisar.' },
    { who: 'player', text: 'CORRE!' },
  ], [
    act.plano(T.brilho[0] - 3.5, 1.3, 1.9, T.brilho[0] + 9, -3.4, 1.8),
    { pos: F.em(2.6, 5.4, 3.4), look: F.em(0.1, 3, 0) },
    act.plano(saida + 4.2, 1.2, 1.5, T.brilho[0] + 9, -3.2, 2),
    { pos: v3(q.x + 1.9, 1.15, q.z - 2.6), look: v3((a.x + q.x) / 2, 2, (a.z + q.z) / 2) },
  ], {
    hush: { 0: 1.6, 3: 1.7 },
    beats: {
      2: passa,
      3: () => {
        act.w.audio.play('twig', { volume: 1, pitch: 0.8 });
        F.alvo = Math.atan2(q.x - a.x, q.z - a.z);
        F.P = { low: 0, jaw: 0.95, hx: -0.35, fast: 14, legs: (l) => (l.i === 0 ? { lift: 0.95 + Math.sin(F.t * 7) * 0.05, swing: 0.3, k: 1 } : null) };
        F.grito(0.5);
      },
    },
    tick: (dt) => { if (F.alvo !== undefined) F.yaw += angleDiff(F.yaw, F.alvo) * Math.min(1, dt * 9); },
    onEnd: () => { passa(); F.alvo = undefined; then(); },
  });
}

// ------------------------------------------------------------------------------------------------ A PERSEGUIÇÃO
export class Fuga {
  constructor(act) {
    this.act = act; this.d = act.d; this.w = act.w;
    const F = this.F = act.fera;
    this.s = Math.max(0, Math.min(...act.vivos().map((p) => act.sDe(p))) - ARA.fuga.start);
    this.k = ARA.diff[this.d.run?.difficulty] || ARA.diff.normal;
    this.zonza = 0.9; this.golpe = 1.6; this.antes = new Map(); this.frente = 0; this.pegos = 0;
    const q = ponto(this.s);
    F.mostra(q.x, q.z, q.yaw);
    F.passo = true;
    act.callout('CORRA!', '#ff4a3a');
    act.hint('Pule os troncos caídos. Não olhe para trás', 5);
  }
  update(dt, group) {
    const X = ARA.fuga, act = this.act, F = this.F;
    for (const p of group) this.tronco(p);
    if (this.preso) { this.segura(dt); return; }
    const ss = group.map((p) => act.sDe(p)), last = Math.min(...ss), vai = group[ss.indexOf(last)], gap = last - this.s;
    if (Math.max(...ss) > TRECHOS.patio[0] + 5) { for (const p of group) if (act.sDe(p) < TRECHOS.patio[0] + 1.5) { const q = ponto(TRECHOS.patio[0] + 3, -1.4); p.pos.set(q.x, 0, q.z); } act.entraPatio(); return; }
    this.zonza = Math.max(0, this.zonza - dt);
    const v = this.zonza > 0 ? 0 : Math.max(X.slow, Math.min(X.speed * this.k, X.slow + (gap - X.gap) * 1.1));
    this.s += v * dt;
    const q = ponto(this.s, Math.sin(this.s * 0.35) * 0.5);
    F.pos.set(q.x, 0, q.z);
    F.yaw += angleDiff(F.yaw, q.yaw) * Math.min(1, dt * 6);
    F.P = this.zonza > 0 ? { low: 0.3, jaw: 0.8, hx: -0.3 } : { jaw: 0.6 + Math.sin(F.t * 6) * 0.25, tilt: 0.06, hx: -0.12, ...(this.bate > 0 ? { legs: (l) => (l.i === 0 && l.s === this.lado ? { lift: 1.05, swing: 0.5, k: 1 } : null) } : null) };
    if (this.bate > 0) this.bate -= dt;
    // a pata da frente crava onde a pessoa vai pisar
    if ((this.golpe -= dt) <= 0 && gap < 11 && !this.zonza) {
      this.golpe = X.every; this.lado = Math.random() < 0.5 ? 1 : -1; this.bate = X.wind;
      const u = ponto(last + Math.max(1.5, Math.hypot(vai.vel.x, vai.vel.z) * X.wind * 0.9), (Math.random() - 0.5) * 2.4);
      act.golpes.add({ shape: 'circle', x: u.x, z: u.z, r: X.r, wind: X.wind, dmg: X.golpe, stun: 0.4, color: 0xff5a3a, onFire: () => { this.w.audio.at({ x: u.x, y: 0, z: u.z }, () => this.w.audio.play('impact', { volume: 1, pitch: 0.7 })); act.lodo(u, 14); act.tremorPerto(v3(u.x, 0, u.z), 0.3); } });
    }
    // as pequenas que vêm de frente
    const marcos = [TRECHOS.fuga[0] + 38, TRECHOS.fuga[0] + 74];
    if (this.frente < marcos.length && last > marcos[this.frente]) { this.frente++; const u = ponto(last + 12); act.chama(2, { r: 2.4, at: u, bold: true }); }
    if (gap < X.pega && !this.zonza && !vai.isInvulnerable?.()) this.pega(vai);
  }
  // o tronco no caminho: só passa quem pula
  tronco(p) {
    const s = this.act.sDe(p), a = this.antes.get(p) ?? s;
    for (const q of QUEDAS) if (a <= q - 0.42 + 0.02 && s > q - 0.42 && s < q + 0.6 && p.pos.y < 0.42) {
      const u = ponto(q - 0.42), fx = Math.sin(u.yaw), fz = Math.cos(u.yaw), e = (p.pos.x - u.x) * fx + (p.pos.z - u.z) * fz;
      if (e > 0) { p.pos.x -= fx * e; p.pos.z -= fz * e; }
      if (!this.avisou) { this.avisou = true; this.act.hint('Pule o tronco', 3); }
      this.antes.set(p, q - 0.43);
      return;
    }
    this.antes.set(p, s);
  }
  pega(p) {
    this.preso = p; this.pegos++;
    p.cancelAction?.();
    p.setState('grabbed');
    p.anim?.play('hit', { restart: true });
    this.E = new Escape(this.act, p, { ...ARA.fuga.escape, miss: ARA.fuga.escape.miss + (this.k < 0.95 ? 1 : 0) });
    this.act.callout('ESCAPE', '#ffd84a');
    this.F.grito(0.7, 0.7);
  }
  segura(dt) {
    const p = this.preso, F = this.F, X = ARA.fuga, h = F.em(3.1, 0);
    let r = 'lost';
    if (alive(p)) {
      if (p.state !== 'grabbed') p.setState('grabbed');
      p.stateTime = 0; p.vel.set(0, 0, 0);
      p.pos.set(h.x, 0, h.z);
      p.yaw = F.yaw + Math.PI;
      F.P = { low: 0.4, jaw: 0.9 + Math.sin(F.t * 16) * 0.15, hx: 0.35, legs: (l) => (l.i === 0 ? { lift: 0.35, swing: 0.75, bend: -0.5, k: 1 } : null) };
      r = this.E.step(dt);
      if (!r) return;
    }
    this.E.close(); this.E = null; this.preso = null;
    if (!alive(p)) { this.zonza = 1.6; return; }
    p.setState('idle'); p.buffered = null;
    if (r === 'free') this.act.callout('SOLTOU', '#7dffb0');
    else this.act.golpes.hurt(p, X.dmg, { stun: 0, sure: true });
    const s = this.act.sDe(p), u = ponto(s + 2);
    p.pos.set(u.x, 0, u.z); p.yaw = u.yaw;
    p.invuln = Math.max(p.invuln || 0, 1.6);
    this.antes.set(p, s + 2);
    this.zonza = r === 'free' ? 1.8 : 1.3;
    this.s = Math.max(0, this.s - X.recua);
  }
  dispose() { this.E?.close(); this.E = null; if (this.preso?.state === 'grabbed') this.preso.setState('idle'); this.preso = null; this.act.golpes.clear(); this.F.passo = false; }
}

// ------------------------------------------------------------------------------------------------ O DUELO
export class AracnasitaFight extends BossFight {
  constructor(act, fera) {
    super(act);
    this.F = fera;
    this.golpes = act.golpes;
    this.arrancadas = 0;
    this.rasgada = false;
    this.moveT = 1.6;
    this.passo = 'cena';
    const s = TRECHOS.patio[0] + 3, q = ponto(s);
    this.guide = { pos: v3(q.x, 0, q.z), yaw: q.yaw, rig: null, anim: null };
    const meio = ponto(s + 9), T = TRECHOS;
    this.d.players.forEach((p, i) => { const u = ponto(s + 11, i * 1.6 - 0.4); if (p.state === 'ko') return; p.pos.set(u.x, 0, u.z); p.vel.set(0, 0, 0); p.yaw = q.yaw + Math.PI; p.setState('idle'); if (p.rig) { p.rig.root.position.copy(p.pos); p.rig.root.rotation.y = p.yaw; } });
    fera.some();
    act.cena([
      { who: 'player', text: 'Um sinalizador. Tem “LIZ” riscado no cabo.' },
      { who: 'player', text: 'Um tiro só. Se eu errar, não tem outro.' },
      { who: 'player', text: 'Ela me achou.' },
    ], [
      act.plano(s + 13.6, 0.9, 1.6, s + 11, -0.4, 1.35),
      act.plano(s + 12.6, -1.1, 1.5, s + 11, -0.4, 1.45),
      act.plano(s + 14.5, -2.2, 1.2, T.patio[0] + 2, 0, 2.4),
    ], {
      hush: { 2: 1.8 },
      beats: { 2: () => {
        act.mata.fecha(0, false);
        fera.mostra(q.x, q.z, q.yaw);
        fera.P = { jaw: 1, hx: -0.4, tilt: -0.2, legs: (l) => (l.i < 2 ? { lift: 1.05 - l.i * 0.35 + Math.sin(fera.t * 6 + l.s) * 0.06, swing: 0.35, k: 1 } : null) };
        fera.grito(0.42);
        act.poeira(q, 40);
        this.w.audio.play('explosion', { volume: 0.7, pitch: 0.7 });
      } },
      onEnd: () => { act.mata.fecha(0, true); this.comeca(meio); },
    });
  }

  text() { return this.passo === 'fim' ? (this.rasgada ? 'Atire o sinalizador na boca dela' : 'Rasgue a bolsa antes do tiro') : this.presa ? 'A pata ficou presa no chão' : 'Derrote a Aracnasita'; }

  comeca() {
    if (this.done) return;
    const B = this.spawn('aracnasita', 'A ARACNASITA', this.guide), hit = B.hitBy.bind(B);
    this.passo = 'luta';
    B.yaw = this.guide.yaw;
    B.hitBy = (who, dmg, info) => {
      if (this.passo !== 'luta' || this.done) return undefined;
      const by = who?.pos || this.act.nearestPlayer(B.pos).p?.pos, costas = by && Math.abs(angleDiff(B.yaw, Math.atan2(by.x - B.pos.x, by.z - B.pos.z))) > 1.9;
      let k = info?.pata ? 1 : this.open > 0 ? ARA.caida : costas ? ARA.atras : ARA.de_pe;
      if (!this.open && by && dist2(by, B.pos) > 6) k = Math.max(k, ARA.longe);
      const chao = this.max * ARA.fim;
      dmg *= k;
      if (B.hp - dmg <= chao) { dmg = Math.max(0.01, B.hp - chao - 0.01); hit(who, dmg, info); this.derruba(true); return undefined; }
      return hit(who, dmg, info);
    };
    this.act.hint('O casco dela aguenta tudo. Desvie da estocada: a pata fica presa no chão', 7);
  }

  tune(n) { return n + ((this.d.diff?.warnMult ?? 0.9) > 1 ? 1 : 0); }
  fury() { return this.boss && this.boss.hp < this.max * 0.5; }
  rest() { return (this.fury() ? 1 : 1.7) * (this.boss?.rage?.every || 1); }

  update(dt) {
    if (this.done) return;
    const B = this.boss, F = this.F;
    this.dt = dt;
    if (!B) return;
    if (this.passo === 'fim') { this.agoniza(dt); return; }
    if (this.open > 0) {
      this.open -= dt;
      F.P = { low: 0.95, jaw: 0.9, roll: Math.sin(F.t * 9) * 0.03, legs: (l) => ({ lift: 0.5 + Math.sin(F.t * 11 + l.i * 1.7 + l.s) * 0.14, bend: 0.25, swing: Math.sin(F.t * 7 + l.i) * 0.2, k: 1 }) };
      if (this.open <= 0) { B.frozen = false; F.grito(0.55, 0.8); this.moveT = 0.5; F.P = {}; this.golpes.ring({ x: B.pos.x, z: B.pos.z, from: 1.2, to: 9, speed: 9, dmg: 0.07, stun: 0.4, color: 0xb8b0a0 }); }
    } else if (this.move) this.runMove(dt);
    else {
      F.P = { jaw: 0.4 + Math.sin(F.t * 3) * 0.1, hx: -0.05 };
      if ((this.moveT -= dt) <= 0) this.escolhe();
    }
    // ninguém sai do pátio, nem ela
    const n = noCaminho(B.pos.x, B.pos.z), over = n.d - (n.hw - 2.2);
    if (over > 0) { B.pos.x += ((n.x - B.pos.x) / n.d) * over; B.pos.z += ((n.z - B.pos.z) / n.d) * over; }
    F.pos.set(B.pos.x, 0, B.pos.z);
    F.yaw += angleDiff(F.yaw, B.yaw) * Math.min(1, dt * 7);
    F.passo = !this.move && !this.open;
  }

  alvo() { return this.act.nearestPlayer(this.boss.pos); }
  escolhe() {
    const { p, d } = this.alvo();
    if (!p) return;
    const L = [];
    if (d < 7.5) L.push('estocada', 'estocada');
    if (d < 4.2) L.push('mordida');
    if (d > 4) L.push('teia');
    if (d < 9) L.push('pisada');
    if (this.act.vivas().length < 2) L.push('ninhada');
    if (d >= 7.5) L.push('estocada');
    const pool = L.filter((m) => m !== this.ultimo), m = (pool.length ? pool : L)[Math.floor(Math.random() * (pool.length || L.length))];
    this.ultimo = m;
    this.begin(this[m](p));
  }

  // A ESTOCADA: a pata da frente desce em linha reta. Se não acha ninguém, crava fundo e fica presa: é a hora de arrancar
  * estocada(p) {
    const X = ARA.estocada, B = this.boss, F = this.F, vezes = this.fury() ? 2 : 1;
    for (let i = 0; i < vezes; i++) {
      this.look(p.pos);
      const l = this.perna(p), wind = X.wind * this.k * (i ? 0.75 : 1);
      if (!l) return;
      let pegou = false, foi = false;
      const longe = Math.max(0, dist2(p.pos, B.pos) - 6), yaw = B.yaw;
      F.P = { tilt: -0.14, jaw: 0.6, fast: 10, legs: (o) => (o === l ? { lift: 1.25, bend: 0.4, swing: 0.45, k: 1 } : null) };
      this.w.audio.at(B.pos, () => this.w.audio.play('creak', { volume: 0.9, pitch: 0.6 }));
      this.golpes.add({ shape: 'strip', x: B.pos.x, z: B.pos.z, yaw, len: X.len + longe, half: X.half, wind, dmg: X.dmg, stun: X.stun, color: 0xff5a3a, onHit: () => { pegou = true; }, onFire: () => { foi = true; } });
      yield* this.wait(wind);
      while (!foi) yield;
      if (longe) { B.pos.x += Math.sin(yaw) * Math.min(4, longe); B.pos.z += Math.cos(yaw) * Math.min(4, longe); }
      const ponta = v3(B.pos.x + Math.sin(yaw) * 5.2, 0, B.pos.z + Math.cos(yaw) * 5.2);
      F.P = { tilt: 0.16, avanca: 0.5, jaw: 0.5, fast: 34, legs: (o) => (o === l ? { lift: -0.05, bend: 0.55, swing: 0.4, k: 1 } : null) };
      this.w.audio.at(ponta, () => this.w.audio.play('impact', { volume: 1, pitch: 0.6 }));
      this.act.poeira(ponta, 16); this.act.lodo(ponta, 10); this.act.tremorPerto(ponta, 0.35);
      yield* this.wait(0.25);
      if (pegou || i < vezes - 1) { yield* this.wait(0.3); continue; }
      // presa: ela puxa e não sai do lugar
      this.presa = { l, pos: ponta, t: X.presa };
      this.act.callout('A PATA FICOU PRESA', '#7dffb0');
      while (this.presa && this.presa.t > 0) {
        this.presa.t -= this.dt;
        F.P = { tilt: 0.12, avanca: 0.5, jaw: 0.75, roll: Math.sin(F.t * 15) * 0.05, hy: Math.sin(F.t * 9) * 0.3, legs: (o) => (o === l ? { lift: -0.05 + Math.sin(F.t * 21) * 0.03, bend: 0.55, swing: 0.4, k: 1 } : null) };
        yield;
      }
      this.presa = null;
    }
    F.P = {};
    yield* this.wait(0.35);
  }
  // a pata da frente do lado de quem ela quer; sem pata da frente, a segunda
  perna(p) {
    const L = this.F.R?.J.legs.filter((l) => l.hip.visible && l.i < 2) || [], s = Math.sign(angleDiff(this.boss.yaw, Math.atan2(p.pos.x - this.boss.pos.x, p.pos.z - this.boss.pos.z))) || 1;
    return L.sort((a, b) => a.i - b.i || (b.s === s) - (a.s === s))[0] || this.F.R?.J.legs[0] || { i: 0, s: 1, hip: {} };
  }
  arranca(p) {
    const P = this.presa, B = this.boss;
    if (!P || this.passo !== 'luta') return;
    this.presa = null;
    this.arrancadas++;
    if (this.arrancadas <= 3 && P.l.hip && P.l.hip.visible !== undefined) P.l.hip.visible = false; // com uma da frente ela ainda luta
    this.w.audio.at(P.pos, () => { this.w.audio.play('bladeHit', { volume: 1, pitch: 0.6 }); });
    this.w.fx.burst(v3(P.pos.x, 0.8, P.pos.z), { count: 34, color: 0x120a0e, speed: 4, up: 3, life: 0.9, size: 0.2, gravity: 9 });
    this.F.grito(0.62, 0.9);
    this.act.callout('PATA ARRANCADA', '#ffd84a');
    B.hitBy(p, this.max * ARA.estocada.tira, { kind: 'ability', pata: true });
    if (this.passo === 'luta' && this.arrancadas % ARA.patas === 0) this.derruba(false);
  }

  // A MORDIDA: quem fica perto demais da cara é agarrado
  * mordida(p) {
    const X = ARA.mordida, B = this.boss, F = this.F;
    this.look(p.pos);
    let quem = null, foi = false;
    const c = v3(B.pos.x + Math.sin(B.yaw) * 2.9, 0, B.pos.z + Math.cos(B.yaw) * 2.9);
    F.P = { tilt: -0.22, hx: -0.45, jaw: 1, fast: 10 };
    this.golpes.add({ shape: 'circle', x: c.x, z: c.z, r: X.r, wind: X.wind * this.k, dmg: X.dmg, stun: 0, color: 0xff5a3a, onHit: (q) => { quem ||= q; }, onFire: () => { foi = true; } });
    while (!foi) yield;
    F.P = { tilt: 0.24, avanca: 0.35, hx: 0.5, jaw: 0.1, fast: 30 };
    this.w.audio.at(c, () => this.w.audio.play('impact', { volume: 0.8, pitch: 1.2 }));
    if (!alive(quem)) { yield* this.wait(0.8); F.P = {}; return; }
    this.agarrado = quem;
    quem.cancelAction?.();
    quem.setState('grabbed');
    quem.anim?.play('hit', { restart: true });
    const E = this.E = new Escape(this.act, quem, { ...X.escape, miss: this.tune(X.escape.miss) });
    this.act.callout('ESCAPE', '#ffd84a');
    let r = null;
    while (!r) {
      if (!alive(quem)) { r = 'morto'; break; }
      if (quem.state !== 'grabbed') quem.setState('grabbed');
      quem.stateTime = 0; quem.vel.set(0, 0, 0);
      const h = F.em(3, 0); quem.pos.set(h.x, 0, h.z); quem.yaw = B.yaw + Math.PI;
      F.P = { low: 0.35, hx: 0.3, jaw: 0.85 + Math.sin(F.t * 16) * 0.15, legs: (l) => (l.i === 0 ? { lift: 0.4, swing: 0.75, bend: -0.45, k: 1 } : null) };
      r = E.step(this.dt);
      if (!r) yield;
    }
    this.solta();
    if (r === 'free') { this.act.callout('SOLTOU', '#7dffb0'); quem.invuln = Math.max(quem.invuln || 0, 1); this.empurra(quem); F.P = { low: 0.3, jaw: 0.9, hx: -0.4 }; yield* this.wait(1.4); } else if (r === 'lost') { this.golpes.hurt(quem, X.fim, { stun: 0.9, sure: true }); this.empurra(quem); }
    F.P = {};
  }
  empurra(p) { const s = Math.sin(this.boss.yaw), c = Math.cos(this.boss.yaw), n = noCaminho(p.pos.x + s * 2, p.pos.z + c * 2); if (n.d < n.hw) { p.pos.x += s * 2; p.pos.z += c * 2; } }
  solta() { this.E?.close(); this.E = null; const p = this.agarrado; this.agarrado = null; if (p?.state === 'grabbed') { p.buffered = null; p.setState('idle'); } }

  // A TEIA em leque: quem é pego fica com os pés presos
  * teia(p) {
    const X = ARA.teia, B = this.boss, F = this.F, once = new Set();
    this.look(p.pos);
    let foi = false;
    F.P = { belly: 0.95, low: 0.3, tilt: 0.12, jaw: 0.4, fast: 7 };
    this.w.audio.at(B.pos, () => this.w.audio.play('whip', { volume: 0.8, pitch: 0.9 }));
    for (const a of this.fury() ? [-0.62, -0.21, 0.21, 0.62] : [-0.42, 0, 0.42]) {
      const yaw = B.yaw + a;
      this.golpes.add({ shape: 'strip', x: B.pos.x, z: B.pos.z, yaw, len: X.len, half: X.half, wind: X.wind * this.k, dmg: X.dmg, stun: 0, once, color: 0xdfe6e8, onHit: (q) => this.act.prende(q, X.hold), onFire: () => { foi = true; this.act.fio(B.pos, yaw, X.len); } });
    }
    while (!foi) yield;
    yield* this.wait(0.45);
    F.P = {};
    if (once.size) this.moveT = 0.1;
  }

  // A PISADA: ergue a frente do corpo e desce com tudo. A onda se pula
  * pisada() {
    const X = ARA.pisada, B = this.boss, F = this.F;
    F.P = { tilt: -0.42, y: 0.5, jaw: 1, hx: -0.3, fast: 6, legs: (l) => (l.i === 0 ? { lift: 1.2, swing: 0.4, k: 1 } : l.i === 1 ? { lift: 0.75, swing: 0.2, k: 1 } : null) };
    this.golpes.add({ shape: 'circle', x: B.pos.x, z: B.pos.z, r: 3.4, wind: X.wind * this.k, dmg: X.dmg, stun: 0.6, color: 0xff5a3a });
    this.F.grito(0.7, 0.5);
    yield* this.wait(X.wind * this.k);
    F.P = { tilt: 0.1, low: 0.35, fast: 34 };
    this.w.audio.play('shockwave', { volume: 0.8 });
    this.act.tremorPerto(B.pos, 0.6, 22); this.act.poeira(B.pos, 40);
    this.golpes.ring({ x: B.pos.x, z: B.pos.z, from: 3, to: X.to, speed: X.speed, dmg: X.dmg, stun: 0.5, color: 0xd8b08a });
    yield* this.wait(0.7);
    if (this.fury()) { this.golpes.ring({ x: B.pos.x, z: B.pos.z, from: 2, to: X.to, speed: X.speed, dmg: X.dmg, stun: 0.5, color: 0xd8b08a }); yield* this.wait(0.5); }
    F.P = {};
  }

  // A NINHADA: as filhas saem de baixo dela
  * ninhada() {
    const X = ARA.ninhada, B = this.boss, F = this.F, n = X.n[this.d.run?.difficulty] || 2;
    F.P = { belly: 0.6, low: 0.55, jaw: 0.7, fast: 6 };
    this.w.audio.at(B.pos, () => this.w.audio.play('skitter', { volume: 1, pitch: 0.7 }));
    yield* this.wait(0.8);
    const c = F.em(-2, 0);
    this.act.lodo(c, 26);
    if (this.act.vivas().length < X.max) this.act.chama(n, { r: 2.2, at: c });
    yield* this.wait(0.5);
    F.P = {};
  }

  // caiu: por uns segundos (as patas) ou de vez (a vida acabou)
  derruba(fim) {
    const B = this.boss;
    this.solta();
    this.presa = null;
    this.stopMove();
    B.frozen = true;
    this.F.passo = false;
    this.act.poeira(B.pos, 40);
    this.act.tremorPerto(B.pos, 0.6, 22);
    this.w.audio.play('impact', { volume: 1, pitch: 0.5 });
    if (!fim) { this.open = ARA.queda; this.act.callout('ELA CAIU! BATA AGORA', '#7dffb0'); return; }
    this.open = 0;
    this.passo = 'fim';
    this.agonia = ARA.levanta;
    for (const z of this.act.vivas()) if (!z.host) z.setState('leave');
    this.act.callout(this.rasgada ? 'O TIRO. AGORA' : 'A BOLSA! RASGUE A BOLSA', '#ffd84a');
  }
  agoniza(dt) {
    const F = this.F, B = this.boss;
    B.frozen = true;
    F.pos.set(B.pos.x, 0, B.pos.z);
    F.P = { low: 1, jaw: 0.95 + Math.sin(F.t * 5) * 0.12, hx: -0.25, roll: 0.05, legs: (l) => ({ lift: 0.62 + Math.sin(F.t * 6 + l.i * 1.7 + l.s) * 0.12, bend: 0.3, swing: Math.sin(F.t * 4 + l.i) * 0.15, k: 1 }) };
    if (this.act.vivos().length) this.agonia -= dt;
    if (this.agonia > 0) return;
    // demorou: ela se levanta com um resto de vida
    this.passo = 'luta';
    B.hp = Math.max(B.hp, this.max * ARA.volta);
    B.frozen = false;
    this.moveT = 0.8;
    F.P = {};
    F.grito(0.5);
    this.act.callout('ELA SE LEVANTOU', '#ff6a4a');
  }

  talkers() {
    const B = this.boss, F = this.F, out = [], item = (id, o) => out.push(this.act.item(id, o));
    if (!B || this.done) return out;
    if (this.presa) item('pata', { pos: this.presa.pos, reach: 2.4, holdTime: ARA.estocada.hold, verb: 'Segure: arrancar a pata', fire: (p) => this.arranca(p) });
    if (this.passo !== 'fim') return out;
    if (!this.rasgada) for (const s of [-1, 1]) item(`bolsa${s}`, { pos: F.em(0.1, 0, s * 2.3), reach: 2.1, holdTime: ARA.bolsa, verb: 'Segure: rasgar a bolsa', fire: () => this.rasga(s) });
    item('tiro', { pos: F.em(3.4, 0), reach: 1.8, holdTime: this.rasgada ? ARA.tiro : ARA.tiroCedo, verb: this.rasgada ? 'Segure: atirar na boca' : 'Segure: atirar agora e perder quem está na bolsa', fire: (p) => this.tiro(p) });
    return out;
  }
  rasga(lado) {
    if (this.rasgada || this.passo !== 'fim') return;
    this.rasgada = true;
    this.agonia = Math.max(this.agonia, 12);
    this.F.abre();
    this.F.grito(0.8, 0.8);
    this.w.audio.play('bladeHit', { volume: 0.9, pitch: 0.7 });
    const q = this.F.em(-0.6, 0, lado * 3.4);
    this.act.resgata(q, lado);
    this.act.callout('CAIU DA BOLSA. ESTÁ RESPIRANDO', '#7dffb0');
  }

  tiro(p) {
    if (this.passo !== 'fim' || this.fogo) return;
    this.fogo = true;
    this.passo = 'cena';
    const act = this.act, F = this.F, boca = F.em(3.0, 1.35), salvou = this.rasgada, q = F.em(6.2, 0), lado = F.em(6.4, 1.6, 2.6);
    this.golpes.clear();
    for (const z of act.vivas()) z.kill();
    p.pos.set(q.x, 0, q.z); p.vel.set(0, 0, 0); p.yaw = F.yaw + Math.PI;
    if (p.rig) { p.rig.root.position.copy(p.pos); p.rig.root.rotation.y = p.yaw; }
    let queima = 0;
    const lines = [{ who: 'player', text: 'Abre a boca.' }];
    const shots = [{ pos: F.em(8.6, 1.9, 1.2), look: F.em(1.5, 1.3) }];
    if (salvou) {
      const id = act.vitima.id;
      lines.push({ who: id, text: 'Quanto tempo eu fiquei ali dentro?' }, { who: 'player', text: 'Tempo demais. Consegue andar?' }, { who: id, text: 'Para longe daqui? Consigo correr.' });
      const C = act.companheiro?.G.pos || F.em(0, 0, 3), k = Math.atan2(C.x - F.pos.x, C.z - F.pos.z), cam = v3(C.x + Math.sin(k + 0.7) * 2.6, 1.5, C.z + Math.cos(k + 0.7) * 2.6);
      shots.push({ pos: cam, look: v3(C.x, 1.05, C.z) }, { pos: lado, look: v3(q.x, 1.4, q.z) }, { pos: cam.clone().add(v3(0, 0.25, 0)), look: v3(C.x, 1.2, C.z) });
    } else { lines.push({ who: 'player', text: 'Eu sinto muito. Não vi outro jeito.' }); shots.push({ pos: lado, look: v3(q.x, 1.4, q.z) }); }
    act.cena(lines, shots, {
      hush: { 1: 2.6 },
      beats: { 1: () => {
        const de = v3(q.x, 1.4, q.z);
        for (let i = 0; i <= 14; i++) this.w.fx.burst(de.clone().lerp(boca, i / 14), { count: 5, color: 0xff6a3a, kind: 'smoke', speed: 0.6, up: 0.5, life: 0.9, size: 0.3 });
        this.w.fx.burst(boca, { count: 60, color: 0xff8a3a, speed: 6, up: 3, life: 0.8, size: 0.25 });
        this.w.audio.play('explosion', { volume: 0.9, pitch: 1.1 });
        F.grito(0.36);
        queima = 1;
        if (salvou) act.companheiro?.levanta();
      } },
      tick: (dt) => {
        act.companheiro?.update(dt);
        if (!queima) return;
        queima += dt;
        F.P = { low: Math.min(1.35, 1 + queima * 0.08), jaw: 1, hx: -0.5 + queima * 0.12, legs: (l) => ({ lift: 0.75 + Math.sin(F.t * 13 + l.i) * 0.1 / queima, bend: 0.9, k: 1 }) };
        const M = act.mata.fire; M.position.copy(F.em(0, 2.4)); M.intensity = 60 + Math.sin(F.t * 9) * 14;
        for (let i = 0; i < 2; i++) this.w.fx.burst(F.em((Math.random() - 0.5) * 3, 0.8 + Math.random() * 1.6, (Math.random() - 0.5) * 3), { count: 2, color: Math.random() < 0.6 ? 0xff7a20 : 0x201814, kind: 'smoke', speed: 0.7, up: 2.4, life: 0.9, size: 0.6, grow: 0.8 });
      },
      onEnd: () => {
        const D = this.d;
        for (const z of act.vivas()) z.kill();
        D.giveXp(D.D.xp.boss || 300);
        D.giveCoins(12);
        this.vencida = true;
        act.manha(salvou);
      },
    });
  }

  stopMove() { this.solta?.(); super.stopMove(); if (this.F) this.F.P = {}; }
  dispose() { this.solta(); this.presa = null; const act = this.act, g = act.guide; super.dispose(); act.guide = g; }
}

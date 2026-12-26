// A ARACNASITA na Floresta das Aranhas (docs/FLORESTA-DAS-ARANHAS.md, trechos 5 a 8): o corpo dela, a cena do brilho vermelho, a
// PERSEGUIÇÃO pela trilha e o DUELO nos fundos do bar. Cânone (wiki): a Cobaia 02 tem uma bolsa na barriga onde guarda gente viva, crava a
// pata com lodo, prende com teia, solta as filhas, sente quem mexe na teia dela e só cai com um tiro de sinalizador na boca. A decisão do
// dono: quem joga salva o Thiago. PROPOSTA: a pata que fica presa no chão, a ordem dos golpes e todos os números.
import { nearFade } from '../render/nearFade.js';
import * as THREE from 'three';
import { angleDiff } from '../core/util.js';
import { Passada, aranhaRig, posar } from '../models/aranhaRig.js';
import { BossFight, body, cutscene } from './bossBase.js';
import { MinasCutscene } from './minasFights.js';
import { Escape, alive, dist2 } from './cavernaGolpes.js';
import { Ritmo } from './ritmo.js';
import { npcPiece } from '../models/npcRig.js';
import { BAR, TRECHOS, noCaminho, ponto } from './florestaMapa.js';

export const ARA = {
  scale: 2.5,
  fuga: { speed: 9.8, slow: 4.2, gap: 5, folga: 9, start: 10, pega: 2.7, escape: { need: 4, miss: 2, time: 1.15, min: 0.6 }, dmg: 0.22, recua: 6, queimada: 2.6, wind: 1.5, arma: 0.25, every: 2.6, r: 1.35, golpe: 0.1 }, // arma: s com a bola presa no abdômen; o resto do wind ela voa por cima de quem foge
  diff: { easy: 0.86, normal: 0.94, hard: 1, superhard: 1.04, annihilation: 1.08 }, // o passo dela atrás do grupo
  de_pe: 0.42, atras: 1, caida: 1.6, longe: 0.75, // quanto do dano entra: de pé, na barriga por trás, caída, de longe
  estocada: { wind: 0.95, len: 6.8, half: 0.8, dmg: 0.13, stun: 0.7, presa: 3.6, hold: 1, tira: 0.06, crava: { need: 3, miss: 2, time: 1.15, min: 0.6 }, fim: 0.1 },
  mordida: { wind: 0.85, r: 2.3, dmg: 0.05, fim: 0.2, escape: { need: 4, miss: 2, time: 1.1, min: 0.55 } },
  teia: { wind: 1, len: 14, r: 0.7, vel: 13, dmg: 0.04, entre: 0.16 },
  salto: { wind: 1.15, trava: 0.45, r: 3, alto: 5.2, dmg: 0.15, stun: 0.8, voo: 0.62 },
  cabeca: { hold: 0.5, dano: 0.05, ritmo: { need: 3, miss: 2, time: 0.95, aperta: 0.88 }, joga: 0.06 }, // subir nela quando cai: três golpes no tempo certo
  mira: { ritmo: { time: 0.62, antes: 0.12, depois: 0.07, gap: 0.5 }, lento: 0.42, fecha: 1.15, dmg: 0.1 },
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
    this.passada = this.R?.J.legs[0]?.knee ? new Passada(this.R, { folga: 0.36, alto: 0.34, onPe: (l, v) => this.pisou(l, v) }) : null;
    this.last = v3(0, 0, 0);
    this.lost = 0;
    if (!this.R) return;
    this.w.scene.add(this.R.root);
    this.R.root.visible = false;
    this.R.meshes?.forEach?.((m) => { m.castShadow = true; });
    this.R.root.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) nearFade(m, 1.1, 2.4); }); // a pata colada na câmera some
    // quem está na bolsa, encolhido: atrás, no fim do abdômen (dono, 2026-12-25)
    this.dentro = new THREE.Group();
    this.dentro.scale.setScalar(0.27);
    this.dentro.position.set(0, -0.2, 0);
    this.R.J.sac?.add(this.dentro);
    this.preso = body(act, act.vitima.model, v3(0, 0, 0), 0);
    if (this.preso.rig) {
      this.dentro.add(this.preso.rig.root); this.preso.anim?.play('cower', { blend: 0 });
      // contra a luz da gelatina só se vê o vulto de quem está dentro
      const vulto = new THREE.MeshBasicMaterial({ color: 0x1c0a04 });
      this.preso.rig.root.traverse((o) => { if (o.isMesh) { o.material = vulto; o.castShadow = false; if (o.userData.isOutline) o.visible = false; } });
    }
    // a BOLSA: gelatina âmbar; o fundo aceso fica atrás de quem está dentro e a frente é só um véu
    let geo = null;
    this.R.root.traverse((o) => {
      const m = o.isMesh && !o.userData.isOutline && o.material;
      if (!m?.name?.includes('bolsa') || m.name.includes('veia')) return;
      m.color.set(0x5a2a08); m.emissive.set(0xc8660f); m.emissiveIntensity = 0.42; m.transparent = true; m.opacity = 0.34; m.depthWrite = false; m.side = THREE.FrontSide;
      o.castShadow = false; o.renderOrder = 2; this.gel = m; geo = o.geometry;
    });
    if (geo) { const fundo = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xb8560c, side: THREE.BackSide })); fundo.scale.setScalar(0.985); fundo.userData.sharedGeometry = true; this.R.J.sac?.add(fundo); this.fundo = fundo; }
  }
  mostra(x, z, yaw, y = 0) { this.vista = true; this.pos.set(x, y, z); if (this.passada) this.passada.antes = null; for (const l of this.R?.J.legs || []) l.pe = null; this.last.copy(this.pos); this.yaw = yaw; this.P = {}; if (this.R) this.R.root.visible = true; this.update(0); }
  some() { this.vista = false; if (this.R) this.R.root.visible = false; this.act.mata.red.intensity = 0; }
  // cada mão que bate no chão: o baque e a poeira do tamanho do passo
  pisou(l, v) {
    if (!this.vista || this.pos.y > 0.5) return;
    const forte = Math.min(1, 0.35 + v * 0.09);
    if (l.pe) this.w.fx.burst(v3(l.pe.x, 0.12, l.pe.z), { count: Math.round(3 + forte * 4), color: 0x4a4236, kind: 'smoke', speed: 1.1, up: 0.6, life: 0.6, size: 0.4, grow: 0.8 });
    if (this.t - (this.baque || 0) < 0.13) return;
    this.baque = this.t;
    this.w.audio.at(l.pe || this.pos, () => this.w.audio.play('impact', { volume: 0.28 * forte + 0.08, pitch: 0.55 }));
    if (this.passo) this.act.tremorPerto(this.pos, 0.07 * forte, 14);
  }
  // a cabeça procura alguém: quem faz barulho, ou quem está mais perto
  olha(p, dt) { const a = p ? Math.max(-0.9, Math.min(0.9, angleDiff(this.yaw, Math.atan2(p.x - this.pos.x, p.z - this.pos.z)))) : Math.sin(this.t * 0.7) * 0.5; this.cabeca = (this.cabeca || 0) + (a - (this.cabeca || 0)) * Math.min(1, dt * 5); }
  // um ponto do corpo dela no mundo (y em metros)
  em(f, y, lado = 0) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return v3(this.pos.x + s * f + c * lado, y, this.pos.z + c * f - s * lado); }
  // a bolsa, atrás: onde ela está agora (o abdômen balança)
  bolsa(y = 2) { const q = this.R?.J.sac?.getWorldPosition(v3(0, 0, 0)) || this.em(-2.6, y); return q; }
  grito(pitch = 0.55, volume = 1) { this.w.audio.play('scream', { volume, pitch }); this.act.tremorPerto(this.pos, 0.5, 26); }
  update(dt) {
    if (!this.vista) return;
    this.t += dt;
    const mv = Math.hypot(this.pos.x - this.last.x, this.pos.z - this.last.z), v = dt > 0 ? mv / dt : 0;
    this.last.copy(this.pos);
    this.ph += mv * 1.5;
    this.anda = (this.anda || 0) + (Math.min(1, v / 2) - (this.anda || 0)) * Math.min(1, dt * 8);
    const red = this.act.mata.red;
    red.position.copy(this.bolsa()).setY(3 + this.pos.y);
    red.intensity = this.aberta ? 0 : 34 + Math.sin(this.t * 2.4) * 9;
    if (!this.R) return;
    const R = this.R, P = this.P;
    R.root.position.set(this.pos.x, this.pos.y + (P.y || 0), this.pos.z);
    R.root.rotation.set(0, this.yaw, 0);
    R.scene.position.z = P.avanca || 0;
    if (this.passada && this.pos.y < 0.5) this.passada.update(dt, this.pos, this.yaw);
    posar(R, { t: this.t, ph: this.ph, walk: this.anda, dt, fast: P.fast || 9, passada: this.passada, hy: this.cabeca || 0, ...P });
    if (this.preso.anim && !this.aberta) this.preso.anim.update(dt);
  }
  // a bolsa aberta: some o brilho e quem estava dentro
  abre() {
    this.aberta = true;
    this.dentro && (this.dentro.visible = false);
    const s = this.R?.J.sac;
    if (s) { s.scale.set(0.92, 0.8, 0.3); s.position.z += 0.24; } // murcha contra o abdômen
    if (this.fundo) this.fundo.visible = false;
    if (this.gel) { this.gel.emissiveIntensity = 0.03; this.gel.opacity = 0.6; }
    const p = this.bolsa();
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
    { pos: F.em(-6.4, 3.3, 3.6), look: F.em(-2.4, 2.5, 0) },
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
    this.zonza = 0.9; this.golpe = 1.6; this.frente = 0; this.pegos = 0;
    const q = ponto(this.s);
    F.mostra(q.x, q.z, q.yaw);
    F.passo = true;
    act.callout('CORRA!', '#ff4a3a');
    act.hint('Pule os troncos caídos. Não olhe para trás', 5);
  }
  update(dt, group) {
    const X = ARA.fuga, act = this.act, F = this.F;
    if (this.preso) { this.segura(dt); return; }
    const ss = group.map((p) => act.sDe(p)), last = Math.min(...ss), vai = group[ss.indexOf(last)], gap = last - this.s;
    if (Math.max(...ss) > TRECHOS.patio[0] + 5) { for (const p of group) if (act.sDe(p) < TRECHOS.patio[0] + 1.5) { const q = ponto(TRECHOS.patio[0] + 3, -1.4); p.pos.set(q.x, 0, q.z); } act.entraPatio(); return; }
    this.zonza = Math.max(0, this.zonza - dt);
    const v = this.zonza > 0 ? 0 : Math.max(X.slow, Math.min(X.speed * this.k * (gap > X.folga ? 1.22 : 1), X.slow + (gap - X.gap) * 1.1)); // longe demais, ela dispara até voltar às costas de quem foge
    this.s += v * dt;
    const q = ponto(this.s, Math.sin(this.s * 0.35) * 0.5);
    F.pos.set(q.x, 0, q.z);
    F.yaw += angleDiff(F.yaw, q.yaw) * Math.min(1, dt * 6);
    F.olha(vai.pos, dt);
    F.P = this.zonza > 0 ? { low: 0.3, jaw: 0.8, hx: -0.3 } : { jaw: 0.6 + Math.sin(F.t * 6) * 0.25, tilt: 0.06, hx: -0.12, ...(this.bate > 0 ? { belly: this.teia ? 1.2 : 1.5, fast: 20 } : null) };
    if (this.bate > 0) this.bate -= dt;
    // a bola fica na ponta do abdômen até sair; quem foge está de costas para ela: ouve o estalo atrás e vê a sombra crescer na frente
    if (this.teia) { const b = F.em(0.6, 3.5); if (this.teia.t < X.arma) Object.assign(this.teia.de, { x: b.x, y: b.y, z: b.z }); else { this.teia = null; this.w.audio.at(b, () => this.w.audio.play('whip', { volume: 1.3, pitch: 0.85 })); } }
    // sem parar de correr, ergue o abdômen e lança a teia onde a pessoa vai pisar
    if ((this.golpe -= dt) <= 0 && gap < 18 && !this.zonza) { // de longe também: quem só corre não passava por golpe nenhum
      this.golpe = X.every; this.bate = X.arma + 0.2;
      const u = ponto(last + Math.max(1.5, Math.hypot(vai.vel.x, vai.vel.z) * (X.wind - 0.08)), (Math.random() - 0.5) * 2.4);
      const boca = F.em(0.6, 3.5);
      this.teia = act.golpes.add({ shape: 'circle', ver: 'bola', seda: true, gros: 1.3, voo: X.wind - X.arma, malha: act.mata.solta('bola_teia', new THREE.Matrix4()), de: { x: boca.x, y: boca.y, z: boca.z }, x: u.x, z: u.z, r: X.r, wind: X.wind, dmg: X.golpe, stun: 0.4, color: 0xff5a3a, onFire: () => { this.w.audio.at({ x: u.x, y: 0, z: u.z }, () => this.w.audio.play('impact', { volume: 1, pitch: 0.7 })); act.seda(u.x, u.z, 14); act.tremorPerto(v3(u.x, 0, u.z), 0.16); } });
    }
    // as pequenas que vêm de frente
    const marcos = [TRECHOS.fuga[0] + 38, TRECHOS.fuga[0] + 74];
    if (this.frente < marcos.length && last > marcos[this.frente]) { this.frente++; const u = ponto(last + 12); act.chama(2, { r: 2.4, at: u, bold: true }); }
    if (gap < X.pega && !this.zonza && !vai.isInvulnerable?.()) this.pega(vai);
  }
  // um cartucho na cara: ela recua e leva um tempo para achar o rastro de novo
  queimada() {
    const F = this.F;
    this.zonza = ARA.fuga.queimada; this.s = Math.max(0, this.s - ARA.fuga.recua); this.bate = 0; this.teia = null;
    this.act.golpes.clear();
    F.grito(0.8, 0.9);
    this.w.fx.burst(F.em(2.6, 1.8), { count: 40, color: 0xff7a3a, speed: 5, up: 3, life: 0.7, size: 0.22 });
    this.act.callout('ELA RECUOU', '#7dffb0');
  }
  pega(p) {
    this.preso = p; this.pegos++; this.teia = null;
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
    // ela desce do telhado do bar, na frente de quem acabou de sair dele
    const cima = v3(BAR.x - 0.6, 3.55, BAR.z - 0.4), chao = v3(0.4, 0, -396.5), yaw = 0;
    this.guide = { pos: chao.clone(), yaw, rig: null, anim: null };
    this.d.players.forEach((p, i) => { if (p.state === 'ko') return; p.pos.set(-0.9 + i * 1.7, 0, -387.5); p.vel.set(0, 0, 0); p.yaw = Math.PI; p.setState('idle'); if (p.rig) { p.rig.root.position.copy(p.pos); p.rig.root.rotation.y = p.yaw; } });
    fera.mostra(cima.x, cima.z, yaw, cima.y);
    const espreita = { low: 0.75, jaw: 0.55, hx: 0.55, legs: (l) => ({ lift: l.i < 2 ? -0.42 : 0.1, bend: l.i < 2 ? -0.25 : 0.2, swing: 0, k: 1 }) };
    fera.P = espreita;
    let desce = -1;
    const pousa = () => { fera.pos.copy(chao); fera.P = {}; fera.desceu = true; if (fera.passada) fera.passada.antes = null; };
    act.cena([
      { who: 'player', text: 'O barulho não era o vento. Ela está em cima do bar.' },
      { who: 'player', text: 'A casca dela é grossa demais. O cartucho tem que entrar pela boca.' },
      { who: 'player', text: 'Desce daí.' },
    ], [
      { pos: v3(-2.4, 1.5, -384.6), look: v3(cima.x, 3.9, cima.z) },
      { pos: v3(cima.x + 2.4, 3.1, cima.z + 6.6), look: v3(cima.x, 4.6, cima.z) },
      { pos: v3(-5.4, 1.1, -386.4), look: v3(0.6, 2.6, -398.5) },
    ], {
      hush: { 2: 2.2 },
      beats: { 1: () => { fera.P = { ...espreita, jaw: 1, hx: 0.8 }; fera.grito(0.6, 0.6); }, 2: () => { desce = 0; } },
      tick: (dt) => {
        if (desce < 0 || fera.desceu) return;
        desce += dt;
        const k = Math.min(1, Math.max(0, (desce - 0.45) / 0.62));
        if (desce < 0.45) { fera.P = { low: 1.1, jaw: 0.9, hx: 0.3, legs: () => ({ lift: 0.35, bend: -0.2, k: 1 }) }; return; }
        fera.pos.lerpVectors(cima, chao, k); fera.pos.y = cima.y * (1 - k) + Math.sin(k * Math.PI) * 1.9 * (1 - k * 0.4);
        fera.P = { tilt: 0.3 * k - 0.15, jaw: 1, fast: 16, legs: (l) => ({ lift: l.i < 2 ? 0.9 : 0.35, bend: 0.25, swing: l.i < 2 ? 0.3 : -0.2, k: 1 }) };
        if (k < 1) return;
        pousa();
        fera.P = { low: 0.6, tilt: 0.08, jaw: 0.7, fast: 30 };
        this.w.after(0.35, () => { if (!this.done) { fera.P = { jaw: 1, hx: -0.4, tilt: -0.2, legs: (l) => (l.i < 1 ? { lift: 1.05 + Math.sin(fera.t * 6 + l.s) * 0.06, swing: 0.35, k: 1 } : null) }; } });
        act.poeira(chao, 60); act.tremorPerto(chao, 0.7, 26);
        this.w.audio.play('explosion', { volume: 0.7, pitch: 0.7 });
        fera.grito(0.42);
      },
      onEnd: () => { pousa(); if (!fera.vista) fera.mostra(chao.x, chao.z, yaw); this.comeca(); },
    });
  }

  text() { return this.passo === 'mira' ? 'Espere ela abrir a boca' : this.passo === 'fim' ? (this.rasgada ? 'Atire o sinalizador na boca dela' : 'Rasgue a bolsa antes do tiro') : this.open > 0 ? 'Ela caiu. Suba na cabeça dela' : this.presa ? 'A pata ficou presa no chão' : 'Derrote a Aracnasita'; }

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
    if (this.passo === 'mira') { this.mirando(dt); return; }
    F.olha(this.alvo().p?.pos, dt);
    if (this.open > 0) {
      if (this.montado) this.monta(dt); else this.open -= dt;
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
    F.pos.set(B.pos.x, this.voo || 0, B.pos.z);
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
    if (d > 4) L.push('teia', 'teia');
    if (d > 6 && this.arrancadas < 4) L.push('salto');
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
      this.golpes.add({ shape: 'strip', ver: 'corpo', x: B.pos.x, z: B.pos.z, yaw, len: X.len + longe, half: X.half, wind, dmg: X.dmg, stun: X.stun, color: 0xff5a3a, onHit: (q) => { pegou = q; }, onFire: () => { foi = true; } });
      yield* this.wait(wind);
      while (!foi) yield;
      if (longe) { B.pos.x += Math.sin(yaw) * Math.min(4, longe); B.pos.z += Math.cos(yaw) * Math.min(4, longe); }
      const ponta = v3(B.pos.x + Math.sin(yaw) * 5.2, 0, B.pos.z + Math.cos(yaw) * 5.2);
      F.P = { tilt: 0.16, avanca: 0.5, jaw: 0.5, fast: 34, legs: (o) => (o === l ? { lift: -0.05, bend: 0.55, swing: 0.4, k: 1 } : null) };
      this.w.audio.at(ponta, () => this.w.audio.play('impact', { volume: 1, pitch: 0.6 }));
      this.act.poeira(ponta, 16); this.act.lodo(ponta, 10); this.act.tremorPerto(ponta, 0.35);
      yield* this.wait(0.25);
      if (pegou && this.fury() && alive(pegou)) { yield* this.crava(pegou, l, ponta); break; }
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
  // ESTACAR (cânone): a pata atravessa a roupa e o lodo segura a pessoa no chão. Os botões, um por vez, para se soltar
  * crava(p, l, ponta) {
    const X = ARA.estocada, F = this.F;
    this.agarrado = p;
    p.cancelAction?.(); p.setState('grabbed'); p.anim?.play('hit', { restart: true });
    const E = this.E = new Escape(this.act, p, { ...X.crava, miss: this.tune(X.crava.miss) });
    this.act.callout('PRESO NO LODO', '#ffd84a');
    let r = null, t = 0;
    while (!r) {
      if (!alive(p)) { r = 'morto'; break; }
      if (p.state !== 'grabbed') p.setState('grabbed');
      p.stateTime = 0; p.vel.set(0, 0, 0);
      p.pos.x += (ponta.x - p.pos.x) * 0.2; p.pos.z += (ponta.z - p.pos.z) * 0.2;
      t += this.dt;
      F.P = { tilt: 0.2, avanca: 0.5, jaw: 0.8 + Math.sin(F.t * 12) * 0.15, hx: 0.35, legs: (o) => (o === l ? { lift: -0.05 + Math.sin(F.t * 15) * 0.025, bend: 0.55, swing: 0.4, k: 1 } : null) };
      if (Math.random() < 0.25) this.act.lodo(ponta, 2);
      r = E.step(this.dt);
      if (!r) yield;
    }
    this.solta();
    if (r === 'free') { this.act.callout('SOLTOU', '#7dffb0'); p.invuln = Math.max(p.invuln || 0, 1); yield* this.wait(0.8); } else if (r === 'lost') { this.golpes.hurt(p, X.fim, { stun: 0.8, sure: true }); this.empurra(p); }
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
    this.golpes.add({ shape: 'circle', ver: 'corpo', x: c.x, z: c.z, r: X.r, wind: X.wind * this.k, dmg: X.dmg, stun: 0, color: 0xff5a3a, onHit: (q) => { quem ||= q; }, onFire: () => { foi = true; } });
    while (!foi) yield;
    B.pos.x += Math.sin(B.yaw) * 0.9; B.pos.z += Math.cos(B.yaw) * 0.9; // o corpo inteiro vai junto com a boca
    F.P = { tilt: 0.24, avanca: 0.6, hx: 0.5, jaw: 0.1, fast: 30 };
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

  // A TEIA (cânone: dispara teia): ergue o abdômen por cima do corpo e lança as bolas, uma atrás da outra. Quem é pego vira casulo; dá para
  // desviar, bloquear ou cortar no ar. A que erra vira teia no chão
  * teia(p) {
    const X = ARA.teia, B = this.boss, F = this.F, leque = this.fury() ? [-0.5, 0.5, -0.17, 0.17] : [-0.34, 0.34, 0];
    this.look(p.pos);
    let foi = 0;
    F.P = { belly: 1.25, low: 0.35, tilt: 0.16, jaw: 0.4, fast: 6 };
    this.w.audio.at(B.pos, () => this.w.audio.play('creak', { volume: 0.9, pitch: 0.8 }));
    leque.forEach((a, i) => {
      const yaw = B.yaw + a, s = Math.sin(yaw), c = Math.cos(yaw);
      this.golpes.add({ shape: 'strip', ver: 'corpo', x: B.pos.x + s * 1.6, z: B.pos.z + c * 1.6, yaw, len: X.len, half: X.r, wind: X.wind * this.k + i * X.entre, dmg: 0, stun: 0, ghost: true, color: 0xdfe6e8, onFire: () => {
        foi++;
        this.w.audio.at(B.pos, () => this.w.audio.play('whip', { volume: 1, pitch: 0.9 + i * 0.08 }));
        F.P = { ...F.P, belly: 1.5, fast: 24 };
        this.w.after(0.07, () => { if (F.P.belly) F.P = { ...F.P, belly: 1.15, fast: 14 }; });
        const boca = F.em(0.6, 3.5); // a ponta do abdômen, dobrado por cima da cabeça
        this.w.fx.burst(boca, { count: 14, color: 0xdfe6e8, kind: 'smoke', speed: 1.8, up: 0.6, life: 0.5, size: 0.4 });
        this.act.bolaDeTeia(boca, { x: B.pos.x + s * X.len * 0.72, y: 0.9, z: B.pos.z + c * X.len * 0.72 }, X.vel, X.r, (q) => this.act.enrola(q, X.dmg));
      } });
    });
    while (foi < leque.length) yield;
    yield* this.wait(0.55);
    F.P = {};
  }

  // O SALTO: agacha, some no alto e cai em cima da sombra. A marca segue a pessoa e trava antes da queda
  * salto(p) {
    const X = ARA.salto, B = this.boss, F = this.F, wind = X.wind * this.k, de = v3(B.pos.x, 0, B.pos.z);
    this.look(p.pos);
    let foi = false, t = 0;
    const n = noCaminho(p.pos.x, p.pos.z), O = this.golpes.add({ shape: 'circle', ver: 'corpo', x: p.pos.x, z: p.pos.z, r: X.r, wind, dmg: X.dmg, stun: X.stun, color: 0xff5a3a, onFire: () => { foi = true; } });
    this.w.audio.at(B.pos, () => this.w.audio.play('scream', { volume: 0.6, pitch: 0.8 }));
    while (!foi) {
      t += this.dt;
      if (t < wind - X.trava && alive(p)) { const m = noCaminho(p.pos.x, p.pos.z), k = m.d > m.hw - 2.2 ? (m.hw - 2.2) / m.d : 1; O.x += (m.x + (p.pos.x - m.x) * k - O.x) * Math.min(1, this.dt * 6); O.z += (m.z + (p.pos.z - m.z) * k - O.z) * Math.min(1, this.dt * 6); this.look(v3(O.x, 0, O.z)); }
      const k = Math.max(0, (t - (wind - X.voo)) / X.voo);
      if (!k) F.P = { low: 0.95, jaw: 0.8, hx: -0.2, fast: 9 };
      else { // no ar
        const e = Math.min(1, k); if (!this.voando) { this.voando = true; de.set(B.pos.x, 0, B.pos.z); this.act.poeira(de, 24); this.w.audio.at(B.pos, () => this.w.audio.play('jump', { volume: 1, pitch: 0.5 })); }
        B.pos.x = de.x + (O.x - de.x) * e; B.pos.z = de.z + (O.z - de.z) * e; this.voo = Math.sin(e * Math.PI) * X.alto;
        F.P = { tilt: -0.3 + 0.6 * e, jaw: 1, fast: 18, legs: (l) => ({ lift: l.i < 2 ? 1 : 0.4, bend: 0.2, swing: l.i < 2 ? 0.35 : -0.25, k: 1 }) };
      }
      yield;
    }
    void n;
    this.voo = 0; this.voando = false;
    F.P = { low: 0.7, tilt: 0.1, jaw: 0.6, fast: 34 };
    if (F.passada) F.passada.antes = null;
    this.w.audio.play('shockwave', { volume: 0.7 });
    this.act.tremorPerto(B.pos, 0.55, 22); this.act.poeira(B.pos, 44); this.act.lodo(B.pos, 20);
    yield* this.wait(1);
    F.P = {};
  }

  // A PISADA: ergue a frente do corpo e desce com tudo. A onda se pula
  * pisada() {
    const X = ARA.pisada, B = this.boss, F = this.F;
    F.P = { tilt: -0.42, y: 0.5, jaw: 1, hx: -0.3, fast: 6, legs: (l) => (l.i === 0 ? { lift: 1.2, swing: 0.4, k: 1 } : l.i === 1 ? { lift: 0.75, swing: 0.2, k: 1 } : null) };
    this.golpes.add({ shape: 'circle', ver: 'corpo', x: B.pos.x, z: B.pos.z, r: 3.4, wind: X.wind * this.k, dmg: X.dmg, stun: 0.6, color: 0xff5a3a });
    this.F.grito(0.7, 0.5);
    yield* this.wait(X.wind * this.k);
    F.P = { tilt: 0.1, low: 0.35, fast: 34 };
    this.w.audio.play('shockwave', { volume: 0.8 });
    this.act.tremorPerto(B.pos, 0.6, 22); this.act.poeira(B.pos, 40);
    this.golpes.ring({ x: B.pos.x, z: B.pos.z, from: 3, to: X.to, speed: X.speed, dmg: X.dmg, stun: 0.5, color: 0xd8b08a });
    this.act.hint('Pule a onda', 1.6);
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
    this.desmonta();
    this.presa = null;
    this.voo = 0; this.voando = false;
    this.stopMove();
    B.frozen = true;
    this.F.passo = false;
    this.act.poeira(B.pos, 40);
    this.act.tremorPerto(B.pos, 0.6, 22);
    this.w.audio.play('impact', { volume: 1, pitch: 0.5 });
    if (!fim) { this.open = ARA.queda; this.act.callout('ELA CAIU! SUBA NELA', '#7dffb0'); return; }
    this.open = 0;
    this.passo = 'fim';
    this.agonia = ARA.levanta;
    for (const z of this.act.vivas()) if (!z.host) z.setState('leave');
    this.act.callout(this.rasgada ? 'O TIRO. AGORA' : 'A BOLSA! RASGUE A BOLSA', '#ffd84a');
  }
  // SUBIR NELA: três golpes na cabeça, cada um no tempo certo; quem erra é jogado longe
  sobe(p) {
    if (this.montado || this.open <= 0 || this.passo !== 'luta') return;
    p.cancelAction?.(); p.setState('grabbed'); p.buffered = null;
    this.montado = { p, R: new Ritmo(this.act, p, { ...ARA.cabeca.ritmo, texto: 'Acerte a cabeça quando o anel fechar' }), bate: 0 };
    this.open = Math.max(this.open, 2.5);
    this.w.audio.play('jump', { volume: 0.7 });
  }
  monta(dt) {
    const M = this.montado, p = M.p, F = this.F, X = ARA.cabeca;
    if (!alive(p)) { this.desmonta(); return; }
    const h = F.em(1.5, 1.62), up = 1 - Math.min(1, (M.t = (M.t || 0) + dt) / 0.4);
    p.setState('grabbed'); p.stateTime = 0; p.vel.set(0, 0, 0);
    p.pos.set(h.x, h.y - up * 1.6 + Math.sin(Math.min(1, M.t / 0.4) * Math.PI) * 0.7, h.z); p.yaw = F.yaw;
    const r = M.R.step(dt);
    if (r === 'hit') {
      p.anim?.play('punch_down', { restart: true }); if (p.anim?.current !== 'punch_down') p.anim?.play('hammer_v', { restart: true });
      const c = F.em(2.6, 1.5);
      this.w.fx.burst(c, { count: 26, color: 0x120a0e, speed: 4, up: 3, life: 0.7, size: 0.18, gravity: 9 });
      this.w.audio.at(c, () => this.w.audio.play('heavyPunch', { volume: 1, pitch: 0.8 }));
      this.act.tremorPerto(F.pos, 0.35, 16); F.grito(0.75 + M.R.R.hits * 0.08, 0.6);
      this.boss.hitBy(p, this.max * X.dano, { kind: 'ability', pata: true });
      if (this.passo !== 'luta') return; // foi o último
    } else if (r) this.act.tremorPerto(F.pos, 0.2, 12);
    const fim = M.R.R.result;
    if (!fim) return;
    this.desmonta();
    const q = F.em(4.6, 0, 1.2), n = noCaminho(q.x, q.z), k = n.d > n.hw - 0.6 ? (n.hw - 0.6) / n.d : 1;
    p.pos.set(n.x + (q.x - n.x) * k, 0, n.z + (q.z - n.z) * k); p.yaw = F.yaw + Math.PI;
    if (fim === 'lost') { this.golpes.hurt(p, X.joga, { stun: 0.7, sure: true }); this.act.callout('ELA TE JOGOU LONGE', '#ff6a4a'); this.open = Math.min(this.open, 0.4); } else { p.invuln = Math.max(p.invuln || 0, 1.2); this.act.callout('BEM NA CABEÇA', '#ffd84a'); this.open = Math.min(this.open, 1.6); }
  }
  desmonta() { const M = this.montado; if (!M) return; this.montado = null; M.R.close(); const p = M.p; if (p.pos.y > 0) p.pos.y = 0; if (p.state === 'grabbed') { p.buffered = null; p.setState('idle'); } }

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

  talkers(p) {
    const B = this.boss, F = this.F, out = [], item = (id, o) => out.push(this.act.item(id, o));
    if (!B || this.done || p?.state === 'grabbed') return out;
    if (this.presa) item('pata', { pos: this.presa.pos, reach: 2.4, holdTime: ARA.estocada.hold, verb: 'Segure: arrancar a pata', fire: (q) => this.arranca(q) });
    if (this.open > 0.8 && !this.montado && this.passo === 'luta') item('cabeca', { pos: F.em(2.6, 0), reach: 2.6, holdTime: ARA.cabeca.hold, verb: 'Segure: subir na cabeça', fire: (q) => this.sobe(q) });
    if (this.passo !== 'fim') return out;
    if (!this.rasgada) for (const s of [-1, 1]) item(`bolsa${s}`, { pos: F.em(-2.9, 0, s * 1.7), reach: 2.2, holdTime: ARA.bolsa, verb: 'Segure: rasgar a bolsa', fire: () => this.rasga(s) });
    item('tiro', { pos: F.em(3.4, 0), reach: 1.8, holdTime: this.rasgada ? ARA.tiro : ARA.tiroCedo, verb: this.rasgada ? 'Segure: mirar na boca' : 'Segure: atirar agora e perder quem está na bolsa', guia: this.rasgada, fire: (q) => this.mira(q) });
    return out;
  }
  // A MIRA: o tempo desacelera, a boca abre e o anel fecha. Cedo ou tarde demais, ela fecha a boca, bate e abre de novo
  mira(p) {
    if (this.passo !== 'fim') return;
    this.passo = 'mira';
    for (const z of this.act.vivas()) z.kill();
    this.golpes.clear();
    p.cancelAction?.(); p.setState('grabbed'); p.buffered = null;
    this.M = { p, t: 0, fase: 'abre', arma: this.empunha(p), vezes: 0 };
    this.d.bark('player', this.act.dizer('Abre a boca.'), 2.4);
  }
  // o sinalizador na mão de quem atira
  empunha(p) {
    const G = npcPiece('mata', 'sinalizador'), h = p.rig?.sockets?.handR;
    if (!G || !h) return null;
    const m = new THREE.Mesh(G.geometry, G.material); m.userData.sharedGeometry = true;
    h.add(m); m.rotation.y = Math.PI;
    return m;
  }
  mirando(dt) {
    const M = this.M, p = M.p, F = this.F, X = ARA.mira;
    this.boss.frozen = true;
    M.t += dt;
    if (!alive(p)) { this.larga(); this.passo = 'fim'; this.agonia = Math.max(this.agonia, 8); return; }
    const q = F.em(6, 0);
    p.setState('grabbed'); p.stateTime = 0; p.vel.set(0, 0, 0); p.yaw = F.yaw + Math.PI;
    p.pos.x += (q.x - p.pos.x) * Math.min(1, dt * 9); p.pos.z += (q.z - p.pos.z) * Math.min(1, dt * 9); p.pos.y = 0;
    const patas = (k) => (l) => ({ lift: 0.55 + Math.sin(F.t * 5 + l.i * 1.7 + l.s) * 0.08 + (l.i === 0 ? k * 0.35 : 0), bend: 0.3, k: 1 });
    if (M.fase === 'abre') {
      p.anim?.play('point', { restart: M.t < dt * 1.5 });
      const k = Math.min(1, M.t / 0.7);
      F.P = { low: 1 - k * 0.35, jaw: 0.15 + k * 0.95, hx: -0.1 - k * 0.35, tilt: -0.1 * k, legs: patas(k) };
      if (M.t < 0.55) return;
      M.R ||= new Ritmo(this.act, p, { ...X.ritmo, texto: 'Atire quando o anel fechar' });
      this.w.slowMo?.(X.lento, 0.2);
      const r = M.R.step(dt);
      if (!r) return;
      M.R.close(); M.R = null;
      if (r === 'hit') { this.larga(false); this.tiro(p); return; }
      M.fase = 'fecha'; M.t = 0; M.vezes++;
      this.act.callout('ELA FECHOU A BOCA', '#ff6a4a');
    } else { // fecha a boca e bate com a pata da frente
      const k = M.t < 0.32 ? M.t / 0.32 : -1;
      F.P = { low: 0.8, jaw: 0.05, hx: 0.1, tilt: k > 0 ? -0.15 : 0.1, fast: k > 0 ? 12 : 34, legs: (l) => (l.i === 0 && l.s > 0 ? { lift: k > 0 ? 1.1 * k : 0.05, bend: 0.4, swing: 0.4, k: 1 } : patas(0)(l)) };
      if (k < 0 && !M.bateu) { M.bateu = true; this.w.audio.at(p.pos, () => this.w.audio.play('impact', { volume: 1, pitch: 0.8 })); this.act.poeira(p.pos, 14); this.act.tremorPerto(p.pos, 0.35); if (p.health > p.maxHealth * X.dmg * 1.2) p.takeDamage(Math.round(p.maxHealth * X.dmg * this.golpes.pct)); p.anim?.play('hit', { restart: true }); }
      if (M.t > X.fecha) { M.fase = 'abre'; M.t = 0; M.bateu = false; }
    }
  }
  larga(solta = true) { const M = this.M; if (!M) return; M.R?.close(); if (solta && M.p.state === 'grabbed') M.p.setState('idle'); M.arma?.removeFromParent(); this.M = null; }
  rasga(lado) {
    if (this.rasgada || this.passo !== 'fim') return;
    this.rasgada = true;
    this.agonia = Math.max(this.agonia, 12);
    this.F.abre();
    this.F.grito(0.8, 0.8);
    this.w.audio.play('bladeHit', { volume: 0.9, pitch: 0.7 });
    const q = this.F.em(-3.4, 0, lado * 2.6);
    this.act.resgata(q, lado);
    this.act.callout('CAIU DA BOLSA. ESTÁ RESPIRANDO', '#7dffb0');
  }

  tiro(p) {
    if (this.passo !== 'mira' || this.fogo) return;
    this.fogo = true;
    this.passo = 'cena';
    const act = this.act, F = this.F, boca = F.em(3.0, 1.35), salvou = this.rasgada, q = F.em(6.2, 0), lado = F.em(6.4, 1.6, 2.6);
    this.golpes.clear();
    for (const z of act.vivas()) z.kill();
    p.pos.set(q.x, 0, q.z); p.vel.set(0, 0, 0); p.yaw = F.yaw + Math.PI;
    if (p.rig) { p.rig.root.position.copy(p.pos); p.rig.root.rotation.y = p.yaw; }
    let queima = 0;
    const lines = [{ who: 'player', text: 'Engole essa.' }], arma = this.empunha(p);
    const shots = [{ pos: F.em(9.4, 2.1, 1.5), look: F.em(1.8, 1.5) }];
    if (salvou) {
      const id = act.vitima.id;
      lines.push({ who: id, text: 'Quanto tempo eu fiquei ali dentro?' }, { who: 'player', text: 'Tempo demais. Consegue andar?' }, { who: id, text: 'Para longe daqui? Consigo correr.' });
      const C = act.companheiro?.G.pos || F.em(0, 0, 3), k = Math.atan2(C.x - F.pos.x, C.z - F.pos.z), cam = v3(C.x + Math.sin(k + 0.7) * 2.6, 1.5, C.z + Math.cos(k + 0.7) * 2.6);
      shots.push({ pos: cam, look: v3(C.x, 1.05, C.z) }, { pos: lado, look: v3(q.x, 1.4, q.z) }, { pos: cam.clone().add(v3(0, 0.25, 0)), look: v3(C.x, 1.2, C.z) });
    } else { lines.push({ who: 'player', text: 'Eu sinto muito. Não vi outro jeito.' }); shots.push({ pos: lado, look: v3(q.x, 1.4, q.z) }); }
    act.cena(lines, shots, {
      hush: { 0: 2.8 },
      beats: { 0: () => {
        p.anim?.play('point', { restart: true });
        const de = v3(q.x, 1.4, q.z);
        for (let i = 0; i <= 14; i++) this.w.fx.burst(de.clone().lerp(boca, i / 14), { count: 5, color: 0xff6a3a, kind: 'smoke', speed: 0.6, up: 0.5, life: 0.9, size: 0.3 });
        this.w.fx.burst(boca, { count: 60, color: 0xff8a3a, speed: 6, up: 3, life: 0.8, size: 0.25 });
        this.w.audio.play('explosion', { volume: 0.9, pitch: 1.1 });
        F.grito(0.36);
        queima = 1;
        this.w.slowMo?.(0.3, 0.9);
        if (salvou) act.companheiro?.levanta();
      }, 1: () => arma?.removeFromParent() },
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
        arma?.removeFromParent();
        if (salvou) act.companheiro?.levanta();
        for (const z of act.vivas()) z.kill();
        D.giveXp(D.D.xp.boss || 300);
        D.giveCoins(12);
        this.vencida = true;
        act.manha(salvou);
      },
    });
  }

  stopMove() { this.solta?.(); super.stopMove(); if (this.F) this.F.P = {}; }
  dispose() { this.solta(); this.desmonta(); this.larga(); this.presa = null; const act = this.act, g = act.guide; super.dispose(); act.guide = g; }
}

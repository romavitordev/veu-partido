// O QUE SE ACHA NA FLORESTA DAS ARANHAS (docs/FLORESTA-DAS-ARANHAS.md): os casulos, os baús, a cortina de teia e o SINALIZADOR da Liz.
// Pedidos do dono (2026-12-25): mais baús e casulos, com aranhas, esqueletos, XP e moedas; o sinalizador útil antes do fim.
//  · CASULO: o que mexe tem bicho dentro. O aviso é honesto: na malha (treme) e no botão.
//  · SINALIZADOR: três cargas. Afasta as pequenas, ilumina, queima teia e segura a Aracnasita na fuga. A última é guardada para ela.
// Tudo sorteado na simulação (igual nos dois computadores do online). PROPOSTA: os números, o bilhete do Abutre.
import * as THREE from 'three';
import { BAUS, CASULOS, CORTINA, TRECHOS, ponto } from './florestaMapa.js';

export const ACHA = {
  casulo: 1.1,                 // s segurando para abrir
  cargas: 3, queima: 8, raio: 7, teia: 4.5, segura: 0.4, // o sinalizador: cargas, s aceso, m que afasta, m de teia que queima, s segurando
  cortina: 5,                  // golpes para rasgar a cortina na mão
  sorte: { aranhas: 5, moedas: 4, ossos: 3, xp: 2, pocao: 2, nada: 0 }, // o que tem nos que não são fixos (o resto fica vazio)
};
const SINAL = 'casulo14'; // na clareira: pisca por dentro

export class Achados {
  constructor(act) {
    this.act = act; this.d = act.d; this.w = act.w;
    this.cargas = 0; this.achou = false; this.fogos = []; this.golpesC = 0;
    // o sorteio: embaralha os livres e reparte
    const livres = CASULOS.filter((c) => !c.dentro && c.id !== SINAL).map((c) => c.id), saco = Object.entries(ACHA.sorte).flatMap(([k, n]) => Array(n).fill(k));
    while (saco.length < livres.length) saco.push('nada');
    for (let i = saco.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [saco[i], saco[j]] = [saco[j], saco[i]]; }
    this.tem = new Map(CASULOS.map((c) => [c.id, c.id === SINAL ? 'sinal' : c.dentro || saco.pop()]));
    for (const [id, C] of act.mata.casulos) C.treme = this.tem.get(id) === 'aranhas';
    for (const b of BAUS) if (!b.depois) this.bau(b.id);
    CORTINA.off = false;
  }
  bau(id, luck = 0.4) { const b = BAUS.find((o) => o.id === id); return this.d.spawnChest({ x: b.x, z: b.z, yaw: b.yaw }, luck, { fixed: true, fadeAfter: 9999 }); }

  // ------------------------------------------------ os casulos
  casulos(p, out) {
    const act = this.act, fechada = act.stage === 'trilha' && act.limpa && !this.achou;
    if (!['trilha', 'manha', 'patio'].includes(act.stage)) return;
    for (const c of CASULOS) {
      if (act.aberto.has(c.id) || Math.hypot(c.x - p.pos.x, c.z - p.pos.z) > 4) continue;
      if (c.id === SINAL && !fechada) continue; // antes de limpar a clareira ninguém repara nele
      const que = this.tem.get(c.id), f = c.tipo === 'tronco' ? 0.6 : 0;
      out.push(act.item(c.id, {
        pos: { x: c.x + Math.sin(c.yaw) * f, y: 0, z: c.z + Math.cos(c.yaw) * f }, reach: 1.9, holdTime: ACHA.casulo,
        verb: que === 'sinal' ? 'Segure: abrir o casulo que pisca' : que === 'aranhas' ? 'Segure: abrir o casulo. Está se mexendo' : 'Segure: abrir o casulo', fire: () => this.abre(c),
      }));
    }
  }
  abre(c) {
    const act = this.act, d = this.d, que = this.tem.get(c.id);
    if (act.aberto.has(c.id)) return;
    act.aberto.add(c.id);
    act.seda(c.x, c.z);
    this.w.audio.at(c, () => this.w.audio.play('bladeHit', { volume: 0.6, pitch: 0.8 }));
    act.mata.abre(c.id, que === 'ossos');
    act.ruido(0.12);
    const diz = (t, cor = '#c9c6b8') => act.callout(t, cor);
    if (que === 'sinal') this.pegaSinal(c);
    else if (que === 'aranhas') { diz('NÃO ERA GENTE', '#ff6a4a'); act.chama(3, { r: 1.6, at: c, bold: true }); }
    else if (que === 'moedas') { d.giveCoins(6); diz('UMA CARTEIRA', '#ffd84a'); }
    else if (que === 'xp') { d.giveXp(35); diz('O CADERNO DE ALGUÉM'); }
    else if (que === 'ossos') { d.giveXp(25); d.giveCoins(3); diz('QUEM ENTROU ANTES DE VOCÊ'); }
    else if (que === 'pocao') { for (const q of act.vivos()) q.health = Math.min(q.maxHealth, q.health + q.maxHealth * 0.18); this.w.audio.play('rebirth', { volume: 0.5 }); diz('UMA GARRAFA AINDA CHEIA', '#7dffb0'); }
    else if (que === 'cracha') { d.giveXp(40); diz('UM CRACHÁ RASGADO'); act.hint('“COBAIA 02. Não alimentar. Não acender a luz.” O resto foi arrancado', 7); }
    else if (que === 'bilhete') { act.bilhete = true; d.giveCoins(4); d.giveXp(60); diz('O COLETE DE UM DOS ABUTRES'); act.hint('No bolso: “Escondi a chave do bar na caçamba. Se eu não voltar, bebam por mim”', 8); }
    else diz('VAZIO');
  }

  // ------------------------------------------------ o sinalizador
  pegaSinal(c) {
    const act = this.act;
    this.achou = true; this.cargas = ACHA.cargas;
    act.callout('O SINALIZADOR DA LIZ', '#ff9a4a');
    this.w.audio.play('confirm', { volume: 0.8 });
    const M = act.mata.solta('sinalizador', new THREE.Matrix4().makeScale(3, 3, 3));
    M.position.set(c.x, 1.4, c.z);
    this.w.after(1.9, () => { M.visible = false; });
    act.cena([
      { who: 'player', text: 'Um sinalizador. Tem “LIZ” riscado no cabo.' },
      { who: 'player', text: 'Três cartuchos. Isso queima teia. E as pequenas têm medo de luz.' },
      { who: 'player', text: 'Um eu guardo. Alguma coisa carregou alguém por aqui, e não foi nenhuma dessas.' },
    ], [act.plano(c.s, c.s ? -5.6 : 0, 1.5, c.s, -8.4, 1.1), act.plano(c.s + 2, -5, 1.6, c.s, -8, 1.3), act.plano(TRECHOS.clareira[1] - 7, 0, 2, TRECHOS.clareira[1] + 6, 0, 1)], { onEnd: () => act.hint('O sinalizador afasta as pequenas, ilumina e queima teia. Guarde a última carga', 8) });
  }
  // a hora de oferecer o tiro: aranhas demais por perto, a cortina na frente, ela nos calcanhares
  motivo(p) {
    const act = this.act;
    if (!this.cargas || act.d.dialogue) return null;
    if (this.cortinaPerto(p, 4.5)) return 'cortina';
    if (act.stage === 'fuga') return this.cargas > 1 && act.fuga && !act.fuga.zonza && !act.fuga.preso && Math.hypot(act.fera.pos.x - p.pos.x, act.fera.pos.z - p.pos.z) < 13 ? 'ela' : null;
    if (this.cargas < 2 || !['trilha', 'patio', 'duelo'].includes(act.stage)) return null; // a última é para ela
    return act.vivas().filter((z) => Math.hypot(z.pos.x - p.pos.x, z.pos.z - p.pos.z) < 8).length >= 3 ? 'pequenas' : null;
  }
  cortinaPerto(p, r) { return !CORTINA.off && Math.hypot(CORTINA.x - p.pos.x, CORTINA.z - p.pos.z) < r; }
  // o talker do sinalizador vai junto com a pessoa; qualquer outra coisa ao alcance passa na frente
  tiro(p, out) {
    const m = this.motivo(p);
    if (!m || out.some((o) => Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < o.reach)) return;
    const a = m === 'cortina' ? CORTINA : { x: p.pos.x, z: p.pos.z };
    out.push(this.act.item(`sinal${this.d.players.indexOf(p)}`, { pos: { x: m === 'cortina' ? a.x : p.pos.x + Math.sin(p.yaw) * 0.6, y: 0, z: m === 'cortina' ? a.z : p.pos.z + Math.cos(p.yaw) * 0.6 }, reach: m === 'cortina' ? 4.6 : 1.4, holdTime: ACHA.segura, verb: m === 'cortina' ? 'Segure: queimar a teia com o sinalizador' : m === 'ela' ? 'Segure: atirar para trás' : 'Segure: disparar o sinalizador', guia: false, fire: (q) => this.dispara(q, m) }));
  }
  dispara(p, m) {
    if (!this.cargas) return;
    const act = this.act;
    this.cargas--;
    const F = act.fera, alvo = m === 'cortina' ? { x: CORTINA.x, z: CORTINA.z } : m === 'ela' ? { x: F.pos.x, z: F.pos.z } : this.meio(p);
    p.yaw = Math.atan2(alvo.x - p.pos.x, alvo.z - p.pos.z);
    p.anim?.play?.('cast', { restart: true });
    this.w.audio.at(p.pos, () => this.w.audio.play('shotgun', { volume: 0.7, pitch: 1.5 }));
    act.tremor(p, 0.2);
    this.fogos.push({ de: new THREE.Vector3(p.pos.x + Math.sin(p.yaw) * 0.6, 1.4, p.pos.z + Math.cos(p.yaw) * 0.6), x: alvo.x, z: alvo.z, t: -0.35, m });
    act.callout(this.cargas === 1 ? 'SOBROU UMA CARGA' : this.cargas ? `${this.cargas} CARGAS` : 'A ÚLTIMA CARGA', '#ff9a4a');
  }
  meio(p) { const L = this.act.vivas().filter((z) => Math.hypot(z.pos.x - p.pos.x, z.pos.z - p.pos.z) < 8), x = L.reduce((s, z) => s + z.pos.x, 0) / (L.length || 1), y = L.reduce((s, z) => s + z.pos.z, 0) / (L.length || 1), a = L.length ? Math.atan2(x - p.pos.x, y - p.pos.z) : p.yaw; return { x: p.pos.x + Math.sin(a) * 3.4, z: p.pos.z + Math.cos(a) * 3.4 }; }
  estoura(o) {
    const act = this.act, q = new THREE.Vector3(o.x, 0.5, o.z);
    this.w.fx.burst(q, { count: 40, color: 0xff7a3a, speed: 5, up: 3.5, life: 0.7, size: 0.2 });
    this.w.audio.at(q, () => this.w.audio.play('explosion', { volume: 0.6, pitch: 1.3 }));
    act.tremorPerto(q, 0.3, 14);
    if (o.m === 'ela') { act.fuga?.queimada(); return; }
    act.queimaTeias(o.x, o.z, ACHA.teia);
    if (!CORTINA.off && Math.hypot(CORTINA.x - o.x, CORTINA.z - o.z) < 4) this.cai(true);
    for (const z of act.vivas()) if (!z.host && Math.hypot(z.pos.x - o.x, z.pos.z - o.z) < 2.4) z.hitBy(null, z.maxHp * 0.7, { kind: 'ability', fire: true });
  }

  // ------------------------------------------------ a cortina: cinco golpes ou uma carga
  corta(p) {
    if (CORTINA.off || !this.cortinaPerto(p, 3) || p.state !== 'attack') return;
    const q = this.act.st(p);
    if (q.cortou === p.stateTime || (q.corteT || 0) > 0) return;
    q.corteT = 0.32;
    this.golpesC++;
    this.act.ruido(0.16);
    this.act.mata.cortina.rotation.z = (this.golpesC % 2 ? 1 : -1) * 0.02;
    this.w.fx.burst(new THREE.Vector3(CORTINA.x + (p.pos.x - CORTINA.x) * 0.6, 1.2, CORTINA.z), { count: 12, color: 0xdfe6e8, kind: 'smoke', speed: 1.6, up: 0.6, life: 0.6, size: 0.3 });
    this.w.audio.at(p.pos, () => this.w.audio.play('rustle', { volume: 1.2, pitch: 1.3 }));
    if (this.golpesC === 2) this.act.chama(2, { r: 7, bold: true });
    if (this.golpesC >= ACHA.cortina) this.cai(false);
  }
  cai(fogo) {
    CORTINA.off = true;
    this.caindo = { t: 0, fogo };
    this.act.callout(fogo ? 'A TEIA PEGOU FOGO' : 'A TEIA RASGOU', fogo ? '#ff9a4a' : '#c9c6b8');
  }

  update(dt) {
    const act = this.act, M = act.mata;
    for (const p of act.vivos()) { const q = act.st(p); q.corteT = Math.max(0, (q.corteT || 0) - dt); if (act.stage === 'trilha') this.corta(p); }
    if (this.caindo) {
      const C = this.caindo, k = Math.min(1, (C.t += dt) / 1.4);
      M.cortina.scale.y = 0.86 * (1 - k * 0.98);
      if (C.fogo) { M.brasa({ x: CORTINA.x, y: 1.6, z: CORTINA.z }, 70 * (1 - k)); this.w.fx.burst(new THREE.Vector3(CORTINA.x + (Math.random() - 0.5) * 6, 0.4 + Math.random() * 3 * (1 - k), CORTINA.z), { count: 3, color: Math.random() < 0.6 ? 0xff7a20 : 0x302420, kind: 'smoke', speed: 0.7, up: 1.8, life: 0.6, size: 0.45, grow: 0.7 }); }
      if (k >= 1) { M.cortina.visible = false; this.caindo = null; }
    }
    for (const o of [...this.fogos]) {
      const antes = o.t; o.t += dt;
      if (o.t < 0) { // o cartucho voando
        const k = 1 + o.t / 0.35, q = o.de.clone().lerp(new THREE.Vector3(o.x, 0.7, o.z), k);
        this.w.fx.burst(q, { count: 4, color: 0xff6a3a, kind: 'smoke', speed: 0.5, up: 0.4, life: 0.7, size: 0.28 });
        M.brasa({ x: q.x, y: q.y, z: q.z }, 50);
        continue;
      }
      if (antes < 0) this.estoura(o);
      if (o.m === 'ela') { this.fogos.splice(this.fogos.indexOf(o), 1); continue; }
      const k = Math.min(1, (ACHA.queima - o.t) / 1.5);
      M.brasa({ x: o.x, y: 1, z: o.z }, 58 * k);
      if (Math.random() < dt * 26) this.w.fx.burst(new THREE.Vector3(o.x + (Math.random() - 0.5) * 0.5, 0.2, o.z + (Math.random() - 0.5) * 0.5), { count: 2, color: Math.random() < 0.65 ? 0xff5a3a : 0x3a2a28, kind: 'smoke', speed: 0.5, up: 1.7, life: 0.7, size: 0.36, grow: 0.7 });
      if (o.t > ACHA.queima) this.fogos.splice(this.fogos.indexOf(o), 1);
    }
    // o casulo que pisca, na clareira limpa
    if (act.limpa && !this.achou) { const c = CASULOS[14]; M.brasa({ x: c.x + Math.sin(c.yaw) * 0.6, y: 0.9, z: c.z + Math.cos(c.yaw) * 0.6 }, 15 * Math.max(0, Math.sin(act.t * 3.4)) ** 2 + 2); }
  }
  // a luz do fogo afasta as pequenas
  claro(pos) { return this.fogos.some((o) => o.t >= 0 && Math.hypot(pos.x - o.x, pos.z - o.z) < ACHA.raio); }
  sinal() { const c = CASULOS[14]; return { x: c.x, z: c.z }; }
}
export const naClareira = () => ponto(TRECHOS.clareira[1] - 6);

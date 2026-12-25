// A FLORESTA DAS ARANHAS, a parte 1 de O Segredo na Floresta (docs/FLORESTA-DAS-ARANHAS.md). O andamento da fase inteira: a trilha e
// o teial, a clareira, o brilho, a fuga, os fundos do bar, o duelo e a manhã. O mapa: florestaMapa.js; o cenário: florestaCenario.js; a
// Aracnasita (a cena, a perseguição e o duelo): florestaChefe.js. Cânone: a wiki; a decisão do dono (2026-12-24): quem joga salva o
// Thiago, sem o Cristopher e sem sacrifício.
//  · LANTERNA: um facho para onde a pessoa olha. As pequenas fogem dele e dão a volta pelo escuro. Falha às vezes, nunca no meio de um bote.
//  · BARULHO (0..1, do grupo): andar não faz; correr, bater e pisar em teia fazem. Alto, chama as aranhas. Sem medidor na tela.
//  · AGARRADAS: cada uma deixa a pessoa mais lenta e tira vida; o B (golpe físico) apertado sem parar arranca, com o botão na tela. Com três, ajoelha.
// O barulho, a luz e as agarradas são da simulação (iguais nos dois computadores do online); a vinheta, os olhos e os sons são de cada tela.
import * as THREE from 'three';
import { angleDiff } from '../core/util.js';
import { tHud, tPhrase } from '../i18n/index.js';
import { localRandom } from '../core/localRandom.js';
import { gfxProfile } from '../config/settings.js';
import { actionLabel, deviceOf } from '../ui/labels.js';
import { PEGAS } from '../combat/desovada.js';
import { isModelLoaded } from '../models/index.js';
import { body, cavernaRage, cutscene, place } from './bossBase.js';
import { MinasCutscene } from './minasFights.js';
import { Golpes } from './cavernaGolpes.js';
import { BUSCAS, CASULOS, FLO, TOTAL, TRECHOS, noCaminho, ponto } from './florestaMapa.js';
import { AracnasitaFight, Fera, Fuga, cenaBrilho } from './florestaChefe.js';
import { Tensao, juntar } from './tensao.js';
export { createFloresta } from './florestaCenario.js';

// PROPOSTA: todos os números
export const FL = {
  walk: 0.55,                             // o passo de quem anda com calma (× a velocidade da ficha); com aranha em cima, corre normal
  light: { reach: 12, half: 0.5, fail: [16, 14], out: 1.3 }, // o facho: alcance, meio ângulo; falha a cada 16..30 s de aperto, por 1,3 s
  noise: { run: 0.2, dash: 0.4, hit: 0.13, web: 0.55, calm: 0.17, mid: 0.4, high: 0.75, after: 0.5 },
  call: { mid: 2, high: 5, wait: [7, 11] }, // quantas vêm e quanto demora até poderem vir mais
  max: { easy: 6, normal: 8, hard: 10, superhard: 12, annihilation: 14 },
  cling: { slow: 0.2, dps: 0.012, presses: 3, many: 3, manyPresses: 2, each: 6 }, // por aranha: passo e vida máxima por segundo
  web: { slow: 0.4, time: 1.1, hold: 0.06 },
  clareira: { easy: [1, 2], normal: [2, 3], hard: [2, 4], superhard: [3, 4], annihilation: [3, 6] }, // [adultas, pequenas]
  busca: { hold: 1.1, every: [8.5, 6], n: { easy: 1, normal: 2, hard: 2, superhard: 3, annihilation: 3 } }, // nos fundos do bar
  casulo: { r: 1.3, wind: 1.2, dmg: 0.08 }, // o que cai das árvores com muito barulho
};

const tm = (text) => tPhrase('sb3.', text);

// quem saiu da bolsa e anda com o grupo até o arco
class Companheiro {
  constructor(act, model) {
    this.act = act;
    const p = act.d.player;
    this.G = body(act, model, new THREE.Vector3(p.pos.x - Math.sin(p.yaw) * 1.6 + 0.8, 0, p.pos.z - Math.cos(p.yaw) * 1.6), p.yaw);
  }
  play(n) { const G = this.G; if (G.anim && G.clip !== n) { G.clip = n; G.anim.play(n, { blend: 0.2 }); } }
  fica(x, z, yaw, pose = 'idle') { this.G.pos.set(x, 0, z); this.G.yaw = yaw; this.parado = true; this.play(pose); place(this.G); }
  levanta() { this.play('idle'); }
  update(dt) {
    const G = this.G, p = this.act.d.player, dx = p.pos.x - G.pos.x, dz = p.pos.z - G.pos.z, d = Math.hypot(dx, dz);
    if (!this.parado) {
      if (d > 14) G.pos.set(p.pos.x - Math.sin(p.yaw) * 3, 0, p.pos.z - Math.cos(p.yaw) * 3);
      else if (d > (this.anda ? 1.9 : 2.7)) { const v = Math.min(5.6, 1.6 + d * 0.9); this.anda = true; G.yaw = Math.atan2(dx, dz); G.pos.x += Math.sin(G.yaw) * v * dt; G.pos.z += Math.cos(G.yaw) * v * dt; this.play(v > 4.6 ? 'run' : 'walk'); } else { this.anda = false; this.play('idle'); }
    }
    G.anim?.update(dt);
    place(G);
  }
  dispose() { if (this.G.rig) this.act.w.scene.remove(this.G.rig.root); }
}

// ---------------------------------------------------------------- o andamento
export class FlorestaAct {
  constructor(d) {
    this.d = d;
    this.w = d.world;
    this.t = 0;
    this.noise = 0;
    this.callT = 0;
    this.torn = new Set();
    this.who = new Map(); // por pessoa: { alert, web, presses, tick, last }
    this.stats = { t: 0, webs: 0, calls: 0, spiders: 0, grabs: 0, worst: 0 };
    this.light = { on: 1, next: FL.light.fail[0], k: 1 }; // k: o brilho na tela, que acompanha `on` sem saltar
    this.max = FL.max[d.run?.difficulty] || FL.max.normal;
    // a pressa e o peso no passo de cada um (Fighter.updateIdle pergunta ao mundo)
    const base = this.w.speedFactor;
    this.w.speedFactor = (f) => base.call(this.w, f) * this.pace(f);
    this.unpace = () => { delete this.w.speedFactor; };
    // os fachos: um por pessoa, criados já (uma luz nova no meio do jogo recompila tudo)
    this.spots = d.players.map((_, i) => {
      const L = new THREE.SpotLight(0xffe6b8, 90, 24, FL.light.half * 1.05, 0.55, 1.35);
      L.castShadow = i === 0 && !gfxProfile().lite;
      if (L.castShadow) { L.shadow.mapSize.set(1024, 1024); L.shadow.camera.near = 0.6; L.shadow.bias = -0.002; }
      this.w.scene.add(L, L.target);
      return L;
    });
    this.stage = 'trilha';
    this.A = this.w.arena;
    this.mata = this.A.mata;
    this.group = this.A.group;
    this.guide = { pos: new THREE.Vector3(), yaw: 0, rig: null, anim: null }; // quem as cenas animam (o corpo da Aracnasita se mexe sozinho)
    this.golpes = new Golpes(this, cavernaRage(d).pct);
    this.alvo_ = new THREE.Vector3();
    this.aberto = new Set(); // casulos e esconderijos já abertos
    this.pausa = 0;
    // QUEM ESTÁ NA BOLSA: o Thiago (cânone). Se alguém joga com ele, ou o leva no time, é a Liz quem foi apanhada
    const temThiago = (d.cloneDefs || []).some((c) => /^thiago/.test(c?.id || ''));
    this.vitima = temThiago ? { id: 'liz', model: 'liz' } : { id: 'thiago', model: isModelLoaded('thiago_iniciacao') ? 'thiago_iniciacao' : 'thiago_luta' };
    this.salvou = false;
    const R = d.run?.resume;
    this.retoma = !!(R && R.dungeon === d.D.id && R.part === 'patio' && !d.net);
    this.olhos = Array.from({ length: 9 }, () => this.novoOlhar());
    this.tensao = new Tensao(d, { ruidos: ['rustle', 'twig', 'skitter', 'skitter'], onde: () => this.noMato() });
  }

  st(p) { let q = this.who.get(p); if (!q) this.who.set(p, q = { alert: 0, web: 0, presses: 0, tick: 0, last: '' }); return q; }
  vivos() { return this.d.players.filter((p) => p.state !== 'ko'); }
  vivas() { return this.d.copias.filter((z) => z.foe === 'desovada' && z.awake); }
  presas(p) { return this.vivas().filter((z) => z.host === p); }
  // a gente grande da clareira
  adultas() { return this.d.copias.filter((z) => z.foe === 'aranhaAdulta' && z.alive && z.state !== 'die'); }
  objectiveText() {
    const s = noCaminho(this.lead().x, this.lead().z).s;
    switch (this.stage) {
      case 'clareira': return 'Derrote as aranhas';
      case 'brilho': return 'Uma luz vermelha entre as árvores';
      case 'fuga': return 'CORRA!';
      case 'patio': return this.achou ? 'O sinalizador da Liz' : 'Procure alguma coisa que sirva de arma';
      case 'duelo': return this.fight?.text() || 'Derrote a Aracnasita';
      case 'manha': case 'fim': return 'Siga a trilha para fora da mata';
      default: return s > FLO.teial[0] - 4 && s < FLO.teial[1] ? 'Atravesse as teias sem pisar nelas' : 'Siga a trilha';
    }
  }
  // o que as cenas e os golpes de chefe pedem a um ato
  floorAt() { return 0; }
  inside(x, z) { const n = noCaminho(x, z); return n.d < n.hw; }
  callout(text, color = '#ffd84a') { this.d.hud.callout(text, color); }
  hint(text, t = 5) { this.d.pveHud.hint(text); this.d.hintT = t; }
  hideMarks() {}
  playGuide() {}
  nearestPlayer(pos) { let p = null, d = 1e9; for (const q of this.vivos()) { const r = Math.hypot(q.pos.x - pos.x, q.pos.z - pos.z); if (r < d) { d = r; p = q; } } return { p, d }; }
  sDe(p) { return noCaminho(p.pos.x, p.pos.z).s; }
  musica() { return this.stage === 'duelo' ? 'boss' : ['fuga', 'clareira', 'patio'].includes(this.stage) ? 'fight' : this.stage === 'brilho' || this.stage === 'manha' || this.stage === 'fim' ? 'hush' : null; }
  poeira(p, n) { this.w.fx.burst(new THREE.Vector3(p.x, 0.3, p.z), { count: n, color: 0x4a4236, kind: 'smoke', speed: 2.8, up: 1.2, life: 0.9, size: 0.7, grow: 1 }); }
  lodo(p, n) { this.w.fx.burst(new THREE.Vector3(p.x, 0.4, p.z), { count: n, color: 0x15121a, speed: 3, up: 2.4, life: 0.7, size: 0.18, gravity: 9 }); }
  tremorPerto(pos, a, r = 14) { for (const V of this.d.views) { const k = 1 - Math.hypot(V.p.pos.x - pos.x, V.p.pos.z - pos.z) / r; if (k > 0) V.rig?.shake?.(a * k, 0.3); } }
  // a teia que segura os pés
  prende(p, t) { const q = this.st(p); q.hold = Math.max(q.hold || 0, t); this.w.audio.at(p.pos, () => this.w.audio.play('rustle', { volume: 1.2, pitch: 1.6 })); this.hint('A teia prendeu os seus pés', 1.8); }
  fio(pos, yaw, len) { for (let i = 1; i < 9; i++) this.w.fx.burst(new THREE.Vector3(pos.x + Math.sin(yaw) * len * i / 9, 0.7 - i * 0.05, pos.z + Math.cos(yaw) * len * i / 9), { count: 5, color: 0xdfe6e8, kind: 'smoke', speed: 0.8, up: 0.3, life: 0.5, size: 0.3 }); }
  lead() { return this.d.eye().p.pos; }

  pace(f) {
    const q = this.d.players.includes(f) ? this.st(f) : null;
    if (!q) return 1;
    const calm = f.input?.held?.dodge || !['trilha', 'brilho'].includes(this.stage) ? 1 : FL.walk;
    const n = this.presas(f).length;
    return (calm + (1 - calm) * q.alert) * (q.hold > 0 ? FL.web.hold : q.web > 0 ? FL.web.slow : 1) * (n >= FL.cling.many ? 0.08 : 1 - n * FL.cling.slow);
  }

  // dentro do facho de alguém (e com a lanterna acesa)
  lit(pos) {
    if (!this.light.on) return false;
    return this.vivos().some((p) => { const dx = pos.x - p.pos.x, dz = pos.z - p.pos.z, r = Math.hypot(dx, dz); return r < FL.light.reach && r > 0.3 && Math.abs(angleDiff(p.yaw, Math.atan2(dx, dz))) < FL.light.half; });
  }

  // ------------------------------------------------ o que as pequenas perguntam
  preyFor(z) {
    let best = null, bd = 1e9;
    for (const p of this.vivos()) { const r = Math.hypot(p.pos.x - z.pos.x, p.pos.z - z.pos.z) + this.presas(p).length * 3; if (r < bd) { bd = r; best = p; } }
    return best;
  }
  podeSaltar(z) { return z.bold || this.vivas().filter((o) => o.state === 'crouch' || o.state === 'leap').length < 2; }
  agarra(z, p) {
    if (p.isInvulnerable() || this.d.world.cinematic) return 'passou';
    const front = Math.abs(angleDiff(p.yaw, Math.atan2(z.pos.x - p.pos.x, z.pos.z - p.pos.z))) < 1.2;
    if (p.state === 'block' && front) { this.w.audio.at(p.pos, () => this.w.audio.play('block', { volume: 0.8 })); return 'barrou'; }
    const on = this.presas(p);
    if (on.length >= PEGAS.length) return 'passou';
    z.slot = PEGAS.findIndex((_, i) => !on.some((o) => o.slot === i));
    z.host = p; z.bold = false;
    if (!on.length) this.st(p).presses = 0;
    this.stats.grabs++;
    this.stats.worst = Math.max(this.stats.worst, on.length + 1);
    this.w.audio.at(p.pos, () => this.w.audio.play('scream', { volume: 0.55, pitch: 1.7 }));
    this.tremor(p, 0.12);
    return 'pegou';
  }
  tremor(p, a) { const V = this.d.views.find((v) => v.p === p); V?.rig?.shake?.(a, 0.2); }
  precisa(n) { return n >= FL.cling.many ? FL.cling.manyPresses : FL.cling.presses; }
  // a PLACA DO BOTÃO: fica na tela enquanto houver aranha no corpo (o texto de antes sumia em 2,5 s e ninguém via). O anel
  // enche a cada aperto; com mais de uma, os losangos contam quantas faltam. Em rede, só a de quem está nesta tela
  placa(V) {
    if (this.d.local !== null && this.d.eye() !== V) return;
    const p = V.p, q = this.st(p), n = p.state === 'ko' || this.d.phase === 'dead' ? 0 : this.presas(p).length, i = this.d.views.indexOf(V);
    // com o mouse capturado, quem bate é o clique esquerdo: o desenho do mouse no lugar da tecla
    const dev = deviceOf(p.input?.source), btn = !n ? '' : i === 0 && dev === 'keyboard' && document.pointerLockElement ? 'mouse' : actionLabel(i, 'physical', dev), key = n ? `${btn} ${n} ${q.presses}` : '';
    if (key === (q.placa || '')) return;
    q.placa = key;
    if (!q.el) {
      q.el = document.createElement('div');
      q.el.className = 'pv-tear';
      q.el.innerHTML = '<div class="pt-key"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle class="run" cx="60" cy="60" r="54" pathLength="100"/></svg><b></b></div><p></p><span></span>';
      if (this.d.views.length > 1 && this.d.local === null) { q.el.classList.add('split'); q.el.style.setProperty('--at', i ? '75%' : '25%'); }
      this.d.pveHud.root.querySelector('#pvehud').appendChild(q.el);
    }
    q.el.classList.toggle('on', n > 0);
    document.body.classList.toggle('pv-tearing', [...this.who.values()].some((o) => o.placa));
    if (!n) return;
    q.el.querySelector('b').innerHTML = btn === 'mouse' ? '<svg class="mouse" viewBox="0 0 40 56"><rect x="3" y="3" width="34" height="50" rx="17"/><path d="M20 3A17 17 0 0 0 3 20v5h17z"/></svg>' : btn;
    q.el.querySelector('p').textContent = tHud('Aperte sem parar para arrancar');
    q.el.querySelector('span').innerHTML = n > 1 ? '<i></i>'.repeat(n) : '';
    q.el.querySelector('.run').style.strokeDashoffset = `${100 * (1 - q.presses / this.precisa(n))}`;
  }

  // antes do mundo andar: com aranha no corpo, o B (golpe físico) arranca em vez de bater; a esquiva também serve
  input(V) {
    const p = V.p, inp = V.inp;
    if (!(inp?.pressed?.physical || inp?.pressed?.dodge) || p.state === 'ko') return;
    const on = this.presas(p);
    if (!on.length) return;
    inp.pressed.physical = inp.pressed.dodge = false;
    const q = this.st(p);
    q.presses++;
    this.w.audio.at(p.pos, () => this.w.audio.play('swing', { volume: 0.4, pitch: 1.3 }));
    this.tremor(p, 0.05);
    if (q.presses < this.precisa(on.length)) return;
    q.presses = 0;
    const z = on[on.length - 1];
    z.cai(p);
    z.hitBy(p, z.maxHp * 0.55, { kind: 'melee', arranca: true });
    this.w.audio.at(p.pos, () => this.w.audio.play('punch', { volume: 0.7, pitch: 1.4 }));
    if (on.length === 1) p.invuln = Math.max(p.invuln, 0.8);
  }

  // ------------------------------------------------ o barulho
  ruido(k) { this.noise = Math.min(1, this.noise + k); }
  escuta(dt) {
    const N = FL.noise;
    let loud = 0;
    for (const p of this.vivos()) {
      const q = this.st(p), v = Math.hypot(p.vel.x, p.vel.z);
      if (p.state === 'dashing') loud += N.dash;
      else if (p.input?.held?.dodge && v > 2 && q.alert < 0.5) loud += N.run;
      if (p.state !== q.last && ['attack', 'special', 'ability', 'ranged'].includes(p.state)) this.ruido(N.hit);
      q.last = p.state;
    }
    this.noise = Math.max(0, Math.min(1, this.noise + (loud || -N.calm) * dt));
    this.callT = Math.max(0, this.callT - dt);
    if (this.callT > 0 || this.noise < N.mid) return;
    const high = this.noise >= N.high;
    this.noise *= N.after;
    this.callT = FL.call.wait[high ? 1 : 0];
    this.chama(high ? FL.call.high : FL.call.mid);
    if (high && Math.random() < 0.6) this.casuloCai();
  }
  // com muito barulho um casulo se solta: a sombra no chão primeiro. Dentro, às vezes, alguma coisa que presta
  casuloCai() {
    const p = this.vivos()[0], C = FL.casulo;
    if (!p) return;
    const x = p.pos.x + p.vel.x * 0.6 + (Math.random() - 0.5) * 1.6, z = p.pos.z + p.vel.z * 0.6 + (Math.random() - 0.5) * 1.6;
    const M = this.mata.solta('casulo', new THREE.Matrix4().makeTranslation(x, 9, z)), O = { M, t: 0 };
    (this.caindo ||= []).push(O);
    this.golpes.add({ shape: 'circle', x, z, r: C.r, wind: C.wind, dmg: C.dmg, stun: 0.5, color: 0xb8b0a0, onFire: () => {
      this.w.audio.at({ x, y: 0, z }, () => this.w.audio.play('impact', { volume: 0.8, pitch: 1.1 }));
      this.seda(x, z);
      if (Math.random() < 0.45) this.d.giveCoins(2); else this.chama(2, { r: 2, at: { x, z } });
    } });
  }
  seda(x, z, n = 22) { this.w.fx.burst(new THREE.Vector3(x, 0.8, z), { count: n, color: 0xc9c6b8, kind: 'smoke', speed: 2, up: 1.2, life: 0.8, size: 0.35 }); this.w.fx.burst(new THREE.Vector3(x, 0.5, z), { count: n, color: 0x15121a, speed: 2.6, up: 2, life: 0.6, size: 0.12, gravity: 8 }); }
  // saem do escuro, pelas costas e pelos lados de alguém
  chama(n, o = {}) {
    const group = this.vivos();
    if (!group.length) return;
    const p = group[Math.floor(Math.random() * group.length)];
    const room = this.max - this.vivas().length;
    let made = 0;
    for (let i = 0; i < Math.min(n, room); i++) {
      const a = (o.yaw ?? p.yaw + Math.PI) + (n > 1 ? (i / (n - 1) - 0.5) * 2.6 : 0) + (Math.random() - 0.5) * 0.4, r = (o.r || 8.5) + Math.random() * 2.5;
      const c = o.at || p.pos, z = this.d.spawnFoe('desovada', new THREE.Vector3(c.x + Math.sin(a) * r, 0, c.z + Math.cos(a) * r));
      if (o.bold) { z.bold = true; z.cd = 0; }
      made++;
    }
    if (!made) return;
    this.stats.calls++; this.stats.spiders += made;
    this.w.audio.at({ x: p.pos.x - Math.sin(p.yaw) * 7, y: 0.3, z: p.pos.z - Math.cos(p.yaw) * 7 }, () => this.w.audio.play('skitter', { volume: 1.2, pitch: 0.85 }));
  }

  update(dt) {
    const d = this.d, busy = !!(d.dialogue || d.sceneQ || d.partSwap || d.phase === 'intro'), T = TRECHOS;
    this.t += dt;
    const group = this.vivos(), vivas = this.vivas(), ss = [];
    let far = 0;
    for (const p of group) {
      this.segura(p);
      const s = this.sDe(p);
      ss.push(s);
      far = Math.max(far, s);
      this.corpo(dt, p, vivas);
    }
    this.far = far;
    for (const V of d.views) this.placa(V);
    if (!busy && group.length && d.phase !== 'dead') {
      this.stats.t += dt;
      if (!this.comecou) { this.comecou = true; if (this.retoma) this.retorna(); else { this.abertura(); return; } }
      if (this.stage === 'trilha') this.escuta(dt); else this.noise = Math.max(0, this.noise - dt * 0.3);
      if (!this.first && far > FLO.first) { this.first = true; this.chama(1, { bold: true, r: 5 }); }
      if (this.pausa > 0) this.pausa -= dt;
      else if (this.stage === 'trilha' && !this.limpa && far > T.clareira[0] + 4) this.clareira();
      else if (this.stage === 'clareira' && !this.adultas().length && !vivas.length) this.limpou();
      else if (this.stage === 'trilha' && this.limpa && far > T.brilho[0]) this.brilho();
      else if (this.stage === 'patio') this.procura(dt);
      else if (this.stage === 'manha' && far > T.arco - 5) this.chegada();
      this.fuga?.update(dt, group);
      if (this.stage === 'manha') this.conversa(far);
    }
    if (d.phase !== 'dead') this.golpes.update(dt);
    if (this.fight && !busy) this.fight.update(dt);
    this.fera?.update(dt);
    this.companheiro?.update(dt);
    for (const O of [...(this.caindo || [])]) { O.t += dt; O.M.position.y = 9 * Math.max(0, 1 - (O.t / FL.casulo.wind) ** 2); if (O.t > FL.casulo.wind) { O.M.removeFromParent(); this.caindo.splice(this.caindo.indexOf(O), 1); } }
    this.lanterna(dt, vivas);
    this.mata.update(dt, ss.length ? ss : [this.sDe(d.eye().p)], this.stage === 'manha' || this.stage === 'fim' ? 1 : 0, this.sDe(d.eye().p), ['patio', 'duelo'].includes(this.stage) ? 1 : 0);
    // o quanto aperta: o lugar, o barulho, quantas por perto e quem está agarrado
    const near = vivas.filter((z) => group.some((p) => Math.hypot(p.pos.x - z.pos.x, p.pos.z - z.pos.z) < 11)).length;
    const held = Math.max(0, ...group.map((p) => this.presas(p).length));
    const base = { trilha: 0.12 + 0.2 * Math.min(1, far / 200), clareira: 0.5, brilho: 0.25, fuga: 0.85, patio: 0.55, duelo: 0.45, manha: 0, fim: 0 }[this.stage];
    this.apuro = ['manha', 'fim'].includes(this.stage) ? 0 : juntar(base, this.stage === 'trilha' && far > FLO.teial[0] && far < FLO.teial[1] ? 0.2 : 0, this.noise * 0.6, near * 0.1, held * 0.3);
    this.tensao.update(dt, this.apuro, busy);
    this.olhar(dt);
    if (this.d.lamp) this.d.lamp.intensity = 5; // a luz que anda com a pessoa quase some: quem ilumina é a lanterna
    const o = this.objectiveText();
    if (o !== this.shown) { this.shown = o; d.waveObjective(); }
  }

  // a mata fechada segura dos lados; o trecho da vez segura na frente e atrás
  segura(p) {
    const T = TRECHOS, lim = { clareira: T.clareira, patio: T.patio, duelo: T.patio, brilho: [T.brilho[0] - 6, T.brilho[1]] }[this.stage] || [0, this.limpa ? 1e9 : T.clareira[1]];
    for (const [k, m] of lim.entries()) {
      const n = noCaminho(p.pos.x, p.pos.z), dir = k ? 1 : -1;
      if ((n.s - m) * dir <= 0) continue;
      const q = ponto(m), fx = Math.sin(q.yaw) * dir, fz = Math.cos(q.yaw) * dir, ex = (p.pos.x - q.x) * fx + (p.pos.z - q.z) * fz;
      if (ex > 0) { p.pos.x -= fx * ex; p.pos.z -= fz * ex; }
    }
    const n = noCaminho(p.pos.x, p.pos.z), over = n.d - (n.hw + 0.35);
    if (over > 0) { p.pos.x += ((n.x - p.pos.x) / n.d) * over; p.pos.z += ((n.z - p.pos.z) / n.d) * over; }
  }

  // ------------------------------------------------------------------------------------------------ OS TRECHOS
  // uma fala de quem foi apanhado muda com quem é: [o Thiago, a Liz]
  dele(a, b) { return this.vitima.id === 'thiago' ? a : b; }
  // um plano em volta de um ponto do caminho: `s` m do começo, `off` para o lado, `h` de altura; olha para outro
  plano(s, off, h, s2, off2, h2) { const a = ponto(s, off), b = ponto(s2, off2); return { pos: new THREE.Vector3(a.x, h, a.z), look: new THREE.Vector3(b.x, h2, b.z) }; }
  cena(lines, shots, o = {}) { cutscene(this, () => { const c = new MinasCutscene(this, { lines, shots, ...o }); this.mata.cena(); c.tick = (dt, t) => { this.lanterna(dt, []); this.fera?.update(dt); o.tick?.(dt, t); }; return c; }); }

  abertura() {
    this.cena([
      { who: 'player', text: this.dele('Faz vinte minutos que o Thiago saiu do bar. O telefone dele chama e ninguém atende.', 'Faz vinte minutos que a Liz saiu do bar. O telefone dela chama e ninguém atende.') },
      { who: 'player', text: 'Isso no chão é lodo. E o rastro vai direto para dentro da mata.' },
      { who: 'player', text: 'Lanterna acesa e passo leve. Alguma coisa aí dentro escuta.' },
    ], [this.plano(6, 1.4, 1.7, 2.6, 0, 1.45), this.plano(5, -1.6, 0.7, 11, 0.3, 0), this.plano(1, 1.5, 2.1, 18, 0, 1.1)], { onEnd: () => { this.hint('Ande com calma. Segurar a esquiva faz correr, e correr faz barulho', 7); } });
  }

  clareira() {
    const [N, n] = FL.clareira[this.d.run?.difficulty] || FL.clareira.normal, a = ponto(TRECHOS.clareira[0] + 17);
    this.stage = 'clareira';
    this.pausa = 1.6; // o tempo de elas descerem das árvores
    for (let i = 0; i < N; i++) this.d.spawnFoe('aranhaAdulta', new THREE.Vector3(a.x + (i - (N - 1) / 2) * 6.5, 0, a.z - (i % 2) * 3));
    this.chama(n, { r: 7.5 });
    this.callout('ELAS DESCEM DAS ÁRVORES', '#ff6a4a');
    this.hint('Saia do círculo antes de as patas baterem no chão', 5);
    this.w.audio.play('scream', { volume: 0.5, pitch: 0.6 });
  }
  limpou() {
    const a = ponto(TRECHOS.clareira[1] - 6);
    this.stage = 'trilha';
    this.limpa = true;
    this.d.revivePlayers();
    this.callout('A CLAREIRA FICOU EM SILÊNCIO', '#7dffb0');
    this.d.spawnChest({ x: a.x, z: a.z, yaw: a.yaw + Math.PI }, 0.6, { fixed: true });
    this.pausa = 1;
  }

  brilho() {
    this.stage = 'brilho';
    for (const z of this.vivas()) z.kill();
    this.fera ||= new Fera(this);
    cenaBrilho(this, () => { this.stage = 'fuga'; this.fuga = new Fuga(this); });
  }

  // OS FUNDOS DO BAR: sem saída. Ela perdeu o rastro, as pequenas não
  entraPatio() {
    this.fuga?.dispose(); this.fuga = null;
    this.stage = 'patio';
    this.fera?.some();
    this.mata.fecha(0, true); this.mata.fecha(1, true);
    this.d.revivePlayers();
    this.d.checkpoint('patio');
    this.onda = 3; this.ordem = 2 + Math.floor(Math.random() * 3); // em qual das cinco buscas ele aparece
    this.callout('SEM SAÍDA', '#ff6a4a');
    this.hint('Os fundos do Suvaco Seco. Procure nas coisas jogadas pelo pátio', 6);
  }
  retorna() {
    this.limpa = this.first = true;
    this.fera ||= new Fera(this);
    const q = ponto(TRECHOS.patio[0] + 5);
    this.d.players.forEach((p, i) => { this.d.placeOne(i, q.x + i * 1.4, 0, q.z, q.yaw); });
    this.entraPatio();
  }
  procura(dt) {
    if (this.achou) return;
    const B = FL.busca, k = this.d.run?.difficulty;
    if ((this.onda -= dt) > 0) return;
    this.onda = B.every[0] + (B.every[1] - B.every[0]) * Math.min(1, this.buscas() / 4);
    if (this.vivas().length < this.max - 3) this.chama(B.n[k] || 2, { r: 8, bold: Math.random() < 0.3 });
  }
  buscas() { return BUSCAS.filter((b) => this.aberto.has(b.id)).length; }

  // o que dá para segurar o botão e abrir: os casulos do teial, o pátio e o que a luta pedir (Dungeon.updateInteract)
  talkers(p) {
    const out = [];
    if (this.stage === 'trilha') for (const [s, off, que] of CASULOS) if (!this.aberto.has(que)) { const q = ponto(s, off); out.push(this.item(que, { pos: { x: q.x, y: 0, z: q.z }, reach: 1.7, holdTime: 1.2, verb: 'Segure: abrir o casulo', fire: () => this.abreCasulo(que, q) })); }
    if (this.stage === 'patio' && !this.achou) for (const b of BUSCAS) if (!this.aberto.has(b.id)) out.push(this.item(b.id, { pos: { x: b.x, y: 0, z: b.z }, reach: 2.1, holdTime: FL.busca.hold, verb: 'Segure: procurar', fire: () => this.busca(b) }));
    if (this.fight) out.push(...this.fight.talkers(p));
    return out;
  }
  target(p) {
    if (!['patio', 'duelo'].includes(this.stage)) return null;
    const T = this.talkers(p).sort((a, b) => Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) - Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z))[0];
    return T ? this.alvo_.set(T.pos.x, 0, T.pos.z) : null;
  }
  // o mesmo objeto a cada quadro: quem segura o botão segura sempre o mesmo alvo
  item(id, o) { const m = (this.itens ||= {}); return Object.assign(m[id] ||= { isAltar: true, strict: true, charge() {} }, o); }
  abreCasulo(que, q) {
    if (this.aberto.has(que)) return;
    this.aberto.add(que);
    this.seda(q.x, q.z);
    this.w.audio.play('bladeHit', { volume: 0.6, pitch: 0.8 });
    this.mata.casulos[CASULOS.findIndex((c) => c[2] === que)].visible = false;
    if (que === 'moedas') { this.d.giveCoins(6); this.callout('UMA CARTEIRA', '#ffd84a'); }
    else if (que === 'cracha') { this.d.giveXp(40); this.callout('UM CRACHÁ RASGADO', '#c9c6b8'); this.hint('“COBAIA 02. Não alimentar. Não acender a luz.” O resto foi arrancado', 7); }
    else { this.callout('NÃO ERA GENTE', '#ff6a4a'); this.chama(3, { r: 1.6, at: q, bold: true }); }
  }
  busca(b) {
    if (this.aberto.has(b.id)) return;
    this.aberto.add(b.id);
    const n = this.buscas();
    this.w.audio.play('creak', { volume: 0.7, pitch: 0.8 });
    this.w.fx.burst(new THREE.Vector3(b.x, 1, b.z), { count: 14, color: 0x7a6a52, kind: 'smoke', speed: 1.4, up: 1, life: 0.7, size: 0.5 });
    if (n > this.ordem) { this.acha(b); return; }
    if (n % 2) { this.d.giveCoins(4); this.callout('SÓ UNS TROCADOS', '#c9c6b8'); } else { this.callout('NADA AQUI', '#c9c6b8'); this.chama(2, { r: 2.2, at: b, bold: true }); }
  }
  acha(b) {
    this.achou = true;
    this.callout('O SINALIZADOR DA LIZ', '#ff9a4a');
    this.w.audio.play('confirm', { volume: 0.8 });
    this.sinal = this.mata.solta('sinalizador', new THREE.Matrix4().makeScale(3, 3, 3));
    this.sinal.position.set(b.x, 1.5, b.z);
    for (const z of this.vivas()) if (!z.host) z.setState('leave');
    this.w.after(1.8, () => { if (this.off || this.d.phase === 'dead') { this.achou = this.off; return; } this.sinal.visible = false; for (const z of this.vivas()) z.kill(); this.stage = 'duelo'; this.fight = new AracnasitaFight(this, this.fera); });
  }

  // ------------------------------------------------------------------------------------------------ A MANHÃ
  // salvou: quem estava na bolsa anda junto
  manha(salvou) {
    this.stage = 'manha';
    this.salvou = salvou;
    this.fight?.dispose(); this.fight = null;
    this.fera?.some();
    this.mata.fecha(1, false);
    this.d.revivePlayers();
    for (const z of [...this.vivas(), ...this.adultas()]) z.kill();
    if (salvou) { this.feito('flo_vivo'); this.companheiro.parado = false; }
    if (!this.stats.webs) this.feito('flo_leve');
    if (!this.stats.grabs) this.feito('flo_aracnofobia');
    this.callout('A MATA ESTÁ PEGANDO FOGO', '#ff9a4a');
    this.fala = 0;
  }
  // quem estava na bolsa cai no chão ao lado dela, tossindo
  resgata(q, lado) { this.companheiro = new Companheiro(this, this.vitima.model); this.companheiro.fica(q.x, q.z, this.fera.yaw + lado * 1.6, 'cower'); }
  feito(id) { this.d.onTaskDone?.(this.d.D.id, id); }
  // as falas soltas do caminho
  conversa(far) {
    const L = this.salvou ? [
      [14, 'vitima', 'Ela me carregou a noite toda. Eu ouvia ela respirar por dentro.'],
      [38, 'vitima', this.dele('Eu te devo um cigarro. E um pulmão novo.', 'Eu te devo uma. Das grandes.')],
      [58, 'player', 'Essas árvores. Elas crescem todas para o mesmo lado.'],
      [76, 'vitima', 'Tem um arco lá na frente. E luz. Alguém mora aqui?'],
    ] : [[14, 'player', 'Não deu tempo. Eu tinha uma escolha e escolhi errado.'], [58, 'player', 'Essas árvores. Elas crescem todas para o mesmo lado.'], [76, 'player', 'Um arco. E luz. Alguém mora aqui.']];
    const q = L[this.fala];
    if (!q || far < TRECHOS.manha + q[0]) return;
    this.fala++;
    this.d.bark(q[1] === 'vitima' ? this.vitima.id : 'player', this.dizer(q[2]), 4.6);
  }
  dizer(t) { return tm(t); }

  chegada() {
    this.stage = 'fim';
    const s = TRECHOS.arco, a = ponto(s);
    this.d.players.forEach((p, i) => { const q = ponto(s - 4.4 - i * 0.5, i ? 1 : -0.3); p.pos.set(q.x, 0, q.z); p.vel.set(0, 0, 0); p.yaw = q.yaw; if (p.state !== 'ko') p.setState('idle'); if (p.rig) { p.rig.root.position.copy(p.pos); p.rig.root.rotation.y = p.yaw; } });
    if (this.companheiro) { const q = ponto(s - 5, 1.7); this.companheiro.fica(q.x, q.z, q.yaw); }
    const alto = { pos: new THREE.Vector3(a.x + 1.2, 6.2, a.z + 5), look: new THREE.Vector3(a.x - 1, -3, a.z - 26) };
    this.cena([
      { who: 'player', text: 'Santo Berço. Esse lugar não está em mapa nenhum.' },
      { who: this.salvou ? this.vitima.id : 'player', text: 'Uma vila inteira lá embaixo, no meio do nada.' },
      { who: 'player', text: 'Alguém acendeu aquelas luzes. Vamos descer.' },
    ], [this.plano(s - 9, 1.3, 1.9, s, 0, 2.9), alto, { pos: alto.pos.clone().add(new THREE.Vector3(-2.4, 2.4, -3)), look: alto.look }], { hush: { 1: 2.4 }, onEnd: () => this.acaba() });
  }
  acaba() { this.d.finishStorm('SANTO BERÇO', '#ffd84a'); }

  // o corpo de cada um: a teia no pé, as aranhas agarradas e a pressa
  corpo(dt, p, vivas) {
    const q = this.st(p), C = FL.cling;
    q.web = Math.max(0, q.web - dt); q.hold = Math.max(0, (q.hold || 0) - dt);
    const alert = vivas.some((z) => !(z.fear > 0 && z.host !== p) && Math.hypot(p.pos.x - z.pos.x, p.pos.z - z.pos.z) < 8) ? 1 : 0;
    q.alert += Math.max(-dt * 0.6, Math.min(dt * 4, alert - q.alert));
    if (p.onGround && p.pos.y < 0.25) this.w.arena.webs.forEach((w, i) => {
      if (this.torn.has(i) || Math.hypot(p.pos.x - w.x, p.pos.z - w.z) > w.r) return;
      this.torn.add(i);
      this.w.arena.webMesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
      this.w.arena.webMesh.instanceMatrix.needsUpdate = true;
      q.web = FL.web.time;
      this.stats.webs++;
      this.ruido(FL.noise.web);
      this.w.audio.at(p.pos, () => this.w.audio.play('rustle', { volume: 1.3, pitch: 1.5 }));
      this.w.fx.burst(new THREE.Vector3(p.pos.x, 0.2, p.pos.z), { count: 14, color: 0xcfd6d8, kind: 'smoke', speed: 1.6, up: 1.2, life: 0.6, size: 0.25 });
    });
    const n = this.presas(p).length;
    if (!n) { q.tick = 0; return; }
    if (n >= C.many && !['stun', 'ko'].includes(p.state) && !p.isInvulnerable()) { p.cancelAction?.(); p.stun(0.6, 'fear'); }
    if ((q.tick += dt) < 0.5) return;
    q.tick -= 0.5;
    p.takeDamage(Math.max(1, Math.round(p.maxHealth * C.dps * 0.5 * n * this.d.scale.dealt)));
    if (p.health <= 0 && p.state !== 'ko') p.knockOut();
  }

  lanterna(dt, vivas) {
    const L = this.light, F = FL.light;
    // falha quando está apertado, nunca com um bote armado; o tempo é da simulação (as pequenas se aproveitam)
    if (L.on) { if (this.apuro > 0.35) L.next -= dt; if (L.next <= 0 && !vivas.some((z) => ['crouch', 'leap', 'cling'].includes(z.state))) { L.on = 0; L.back = F.out; this.w.audio.play('select', { volume: 0.25, pitch: 0.5 }); } } else if ((L.back -= dt) <= 0) { L.on = 1; L.next = F.fail[0] + Math.random() * F.fail[1]; this.w.audio.play('select', { volume: 0.25, pitch: 0.8 }); }
    L.k += (L.on - L.k) * Math.min(1, dt * 7); // uma queda suave: nada de estroboscópio
    this.d.players.forEach((p, i) => {
      const S = this.spots[i], s = Math.sin(p.yaw), c = Math.cos(p.yaw);
      S.position.set(p.pos.x + s * 0.55 - c * 0.3, p.pos.y + 1.45, p.pos.z + c * 0.55 + s * 0.3);
      S.target.position.set(p.pos.x + s * 9, p.pos.y + 0.55, p.pos.z + c * 9);
      S.intensity = p.state === 'ko' ? 0 : 90 * L.k * (1 + Math.sin(this.t * 2.1) * 0.03);
    });
  }

  // ------------------------------------------------ só desenho: os olhos no escuro, que somem quando a luz chega
  novoOlhar() {
    if (!this.eyeGeo) {
      this.eyeGeo = new THREE.BufferGeometry();
      const v = [], ball = new THREE.SphereGeometry(1, 6, 4).toNonIndexed().attributes.position.array;
      for (const [x, y, r] of [[-0.05, 0, 0.026], [0.05, 0, 0.026], [-0.13, 0.05, 0.017], [0.13, 0.05, 0.017], [-0.07, 0.1, 0.012], [0.07, 0.1, 0.012]]) for (let i = 0; i < ball.length; i += 3) v.push(x + ball[i] * r, y + ball[i + 1] * r, ball[i + 2] * r);
      this.eyeGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    }
    const m = new THREE.Mesh(this.eyeGeo, new THREE.MeshBasicMaterial({ color: 0xc01c2c, transparent: true, opacity: 0, fog: false }));
    m.visible = false;
    this.w.scene.add(m);
    return { m, k: 0, wait: localRandom() * 8 };
  }
  olhar(dt) {
    const p = this.d.eye().p, cam = this.d.eye().rig?.camera || this.w.camera, s0 = noCaminho(p.pos.x, p.pos.z).s;
    for (const O of this.olhos) {
      if (!O.on) {
        O.k = Math.max(0, O.k - dt * 6);
        if ((O.wait -= dt) <= 0 && O.k <= 0) {
          const s = s0 + 5 + localRandom() * 17, q = ponto(s), side = localRandom() < 0.5 ? -1 : 1, w = ponto(s, side * (q.hw + 1.6 + localRandom() * 5));
          O.m.position.set(w.x, 0.25 + localRandom() * localRandom() * 3.4, w.z); // umas no chão, outras nos troncos
          O.m.scale.setScalar(0.8 + localRandom() * 0.7);
          O.on = true; O.life = 5 + localRandom() * 9;
        }
      } else {
        O.k = Math.min(1, O.k + dt * 0.8);
        if ((O.life -= dt) <= 0 || this.lit(O.m.position) || Math.hypot(p.pos.x - O.m.position.x, p.pos.z - O.m.position.z) < 3.2) { O.on = false; O.wait = 3 + localRandom() * 9; }
      }
      O.m.visible = O.k > 0.01;
      O.m.material.opacity = O.k * 0.85;
      O.m.lookAt(cam.position);
    }
  }
  noMato() {
    const p = this.d.eye().p, q = noCaminho(p.pos.x, p.pos.z), w = ponto(Math.max(0, q.s - 3 + localRandom() * 5), (localRandom() < 0.5 ? -1 : 1) * (q.hw + 2.5));
    return { x: w.x, y: 0.6, z: w.z };
  }

  dispose() {
    this.off = true;
    this.unpace();
    this.golpes.clear();
    this.fuga?.dispose(); this.fight?.dispose(); this.fera?.dispose(); this.companheiro?.dispose();
    for (const L of this.spots) { this.w.scene.remove(L, L.target); L.dispose(); }
    for (const O of this.olhos) { this.w.scene.remove(O.m); O.m.material.dispose(); }
    this.eyeGeo.dispose();
    for (const q of this.who.values()) q.el?.remove();
    document.body.classList.remove('pv-tearing');
    this.tensao.dispose();
  }
}

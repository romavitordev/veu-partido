// A FLORESTA DAS ARANHAS, a parte 1 de O Segredo na Floresta (docs/FLORESTA-DAS-ARANHAS.md). O andamento da fase inteira: a trilha e
// o teial, a clareira, o brilho, a fuga, os fundos do bar, o duelo e a manhã. O mapa: florestaMapa.js; o cenário: florestaCenario.js; a
// Aracnasita (a cena, a perseguição e o duelo): florestaChefe.js. Cânone: a wiki; a decisão do dono (2026-12-24): quem joga salva o
// Thiago, sem o Cristopher e sem sacrifício.
//  · LANTERNA: um facho para onde a pessoa olha. As pequenas fogem dele e dão a volta pelo escuro. Falha às vezes, nunca no meio de um bote.
//  · BARULHO (0..1, do grupo): andar não faz; correr, bater e pisar em teia fazem. Alto, chama as aranhas. Sem medidor na tela.
//  · O QUE SE ACHA (casulos, baús, a cortina de teia, o sinalizador): florestaAchados.js. Os fundos do bar: florestaPatio.js.
//  · AGARRADAS: cada uma deixa a pessoa mais lenta e tira vida; o B (golpe físico) apertado sem parar arranca, com o botão na tela. Com três, ajoelha.
// O barulho, a luz e as agarradas são da simulação (iguais nos dois computadores do online); a vinheta, os olhos e os sons são de cada tela.
import * as THREE from 'three';
import { angleDiff } from '../core/util.js';
import { tHud, tPhrase } from '../i18n/index.js';
import { localRandom } from '../core/localRandom.js';
import { SETTINGS, gfxProfile } from '../config/settings.js';
import { actionLabel, deviceOf } from '../ui/labels.js';
import { PEGAS } from '../combat/desovada.js';
import { isModelLoaded } from '../models/index.js';
import { body, cavernaRage, cutscene, place } from './bossBase.js';
import { MinasCutscene } from './minasFights.js';
import { Escape, Golpes } from './cavernaGolpes.js';
import { topoObb } from '../combat/positioning.js';
import { PEQUENAS, ROSTO } from '../combat/aranhasMata.js';
import { ACOUSTICS } from '../audio/acoustics.js';
import { BAR, CASULOS, FLO, GERADOR, PORTA, SALA, TRECHOS, noCaminho, ponto } from './florestaMapa.js';
import { Achados } from './florestaAchados.js';
import { Patio } from './florestaPatio.js';
import { AracnasitaFight, Fera, Fuga, cenaBrilho } from './florestaChefe.js';
import { Tensao, juntar } from './tensao.js';
import { contorna } from './desvio.js';
export { createFloresta } from './florestaCenario.js';

// PROPOSTA: todos os números
export const FL = {
  walk: 0.55,                             // o passo de quem anda com calma (× a velocidade da ficha); com aranha em cima, corre normal
  // o facho: alcance, meio ângulo; falha a cada 16..30 s de aperto, por 1,3 s. MEDE a cena: a força cai com a distância do que está na
  // frente (`certo` m = a força cheia), para o casulo a um metro não sair branco e o tronco lá longe ainda aparecer
  light: { reach: 12, half: 0.5, fail: [16, 14], out: 1.3, forca: 34, certo: 7.5, exp: 1.35, faixa: [0.17, 1.3] },
  noise: { run: 0.2, dash: 0.4, hit: 0.13, web: 0.55, calm: 0.17, mid: 0.4, high: 0.75, after: 0.5 },
  call: { mid: 2, high: 5, wait: [7, 11] }, // quantas vêm e quanto demora até poderem vir mais
  max: { easy: 6, normal: 8, hard: 10, superhard: 12, annihilation: 14 },
  cling: { slow: 0.2, dps: 0.012, presses: 3, many: 3, manyPresses: 2, each: 6 }, // por aranha: passo e vida máxima por segundo
  web: { slow: 0.4, time: 1.1, hold: 0.06 },
  clareira: { easy: [1, 2], normal: [2, 3], hard: [2, 4], superhard: [3, 4], annihilation: [3, 6] }, // [adultas, pequenas]
  camera: { dist: 4.9, height: 1.85, duelo: [7.2, 3.5], sala: 2.6 },
  rosto: { presses: 5, chance: 0.2 },                // a do rosto: apertos para arrancar; a chance de uma vir no meio das pequenas
  enrola: { need: 3, miss: 2, time: 1.2, min: 0.65 }, // o casulo da cuspideira
  casulo: { r: 1.3, wind: 1.2, dmg: 0.08 }, // o que cai das árvores com muito barulho
};

// AS ARANHAS COM LUGAR MARCADO [tipo, m do caminho, lado]: aparecem quando o grupo chega perto. A primeira de cada jeito vem sozinha e com aviso
const MORADORAS = [
  ['tecela', 74, 0, 'Uma aranha no fio. Acerte antes de passar por baixo'], ['rosto', 90, 2.6, 'Essa vai no rosto. Aperte sem parar para arrancar'],
  ['cega', 112, -4, 'Essa não enxerga. Ela sente a teia tremer e ouve o barulho'], ['cuspideira', 126, 1, 'Ela cospe teia. Desvie da bola ou bloqueie'],
  ['tecela', 141, 0], ['cuspideira', 154, -1], ['tecela', 165, 0], ['prenhe', 190, 0, 'Essa está cheia de filhotes. Mate de longe'],
  ['tecela', 246, 0], ['cuspideira', 252, -1], ['prenhe', 258, 0],
];
const EXTRA = { hard: [['cega', 150, 4.5]], superhard: [['cega', 150, 4.5], ['tecela', 184, 0]], annihilation: [['cega', 150, 4.5], ['tecela', 184, 0], ['prenhe', 134, 3], ['cuspideira', 180, 1]] };

const ANDAM = new Set(['desovada', 'rosto', 'aranhaAdulta', 'prenhe', 'cega']); // as que contornam as árvores: a Tecelã e a Cuspideira moram nelas
const tm = (text) => tPhrase('sb3.', text);

// um ponto do caminho em 3D: s, para o lado, altura
const ponto3 = (s, off, h) => { const q = ponto(s, off); return new THREE.Vector3(q.x, h, q.z); };
// A DO ROSTO vista de dentro: a barriga no alto e as oito mãozinhas agarrando as bordas da tela
const CARA = (() => {
  const mao = (x, y, a, k) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M-13 -260C-20 -150 -16 -60 -15 0L-32 50Q-34 62 -25 60L-8 26L-9 78Q-4 90 3 78L6 26L22 66Q32 72 32 58L15 0C17 -60 20 -150 13 -260Z"/></g>`;
  return `<svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${mao(70, 250, -58, 1.5)}${mao(120, 470, -28, 1.35)}${mao(930, 250, 58, 1.5)}${mao(880, 470, 28, 1.35)}${mao(270, 215, -30, 1.15)}${mao(730, 215, 30, 1.15)}${mao(395, 170, -12, 0.95)}${mao(605, 170, 12, 0.95)}<path d="M250 -20Q270 128 500 150Q730 128 750 -20Z"/><g class="olhos"><circle cx="452" cy="88" r="13"/><circle cx="548" cy="88" r="13"/><circle cx="404" cy="66" r="8"/><circle cx="596" cy="66" r="8"/><circle cx="474" cy="52" r="6"/><circle cx="526" cy="52" r="6"/></g></svg>`;
})();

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
    // o que está do outro lado da parede do bar chega abafado; ouve-se de onde a pessoa está, não da câmera
    this.w.audio.paredes = { caixas: this.w.arena.boxes, de: () => this.d.eye().p.pos };
    this.spots = d.players.map((_, i) => {
      const L = new THREE.SpotLight(0xffe6b8, 34, 24, FL.light.half * 1.05, 0.55, 0.8); // cai devagar: o que está a um metro não estoura em branco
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
    this.achados = new Achados(this);
    this.moradoras = [...MORADORAS, ...(EXTRA[d.run?.difficulty] || [])];
    this.bolas = [];                                 // as bolas de teia no ar
    this.olhos = Array.from({ length: 9 }, () => this.novoOlhar());
    this.tensao = new Tensao(d, { ruidos: ['rustle', 'twig', 'skitter', 'skitter'], onde: () => this.noMato() });
  }

  st(p) { let q = this.who.get(p); if (!q) this.who.set(p, q = { alert: 0, web: 0, presses: 0, tick: 0, last: '' }); return q; }
  vivos() { return this.d.players.filter((p) => p.state !== 'ko'); }
  vivas() { return this.d.copias.filter((z) => PEQUENAS.has(z.foe) && z.awake); }
  presas(p) { return this.vivas().filter((z) => z.host === p); }
  // a gente grande da clareira
  adultas() { return this.d.copias.filter((z) => z.foe === 'aranhaAdulta' && z.alive && z.state !== 'die'); }
  objectiveText() {
    const s = noCaminho(this.lead().x, this.lead().z).s, A = this.achados;
    if (this.stage === 'trilha' && this.limpa && !A.achou) return 'Alguma coisa pisca dentro de um casulo';
    if (this.stage === 'trilha' && A.cortinaPerto(this.d.eye().p, 16)) return 'Abra passagem pela teia';
    switch (this.stage) {
      case 'clareira': return 'Derrote as aranhas';
      case 'brilho': return 'Uma luz vermelha entre as árvores';
      case 'fuga': return 'CORRA!';
      case 'patio': return this.patio?.texto() || 'Os fundos do bar';
      case 'duelo': return this.fight?.text() || 'Derrote a Aracnasita';
      case 'manha': case 'fim': return 'Siga a trilha para fora da mata';
      default: return s > FLO.teial[0] - 4 && s < FLO.teial[1] ? 'Atravesse as teias sem pisar nelas' : 'Siga a trilha';
    }
  }
  dizer(text) { return tm(text); }
  // o que as cenas e os golpes de chefe pedem a um ato
  floorAt() { return 0; }
  // A CÂMERA: a mesma distância na mata inteira. Só no duelo ela recua, e olha para a Aracnasita (as pequenas nunca puxam)
  camera(out) {
    const C = FL.camera, B = this.stage === 'duelo' ? this.fight?.boss : null, p = out.player || this.d.eye().p; // tela dividida: cada um com a sua distância até ela
    out.dist = C.dist; out.height = C.height; out.focus = null;
    if (this.fight?.passo === 'mira') { const F = this.fera; out.dist = 2.7; out.height = 1.75; out.focus = F.em(2.6, 1.4); return out; } // por cima do ombro
    if (this.stage === 'duelo') { [out.dist, out.height] = C.duelo; if (B?.alive && Math.hypot(B.pos.x - p.pos.x, B.pos.z - p.pos.z) < 16) out.focus = B.pos; }
    // O QUARTINHO DO BAR é de cada tela: a câmera de quem é `out.player` é presa (Mata.dentro) logo depois desta chamada, e a
    // parede da frente some só para ela (camera.userData.dentro, florestaCenario.js)
    const q = out.player, dentro = this.stage === 'patio' && !!this.patio?.aberta && q.state !== 'ko' && this.patio.naSala(q), cam = this.d.views.find((v) => v.p === q)?.rig?.camera;
    this.mata.dentro = dentro;
    if (cam) cam.userData.dentro = dentro;
    if (dentro) out.dist = C.sala;
    return out;
  }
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
    if (this.achados.claro(pos) || this.patio?.claro(pos)) return true; // o sinalizador e o refletor não falham
    if (!this.light.on) return false;
    return this.vivos().some((p) => { const dx = pos.x - p.pos.x, dz = pos.z - p.pos.z, r = Math.hypot(dx, dz); return r < FL.light.reach && r > 0.3 && Math.abs(angleDiff(p.yaw, Math.atan2(dx, dz))) < FL.light.half; });
  }

  // ------------------------------------------------ o que as pequenas perguntam
  preyFor(z) {
    const luz = this.patio?.presa(z);
    if (luz) return luz;
    let best = null, bd = 1e9;
    for (const p of this.vivos()) { const r = Math.hypot(p.pos.x - z.pos.x, p.pos.z - z.pos.z) + this.presas(p).length * 3; if (r < bd) { bd = r; best = p; } }
    return best;
  }
  podeSaltar(z) { return z.bold || this.vivas().filter((o) => o.state === 'crouch' || o.state === 'leap').length < 2; }
  agarra(z, p) {
    if (p.gerador) return 'passou';
    // preso (casulo, patas dela, montado nela, mirando): o botão é do Escape ou do Ritmo
    if (p.state === 'grabbed' || p.isInvulnerable() || this.d.world.cinematic) return 'passou';
    const front = Math.abs(angleDiff(p.yaw, Math.atan2(z.pos.x - p.pos.x, z.pos.z - p.pos.z))) < 1.2;
    if (p.state === 'block' && front) { this.w.audio.at(p.pos, () => this.w.audio.play('block', { volume: 0.8 })); return 'barrou'; }
    const on = this.presas(p);
    if (on.length >= PEGAS.length) return 'passou';
    if (z.face && on.some((o) => o.face)) return 'passou'; // um rosto só
    z.slot = z.face ? 0 : PEGAS.findIndex((_, i) => !on.some((o) => !o.face && o.slot === i));
    z.pega = z.face ? ROSTO : PEGAS[z.slot];
    z.host = p; z.bold = false;
    if (!on.length) this.st(p).presses = 0;
    this.stats.grabs++;
    this.stats.worst = Math.max(this.stats.worst, on.length + 1);
    this.w.audio.at(p.pos, () => this.w.audio.play('scream', { volume: 0.55, pitch: 1.7 }));
    this.tremor(p, 0.12);
    return 'pegou';
  }
  tremor(p, a) { const V = this.d.views.find((v) => v.p === p); V?.rig?.shake?.(a, 0.2); }
  precisa(n, z) { return z?.face ? FL.rosto.presses : n >= FL.cling.many ? FL.cling.manyPresses : FL.cling.presses; }
  // quem sai primeiro: a do rosto, depois a última que subiu
  daVez(on) { return on.find((z) => z.face) || on[on.length - 1]; }
  // A DO ROSTO na tela de quem ela pegou: o corpo e os dedos por cima da vista. Com o medo de aranha ligado, é só lodo
  mascara(V) {
    if (this.d.local !== null && this.d.eye() !== V) return;
    const p = V.p, q = this.st(p), z = p.state === 'ko' || this.d.phase === 'dead' ? null : this.presas(p).find((o) => o.face), i = this.d.views.indexOf(V);
    if (!z && !q.cara) return;
    if (!q.cara) {
      const e = q.cara = document.createElement('div');
      e.className = `pv-rosto${SETTINGS.noSpiders ? ' lodo' : ''}`;
      e.innerHTML = SETTINGS.noSpiders ? '<i></i><i></i><i></i><i></i><i></i>' : CARA;
      if (this.d.views.length > 1 && this.d.local === null) { e.classList.add('split'); e.style.setProperty('--at', i ? '50%' : '0%'); }
      (document.getElementById('pvehud') || document.body).appendChild(e);
    }
    q.cara.classList.toggle('on', !!z);
    if (z) q.cara.style.setProperty('--solta', `${q.presses / FL.rosto.presses}`);
  }
  // a PLACA DO BOTÃO: fica na tela enquanto houver aranha no corpo (o texto de antes sumia em 2,5 s e ninguém via). O anel
  // enche a cada aperto; com mais de uma, os losangos contam quantas faltam. Em rede, só a de quem está nesta tela
  placa(V) {
    if (this.d.local !== null && this.d.eye() !== V) return;
    const p = V.p, q = this.st(p), n = ['ko', 'grabbed'].includes(p.state) || this.d.phase === 'dead' ? 0 : this.presas(p).length, i = this.d.views.indexOf(V);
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
    const cara = this.presas(p).some((z) => z.face);
    q.el.querySelector('p').textContent = tHud(cara ? 'Arranque do rosto' : 'Aperte sem parar para arrancar');
    q.el.querySelector('span').innerHTML = n > 1 ? '<i></i>'.repeat(n) : '';
    q.el.querySelector('.run').style.strokeDashoffset = `${100 * (1 - q.presses / this.precisa(n, this.daVez(this.presas(p))))}`;
  }

  // antes do mundo andar: com aranha no corpo, o B (golpe físico) arranca em vez de bater; a esquiva também serve
  input(V) {
    const p = V.p, inp = V.inp;
    if (!(inp?.pressed?.physical || inp?.pressed?.dodge) || p.state === 'ko' || p.state === 'grabbed') return;
    const on = this.presas(p);
    if (!on.length) return;
    inp.pressed.physical = inp.pressed.dodge = false;
    const q = this.st(p);
    q.presses++;
    this.w.audio.at(p.pos, () => this.w.audio.play('swing', { volume: 0.4, pitch: 1.3 }));
    this.tremor(p, 0.05);
    const z = this.daVez(on);
    if (q.presses < this.precisa(on.length, z)) return;
    q.presses = 0;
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
    if (this.noise > 0.35 && (this.ouviu = (this.ouviu || 0) - dt) <= 0) { this.ouviu = 0.6; const p = this.vivos().sort((a, b) => Math.hypot(b.vel.x, b.vel.z) - Math.hypot(a.vel.x, a.vel.z))[0]; if (p) this.avisaCegas(p.pos); }
    if (this.callT > 0 || this.noise < N.mid) return;
    const high = this.noise >= N.high;
    this.noise *= N.after;
    this.callT = FL.call.wait[high ? 1 : 0];
    this.chama(high ? FL.call.high : FL.call.mid);
    if (high && Math.random() < 0.6) this.casuloCai();
  }
  // com muito barulho um casulo se solta: a sombra no chão primeiro. Dentro, às vezes, alguma coisa que presta
  casuloCai() {
    const V = this.vivos(), p = V[Math.floor(Math.random() * V.length)], C = FL.casulo; // em dupla, um de cada vez
    if (!p) return;
    const x = p.pos.x + p.vel.x * 0.6 + (Math.random() - 0.5) * 1.6, z = p.pos.z + p.vel.z * 0.6 + (Math.random() - 0.5) * 1.6;
    const M = this.mata.solta('casulo', new THREE.Matrix4().makeTranslation(x, 9, z)), O = { M, t: 0 };
    (this.caindo ||= []).push(O);
    this.golpes.add({ shape: 'circle', ver: 'corpo', x, z, r: C.r, wind: C.wind, dmg: C.dmg, stun: 0.5, color: 0xb8b0a0, onFire: () => {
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
      const c = o.at || p.pos, cara = this.far > 96 && !o.at && this.stage !== 'fuga' && Math.random() < FL.rosto.chance && !this.vivas().some((q) => q.face);
      const z = this.d.spawnFoe(cara ? 'rosto' : 'desovada', new THREE.Vector3(c.x + Math.sin(a) * r, 0, c.z + Math.cos(a) * r));
      z.id0 = this.serie = (this.serie || 0) + 1;
      if (o.bold) { z.bold = true; z.cd = 0; }
      made++;
    }
    if (!made) return;
    this.stats.calls++; this.stats.spiders += made;
    this.w.audio.at({ x: p.pos.x - Math.sin(p.yaw) * 7, y: 0.3, z: p.pos.z - Math.cos(p.yaw) * 7 }, () => this.w.audio.play('skitter', { volume: 1.2, pitch: 0.85 }));
  }

  // ------------------------------------------------ as que têm lugar marcado e o que elas fazem com quem joga
  solta(tipo, x, z) { const c = this.d.spawnFoe(tipo, new THREE.Vector3(x, 0, z)); c.id0 = this.serie = (this.serie || 0) + 1; return c; }
  povoa(far) {
    if (this.stage !== 'trilha') return;
    for (const m of [...this.moradoras]) {
      const [tipo, s, lado, aviso] = m;
      if (far < s - 21) continue;
      this.moradoras.splice(this.moradoras.indexOf(m), 1);
      if (far > s + 4) continue; // já passou (retomada)
      const q = tipo === 'cuspideira' ? ponto(s, lado * (ponto(s).hw + 0.15)) : ponto(s, lado), z = this.solta(tipo, q.x, q.z);
      if (tipo === 'tecela') z.casa?.(q.x, q.z);
      if (tipo === 'cuspideira') { const c = ponto(s); this.mata.tronco(q.x + (q.x - c.x) * 0.13, q.z + (q.z - c.z) * 0.13); z.casa?.(q.x, q.z, Math.atan2(c.x - q.x, c.z - q.z)); }
      z.avisa = aviso;
    }
    for (const z of this.d.copias) if (z.avisa && z.awake && this.vivos().some((p) => Math.hypot(p.pos.x - z.pos.x, p.pos.z - z.pos.z) < 9.5)) { this.hint(z.avisa, 6); z.avisa = null; }
  }
  avisaCegas(pos) { for (const z of this.d.copias) if (z.foe === 'cega') z.escuta(pos); }
  // A BOLA DE TEIA (a cuspideira e a Aracnasita): voa de verdade, some em quem bloqueia, vira teia no chão se erra
  bolaDeTeia(de, para, vel, r, pega) {
    const M = this.mata.solta('bola_teia', new THREE.Matrix4()) || new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xdfe6e8 })), d = new THREE.Vector3(para.x - de.x, 0, para.z - de.z), l = d.length() || 1;
    M.matrixAutoUpdate = true; M.scale.setScalar(r / 0.62);
    if (!M.parent) this.group.add(M);
    const O = { M, p: de.clone(), v: d.multiplyScalar(vel / l), t: 0, T: l / vel, y0: de.y, y1: para.y, r, pega, fim: false };
    M.position.copy(O.p);
    this.bolas.push(O);
    return O;
  }
  voam(dt) {
    for (const O of [...this.bolas]) {
      O.t += dt; O.p.x += O.v.x * dt; O.p.z += O.v.z * dt;
      const k = O.t / O.T;
      O.p.y = k < 1 ? O.y0 + (O.y1 - O.y0) * k + Math.sin(k * Math.PI) * 0.35 : O.y1 - (k - 1) * (k - 1) * 9;
      O.M.position.copy(O.p); O.M.rotation.x += dt * 9; O.M.rotation.z += dt * 5;
      if (Math.random() < dt * 40) this.w.fx.burst(O.p.clone(), { count: 1, color: 0xdfe6e8, kind: 'smoke', speed: 0.3, up: 0, life: 0.4, size: 0.25 });
      let bateu = O.p.y <= 0.15 || O.t > O.T + 1.2 || topoObb(this.A, O.p.x, O.p.z, null, 0) > O.p.y;
      // um golpe na hora certa corta a bola no ar
      const corta = !bateu && this.vivos().find((p) => p.state === 'attack' && Math.hypot(p.pos.x - O.p.x, p.pos.z - O.p.z) < O.r + 1.15 && Math.abs(angleDiff(p.yaw, Math.atan2(O.p.x - p.pos.x, O.p.z - p.pos.z))) < 1);
      if (corta) { bateu = O.acertou = true; this.w.audio.at(O.p, () => this.w.audio.play('bladeHit', { volume: 0.8, pitch: 1.3 })); this.callout('CORTOU A TEIA', '#7dffb0'); }
      for (const p of this.vivos()) {
        if (bateu || Math.hypot(p.pos.x - O.p.x, p.pos.z - O.p.z) > O.r + 0.32 || O.p.y < p.pos.y - 0.1 || O.p.y > p.pos.y + 1.95 || p.isInvulnerable()) continue;
        bateu = true; O.acertou = true;
        const frente = Math.abs(angleDiff(p.yaw, Math.atan2(-O.v.x, -O.v.z))) < 1.2;
        if (p.state === 'block' && frente) this.w.audio.at(p.pos, () => this.w.audio.play('blockHit', { volume: 0.8 }));
        else O.pega(p);
      }
      if (!bateu) continue;
      O.fim = true;
      this.w.fx.burst(O.p.clone(), { count: 18, color: 0xdfe6e8, kind: 'smoke', speed: 1.6, up: 0.8, life: 0.6, size: 0.35 });
      if (!O.acertou && O.p.y < 1) this.novaTeia(O.p.x, O.p.z, O.r + 0.45);
      O.M.removeFromParent();
      this.bolas.splice(this.bolas.indexOf(O), 1);
    }
  }
  // uma teia nova no chão (o lugar vago de uma já rasgada)
  novaTeia(x, z, r) {
    const A = this.w.arena, longe = (w) => Math.min(...this.vivos().map((p) => Math.hypot(p.pos.x - w.x, p.pos.z - w.z)));
    if (!A.webs.length || !this.inside(x, z)) return;
    let i = [...this.torn][0];
    if (i === undefined) i = A.webs.reduce((b, w, k) => (longe(w) > longe(A.webs[b]) ? k : b), 0);
    this.torn.delete(i);
    A.webs[i] = { x, z, r };
    A.webMesh.setMatrixAt(i, new THREE.Matrix4().makeRotationY(this.t).setPosition(x, 0.05, z).multiply(new THREE.Matrix4().makeScale(r, 1, r)));
    A.webMesh.instanceMatrix.needsUpdate = true;
    A.webMesh.computeBoundingSphere();
  }
  queimaTeias(x, z, r) {
    const A = this.w.arena;
    A.webs.forEach((w, i) => { if (this.torn.has(i) || Math.hypot(w.x - x, w.z - z) > r) return; this.torn.add(i); A.webMesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); this.w.fx.burst(new THREE.Vector3(w.x, 0.15, w.z), { count: 10, color: 0xff8a3a, kind: 'smoke', speed: 0.8, up: 1.4, life: 0.6, size: 0.3 }); });
    A.webMesh.instanceMatrix.needsUpdate = true;
  }
  // VIROU CASULO: os botões, um por vez, para rasgar por dentro
  enrola(p, dmg, o = {}) {
    const q = this.st(p);
    if (q.casulo || p.state === 'ko' || p.state === 'grabbed') return;
    this.golpes.hurt(p, dmg, { stun: 0, sure: true });
    if (p.state === 'ko') return;
    p.cancelAction?.(); p.setState('grabbed'); p.vel.set(0, 0, 0);
    p.anim?.play('hit', { restart: true });
    const M = this.mata.solta('casulo_corpo', new THREE.Matrix4());
    if (M) { M.matrixAutoUpdate = true; M.position.copy(p.pos); M.rotation.y = p.yaw; }
    q.casulo = { M, E: new Escape(this, p, { ...FL.enrola, ...o }) };
    this.callout('RASGUE O CASULO', '#ffd84a');
    this.w.audio.at(p.pos, () => this.w.audio.play('rustle', { volume: 1.4, pitch: 1.1 }));
  }
  desenrola(dt) {
    for (const p of this.d.players) {
      const q = this.st(p), C = q.casulo;
      if (!C) continue;
      let r = p.state === 'ko' ? 'morto' : null;
      if (!r) { if (p.state !== 'grabbed') p.setState('grabbed'); p.stateTime = 0; p.vel.set(0, 0, 0); r = C.E.step(dt); if (C.M) { C.M.position.copy(p.pos); C.M.rotation.z = Math.sin(this.t * 17) * 0.05; } }
      if (!r) continue;
      C.E.close(); C.M?.removeFromParent(); q.casulo = null;
      this.seda(p.pos.x, p.pos.z, 14);
      if (r === 'morto') continue;
      p.buffered = null; p.setState('idle'); p.invuln = Math.max(p.invuln || 0, 1);
      if (r === 'lost') { this.golpes.hurt(p, 0.08, { stun: 0.6, sure: true }); q.web = 1.4; } else this.callout('SAIU DO CASULO', '#7dffb0');
    }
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
    for (const V of d.views) { this.placa(V); this.mascara(V); }
    this.desenrola(dt);
    this.voam(dt);
    this.desvia(dt);
    this.sobe();
    if (!busy && group.length && d.phase !== 'dead') {
      this.stats.t += dt;
      if (!this.comecou) { this.comecou = true; if (this.retoma) this.retorna(); else { this.abertura(); return; } }
      if (this.stage === 'trilha') this.escuta(dt); else this.noise = Math.max(0, this.noise - dt * 0.3);
      this.povoa(far);
      this.achados.update(dt);
      if (!this.first && far > FLO.first) { this.first = true; this.chama(1, { bold: true, r: 5 }); }
      if (this.pausa > 0) this.pausa -= dt;
      else if (this.stage === 'trilha' && !this.limpa && far > T.clareira[0] + 4) this.clareira();
      else if (this.stage === 'clareira' && !this.adultas().length && !vivas.length) this.limpou();
      else if (this.stage === 'trilha' && this.limpa && far > T.brilho[0]) this.brilho();
      else if (this.stage === 'patio') this.patio?.update(dt);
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
    const base = { trilha: 0.12 + 0.2 * Math.min(1, far / 200), clareira: 0.5, brilho: 0.25, fuga: 0.85, patio: this.patio?.aviso > 0 ? 0.7 : 0.45, duelo: 0.45, manha: 0, fim: 0 }[this.stage];
    this.eco();
    this.apuro = ['manha', 'fim'].includes(this.stage) ? 0 : juntar(base, this.stage === 'trilha' && far > FLO.teial[0] && far < FLO.teial[1] ? 0.2 : 0, this.noise * 0.6, near * 0.1, held * 0.3);
    this.tensao.update(dt, this.apuro, busy);
    this.olhar(dt);
    if (this.d.lamp) this.d.lamp.intensity = 5; // a luz que anda com a pessoa quase some: quem ilumina é a lanterna
    const o = this.objectiveText();
    if (o !== this.shown) { this.shown = o; d.waveObjective(); }
  }

  // a mata fechada segura dos lados; o trecho da vez segura na frente e atrás
  segura(p) {
    if (this.patio?.aberta && this.stage === 'patio' && p.pos.z < PORTA.z + 0.9 && Math.abs(p.pos.x - PORTA.x) < 2.6) { p.pos.x = Math.max(SALA.minX + 0.35, Math.min(SALA.maxX - 0.35, p.pos.x)); return; } // no quartinho do bar quem segura são as paredes
    const T = TRECHOS, lim = { clareira: T.clareira, patio: T.patio, duelo: T.patio, brilho: [T.brilho[0] - 6, T.brilho[1]] }[this.stage] || [0, this.limpa && this.achados.achou ? 1e9 : T.clareira[1]];
    for (const [k, m] of lim.entries()) {
      const n = noCaminho(p.pos.x, p.pos.z), dir = k ? 1 : -1;
      if ((n.s - m) * dir <= 0) continue;
      const q = ponto(m), fx = Math.sin(q.yaw) * dir, fz = Math.cos(q.yaw) * dir, ex = (p.pos.x - q.x) * fx + (p.pos.z - q.z) * fz;
      if (ex > 0) { p.pos.x -= fx * ex; p.pos.z -= fz * ex; }
    }
    if (['patio', 'duelo'].includes(this.stage) && p.pos.z < BAR.z + 5 && Math.abs(p.pos.x - BAR.x) < 7.5) return; // na frente do bar quem segura é a parede dele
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
    if (['hard', 'superhard', 'annihilation'].includes(this.d.run?.difficulty)) this.solta('prenhe', ponto(TRECHOS.clareira[1] - 5, 6).x, ponto(TRECHOS.clareira[1] - 5, 6).z);
    this.callout('ELAS DESCEM DAS ÁRVORES', '#ff6a4a');
    this.hint('Saia do círculo antes de as patas baterem no chão', 5);
    this.w.audio.play('scream', { volume: 0.5, pitch: 0.6 });
  }
  limpou() {
    this.stage = 'trilha';
    this.limpa = true;
    this.d.revivePlayers();
    this.callout('A CLAREIRA FICOU EM SILÊNCIO', '#7dffb0');
    this.achados.bau('clareira', 0.6);
    this.hint('Um casulo está piscando por dentro', 6);
    this.pausa = 1;
  }

  brilho() {
    this.stage = 'brilho';
    this.limpaMata();
    this.fera ||= new Fera(this);
    cenaBrilho(this, () => { this.stage = 'fuga'; this.fuga = new Fuga(this); });
  }

  // as que têm lugar marcado saem quando o trecho muda (a prenhe não solta filhotes assim)
  limpaMata() {
    // o que estava no ar ou prendendo alguém não segue para dentro da cena
    for (const p of this.d.players) { const q = this.st(p), C = q.casulo; q.web = q.hold = 0; if (!C) continue; C.E.close(); C.M?.removeFromParent(); q.casulo = null; if (p.state === 'grabbed') { p.buffered = null; p.setState('idle'); } }
    for (const O of [...(this.bolas || []), ...(this.caindo || [])]) O.M.removeFromParent();
    this.bolas = []; this.caindo = [];
    this.golpes.clear();
    this.fechando = true; for (const z of [...this.d.copias]) if (z.act === this && z.alive && z.state !== 'die') z.kill(); this.fechando = false; }

  // OS FUNDOS DO BAR: sem saída. Ela perdeu o rastro; as pequenas, não
  entraPatio() {
    this.fuga?.dispose(); this.fuga = null;
    this.stage = 'patio';
    this.fera?.some();
    this.mata.fecha(0, true); this.mata.fecha(1, true);
    this.limpaMata();
    this.d.revivePlayers();
    this.d.checkpoint('patio');
    const s0 = TRECHOS.patio[0];
    this.d.players.forEach((p, i) => { if (this.sDe(p) < s0 + 4) { const q = ponto(s0 + 4.5, i ? 1.4 : -0.6); this.d.placeOne(i, q.x, 0, q.z, q.yaw); } });
    const porta = { pos: new THREE.Vector3(PORTA.x + 3.4, 2.1, PORTA.z + 6.4), look: new THREE.Vector3(PORTA.x + 0.6, 1.9, PORTA.z) };
    this.cena([
      { who: 'player', text: 'Ela derrubou as árvores atrás de mim. Não dá para voltar.' },
      { who: 'player', text: 'O letreiro. Suvaco Seco. Eu dei a volta inteira, isso são os fundos do bar.' },
      { who: 'player', text: 'Trancado por fora. A chave deve estar no meio dessas tralhas.' },
      { who: 'player', text: 'Tem um gerador e uma lâmpada boa. Se eu acender, elas não chegam perto.' },
    ], [
      { pos: ponto3(s0 + 9, 2.4, 1.9), look: ponto3(s0 - 1, 0, 1.6) },
      { pos: new THREE.Vector3(7.5, 3, -388), look: new THREE.Vector3(1.4, 2.6, PORTA.z) },
      porta,
      { pos: new THREE.Vector3(GERADOR.x + 2.6, 1.7, GERADOR.z + 4), look: new THREE.Vector3(GERADOR.x, 0.9, GERADOR.z) },
    ], { hush: { 0: 1.4 }, onEnd: () => { if (this.off || this.stage !== 'patio') return; this.patio = new Patio(this); this.callout('SEM SAÍDA', '#ff6a4a'); this.hint('Procure nas coisas jogadas pelo pátio. O gerador acende a luz, e elas não entram na luz', 8); } });
  }
  retorna() {
    this.limpa = this.first = true;
    this.moradoras = [];
    this.achados.achou = true; this.achados.cargas = 2;
    this.fera ||= new Fera(this);
    const q = ponto(TRECHOS.patio[0] + 5);
    this.d.players.forEach((p, i) => { this.d.placeOne(i, q.x + i * 1.4, 0, q.z, q.yaw); });
    this.entraPatio();
  }
  // ela arrebenta a pilha da entrada e o duelo começa
  duelo() {
    for (const z of this.vivas()) if (!z.host) z.setState('leave');
    this.limpaMata();
    this.stage = 'duelo';
    this.fight = new AracnasitaFight(this, this.fera);
  }

  // o que dá para segurar o botão e abrir (Dungeon.updateInteract)
  talkers(p) {
    const out = [];
    if (this.d.dialogue || this.st(p).casulo) return out;
    this.achados.casulos(p, out);
    if (this.stage === 'patio') this.patio?.talkers(p, out);
    if (this.fight) out.push(...this.fight.talkers(p));
    this.achados.tiro(p, out);
    return out;
  }
  // a seta: o casulo que pisca, o que falta no pátio, o que a luta pede e, de manhã, a trilha até o arco
  target(p) {
    if (this.stage === 'trilha') return this.limpa && !this.achados.achou ? this.alvo_.set(this.achados.sinal().x, 0, this.achados.sinal().z) : null;
    if (this.stage === 'manha') { const q = ponto(Math.min(TRECHOS.arco, this.sDe(p) + 7)); return this.alvo_.set(q.x, 0, q.z); }
    if (!['patio', 'duelo'].includes(this.stage)) return null;
    if (this.stage === 'patio' && this.patio?.mordendo > 0) return this.alvo_.set(GERADOR.x, 0, GERADOR.z);
    if (this.stage === 'patio' && this.patio?.pegou) return this.patio.naSala(p) ? this.alvo_.set(PORTA.x, 0, PORTA.z + 1) : null;
    const T = this.talkers(p).filter((o) => o.guia !== false).sort((a, b) => Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) - Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z))[0];
    return T ? this.alvo_.set(T.pos.x, 0, T.pos.z) : null;
  }
  // o mesmo objeto a cada quadro: quem segura o botão segura sempre o mesmo alvo
  item(id, o) { const m = (this.itens ||= {}); return Object.assign(m[id] ||= { isAltar: true, strict: true, charge() {} }, { guia: undefined }, o); }

  // as que andam no chão contornam as árvores. No meio do golpe não: o corpo tem que chegar à marca vermelha
  desvia(dt) {
    for (const z of this.d.copias) {
      if (z.act !== this || !z.alive || !ANDAM.has(z.foe)) continue;
      const m = (z.contorno ||= { ant: { x: z.pos.x, z: z.pos.z } }), x = z.pos.x, q = z.pos.z;
      if (z.awake && !z.own && !z.arma && !z.incha && !['leap', 'cling'].includes(z.state) && contorna(m, z.pos, m.ant, this.A.colliders, dt)) {
        z.model.root.position.x += z.pos.x - x; z.model.root.position.z += z.pos.z - q;
      }
      m.ant.x = z.pos.x; m.ant.z = z.pos.z;
    }
  }

  // as aranhas sobem nos troncos caídos e nas coisas em vez de atravessar
  sobe() {
    for (const z of this.d.copias) {
      if (z.act !== this || !z.awake || z.lar && z.foe !== 'cega' || ['leap', 'cling'].includes(z.state)) continue;
      const h = topoObb(this.A, z.pos.x, z.pos.z, null, (z.cfg.radius || 0.4) * 0.5), T = h < 1.4 ? h : 0;
      z.alto = (z.alto || 0) + (T - (z.alto || 0)) * 0.22;
      z.model.root.position.y += z.alto;
    }
  }

  // ------------------------------------------------------------------------------------------------ A MANHÃ
  // salvou: quem estava na bolsa anda junto
  manha(salvou) {
    this.stage = 'manha';
    this.salvou = salvou;
    this.fight?.dispose(); this.fight = null;
    this.fera?.some();
    this.d.revivePlayers();
    this.limpaMata();
    if (salvou) { this.feito('flo_vivo'); this.companheiro.parado = false; }
    if (!this.stats.webs) this.feito('flo_leve');
    if (!this.stats.grabs) this.feito('flo_aracnofobia');
    this.fala = 0;
    // o fogo derruba a pilha da saída, e a câmera mostra a trilha aberta
    const s1 = TRECHOS.patio[1], a = ponto(s1 + 1.2), fogo = (k) => { this.mata.brasa({ x: a.x, y: 1.6, z: a.z }, 90 * k); for (let i = 0; i < 3; i++) this.w.fx.burst(new THREE.Vector3(a.x + (Math.random() - 0.5) * 7 * Math.cos(a.yaw), 0.3 + Math.random() * 2.6, a.z - (Math.random() - 0.5) * 7 * Math.sin(a.yaw)), { count: 2, color: Math.random() < 0.65 ? 0xff7a20 : 0x2a201c, kind: 'smoke', speed: 0.8, up: 2.2, life: 0.8, size: 0.7, grow: 0.8 }); };
    let caiu = 0;
    this.cena([{ who: 'player', text: 'O fogo abriu a trilha. Vamos sair daqui antes que ele chegue.' }], [{ pos: ponto3(s1 - 7.5, 1.6, 2.5), look: ponto3(s1 + 3, -0.4, 1.3) }], {
      hush: { 0: 2.6 },
      tick: (dt, t) => { this.companheiro?.update(dt); const k = Math.min(1, Math.max(0, (t - 0.8) / 1.3)); if (k > 0 && k < 1 && !caiu) { caiu = 1; this.w.audio.play('creak', { volume: 1, pitch: 0.4 }); } if (k >= 1 && caiu === 1) { caiu = 2; this.w.audio.play('impact', { volume: 1, pitch: 0.45 }); this.poeira(a, 40); } this.mata.desaba(1, k * k); fogo(1 - k * 0.55); this.mata.update(dt, [s1 - 2], 1, s1 - 2, 0); },
      onEnd: () => { this.mata.desaba(1, 1); this.callout('A MATA ESTÁ PEGANDO FOGO', '#ff9a4a'); },
    });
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
      this.avisaCegas(p.pos);
      this.w.audio.at(p.pos, () => this.w.audio.play('rustle', { volume: 1.3, pitch: 1.5 }));
      this.w.fx.burst(new THREE.Vector3(p.pos.x, 0.2, p.pos.z), { count: 14, color: 0xcfd6d8, kind: 'smoke', speed: 1.6, up: 1.2, life: 0.6, size: 0.25 });
    });
    const n = this.presas(p).length;
    if (!n) { q.tick = 0; return; }
    if (n >= C.many && !['stun', 'ko', 'grabbed'].includes(p.state) && !p.isInvulnerable()) { p.cancelAction?.(); p.stun(0.6, 'fear'); }
    if ((q.tick += dt) < 0.5) return;
    q.tick -= 0.5;
    p.takeDamage(Math.max(1, Math.round(p.maxHealth * C.dps * 0.5 * n * this.d.scale.dealt)));
    if (p.health <= 0 && p.state !== 'ko') p.knockOut();
  }

  // quantos metros até a primeira coisa na frente do facho (visto de cima: paredes, coisas do caminho, troncos, casulos, bichos grandes)
  mede(p) {
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), max = 16, A = this.w.arena;
    let best = max;
    const bola = (x, z, r) => { const dx = x - p.pos.x, dz = z - p.pos.z, f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); if (f > 0 && l < r + f * 0.12) best = Math.min(best, Math.max(0.3, f - r)); };
    for (const o of A.colliders) bola(o.x, o.z, o.r);
    for (const o of CASULOS) if (this.mata.casulos.get(o.id)?.M.visible) bola(o.x, o.z, 0.45);
    for (const o of A.obbs) if (!o.off && o.h > 0.7) for (let i = -2; i <= 2; i++) bola(o.x + Math.cos(o.yaw) * o.hx * i * 0.45, o.z - Math.sin(o.yaw) * o.hx * i * 0.45, Math.max(o.hz, o.hx * 0.25));
    for (const z of this.d.copias) if (z.alive && !PEQUENAS.has(z.foe) && z !== p) bola(z.pos.x, z.pos.z, z.radius || 0.6);
    for (const b of A.boxes) if (b.h > 1) for (let f = 0.5; f < best; f += 0.5) { const x = p.pos.x + s * f, z = p.pos.z + c * f; if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) { best = f; break; } }
    return best;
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
      const E = S.userData;
      if ((E.t = (E.t || 0) - dt) <= 0) { E.t = 0.09; const m = this.mede(p); E.alvo = Math.min(F.faixa[1], Math.max(F.faixa[0], (m / F.certo) ** F.exp)); }
      E.k = (E.k ?? E.alvo) + (E.alvo - (E.k ?? E.alvo)) * Math.min(1, dt * 9); // o olho leva um instante para se acostumar
      S.intensity = p.state === 'ko' ? 0 : F.forca * E.k * L.k * (1 + Math.sin(this.t * 2.1) * 0.03);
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
  // no quartinho do bar o som bate na madeira e volta: um eco só dele, na tela de quem está lá
  eco() {
    const q = this.d.eye().p, bar = this.stage === 'patio' && !!this.patio?.aberta && this.patio.naSala(q);
    if (bar === this.ecoBar) return;
    this.ecoBar = bar;
    this.w.audio.setAcoustics?.(ACOUSTICS[bar ? 'floresta_bar' : 'floresta_aranhas']);
  }
  noMato() {
    const p = this.d.eye().p, q = noCaminho(p.pos.x, p.pos.z), w = ponto(Math.max(0, q.s - 3 + localRandom() * 5), (localRandom() < 0.5 ? -1 : 1) * (q.hw + 2.5));
    return { x: w.x, y: 0.6, z: w.z };
  }

  dispose() {
    this.off = true;
    this.unpace();
    this.golpes.clear();
    this.patio?.limpa?.();
    this.w.audio.paredes = null;
    this.mata.dentro = false;
    for (const O of this.bolas) O.M.removeFromParent();
    this.fuga?.dispose(); this.fight?.dispose(); this.fera?.dispose(); this.companheiro?.dispose();
    for (const L of this.spots) { this.w.scene.remove(L, L.target); L.dispose(); }
    for (const O of this.olhos) { this.w.scene.remove(O.m); O.m.material.dispose(); }
    this.eyeGeo.dispose();
    for (const q of this.who.values()) { q.el?.remove(); q.cara?.remove(); q.casulo?.E.close(); }
    document.body.classList.remove('pv-tearing');
    this.tensao.dispose();
  }
}

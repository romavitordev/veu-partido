// A VILA DE DIA — o fim do ATO 1 de Santo Berço (docs/CLAUDE-HANDOFF-SANTO-BERCO.md, Etapa B; docs/SANTO-BERCO-FASE.md
// D4/D11/D14/D29). Vencida a névoa e ouvida a Fazendeira, a tela escurece e o mesmo mapa volta DE DIA (o Campo
// santo_berco_campo: mesma colisão, outra luz — Dungeon.swapToDay). Sem ondas, sem dano, sem cronômetro:
//  - o FERREIRO fica DENTRO da Ferraria (dono, 2026-12-13): "Entrar na Ferraria" na porta leva o grupo para o interior
//    (pve/vilaInteriors.js, um cenário à parte), e lá ele manda achar o MINERADOR;
//  - o Minerador está DENTRO da TAVERNA (D11; dono, 2026-12-13), onde também se pegam as MELHORIAS — os três pratos
//    da D16 no balcão, cada um uma vez, valendo nas Minas (de graça por ora: o custo em favores da D29 segue em aberto).
//    Falando de novo com ele, "Partir para as Minas" leva o grupo à caverna e encerra a fase (o Ato 2 ainda não existe).
//    O modelo do elenco `minerador` (tools/blender/char_minerador.py, pelas artes da graphic novel); o boneco provisório
//    (vilaInteriors.buildMinerPlaceholder) só aparece se o .glb não carregar;
//  - o DOUTOR (models/doutor.glb), na frente do consultório (opcional). Dono, 2026-12-21: cura DE GRAÇA quando alguém
//    está com pouca vida (DOUTOR.low; D29: aqui não se paga), mas o item do cânone — o CRISTAL VERDE, que ele cuida na
//    wiki — só depois de um favor: achar ERVAS de folha azul pelo vilarejo — 4 / 6 / 8 conforme a dificuldade, e nas
//    difíceis atrás das casas e mais longe (DOUTOR.byDiff, herbSpots; PROPOSTA: as ervas não são do cânone).
//  - o TAVERNEIRO sem a Jennifer (dono, 2026-12-21): de luto, não vende — só a fala, sem cardápio, e o balcão vazio.
//    Nas Minas o cristal remenda uma vez quem cair abaixo de 30% de vida (pve/minas.js);
//  - o FERREIRO, sem o Ajudante (cânone, ep. 9: o Porteiro o matou na noite em que a Noite caiu). Dono, 2026-12-21: a
//    tarefa vem de uma CONVERSA (a 2ª: ele pede ajuda para consertar as armas) e é feita NA FORJA (o ponto 'forja', diante
//    do braseiro), com uma contagem antes do 1º botão: a tela da forja (pveHud.openForge, pve/forja.js); deu certo, as armas saem
//    afiadas (+10% de dano físico nas Minas, minas.js applyForge). O dono pediu o "ajudante do ferreiro", mas no cânone
//    ele já morreu nesta parte: quem pede é o próprio Ferreiro;
//  - o TAVERNEIRO atrás do balcão (dono, 2026-12-21): falar com ele abre a tela da Taverna (pveHud.openTavern), com a
//    fala dele explicando cada prato e a escolha de quais levar. Boneco provisório até o modelo pelo Blender MCP;
//  - a Fazendeira e a Jennifer seguem na Fazenda (pve/fazenda.js), com uma fala de dia.
// As posições vêm das fachadas reais (pve/santoBercoVillage.js, conferidas contra as superfícies do mapa).
// PROPOSTA: as falas (pve/scenes.js, textos em src/i18n/locales) e a cura uma vez por visita.
import * as THREE from 'three';
import { buildModel, isModelLoaded } from '../models/index.js';
import { disposeClonedRig } from '../models/glbRig.js';
import { Animator } from '../anim/Animator.js';
import { yawTo } from '../core/util.js';
import { tPhrase } from '../i18n/index.js';
import { resolveBody } from '../combat/positioning.js';
import { INTERIORS, buildMinerPlaceholder } from './vilaInteriors.js';
import { SANTO_BERCO_CAMPO_SURFACES } from '../arena/santoBercoCampo.js';
import { resolveSantoBercoVillagePoints, createSantoBercoVillageProgress, recordSantoBercoVillageTalk } from './santoBercoVillage.js';

export const VILA = {
  dayArena: 'santo_berco_campo',
  // onde o grupo volta a andar: o mesmo pasto da defesa (a leste; a estrada leva à Taverna e à Ferraria)
  start: { x: 42, z: -12.5, yaw: 0 },
  reach: 2.6, // distância para FALAR
};

// AS MELHORIAS DA TAVERNA (D16): cada prato contra um perigo das Minas, uma vez cada, até o fim delas.
// `line` = como o Taverneiro apresenta o prato na tela da Taverna. CÂNONE (wiki, ep. 9 e 11): o Taverneiro serve as
// bebidas (Joui: "a melhor coisa que já bebeu"), a manteiga na manteiga é o prato preferido do Ajudante (morto no ep. 10)
// e o sanduíche no sanduíche é a especialidade da casa, um dentro do outro; em Santo Berço se paga em favores (D29).
// "Água na água" não aparece na wiki: é o cardápio aprovado da D15/D16, aqui como a bebida da casa. As falas são PROPOSTA
const tv = (text) => tPhrase('sb3.', text);
export const TAVERNA_FOOD = {
  butter: { icon: '🧈', name: 'Manteiga na manteiga', effect: 'ESQUIVA MAIS LONGA E RECARGA MAIS RÁPIDA NAS MINAS', line: 'Manteiga na manteiga, o prato preferido do Ajudante… que descanse. Deixa as pernas leves: lá embaixo vocês vão se esquivar mais longe e mais vezes.' },
  water: { icon: '💧', name: 'Água na água', effect: 'OS CRISTAIS VERMELHOS FEREM BEM MENOS', line: 'Água na água, a bebida da casa. Quem prova diz que é a melhor coisa que já bebeu, e o corpo aguenta bem melhor a queimadura dos cristais vermelhos.' },
  sandwich: { icon: '🥪', name: 'Sanduíche no sanduíche', effect: 'O SUCC SUGA POR MENOS TEMPO', line: 'Sanduíche no sanduíche, a especialidade da casa: um sanduíche dentro do outro. De barriga cheia, quem leva um Succ na cara se solta bem mais rápido.' },
};
const TAVERN = {
  intro: 'Sentem, sentem! Aqui em Santo Berço ninguém passa fome. Moeda eu não aceito: a gente se paga em favores. O que vão querer?',
  closed: 'Hoje a Taverna está de luto pela Jennifer. Ninguém aqui tem ânimo para acender o fogão. Desculpem.', // como no ep. 11, de luto pelo Ajudante
  took: 'Bom proveito. Isso sustenta vocês até saírem das Minas.',
  all: 'Pronto, estão bem servidos. Agora cuidem para voltar inteiros.',
  bye: 'Até mais',
};
// o CRISTAL VERDE DO DOUTOR (dono, 2026-12-21: o Doutor "poderia dar algum item"; cânone: ele cura com os cristais verdes
// que leva na bolsa): vale uma vez nas Minas (pve/minas.js)
export const CURATIVO = { below: 0.3, heal: 0.45 };
// O DOUTOR: cura de graça abaixo desta fração da vida; quantas ervas o favor pede por dificuldade (onde: herbSpots)
export const DOUTOR = { low: 0.6, reach: 1.5, byDiff: { easy: 4, normal: 4, hard: 6, superhard: 8, annihilation: 8 } };
export const herbCount = (difficulty) => DOUTOR.byDiff[difficulty] || 4;

// ONDE AS ERVAS NASCEM: ao lado das casas da vila (fácil/normal) ou ATRÁS delas e longe do centro (difícil para cima)
export function herbSpots(surfaces, difficulty, n = herbCount(difficulty)) {
  const hardSpots = n > 4;
  const houses = surfaces.filter((b) => /_corpo$/.test(b.name) && !/celeiro/.test(b.name) && Math.hypot(b.cx, b.cz) > 14);
  const spots = houses.map((b) => {
    const r = b.rot || 0;
    const fx = Math.sin(r); const fz = Math.cos(r); // a frente (a porta)
    const side = (b.hw || 1) + 1.1;
    const back = (b.hd || 1) + 1.2;
    return hardSpots
      ? { x: b.cx - fx * back + fz * 0.6, z: b.cz - fz * back - fx * 0.6, far: Math.hypot(b.cx, b.cz) } // atrás da casa
      : { x: b.cx + fz * side, z: b.cz - fx * side, far: -Math.hypot(b.cx, b.cz) }; // ao lado, perto do centro
  });
  spots.sort((a, b) => b.far - a.far);
  // espalhadas: pula as que ficam a menos de 9 m de uma já escolhida
  const out = [];
  for (const q of spots) { if (out.length >= n) break; if (out.every((o) => Math.hypot(o.x - q.x, o.z - q.z) > 9)) out.push(q); }
  for (const q of spots) { if (out.length >= n) break; if (!out.includes(q)) out.push(q); }
  return out.slice(0, n);
}

// a FORJA (pt-BR; as traduções em sb3.* das locales). PROPOSTA
const FORGE_TEXT = {
  intro: 'Mantenham o fogo vivo comigo: apertem o que eu pedir, na hora certa. Preparem-se…',
  win: 'Isso! Ferro no ponto. Deixem as armas aqui… pronto, afiadas. Nas Minas elas vão cortar melhor.',
  lose: 'O fogo apagou. Respirem e tentem de novo quando quiserem.',
};

const TEXT = {
  ferreiro: 'Fale com o Ferreiro na Ferraria',
  minerador: 'Encontre o Minerador na Taverna',
  partir: 'Parta para as Minas com o Minerador',
};

export function markSprite() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d');
  g.font = 'bold 110px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 10;
  g.strokeStyle = '#120e08';
  g.strokeText('!', 32, 66);
  g.fillStyle = '#ffffff';
  g.fillText('!', 32, 66);
  const mat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true });
  const s = new THREE.Sprite(mat);
  s.scale.set(0.42, 0.84, 1);
  s.renderOrder = 10;
  s.visible = false;
  return s;
}

// O CÍRCULO DE LUZ no chão na frente das portas (dono, 2026-12-13: "o indicador de interação com a porta pode ser
// melhorado com uma luz circular no chão em frente a porta"): um disco de borda acesa que pulsa devagar. Blending
// normal (memória: brilho aditivo estoura no chão claro de dia); dourado quando é o caminho da história
let glowTex = null;
export function doorGlow() {
  if (!glowTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 8, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,255,255,0.6)');
    grd.addColorStop(0.6, 'rgba(255,255,255,0.7)');
    grd.addColorStop(0.78, 'rgba(255,255,255,1)');
    grd.addColorStop(0.9, 'rgba(255,255,255,0.7)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    glowTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(1.65, 64),
    new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false }),
  );
  m.renderOrder = 2;
  m.visible = false;
  return m;
}

export class VilaAct {
  constructor(d) {
    this.d = d;
    this.w = d.world;
    this.t = 0;
    this.progress = createSantoBercoVillageProgress();
    this.healed = false;
    this.group = new THREE.Group();
    this.w.scene.add(this.group);
    const P = resolveSantoBercoVillagePoints().points;
    const at = (p) => new THREE.Vector3(p.x, this.groundAt(p.x, p.z), p.z);
    this.place = 'vila'; // 'vila' | 'ferraria' (o interior; Dungeon.enterPlace troca o cenário)
    const flat = (p) => new THREE.Vector3(p.x, 0, p.z);
    const FE = INTERIORS.ferraria;
    const TV = INTERIORS.taverna;
    // a comida já pega nesta tentativa (volta no "continuar": Dungeon.run.santoBercoFood)
    this.food = new Set((d.run && d.run.santoBercoFood) || []);
    // o favor do Doutor e a forja (voltam no "continuar")
    this.ervas = (d.run && d.run.santoBercoErvas) || 0;
    this.ervasDone = !!(d.run && d.run.santoBercoErvasDone);
    this.ervasOn = this.ervas > 0 || this.ervasDone;
    this.forja = !!(d.run && d.run.santoBercoForja);
    this.forgeAsked = this.forja || !!(d.run && d.run.santoBercoForjaPedida); // a 2ª conversa com o Ferreiro (o pedido)
    this.closed = d.run?.santoBercoJenniferAlive === false; // a Taverna de luto pela Jennifer
    this.herbN = herbCount(d.run?.difficulty);
    this.people = [
      { id: 'ferraria_porta', place: 'vila', name: 'a Ferraria', pos: at(P.ferraria), passage: 'enter', to: 'ferraria' },
      { id: 'ferreiro', place: 'ferraria', name: 'o Ferreiro', pos: flat(FE.spots.ferreiro), model: 'ferreiro', face: FE.door },
      { id: 'ferraria_saida', place: 'ferraria', name: 'a porta', pos: flat(FE.door), passage: 'exit' },
      { id: 'forja', place: 'ferraria', name: 'a forja', pos: flat(FE.spots.forja), station: true }, // a tarefa (só depois do pedido)
      { id: 'taverna_porta', place: 'vila', name: 'a Taverna', pos: at(P.taverna), passage: 'enter', to: 'taverna' },
      { id: 'minerador', place: 'taverna', name: 'o Minerador', pos: flat(TV.spots.minerador), model: 'minerador', placeholder: 'minerador', face: TV.door },
      { id: 'taverna_saida', place: 'taverna', name: 'a porta', pos: flat(TV.door), passage: 'exit' },
      // o Taverneiro atrás do balcão (de frente para a porta); o balcão fica entre ele e o jogador: alcance maior
      { id: 'taverneiro', place: 'taverna', name: 'o Taverneiro', pos: flat(TV.spots.taverneiro), model: 'taverneiro', placeholder: 'taverneiro', face: TV.door, reach: 3.1 },
      { id: 'doutor', place: 'vila', name: 'o Doutor', pos: at(P.doutor), model: 'doutor', face: { x: P.doutor.x - Math.sin(P.doutor.yaw), z: P.doutor.z - Math.cos(P.doutor.yaw) } /* de costas para a casa */, placeholder: 'doutor' },
    ];
    for (const n of this.people) {
      n.isTalker = true;
      n.host = this;
      n.mark = markSprite();
      this.group.add(n.mark);
      if (n.passage || n.station) { n.glow = doorGlow(); this.group.add(n.glow); this.layGlow(n); }
      if (n.model) this.buildNpc(n);
      if (n.placeholder && !n.rig) this.buildPlaceholder(n); // o boneco provisório só se o modelo não carregou
    }
    this.buildHerbs();
    this.setPlace('vila');
  }

  // AS ERVAS DO DOUTOR: tufos de folha azul (a vegetação colorida de Santo Berço, cânone) ao lado das casas, longe da porta
  buildHerbs() {
    this.herbs = [];
    if (this.ervasDone) return;
    const leaf = new THREE.MeshStandardMaterial({ color: 0x4ab8f0, emissive: 0x1a6a9a, roughness: 0.6 });
    const stem = new THREE.MeshStandardMaterial({ color: 0x2c5a3a, roughness: 0.9 });
    const glowM = new THREE.MeshBasicMaterial({ color: 0x8fe0ff, transparent: true, opacity: 0.5, depthWrite: false }); // sem aditivo (chão claro)
    for (const q of herbSpots(SANTO_BERCO_CAMPO_SURFACES, this.d.run?.difficulty, this.herbN)) {
      const pos = new THREE.Vector3(q.x, 0, q.z);
      if (this.w.arena) resolveBody(this.w.arena, pos, 0.6);
      pos.y = this.groundAt(pos.x, pos.z);
      const g = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const l = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.5, 5), leaf);
        l.position.set(Math.cos(a) * 0.12, 0.22, Math.sin(a) * 0.12);
        l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
        l.castShadow = true;
        g.add(l);
      }
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.3, 5), stem);
      st.position.y = 0.15;
      g.add(st);
      const halo = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), glowM);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.04;
      g.add(halo);
      g.position.copy(pos);
      g.scale.setScalar(1.7); // lê de longe, acima da grama azul do mapa
      g.userData.halo = halo;
      this.group.add(g);
      this.herbs.push({ g, pos, taken: false });
    }
    for (let i = 0; i < Math.min(this.ervas, this.herbs.length); i++) { this.herbs[i].taken = true; this.herbs[i].g.visible = false; }
  }

  updateHerbs() {
    const on = this.ervasOn && !this.ervasDone && this.place === 'vila';
    for (const h of this.herbs) {
      h.g.visible = on && !h.taken;
      if (!h.g.visible) continue;
      h.g.rotation.y = this.t * 0.6;
      h.g.userData.halo.material.opacity = 0.4 + 0.2 * Math.sin(this.t * 3 + h.pos.x);
      if (!this.d.players.some((p) => p.state !== 'ko' && Math.hypot(p.pos.x - h.pos.x, p.pos.z - h.pos.z) < DOUTOR.reach)) continue;
      h.taken = true;
      h.g.visible = false;
      this.ervas++;
      const run = this.d.run;
      if (run) { run.santoBercoErvas = this.ervas; if (this.d.onCheckpoint) this.d.onCheckpoint(); }
      if (this.d.audio) this.d.audio.play('pickup');
      this.d.hud.callout(`${tv('ERVA DE FOLHA AZUL')} ${this.ervas}/${this.herbN}`, '#8fe0ff');
      this.herbTask();
    }
  }

  herbTask() {
    const T = this.tasks;
    if (!T || !this.ervasOn) return;
    const find = tv('Ache as ervas de folha azul para o Doutor');
    const text = this.ervasDone ? find : this.ervas >= this.herbN ? tv('Leve as ervas ao Doutor') : `${find} (${this.ervas}/${this.herbN})`;
    const q = T.tasks.find((x) => x.id === 'sb_vila_ervas');
    if (q) q.text = text;
    else T.add({ id: 'sb_vila_ervas', text, kind: 'optional' });
    if (this.ervasDone) T.complete('sb_vila_ervas');
    if (T.render) T.render();
  }

  // quem está com pouca vida (o Doutor cura de graça)
  hurt() { return this.d.players.some((p) => p.state !== 'ko' && p.health < p.maxHealth * DOUTOR.low); }

  // o "!" em cima do Doutor: primeira visita, ervas prontas para entregar, ou alguém ferido
  doctorWants() { return !this.progress.talked.includes('doutor') || (this.ervas >= this.herbN && !this.ervasDone) || this.hurt(); }

  // A FORJA: a tela do fole e do martelo (pveHud.openForge). O mundo para enquanto ela está aberta
  openForge() {
    const d = this.d;
    if (!d.pveHud || d.choosing || this.forja) return;
    d.choosing = true;
    this.hideMarks(); // a placa "Trabalhar na forja" e o "!" não ficam atrás da tela
    for (const v of d.views || []) v.prompt?.hide();
    d.pveHud.openForge({
      title: tv('A FERRARIA'),
      speaker: tv('O Ferreiro'),
      portrait: d.portraits?.ferreiro || '',
      intro: tv(FORGE_TEXT.intro),
      win: tv(FORGE_TEXT.win),
      lose: tv(FORGE_TEXT.lose),
      source: d.player.input?.source === 'gamepad' ? 'gamepad' : d.player.input?.source === 'touch' ? 'touch' : 'keyboard',
      onDone: (res) => {
        d.choosing = false;
        if (res !== 'win') return;
        this.forja = true;
        if (d.run) { d.run.santoBercoForja = true; if (d.onCheckpoint) d.onCheckpoint(); }
        d.hud.callout(tv('ARMAS AFIADAS: +10% DE DANO FÍSICO NAS MINAS'), '#ffb46a');
        if (this.tasks) this.tasks.complete('sb_vila_forja');
      },
    });
  }

  // o disco deitado no chão, inclinado com o terreno (na frente da Ferraria o chão sobe para a porta: reto, ele afundava)
  layGlow(n) {
    const { x, z } = n.pos;
    const flat = n.place !== 'vila';
    const g = (dx, dz) => (flat ? 0 : this.groundAt(x + dx, z + dz));
    const d = 0.8;
    const nrm = new THREE.Vector3(-(g(d, 0) - g(-d, 0)) / (2 * d), 1, -(g(0, d) - g(0, -d)) / (2 * d)).normalize();
    n.glow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm);
    n.glowY = g(0, 0) + (flat ? 0.04 : 0.1); // inclinado junto com o chão: basta um dedo acima do centro
  }

  groundAt(x, z) {
    const T = this.w.arena && this.w.arena.terrain;
    return T ? Math.max(0, T.heightAt(x, z)) : 0;
  }

  // o Ferreiro na bigorna, de frente para a porta da Ferraria (o modelo do elenco, sem luta)
  buildNpc(n) {
    if (!isModelLoaded(n.model)) return;
    try {
      const rig = buildModel(n.model);
      rig.root.position.copy(n.pos);
      rig.root.rotation.y = yawTo(n.pos, n.face);
      n.rig = rig;
      n.anim = new Animator(rig);
      n.anim.play('idle', { blend: 0 });
      this.group.add(rig.root);
    } catch (e) {
      console.warn('Vila: o modelo', n.model, e);
    }
  }

  // o Minerador provisório: sentado à mesa, olhando a porta (a placa fica acima da cabeça sentada)
  buildPlaceholder(n) {
    if (n.placeholder === 'taverneiro') { // só se models/taverneiro.glb não carregar (tools/blender/char_taverneiro.py). CÂNONE (wiki, O Taverneiro): um Luzidio
      // careca e corpulento, bigode castanho, pele cinza, olhos todos pretos, orelhas pontudas, uma listra preta saindo
      // de cada olho e um oval no alto da cabeça; camisa avermelhada, sobretudo marrom, avental, calça preta, sapato marrom
      const m = new THREE.Group();
      const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
      const add = (geo, c, x, y, z) => { const o = new THREE.Mesh(geo, mat(c)); o.position.set(x, y, z); o.castShadow = true; m.add(o); return o; };
      const GRAY = 0x5f646c; // escuro de propósito: a luz quente da Taverna puxava o cinza para o bege
      add(new THREE.BoxGeometry(0.7, 0.8, 0.44), 0x5a3a22, 0, 1.28, -0.01); // o sobretudo marrom (barrigudo)
      add(new THREE.BoxGeometry(0.4, 0.62, 0.05), 0x9a3a2e, 0, 1.36, 0.215); // a camisa avermelhada na abertura
      add(new THREE.BoxGeometry(0.5, 0.85, 0.05), 0xd9cdb2, 0, 1.02, 0.235); // o avental (manchado de cerveja)
      add(new THREE.BoxGeometry(0.3, 0.22, 0.01), 0xb08a4a, 0.06, 0.9, 0.262);
      for (const side of [-1, 1]) {
        add(new THREE.BoxGeometry(0.17, 0.64, 0.17), 0x5a3a22, side * 0.44, 1.3, 0.02);
        add(new THREE.BoxGeometry(0.13, 0.12, 0.13), GRAY, side * 0.44, 0.93, 0.03); // mão
        add(new THREE.BoxGeometry(0.24, 0.84, 0.26), 0x1c1a1a, side * 0.15, 0.46, 0); // calça preta
        add(new THREE.BoxGeometry(0.26, 0.1, 0.32), 0x5a3a22, side * 0.15, 0.05, 0.04); // sapato marrom
        add(new THREE.ConeGeometry(0.06, 0.16, 4), GRAY, side * 0.25, 1.98, 0.0).rotation.z = -side * 1.1; // orelha pontuda
        add(new THREE.SphereGeometry(0.035, 8, 6), 0x050505, side * 0.085, 1.95, 0.215); // olho todo preto
        add(new THREE.BoxGeometry(0.025, 0.14, 0.01), 0x101010, side * 0.085, 1.85, 0.228); // a listra que desce do olho
      }
      add(new THREE.SphereGeometry(0.24, 14, 12), GRAY, 0, 1.94, 0.02); // cabeça careca, pele cinza
      add(new THREE.TorusGeometry(0.07, 0.014, 6, 16), 0x101010, 0, 2.16, 0.05).rotation.x = -1.2; // o oval no alto da cabeça
      add(new THREE.BoxGeometry(0.17, 0.045, 0.05), 0x5a3a20, 0, 1.885, 0.245); // bigode castanho
      m.position.copy(n.pos); m.rotation.y = yawTo(n.pos, n.face);
      n.rig = { root: m }; n.markY = 2.55; this.group.add(m); return;
    }
    if (n.placeholder === 'doutor') {
      const m = new THREE.Group();
      const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
      const coat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.05, 0.34), mat(0xe8e9e5)); coat.position.y = 1.05; m.add(coat);
      const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.06), mat(0x5a7b9b)); shirt.position.set(0, 1.05, 0.2); m.add(shirt);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), mat(0xb98768)); head.position.y = 1.78; m.add(head);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.255, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.45), mat(0x403a35)); hair.position.y = 1.84; m.add(hair);
      for (const side of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.25), mat(0x353c48)); leg.position.set(side * 0.16, 0.36, 0); m.add(leg); }
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.14), mat(0x7b6044)); bag.position.set(0.42, 0.8, -0.02); m.add(bag);
      m.position.copy(n.pos); m.rotation.y = yawTo(n.pos, n.face || { x: n.pos.x, z: n.pos.z + 1 });
      n.rig = { root: m }; n.markY = 2.35; this.group.add(m); return;
    }
    const m = buildMinerPlaceholder();
    m.position.copy(n.pos);
    m.rotation.y = yawTo(n.pos, n.face);
    n.rig = { root: m };
    n.markY = 2.3;
    this.group.add(m);
  }

  setupTasks(T) {
    this.tasks = T;
    if (T) {
      if (this.ervasOn) this.herbTask();
      if (this.progress.talked.includes('ferreiro') && !this.forja) this.forgeTask();
      T.setMain('sb_vila_ferreiro', TEXT.ferreiro);
      T.add({ id: 'sb_vila_doutor', text: 'Passe na casa do Doutor', kind: 'optional' });
      if (!this.closed) T.add({ id: 'sb_vila_comida', text: tv('Peça os pratos ao Taverneiro (valem nas Minas)'), kind: 'optional' });
      if (this.food.size === Object.keys(TAVERNA_FOOD).length) T.complete('sb_vila_comida');
    }
  }

  // a tarefa da forja na lista: primeiro "fale de novo com ele", depois do pedido "conserte as armas na forja"
  forgeTask() {
    const T = this.tasks;
    if (!T || this.forja) return;
    const text = this.forgeAsked ? tv('Conserte as armas na forja do Ferreiro (armas afiadas)') : tv('Fale de novo com o Ferreiro: ele precisa de ajuda');
    const q = T.tasks.find((x) => x.id === 'sb_vila_forja');
    if (q) { q.text = text; if (T.render) T.render('sb_vila_forja'); } else T.add({ id: 'sb_vila_forja', text, kind: 'optional' });
  }

  // quem dá para chamar agora (o Minerador só depois do Ferreiro: é ele quem manda procurar)
  available(n) {
    if (n.place !== this.place) return false;
    if (n.id === 'forja') return this.forgeAsked && !this.forja;
    if (n.id === 'minerador') return this.progress.talked.includes('ferreiro');
    return true;
  }

  talkers() { return this.people.filter((n) => this.available(n)); }

  // o verbo da placa de interagir
  verb(n) {
    if (n.passage === 'enter') return `Entrar n${n.name.slice(0, 1)} ${n.name.slice(2)}`;
    if (n.passage === 'exit') return this.place === 'taverna' ? 'Sair da Taverna' : 'Sair da Ferraria';
    if (n.id === 'taverneiro') return 'Falar com o Taverneiro';
    if (n.id === 'forja') return tv('Trabalhar na forja');
    if (n.id === 'minerador' && this.progress.talked.includes('minerador')) return 'Partir para as Minas';
    return `Falar com ${n.name}`;
  }

  // a ação no lugar da conversa (null = abre a cena): as passagens (porta da Ferraria, saída, caverna)
  action(n) {
    if (n.passage === 'enter') return () => this.d.enterPlace(n.to);
    if (n.passage === 'exit') return () => this.d.leavePlace();
    if (n.id === 'taverneiro' && !this.closed) return () => this.openTavern();
    if (n.id === 'forja') return () => this.openForge();
    if (n.id === 'minerador' && this.progress.talked.includes('minerador')) return () => this.depart();
    return null;
  }

  // A TELA DA TAVERNA: o Taverneiro fala e serve. O mundo para enquanto ela está aberta (Dungeon.choosing)
  openTavern() {
    const d = this.d;
    if (!d.pveHud || d.choosing) return;
    const closed = d.run?.santoBercoJenniferAlive === false;
    const all = () => this.food.size === Object.keys(TAVERNA_FOOD).length;
    this.tavernSeen = true;
    d.choosing = true;
    d.pveHud.openTavern({
      title: tv('A TAVERNA'),
      speaker: tv('O Taverneiro'),
      menu: tv('CARDÁPIO'),
      portrait: d.portraits?.taverneiro || '',
      intro: tv(all() ? TAVERN.all : TAVERN.intro),
      closed: closed ? tv(TAVERN.closed) : '',
      bye: tv(TAVERN.bye),
      items: Object.entries(TAVERNA_FOOD).map(([id, F]) => ({ id, icon: F.icon, name: tv(F.name), effect: tv(F.effect), line: tv(F.line), taken: this.food.has(id), blocked: closed })),
      onTake: (id) => (this.takeFood(id) ? tv(all() ? TAVERN.all : TAVERN.took) : null),
      onDone: () => { d.choosing = false; },
      noClick: !!d.net,
    });
  }

  // PEGAR UM PRATO (D16): some do balcão, guarda na tentativa e avisa o efeito (vale nas Minas). O preço em favores
  // (D29) ainda não tem regra: por ora sai de graça. Devolve se serviu
  takeFood(k) {
    if (!TAVERNA_FOOD[k] || this.food.has(k) || this.d.run?.santoBercoJenniferAlive === false) return false;
    this.food.add(k);
    const run = this.d.run;
    if (run) { run.santoBercoFood = [...this.food]; if (this.d.onCheckpoint) this.d.onCheckpoint(); }
    const A = this.w.arena;
    if (A && A.takeDish) A.takeDish(k);
    if (this.d.audio) this.d.audio.play('pickup');
    if (this.food.size === Object.keys(TAVERNA_FOOD).length && this.tasks) this.tasks.complete('sb_vila_comida');
    return true;
  }

  talkScene(n) {
    const first = !this.progress.talked.includes(n.id);
    if (n.id === 'ferreiro') {
      if (first) return 'santo_berco_vila_ferreiro';
      if (this.forja) return 'santo_berco_vila_ferreiro_de_novo';
      return this.forgeAsked ? 'santo_berco_vila_ferreiro_lembra' : 'santo_berco_vila_ferreiro_pede';
    }
    if (n.id === 'taverneiro') return 'santo_berco_vila_taverneiro_luto'; // só chega aqui de luto (action abre a tela)
    if (n.id === 'doutor') {
      if (first) return 'santo_berco_vila_doutor';
      if (this.ervas >= this.herbN && !this.ervasDone) return 'santo_berco_vila_doutor_ervas';
      if (this.hurt()) return 'santo_berco_vila_doutor_cura';
      return this.ervasDone ? 'santo_berco_vila_doutor_de_novo' : 'santo_berco_vila_doutor_lembra';
    }
    return 'santo_berco_vila_minerador';
  }

  // o plano da conversa: por cima do ombro de quem fala com o NPC (as portas não têm rosto: a câmera olha a porta).
  // A Ferraria fica num vão de ~2 m com o celeiro vermelho: a câmera gira em volta do jogador até achar um ponto
  // livre (arena.blocksPoint), em vez de entrar na parede
  talkShot(p, n) {
    const px = p ? p.pos.x : n.pos.x;
    const pz = p ? p.pos.z : n.pos.z + 2;
    const base = Math.atan2(px - n.pos.x, pz - n.pos.z); // de costas para o NPC
    const A = this.w.arena;
    const probe = new THREE.Vector3();
    let pos = null;
    for (const da of [0.36, -0.36, 0.8, -0.8, 1.3, -1.3, 1.8, -1.8]) {
      for (const dist of [2.6, 1.9]) {
        const a = base + da;
        const x = px + Math.sin(a) * dist;
        const z = pz + Math.cos(a) * dist;
        probe.set(x, this.groundAt(x, z) + 1.9, z); // na altura da câmera (abaixo do chão o terreno "bloqueia")
        if (A && A.blocksPoint && A.blocksPoint(probe, 0.45)) continue;
        pos = probe.clone();
        break;
      }
      if (pos) break;
    }
    if (!pos) pos = new THREE.Vector3(px, this.groundAt(px, pz) + 3.2, pz); // sem espaço: de cima
    const look = new THREE.Vector3(n.pos.x, n.pos.y + 1.45, n.pos.z);
    return { pos, look, fov: 46 };
  }

  onTalked(id, n) {
    if (!n) return;
    if (!this.progress.talked.includes(n.id)) this.progress = recordSantoBercoVillageTalk(this.progress, n.id);
    if (n.id === 'ferreiro') {
      if (id === 'santo_berco_vila_ferreiro' && this.tasks) {
        this.tasks.complete('sb_vila_ferreiro');
        this.tasks.setMain('sb_vila_minerador', TEXT.minerador);
      }
      if (id === 'santo_berco_vila_ferreiro_pede') {
        this.forgeAsked = true;
        if (this.d.run) { this.d.run.santoBercoForjaPedida = true; if (this.d.onCheckpoint) this.d.onCheckpoint(); }
      }
      this.forgeTask();
    }
    if (n.id === 'taverneiro') this.tavernSeen = true;
    if (n.id === 'minerador' && this.tasks) {
      this.tasks.complete('sb_vila_minerador');
      this.tasks.setMain('sb_vila_partir', TEXT.partir);
    }
    if (n.id === 'doutor') {
      // de graça, só se alguém está ferido
      if (this.hurt()) {
        this.d.healAll && this.d.healAll();
        this.d.hud.callout(tv('O DOUTOR CUIDOU DOS FERIMENTOS'), '#7dffb0');
      }
      if (this.ervas >= this.herbN && !this.ervasDone) {
        // o favor feito: o CRISTAL VERDE para as Minas (uma vez por tentativa)
        this.ervasDone = true;
        if (this.d.run) { this.d.run.santoBercoErvasDone = true; this.d.run.santoBercoCurativo = true; if (this.d.onCheckpoint) this.d.onCheckpoint(); }
        this.d.hud.callout(tv('O DOUTOR DEU UM CRISTAL VERDE'), '#7dffb0');
      } else if (!this.ervasOn) this.ervasOn = true; // ele pede as ervas na primeira conversa
      this.herbTask();
      if (this.tasks) this.tasks.complete('sb_vila_doutor');
    }
    this.d.waveObjective();
  }

  objectiveText() {
    if (!this.progress.talked.includes('ferreiro')) return TEXT.ferreiro;
    if (!this.progress.talked.includes('minerador')) return TEXT.minerador;
    return TEXT.partir;
  }

  // para onde a seta amarela aponta: quem a história quer agora
  target() {
    const t = this.progress.talked;
    let id;
    if (this.place === 'ferraria') id = t.includes('ferreiro') ? 'ferraria_saida' : 'ferreiro';
    else if (this.place === 'taverna') id = t.includes('ferreiro') ? 'minerador' : 'taverna_saida';
    else id = !t.includes('ferreiro') ? 'ferraria_porta' : 'taverna_porta';
    const n = this.people.find((q) => q.id === id);
    return n ? n.pos : null;
  }

  // o grupo entrou ou saiu de um interior (Dungeon.enterPlace/leavePlace)
  setPlace(place) {
    this.place = place;
    // o AVISO da Taverna (dono, 2026-12-13: "deixe um aviso que a pessoa pode comprar as coisas da taverna")
    if (place === 'taverna' && !this.closed && this.food.size < Object.keys(TAVERNA_FOOD).length && this.d.pveHud) {
      this.d.pveHud.hint(tv('Fale com o Taverneiro no balcão: ele serve pratos que ajudam contra os perigos das Minas'));
      this.d.hintT = 7;
    }
    for (const n of this.people) if (n.rig) n.rig.root.visible = n.place === place;
    // de luto, o balcão fica sem os pratos
    if (place === 'taverna' && this.closed && this.w.arena?.takeDish) for (const k of Object.keys(TAVERNA_FOOD)) this.w.arena.takeDish(k);
  }

  depart() {
    if (this.departing) return;
    this.departing = true;
    this.progress = { ...this.progress, departed: true };
    if (this.tasks) this.tasks.complete('sb_vila_partir');
    this.d.leaveVila();
  }

  update(dt) {
    this.t += dt;
    this.updateHerbs();
    const talking = !!this.d.dialogue;
    const main = this.target();
    for (const n of this.people) {
      if (n.anim) n.anim.update(dt);
      // (a placa de luz no chão das portas fica em update)
  // as passagens só ganham "!" quando são o caminho da história (portas comuns não poluem a vila)
      const show = !talking && !this.departing && this.available(n) && (n.id !== 'doutor' || this.doctorWants()) && (n.id !== 'ferreiro' || !this.progress.talked.includes('ferreiro') || !this.forgeAsked) && (n.id !== 'taverneiro' || !this.tavernSeen) && (!n.passage || n.pos === main);
      n.mark.visible = show;
      if (n.glow) {
        const on = !this.departing && this.available(n);
        n.glow.visible = on;
        if (on) {
          const k = 0.5 + 0.5 * Math.sin(this.t * 2.6 + n.pos.x);
          n.glow.position.set(n.pos.x, n.glowY, n.pos.z);
          n.glow.material.color.setHex(n.pos === main ? 0xffb21e : 0xffe9a8);
          n.glow.material.opacity = 0.75 + 0.25 * k;
          n.glow.scale.setScalar(0.94 + 0.08 * k);
        }
      }
      if (show) {
        n.mark.material.color.setHex(n.pos === main ? 0xffd84a : 0xffffff);
        n.mark.position.set(n.pos.x, n.pos.y + (n.markY || (n.passage ? 2.9 : 2.75)) + Math.sin(this.t * 3 + n.pos.x) * 0.08, n.pos.z);
      }
    }
  }

  hideMarks() { for (const n of this.people) n.mark.visible = false; }

  dispose() {
    for (const n of this.people) {
      if (n.rig && !n.placeholder) { try { disposeClonedRig(n.rig.root); } catch { /* já liberado */ } }
      n.mark.material.map.dispose();
      n.mark.material.dispose();
      if (n.glow) { n.glow.geometry.dispose(); n.glow.material.dispose(); }
    }
    for (const h of this.herbs || []) h.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.w.scene.remove(this.group);
  }
}

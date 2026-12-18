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
//  - o DOUTOR (models/doutor.glb), na frente do consultório (opcional): cura todo mundo de graça uma vez (D29: aqui não se paga);
//  - a Fazendeira e a Jennifer seguem na Fazenda (pve/fazenda.js), com uma fala de dia.
// As posições vêm das fachadas reais (pve/santoBercoVillage.js, conferidas contra as superfícies do mapa).
// PROPOSTA: as falas (pve/scenes.js, textos em src/i18n/locales) e a cura uma vez por visita.
import * as THREE from 'three';
import { buildModel, isModelLoaded } from '../models/index.js';
import { disposeClonedRig } from '../models/glbRig.js';
import { Animator } from '../anim/Animator.js';
import { yawTo } from '../core/util.js';
import { INTERIORS, buildMinerPlaceholder } from './vilaInteriors.js';
import { resolveSantoBercoVillagePoints, createSantoBercoVillageProgress, recordSantoBercoVillageTalk } from './santoBercoVillage.js';

export const VILA = {
  dayArena: 'santo_berco_campo',
  // onde o grupo volta a andar: o mesmo pasto da defesa (a leste; a estrada leva à Taverna e à Ferraria)
  start: { x: 42, z: -12.5, yaw: 0 },
  reach: 2.6, // distância para FALAR
};

// AS MELHORIAS DA TAVERNA (D16): cada prato contra um perigo das Minas, uma vez cada, até o fim delas
export const TAVERNA_FOOD = {
  butter: { name: 'Manteiga na manteiga', effect: 'ESQUIVA MAIS LONGA E RECARGA MAIS RÁPIDA NAS MINAS' },
  water: { name: 'Água na água', effect: 'OS CRISTAIS VERMELHOS FEREM BEM MENOS' },
  sandwich: { name: 'Sanduíche no sanduíche', effect: 'O SUCC SUGA POR MENOS TEMPO' },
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
    this.people = [
      { id: 'ferraria_porta', place: 'vila', name: 'a Ferraria', pos: at(P.ferraria), passage: 'enter', to: 'ferraria' },
      { id: 'ferreiro', place: 'ferraria', name: 'o Ferreiro', pos: flat(FE.spots.ferreiro), model: 'ferreiro', face: FE.door },
      { id: 'ferraria_saida', place: 'ferraria', name: 'a porta', pos: flat(FE.door), passage: 'exit' },
      { id: 'taverna_porta', place: 'vila', name: 'a Taverna', pos: at(P.taverna), passage: 'enter', to: 'taverna' },
      { id: 'minerador', place: 'taverna', name: 'o Minerador', pos: flat(TV.spots.minerador), model: 'minerador', placeholder: 'minerador', face: TV.door },
      { id: 'taverna_saida', place: 'taverna', name: 'a porta', pos: flat(TV.door), passage: 'exit' },
      ...Object.keys(TAVERNA_FOOD).map((k) => ({ id: `prato_${k}`, place: 'taverna', name: TAVERNA_FOOD[k].name, pos: new THREE.Vector3(TV.spots[k].x, 0, TV.spots[k].z + 0.75), food: k, reach: 1.15 })),
      { id: 'doutor', place: 'vila', name: 'o Doutor', pos: at(P.doutor), model: 'doutor', face: { x: P.doutor.x - Math.sin(P.doutor.yaw), z: P.doutor.z - Math.cos(P.doutor.yaw) } /* de costas para a casa */, placeholder: 'doutor' },
    ];
    for (const n of this.people) {
      n.isTalker = true;
      n.host = this;
      n.mark = markSprite();
      this.group.add(n.mark);
      if (n.passage) { n.glow = doorGlow(); this.group.add(n.glow); this.layGlow(n); }
      if (n.model) this.buildNpc(n);
      if (n.placeholder && !n.rig) this.buildPlaceholder(n); // o boneco provisório só se o modelo não carregou
    }
    this.setPlace('vila');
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
      T.setMain('sb_vila_ferreiro', TEXT.ferreiro);
      T.add({ id: 'sb_vila_doutor', text: 'Passe na casa do Doutor', kind: 'optional' });
      T.add({ id: 'sb_vila_comida', text: 'Compre os pratos da Taverna (valem nas Minas)', kind: 'optional' });
      if (this.food.size === Object.keys(TAVERNA_FOOD).length) T.complete('sb_vila_comida');
    }
  }

  // quem dá para chamar agora (o Minerador só depois do Ferreiro: é ele quem manda procurar)
  available(n) {
    if (n.place !== this.place) return false;
    if (n.id === 'minerador') return this.progress.talked.includes('ferreiro');
    if (n.food) return !this.food.has(n.food) && this.d.run?.santoBercoJenniferAlive !== false;
    return true;
  }

  talkers() { return this.people.filter((n) => this.available(n)); }

  // o verbo da placa de interagir
  verb(n) {
    if (n.passage === 'enter') return `Entrar n${n.name.slice(0, 1)} ${n.name.slice(2)}`;
    if (n.passage === 'exit') return this.place === 'taverna' ? 'Sair da Taverna' : 'Sair da Ferraria';
    if (n.food) return `Comprar: ${n.name}`;
    if (n.id === 'minerador' && this.progress.talked.includes('minerador')) return 'Partir para as Minas';
    return `Falar com ${n.name}`;
  }

  // a ação no lugar da conversa (null = abre a cena): as passagens (porta da Ferraria, saída, caverna)
  action(n) {
    if (n.passage === 'enter') return () => this.d.enterPlace(n.to);
    if (n.passage === 'exit') return () => this.d.leavePlace();
    if (n.food) return () => this.takeFood(n);
    if (n.id === 'minerador' && this.progress.talked.includes('minerador')) return () => this.depart();
    return null;
  }

  // COMPRAR UM PRATO (D16): some do balcão, guarda na tentativa e avisa o efeito (vale nas Minas). O preço em favores
  // (D29) ainda não tem regra: por ora sai de graça
  takeFood(n) {
    if (this.food.has(n.food) || this.d.run?.santoBercoJenniferAlive === false) return;
    this.food.add(n.food);
    const run = this.d.run;
    if (run) { run.santoBercoFood = [...this.food]; if (this.d.onCheckpoint) this.d.onCheckpoint(); }
    const A = this.w.arena;
    if (A && A.takeDish) A.takeDish(n.food);
    this.d.hud.callout(`${n.name.toUpperCase()}: ${TAVERNA_FOOD[n.food].effect}`, '#ffd08a');
    if (this.food.size === Object.keys(TAVERNA_FOOD).length && this.tasks) this.tasks.complete('sb_vila_comida');
  }

  talkScene(n) {
    const first = !this.progress.talked.includes(n.id);
    if (n.id === 'ferreiro') return first ? 'santo_berco_vila_ferreiro' : 'santo_berco_vila_ferreiro_de_novo';
    if (n.id === 'doutor') return this.healed ? 'santo_berco_vila_doutor_de_novo' : 'santo_berco_vila_doutor';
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
    if (n.id === 'ferreiro' && this.tasks) {
      this.tasks.complete('sb_vila_ferreiro');
      this.tasks.setMain('sb_vila_minerador', TEXT.minerador);
    }
    if (n.id === 'minerador' && this.tasks) {
      this.tasks.complete('sb_vila_minerador');
      this.tasks.setMain('sb_vila_partir', TEXT.partir);
    }
    if (n.id === 'doutor' && !this.healed) {
      this.healed = true;
      this.d.healAll && this.d.healAll();
      this.d.hud.callout('O DOUTOR CUIDOU DOS FERIMENTOS', '#7dffb0');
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
    if (place === 'taverna' && this.food.size < Object.keys(TAVERNA_FOOD).length && this.d.pveHud) {
      this.d.pveHud.hint('Dá para COMPRAR os pratos do balcão: cada um ajuda contra um perigo das Minas');
      this.d.hintT = 7;
    }
    for (const n of this.people) if (n.rig) n.rig.root.visible = n.place === place;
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
    const talking = !!this.d.dialogue;
    const main = this.target();
    for (const n of this.people) {
      if (n.anim) n.anim.update(dt);
      // (a placa de luz no chão das portas fica em update)
  // as passagens só ganham "!" quando são o caminho da história (portas comuns não poluem a vila)
      const show = !talking && !this.departing && this.available(n) && (n.id !== 'doutor' || !this.healed) && (!n.passage || n.pos === main) && !n.food;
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
    this.w.scene.remove(this.group);
  }
}

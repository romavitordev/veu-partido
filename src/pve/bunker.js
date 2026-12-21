// O BUNKER dos Cinco Guardiões (Santo Berço, depois da Porta das Minas; docs/SANTO-BERCO-FASE.md, fluxograma: "[Mapa:
// bunker] fitas da Eva, diário do Eric Jour … o Porteiro sai para distrair os Luzidios; escotilha → vila").
// Cânone (wiki, "O Segredo na Floresta - Episódio 14"): uma escadaria desce a um bunker semicoberto de LODO, com uma
// MAQUETE antiga da vila no centro (só cinco prédios em volta do Labirinto), GABINETES DE METAL e documentos por toda
// parte; numa escrivaninha, FITAS CASSETE e um GRAVADOR com os relatórios da Eva van Gloss; nos gabinetes, a pasta da
// "Cobaia 01" (Ingrid Volkomenn) e uma folha coberta de lodo com um pentagrama; ao lado da ESCOTILHA, um documento do
// Eric Jour (o Velho Louco). O Porteiro se despede, a equipe vira a "Equipe E" e ele sobe pela escotilha — que dá no
// quarto do Ferreiro — para se entregar e distrair os Luzidios.
// No jogo: uma sala feita aqui mesmo (caixas do three.js, como os interiores da vila). As três fitas e o documento do
// Eric são obrigatórios (as falas resumem o que a série conta, com palavras nossas); a maquete, a pasta e a folha são
// opcionais. Lidos os quatro, o Porteiro chama; depois da despedida, a escotilha leva ao Labirinto (pve/labirinto.js).
// PROPOSTA: a planta da sala e o que é obrigatório.
import * as THREE from 'three';
import { blocksPointGeneric } from '../combat/positioning.js';
import { buildModel, isModelLoaded } from '../models/index.js';
import { Animator } from '../anim/Animator.js';
import { tPhrase } from '../i18n/index.js';

const tb = (text) => tPhrase('sb3.', text);

// a sala, em coordenadas do mundo (longe da vila e das Minas): a escada de entrada no sul (z+), a escotilha no norte
const O = { x: 0, z: -700 };
const HW = 8;
const HD = 6.5;
const H = 3.4;
export const BUNKER = {
  origin: O,
  start: { x: O.x, z: O.z + HD - 2.2, yaw: Math.PI }, // ao pé da escada, olhando para dentro (−z)
  reach: 1.6,
  required: ['fita_amarela', 'fita_vermelha', 'fita_azul', 'diario'],
};
// onde fica cada coisa (local à sala)
const SPOTS = {
  maquete: { x: 0, z: 0.4, reach: 2.4 },
  fita_amarela: { x: 6.55, z: -0.5 },
  fita_vermelha: { x: 6.55, z: 0.45 },
  fita_azul: { x: 6.55, z: 1.4 },
  cobaia: { x: -6.6, z: -1.6 },
  folha: { x: -6.6, z: 2.2 },
  diario: { x: 2.6, z: -5.5 },
  escotilha: { x: 0, z: -5.6, reach: 1.9 },
  porteiro: { x: -2.8, z: -3.4 },
};
const NAMES = {
  maquete: 'Examinar a maquete',
  fita_amarela: 'Ouvir a fita amarela',
  fita_vermelha: 'Ouvir a fita vermelha',
  fita_azul: 'Ouvir a fita azul',
  cobaia: 'Ler a pasta da Cobaia 01',
  folha: 'Pegar a folha coberta de lodo',
  diario: 'Ler o documento do Eric Jour',
  escotilha: 'Subir pela escotilha',
  porteiro: 'Falar com o Porteiro',
};
const W = (x, z) => new THREE.Vector3(O.x + x, 0, O.z + z);

export function createBunker() {
  const boxes = [];
  const flicker = [];
  let time = 0;
  const solid = (x, z, hw, hd, h = 2) => boxes.push({ minX: O.x + x - hw, maxX: O.x + x + hw, minZ: O.z + z - hd, maxZ: O.z + z + hd, h });
  const arena = {
    id: 'santo_berco_bunker',
    name: 'O Bunker',
    radius: Math.max(HW, HD),
    bounds: { rects: [{ minX: O.x - HW + 0.45, maxX: O.x + HW - 0.45, minZ: O.z - HD + 0.45, maxZ: O.z + HD - 0.45 }] },
    colliders: [],
    boxes,
    occluders: [],
    solids: [],
    spawns: [BUNKER.start, BUNKER.start],
    terrain: null,
    movement: null,
    throwables: null,
    fireZones: [],
    dressing: null,
    hatch: null,

    build(scene) {
      const g = new THREE.Group();
      g.name = arena.id;
      g.position.set(O.x, 0, O.z);
      scene.add(g);
      arena.group = g;
      buildRoom(g, solid, flicker, arena);
      scene.background = new THREE.Color(0x070a08);
      scene.fog = new THREE.Fog(0x0b120d, 10, 26);
    },
    update(dt) {
      time += dt;
      for (const f of flicker) f(time);
    },
    cheer() {},
    crowdPoint() { return null; },
    blocksPoint(p, r = 0) { return blocksPointGeneric(arena, p, r); },
    clampCamera(p) {
      p.x = Math.max(O.x - HW + 0.5, Math.min(O.x + HW - 0.5, p.x));
      p.z = Math.max(O.z - HD + 0.5, Math.min(O.z + HD - 0.4, p.z));
      p.y = Math.max(0.6, Math.min(H - 0.45, p.y));
    },
    dispose(scene) {
      if (!arena.group) return;
      scene.remove(arena.group);
      arena.group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) [].concat(o.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      });
    },
  };
  return arena;
}

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });

// o Símbolo Espiral pintado (a capa da pasta, a folha): traço escuro sobre papel
function spiralPaper(ink = '#3a1010', paper = '#cdbf98') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = paper;
  x.fillRect(0, 0, 128, 128);
  x.strokeStyle = ink;
  x.lineWidth = 4;
  x.beginPath();
  for (let a = 0; a < Math.PI * 6; a += 0.08) {
    const r = 3 + a * 2.7;
    const px = 64 + Math.cos(a) * r;
    const py = 64 + Math.sin(a) * r;
    if (a === 0) x.moveTo(px, py); else x.lineTo(px, py);
  }
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildRoom(g, solid, flicker, arena) {
  const M = {
    floor: mat(0x3a3d3a),
    wall: mat(0x4a4e4a),
    ceil: mat(0x2a2c2a),
    lodo: mat(0x0e140c, { roughness: 0.25 }), // o lodo preto brilha molhado
    metal: mat(0x5a6260, { metalness: 0.6, roughness: 0.45 }),
    wood: mat(0x5a3e26),
    tableTop: mat(0x2e4a2a), // o feltro verde da maquete
    house: mat(0xc8b890),
    roof: mat(0x7a3020),
    maze: mat(0x2a5a2a),
    paper: mat(0xd8cba8),
    tube: new THREE.MeshBasicMaterial({ color: 0xd8ffe0 }),
  };
  const box = (w, h, d, m, x, y, z, ry = 0) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.rotation.y = ry;
    b.castShadow = b.receiveShadow = true;
    g.add(b);
    return b;
  };
  const cyl = (rt, rb, h, m, x, y, z, seg = 16) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
    c.position.set(x, y, z);
    c.castShadow = c.receiveShadow = true;
    g.add(c);
    return c;
  };
  // chão, teto e paredes (concreto)
  box(HW * 2, 0.2, HD * 2, M.floor, 0, -0.1, 0).castShadow = false;
  box(HW * 2, 0.2, HD * 2, M.ceil, 0, H + 0.1, 0).castShadow = false;
  box(HW * 2, H, 0.3, M.wall, 0, H / 2, -HD - 0.15);
  box(0.3, H, HD * 2, M.wall, -HW - 0.15, H / 2, 0);
  box(0.3, H, HD * 2, M.wall, HW + 0.15, H / 2, 0);
  // a parede sul tem o vão da escada que desce da Porta (a escada sobe para fora da sala)
  box(HW - 1.2, H, 0.3, M.wall, -(HW + 1.2) / 2, H / 2, HD + 0.15);
  box(HW - 1.2, H, 0.3, M.wall, (HW + 1.2) / 2, H / 2, HD + 0.15);
  for (let i = 0; i < 6; i++) box(2.4, 0.22, 0.5, M.wall, 0, 0.11 + i * 0.4, HD + 0.4 + i * 0.5);
  // O LODO: manchas no chão e escorrendo pelas paredes (a sala é "semicoberta de lodo")
  const blobs = [[-5, 4.5, 2.2], [4.2, 3.2, 1.6], [-3.6, -4.4, 2.6], [5.8, -3.8, 1.8], [-6.8, 0.6, 1.2], [1.2, -2.6, 0.9]];
  for (const [x, z, r] of blobs) {
    const s = new THREE.Mesh(new THREE.CircleGeometry(r, 20), M.lodo);
    s.rotation.x = -Math.PI / 2;
    s.position.set(x, 0.012, z);
    s.scale.set(1, 0.6 + ((x * 7 + z * 3) % 1 + 1) % 0.5, 1);
    g.add(s);
  }
  for (const [x, z, ry, h] of [[-HW + 0.02, 3.6, Math.PI / 2, 2.4], [HW - 0.02, -2.4, -Math.PI / 2, 1.8], [-4.6, -HD + 0.02, 0, 2.9], [3.8, -HD + 0.02, 0, 1.5]]) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1.4, h), M.lodo);
    d.position.set(x, H - h / 2, z);
    d.rotation.y = ry;
    g.add(d);
  }

  // A MAQUETE: a vila antiga, só os cinco prédios dos Guardiões em volta do Labirinto (cânone)
  box(3.4, 0.9, 2.4, M.wood, 0, 0.45, 0.4);
  solid(0, 0.4, 1.8, 1.3, 1);
  box(3.2, 0.06, 2.2, M.tableTop, 0, 0.93, 0.4);
  const maze = cyl(0.55, 0.55, 0.14, M.maze, 0, 1.0, 0.4, 24);
  maze.castShadow = false;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.3;
    const x = Math.sin(a) * 1.0;
    const z = 0.4 + Math.cos(a) * 0.72;
    box(0.26, 0.2, 0.26, M.house, x, 1.06, z, a);
    const r = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 4), M.roof);
    r.position.set(x, 1.24, z);
    r.rotation.y = a + Math.PI / 4;
    g.add(r);
  }

  // OS GABINETES de metal na parede oeste (a pasta da Cobaia 01 e a folha com lodo)
  for (const z of [-3.2, -1.6, 0, 2.2, 3.8]) {
    box(0.7, 1.9, 1.2, M.metal, -HW + 0.4, 0.95, z);
    for (const y of [0.45, 0.95, 1.45]) box(0.04, 0.36, 1.0, mat(0x6a7270, { metalness: 0.5, roughness: 0.5 }), -HW + 0.77, y, z);
  }
  solid(-HW + 0.4, 0.3, 0.4, 4.6, 2);
  const folder = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.46), new THREE.MeshStandardMaterial({ map: spiralPaper('#6a1a1a', '#b8a070'), roughness: 0.9 }));
  folder.position.set(-HW + 0.55, 1.92, -1.6);
  g.add(folder);
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.4), new THREE.MeshStandardMaterial({ map: spiralPaper('#1a2a14', '#8e9474'), roughness: 0.5 }));
  sheet.position.set(-HW + 0.55, 1.92, 2.2);
  g.add(sheet);
  // papéis espalhados pelo chão
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), M.paper);
    p.rotation.set(-Math.PI / 2, 0, i * 1.7);
    p.position.set(((i * 37) % 13) - 6.5, 0.015, ((i * 23) % 11) - 5.2);
    g.add(p);
  }

  // A ESCRIVANINHA na parede leste: o gravador e as três fitas (amarela, vermelha, azul)
  box(1.0, 0.8, 3.0, M.wood, HW - 0.7, 0.4, 0.4);
  solid(HW - 0.7, 0.4, 0.55, 1.6, 1);
  box(0.36, 0.14, 0.5, mat(0x1a1a1c, { roughness: 0.4 }), HW - 0.75, 0.87, -1.15); // o gravador
  for (const [k, c] of [['fita_amarela', 0xe0c040], ['fita_vermelha', 0xc03030], ['fita_azul', 0x3060c0]]) {
    const S = SPOTS[k];
    box(0.2, 0.04, 0.13, mat(c, { roughness: 0.5 }), S.x - 0.2, 0.82, S.z);
  }
  const lamp = new THREE.PointLight(0xffd8a0, 3.2, 6, 1.6); // o abajur da escrivaninha
  lamp.position.set(HW - 0.8, 1.5, 0.6);
  g.add(lamp);
  cyl(0.12, 0.16, 0.3, mat(0x3a3020), HW - 0.8, 0.95, 1.9);

  // A ESCOTILHA: a escada de ferro na parede norte e o alçapão no teto (dá no quarto do Ferreiro)
  for (let i = 0; i < 7; i++) box(0.9, 0.05, 0.05, M.metal, 0, 0.35 + i * 0.42, -HD + 0.18);
  box(0.05, H, 0.05, M.metal, -0.45, H / 2, -HD + 0.18);
  box(0.05, H, 0.05, M.metal, 0.45, H / 2, -HD + 0.18);
  const hatch = box(1.1, 0.08, 1.1, M.metal, 0, H - 0.02, -HD + 0.65);
  arena.hatch = hatch;
  // o documento do Eric Jour, pregado numa prateleira ao lado da escotilha
  box(0.9, 0.05, 0.35, M.wood, 2.6, 1.2, -HD + 0.2);
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshStandardMaterial({ map: spiralPaper('#2a2a2a', '#d8cba8'), roughness: 0.9 }));
  page.position.set(2.6, 1.55, -HD + 0.02);
  g.add(page);

  // AS LUZES: tubos frios no teto que piscam (o bunker está abandonado há décadas)
  for (const [x, z, seed] of [[-3.5, -2, 0.3], [3.5, -2, 1.7], [-3.5, 3, 2.9], [3.5, 3, 4.1]]) {
    const tube = box(1.4, 0.06, 0.12, M.tube, x, H - 0.05, z);
    tube.castShadow = false;
    const L = new THREE.PointLight(0xc8ffd8, 4.5, 9, 1.4);
    L.position.set(x, H - 0.3, z);
    g.add(L);
    flicker.push((t) => {
      const off = Math.sin(t * 13 + seed * 9) > 0.93 && Math.sin(t * 1.7 + seed) > 0.2;
      L.intensity = off ? 0.4 : 4.5;
      tube.visible = !off;
    });
  }
  g.add(new THREE.AmbientLight(0x6a7a6a, 0.5));
  g.add(new THREE.HemisphereLight(0x9ab09a, 0x1a1a14, 0.55));
}

// ---------------------------------------------------------------- o andamento
const NPC_ANIMS = { idle: 'idle_verissimo' };

export class BunkerAct {
  constructor(d) {
    this.d = d;
    this.w = d.world;
    this.group = d.world.arena.group;
    this.read = new Set();
    this.farewell = false;
    this.departing = false;
    this.items = Object.entries(SPOTS).map(([id, S]) => ({
      id, name: tb(NAMES[id]), pos: W(S.x, S.z), isTalker: true, host: this, reach: S.reach || BUNKER.reach,
    }));
    this.byId = Object.fromEntries(this.items.map((T) => [T.id, T]));
    this.porteiro = this.makePorteiro(this.byId.porteiro.pos);
    // a marca dourada no chão do que falta (as setas amarelas apontam para o próximo)
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.5, 24), new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.7, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    this.mark = ring;
    d.world.scene.add(ring);
  }

  makePorteiro(pos) {
    const P = { rig: null, anim: null };
    try {
      if (isModelLoaded('porteiro')) {
        P.rig = buildModel('porteiro');
        P.anim = new Animator(P.rig, NPC_ANIMS);
        P.anim.play('idle', { blend: 0 });
        P.rig.root.position.copy(pos);
        P.rig.root.rotation.y = Math.atan2(BUNKER.start.x - pos.x, BUNKER.start.z - pos.z);
        this.w.scene.add(P.rig.root);
      }
    } catch (e) { console.warn('Bunker: o modelo do Porteiro', e); }
    return P;
  }

  setupTasks(T) {
    this.tasks = T;
    if (!T) return;
    T.tasks = T.tasks.filter((q) => q.done && q.kind !== 'main' && q.kind !== 'past');
    T.setMain('sb_bunker_ler', tb('Investigue o bunker: as três fitas e o documento do Eric Jour'));
    T.add({ id: 'sb_bunker_tudo', text: tb('Leia tudo o que há no bunker') });
  }

  saveState() { return { read: [...this.read], farewell: this.farewell }; }
  restore(saved) {
    if (!saved) return;
    for (const id of saved.read || []) this.read.add(id);
    if (saved.farewell) this.afterFarewell(true);
    else if (this.requiredDone()) this.porteiroCalls(true);
  }

  requiredDone() { return BUNKER.required.every((id) => this.read.has(id)); }

  // o que dá para usar agora: os documentos; o Porteiro só com os quatro lidos; a escotilha só depois da despedida
  talkers() {
    if (this.departing) return [];
    return this.items.filter((T) => {
      if (T.id === 'porteiro') return this.requiredDone() && !this.farewell;
      if (T.id === 'escotilha') return this.farewell;
      return !this.read.has(T.id);
    });
  }
  verb(T) { return T.name; }
  action(T) { return T.id === 'escotilha' ? () => this.leave() : null; }
  talkScene(T) { return T.id === 'porteiro' ? 'santo_berco_bunker_porteiro' : `santo_berco_bunker_${T.id}`; }

  onTalked(id, T) {
    if (!T) return;
    if (T.id === 'porteiro') { this.afterFarewell(); return; }
    this.read.add(T.id);
    const req = BUNKER.required.filter((k) => this.read.has(k)).length;
    if (this.tasks && this.read.size >= this.items.length - 2) this.tasks.complete('sb_bunker_tudo');
    if (!this.requiredDone()) this.hint(`${tb('Lidos')}: ${req}/${BUNKER.required.length}`, 4);
    else if (BUNKER.required.includes(T.id)) this.porteiroCalls();
    this.d.checkpoint('bunker');
    this.d.waveObjective();
  }

  porteiroCalls(quiet = false) {
    if (this.tasks) { this.tasks.complete('sb_bunker_ler'); this.tasks.setMain('sb_bunker_porteiro', tb('Fale com o Porteiro')); }
    if (!quiet) this.d.bark('porteiro', tb('Agora vocês sabem o que é este lugar. Venham aqui, antes que eu perca a coragem.'), 6);
  }

  // a despedida (cânone, ep. 14): ele sobe pela escotilha para se entregar no Bosque e distrair os Luzidios
  afterFarewell(quiet = false) {
    this.farewell = true;
    if (this.tasks) { this.tasks.complete('sb_bunker_porteiro'); this.tasks.setMain('sb_bunker_escotilha', tb('Suba pela escotilha')); }
    if (this.porteiro.rig) {
      if (quiet) this.porteiro.rig.root.visible = false;
      else {
        // vai até a escada e some pelo alçapão
        this.leaving = { t: 0, from: this.porteiro.rig.root.position.clone(), to: W(0, -HD + 0.7) };
      }
    }
    if (!quiet) {
      this.d.hud.callout(tb('A EQUIPE E'), '#ffd84a');
      this.d.checkpoint('bunker');
    }
    this.d.waveObjective();
  }

  leave() {
    if (this.departing) return;
    this.departing = true;
    if (this.tasks) this.tasks.complete('sb_bunker_escotilha');
    this.w.audio.play('creak', { volume: 0.7, pitch: 0.7 });
    if (this.w.arena.hatch) this.w.arena.hatch.rotation.x = -1.2;
    this.d.startLabirinto();
  }

  objectiveText() {
    if (this.farewell) return tb('Suba pela escotilha');
    if (this.requiredDone()) return tb('Fale com o Porteiro');
    return tb('Investigue o bunker: as três fitas e o documento do Eric Jour');
  }

  // a seta amarela: o próximo obrigatório, o Porteiro ou a escotilha
  target() {
    if (this.farewell) return this.byId.escotilha.pos;
    if (this.requiredDone()) return this.byId.porteiro.pos;
    const next = BUNKER.required.find((k) => !this.read.has(k));
    return next ? this.byId[next].pos : this.byId.porteiro.pos;
  }

  hint(text, t = 6) {
    if (!this.d.pveHud) return;
    this.d.pveHud.hint(text);
    this.d.hintT = t;
  }

  hideMarks() { this.mark.visible = false; }

  update(dt) {
    const P = this.porteiro;
    if (P.anim) P.anim.update(dt);
    if (this.leaving && P.rig) {
      const L = this.leaving;
      L.t += dt;
      const k = Math.min(1, L.t / 2.4);
      const R = P.rig.root;
      R.position.lerpVectors(L.from, L.to, k);
      R.rotation.y = Math.atan2(L.to.x - L.from.x, L.to.z - L.from.z);
      if (L.t > 2.4) R.position.y = (L.t - 2.4) * 1.6; // sobe a escada
      if (L.t > 4.2) { R.visible = false; this.leaving = null; this.w.audio.play('creak', { volume: 0.5, pitch: 0.6 }); }
    }
    const T = this.d.dialogue ? null : this.target();
    this.mark.visible = !!T && !this.departing;
    if (T) {
      this.mark.position.set(T.x, 0.03, T.z);
      const s = 1 + Math.sin(this.w.time * 4) * 0.12;
      this.mark.scale.set(s, s, s);
    }
  }

  dispose() {
    if (this.porteiro.rig) this.w.scene.remove(this.porteiro.rig.root);
    this.w.scene.remove(this.mark);
    this.mark.geometry.dispose();
    this.mark.material.dispose();
  }
}

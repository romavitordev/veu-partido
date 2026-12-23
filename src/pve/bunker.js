// O BUNKER dos Cinco Guardiões (Santo Berço, depois da Porta das Minas; docs/SANTO-BERCO-FASE.md, fluxograma: "[Mapa:
// bunker] fitas da Eva, diário do Eric Jour … o Porteiro sai para distrair os Luzidios; escotilha → vila").
// Cânone (wiki, "O Segredo na Floresta - Episódio 14"): uma escadaria desce a um bunker semicoberto de LODO, com uma
// MAQUETE antiga da vila no centro (só cinco prédios em volta do Labirinto), GABINETES DE METAL e documentos por toda
// parte; numa escrivaninha, FITAS CASSETE e um GRAVADOR com os relatórios da Eva van Gloss; nos gabinetes, a pasta da
// "Cobaia 01" (Ingrid Volkomenn) e uma folha coberta de lodo com um pentagrama; ao lado da ESCOTILHA, um documento do
// Eric Jour (o Velho Louco). O Porteiro se despede, a equipe vira a "Equipe E" e ele sobe pela escotilha — que dá no
// quarto do Ferreiro — para se entregar e distrair os Luzidios.
// No jogo: a sala é um cenário do Blender (tools/blender/arena_santo_berco_bunker.py); a colisão, as luzes e o que se
// mexe ficam aqui. As três fitas e o documento do
// Eric são obrigatórios (as falas resumem o que a série conta, com palavras nossas); a maquete, a pasta e a folha são
// opcionais. Lidos os quatro, o Porteiro chama; depois da despedida, a escotilha leva ao Labirinto (pve/labirinto.js).
// PROPOSTA: a planta da sala e o que é obrigatório.
import * as THREE from 'three';
import { blocksPointGeneric } from '../combat/positioning.js';
import { buildModel, isModelLoaded } from '../models/index.js';
import { Animator } from '../anim/Animator.js';
import { tPhrase } from '../i18n/index.js';
import { createGLBArena, isArenaLoaded, preloadArena } from '../arena/glbArena.js';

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
  chests: [{ x: O.x - 6.2, z: O.z + 5, yaw: 2.2 }], // ao lado da escada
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
// a câmera de cada leitura: posição e alvo, locais à sala
const SHOTS = {
  maquete: [1.35, 2.55, 2.85, 0, 0.9, 0.3],
  fita_amarela: [6.2, 1.55, -0.1, 7.1, 0.74, -0.45],
  fita_vermelha: [6.2, 1.55, 0.55, 7.1, 0.74, 0.2],
  fita_azul: [6.2, 1.55, 1.1, 7.1, 0.74, 0.8],
  cobaia: [-5.95, 1.75, -1.35, -7.05, 1.05, -1.6],
  folha: [-5.95, 2.3, 2.45, -7.05, 1.9, 2.2],
  diario: [2.35, 1.6, -5.3, 2.6, 1.5, -HD],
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
// a sala modelada no Blender: sem céu nem luz próprios (as luzes são daqui, buildRoom)
const BUNKER_GLB = { id: 'santo_berco_bunker', name: 'O Bunker', glb: 'arenas/santo_berco_bunker.glb', sky: 0x070a08, bounds: {}, lights: [] };
export const preloadBunker = () => preloadArena(BUNKER_GLB);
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
    reels: [],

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
      const shared = arena.model?.group; // o .glb fica no cache: a geometria e os materiais dele servem para a próxima vez
      arena.group.traverse((o) => {
        for (let p = o; p; p = p.parent) if (p === shared) return;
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

// colisão do que está no .glb (o que não muda com o modelo)
function solids(solid) {
  solid(0, 0.4, 1.8, 1.3, 1); // a maquete
  solid(-HW + 0.4, 0.3, 0.4, 4.6, 2); // os gabinetes
  solid(HW - 0.7, 0.4, 0.55, 1.6, 1); // a escrivaninha
  solid(5.75, -HD + 0.36, 1.2, 0.32, 2.1); // a estante de amostras
  solid(5.2, HD - 0.75, 1.05, 0.45, 0.9); // a mesa dos cristais
  solid(-6.5, 5.85, 1.1, 0.35, 1.2); // as caixas de arquivo
}

function buildRoom(g, solid, flicker, arena) {
  solids(solid);
  const box = (w, h, d, m, x, y, z) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = true;
    g.add(b);
    return b;
  };
  const metal = mat(0x5a6260, { metalness: 0.4, roughness: 0.45 });
  // A SALA: o cenário do Blender (tools/blender/arena_santo_berco_bunker.py), carregado antes de a parte começar
  if (isArenaLoaded(BUNKER_GLB)) {
    const A = createGLBArena(BUNKER_GLB);
    A.build({ add: (o) => g.add(o) });
    arena.model = A;
  } else { // sem o .glb (rede caiu): só o chão, as paredes e os móveis em blocos; dá para jogar
    box(HW * 2, 0.2, HD * 2, mat(0x3a3d3a), 0, -0.1, 0);
    const wall = mat(0x4a4e4a);
    for (const s of [-1, 1]) {
      box(HW * 2, H, 0.3, wall, 0, H / 2, s * (HD + 0.15));
      box(0.3, H, HD * 2, wall, s * (HW + 0.15), H / 2, 0);
    }
    for (const b of arena.boxes) box(b.maxX - b.minX, b.h, b.maxZ - b.minZ, metal, (b.minX + b.maxX) / 2 - O.x, b.h / 2, (b.minZ + b.maxZ) / 2 - O.z);
  }

  // o que o jogo mexe ou desenha: a tampa da escotilha, os carretéis do gravador e os três papéis com a espiral
  const hatch = new THREE.Group();
  hatch.position.set(0, H - 0.03, -HD + 0.05); // a dobradiça fica na parede
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.07, 1.12), metal);
  lid.position.z = 0.6;
  hatch.add(lid);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 20), mat(0x7a3a22, { roughness: 0.6 }));
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(0, -0.09, 0.6);
  hatch.add(wheel);
  for (let k = 0; k < 2; k++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.022, 0.03), wheel.material);
    bar.position.copy(wheel.position);
    bar.rotation.y = k * Math.PI / 2;
    hatch.add(bar);
  }
  g.add(hatch);
  arena.hatch = hatch;
  arena.reels = [-1.1, -0.82].map((z) => {
    const r = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.018, 24), mat(0x2a1c14, { roughness: 0.35 }));
    r.add(disc);
    for (let k = 0; k < 3; k++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.022, 0.03), mat(0xb8bcb8, { roughness: 0.4 }));
      arm.rotation.y = k * Math.PI / 3;
      r.add(arm);
    }
    r.position.set(HW - 0.7, 0.99, z);
    g.add(r);
    return r;
  });
  const paper = (w, h, ink, bg, x, y, z, rx, ry, rough = 0.9) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: spiralPaper(ink, bg), roughness: rough, side: THREE.DoubleSide }));
    p.rotation.set(rx, ry, 0, 'YXZ');
    p.position.set(x, y, z);
    g.add(p);
    return p;
  };
  paper(0.36, 0.46, '#6a1a1a', '#b8a070', -HW + 1.0, 1.06, -1.6, -0.7, Math.PI / 2); // a pasta da Cobaia 01, deitada na gaveta aberta
  paper(0.3, 0.4, '#1a2a14', '#8e9474', -HW + 1.0, 1.94, 2.2, -0.7, Math.PI / 2, 0.4); // a folha com lodo
  paper(0.32, 0.42, '#2a2a2a', '#d8cba8', 2.6, 1.55, -HD + 0.05, 0, 0); // o documento do Eric Jour, na parede

  // AS LUZES: tubos frios no teto (um deles falha), o abajur quente da escrivaninha, o brilho dos cristais e a escada
  const tubeMat = new THREE.MeshBasicMaterial({ color: 0xd8ffe0 });
  for (const [x, z, seed, bad] of [[-2.6, -2.6, 0.3, false], [2.6, -2.6, 1.7, true], [-2.6, 3.4, 2.9, true], [2.6, 3.4, 4.1, false]]) {
    const tube = box(1.4, 0.045, 0.05, tubeMat, x, H - 0.12, z);
    tube.castShadow = false;
    const L = new THREE.PointLight(0xdcffe8, 9, 11, 1.3);
    L.position.set(x, H - 0.45, z);
    g.add(L);
    if (!bad) continue;
    flicker.push((t) => {
      const off = Math.sin(t * 13 + seed * 9) > 0.86 && Math.sin(t * 1.7 + seed) > 0.1;
      L.intensity = off ? 0.5 : 9;
      tube.visible = !off;
    });
  }
  const point = (c, i, d, x, y, z) => { const L = new THREE.PointLight(c, i, d, 1.6); L.position.set(x, y, z); g.add(L); };
  point(0xffc890, 4.2, 6, HW - 1.1, 1.35, 1.4);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd890 }));
  flame.scale.y = 1.9;
  flame.position.set(2.22, 1.38, -HD + 0.2);
  g.add(flame); // a vela ao lado do documento do Eric: alguém esteve aqui há pouco
  point(0xffb060, 2.2, 3.2, 2.22, 1.5, -HD + 0.45);
  point(0x8fd8c8, 1.6, 4, 5.2, 1.5, HD - 1.3);
  g.add(new THREE.AmbientLight(0x8a948c, 0.8));
  g.add(new THREE.HemisphereLight(0xb8c8bc, 0x2a2a22, 0.8));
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
    T.setMain('sb_bunker_ler', tb('Investigue o bunker'));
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

  // a câmera vai até o que se lê (e volta sozinha quando a caixa fecha)
  talkShot(p, T) {
    this.reading = T.id;
    const S = SHOTS[T.id];
    if (S) return { pos: new THREE.Vector3(O.x + S[0], S[1], O.z + S[2]), look: new THREE.Vector3(O.x + S[3], S[4], O.z + S[5]) };
    if (T.id !== 'porteiro' || !p) return null;
    // o Porteiro, por cima do ombro de quem fala com ele
    const dx = p.pos.x - T.pos.x, dz = p.pos.z - T.pos.z, L = Math.hypot(dx, dz) || 1;
    return { pos: new THREE.Vector3(T.pos.x + (dx / L) * 1.9 - (dz / L) * 0.75, 1.75, T.pos.z + (dz / L) * 1.9 + (dx / L) * 0.75), look: new THREE.Vector3(T.pos.x, 1.5, T.pos.z) };
  }

  // o mundo para com a caixa aberta, mas a fita toca: os carretéis do gravador giram
  talkTick(dt) {
    if (this.reading && this.reading.startsWith('fita_')) for (const r of this.w.arena.reels) r.rotation.y -= dt * 3.2;
  }

  onTalked(id, T) {
    this.reading = null;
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
    return tb('Investigue o bunker');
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

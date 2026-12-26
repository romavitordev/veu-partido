// OUTRO LADO — as PORTAS entre as salas e as SETAS-GUIA (pedido do dono, 2026-11-05).
// Cada porta de saída leva a uma sala sorteada (pve/dungeons.js rollExits) e mostra em cima o nome dela e quantos
// monstros tem. Trancada enquanto a sala não termina; depois ABRE quando o jogador chega perto e FECHA quando ele se
// afasta. A porta por onde ele entrou se fecha atrás dele. A escada do hall não tem porta: um círculo no chão.
// As setas no chão em volta do jogador: AMARELAS para as portas (e a recompensa / a saída), AZUL para o baú (opcional).
import * as THREE from 'three';
import { makeCable } from './cables.js';
import { tHud } from '../i18n/index.js';
import { panelLeaf, woodBlocks, woodGrainMap } from './marcenaria.js';

const WOOD = 0x8a5e3a;
const FRAME = 0x5a3a22;
const tmp = new THREE.Vector3();

export function labelSprite(title, sub, color) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d');
  // minimalista (pedido do dono, 2026-11-06): um véu escuro sem moldura, um traço fino da cor e o texto limpo
  const grd = g.createLinearGradient(0, 0, 512, 0);
  grd.addColorStop(0, 'rgba(6,6,8,0)');
  grd.addColorStop(0.15, 'rgba(6,6,8,0.6)');
  grd.addColorStop(0.85, 'rgba(6,6,8,0.6)');
  grd.addColorStop(1, 'rgba(6,6,8,0)');
  g.fillStyle = grd;
  g.fillRect(0, 14, 512, 132);
  g.fillStyle = color;
  g.fillRect(226, 22, 60, 3);
  g.textAlign = 'center';
  g.shadowColor = 'rgba(0,0,0,0.8)';
  g.shadowBlur = 8;
  g.fillStyle = color;
  g.font = '700 46px Inter, system-ui, sans-serif';
  g.fillText(title, 256, sub ? 74 : 96, 470);
  if (sub) {
    g.fillStyle = 'rgba(232,228,220,0.85)';
    g.font = '500 32px Inter, system-ui, sans-serif';
    g.fillText(sub, 256, 122, 470);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  s.scale.set(1.9, 0.6, 1);
  return s;
}

// o AVISO de interagir, minimalista (pedido do dono, 2026-11-06): a tecla num contorno fino + o verbo, sem caixa
export function promptSprite(btn, verb) {
  const H = 96;
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const vFont = '600 40px Inter, system-ui, sans-serif';
  g.font = vFont;
  const vw = Math.ceil(g.measureText(verb || '').width);
  const kw = Math.max(56, btn.length * 24 + 26);
  c.width = kw + 16 + vw + 16;
  c.height = H;
  drawPrompt(g, c, btn, verb, kw, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  const h = 0.26;
  s.scale.set((h * c.width) / H, h, 1);
  s.userData.redraw = (k) => { drawPrompt(g, c, btn, verb, kw, k); tex.needsUpdate = true; };
  return s;
}

// desenha o aviso; `k` (0–1) = SEGURAR PARA ABRIR (dono, 2026-11-14: "ao segurar o botão para abrir o baú precisa de
// um estímulo visual para saber se está abrindo"): a tecla enche de dourado de baixo para cima e uma barra corre embaixo
function drawPrompt(g, c, btn, verb, kw, k) {
  const vFont = '600 40px Inter, system-ui, sans-serif';
  g.clearRect(0, 0, c.width, c.height);
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.85)';
  g.shadowBlur = 10;
  // a tecla
  g.fillStyle = 'rgba(10,10,12,0.55)';
  g.strokeStyle = 'rgba(255,255,255,0.92)';
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(4, 18, kw - 8, 60, 12);
  g.fill();
  g.stroke();
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${btn.length > 1 ? 26 : 34}px Inter, system-ui, sans-serif`;
  g.fillText(btn, kw / 2, 49);
  // o verbo
  g.textAlign = 'left';
  g.font = vFont;
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.fillText(verb || '', kw + 12, 50);
  if (k > 0) {
    g.shadowBlur = 0;
    // a tecla enchendo (dourado, por dentro da borda)
    g.save();
    g.beginPath();
    g.roundRect(4, 18, kw - 8, 60, 12);
    g.clip();
    g.fillStyle = 'rgba(255,200,64,0.55)';
    g.fillRect(4, 78 - 60 * k, kw - 8, 60 * k);
    g.restore();
    g.strokeStyle = '#ffd84a';
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(4, 18, kw - 8, 60, 12);
    g.stroke();
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.font = `700 ${btn.length > 1 ? 26 : 34}px Inter, system-ui, sans-serif`;
    g.fillText(btn, kw / 2, 49);
    // a barra embaixo do verbo
    const x0 = kw + 12;
    const bw = c.width - x0 - 8;
    g.fillStyle = 'rgba(10,10,12,0.6)';
    g.fillRect(x0, 82, bw, 8);
    g.fillStyle = '#ffd84a';
    g.fillRect(x0, 82, bw * k, 8);
  }
  g.restore();
}

// a distância da porta ABERTA em que o jogador atravessa. Era 1,05 m: em salas onde a área andável acaba antes da parede
// (a Sala de Arquivos da Escola, com os arquivos de aço na parede: o corpo para a ~1,3 m) a porta abria e não deixava
// entrar (pedido do dono, 2026-11-14). A porta só abre pelo botão, então atravessar de um pouco mais longe é seguro
const PASS_Z = 1.75;

export class RoomDoor {
  // spot: { x, z, face, w, stairs } (face = para onde a porta olha, para DENTRO da sala)
  constructor(world, spot, { title = null, sub = null, color = '#f2c230', locked = true, open = 0, padlock = false } = {}) {
    this.w = world;
    this.spot = spot;
    this.stairs = !!spot.stairs && !spot.landing; // landing: a porta no alto da escada (sobe-se andando)
    this.locked = locked;
    this.open = open;
    this.want = 0;
    this.t = Math.random() * 6;
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y || 0, spot.z);
    g.rotation.y = spot.face || 0;
    this.leaves = [];
    const W = spot.w || 1.4;
    const H = W > 2 ? 2.62 : 2.3;
    this.half = W / 2;
    if (this.stairs) {
      // a escada: um círculo no chão ao pé dela
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 32), new THREE.MeshBasicMaterial({ color: 0xf2c230, transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      g.add(ring);
      this.ring = ring;
    } else {
      const map = woodGrainMap();
      // um brilho próprio, com o mesmo veio: a casa é escura demais para a madeira aparecer
      const fm = new THREE.MeshToonMaterial({ color: FRAME, map, emissive: 0x1e1008, emissiveMap: map });
      const jw = W / 2 + 0.09;
      const frame = new THREE.Mesh(woodBlocks([
        [0.18, H + 0.1, 0.14, -jw, (H + 0.1) / 2, 0.04], [0.18, H + 0.1, 0.14, jw, (H + 0.1) / 2, 0.04], // batentes
        [0.24, 0.24, 0.18, -jw, 0.12, 0.05], [0.24, 0.24, 0.18, jw, 0.12, 0.05], // os socos
        [0.05, H, 0.17, -jw + 0.02, H / 2, 0.05], [0.05, H, 0.17, jw - 0.02, H / 2, 0.05], // o filete
        [W + 0.36, 0.18, 0.16, 0, H + 0.09, 0.04, true], [W + 0.46, 0.06, 0.24, 0, H + 0.21, 0.06, true], [W + 0.4, 0.04, 0.2, 0, H + 0.02, 0.05, true], // a verga
      ]), fm);
      g.add(frame);
      // o escuro do outro lado (aparece quando ela abre)
      const dark = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: 0x020102 }));
      dark.position.set(0, H / 2, 0.006);
      g.add(dark);
      // destrancada, a porta ganha um brilho quente em volta: a luz guia o olho até a saída (skill level-design)
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.7, H + 0.5), new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      glow.position.set(0, (H + 0.5) / 2 - 0.1, 0.12);
      g.add(glow);
      this.glow = glow;
      const lm = new THREE.MeshToonMaterial({ color: WOOD, map, emissive: 0x2c1a0c, emissiveMap: map });
      const km = new THREE.MeshStandardMaterial({ color: 0x9a7a3a, metalness: 0.7, roughness: 0.35 });
      const n = W > 2 ? 2 : 1;
      const lw = W / n;
      for (let i = 0; i < n; i++) {
        const side = n === 1 ? -1 : i === 0 ? -1 : 1; // a dobradiça: esquerda (−1) ou direita (+1)
        const pivot = new THREE.Group();
        pivot.position.set(side === -1 ? -W / 2 : W / 2, 0, 0.05);
        const leaf = new THREE.Mesh(panelLeaf(lw - 0.03, H - 0.03, { rows: [0.9, 0.5, 1.5] }), lm);
        leaf.position.set(-side * lw / 2, H / 2, 0);
        // o espelho da maçaneta
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.014), km);
        plate.position.set(-side * (lw - 0.085), 1.05, 0.056);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), km);
        knob.position.set(-side * (lw - 0.085), 1.05, 0.085);
        pivot.add(leaf, plate, knob);
        pivot.userData.side = side;
        g.add(pivot);
        this.leaves.push(pivot);
      }
    }
    if (title) {
      this.label = labelSprite(title, sub, color);
      this.label.position.set(0, this.stairs ? 2.3 : H + 0.55, 0.35);
      g.add(this.label);
    }
    // o CADEADO (pedido do dono, 2026-11-06): só abre com uma chave achada nas gavetas
    if (padlock && !this.stairs) {
      const pl = new THREE.Group();
      const gold = new THREE.MeshStandardMaterial({ color: 0xb08a30, metalness: 0.7, roughness: 0.35, emissive: 0x2a1a04 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.08), gold);
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 6, 14, Math.PI), gold);
      shackle.position.y = 0.1;
      const chain = new THREE.Mesh(new THREE.BoxGeometry(W * 0.9, 0.05, 0.03), new THREE.MeshStandardMaterial({ color: 0x3a3a3c, metalness: 0.6, roughness: 0.5 }));
      chain.position.set(0, 0.06, -0.02);
      pl.add(chain, body, shackle);
      pl.position.set(0, 1.1, 0.14);
      g.add(pl);
      this.padlock = pl;
    }
    world.scene.add(g);
    this.group = g;
    this.setLocked(locked);
  }

  // abre o cadeado (com a chave): ele cai e some
  unpad() {
    if (!this.padlock) return;
    this.group.remove(this.padlock);
    this.padlock.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    this.padlock = null;
  }

  setLocked(on) {
    this.locked = on;
    if (this.label) {
      this.label.material.color.setHex(on ? 0x6a6266 : 0xffffff);
      this.label.material.opacity = on ? 0.7 : 1;
    }
    if (this.ring) this.ring.visible = !on;
  }

  // a posição do jogador no espaço da porta: x de lado, z para dentro da sala
  local(p) {
    const a = this.group.rotation.y;
    const dx = p.x - this.spot.x;
    const dz = p.z - this.spot.z;
    return { x: dx * Math.cos(a) - dz * Math.sin(a), z: dx * Math.sin(a) + dz * Math.cos(a) };
  }

  // devolve true quando o jogador ATRAVESSA (porta destrancada, aberta e ele encostado nela)
  update(dt, p) {
    this.t += dt;
    const l = this.local(p);
    const near = Math.abs(l.x) < this.half + 1.2 && l.z < 2.4;
    this.near = near;
    // a porta só abre pelo botão de interagir (pedido do dono, 2026-11-06); aberta, fica aberta
    this.want = (!this.locked && this.opened) || this.forceOpen ? 1 : 0;
    const before = this.open;
    this.open += (this.want - this.open) * Math.min(1, dt * (this.want ? 3.2 : 2.4));
    this.creaked = (before < 0.05 && this.open >= 0.05) || (before > 0.95 && this.open <= 0.95);
    for (const pv of this.leaves) pv.rotation.y = pv.userData.side * this.open * 1.45; // abre para dentro da sala
    if (this.label && !this.locked) this.label.material.opacity = 0.85 + 0.15 * Math.sin(this.t * 3);
    if (this.ring) this.ring.material.opacity = 0.4 + 0.3 * Math.sin(this.t * 4);
    if (this.glow) this.glow.material.opacity += ((this.locked ? 0 : 0.1 + 0.05 * Math.sin(this.t * 2.5)) - this.glow.material.opacity) * Math.min(1, dt * 3);
    if (this.locked) return false;
    if (this.stairs) return false; // a escada: o botão leva direto (Dungeon.interact)
    return this.open > 0.6 && Math.abs(l.x) < this.half + 0.25 && l.z < PASS_Z;
  }

  // alguém atravessa a porta aberta? (o coop local testa cada jogador)
  passes(p) {
    if (this.locked || this.stairs || this.open <= 0.6) return false;
    const l = this.local(p);
    return Math.abs(l.x) < this.half + 0.25 && l.z < PASS_Z;
  }

  // o ponto para onde a seta aponta (na frente da porta)
  target(v = tmp) {
    const a = this.group.rotation.y;
    return v.set(this.spot.x + Math.sin(a) * 0.6, 0, this.spot.z + Math.cos(a) * 0.6);
  }

  dispose() {
    this.w.scene.remove(this.group);
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
  }
}

// a distância do jogador até a porta, para o botão de interagir (de frente para ela, perto)
RoomDoor.prototype.reach = function reach(p) {
  const l = this.local(p);
  if (this.stairs) return Math.hypot(l.x, l.z) < 1.4 ? Math.hypot(l.x, l.z) : Infinity;
  return Math.abs(l.x) < this.half + 0.5 && l.z > -0.2 && l.z < 1.9 ? l.z : Infinity;
};

// GAVETA (pedido do dono, 2026-11-06): nos criados-mudos, aparadores, cômodas e armários das salas. Abre pelo botão de
// interagir e pode ter a CHAVE de uma porta com cadeado, MOEDAS ou nada. Não há aviso de onde está a chave.
export class Drawer {
  // spot: { x, y, z, face } na frente do móvel (face = para onde a gaveta abre)
  constructor(world, spot, content = null) {
    this.w = world;
    this.spot = spot;
    this.content = content; // { kind: 'key' } | { kind: 'coins', amount } | null
    this.opened = false;
    this.k = 0;
    this.pos = new THREE.Vector3(spot.x, 0, spot.z);
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y ?? 0.6, spot.z);
    g.rotation.y = spot.face || 0;
    if (spot.locker) { this.buildLocker(g, content); return; }
    if (spot.pod) { this.buildPod(g, content); return; }
    const map = woodGrainMap();
    const wood = new THREE.MeshToonMaterial({ color: 0x6a4428, map, emissive: 0x24140a, emissiveMap: map });
    const slide = new THREE.Group();
    const front = new THREE.Mesh(woodBlocks([[0.46, 0.17, 0.03, 0, 0, 0, true], [0.38, 0.1, 0.02, 0, 0, 0.016, true]]), wood);
    front.position.z = 0.015;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.34), new THREE.MeshToonMaterial({ color: 0x2a1a10 }));
    box.position.set(0, -0.01, -0.17);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9a7a3a, metalness: 0.7, roughness: 0.35 }));
    knob.position.set(0, 0, 0.055);
    slide.add(front, box, knob);
    if (content && content.kind === 'key') {
      const key = new THREE.Group();
      const km = new THREE.MeshBasicMaterial({ color: 0xe8c050, toneMapped: false });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), km);
      ring.rotation.x = Math.PI / 2;
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.1), km);
      stem.position.z = -0.06;
      key.add(ring, stem);
      key.position.set(0, 0.06, -0.15);
      slide.add(key);
      this.keyMesh = key;
    }
    g.add(slide);
    world.scene.add(g);
    this.group = g;
    this.slide = slide;
  }

  // o ESCANINHO (Escola): dois armários de aço no vão da fileira; o da esquerda guarda o achado e a porta gira na
  // dobradiça. Origem do grupo no chão, na frente da fileira (a frente dos armários fica a +0.105 do ponto)
  buildLocker(g, content) {
    g.position.y = 0;
    const steel = new THREE.MeshToonMaterial({ color: 0x2f4754, emissive: 0x060a0c });
    const dark = new THREE.MeshBasicMaterial({ color: 0x07090b });
    const vent = new THREE.MeshBasicMaterial({ color: 0x101418 });
    const F = 0.105;
    for (const ox of [-0.2, 0.2]) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.9, 0.45), steel);
      body.position.set(ox, 0.95, F - 0.225 - 0.004);
      g.add(body);
    }
    // o vão por dentro (escuro) e a prateleira, que aparecem quando a porta abre
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1.78), dark);
    inside.position.set(-0.2, 0.95, F - 0.002);
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.2), steel);
    shelf.position.set(-0.2, 1.42, F - 0.1);
    g.add(inside, shelf);
    // as portas: a da direita fixa, a da esquerda numa dobradiça na borda de fora
    const door = (parent, x) => {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.8, 0.02), steel);
      d.position.set(x, 0.95, 0);
      parent.add(d);
      for (let k = 0; k < 3; k++) {
        const v = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.015, 0.01), vent);
        v.position.set(x, 1.6 + k * 0.05, 0.012);
        parent.add(v);
      }
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.02), new THREE.MeshStandardMaterial({ color: 0x9aa4aa, metalness: 0.7, roughness: 0.35 }));
      h.position.set(x + 0.15, 1.0, 0.02);
      parent.add(h);
    };
    const fixed = new THREE.Group();
    fixed.position.z = F + 0.01;
    door(fixed, 0.2);
    const hinge = new THREE.Group();
    hinge.position.set(-0.39, 0, F + 0.01);
    door(hinge, 0.19);
    g.add(fixed, hinge);
    this.hinge = hinge;
    this.slide = null;
    if (content && content.kind === 'key') {
      const key = new THREE.Group();
      const km = new THREE.MeshBasicMaterial({ color: 0xe8c050, toneMapped: false });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), km);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.1, 0.012), km);
      stem.position.y = -0.06;
      key.add(ring, stem);
      key.position.set(-0.2, 1.25, F - 0.06); // pendurada embaixo da prateleira
      g.add(key);
      this.keyMesh = key;
    }

    this.w.scene.add(g);
    this.group = g;
  }

  // a CÁPSULA DE LOOT (Torre da TV Varminho; pedido do dono, 2026-11-13: "gavetas customizadas que podem ser cápsulas
  // para serem abertas"): um tubo de vidro baixo com o líquido verde da Torre; ao abrir, a tampa sobe e o líquido escoa
  buildPod(g, content) {
    g.position.y = 0;
    const steel = new THREE.MeshToonMaterial({ color: 0x4a5048, emissive: 0x080a08 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.18, 16), steel);
    base.position.y = 0.09;
    // TUBO ou OVO (dono, 2026-11-14: "as de ovo e as de tubo deveriam ser em pé"): spot.shape força; sem ele, sorteado
    const egg = (this.spot.shape ?? (Math.random() < 0.4 ? 'egg' : 'tube')) === 'egg';
    const glassMat = new THREE.MeshBasicMaterial({ color: 0xbaffd0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
    const glass = new THREE.Mesh(egg ? new THREE.SphereGeometry(0.34, 18, 14) : new THREE.CylinderGeometry(0.26, 0.26, 0.8, 16, 1, true), glassMat);
    if (egg) glass.scale.set(1, 1.35, 1);
    glass.position.y = egg ? 0.62 : 0.58;
    const liquid = new THREE.Mesh(egg ? new THREE.SphereGeometry(0.31, 16, 12) : new THREE.CylinderGeometry(0.24, 0.24, 0.78, 16), new THREE.MeshBasicMaterial({ color: 0x3aff4a, transparent: true, opacity: 0.55, toneMapped: false }));
    if (egg) liquid.scale.set(1, 1.3, 1);
    liquid.position.y = 0.58;
    const lid = new THREE.Group();
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.12, 16), steel);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7aff4a, toneMapped: false }));
    light.position.y = 0.08;
    lid.add(cap, light);
    lid.position.y = 1.04;
    // o brilho verde no chão em volta (acha-se de longe) — some ao abrir
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24), new THREE.MeshBasicMaterial({ color: 0x5aff6a, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.03;
    // EM PÉ (dono, 2026-11-14, revisto: "a maioria das cápsulas, as de ovo e as de tubo, deveriam ser em pé; apenas
    // aquelas que os players deitam na última sala são deitadas"). spot.lying ainda força a deitada
    const body = new THREE.Group();
    body.add(base, glass, liquid, lid);
    const lying = !!this.spot.lying;
    if (lying) {
      body.rotation.z = Math.PI / 2;
      body.position.set(0.55, 0.42, 0);
      for (const lx of [-0.32, 0.32]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.42), steel);
        leg.position.set(lx, 0.06, 0);
        g.add(leg);
      }
      glow.scale.set(1.25, 0.8, 1);
    }
    g.add(body, glow);
    // os CABOS ligados (como na série): da tampa sobem até o forro, atrás; do pé, correm pelo chão até a parede; um deles
    // é o conduíte de transmissão com o brilho verde
    if (!lying) {
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      const cab = new THREE.Group();
      cab.add(makeCable(V(0.08, 1.12, -0.05), V(0.25, 2.5, -1.1), { sag: -0.25, r: 0.03 }));
      cab.add(makeCable(V(-0.1, 1.12, 0), V(-0.35, 2.5, -1.0), { sag: -0.15, r: 0.045, kind: 'conduit', glow: 0x5aff4a }));
      cab.add(makeCable(V(0.2, 0.06, -0.2), V(0.6, 0.02, -1.4), { sag: 0.02, r: 0.03 }));
      cab.add(makeCable(V(-0.18, 0.06, -0.24), V(-0.5, 0.4, -1.45), { sag: 0.2, r: 0.025 }));
      g.add(cab);
      this.cables = cab;
    }
    g.scale.setScalar(1.4); // da altura do peito (1,5 m): visível por cima dos móveis
    this.podGlow = glow;
    this.podBody = body;
    if (content && content.kind === 'key') {
      const km = new THREE.MeshBasicMaterial({ color: 0xe8c050, toneMapped: false });
      const key = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), km);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.1, 0.012), km);
      stem.position.y = -0.06;
      key.add(ring, stem);
      key.position.y = 0.6; // boiando no líquido
      body.add(key);
      this.keyMesh = key;
    }
    this.w.scene.add(g);
    this.group = g;
    this.lid = lid;
    this.liquid = liquid;
    this.podLight = light;
    this.slide = null;
  }

  reach(p) {
    const d = Math.hypot(p.x - this.spot.x, p.z - this.spot.z);
    return !this.opened && d < 1.25 ? d : Infinity;
  }

  open() {
    this.opened = true;
    return this.content;
  }

  update(dt) {
    this.k += ((this.opened ? 1 : 0) - this.k) * Math.min(1, dt * 7);
    if (this.lid) {
      // a tampa sobe e inclina; o líquido escoa; a luz apaga
      this.lid.position.y = 1.04 + this.k * 0.5;
      this.lid.rotation.z = this.k * 0.5;
      this.liquid.scale.y = Math.max(0.02, 1 - this.k);
      this.liquid.position.y = 0.19 + 0.39 * this.liquid.scale.y;
      this.podLight.visible = !this.opened;
      this.podGlow.material.opacity = (1 - this.k) * (0.16 + 0.08 * Math.sin(performance.now() / 300));
    } else if (this.hinge) this.hinge.rotation.y = -this.k * 1.9; // a porta do escaninho gira para fora
    else this.slide.position.z = this.k * 0.26;
    if (this.keyMesh && this.opened) {
      // a chave sobe brilhando e some (foi para o bolso)
      if (!this.keyY0) this.keyY0 = this.keyMesh.position.y;
      this.keyMesh.position.y += dt * 0.6;
      this.keyMesh.rotation.y += dt * 6;
      if (this.keyMesh.position.y > this.keyY0 + 0.6) { this.keyMesh.parent.remove(this.keyMesh); this.keyMesh = null; }
    }
  }

  dispose() {
    this.w.scene.remove(this.group);
    this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }
}

// o AVISO do botão ("E · Abrir"), flutuando em cima do que dá para usar
const PC = new THREE.Vector3();
export class InteractPrompt {
  constructor(world) {
    this.w = world;
    this.key = '';
    this.sprite = null;
    this.layer = 0; // coop local: o aviso só aparece na câmera de quem está perto
  }

  show(pos, y, text) {
    if (text !== this.raw || !this.sprite) {
      this.hide();
      this.raw = text;
      const [btn, pt] = text.split('|');
      const verb = tHud(pt);
      this.key = `${btn}|${verb}`; // o botão de toque lê o verbo daqui (ui/touchControls.js)
      this.sprite = promptSprite(btn, verb);
      this.sprite.material.depthTest = false; // o aviso aparece mesmo atrás do móvel
      this.sprite.renderOrder = 9;
      // com a câmera em cima (sala pequena, câmera virada), o aviso não cresce além do tamanho que tem a 3 m
      this.sprite.onBeforeRender = function (r, s, cam) { const k = Math.min(1, PC.setFromMatrixPosition(cam.matrixWorld).distanceTo(this.position) / 3); this.matrixWorld.compose(this.position, this.quaternion, PC.copy(this.scale).multiplyScalar(k)); };
      if (this.layer) this.sprite.layers.set(this.layer);
      this.w.scene.add(this.sprite);
    }
    this.sprite.position.set(pos.x, y, pos.z);
  }

  // o progresso de SEGURAR (0 = vazio); redesenha só quando muda de degrau (24 degraus)
  progress(k) {
    if (!this.sprite || !this.sprite.userData.redraw) return;
    const q = Math.round(Math.max(0, Math.min(1, k)) * 24);
    if (q === this.sprite.userData.q) return;
    this.sprite.userData.q = q;
    this.sprite.userData.redraw(q / 24);
    const s = 1 + 0.12 * (q / 24); // cresce um pouco enquanto enche
    if (!this.sprite.userData.base) this.sprite.userData.base = this.sprite.scale.clone();
    this.sprite.scale.copy(this.sprite.userData.base).multiplyScalar(s);
  }

  hide() {
    if (!this.sprite) return;
    this.w.scene.remove(this.sprite);
    this.sprite.material.map.dispose();
    this.sprite.material.dispose();
    this.sprite = null;
    this.key = '';
  }
}

// a seta FLUTUANTE (pedido do dono, 2026-11-06: no chão ela sumia): uma seta 3D na altura do peito, ao lado do jogador,
// apontando para o alvo; sempre visível (as paredes e os lutadores não tapam), com um contorno escuro e balançando
export function makeArrow(scene, color) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.55);
  shape.lineTo(0.38, 0.05);
  shape.lineTo(0.16, 0.05);
  shape.lineTo(0.16, -0.45);
  shape.lineTo(-0.16, -0.45);
  shape.lineTo(-0.16, 0.05);
  shape.lineTo(-0.38, 0.05);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: false });
  geo.translate(0, 0, -0.045);
  geo.rotateX(-Math.PI / 2); // deitada, a ponta para −z
  const m = new THREE.Group();
  const body = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, toneMapped: false, depthTest: false, depthWrite: false }));
  const edge = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x0a0608, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  edge.scale.setScalar(1.22);
  edge.renderOrder = 9;
  body.renderOrder = 10;
  m.add(edge, body);
  m.scale.setScalar(0.75);
  m.visible = false;
  m.userData = { k: 0, body, edge };
  scene.add(m);
  return m;
}

// aponta a seta `m` do jogador para `t` (ou some, se t for null ou estiver perto)
export function aimArrow(m, p, t, dt, time, radius = 1.5) {
  const far = t && Math.hypot(t.x - p.x, t.z - p.z) > 1.6;
  const u = m.userData;
  u.k += ((far ? 1 : 0) - u.k) * Math.min(1, dt * 4);
  m.visible = u.k > 0.02;
  if (!m.visible) return;
  if (far) {
    const yaw = Math.atan2(t.x - p.x, t.z - p.z);
    m.rotation.set(0, yaw + Math.PI, 0);
    const bob = Math.sin(time * 3 + radius * 5) * 0.07;
    const push = 0.12 * Math.sin(time * 4); // vai e volta na direção do alvo
    m.position.set(p.x + Math.sin(yaw) * (radius + push), 1.05 + bob, p.z + Math.cos(yaw) * (radius + push));
  }
  u.body.material.opacity = u.k * 0.95;
  u.edge.material.opacity = u.k * 0.6;
}

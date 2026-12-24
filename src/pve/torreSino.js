// A TORRE DE SANTO BERÇO (dono, 2026-12-24: "uma missão simples ligada a torre de santo berço"; secundária, sem recompensa, vale
// conquista). CÂNONE (wiki, ep. 12): o sino da manhã não toca, a porta está aberta, há panos com sangue e restos de cristal
// verde embaixo da cama do Porteiro, e lá em cima papéis com a espiral. No jogo: a porta só se abre depois de olhar a Torre;
// dentro, três pistas para achar (sem "!": achar é a graça) e, com as três, o Ferreiro para ouvir.
// PROPOSTA: a planta das duas salas, a corda amarrada no sino e as falas (o Ferreiro é o pai do Porteiro e disfarça).
import * as THREE from 'three';
import { INTERIORS } from './vilaInteriors.js';
import { tPhrase } from '../i18n/index.js';

const tv = (s) => tPhrase('sb3.', s);
export const PISTAS = ['cama', 'sino', 'papeis'];
const LOOK = { cama: 'Olhar embaixo da cama', sino: 'Olhar o sino', papeis: 'Olhar os papéis' };
const TASK = { find: 'Descubra por que o sino não tocou', tell: 'Conte ao Ferreiro o que viram na Torre' };

export class Torre {
  constructor(vila) {
    this.v = vila;
    this.d = vila.d;
    const run = this.d.run;
    this.seen = new Set((run && run.santoBercoTorre) || []);
    this.told = !!(run && run.santoBercoTorreContada);
  }

  // as passagens e as pistas (entram em vila.people)
  people(door) {
    const T = INTERIORS.torre, A = INTERIORS.torre_alto;
    const flat = (p) => new THREE.Vector3(p.x, 0, p.z);
    return [
      { id: 'torre_porta', place: 'vila', name: 'a Torre', pos: door, passage: 'enter', to: 'torre' },
      { id: 'torre_saida', place: 'torre', name: 'a porta', pos: flat(T.door), passage: 'exit' },
      { id: 'torre_sobe', place: 'torre', name: 'a escada', pos: flat(T.spots.sobe), passage: 'stair', to: 'torre_alto', text: 'Subir a escada' },
      { id: 'torre_desce', place: 'torre_alto', name: 'a escada', pos: flat(A.spots.desce), passage: 'stair', to: 'torre', spot: T.spots.volta, text: 'Descer a escada' },
      ...PISTAS.map((id) => {
        const R = id === 'cama' ? T : A;
        return { id: `pista_${id}`, clue: id, place: id === 'cama' ? 'torre' : 'torre_alto', name: '', pos: flat(R.spots[id]), look: true, text: LOOK[id] };
      }),
    ];
  }

  open() { return this.v.explored.has('torre'); } // a porta só chama depois de olhar a Torre por fora
  all() { return PISTAS.every((p) => this.seen.has(p)); }
  ready() { return this.all() && !this.told; }

  available(n) {
    if (n.id === 'torre') return !this.open();
    if (n.id === 'torre_porta') return this.open();
    return true;
  }

  task() {
    const T = this.v.tasks;
    if (!T || !this.open()) return;
    const find = tv(TASK.find);
    const text = this.told ? find : this.all() ? tv(TASK.tell) : `${find} (${this.seen.size}/${PISTAS.length})`;
    const q = T.tasks.find((x) => x.id === 'sb_vila_torre');
    if (q) q.text = text; else T.add({ id: 'sb_vila_torre', text, kind: 'optional' });
    if (this.told) T.complete('sb_vila_torre');
    if (T.render) T.render();
  }

  // uma pista vista (a conversa dela acabou)
  found(id) {
    if (this.seen.has(id)) return;
    this.seen.add(id);
    const run = this.d.run;
    if (run) { run.santoBercoTorre = [...this.seen]; if (this.d.onCheckpoint) this.d.onCheckpoint(); }
    if (this.d.audio) this.d.audio.play('confirm');
    this.d.hud.callout(`${tv('PISTA')} ${this.seen.size}/${PISTAS.length}`, '#c8b0ff');
    this.task();
  }

  tell() {
    if (this.told) return;
    this.told = true;
    const run = this.d.run;
    if (run) { run.santoBercoTorreContada = true; if (this.d.onCheckpoint) this.d.onCheckpoint(); }
    this.task();
  }
}

// ---------------------------------------------------------------- AS SALAS (chamadas por vilaInteriors.createInterior)
// a folha com a ESPIRAL desenhada a carvão, cada vez mais apertada
function spiralPaper(seed) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = ['#e9dfc4', '#ddd0ae', '#efe7d2'][seed % 3];
  x.fillRect(0, 0, 128, 128);
  x.strokeStyle = 'rgba(24,18,16,0.88)';
  x.lineCap = 'round';
  const turns = 3 + (seed % 3);
  for (let pass = 0; pass < 3; pass++) {
    x.lineWidth = 2.2 + pass;
    x.globalAlpha = 0.55;
    x.beginPath();
    for (let i = 0; i <= 160; i++) {
      const k = i / 160, a = k * turns * Math.PI * 2 + seed, r = 3 + k * 50 + Math.sin(i * 1.7 + pass * 2 + seed) * 1.6;
      const px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r;
      if (i) x.lineTo(px, py); else x.moveTo(px, py);
    }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: THREE.DoubleSide });
}

const palette = ({ mat, wood, stone, metal, cloth }) => ({
  a: stone(0x77736b), b: stone(0x625e57), back: mat(0x3b3936), floor: wood(0x5a4330), floor2: wood(0x4c3827), beam: wood(0x33231a), wood: wood(0x7a5634),
  door: wood(0x4e3420), iron: metal(0x34363a, { metalness: 0.6, roughness: 0.45 }), bronze: metal(0x9a6a2c, { metalness: 0.65, roughness: 0.38 }), rope: mat(0xb89a68),
  sheet: mat(0xd8cfba, { map: cloth() }), blanket: mat(0x4a5f52, { map: cloth() }), blood: mat(0x6a1210, { roughness: 0.55 }), rag: mat(0xcabfa6, { map: cloth() }),
  green: new THREE.MeshStandardMaterial({ color: 0x3fd07a, emissive: 0x1f9a50, emissiveIntensity: 1.1, roughness: 0.25 }),
  wax: mat(0xefe2c0), flame: new THREE.MeshStandardMaterial({ color: 0xffd48a, emissive: 0xffb84a, emissiveIntensity: 2 }),
});

// O TÉRREO: o quarto do Porteiro. A cama no canto, com os panos e os cacos verdes meio puxados para fora
export function buildTorre(ctx, arena, kit) {
  const { g, box, cyl, lathe, solid, flicker, HW, HD, R } = ctx;
  const W = R.w, D = R.d, H = R.h, M = palette(kit);
  box(W, 0.1, D, M.floor, 0, -0.05, 0);
  for (let i = 0; i < 11; i++) box(W - 0.1, 0.02, 0.7, i % 2 ? M.floor2 : M.floor, 0, 0.01, -HD + 0.4 + i * 0.74);
  const S = { a: M.a, b: M.b, back: M.back };
  arena.wall(ctx, S, W, 0, -HD, 0, 0, -1);
  arena.wall(ctx, S, D, -HW, 0, Math.PI / 2, -1, 0);
  arena.wall(ctx, S, D, HW, 0, Math.PI / 2, 1, 0);
  arena.wall(ctx, S, W, 0, HD, 0, 0, 1, (u, y) => Math.abs(u) < 0.95 && y < 2.6);
  arena.doorway(ctx, M);
  box(W, 0.12, D, M.beam, 0, H + 0.06, 0);
  for (let i = 0; i < 4; i++) box(W, 0.26, 0.26, M.beam, 0, H - 0.13, -HD + 1 + i * 2);
  // A CAMA (canto noroeste), a cabeceira na parede do fundo
  const bx = -HW + 1.15, bz = -HD + 1.55;
  for (const [x, z, h] of [[-0.62, -1.15, 1.15], [0.62, -1.15, 1.15], [-0.62, 1.15, 0.75], [0.62, 1.15, 0.75]]) box(0.12, h, 0.12, M.beam, bx + x, h / 2, bz + z);
  box(1.2, 0.5, 0.08, M.wood, bx, 0.85, bz - 1.15);
  box(1.2, 0.16, 2.3, M.wood, bx, 0.44, bz);
  box(1.1, 0.16, 2.2, M.sheet, bx, 0.6, bz);
  box(1.18, 0.08, 1.3, M.blanket, bx, 0.7, bz + 0.45);
  box(0.12, 0.34, 1.3, M.blanket, bx + 0.6, 0.55, bz + 0.45);
  box(0.8, 0.14, 0.42, M.rag, bx, 0.74, bz - 0.8, 0.06);
  solid(bx, bz, 0.72, 1.3, 0.9);
  // embaixo dela, puxados para fora: os PANOS COM SANGUE e os restos de CRISTAL VERDE
  for (const [x, z, w, d, ry, m] of [[0.95, 0.1, 0.62, 0.44, 0.4, M.rag], [1.12, 0.42, 0.5, 0.36, -0.5, M.rag], [0.98, 0.12, 0.4, 0.25, 0.7, M.blood], [1.16, 0.44, 0.28, 0.2, -0.2, M.blood], [0.85, 0.62, 0.3, 0.2, 0.2, M.blood]]) box(w, 0.035, d, m, bx + x, m === M.blood ? 0.075 : 0.045, bz + z, ry);
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.05 + (i % 3) * 0.025, 0), M.green);
    c.position.set(bx + 0.78 + (i % 4) * 0.19, 0.07, bz - 0.3 + ((i * 5) % 7) * 0.17);
    c.rotation.set(i, i * 2.1, 0);
    c.scale.y = 1.7;
    g.add(c);
  }
  const glow = new THREE.PointLight(0x5affa0, 1.4, 2.6, 1.6);
  glow.position.set(bx + 1.0, 0.35, bz + 0.2);
  g.add(glow);
  // A ESCADA para o sino, encostada na parede leste, com corrimão
  for (let i = 0; i < 11; i++) box(1.15, 0.12, 0.42, i % 2 ? M.wood : M.floor2, HW - 0.85, 0.28 + i * 0.34, 1.6 - i * 0.42);
  for (const x of [HW - 0.26, HW - 1.44]) { const s = box(0.1, 0.24, 5.6, M.beam, x, 1.95, -0.5); s.rotation.x = 0.68; }
  for (let i = 0; i < 5; i++) box(0.07, 0.95, 0.07, M.beam, HW - 1.44, 0.85 + i * 0.68, 1.5 - i * 0.84);
  solid(HW - 0.85, -0.6, 0.65, 2.3, 4);
  // a CORDA DO SINO, que desce pelo teto… e acaba num nó alto demais para a mão
  const rope = cyl(0.03, 0.03, 1.5, M.rope, 0.6, H - 0.75, -HD + 1.2, 7);
  rope.rotation.z = 0.03;
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.08, 0.03, 40, 6), M.rope);
  knot.position.set(0.58, H - 1.5, -HD + 1.2);
  g.add(knot);
  // a mesa com a vela, o caderno das horas e a banqueta; o baú; o casaco e o lampião no gancho
  box(1.3, 0.08, 0.75, M.wood, -HW + 1.1, 0.78, 1.7);
  for (const [x, z] of [[-0.55, -0.28], [0.55, -0.28], [-0.55, 0.28], [0.55, 0.28]]) box(0.08, 0.76, 0.08, M.beam, -HW + 1.1 + x, 0.38, 1.7 + z);
  box(0.36, 0.05, 0.28, M.beam, -HW + 1.0, 0.845, 1.75, 0.2); box(0.32, 0.04, 0.25, M.wax, -HW + 1.0, 0.875, 1.75, 0.2);
  lathe([[0, 0], [0.09, 0], [0.09, 0.02], [0.03, 0.03], [0.028, 0.2], [0, 0.2]], M.wax, -HW + 1.5, 0.82, 1.55, 8);
  lathe([[0, 0], [0.02, 0.03], [0, 0.09]], M.flame, -HW + 1.5, 1.03, 1.55, 6);
  solid(-HW + 1.1, 1.7, 0.7, 0.42, 0.9);
  lathe([[0, 0], [0.2, 0], [0.22, 0.05], [0, 0.06]], M.wood, -HW + 1.9, 0.44, 2.3, 12);
  for (let q = 0; q < 3; q++) cyl(0.024, 0.03, 0.46, M.beam, -HW + 1.9 + Math.sin(q * 2.09) * 0.14, 0.22, 2.3 + Math.cos(q * 2.09) * 0.14, 6);
  box(0.95, 0.5, 0.55, M.wood, 1.0, 0.25, -HD + 0.75); box(1.0, 0.12, 0.6, M.beam, 1.0, 0.55, -HD + 0.75);
  for (const x of [0.7, 1.3]) box(0.06, 0.64, 0.62, M.iron, x, 0.31, -HD + 0.75);
  solid(1.0, -HD + 0.75, 0.55, 0.35, 0.7);
  box(0.5, 0.95, 0.14, M.blanket, -0.6, 1.55, -HD + 0.36); box(0.16, 0.7, 0.12, M.blanket, -0.92, 1.6, -HD + 0.36); box(0.16, 0.7, 0.12, M.blanket, -0.28, 1.6, -HD + 0.36);
  const candle = new THREE.PointLight(0xffb060, 7, 8, 1.5);
  candle.position.set(-HW + 1.6, 1.5, 1.4);
  g.add(candle);
  flicker.push((t) => { candle.intensity = 6.6 + Math.sin(t * 8.3) * 0.7 + Math.sin(t * 3.1) * 0.5; glow.intensity = 1.2 + 0.4 * Math.sin(t * 1.7); });
  g.add(new THREE.HemisphereLight(0xe6ecf0, 0x3a3028, 1.5));
  g.add(new THREE.AmbientLight(0x5a5650, 0.6));
}

// O ALTO DA TORRE: aberto para a mata e para a névoa, o sino grande no meio e a espiral desenhada por toda parte
export function buildTorreAlto(ctx, arena, kit) {
  const { g, box, cyl, lathe, solid, flicker, HW, HD, R } = ctx;
  const W = R.w, D = R.d, H = R.h, M = palette(kit);
  box(W, 0.1, D, M.floor, 0, -0.05, 0);
  for (let i = 0; i < 11; i++) box(W - 0.1, 0.02, 0.7, i % 2 ? M.floor2 : M.floor, 0, 0.01, -HD + 0.4 + i * 0.74);
  // o parapeito de pedra, os quatro pilares e o telhado de quatro águas
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) for (let r = 0; r < 3; r++) {
      const u = -HW + 0.5 + i * (W / 8) + (r % 2 ? 0.2 : 0);
      box(0.95, 0.34, 0.36, (i + r) % 3 ? M.a : M.b, Math.min(HW - 0.4, u), 0.17 + r * 0.35, s * HD);
      box(0.36, 0.34, 0.95, (i + r) % 3 ? M.b : M.a, s * HW, 0.17 + r * 0.35, Math.min(HD - 0.4, u));
    }
    box(W + 0.5, 0.1, 0.5, M.b, 0, 1.1, s * HD); box(0.5, 0.1, D + 0.5, M.b, s * HW, 1.1, 0);
    for (const q of [-1, 1]) box(0.55, H, 0.55, M.a, s * HW, H / 2, q * HD);
    box(W, 0.3, 0.3, M.beam, 0, H - 0.1, s * HD); box(0.3, 0.3, D, M.beam, s * HW, H - 0.1, 0);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(W * 0.8, 2.6, 4, 1, true), M.beam);
  roof.material = M.beam.clone(); roof.material.side = THREE.DoubleSide;
  roof.position.set(0, H + 1.3, 0); roof.rotation.y = Math.PI / 4;
  g.add(roof);
  // O SINO, na trave: bronze, com o badalo preso por uma corda amarrada na viga (ninguém tocou hoje)
  box(W, 0.36, 0.36, M.beam, 0, H - 0.15, 0);
  box(0.5, 0.3, 0.3, M.iron, 0, H - 0.4, 0);
  lathe([[0, 1.25], [0.3, 1.24], [0.4, 1.1], [0.44, 0.7], [0.52, 0.35], [0.72, 0.06], [0.76, 0], [0.66, 0.02], [0.46, 0.36], [0.38, 0.7], [0.3, 1.08], [0, 1.12]], M.bronze, 0, H - 1.8, 0, 28);
  for (const [r, y] of [[0.455, 0.72], [0.56, 0.32], [0.41, 1.02]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 6, 28), M.bronze); t.rotation.x = Math.PI / 2; t.position.set(0, H - 1.8 + y, 0); g.add(t); }
  cyl(0.03, 0.03, 0.9, M.iron, 0.12, H - 1.5, 0, 7).rotation.z = 0.25;
  { const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 9), M.iron); b.position.set(0.24, H - 1.92, 0); g.add(b); }
  { const r = cyl(0.025, 0.025, 2.0, M.rope, 1.12, H - 1.1, 0, 6); r.rotation.z = -0.83; } // do badalo até a viga: preso
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.026, 6, 14), M.rope); t.position.set(1.86 + i * 0.05, H - 0.42, 0); t.rotation.y = Math.PI / 2; g.add(t); }
  // o alçapão da escada (canto sudeste) com a borda de madeira
  box(1.3, 0.03, 1.5, new THREE.MeshBasicMaterial({ color: 0x050403 }), HW - 1.3, 0.03, HD - 1.4);
  for (const s of [-1, 1]) { box(1.5, 0.1, 0.12, M.beam, HW - 1.3, 0.06, HD - 1.4 + s * 0.78); box(0.12, 0.1, 1.6, M.beam, HW - 1.3 + s * 0.68, 0.06, HD - 1.4); }
  // OS PAPÉIS com a espiral: espalhados no chão do canto noroeste, pregados no pilar e empilhados na caixa
  const papers = [0, 1, 2, 3, 4].map(spiralPaper);
  const leaf = (m, w, h, x, y, z, rx, ry, rz) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, rz, 'YXZ'); p.receiveShadow = true; g.add(p); };
  for (let i = 0; i < 17; i++) leaf(papers[i % 5], 0.42, 0.42, -HW + 0.8 + ((i * 7) % 11) * 0.23, 0.035 + i * 0.002, -HD + 0.8 + ((i * 5) % 9) * 0.27, -Math.PI / 2, 0, i * 1.3);
  for (let i = 0; i < 5; i++) leaf(papers[i], 0.36, 0.36, -HW + 0.285, 1.35 + i * 0.4, -HD + ((i % 2) - 0.5) * 0.12, 0, Math.PI / 2, (i - 2) * 0.09);
  box(0.8, 0.55, 0.6, M.wood, -HW + 1.0, 0.28, -HD + 0.9, 0.3);
  for (let i = 0; i < 3; i++) leaf(papers[i + 1], 0.4, 0.4, -HW + 0.95 + i * 0.05, 0.565 + i * 0.006, -HD + 0.9, -Math.PI / 2, 0, i * 0.5);
  solid(-HW + 1.0, -HD + 0.9, 0.5, 0.4, 0.7);
  // a lanterna que fica acesa a noite inteira
  box(0.5, 0.08, 0.5, M.iron, HW - 0.8, 1.2, -HD + 0.8); cyl(0.05, 0.08, 1.2, M.iron, HW - 0.8, 0.6, -HD + 0.8, 8);
  lathe([[0, 0], [0.18, 0.02], [0.2, 0.3], [0.14, 0.44], [0, 0.46]], M.flame, HW - 0.8, 1.26, -HD + 0.8, 10);
  lathe([[0.02, 0.2], [0.26, 0], [0, 0]], M.iron, HW - 0.8, 1.72, -HD + 0.8, 10);
  solid(HW - 0.8, -HD + 0.8, 0.3, 0.3, 1.8);
  const lamp = new THREE.PointLight(0xffc070, 4, 6, 1.6);
  lamp.position.set(HW - 1.1, 1.6, -HD + 1.1);
  g.add(lamp);
  flicker.push((t) => { lamp.intensity = 3.8 + Math.sin(t * 6.1) * 0.4; });
  // lá embaixo: as copas da mata saindo da névoa
  const tree = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 6, 6), new THREE.MeshStandardMaterial({ color: 0x24443a, roughness: 1 }), 150);
  const q = new THREE.Object3D();
  for (let i = 0; i < 150; i++) {
    const a = i * 2.39996, r = 10 + Math.sqrt(i) * 2.1, k = 0.7 + ((i * 37) % 10) / 14;
    q.position.set(Math.cos(a) * r, -3.6 - r * 0.05 + ((i * 13) % 7) * 0.4, Math.sin(a) * r); q.scale.set(k, k * 1.2, k); q.updateMatrix(); tree.setMatrixAt(i, q.matrix);
  }
  tree.userData.solo = true; tree.frustumCulled = false;
  g.add(tree);
  const mist = new THREE.Mesh(new THREE.CircleGeometry(70, 40), new THREE.MeshBasicMaterial({ color: 0x8b9c99, transparent: true, opacity: 0.72, depthWrite: false }));
  mist.rotation.x = -Math.PI / 2; mist.position.y = -7.2; mist.userData.solo = true;
  g.add(mist);
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.1);
  sun.position.set(6, 9, 5); sun.target.position.set(0, 0, 0);
  g.add(sun, sun.target);
  g.add(new THREE.HemisphereLight(0xdfeaf2, 0x5a544a, 1.15));
}

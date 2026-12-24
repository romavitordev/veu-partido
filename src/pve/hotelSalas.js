// AS DUAS SALAS DO HOTEL de Santo Berço (a missão: pve/hotel.js; chamadas por vilaInteriors.createInterior).
// CÂNONE (as artes da wiki, O Hoteleiro e a Luz Dourada, só olhadas): o saguão de laje com o tapete persa, o balcão comprido à
// direita com o livro e as chaves, a roda de poltronas vermelhas à esquerda, os quatro retratos dos donos na parede oeste e
// castiçais por todo lado; em cima, o corredor estreito de tábua fina, quartos com baú, armário e estante vazia, e a porta de
// vidro da sacada no fim. PROPOSTA: as medidas, a bagunça dos quartos e o buraco no assoalho.
import * as THREE from 'three';

export const QUARTOS = ['101', '102', '103', '104', '105'];
export const ARRUMAR = ['101', '102', '103'];
const QX = { 101: -8, 102: -4, 103: 0, 104: 4, 105: 8 }; // o centro de cada quarto (4 m de largura)
const TAB = 1.5, VAO = 0.72; // a divisória do corredor (z) e meia porta
export const quartoX = (id) => QX[id];

const canvas = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

// o TAPETE PERSA: barras em volta, o medalhão no meio e a florzinha repetida
function persa(a, b, c) {
  return canvas(256, 360, (x, w, h) => {
    x.fillStyle = a; x.fillRect(0, 0, w, h);
    const barra = (m, l, cor) => { x.strokeStyle = cor; x.lineWidth = l; x.strokeRect(m, m, w - m * 2, h - m * 2); };
    barra(9, 6, c); barra(24, 16, b); barra(38, 3, c);
    const flor = (px, py, r, cor) => { x.fillStyle = cor; for (let i = 0; i < 6; i++) { const q = (i / 6) * 6.283; x.beginPath(); x.ellipse(px + Math.cos(q) * r, py + Math.sin(q) * r, r * 0.62, r * 0.36, q, 0, 7); x.fill(); } x.fillStyle = a; x.beginPath(); x.arc(px, py, r * 0.36, 0, 7); x.fill(); };
    for (let i = 0; i < 9; i++) { flor(24 + i * 26, 24, 5, c); flor(24 + i * 26, h - 24, 5, c); }
    for (let i = 1; i < 12; i++) { flor(24, 24 + i * 26, 5, c); flor(w - 24, 24 + i * 26, 5, c); }
    for (let i = 0; i < 6; i++) for (let k = 0; k < 9; k++) flor(58 + i * 28 + (k % 2) * 14, 60 + k * 30, 4, b);
    for (const [r, cor] of [[74, b], [66, a], [58, c], [50, b], [26, a], [18, c]]) { x.fillStyle = cor; x.beginPath(); for (let i = 0; i <= 64; i++) { const q = (i / 64) * 6.283, k = r * (1 + 0.1 * Math.cos(q * 8)); x.lineTo(w / 2 + Math.cos(q) * k * 0.82, h / 2 + Math.sin(q) * k * 1.25); } x.fill(); }
    flor(w / 2, h / 2, 9, a);
    x.globalAlpha = 0.09; for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect((i * 97) % w, (i * 57) % h, 2, 1); } // o gasto do pano
  });
}

// OS QUATRO DONOS (cânone): 1 Mick Vultz, de barba fechada e roupa avermelhada; 2 de pele muito escura, gordinho, cabelo raspado
// dos lados, sorriso bom; 3 careca com a cicatriz e sobrancelha grossa, roupa escura; 4 o de agora, mais novo, sorrindo muito
const DONOS = [
  { pele: '#c49a7a', roupa: '#6e2f2a', cabelo: '#3a2a20', barba: 1, boca: -1, rosto: [40, 54] },
  { pele: '#3a3638', roupa: '#4a5a4c', cabelo: '#121012', topo: 1, boca: 2, rosto: [48, 52] },
  { pele: '#8d9298', roupa: '#22232a', cabelo: null, cicatriz: 1, sobra: 1, boca: 0, rosto: [42, 56] },
  { pele: '#9aa0a8', roupa: '#6a4a34', cabelo: '#5a4634', boca: 3, novo: 1, rosto: [40, 52] },
];
function retrato(i) {
  const D = DONOS[i];
  return canvas(256, 320, (x, w, h) => {
    const f = x.createRadialGradient(110, 120, 20, 128, 160, 220);
    f.addColorStop(0, '#6b5a40'); f.addColorStop(1, '#1f1812'); x.fillStyle = f; x.fillRect(0, 0, w, h);
    const [rx, ry] = D.rosto, cx = 128, cy = 138;
    const el = (px, py, a, b, cor, q = 0) => { x.fillStyle = cor; x.beginPath(); x.ellipse(px, py, a, b, q, 0, 7); x.fill(); };
    x.fillStyle = D.roupa; x.beginPath(); x.moveTo(22, h); x.quadraticCurveTo(34, 226, 100, 212); x.lineTo(156, 212); x.quadraticCurveTo(222, 226, 234, h); x.fill();
    x.fillStyle = '#e0d6c0'; x.beginPath(); x.moveTo(104, 210); x.lineTo(128, 262); x.lineTo(152, 210); x.fill();
    x.fillStyle = D.pele; x.fillRect(106, 172, 44, 46);
    for (const s of [-1, 1]) el(cx + s * (rx + 2), cy + 4, 8, 13, D.pele);
    if (D.cabelo && !D.topo) el(cx, cy - 16, rx + 8, ry - 2, D.cabelo);
    el(cx, cy, rx, ry, D.pele);
    if (D.topo) { x.fillStyle = D.cabelo; x.beginPath(); x.ellipse(cx, cy - ry + 14, rx * 0.72, 24, 0, Math.PI, 0); x.fill(); }
    if (D.cabelo && !D.topo) { x.fillStyle = D.cabelo; x.beginPath(); x.ellipse(cx, cy - ry + 12, rx * 0.96, 20, 0, Math.PI, 0); x.fill(); }
    if (D.barba) { x.fillStyle = D.cabelo; x.beginPath(); x.ellipse(cx, cy + 16, rx * 0.98, ry * 0.74, 0, 0, Math.PI); x.fill(); el(cx, cy + 14, rx * 0.62, 12, D.cabelo); }
    // a luz de um lado e a sombra do outro
    x.save(); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.clip();
    const g = x.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, 'rgba(255,230,190,0.28)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.42)'); x.fillStyle = g; x.fillRect(60, 60, 140, 160); x.restore();
    for (const s of [-1, 1]) {
      el(cx + s * 16, cy - 4, 7, D.novo ? 6 : 4.4, i > 1 ? '#0a0a0c' : '#e9e2d4'); if (i < 2) el(cx + s * 16, cy - 4, 3.2, 3.6, '#1a1210');
      x.strokeStyle = D.cabelo || '#2a2826'; x.lineWidth = D.sobra ? 8 : 4; x.beginPath(); x.moveTo(cx + s * 6, cy - 15); x.quadraticCurveTo(cx + s * 16, cy - 21 + (D.sobra ? 4 : 0), cx + s * 27, cy - 15); x.stroke();
    }
    x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx + 2, cy - 2); x.quadraticCurveTo(cx + 10, cy + 12, cx, cy + 15); x.stroke();
    x.strokeStyle = '#3a1a16'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(cx - 14, cy + 28 - D.boca); x.quadraticCurveTo(cx, cy + 28 + D.boca * 4, cx + 14, cy + 28 - D.boca); x.stroke();
    if (D.novo) { x.fillStyle = '#e8e0d0'; x.beginPath(); x.moveTo(cx - 13, cy + 26); x.quadraticCurveTo(cx, cy + 40, cx + 13, cy + 26); x.fill(); }
    if (D.cicatriz) { x.strokeStyle = '#5a4a4a'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 24, cy - 48); x.lineTo(cx - 8, cy - 22); x.stroke(); }
    x.globalAlpha = 0.14; for (let k = 0; k < 500; k++) { x.fillStyle = k % 3 ? '#1a100a' : '#f0e0c0'; x.fillRect((k * 71) % w, (k * 131) % h, 7, 1.4); } // a pincelada
  });
}

const paleta = ({ mat, wood, stone, metal, cloth }) => ({
  a: wood(0x8a6e52), b: wood(0x7f644a), back: wood(0x4a3626), beam: wood(0x2f1f14), wood: wood(0x7f5534), top: wood(0x94633c), door: wood(0x5a3b26), fino: wood(0xa08468), fino2: wood(0x94795e),
  laje: stone(0x8b857a), laje2: stone(0x777268), rodape: stone(0x5c584f), tabua: wood(0x7c6048), tabua2: wood(0x70563f), iron: metal(0x2f3134, { metalness: 0.6, roughness: 0.45 }), brass: metal(0xb4843c, { metalness: 0.6, roughness: 0.36 }),
  couro: mat(0x8e2a26, { map: cloth(), roughness: 0.62 }), couro2: mat(0x6e1f1e, { map: cloth(), roughness: 0.7 }), wax: mat(0xefe2c0), papel: mat(0xe8dcc0), livro: mat(0x3d5a52, { map: cloth() }), livro2: mat(0x7a3a30, { map: cloth() }),
  sheet: mat(0xe0d8c6, { map: cloth() }), sujo: mat(0xb0a68c, { map: cloth() }), colcha: { 101: mat(0x4a6a8a, { map: cloth() }), 102: mat(0x6b7a4a, { map: cloth() }), 103: mat(0x8a3a34, { map: cloth() }), 104: mat(0x6a5a80, { map: cloth() }), 105: mat(0x50707a, { map: cloth() }) },
  po: mat(0x9c9484, { roughness: 1 }), teia: new THREE.MeshBasicMaterial({ color: 0xd8dcd8, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), vidro: mat(0x5a7a5a, { roughness: 0.15, transparent: true, opacity: 0.75 }), breu: new THREE.MeshBasicMaterial({ color: 0x050403 }),
});
const fogo = () => new THREE.MeshStandardMaterial({ color: 0xffd48a, emissive: 0xffb84a, emissiveIntensity: 2 });

// as luzes guardam a força de dia e a da noite; o número delas não muda (acender uma luz nova recompilaria os materiais)
function luzes(ctx, arena, { hemi, amb }) {
  const L = [];
  const H = new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]), A = new THREE.AmbientLight(amb[0], amb[1]);
  ctx.g.add(H, A);
  arena.noite = false;
  arena.chama = fogo();
  arena.setNight = (on) => {
    arena.noite = on;
    H.color.setHex(on ? 0x7f95c8 : hemi[0]); H.groundColor.setHex(on ? 0x14141c : hemi[1]); H.intensity = on ? (hemi[3] ?? 0.42) : hemi[2];
    A.color.setHex(on ? 0x3a4460 : amb[0]); A.intensity = on ? 0.5 : amb[1];
    arena.chama.emissiveIntensity = on ? 0.7 : 2;
    arena.aoAnoitecer?.(on);
  };
  ctx.flicker.push((t) => { for (const l of L) l.o.intensity = (arena.noite ? l.n : l.d) * (1 + Math.sin(t * 7.3 + l.k) * 0.05 + Math.sin(t * 2.9 + l.k * 2) * 0.05); });
  return (x, y, z, cor, dia, noite, alcance = 8) => {
    const o = new THREE.PointLight(cor, dia, alcance, 1.5);
    o.position.set(x, y, z); ctx.g.add(o);
    L.push({ o, d: dia, n: noite, k: x * 1.7 + z });
    return o;
  };
}

// o castiçal de pé, de três braços
function castical(ctx, M, chama, x, z) {
  const { box, lathe, cyl } = ctx;
  lathe([[0, 0], [0.2, 0], [0.2, 0.03], [0.05, 0.08], [0.028, 0.2], [0.045, 0.62], [0.022, 0.7], [0.03, 1.42], [0, 1.45]], M.brass, x, 0, z, 10);
  box(0.5, 0.03, 0.03, M.brass, x, 1.36, z);
  for (const s of [-1, 0, 1]) {
    lathe([[0, 0], [0.06, 0.01], [0.07, 0.04], [0, 0.03]], M.brass, x + s * 0.24, 1.42, z, 8);
    cyl(0.024, 0.028, 0.18 + (s ? 0 : 0.05), M.wax, x + s * 0.24, 1.55, z, 7);
    lathe([[0, 0], [0.019, 0.03], [0, 0.085]], chama, x + s * 0.24, 1.65 + (s ? 0 : 0.02), z, 6);
  }
  ctx.solid(x, z, 0.16, 0.16, 1.6);
}

// ============================================================================================ O SAGUÃO (sala 16 × 13)
export function buildHotel(ctx, arena, kit) {
  const { g, box, cyl, lathe, solid, HW, HD, R } = ctx;
  const W = R.w, D = R.d, H = R.h, M = paleta(kit);
  const luz = luzes(ctx, arena, { hemi: [0xfff0dc, 0x4a3c30, 1.5, 1.15], amb: [0x8a7a68, 0.7] });
  box(W, 0.1, D, M.laje2, 0, -0.06, 0);
  for (let i = 0; i < 16; i++) for (let k = 0; k < 13; k++) box(0.97, 0.03, 0.97, (i * 7 + k * 5) % 3 ? M.laje : M.laje2, -HW + 0.5 + i, 0.002, -HD + 0.5 + k); // as lajes
  const P = { a: M.a, b: M.b, back: M.back }, curso = { rows: 1, step: 0.4, depth: 0.3 };
  arena.wall(ctx, P, W, 0, -HD, 0, 0, -1, null, curso);
  arena.wall(ctx, P, D, -HW, 0, Math.PI / 2, -1, 0, null, curso);
  arena.wall(ctx, P, D, HW, 0, Math.PI / 2, 1, 0, null, curso);
  arena.wall(ctx, P, W, 0, HD, 0, 0, 1, (u) => Math.abs(u) < 0.95, curso);
  box(2.3, H - 2.6, 0.3, M.a, 0, 2.6 + (H - 2.6) / 2, HD);
  for (const [w, x, z, ry] of [[W, 0, -HD + 0.2, 0], [D, -HW + 0.2, 0, Math.PI / 2], [D, HW - 0.2, 0, Math.PI / 2]]) { box(w, 0.42, 0.12, M.beam, x, 0.21, z, ry); box(w, 0.12, 0.16, M.beam, x, 1.15, z, ry); box(w, 0.18, 0.2, M.beam, x, H - 0.4, z, ry); }
  const porta = arena.doorway(ctx, M);
  // TETO: as tábuas de cima com o lugar por onde o assoalho cede (as tábuas de lá saem na noite)
  box(W, 0.12, D, M.beam, 0, H + 0.06, 0);
  for (let i = 0; i < 6; i++) box(W, 0.26, 0.24, M.beam, 0, H - 0.13, -HD + 1 + i * 2.2);
  // o TAPETE PERSA no meio, com a franja
  const tapete = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6.2), new THREE.MeshStandardMaterial({ map: persa('#6a2222', '#22364a', '#c8a468'), roughness: 1 }));
  tapete.rotation.x = -Math.PI / 2; tapete.position.set(-0.4, 0.035, 0.6); tapete.receiveShadow = true; g.add(tapete);
  for (const s of [-1, 1]) for (let i = 0; i < 34; i++) box(0.03, 0.008, 0.12, M.wax, -2.5 + i * 0.128, 0.026, 0.6 + s * 3.15);

  // O BALCÃO comprido (direita): almofadas, o tampo, o livro de hóspedes, a campainha, as chaves e a prateleira atrás
  const cx = 4.6, cz = -1.2, cl = 5.6;
  box(0.7, 1.02, cl, M.wood, cx, 0.51, cz); box(0.9, 0.08, cl + 0.2, M.top, cx, 1.06, cz); box(0.78, 0.1, cl + 0.06, M.beam, cx, 0.05, cz);
  for (let i = 0; i < 5; i++) { box(0.05, 0.74, 0.94, M.a, cx - 0.36, 0.55, cz - 2.2 + i * 1.1); box(0.05, 0.54, 0.74, M.top, cx - 0.39, 0.55, cz - 2.2 + i * 1.1); }
  solid(cx, cz, 0.45, cl / 2 + 0.05, 1.2);
  // o balcão volta até a parede nas duas pontas (uma com a portinhola): ninguém passa para trás
  for (const s of [-1, 1]) {
    const z = cz + s * (cl / 2 - 0.08), w = HW - cx - 0.3;
    box(w, 0.92, 0.1, M.wood, cx + 0.2 + w / 2, 0.52, z); box(w, 0.07, 0.34, M.top, cx + 0.2 + w / 2, 1.0, z);
    for (let i = 0; i < 3; i++) box(0.72, 0.6, 0.03, M.a, cx + 0.95 + i * 0.86, 0.52, z + s * 0.06);
    solid(cx + w / 2 + 0.2, z, w / 2 + 0.1, 0.2, 1.2);
  }
  { const m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), M.brass); m.position.set(cx + 1.25, 0.7, cz + cl / 2 + 0.03); g.add(m); }
  { // o livro de hóspedes aberto: quase todas as linhas em branco
    const pag = canvas(256, 160, (x) => { x.fillStyle = '#e9dfc6'; x.fillRect(0, 0, 256, 160); x.strokeStyle = '#a89878'; x.lineWidth = 1; for (let i = 1; i < 10; i++) { x.beginPath(); x.moveTo(12, i * 15); x.lineTo(118, i * 15); x.moveTo(138, i * 15); x.lineTo(244, i * 15); x.stroke(); } x.strokeStyle = '#2a2018'; x.lineWidth = 1.6; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(16, 12 + i * 15); for (let k = 0; k < 9; k++) x.lineTo(20 + k * 8, 12 + i * 15 - (k % 2) * 5); x.stroke(); } x.fillStyle = 'rgba(40,20,10,0.35)'; x.fillRect(125, 0, 6, 160); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.46), new THREE.MeshStandardMaterial({ map: pag, roughness: 1 }));
    p.rotation.set(-Math.PI / 2, 0, -Math.PI / 2 + 0.06); p.position.set(cx - 0.02, 1.147, cz + 0.2); g.add(p);
    box(0.5, 0.04, 0.76, M.livro2, cx - 0.02, 1.12, cz + 0.2, 0.06);
  }
  lathe([[0, 0], [0.09, 0], [0.09, 0.02], [0.08, 0.06], [0.03, 0.1], [0.012, 0.11], [0.012, 0.14], [0, 0.145]], M.brass, cx - 0.2, 1.1, cz + 0.95, 14); // a campainha
  for (let i = 0; i < 5; i++) box(0.24, 0.045, 0.32, i % 2 ? M.livro : M.livro2, cx + 0.05, 1.125 + i * 0.045, cz + 2.0, i * 0.14 - 0.2);
  for (const [dz, h] of [[-2.3, 0.22], [-2.15, 0.14], [1.5, 0.18]]) { lathe([[0, 0], [0.07, 0], [0.07, 0.015], [0.027, 0.02], [0.025, h], [0, h]], M.wax, cx + 0.1, 1.1, cz + dz, 8); lathe([[0, 0], [0.018, 0.03], [0, 0.08]], arena.chama, cx + 0.1, 1.105 + h, cz + dz, 6); }
  lathe([[0, 0], [0.1, 0], [0.14, 0.12], [0.1, 0.24], [0.08, 0.3], [0.1, 0.32]], M.livro, cx - 0.05, 1.1, cz - 1.5, 12);
  for (let i = 0; i < 6; i++) { const q = i * 1.05, s = box(0.012, 0.42, 0.012, M.livro, cx - 0.05 + Math.cos(q) * 0.05, 1.56, cz - 1.5 + Math.sin(q) * 0.05); s.rotation.set(Math.sin(q) * 0.25, 0, -Math.cos(q) * 0.25); lathe([[0, 0], [0.05, 0.02], [0.03, 0.07], [0, 0.05]], M.couro, cx - 0.05 + Math.cos(q) * 0.15, 1.74, cz - 1.5 + Math.sin(q) * 0.15, 7); } // flores secas
  // o quadro das chaves e a estante de livros, na parede atrás do balcão
  box(0.06, 0.95, 1.7, M.door, HW - 0.3, 2.0, cz + 0.4);
  for (let i = 0; i < 12; i++) { const z = cz - 0.2 + (i % 6) * 0.25, y = 2.24 - Math.floor(i / 6) * 0.42; box(0.05, 0.025, 0.025, M.brass, HW - 0.36, y, z); if (i !== 3 && i !== 4) { box(0.012, 0.13, 0.02, M.brass, HW - 0.37, y - 0.09, z); lathe([[0.018, -0.02], [0.03, 0], [0.018, 0.02]], M.brass, HW - 0.37, y - 0.17, z, 8); } } // faltam a 104 e a 105
  for (const y of [0.5, 1.15, 1.8, 2.45]) box(0.42, 0.05, 1.7, M.wood, HW - 0.45, y, cz - 2.1);
  for (const s of [-1, 1]) box(0.42, 2.5, 0.06, M.wood, HW - 0.45, 1.25, cz - 2.1 + s * 0.86);
  for (let y = 0; y < 3; y++) for (let i = 0; i < 11 - y * 3; i++) box(0.26, 0.4 + ((i * 7) % 4) * 0.03, 0.08, [M.livro, M.livro2, M.papel, M.couro2][(i * 3 + y) % 4], HW - 0.45, 0.74 + y * 0.65, cz - 2.82 + i * 0.13);
  solid(HW - 0.4, cz - 2.1, 0.3, 0.9, 2.5);

  // A RODA DE POLTRONAS (esquerda): o tapete quadrado, a mesinha e quatro poltronas vermelhas. Tudo num grupo: o assoalho cai aí
  const roda = new THREE.Group(); roda.position.set(-5.3, 0, 1.9); g.add(roda);
  const rb = (w, h, d, m, x, y, z, pai = roda, ry = 0) => { const o = box(w, h, d, m, x, y, z, ry); pai.add(o); return o; };
  { const t = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshStandardMaterial({ map: persa('#2c3f3a', '#6a2a26', '#b89a62'), roughness: 1 })); t.rotation.x = -Math.PI / 2; t.position.y = 0.034; t.receiveShadow = true; roda.add(t); }
  const mesa = lathe([[0.24, 0], [0.26, 0.03], [0.06, 0.08], [0.045, 0.42], [0.34, 0.46], [0.36, 0.5], [0, 0.5]], M.wood, 0, 0, 0, 16); roda.add(mesa);
  { const c = lathe([[0, 0], [0.05, 0], [0.06, 0.09], [0.05, 0.09]], M.papel, 0.12, 0.5, 0.05, 10); roda.add(c); rb(0.2, 0.03, 0.28, M.livro, -0.12, 0.52, -0.04, roda, 0.4); }
  for (let i = 0; i < 4; i++) {
    const q = i * Math.PI / 2 + Math.PI / 4, p = new THREE.Group();
    p.position.set(Math.sin(q) * 1.3, 0, Math.cos(q) * 1.3); p.rotation.y = q + Math.PI; roda.add(p);
    rb(0.86, 0.2, 0.8, M.couro2, 0, 0.26, 0, p); rb(0.6, 0.16, 0.62, M.couro, 0, 0.42, 0.06, p);
    const enc = rb(0.78, 0.8, 0.18, M.couro, 0, 0.74, -0.34, p); enc.rotation.x = -0.14;
    for (let k = 0; k < 5; k++) rb(0.03, 0.03, 0.02, M.brass, -0.24 + (k % 3) * 0.24, 0.62 + (k > 2 ? 0.26 : 0) + 0.06, -0.225, p);
    const topo = cyl(0.1, 0.1, 0.8, M.couro, 0, 1.14, -0.4, 10); topo.rotation.z = Math.PI / 2; p.add(topo);
    for (const s of [-1, 1]) { rb(0.16, 0.36, 0.74, M.couro2, s * 0.38, 0.46, 0.02, p); const b = cyl(0.095, 0.095, 0.76, M.couro, s * 0.38, 0.66, 0.02, 10); b.rotation.x = Math.PI / 2; p.add(b); for (const f of [-1, 1]) rb(0.07, 0.16, 0.07, M.beam, s * 0.34, 0.08, f * 0.32, p); }
  }
  const antes = arena.boxes.length;
  for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + Math.PI / 4; solid(-5.3 + Math.sin(q) * 1.3, 1.9 + Math.cos(q) * 1.3, 0.42, 0.42, 1.1); }
  solid(-5.3, 1.9, 0.32, 0.32, 0.6);
  const solidosRoda = arena.boxes.slice(antes);

  // OS QUATRO DONOS na parede oeste, com moldura dourada
  for (let i = 0; i < 4; i++) {
    const z = -4.4 + i * 2.35;
    box(0.09, 1.5, 1.24, M.brass, -HW + 0.24, 2.35, z); box(0.1, 1.34, 1.08, M.beam, -HW + 0.25, 2.35, z);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.24), new THREE.MeshStandardMaterial({ map: retrato(i), roughness: 0.8 }));
    q.position.set(-HW + 0.31, 2.35, z); q.rotation.y = Math.PI / 2; g.add(q);
    box(0.02, 0.09, 0.4, M.brass, -HW + 0.31, 1.5, z);
  }
  // A ESCADA para os quartos, encostada na parede do fundo, com o corrimão torneado
  for (let i = 0; i < 12; i++) { box(0.42, 0.1, 1.35, i % 2 ? M.tabua : M.tabua2, -1.3 + i * 0.4, 0.3 + i * 0.33, -HD + 1.0); box(0.05, 0.3, 1.35, M.beam, -1.5 + i * 0.4, 0.14 + i * 0.33, -HD + 1.0); }
  for (let i = 0; i < 12; i += 1) lathe([[0.03, 0], [0.045, 0.1], [0.022, 0.3], [0.04, 0.55], [0.025, 0.85]], M.wood, -1.3 + i * 0.4, 0.35 + i * 0.33, -HD + 1.72, 7);
  { const c = box(5.75, 0.09, 0.12, M.beam, 0.95, 3.03, -HD + 1.72); c.rotation.z = 0.69; }
  box(0.2, 1.35, 0.2, M.beam, -1.62, 0.67, -HD + 1.72); { const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 9), M.brass); b.position.set(-1.62, 1.45, -HD + 1.72); g.add(b); }
  for (let i = 0; i < 6; i++) box(0.4, 0.2 + i * 0.32, 0.06, M.a, 0.5 + i * 0.4, 0.1 + i * 0.16, -HD + 1.66); // o vão embaixo da escada, fechado
  solid(0.95, -HD + 0.95, 2.55, 0.85, 4);
  for (const [x, z] of [[-3.1, -HD + 0.8], [HW - 0.9, 3.4], [-HW + 0.8, HD - 0.9], [2.4, HD - 0.8]]) castical(ctx, M, arena.chama, x, z);
  // a planta seca, o porta-guarda-chuva e o relógio de pé parado, junto da porta
  lathe([[0, 0], [0.2, 0], [0.27, 0.3], [0.29, 0.34], [0.2, 0.33], [0, 0.3]], M.rodape, -2.2, 0, HD - 0.75, 12);
  for (let i = 0; i < 9; i++) { const q = i * 0.7, s = box(0.014, 1.0, 0.014, M.beam, -2.2 + Math.cos(q) * 0.16, 0.78, HD - 0.75 + Math.sin(q) * 0.16); s.rotation.set(Math.sin(q) * 0.36, 0, -Math.cos(q) * 0.36); }
  solid(-2.2, HD - 0.75, 0.26, 0.26, 0.8);
  box(0.6, 2.2, 0.42, M.door, 4.0, 1.1, HD - 0.5); box(0.7, 0.16, 0.5, M.beam, 4.0, 2.28, HD - 0.5); box(0.34, 0.9, 0.02, M.breu, 4.0, 0.95, HD - 0.72);
  { const f = cyl(0.2, 0.2, 0.03, M.papel, 4.0, 1.8, HD - 0.72, 20); f.rotation.x = Math.PI / 2; box(0.02, 0.13, 0.02, M.breu, 4.0, 1.85, HD - 0.75); const p = box(0.1, 0.02, 0.02, M.breu, 3.96, 1.8, HD - 0.75); p.rotation.z = 0.5; }
  solid(4.0, HD - 0.5, 0.35, 0.28, 2.3);
  for (const z of [-3.2, 3.2]) { arena.window(ctx, M, HW + 0.05, z + 1.4, -Math.PI / 2); }

  // O ESTRAGO: o buraco no teto, as tábuas penduradas e o entulho onde era a roda de poltronas (só depois da queda)
  const ruina = new THREE.Group(); g.add(ruina);
  const r = (w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = box(w, h, d, m, x, y, z); o.rotation.set(rx, ry, rz); ruina.add(o); return o; };
  { const b = new THREE.Mesh(new THREE.CircleGeometry(1.9, 11), M.breu); b.rotation.x = Math.PI / 2; b.position.set(-1.6, H - 0.005, 0.6); b.scale.set(1.25, 1, 1); ruina.add(b); }
  for (let i = 0; i < 15; i++) { const q = i * 0.42, k = ((i * 37) % 10) / 10; r(0.24, 0.05, 0.9 + k * 0.8, i % 2 ? M.tabua : M.tabua2, -1.6 + Math.cos(q) * 2.25, H - 0.32 - k * 0.24, 0.6 + Math.sin(q) * 1.85, 0.35 + k * 0.7, -q + Math.PI / 2, 0); }
  for (let i = 0; i < 26; i++) { const q = i * 2.4, d = 0.3 + Math.sqrt(i) * 0.36; r(0.2 + (i % 3) * 0.05, 0.06, 0.7 + (i % 5) * 0.24, [M.tabua, M.tabua2, M.beam][i % 3], -HW + 1.5 + Math.cos(q) * d * 0.55, 0.1 + ((i * 13) % 7) * 0.05, 2.0 + Math.sin(q) * d, (i % 4 - 1.5) * 0.16, i * 1.1, (i % 3 - 1) * 0.2); }
  for (let i = 0; i < 9; i++) r(0.5 - (i % 3) * 0.1, 0.3, 0.44, i % 2 ? M.couro : M.couro2, -HW + 1.1 + (i % 3) * 0.55, 0.22, 0.9 + (i % 5) * 0.55, i, i * 0.8, 0.3);
  ruina.visible = false; ruina.userData.solo = roda.userData.solo = true;
  for (const G of [ruina, roda]) G.traverse((o) => { o.userData.solo = true; });

  // luz: três velas, o balcão e a porta (cinco pontos, como a Taverna)
  luz(-3.1, 2.2, -HD + 1.4, 0xffcc94, 5, 3.4, 9);
  luz(2.6, 3.2, cz + 1.2, 0xffd8a8, 4.5, 2.0, 9); // longe da cabeça dele: em cima do balcão, o cabelo branco estourava
  luz(-HW + 1.6, 2.4, 2.4, 0xffcc94, 5.5, 3.2, 9);
  luz(2.4, 2.2, HD - 1.3, 0xffcc94, 3.4, 3.6, 8);
  arena.boxesRoda = solidosRoda;
  arena.aoAnoitecer = (on) => { porta.day.material.color.setHex(on ? 0x0c1424 : 0xfff1cf); porta.shaft.visible = !on; porta.light.intensity = on ? 0.8 : 6; porta.light.color.setHex(on ? 0x5a78b8 : 0xfff0d0); };
  // o chão de cima caiu: o entulho no lugar das poltronas, e a sala fica mais larga para lutar
  arena.desaba = (on) => {
    ruina.visible = on; roda.visible = !on;
    for (const b of solidosRoda) { const i = arena.boxes.indexOf(b); if (on && i >= 0) arena.boxes.splice(i, 1); if (!on && i < 0) arena.boxes.push(b); }
    if (on && !arena.entulho) { solid(-HW + 1.15, 2.0, 1.05, 1.5, 0.9); arena.entulho = arena.boxes[arena.boxes.length - 1]; }
    if (!on && arena.entulho) { arena.boxes.splice(arena.boxes.indexOf(arena.entulho), 1); arena.entulho = null; }
  };
}

// ================================================================================ O CORREDOR E OS CINCO QUARTOS (20 × 10)
export function buildHotelAlto(ctx, arena, kit) {
  const { g, box, cyl, lathe, solid, HW, HD, R } = ctx;
  const W = R.w, D = R.d, H = R.h, M = paleta(kit);
  const luz = luzes(ctx, arena, { hemi: [0xfff2e2, 0x4c4036, 1.6, 0.7], amb: [0x8a7c6c, 0.75] });
  box(W, 0.1, D, M.tabua2, 0, -0.06, 0);
  for (let i = 0; i < 28; i++) box(W / 28 - 0.02, 0.03, D, i % 3 ? M.tabua : M.tabua2, -HW + (i + 0.5) * (W / 28), 0.002, 0);
  const P = { a: M.a, b: M.b, back: M.back }, curso = { rows: 1, step: 0.4, depth: 0.26 };
  arena.wall(ctx, P, W, 0, -HD, 0, 0, -1, null, curso);
  arena.wall(ctx, P, W, 0, HD, 0, 0, 1, null, curso);
  arena.wall(ctx, P, D, -HW, 0, Math.PI / 2, -1, 0, null, curso);
  arena.wall(ctx, P, D, HW, 0, Math.PI / 2, 1, 0, (u) => Math.abs(u + 3.3) < 0.7, curso);
  box(W, 0.12, D, M.beam, 0, H + 0.06, 0);
  for (let i = 0; i < 5; i++) box(W, 0.2, 0.2, M.beam, 0, H - 0.1, -HD + 1 + i * 2);

  // AS DIVISÓRIAS de tábua fina (cânone: escuta-se tudo). Cada trecho some sozinho na frente da câmera
  const tabique = (len, x, z, ry, pecas = null) => {
    const wg = new THREE.Group(); wg.position.set(x, 0, z); wg.rotation.y = ry; g.add(wg);
    const b = (w, h, d, m, px, py, pz) => { const o = box(w, h, d, m, px, py, pz); wg.add(o); return o; };
    for (const [u, w, y0, y1] of pecas || [[0, len, 0, H]]) {
      b(w, y1 - y0, 0.06, M.fino2, u, (y0 + y1) / 2, 0);
      const n = Math.max(1, Math.round(w / 0.3));
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) b(w / n - 0.015, y1 - y0, 0.02, (i + (s > 0 ? 1 : 0)) % 3 ? M.fino : M.fino2, u - w / 2 + (i + 0.5) * (w / n), (y0 + y1) / 2, s * 0.04);
      if (y0 === 0) for (const s of [-1, 1]) b(w, 0.14, 0.03, M.beam, u, 0.07, s * 0.06);
    }
    for (const o of kit.mergeStatic(wg)) { o.userData.autoOcc = true; arena.occluders.push(o); }
  };
  for (const x of [-6, -2, 2, 6]) { tabique(HD + TAB, x, (TAB - HD) / 2, Math.PI / 2); solid(x, (TAB - HD) / 2, 0.08, (HD + TAB) / 2, 3); }
  arena.portas = {}; arena.quartos = {};
  const vidroDia = new THREE.MeshBasicMaterial({ color: 0xfff1cf });
  for (const id of QUARTOS) {
    const c = QX[id], lado = 2 - VAO, mz = (VAO + 2) / 2;
    tabique(4, c, TAB, 0, [[-mz, lado, 0, H], [mz, lado, 0, H], [0, VAO * 2, 2.3, H]]);
    for (const s of [-1, 1]) { solid(c + s * mz, TAB, lado / 2, 0.08, 3); box(0.1, 2.34, 0.2, M.beam, c + s * VAO, 1.17, TAB); }
    box(VAO * 2 + 0.1, 0.12, 0.2, M.beam, c, 2.32, TAB);
    // a PORTA: aberta de dia, encostada para dentro; as do 104 e do 105 fecham à noite
    const P0 = new THREE.Group(); P0.position.set(c - VAO + 0.05, 0, TAB); g.add(P0);
    const pb = (w, h, d, m, x, y, z) => { const o = box(w, h, d, m, x, y, z); P0.add(o); return o; };
    pb(VAO * 2 - 0.12, 2.24, 0.05, M.door, VAO - 0.06, 1.15, 0);
    for (const y of [0.6, 1.55]) for (const s of [-1, 1]) pb(0.96, 0.62, 0.02, M.wood, VAO - 0.06, y, s * 0.03);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.brass); m.position.set(VAO * 2 - 0.24, 1.05, s * 0.07); P0.add(m); }
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvas(128, 76, (x) => { x.fillStyle = '#a87c34'; x.fillRect(0, 0, 128, 76); x.strokeStyle = '#4a3212'; x.lineWidth = 5; x.strokeRect(5, 5, 118, 66); x.fillStyle = '#2a1a08'; x.font = 'bold 48px Georgia'; x.textAlign = 'center'; x.fillText(id, 64, 55); }) }));
    num.position.set(VAO - 0.06, 1.98, 0.036); P0.add(num);
    P0.traverse((o) => { o.userData.solo = true; }); P0.userData.solo = true;
    const caixa = { minX: R.origin.x + c - VAO, maxX: R.origin.x + c + VAO, minZ: R.origin.z + TAB - 0.1, maxZ: R.origin.z + TAB + 0.1, h: 3 };
    const fecha = (on) => { P0.rotation.y = on ? 0 : 1.75; const i = arena.boxes.indexOf(caixa); if (on && i < 0) arena.boxes.push(caixa); if (!on && i >= 0) arena.boxes.splice(i, 1); };
    fecha(false);
    // embaixo da porta: o fio de luz do corredor e os dois pés parados do lado de lá (aparecem na noite)
    const fio = new THREE.Mesh(new THREE.PlaneGeometry(VAO * 2 - 0.1, 0.34), new THREE.MeshBasicMaterial({ color: 0x9ab8ff, transparent: true, opacity: 0.55, depthWrite: false }));
    fio.rotation.x = -Math.PI / 2; fio.position.set(c, 0.03, TAB - 0.26);
    const pes = [-0.11, 0.11].map((dx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.36), new THREE.MeshBasicMaterial({ color: 0x07060a })); p.rotation.x = -Math.PI / 2; p.position.set(c + dx, 0.034, TAB - 0.26); return p; });
    const sob = new THREE.Group(); sob.add(fio, ...pes); sob.visible = false; g.add(sob); sob.traverse((o) => { o.userData.solo = true; });
    arena.portas[id] = { fecha, sob, pes, g: P0 };
    quarto(ctx, arena, M, id, c, vidroDia);
  }
  // O CORREDOR: a passadeira, os lampiões de parede, um aparador e a escada que desce
  const pass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 15), new THREE.MeshStandardMaterial({ map: persa('#4a2030', '#3a4a3a', '#b0925c'), roughness: 1 }));
  pass.rotation.set(-Math.PI / 2, 0, Math.PI / 2); pass.position.set(1.4, 0.036, 3.3); pass.receiveShadow = true; g.add(pass);
  box(1.7, 0.02, 1.6, M.breu, -HW + 0.95, 0.03, 3.3);
  for (let i = 0; i < 4; i++) box(0.4, 0.03, 1.5, M.tabua, -HW + 1.55 - i * 0.4, 0.05 - i * 0.004, 3.3);
  for (const s of [-1, 1]) { box(1.8, 0.09, 0.1, M.beam, -HW + 0.95, 0.95, 3.3 + s * 0.86); for (let i = 0; i < 6; i++) lathe([[0.03, 0], [0.042, 0.1], [0.02, 0.3], [0.036, 0.55], [0.022, 0.92]], M.wood, -HW + 0.2 + i * 0.32, 0, 3.3 + s * 0.86, 6); solid(-HW + 0.95, 3.3 + s * 0.86, 0.9, 0.06, 1); }
  for (const x of [-4.2, 3.8]) { box(1.1, 0.78, 0.4, M.wood, x, 0.39, HD - 0.4); box(1.2, 0.05, 0.48, M.top, x, 0.8, HD - 0.4); solid(x, HD - 0.4, 0.6, 0.26, 0.9); lathe([[0, 0], [0.08, 0], [0.12, 0.14], [0.06, 0.26], [0.08, 0.3]], M.livro2, x, 0.83, HD - 0.4, 12); }
  for (const x of [-2, 2, 6]) { box(0.1, 0.24, 0.06, M.brass, x, 1.75, TAB + 0.1); lathe([[0, 0], [0.07, 0.01], [0.085, 0.1], [0.06, 0.19], [0, 0.19]], arena.chama, x, 1.72, TAB + 0.22, 8); lathe([[0.02, 0.1], [0.12, 0], [0, 0]], M.brass, x, 1.92, TAB + 0.22, 8); }
  // a porta de vidro da SACADA, no fim (trancada)
  { const v = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 2.5), vidroDia); v.position.set(HW + 0.05, 1.3, 3.3); v.rotation.y = -Math.PI / 2; g.add(v); v.userData.solo = true; }
  box(0.3, H - 2.6, 1.5, M.a, HW, 2.6 + (H - 2.6) / 2, 3.3);
  for (const dz of [-0.7, 0, 0.7]) box(0.08, 2.6, 0.08, M.beam, HW - 0.06, 1.3, 3.3 + dz); for (const y of [0.05, 0.9, 1.75, 2.58]) box(0.08, 0.08, 1.46, M.beam, HW - 0.06, y, 3.3);
  // O BURACO no quarto 104, coberto de tábuas no dia seguinte
  const buraco = new THREE.Group(); g.add(buraco);
  { const b = new THREE.Mesh(new THREE.CircleGeometry(1.15, 10), M.breu); b.rotation.x = -Math.PI / 2; b.position.set(QX[104] + 0.2, 0.04, 0.4); buraco.add(b); }
  for (let i = 0; i < 6; i++) { const t = box(0.3, 0.05, 2.5, i % 2 ? M.fino : M.top, QX[104] - 0.7 + i * 0.36, 0.08 + (i % 2) * 0.03, 0.4, (i % 3 - 1) * 0.12); buraco.add(t); }
  buraco.visible = false; buraco.traverse((o) => { o.userData.solo = true; });
  arena.remendo = (on) => { buraco.visible = on; };

  luz(-6, 2.5, -1.6, 0xffdcb0, 5, 0.4, 7.5);
  luz(0, 2.5, -1.6, 0xffdcb0, 5, 0.4, 7.5);
  luz(6, 2.5, -2.2, 0xffdcb0, 5, 1.8, 7.5);
  luz(-4, 2.4, 3.2, 0xffd8a8, 4.5, 1.0, 8);
  luz(5, 2.4, 3.2, 0xffd8a8, 4.5, 1.6, 8);
  arena.aoAnoitecer = (on) => { vidroDia.color.setHex(on ? 0x16243e : 0xfff1cf); for (const id in arena.portas) { arena.portas[id].fecha(on); if (!on) arena.portas[id].sob.visible = false; } };
}

// um QUARTO: a cama contra a parede do fundo, o baú, o armário, a estante vazia, o tapete, a janelinha e o abajur
function quarto(ctx, arena, M, id, c, janela) {
  const { g, box, cyl, lathe, solid, HD } = ctx;
  const bz = -HD + 1.35, sujo = ARRUMAR.includes(id), cor = M.colcha[id];
  const solo = (G) => { G.traverse((o) => { o.userData.solo = true; }); return G; };
  // a cama de casal: estrado, cabeceira e colchão
  for (const [x, z, h] of [[-0.75, -1.0, 1.2], [0.75, -1.0, 1.2], [-0.75, 1.0, 0.7], [0.75, 1.0, 0.7]]) lathe([[0.05, 0], [0.06, 0.1], [0.045, h * 0.6], [0.06, h * 0.8], [0.03, h * 0.92], [0.05, h], [0, h + 0.03]], M.beam, c + x, 0, bz + z, 8);
  box(1.5, 0.5, 0.06, M.wood, c, 0.86, bz - 1.0); box(1.46, 0.14, 2.0, M.wood, c, 0.36, bz); box(1.42, 0.2, 1.94, M.sheet, c, 0.53, bz);
  solid(c, bz, 0.85, 1.1, 0.9);
  const feita = new THREE.Group(), desfeita = new THREE.Group(); g.add(feita, desfeita);
  const em = (G, ...a) => { const o = box(...a); G.add(o); return o; };
  em(feita, 1.52, 0.09, 1.3, cor, c, 0.66, bz + 0.32); for (const s of [-1, 1]) em(feita, 0.05, 0.36, 1.3, cor, c + s * 0.75, 0.5, bz + 0.32);
  em(feita, 1.52, 0.02, 0.24, M.sheet, c, 0.71, bz - 0.26); for (const s of [-1, 1]) em(feita, 0.6, 0.15, 0.36, M.sheet, c + s * 0.35, 0.72, bz - 0.7, s * 0.03);
  for (let i = 0; i < 7; i++) { const o = em(desfeita, 0.6 + (i % 3) * 0.2, 0.12, 0.45, i % 2 ? cor : M.sujo, c + Math.sin(i * 2.2) * 0.4, 0.68 + (i % 3) * 0.05, bz - 0.2 + (i % 4) * 0.3, i * 0.9); o.rotation.x = (i % 3 - 1) * 0.16; o.rotation.z = (i % 4 - 1.5) * 0.12; }
  { const o = em(desfeita, 0.5, 0.05, 1.0, cor, c + 0.95, 0.36, bz + 0.5, 0.1); o.rotation.z = -0.9; em(desfeita, 0.56, 0.15, 0.36, M.sujo, c - 0.4, 0.74, bz - 0.55, 0.9); em(desfeita, 0.56, 0.14, 0.34, M.sujo, c + 0.7, 0.1, bz + 1.3, 0.5); }
  solo(feita); solo(desfeita); feita.visible = !sujo; desfeita.visible = sujo;
  // o armário, a estante vazia e o baú aos pés
  const ax = c - 1.62;
  box(0.6, 2.1, 1.1, M.wood, ax, 1.05, -0.9); box(0.66, 0.1, 1.2, M.beam, ax, 2.13, -0.9); for (const s of [-1, 1]) { box(0.02, 1.7, 0.48, M.top, ax + 0.31, 1.1, -0.9 + s * 0.26); box(0.03, 0.12, 0.03, M.brass, ax + 0.34, 1.1, -0.9 + s * 0.06); } solid(ax, -0.9, 0.34, 0.6, 2.1);
  for (const y of [0.35, 0.9, 1.45]) box(0.34, 0.04, 1.0, M.wood, c + 1.74, y, -2.0); for (const s of [-1, 1]) box(0.34, 1.6, 0.05, M.wood, c + 1.74, 0.8, -2.0 + s * 0.5); solid(c + 1.74, -2.0, 0.2, 0.55, 1.6);
  box(0.95, 0.4, 0.5, M.door, c, 0.2, bz + 1.45); { const t = cyl(0.25, 0.25, 0.95, M.wood, c, 0.4, bz + 1.45, 14); t.rotation.z = Math.PI / 2; t.scale.set(0.5, 1, 1); } for (const s of [-0.32, 0.32]) box(0.05, 0.56, 0.53, M.iron, c + s, 0.27, bz + 1.45); solid(c, bz + 1.45, 0.5, 0.27, 0.6);
  { const t = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.5), new THREE.MeshStandardMaterial({ map: persa(...{ 101: ['#5a6038', '#3a3a24', '#c0b070'], 102: ['#4a5e74', '#26364a', '#b8c0b8'], 103: ['#7a2a28', '#3a1a1a', '#d0a868'], 104: ['#54486a', '#2a2438', '#c0a8b8'], 105: ['#3c5c5e', '#20383a', '#c0b890'] }[id]), roughness: 1 })); t.rotation.x = -Math.PI / 2; t.position.set(c + 0.1, 0.034, 0.35); t.receiveShadow = true; g.add(t); }
  // a janelinha na parede do fundo, sobre a cabeceira, com a cortina
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.8), janela); w.position.set(c, 2.1, -HD + 0.17); w.userData.solo = true; g.add(w); for (const [ww, hh, x, y] of [[1.04, 0.08, 0, 0.43], [1.04, 0.08, 0, -0.43], [0.08, 0.9, -0.48, 0], [0.08, 0.9, 0.48, 0], [0.04, 0.8, 0, 0], [0.9, 0.04, 0, 0]]) box(ww, hh, 0.09, M.beam, c + x, 2.1 + y, -HD + 0.2); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(0.1, 1.05, 0.05 + (i % 2) * 0.03, cor, c + s * (0.52 + i * 0.09), 2.02, -HD + 0.27); }
  // o criado-mudo com o abajur
  box(0.42, 0.55, 0.4, M.wood, c + 1.15, 0.28, bz - 0.85); box(0.47, 0.04, 0.45, M.top, c + 1.15, 0.57, bz - 0.85); solid(c + 1.15, bz - 0.85, 0.22, 0.22, 0.7);
  lathe([[0, 0], [0.08, 0], [0.03, 0.05], [0.025, 0.18]], M.brass, c + 1.15, 0.59, bz - 0.85, 10); lathe([[0.15, 0], [0.09, 0.2]], arena.chama, c + 1.15, 0.75, bz - 0.85, 12);

  // A BAGUNÇA: três montinhos por quarto, que somem quando alguém passa por cima (pve/hotel.js)
  const itens = [];
  if (sujo) {
    const monte = (x, z, fn) => { const G = new THREE.Group(); G.position.set(c + x, 0, z); g.add(G); const b = (...a) => { const o = box(...a); G.add(o); return o; }; fn(b, G); solo(G); itens.push({ g: G, x: c + x, z, taken: false }); };
    const garrafa = (G, x, z, q, m = M.vidro) => { const o = lathe([[0, 0], [0.05, 0], [0.055, 0.02], [0.053, 0.17], [0.02, 0.24], [0.02, 0.31], [0, 0.31]], m, x, 0.055, z, 8); o.rotation.set(Math.PI / 2, 0, q); G.add(o); };
    const pano = (b, n, ms) => { for (let i = 0; i < n; i++) { const o = b(0.34 + (i % 3) * 0.08, 0.07, 0.26, ms[i % ms.length], Math.sin(i * 2.4) * 0.17, 0.06 + i * 0.035, Math.cos(i * 1.9) * 0.15, i * 1.2); o.rotation.x = (i % 3 - 1) * 0.3; } };
    if (id === '101') { // roupa largada e garrafas
      monte(1.05, 0.75, (b) => pano(b, 7, [M.livro, M.sujo, M.couro2])); monte(-0.95, 0.4, (b, G) => { for (let i = 0; i < 4; i++) garrafa(G, (i - 1.5) * 0.17, (i % 2) * 0.16, i * 1.9); }); monte(0.95, -0.85, (b, G) => { pano(b, 5, [M.papel, M.livro2]); garrafa(G, 0.3, 0.1, 0.7); });
    } else if (id === '102') { // pó de anos e teias
      const poeira = (b, G) => { for (let i = 0; i < 12; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.08 + (i % 4) * 0.035, 8, 5), M.po); o.scale.y = 0.45; o.position.set(Math.sin(i * 2.4) * 0.26, 0.04 + (i % 3) * 0.03, Math.cos(i * 2.1) * 0.22); G.add(o); } };
      const teia = (b, G) => { poeira(b, G); for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.CircleGeometry(0.42, 7), M.teia); t.position.set((i - 1) * 0.12, 0.4, 0); t.rotation.set(0.3 * i, i, 0.4); G.add(t); } };
      monte(0.95, 0.8, poeira); monte(-0.9, 0.45, teia); monte(0.95, -0.8, teia);
    } else { // livros caídos, louça quebrada e a cadeira sem perna
      monte(1.0, 0.7, (b) => { for (let i = 0; i < 6; i++) { const o = b(0.22, 0.05, 0.3, [M.livro, M.livro2, M.couro2][i % 3], Math.sin(i * 2.4) * 0.2, 0.05 + (i % 3) * 0.05, Math.cos(i * 2) * 0.2, i * 0.9); o.rotation.z = (i % 3 - 1) * 0.25; } });
      monte(-0.95, 0.4, (b) => { for (let i = 0; i < 14; i++) { const o = b(0.05 + (i % 3) * 0.03, 0.015, 0.08, i % 3 ? M.papel : M.livro, Math.sin(i * 2.4) * 0.28, 0.045 + (i % 2) * 0.02, Math.cos(i * 1.7) * 0.24, i); o.rotation.x = i * 0.4; } });
      monte(0.95, -0.85, (b) => { b(0.42, 0.05, 0.4, M.top, 0, 0.18, 0).rotation.z = 0.5; b(0.4, 0.5, 0.05, M.wood, -0.2, 0.28, 0.1, 0.5).rotation.x = 0.9; for (let i = 0; i < 3; i++) b(0.05, 0.05, 0.42, M.beam, 0.12 * i - 0.1, 0.05, 0.26, i * 1.3); });
    }
  }
  arena.quartos[id] = { itens, arruma: () => { feita.visible = true; desfeita.visible = false; for (const o of itens) { o.taken = true; o.g.visible = false; } } };
}

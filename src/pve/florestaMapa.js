// O MAPA da Floresta das Aranhas (docs/FLORESTA-DAS-ARANHAS.md): só números, sem desenho, igual em todo computador (o
// sorteio tem semente fixa: no online os dois lados precisam das mesmas teias e troncos). PROPOSTA: o traçado e as medidas.
export const FLO = {
  // o caminho: [x, z, meia largura]. Do posto (z = 0) para dentro da mata (−z)
  path: [[0, 4, 4.5], [0, -14, 2.6], [8, -30, 2.4], [4, -46, 2.2], [-8, -60, 2.8], [-10, -76, 2.2], [0, -92, 3.4],
    [6, -108, 7], [0, -126, 8.5], [-8, -144, 8], [-4, -160, 4.5], [0, -174, 2.6],
    [2, -186, 4], [0, -197, 10], [0, -213, 10], [2, -226, 3],                       // 12..15: a CLAREIRA
    [-4, -240, 2.6], [-10, -254, 6.5], [-10, -266, 6.5], [-6, -278, 3.4],           // 16..19: o BRILHO
    [4, -294, 3.2], [-4, -312, 3.2], [6, -330, 3.2], [-2, -348, 3.4], [0, -360, 4], // 20..24: a FUGA
    [0, -374, 12.5], [0, -392, 12.5],                                               // 25, 26: os fundos do Suvaco Seco
    [-17, -400, 3], [-26, -414, 2.8], [-22, -432, 3], [-6, -442, 3], [6, -456, 3], [2, -474, 3.2], [2, -490, 5]], // 27..33: a MANHÃ, em espiral
  first: 34,        // m de caminho até a primeira pequena (a que ensina a arrancar)
  teial: [98, 172], // de onde a onde vai o campo de teias (m de caminho)
  lane: 0.8,        // meia largura do vão que dá para passar sem pisar em teia
};

// um sorteio próprio, sempre igual
export function sorteio(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const P = FLO.path;
const SEG = P.slice(1).map((b, i) => { const a = P[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, len }; });
SEG.reduce((s, g) => { g.s = s; return s + g.len; }, 0);
export const TOTAL = SEG.reduce((s, g) => s + g.len, 0);

// a quantos metros do começo está o ponto `i` do caminho; e os trechos da fase [de, até]
export const sDo = (i) => (i < SEG.length ? SEG[i].s : TOTAL);
export const TRECHOS = {
  clareira: [sDo(13) - 8, sDo(14) + 9], brilho: [sDo(17) - 5, sDo(18) + 2], fuga: [sDo(17), sDo(24) + 5],
  patio: [sDo(25) - 9.5, sDo(26) + 10], manha: sDo(27), arco: TOTAL - 5.5,
};
// os troncos caídos da fuga: atravessam o caminho, passa-se pulando
export const QUEDAS = [sDo(19) + 4, sDo(20) + 5, sDo(21) + 3, sDo(22) + 1, sDo(22) + 13, sDo(23) + 6];
// os casulos pendurados do teial (s, lado): o que tem dentro sai quando alguém abre
export const CASULOS = [[112, 4.6, 'moedas'], [131, -5.4, 'cracha'], [149, 5.2, 'aranhas']];
// os fundos do bar: a parede (virada para +z) e onde se procura o sinalizador { x, z, yaw, peca }
export const BAR = { x: 2, z: -405.2 };
export const BUSCAS = [
  { id: 'caixotes', x: 9.2, z: -381, yaw: 0.5 }, { id: 'latoes', x: -9.4, z: -377, yaw: -0.4 }, { id: 'cacamba', x: 6.4, z: -401.2, yaw: 0.06 },
  { id: 'freezer', x: -2.4, z: -402.6, yaw: 0 }, { id: 'lona', x: 9.8, z: -391, yaw: 1.2 },
];
const forado = (x, z) => (x > BAR.x - 9 && x < BAR.x + 9 && z < BAR.z + 0.8 && z > BAR.z - 7.5); // ninguém planta árvore no bar

// o ponto do caminho mais perto: s = m andados, d = distância até o meio, hw = meia largura ali, (x, z) = o ponto
export function noCaminho(x, z) {
  let best = null;
  for (const g of SEG) {
    const dx = g.b[0] - g.a[0], dz = g.b[1] - g.a[1];
    const t = Math.max(0, Math.min(1, ((x - g.a[0]) * dx + (z - g.a[1]) * dz) / (g.len * g.len)));
    const px = g.a[0] + dx * t, pz = g.a[1] + dz * t, d = Math.hypot(x - px, z - pz);
    if (!best || d < best.d) best = { d, s: g.s + g.len * t, hw: g.a[2] + (g.b[2] - g.a[2]) * t, x: px, z: pz };
  }
  return best;
}
// o ponto a `s` metros do começo, `off` m para o lado (+ = direita de quem anda)
export function ponto(s, off = 0) {
  const g = SEG.find((q) => s <= q.s + q.len) || SEG[SEG.length - 1];
  const t = Math.max(0, Math.min(1, (s - g.s) / g.len)), dx = (g.b[0] - g.a[0]) / g.len, dz = (g.b[1] - g.a[1]) / g.len;
  return { x: g.a[0] + dx * g.len * t - dz * off, z: g.a[1] + dz * g.len * t + dx * off, hw: g.a[2] + (g.b[2] - g.a[2]) * t, yaw: Math.atan2(dx, dz) };
}
// o vão entre as teias: serpenteia dentro do campo
export const vao = (s) => ponto(s, Math.sin((s - FLO.teial[0]) * 0.14) * Math.max(0, ponto(s).hw - 2.6) * 0.75);
const longeDoVao = (x, z) => { let m = 99; for (let s = FLO.teial[0] - 6; s < FLO.teial[1] + 6; s += 0.5) { const q = vao(s); m = Math.min(m, Math.hypot(x - q.x, z - q.z)); } return m; };

// as TEIAS no chão: três na trilha (para aprender a ver) e o campo inteiro no teial
export function teias() {
  const R = sorteio(71), out = [[66, 0.9, 1.05], [78, -0.9, 1.1], [88, 1, 1.15]].map(([s, off, r]) => ({ ...ponto(s, off), r }));
  for (let k = 0; k < 900 && out.length < 58; k++) {
    const s = FLO.teial[0] + R() * (FLO.teial[1] - FLO.teial[0]), q = ponto(s), w = ponto(s, (R() * 2 - 1) * (q.hw - 0.4)), r = 1 + R() * 0.9;
    if (longeDoVao(w.x, w.z) < r + FLO.lane || out.some((o) => Math.hypot(o.x - w.x, o.z - w.z) < (o.r + r) * 0.86)) continue;
    out.push({ ...w, r });
  }
  return out.map(({ x, z, r }) => ({ x, z, r }));
}

// os TRONCOS: a parede de mata dos dois lados (rows) e alguns soltos no meio do teial
export function troncos() {
  const R = sorteio(23), out = [];
  const add = (x, z, r, inside) => { if (!forado(x, z) && !out.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r + r) * 1.5)) out.push({ x, z, r, h: 8 + R() * 5, lean: (R() - 0.5) * 0.24, a: R() * 6.28, inside }); };
  for (let s = 0; s < TOTAL; s += 1.5) for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
    const q = ponto(s + R(), 0), w = ponto(s + R(), side * (q.hw + 0.7 + k * 2.5 + R() * 1.7)), n = noCaminho(w.x, w.z), r = 0.2 + R() * 0.28;
    if (n.d > n.hw + r + 0.15) add(w.x, w.z, r, false);
  }
  for (let k = 0; k < 60; k++) {
    const s = FLO.teial[0] + 6 + R() * (FLO.teial[1] - FLO.teial[0] - 12), q = ponto(s), w = ponto(s, (R() * 2 - 1) * (q.hw - 1));
    if (out.filter((o) => o.inside).length < 9 && longeDoVao(w.x, w.z) > 1.7 && !out.some((o) => o.inside && Math.hypot(o.x - w.x, o.z - w.z) < 6)) add(w.x, w.z, 0.4 + R() * 0.15, true);
  }
  // as pontas: ninguém sai por trás do posto nem passa do fim (o fim fica aberto no meio: é a vista da vila)
  for (const [x0, z0, dir] of [[P[0][0], P[0][1], 1], [P[P.length - 1][0], P[P.length - 1][1], -1]]) for (let a = -1.5; a <= 1.5; a += 0.22) for (const m of [1.5, 4.5]) if (dir > 0 || Math.abs(a) > 0.95) add(x0 + Math.sin(a) * (5.2 + m + R()), z0 + dir * Math.cos(a) * (5.2 + m + R()), 0.25 + R() * 0.2, false);
  return out;
}

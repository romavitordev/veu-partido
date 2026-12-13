// SANTO BERÇO — CAMPO DE BATALHA (dono, 2026-12-11): o vilarejo inteiro como campo aberto, inspirado nos campos de
// Dragon Ball: Sparking! ZERO, mas sem voo — os lutadores andam, correm, pulam, sobem nos telhados e nos rochedos.
//
// O LAYOUT é o do mapa oficial de Santo Berço (wiki "Santo Berço": "Santo Berço visto de cima, com o Labirinto
// Infinito no centro"), em 124 × 86 m de área de luta (mais largo que alto, como o mapa):
//  - o LABIRINTO INFINITO no centro (sebe + névoa), cercado pelas estátuas dos Cinco Guardiões e por uma estrada em anel;
//  - a FAZENDA ao norte (dois celeiros e as plantações), a FERRARIA a noroeste, as MINAS (o rochedo) a oeste,
//    a TAVERNA a nordeste, o HOTEL (dois andares) a leste, o PORTÃO e a TORRE DO PORTEIRO na entrada a leste
//    ("próximo à entrada, na direita"), o BOSQUE DA PROVAÇÃO ao sul e a CASA DO DOUTOR (a mansão) a sudoeste.
// Norte = −z. Altura em metros acima do vale central (o anel fica em 0).
//
// UMA FONTE SÓ: este arquivo define a COLISÃO (as superfícies de arena/terrain.js) e diz ao Blender como VESTIR cada
// peça (campo `art`). tools/export-campo-layout.mjs grava tudo em tools/blender/santo_berco_campo.json, e
// tools/blender/arena_santo_berco_campo.py monta o .glb com as peças prontas do Kenney (CC0) exatamente nessas medidas.
// Sem o .glb, o jogo desenha os mesmos blocos em cinza (arena/battlefield.js).
import { SANTO_BERCO, SANTO_BERCO_NOITE } from './configs.js';

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// LIMITES da área de luta (o retângulo onde se anda). Fora dele: a mata fechada subindo os morros (só visual).
export const CAMPO_BOUNDS = { minX: -62, maxX: 62, minZ: -40, maxZ: 46 }; // mais largo que alto, como o mapa oficial
const CB = CAMPO_BOUNDS;

// o CHÃO (dono, 2026-12-11: "o mapa tem que ser mais aberto, considere os relevos do mapa de Santo Berço, morros; não
// deve ser possível ver as paredes invisíveis do fim do mapa, tem que ser uma floresta densa à volta"):
// o vilarejo num VALE — plano no centro (o Labirinto e o anel), o terraço da Fazenda ao norte, o morro das Minas a
// noroeste, morros atrás da Taverna, da Casa do Doutor e a sudeste, a encosta do Bosque ao sul. Nos últimos 12 m até
// o limite o chão sobe (a mata começa numa subida), e lá fora os morros continuam subindo debaixo da floresta.
// Determinístico (só senos e exponenciais): o online roda em lockstep.
const hill = (x, z, cx, cz, r, h) => h * Math.max(0, 1 - Math.hypot(x - cx, z - cz) / r) ** 1.6;
// distância até a borda (negativa dentro da área de luta)
export const campoEdge = (x, z) => Math.max(CB.minX - x, x - CB.maxX, CB.minZ - z, z - CB.maxZ);
function rawHeight(x, z) {
  const r = Math.hypot(x, z);
  let h = 0;
  h += 1.4 * smooth(-27, -33, z) * (1 - smooth(14, 26, Math.abs(x + 6))); // o terraço da Fazenda
  h += hill(x, z, -44, -27, 17, 7.0); // o MORRO das Minas (o rochedo sobe por ele)
  h += hill(x, z, 50, 6, 10, 3.4); // o morrinho da Torre
  h += hill(x, z, 42, -32, 13, 3.2); // nordeste, na mata
  h += hill(x, z, -52, 34, 14, 3.4); // sudoeste
  h += hill(x, z, 44, 40, 12, 2.6); // sudeste
  h += 1.2 * smooth(30, 44, z) * (1 - smooth(20, 34, Math.abs(x + 8))); // o Bosque desce para a mata
  // ondulação suave fora do anel
  const wav = 0.45 * Math.sin(x * 0.17 + 1.3) * Math.sin(z * 0.13 + 0.4) + 0.25 * Math.sin((x + z) * 0.09);
  h += wav * smooth(19, 26, r);
  // a BORDA: o chão sobe nos últimos 10 m (menos na estrada que sai pelo arco, a leste)
  const e = campoEdge(x, z);
  const road = x > 0 ? 1 - 0.8 * (1 - smooth(4, 9, Math.abs(z - 24.5))) : 1;
  h += 3.4 * smooth(-10, 0, e) * road;
  // FORA da área de luta: os morros debaixo da floresta (sobem até ~25 m, com cristas)
  if (e > 0) {
    const ridge = 0.65 + 0.35 * Math.sin(x * 0.05 + 0.7) * Math.sin(z * 0.045 + 1.9) + 0.18 * Math.sin(x * 0.13 - z * 0.11);
    h += (24 * smooth(0, 55, e) + 2.2 * smooth(0, 8, e)) * ridge * (road < 1 ? 0.55 + 0.45 * smooth(6, 30, e) : 1);
  }
  return Math.max(0, h);
}

// as construções ficam em PLATÔS: o chão em volta de cada casa/torre é achatado na altura do centro dela
const PADS = [];
export function campoHeight(x, z) {
  const h = rawHeight(x, z);
  // os platôs se MISTURAM com peso w⁸ (o mais forte manda, sem degrau onde dois se encontram). Antes, um por cima do
  // outro: o da Ferraria, no morro, desfazia o do celeiro vermelho e a colisão ficava enterrada de um lado e
  // flutuando do outro (bugs de colisão relatados pelo dono, 2026-12-11)
  let W = 0;
  let sw = 0;
  let sh = 0;
  for (const p of PADS) {
    const d = Math.hypot(x - p.cx, z - p.cz);
    if (d >= p.r + 3) continue;
    const w = 1 - smooth(p.r, p.r + 3, d);
    if (w > W) W = w;
    const k = w ** 8;
    sw += k;
    sh += k * p.h;
  }
  return Math.max(0, sw > 0 ? h * (1 - W) + (sh / sw) * W : h);
}

// os BAIRROS se afastam do anel ("mais aberto"): cada grupo de peças anda junto (o relevo entre elas não muda), na
// direção do centro, com a distância além do anel × 1,45. `to` = destino escolhido à mão (o portão, na borda leste).
const RING_KEEP = 19;
const stretch = (x, z) => {
  const r = Math.hypot(x, z);
  if (r <= RING_KEEP) return [x, z];
  const k = (RING_KEEP + (r - RING_KEEP) * 1.45) / r;
  return [x * k, z * k];
};
let GRP = null;
const group = (ax, az, to = null) => {
  const [tx, tz] = to || stretch(ax, az);
  GRP = { dx: tx - ax, dz: tz - az };
};
const endGroup = () => { GRP = null; };

// ---------------------------------------------------------------- as superfícies (colisão) + a arte de cada uma
// { kind: box|gable, cx, cz, hw, hd, rot, top, low?, bottom?, climb?, mat, name, art? }
// top/low/bottom são relativos ao chão no centro da peça. `art` diz ao Blender o que pôr ali (sem art: só colisão,
// ou a peça já é desenhada por outra — ex.: o telhado vem junto com a casa).
const S = [];
const DECOR = []; // só visual (sem colisão): árvores de fora, flores, lampiões, plantações, névoa...
const shift = (o) => { if (GRP && o.cx !== undefined) { o.cx += GRP.dx; o.cz += GRP.dz; } return o; };
const add = (o) => { S.push(shift(o)); return o; };
const deco = (o) => { DECOR.push(shift(o)); return o; };
const HALF_PI = Math.PI / 2;
const KIT = 3; // 1 unidade do Fantasy Town Kit = 3 m (parede de um andar)
// o ponto `dist` metros à frente da fachada (+z local) de uma peça girada por rot, deslocado `side` metros para o lado
const front = (cx, cz, rot, dist, side = 0) => [cx + side * Math.cos(rot) + dist * Math.sin(rot), cz - side * Math.sin(rot) + dist * Math.cos(rot)];
// o giro que deixa a fachada virada para o centro (o Labirinto)
const faceCenter = (cx, cz) => Math.atan2(-cx, -cz);
const xz = ([cx, cz]) => ({ cx, cz });

// CASA do Fantasy Town Kit: células de 3 m (largura ao longo da fachada × profundidade 1–2), andares de 3 m e o
// telhado de duas águas com a cumeeira ao longo da fachada. rise = quanto o telhado sobe do beiral à cumeeira (o
// Blender escala a peça do telhado para bater): até ~2,1 m numa casa de 2 células de fundo o telhado é pisável (≤ 35°).
function house(name, cx, cz, rot, cells, floors, rise, style = {}) {
  const [W, D] = cells;
  const hw = (W * KIT) / 2;
  const hd = (D * KIT) / 2;
  const eave = floors * KIT;
  add({ name: `${name}_corpo`, kind: 'box', cx, cz, hw, hd, rot, top: eave, mat: 'casa', art: { type: 'house', cells, floors, rise, ...style } });
  add({ name: `${name}_telhado`, kind: 'gable', cx, cz, hw: hw + 0.25, hd: hd + 0.25, rot, low: eave, top: eave + rise, bottom: eave - 0.05, mat: 'telhado' });
  return { hw, hd, eave };
}
// bloco de madeira, pedra, feno... (o Blender faz a peça nas medidas da colisão)
const block = (o, art) => add({ kind: 'box', rot: 0, ...o, art });

// --- o LABIRINTO INFINITO: a sebe em anel (3 m, não se sobe: climb false) e, por dentro, a névoa (arena.mist)
const LAB_R = 9;
for (let i = 0; i < 24; i++) {
  const a = ((i + 0.5) / 24) * Math.PI * 2;
  add({ name: `sebe_${i}`, kind: 'box', cx: Math.sin(a) * LAB_R, cz: Math.cos(a) * LAB_R, hw: 1.3, hd: 0.6, rot: a, top: 3, climb: false, mat: 'sebe' });
}
deco({ type: 'labyrinth', r: LAB_R, rings: [9, 6.2, 3.6], height: 3 });
// o miolo: sólido invisível (ninguém entra no Labirinto; os atalhos pelas entradas vêm numa próxima etapa)
add({ name: 'labirinto_miolo', kind: 'box', cx: 0, cz: 0, hw: 6.3, hd: 6.3, rot: Math.PI / 4, top: 3, climb: false, mat: 'oculto' });
add({ name: 'labirinto_miolo2', kind: 'box', cx: 0, cz: 0, hw: 6.3, hd: 6.3, rot: 0, top: 3, climb: false, mat: 'oculto' });

// --- as estátuas dos CINCO GUARDIÕES em volta (pedestal pisável; a estátua é estreita demais para ficar em cima)
for (let i = 0; i < 5; i++) {
  const a = Math.PI + ((i - 2) / 5) * Math.PI * 2; // a do meio virada para o sul (a entrada da praça)
  const cx = Math.sin(a) * 11.2;
  const cz = -Math.cos(a) * 11.2;
  const rot = faceCenter(-cx, -cz); // de costas para o Labirinto, olhando a estrada
  block({ name: `pedestal_${i}`, cx, cz, hw: 0.85, hd: 0.85, rot, top: 1.2, mat: 'pedra' }, { type: 'block', mat: 'stone_block' });
  block({ name: `estatua_${i}`, cx, cz, hw: 0.35, hd: 0.3, rot, top: 4.6, mat: 'estatua' }, { type: 'statue' });
}

const FIELD_PADS = []; // platôs extras (os campos de tocos do Bosque), além dos de cada peça

// ================================================================ OS BAIRROS, pelo MAPA OFICIAL visto de cima (o dono mandou
// as artes em 2026-12-11: "Santo Berço", o close do "Bosque da Provação" e a versão destruída). No mapa: o Labirinto
// (a névoa) um pouco acima do meio; o MORRO das Minas com o paredão e a caverna a noroeste; a Fazenda ao norte (as
// plantações e dois celeiros compridos); a estrada que sobe para o nordeste entre fileiras de casinhas de telhado
// vermelho; o HOTEL preto a leste; a TORRE clara de telhado vermelho num morrinho, mais a leste; a estrada que desce
// para o sudeste e sai pelo ARCO de madeira na borda leste; o BOSQUE DA PROVAÇÃO ao sul — dois campos de tocos
// cercados de toras, com um arco entre eles; a MANSÃO escura do Doutor e a estufa a sudoeste; a estrada oeste; e a
// floresta fechada em volta de tudo. (Medidas: PROPOSTA, ~0,1 m por pixel do mapa, com o anel do jogo.)

// --- FAZENDA (norte): o celeiro grande (comprido, norte–sul), o celeiro vermelho, feno, cercas e as plantações
house('celeiro_grande', -9, -28, HALF_PI, [4, 2], 1, 2.0, { wood: true, barn: true, roof: 'brown', walls: 'wood' });
house('celeiro_vermelho', -22, -20, -0.35, [4, 2], 1, 1.8, { wood: true, barn: true, roof: 'red', walls: 'wood' });
block({ name: 'feno_1', cx: -13.2, cz: -19.2, hw: 0.9, hd: 0.7, top: 1.1, mat: 'feno' }, { type: 'block', mat: 'hay' });
block({ name: 'feno_2', cx: -15.4, cz: -23.4, hw: 0.9, hd: 0.7, rot: 0.2, top: 2.2, mat: 'feno' }, { type: 'block', mat: 'hay', stack: 2 });
block({ name: 'feno_3', cx: -3.6, cz: -21.2, hw: 0.9, hd: 0.7, rot: -0.3, top: 1.1, mat: 'feno' }, { type: 'block', mat: 'hay' });
for (const [i, x0, z0, len, rot] of [[1, -22, -35, 11, 0], [2, -27.5, -31.5, 7, HALF_PI], [3, 3, -36.5, 9, 0], [4, 7.5, -33, 7, HALF_PI]]) {
  // em trechos de ~1,6 m: cada um assenta no chão dele (a cerca inteira reta ficava enterrada/flutuando no degrau)
  const n = Math.max(1, Math.round(len / 1.6));
  for (let k = 0; k < n; k++) {
    const u = -len / 2 + (len * (k + 0.5)) / n;
    block({ name: `cerca_${i}_${k}`, cx: x0 + u * Math.cos(rot), cz: z0 - u * Math.sin(rot), hw: len / n / 2, hd: 0.08, rot, top: 1.0, mat: 'madeira' }, { type: 'fence' });
  }
}
deco({ type: 'crops', cx: -21.5, cz: -31.5, w: 10, d: 6 });
deco({ type: 'crops', cx: 2.5, cz: -32.5, w: 8, d: 6 });

// --- FERRARIA (noroeste, ao pé do morro das Minas): casa de pedra, chaminé e a forja acesa na frente
const FER = [-34, -23];
const ferRot = faceCenter(...FER);
house('ferraria', ...FER, ferRot, [3, 2], 1, 1.8, { wood: false, roof: 'slate' });
block({ name: 'ferraria_chamine', ...xz(front(...FER, ferRot, -2, -3)), hw: 0.35, hd: 0.35, rot: ferRot, top: 5.2, mat: 'pedra' }, { type: 'kenney', kit: 'town', piece: 'chimney' });
block({ name: 'ferraria_forja', ...xz(front(...FER, ferRot, 4.6, 2.5)), hw: 0.9, hd: 0.9, rot: ferRot, top: 1.0, mat: 'pedra' }, { type: 'forge' });

// --- MINAS (noroeste): o rochedo em degraus de ~1,4 m subindo o morro até a boca da caverna
group(-31, -24, [-44, -24]);
block({ name: 'rocha_1', cx: -28.5, cz: -12.5, hw: 3, hd: 2.6, rot: 0.35, top: 1.4, mat: 'rocha' }, { type: 'rock' });
block({ name: 'rocha_2', cx: -30.5, cz: -18, hw: 3.4, hd: 3, rot: 0.2, top: 2.8, mat: 'rocha' }, { type: 'rock' });
block({ name: 'rocha_3', cx: -31.5, cz: -24, hw: 3.2, hd: 3.2, rot: -0.15, top: 4.2, mat: 'rocha' }, { type: 'rock' });
block({ name: 'rocha_4', cx: -32.3, cz: -30.5, hw: 2.6, hd: 3.2, rot: 0.1, top: 5.6, mat: 'rocha' }, { type: 'rock' });
block({ name: 'caverna_boca', cx: -33.6, cz: -36.2, hw: 1.4, hd: 2.6, rot: 0.1, top: 8, climb: false, mat: 'escuro' }, { type: 'cave' });
deco({ type: 'crystals', cx: -27, cz: -29, kind: 'verde', size: 1.3 });
deco({ type: 'crystals', cx: -26.4, cz: -20.5, kind: 'vermelho', size: 1.0 });
deco({ type: 'crystals', cx: -29.5, cz: -34, kind: 'azul', size: 1.4 });
endGroup();

// --- TAVERNA (nordeste, no começo da estrada que sobe): dois andares, sacada (passa-se por baixo) e a feira na frente
const tavRot = faceCenter(21, -19);
group(21, -19, [24, -25]);
const tav = house('taverna', 21, -19, tavRot, [4, 2], 2, 1.8, { wood: true, roof: 'red', walls: 'plaster', dormer: true });
block({ name: 'taverna_sacada', ...xz(front(21, -19, tavRot, tav.hd + 0.75)), hw: 3, hd: 0.75, rot: tavRot, top: 2.9, bottom: 2.65, mat: 'madeira' }, { type: 'balcony' });
block({ name: 'taverna_barraca', ...xz(front(21, -19, tavRot, tav.hd + 4, -4.5)), hw: 1.3, hd: 1.0, rot: tavRot, top: 1.0, mat: 'madeira' }, { type: 'kenney', kit: 'town', piece: 'stall-red', fitTo: 'width' });
block({ name: 'taverna_barris', ...xz(front(21, -19, tavRot, tav.hd + 1.6, 4.4)), hw: 0.8, hd: 0.8, rot: 0.3, top: 1.2, mat: 'madeira' }, { type: 'barrels' });
endGroup();

// --- HOTEL (leste): o prédio PRETO do mapa — grande, dois andares, telhado de ardósia ÍNGREME (não se fica nele)
const HOTEL = [28, -4];
const hotRot = -HALF_PI; // fachada para o oeste (o anel)
group(...HOTEL, [31, 7]);
const hot = house('hotel', ...HOTEL, hotRot, [5, 2], 2, 3.0, { wood: true, dark: true, roof: 'slate', walls: 'dark', dormer: true });
block({ name: 'hotel_varanda', ...xz(front(...HOTEL, hotRot, hot.hd + 0.75)), hw: 4.5, hd: 0.75, rot: hotRot, top: 3.0, bottom: 2.75, mat: 'madeira' }, { type: 'balcony', sign: 'HOTEL' });
block({ name: 'hotel_carroca', cx: 21.2, cz: 4.2, hw: 1.3, hd: 0.8, rot: 0.4, top: 1.3, mat: 'madeira' }, { type: 'kenney', kit: 'town', piece: 'cart-high' });
endGroup();

// --- a TORRE DO PORTEIRO no morrinho a leste (clara, telhado vermelho), com o patamar e o andaime para subir
group(29, 8.5, [50, 6]);
add({ name: 'torre_corpo', kind: 'box', cx: 29, cz: 8.5, hw: 1.5, hd: 1.5, rot: 0, top: 12, mat: 'pedra', art: { type: 'tower', floors: 4, light: true } });
add({ name: 'torre_telhado', kind: 'box', cx: 29, cz: 8.5, hw: 1.8, hd: 1.8, rot: 0, top: 15, bottom: 12, climb: false, mat: 'telhado' });
block({ name: 'torre_patamar', cx: 26.75, cz: 8.5, hw: 1.6, hd: 0.75, rot: HALF_PI, top: 6, bottom: 5.75, mat: 'madeira' }, { type: 'balcony' });
block({ name: 'andaime_1', cx: 26.6, cz: 12.0, hw: 0.8, hd: 0.8, top: 1.5, mat: 'madeira' }, { type: 'crate' });
block({ name: 'andaime_2', cx: 25.3, cz: 11.0, hw: 0.8, hd: 0.8, top: 3.0, mat: 'madeira' }, { type: 'scaffold' });
block({ name: 'andaime_3', cx: 25.9, cz: 9.9, hw: 0.7, hd: 0.7, top: 4.5, mat: 'madeira' }, { type: 'scaffold' });
endGroup();

// --- a ENTRADA: o ARCO de madeira na estrada do sudeste, na borda leste (a estrada segue e some na mata)
const GATE = [56, 24.5];
block({ name: 'portao_poste_n', cx: GATE[0], cz: GATE[1] - 2.9, hw: 0.3, hd: 0.3, top: 5.6, mat: 'madeira' }, { type: 'post' });
block({ name: 'portao_poste_s', cx: GATE[0], cz: GATE[1] + 2.9, hw: 0.3, hd: 0.3, top: 5.6, mat: 'madeira' }, { type: 'post' });
block({ name: 'portao_passarela', cx: GATE[0], cz: GATE[1], hw: 3.2, hd: 0.6, rot: HALF_PI, top: 5.4, bottom: 4.9, climb: false, mat: 'madeira' }, { type: 'gateBeam', sign: 'SANTO BERÇO' });

// --- BOSQUE DA PROVAÇÃO (sul): dois campos de TOCOS cortados (um de cada morador), cercados por toras, e o arco de
// madeira na entrada, entre os dois (o close do mapa oficial)
{
  const ARCH = [-8.5, 26.5];
  const rotA = -0.6; // atravessa a trilha que desce do anel
  const ax = Math.cos(rotA);
  const az = -Math.sin(rotA);
  block({ name: 'arco_poste_o', cx: ARCH[0] - ax * 2.6, cz: ARCH[1] - az * 2.6, hw: 0.25, hd: 0.25, top: 4, mat: 'madeira' }, { type: 'post' });
  block({ name: 'arco_poste_l', cx: ARCH[0] + ax * 2.6, cz: ARCH[1] + az * 2.6, hw: 0.25, hd: 0.25, top: 4, mat: 'madeira' }, { type: 'post' });
  block({ name: 'arco_viga', cx: ARCH[0], cz: ARCH[1], hw: 3, hd: 0.25, rot: rotA, top: 4.2, bottom: 3.7, mat: 'madeira' }, { type: 'gateBeam', sign: 'PROVAÇÃO' });
  let seed = 11;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const STUMPS = ['stump_old', 'stump_oldTall', 'stump_round', 'stump_roundDetailed', 'stump_square', 'stump_squareDetailed'];
  // [centro x, centro z, colunas, linhas, giro do campo]
  for (const [f, fx, fz, cols, rowsN, rot] of [['o', -21, 33, 5, 3, 0.12], ['l', 4, 35, 5, 4, -0.08]]) {
    const c = Math.cos(rot);
    const sn = Math.sin(rot);
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rowsN; j++) {
        const u = (i - (cols - 1) / 2) * 3.4 + (rnd() - 0.5) * 0.8;
        const v = (j - (rowsN - 1) / 2) * 3.2 + (rnd() - 0.5) * 0.8;
        const x = fx + u * c + v * sn;
        const z = fz - u * sn + v * c;
        block({ name: `toco_${f}_${i}_${j}`, cx: x, cz: z, hw: 0.45, hd: 0.45, rot: rnd() * 6.28, top: 0.5 + rnd() * 1.2, mat: 'toco' }, { type: 'kenney', kit: 'nature', piece: STUMPS[Math.floor(rnd() * STUMPS.length)] });
      }
    }
    // as toras deitadas em volta do campo (degrau baixo: pisável)
    const W2 = (cols * 3.4) / 2 + 1.2;
    const D2 = (rowsN * 3.2) / 2 + 1.0;
    FIELD_PADS.push({ cx: fx, cz: fz, r: Math.hypot(W2, D2) * 0.85 }); // o campo inteiro num platô (os tocos assentam)
    for (const [k, u, v, len, along] of [[0, 0, -D2, W2 * 1.6, true], [1, 0, D2, W2 * 1.6, true], [2, -W2, 0, D2 * 1.4, false], [3, W2, 0, D2 * 1.4, false]]) {
      if (f === 'o' && k === 3) continue; // a abertura para a trilha
      if (f === 'l' && k === 2) continue;
      const x = fx + u * c + v * sn;
      const z = fz - u * sn + v * c;
      block({ name: `tora_${f}_${k}`, cx: x, cz: z, hw: len / 2, hd: 0.35, rot: rot + (along ? 0 : HALF_PI), top: 0.6, mat: 'madeira' }, { type: 'log' });
    }
  }
}

// --- CASA DO DOUTOR (sudoeste): a mansão ESCURA de dois andares e a estufa clara ao lado
const DOC = [-38, 12];
const docRot = faceCenter(...DOC);
house('casa_doutor', ...DOC, docRot, [4, 2], 2, 1.8, { wood: true, roof: 'slate', walls: 'dark', dormer: true });
house('estufa', -34, 24, faceCenter(-34, 24), [2, 2], 1, 1.6, { wood: false, roof: 'green' });

// --- as CASINHAS de telhado vermelho do mapa: a fileira do nordeste, as do sul, as do sudeste e as do oeste
const ROOFS = ['red', 'red', 'brown', 'red', 'slate', 'red', 'bluegray', 'red', 'brown', 'red'];
[
  // nordeste (subindo a estrada)
  [1, 17.5, -14, [1, 1]], [2, 22, -12.5, [1, 1]], [3, 26.5, -11, [1, 1]], [4, 31, -9.5, [2, 1]], [5, 34, -15.5, [1, 1]],
  [6, 33.5, -21, [2, 1]], [7, 4, -24, [2, 1]], [8, 14, -35, [1, 1]],
  // oeste e a casa grande de telhado laranja
  [9, -29, -4.5, [3, 2]], [10, -25.5, 8.5, [2, 2]], [11, -48, 7.5, [2, 1]],
  // sudoeste
  [12, -46, 19, [2, 1]], [13, -27.5, 19.5, [1, 1]], [14, -50, -3, [1, 1]],
  // sul (entre o anel e o Bosque) e sudeste (ao longo da estrada do portão)
  [15, 5, 21, [1, 1]], [16, 9.5, 20.5, [1, 1]], [17, 14.5, 27.5, [1, 1]], [18, 19.5, 30.5, [2, 1]], [19, 26, 31.5, [1, 1]],
  [20, 32, 31, [2, 1]], [21, 27, 19.5, [1, 1]], [22, 38, 18, [1, 1]],
].forEach(([i, cx, cz, cells]) => house(`casa_${i}`, cx, cz, faceCenter(cx, cz), cells, 1, cells[1] === 1 ? 1.4 : 1.8, { wood: i % 3 !== 0, roof: i === 9 ? 'brown' : ROOFS[i % ROOFS.length], walls: i % 2 ? 'plaster' : 'wood' }));

// --- miudezas no anel: carroças, bancos, barris (cobertura baixa; pisáveis)
block({ name: 'carroca_n', cx: 6.5, cz: -15.5, hw: 1.3, hd: 0.8, rot: 0.9, top: 1.3, mat: 'madeira' }, { type: 'kenney', kit: 'town', piece: 'cart-high' });
block({ name: 'banco_o', cx: -15.8, cz: 2, hw: 1.0, hd: 0.4, rot: HALF_PI, top: 0.5, mat: 'madeira' }, { type: 'bench' });
block({ name: 'barris_s', cx: 13.8, cz: 12.8, hw: 0.8, hd: 0.8, rot: 0.4, top: 1.1, mat: 'madeira' }, { type: 'barrels' });
block({ name: 'barraca_l', cx: 16.4, cz: -8, hw: 1.3, hd: 1.0, rot: faceCenter(16.4, -8), top: 1.0, mat: 'madeira' }, { type: 'kenney', kit: 'town', piece: 'stall-green', fitTo: 'width' });

// --- só visual: lampiões em volta do anel, o Lodo Preto perto do Labirinto, cristais na praça, vegetação e a mata
for (let k = 0; k < 10; k++) {
  const a = ((k + 0.5) / 10) * Math.PI * 2;
  deco({ type: 'kenney', kit: 'town', piece: 'lantern', cx: Math.sin(a) * 18.4, cz: Math.cos(a) * 18.4, rot: a, s: 2.4 });
}
for (const [x, z, r] of [[-4.5, -13.5, 1.4], [6, 13.4, 1.0], [-12.8, 6.5, 1.2]]) deco({ type: 'lodo', cx: x, cz: z, r });
deco({ type: 'crystals', cx: -10.5, cz: -12.5, kind: 'verde', size: 1.1 });
deco({ type: 'crystals', cx: 12.6, cz: 9.8, kind: 'preto', size: 1.0 });
// as estradas de terra (o chão): o anel e as ruas que saem dele (como no mapa oficial)
export const CAMPO_ROADS = {
  ring: { inner: 12.2, outer: 17.6 },
  paths: [
    [[-4, -17], [-3, -24], [-6, -38], [-7, -48]], // para a Fazenda
    [[6, -16.5], [10, -22], [15, -30], [19, -40], [21, -50]], // a que sobe para o nordeste entre as casinhas
    [[-14, -10], [-24, -14], [-31, -18]], // para a Ferraria e as Minas
    [[-17.4, 2], [-34, 3], [-50, 2], [-70, 3]], // a estrada oeste (some na mata)
    [[-12, 12], [-22, 15], [-32, 17]], // para a Casa do Doutor e a estufa
    [[16, -7], [22, -3]], // para o Hotel
    [[12.5, 12.5], [21, 21], [32, 25.5], [46, 24.5], [56, 24.5], [72, 23]], // a do sudeste, pelo arco (some na mata)
    [[-1, 17.5], [-6, 23], [-10, 29], [-10, 40]], // a trilha do Bosque, pelo arco entre os campos de tocos
  ],
  width: 2.2,
};
const segDist = (x, z, a, b) => {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};
const onRoad = (x, z, pad = 0) => {
  const r = Math.hypot(x, z);
  if (r > CAMPO_ROADS.ring.inner - pad && r < CAMPO_ROADS.ring.outer + pad) return true;
  return CAMPO_ROADS.paths.some((p) => p.some((q, k) => k < p.length - 1 && segDist(x, z, q, p[k + 1]) < CAMPO_ROADS.width + pad));
};
const nearSurface = (x, z, pad) => S.some((o) => {
  const dx = x - o.cx;
  const dz = z - o.cz;
  const c = Math.cos(o.rot || 0);
  const sn = Math.sin(o.rot || 0);
  return Math.abs(dx * c - dz * sn) < o.hw + pad && Math.abs(dx * sn + dz * c) < o.hd + pad;
});

// --- BOSQUETES no campo aberto: árvores de verdade (com tronco sólido) que quebram a vista e dão cobertura
{
  let seed = 23;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const GROVES = [[-53, -14, 5, 5], [44, -26, 6, 6], [54, -10, 4, 4], [-54, 28, 5, 5], [40, 38, 5, 5], [-36, 38, 4, 4], [-14, -36, 4, 4], [22, 40, 4, 4], [55, 38, 4, 4]];
  let n = 0;
  for (const [gx, gz, rad, count] of GROVES) {
    for (let k = 0, placed = 0; k < count * 8 && placed < count; k++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * rad;
      const x = gx + Math.sin(a) * d;
      const z = gz + Math.cos(a) * d;
      if (campoEdge(x, z) > -2 || onRoad(x, z, 1) || nearSurface(x, z, 2.2)) continue;
      block({ name: `bosquete_${n++}`, cx: x, cz: z, hw: 0.32, hd: 0.32, rot: rnd() * 6.28, top: 7, mat: 'tronco' }, { type: 'tree', spiral: false, grove: true });
      placed++;
    }
  }
}

deco({ type: 'vegetation', count: 220, seed: 3 }); // arbustos, flores, cogumelos e tufos fora das estradas e das peças
// a MATA FECHADA em volta: começa colada no limite (onde se para de andar) e sobe os morros até sumir na névoa
deco({ type: 'forest', near: 12, far: 60, seed: 8 });
deco({ type: 'mist', cx: 0, cz: 0, r: 9 }); // os discos de névoa girando sobre o Labirinto

// os platôs debaixo das construções (campoHeight)
// platô embaixo de toda peça de colisão (casas, degraus de pedra, andaimes, toras, portão...), menos as árvores e os
// tocos (soltos no chão) e as cercas (em trechos curtos que acompanham o relevo)
for (const o of S) {
  if (/^(bosquete|toco|cerca|tora)_/.test(o.name) || /_(telhado|sacada|varanda|passarela|patamar|viga)$/.test(o.name)) continue;
  PADS.push({ cx: o.cx, cz: o.cz, r: Math.hypot(o.hw, o.hd) + 0.6, h: rawHeight(o.cx, o.cz) });
}

for (const p of FIELD_PADS) PADS.push({ ...p, h: rawHeight(p.cx, p.cz) });

// platôs que se sobrepõem, de altura parecida, viram UM platô (mesma altura: a média ponderada pela área): os degraus de pedra das Minas,
// a Torre com o andaime, as toras de cada campo de tocos. Sem isso, a mistura entre dois platôs vizinhos deixava rampas
// íngremes entre eles e as peças ficavam meio enterradas
{
  // só junta grupos de ALTURA PARECIDA (até 0,6 m): o morro das Minas e o degrau da Fazenda continuam morros; os
  // degraus de pedra ficam cada um no seu platô, em alturas diferentes
  const G = PADS.map((p) => ({ w: p.r * p.r, h: p.h, items: [p] }));
  const of = new Map(PADS.map((p, i) => [p, G[i]]));
  const pairs = [];
  for (let i = 0; i < PADS.length; i++) {
    for (let j = i + 1; j < PADS.length; j++) {
      const d = Math.hypot(PADS[i].cx - PADS[j].cx, PADS[i].cz - PADS[j].cz);
      if (d < PADS[i].r + PADS[j].r + 1) pairs.push([d, PADS[i], PADS[j]]);
    }
  }
  pairs.sort((x, y) => x[0] - y[0]);
  for (const [, A, B2] of pairs) {
    const ga = of.get(A);
    const gb = of.get(B2);
    if (ga === gb || Math.abs(ga.h - gb.h) > 0.6) continue;
    ga.h = (ga.h * ga.w + gb.h * gb.w) / (ga.w + gb.w);
    ga.w += gb.w;
    for (const p of gb.items) { ga.items.push(p); of.set(p, ga); }
  }
  for (const p of PADS) p.h = of.get(p).h;
}

export const SANTO_BERCO_CAMPO_SURFACES = S;
export const SANTO_BERCO_CAMPO_DECOR = DECOR;

const FORJA = S.find((o) => o.name === 'ferraria_forja');
export const SANTO_BERCO_CAMPO = {
  ...SANTO_BERCO,
  id: 'santo_berco_campo',
  name: 'Santo Berço — Campo de Batalha',
  glb: 'arenas/santo_berco_campo.glb',
  bounds: { rects: [{ ...CB }] },
  // o LABIRINTO é um cilindro sólido até a face de fora das sebes (dono, 2026-12-13: "bugs de colisão de acabar entrando
  // dentro da parede do labirinto"): as caixas das sebes empurram pela face mais perto, e quem era jogado na metade de
  // dentro de uma (teleporte, agarrão, golpe com avanço) saía para DENTRO do anel, no vão até o miolo, e ficava preso.
  // O colisor redondo (combat/positioning.js resolveBody) empurra sempre para fora, pelo raio.
  colliders: [{ x: 0, z: 0, r: LAB_R + 0.6 }],
  // a luta começa no anel, na frente das estátuas, de frente para a entrada do Bosque
  spawns: [{ x: -5, z: 14.5 }, { x: 5, z: 14.5 }],
  // OBJETOS PARA ARREMESSAR (arena/fieldProps.js): DEFESA + ○ pega, ○/□ arremessa. Barris perto das casas e da
  // taverna, caixotes nas estradas, pedras soltas no morro das Minas e na mata (posições conferidas contra as peças)
  throwables: [
    ...[[14, -20], [-13, -17], [25, 2], [24, 10], [-20, -6], [10, 24], [8.5, 8.5], [-14, -28], [30, -14], [-30, 14]].map(([x, z]) => ({ kind: 'barril', x, z })),
    ...[[20, -8], [-24, -10], [-14, 22], [35, 24], [-40, -2], [30, 16], [16, -30], [-6, 20], [40, -4]].map(([x, z]) => ({ kind: 'caixote', x, z })),
    ...[[-22, -30], [-38, -30], [44, -20], [46, 30], [-42, 26], [52, -2], [-52, 10]].map(([x, z]) => ({ kind: 'pedra', x, z })),
  ],
  // escalada (dono, 2026-12-11: "a movimentação de escalar paredes deve ser melhorada"): no ar agarra a beirada até
  // ~1,9 m acima dos pés (os braços esticados); contra uma parede alta, um impulso de escalada por pulo (até 3,6 m);
  // no chão, correndo contra um degrau de 0,6–1,3 m (fardo, muro, toco alto), sobe direto sem pular
  movement: { doubleJump: true, mantle: true, mantleReach: 1.9, mantleTime: 0.3, vaultHeight: 1.3, wallClimb: 3.6 },
  lights: [
    ...SANTO_BERCO.lights.filter((L) => L.type !== 'point'),
    { type: 'point', color: 0xff7a2a, intensity: 22, distance: 9, pos: [FORJA.cx, campoHeight(FORJA.cx, FORJA.cz) + 1.6, FORJA.cz], flicker: true }, // a forja
    { type: 'point', color: 0xb8a0ff, intensity: 14, distance: 18, pos: [0, 4, 0] }, // o brilho do Labirinto
    { type: 'point', color: 0x3aff8a, intensity: 5, distance: 6, pos: [-10.5, 1.2, -12.5] }, // cristal verde
  ].map((L) => (L.type === 'dir' ? { ...L, area: 64 } : L)),
  particles: { ...SANTO_BERCO.particles, area: 100 },
  // a névoa só dentro do Labirinto (o miolo) e um pouco por cima
  mist: { color: 0xe8dcd8, count: 10, inner: 1, radius: 8, height: 2.5, size: 9, opacity: 0.45, swirl: 0.04, banks: [{ at: [0, 0], radius: 7, count: 18, y: 2, height: 5, size: 12, opacity: 0.6 }] },
  fog: { color: 0xd8c0b0, density: 0.011 }, // a névoa apaga os morros do fundo (a floresta não tem fim)
  camera: { rect: { minX: CB.minX - 1.5, maxX: CB.maxX + 1.5, minZ: CB.minZ - 1.5, maxZ: CB.maxZ + 1.5 }, maxY: 26 },
  surfaces: S,
  decor: DECOR,
  height: campoHeight,
  roads: CAMPO_ROADS,
};

// A NOITE NO CAMPO (dono, 2026-12-13: "o mapa de santo berço arena de batalha já existe, só precisa ser melhorado e
// mudar o dia para noite"; docs/SANTO-BERCO-FASE.md, D28). Cânone (wiki "Santo Berço"): quando a cidade se sente
// ameaçada, a NÉVOA sai do Labirinto Infinito e cobre a região, e as criaturas atacam. É o cenário do Ato 1 (a Noite na
// Fazenda) e da vila à noite. O mesmo .glb do dia, com a cor e o brilho de alguns materiais trocados (glbArena: cfg.materials).
// Luz: a forja é a única luz quente; o Labirinto acende violeta por dentro da névoa; o luar frio atrás da neblina.
const TAVERNA_C = S.find((o) => o.name === 'taverna_corpo');
const HOTEL_C = S.find((o) => o.name === 'hotel_corpo');
export const SANTO_BERCO_CAMPO_NOITE = {
  ...SANTO_BERCO_CAMPO,
  id: 'santo_berco_campo_noite',
  name: 'Santo Berço — Campo de Batalha (A Noite)',
  sky: SANTO_BERCO_NOITE.sky,
  skyGradient: SANTO_BERCO_NOITE.skyGradient,
  stars: SANTO_BERCO_NOITE.stars,
  fog: { color: 0x1c1630, density: 0.024 }, // a névoa fecha: de longe só se vê o vulto das casas
  materials: {
    ...SANTO_BERCO_NOITE.materials,
    // as copas "estranhas" das árvores (roxas, amarelas, verde-água — o mapa oficial) ficam escuras e frias à noite:
    // somem as cores de bala e fica a silhueta da mata
    leafsDark: { color: 0x1c3a3c },
    leafsFall: { color: 0x5a3a24 },
    leafsGreen_t4c7233: { color: 0x22301a },
    leafsGreen_ta84c6b: { color: 0x3a2234 },
    leafsGreen_tc69e38: { color: 0x4a3c1c },
    leafsGreen_t6b3d8c: { color: 0x2c1e3a },
    leafsGreen_t2d7a6b: { color: 0x163430 },
    grass: { color: 0x1e3a34 },
  },
  lights: [
    // o luar e o céu um pouco mais fortes que na praça: o campo aberto não tem as paredes claras rebatendo a luz, e
    // os lutadores sumiam no escuro (conferido no jogo)
    { type: 'hemi', sky: 0x6a5aa0, ground: 0x221a24, intensity: 1.35 },
    { type: 'ambient', color: 0x2e2848, intensity: 0.55 },
    { type: 'dir', color: 0x9aa0d8, intensity: 1.25, pos: [-18, 30, 12], shadow: true, area: 64 }, // o luar atrás da névoa
    { type: 'point', color: 0xff7a2a, intensity: 32, distance: 12, pos: [FORJA.cx, campoHeight(FORJA.cx, FORJA.cz) + 1.6, FORJA.cz], flicker: true }, // a forja
    { type: 'point', color: 0x9a6aff, intensity: 26, distance: 18, pos: [0, 5, 0] }, // o Labirinto aceso por dentro da névoa
    { type: 'point', color: 0xffb060, intensity: 10, distance: 8, pos: [TAVERNA_C.cx - 4, 2, TAVERNA_C.cz + 4], flicker: true }, // a porta da Taverna
    { type: 'point', color: 0xffb060, intensity: 9, distance: 8, pos: [HOTEL_C.cx - 5, 2, HOTEL_C.cz], flicker: true }, // a varanda do Hotel
    { type: 'point', color: 0x3aff8a, intensity: 8, distance: 7, pos: [-10.5, 1.2, -12.5] }, // o cristal verde
  ],
  particles: [
    { color: 0xb8a0e0, count: 260, area: 100, height: 6, rise: -0.05, drift: 0.9, size: 0.06, opacity: 0.5 }, // poeira fria no vento
    { color: 0x0a080c, count: 60, area: 12, height: 4, rise: 0.15, drift: 0.3, size: 0.05, opacity: 0.75, center: [0, 0.2, 0] }, // cinza preta subindo do Labirinto
  ],
  // A NÉVOA: o banco grosso transbordando do Labirinto, um véu ralo por todo o campo e a névoa da Fazenda
  // (Ato 1: as criaturas saem dela)
  mist: {
    // o anel ralo por todo o campo (a luta precisa ser vista: opacidade baixa, só um véu); os bancos densos ficam
    // FORA do anel onde a luta começa (spawns em z 14,5)
    color: 0x6a5a90, count: 70, inner: 10, radius: 48, height: 1.4, size: 9, opacity: 0.16, swirl: 0.03,
    banks: [
      { at: [0, 0], radius: 6, count: 24, y: 2.5, height: 7, size: 12, opacity: 0.65 }, // o Labirinto transbordando
      { at: [-8, -39], radius: 12, count: 16, y: 1, height: 4, size: 12, opacity: 0.45 }, // a mata atrás da Fazenda (de onde as criaturas saem no Ato 1)
      { at: [-44, -30], radius: 9, count: 10, y: 4, height: 4, size: 11, opacity: 0.4 }, // a boca das Minas
      { at: [0, 40], radius: 14, count: 12, y: 1, height: 4, size: 12, opacity: 0.45 }, // o Bosque
    ],
  },
};


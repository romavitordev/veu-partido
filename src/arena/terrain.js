// TERRENO COM ALTURA para os campos de batalha abertos (Santo Berço — Campo de Batalha). Puro (sem Three.js), para
// rodar igual nos dois computadores do online (lockstep) e nos testes em Node.
//
// Duas camadas:
//  1. o CHÃO: um mapa de altura em grade (amostrado uma vez de uma função), lido com interpolação bilinear;
//  2. as SUPERFÍCIES: blocos (muros, pedestais, carroças, paredes das casas), rampas e telhados de duas águas.
//
// A REGRA DA PONTINHA (dono, 2026-12-11: "não dá pra o personagem ficar numa pontinha em cima de uma cruz no topo de
// uma igreja"): uma superfície só sustenta o lutador se tiver pelo menos TERRAIN.minFoot de largura nos dois sentidos e
// inclinação de até TERRAIN.maxSlope. O que for mais estreito ou mais íngreme continua sólido (empurra para fora),
// mas não serve de chão: quem cai em cima escorrega para a beirada.
//
// Convenções: x direita, y cima, z na direção da câmera inicial (as mesmas do resto do jogo). Cada superfície é um
// retângulo (cx, cz, hw, hd) girado por rot em volta do eixo y; bottom é onde o sólido começa (passarela: dá para
// passar por baixo).

export const TERRAIN = {
  stepUp: 0.45, // degrau que se sobe andando (meio-fio, soleira); acima disso o sólido barra
  snapDown: 0.4, // descendo rampa ou terreno: cola no chão até esta queda (sem "cair" a cada passo)
  edgeGrace: 0.2, // o pé ainda segura nesta folga além da beirada
  minFoot: 0.8, // largura mínima para ficar em cima (o corpo tem 0,5 m de raio)
  maxSlope: (35 * Math.PI) / 180, // inclinação máxima pisável
  headroom: 1.9, // altura do corpo: o sólido que começa acima da cabeça não barra (passa-se por baixo)
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ponto do mundo → coordenadas locais da superfície (u ao longo de hw, v ao longo de hd)
function toLocal(s, x, z) {
  const dx = x - s.cx;
  const dz = z - s.cz;
  return { u: dx * s.cos - dz * s.sin, v: dx * s.sin + dz * s.cos };
}

// prepara uma superfície: guarda seno/cosseno e decide se ela é pisável
export function makeSurface(o) {
  const s = {
    kind: o.kind || 'box', // 'box' | 'ramp' | 'gable'
    cx: o.cx, cz: o.cz, hw: o.hw, hd: o.hd,
    rot: o.rot || 0,
    top: o.top, // box: altura do topo; ramp: topo na ponta +v; gable: a cumeeira
    low: o.low ?? 0, // ramp: altura na ponta −v; gable: o beiral
    bottom: o.bottom ?? -50,
    name: o.name || '',
    climb: o.climb !== false, // false: nunca vira chão (a sebe do Labirinto, cristais)
    base: o.base ?? 0, // o chão no centro da peça (campo de batalha: as alturas do layout são relativas a ele)
  };
  s.cos = Math.cos(s.rot);
  s.sin = Math.sin(s.rot);
  let slope = 0;
  if (s.kind === 'ramp') slope = Math.atan2(Math.abs(s.top - s.low), 2 * s.hd);
  else if (s.kind === 'gable') slope = Math.atan2(Math.abs(s.top - s.low), s.hd); // cumeeira ao longo de u
  s.slope = slope;
  s.standable = s.climb && 2 * s.hw >= TERRAIN.minFoot && 2 * s.hd >= TERRAIN.minFoot && slope <= TERRAIN.maxSlope + 1e-6;
  return s;
}

// altura do topo da superfície no ponto local (u, v), já dentro dela
function topAt(s, v) {
  if (s.kind === 'ramp') return s.low + ((v + s.hd) / (2 * s.hd)) * (s.top - s.low);
  if (s.kind === 'gable') return s.low + (1 - Math.abs(v) / s.hd) * (s.top - s.low);
  return s.top;
}

// o topo da superfície acima de (x, z) com margem m (positiva: aumenta a área); null se o ponto está fora
export function surfaceTop(s, x, z, m = 0) {
  const { u, v } = toLocal(s, x, z);
  if (Math.abs(u) > s.hw + m || Math.abs(v) > s.hd + m) return null;
  return topAt(s, clamp(v, -s.hd, s.hd));
}

// MAPA DE ALTURA: amostra fn(x, z) numa grade de `step` metros cobrindo o retângulo; leitura bilinear
export function makeHeightfield(fn, { minX, maxX, minZ, maxZ, step = 1 }) {
  const w = Math.round((maxX - minX) / step) + 1;
  const h = Math.round((maxZ - minZ) / step) + 1;
  const data = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) data[j * w + i] = fn(minX + i * step, minZ + j * step);
  return {
    minX, minZ, step, w, h, data,
    at(x, z) {
      const fx = clamp((x - minX) / step, 0, w - 1.0001);
      const fz = clamp((z - minZ) / step, 0, h - 1.0001);
      const i = Math.floor(fx);
      const j = Math.floor(fz);
      const tx = fx - i;
      const tz = fz - j;
      const a = data[j * w + i];
      const b = data[j * w + i + 1];
      const c = data[(j + 1) * w + i];
      const d = data[(j + 1) * w + i + 1];
      return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
    },
  };
}

export function createTerrain({ height = null, surfaces = [] } = {}) {
  const list = surfaces.map(makeSurface);
  // grade grossa de busca (8 m): cada célula lista as superfícies que encostam nela
  const CELL = 8;
  const buckets = new Map();
  const key = (i, j) => i * 73856093 ^ j * 19349663;
  for (const s of list) {
    const r = Math.hypot(s.hw, s.hd) + 1;
    for (let i = Math.floor((s.cx - r) / CELL); i <= Math.floor((s.cx + r) / CELL); i++) {
      for (let j = Math.floor((s.cz - r) / CELL); j <= Math.floor((s.cz + r) / CELL); j++) {
        const k = key(i, j);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(s);
      }
    }
  }
  const near = (x, z) => buckets.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
  const base = (x, z) => (height ? height.at(x, z) : 0);

  const T = {
    surfaces: list,
    heightAt: base,

    // o CHÃO debaixo de quem está em (x, y, z): a superfície pisável mais alta cujo topo está até um degrau acima
    // dos pés (ninguém "sobe" num telhado por estar embaixo dele). Sem nenhuma, o terreno.
    groundAt(x, z, y = Infinity) {
      let g = base(x, z);
      const lim = y + TERRAIN.stepUp;
      for (const s of near(x, z)) {
        if (!s.standable) continue;
        const t = surfaceTop(s, x, z, TERRAIN.edgeGrace);
        if (t !== null && t <= lim && t > g) g = t;
      }
      return g;
    },

    // empurra um corpo (cilindro de raio r com os pés em pos.y) para fora das superfícies que ele não consegue
    // subir: só as que vão acima de um degrau dos pés e começam abaixo da cabeça
    resolve(pos, r) {
      for (const s of near(pos.x, pos.z)) {
        const { u, v } = toLocal(s, pos.x, pos.z);
        if (Math.abs(u) > s.hw + r || Math.abs(v) > s.hd + r) continue;
        if (s.bottom > pos.y + TERRAIN.headroom) continue; // passa por baixo
        const t = topAt(s, clamp(v, -s.hd, s.hd));
        if (s.standable && t <= pos.y + TERRAIN.stepUp) continue; // está em cima (ou sobe o degrau)
        // ponto mais perto do retângulo (local) e saída pelo lado mais curto
        const cu = clamp(u, -s.hw, s.hw);
        const cv = clamp(v, -s.hd, s.hd);
        let du = u - cu;
        let dv = v - cv;
        let d = Math.hypot(du, dv);
        let nu, nv;
        if (d > 1e-5) {
          if (d >= r) continue;
          nu = cu + (du / d) * r;
          nv = cv + (dv / d) * r;
        } else {
          // centro dentro: sai pela face mais próxima (no telhado íngreme, isso é o "escorregar")
          const opts = [[s.hw + r, v, s.hw - u], [-s.hw - r, v, s.hw + u], [u, s.hd + r, s.hd - v], [u, -s.hd - r, s.hd + v]];
          opts.sort((a, b) => a[2] - b[2]);
          nu = opts[0][0];
          nv = opts[0][1];
        }
        pos.x = s.cx + nu * s.cos + nv * s.sin;
        pos.z = s.cz - nu * s.sin + nv * s.cos;
      }
    },

    // um ponto (projétil, raio da câmera) está dentro de algo sólido?
    blocks(p, r = 0) {
      if (p.y < base(p.x, p.z) - 0.05) return true;
      for (const s of near(p.x, p.z)) {
        if (p.y < s.bottom) continue;
        const t = surfaceTop(s, p.x, p.z, r);
        if (t !== null && p.y < t) return true;
      }
      return false;
    },

    // BEIRADA para agarrar (escalada): à frente de `pos` na direção (dx, dz), até `reach` m, um topo pisável entre
    // minUp e maxUp acima dos pés. Devolve { x, z, y } — o ponto em cima, já um pouco para dentro — ou null
    ledge(pos, dx, dz, { reach = 0.9, minUp = 0.5, maxUp = 2.3 } = {}) {
      const len = Math.hypot(dx, dz);
      if (len < 1e-4) return null;
      dx /= len;
      dz /= len;
      let best = null;
      for (let k = 0.35; k <= reach + 1e-6; k += 0.15) {
        const x = pos.x + dx * k;
        const z = pos.z + dz * k;
        for (const s of near(x, z)) {
          if (!s.standable) continue;
          const t = surfaceTop(s, x, z, 0);
          if (t === null) continue;
          const up = t - pos.y;
          if (up < minUp || up > maxUp) continue;
          // sobe para dentro da superfície (meio metro além da beirada), onde há chão de verdade
          const ix = x + dx * 0.5;
          const iz = z + dz * 0.5;
          const ti = surfaceTop(s, ix, iz, 0);
          const p = ti !== null ? { x: ix, z: iz, y: ti } : { x, z, y: t };
          if (!best || p.y > best.y) best = p;
        }
        if (best) return best;
      }
      return null;
    },
  };
  return T;
}

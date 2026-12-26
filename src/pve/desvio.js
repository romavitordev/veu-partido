// CONTORNAR TRONCO: quem persegue em linha reta e só é empurrado para fora fica parado atrás da árvore (medido: mais da
// metade das vezes). Aqui o passo que o tronco comeu vira passo para o lado, sempre o mesmo lado até passar.
export const CORPO = 0.42; // o corpo que bate no tronco; as pernas passam por cima da casca
const LEMBRA = 0.7; // segundos com o mesmo lado depois do último encosto: dois troncos juntos viram um obstáculo só
const DESISTE = 1.6; // encostada tanto tempo assim, está num bolsão de troncos na beira da mata: passa por cima, em vez de travar

// mem = { lado, t, preso } de cada aranha; `ant` é onde ela estava no quadro anterior. Devolve se encostou
export function contorna(mem, pos, ant, troncos, dt, r = CORPO) {
  mem.t = Math.max(0, (mem.t || 0) - dt);
  mem.preso = mem.t ? (mem.preso || 0) + dt : 0;
  if (mem.preso > DESISTE) { if (troncos.some((k) => Math.hypot(pos.x - k.x, pos.z - k.z) < k.r + r)) mem.t = LEMBRA; return false; }
  let passo = Math.min(Math.hypot(pos.x - ant.x, pos.z - ant.z), 0.4), bateu = false;
  for (let volta = 0; volta < 3; volta++) {
    let c = null, fundo = 1e-4;
    for (const k of troncos) {
      const dx = pos.x - k.x, dz = pos.z - k.z, m = k.r + r;
      if (Math.abs(dx) > m || Math.abs(dz) > m) continue;
      const f = m - Math.hypot(dx, dz);
      if (f > fundo) { fundo = f; c = k; }
    }
    if (!c) break;
    let nx = pos.x - c.x, nz = pos.z - c.z; const d = Math.hypot(nx, nz);
    if (d > 1e-5) { nx /= d; nz /= d; } else { nx = 1; nz = 0; }
    if (!mem.t) mem.lado = (pos.x - ant.x) * nz - (pos.z - ant.z) * nx >= 0 ? 1 : -1; // o lado para onde já ia
    mem.t = LEMBRA; bateu = true;
    pos.x = c.x + nx * (c.r + r); pos.z = c.z + nz * (c.r + r);
    const s = Math.min(passo, fundo); passo -= s;
    pos.x += nz * mem.lado * s; pos.z -= nx * mem.lado * s;
  }
  return bateu;
}

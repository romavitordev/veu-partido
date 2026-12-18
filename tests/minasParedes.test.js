// as paredes de pedra das Minas (área andável por trecho) e o ponto de retomada
import test from 'node:test';
import assert from 'node:assert/strict';
import { GATES, openRects, minasFromScenes } from '../src/pve/minasWalls.js';
import { createMinas, MINAS_ROOMS, MINAS_ROUTE } from '../src/pve/minas.js';

const inside = (open, x, z, r = 0.5) => openRects(MINAS_ROOMS, open).some((q) => x >= q.x0 + r && x <= q.x1 - r && z >= q.z0 + r && z <= q.z1 - r);
// dá para andar de a até b? (malha de 0,5 m)
function reach(open, a, b) {
  const key = (x, z) => `${x}|${z}`;
  const todo = [a];
  const seen = new Set([key(...a)]);
  while (todo.length) {
    const [x, z] = todo.pop();
    if (Math.hypot(x - b[0], z - b[1]) < 0.8) return true;
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
      const n = [x + dx, z + dz];
      if (seen.has(key(...n)) || !inside(open, ...n)) continue;
      seen.add(key(...n));
      todo.push(n);
    }
  }
  return false;
}

test('Minas: cada parede segura o trecho seguinte, e derrubada deixa passar', () => {
  GATES.forEach((g, i) => {
    assert.ok(reach(i, [10, 5], g.stand), `o Minerador chega na parede ${g.zone}`);
    assert.ok(!reach(i, [10, 5], MINAS_ROUTE[g.to]), `${g.zone} ainda fechada`);
    assert.ok(reach(i + 1, [10, 5], MINAS_ROUTE[g.to]), `${g.zone} aberta`);
  });
});

test('Minas: um save antigo volta pelo que as cenas contam', () => {
  assert.equal(minasFromScenes(['santo_berco_abertura']), null);
  assert.equal(minasFromScenes(['santo_berco_minas_verde', 'santo_berco_minas_vermelha']).open, 2);
  assert.equal(minasFromScenes(['santo_berco_minas_pretos']).boss, undefined);
  assert.equal(minasFromScenes(['santo_berco_minas_pretos', 'santo_berco_minas_verdade']).truth, true);
  assert.ok(createMinas);
});

// O Labirinto Infinito de Santo Berço (pve/labirinto.js): sempre há caminho da entrada até a boca da caverna, e
// nextCell anda sempre para mais perto da saída
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labMaze, nextCell, LAB_ENTRY, LAB_EXIT } from '../src/pve/labirinto.js';

function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

test('labirinto: o caminho da entrada chega à saída seguindo nextCell', () => {
  for (let k = 1; k <= 30; k++) {
    const M = labMaze(seeded(k));
    assert.ok(Number.isFinite(M.total) && M.total > 0);
    let [c, r] = [LAB_ENTRY.c, LAB_ENTRY.r];
    let steps = 0;
    while (!(c === LAB_EXIT.c && r === LAB_EXIT.r)) {
      const n = nextCell(M, c, r);
      assert.ok(n, `sem próxima célula em ${c},${r}`);
      assert.ok(M.dist[n[1]][n[0]] < M.dist[r][c]);
      [c, r] = n;
      assert.ok(++steps <= M.total);
    }
    assert.equal(steps, M.total);
  }
});

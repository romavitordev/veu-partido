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

test('labirinto: as sebes vivas nunca separam uma célula da saída nem fecham onde há gente', async () => {
  const { planShift, LAB_DIFF } = await import('../src/pve/labirinto.js');
  const { mazeDistances } = await import('../src/pve/maze.js');
  for (let k = 1; k <= 25; k++) {
    const rng = seeded(k * 7);
    const M = labMaze(rng, 'annihilation');
    assert.equal(M.m.cols, LAB_DIFF.annihilation.cols);
    const avoid = [[M.entry.c, M.entry.r], [2, 3]];
    for (let round = 0; round < 6; round++) {
      const P = planShift(M, { rng, swaps: 3, avoid, from: [M.entry.c, M.entry.r] });
      assert.equal(P.open.length, P.close.length);
      for (const w of P.close) {
        const cells = w.k === 'v' ? [[w.c, w.r], [w.c + 1, w.r]] : [[w.c, w.r], [w.c, w.r + 1]];
        assert.ok(!cells.some(([c, r]) => avoid.some(([a, b]) => a === c && b === r)), 'fechou encostado em alguém');
      }
      for (const w of P.open) (w.k === 'v' ? M.m.v : M.m.h)[w.r][w.c] = false;
      for (const w of P.close) (w.k === 'v' ? M.m.v : M.m.h)[w.r][w.c] = true;
      const d = mazeDistances(M.m, M.exit.c, M.exit.r);
      assert.ok(d.every((row) => row.every(Number.isFinite)), 'uma célula ficou sem caminho');
    }
  }
});

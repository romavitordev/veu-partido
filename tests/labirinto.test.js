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

test('labirinto: a sebe nunca alonga o caminho de quem vem atrás até o portador', async () => {
  const { planShift, pathCells } = await import('../src/pve/labirinto.js');
  const { mazeDistances } = await import('../src/pve/maze.js');
  for (let k = 1; k <= 25; k++) {
    const rng = seeded(k * 13);
    const M = labMaze(rng, 'superhard');
    // o portador alguns passos à frente da entrada, o outro na entrada
    let car = [M.entry.c, M.entry.r];
    for (let i = 0; i < 5; i++) car = nextCell(M, car[0], car[1]) || car;
    const fol = [M.entry.c, M.entry.r];
    for (let round = 0; round < 6; round++) {
      const before = mazeDistances(M.m, car[0], car[1])[fol[1]][fol[0]];
      const avoid = [car, ...pathCells(M.m, fol, car)];
      const P = planShift(M, { rng, swaps: 3, avoid, from: car });
      for (const w of P.open) (w.k === 'v' ? M.m.v : M.m.h)[w.r][w.c] = false;
      for (const w of P.close) (w.k === 'v' ? M.m.v : M.m.h)[w.r][w.c] = true;
      M.dist = mazeDistances(M.m, M.exit.c, M.exit.r);
      assert.ok(mazeDistances(M.m, car[0], car[1])[fol[1]][fol[0]] <= before, 'a sebe cortou quem vinha atrás');
    }
  }
});

test('labirinto: as trocas não empurram a caverna para longe (no máx. +2 por troca, nunca acima da entrada)', async () => {
  const { planShift, HEDGE } = await import('../src/pve/labirinto.js');
  const { mazeDistances } = await import('../src/pve/maze.js');
  for (let k = 1; k <= 20; k++) {
    const rng = seeded(k * 31);
    const M = labMaze(rng, 'annihilation');
    const from = [M.entry.c, M.entry.r];
    for (let round = 0; round < 40; round++) { // o portador parado, trocando sem parar (o pior caso)
      const before = M.dist[from[1]][from[0]];
      const P = planShift(M, { rng, swaps: 3, avoid: [from], from });
      for (const w of P.open) (w.k === 'v' ? M.m.v : M.m.h)[w.r][w.c] = false;
      for (const w of P.close) (w.k === 'v' ? M.m.v : M.m.h)[w.r][w.c] = true;
      M.dist = mazeDistances(M.m, M.exit.c, M.exit.r);
      const after = M.dist[from[1]][from[0]];
      assert.ok(after <= Math.max(before, Math.min(before + HEDGE.stretch, M.total)), `cresceu ${before} → ${after}`);
      assert.ok(after <= Math.max(M.total, before), 'passou do tamanho da entrada');
    }
  }
});

test('labirinto: baús e espirais falsos ficam em becos diferentes do baú de verdade', async () => {
  const { labChests, labDecoys, LAB_DIFF } = await import('../src/pve/labirinto.js');
  for (const [diff, cfg] of Object.entries(LAB_DIFF)) for (let k = 1; k <= 15; k++) {
    const M = labMaze(seeded(k * 11), diff);
    const real = labChests(M);
    const D = labDecoys(M, real);
    assert.ok(D.chests.length <= cfg.fakes && D.spirals.length <= 2);
    const at = [...real, ...D.chests, ...D.spirals].map((s) => `${s.x},${s.z}`);
    assert.equal(new Set(at).size, at.length, 'dois no mesmo beco');
  }
});

test('labirinto: o prazo é folgado — mais que o dobro do caminho andando', async () => {
  const { LAB_DIFF, LAB } = await import('../src/pve/labirinto.js');
  for (const [diff, cfg] of Object.entries(LAB_DIFF)) for (let k = 1; k <= 30; k++) {
    const M = labMaze(seeded(k * 5), diff);
    assert.ok(cfg.time > 2 * (M.total * LAB.cell) / 4, `${diff}: ${cfg.time}s para ${M.total} células`);
  }
});

function act(M, players, run = {}) {
  // só o que as contas usam: sem cena, som nem tela
  return import('../src/pve/labirinto.js').then(({ LabirintoAct }) => {
    const said = [];
    const A = Object.create(LabirintoAct.prototype);
    Object.assign(A, { M, cfg: M.cfg, ways: new Map(), losses: new Map(), far: new Map(), pulls: 0, late: false, foeT: 0, decoys: [], tasks: null,
      w: { arena: { colliders: [], boxes: [], radius: 200 }, audio: { play() {} } },
      d: { players, run, copias: [], hud: { callout: (t) => said.push(t) }, hint: (t) => said.push(t), spawnFoe(type, pos) { this.copias.push({ alive: true, foe: type, pos, state: 'chase' }); } } });
    return { A, said };
  });
}
const body = (x, z) => ({ pos: { x, y: 0, z, copy(o) { this.x = o.x; this.z = o.z; } }, yaw: 0, radius: 0.4, health: 100, maxHealth: 100, state: 'idle', knockOut() { this.state = 'ko'; } });

test('labirinto: na 3ª vez perdido cai; cada jogador tem a sua conta', async () => {
  const M = labMaze(seeded(3), 'normal');
  const C = body(0, 0), a = body(40, 0), b = body(40, 0);
  const { A } = await act(M, [C, a, b]);
  A.pullBack(a, C); A.pullBack(b, C); A.pullBack(a, C);
  assert.equal(a.state, 'idle');
  assert.ok(a.health > 80, 'as duas primeiras só machucam');
  A.pullBack(a, C);
  assert.equal(a.state, 'ko');
  assert.equal(b.state, 'idle');
});

test('labirinto: os Luzidios só vêm depois do prazo, até o limite, longe da vista', async () => {
  const { LAB_FOES } = await import('../src/pve/labirinto.js');
  const { cellPos } = await import('../src/pve/labirinto.js');
  const M = labMaze(seeded(9), 'hard');
  const P = cellPos(M.entry.c, M.entry.r, M);
  const { A } = await act(M, [body(P.x, P.z)]);
  for (let i = 0; i < 100; i++) A.updateFoes(1);
  assert.equal(A.d.copias.length, 0);
  A.late = true;
  for (let i = 0; i < 100; i++) A.updateFoes(1);
  assert.equal(A.d.copias.length, M.cfg.foes);
  for (const z of A.d.copias) assert.ok(Math.hypot(z.pos.x - P.x, z.pos.z - P.z) >= LAB_FOES.near);
});

test('labirinto: steer leva de qualquer célula até o alvo sem atravessar sebe', async () => {
  const { cellPos, cellAt } = await import('../src/pve/labirinto.js');
  const M = labMaze(seeded(21), 'normal');
  const { A } = await act(M, []);
  const to = cellPos(M.exit.c, M.exit.r, M);
  const pos = { ...cellPos(M.entry.c, M.entry.r, M) };
  let n = 0;
  for (; n < 400; n++) {
    const g = A.steer(pos, to) || to;
    const [c, r] = cellAt(pos.x, pos.z, M), [gc, gr] = cellAt(g.x, g.z, M);
    assert.ok(Math.abs(c - gc) + Math.abs(r - gr) <= 1, 'pulou uma célula');
    pos.x = g.x; pos.z = g.z;
    if (g === to) break;
  }
  assert.ok(n < 400, 'nunca chegou');
});

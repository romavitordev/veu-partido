import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAVERNA, inCell, onPuddle, PUDDLES, RECTS, SANTO } from '../src/pve/caverna.js';
import { ESCAPE_ACTIONS, EscapeRules } from '../src/pve/cavernaGolpes.js';
import { shelter } from '../src/pve/cavernaFights.js';
import { labChests, labMaze } from '../src/pve/labirinto.js';

test('a grade do preso que ataca só fecha com a cela vazia (corredor não conta como dentro)', () => {
  assert.ok(inCell(4, -6, -12) && inCell(4, -3, -12), 'dentro e no vão');
  assert.ok(!inCell(4, 0, -12) && !inCell(4, -1.9, -12) && !inCell(4, -6, -3.5), 'corredor e cela vizinha');
});

test('as poças do jogo são as mesmas do cenário do Blender, e o caminho nunca é só lodo', () => {
  const py = readFileSync(new URL('../tools/blender/arena_santo_berco_caverna.py', import.meta.url), 'utf8');
  const list = py.match(/PUDDLES = \[(.*)\]/)[1].match(/-?\d+(\.\d+)?/g).map(Number);
  assert.deepEqual(list, PUDDLES.flat());
  assert.ok(onPuddle(-4.6, 30) && !onPuddle(0, 20) && !onPuddle(CAVERNA.start.x, CAVERNA.start.z));
});

test('os abrigos do Tempo Parado e os baús ficam em chão andável', () => {
  const inside = (x, z, r) => [...RECTS, ...SANTO].some(([a, b, c, d]) => x >= a + r && x <= b - r && z >= c + r && z <= d - r);
  for (const [x, z] of [...shelter(), ...CAVERNA.chests]) assert.ok(inside(x, z, 0.8), `${x}, ${z}`);
});

test('escapar do Deus da Morte: acertar solta, errar três vezes ou esperar perde', () => {
  const run = (press) => { const R = new EscapeRules({ need: 4, miss: 2, rand: () => 0.3 }); let t = 0; while (!R.result && t < 20) { R.step(1 / 60, press(R)); t += 1 / 60; } return [R.result, t]; };
  assert.equal(run((R) => ({ [R.want]: true }))[0], 'free');
  assert.equal(run(() => ({}))[0], 'lost');
  assert.equal(run(() => Object.fromEntries(ESCAPE_ACTIONS.map((a) => [a, true])))[0], 'lost', 'apertar tudo não vale');
  const [, t] = run((R) => (R.left < R.limit - 0.45 ? { [R.want]: true } : {}));
  assert.ok(t > 1.5 && t < 4, `quem reage em 0,45 s sai em ${t.toFixed(1)} s`);
});

test('o baú do Labirinto cai num beco perto do caminho', () => {
  let n = 0;
  for (let i = 0; i < 40; i++) { const c = labChests(labMaze(Math.random, 'normal')); if (c.length) { n++; assert.ok(Number.isFinite(c[0].x + c[0].z + c[0].yaw)); } }
  assert.ok(n > 25, `${n} de 40`);
});

// TORRE: vencer para liberar (game/towerRoster.js) com o elenco de verdade
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER } from '../src/characters/index.js';
import { TOWERS, TOWER_DIFFICULTIES, VILLAINS, buildTower, towerFloorCount } from '../src/game/tower.js';
import { STARTERS, TITLES, needOf, loadRoster, isFree, wouldFree, leftFor, freeByWin, rewardClear, towerCoins, fromProgress } from '../src/game/towerRoster.js';
import { loadPve } from '../src/pve/save.js';

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const byId = (id) => ROSTER.find((c) => c.id === id);
const formOf = (id) => byId(id) || { id, name: id };

test('começa com 8 liberados e todo o resto tem uma dificuldade', () => {
  mem.clear();
  const d = loadRoster(ROSTER);
  assert.equal(STARTERS.length, 8);
  assert.equal(ROSTER.filter((c) => isFree(d, c.id)).length, 8);
  for (const c of ROSTER) if (!STARTERS.includes(c.id)) assert.ok(TOWER_DIFFICULTIES.includes(needOf(c)), c.id);
  assert.equal(needOf(byId('magistrada')), 'superhard');
  assert.equal(needOf(byId('verissimo')), 'normal');
  assert.equal(needOf(byId('kaiser')), 'hard');
  assert.equal(needOf(byId('fantasma')), 'veryhard');
  assert.equal(needOf(byId('quibungo')), 'superhard');
});

test('a Magistrada só libera no Super Difícil, na hora, uma vez, e fica gravada', () => {
  mem.clear();
  const d = loadRoster(ROSTER);
  assert.equal(freeByWin(d, ROSTER, byId('magistrada'), 'veryhard'), false);
  assert.equal(freeByWin(d, ROSTER, byId('magistrada'), 'superhard'), true);
  assert.equal(freeByWin(d, ROSTER, byId('magistrada'), 'superhard'), false);
  assert.ok(isFree(loadRoster(ROSTER), 'magistrada'));
});

test('dificuldade maior também vale; no Fácil ninguém é liberado', () => {
  mem.clear();
  const d = loadRoster(ROSTER);
  assert.ok(wouldFree(d, ROSTER, byId('verissimo'), 'superhard'));
  assert.equal(leftFor(d, ROSTER, 'easy'), 0);
  const left = TOWER_DIFFICULTIES.map((x) => leftFor(d, ROSTER, x));
  assert.deepEqual(left, [...left].sort((a, b) => a - b));
  assert.equal(left.at(-1), ROSTER.length - STARTERS.length);
});

test('os andares trazem primeiro quem falta liberar naquela dificuldade', () => {
  mem.clear();
  const d = loadRoster(ROSTER);
  for (let seed = 1; seed < 40; seed++) {
    const run = buildTower({ tower: TOWERS[6], player: byId('dara'), roster: ROSTER, getForm: formOf, arenas: ['a'], difficulty: 'normal', seed, frees: (c) => wouldFree(d, ROSTER, c, 'normal') });
    assert.ok(run.floors.slice(0, -1).every((f) => f.frees && needOf(f.def) === 'normal'));
    assert.equal(new Set(run.floors.slice(0, -1).map((f) => f.def.id)).size, TOWERS[6].floors);
  }
});

test('dá para liberar o elenco inteiro só subindo torres', () => {
  mem.clear();
  const d = loadRoster(ROSTER);
  let runs = 0;
  while (leftFor(d, ROSTER, 'superhard') && runs++ < 60) {
    const run = buildTower({ tower: TOWERS[runs % 7], player: byId('dara'), roster: ROSTER, getForm: formOf, arenas: ['a'], difficulty: 'superhard', seed: runs, frees: (c) => wouldFree(d, ROSTER, c, 'superhard') });
    for (const f of run.floors) freeByWin(d, ROSTER, f.def, 'superhard');
  }
  assert.equal(leftFor(d, ROSTER, 'superhard'), 0);
  assert.ok(runs <= 30, `levou ${runs} subidas`);
});

test('zerar dá moedas do Outro Lado (mais na dificuldade maior) e o título do vilão uma vez', () => {
  mem.clear();
  const d = loadRoster(ROSTER);
  assert.deepEqual([...TITLES].sort(), [...VILLAINS].sort());
  const coins = TOWER_DIFFICULTIES.map((x) => towerCoins(TOWERS[0], x));
  assert.ok(coins.every((n, i) => n > 0 && (!i || n > coins[i - 1])));
  const before = loadPve().coins;
  const r = rewardClear(d, { tower: TOWERS[0], difficulty: 'normal', boss: 'erin_caos' });
  assert.equal(r.title, 'erin_caos');
  assert.equal(loadPve().coins, before + r.coins);
  assert.equal(rewardClear(d, { tower: TOWERS[0], difficulty: 'hard', boss: 'erin_caos' }).title, null);
  assert.equal(loadRoster(ROSTER).titles.erin_caos, 2);
});

test('quem já tinha zerado torres recebe um personagem por andar, da dificuldade alcançada', () => {
  assert.deepEqual(fromProgress(ROSTER, {}).free, []);
  const one = fromProgress(ROSTER, { t1: 0 });
  assert.equal(one.free.length, towerFloorCount(TOWERS[0]));
  assert.ok(one.free.every((id) => needOf(byId(id)) === 'normal'));
  const top = fromProgress(ROSTER, { t1: 4, babel: 3 });
  assert.equal(top.free.length, towerFloorCount(TOWERS[0]) + towerFloorCount(TOWERS[7]));
  assert.ok(top.free.slice(0, 5).every((id) => needOf(byId(id)) === 'superhard'));
  assert.equal(top.titles.deus_morte, 3);
  assert.equal(new Set(top.free).size, top.free.length);
});

test('gravação quebrada não derruba a Torre', () => {
  mem.clear();
  mem.set('arena_torre_elenco', '{quebrado');
  assert.deepEqual(loadRoster(ROSTER).free, []);
});

test('armazenamento cheio: o liberado vale até fechar o jogo', () => {
  mem.clear();
  const grava = globalThis.localStorage.setItem;
  globalThis.localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  try {
    assert.ok(freeByWin(loadRoster(ROSTER), ROSTER, byId('verissimo'), 'normal'));
    assert.ok(isFree(loadRoster(ROSTER), 'verissimo'));
  } finally { globalThis.localStorage.setItem = grava; }
  freeByWin(loadRoster(ROSTER), ROSTER, byId('porteiro'), 'normal'); // voltou a caber: grava tudo
  assert.ok(JSON.parse(mem.get('arena_torre_elenco')).free.includes('verissimo'));
});

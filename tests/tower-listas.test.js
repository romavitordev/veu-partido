// Cada torre tem a lista dela (dono, 2026-12-26: a I e a II eram iguais)
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER } from '../src/characters/index.js';
import { TOWERS, VILLAINS } from '../src/game/tower.js';
import { poolOf } from '../src/game/towerRoster.js';

const torres = TOWERS.filter((t) => !t.gauntlet);

test('todo lutador aparece em uma torre, e só em uma', () => {
  for (const c of ROSTER) assert.deepEqual(torres.filter((t) => poolOf(t, ROSTER).includes(c)).length, 1, `${c.id} (${c.origin})`);
});

test('a lista enche os andares, e o vilão cresce de torre em torre', () => {
  for (const t of torres) assert.ok(poolOf(t, ROSTER).length >= t.floors && t.tema && t.bosses.every((b) => VILLAINS.includes(b)), t.id);
  assert.deepEqual(VILLAINS.filter((v) => !torres.some((t) => t.bosses.includes(v))), []);
  const buffs = TOWERS.map((t) => t.bossBuff || 1);
  assert.deepEqual(buffs, [...buffs].sort((a, b) => a - b));
});

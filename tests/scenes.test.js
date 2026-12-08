import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, pickScene } from '../src/pve/scenes.js';
import { LOCALES, SUPPORTED_LANGUAGES } from '../src/i18n/index.js';
import { DUNGEONS } from '../src/pve/dungeons.js';

test('cenas: ids únicos, fase existente e toda fala com texto em todos os idiomas', () => {
  const ids = new Set();
  for (const s of SCENES) {
    assert.ok(!ids.has(s.id), `id repetido ${s.id}`);
    ids.add(s.id);
    if (s.dungeon) assert.ok(DUNGEONS[s.dungeon], `${s.id}: fase ${s.dungeon} não existe`);
    assert.ok(s.after && s.after.kind && s.after.count >= 1, `${s.id}: sem "after"`);
    for (const l of s.lines) {
      assert.ok(l.who, `${s.id}: fala sem quem fala`);
      for (const { id } of SUPPORTED_LANGUAGES) assert.ok(LOCALES[id][l.key], `${s.id}: ${l.key} sem texto em ${id}`);
    }
  }
  for (const { id } of SUPPORTED_LANGUAGES) for (const k of ['dialogue.next', 'dialogue.skip']) assert.ok(LOCALES[id][k], `${id}: ${k}`);
});

test('cenas: pickScene escolhe pelo momento, filtra as falas pela condição e não repete', () => {
  const list = [{ id: 'a', dungeon: 'x', after: { kind: 'fight', count: 1 }, lines: [
    { who: 'player', key: 'k1' }, { who: 'team', key: 'k2', if: 'team' }, { who: 'player', key: 'k3', if: 'solo' }] }];
  assert.equal(pickScene({ dungeon: 'y', kind: 'fight', count: 1 }, list), null, 'outra fase');
  assert.equal(pickScene({ dungeon: 'x', kind: 'fight', count: 2 }, list), null, 'outra sala');
  assert.equal(pickScene({ dungeon: 'x', kind: 'waves', count: 1 }, list), null, 'outro tipo');
  assert.deepEqual(pickScene({ dungeon: 'x', kind: 'fight', count: 1, hasTeam: false }, list).lines.map((l) => l.key), ['k1', 'k3']);
  assert.deepEqual(pickScene({ dungeon: 'x', kind: 'fight', count: 1, hasTeam: true }, list).lines.map((l) => l.key), ['k1', 'k2']);
  assert.equal(pickScene({ dungeon: 'x', kind: 'fight', count: 1, seen: ['a'] }, list), null, 'já rodou nesta tentativa');
});

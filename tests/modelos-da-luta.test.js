import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { modelsFor, BY_TYPE, BY_CHAR } from '../src/models/needs.js';
import { MODEL_IDS } from '../src/models/index.js';
import { ROSTER } from '../src/characters/index.js';
import { ARENA_ORDER } from '../src/arena/index.js';
import { DUNGEON_ORDER } from '../src/pve/dungeons.js';
import { VILLAINS } from '../src/game/tower.js';

const byId = (id) => ROSTER.find((c) => c.id === id);

test('cada lutador pede o próprio modelo e nunca um que não existe', () => {
  for (const c of ROSTER) {
    const ids = modelsFor([c]);
    assert.ok(ids.includes(c.model), c.id);
    for (const id of ids) assert.ok(MODEL_IDS.includes(id), `${c.id}: ${id}`);
  }
});

test('formas, invocações e aliados entram na conta', () => {
  assert.ok(modelsFor([byId('dante')]).includes('dante_aberto'));
  assert.ok(modelsFor([byId('mael')]).includes('bran'));
  assert.deepEqual(['cathal', 'tadg'].filter((m) => !modelsFor([byId('aed')]).includes(m)), []);
  assert.ok(modelsFor([byId('boris')]).includes('damir'));
});

// quem escrever um modelo novo direto no código de combate precisa pôr na lista (senão a luta o baixa no meio)
test('nenhum modelo escrito no código de combate ficou fora da lista', () => {
  const known = new Set([...Object.values(BY_TYPE).flat(), ...Object.values(BY_CHAR).flat(), 'interflorado']);
  const files = readdirSync('src/combat', { recursive: true }).filter((f) => f.endsWith('.js'));
  for (const f of files) {
    const src = readFileSync(`src/combat/${f}`, 'utf8');
    for (const m of src.matchAll(/(?:\bmodel: ?|buildModel\(|allyIn\([a-z]+, ?)'([a-z_]+)'/g)) assert.ok(known.has(m[1]), `${f}: ${m[1]}`);
  }
});

test('retratos e prévias prontos para todos (src/dev/bakeImages.js)', () => {
  for (const id of [...VILLAINS, ...ROSTER.map((c) => c.id)]) assert.ok(existsSync(`public/retratos/${id}.webp`), `retratos/${id}`);
  for (const id of ARENA_ORDER) assert.ok(existsSync(`public/previas/${id}.webp`), `previas/${id}`);
  for (const id of DUNGEON_ORDER) assert.ok(existsSync(`public/previas/fase_${id}.webp`), `previas/fase_${id}`); // src/dev/phaseArt.js
});

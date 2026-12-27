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
  for (const id of ['fergus', 'fergus_assombracao']) assert.ok(modelsFor([byId(id)]).includes('bran'), id); // "Cuidado, Bran!": estava no Mael, e a cena do Fergus saía com outro corpo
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

// o aliado da cena tem de estar na conta de QUEM tem o especial, com as skins dele: o Bran estava na lista, mas na do Mael
test('quem chama um aliado na cena do especial carrega o modelo dele', () => {
  let vistos = 0;
  for (const f of readdirSync('src/combat/specials').filter((x) => x.endsWith('.js'))) {
    for (const cena of readFileSync(`src/combat/specials/${f}`, 'utf8').split(/^export const /m).slice(1)) {
      const type = cena.match(/^\w+/)[0];
      for (const [, model] of cena.matchAll(/allyIn\(c, '(\w+)'/g)) for (const d of ROSTER.filter((x) => x.special?.type === type)) { vistos++; assert.ok(modelsFor([d]).includes(model), `${d.id}: ${model}`); }
    }
  }
  assert.ok(vistos >= 6, `só ${vistos} aliados lidos`);
});

test('retratos e prévias prontos para todos (src/dev/bakeImages.js)', () => {
  for (const id of [...VILLAINS, ...ROSTER.map((c) => c.id)]) assert.ok(existsSync(`public/retratos/${id}.webp`), `retratos/${id}`);
  for (const id of ARENA_ORDER) assert.ok(existsSync(`public/previas/${id}.webp`), `previas/${id}`);
  for (const id of DUNGEON_ORDER) assert.ok(existsSync(`public/previas/fase_${id}.webp`), `previas/fase_${id}`); // src/dev/phaseArt.js
});

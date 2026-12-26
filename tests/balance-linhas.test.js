// Quem tem linha própria em config/balance.js usa a própria, mesmo sendo versão de outro (o Calisto de Enigma usava a do comum)
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER } from '../src/characters/index.js';
import { BALANCE, balanceOf } from '../src/config/balance.js';

test('a linha do balanço vale para o lutador dela', () => {
  for (const c of ROSTER) if (BALANCE[c.id]) assert.equal(balanceOf({ def: c }), BALANCE[c.id], c.id);
});

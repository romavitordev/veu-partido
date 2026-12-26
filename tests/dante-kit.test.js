// O kit do Dante: os golpes novos existem, cada comando é de um golpe só, os números ficam no padrão do elenco, a
// Rotura saiu da base (continua de Olhos Abertos) e nada envelhece ninguém.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import dante from '../src/characters/dante.js';
import aberto from '../src/characters/forms/dante_aberto.js';

const by = Object.fromEntries(dante.abilities.map((a) => [a.id, a]));
const NOVOS = { mergulho: 'carga+dodge', leitura: 'block+jump', glock: 'ranged+back', faca: 'ranged+forward' };
const code = readFileSync(new URL('../src/combat/danteAbilities.js', import.meta.url), 'utf8');

test('dante: os golpes novos existem, com comando, tipo, custo, recarga e dica para a CPU', () => {
  for (const [id, input] of Object.entries(NOVOS)) {
    const a = by[id];
    assert.ok(a, id);
    assert.equal(a.input, input, id);
    assert.ok(a.energyCost >= 10 && a.energyCost <= 35, id);
    assert.ok(a.cooldown >= 6 && a.cooldown <= 25, id);
    assert.ok(a.ai, `${id} sem ai`);
    assert.match(code, new RegExp(`\\n  ${a.type}: \\{`), `${a.type} sem implementação`);
  }
});

test('dante: dano dentro do padrão', () => {
  const dive = by.mergulho.touch + by.mergulho.damage;
  assert.ok(dive >= 60 && dive <= 85, `mergulho ${dive}`);
  assert.ok(by.leitura.damage >= 40 && by.leitura.damage <= 60);
  assert.ok(by.glock.projectile.damage * by.glock.shots <= 50);
  assert.ok(by.faca.damage >= 35 && by.faca.damage <= 55);
});

test('dante: nenhum comando repetido e a base tem de 20 a 22 golpes', () => {
  for (const def of [dante, aberto]) {
    const inputs = def.abilities.map((a) => a.input);
    assert.equal(new Set(inputs).size, inputs.length, def.id);
  }
  const { strikes, name, ...dir } = dante.melee;
  const total = strikes.length + Object.keys(dir).length + 1 + dante.abilities.length + 1;
  assert.ok(total >= 20 && total <= 22, `total ${total}`);
});

test('dante: a Rotura saiu da base e continua de Olhos Abertos (← + □)', () => {
  assert.ok(!by.rotura);
  const r = aberto.abilities.find((a) => a.id === 'rotura');
  assert.equal(r.input, 'ranged+back');
  assert.equal(r.type, 'decadence');
  assert.equal(aberto.ranged.variants.back.ability, 'rotura');
});

test('dante: nada envelhece ninguém', () => {
  for (const a of Object.keys(NOVOS).map((id) => by[id])) {
    assert.doesNotMatch(JSON.stringify(a), /envelhe|aging|"age"/i, a.id);
  }
  assert.doesNotMatch(code, /envelhe|aging|addBuff\(\{ type: 'age/i);
});

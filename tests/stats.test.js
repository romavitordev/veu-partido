// PERFIL (game/stats.js): quem conta, o que conta e o que sobrevive a uma gravação estragada
import { test } from 'node:test';
import assert from 'node:assert/strict';

const guarda = new Map();
globalThis.localStorage = { getItem: (k) => guarda.get(k) ?? null, setItem: (k, v) => guarda.set(k, v) };
const { StatsTracker, loadProfile, cleanProfile, ranking, mostUsed } = await import('../src/game/stats.js');

const lut = (id, extra = {}) => ({ def: { id }, comboHits: 0, comboDamage: 0, ...extra });
const novo = () => { guarda.clear(); return new StatsTracker(); };

test('luta contra a CPU: tempo, vitória e combo de quem joga; a CPU não entra', () => {
  const s = novo(); const m = {}; const a = lut('arthur'); const b = lut('balu');
  s.begin(m, { sides: [0], picks: [['arthur'], ['balu']], versus: true });
  s.tick(1, [a, b]);
  Object.assign(b, { comboHits: 7, comboDamage: 143.6 }); s.tick(1, [a, b]);
  Object.assign(b, { comboHits: 0, comboDamage: 0 }); a.comboHits = 20; a.comboDamage = 400; s.tick(1, [a, b]); // combo da CPU
  s.end(0); s.end(0); // o fim avisado duas vezes vale uma
  const p = loadProfile();
  assert.deepEqual(p.chars, { arthur: { w: 1, l: 0, t: 3 } });
  assert.deepEqual(p.combo, { hits: 7, dmg: 144, by: 'arthur', vs: 'balu' });
  assert.equal(p.fights, 1); assert.equal(p.time, 3);
});

test('duas pessoas: uma luta só, um vence e o outro perde', () => {
  const s = novo();
  s.begin({}, { sides: [0, 1], picks: [['arthur'], ['balu']], versus: true });
  s.tick(2, [lut('arthur'), lut('balu')]); s.end(1);
  const p = loadProfile();
  assert.equal(p.fights, 1); assert.equal(p.time, 2);
  assert.deepEqual(p.chars, { arthur: { w: 0, l: 1, t: 2 }, balu: { w: 1, l: 0, t: 2 } });
});

test('equipe: o tempo é de quem está em campo e a vitória é de todos; transformado conta para a base', () => {
  const s = novo();
  s.begin({}, { sides: [0], picks: [['thiago', 'liz'], ['balu']], versus: true });
  s.tick(5, [lut('thiago_luzidio', { baseForm: { def: { id: 'thiago' } } }), lut('balu')]);
  s.tick(3, [lut('liz'), lut('balu')]); s.end(0);
  assert.deepEqual(loadProfile().chars, { thiago: { w: 1, l: 0, t: 5 }, liz: { w: 1, l: 0, t: 3 } });
});

test('treino e Outro Lado só somam tempo; CPU contra CPU e quem assiste não somam nada', () => {
  const s = novo(); const b = lut('balu', { comboHits: 30, comboDamage: 900 });
  s.begin({}, { sides: [0], picks: [['arthur'], ['balu']], versus: false }); s.tick(4, [lut('arthur'), b]); s.end(0);
  s.begin({}, { sides: [], picks: [['arthur'], ['balu']], versus: true }); s.tick(9, [lut('arthur'), b]); s.end(0);
  const p = loadProfile();
  assert.equal(p.time, 4); assert.equal(p.fights, 0); assert.equal(p.combo, null);
  assert.deepEqual(p.chars, { arthur: { w: 0, l: 0, t: 4 } });
});

test('sair no meio guarda o tempo e não conta derrota', () => {
  const s = novo();
  s.begin({}, { sides: [0], picks: [['arthur'], ['balu']], versus: true });
  s.tick(6, [lut('arthur'), lut('balu')]); s.flush();
  assert.deepEqual(loadProfile().chars.arthur, { w: 0, l: 0, t: 6 });
});

test('gravação estragada não derruba o jogo, e o que presta fica', () => {
  guarda.set('arena_perfil', '{quebrado'); assert.equal(loadProfile().time, 0);
  const p = cleanProfile({ time: 'x', fights: -3, chars: { a: { w: 2, l: null, t: 9 }, b: 7 }, combo: { hits: NaN }, since: 'ontem' });
  assert.deepEqual(p.chars, { a: { w: 2, l: 0, t: 9 } });
  assert.equal(p.time, 0); assert.equal(p.fights, 0); assert.equal(p.combo, null); assert.match(p.since, /^\d{4}-\d\d-\d\d$/);
});

test('ordem da lista: vitórias, depois tempo; o mais usado é o de mais tempo', () => {
  const p = cleanProfile({ chars: { a: { w: 2, l: 0, t: 5 }, b: { w: 2, l: 9, t: 50 }, c: { w: 0, l: 0, t: 900 } } });
  assert.deepEqual(ranking(p).map((c) => c.id), ['b', 'a', 'c']);
  assert.equal(mostUsed(p).id, 'c');
  assert.equal(mostUsed(cleanProfile(null)), null);
});

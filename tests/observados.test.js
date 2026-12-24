import test from 'node:test';
import assert from 'node:assert/strict';
import { observedDefs } from '../src/pve/observados.js';

const P = (id, origin, o = {}) => ({ id, origin, ...o });
const ROSTER = [P('arthur', 'Ordo Realitas'), P('kaiser', 'Ordo Realitas'), P('calisto', 'Ordo Realitas'), P('kaiser_x', 'Ordo Realitas', { baseId: 'kaiser' }), P('dalmo', 'Mascarados'), P('kemi', 'Mascarados'), P('sozinho', undefined)];

test('os Devorados saem de gente ligada a quem joga, nunca do próprio nem de outra equipe', () => {
  const l = observedDefs([ROSTER[0]], ROSTER, { rand: () => 0.5 });
  assert.equal(l.length, 2);
  assert.ok(l.every((d) => d.origin === 'Ordo Realitas' && d.id !== 'arthur'));
  assert.equal(new Set(l.map((d) => d.baseId || d.id)).size, 2, 'uma versão por pessoa');
  assert.equal(l[0].baseId || l[0].id, 'kaiser', 'a ligação de história vem antes da mesma equipe');
});

test('a mesma semente dá os mesmos nos dois computadores, e quem não tem equipe fica sozinho', () => {
  const seq = () => { let k = 7; return () => (k = (k * 16807) % 2147483647) / 2147483647; };
  const pick = () => observedDefs([ROSTER[4]], ROSTER, { rand: seq() }).map((d) => d.id);
  assert.deepEqual(pick(), pick());
  assert.deepEqual(observedDefs([ROSTER[6]], ROSTER), []);
});

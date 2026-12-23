// fotos e testes do Deus da Morte (save bloqueado): `const D = await import('/src/dev/deusMorte.js')`
// D.nasce(): do Ferreiro morto até a cena; D.fala(i, quadros): vai para a fala i e anda; D.fraqueza(); D.portador()
import * as Bt from './boot.js';
export async function nasce(o) {
  window.err = [];
  const ce = console.error; console.error = (...a) => { window.err.push(a.map(String).join(' ').slice(0, 300)); ce(...a); };
  const K = await Bt.boot('ferreiro', o), F = K.A.fight;
  Bt.hush(); K.step(60);
  F.pleaded = true; F.boss.armor = 0; F.boss.hitBy(K.m.player, 1e6, { kind: 'melee' });
  K.step(60);
  return K;
}
export function fala(i, n = 60) {
  const K = window.K, c = K.m.dialogue;
  if (!c?.box) return 'sem cena';
  while (c.i < i) { c.box.i = c.i + 1; c.beat(c.box.i); }
  K.step(n);
  return `${c.i} mudo ${c.mute.toFixed(1)}`;
}
export async function deus(o) {
  const K = await Bt.boot('deus', o); Bt.hush(); K.step(120); return K;
}
export { Bt };

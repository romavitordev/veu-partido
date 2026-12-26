import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMEPAD_LAYOUT } from '../src/config/controls.js';
import { CoopRescue, botaoSalvar, querSalvar } from '../src/pve/coopRescue.js';

// o que um botão do controle liga ao mesmo tempo (o B é golpe E interagir)
const botao = (n) => Object.fromEntries(['physical', 'interact', 'block', 'dodge'].map((a) => [a, GAMEPAD_LAYOUT[a].includes(n)]));

test('salvar o amigo: RT no controle; o B fica livre para arrancar aranha', () => {
  assert.equal(querSalvar(botao(7)), true, 'RT salva');
  assert.equal(querSalvar(botao(1)), false, 'B não salva');
  assert.equal(querSalvar({ ...botao(1), block: true }), true, 'RT segurado e B apertado: continua salvando');
  assert.equal(querSalvar({ interact: true, block: true }), true, 'teclado: E');
  assert.equal(querSalvar({ interact: true }), true, 'celular: o botão da cena');
  assert.equal(querSalvar({ interact: true, physical: true }, true), true, 'celular: bater no ○ não solta quem já está salvando');
  const V = (source) => ({ i: 0, inp: { source } });
  assert.match(botaoSalvar(V('gamepad')), /RT/);
  assert.equal(botaoSalvar(V('keyboard')), 'E');
});

test('salvando com aranha no corpo, o golpe chega em quem a arranca; sem aranha, não vira golpe', () => {
  for (const grudadas of [1, 0]) {
    const corpo = (x) => ({ pos: { x, y: 0, z: 0 }, vel: { set() {} }, state: 'idle', setState(s) { this.state = s; }, anim: { play() {} } });
    const q = corpo(0), mate = { ...corpo(1), state: 'ko', downed: { t: 20 } };
    const d = { players: [q, mate], phase: 'explore', coinsOf: () => 0, audio: { play() {} }, popup() {}, world: { time: 0 }, floresta: { presas: (p) => (p === q ? Array(grudadas).fill({}) : []) } };
    const R = new CoopRescue(d);
    R.shout = () => {};
    const V = { i: 0, p: q, prompt: { show() {}, progress() {} }, inp: { source: 'gamepad', held: { ...botao(1), block: true }, pressed: { physical: true, interact: true } } };
    assert.equal(R.input(V, 0.1), true);
    assert.ok(mate.beingSaved && V.rescue.t > 0, 'o resgate começou');
    assert.equal(!!V.inp.pressed.physical, grudadas > 0);
  }
});

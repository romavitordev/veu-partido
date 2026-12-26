// Esc com o mouse preso (input/mouse.js): perder a trava é o Esc do jogador, menos quando o jogo soltou
import test from 'node:test';
import assert from 'node:assert/strict';

const ouvintes = [];
globalThis.document = { pointerLockElement: null, addEventListener: (_, f) => ouvintes.push(f), exitPointerLock() { this.pointerLockElement = null; } };
const muda = () => ouvintes.forEach((f) => f());
const { soltarMouse, aoPerderMouse } = await import('../src/input/mouse.js');

test('o navegador soltou o mouse (Esc): avisa; o jogo soltou (menu, porta): não avisa', () => {
  let esc = 0;
  aoPerderMouse(() => esc++);
  const prende = () => { document.pointerLockElement = {}; muda(); };
  prende(); document.pointerLockElement = null; muda();
  assert.equal(esc, 1);
  prende(); soltarMouse(); muda();
  assert.equal(esc, 1);
  soltarMouse(); // mouse já solto: não pode deixar a marca para a próxima vez
  prende(); document.pointerLockElement = null; muda();
  assert.equal(esc, 2);
});

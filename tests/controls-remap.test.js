// TECLAS E BOTÕES (Opções, 2026-11-26): a troca vale no mapa que o jogo lê, aparece nos rótulos, avisa tecla
// repetida e volta ao padrão.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KEYBOARD_LAYOUTS, GAMEPAD_LAYOUTS, REMAP_ACTIONS, applyControlBindings, setBinding, resetBindings,
  currentBinding, bindingConflicts, QUICK_KEYS, OUTRO_LADO_KEYS,
} from '../src/config/controls.js';
import { actionLabel } from '../src/ui/labels.js';
import { InputManager } from '../src/input/InputManager.js';
import { NET_ACTIONS, packInput, unpackInput } from '../src/net/NetSession.js';
import { Fighter } from '../src/combat/Fighter.js';
import { ROSTER } from '../src/characters/index.js';
import { FORMS } from '../src/characters/forms/index.js';

test('trocar o ataque físico do P1 muda o mapa do teclado e o rótulo', () => {
  const saved = setBinding(null, 'kb', 0, 'physical', 'KeyU');
  applyControlBindings(saved);
  assert.deepEqual(KEYBOARD_LAYOUTS.left.physical, ['KeyU']);
  assert.equal(actionLabel(0, 'physical'), 'U');
  assert.deepEqual(KEYBOARD_LAYOUTS.right.physical, ['Numpad6'], 'o P2 não muda');
  applyControlBindings(null);
  assert.deepEqual(KEYBOARD_LAYOUTS.left.physical, ['KeyL']);
});

test('o controle é por jogador', () => {
  applyControlBindings(setBinding(null, 'pad', 1, 'jump', 2));
  assert.deepEqual(GAMEPAD_LAYOUTS[1].jump, [2]);
  assert.deepEqual(GAMEPAD_LAYOUTS[0].jump, [0]);
  assert.equal(actionLabel(1, 'jump', 'gamepad'), 'X/□');
  applyControlBindings(null);
});

test('voltar a tecla padrão não guarda nada; voltar ao padrão limpa só o jogador', () => {
  let s = setBinding(null, 'kb', 0, 'physical', 'KeyU');
  s = setBinding(s, 'kb', 0, 'physical', 'KeyL');
  assert.deepEqual(s.kb[0], {});
  s = setBinding(s, 'kb', 0, 'ranged', 'KeyU');
  s = setBinding(s, 'kb', 1, 'ranged', 'Numpad5');
  s = resetBindings(s, 0);
  assert.deepEqual(s.kb[0], {});
  assert.deepEqual(s.kb[1], { ranged: ['Numpad5'] });
});

test('o padrão não tem tecla repetida; repetir avisa quem mais usa', () => {
  applyControlBindings(null);
  for (const p of [0, 1]) {
    for (const d of ['kb', 'pad']) {
      for (const a of REMAP_ACTIONS[d]) {
        for (const c of currentBinding(d, p, a)) assert.deepEqual(bindingConflicts(d, p, a, c), [], `${d} P${p + 1} ${a}`);
      }
    }
  }
  applyControlBindings(setBinding(null, 'kb', 0, 'ranged', 'KeyE'));
  const who = bindingConflicts('kb', 0, 'ranged', 'KeyE').map((c) => c.action);
  assert.ok(who.includes('block'));
  applyControlBindings(null);
});

test('teclas reservadas e lixo salvo são ignorados', () => {
  applyControlBindings({ kb: [{ physical: ['Escape'], jump: 'x' }, null], pad: [{ jump: [9] }] });
  assert.deepEqual(KEYBOARD_LAYOUTS.left.physical, ['KeyL']);
  assert.deepEqual(KEYBOARD_LAYOUTS.left.jump, ['KeyK', 'Space']);
  assert.deepEqual(GAMEPAD_LAYOUTS[0].jump, [0]);
  applyControlBindings(null);
});

// ------------------------------------------------ TECLAS 1 a 9 do Outro Lado (uma por habilidade)
// aperta uma tecla num InputManager de verdade, no Outro Lado, e devolve o que ele leu
function aperta(code) {
  const antes = [globalThis.window, globalThis.document];
  globalThis.window = { addEventListener() {} };
  globalThis.document = {};
  try {
    const inp = new InputManager();
    inp.freeLook = true;
    inp.keys.add(code);
    return inp.readDevice(0, [], new Set()).held;
  } finally { [globalThis.window, globalThis.document] = antes; }
}

test('toda habilidade de todo lutador (e de toda forma) tem uma tecla numérica, que usa ELA', () => {
  applyControlBindings(null);
  for (const def of [...ROSTER, ...Object.values(FORMS)]) {
    const abs = def.abilities || [];
    assert.ok(abs.length <= QUICK_KEYS, `${def.id} tem ${abs.length} habilidades e só há ${QUICK_KEYS} teclas`);
    abs.forEach((a, k) => {
      const held = aperta(`Digit${k + 1}`);
      assert.equal(OUTRO_LADO_KEYS[`Digit${k + 1}`], `quick${k + 1}`, 'a tela de controles não avisa a tecla');
      let usou = null;
      const saiu = Fighter.prototype.tryQuick.call({ input: { pressed: held }, def, useAbility: (x) => { usou = x; } });
      assert.ok(saiu && usou === a, `${def.id}: a tecla ${k + 1} não usa ${a.id}`);
    });
  }
});

test('6 a 9 viajam na partida em rede e os comandos antigos continuam no mesmo bit', () => {
  assert.ok(NET_ACTIONS.length <= 31, 'não cabe mais num inteiro');
  assert.deepEqual([NET_ACTIONS.indexOf('quick1'), NET_ACTIONS.indexOf('quick5'), NET_ACTIONS.indexOf('lock')], [14, 18, 22]);
  for (const a of ['quick6', 'quick7', 'quick8', 'quick9']) {
    const { held } = unpackInput(JSON.parse(JSON.stringify(packInput(0, 0, { [a]: true, block: true }))));
    assert.deepEqual(Object.keys(held).filter((k) => held[k]), ['block', a]);
  }
  const todos = Object.fromEntries(NET_ACTIONS.map((a) => [a, true]));
  assert.deepEqual(unpackInput(packInput(0, 0, todos)).held, todos);
});

test('quem já tinha trocado uma ação para a tecla 6 continua só com a ação', () => {
  applyControlBindings(setBinding(null, 'kb', 0, 'physical', 'Digit6'));
  let held = aperta('Digit6');
  assert.ok(held.physical && !held.quick6);
  assert.ok(aperta('Digit7').quick7, 'as outras não mudam');
  assert.deepEqual(bindingConflicts('kb', 0, 'physical', 'Digit6'), [], 'a habilidade cedeu a tecla: não é repetida');
  assert.equal(bindingConflicts('kb', 0, 'physical', 'Digit5')[0].action, 'quick5', 'de 1 a 5 segue avisando');
  // as assistências são fixas (Q/R) no Outro Lado: ali a tecla está livre
  applyControlBindings(setBinding(null, 'kb', 0, 'assist1', 'Digit6'));
  held = aperta('Digit6');
  assert.ok(held.quick6 && !held.assist1);
  applyControlBindings(null);
});

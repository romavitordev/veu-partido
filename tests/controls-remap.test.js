// TECLAS E BOTÕES (Opções, 2026-11-26): a troca vale no mapa que o jogo lê, aparece nos rótulos, avisa tecla
// repetida e volta ao padrão.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KEYBOARD_LAYOUTS, GAMEPAD_LAYOUTS, REMAP_ACTIONS, applyControlBindings, setBinding, resetBindings,
  currentBinding, bindingConflicts, defaultBinding, QUICK_KEYS, OUTRO_ACTIONS,
} from '../src/config/controls.js';
import { actionLabel, outroKeys, hitMark } from '../src/ui/labels.js';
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
// aperta uma tecla (ou um botão do mouse) num InputManager de verdade, no Outro Lado, e devolve o que ele leu
function aperta(code, { outro = true, preso = true } = {}) {
  const antes = [globalThis.window, globalThis.document];
  globalThis.window = { addEventListener() {} };
  globalThis.document = { pointerLockElement: preso ? {} : null };
  try {
    const inp = new InputManager();
    inp.freeLook = outro;
    if (code.startsWith('Mouse')) inp.mouseHeld.add(+code.slice(5)); else inp.keys.add(code);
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
      assert.deepEqual(currentBinding('kb', 0, `ol.quick${k + 1}`), [`Digit${k + 1}`], 'a tela de controles não mostra a tecla');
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

// ------------------------------------------------ O GRUPO "OUTRO LADO" da tela de troca (teclado e mouse do P1)
const lidos = (code, o) => { const h = aperta(code, o); return Object.keys(h).filter((k) => h[k]).sort(); };
const comando = (a) => a.slice(3); // 'ol.grab' → 'grab'

test('Outro Lado: as teclas padrão são as de sempre', () => {
  applyControlBindings(null);
  const padrao = {
    Mouse0: ['physical'], Mouse1: ['lock'], Mouse2: ['ranged'], KeyZ: ['quickSp'], KeyG: ['grab'], KeyC: ['carga'], KeyF: ['lock'],
    KeyQ: ['assist1', 'pageL'], KeyR: ['assist2'], KeyI: ['carga'], KeyL: ['physical'], KeyJ: ['ranged'], KeyE: ['block', 'interact', 'pageR'],
    ...Object.fromEntries(Array.from({ length: QUICK_KEYS }, (_, k) => [`Digit${k + 1}`, [`quick${k + 1}`]])),
  };
  for (const [code, quer] of Object.entries(padrao)) assert.deepEqual(lidos(code), quer, code);
  assert.deepEqual(lidos('Mouse0', { preso: false }), [], 'sem o ponteiro travado, o clique é do menu');
  assert.deepEqual(lidos('KeyZ', { outro: false }), [], 'fora do Outro Lado, nada');
  assert.equal(outroKeys().hab, '1–9');
});

test('Outro Lado: cada ação troca de tecla e aceita botão do mouse; a antiga para de valer', () => {
  assert.equal(OUTRO_ACTIONS.length, 17);
  for (const a of OUTRO_ACTIONS) for (const code of ['KeyB', 'Mouse3']) {
    applyControlBindings(null);
    const velhas = defaultBinding('kb', 0, a);
    applyControlBindings(JSON.parse(JSON.stringify(setBinding(null, 'kb', 0, a, code))));
    assert.deepEqual(lidos(code), [comando(a)], `${a} em ${code}`);
    for (const v of velhas) assert.ok(!lidos(v).includes(comando(a)), `${a}: ${v} ainda vale`);
    assert.deepEqual(lidos(code, { outro: false }), [], `${a}: vazou para a luta comum`);
    assert.equal(actionLabel(0, a), code === 'KeyB' ? 'B' : 'Mouse 4');
  }
  // os cliques entre si
  applyControlBindings(setBinding(setBinding(null, 'kb', 0, 'ol.physical', 'Mouse2'), 'kb', 0, 'ol.ranged', 'Mouse0'));
  assert.deepEqual([lidos('Mouse0'), lidos('Mouse2')], [['ranged'], ['physical']]);
  applyControlBindings(null);
});

test('Outro Lado: tecla repetida avisa dentro do grupo e com a luta que vale lá; as duplas de propósito não', () => {
  applyControlBindings(null);
  for (const a of OUTRO_ACTIONS) for (const c of currentBinding('kb', 0, a)) assert.deepEqual(bindingConflicts('kb', 0, a, c), [], a);
  const quem = (a, code, player = 0) => {
    applyControlBindings(setBinding(null, 'kb', player, a, code));
    return bindingConflicts('kb', player, a, code).map((c) => (c.outroLado ? 'ol.' : `P${c.player + 1} `) + c.action);
  };
  assert.deepEqual(quem('ol.grab', 'KeyZ'), ['ol.quickSp']);
  assert.deepEqual(quem('ol.grab', 'KeyK'), ['P1 jump']);
  assert.deepEqual(quem('ol.grab', 'Numpad8'), ['P2 carga'], 'o P2 divide o teclado no coop');
  assert.deepEqual(quem('jump', 'KeyG'), ['ol.grab']);
  assert.deepEqual(quem('carga', 'KeyC'), [], 'a Carga e o C do Outro Lado são a mesma ação');
  assert.deepEqual(quem('ol.grab', 'Digit7'), ['ol.quick7']);
  assert.deepEqual(quem('assist1', 'KeyZ'), [], 'a assistência da luta não vale lá');
  applyControlBindings(null);
});

test('Outro Lado: save antigo continua igual, e voltar ao padrão leva as novas junto', () => {
  // save de antes do grupo: a troca vale, o resto fica no padrão
  applyControlBindings({ kb: [{ physical: ['Digit6'], jump: ['KeyU'] }, {}], pad: [{}, {}] });
  assert.deepEqual(lidos('Digit6'), ['physical']);
  assert.deepEqual(lidos('KeyZ'), ['quickSp']);
  assert.equal(actionLabel(0, 'ol.quick6'), '—');
  // quem quiser a 6 nas duas pode escolher: aí vale e avisa
  let s = setBinding({ kb: [{ physical: ['Digit6'] }, {}] }, 'kb', 0, 'ol.quick6', 'Digit6');
  applyControlBindings(s);
  assert.deepEqual(lidos('Digit6'), ['physical', 'quick6']);
  assert.equal(bindingConflicts('kb', 0, 'ol.quick6', 'Digit6')[0].action, 'physical');
  s = setBinding(s, 'kb', 0, 'ol.lock', 'KeyT');
  applyControlBindings(resetBindings(s, 0));
  for (const a of OUTRO_ACTIONS) assert.deepEqual(currentBinding('kb', 0, a), defaultBinding('kb', 0, a), a);
  // clique numa ação da luta comum (lixo): não pega
  applyControlBindings({ kb: [{ jump: ['Mouse0'], 'ol.grab': ['Escape'] }, {}] });
  assert.deepEqual([currentBinding('kb', 0, 'jump'), currentBinding('kb', 0, 'ol.grab')], [['KeyK', 'Space'], ['KeyG']]);
  applyControlBindings(null);
});

test('Outro Lado: as dicas mostram a tecla de agora', () => {
  const antes = globalThis.document;
  globalThis.document = { pointerLockElement: {} };
  applyControlBindings(null);
  const esquerdo = hitMark(0, 'keyboard');
  assert.ok(esquerdo.startsWith('<svg'));
  let s = setBinding(null, 'kb', 0, 'ol.physical', 'Mouse2');
  s = setBinding(s, 'kb', 0, 'ol.quick2', 'KeyX');
  applyControlBindings(s);
  assert.ok(hitMark(0, 'keyboard').startsWith('<svg') && hitMark(0, 'keyboard') !== esquerdo, 'o botão pintado muda');
  assert.equal(outroKeys().golpe, 'Clique dir.');
  assert.equal(outroKeys().hab, '1/X/3/4/5/6/7/8/9');
  applyControlBindings(setBinding(null, 'kb', 0, 'ol.physical', 'KeyV'));
  assert.equal(hitMark(0, 'keyboard'), 'V');
  document.pointerLockElement = null;
  assert.equal(hitMark(0, 'keyboard'), 'L');
  applyControlBindings(null);
  globalThis.document = antes;
});

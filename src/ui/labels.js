import { KEYBOARD_LAYOUTS, PLAYER_DEVICES, BUTTON_LABELS, GAMEPAD_LAYOUTS, QUICK_KEYS, padName } from '../config/controls.js';
import { t } from '../i18n/index.js';

const NAMES = { Space: 'Espaço', Semicolon: 'Ç', Escape: 'Esc', Backspace: '⌫', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Shift', ShiftRight: 'Shift D', PageUp: 'PgUp', PageDown: 'PgDn', NumpadDivide: 'N/', NumpadMultiply: 'N*', NumpadSubtract: 'N-', NumpadAdd: 'N+', NumpadDecimal: 'N,' };

export function keyName(code) {
  if (NAMES[code]) return NAMES[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Numpad')) return 'N' + code.slice(6);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Mouse')) return code < 'Mouse3' ? t('key.' + code.toLowerCase()) : t('key.mouse', { n: +code.slice(5) + 1 }); // os do lado: 4 e 5, como na caixa do mouse
  return code;
}

// Rótulo do botão de uma ação, conforme o dispositivo em uso pelo jogador.
// PARTIDA LAN: cada um joga com o teclado do P1 do próprio computador (inclusive o convidado, que é o P2)
let netplay = false;
export function setLabelNetplay(v) {
  netplay = !!v;
}

// (2026-11-26) com as TECLAS E BOTÕES trocados nas Opções, o rótulo vem do mapa de cada jogador
export function actionLabel(playerIndex, action, source = 'keyboard') {
  const slot = netplay ? 0 : playerIndex;
  if (source === 'gamepad') {
    const ids = (GAMEPAD_LAYOUTS[slot] || {})[action];
    if (ids && ids.length) return padName(ids[0]);
    return BUTTON_LABELS.pad[action] || action; // o que não é botão (o analógico direito)
  }
  if (source === 'touch') return BUTTON_LABELS.touch[action] || action; // celular: os símbolos dos botões da tela
  const layout = KEYBOARD_LAYOUTS[PLAYER_DEVICES[slot].keyboard];
  // INTERAGIR: o P2 no teclado interage com a própria tecla de defesa
  const codes = layout[action] || (action === 'interact' ? layout.block : null);
  return codes && codes.length ? keyName(codes[0]) : '—'; // sem tecla (as habilidades 6 a 9 podem ceder a delas)
}

// OUTRO LADO: as teclas de agora do Jogador 1, para a dica do começo da fase (Dungeon.js)
export function outroKeys() {
  const k = (a) => actionLabel(0, a);
  const hab = Array.from({ length: QUICK_KEYS }, (_, n) => k(`ol.quick${n + 1}`)).join('/');
  return {
    golpe: k('ol.physical'), tiro: k('ol.ranged'), hab: hab === '1/2/3/4/5/6/7/8/9' ? '1–9' : hab, esp: k('ol.quickSp'), agarra: k('ol.grab'),
    defesa: k('block'), esquiva: k('dodge'), sanidade: k('ol.carga'), as1: k('ol.assist1'), as2: k('ol.assist2'), mira: k('ol.lock'),
  };
}

// o botão do GOLPE nos avisos das fases (HTML): com o ponteiro travado, quem bate é o mouse, então vai o desenho dele com o
// botão certo pintado; se o golpe foi para uma tecla ou um botão do lado, vai o nome
const MOUSE_ART = { Mouse0: 'M20 3A17 17 0 0 0 3 20v5h17z', Mouse1: 'M15 9h10v15H15z', Mouse2: 'M20 3A17 17 0 0 1 37 20v5H20z' };
export function hitMark(i, dev) {
  if (i !== 0 || dev !== 'keyboard' || !document.pointerLockElement) return actionLabel(i, 'physical', dev);
  const art = MOUSE_ART[KEYBOARD_LAYOUTS.left['ol.physical'][0]];
  return art ? `<svg class="mouse" viewBox="0 0 40 56"><rect x="3" y="3" width="34" height="50" rx="17"/><path d="${art}"/></svg>` : actionLabel(0, 'ol.physical');
}

// o aparelho de quem joga, para escolher o rótulo (CPU e rede contam como teclado)
export const deviceOf = (source) => (source === 'gamepad' || source === 'touch' ? source : 'keyboard');

export function moveLabel(playerIndex) {
  const l = KEYBOARD_LAYOUTS[PLAYER_DEVICES[netplay ? 0 : playerIndex].keyboard];
  return [l.up, l.left, l.down, l.right].map((c) => keyName(c[0])).join('');
}

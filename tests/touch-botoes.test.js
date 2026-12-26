// Botões da tela (celular): nenhum em cima de outro nem fora da tela, em todo tamanho de tela, de botão e quantidade de habilidades.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOUCH_SIZES } from '../src/config/settings.js';

globalThis.document ??= { createElement: () => ({ getContext: () => ({}) }) }; // o arquivo cria um canvas para medir letras ao carregar
const { arcos } = await import('../src/ui/touchControls.js');

const TELAS = [[568, 320], [640, 320], [640, 360], [667, 375], [740, 360], [844, 390], [932, 430], [1180, 820]];

test('botões da tela: ninguém encosta em ninguém nem sai da tela', () => {
  for (const [w, h] of TELAS) {
    for (const tam of TOUCH_SIZES) {
      const k = Math.max(0.68, Math.min(1.18, h / 390, w / 844)) * (tam / 100); // scaleFor
      for (let n = 0; n <= 9; n++) {
        const G = arcos(w, k, n), B = [G.atk, ...G.anel, G.sp, ...G.habs], onde = `${w}x${h} em ${tam}%, ${n} habilidades`;
        assert.equal(B.length, 7 + n);
        B.forEach((a, i) => {
          assert.ok(a.x - a.d / 2 >= 0 && a.y - a.d / 2 >= 0 && a.y + a.d / 2 <= h && a.x + a.d / 2 <= w * 0.62, `${onde}: botão ${i} fora do lugar`);
          B.slice(i + 1).forEach((b, j) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= (a.d + b.d) / 2, `${onde}: ${i} encosta em ${i + 1 + j}`));
        });
      }
    }
  }
});

// Botões da tela (celular): nenhum em cima de outro nem fora da tela, em todo tamanho de tela, de botão e quantidade de habilidades.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

// Com 12 px em toda barra a pilha ia até 94 px e ficava embaixo do ESPECIAL e das habilidades de cima (v7.25.1). Medido no jogo: termina em 65
test('celular: as barras de guarda, transformação e equipe terminam antes dos botões', () => {
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8').replace(/\r/g, '');
  const bloco = css.slice(css.indexOf('/* HUD em telas pequenas')).split('\n}')[0];
  const px = (re) => { const m = bloco.match(re) || css.match(re); assert.ok(m, `sumiu do CSS: ${re}`); return +m[1]; };
  assert.ok(!/\.panel \.bar \{[^}]*height/.test(bloco), 'altura única para todas as barras: a pilha volta a descer até os botões');
  const topo = px(/\.panel \{ top: (\d+)px/), nome = px(/\.panel \.name \{ font-size: (\d+)px/), vao = px(/\.panel \.bar \{ margin-top: (\d+)px/);
  const alt = [px(/\.bar\.health \{ height: (\d+)px/), px(/\.bar\.energy \{ height: (\d+)px/), px(/\.bar\.guard \{ height: (\d+)px/), px(/\.bar\.storm \{ height: (\d+)px/)];
  assert.equal(px(/\.bar\.teamg \{ width: 36%; margin-top: -(\d+)px/), alt[3], 'a de equipe fica na linha da de transformação');
  const fim = topo + nome + alt.reduce((s, a) => s + a + vao, 0);
  for (const [w, h] of [[640, 320], [667, 375], [740, 360], [844, 390]]) {
    const painel = Math.min(w * 0.36, 440, w * 0.5 - 96), barra = 16 + painel * 0.6; // até onde a barra vai, contando da beira
    for (const tam of TOUCH_SIZES) {
      const G = arcos(w, Math.max(0.68, Math.min(1.18, h / 390, w / 844)) * (tam / 100), 9);
      for (const b of [G.sp, ...G.habs]) if (b.x - b.d / 2 < barra) assert.ok(h - b.y - b.d / 2 >= fim - 0.5, `${w}x${h} em ${tam}%: botão em ${(h - b.y - b.d / 2).toFixed(1)}, barras até ${fim}`);
    }
  }
});

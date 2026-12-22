import test from 'node:test';
import assert from 'node:assert/strict';
import { createPacer } from '../src/core/pacer.js';
import { fitLabel } from '../src/ui/fitLabel.js';
import { stickVector, STICK } from '../src/input/stick.js';
import { createAdaptive, pixelRatioFor, STEPS } from '../src/render/adaptive.js';

const fps = (hz, cap) => {
  const p = createPacer();
  let n = 0;
  for (let i = 1; i <= hz * 5; i++) if (p.due((i * 1000) / hz, cap) && i > hz) n++;
  return n / 4;
};
test('ritmo: o limite de 60 vale em qualquer monitor', () => {
  for (const [hz, lo, hi] of [[60, 59, 61], [75, 74, 76], [90, 58, 62], [120, 59, 61], [144, 71, 73], [165, 54, 56], [240, 59, 61]]) {
    const v = fps(hz, 60);
    assert.ok(v >= lo && v <= hi, `${hz} Hz → ${v}`);
  }
  assert.ok(Math.abs(fps(60, 30) - 30) < 1);
  assert.ok(fps(144, 0) > 142);
});
test('qualidade automática: desce só quando não dá conta, e tenta subir na luta seguinte', () => {
  const a = createAdaptive();
  for (let i = 0; i < 1200; i++) a.frame(1 / 60, 1 / 60);
  assert.equal(a.step, 0);
  for (let i = 0; i < 300; i++) a.frame(1 / 30, 1 / 60);
  assert.ok(a.step >= 1);
  const s = a.step;
  a.begin();
  assert.equal(a.step, s - 1);
  for (let i = 0; i < 3000; i++) a.frame(1 / 20, 1 / 60);
  assert.equal(a.step, STEPS.length - 1);
});
test('resolução: teto de pontos numa tela 4K', () => {
  const pr = pixelRatioFor({ pixelRatio: 2, maxPixels: 3.7e6 }, 3840, 2160, 1);
  assert.ok(3840 * 2160 * pr * pr <= 3.71e6);
  assert.equal(pixelRatioFor({ pixelRatio: 2, maxPixels: 3.7e6 }, 1280, 720, 1), 1);
});
test('joystick: zona morta redonda, sem salto e cheio antes da borda', () => {
  assert.deepEqual(stickVector(0.1, 0.05), [0, 0]);
  const [x] = stickVector(STICK.dead + 0.01, 0);
  assert.ok(x > 0 && x < 0.03, `saiu da zona morta com ${x}`);
  assert.ok(Math.abs(Math.hypot(...stickVector(0.7, 0.7)) - 1) < 1e-9);
  const [a, b] = stickVector(0.3, 0.4);
  assert.ok(Math.abs(b / a - 4 / 3) < 1e-9, 'a direção não muda');
});
test('nome do botão: termina em qualquer tamanho de tela (girar o celular congelava o jogo)', () => {
  const m = (w) => w.length * 0.6;
  for (const name of ['Templo do Ódio', 'Envelhecimento Localizado', 'Shi no Kage', 'Autoconfiança', 'ESPECIAL', '']) {
    for (let k = 0.5; k < 1.4; k += 0.05) {
      const { px } = fitLabel(name, Math.max(42, 56 * k) * 0.8, 10.5 * k, m);
      assert.ok(px >= 7 && px <= 15);
    }
  }
});

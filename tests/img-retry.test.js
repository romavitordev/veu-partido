import test from 'node:test';
import assert from 'node:assert/strict';
import { nextTry, watchImages, RETRY_WAIT } from '../src/ui/imgRetry.js';

test('só tenta de novo os retratos e as prévias do jogo, e desiste no fim', () => {
  assert.equal(nextTry('/veu/retratos/mia.webp', 0), '/veu/retratos/mia.webp?r=1');
  assert.equal(nextTry('/veu/previas/tipora.webp?r=1', 1), '/veu/previas/tipora.webp?r=2');
  assert.equal(nextTry('/veu/retratos/mia.webp', RETRY_WAIT.length), null);
  assert.equal(nextTry('data:image/png;base64,AA', 0), null);
  assert.equal(nextTry('', 0), null);
});

test('trocou de lutador antes da nova tentativa: não volta o retrato antigo', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const on = {};
  const doc = { addEventListener: (k, f) => { on[k] = f; } };
  watchImages(doc, { addEventListener() {} });
  const img = { tagName: 'IMG', isConnected: true, dataset: {}, classList: { add() {}, remove() {} }, src: '/retratos/mia.webp', getAttribute() { return this.src; } };
  on.error({ target: img });
  t.mock.timers.tick(RETRY_WAIT[0]);
  assert.equal(img.src, '/retratos/mia.webp?r=1');
  on.error({ target: img });
  img.src = '/retratos/joui.webp';
  t.mock.timers.tick(RETRY_WAIT[1]);
  assert.equal(img.src, '/retratos/joui.webp');
});

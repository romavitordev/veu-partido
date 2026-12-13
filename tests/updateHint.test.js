// o aviso de versão nova dos apps (ui/updateHint.js): a comparação de versões
import test from 'node:test';
import assert from 'node:assert/strict';

test('Aviso de versão nova: compara as versões número a número', async () => {
  const { isNewer } = await import('../src/ui/updateHint.js');
  assert.ok(isNewer('v6.9.0', '6.8.2'));
  assert.ok(isNewer('6.10.0', '6.9.9'), '10 > 9, não texto');
  assert.ok(isNewer('v7.0.0', '6.59.3'));
  assert.ok(!isNewer('v6.9.0', '6.9.0'), 'a mesma não avisa');
  assert.ok(!isNewer('v6.8.2', '6.9.0'), 'mais velha não avisa');
});

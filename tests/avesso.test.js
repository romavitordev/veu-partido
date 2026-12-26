// Conferência de malha do avesso (tools/avesso.mjs): um cubo certo passa, o mesmo cubo virado para dentro é acusado
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { avesso } from '../tools/avesso.mjs';

async function cubo(arquivo, virado, buraco = false) {
  const v = [];
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) v.push(x, y, z);
  let t = [[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]];
  if (virado) t = t.map(([a, b, c]) => [a, c, b]);
  if (buraco) t = t.slice(2);
  // cada triângulo com os próprios vértices, como nas costuras de cor
  const pos = new Float32Array(t.flat().flatMap((i) => v.slice(i * 3, i * 3 + 3)));
  const doc = new Document();
  const buf = doc.createBuffer();
  const a = doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf);
  const prim = doc.createPrimitive().setAttribute('POSITION', a);
  doc.createScene().addChild(doc.createNode().setMesh(doc.createMesh('cubo').addPrimitive(prim)));
  await new NodeIO().write(arquivo, doc);
}

test('acusa só o cubo fechado e virado para dentro', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'avesso-'));
  try {
    const f = join(pasta, 'c.glb');
    await cubo(f, false);
    assert.deepEqual(await avesso(f), []);
    await cubo(f, true);
    assert.equal((await avesso(f))[0]?.tris, 12);
    await avesso(f, { desvirar: true }); // vira e regrava: na segunda vez não acusa mais
    assert.deepEqual(await avesso(f), []);
    await cubo(f, true, true); // aberto: não tem dentro nem fora
    assert.deepEqual(await avesso(f), []);
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

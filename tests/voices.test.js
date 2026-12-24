// As vozes de Santo Berço (src/audio/voices.js): toda fala de NPC da fase tem o arquivo dela, e não sobra arquivo órfão
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { collect, spoken } from '../tools/voices.mjs';
import { VOICE_LINES } from '../src/audio/voiceLines.js';

// SEM VOZ POR ORA (dono, 2026-12-24: "deixe pra depois as falas"): as da Torre, v7.18.5. Ao gerar as vozes, apague esta lista
const LATER = /^scene\.santo_berco_vila_(torre_\w+\.\d|olhar_torre\.3)$/;

test('cada fala de NPC de Santo Berço tem voz (node tools/voices.mjs gera as que faltam)', async () => {
  const lines = await collect();
  assert.ok(lines.size > 150);
  const mute = [...lines].filter(([k, l]) => !VOICE_LINES.has(k) && !LATER.test(l.key)).map(([, l]) => `${l.who}: ${l.text}`);
  assert.deepEqual(mute, []);
  for (const k of VOICE_LINES) assert.ok(existsSync(`public/voices/pt-BR/${k}.mp3`), k);
  assert.equal(readdirSync('public/voices/pt-BR').length, VOICE_LINES.size);
});

test('nenhuma palavra sem vogal chega à voz (ela soletra: "Hm" virava "agá eme")', async () => {
  const bad = [...(await collect()).values()].flatMap((l) => (spoken(l.text).match(/[\p{L}]+/gu) || []).filter((w) => w.length > 1 && !/[aeiouyáàâãéêíóôõú]/i.test(w)));
  assert.deepEqual(bad, []);
});

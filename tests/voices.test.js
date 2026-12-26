// As vozes de Santo Berço (src/audio/voices.js): toda fala de NPC da fase tem o arquivo dela, e não sobra arquivo órfão
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { CAST, collect, spoken } from '../tools/voices.mjs';
import { VOICE_LINES } from '../src/audio/voiceLines.js';
import { playerVoice, hasVoice, voiceKey } from '../src/audio/voices.js';

test('cada fala de NPC de Santo Berço tem voz (node tools/voices.mjs gera as que faltam)', async () => {
  const lines = await collect();
  assert.ok(lines.size > 150);
  const mute = [...lines].filter(([k]) => !VOICE_LINES.has(k)).map(([, l]) => `${l.who}: ${l.text}`);
  assert.deepEqual(mute, []);
  for (const k of VOICE_LINES) assert.ok(existsSync(`public/voices/pt-BR/${k}.mp3`), k);
  assert.equal(readdirSync('public/voices/pt-BR').length, VOICE_LINES.size);
});

test('nenhuma palavra sem vogal chega à voz (ela soletra: "Hm" virava "agá eme")', async () => {
  const bad = [...(await collect()).values()].flatMap((l) => (spoken(l.text).match(/[\p{L}]+/gu) || []).filter((w) => w.length > 1 && !/[aeiouyáàâãéêíóôõú]/i.test(w)));
  assert.deepEqual(bad, []);
});

test('o Aaron nunca fala: a fala de quem joga fica sem voz com ele', async () => {
  const l = [...(await collect()).values()].find((x) => x.who === 'voz_m');
  assert.equal(hasVoice(playerVoice('kaiser').who, l.text), true);
  assert.equal(playerVoice('aaron'), null);
  for (const who of ['player', 'team', 'bearer', 'aaron']) assert.equal(hasVoice(who, l.text), false);
});

// os formatos de src/pve que já calaram fala (ternário, this.dele, `who` numa variável, as listas do caminho)
test('o coletor entende quem fala em todos os formatos das fases', async () => {
  const lost = [], lines = await collect(lost);
  assert.deepEqual(lost, []);
  const has = (who, text) => assert.ok(lines.has(voiceKey(who, text)), `${who}: ${text}`);
  has('thiago', 'Pronto. Agora.'); // { who, text }, cavernaFights
  has('voz_f', 'Eu te devo uma. Das grandes.'); // [m, 'vitima', this.dele(…)]: a Liz fala com a voz de quem joga
  has('thiago', 'Eu te devo um cigarro. E um pulmão novo.');
  has('thiago', 'Que barulho foi es… sai de perto dele!'); // bark com H.fala
  has('crianca', 'Mamãe, tá escuro aqui.'); // CHAMADOS
  has('minerador', 'Fica parado que dói menos.'); // FURY_BARKS
  has('carente', 'MAMÃE.');
});

test('a Aghata usa uma voz que só fala português', () => {
  assert.match(CAST.aghata.voice, /^pt-BR-(?!.*Multilingual)/);
});

// 2026-12-26: a devolução leva uma quantia na legenda, e por isso ficava muda
test('a Aghata fala também quando devolve os ingredientes', async () => {
  const { AGHATA_LINES, falada } = await import('../src/pve/aghataShop.js');
  for (const s of AGHATA_LINES.refund) {
    assert.ok(s.includes('{n}'), s);
    assert.ok(!falada(s).includes('{'), s);
    assert.equal(hasVoice('aghata', falada(s)), true, s);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { t, setLanguage, getLanguage, initLanguage, SUPPORTED_LANGUAGES, LOCALES } from '../src/i18n/index.js';

test('i18n supports all 13 priority languages defined in TODO', () => {
  const ids = SUPPORTED_LANGUAGES.map((l) => l.id);
  const expected = ['pt-BR', 'pt-PT', 'en', 'es', 'de', 'fr', 'it', 'ru', 'zh', 'ja', 'ko', 'tr', 'pl'];
  for (const exp of expected) {
    assert.ok(ids.includes(exp), `Idioma ${exp} deve estar suportado`);
  }
});

test('i18n translates base keys in pt-BR', () => {
  setLanguage('pt-BR');
  assert.equal(getLanguage(), 'pt-BR');
  assert.equal(t('menu.solo'), 'BATALHA SOLO');
  assert.equal(t('combat.fight'), 'LUTEM!');
});

test('i18n translates in en and supports string interpolation', () => {
  setLanguage('en');
  assert.equal(t('menu.solo'), 'SOLO BATTLE');
  assert.equal(t('combat.round', { n: 2 }), 'ROUND 2');
  assert.equal(t('combat.winner', { name: 'Kaiser' }), 'WINNER: Kaiser');
});

test('i18n falls back gracefully to pt-BR if key is missing in chosen language', () => {
  setLanguage('en');
  // Se uma chave não existir em en, usa pt-BR
  assert.equal(t('chave.inexistente.total'), 'chave.inexistente.total');
});

test('i18n sets and retrieves language', () => {
  setLanguage('es');
  assert.equal(getLanguage(), 'es');
  assert.equal(t('menu.solo'), 'BATALLA INDIVIDUAL');
  setLanguage('pt-BR');
  assert.equal(getLanguage(), 'pt-BR');
});

test('i18n: every language has every interface key (no missing or extra keys, no empty text)', async () => {
  const { LOCALES } = await import('../src/i18n/index.js');
  const base = Object.keys(LOCALES['pt-BR']).sort();
  for (const { id } of SUPPORTED_LANGUAGES) {
    const dict = LOCALES[id];
    assert.ok(dict, `Idioma ${id} sem dicionário`);
    assert.deepEqual(Object.keys(dict).sort(), base, `Chaves diferentes em ${id}`);
    for (const k of base) {
      assert.ok(typeof dict[k] === 'string' && dict[k].trim(), `${id}: "${k}" vazio`);
      // os marcadores {x} precisam ser os mesmos em todos os idiomas
      const ph = (s) => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join();
      assert.equal(ph(dict[k]), ph(LOCALES['pt-BR'][k]), `${id}: marcadores diferentes em "${k}"`);
    }
  }
});

test('i18n: combat and online alerts written in pt-BR are translated when displayed', async () => {
  const { tAlert } = await import('../src/i18n/index.js');
  setLanguage('en');
  assert.equal(tAlert('ERROU'), 'MISSED');
  assert.equal(tAlert('BLOQUEIO PERFEITO!'), 'PERFECT BLOCK!');
  assert.equal(tAlert('Gancho do Kian: RECARREGANDO'), 'Gancho do Kian: RECHARGING');
  assert.equal(tAlert('PRECISA DE 40% DE SANIDADE'), 'NEEDS 40% SANITY');
  assert.equal(tAlert('O outro jogador saiu da partida.'), 'The other player left the match.');
  assert.equal(tAlert('Versões diferentes do jogo (v3.10 na sala, v3.9 aí). Atualizem a página.'), 'Different game versions (v3.10 in the room, v3.9 on your side). Reload the page.');
  assert.equal(tAlert('TOQUE DA MORTE'), 'TOQUE DA MORTE'); // nome de poder: fica como veio
  setLanguage('pt-BR');
  assert.equal(tAlert('ERROU'), 'ERROU');
});

test('i18n: every text of the Other Side menus has a translation, and tables follow the language', async () => {
  const { outroLadoTexts } = await import('../tools/i18n-outro-lado.mjs');
  const { LOCALES, tl } = await import('../src/i18n/index.js');
  setLanguage('pt-BR');
  const known = new Set(Object.entries(LOCALES['pt-BR']).filter(([k]) => /^(ol|av)\./.test(k)).map(([, v]) => v));
  assert.deepEqual((await outroLadoTexts()).filter((x) => !known.has(x)), [], 'texto do Outro Lado sem chave ol. (node tools/i18n-outro-lado.mjs)');
  const { TREE } = await import('../src/pve/upgrades.js');
  setLanguage('en');
  assert.equal(tl('MELHORIAS PERMANENTES'), 'PERMANENT UPGRADES');
  assert.ok(TREE.some((u) => u.name === 'Resurrection'));
  setLanguage('pt-BR');
  assert.ok(TREE.some((u) => u.name === 'Ressurreição'));
});

test('i18n: every notice, hint and tip inside the Other Side phases is translated when drawn', async () => {
  const { avisosMissing } = await import('../tools/i18n-outro-lado.mjs');
  const { tHud } = await import('../src/i18n/index.js');
  assert.deepEqual(await avisosMissing(), [], 'aviso de fase sem chave av. (node tools/i18n-outro-lado.mjs)');
  setLanguage('en');
  assert.equal(tHud('ONDA 3: OS VULTOS'), 'WAVE 3: THE SHADES');
  assert.equal(tHud('P2 CAIU'), 'P2 IS DOWN');
  assert.equal(tHud('Onda 3 de 8 (FINAL) · Aldeões 4/9'), 'Wave 3 of 8 (FINAL) · Villagers 4/9');
  assert.equal(tHud('UM ALDEÃO TRAZ: TOCHA'), 'A VILLAGER BRINGS: TORCH');
  assert.equal(tHud('RARA · NOVO ACHADO: RESSURREIÇÃO'), 'RARE · NEW FIND: RESURRECTION'); // o nome vem em maiúsculas
  setLanguage('pt-BR');
  assert.equal(tHud('ONDA 3: OS VULTOS'), 'ONDA 3: OS VULTOS');
});

test('i18n: what the powers say and show in a fight is translated; power names stay in Portuguese', async () => {
  const { poderesMissing } = await import('../tools/i18n-poderes.mjs');
  const { tHud } = await import('../src/i18n/index.js');
  assert.deepEqual(poderesMissing(), [], 'fala de poder sem chave av. (node tools/i18n-poderes.mjs)');
  setLanguage('en');
  assert.equal(tHud('MARIONETE!'), 'MARIONETTE!');
  assert.equal(tHud('Orpheu, agora!'), 'Orpheu, now!');
  assert.equal(tHud('TRANSCENDÊNCIA'), 'TRANSCENDÊNCIA');
  setLanguage('es');
  assert.equal(tHud('MARIONETE!'), '¡MARIONETA!');
  setLanguage('pt-BR');
  assert.equal(tHud('MARIONETE!'), 'MARIONETE!');
});

test('i18n: every Sphinx riddle exists in every language, with 4 different answers', async () => {
  const { RIDDLES } = await import('../src/config/riddles.js');
  const { RIDDLES_I18N } = await import('../src/i18n/riddles.js');
  const { tRiddle } = await import('../src/i18n/index.js');
  for (const lang of Object.keys(LOCALES).filter((l) => !l.startsWith('pt'))) {
    assert.equal(RIDDLES_I18N[lang]?.length, RIDDLES.length, lang);
    RIDDLES_I18N[lang].forEach((r, i) => assert.ok(r.length === 5 && r.every(Boolean) && new Set(r.slice(1)).size === 4, `${lang} ${i}`));
  }
  RIDDLES.forEach((R, i) => assert.equal(new Set([R.a, ...R.w]).size, 4, `pt ${i}`));
  setLanguage('en');
  const said = tRiddle(3), R = RIDDLES[3];
  assert.deepEqual([R.q, R.a, ...R.w].map(said), RIDDLES_I18N.en[3]);
  setLanguage('pt-BR');
  assert.equal(tRiddle(3)(R.q), R.q);
});

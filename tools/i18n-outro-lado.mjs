// Acha os textos dos MENUS DO OUTRO LADO (tl() em src/i18n/index.js) e diz o que falta no grupo `ol.` dos idiomas.
// uso: node tools/i18n-outro-lado.mjs         → lista o que falta em pt-BR (os outros têm as mesmas chaves: tests/i18n.test.js)
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export async function outroLadoTexts() {
  const S = new Set();
  const add = (s) => { if (typeof s === 'string' && /[A-Za-zÀ-ú]{2}/.test(s)) S.add(s); };
  const un = (s) => s.replace(/\\'/g, "'").replace(/\\n/g, '\n');
  for (const f of readdirSync('src/pve').filter((x) => x.endsWith('.js'))) {
    const src = readFileSync(`src/pve/${f}`, 'utf8');
    // tl('…'), tl(cond ? 'a' : 'b', …)
    for (const m of src.matchAll(/\btl\(((?:[^()'`]|'(?:[^'\\]|\\.)*'|\((?:[^()])*\))*)/g)) {
      const arg = m[1].replace(/=== '[^']*'/g, '').replace(/,\s*\{[\s\S]*$/, '');
      for (const q of arg.matchAll(/'((?:[^'\\]|\\.)*)'/g)) add(un(q[1]));
    }
    if (f === 'flow.js') {
      // cada campo mostrado: todos os literais da expressão dele (o `cond ? 'a' : 'b'` tem dois)
      for (const m of src.matchAll(/\b(?:label|desc|tag|subtitle|note):\s*((?:'(?:[^'\\]|\\.)*'|[^',{}\n`])*)/g)) for (const q of m[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)) add(un(q[1]));
      for (const m of src.matchAll(/\b(?:label|desc|tag|subtitle|note): '((?:[^'\\]|\\.)*)'/g)) add(un(m[1]));
      for (const m of src.matchAll(/label: ready \? '([^']*)' : '([^']*)'/g)) { add(m[1]); add(m[2]); }
      for (const m of src.matchAll(/^\s*(?:easy|normal|hard|superhard|annihilation): '([^']*)'/gm)) add(m[1]);
      for (const m of src.matchAll(/\bmenu\('\w+', '([^']*)'/g)) add(m[1]);
      for (const m of src.matchAll(/confirmBox\('\w+', '([^']*)', (?:'([^']*)'|[^\n]*?), '([^']*)'\)/g)) { add(m[1]); add(m[2]); add(m[3]); }
      for (const m of src.matchAll(/toBackup\('([^']*)'/g)) add(m[1]);
      for (const m of src.matchAll(/\btile\('([^']*)'/g)) add(m[1]);
      for (const m of src.matchAll(/^\s*\['([^']*)', [^\]]*\],$/gm)) add(m[1]);
    }
    if (f === 'save.js') for (const m of src.matchAll(/new Error\('([^']*)'\)/g)) add(m[1]);
    if (f === 'pveHud.js') for (const m of src.matchAll(/(?:title|sub|what) = '([^']*)'/g)) add(m[1]);
    if (f === 'achievements.js') for (const m of src.matchAll(/\b(?:name|desc): '((?:[^'\\]|\\.)*)'/g)) add(un(m[1]));
  }
  const at = (p) => import(pathToFileURL(p).href);
  const U = await at('src/pve/upgrades.js'), D = await at('src/pve/dungeons.js'), E = await at('src/pve/economy.js'), A = await at('src/pve/aghataShop.js'), R = await at('src/pve/runMenu.js');
  for (const u of [...U.TREE, ...U.UPGRADES, ...U.SYNERGIES]) { add(u.name); add(u.desc); }
  for (const r of [...Object.values(U.RARITY), ...Object.values(E.RARITY_INFO), ...Object.values(D.PVE_DIFFICULTIES)]) add(r.label);
  for (const d of Object.values(D.DUNGEONS)) { add(d.about); add(d.aboutShort); add(d.killsLabel); add(d.wonText); (d.endTitle || []).forEach(add); }
  const walk = (x) => (typeof x === 'string' ? add(x) : x && Object.values(x).forEach(walk));
  walk(A.AGHATA_LINES);
  for (const b of R.statBlocks({})) { add(b.title); b.rows.forEach(([k]) => add(k)); }
  R.RUN_TABS.forEach((t) => add(t.label));
  const extra = ['Exterminador', 'Pesadelo dos pesadelos', 'Elenco variado', 'Todo mundo desce', 'ONDAS', 'NOVA', 'Não foi possível ler o arquivo.', 'início', 'luta', 'espreita', 'desvio', 'chefe', 'FUSÕES', 'ACHADOS DAS FASES', 'PASSIVAS', 'ACHADOS', 'KIT', 'uma fase além do Véu', 'Tarefas das fases', 'Geral', 'FASES', 'CONQUISTAS',
    'EM USO', 'PRONTA — O PRÓXIMO BAÚ TRAZ', 'A CAMINHO', 'DESCOBERTA', 'Habilidade sua.', 'O seu ataque à distância.', 'O seu combo corpo a corpo.', 'O seu especial.', 'VOCÊ FOI DEVORADO', 'VOCÊS FORAM DEVORADOS'];
  extra.forEach(add);
  return [...S].filter((x) => !['text', 'params', 'normal', 'solo_annihilation', 'gold', 'ability', 'string'].includes(x));
}

if (process.argv[1]?.endsWith('i18n-outro-lado.mjs')) {
  const pt = (await import(pathToFileURL('src/i18n/locales/pt-BR.js').href)).default;
  const have = new Set(Object.entries(pt).filter(([k]) => k.startsWith('ol.')).map(([, v]) => v));
  const miss = (await outroLadoTexts()).filter((s) => !have.has(s));
  console.log(miss.join('\n'));
  console.error(`faltam ${miss.length}`);
}

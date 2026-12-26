// Acha os textos dos MENUS DO OUTRO LADO (tl() em src/i18n/index.js) e diz o que falta no grupo `ol.` dos idiomas.
// uso: node tools/i18n-outro-lado.mjs         → lista o que falta em pt-BR (os outros têm as mesmas chaves: tests/i18n.test.js)
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// FASE EM OBRA (dungeons.js `dev: true`): os textos dela só entram na conta quando a marca sair, antes do lançamento. Hoje, nenhuma
const EM_OBRA = /^$/;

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
  for (const d of Object.values(D.DUNGEONS).filter((x) => !x.dev)) { add(d.about); add(d.aboutShort); add(d.killsLabel); add(d.wonText); (d.endTitle || []).forEach(add); }
  const walk = (x) => (typeof x === 'string' ? add(x) : x && Object.values(x).forEach(walk));
  walk(A.AGHATA_LINES);
  for (const b of R.statBlocks({})) { add(b.title); b.rows.forEach(([k]) => add(k)); }
  R.RUN_TABS.forEach((t) => add(t.label));
  const extra = ['Exterminador', 'Pesadelo dos pesadelos', 'Elenco variado', 'Todo mundo desce', 'ONDAS', 'NOVA', 'Não foi possível ler o arquivo.', 'início', 'luta', 'espreita', 'desvio', 'chefe', 'FUSÕES', 'ACHADOS DAS FASES', 'PASSIVAS', 'ACHADOS', 'KIT', 'uma fase além do Véu', 'Tarefas das fases', 'Geral', 'FASES', 'CONQUISTAS',
    'EM USO', 'PRONTA — O PRÓXIMO BAÚ TRAZ', 'A CAMINHO', 'DESCOBERTA', 'Habilidade sua.', 'O seu ataque à distância.', 'O seu combo corpo a corpo.', 'O seu especial.', 'VOCÊ FOI DEVORADO', 'VOCÊS FORAM DEVORADOS'];
  extra.forEach(add);
  return [...S].filter((x) => !['text', 'params', 'normal', 'solo_annihilation', 'gold', 'ability', 'string'].includes(x));
}

// OS AVISOS DE DENTRO DAS FASES (tHud em src/i18n/index.js): todo literal em português que sobra no código das fases. Os
// `${…}` viram 7 (os modelos "ONDA {n}: {x}" casam com ele). Os que montam a frase com pedaços vão em COMPOSED
const NOT_SHOWN = /^(scenes|flow|aghataShop|upgrades|achievements|santoBercoVillage|.*Screen)\.js$/;
const COMPOSED = ['Entrar na Taverna', 'Entrar na Ferraria', 'Olhar as estátuas', 'Olhar o Hotel', 'Olhar a Torre', 'Falar com a Fazendeira', 'Falar com o Ferreiro', 'Falar com o Minerador', 'Falar com o Doutor', 'Falar com o Taverneiro',
  'ONDA 3: OS VULTOS', 'Onda 3 de 8 (FINAL) · Aldeões 4/9', 'Próxima: onda 3 de 8 (GIGANTE)', 'A próxima onda vem aí · Proteja o alçapão do arsenal', 'P2 CAIU', 'P1 MORREU', 'O ESPREITADOR CAIU', 'TIPORA SOBREVIVEU', 'RETOMANDO: ONDA 4', 'RETOMANDO: A ÁRVORE ANCIÃ, ONDA 4',
  'A ÁRVORE ANCIÃ · 1 LAMPARINA ACESA', 'RESGATE: 2 NÍVEIS', '+1 INGREDIENTE', '+2 INGREDIENTES', '3 OFUSCADAS', '1 OFUSCADA', 'FRESTA TRANCADA (1 aberta)', 'FRESTA TRANCADA (3 abertas)', '1 lamparina fraca: fique parado perto da porta para reacender a chama', '2 lamparinas fracas: fique parado perto da porta para reacender a chama',
  'E abre portas, baús e gavetas · setas AMARELAS: as portas · seta AZUL: um baú (opcional)', 'Drenar energia', 'Correr pelas frestas', 'Sem fresta para voltar!', 'Cópia observada', 'Fortalecer', 'Interrompido!', 'Apavorado!', 'As frestas se abrem',
  'Devoradora — a boca se abriu', 'Devoradora — ela absorveu a vítima', '"ATAQUE-SE"', '"AJOELHE"', 'E|Abrir', 'Abrir', 'Subir', 'Destrancar', 'Trancada', 'Entrar', 'Arremessar', 'Arremessar a lamparina', 'Arremessar a tocha', 'Arremessar o jarro', 'Arremessar a lanterna', 'Derrote o Bilu', 'Atravesse a porta', 'Onda 3 de 8', 'ONDA 3', 'Colete a recompensa',
  '+20 a cada 10s · ganhou 60 ●', '+30% dano · esquiva melhor', '3 tiro(s) amaldiçoado(s)', 'mais alcance · sangramento', 'sem regenerar sanidade', 'até o fim do round', 'caído', 'nova!', 'escolha', 'ÉPICA · FUSÃO: X', 'COMUM · NÍVEL 2: X', 'COMUM · ACHADO DA FASE: X', 'Épica · descoberta!', 'Rara · achado', 'AGUENTE O KERBEROS', 'SEM', '◀ ▶ vê cada item · A/× ou Enter fecha',
  'Baú', 'EXPOSTO', 'Proteja a Jennifer (80%)', '+7 moedas (compram personagens; ficam mesmo se você cair).', 'Experiência', 'CORRA!', 'VIDA', '+7 VIDA', 'Moedas', '-7 MOEDAS', '−7 SANIDADE'].map((x) => x.replace(/^E\|/, ''));
// nomes próprios e pedaços que não são texto da tela
const NAMES = /^(RASTROPODA|BILU|GABRIEL|THIAGO|O QUIBUNGO|O KERBEROS|KERBEROS|O RASTROPODA|SANTO BERÇO|O SEGREDO NA FLORESTA|O Segredo na Floresta|O ESPREITADOR|A DEGOLIFICADA|O AMIGO IMAGINÁRIO|O ESTRANGEIRO|O ESPREITADOR|TIPORA|QUIBUNGO|NIDERE|MORCEGOSA|DERRETER|DISSOLVER|TENTÁCULOS|FX_EXPLOSION|SINAL PERDIDO|Mansão Endiabrada|Escola Nostradamus|Treb Ciach|Coroa de Espinhos|Sertão do Quibungo|Ilha de Tipora|Torre da TV Varminho|Santo Berço|Outro Lado|P[12]|X)$|^(pv-|sb-|screen |nav |simbolo )/;
// pedaços de frases montadas (o texto inteiro está em COMPOSED), falas que só aparecem em minúsculas e nomes de sala (não aparecem)
const PIECES = new RegExp('^(' + ['A boca se abriu', 'Ela absorveu a vítima', 'Uma cópia do que ele viu.', 'ATAQUE-SE', 'AJOELHE', 'DRENAR ENERGIA', 'CORRER PELAS FRESTAS', 'SEM FRESTA PARA VOLTAR!', 'CÓPIA OBSERVADA', 'FORTALECER', 'INTERROMPIDO!', 'APAVORADO!', 'AS FRESTAS SE ABREM',
  'as estátuas', 'fardo de feno', 'LAMPARINAS? ACESAS?', 'lamparinas? (acesas?|fracas?)', 'NÍVEIS', 'NÍVEL 7', 'NOVA FUSÃO', 'NOVO ACHADO', 'Falar com 7', '7 OFUSCADA7', '\\+7 INGREDIENTE7', ' \\((FINAL|GIGANTE|REVOADA|caído)\\)', ' ?abre portas, baús e gavetas.*',
  'FRESTA TRANCADA \\(7 aberta7\\)', 'RESGATE: 7 7', '7 7 no caminho: .*', '7 7: fique parado.*', '(Sala de |Escritório |Estúdio |Laboratório |Os Becos: (sala|o quarto)).*', 'Caverna Central'].join('|') + ')$');
// as criaturas e os chefes das fases moram no combate (a Esfinge e a Marionete são poderes de personagem: outra etapa)
const CREATURES = ['sertaoBeasts', 'lodoBeasts', 'assombracao', 'healers', 'amigoPowers', 'outroLadoAbilities', 'carnicalPowers', 'santoBercoPowers', 'bloodPools', 'bees', 'aranhasMata', 'aranhaAdulta'].map((x) => `../combat/${x}.js`);
export async function avisosTexts() {
  const { parseAst } = await import('rollup/parseAst');
  const D = await import(pathToFileURL('src/pve/dungeons.js').href);
  const S = new Set(COMPOSED);
  const obra = Object.values(D.DUNGEONS).some((x) => x.dev);
  for (const f of [...readdirSync('src/pve').filter((x) => x.endsWith('.js') && !NOT_SHOWN.test(x) && !(obra && EM_OBRA.test(x))), ...CREATURES]) {
    const creature = f.startsWith('..'), src = readFileSync(`src/pve/${f}`, 'utf8'); // dos golpes das criaturas só os avisos, que são em maiúsculas
    const walk = (x) => {
      if (!x || typeof x !== 'object') return;
      if (Array.isArray(x)) { x.forEach(walk); return; }
      if (/^(Import|ExportAll)/.test(x.type) || (x.type === 'NewExpression' && x.callee.name === 'Error') || (x.type === 'CallExpression' && src.startsWith('console', x.start))) return;
      if (f === 'dungeons.js' && x.type === 'Property' && D.DUNGEONS[x.key.name]?.dev) return;
      if (f === 'dungeons.js' && x.type === 'Property' && x.key.name === 'title') return; // o nome das salas não aparece (dono, 2026-11-06)
      let s = null;
      if (x.type === 'Literal' && typeof x.value === 'string') s = x.value;
      if (x.type === 'TemplateLiteral') s = x.quasis.map((q) => q.value.cooked).join('7');
      if (s) {
        s = s.replace(/^7+\|/, '').replace(/^Minerador: /, '');
        if ((!creature || /aranha/.test(f) || s === s.toUpperCase()) && (/[à-úÀ-Ú]/.test(s) || /[a-zA-Z]{2,} (?:[a-z] )?[a-zA-Z]{2,}/.test(s) || /^Segure: /.test(s) || /^[^a-z]*[A-Z]{4,}[^a-z]*$/.test(s)) && !/[<>{};]|=>|rgba?\(|px |^\.|^#|vec3|gl_|^(sans|bold|import|use)|_/.test(s)) S.add(s);
      }
      for (const k in x) if (!['type', 'start', 'end'].includes(k)) walk(x[k]);
    };
    walk(parseAst(src));
  }
  // os nomes que entram em maiúsculas nos avisos (fusões, achados, passivas)
  const U = await import(pathToFileURL('src/pve/upgrades.js').href);
  for (const u of [...U.UPGRADES, ...U.SYNERGIES]) S.add(u.name.toUpperCase());
  for (const d of Object.values(D.DUNGEONS)) (d.tips || []).forEach((x) => S.add(x));
  D.PVE_TIPS.forEach((x) => S.add(x));
  return [...S].filter((x) => !NAMES.test(x) && !PIECES.test(x));
}
export async function avisosMissing(lang = 'en') {
  const { tHud, tAlert, setLanguage, getLanguage } = await import(pathToFileURL('src/i18n/index.js').href);
  setLanguage('pt-BR');
  const list = await avisosTexts();
  const was = getLanguage();
  setLanguage(lang);
  const miss = [];
  for (const s of list) { const m = []; tHud(s, m); for (const x of m) if (!NAMES.test(x) && tAlert(x) === x) miss.push([x, s]); }
  setLanguage(was);
  return miss;
}

if (process.argv[1]?.endsWith('i18n-outro-lado.mjs')) {
  const pt = (await import(pathToFileURL('src/i18n/locales/pt-BR.js').href)).default;
  const have = new Set(Object.entries(pt).filter(([k]) => /^(ol|av)\./.test(k)).map(([, v]) => v));
  const miss = (await outroLadoTexts()).filter((s) => !have.has(s));
  console.log(miss.join('\n'));
  const av = await avisosMissing();
  console.log(av.map(([x, s]) => `[av] ${x}${x === s ? '' : `   ← ${s}`}`).join('\n'));
  console.error(`faltam ${miss.length} dos menus e ${av.length} dos avisos`);
}

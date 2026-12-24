// Acha as FALAS E AVISOS DOS PODERES (o que os personagens gritam, os avisos na cabeça, os efeitos e as faixas) sem tradução.
// Os NOMES dos poderes, dos efeitos que levam o nome deles e dos personagens ficam em português em todas as línguas
// (escolha do jogo): saem daqui pelo `name`/`title` das fichas e pela lista PROPER.
// uso: node tools/i18n-poderes.mjs   → lista o que falta (as chaves são `av.NNN`, iguais nos 13 idiomas)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { parseAst } from 'rollup/parseAst';
import { tHud, tAlert, setLanguage, getLanguage } from '../src/i18n/index.js';

const files = (d) => readdirSync(d).flatMap((x) => { const p = `${d}/${x}`; return statSync(p).isDirectory() ? files(p) : p.endsWith('.js') ? [p] : []; });
// chamadas e campos que chegam à tela durante a luta
const CALLS = /^(notify|callout|showBanner|say|call|popup|card)$/;
const FIELDS = /(label|banner|card|msg|line|text|quote|say|name|shout|cry|taunt|yell|phrase|fala|grito|notify|callout|scream|release|warn|warning|tip|hint|call|reaction|busy|start|done|full)$/i;
// `tagline` (apresentação do personagem) e cardName não são texto da luta; noOutline é lista de materiais do modelo
const NOT_SHOWN = /^(tagline|cardName|noOutline|className)$/;
// nomes próprios, nomes de passivas/efeitos, gritos sem tradução e nomes internos (ids, animações)
const PROPER = new RegExp('^(' + ['POR ELA', 'CORDAS DE SANGUE', 'ARTHUR', 'CALISTO', 'ARNALDO', 'VERÍSSIMO', 'ADRENALINA', 'CARNE VIVA', 'A EXISTIDA', 'TRAZ COMIDA E ÁGUA\\.\\.\\. OU EU ME MATO', 'RANCOR', 'VINTE ANOS DE OBSESSÃO',
  'PERTINÁCIA', 'A MÃE DE CAESAR', 'SUPLEX!', 'PASMO', 'MAU HUMOR', 'ESFUMAÇADO', 'SINAL PERDIDO', 'POTE DE VIDRO', 'EXISTÊNCIA', 'ABRAÇO DE URSO!', 'LANÇA E RECUO', '(OS CINCO! ?)+', 'A VISÃO', 'ANEL ESPIRAL', 'ÓDIO DO SINO', 'UIVO', 'URRO',
  'ERESHKIGAL', 'DISFARCE ALIENÍGENA', 'SE AGARRA NO MOTIVO', 'TODAS AS VEZES', 'NÃO EXISTE MEDO', 'IAI!', 'MASOQUISTA', 'DISPARO CONCENTRADO', 'RAJADA EM MOVIMENTO', 'POR ALEX E DANIEL', 'SABER TUDO É PERDER TUDO', 'NOCAUTE', 'AU! AU!', 'HAHAHA!',
  'CALABRESA', 'COLOSSO\\.\\.\\.', '(O )?(KERBEROS|QUIBUNGO)', 'CONFIANTE DEMAIS', 'NÓS ESTAREMOS EM SEU CAMINHO', 'GRR+A+H!', 'TRANSCENDÊNCIA', '"ACÁCIA\\."', 'TRINITÁ', 'CAI DENTRO!?', 'SENHOR DO SANGUE ×7', 'MACHADO DEMÔNIO −7', 'PASSAGEM', 'PRÍNCIPE DO ÓDIO',
  'RASTROPODA', 'BILU', 'NIDERE', 'MORCEGOSA', 'ARANHA DESOVADA', 'TENTÁCULOS', 'AAAH!', 'PARADISO', 'BLACK HOLE', 'MURALHA', 'ARMA CONSUMIDORA', 'ARMADURA DE SANGUE', 'COLETE', 'ENDORFINA!?', 'PERCEPÇÃO ANACRÔNICA!', 'JAQUETA DE VERÍSSIMO', 'INABALÁVEL', 'ECO ESPIRAL',
  'SEGREDO DE VERÍSSIMO', 'ESCAPAR DA MORTE', 'IMORTALIDADE', 'IMPERCEPTÍVEL', 'MERINTOFOBIA', 'IDENTIFICAÇÃO MACABRA', 'Lançador', 'Golpe para baixo', 'SENTIR ATRAVÉS', 'DÉJÀ VU \\+7', 'FIOS DO LUTO', 'IRONIA DO DESTINO', 'Sem Capacete', 'NADA PESSOAL ×7',
  'AMALDIÇOAR ARMA 7', 'CAÓTICA', 'DESEJO DIABÓLICO', 'SEDE DE VINGANÇA', 'OLHAR AO AGRESSOR', 'BÊNÇÃO MALDITA 7/7', 'ESTIGMA 7', 'ESPIRAL DA MORTE', 'RELÓGIO DE ARNALDO', 'SEDE INCONTROLÁVEL', 'ESPINHOS DO GLOBO', 'A DAMA DA CULPA', 'O Portador do Trono',
  'LUPI!', 'LEONE!', '\\.\\.\\.BRAN\\?', 'CATHAL! TADG!', 'SOPRO DO CAOS', 'KABOOOM!', 'Kaboom!', 'A FOICE AMALDIÇOADA', 'ACORDE FINAL!!', 'TORMENTA TARDIA!!', 'BARULHEIRA!!', 'A+H!!', '(HA)+!', 'HA+H\\.\\.\\.', 'MAE+DB\\.\\.\\.', 'BRA+N\\.\\.\\.', 'THE MONICA CLUB, P#RRA!!!', 'MOLOTOV!', 'CALABRESA!', 'ORPHEU!', 'BOOM!', 'SOLO!!', 'SABER TUDO É PERDER TUDO\\.', 'CLONES!', 'Rubens\\.', 'Nostis omnia perdet omnia\\.', '−7 PONTO7', 'REALIDADE REESCRITA7', '#\\w+', '[a-z_]+'].join('|') + ')$');

function shown(v, out = []) { // os literais que podem sair de uma expressão (`cond ? 'a' : 'b'` tem dois); `${…}` vira 7
  if (!v) return out;
  if (v.type === 'Literal' && typeof v.value === 'string') out.push(v.value);
  else if (v.type === 'TemplateLiteral') out.push(v.quasis.map((q) => q.value.cooked).join('7'));
  else if (v.type === 'ConditionalExpression') { shown(v.consequent, out); shown(v.alternate, out); } else if (v.type === 'LogicalExpression') { shown(v.left, out); shown(v.right, out); }
  return out;
}

export function poderesMissing(lang = 'en') {
  const names = new Set(), texts = new Map();
  const add = (s, f) => { if (/\p{L}{2}/u.test(s) && !texts.has(s)) texts.set(s, f); };
  for (const f of [...files('src/characters'), ...files('src/combat')]) {
    const card = f.startsWith('src/characters');
    (function walk(x) {
      if (!x || typeof x !== 'object') return;
      if (Array.isArray(x)) { x.forEach(walk); return; }
      if (x.type === 'Property' && x.key.name && !NOT_SHOWN.test(x.key.name)) {
        if (card && /^(name|title)$/.test(x.key.name)) shown(x.value).forEach((s) => names.add(s.toUpperCase()));
        else if (FIELDS.test(x.key.name)) shown(x.value).forEach((s) => add(s, f));
      }
      if (!card && x.type === 'CallExpression' && CALLS.test(x.callee.property?.name || x.callee.name)) x.arguments.forEach((a) => shown(a).forEach((s) => add(s, f)));
      for (const k in x) if (!['type', 'start', 'end'].includes(k)) walk(x[k]);
    })(parseAst(readFileSync(f, 'utf8')));
  }
  const was = getLanguage(), miss = [];
  setLanguage(lang);
  for (const [s, f] of texts) {
    const m = [];
    tHud(s, m);
    for (const x of m) if (!PROPER.test(x) && !names.has(x.toUpperCase().replace(/[!.]$/, '')) && tAlert(x) === x) miss.push(`${f}: ${x}${x === s ? '' : `   ← ${s}`}`);
  }
  setLanguage(was);
  return miss;
}

if (process.argv[1]?.endsWith('i18n-poderes.mjs')) {
  const miss = poderesMissing();
  console.log(miss.join('\n'));
  console.error(`faltam ${miss.length} falas de poderes`);
}

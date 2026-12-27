// DESAFIOS DE COMBO sem abrir o navegador. Acha e grava as sequências de cada personagem em src/config/comboChallenges.js.
//   npm run desafios                 procura para quem ainda não tem (ou só os ids dados)
//   npm run desafios -- --conferir   joga de novo os que estão gravados e diz quais não saem mais (depois de mudar um kit)
import { readFileSync, writeFileSync } from 'node:fs';
import { abrirJogo } from './paginas.mjs';

const ARQ = 'src/config/comboChallenges.js';
const args = process.argv.slice(2);
const pedidos = args.filter((a) => !a.startsWith('--'));
const conferir = args.includes('--conferir');
const n = +(args.find((a) => a.startsWith('--paginas=')) || '').split('=')[1] || 3;
const porta = +(args.find((a) => a.startsWith('--porta=')) || '').split('=')[1] || 3098;
const { ROSTER } = await import('../src/characters/index.js');
const { COMBO_CHALLENGES } = await import('../src/config/comboChallenges.js');
const dados = { ...COMBO_CHALLENGES };
const fila = (pedidos.length ? pedidos : ROSTER.map((c) => c.id)).filter((id) => (conferir ? dados[id] : pedidos.length || !dados[id]));
const grava = () => {
  const eol = readFileSync(ARQ, 'utf8').includes('\r\n') ? '\r\n' : '\n';
  const linhas = ROSTER.filter((c) => dados[c.id]).map((c) => `  ${c.id}: [${dados[c.id].map((s) => `'${s}'`).join(', ')}],`);
  writeFileSync(ARQ, ['// gerado por `npm run desafios` (dev/comboSearch.js): cada sequência foi jogada e acertou inteira', 'export const COMBO_CHALLENGES = {', ...linhas, '};', ''].join(eol));
};
const { paginas, fecha } = await abrirJogo(Math.min(n, fila.length || 1), porta);
let ruins = 0;
try {
  await Promise.all(paginas.map(async (p) => {
    for (let id; (id = fila.shift());) {
      const t0 = Date.now();
      try {
        const r = await p.evaluate(async ([x, lista]) => { const s = await import('/src/dev/comboSearch.js'); return lista ? s.confere(x, lista) : s.procura(x); }, [id, conferir ? dados[id] : null]);
        if (conferir) { const mal = r.map((v, i) => [v, i]).filter(([v]) => !v.every(Boolean)); ruins += mal.length; console.log(id, mal.length ? 'NÃO SAI: ' + mal.map(([v, i]) => `${i + 1} (${dados[id][i]}) ${v.map((x) => (x ? 'ok' : 'x')).join('/')}`).join(' · ') : 'ok'); continue; }
        if (r.desafios.length) { dados[id] = r.desafios.map((d) => d.s); grava(); } else ruins++;
        console.log(`${id}: ${r.desafios.map((d) => `[${d.s}] ${d.hits} acertos ${d.damage}`).join(' · ') || 'NENHUM'} (${r.runs} jogadas, ${Math.round((Date.now() - t0) / 1000)} s)`);
      } catch (e) { ruins++; console.log(id, 'ERRO', String(e).slice(0, 260)); }
    }
  }));
} finally { await fecha(); }
console.log(ruins ? `${ruins} com problema` : 'todos certos');

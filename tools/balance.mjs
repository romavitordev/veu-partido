// BATERIA DE BALANÇO sem abrir o navegador: `npm run balance -- calisto calisto_enigma` (um lutador contra o elenco, por vez).
//   --pular=2 enfrenta um a cada 2 do elenco (padrão; 1 = todos) · --paginas=4 divide a rodada
import { abrirJogo } from './paginas.mjs';

const args = process.argv.slice(2);
const ids = args.filter((a) => !a.startsWith('--'));
const opt = (nome, padrao) => +(args.find((a) => a.startsWith(`--${nome}=`)) || '').split('=')[1] || padrao;
if (!ids.length) { console.error('diga quem medir: npm run balance -- miguel'); process.exit(1); }
const { paginas, fecha } = await abrirJogo(opt('paginas', 4), 3097);
let ok = false;
try {
  for (const id of ids) {
    const partes = await Promise.all(paginas.map((page, p) => page.evaluate(async ([x, i, n, step]) => {
      const { ROSTER } = await import('/src/characters/index.js');
      if (!ROSTER.some((c) => c.id === x)) throw new Error(`não existe lutador "${x}"`);
      const r = await (await import('/src/dev/balance.js')).foco(x, i, n, { step });
      const s = window.__balanceProgress.stats[x];
      return { ...s, perdeuPara: Object.keys(r.matrix).filter((k) => r.matrix[k][x]) };
    }, [id, p, paginas.length, opt('pular', 2)])));
    const soma = (k) => partes.reduce((n, s) => n + s[k], 0);
    const golpes = {};
    partes.forEach((s) => Object.entries(s.moves).forEach(([k, v]) => { golpes[k] = (golpes[k] || 0) + v; }));
    const lutas = soma('fights');
    console.log(`${id}: ${soma('wins')} vitórias em ${lutas} lutas (${Math.round((soma('wins') / lutas) * 100)}%, ±${Math.round(98 / Math.sqrt(lutas))}) · causou ${Math.round(soma('dealt') / lutas)} e recebeu ${Math.round(soma('taken') / lutas)} por luta`);
    console.log(`   mais usados: ${Object.entries(golpes).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    console.log(`   perdeu para: ${partes.flatMap((s) => s.perdeuPara).join(', ') || 'ninguém'}`);
  }
  ok = true;
} catch (e) { console.error('BALANÇO: não terminou —', e.message.slice(0, 300)); } finally { await fecha(); }
process.exit(ok ? 0 : 1);

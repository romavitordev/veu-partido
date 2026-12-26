// TESTE DE TODOS OS KITS sem janela: `npm run kits` (todos) ou `npm run kits -- miguel dante` (só esses). Duas páginas dividem o elenco.
import { abrirJogo } from './paginas.mjs';

const so = process.argv.slice(2);
let ruins = 0;
let jogo;
try {
  jogo = await abrirJogo(2, 3098);
  let fila = null;
  let feitos = 0;
  await Promise.all(jogo.paginas.map(async (page) => {
    const todos = await page.evaluate(async () => { window.__K = await import('/src/dev/kits.js'); return window.__K.casos(); });
    fila ||= todos.filter((c) => !so.length || so.includes(c.forma || c.id));
    for (let c; (c = fila.shift());) {
      const r = await page.evaluate((x) => window.__K.kit(x.id, { forma: x.forma }), c).catch((e) => ({ nome: c.forma || c.id, falhas: [`não rodou: ${e.message.slice(0, 300)}`] }));
      feitos++;
      if (r.falhas.length) { ruins++; console.log(`✖ ${r.nome}\n   ${r.falhas.join('\n   ')}`); } else console.log(`✔ ${r.nome} (${r.golpes} golpes)`);
    }
  }));
  if (!feitos) throw new Error(`ninguém com o nome ${so.join(', ')}`);
  console.log(ruins ? `\nKITS: ${ruins} de ${feitos} com falha` : `\nKITS: os ${feitos} passaram`);
} catch (e) { ruins++; console.error('KITS: não terminou —', e.message); } finally { if (jogo) await jogo.fecha(); }
process.exit(ruins ? 1 : 0);

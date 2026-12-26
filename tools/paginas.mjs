// ABRE O JOGO SEM JANELA em N páginas (kits.mjs, balance.mjs): servidor próprio que não recarrega quando alguém salva um arquivo.
//   const { paginas, fecha } = await abrirJogo(2, 3098);
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

export async function abrirJogo(n, porta) {
  const url = `http://localhost:${porta}/`;
  const vite = spawn(process.execPath, ['tools/dev-fixo.mjs', String(porta)], { stdio: 'ignore' });
  let browser;
  const fecha = async () => { if (browser) await browser.close(); vite.kill(); };
  try {
    for (let i = 0; ; i++) {
      try { if ((await fetch(url)).ok) break; } catch { /* ainda subindo */ }
      if (i > 240) throw new Error('o servidor não subiu em 2 minutos');
      await new Promise((r) => setTimeout(r, 500));
    }
    browser = await chromium.launch({ args: [process.platform === 'win32' ? '--use-angle=d3d11' : '--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
    const paginas = [];
    for (let i = 0; i < n; i++) { // uma de cada vez: juntas, brigam pelo disco no carregamento
      const page = await (await browser.newContext({ viewport: { width: 480, height: 270 } })).newPage();
      await page.goto(url, { waitUntil: 'commit', timeout: 120000 });
      await page.waitForFunction(() => window.__game?.isBooted?.(), null, { timeout: 400000, polling: 1000 });
      paginas.push(page);
    }
    return { paginas, fecha };
  } catch (e) { await fecha(); throw e; }
}

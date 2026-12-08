// TESTE DE FUMAÇA AUTOMÁTICO (TODO "8. Teste de fumaça no navegador", v6.7.0): `npm run smoke`.
// Sobe o servidor do Vite numa porta própria, abre o jogo num Chromium do Playwright (sem janela), espera carregar e
// chama o roteiro de src/dev/smoke.js (as 6 fases do Outro Lado + uma luta, 10 s de jogo cada). Falha (código 1) se
// algum caso acusar erro no console ou se o próprio carregamento do jogo der erro. Rodar antes de cada lançamento.
//   npm run smoke              (sem janela)
//   npm run smoke -- --headed  (com a janela, para ver)
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const PORT = 3099;
const URL = `http://localhost:${PORT}/`;
const headed = process.argv.includes('--headed');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitServer(ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try { if ((await fetch(URL)).ok) return; } catch { /* ainda subindo */ }
    await sleep(500);
  }
  throw new Error('o servidor do Vite não subiu');
}

const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
let browser;
let code = 1;
try {
  await waitServer();
  // a placa de vídeo de verdade (no Windows, d3d11): pelo SwiftShader (só processador) o carregamento levou 170 s e os
  // casos, minutos cada. `--soft` força o SwiftShader (máquina sem placa de vídeo, servidor de integração)
  const soft = process.argv.includes('--soft');
  const gl = soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [process.platform === 'win32' ? '--use-angle=d3d11' : '--use-angle=gl', '--enable-gpu'];
  browser = await chromium.launch({ headless: !headed, args: [...gl, '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const bootErrors = [];
  page.on('pageerror', (e) => bootErrors.push(`erro: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') bootErrors.push(`console.error: ${m.text()}`); });
  const t0 = Date.now();
  await page.goto(URL);
  console.log('carregando o jogo…');
  await page.waitForFunction(() => window.__game && window.__game.isBooted && window.__game.isBooted(), null, { timeout: 400000, polling: 1000 });
  const boot = bootErrors.splice(0);
  console.log(`carregado. ${boot.length ? 'ERROS NO CARREGAMENTO:\n   ' + boot.join('\n   ') : 'sem erro no carregamento.'}`);
  console.log(`carregou em ${((Date.now() - t0) / 1000).toFixed(0)} s (${await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const d = c && c.getExtension('WEBGL_debug_renderer_info'); return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'; })})`);
  // o roteiro roda na página; aqui só acompanha caso a caso (cada um com no máximo 5 min)
  await page.evaluate(() => { window.__smokeOk = null; import('/src/dev/smoke.js').then((S) => S.run()).then((ok) => { window.__smokeOk = ok; }, (e) => { window.__smokeOk = false; console.error('fumaça:', e); }); });
  let last = null;
  let since = Date.now();
  for (;;) {
    await sleep(2000);
    const st = await page.evaluate(() => ({ step: window.__smoke && window.__smoke.step, n: window.__smoke ? window.__smoke.results.length : 0, end: window.__smokeOk }));
    if (st.end !== null) break;
    if (st.step !== last) { last = st.step; since = Date.now(); console.log(`  rodando: ${st.step} (${st.n} prontos)`); }
    if (Date.now() - since > 300000) throw new Error(`"${last}" passou de 5 min`);
  }
  const ok = await page.evaluate(() => window.__smokeOk);
  const text = await page.evaluate(async () => (await import('/src/dev/smoke.js')).summary());
  console.log(text);
  code = ok && !boot.length ? 0 : 1;
  console.log(code ? '\nFUMAÇA: FALHOU' : '\nFUMAÇA: tudo certo');
} catch (e) {
  console.error('FUMAÇA: o roteiro não terminou —', e && e.message);
} finally {
  if (browser) await browser.close();
  vite.kill();
}
process.exit(code);

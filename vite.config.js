import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

// APRENDIZADO DA CPU (Super Difícil): no servidor de desenvolvimento o jogo envia o que a IA aprendeu jogando
// (contra jogadores e CPU × CPU) e ele é somado em public/ai/learned.json — o arquivo vai no próximo commit/push e a
// versão publicada já sai com a IA mais treinada. Só existe no `npm run dev` (a versão publicada guarda no navegador).
function aiLearnedPlugin() {
  const file = resolve(import.meta.dirname, 'public/ai/learned.json');
  return {
    name: 'ai-learned',
    apply: 'serve',
    async configureServer(server) {
      const { _mergeInto } = await server.ssrLoadModule('/src/ai/learner.js');
      server.middlewares.use('/__ai/learned', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
        let body = '';
        req.on('data', (c) => { body += c; if (body.length > 5e6) req.destroy(); });
        req.on('end', () => {
          try {
            const { version, delta } = JSON.parse(body);
            let cur = { version: 1, games: 0, tables: {}, player: {} };
            try { cur = JSON.parse(readFileSync(file, 'utf8')); } catch { /* arquivo novo */ }
            if (version !== cur.version || !delta) throw new Error('versão diferente');
            _mergeInto(cur, delta);
            writeFileSync(file, `${JSON.stringify(cur, null, 1)}\n`);
            res.statusCode = 204;
          } catch (e) {
            res.statusCode = 400;
          }
          res.end();
        });
      });
    },
  };
}

// RETRATOS E PRÉVIAS (src/dev/bakeImages.js): o navegador desenha, o servidor de desenvolvimento grava em public/
function bakePlugin() {
  return {
    name: 'bake-images',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__bake/', (req, res) => {
        const m = /^\/?(retratos|previas)\/([a-z0-9_]+)\.webp$/.exec(req.url || '');
        if (req.method !== 'POST' || !m) { res.statusCode = 400; res.end(); return; }
        const parts = [];
        req.on('data', (c) => parts.push(c));
        req.on('end', () => {
          const dir = resolve(import.meta.dirname, 'public', m[1]);
          mkdirSync(dir, { recursive: true });
          writeFileSync(resolve(dir, `${m[2]}.webp`), Buffer.concat(parts));
          res.statusCode = 204;
          res.end();
        });
      });
    },
  };
}

// O IDENTIFICADOR DO THREE FORA DO SORTEIO DA PARTIDA: cada Object3D, geometria e material novo gasta 4 Math.random só no
// uuid. Na partida online o Math.random é o da simulação, igual nos dois computadores (main.js netPump), e bastava um deles
// criar um objeto a mais (gráficos leves, sangue desligado, som) para tudo que é sorteado separar. O Three passa a usar o
// sorteio guardado na abertura. Se uma versão nova dele mudar a função, o build para aqui em vez de voltar o defeito calado.
const THREE_CORE = /[\\/]three[\\/]build[\\/]three\.core\.js$/;
function threeUuid(code) {
  const at = code.indexOf('function generateUUID()');
  const end = code.indexOf('return uuid', at);
  const body = code.slice(at, end);
  if (at < 0 || body.split('Math.random()').length !== 5) throw new Error('three: generateUUID mudou; rever threeUuid no vite.config.js');
  return `const _uuidRandom = Math.random;\n${code.slice(0, at)}${body.replaceAll('Math.random()', '_uuidRandom()')}${code.slice(end)}`;
}
const threeUuidBuild = () => ({ name: 'three-uuid', apply: 'build', enforce: 'pre', transform: (code, id) => (THREE_CORE.test(id.split('?')[0]) ? { code: threeUuid(code), map: null } : null) });
const threeUuidDev = { name: 'three-uuid', setup(b) { b.onLoad({ filter: THREE_CORE }, (o) => ({ contents: threeUuid(readFileSync(o.path, 'utf8')), loader: 'js' })); } };

const PKG = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf8'));

// APP INSTALÁVEL (PWA): grava o sw.js no build a partir de src/sw-template.js, com a versão do jogo e a lista da "casca"
// (página, scripts e estilos do jogo, manifesto e ícones) — ver o modelo para o que fica guardado no aparelho
// impressão (hash) de cada arquivo de public/ para o cache do service worker: versão nova só baixa o que mudou
function publicHashes() {
  const root = resolve(import.meta.dirname, 'public');
  const out = {};
  for (const e of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const full = resolve(e.parentPath || e.path, e.name);
    const rel = full.slice(root.length + 1).replace(/\\/g, '/');
    // o aprendizado da CPU e o manifesto vêm da rede primeiro (sw-template.js)
    if (rel === 'ai/learned.json' || rel.endsWith('.webmanifest')) continue;
    out[rel] = createHash('sha1').update(readFileSync(full)).digest('hex').slice(0, 12);
  }
  return out;
}

function pwaPlugin() {
  return {
    name: 'arena-pwa',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = Object.values(bundle).map((f) => f.fileName).filter((f) => /\.(js|css)$/.test(f) && !/gallery/.test(f));
      const shell = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', ...files.map((f) => `./${f}`)];
      const src = readFileSync(resolve(import.meta.dirname, 'src/sw-template.js'), 'utf8')
        .replace("const VERSION = '__VERSION__';", `const VERSION = ${JSON.stringify(PKG.version)};`)
        .replace('const SHELL = __SHELL__;', `const SHELL = ${JSON.stringify(shell)};`)
        .replace('const HASHES = __HASHES__;', `const HASHES = ${JSON.stringify(publicHashes())};`);
      if (src.includes("= '__VERSION__'") || src.includes('= __SHELL__') || src.includes('= __HASHES__')) this.error('sw-template.js: não achei as linhas de VERSION/SHELL/HASHES');
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

// PEDAÇOS EM CÍRCULO (2026-12-22): se A importa B e B importa A, o jogo publicado pode morrer ao abrir ("Cannot access … before
// initialization") sem nada disso aparecer no servidor de desenvolvimento. O build para e mostra o caminho.
function noChunkCycles() {
  return {
    name: 'sem-circulo',
    apply: 'build',
    generateBundle(_, bundle) {
      const done = new Set();
      const walk = (f, path) => {
        if (path.includes(f)) this.error(`pedaços em círculo: ${[...path.slice(path.indexOf(f)), f].join(' → ')} (ver manualChunks)`);
        if (done.has(f) || !bundle[f]) return;
        for (const i of bundle[f].imports || []) walk(i, [...path, f]);
        done.add(f);
      };
      for (const f of Object.keys(bundle)) walk(f, []);
    },
  };
}

export default defineConfig({
  root: resolve(import.meta.dirname),
  // a versão do jogo para páginas leves (sobre.html) sem carregar o changelog inteiro de config/version.js
  define: { __APP_VERSION__: JSON.stringify(PKG.version) },
  // APP_BASE: os apps instalados (PC/Electron e Android/Capacitor) servem o jogo na raiz, mesmo quando o build roda no
  // GitHub Actions (o workflow de release passa APP_BASE=/)
  base: process.env.APP_BASE || (process.env.GITHUB_ACTIONS ? '/veu-partido/' : '/'),
  plugins: [bakePlugin(), aiLearnedPlugin(), noChunkCycles(), pwaPlugin(), threeUuidBuild()],
  optimizeDeps: { esbuildOptions: { plugins: [threeUuidDev] } },
  // gravar o aprendizado não pode recarregar a página no meio da luta
  server: { watch: { ignored: ['**/public/ai/**', '**/assets_src/**'] } },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 650, // o three.js sozinho tem ~610 kB (biblioteca, fica em cache); o resto fica abaixo de 500
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        gallery: resolve(import.meta.dirname, 'gallery.html'),
        sobre: resolve(import.meta.dirname, 'sobre.html'), // SOBRE O JOGO / BAIXAR (botão no menu principal)
      },
      // three.js num arquivo próprio: o código do jogo muda a cada versão, a biblioteca não — o navegador guarda o
      // three em cache entre atualizações. Personagens e animações (dados) também ficam à parte do motor do jogo.
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules/three')) return 'three';
          if (/[\/]src[\/](characters|anim)[\/]/.test(id)) return 'personagens';
          // modelos feitos em código (rig, armas, acessórios) e os especiais: crescem a cada personagem novo
          // (needs.js liga personagens e modelos: fica com o motor, senão um pedaço importa o outro em círculo)
          if (/[\/]src[\/]models[\/]/.test(id) && !/needs\.js/.test(id)) return 'modelos';
          if (/[\/]src[\/]combat[\/]specials[\/]/.test(id)) return 'especiais';
          // textos (falas de introdução/vitória/batalha e traduções): dados que crescem a cada personagem, fora do motor
          if (/[\/]src[\/]config[\/]dialogues\.js/.test(id)) return 'textos';
          if (/[\/]src[\/]i18n[\/]/.test(id)) return 'idiomas';
          // a base que todos usam (constantes, opções): sem lugar fixo ela caía dentro de um dos grupos e fechava um círculo
          if (/[\/]src[\/]config[\/](shared|settings|controls)\.js/.test(id) || /localRandom\.js/.test(id)) return 'base';
          return undefined;
        },
      },
    },
  },
});

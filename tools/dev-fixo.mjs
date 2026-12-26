// SERVIDOR SEM RECARGA para as baterias longas (src/dev/balance.js): igual ao `npm run dev`, mas não vigia os arquivos, então
// editar src/ não derruba uma rodada pela metade. Para pegar código novo, reinicie. Uso: node tools/dev-fixo.mjs [porta]
import { createServer } from 'vite';
const s = await createServer({ cacheDir: `node_modules/.vite-fixo-${process.argv[2] || 3050}`, server: { port: +(process.argv[2] || 3050), strictPort: true, hmr: false, watch: null } });
await s.listen();
s.printUrls();

// TESTE DE FUMAÇA (dev, TODO "8. Teste de fumaça no navegador", v6.7.0): abre cada fase do Outro Lado e uma luta, deixa a
// CPU jogar ~10 s de jogo em cada uma e junta TODO erro que aparecer no console (console.error, erro solto, promessa
// recusada). Pega antes do lançamento erros como o id errado da tinta de Tipora ('amigo' em vez de 'tipora', 2026-11-21).
// Não faz parte do jogo: no console do `npm run dev` (ou, no futuro, chamado por um Playwright):
//   const S = await import('/src/dev/smoke.js'); await S.run(); window.__smoke
// window.__smoke = { done, step, results: [{ name, ok, errors: [...], ms }] }. run() devolve true se nada falhou.
// O save do Outro Lado (localStorage) é guardado antes e devolvido no fim: a fumaça não mexe na tentativa de ninguém.
import { newAttempt } from '../pve/save.js';
import { CpuController } from '../ai/CpuController.js';
import { DUNGEONS } from '../pve/dungeons.js';

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const game = () => window.__game;
const SECONDS = 10;

// tudo que for erro vai para `bucket.errors` enquanto o caso roda
function hookErrors() {
  const bucket = { errors: [] };
  const push = (kind, a) => bucket.errors.push(`${kind}: ${a.map((x) => (x && x.stack) || (x && x.message) || String(x)).join(' ').slice(0, 400)}`);
  const orig = console.error;
  console.error = (...a) => { push('console.error', a); orig.apply(console, a); };
  const onErr = (e) => push('erro', [e.error || e.message]);
  const onRej = (e) => push('promessa', [e.reason]);
  window.addEventListener('error', onErr);
  window.addEventListener('unhandledrejection', onRej);
  bucket.off = () => { console.error = orig; window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onRej); };
  return bucket;
}

function driveCpu(slot, f) {
  if (!slot || (slot.cpu && slot.cpu.f === f)) return;
  slot.cpu = new CpuController({ level: 'hard' });
  slot.cpu.attach(f);
}

// anda a simulação `seconds` de jogo em pedaços, devolvendo a vez ao navegador entre eles; `each` roda a cada pedaço
async function play(seconds, each) {
  const g = game();
  for (let f = 0; f < seconds * 60; f += 30) {
    g.step(30);
    if (each) each();
    await pause(0);
  }
}

async function phase(dungeon) {
  const g = game();
  g.pve.data.attempt = newAttempt({ charId: 'arthur', team: [], difficulty: 'normal', dungeon });
  g.pve.startDungeon();
  for (let w = 0; w < 400; w++) {
    if (g.state === 'fight' && g.match && g.match.isDungeon && g.match.player) break;
    // a tela de carregamento espera um botão quando termina
    if (g.state === 'loading' && g.screen && typeof g.screen.go === 'function') { try { g.screen.go(); } catch { /* ainda carregando */ } }
    await pause(100);
  }
  const m = g.match;
  if (!m || !m.isDungeon) throw new Error(`a fase ${dungeon} não abriu (estado ${g.state})`);
  // um id que a fase não conhece cai noutra fase sem erro no console: confere que abriu a pedida
  if (!m.D || m.D.id !== dungeon) throw new Error(`pediu a fase ${dungeon} e abriu ${m.D && m.D.id}`);
  for (let i = 0; i < 30 && m.phase === 'intro'; i++) g.step(60);
  driveCpu(m.input.players[0], m.player);
  let moved = false;
  await play(SECONDS, () => {
    if (m.pveHud && m.pveHud.choice) m.pveHud.pick();
    if (m.bossIntro && m.bossIntro.finish) m.bossIntro.finish();
    if (m.dialogue) m.dialogue.close();
    if (m.player.health < m.player.maxHealth * 0.3) m.player.health = m.player.maxHealth;
    // atravessa uma porta (a 1ª com luta, se houver) para montar uma sala de verdade além da entrada
    if (!moved && !m.transit && m.exits && m.exits.length && m.doors.some((d) => d.exit && !d.locked)) {
      moved = true;
      m.startTransit(m.exits.find((e) => e.kind === 'fight') || m.exits[0]);
    }
  });
  const info = { room: m.mod && m.mod.kind, phase: m.phase };
  g.pve.quit();
  for (let i = 0; i < 50 && g.match === m; i++) { g.step(5); await pause(50); }
  return info;
}

async function fight() {
  const g = game();
  await g.load(['arthur', 'joui']);
  const m = g.quick('arthur', 'joui', true);
  for (let i = 0; i < 30 && m.phase === 'intro'; i++) g.step(60);
  driveCpu(m.input.players[0], m.fighters ? m.fighters[0] : m.world.fighters[0]);
  await play(SECONDS);
  return { phase: m.phase };
}

export async function run({ dungeons = Object.keys(DUNGEONS), versus = true } = {}) {
  const S = (window.__smoke = { done: false, step: null, results: [] });
  const saved = Object.keys(localStorage).filter((k) => /pve/i.test(k)).map((k) => [k, localStorage.getItem(k)]);
  const cases = [...dungeons.map((d) => [`fase ${d}`, () => phase(d)]), ...(versus ? [['luta arthur × joui', fight]] : [])];
  for (const [name, fn] of cases) {
    S.step = name;
    const bucket = hookErrors();
    const t0 = performance.now();
    let info = null;
    try { info = await fn(); } catch (e) { bucket.errors.push(`roteiro: ${(e && e.stack) || e}`.slice(0, 400)); }
    bucket.off();
    S.results.push({ name, ok: !bucket.errors.length, errors: bucket.errors, info, ms: Math.round(performance.now() - t0) });
  }
  // devolve o save do Outro Lado como estava (o jogo em memória continua com a última tentativa da fumaça: recarregue)
  for (const [k, v] of saved) localStorage.setItem(k, v);
  S.done = true;
  S.step = null;
  return S.results.every((r) => r.ok);
}

export const summary = () => (window.__smoke ? window.__smoke.results.map((r) => `${r.ok ? 'OK ' : 'ERRO'} ${r.name} (${(r.ms / 1000).toFixed(1)} s)${r.ok ? '' : '\n   ' + r.errors.join('\n   ')}`).join('\n') : 'não rodou');

// Telemetria de equilíbrio: lutas CPU × CPU em todos os pares, sem renderizar.
// Uso no console do navegador (com o jogo carregado):
//   const { runBalance } = await import('/src/dev/balance.js');
//   const r = await runBalance({ fights: 4, maxTime: 120 });   // r.table, r.matrix, r.moves
import { ROSTER } from '../characters/index.js';
import { CpuController } from '../ai/CpuController.js';

// focus: só os pares de um lutador (ex.: personagem novo contra todo o elenco). O resultado também fica em window.__balance.
// attackers: só as lutas em que estes são o P1 (divide a rodada entre várias abas; some os resultados depois)
export async function runBalance({ fights = 4, maxTime = 150, ids = ROSTER.map((c) => c.id), arena, level = 'normal', focus = null, attackers = null } = {}) {
  // a fila sai em ORDEM ALFABÉTICA (pedido do dono, 2026-12-08): olhando o progresso dá para saber em que ponto está
  const nameOf = (id) => (ROSTER.find((c) => c.id === id)?.name || id);
  ids = [...ids].sort((x, y) => nameOf(x).localeCompare(nameOf(y), 'pt', { sensitivity: 'base' }));
  const g = window.__game;
  const inp = g.input;
  const stats = Object.fromEntries(ids.map((id) => [id, { wins: 0, fights: 0, dealt: 0, taken: 0, rounds: 0, moves: {} }]));
  const matrix = Object.fromEntries(ids.map((a) => [a, Object.fromEntries(ids.map((b) => [b, 0]))]));
  const dt = 1 / 60;
  // progresso e parciais em window.__balanceProgress (dá para ler no meio de uma rodada longa)
  const total = ids.filter((a) => !attackers || attackers.includes(a)).reduce((n, a) => n + ids.filter((b) => b !== a && (!focus || a === focus || b === focus)).length, 0) * fights;
  const progress = { done: 0, total, last: '', stats, matrix, started: performance.now() };
  window.__balanceProgress = progress;
  await g.load(ids, arena); // os modelos agora vêm sob demanda (models/needs.js)
  for (const a of ids) {
    if (attackers && !attackers.includes(a)) continue;
    for (const b of ids) {
      if (a === b) continue;
      if (focus && a !== focus && b !== focus) continue;
      for (let n = 0; n < fights; n++) {
        const m = g.quick(a, b, true, arena);
        inp.players[0].setVirtual(null);
        inp.players[0].cpu = new CpuController({ level });
        inp.players[1].cpu = new CpuController({ level });
        inp.players[1].cpu.attach(m.fighters[1]);
        inp.players[0].cpu.attach(m.fighters[0]);
        const w = m.world;
        const prev = w.onHit;
        w.onHit = (att, vic, dmg, o) => {
          prev && prev(att, vic, dmg, o);
          if (!att || !vic || att === vic) return;
          // transformados (Diabo, Fantasma...) contam para o personagem de origem; NPCs (zumbi, clone) ficam de fora
          const idOf = (f) => (f.baseForm ? f.baseForm.def.id : f.def && f.def.id);
          const sa = stats[idOf(att)];
          const sv = stats[idOf(vic)];
          if (!sa || !sv) return;
          sa.dealt += dmg || 0;
          sv.taken += dmg || 0;
          const key = o && o.blocked ? 'defendido' : (o && (o.strike?.name || o.ability || o.kind)) || '?';
          sa.moves[key] = (sa.moves[key] || 0) + 1;
        };
        let t = 0;
        while (m.phase !== 'over' && t < maxTime * 3) {
          inp.update(dt);
          m.update(dt);
          t += dt;
        }
        const [wa, wb] = m.wins;
        stats[a].fights++;
        stats[b].fights++;
        stats[a].rounds += wa;
        stats[b].rounds += wb;
        if (wa > wb) { stats[a].wins++; matrix[a][b]++; } else if (wb > wa) { stats[b].wins++; matrix[b][a]++; }
        progress.done++;
        progress.last = `${a} ${wa}×${wb} ${b}`;
        // não trava a aba (MessageChannel: aba em segundo plano não segura como o setTimeout)
        await new Promise((r) => { const ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); });
      }
    }
  }
  inp.players[0].cpu = null;
  const table = ids.map((id) => {
    const s = stats[id];
    return { id, vitorias: `${Math.round((s.wins / s.fights) * 100)}%`, lutas: s.fights, rounds: s.rounds, danoCausado: Math.round(s.dealt / s.fights), danoRecebido: Math.round(s.taken / s.fights) };
  }).sort((x, y) => parseInt(y.vitorias) - parseInt(x.vitorias));
  const moves = Object.fromEntries(ids.map((id) => [id, Object.entries(stats[id].moves).sort((x, y) => y[1] - x[1]).slice(0, 8)]));
  window.__balance = { table, matrix, moves };
  return { table, matrix, moves };
}

// UM PERSONAGEM NOVO contra parte do elenco, dividido por abas (parte p de n), com o save bloqueado. O placar curto sai em
// window.__placar. No servidor sem recarga (tools/dev-fixo.mjs): (await import('/src/dev/balance.js')).foco('miguel', 0, 4)
export async function foco(id, p = 0, n = 1, { step = 2, arena = 'sertao_dia' } = {}) {
  (await import('./parteD.js')).lockSave();
  while (!window.__game?.isBooted?.()) await new Promise((r) => setTimeout(r, 300));
  const foes = ROSTER.map((c) => c.id).filter((x) => x !== id).filter((_, i) => i % step === 0).filter((_, i) => i % n === p);
  window.__placar = () => { const b = window.__balanceProgress, s = b?.stats[id]; return s && `${b.done}/${b.total} · ${s.wins} vitórias · causou ${s.dealt} · recebeu ${s.taken}`; };
  return runBalance({ fights: 1, ids: [id, ...foes], focus: id, arena });
}

// OUTRO LADO — BATERIA DOS INGREDIENTES (v6.3.0, revisão da loja da Aghata): simula N fases de cada dungeon de SALAS
// com as mesmas funções de sorteio do jogo e mostra quantos Ingredientes Ritualísticos (⚗) uma fase rende — gavetas,
// barris, monstros, baús (CHEST_INGR_CHANCE por item) e o chefe — contra o preço da árvore da Aghata.
// Limites: as fases de ONDAS (Tipora, Sertão, Samhain) não entram (não têm rota de salas); supõe abrir tudo.
//   node tools/pve-ingredients.mjs [fases=4000]
import { DUNGEONS, PVE_DIFFICULTIES, rollRouteLength, rollExits, rollLock, chestChance } from '../src/pve/dungeons.js';
import { rollLoot } from '../src/pve/unlocks.js';
import { chestCount, TREE } from '../src/pve/upgrades.js';
import { bossIngredients } from '../src/pve/economy.js';
import { treeCost } from '../src/pve/save.js';

const RUNS = Number(process.argv[2] || 4000);
const CHEST_INGR_CHANCE = 0.06; // = pve/Dungeon.js
const rnd = Math.random;
const ingrOf = (r) => (r && r.kind === 'ingr' ? r.amount : 0);

function onePhase(D, diff) {
  let n = 0;
  const total = rollRouteLength(D, 1, rnd);
  let cur = D.start;
  let via = null;
  const visited = [cur];
  for (let step = 0; ; step++) {
    const M = D.modules[cur];
    for (const _ of M.drawers || []) n += ingrOf(rollLoot('drawer', rnd, 1, 1));
    const props = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < props; i++) n += ingrOf(rollLoot('barrel', rnd, 1, 1));
    if (M.kind === 'fight') {
      const k = via && via.padlock === 'vault' ? 0 : via ? via.count : 2;
      for (let i = 0; i < k; i++) n += ingrOf(rollLoot('monster', rnd, 1, diff.drop));
    }
    const vault = via && via.padlock === 'vault';
    const nChests = vault ? (M.chests || []).length : (M.chests && M.chests.length && (step >= total || rnd() < chestChance(D, M.kind, via ? via.count : 0)) ? 1 : 0);
    for (let c = 0; c < nChests; c++) {
      const items = chestCount(rnd, vault ? D.locks?.luck || 0.6 : 0);
      if (rnd() < CHEST_INGR_CHANCE * items) n += 1;
    }
    if (M.kind === 'boss') break;
    const exits = rollExits(D, cur, { step, total, visited, prevCount: via ? via.count : 0, rng: rnd });
    if (!exits.length) break;
    rollLock(D, cur, exits, rnd);
    via = exits[Math.floor(rnd() * exits.length)];
    cur = via.to;
    visited.push(cur);
  }
  return { drops: n, boss: bossIngredients(1, diff.coin ?? 1) };
}

const ids = Object.keys(DUNGEONS).filter((id) => !DUNGEONS[id].hidden && DUNGEONS[id].modules && DUNGEONS[id].start);
let tree = 0;
for (const n of TREE) for (let r = 0; r < n.ranks; r++) tree += treeCost(n, r);
console.log(`Ingredientes por FASE vencida (${RUNS} simulações). Árvore inteira da Aghata: ${tree} ⚗\n`);
for (const [dk, diff] of Object.entries(PVE_DIFFICULTIES)) {
  const cells = ids.map((id) => {
    let d = 0, b = 0;
    for (let k = 0; k < RUNS; k++) { const r = onePhase(DUNGEONS[id], diff); d += r.drops; b += r.boss; }
    return { id, d: d / RUNS, b: b / RUNS };
  });
  const avg = cells.reduce((s, c) => s + c.d + c.b, 0) / cells.length;
  console.log(`${diff.label.padEnd(14)} ` + cells.map((c) => `${c.id}: ${c.d.toFixed(1)} + chefe ${c.b.toFixed(0)}`).join(' · ') + `  → média ${avg.toFixed(1)} ⚗/fase · árvore em ~${Math.round(tree / avg)} fases`);
}

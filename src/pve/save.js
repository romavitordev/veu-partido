// OUTRO LADO — salvamento separado das partidas de luta (TODO §8). Uma chave só, `veu_pve_v1`, com três partes:
//   profiles  PERFIL: o progresso permanente de CADA personagem (nível do Outro Lado, pontos livres, árvore)
//   campaign  CAMPANHA: o geral (profundidade máxima, chefes derrotados, mortes, a última dungeon)
//   attempt   TENTATIVA: a corrida atual (personagem, profundidade, nível, xp, melhorias, dificuldade, dungeon) — salva
//             no começo de cada dungeon; a morte apaga (as melhorias temporárias se perdem), o resto fica.
// Apagar os dados do Outro Lado mexe só nesta chave (opções, Torre e o resto do jogo ficam).
import { TREE } from './upgrades.js';

export const PVE_KEY = 'veu_pve_v1';
// a CÓPIA AUTOMÁTICA: o save de antes da última gravação (se o principal quebrar, o jogo volta para ela) e o save
// quebrado guardado à parte (nunca é apagado sem o jogador mandar)
export const PVE_PREV_KEY = PVE_KEY + '_prev';
export const PVE_BROKEN_KEY = PVE_KEY + '_quebrado';
export const SAVE_VERSION = 1;
export const BACKUP_KIND = 'veu-partido/outro-lado';

const memory = new Map();
const fallback = { getItem: (k) => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, String(v)), removeItem: (k) => memory.delete(k) };
function store(s) {
  if (s) return s;
  try { if (typeof localStorage !== 'undefined') return localStorage; } catch { /* sem armazenamento */ }
  return fallback;
}

export function emptyData() {
  // coins/unlocked: as MOEDAS dos baús e os personagens comprados com elas (pve/unlocks.js)
  // tree: as MELHORIAS PERMANENTES, uma árvore só para TODOS os personagens (pedido do dono, 2026-11-12), compradas com moedas
  return { version: SAVE_VERSION, profiles: {}, coins: 0, ingredients: 0, ingrEra: true, unlocked: [], tree: {}, treeGlobal: true, campaign: { bestDepth: 0, bossKills: 0, deaths: 0, runs: 0, lastDungeon: null, bestTimes: {} }, attempt: null };
}

export function emptyProfile() {
  return { level: 1, points: 0, spent: 0, tree: {}, bossKills: 0 };
}

// ESCADA DE MIGRAÇÕES (TODO, item 7 das melhorias das skills, 2026-11-27): quando SAVE_VERSION subir, cada degrau
// leva um save da versão N para a N+1 (MIGRATIONS[N] recebe o save, muda o que precisar e devolve). Um save antigo sobe
// degrau por degrau até a versão atual, sem perder moedas, personagens e árvore. Um save de uma versão MAIS NOVA que o
// jogo (voltou para uma versão velha) não é tocado: o loadPve guarda o original à parte, como um save quebrado.
// Regra para quem subir a versão: nunca editar um degrau que já saiu num lançamento; acrescentar um novo e um teste
// em tests/save-migration.test.js.
export const MIGRATIONS = {
  // 1: (d) => { ...; return d; },   // exemplo: v1 → v2
};

// sobe o save até `target`; null se não der (versão desconhecida, mais nova, ou falta um degrau)
export function migratePve(d, target = SAVE_VERSION, steps = MIGRATIONS) {
  if (!d || typeof d !== 'object' || Array.isArray(d) || !Number.isInteger(d.version)) return null;
  if (d.version > target || d.version < 1) return null;
  let cur = d;
  while (cur.version < target) {
    const step = steps[cur.version];
    if (typeof step !== 'function') return null;
    const from = cur.version;
    let next;
    try { next = step(JSON.parse(JSON.stringify(cur))); } catch { return null; }
    if (!next || typeof next !== 'object') return null;
    next.version = from + 1;
    cur = next;
  }
  return cur;
}

// confere e completa um save (do armazenamento ou de um backup); null se não for um save do Outro Lado que esta versão
// consiga abrir (os antigos sobem pela escada de migrações)
export function normalizePve(raw, { version = SAVE_VERSION, migrations = MIGRATIONS } = {}) {
  const d = migratePve(raw, version, migrations);
  if (!d) return null;
  const base = emptyData();
  const profiles = d.profiles && typeof d.profiles === 'object' && !Array.isArray(d.profiles) ? d.profiles : {};
  const attempt = d.attempt && typeof d.attempt === 'object' && typeof d.attempt.charId === 'string' ? d.attempt : null;
  const out = {
    ...base, ...d,
    coins: Number.isFinite(d.coins) ? Math.max(0, Math.floor(d.coins)) : 0,
    ingredients: Number.isFinite(d.ingredients) ? Math.max(0, Math.floor(d.ingredients)) : 0,
    ingrEra: !!d.ingrEra, // o emptyData já nasce na era dos ingredientes; um save antigo passa pela migração
    tree: d.tree && typeof d.tree === 'object' && !Array.isArray(d.tree) ? d.tree : {},
    unlocked: Array.isArray(d.unlocked) ? d.unlocked.filter((x) => typeof x === 'string') : [],
    campaign: { ...base.campaign, ...(d.campaign && typeof d.campaign === 'object' ? d.campaign : {}) },
    profiles,
    attempt,
  };
  migrateTree(out);
  migrateIngredients(out);
  return out;
}

// save de antes da árvore global (2026-11-12): cada grau e cada ponto das árvores por personagem viram moedas
// (MIGRATE_COINS cada), uma vez só; as árvores antigas ficam vazias
export const MIGRATE_COINS = 100;
export function migrateTree(d) {
  if (d.treeGlobal) return;
  let n = 0;
  for (const p of Object.values(d.profiles || {})) {
    if (!p || typeof p !== 'object') continue;
    n += Math.max(0, p.points || 0) + Math.max(0, p.spent || 0);
    p.points = 0;
    p.spent = 0;
    p.tree = {};
  }
  d.coins = (d.coins || 0) + n * MIGRATE_COINS;
  d.treeGlobal = true;
  if (n) d.migratedCoins = n * MIGRATE_COINS;
}

function parseRaw(raw) {
  try { return normalizePve(JSON.parse(raw)); } catch { return null; }
}

// lê com segurança: dado corrompido ou de outra versão não derruba o jogo. Se o principal quebrou, o original fica
// guardado à parte (PVE_BROKEN_KEY) e o jogo volta para a cópia automática (o save de antes da última gravação).
// O resultado diz de onde veio em `loadedFrom` ('main' | 'prev' | 'empty'), fora do que é gravado.
export function loadPve(s) {
  const st = store(s);
  let raw = null;
  try { raw = st.getItem(PVE_KEY); } catch { raw = null; }
  if (!raw) return emptyData();
  const d = parseRaw(raw);
  if (d) return d;
  let prev = null;
  try { prev = st.getItem(PVE_PREV_KEY); } catch { prev = null; }
  const back = prev ? parseRaw(prev) : null;
  // o original quebrado (ou de outra versão) fica guardado à parte: a próxima gravação substitui a chave principal
  try { if (!st.getItem(PVE_BROKEN_KEY)) st.setItem(PVE_BROKEN_KEY, raw); } catch { /* sem armazenamento */ }
  if (back) { Object.defineProperty(back, 'loadedFrom', { value: 'prev', enumerable: false }); return back; }
  const empty = emptyData();
  Object.defineProperty(empty, 'loadedFrom', { value: 'broken', enumerable: false });
  return empty;
}

export function savePve(data, s) {
  const st = store(s);
  try {
    const json = JSON.stringify(data);
    let old = null;
    try { old = st.getItem(PVE_KEY); } catch { old = null; }
    // a cópia automática: o save que estava lá (se ele estiver bom)
    if (old && old !== json && parseRaw(old)) st.setItem(PVE_PREV_KEY, old);
    st.setItem(PVE_KEY, json);
    return true;
  } catch { return false; }
}

export function clearPve(s) {
  for (const k of [PVE_KEY, PVE_PREV_KEY, PVE_BROKEN_KEY]) { try { store(s).removeItem(k); } catch { /* nada */ } }
}

// ------------------------------------------------ BACKUP (TODO §8: exportar e importar)
// o arquivo: { kind, version, exportedAt, data } — `data` é o save inteiro (perfil, campanha, tentativa, moedas)
export function exportPve(data) {
  return JSON.stringify({ kind: BACKUP_KIND, version: SAVE_VERSION, exportedAt: new Date().toISOString(), data }, null, 1);
}

// lê um arquivo de backup; erro com a explicação se não servir
export function parseBackup(text) {
  let o;
  try { o = JSON.parse(String(text || '')); } catch { throw new Error('O arquivo não é um backup do Véu Partido (não é JSON).'); }
  if (!o || o.kind !== BACKUP_KIND) throw new Error('Esse arquivo não é um backup do Outro Lado.');
  if (!(Number.isInteger(o.version) && o.version <= SAVE_VERSION)) throw new Error(`O backup é de uma versão mais nova do save (${o.version}); este jogo usa a ${SAVE_VERSION}. Atualize o jogo.`);
  const d = normalizePve(o.data);
  if (!d) throw new Error('O backup está incompleto ou corrompido.');
  return { data: d, exportedAt: typeof o.exportedAt === 'string' ? o.exportedAt : null };
}

// resumo de um save para a tela (o que vai entrar ao importar)
export function describePve(d) {
  const levels = Object.values(d.profiles || {}).reduce((a, p) => a + Math.max(0, (p.level || 1) - 1), 0);
  return { coins: d.coins || 0, ingredients: d.ingredients || 0, unlocked: (d.unlocked || []).length, bestDepth: d.campaign.bestDepth || 0, bossKills: d.campaign.bossKills || 0, levels, attempt: !!d.attempt };
}

export function profileOf(data, charId) {
  if (!data.profiles[charId]) data.profiles[charId] = emptyProfile();
  const p = data.profiles[charId];
  p.tree = p.tree || {};
  return p;
}

// INGREDIENTES RITUALÍSTICOS (pedido do dono, 2026-12-06: "melhorias usarem outro tipo de dinheiro... sempre que vir um
// personagem repetido no gacha ele recebe um pouco desse dinheiro diferente, ao invés desses 60 de volta"): a moeda das
// MELHORIAS PERMANENTES. Vem em pouca quantidade: o repetido do gacha (economy.js DUP_INGREDIENTS) e a recompensa do chefe
// (economy.js bossIngredients). As moedas (●) ficam para os personagens e para o que se compra lá embaixo.
export const INGREDIENT = { icon: 'ingr', // o desenho em ui/lootIcons.js (v6.3.0; antes o caractere ⚗)
  name: 'Ingrediente Ritualístico', plural: 'Ingredientes Ritualísticos', short: 'ingredientes' };
// v6.5.0 (dono, 2026-12-07: "tá muito fácil de comprar tudo"): a árvore inteira 25% mais cara, junto com metade dos drops
export const TREE_PRICE_MULT = 1.25;
export const INGR_DIV = 25; // o custo antigo em moedas ÷ 25 (PROPOSTA: os números)

// o preço de um grau em INGREDIENTES: cada melhoria tem o seu custo base (TREE[].cost ÷ INGR_DIV) e o grau seguinte custa
// mais (base × (grau + 1)). PROPOSTA: os números
// v6.3.0 (revisão da loja da Aghata): o preço antigo (moedas ÷ 25 × grau) pedia ~550 fases vencidas no Normal para a
// loja inteira (tools/pve-ingredients.mjs: uma fase rende ~4–6 ⚗). Agora cada melhoria tem o próprio preço em
// ingredientes, `ingr: [base, passo]` — o grau r custa base + passo × r (a loja inteira ~740 ⚗; a Ressurreição continua
// perto do resto junto, pedido do dono). Sem `ingr`, a conta antiga.
export function treeCost(node, rank) {
  const n = typeof node === 'string' ? TREE.find((x) => x.id === node) : node;
  if (n && n.ingr) return Math.round((n.ingr[0] + n.ingr[1] * rank) * TREE_PRICE_MULT);
  return Math.max(1, Math.round((n?.cost || 150) / INGR_DIV)) * (rank + 1);
}
// o preço antigo em MOEDAS (os graus comprados antes dos ingredientes voltam em moedas no DEVOLVER TUDO)
export function treeCoinCost(node, rank) {
  const n = typeof node === 'string' ? TREE.find((x) => x.id === node) : node;
  return Math.round((n?.cost || 150) * (rank + 1));
}

// save de antes dos ingredientes (2026-12-06): os graus já comprados com moedas FICAM (ninguém perde melhoria); ficam
// marcados em `treeLegacy` para que o DEVOLVER TUDO devolva esses em MOEDAS, como foram pagos
export function migrateIngredients(d) {
  if (d.ingrEra) return;
  d.ingrEra = true;
  d.ingredients = d.ingredients || 0;
  const t = d.tree || {};
  if (Object.keys(t).length) d.treeLegacy = { ...t };
}

// as FUSÕES já descobertas (upgrades.js FUSIONS), para sempre no save: a tela DESCOBERTAS
export const isDiscovered = (data, id) => !!(data && (data.discovered || []).includes(id));
export function discover(data, id) {
  if (isDiscovered(data, id)) return false;
  data.discovered = [...(data.discovered || []), id];
  return true;
}

// comprar um grau da árvore GLOBAL com INGREDIENTES (false: sem ingredientes ou no máximo)
export function buyRank(data, nodeId) {
  const node = TREE.find((n) => n.id === nodeId);
  if (!node) return false;
  data.tree = data.tree || {};
  const r = data.tree[nodeId] || 0;
  if (r >= node.ranks) return false;
  const cost = treeCost(node, r);
  if ((data.ingredients || 0) < cost) return false;
  data.ingredients -= cost;
  data.tree[nodeId] = r + 1;
  return true;
}

// DEVOLVER TUDO (pedido do dono, 2026-11-13, "como no Vampire Survivors"): zera a árvore e devolve o que foi gasto, para
// montar outra build. Devolve { ingredients, coins }: os graus de antes dos ingredientes voltam em moedas
export function refundTree(data) {
  const back = treeSpent(data);
  const coins = treeLegacyCoins(data);
  data.tree = {};
  data.treeLegacy = null;
  data.ingredients = (data.ingredients || 0) + back;
  data.coins = (data.coins || 0) + coins;
  return { ingredients: back, coins };
}

// os INGREDIENTES já gastos na árvore (para a tela; os graus antigos, pagos em moedas, não contam)
export function treeSpent(data) {
  let sum = 0;
  const old = data.treeLegacy || {};
  for (const n of TREE) for (let r = old[n.id] || 0; r < (data.tree?.[n.id] || 0); r++) sum += treeCost(n, r);
  return sum;
}
// as MOEDAS que os graus de antes dos ingredientes custaram
export function treeLegacyCoins(data) {
  let sum = 0;
  const old = data.treeLegacy || {};
  for (const n of TREE) for (let r = 0; r < Math.min(old[n.id] || 0, data.tree?.[n.id] || 0); r++) sum += treeCoinCost(n, r);
  return sum;
}

// coop: o 2º jogador do coop local ({ charId, team }) — a tentativa é dos dois (as melhorias e o nível são do grupo)
export function newAttempt({ charId, team = [], difficulty = 'normal', dungeon, coop = null }) {
  return { charId, team, coop, difficulty, depth: 1, level: 1, xp: 0, picks: [], dungeon, cleared: 0, startedAt: Date.now() };
}

// chefe derrotado: +1 nível do personagem (o "veterano" que aparece nas telas) e as MOEDAS da recompensa (economy.js
// bossBounty; os pontos por personagem saíram com a árvore global); a recompensa é dada UMA vez por dungeon (o `token`
// impede duplicar ao recarregar)
export function rewardBoss(data, charId, token, coins = 0, ingredients = 0) {
  const p = profileOf(data, charId);
  p.rewarded = p.rewarded || [];
  if (token && p.rewarded.includes(token)) return false;
  if (token) { p.rewarded.push(token); if (p.rewarded.length > 20) p.rewarded.shift(); }
  p.level += 1;
  p.bossKills += 1;
  data.coins = (data.coins || 0) + coins;
  data.ingredients = (data.ingredients || 0) + ingredients;
  data.campaign.bossKills += 1;
  return true;
}

// a morte: a tentativa acaba; a campanha e o perfil ficam
export function endAttemptByDeath(data) {
  data.campaign.deaths += 1;
  data.attempt = null;
}

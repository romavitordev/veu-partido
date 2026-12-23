// OUTRO LADO — a ECONOMIA (pedido do dono, 2026-11-12): só moedas do jogo, nada de dinheiro de verdade.
//  RARIDADE de cada personagem (pela força no cânone, a mesma ordem de unlocks.js UNLOCK_TIERS): comum, raro, épico e
//  lendário. Os 4 do começo (preço 0) já vêm liberados e não entram na loja.
//  LOJA (comprar direto): qualquer bloqueado, pelo preço da raridade — o caminho certo, porém mais caro.
//  GACHA: uma vitrine de 6 personagens (2 comuns, 2 raros, 1 épico, 1 lendário; antes 10 — o dono achou demais) que TROCA A CADA 3 HORAS (igual para
//  todo mundo: o sorteio usa o número da janela de 3 h como semente). Um giro custa SPIN_PRICE e sorteia a raridade pelas
//  chances; dentro da raridade, um dos personagens da vitrine. Personagem repetido dá um POUCO de Ingredientes
//  Ritualísticos (DUP_INGREDIENTS, pela raridade), a moeda das melhorias permanentes (antes devolvia 60 moedas).
//  Aos DOMINGOS o lendário sobe de 0,1% para 0,5%.
// Renda (para calibrar os preços, PROPOSTA — medir com a bateria): no Normal uma dungeon rende ~40 moedas dos drops +
// a recompensa do chefe (BOSS_BOUNTY, cresce com a profundidade e a dificuldade): ~80–100 por dungeon, ~300 numa
// tentativa de 3 dungeons. Um giro ≈ 2–2,5 dungeons; um comum ≈ 3; um lendário ≈ 20 no Normal (menos no Aniquilação).
import { trFields } from '../i18n/index.js';
import { UNLOCK_TIERS, priceOf } from './unlocks.js';

export const RARITIES = ['comum', 'raro', 'epico', 'lendario'];
export const RARITY_INFO = {
  comum: { label: 'Comum', color: '#a8b0b8', price: 250, slots: 2 },
  raro: { label: 'Raro', color: '#4aa8ff', price: 500, slots: 2 },
  epico: { label: 'Épico', color: '#b45cff', price: 900, slots: 1 },
  lendario: { label: 'Lendário', color: '#ffc23a', price: 1600, slots: 1 },
};
trFields(Object.values(RARITY_INFO), 'label');
// o degrau de preço antigo → a raridade
const TIER_RARITY = { 60: 'comum', 110: 'comum', 170: 'raro', 250: 'raro', 350: 'epico', 500: 'lendario', 700: 'lendario' };

// giro mais caro e épico mais raro (pedido do dono, 2026-11-13: "muito fácil de pegar um épico"; antes 150 e 9,9%)
export const SPIN_PRICE = 200;
// o REPETIDO (dono, 2026-12-06: "tem que vir bem pouco desse dinheiro diferente"): Ingredientes Ritualísticos pela
// raridade do repetido, no lugar das 60 moedas de volta. PROPOSTA: os números
// v6.5.0 (dono, 2026-12-07: "tá muito fácil de comprar tudo"): pela metade (antes 2/3/6/12)
export const DUP_INGREDIENTS = { comum: 1, raro: 2, epico: 3, lendario: 6 };
export const SHOP_WINDOW_MS = 3 * 60 * 60 * 1000; // 3 h (dono, 2026-11-20: "pode diminuir o cooldown de 4h pra 3h"; antes 4 h)
// chances do giro (somam 1). Domingo: o lendário pega 0,4% a mais, tirado do comum
export const SPIN_ODDS = { comum: 0.71, raro: 0.25, epico: 0.039, lendario: 0.001 };
export const SUNDAY_LEGENDARY = 0.005;
// GARANTIA (o "pity" dos gachas; pedido do dono, 2026-11-21: "a cada X giros garante um Lendário"): a cada PITY_SPINS
// giros sem um lendário NOVO, o próximo giro traz o LENDÁRIO DA VITRINE. O contador (data.pity) atravessa as vitrines
// e zera quando um lendário novo sai (pela sorte ou pela garantia). Se você já tem o lendário da vitrine, a garantia
// fica guardada para a próxima vitrine com um lendário que você não tem. 50 giros (dono, 2026-11-21; 10.000 moedas, com os
// comuns e raros que saem no caminho; comprar o lendário direto custa 1.600)
export const PITY_SPINS = 50;
export const pityLeft = (data) => Math.max(0, PITY_SPINS - ((data && data.pity) || 0));

export function rarityOf(id) {
  const t = UNLOCK_TIERS.find((x) => x.ids.includes(id));
  if (!t) return 'lendario'; // personagem novo fora da lista: o degrau mais alto
  if (t.price === 0) return null; // já vem liberado
  return TIER_RARITY[t.price] || 'epico';
}

export const shopPrice = priceOf; // o mesmo preço da loja (unlocks.js), igual ao RARITY_INFO da raridade

export function spinOdds(date = new Date()) {
  if (date.getDay() !== 0) return { ...SPIN_ODDS };
  const extra = SUNDAY_LEGENDARY - SPIN_ODDS.lendario;
  return { ...SPIN_ODDS, comum: SPIN_ODDS.comum - extra, lendario: SUNDAY_LEGENDARY };
}

// gerador com semente (mulberry32) — a vitrine é a mesma em qualquer computador na mesma janela de 3 h
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const shopWindow = (now = Date.now()) => Math.floor(now / SHOP_WINDOW_MS);
export const nextRefresh = (now = Date.now()) => (shopWindow(now) + 1) * SHOP_WINDOW_MS;

// a vitrine da janela: { window, slots: [{ id, rarity }] } — ids: os personagens que podem entrar (sem a equipe Outro
// Lado e sem os do começo). Faltando gente numa raridade, a vaga fica com quem houver.
export function shopBanner(ids, now = Date.now()) {
  const w = shopWindow(now);
  const rng = seeded(w * 2654435761);
  const pools = Object.fromEntries(RARITIES.map((r) => [r, ids.filter((id) => rarityOf(id) === r)]));
  const slots = [];
  for (const r of RARITIES) {
    const pool = [...pools[r]];
    for (let i = 0; i < RARITY_INFO[r].slots && pool.length; i++) slots.push({ id: pool.splice(Math.floor(rng() * pool.length), 1)[0], rarity: r });
  }
  return { window: w, slots };
}

// um giro (sem mexer no save): a raridade pelas chances e um personagem da vitrine nessa raridade
export function rollSpin(banner, rng = Math.random, date = new Date(), { pity = 0, owned = [] } = {}) {
  // a garantia: com o contador cheio, o lendário da vitrine (se você ainda não tem)
  if (pity + 1 >= PITY_SPINS) {
    const leg = banner.slots.find((x) => x.rarity === 'lendario' && !owned.includes(x.id));
    if (leg) return { id: leg.id, rarity: leg.rarity, pity: true };
  }
  const odds = spinOdds(date);
  let r = rng();
  let rarity = 'comum';
  for (const k of RARITIES) { r -= odds[k]; if (r < 0) { rarity = k; break; } }
  let list = banner.slots.filter((s) => s.rarity === rarity);
  if (!list.length) list = banner.slots; // a raridade não veio na vitrine: qualquer um
  const s = list[Math.floor(rng() * list.length)];
  return { id: s.id, rarity: s.rarity };
}

// gira e aplica no save: false sem moedas; senão { id, rarity, dup, ingredients }
export function spin(data, banner, rng = Math.random, date = new Date()) {
  if ((data.coins || 0) < SPIN_PRICE) return false;
  data.coins -= SPIN_PRICE;
  const got = rollSpin(banner, rng, date, { pity: data.pity || 0, owned: data.unlocked || [] });
  const dup = (data.unlocked || []).includes(got.id) || !rarityOf(got.id);
  const ingr = dup ? DUP_INGREDIENTS[got.rarity] || DUP_INGREDIENTS.comum : 0;
  if (dup) data.ingredients = (data.ingredients || 0) + ingr;
  else data.unlocked = [...(data.unlocked || []), got.id];
  data.spins = (data.spins || 0) + 1;
  // o contador da garantia: zera com um lendário novo; senão sobe (para no máximo e espera a vitrine certa)
  data.pity = got.rarity === 'lendario' && !dup ? 0 : Math.min(PITY_SPINS, (data.pity || 0) + 1);
  return { ...got, pity: !!got.pity, dup, ingredients: ingr };
}

// RECOMPENSA DO CHEFE em moedas: cresce com a profundidade e a dificuldade (coin da dificuldade em dungeons.js)
// 70 (antes 45; dono, 2026-11-22: "está vindo pouco dinheiro nas fases" — com 1 fase por tentativa a renda caiu). PROPOSTA.
export const BOSS_BOUNTY = 70;
export function bossBounty(depth = 1, coinMult = 1) {
  return Math.round(BOSS_BOUNTY * (1 + 0.15 * Math.max(0, depth - 1)) * coinMult);
}

// INGREDIENTES do chefe (2026-12-06): poucos, mais nas dificuldades altas e mais fundo (coin da dificuldade em dungeons.js).
// Sem eles as melhorias ficariam presas à sorte do gacha. PROPOSTA: os números
export const BOSS_INGREDIENTS = 2; // v6.5.0: era 3
export function bossIngredients(depth = 1, coinMult = 1) {
  return Math.max(1, Math.round(BOSS_INGREDIENTS * (1 + 0.15 * Math.max(0, depth - 1)) * coinMult));
}

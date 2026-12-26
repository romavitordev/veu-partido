// OUTRO LADO — quem pode entrar (pedidos do dono, 2026-11-05): o modo começa só com alguns dos personagens mais fracos;
// os outros são COMPRADOS com as MOEDAS que saem dos baús espalhados pelo mapa (pve/pickups.js Chest). As moedas e os
// desbloqueios ficam no save do Outro Lado (não voltam com REINICIAR CAMPANHA; só com APAGAR DADOS).
// A ordem e o preço seguem a força no cânone (PROPOSTA): primeiro gente comum dos Cinco, depois os agentes, os
// Mascarados e os Portadores, e por último as Relíquias e as entidades do Outro Lado.
import { tl } from '../i18n/index.js';

export const UNLOCK_TIERS = [
  { price: 0, ids: ['chico', 'dara', 'guizo', 'lirio'] },
  { price: 60, ids: ['morato', 'xande', 'cristopher', 'balu'] },
  { price: 110, ids: ['verissimo', 'beatrice', 'carina', 'arthur', 'artemis', 'calisto'] }, // Artemis: comum (pedido do dono, 2026-11-12)
  { price: 170, ids: ['erin', 'aghata', 'rubens', 'mia', 'dante', 'nubi', 'fernando', 'tristan', 'ivete', 'eloy', 'cindy', 'caio', 'franco', 'ale', 'alvira', 'velisar', 'zefero', 'bran', 'mael', 'gwayne', 'zuri', 'eileen', 'maedb', 'fergus', 'marban', 'aed'] }, // Eloy e Cindy (PSIKOLERA, 2026-11-14)
  { price: 250, ids: ['joui', 'kaiser', 'kian', 'gal_sal', 'dalmo', 'aguiar', 'cristino', 'damir', 'boris', 'sabara', 'jaser', 'calisto_enigma', 'mosto', 'caito', 'damir_hexatombe', 'minerador', 'porteiro', 'doutor'] }, // Sabara (Vampiros, 2026-11-14)
  { price: 350, ids: ['jae', 'kemi', 'labirinto', 'juan', 'raziel', 'arnaldo', 'ferreiro', 'celestine', 'thiago', 'liz', 'liz_iniciacao', 'liz_desconjuracao', 'kenan_thomas', 'kenan_velho', 'mariana', 'miguel', 'giovanni', 'escarlata', 'nando', 'aaron', 'clarissa', 'clarissa_calamidade', 'alexia', 'samantha', 'cleo', 'tarrafa', 'thiago_iniciacao', 'arthur_osnf', 'joui_osnf', 'cesar_osnf'] },
  { price: 350, ids: ['bran_inquebravel', 'mael_heroi', 'gwayne_morto', 'zuri_guerreira', 'eileen_fantasia', 'maedb_assombracao', 'fergus_assombracao', 'marban_tuatha', 'aed_assombracao', 'jaser_desassombrado'] }, // a versão O Inquebrável (A Vigília, v5.49.0)
  { price: 350, ids: ['colosso', 'aguiar_mutilador', 'jae_x', 'fantasma', 'labirinto_elmo'] }, // os Mascarados já com a máscara (dono, 2026-12-24)
  { price: 350, ids: ['cascadia', 'cornelius', 'karise', 'marcellus', 'marius', 'remus'] }, // Ordo Calamitas (v5.32.0)
  { price: 500, ids: ['gaius', 'amalia', 'juan_odio', 'magistrada', 'faustus', 'nero', 'veritus', 'veritus_rancor'] },
  { price: 700, ids: ['o_diabo', 'diabo', 'deus_morte', 'anfitriao'] },
];
// A EQUIPE OUTRO LADO não entra no modo (pedido do dono, 2026-11-06): o Estrangeiro, o Amigo Imaginário, o Carniçal e
// quem mais tiver a equipe 'Outro Lado' são as criaturas do outro lado — não exploram as dungeons com os agentes.
export const PVE_BANNED_TEAM = 'Outro Lado';
// (dono, 2026-12-18: "Faltou alguns personagens que nao sao do outro lado": o Thiago, o Minerador, o Porteiro e o Doutor
// entram. Jogando com o Thiago, o companheiro dele não aparece em Santo Berço: Dungeon.thiagoPlays)
export function pveBanned(def) {
  return !!def && [def.origin, ...(def.teams || [])].includes(PVE_BANNED_TEAM);
}

// o PREÇO na loja (pedido do dono, 2026-11-12): pela RARIDADE (pve/economy.js) — comum, raro, épico e lendário. Os 4
// do primeiro degrau (preço 0) já vêm liberados; personagem novo fora da lista = lendário
const FREE = new Set(UNLOCK_TIERS[0].ids);
const RARITY_PRICE = { 60: 250, 110: 250, 170: 500, 250: 500, 350: 900, 500: 1600, 700: 1600 };

export function priceOf(id) {
  if (FREE.has(id)) return 0;
  const t = UNLOCK_TIERS.find((x) => x.ids.includes(id));
  return t ? RARITY_PRICE[t.price] || 900 : 1600;
}

export function isUnlocked(data, id) {
  return FREE.has(id) || (data.unlocked || []).includes(id);
}

// compra com moedas; false sem moedas suficientes (ou já liberado)
export function buyChar(data, id) {
  if (isUnlocked(data, id)) return false;
  const price = priceOf(id);
  if ((data.coins || 0) < price) return false;
  data.coins -= price;
  data.unlocked = [...(data.unlocked || []), id];
  return true;
}

// Map id → texto de como desbloquear, só dos bloqueados
export function lockedMap(data, roster) {
  const out = new Map();
  for (const c of roster) if (pveBanned(c)) out.set(c.id, tl('é da equipe Outro Lado: não entra neste modo'));
  for (const c of roster) if (!pveBanned(c) && !isUnlocked(data, c.id)) out.set(c.id, tl('custa {n} moedas (você tem {a}) · compre na LOJA ou tente a sorte no GACHA', { n: priceOf(c.id), a: data.coins || 0 }));
  return out;
}

// o que sai de um baú (rng: () => [0,1)): moedas, vida ou experiência. A VIDA ficou RARA em toda fonte (dono, 2026-12-18:
// "quase sempre dropa vida… tem que ser mais raro"): baú 28% → 12%, gaveta 14% → 5%, barril 18% → 6%. PROPOSTA.
export const CHEST_ODDS = { coins: 0.6, heal: 0.12, xp: 0.28 };

// os DROPS menores (pedido do dono, 2026-11-06: moedas, experiência e cura vêm das gavetas, dos barris e dos monstros —
// e mais vezes): a chance de cada coisa por fonte (o resto = nada). Os baús agora sobem as MELHORIAS (Dungeon.openChest).
// ingr: o INGREDIENTE RITUALÍSTICO (a moeda das melhorias, save.js INGREDIENT) — RARO de propósito (dono, 2026-12-06:
// "tem que ser possível achar esse novo dinheiro na partida, então ainda continuará sendo caras essas melhorias"). PROPOSTA.
// v6.5.0 (dono, 2026-12-07: "tá muito fácil de comprar tudo"): as chances caíram pela METADE (antes 0.06/0.04/0.03).
export const LOOT_ODDS = {
  drawer: { ingr: 0.03, coins: 0.4, xp: 0.22, heal: 0.05 },
  barrel: { ingr: 0.02, coins: 0.42, xp: 0.24, heal: 0.06 },
  monster: { ingr: 0.015, coins: 0.32, xp: 0.18 }, // a cura dos monstros continua em dungeons.js (drops.heal)
};
export function rollLoot(source, rng = Math.random, depth = 1, mult = 1) {
  const o = LOOT_ODDS[source];
  if (!o) return null;
  const d = 1 + 0.25 * Math.max(0, depth - 1);
  let r = rng() / Math.max(0.2, mult);
  // MOEDAS: sempre aparecem, mas POUCAS (pedido do dono, 2026-11-08: "1021 moedas em 3 fases"; antes 4–10 por drop)
  // dono, 2026-11-22: "está vindo pouco dinheiro nas fases" (agora é 1 fase por tentativa): 2–4 por drop (antes 1–3). PROPOSTA.
  if ((r -= o.coins || 0) < 0) return { kind: 'coins', amount: Math.max(1, Math.round((2 + rng() * 2) * d)) };
  if ((r -= o.xp || 0) < 0) return { kind: 'xp', amount: Math.round((10 + rng() * 10) * d) };
  if ((r -= o.heal || 0) < 0) return { kind: 'heal', amount: 0.15 };
  if ((r -= o.ingr || 0) < 0) return { kind: 'ingr', amount: 1 }; // sai da fatia do "nada": não tira moeda de ninguém
  return null;
}
// luck: o baú com mais sorte (a sala atrás do cadeado) — rende mais
export function rollChest(rng = Math.random, depth = 1, luck = 0) {
  const r = rng();
  const m = 1 + luck;
  if (r < CHEST_ODDS.coins) return { kind: 'coins', amount: Math.round((3 + rng() * 4) * (1 + 0.25 * Math.max(0, depth - 1)) * m) };
  if (r < CHEST_ODDS.coins + CHEST_ODDS.heal) return { kind: 'heal', amount: Math.min(0.6, 0.25 * (1 + luck * 0.6)) };
  return { kind: 'xp', amount: Math.round(30 * m) };
}

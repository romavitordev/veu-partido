// TORRE: VENCER PARA LIBERAR (ideia do dono, 2026-12-26: "você vai começar com alguns personagens liberados e para
// liberar mais personagens e ganhar outras recompensas você tem que derrotar eles em uma dificuldade especifica").
// O cadeado vale SÓ na Torre: luta livre, online e Outro Lado não olham para cá. Aqui ficam as regras e a gravação
// (sem DOM); as telas estão em ui/Screens.js e a ligação com a luta em main.js.
import { UNLOCK_TIERS } from '../pve/unlocks.js';
import { loadPve, savePve } from '../pve/save.js';
import { TOWERS, TOWER_DIFFICULTIES, loadTowerProgress, towerFloorCount } from './tower.js';

const tier = (price) => UNLOCK_TIERS.filter((t) => t.price === price).flatMap((t) => t.ids);

// quem já começa liberado: os 8 mais fracos da lista do Outro Lado
export const STARTERS = [...tier(0), ...tier(60)];

// a dificuldade em que cada um tem de ser derrotado, pela equipe: gente comum no Normal; agentes, vampiros e campeões no
// Difícil; Mascarados, Ordo Calamitas e o Arnaldo (Portador, mas da equipe da Ordem) no Muito Difícil; Relíquias e as criaturas do Outro Lado no Super Difícil
const COMMON = new Set([...tier(110), 'minerador', 'porteiro', 'doutor', 'eloy', 'cindy', 'caio', 'franco', 'ale']);
const BY_ORIGIN = { Mascarados: 'veryhard', 'Ordo Calamitas': 'veryhard', 'Relíquias': 'superhard', 'Outro Lado': 'superhard' };

export function needOf(def) {
  if (STARTERS.includes(def.id)) return null;
  if (def.id === 'arnaldo') return 'veryhard';
  return COMMON.has(def.id) ? 'normal' : BY_ORIGIN[def.origin] || 'hard';
}

// QUEM PODE APARECER em cada torre: a I é a gente comum (tudo que se libera no Normal, mais os 8 do começo); as outras vão
// por equipe, das mais fáceis de liberar às mais difíceis. Personagem novo entra sozinho pela equipe dele
const EQUIPES = {
  t2: ['Ordo Realitas', 'Os Cinco'],
  t3: ['Escriptas', 'Transtornados', 'Culto do Medo'],
  t4: ['Vampiros', 'Couraças', 'PSIKOLERA'],
  t5: ['A Vigília'],
  t6: ['Mascarados'],
  t7: ['Ordo Calamitas', 'Relíquias', 'Outro Lado', 'Santo Berço'],
};
export function poolOf(tower, roster) {
  const comum = (c) => !needOf(c) || needOf(c) === 'normal';
  if (tower.id === 't1') return roster.filter(comum);
  return EQUIPES[tower.id] ? roster.filter((c) => !comum(c) && EQUIPES[tower.id].includes(c.origin)) : roster;
}

const rank = (difficulty) => TOWER_DIFFICULTIES.indexOf(difficulty);

// vencer numa dificuldade MAIOR também vale
export const beatsNeed = (def, difficulty) => {
  const need = needOf(def);
  return !!need && rank(difficulty) >= rank(need);
};

// os títulos: um por vilão do topo, em qualquer dificuldade (guarda a maior); os nomes estão nos 13 idiomas (tower.title.<id>)
export const TITLES = ['anfitriao', 'fantasma', 'aguiar_mutilador', 'labirinto_elmo', 'erin_caos', 'diabo', 'deus_morte', 'colosso'];

// moedas do Outro Lado por torre zerada, para uma torre de 5 lutas (PROPOSTA; um chefe do Outro Lado paga 70)
const COINS = [20, 40, 70, 110, 160];
export const towerCoins = (tower, difficulty) => Math.round((COINS[Math.max(0, rank(difficulty))] * towerFloorCount(tower)) / 25) * 5;

// ---------------- gravação: { free: [ids], titles: { vilão: índice da dificuldade } }
const KEY = 'arena_torre_elenco';

export function loadRoster(roster, progress = loadTowerProgress()) {
  if (naMemoria) return naMemoria;
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { raw = null; }
  if (raw && Array.isArray(raw.free)) return { free: raw.free.filter((x) => typeof x === 'string'), titles: raw.titles && typeof raw.titles === 'object' ? raw.titles : {} };
  const data = fromProgress(roster, progress);
  saveRoster(data);
  return data;
}

// armazenamento cheio ou bloqueado: o que se ganhou vale até fechar o jogo, em vez de sumir na tela seguinte
let naMemoria = null;

function saveRoster(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); naMemoria = null; } catch { naMemoria = data; }
}

// quem já tinha zerado torres antes do cadeado: cada torre zerada libera um personagem por andar, dos mais difíceis que
// aquela dificuldade alcança (zerada no Fácil conta como Normal, para ninguém sair de mãos vazias)
export function fromProgress(roster, progress) {
  const data = { free: [], titles: {} };
  for (const tower of TOWERS) {
    const d = progress[tower.id];
    if (!Number.isInteger(d)) continue;
    if (tower.boss) data.titles[tower.boss] = d;
    const reach = TOWER_DIFFICULTIES[Math.max(1, Math.min(d, TOWER_DIFFICULTIES.length - 1))];
    roster.filter((c) => beatsNeed(c, reach) && !data.free.includes(c.id))
      .sort((a, b) => rank(needOf(b)) - rank(needOf(a)))
      .slice(0, towerFloorCount(tower))
      .forEach((c) => data.free.push(c.id));
  }
  return data;
}

export const isFree = (data, id) => STARTERS.includes(id) || data.free.includes(id);

// esta luta, nesta dificuldade, liberaria alguém? (o vilão do topo que não está no elenco só dá o título)
export const wouldFree = (data, roster, def, difficulty) => roster.some((c) => c.id === def.id) && !isFree(data, def.id) && beatsNeed(def, difficulty);

export const leftFor = (data, roster, difficulty) => roster.filter((c) => wouldFree(data, roster, c, difficulty)).length;

// venceu o andar: libera na hora (mesmo que perca a torre depois). Devolve true se alguém foi liberado
export function freeByWin(data, roster, def, difficulty) {
  if (!wouldFree(data, roster, def, difficulty)) return false;
  data.free.push(def.id);
  saveRoster(data);
  return true;
}

// zerou a torre: as moedas (no save do Outro Lado) e o título do vilão. title = id só quando é a 1ª vez
export function rewardClear(data, { tower, difficulty, boss }) {
  const coins = towerCoins(tower, difficulty);
  const pve = loadPve();
  pve.coins = (pve.coins || 0) + coins;
  savePve(pve);
  const had = Number.isInteger(data.titles[boss]);
  if (TITLES.includes(boss) && (!had || data.titles[boss] < rank(difficulty))) {
    data.titles[boss] = rank(difficulty);
    saveRoster(data);
  }
  return { coins, title: TITLES.includes(boss) && !had ? boss : null };
}

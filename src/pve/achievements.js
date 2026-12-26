// CONQUISTAS do Outro Lado (dono, 2026-12-13: "falta a página de conquistas"; antes: "aba de CONQUISTAS para o modo Outro
// Lado, com conquistas por passar cada fase … por dificuldade, até o Aniquilação, e outras que dá para fazer com o que já
// existe"; as TAREFAS das fases "contam como conquista"). Tudo é LIDO do save — nada de contador à parte que possa
// discordar dele:
//  - campaign.bestTimes[`fase:dificuldade`]  → venceu a fase naquela dificuldade;
//  - campaign.tasks[fase]                    → as tarefas cumpridas (pve/tasks.js);
//  - campaign.feats / campaign.winners        → os feitos gravados na vitória (flow.js: coop, equipe, sozinho…);
//  - bossKills, runs, discovered, tree, unlocked, coins.
// `secret` (dono, 2026-12-13: "algumas conquistas os objetivos devem ser secretos"): o NOME aparece (serve de pista), o
// OBJETIVO e o progresso só depois de feita. Secretas = as de descoberta ou que contariam a história antes da hora; as
// metas de progresso (fases, dificuldades, contagens, coop/equipe) ficam à vista. Os textos e os números são PROPOSTA.
import { tl } from '../i18n/index.js';
import { DUNGEONS, DUNGEON_ORDER, PVE_DIFFICULTIES } from './dungeons.js';

const DIFFS = Object.keys(PVE_DIFFICULTIES);
const phaseName = (id) => DUNGEONS[id].cardName || DUNGEONS[id].place;
const won = (c, id, d) => !!(c.bestTimes && (d ? c.bestTimes[`${id}:${d}`] : c.bestTimes[id] || (c.phases || []).includes(id)));
const task = (c, ph, t) => ((c.tasks || {})[ph] || []).includes(t);
const feat = (c, f) => (c.feats || []).includes(f);
const count = (n, max) => ({ cur: Math.min(n, max), max });

// ctx: { data, owned, total, ranks, found, foundTotal, rare, rareTotal, legend }
export function buildAchievements() {
  const list = [];
  // as FASES: vencer, no Difícil e no Aniquilação
  for (const id of DUNGEON_ORDER) {
    const n = phaseName(id);
    list.push({ id: `win:${id}`, group: 'fases', icon: '★', name: n, desc: tl('Vença {n} em qualquer dificuldade.', { n }), check: ({ data }) => won(data.campaign, id) });
    list.push({ id: `hard:${id}`, group: 'fases', icon: 'skull', name: tl('{n} — Difícil', { n }), desc: tl('Vença {n} no Difícil.', { n }), check: ({ data }) => won(data.campaign, id, 'hard') || won(data.campaign, id, 'superhard') || won(data.campaign, id, 'annihilation') });
    list.push({ id: `anni:${id}`, group: 'fases', icon: 'skull2', name: tl('{n} — Aniquilação', { n }), desc: tl('Vença {n} no Aniquilação.', { n }), tier: 'gold', check: ({ data }) => won(data.campaign, id, 'annihilation') });
  }
  list.push({ id: 'all_phases', group: 'fases', icon: '♛', name: 'Do outro lado do Véu', desc: 'Vença todas as fases.', tier: 'gold',
    check: ({ data }) => DUNGEON_ORDER.every((id) => won(data.campaign, id)), progress: ({ data }) => count(DUNGEON_ORDER.filter((id) => won(data.campaign, id)).length, DUNGEON_ORDER.length) });
  list.push({ id: 'all_anni', group: 'fases', icon: '♛', name: 'Aniquilação total', desc: 'Vença todas as fases no Aniquilação.', tier: 'gold',
    check: ({ data }) => DUNGEON_ORDER.every((id) => won(data.campaign, id, 'annihilation')), progress: ({ data }) => count(DUNGEON_ORDER.filter((id) => won(data.campaign, id, 'annihilation')).length, DUNGEON_ORDER.length) });

  // SANTO BERÇO: as tarefas do Ato 1 (pve/fazenda.js)
  list.push({ id: 'sb_jennifer', group: 'tarefas', icon: '♥', name: 'A Pequenina está viva', desc: 'O Segredo na Floresta: proteja a Jennifer até a névoa recuar.', check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_jennifer') });
  list.push({ id: 'sb_metade', group: 'tarefas', icon: '♥', name: 'Nem um arranhão', desc: 'O Segredo na Floresta: a Jennifer nunca cai abaixo da metade da vida.', check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_metade') });
  list.push({ id: 'sb_conselho', group: 'tarefas', icon: '✎', name: 'Ouvidos atentos', desc: 'O Segredo na Floresta: ouça o conselho da Fazendeira sobre as cobras.', secret: true, check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_conselho') });
  list.push({ id: 'sb_fazendeira', group: 'tarefas', icon: '✎', name: 'Para a Ferraria', desc: 'O Segredo na Floresta: fale com a Fazendeira depois da névoa grossa.', secret: true, check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_fazendeira') });
  list.push({ id: 'sb_manancial', group: 'tarefas', icon: '✦', name: 'O céu tem fundo', desc: 'O Segredo na Floresta: siga o Manancial até a árvore oca.', check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_manancial') });
  // o Ato 4, a Caverna Central (pve/caverna.js)
  list.push({ id: 'sb_cav_seis', group: 'tarefas', icon: '⚿', name: 'Nenhuma porta fechada', desc: 'O Segredo na Floresta: abra as seis celas da Caverna Central.', check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_cav_seis') });
  list.push({ id: 'sb_cav_fim', group: 'tarefas', icon: '☼', name: 'O último nome', desc: 'O Segredo na Floresta: leve o detonador e acabe com o Santo.', secret: true, tier: 'gold', check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_cav_fim') });

  // mais cinco (dono, 2026-12-24: "Mais conquistas"; PROPOSTA), do que a fase já grava
  list.push({ id: 'sb_vila_explorar', group: 'tarefas', icon: '✎', name: 'Quase um morador', desc: 'O Segredo na Floresta: fale com todos e olhe cada lugar de Santo Berço.', secret: true, check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_vila_explorar') });
  list.push({ id: 'sb_vila_torre', group: 'tarefas', icon: '⍾', name: 'O sino não tocou', desc: 'O Segredo na Floresta: ache as pistas da Torre e conte ao Ferreiro.', secret: true, check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_vila_torre') });
  list.push({ id: 'sb_vila_hotel', group: 'tarefas', icon: '☾', name: 'Um hóspede por quarto', desc: 'O Segredo na Floresta: arrume os quartos e passe a noite no Hotel.', secret: true, check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_vila_hotel') });
  list.push({ id: 'sb_vila_carente', group: 'tarefas', icon: '✋', name: 'Não era a mamãe', desc: 'O Segredo na Floresta: abra a porta no meio da noite e derrote o que está do outro lado.', secret: true, tier: 'gold', check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_vila_carente') });
  list.push({ id: 'sb_bunker_tudo', group: 'tarefas', icon: '▣', name: 'Arquivo morto', desc: 'O Segredo na Floresta: leia e escute tudo o que ficou no bunker.', check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_bunker_tudo') });
  list.push({ id: 'sb_lab_junto', group: 'tarefas', icon: '⚇', name: 'Mão no ombro', desc: 'O Segredo na Floresta: atravesse o Labirinto sem ninguém ficar para trás.', check: ({ data }) => task(data.campaign, 'santo_berco', 'sb_lab_junto') });

  // A FLORESTA DAS ARANHAS (v7.22.0; PROPOSTA)
  list.push({ id: 'flo_vivo', group: 'tarefas', icon: '✚', name: 'Ainda respirava', desc: 'A Floresta das Aranhas: tire quem está na bolsa da Aracnasita antes do tiro.', check: ({ data }) => task(data.campaign, 'floresta_aranhas', 'flo_vivo') });
  list.push({ id: 'flo_leve', group: 'tarefas', icon: '☽', name: 'Pé leve', desc: 'A Floresta das Aranhas: saia da mata sem se prender em nenhuma teia.', secret: true, check: ({ data }) => task(data.campaign, 'floresta_aranhas', 'flo_leve') });
  list.push({ id: 'flo_aracnofobia', group: 'tarefas', icon: '✺', name: 'Aracnofobia', desc: 'A Floresta das Aranhas: vença sem nenhuma aranha subir em você.', secret: true, tier: 'gold', check: ({ data }) => task(data.campaign, 'floresta_aranhas', 'flo_aracnofobia') });

  // O KERBEROS (dono, 2026-12-26: "Devia ser quase uma conquista secreta matar o kerberos"; o nome e o texto são PROPOSTA)
  list.push({ id: 'ser_kerberos', group: 'tarefas', icon: 'skull2', name: 'Focinheira para três', desc: 'Sertão do Quibungo: derrote o Kerberos.', secret: true, tier: 'gold', check: ({ data }) => task(data.campaign, 'sertao', 'ser_kerberos') });

  // TREB CIACH (v6.9.0; dono, 2026-12-13: "mais ideias de conquistas")
  list.push({ id: 'treb_all', group: 'tarefas', icon: '♨', name: 'Nenhuma vela apagada', desc: 'Treb Ciach: vença com todos os aldeões vivos ao deixar a vila.', tier: 'gold', check: ({ data }) => feat(data.campaign, 'treb_all') });
  list.push({ id: 'bell5', group: 'tarefas', icon: '⍾', name: 'Badaleiro', desc: 'Treb Ciach: crave o Sino Amaldiçoado 5 vezes numa só tentativa.', check: ({ data }) => feat(data.campaign, 'bell5') });

  // GERAL
  list.push({ id: 'first_run', group: 'geral', icon: '▼', name: 'A primeira descida', desc: 'Comece uma tentativa no Outro Lado.', check: ({ data }) => (data.campaign.runs || 0) > 0 || (data.campaign.deaths || 0) > 0 || (data.campaign.phases || []).length > 0 });
  for (const [n, nm] of [[1, 'Caçador'], [10, 'Exterminador'], [30, 'Pesadelo dos pesadelos'], [100, 'O que eles temem']]) {
    list.push({ id: `boss${n}`, group: 'geral', icon: '☗', name: nm, desc: n === 1 ? tl('Derrote um chefe.') : tl('Derrote {n} chefes.', { n }), tier: n >= 30 ? 'gold' : '', check: ({ data }) => (data.campaign.bossKills || 0) >= n, progress: ({ data }) => count(data.campaign.bossKills || 0, n) });
  }
  list.push({ id: 'coop', group: 'geral', icon: '⚇', name: 'Lado a lado', desc: 'Vença uma fase em dois na mesma tela.', check: ({ data }) => feat(data.campaign, 'coop') });
  list.push({ id: 'team', group: 'geral', icon: '◆◆◆', name: 'Assistência', desc: 'Vença uma fase EM EQUIPE (líder + 2).', check: ({ data }) => feat(data.campaign, 'team') });
  list.push({ id: 'solo_anni', group: 'geral', icon: '◆', name: 'Sozinho no escuro', desc: 'Vença uma fase sozinho no Aniquilação.', tier: 'gold', secret: true, check: ({ data }) => feat(data.campaign, 'solo_annihilation') });
  for (const n of [5, 15]) {
    list.push({ id: `winners${n}`, group: 'geral', icon: '☺', name: n === 5 ? 'Elenco variado' : 'Todo mundo desce', desc: tl('Vença fases com {n} personagens diferentes.', { n }), check: ({ data }) => (data.campaign.winners || []).length >= n, progress: ({ data }) => count((data.campaign.winners || []).length, n) });
  }
  list.push({ id: 'found5', group: 'geral', icon: '✦', name: 'Curioso', desc: 'Descubra 5 fusões ou achados.', check: (x) => x.found >= 5, progress: (x) => count(x.found, 5) });
  list.push({ id: 'found_all', group: 'geral', icon: '✦', name: 'Enciclopédia do Outro Lado', desc: 'Descubra todas as fusões e achados.', tier: 'gold', check: (x) => x.foundTotal > 0 && x.found >= x.foundTotal, progress: (x) => count(x.found, x.foundTotal) });
  list.push({ id: 'tree10', group: 'geral', icon: '⚗', name: 'Freguês da Aghata', desc: 'Compre 10 graus de melhoria.', check: (x) => x.ranks >= 10, progress: (x) => count(x.ranks, 10) });
  list.push({ id: 'tree40', group: 'geral', icon: '⚗', name: 'Sócio da loja', desc: 'Compre 40 graus de melhoria.', tier: 'gold', check: (x) => x.ranks >= 40, progress: (x) => count(x.ranks, 40) });
  list.push({ id: 'fever', group: 'geral', icon: '$', name: 'Dedos de ouro', desc: 'Pegue a Febre do Ouro.', secret: true, check: ({ data }) => feat(data.campaign, 'fever') });
  list.push({ id: 'chars_all', group: 'geral', icon: '☻', name: 'Coleção completa', desc: 'Libere todos os personagens na loja.', tier: 'gold', check: (x) => x.total > 0 && x.owned >= x.total, progress: (x) => count(x.owned, x.total) });
  list.push({ id: 'record', group: 'geral', icon: '⏱', name: 'Mais rápido que antes', desc: 'Vença uma fase de novo, na mesma dificuldade, em menos tempo que o seu recorde.', check: ({ data }) => feat(data.campaign, 'record') });
  list.push({ id: 'drawn', group: 'geral', icon: '⚄', name: 'Na sorte', desc: 'Vença uma fase com a fase E a dificuldade sorteadas no ALEATÓRIA.', secret: true, check: ({ data }) => feat(data.campaign, 'drawn') });
  list.push({ id: 'rare_all', group: 'geral', icon: '❦', name: 'Olho para o raro', desc: 'Descubra todos os achados Raros das fases.', check: (x) => x.rareTotal > 0 && x.rare >= x.rareTotal, progress: (x) => count(x.rare || 0, x.rareTotal || 0) });
  list.push({ id: 'legend', group: 'geral', icon: '♛', name: 'Coração em chamas', desc: 'Encontre um achado LENDÁRIO.', tier: 'gold', secret: true, check: (x) => (x.legend || 0) > 0 });
  list.push({ id: 'coins1000', group: 'geral', icon: '●', name: 'Cofre cheio', desc: 'Tenha 1000 moedas guardadas.', secret: true, check: ({ data }) => (data.coins || 0) >= 1000, progress: ({ data }) => count(data.coins || 0, 1000) });
  return list;
}

export const ACH_GROUPS = [
  { id: 'all', label: 'TODAS' },
  { id: 'fases', label: 'FASES' },
  { id: 'tarefas', label: 'TAREFAS' },
  { id: 'geral', label: 'GERAL' },
];

// a lista com o estado de cada uma: { ...a, done, progress }
export function evaluate(ctx) {
  return buildAchievements().map((a) => ({ ...a, name: tl(a.name), desc: tl(a.desc), done: !!a.check(ctx), progress: a.progress ? a.progress(ctx) : null }));
}

// os feitos de uma vitória (flow.js, fase vencida): ficam em campaign.feats/winners
// extra: { beatRecord, villagers, villagersTotal } (o que a tentativa mediu)
export function recordWin(campaign, attempt, extra = {}) {
  const f = new Set(campaign.feats || []);
  if (extra.beatRecord) f.add('record');
  if (attempt.drawn) f.add('drawn');
  if (attempt.dungeon === 'samhain' && extra.villagersTotal && extra.villagers >= extra.villagersTotal) f.add('treb_all');
  if (attempt.coop) f.add('coop');
  if (attempt.team && attempt.team.length) f.add('team');
  if (!attempt.coop && !(attempt.team && attempt.team.length) && attempt.difficulty === 'annihilation') f.add('solo_annihilation');
  campaign.feats = [...f];
  campaign.winners = [...new Set([...(campaign.winners || []), attempt.charId, ...(attempt.coop ? [attempt.coop.charId] : [])])];
}

// um feito avulso (ganhando ou perdendo)
export function recordFeat(campaign, id) {
  campaign.feats = [...new Set([...(campaign.feats || []), id])];
}

export { DIFFS };

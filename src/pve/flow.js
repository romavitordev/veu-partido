// OUTRO LADO — o fluxo de telas do modo (TODO §8 e §12): o hub (continuar / nova tentativa / melhorias permanentes /
// apagar dados), a escolha do personagem e da dificuldade, a árvore permanente, o carregamento da dungeon, o resultado
// (limpou → a próxima, mais funda; morreu → a tentativa acaba) e o "abandonar" da pausa.
// O main.js entrega as peças dele (telas, estado do jogo) e chama update(state) nos estados 'pve*'.
import { MenuScreen, LoadingScreen } from '../ui/Screens.js';
import { seededRandom } from '../net/NetSession.js';
import { ROSTER } from '../characters/index.js';
import espreitadorDef from '../characters/bosses/espreitador.js';
import degolificadaDef from '../characters/bosses/degolificada.js';
import estrangeiroDef from '../characters/bosses/estrangeiro.js';
import amigoBossDef from '../characters/bosses/amigo.js';
import { ARENAS, preloadPveArena, arenaCfg } from '../arena/index.js';
import { trimArenas } from '../arena/glbArena.js';
import { ensureModels, isModelLoaded, trimModels } from '../models/index.js';
import { modelsFor } from '../models/needs.js';
import { guestsOfTeam } from '../config/teamLinks.js';
import { gfxProfile } from '../config/settings.js';
import { t, tl, tHud, getLanguage } from '../i18n/index.js';
import { renderPortraits, renderGroupPortrait, renderNpcPortrait } from '../ui/portraits.js';
import { buildAssombracao } from '../models/assombracao.js';
import { Dungeon } from './Dungeon.js';
import { observedDefs } from './observados.js';
import { DUNGEONS, DUNGEON_ORDER, PVE_TIPS, PVE_DIFFICULTIES, isAllowed, diffLabel, phaseDepth, phaseUnlocked, phaseCleared, phaseRecord, diffUnlocked, clampDiff } from './dungeons.js';

// o personagem pode entrar em TODAS as dungeons (nenhum chefe contra ele mesmo)
const allowedEverywhere = (id) => !pveBanned(byId(id)) && DUNGEON_ORDER.every((d) => isAllowed(d, id));
import { PveTreeScreen } from './treeScreen.js';
import { PveFusionScreen } from './fusionScreen.js';
import { lockedMap, isUnlocked, buyChar, pveBanned } from './unlocks.js';
import { PveUnlockScreen } from './unlockScreen.js';
import { PveChoiceScreen } from './choiceScreen.js';
import { PveHubScreen } from './hubScreen.js';
import { PveAchievementsScreen } from './achievementsScreen.js';
import { evaluate as evalAchievements, recordWin, recordFeat } from './achievements.js';
import { fmtTime } from './pveHud.js';
import { spin, bossIngredients } from './economy.js';
import { TREE, FUSIONS, RELICS } from './upgrades.js';
import { AGHATA_LINES, pickLine, buyLine, falada } from './aghataShop.js';
import { emptyData, loadPve, savePve, clearPve, profileOf, buyRank, refundTree, newAttempt, rewardBoss, endAttemptByDeath, discover, exportPve, parseBackup, describePve } from './save.js';
import { ingrSvg, coinSvg } from '../ui/lootIcons.js';

const phaseTitle = (D) => D.cardName || D.place; // cardName: quando o lugar não é o nome da fase

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = (id) => ROSTER.find((c) => c.id === id);
const BOSS_DEFS = { espreitador: espreitadorDef, degolificada: degolificadaDef, estrangeiro: estrangeiroDef, amigo: amigoBossDef };

export function createPveFlow(ctx) {
  const { game, screens, audio, input, hud, renderer, portraits, setScreen, setOverlay, endMatch, toMainMenu, toSelect, notify } = ctx;
  let data = loadPve();
  const save = () => savePve(data);
  // EXPEDIÇÃO ONLINE (pedido do dono, 2026-11-06): os dados que cada computador mandou na sala ([anfitrião, convidado]:
  // personagens liberados e a árvore de cada um) e a tentativa da expedição — só na memória, o save local não muda
  let net = null;
  const online = () => !!(game.net && net);
  const attempt = () => (online() ? net.attempt : data.attempt);
  const snapshot = () => JSON.parse(JSON.stringify({ unlocked: data.unlocked || [], profiles: data.profiles || {}, tree: data.tree || {}, coins: data.coins || 0 }));

  const extraBox = (html) => `<div class="pve-box">${html}</div>`;

  function summary() {
    const c = data.campaign;
    const a = data.attempt;
    const lines = [];
    if (a) {
      const d = byId(a.charId);
      const d2 = a.coop ? byId(a.coop.charId) : null;
      lines.push(`<b>Tentativa atual:</b> ${esc(d ? d.name : a.charId)}${a.team && a.team.length ? ` + ${a.team.map((id) => esc(byId(id)?.name || id)).join(' e ')} (assistências)` : ''}${d2 ? ` · <b>P2:</b> ${esc(d2.name)}` : ''} · ${esc((DUNGEONS[a.dungeon] || {}).place || a.dungeon)} · nível ${a.level} · ${esc(diffLabel(a))}`);
    } else lines.push('Nenhuma tentativa em andamento.');
    lines.push(`Fases vencidas: ${DUNGEON_ORDER.filter((id) => phaseCleared(c, id)).length}/${DUNGEON_ORDER.length} · chefes derrotados: ${c.bossKills} · mortes: ${c.deaths}`);
    const free = ROSTER.length - lockedMap(data, ROSTER).size;
    lines.push(`Moedas: <b>${coinSvg()} ${data.coins || 0}</b> · ingredientes: <b>${ingrSvg()} ${data.ingredients || 0}</b> · personagens liberados: <b>${free}/${ROSTER.length}</b> (as moedas saem dos baús do mapa)`);
    if (data.loadedFrom === 'prev') lines.push('<b>⚠ O save do Outro Lado estava corrompido: o jogo voltou para a cópia automática (o save de antes da última gravação). O arquivo quebrado ficou guardado.</b>');
    else if (data.loadedFrom === 'broken') lines.push('<b>⚠ O save do Outro Lado estava corrompido (ou é de outra versão) e não havia cópia automática: o jogo começou do zero. O arquivo antigo ficou guardado à parte; se tiver um BACKUP, importe-o.</b>');
    return lines.join('<br>');
  }

  // as telas locais do modo usam o visual do menu do Outro Lado (cartões); a sala e as telas ONLINE seguem no MenuScreen
  // (toque em rede e dono do menu)
  function menu(state, title, options, { subtitle = '', extra = '', panel = '', cols = 0, coins = true, carousel = false, random = null } = {}) {
    endMatch();
    setOverlay(null, null);
    // o que chega escrito em pt-BR sai no idioma do jogo; o que já veio traduzido passa direto
    title = tl(title); subtitle = tl(subtitle); extra = tl(extra);
    options = options.map((o) => ({ ...o, label: typeof o.label === 'string' ? tl(o.label) : o.label, desc: tl(o.desc), tag: tl(o.tag) }));
    if (random) random = { ...random, label: tl(random.label) };
    if (online() || state === 'pveonline') setScreen(state, new MenuScreen(screens, { title, subtitle, options, audio, extra, clear: false }));
    else setScreen(state, new PveChoiceScreen(screens, { title, subtitle, options, audio, extra, panel, cols, carousel, random, coins: coins ? data.coins || 0 : null }));
  }

  // ------------------------------------------------ A ORDEM DAS TELAS (pedido do dono, 2026-11-14: "a opção Online ou
  // Local deveria vir depois"): Menu → OUTRO LADO (o hub: jogar, loja, melhorias, dados) → JOGAR → QUEM VAI JOGAR?
  // (sozinho, dois na tela dividida ou ONLINE) → sozinho/em equipe → personagem → fase → dificuldade. A antiga primeira
  // tela LOCAL/ONLINE saiu: o hub é a entrada (toEntry continua existindo para quem chamava)
  function toEntry() {
    toHub();
  }

  // ------------------------------------------------ quem vai jogar
  function toPlayers() {
    menu('pveplayers', 'QUEM VAI JOGAR?', [
      { id: 'solo', label: 'SÓ VOCÊ', icon: '①', desc: 'Neste computador, com a tela inteira.' },
      { id: 'multi', label: 'DOIS NESTE PC', icon: '②', desc: 'Tela dividida: cada um com a própria câmera. O P2 usa o 2º controle ou o lado direito do teclado.' },
      { id: 'online', label: 'ONLINE', icon: '⇄', desc: 'Crie uma sala ou entre na de um amigo. Cada um joga na própria tela, com o próprio personagem.' },
      { id: 'back', label: 'VOLTAR' },
    ], { subtitle: 'Neste computador, a tentativa, o nível e as melhorias são do grupo. Online, cada um usa o próprio progresso.', cols: 3 });
  }

  // ------------------------------------------------ HUB
  function toHub() {
    data = loadPve();
    game.mode = { kind: 'pve', cpu: true, team: false };
    endMatch();
    setOverlay(null, null);
    const a = data.attempt;
    const d = a ? byId(a.charId) : null;
    let warn = '';
    if (data.loadedFrom === 'prev') warn = '⚠ ' + tl('O save estava corrompido: o jogo voltou para a cópia automática. O arquivo quebrado ficou guardado.');
    else if (data.loadedFrom === 'broken') warn = '⚠ ' + tl('O save estava corrompido e não havia cópia: o jogo começou do zero. Se tiver um BACKUP, importe em DADOS.');
    else if (data.migratedCoins && !data.migrateSeen) { warn = tl('As melhorias agora valem para TODOS os personagens. Os seus pontos antigos viraram {n} moedas.', { n: `${coinSvg()} ${data.migratedCoins}` }); data.migrateSeen = true; save(); }
    // v6.1.0 (etiqueta NOVO): save antigo sem a lista de vistas — o que já foi descoberto conta como visto a partir daqui
    if (!Array.isArray(data.seenFound)) { data.seenFound = [...(data.discovered || [])]; save(); }
    const info = {
      coins: data.coins || 0,
      ingredients: data.ingredients || 0,
      campaign: data.campaign,
      owned: ROSTER.length - lockedMap(data, ROSTER).size,
      total: ROSTER.length,
      treeRanks: Object.values(data.tree || {}).reduce((x, y) => x + y, 0),
      found: [...FUSIONS, ...RELICS].filter((f) => (data.discovered || []).includes(f.id)).length, // fusões e achados das fases
      foundTotal: FUSIONS.length + RELICS.length,
      // as descobertas ainda não vistas na tela DESCOBERTAS (a etiqueta NOVO no botão; save antigo sem a lista: nenhuma)
      foundNew: data.seenFound ? (data.discovered || []).filter((id) => !data.seenFound.includes(id)).length : 0,
      warn,
      ...(() => {
        // CONQUISTAS: quantas feitas e quantas novas desde a última visita (a etiqueta NOVA no botão)
        const L = evalAchievements(achCtx());
        const done = L.filter((x) => x.done);
        return { achDone: done.length, achTotal: L.length, achNew: Array.isArray(data.seenAch) ? done.filter((x) => !data.seenAch.includes(x.id)).length : 0 };
      })(),
      attempt: a ? {
        name: d ? d.name : a.charId,
        portrait: portraits[a.charId] || '',
        team: a.team && a.team.length ? a.team.map((id) => byId(id)?.name || id).join(' + ') : '',
        p2: a.coop ? byId(a.coop.charId)?.name || a.coop.charId : '',
        depth: a.depth, level: a.level, diff: diffLabel(a),
      } : null,
    };
    setScreen('pvehub', new PveHubScreen(screens, { audio, info }));
  }

  // DADOS: o que mexe no save fica aqui dentro, longe do caminho (pedido do dono, 2026-11-12)
  // DADOS: agora é a mini aba DADOS dentro das CONQUISTAS (dono, 2026-12-13: "troque dados por Conquistas e dentro dessa
  // aba terá a mini aba 'dados'"); quem voltava para os Dados (backup, confirmações) volta para ela
  function toData() { toAchievements('dados'); }

  function confirmBox(state, title, text, yes) {
    const danger = state === 'pvewipe' || state === 'pveconfirm' || state === 'pverestart';
    menu(state, title, [{ id: 'no', label: 'NÃO, VOLTAR' }, { id: 'yes', label: yes, icon: danger ? '!' : '✓', tone: danger ? 'danger' : 'gold', wide: true }], { extra: text });
  }

  // ------------------------------------------------ sozinho ou em equipe (o time entra só como ASSISTÊNCIA)
  // (dono, 2026-12-23) COM DOIS JOGADORES não há equipe: cada um entra só com o próprio personagem
  function toFormat() {
    if (online()) {
      menu('pveformat', 'EXPEDIÇÃO ONLINE', [
        { id: 'solo', label: 'ESCOLHER PERSONAGEM', icon: '◆', desc: 'Cada um escolhe o próprio personagem e joga com a própria câmera.' },
        { id: 'back', label: 'VOLTAR' },
      ]);
      return;
    }
    if (game.pveCoop) { pickCharacter('new'); return; }
    menu('pveformat', 'COMO VAI ENTRAR?', [
      { id: 'solo', label: 'SOZINHO', icon: '◆', desc: 'Um personagem só. Sem assistência: tudo depende de você.' },
      { id: 'team', label: 'EM EQUIPE', icon: '◆◆◆', desc: 'Um líder que luta e 2 assistências chamadas no botão (não dá para trocar). O Espreitador copia o time inteiro.', tag: 'LÍDER + 2' },
      { id: 'back', label: 'VOLTAR' },
    ], { subtitle: 'Escolha antes de ver os personagens.' });
  }

  // ------------------------------------------------ escolha do personagem (só o P1) → dificuldade
  function pickCharacter(purpose, team = false) {
    game.pvePurpose = purpose; // 'new' | 'tree'
    const coop = purpose === 'new' && !!game.pveCoop;
    game.mode = { kind: 'pve', cpu: !coop, team, coop, net: online() };
    game.lastSelect = null;
    toSelect();
  }

  // o main.js chama quando a seleção devolve um lutador no modo pve
  function onSelect(pick) {
    const def = pick.p1;
    const team = pick.teams ? pick.teams[0].slice(1).map((d) => d.id) : [];
    // coop: o P2 e as assistências dele
    const coop = game.pveCoop && pick.p2 ? { charId: pick.p2.id, team: [] } : null;
    const ids = [def.id, ...team, ...(coop ? [coop.charId, ...coop.team] : [])];
    // online: o lado do P1 confere os dados do anfitrião, o do P2 os do convidado
    const ok = online()
      ? [def.id, ...team].every((id) => allowedEverywhere(id) && isUnlocked(net.data[0], id)) && (!coop || [coop.charId, ...coop.team].every((id) => allowedEverywhere(id) && isUnlocked(net.data[1], id)))
      : ids.every((id) => allowedEverywhere(id) && isUnlocked(data, id));
    if (!ok) { audio.play('denied'); return; }
    game.pveChar = def.id;
    game.pveTeam = team;
    game.pveCoopPick = coop;
    toPhase();
  }

  // ------------------------------------------------ A FASE (dono, 2026-11-14: fases separadas, como no Vampire Survivors)
  // PRIMEIRO a fase, DEPOIS a dificuldade (dono, 2026-11-14: "pra saber em quais dificuldades você já ganhou essa
  // fase"): o cartão da fase mostra em quais dificuldades ela já foi vencida; a seguinte abre quando a anterior é vencida
  const DIFF_IDS = () => Object.keys(PVE_DIFFICULTIES);
  const wonIn = (camp, id) => DIFF_IDS().filter((d) => phaseRecord(camp, id, d));
  // a IMAGEM de cada fase (pedido do dono, 2026-11-14: "como no escolher mapa"; 2026-12-23: refeitas): o cenário da própria
  // fase com o chefe ou as criaturas dela, prontas em public/previas (src/dev/phaseArt.js)
  const phaseThumb = (id) => `${import.meta.env.BASE_URL || '/'}previas/fase_${id}.webp`;

  function toPhase() {
    const camp = online() ? { bestTimes: {}, phases: DUNGEON_ORDER } : data.campaign;
    const opts = DUNGEON_ORDER.map((id, i) => {
      const D = DUNGEONS[id];
      const open = online() || phaseUnlocked(camp, id);
      const won = wonIn(camp, id);
      const recAll = phaseRecord(camp, id);
      const done = phaseCleared(camp, id);
      // FASE VELADA (dono, 2026-11-21: "Deixar as proximas fases não liberadas ainda como mistério, nome e imagem [...]
      // Esse mistério não precisa ser literalmente '?'"): trancada, não mostra o nome, o chefe nem o cenário — só a
      // névoa do Véu. Vencendo a anterior (ou um requisito secreto: phaseUnlocked) o nome e a imagem aparecem.
      if (!open) {
        return {
          id: `phase:${id}`,
          label: `${i + 1}. ${tl('ALÉM DO VÉU')}`,
          icon: '🔒',
          desc: 'O Véu ainda cobre este lugar. Vença a fase anterior para descobrir o que existe do outro lado.',
          tag: 'VELADA',
          tone: 'veiled',
          disabled: true,
          pic: { key: `veil:${id}`, src: '' }, // a chave não é a da fase: a prévia gerada depois não cai aqui
        };
      }
      let desc = '';
      {
        desc = D.waves ? `${D.aboutShort}` : tl('Chefe: {x}', { x: D.bossName });
        if (won.length) desc += ` · ${tl('vencida no {x}', { x: won.map((d) => PVE_DIFFICULTIES[d].label).join(', ') })}`;
        else if (!done) desc += ` · ${tl('ainda não vencida')}`;
        if (recAll) desc += ` · ${tl('recorde {t}', { t: fmtTime(recAll) })}`;
      }
      return {
        id: `phase:${id}`,
        label: `${i + 1}. ${phaseTitle(D).toUpperCase()}`, // cardName: quando o lugar não é o nome da fase (o Sertão)
        icon: done ? '★' : '▶',
        desc,
        tag: done ? `★ ${won.length || 1}/${DIFF_IDS().length}` : D.waves ? 'ONDAS' : 'NOVA',
        tone: !done ? 'gold' : '',
        pic: { key: id, src: phaseThumb(id) },
      };
    });
    // FASE ALEATÓRIA (TODO "Seleção de fases"; dono, 2026-12-13): sorteia entre as liberadas, como o "Aleatório" da
    // escolha de personagens; o último cartão do carrossel
    // (um BOTÃO, não um cartão — dono, 2026-12-13: Y/△/I)
    const openPh = DUNGEON_ORDER.filter((id) => online() || phaseUnlocked(camp, id));
    menu('pvephase', 'ESCOLHA A FASE', opts.concat([{ id: 'back', label: 'VOLTAR' }]), {
      random: openPh.length > 1 ? { id: 'phase:random', label: 'FASE ALEATÓRIA' } : null,
      cols: 3,
      carousel: true,
      subtitle: 'Cada fase é uma tentativa inteira: começa no nível 1, passa por várias salas e termina no chefe. As fases de ONDAS são um mapa aberto: sobreviva às ondas até o chefe. Depois você escolhe a dificuldade; a estrela marca em quantas já venceu.',
    });
    const last = game.pvePhase ? opts.findIndex((o) => o.id === `phase:${game.pvePhase}` && !o.disabled) : -1;
    const first = opts.findIndex((o) => !o.disabled && o.tone === 'gold');
    game.screen.index = last >= 0 ? last : first >= 0 ? first : Math.max(0, opts.filter((o) => !o.disabled).length - 1);
    // FASE RECÉM-LIBERADA (dono, 2026-12-13: "quando você libera a próxima fase o carrossel gira indicando ela"): a que
    // abriu e ainda não foi mostrada; o carrossel começa na anterior e gira até ela. `campaign.phasesSeen` guarda as já
    // mostradas (um save antigo começa com as abertas de agora, sem girar)
    if (!online()) {
      const openIds = DUNGEON_ORDER.filter((id) => phaseUnlocked(camp, id));
      if (!Array.isArray(camp.phasesSeen)) camp.phasesSeen = openIds.slice();
      const fresh = openIds.find((id) => !camp.phasesSeen.includes(id));
      if (fresh && game.screen.spinTo) {
        const at = opts.findIndex((o) => o.id === `phase:${fresh}`);
        game.screen.index = Math.max(0, at - 1);
        game.screen.spinTo(at);
        camp.phasesSeen = openIds.slice();
      }
      save();
    }
    game.screen.render();
  }

  function toDifficulty(phaseId = game.pvePhase, { drawn = false } = {}) {
    game.pvePhase = phaseId;
    const D = DUNGEONS[phaseId];
    const camp = online() ? { bestTimes: {} } : data.campaign;
    const DIFF_DESC = {
      easy: 'Para conhecer o modo. Inimigos mais fracos e mais cura.',
      normal: 'O equilíbrio pensado para o modo.',
      hard: 'Inimigos mais fortes, menos cura, chefe pune mais.',
      superhard: 'O chefe entra em fúria cedo e castiga quem só aperta botão.',
      annihilation: 'O limite. Para quem já tem a loja da Aghata quase toda.',
    };
    const fmt = (n) => String(n).replace('.', ',');
    const order = DIFF_IDS();
    const opts = Object.entries(PVE_DIFFICULTIES).map(([id, d]) => {
      const rec = phaseRecord(camp, phaseId, id);
      // trancada até vencer ESTA fase na dificuldade de baixo (dungeons.js diffUnlocked); online fica tudo aberto
      const open = online() || diffUnlocked(camp, phaseId, id);
      const below = PVE_DIFFICULTIES[order[order.indexOf(id) - 1]];
      return {
        id: `diff:${id}`,
        label: d.label.toUpperCase(),
        icon: !open ? '🔒' : rec ? '★' : '☠'.repeat(order.indexOf(id) + 1),
        desc: open ? `${rec ? `${tl('VENCIDA')} · ${tl('recorde {t}', { t: fmtTime(rec) })} · ` : ''}${tl(DIFF_DESC[id] || '')}` : tl('Vença esta fase no {x} para abrir.', { x: below ? below.label : '…' }),
        tagHtml: open ? `${rec ? '★ ' : ''}${coinSvg()} ×${esc(fmt(d.coin))} · XP ×${esc(fmt(d.xp || 1))}` : '', // moedas e experiência da dificuldade
        tag: open ? '' : 'TRANCADA',
        tone: !open ? '' : d.rage ? 'danger' : rec ? '' : id === 'normal' ? 'gold' : '',
        disabled: !open,
      };
    });
    // DIFICULDADE ALEATÓRIA: sorteia entre as abertas nesta fase
    const openD = opts.filter((o) => !o.disabled).length;
    menu('pvediff', 'DIFICULDADE', opts.concat([{ id: 'back', label: 'VOLTAR' }]), {
      random: openD > 1 ? { id: 'diff:random', label: 'DIFICULDADE ALEATÓRIA' } : null,
      cols: 1,
      subtitle: (drawn ? `<b>${tl('FASE SORTEADA:')}</b> ` : '') + `<b>${D ? esc(phaseTitle(D)) : ''}</b> · ` + (D && D.waves ? `${esc(D.about)} ${tl('Quanto mais difícil, mais ondas.')} ` : '') + tl('Muda a força dos inimigos e do chefe, a chance de cura e as MOEDAS que você ganha. Fácil e Normal sempre abertos; cada uma acima abre ao vencer esta fase na de baixo. ★ = já venceu esta fase nessa dificuldade (com o recorde).'),
    });
    // começa na última usada; senão, na mais fácil que ainda não venceu (senão, no Normal)
    const ok = (i) => i >= 0 && !opts[i].disabled;
    const prev = game.pveDiff ? order.indexOf(game.pveDiff) : -1;
    const todo = order.findIndex((id, i) => ok(i) && !phaseRecord(camp, phaseId, id));
    game.screen.index = ok(prev) ? prev : todo >= 0 ? todo : 1;
    game.screen.render();
  }

  function beginPhase(id, { drawn = false } = {}) {
    // a dificuldade trancada nesta fase (o "PRÓXIMA FASE" com a mesma dificuldade) cai para a mais alta aberta
    const difficulty = online() ? game.pveDiff || 'normal' : clampDiff(data.campaign, id, game.pveDiff || 'normal');
    game.pveDiff = difficulty;
    if (online()) {
      net.attempt = newAttempt({ charId: game.pveChar, team: game.pveTeam || [], coop: game.pveCoopPick, difficulty, dungeon: id });
      net.attempt.depth = phaseDepth(id);
      net.attempt.startedAt = game.net.seed + net.runs;
      net.runs++;
      startDungeon();
      return;
    }
    data.attempt = newAttempt({ charId: game.pveChar, team: game.pveTeam || [], coop: game.pveCoop ? game.pveCoopPick : null, difficulty, dungeon: id });
    data.attempt.depth = phaseDepth(id);
    if (drawn) data.attempt.drawn = true; // fase e dificuldade sorteadas (conquista "Na sorte")
    data.campaign.runs++;
    save();
    startDungeon();
  }

  // ------------------------------------------------ melhorias permanentes (GLOBAIS: valem para todos, só moedas)
  function toTree(index = 0) {
    endMatch();
    setOverlay(null, null);
    setScreen('pvetree', new PveTreeScreen(screens, { audio, index, data, portrait: portraits.aghata || '' }));
  }

  // ------------------------------------------------ DESCOBERTAS: a coleção das fusões (como no Vampire Survivors)
  // o que as conquistas leem (pve/achievements.js)
  function achCtx() {
    const all = [...FUSIONS, ...RELICS];
    return {
      data,
      owned: ROSTER.length - lockedMap(data, ROSTER).size,
      total: ROSTER.length,
      ranks: Object.values(data.tree || {}).reduce((x, y) => x + y, 0),
      found: all.filter((f) => (data.discovered || []).includes(f.id)).length,
      foundTotal: all.length,
      // as RARIDADES (v6.9.0): os achados raros (e acima) e o lendário
      rare: RELICS.filter((r) => ['rara', 'epica', 'lendaria'].includes(r.rarity) && (data.discovered || []).includes(r.id)).length,
      rareTotal: RELICS.filter((r) => ['rara', 'epica', 'lendaria'].includes(r.rarity)).length,
      legend: all.filter((f) => f.rarity === 'lendaria' && (data.discovered || []).includes(f.id)).length,
    };
  }

  function seedAchievementToastTracking(dungeon) {
    if (!dungeon || online()) return;
    dungeon.achievementBaseline = new Set(evalAchievements(achCtx()).filter((a) => a.done).map((a) => a.id));
    dungeon.achievementNotified = new Set();
  }

  function notifyNewAchievements(dungeon) {
    if (!dungeon || online() || !dungeon.achievementBaseline) return;
    const alreadySeen = new Set(data.seenAch || []);
    for (const achievement of evalAchievements(achCtx())) {
      if (!achievement.done || dungeon.achievementBaseline.has(achievement.id)
        || alreadySeen.has(achievement.id) || dungeon.achievementNotified.has(achievement.id)) continue;
      dungeon.achievementNotified.add(achievement.id);
      hud.achievement && hud.achievement(`${tl('CONQUISTA')} · ${achievement.name.toUpperCase()}`);
    }
  }

  // CONQUISTAS (dono, 2026-12-13: "falta a página de conquistas")
  function toAchievements(tab = null) {
    endMatch();
    setOverlay(null, null);
    // um save antigo sem a lista de vistas: o que já estava feito não aparece como NOVA (como as Descobertas)
    const list = evalAchievements(achCtx());
    if (!Array.isArray(data.seenAch)) data.seenAch = list.filter((x) => x.done).map((x) => x.id);
    const c0 = data.campaign;
    const dados = {
      canRestart: !!(data.attempt || c0.runs),
      stats: [
        ['Fases vencidas', `${DUNGEON_ORDER.filter((id) => phaseCleared(c0, id)).length}/${DUNGEON_ORDER.length}`],
        ['Profundidade máxima', c0.bestDepth || 0],
        ['Chefes derrotados', c0.bossKills || 0],
        ['Mortes', c0.deaths || 0],
        ['Tentativas', c0.runs || 0],
        ['Moedas', data.coins || 0],
      ],
    };
    setScreen('pveach', new PveAchievementsScreen(screens, { audio, list, seen: data.seenAch, onSeen: (ids) => { data.seenAch = ids; save(); }, dados, tab }));
  }

  function toFound() {
    endMatch();
    setOverlay(null, null);
    setScreen('pvefound', new PveFusionScreen(screens, { audio, discovered: data.discovered || [], seen: data.seenFound || null, onSeen: (ids) => { data.seenFound = ids; save(); }, phaseOpen: (id) => online() || phaseUnlocked(data.campaign, id) }));
  }

  // ------------------------------------------------ a loja de personagens (moedas dos baús)
  function toUnlock() {
    endMatch();
    setOverlay(null, null);
    setScreen('pveunlock', new PveUnlockScreen(screens, { audio, data, roster: ROSTER, portraits }));
  }

  // ------------------------------------------------ a dungeon
  async function startDungeon() {
    const net0 = online();
    const a = attempt();
    if (!a) { if (net0) toFormat(); else toHub(); return; }
    const def = byId(a.charId);
    if (!def) { if (!net0) { data.attempt = null; save(); } toHub(); return; }
    const D = DUNGEONS[a.dungeon] || DUNGEONS.espreitador;
    a.dungeon = D.id;
    if (!net0) { data.campaign.lastDungeon = D.id; save(); }
    const coopDef = a.coop ? byId(a.coop.charId) : null;
    endMatch();
    setOverlay(null, null);
    const loading = new LoadingScreen(screens, {
      p1: def,
      p2: { id: D.boss, name: D.bossName || 'O ESPREITADOR', color: D.color },
      pvePlayers: coopDef ? [{ def, slot: 'P1' }, { def: coopDef, slot: 'P2' }] : null,
      arena: { name: D.name.includes(D.place.split(' ').pop()) ? D.name : `${D.name} — ${D.place}` },
      cpu: true, mode: 'pve', portraits,
      tips: [...(D.tips || []), ...PVE_TIPS].map((x) => tHud(x)),
    });
    loading.el.classList.add('pve-loading');
    setScreen('loading', loading);
    loading.progress(0.1);
    // quem joga (com as formas e as invocações), a equipe das assistências, de quem saem os Devorados e as cópias, o chefe, e em
    // Samhain quem traz a caixa de suprimentos (pve/itensSamhain.js)
    const chosen = [def, coopDef, ...(coopDef ? [] : (a.team || []).map(byId))].filter(Boolean);
    const observed = D.boss === 'espreitador' ? observedDefs(chosen, ROSTER, { ok: (d) => allowedEverywhere(d.id), rand: net0 ? seededRandom((game.net.seed ^ (net.runs * 7717) ^ 0x5eed) >>> 0) : Math.random }) : [];
    const cast = [def, coopDef, ...observed, ...(a.team || []).map(byId), ...((a.coop && a.coop.team) || []).map(byId), BOSS_DEFS[D.boss]];
    // e os convidados do Especial em Equipe de cada um que joga
    for (const [p, ids] of [[def, a.team], [coopDef, a.coop && a.coop.team]]) if (p) cast.push(...guestsOfTeam([p, ...(ids || []).map(byId)], ROSTER));
    const need = [...modelsFor(cast), D.boss, ...(D.models || []), ...(D.waves && D.waves.foes === 'samhain' ? ['gwayne', 'eileen'] : [])].filter(Boolean);
    if (gfxProfile().lite) { trimModels(need); trimArenas((arenaCfg(D.arena) || {}).glb); }
    try {
      await Promise.all([preloadPveArena(D.arena), ensureModels(need, (k) => loading.progress(0.1 + k * 0.4))]);
    } catch (e) {
      // sem rede: a fase não abre pela metade (a tentativa fica guardada para CONTINUAR)
      console.error('Outro Lado: download', e);
      if (game.state === 'loading' && game.screen === loading) { notify(t('load.net_error')); if (net0) toFormat(); else toHub(); }
      return;
    }
    loading.progress(0.5);
    if (!portraits[D.boss]) {
      try {
        const bossDef = BOSS_DEFS[D.boss];
        if (bossDef) {
          const portraitDef = isModelLoaded(bossDef.model) ? bossDef : { ...bossDef, model: 'carnical' };
          Object.assign(portraits, renderPortraits([portraitDef], renderer, { turn: 0.35 }));
        }
      } catch (e) {
        console.warn('Outro Lado: retrato do chefe', e);
      }
    }
    // O Quibungo não é lutador do elenco: renderiza o GLB da fera no mesmo padrão visual dos retratos do carregamento.
    if (D.waves && D.waves.foes === 'sertao' && !portraits.quibungo) {
      try { portraits.quibungo = await renderNpcPortrait('quibungo', renderer); }
      catch (e) { console.warn('Outro Lado: retrato do Quibungo', e); }
    }
    // SANTO BERÇO, Ato 1: o retrato da Fazendeira para a caixa de fala (pve/scenes.js SPEAKERS)
    if ((D.models || []).includes('fazendeira') && !portraits.fazendeira && isModelLoaded('fazendeira')) {
      try { Object.assign(portraits, renderPortraits([{ id: 'fazendeira', name: 'A Fazendeira', model: 'fazendeira', color: '#c8b070' }], renderer, { turn: 0.35 })); }
      catch (e) { console.warn('Outro Lado: retrato da Fazendeira', e); }
    }
    // ... e o do MINERADOR (a caixa das conversas das Minas e as falas dele pelo caminho)
    if ((D.models || []).includes('minerador') && !portraits.minerador && isModelLoaded('minerador')) {
      try { Object.assign(portraits, renderPortraits([{ id: 'minerador', name: 'O Minerador', model: 'minerador', color: '#e0a060' }], renderer, { turn: 0.35 })); }
      catch (e) { console.warn('Outro Lado: retrato do Minerador', e); }
    }
    if ((D.models || []).includes('porteiro') && !portraits.porteiro && isModelLoaded('porteiro')) {
      try { Object.assign(portraits, renderPortraits([{ id: 'porteiro', name: 'O Porteiro', model: 'porteiro', color: '#9ad8b0' }], renderer, { turn: 0.35 })); }
      catch (e) { console.warn('Outro Lado: retrato do Porteiro', e); }
    }
    if ((D.models || []).includes('doutor') && !portraits.doutor && isModelLoaded('doutor')) {
      try { Object.assign(portraits, renderPortraits([{ id: 'doutor', name: 'O Doutor', model: 'doutor', color: '#9ad8b0' }], renderer, { turn: 0.35 })); }
      catch (e) { console.warn('Outro Lado: retrato do Doutor', e); }
    }
    // o TAVERNEIRO: o rosto da tela da Taverna (pveHud.openTavern)
    if ((D.models || []).includes('ferreiro') && !portraits.ferreiro && isModelLoaded('ferreiro')) {
      try { Object.assign(portraits, renderPortraits([{ id: 'ferreiro', name: 'O Ferreiro', model: 'ferreiro', color: '#ff9a4a' }], renderer, { turn: 0.35 })); }
      catch (e) { console.warn('retrato do Ferreiro', e); }
    }
    if ((D.models || []).includes('taverneiro') && !portraits.taverneiro && isModelLoaded('taverneiro')) {
      try { Object.assign(portraits, renderPortraits([{ id: 'taverneiro', name: 'O Taverneiro', model: 'taverneiro', color: '#e0a060' }], renderer, { turn: 0.35 })); }
      catch (e) { console.warn('Outro Lado: retrato do Taverneiro', e); }
    }
    // a CAVERNA CENTRAL (o Kenan e os presos das celas) e o HOTEL
    for (const [id, name, color] of [['kenan', 'Kenan', '#a8b070'], ['manancial', 'Manancial', '#b8bcc4'], ['hoteleiro', 'O Hoteleiro', '#ffc890'], ['carente', 'O Carente', '#ff4a3a']]) {
      if (!(D.models || []).includes(id) || portraits[id] || !isModelLoaded(id)) continue;
      try { Object.assign(portraits, renderPortraits([{ id, name, model: id, color, portrait: { zoom: 0.6 } }], renderer, { turn: 0.35 })); }
      catch (e) { console.warn('Outro Lado: retrato', id, e); }
    }
    if ((D.models || []).includes('thiago') && !portraits.thiago && isModelLoaded('thiago')) {
      try { Object.assign(portraits, renderPortraits([{ id: 'thiago', name: 'Thiago', model: 'thiago', color: '#e0b84a' }], renderer, { turn: 0.35 })); }
      catch (e) { console.warn('Outro Lado: retrato do Thiago', e); }
    }
    if ((D.models || []).includes('thiago_luzidio') && !portraits.thiago_luzidio && isModelLoaded('thiago_luzidio')) {
      try { Object.assign(portraits, renderPortraits([{ id: 'thiago_luzidio', name: 'Thiago', model: 'thiago_luzidio', color: '#e0b84a' }], renderer, { turn: 0.35 })); }
      catch (e) { console.warn('Outro Lado: retrato do Thiago Luzidio', e); }
    }
    // fase sem chefe único (o Samhain): três Assombrações juntas, cada uma com uma máscara
    if (!D.boss && D.waves && D.waves.foes === 'samhain' && !portraits._samhain) {
      try {
        const gang = [['Manto', 'Corvo'], ['Palha', 'Raizes'], ['Manto', 'Bode']].map(([outfit, mask]) => buildAssombracao({ outfit, mask }));
        portraits._samhain = renderGroupPortrait(gang.map((g) => g.root), renderer);
        // (os clones dividem a geometria do .glb das Assombrações: nada a liberar aqui; o retrato fica em cache)
      } catch (e) {
        console.warn('Outro Lado: retrato das Assombrações', e);
      }
    }
    // SANTO BERÇO (sem chefe-lutador): as quatro CRIATURAS DO LODO juntas, o mesmo retrato da página Sobre (dono, 2026-12-13:
    // "ainda falta o retrato das criaturas de lodo" — o VS mostrava o cartão vazio)
    if (D.waves && D.waves.foes === 'fazenda' && !portraits._lodo) {
      try {
        const [B, { ensureNpcModels }] = await Promise.all([import('../models/beasts.js'), import('../models/npcRig.js')]);
        await ensureNpcModels(['vulto', 'cobra_lodo', 'nidere', 'cavalo_lodo']);
        const lodo = [['cavalo', [0.35, -2.0], -0.8], ['nidere', [0.45, 0.35], -0.55], ['vulto', [0.95, -0.75], -0.45], ['cobra', [-0.6, 0.7], 0.7]].map(([k, [x, z], ry]) => {
          const m = k === 'vulto' ? B.buildExistido('vulto') : k === 'cobra' ? B.buildInkSnake('cobra_lodo') : B.buildInkBeast(k);
          m.root.position.set(x, 0, z);
          m.root.rotation.y = ry;
          return m.root;
        });
        portraits._lodo = renderGroupPortrait(lodo, renderer, { top: 3.0, bottom: -0.4, layout: false, camX: 0.3 });
      } catch (e) {
        console.warn('Outro Lado: retrato das Criaturas do Lodo', e);
      }
    }
    // A FLORESTA (a Aracnasita não é lutadora): ela inteira, encarando quem entra (o dono, 2026-12-26: "faltou o retrato do boss aracnasita")
    if (D.waves && D.waves.foes === 'floresta' && !portraits.aracnasita) {
      try { portraits.aracnasita = await renderNpcPortrait('aracnasita', renderer, { turn: 0.2, zoom: 0.4, ergue: 0.3, mira: [0, 0.05] }); }
      catch (e) { console.warn('Outro Lado: retrato da Aracnasita', e); }
    }
    const foes = D.waves && D.waves.foes;
    loading.setOpponentPortrait(foes === 'sertao' ? portraits.quibungo : foes === 'fazenda' ? portraits._lodo : foes === 'floresta' ? portraits.aracnasita : D.boss ? portraits[D.boss] : portraits._samhain);
    loading.progress(0.8);
    if (game.state !== 'loading' || game.screen !== loading) return;
    if (net0 && !online()) return; // a conexão caiu durante o carregamento
    const teamDefs = coopDef ? [] : (a.team || []).map(byId).filter(Boolean); // (uma tentativa de antes podia ter equipe no coop)
    // online: a árvore de cada um vem dos dados que ele mandou; a montagem da dungeon (rotas, gavetas, baús) usa um
    // sorteio com semente, igual nos dois computadores
    const d1 = net0 ? net.data[0] : data;
    const d2 = net0 ? net.data[1] : data;
    const nativeRandom = Math.random;
    if (net0) Math.random = seededRandom((game.net.seed ^ (a.depth * 7919) ^ (net.runs * 104729)) >>> 0);
    let dungeon;
    let failed = null;
    try {
      dungeon = new Dungeon({
        renderer, audio, input, hud, playerDef: def, teamDefs, run: a, profile: { tree: d1.tree || {}, discovered: data.discovered || [] }, dungeonId: D.id,
        coopDef, observed, coopProfile: coopDef ? { tree: d2.tree || {} } : null,
        net: net0 ? { slot: game.net.slot } : null,
        portraits,
        onEnd: (r) => onDungeonEnd(dungeon, r),
      });
    } catch (e) { failed = e; } finally { Math.random = nativeRandom; }
    // TODO §9: se o carregamento falhar, volta ao menu do modo com a tentativa salva (online: sai da sala)
    if (failed) {
      console.error('Outro Lado: a dungeon não montou', failed);
      audio.play('denied');
      menu('pveloadfail', 'NÃO FOI POSSÍVEL CARREGAR', [{ id: 'back', label: online() ? 'SAIR DA SALA' : 'VOLTAR AO OUTRO LADO' }], {
        subtitle: online() ? 'A dungeon não montou neste computador. A expedição online vai fechar para os dois.' : 'A dungeon não montou. A tentativa continua salva no começo desta dungeon: tente CONTINUAR de novo.',
        extra: extraBox(esc(String(failed && failed.message || failed)).slice(0, 300)),
      });
      return;
    }
    dungeon.onReward = () => {
      // os INGREDIENTES RITUALÍSTICOS do chefe (economy.js bossIngredients), uma vez por dungeon (o token do rewardBoss)
      const ingr = bossIngredients(a.depth, (PVE_DIFFICULTIES[a.difficulty] || PVE_DIFFICULTIES.normal).coin);
      // online: cada computador guarda a recompensa do PRÓPRIO personagem
      if (net0) { const mine = game.net && game.net.slot === 1 ? coopDef : def; if (mine) rewardBoss(data, mine.id, `${a.startedAt}:${a.depth}`, 0, ingr); }
      else {
        rewardBoss(data, def.id, `${a.startedAt}:${a.depth}`, 0, ingr);
        if (coopDef && coopDef.id !== def.id) rewardBoss(data, coopDef.id, `${a.startedAt}:${a.depth}`);
      }
      dungeon.hud && dungeon.hud.callout(`+${ingr} INGREDIENTES RITUALÍSTICOS`, '#7affc8');
      save();
    };
    // FUSÃO descoberta: fica no save na hora (a tela DESCOBERTAS); devolve true se é a 1ª vez
    // o PONTO DE RETOMADA (Dungeon.checkpoint): a onda e a parte vão para o save na hora
    if (!net0) dungeon.onCheckpoint = () => save();
    // as TAREFAS cumpridas (pve/tasks.js) ficam no save, por fase: é daqui que a aba de CONQUISTAS vai ler (TODO)
    dungeon.onTaskDone = (phase, id) => {
      const c = data.campaign;
      c.tasks = c.tasks || {};
      const got = c.tasks[phase] || [];
      if (!got.includes(id)) { c.tasks[phase] = [...got, id]; save(); }
      notifyNewAchievements(dungeon);
    };
    dungeon.onDiscover = (id) => {
      const fresh = discover(data, id);
      if (fresh) { dungeon.profile.discovered = data.discovered; save(); notifyNewAchievements(dungeon); }
      return fresh;
    };
    // moedas dos baús: entram no save na hora (a morte não leva)
    // INGREDIENTES: cada computador guarda os que ELE pegou (no save dele)
    dungeon.onIngredients = (n) => { data.ingredients = (data.ingredients || 0) + n; save(); };
    // moedas: online, as de cada um andam igual nos dois computadores (net.coins); o save local recebe só as dele
    if (net0) {
      const me = game.net.slot;
      dungeon.coinsTotal = () => net.coins[me];
      dungeon.onCoins = (n) => { net.coins[0] += n; net.coins[1] += n; data.coins = (data.coins || 0) + n; save(); };
      dungeon.wallet = { coins: (i) => net.coins[i] || 0, spend: (i, n) => { net.coins[i] -= n; if (i === me) { data.coins = Math.max(0, (data.coins || 0) - n); save(); } } };
    } else {
      dungeon.coinsTotal = () => data.coins || 0;
      dungeon.onCoins = (n) => { data.coins = (data.coins || 0) + n; save(); notifyNewAchievements(dungeon); };
      // no mesmo computador as moedas são uma bolsa só
      dungeon.wallet = { coins: () => data.coins || 0, spend: (i, n) => { data.coins = Math.max(0, (data.coins || 0) - n); save(); } };
    }
    // o RECORDE da fase embaixo do cronômetro (fases separadas, 2026-11-14)
    if (!net0) dungeon.phaseRecord = phaseRecord(data.campaign, a.dungeon, a.difficulty);
    renderer.compile(dungeon.world.scene, dungeon.world.camera);
    loading.progress(1);
    await new Promise((r) => setTimeout(r, 350));
    // carregou: "Pressione A para começar", com as dicas da fase no rodapé (online começa sozinho: os dois juntos)
    if (!net0 && game.state === 'loading' && game.screen === loading) await loading.waitStart();
    if (game.state !== 'loading' || game.screen !== loading || (net0 && !online())) { dungeon.dispose(); return; }
    const begin = () => {
      seedAchievementToastTracking(dungeon);
      input.players[0].cpu = null;
      input.players[0].setVirtual(null);
      if (coopDef) { input.players[1].cpu = null; input.players[1].setVirtual(null); }
      game.match = dungeon;
      setScreen('fight', null);
      dungeon.beginIntro();
    };
    // online: começa no MESMO quadro nos dois (o main.js espera os dois avisarem que carregaram)
    if (net0) { game.netLoaded = { pveStart: begin, dispose: () => dungeon.dispose() }; return; }
    begin();
  }

  // a tela do FIM da fase (morte ou vitória; dono, 2026-11-14 "melhore essa tela"): a rota até o chefe com onde parou,
  // os números em blocos e o tempo comparado com o recorde. `badges` = selos (NOVO RECORDE, FASE NOVA ABERTA)
  function resultPanel(s, D, { won, record, recordNew, badges = [], note = '' }) {
    const rooms = Math.max(1, s.rooms || 1, s.room || 0);
    const room = s.room || 0;
    const segs = [];
    for (let i = 1; i <= rooms; i++) {
      const cls = won || i < room || (s.boss && i <= room) ? 'done' : i === room ? 'here' : '';
      segs.push(`<i class="${cls}"></i>`);
    }
    const bossCls = won ? 'done' : s.boss ? 'here' : '';
    segs.push(`<i class="boss ${bossCls}" title="${esc(D.bossName || tl('Chefe'))}">☠</i>`);
    const where = won ? (D.wonText ? esc(D.wonText) : s.farmLost ? tl('A noite passou, mas a Jennifer não') : tl('{x} caiu', { x: esc(D.bossName || tl('O chefe')) })) : s.villageLost ? tl('Nenhum aldeão sobreviveu (onda {a} de {b})', { a: room, b: rooms + 1 }) : s.farmLost ? tl('A vaca Jennifer morreu (onda {a} de {b})', { a: room, b: rooms + 1 }) : s.treeLost ? tl('A porta do arsenal caiu (onda {a} na Árvore Anciã)', { a: s.treeWave }) : s.tree ? tl('Caiu defendendo a Árvore Anciã (onda {a})', { a: s.treeWave }) : s.boss ? tl('Caiu diante de {x}', { x: esc(D.bossName || tl('O chefe')) }) : room ? tl(s.waves ? 'Caiu na onda {a} de {b}' : 'Caiu na sala {a} de {b}', { a: room, b: rooms }) : tl(s.waves ? 'Caiu antes da 1ª onda' : 'Caiu na entrada');
    let recTxt = tl('sem recorde ainda');
    if (recordNew) recTxt = record ? tl('antes {t}', { t: fmtTime(record) }) : tl('primeira vitória');
    else if (record) recTxt = tl('recorde {t}', { t: fmtTime(record) });
    const tile = (k, v, cls = '', sub = '') => `<div class="pr-tile ${cls}"><small>${tl(k)}</small><b>${v}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;
    const tiles = [
      tile('TEMPO', fmtTime(s.time), `time ${recordNew ? 'rec' : ''}`, recTxt),
      tile(esc((D.killsLabel || tl('Devorados')).toUpperCase()), s.kills || 0),
      ...(D.killsLabel ? [] : [tile('CÓPIAS', s.copias || 0)]),
      ...(s.simbolo ? [tile('LEVA O SÍMBOLO', esc(s.simbolo), '', won ? tl('o preço fica para a Caverna Central') : '')] : []), // D25: o portador paga no Ato 4
      tile('BAÚS', s.chests || 0),
      tile('MOEDAS', `+${s.coins || 0}`, 'coin'),
      tile('DANO', Math.round(s.damage || 0)),
      tile('NÍVEL', s.level || 1),
    ];
    return `<section class="pr-res ${won ? 'won' : 'lost'}">
      <div class="pr-route"><div class="pr-rh"><span>${tl('ROTA')}</span><b>${where}</b></div><div class="pr-track">${segs.join('')}</div></div>
      ${badges.length ? `<div class="pr-badges">${badges.map((b) => `<span>${b}</span>`).join('')}</div>` : ''}
      <div class="pr-tiles">${tiles.join('')}</div>
      ${note ? `<p class="pr-note">${tl(note)}</p>` : ''}
    </section>`;
  }

  function onDungeonEnd(dungeon, { result, stats }) {
    if (game.match !== dungeon) return;
    const a = attempt();
    const s = stats || {};
    const time = fmtTime(s.time);
    const D = DUNGEONS[a?.dungeon] || DUNGEONS.espreitador;
    const titles = D.endTitle || ['VOCÊ FOI DEVORADO', 'VOCÊS FORAM DEVORADOS'];
    const statLine = `${tl('Tempo {t}', { t: time })} · ${D.killsLabel || tl('Devorados')} ${s.kills || 0}${D.killsLabel ? '' : ` · ${tl('cópias {n}', { n: s.copias || 0 })}`} · ${tl('baús {n}', { n: s.chests || 0 })} · ${tl('moedas +{n}', { n: s.coins || 0 })} · ${tl('dano causado {n}', { n: Math.round(s.damage || 0) })}`;
    if (online()) { onlineEnd(result, a, statLine, titles[1]); return; }
    // feitos que valem ganhando ou perdendo (as CONQUISTAS): o sino tocado 5 vezes numa tentativa
    if (a && (s.bells || 0) >= 5) recordFeat(data.campaign, 'bell5');
    if (a && s.fevers) recordFeat(data.campaign, 'fever');
    if (result === 'death') {
      endAttemptByDeath(data);
      save();
      game.pveAgain = a ? { char: a.charId, team: a.team, coop: a.coop, difficulty: a.difficulty } : null;
      const who = a ? esc(byId(a.charId)?.name || a.charId) : '';
      menu('pveresult', titles[0], [
        ...(a ? [{ id: `again:${a.dungeon}`, label: 'TENTAR DE NOVO', icon: '↻', desc: tl('{x} de novo, com {p} e a mesma dificuldade.', { x: esc(phaseTitle(D)), p: who }), tone: 'gold', wide: true }] : []),
        { id: 'new', label: 'NOVA TENTATIVA', icon: '✚', desc: 'Outro personagem, fase ou dificuldade.' },
        { id: 'hub', label: 'VOLTAR AO OUTRO LADO', icon: '⌂', desc: 'Gastar as moedas na loja e nas melhorias.' },
        { id: 'main', label: 'MENU PRINCIPAL', foot: true },
      ], {
        cols: 2,
        subtitle: a ? `<b>${esc(phaseTitle(D))}</b> · ${esc(diffLabel(a))} · ${who}` : '',
        panel: resultPanel(s, D, { won: false, record: a ? phaseRecord(data.campaign, a.dungeon, a.difficulty) : null, note: 'As melhorias da tentativa se perderam; o nível e os pontos do personagem ficam.' }),
      });
      return;
    }
    if (result === 'clear' && a) {
      // FASE VENCIDA (fases separadas, 2026-11-14): a tentativa ACABA aqui; o tempo vira recorde da fase (o geral e o da
      // dificuldade) e a fase seguinte da história abre
      const times = data.campaign.bestTimes || (data.campaign.bestTimes = {});
      const kd = `${a.dungeon}:${a.difficulty}`;
      const prev = times[kd];
      const record = !prev || s.time < prev;
      if (record) times[kd] = s.time;
      if (!times[a.dungeon] || s.time < times[a.dungeon]) times[a.dungeon] = s.time;
      const firstClear = !(data.campaign.phases || []).includes(a.dungeon);
      data.campaign.phases = [...new Set([...(data.campaign.phases || []), a.dungeon])];
      recordWin(data.campaign, a, { beatRecord: !!prev && s.time < prev, villagers: s.villagersLeft, villagersTotal: s.villagersTotal }); // os feitos das CONQUISTAS
      data.campaign.bestDepth = Math.max(data.campaign.bestDepth, a.depth);
      const idx = DUNGEON_ORDER.indexOf(a.dungeon);
      const nextId = DUNGEON_ORDER[idx + 1] || null;
      const done = a;
      data.attempt = null;
      save();
      notifyNewAchievements(dungeon);
      const p = profileOf(data, done.charId);
      const badges = [];
      if (record) badges.push(`★ ${tl('NOVO RECORDE')}`);
      if (firstClear && nextId) badges.push(`${tl('FASE NOVA ABERTA:')} ${esc(phaseTitle(DUNGEONS[nextId]).toUpperCase())}`);
      game.pveAgain = { char: done.charId, team: done.team, coop: done.coop, difficulty: done.difficulty };
      const opts = [];
      if (nextId) opts.push({ id: `again:${nextId}`, label: `${tl('PRÓXIMA FASE')} · ${phaseTitle(DUNGEONS[nextId]).toUpperCase()}`, icon: '▶', desc: clampDiff(data.campaign, nextId, done.difficulty) === done.difficulty ? 'Uma tentativa nova, do nível 1, com o mesmo personagem e a mesma dificuldade.' : tl('Uma tentativa nova, do nível 1, com o mesmo personagem, no {a} (o {b} dela abre vencendo no de baixo).', { a: PVE_DIFFICULTIES[clampDiff(data.campaign, nextId, done.difficulty)].label, b: PVE_DIFFICULTIES[done.difficulty].label }), tone: 'gold', wide: true });
      opts.push({ id: `again:${done.dungeon}`, label: 'JOGAR DE NOVO', icon: '↻', desc: 'A mesma fase, para bater o recorde.', tone: nextId ? '' : 'gold', wide: !nextId });
      opts.push({ id: 'hub', label: 'VOLTAR AO OUTRO LADO', icon: '⌂', desc: tl('Gastar as moedas: {n} no total.', { n: data.coins }), wide: !nextId });
      opts.push({ id: 'main', label: 'MENU PRINCIPAL', foot: true });
      menu('pveresult', 'FASE CONCLUÍDA', opts, {
        cols: 2,
        subtitle: `<b>${esc(phaseTitle(DUNGEONS[done.dungeon]))}</b> · ${esc(diffLabel(done))} · ${esc(byId(done.charId)?.name || done.charId)}, ${tl('nível {n} do Outro Lado', { n: p.level })}`,
        panel: resultPanel(s, D, { won: true, record: record ? prev : times[kd], recordNew: record, badges }),
      });
      return;
    }
    toHub(); // abandonou pela pausa: a tentativa fica salva no começo desta dungeon
  }

  // ------------------------------------------------ estados das telas
  function update(state) {
    if (!state || !state.startsWith('pve')) return false;
    if (state === 'pveonline') pollRoom();
    if (game.state !== state) return true;
    const c = game.screen && game.screen.update(input);
    if (!c) return true;
    if (state === 'pveentry') {
      if (c === 'local') toHub();
      else if (c === 'online') ctx.openOnline && ctx.openOnline('pve');
      else toMainMenu();
    } else if (state === 'pveplayers') {
      if (c === 'solo') { game.pveCoop = false; toFormat(); }
      else if (c === 'multi') { game.pveCoop = true; toFormat(); }
      else if (c === 'online') { game.pveCoop = false; ctx.openOnline && ctx.openOnline('pve'); }
      else toHub();
    } else if (state === 'pveonline') {
      if (c === 'start' && game.pveNet && game.pveNet.peerData) startOnline(true);
      else if (c === 'start') audio.play('denied');
      else { ctx.leaveOnlinePve && ctx.leaveOnlinePve(); toPlayers(); }
    } else if (state === 'pvehub') {
      if (c === 'continue') startDungeon();
      else if (c === 'new') {
        if (data.attempt) confirmBox('pveconfirm', 'NOVA TENTATIVA?', 'A tentativa atual será perdida (o nível e os pontos dos personagens ficam).', 'SIM, COMEÇAR OUTRA');
        else toPlayers();
      } else if (c === 'tree') toTree();
      else if (c === 'found') toFound();
      else if (c === 'ach') toAchievements();
      else if (c === 'unlock') toUnlock();
      else if (c === 'data') toData();
      else if (c === 'back') toMainMenu();
    } else if (state === 'pvedata') {
      if (c === 'backup') toBackup();
      else if (c === 'restart') confirmBox('pverestart', 'REINICIAR CAMPANHA?', 'Zera a campanha (profundidade, chefes, mortes) e a tentativa atual. As moedas, os personagens comprados e as melhorias ficam.', 'SIM, REINICIAR');
      else if (c === 'wipe') confirmBox('pvewipe', 'APAGAR TUDO?', tl('Apaga TODO o progresso do Outro Lado: {n} moedas, os personagens comprados, as melhorias, a campanha e a tentativa. Não dá para desfazer (a não ser com um BACKUP).', { n: `${coinSvg()} ${data.coins || 0}` }), 'SIM, APAGAR TUDO');
      else toHub();
    } else if (state === 'pveconfirm') {
      if (c === 'yes') toPlayers();
      else toHub();
    } else if (state === 'pveformat') {
      if (c === 'solo') pickCharacter('new');
      else if (c === 'team') pickCharacter('new', true);
      else if (online()) toMainMenu(); // sai da expedição online (o main.js fecha a conexão)
      else toPlayers();
    } else if (state === 'pverestart') {
      if (c === 'yes') { data.campaign = emptyData().campaign; data.attempt = null; save(); toHub(); }
      else toData();
    } else if (state === 'pvebackup') {
      if (c === 'export') exportBackup();
      else if (c === 'import') pickBackupFile();
      else toData();
    } else if (state === 'pveimport') {
      if (c === 'yes' && pendingImport) {
        data = pendingImport.data;
        pendingImport = null;
        save();
        data = loadPve();
        audio.play('levelUp', { volume: 0.7 });
        toBackup('Backup importado. O progresso de antes ficou como cópia automática.');
      } else { pendingImport = null; toBackup('Importação cancelada.'); }
    } else if (state === 'pveloadfail') {
      if (online()) toMainMenu();
      else toHub();
    } else if (state === 'pvewipe') {
      if (c === 'yes') { clearPve(); data = loadPve(); audio.play('ko', { volume: 0.5 }); toHub(); }
      else toData();
    } else if (state === 'pvephase') {
      if (c === 'back') toFormat();
      else if (c === 'phase:random') {
        const camp = online() ? null : data.campaign;
        const pool = DUNGEON_ORDER.filter((id) => !camp || phaseUnlocked(camp, id));
        audio.play('confirm');
        game.pveDrawnPhase = true; // a conquista "Na sorte": fase E dificuldade sorteadas
        toDifficulty(pool[Math.floor(Math.random() * pool.length)], { drawn: true });
      } else if (c.startsWith('phase:')) { game.pveDrawnPhase = false; toDifficulty(c.slice(6)); }
    } else if (state === 'pvediff') {
      if (c === 'back') toPhase();
      else if (c === 'diff:random') {
        const pool = DIFF_IDS().filter((d) => online() || diffUnlocked(data.campaign, game.pvePhase, d));
        game.pveDiff = pool[Math.floor(Math.random() * pool.length)];
        beginPhase(game.pvePhase, { drawn: !!game.pveDrawnPhase });
      } else if (c.startsWith('diff:')) { game.pveDiff = c.slice(5); beginPhase(game.pvePhase); }
    } else if (state === 'pvetree') {
      if (c === 'back') toHub();
      else if (c === 'refundAsk') game.screen.say(pickLine(AGHATA_LINES.refundAsk));
      else if (c === 'refund') {
        const back = refundTree(data);
        save();
        audio.play('confirm');
        const fala = pickLine(AGHATA_LINES.refund);
        game.screen.say(fala.replace('{n}', `${back.ingredients} ${tl('ingredientes')}`) + (back.coins ? ` ${tl('E {n} moedas das melhorias antigas.', { n: back.coins })}` : ''), falada(fala));
        game.screen.render();
      }
      else if (c.startsWith('buy:')) {
        const id = c.slice(4);
        const node = TREE.find((n) => n.id === id);
        // a Aghata comenta a escolha no balcão (pve/aghataShop.js)
        if (buyRank(data, id)) { save(); audio.play('levelUp', { volume: 0.6 }); game.screen.say(buyLine(id)); }
        else {
          audio.play('denied');
          game.screen.say(pickLine(node && (data.tree?.[id] || 0) >= node.ranks ? AGHATA_LINES.max : AGHATA_LINES.poor));
        }
        game.screen.render();
      }
    } else if (state === 'pvefound') {
      if (c === 'back') toHub();
    } else if (state === 'pveach') {
      if (c === 'backup') toBackup();
      else if (c === 'restart') confirmBox('pverestart', 'REINICIAR CAMPANHA?', 'Zera a campanha (profundidade, chefes, mortes) e a tentativa atual. As moedas, os personagens comprados e as melhorias ficam.', 'SIM, REINICIAR');
      else if (c === 'wipe') confirmBox('pvewipe', 'APAGAR TUDO?', tl('Apaga TODO o progresso do Outro Lado: {n} moedas, os personagens comprados, as melhorias, a campanha e a tentativa. Não dá para desfazer (a não ser com um BACKUP).', { n: `${coinSvg()} ${data.coins || 0}` }), 'SIM, APAGAR TUDO');
      else if (c === 'back') toHub();
    } else if (state === 'pveunlock') {
      if (c === 'back') toHub();
      else if (c === 'spin') {
        const res = spin(data, game.screen.banner);
        if (!res) { audio.play('denied'); return true; }
        save();
        audio.play(res.dup ? 'confirm' : 'levelUp', { volume: res.rarity === 'lendario' || res.rarity === 'epico' ? 1 : 0.7 });
        game.screen.showSpin(res);
      }
      else if (c.startsWith('buy:')) {
        if (buyChar(data, c.slice(4))) { save(); audio.play('levelUp', { volume: 0.7 }); }
        else audio.play('denied');
        game.screen.render();
      }
    } else if (state === 'pveresult' && online()) {
      if (c === 'next') startDungeon();
      else if (c === 'new') toFormat();
      else toMainMenu();
    } else if (state === 'pveresult') {
      if (c.startsWith('again:') && game.pveAgain) {
        const g2 = game.pveAgain;
        game.pveChar = g2.char;
        game.pveTeam = g2.team || [];
        game.pveCoopPick = g2.coop;
        game.pveCoop = !!g2.coop;
        game.pveDiff = g2.difficulty;
        beginPhase(c.slice(6));
      } else if (c === 'next') startDungeon();
      else if (c === 'new') toPlayers();
      else if (c === 'main') toMainMenu();
      else toHub();
    }
    return true;
  }

  // ------------------------------------------------ BACKUP (TODO §8): exportar e importar o save do Outro Lado
  let pendingImport = null;
  function toBackup(msg = '') {
    const d = describePve(data);
    menu('pvebackup', 'BACKUP', [
      { id: 'export', label: 'EXPORTAR', icon: '⇩', desc: 'Baixa um arquivo .json com todo o progresso do Outro Lado.' },
      { id: 'import', label: 'IMPORTAR', icon: '⇧', desc: 'Traz um backup de volta. Pede confirmação antes de substituir.' },
      { id: 'back', label: 'VOLTAR' },
    ], {
      subtitle: 'Guarde o seu progresso do Outro Lado num arquivo (moedas, personagens comprados, níveis, árvore e a tentativa) e traga de volta neste ou em outro computador.',
      extra: extraBox(`${msg ? `<b>${esc(tl(msg))}</b><br>` : ''}${tl('Agora: {a} moedas · {b} personagens comprados · {c} nível(is) ganhos · maior profundidade {d}', { a: `${coinSvg()} ${d.coins}`, b: d.unlocked, c: d.levels, d: d.bestDepth })} · ${tl(d.attempt ? 'com tentativa' : 'sem tentativa')}<br><label class="pve-file">${tl('Ou escolha o arquivo aqui:')} <input type="file" accept=".json,application/json"></label>`),
    });
    const inp = game.screen && game.screen.el && game.screen.el.querySelector('.pve-file input');
    if (inp) inp.addEventListener('change', () => readBackupFile(inp.files && inp.files[0]));
  }

  function exportBackup() {
    try {
      const blob = new Blob([exportPve(data)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `veu-partido-outro-lado-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      audio.play('confirm');
      toBackup(tl('Arquivo {x} baixado. Guarde-o: é ele que traz o progresso de volta.', { x: a.download }));
    } catch (e) {
      audio.play('denied');
      toBackup('Não foi possível gerar o arquivo neste navegador.');
    }
  }

  // o seletor de arquivo do navegador (com o controle pode não abrir: aí vale o campo na própria tela)
  function pickBackupFile() {
    const inp = game.screen && game.screen.el && game.screen.el.querySelector('.pve-file input');
    try { if (inp) inp.click(); } catch { /* o navegador pediu um clique de verdade */ }
  }

  async function readBackupFile(file) {
    if (!file) return;
    if (game.state !== 'pvebackup') return;
    if (file.size > 2 * 1024 * 1024) { audio.play('denied'); toBackup('Esse arquivo é grande demais para ser um backup do Outro Lado.'); return; }
    try {
      const text = await file.text();
      pendingImport = parseBackup(text);
    } catch (e) {
      audio.play('denied');
      toBackup(e.message || 'Não foi possível ler o arquivo.');
      return;
    }
    if (game.state !== 'pvebackup') { pendingImport = null; return; }
    const n = describePve(pendingImport.data);
    const when = pendingImport.exportedAt ? new Date(pendingImport.exportedAt).toLocaleString(getLanguage()) : tl('data desconhecida');
    confirmBox('pveimport', 'IMPORTAR ESTE BACKUP?', `${tl('Backup de {t}: {a} moedas · {b} personagens comprados · {c} nível(is) · maior profundidade {d}', { t: esc(when), a: `${coinSvg()} ${n.coins}`, b: n.unlocked, c: n.levels, d: n.bestDepth })} · ${tl(n.attempt ? 'com tentativa' : 'sem tentativa')}.<br>${tl('Ele SUBSTITUI todo o progresso do Outro Lado deste computador. O progresso atual fica como cópia automática.')}`, 'SIM, IMPORTAR');
  }

  // ------------------------------------------------ ONLINE: a sala de espera e a EXPEDIÇÃO ONLINE
  // Conectados, cada computador manda os próprios dados (liberados + árvore). O anfitrião (P1) começa; daí os dois entram
  // no lockstep da partida online (main.js startNet): a mesma simulação nos dois, só os comandos viajam — a câmera de
  // cada um inclusive. O anfitrião é o P1, quem entrou é o P2.
  function onlineRoom(session) {
    data = loadPve();
    session.myData = snapshot();
    session.send({ t: 'pd', d: session.myData });
    session.onPeerData = () => { if (game.state === 'pveonline') renderRoom(session); };
    renderRoom(session);
  }

  function renderRoom(session) {
    const names = (session.names || []).map((n) => esc(n || '?'));
    const host = session.role === 'host';
    const ready = !!session.peerData;
    const opts = host ? [{ id: 'start', label: ready ? 'COMEÇAR A EXPEDIÇÃO' : 'ESPERANDO O OUTRO JOGADOR…', disabled: !ready }, { id: 'leave', label: 'SAIR DA SALA' }] : [{ id: 'leave', label: 'SAIR DA SALA' }];
    menu('pveonline', 'SALA DO OUTRO LADO', opts, {
      subtitle: `${tl('Sala {x}', { x: esc(session.code || '') })} · ${names.join(' + ') || tl('conectados')}`,
      extra: extraBox(`${tl(host ? 'Você é o <b>P1</b>: quando os dois estiverem prontos, comece a expedição.' : 'Você é o <b>P2</b>: esperando o anfitrião começar a expedição.')}<br>${tl('Cada um joga no próprio monitor, com a própria câmera, e escolhe o próprio personagem (os liberados e as melhorias permanentes de cada um valem). A tentativa online não mexe na tentativa salva de cada um.')}`),
    });
  }

  // a sala, a cada quadro: o outro saiu? o anfitrião começou?
  function pollRoom() {
    const s = game.pveNet;
    if (!s) { toEntry(); return; }
    if (s.closed) { game.pveNet = null; toEntry(); return; }
    if (s.role !== 'host' && s.go && s.peerData) startOnline(false);
  }

  function startOnline(isHost) {
    const s = game.pveNet;
    if (!s) return;
    if (isHost) s.send({ t: 'pgo' });
    audio.play('confirm');
    ctx.startNetPve(s);
  }

  // já no lockstep (main.js startNet): os dados dos dois, na ordem [P1 (anfitrião), P2]
  function beginOnline(session) {
    const mine = session.myData || snapshot();
    const theirs = session.peerData || { unlocked: [], profiles: {} };
    net = { data: session.slot === 0 ? [mine, theirs] : [theirs, mine], attempt: null, runs: 0 };
    net.coins = net.data.map((d) => d.coins || 0);
    game.pveCoop = true;
    toFormat();
  }

  // fim de uma dungeon da expedição online (as telas são iguais nos dois computadores)
  function onlineEnd(result, a, statLine, title = 'VOCÊS FORAM DEVORADOS') {
    if (result === 'death') {
      const depth = a ? a.depth : 1;
      net.attempt = null;
      menu('pveresult', title, [{ id: 'new', label: 'NOVA EXPEDIÇÃO' }, { id: 'main', label: 'SAIR DA SALA' }], {
        subtitle: tl('A expedição acabou na profundidade {n}. O nível e os pontos de cada personagem ficam.', { n: depth }),
        extra: extraBox(statLine),
      });
      return;
    }
    if (result === 'clear' && a) {
      net.attempt = null;
      menu('pveresult', 'FASE CONCLUÍDA', [{ id: 'new', label: 'NOVA EXPEDIÇÃO' }, { id: 'main', label: 'SAIR DA SALA' }], {
        subtitle: `${tl('{x} caiu', { x: DUNGEONS[a.dungeon] ? DUNGEONS[a.dungeon].bossName : tl('O chefe') })}. ${tl('Cada um ganhou nível no próprio personagem.')}`,
        extra: extraBox(statLine),
      });
      return;
    }
    toMainMenu(); // saiu pela pausa: fecha a expedição online
  }

  // a pausa da dungeon: abandonar volta ao hub (a tentativa fica salva no começo desta dungeon)
  function quit() {
    const m = game.match;
    if (m && m.isDungeon) m.quit();
    else toHub();
  }

  // a seleção: VOLTAR (online volta ao formato; local, ao hub)
  const selectBack = () => (online() ? toFormat() : toHub());
  // online: os bloqueados de cada lado (P1 pelos dados do anfitrião, P2 pelos do convidado)
  const lockedChars = () => (online() ? [lockedMap(net.data[0], ROSTER), lockedMap(net.data[1], ROSTER)] : lockedMap(data, ROSTER));

  return { toHub, toPhase, toDifficulty, toEntry, toPlayers, onlineRoom, beginOnline, selectBack, onSelect, update, quit, startDungeon, beginPhase, lockedChars, get data() { return data; }, arenaName: () => ARENAS[(DUNGEONS[attempt()?.dungeon] || DUNGEONS.espreitador).arena]?.name };
}

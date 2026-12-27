import { postFX } from './render/postfx.js';
import { viewSize, watchViewport } from './core/viewport.js';
import * as THREE from 'three';
import { InputManager } from './input/InputManager.js';
import { AudioManager } from './audio/AudioManager.js';
import { HUD } from './ui/HUD.js';
import { HomeScreen, BattleConfigScreen, VictoryScreen, MODES, SelectScreen, MenuScreen, StageSelectScreen, LoadingScreen, CommandsScreen, ChangelogScreen, LanScreen, TowerScreen, TowerSelectScreen, TournamentSetupScreen, TournamentScreen, NET_UI } from './ui/Screens.js';
import { createTournament, nextMatch, setWinner, isCpuMatch, simulateMatch } from './game/tournament.js';
import { buildTower, pickBoss, towerFloorCount, isTowerUnlocked, bestDifficulty, saveTowerClear, TOWERS, TOWER_DIFFICULTIES, VILLAINS } from './game/tower.js';
import { StatsTracker } from './game/stats.js';
import { ProfileScreen } from './ui/ProfileScreen.js';
import { poolOf, TITLES, needOf, loadRoster, isFree, wouldFree, leftFor, freeByWin, rewardClear } from './game/towerRoster.js';
import { TowerStage } from './ui/towerStage.js';
import { soltarMouse, aoPerderMouse } from './input/mouse.js';
import { getForm } from './characters/forms/index.js';
import { NetSession, Lobby, packInput, unpackInput, seededRandom } from './net/NetSession.js';
import { setLabelNetplay } from './ui/labels.js';
import { renderPortraits } from './ui/portraits.js';
import { victoryLine } from './config/dialogues.js';
import { preloadModels, ensureModels, preloadRest, trimModels } from './models/index.js';
import { modelsFor } from './models/needs.js';
import { guestsOfTeam } from './config/teamLinks.js';
import { trimArenas } from './arena/glbArena.js';
import { createBootScreen } from './ui/bootScreen.js';
import { loadLearned, netMemory } from './ai/learner.js';
import { ROSTER } from './characters/index.js';
import { validatePassives } from './combat/passives.js';
import { Match } from './game/Match.js';
import { Explorer } from './game/Explorer.js';
import { CpuController } from './ai/CpuController.js';
import { ARENAS, ARENA_ORDER, DEFAULT_ARENA, ensureArena, arenaCfg } from './arena/index.js';
import { SETTINGS, cycleSetting, saveSettings, TIMER_OPTIONS, timerLabel, cpuLabel, LANGUAGE_OPTIONS, languageLabel, FX_OPTIONS, BLOOD_OPTIONS, RUMBLE_OPTIONS, LINES_OPTIONS, GFX_OPTIONS, FPS_OPTIONS, TOUCH_SIZES, TOUCH_ALPHAS, TOUCH_LOOKS, fpsLabel, gfxLabel, gfxProfile, autoGraphics } from './config/settings.js';
import { TutorialMode } from './ui/Tutorial.js';
import { ChallengePanel } from './ui/ChallengePanel.js';
import { CHALLENGE_TARGET, challengesOf } from './game/comboChallenge.js';
import { VERSION } from './config/version.js';
import { t, tAlert, setLanguage } from './i18n/index.js';
import { ControlsScreen } from './ui/ControlsScreen.js';
import { OptionsScreen } from './ui/OptionsScreen.js';
import { TouchControls, isTouchDevice } from './ui/touchControls.js';
import { createPveFlow } from './pve/flow.js';
import { pveBanned } from './pve/unlocks.js';
import { PveRunMenu } from './pve/runMenu.js';
import { registerPWA, InstallHint } from './ui/installHint.js';
import { UpdateHint } from './ui/updateHint.js';
import { pinPrograms } from './core/programPin.js';
import { createPacer } from './core/pacer.js';
import { createAdaptive, pixelRatioFor } from './render/adaptive.js';
import { watchImages } from './ui/imgRetry.js';

const touchDevice = isTouchDevice();
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => {
  if (e.touches.length > 1) e.preventDefault();
}, { passive: false });

// Avisa no console se alguma definição de personagem estiver inconsistente
for (const def of ROSTER) for (const p of validatePassives(def)) console.warn(p);

const canvas = document.getElementById('game');
// QUALIDADE GRÁFICA (OPÇÕES; auto = baixa no celular): resolução, antialias e sombras. O antialias só muda ao abrir o
// jogo de novo (o WebGL não troca depois de criado); o resto muda na hora
const GFX0 = gfxProfile();
const renderer = new THREE.WebGLRenderer({ canvas, antialias: GFX0.antialias, powerPreference: 'high-performance' });
const pacer = createPacer();
const adaptive = createAdaptive({ store: window.localStorage });
// a resolução: o nível, o aparelho, o teto de pontos e o degrau da qualidade automática (render/adaptive.js)
function applyResolution() {
  const { w, h } = viewSize();
  const A = SETTINGS.graphics === 'auto' ? adaptive.now : { scale: 1, ao: true };
  renderer.setPixelRatio(pixelRatioFor(gfxProfile(), w, h, window.devicePixelRatio, A.scale));
  renderer.setSize(w, h);
  postFX(renderer).aoAllowed = A.ao;
  postFX(renderer).setSize(w, h);
}
function applyGraphics() {
  const G = gfxProfile();
  applyResolution();
  renderer.shadowMap.enabled = G.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap; // desde a r182 o PCF já é suave (o PCFSoftShadowMap foi descontinuado)
  renderer.shadowMap.needsUpdate = true;
  postFX(renderer).sync(); // pós-processamento conforme a qualidade (render/postfx.js)
  postFX(renderer).setSize(viewSize().w, viewSize().h);
}
applyGraphics();
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const input = new InputManager();
const audio = new AudioManager();
// os volumes salvos nas OPÇÕES (geral e um por canal)
const VOL_KEYS = { volume: 'master', volSfx: 'sfx', volUi: 'ui', volHum: 'hum', volMusic: 'music', volVoice: 'voice' };
for (const [k, ch] of Object.entries(VOL_KEYS)) audio.setChannel(ch, SETTINGS[k] / 100);
const hud = new HUD(document.getElementById('hud'));
// ENIGMA DA ESFINGE: tocar/clicar na resposta = apertar o botão dela (só quem responde e joga neste aparelho)
hud.onRiddleTap = (key, victim) => {
  const idx = victim && victim.input ? victim.input.index : 0;
  if (game.net ? idx !== game.net.slot : idx !== 0) return;
  input.touch.taps.add(key);
};
const screens = document.getElementById('screens');
// modelos do Blender carregam no início; os retratos são gerados depois
// RETRATOS E PRÉVIAS PRONTOS (2026-12-22): antes o jogo montava os 105 lutadores e os 25 cenários em 3D só para fotografar cada
// um ao abrir. Agora são imagens (public/retratos e public/previas), refeitas com `src/dev/bakeImages.js` quando um modelo muda
// (tests/retratos.test.js avisa). Os chefes do Outro Lado continuam fotografados na hora (pve/flow.js).
watchImages(); // retrato que não baixou tenta de novo sozinho
const IMG = import.meta.env.BASE_URL;
const portraits = Object.fromEntries([...VILLAINS, ...ROSTER.map((c) => c.id)].map((id) => [id, `${IMG}retratos/${id}.webp`]));
hud.portraits = portraits; // a cinemática da transformação em equipe usa os retratos (preenchidos depois do carregamento)
const arenaThumbs = Object.fromEntries(ARENA_ORDER.map((id) => [id, `${IMG}previas/${id}.webp`]));
let booted = false;
// aprendizado da CPU (Super Difícil): o que vem com o jogo + o que este navegador já aprendeu
loadLearned(import.meta.env.BASE_URL).catch(() => {});
// TELA DE CARREGAMENTO (ui/bootScreen.js): progresso real dos downloads; algum arquivo não baixou nem tentando de
// novo, ou a preparação quebrou (retratos, placa de vídeo) → mostra o erro com "TENTAR DE NOVO" — antes um erro
// depois dos downloads deixava o jogo parado em "PREPARANDO AS LUTAS…" para sempre
const boot = createBootScreen();
// MENU ANTES DOS DOWNLOADS (TODO, 2026-11-18): antes o menu esperava os ~62 MB; agora ele abre no quadro seguinte e
// os modelos/cenários continuam baixando por trás (selo no canto). Um modo escolhido antes do fim espera na tela de
// carregamento (game.pendingCmd) e abre sozinho quando tudo chega; VOLTAR / B cancela.
requestAnimationFrame(() => setTimeout(() => {
  if (window.__bootFail) return;
  document.body.classList.remove('booting');
  boot.menuReady();
}, 300));
boot.onCancel(() => { game.cancelPending = true; });
preloadModels()
  .then(async () => {
    booted = true;
    document.body.classList.remove('booting'); // o "pressione start" volta no lugar do aviso de carregamento
    boot.done();
    // o resto do elenco adiantado (só no PC, sem economia de dados): a luta não espera o download
    if (!gfxProfile().lite && !(navigator.connection && navigator.connection.saveData)) setTimeout(preloadRest, 1500);
  })
  .catch((e) => boot.fail(e));

// fundo dos menus: arte ESTÁTICA em HTML/CSS (#backdrop no index.html, 2026-11-08) — antes eram lutadores em 3D
// (ui/titleStage.js) que só apareciam depois do download dos modelos e custavam um quadro 3D inteiro no menu
const setStaticBg = (on) => { if (document.body.classList.contains('static-bg') !== on) document.body.classList.toggle('static-bg', on); };

const game = {
  state: 'title',
  screen: new HomeScreen(screens, { portraits, touchOnly: touchDevice }),
  overlay: null,
  match: null,
  mode: null, // { cpu: boolean }
  pick: null, // personagens escolhidos
  arenaId: null,
  lastSelect: null,
};
// Outro Lado e Explorar com o mouse preso: o Esc que o navegador gasta soltando o ponteiro também pausa (ou sai). Alt+Tab não: perdeu o foco
aoPerderMouse(() => { if (((game.state === 'fight' && game.match && game.match.isDungeon) || game.explorer) && document.hasFocus()) input.tapped.add('Escape'); });
window.__game = game; // depuração / testes
window.__startMatch = (...a) => startMatch(...a); // depuração / testes: começa a luta com game.pick e game.mode já montados
game.input = input;
game.isBooted = () => booted;
game.arenaThumbs = arenaThumbs; // depuração
game.renderer = renderer;

const timeLabel = () => t('opt.time', { v: timerLabel() });

function setScreen(state, screen) {
  game.uiSeq = ((game.uiSeq || 0) + 1) & 15; // toques online de uma tela que já saiu são descartados (netTaps)
  if (game.screen) game.screen.dispose();
  game.screen = screen;
  if (screen && screen.el) screen.el.classList.add('screen-enter');
  game.state = state;
}

function setOverlay(state, overlay) {
  game.uiSeq = ((game.uiSeq || 0) + 1) & 15;
  if (game.overlay) game.overlay.dispose();
  game.overlay = overlay;
  if (overlay && overlay.el) overlay.el.classList.add('screen-enter');
  game.state = state;
}

// Tela inicial com o menu aberto (voltar da seleção, das opções ou da pausa)
function toMainMenu() {
  if (game.net) { endNet('Partida online encerrada.', true); return; }
  endMatch();
  endExplore();
  setOverlay(null, null);
  closeTowerStage();
  game.towerRun = null;
  game.tour = null;
  setScreen('mainmenu', new HomeScreen(screens, { portraits, menu: true, touchOnly: touchDevice }));
}

// index: opção já selecionada (ao trocar o idioma a tela é remontada no novo idioma, sem sair da linha IDIOMA)
function toOptions(index = 0) {
  const S = SETTINGS;
  const vol = (id, key) => ({ section: t('opt.sec.sound'), id, kind: 'slider', label: t('opt.vol.' + key), desc: t('opt.desc.vol.' + key), get: () => S[id], set: (v) => { S[id] = v; } });
  const pick = (id, key, list, label) => ({ section: null, id, kind: 'choice', label: t(key), get: () => S[id], set: (v) => { S[id] = v; }, choices: list.map((v) => ({ v, label: label(v) })) });
  const rows = [
    vol('volume', 'master'), vol('volSfx', 'sfx'), vol('volUi', 'ui'), vol('volHum', 'hum'), vol('volMusic', 'music'), vol('volVoice', 'voice'),
    { ...pick('graphics', 'opt.gfx.label', GFX_OPTIONS, (v) => t('opt.gfx.' + v)), section: t('opt.sec.video'), desc: t('opt.desc.gfx', { auto: t('opt.gfx.' + autoGraphics()) }) },
    { ...pick('fps', 'opt.fps.label', FPS_OPTIONS, (v) => fpsLabel(v)), desc: t('opt.desc.fps') },
    { ...pick('reduceFx', 'opt.fx.label', FX_OPTIONS, (v) => t(v ? 'opt.fx.reduced' : 'opt.fx.normal')), section: t('opt.sec.video'), desc: t('opt.desc.fx') },
    { ...pick('noSpiders', 'opt.spiders.label', FX_OPTIONS, (v) => t(v ? 'opt.spiders.off' : 'opt.spiders.on')), section: t('opt.sec.video'), desc: t('opt.desc.spiders') },
    { ...pick('blood', 'opt.blood.label', BLOOD_OPTIONS, (v) => t(v ? 'opt.blood.on' : 'opt.blood.off')), section: t('opt.sec.video'), desc: t('opt.desc.blood') },
    { ...pick('rumble', 'opt.rumble.label', RUMBLE_OPTIONS, (v) => t(v ? 'opt.rumble.on' : 'opt.rumble.off')), section: t('opt.sec.video'), desc: t('opt.desc.rumble') },
    { section: t('opt.sec.controls'), id: 'controls', kind: 'open', label: t('opt.controls.label'), button: t('opt.controls.open'), desc: t('opt.desc.controls'), get: () => null, set: () => {} },
    ...(touchDevice ? [
      { ...pick('touchSize', 'opt.tsize.label', TOUCH_SIZES, (v) => t('opt.tsize.' + v)), section: t('opt.sec.touch'), desc: t('opt.desc.tsize') },
      { ...pick('touchAlpha', 'opt.talpha.label', TOUCH_ALPHAS, (v) => `${v}%`), section: t('opt.sec.touch'), desc: t('opt.desc.talpha') },
      { ...pick('touchMirror', 'opt.tmirror.label', [false, true], (v) => t(v ? 'opt.tmirror.on' : 'opt.tmirror.off')), section: t('opt.sec.touch'), desc: t('opt.desc.tmirror') },
      { ...pick('touchLook', 'opt.tlook.label', TOUCH_LOOKS, (v) => `${v}%`), section: t('opt.sec.touch'), desc: t('opt.desc.tlook') },
    ] : []),
    { ...pick('timer', 'opt.time.label', TIMER_OPTIONS, (v) => timerLabel(v)), section: t('opt.sec.match'), desc: t('opt.desc.time') },
    { ...pick('fightLines', 'opt.lines.label', LINES_OPTIONS, (v) => t(v ? 'opt.lines.on' : 'opt.lines.off')), section: t('opt.sec.match'), desc: t('opt.desc.lines') },
    { ...pick('language', 'opt.lang.label', LANGUAGE_OPTIONS.map((l) => l.id), (v) => languageLabel(v)), section: t('opt.sec.lang'), desc: t('opt.desc.lang') },
  ];
  const scr = new OptionsScreen(screens, {
    rows,
    audio,
    focus: index,
    onChange(id, v) {
      saveSettings();
      if (VOL_KEYS[id]) audio.setChannel(VOL_KEYS[id], v / 100);
      if (id === 'graphics') applyGraphics();
      if (id.startsWith('touch') && game.touch) game.touch.layout();
      if (id === 'language') { setLanguage(v); return 'relabel'; }
      return null;
    },
  });
  setScreen('options', scr);
  if (index) scr.el.classList.remove('screen-enter'); // troca de idioma: sem a animação de entrada
}

function toSelect() {
  endMatch();
  setOverlay(null, null);
  const locked = game.mode.kind === 'pve' && game.pve ? game.pve.lockedChars() : game.mode.kind === 'tower' ? towerLocked() : null;
  setScreen('select', new SelectScreen(screens, { portraits, audio, prev: game.lastSelect, mode: game.mode.kind === 'pve' && game.mode.coop ? 'pvecoop' : game.mode.kind, team: !!game.mode.team, locked, hide: game.mode.kind === 'pve' ? pveBanned : null }));
}

// MODO EXPLORAR: escolhe o cenário e voa por ele (game/Explorer.js)
function toExploreStage() {
  endMatch();
  endExplore();
  setOverlay(null, null);
  setScreen('explorestage', new StageSelectScreen(screens, { audio, prev: game.exploreArena, thumbs: arenaThumbs, title: 'EXPLORAR UM CENÁRIO', confirmLabel: 'EXPLORAR' }));
}

async function startExplore(id) {
  const avail = ARENA_ORDER.filter((a) => ARENAS[a].available);
  if (!ARENAS[id] || !ARENAS[id].available) id = avail[Math.floor(Math.random() * avail.length)]; // aleatório
  game.exploreArena = id;
  const loading = new LoadingScreen(screens, { p1: null, p2: null, arena: ARENAS[id], mode: 'explore', portraits, thumb: arenaThumbs[id] });
  setScreen('loading', loading);
  loading.progress(0.2);
  if (gfxProfile().lite) { trimModels(); trimArenas((arenaCfg(id) || {}).glb); }
  const ok = await ensureArena(id);
  if (game.screen !== loading) return;
  if (!ok) { netToast(t('load.net_error')); toExploreStage(); return; }
  setScreen('explore', null);
  game.explorer = new Explorer({ renderer, audio, input, root: screens, arenaId: id });
}

function endExplore() {
  if (game.explorer) { game.explorer.dispose(); game.explorer = null; }
}

function toStage() {
  endMatch();
  setOverlay(null, null);
  setScreen('stage', new StageSelectScreen(screens, { audio, prev: game.arenaId, thumbs: arenaThumbs }));
}

// Tela de carregamento → monta a luta → começa
async function startMatch() {
  endMatch();
  game.netLoaded = null;
  setOverlay(null, null);
  const { p1, p2 } = game.pick;
  const arena = ARENAS[game.arenaId] || ARENAS[DEFAULT_ARENA];
  const loading = new LoadingScreen(screens, { p1, p2, arena, cpu: game.mode.cpu, mode: game.mode.kind, portraits, thumb: arenaThumbs[game.arenaId] });
  setScreen('loading', loading);
  audio.play('versus', { volume: 1.1 });
  const t0 = performance.now();
  // quadro de tela (ou 50 ms, se a janela estiver em segundo plano: na LAN o outro jogador não fica esperando)
  const frame = () => new Promise((r) => { requestAnimationFrame(() => r()); setTimeout(r, 50); });
  loading.progress(0.1);
  await frame();
  await frame();
  // os lutadores desta luta (com as formas e quem eles chamam) e o cenário
  // com equipes, também os convidados do Especial em Equipe de grupo (quem é da equipe e não foi escolhido)
  const teams = game.mode.team && game.pick.teams ? game.pick.teams : [];
  const defs = [p1, p2, ...teams.flat(), ...teams.flatMap((T) => guestsOfTeam(T, ROSTER))];
  const need = modelsFor(defs);
  const arenaId = ARENAS[game.arenaId] ? game.arenaId : DEFAULT_ARENA;
  if (gfxProfile().lite) { trimModels(need); trimArenas((arenaCfg(arenaId) || {}).glb); }
  try {
    const [, ok] = await Promise.all([ensureModels(need, (k) => loading.progress(0.1 + k * 0.45)), ensureArena(arenaId)]);
    if (!ok) throw new Error(`cenário ${arenaId}`);
  } catch (e) {
    // sem rede no meio do caminho: volta para a seleção em vez de travar no carregamento
    console.error('Luta: download', e);
    if (game.state === 'loading' && game.screen === loading) { if (game.net) endNet(t('load.net_error'), true); else { netToast(t('load.net_error')); toMainMenu(); } }
    return;
  }
  if (game.state !== 'loading' || game.screen !== loading) return;
  // batalha em equipe: retratos SEM FUNDO dos integrantes para a cinemática da transformação em equipe (HUD.teamCut);
  // os do menu têm o fundo colorido do time, que cobria o painel
  hud.cutPortraits = game.mode.team && game.pick.teams ? renderPortraits(game.pick.teams.flat().filter(Boolean), renderer, { background: false }) : {};
  const match = new Match({
    renderer, audio, input, hud, mode: game.mode.kind === 'tutorial' || game.mode.kind === 'challenge' ? 'training' : game.mode.kind === 'tower' ? 'cpu' : game.mode.kind === 'tournament' ? (game.mode.cpu ? 'cpu' : 'pvp') : game.mode.kind, teams: game.mode.team ? game.pick.teams : null, dialogue: game.mode.kind !== 'training' && game.mode.kind !== 'tutorial',
    defs: [p1, p2],
    arenaId: game.arenaId || DEFAULT_ARENA,
    onEnd: ({ winner, def, loser, team }) => {
      if (game.mode.kind === 'tournament' && game.tourMatch) game.tourMatch.winner = winner; // lado que venceu (0/1)
      if (stats.match === match) stats.end(winner);
      // TORRE: vencer libera o adversário na hora, mesmo que a torre se perca depois
      const freed = game.mode.kind === 'tower' && winner === 0 && towerFree();
      // torneio com as Lutas da CPU = RODAR: sem tela de vitória — volta para a chave mostrando quem venceu
      if (game.tourRun) {
        match.world.after(0.3, () => { if (game.match === match && game.tourRun) finishTourRun(winner); });
        return;
      }
      // tempo contado pela simulação (e não pelo relógio): na LAN a tela de vitória abre no mesmo quadro nos dois
      match.world.after(0.4, () => {
        if (game.state !== 'fight' || game.match !== match) return;
        // quem terminou a luta fica no meio; o resto da equipe dos lados
        const lineup = team ? [def, ...team.filter((d) => d.id !== def.id)] : [def];
        // fala marcada da outra voz do mesmo corpo (o Luciano no Fernando): sai com o nome dela e os olhos amarelos
        let line = victoryLine(def.id, loser.id, loser.name);
        const alt = def.altSpeaker && line.startsWith(def.altSpeaker.tag) ? def.altSpeaker : null;
        if (alt) line = line.slice(alt.tag.length).trim();
        match.world.showVictoryLineup(lineup, { altFace: alt && alt.face });
        hud.show(false);
        setOverlay('result', new VictoryScreen(screens, {
          winner: def, loser, slot: game.mode.kind === 'tournament' ? game.tourMatch.names[winner] : MODES[game.mode.kind].slots[winner], team: team ? lineup : null,
          line,
          speaker: alt ? { name: alt.name, color: alt.color || def.color } : null,
          notice: freed ? `🔓 ${t('tower.new_char', { name: freed })}` : null,
          audio,
          options: game.mode.kind === 'tournament' ? [{ id: 'tour_next', label: t('tour.continue') }] : game.mode.kind === 'tower'
            ? (winner === 0
              // caiu o vilão do topo: só CONTINUAR. Desistir aqui jogava fora a torre zerada, as moedas e o título
              ? game.towerRun.floor + 1 >= game.towerRun.floors.length ? [{ id: 'tower_next', label: t('tour.continue') }] : [{ id: 'tower_next', label: t('tower.next') }, { id: 'tower_quit', label: t('tower.quit') }]
              : [{ id: 'rematch', label: t('tower.retry') }, { id: 'tower_quit', label: t('tower.quit') }])
            : [
              { id: 'rematch', label: t('ui.rematch') },
              { id: 'select', label: t('ui.char_select') },
              { id: 'stage', label: t('ui.stage_select') },
              { id: 'main', label: t('ui.main_menu') },
            ],
        }));
        placeVictoryLabels();
      });
    },
  });
  if (game.net) { match.world.netplay = true; match.world.viewSlot = game.net.slot; } // lado deste computador (o que a tela mostra de verdade)
  if (match.ready) await match.ready((k) => loading.progress(0.55 + k * 0.35));
  loading.progress(0.95);
  // compila os shaders antes de mostrar, para não travar no primeiro frame
  renderer.compile(match.world.scene, match.world.camera);
  while (performance.now() - t0 < 1400) {
    loading.progress(Math.min(1, 0.95 + (performance.now() - t0) / 28000));
    await frame();
  }
  loading.progress(1);
  if (game.state !== 'loading') { match.dispose(); return; }
  // carregou: "Pressione A para começar" (as dicas do rodapé dão tempo de ler). Na LAN e no torneio rodado pela CPU
  // começa sozinho (o outro computador não pode ficar esperando um botão daqui)
  if (!game.net && !game.tourRun) {
    await loading.waitStart();
    if (game.state !== 'loading' || game.screen !== loading) { match.dispose(); return; }
  }
  if (game.net) {
    // LAN: a luta só começa no MESMO quadro nos dois computadores — quando os dois avisarem que carregaram (tick)
    game.netLoaded = match;
    return;
  }
  beginLoadedMatch(match);
}

// carregou: controles, tutorial e a apresentação
function beginLoadedMatch(match) {
  setupControllers(match);
  game.match = match;
  if (game.mode.kind === 'tutorial') {
    // tutorial: sanidade infinita, sem recargas, alvo parado com vida infinita
    Object.assign(match.trainingOpts, { life: 'infinite', energy: true, noCooldown: true, dummy: 'still' });
    game.tutorial = new TutorialMode(document.getElementById('app') || document.body, match);
  }
  if (game.mode.kind === 'challenge') { // desafios de combo: nada acaba, o alvo fica parado
    Object.assign(match.trainingOpts, { life: 'infinite', energy: true, noCooldown: true, noAwaken: true, dummy: 'still' });
    game.challenge = new ChallengePanel(document.getElementById('app') || document.body, match, input.players[0]);
  }
  setScreen('fight', null);
  match.beginIntro();
}

// PERFIL (game/stats.js): de quem é cada lado da luta, visto uma vez, no primeiro quadro. Só lê: nada volta para a luta
const stats = new StatsTracker();
window.addEventListener('pagehide', () => stats.flush());
function trackStats(dt) {
  const m = game.match;
  if (!m) return;
  const mode = game.mode || {}; // fase ou luta aberta sem passar pelo menu (smoke, ?dev): conta assim mesmo
  const kind = mode.kind;
  const alone = kind === 'training' || kind === 'tutorial' || kind === 'challenge';
  const fighters = m.isDungeon ? m.players : m.fighters;
  if (stats.match !== m) {
    const sides = game.net ? (game.net.role === 'watch' ? [] : [game.net.slot]) : alone ? [0] : [0, 1].filter((i) => fighters[i] && !input.players[i].cpu);
    const teams = mode.team && game.pick.teams;
    const picks = [0, 1].map((i) => (m.isDungeon ? [fighters[i] && fighters[i].def.id] : teams ? teams[i].filter(Boolean).map((d) => d.id) : [game.pick[i ? 'p2' : 'p1'].id]));
    stats.begin(m, { sides, picks, versus: !alone && !m.isDungeon });
  }
  stats.tick(dt, fighters);
}

function endMatch() {
  stats.flush();
  stats.match = null;
  restorePauseController();
  if (game.tutorial) { game.tutorial.dispose(); game.tutorial = null; }
  if (game.challenge) { game.challenge.dispose(); game.challenge = null; }
  game.tutorialEnded = false;
  if (game.match) game.match.dispose();
  game.match = null;
  for (const p of input.players) { p.cpu = null; p.setVirtual(null); }
  input.teamMode = false;
  game.pausedBy = 0;
}

function suspendPauseController(owner) {
  if (game.pauseController) return;
  const player = input.players[owner];
  if (!player || (!player.cpu && !player._virtual)) return;
  game.pauseController = { player, cpu: player.cpu, virtual: player._virtual };
  player.cpu = null;
  player.setVirtual(null);
  player._prevHeld = { ...player._prevHeld, start: true };
  player.menu = { up: false, down: false, left: false, right: false };
  player.pressed = {};
}

function restorePauseController() {
  const paused = game.pauseController;
  if (!paused) return;
  paused.player.cpu = paused.cpu;
  paused.player.setVirtual(paused.virtual);
  game.pauseController = null;
}

// Controladores de cada lado conforme o modo
function setupControllers(match) {
  const kind = game.mode.kind;
  const [p1, p2] = input.players;
  p1.cpu = kind === 'cvc' ? new CpuController({ level: SETTINGS.cpuLevel }) : null;
  const floor = kind === 'tower' ? game.towerRun.floors[game.towerRun.floor] : null;
  if (kind === 'tournament') {
    const [h1, h2] = game.mode.humans;
    p1.cpu = h1 ? null : new CpuController({ level: SETTINGS.cpuLevel });
    p2.cpu = h2 ? null : new CpuController({ level: SETTINGS.cpuLevel });
    if (p1.cpu) p1.cpu.attach(match.fighters[0]);
    if (p2.cpu) p2.cpu.attach(match.fighters[1]);
    return;
  }
  const level = floor ? floor.level : SETTINGS.cpuLevel; // TORRE: a dificuldade é do andar
  p2.cpu = kind === 'cpu' || kind === 'cvc' || kind === 'tower' ? new CpuController({ level }) : null;
  if (kind === 'training' || kind === 'tutorial' || kind === 'challenge') p2.setVirtual({ moveX: 0, moveY: 0, held: {} }); // o alvo fica parado (muda na pausa)
  if (p1.cpu) p1.cpu.attach(match.fighters[0]);
  if (p2.cpu) p2.cpu.attach(match.fighters[1]);
  // TORRE: o vilão do topo vem fortalecido só para essa luta (mais vida, bate mais, apanha menos)
  if (floor && floor.buff) {
    const f = match.fighters[1];
    f.maxHealth = Math.round(f.maxHealth * floor.buff.hp);
    f.health = f.maxHealth;
    const e = f.cpuEdge || { dealt: 1, taken: 1 };
    f.cpuEdge = { dealt: e.dealt * floor.buff.dealt, taken: e.taken * floor.buff.taken };
  }
}

// comportamento do alvo no treino
function applyDummy() {
  const m = game.match;
  if (!m || !m.training) return;
  const p2 = input.players[1];
  const mode = m.trainingOpts.dummy;
  p2.cpu = mode === 'cpu' ? new CpuController({ level: SETTINGS.cpuLevel }) : null;
  if (p2.cpu) { p2.setVirtual(null); p2.cpu.attach(m.fighters[1]); }
  else p2.setVirtual({ moveX: 0, moveY: 0, held: mode === 'block' ? { block: true } : {} });
}

// TORRES: menu das 8 torres → torre em 3D (a câmera sobe até o topo) → lutador (fixo) → dificuldade → andares
function towerArenas() {
  return ARENA_ORDER.filter((id) => ARENAS[id].available);
}

// quem ainda está bloqueado na Torre → o que fazer para liberar
function towerLocked() {
  const data = loadRoster(ROSTER);
  return new Map(ROSTER.filter((c) => !isFree(data, c.id)).map((c) => [c.id, t('tower.char_locked', { v: cpuLabel(needOf(c)) })]));
}

// venceu a luta do andar da vez: o nome de quem foi liberado, ou null
function towerFree() {
  const run = game.towerRun;
  const { def } = run.floors[run.floor];
  if (!freeByWin(loadRoster(ROSTER), ROSTER, def, run.difficulty)) return null;
  run.freed.push(def.name);
  return def.name;
}

function closeTowerStage() {
  if (game.towerStage) { game.towerStage.dispose(); game.towerStage = null; }
}

function toTowerMenu(index = 0) {
  endMatch();
  setOverlay(null, null);
  closeTowerStage();
  game.towerRun = null;
  const towers = TOWERS.map((tw, i) => {
    const best = bestDifficulty(tw.id);
    return {
      color: tw.color,
      floorCount: towerFloorCount(tw),
      title: tw.gauntlet ? t('tower.babel') : t('tower.name', { n: tw.numeral }),
      villain: tw.boss ? getForm(tw.boss).name : tw.tema,
      unlocked: isTowerUnlocked(i),
      best: best ? cpuLabel(best) : null,
    };
  });
  const data = loadRoster(ROSTER);
  setScreen('towers', new TowerSelectScreen(screens, {
    towers, index,
    roster: { free: ROSTER.filter((c) => isFree(data, c.id)).length, total: ROSTER.length },
    titles: TITLES.map((id) => ({ name: t(`tower.title.${id}`), won: Number.isInteger(data.titles[id]) })),
  }));
}

// entrou numa torre: sorteia os andares e o vilão desta subida e mostra a câmera subindo
function openTower(index) {
  const tower = TOWERS[index];
  const seed = Date.now();
  const boss = pickBoss(tower, seed);
  game.towerIndex = index;
  game.towerRun = buildTower({ tower, player: null, roster: poolOf(tower, ROSTER), getForm, arenas: towerArenas(), difficulty: 'normal', seed, boss });
  closeTowerStage();
  game.towerStage = new TowerStage({ color: tower.color, floors: game.towerRun.floors.length - 1 });
  game.towerStage.setFloors(game.towerRun.floors, portraits, !tower.gauntlet);
  game.towerStage.setProgress(-1);
  game.towerStage.intro();
  toTowerView('intro');
}

function toTowerView(mode, extra = {}) {
  endMatch();
  setOverlay(null, null);
  const run = game.towerRun;
  const stage = game.towerStage;
  const tower = run.tower;
  if (mode === 'map') { stage.setProgress(run.floor); stage.focus(run.floor >= run.floors.length - 1 ? stage.n : run.floor); }
  else if (mode === 'done') { stage.setProgress(run.floors.length, true); stage.focus(null); }
  else if (mode === 'diff') stage.focus(stage.n);
  else if (stage.introDone) stage.focus(null);
  setScreen('towerview', new TowerScreen(screens, {
    mode, run, stage, portraits, cpuLabel,
    difficulties: TOWER_DIFFICULTIES,
    best: bestDifficulty(tower.id),
    left: (d) => leftFor(loadRoster(ROSTER), tower.gauntlet ? ROSTER.filter((c) => run.floors.some((f) => f.def.id === c.id)) : poolOf(tower, ROSTER), d),
    pool: (tower.gauntlet ? [] : poolOf(tower, ROSTER)).map((c) => ({ id: c.id, name: c.name, free: isFree(loadRoster(ROSTER), c.id) })),
    ...extra,
  }));
}

// escolheu a dificuldade: monta os andares com ela (o mesmo vilão; os adversários são os que ela pode liberar)
function startTowerRun(difficulty) {
  const old = game.towerRun;
  const data = loadRoster(ROSTER);
  game.towerRun = buildTower({ tower: old.tower, player: old.player, roster: poolOf(old.tower, ROSTER), getForm, arenas: towerArenas(), difficulty, seed: old.seed, boss: old.boss, frees: (def) => wouldFree(data, ROSTER, def, difficulty) });
  game.towerRun.freed = [];
  game.towerStage.setFloors(game.towerRun.floors, portraits);
  toTowerView('map');
}

// venceu o andar: sobe (no topo: guarda a dificuldade zerada e talvez destrave a próxima torre)
function towerWin() {
  const run = game.towerRun;
  run.floor++;
  if (run.floor < run.floors.length) { toTowerView('map'); return; }
  const i = game.towerIndex;
  const nextWasOpen = i + 1 >= TOWERS.length || isTowerUnlocked(i + 1);
  const newBest = saveTowerClear(run.tower.id, run.difficulty);
  const unlockedNext = !nextWasOpen && isTowerUnlocked(i + 1) ? TOWERS[i + 1].numeral : null;
  const { coins, title } = rewardClear(loadRoster(ROSTER), run);
  toTowerView('done', { newBest, unlockedNext, prize: { coins, title: title && t(`tower.title.${title}`), freed: run.freed } });
}

function startTowerFloor() {
  const f = game.towerRun.floors[game.towerRun.floor];
  game.pick = { p1: game.towerRun.player, p2: f.def };
  game.arenaId = f.arenaId;
  startMatch();
}

// TORNEIO (local): montagem → cada humano escolhe (CPU sorteia) → chave → lutas com humano → campeão
function toTourSetup(focus = null) {
  endMatch();
  setOverlay(null, null);
  if (!game.tourCfg) {
    const slot = (type) => ({ type, defs: null });
    game.tourCfg = { team: false, stage: 'random', slots: [slot('human'), slot('cpu'), slot('cpu'), slot('cpu'), slot('empty'), slot('empty'), slot('empty'), slot('empty')] };
  }
  const stages = [{ id: 'random', name: t('ui.random') }, ...ARENA_ORDER.filter((id) => ARENAS[id].available).map((id) => ({ id, name: ARENAS[id].name }))];
  setScreen('tsetup', new TournamentSetupScreen(screens, { audio, cfg: game.tourCfg, stages, portraits, focus }));
}

// escolher o lutador de uma vaga direto na montagem (humano ou CPU)
function pickTourSlot(i) {
  const names = game.screen.names();
  game.tourPickSlot = i;
  game.mode = { kind: 'tournament', cpu: true, team: game.tourCfg.team };
  endMatch();
  setOverlay(null, null);
  setScreen('select', new SelectScreen(screens, { portraits, audio, mode: 'tournament', team: game.tourCfg.team, heading: t('tour.pick', { name: names[i] }) }));
}

function randomDefs(n) {
  const pool = ROSTER.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, n);
}

// COMEÇAR: vagas ocupadas viram participantes; CPU sem escolha sorteia; humano sem escolha escolhe agora
function startTourPicks() {
  const cfg = game.tourCfg;
  let h = 0;
  let c = 0;
  game.tourPeople = cfg.slots.filter((s) => s.type !== 'empty').map((s, i) => {
    const human = s.type === 'human';
    const name = human ? t('tour.player', { n: ++h }) : t('tour.cpu_name', { n: ++c });
    const defs = s.defs && s.defs.length ? s.defs : human ? [] : randomDefs(cfg.team ? 3 : 1);
    return { id: i, name, human, defs };
  });
  game.tourPickSlot = null;
  game.tourQueue = game.tourPeople.filter((p) => !p.defs.length).map((p) => p.id);
  pickNextTour();
}

function pickNextTour() {
  if (!game.tourQueue.length) {
    game.tour = createTournament(game.tourPeople);
    game.tourAutos = new Set();
    toTourBracket();
    return;
  }
  const who = game.tourPeople[game.tourQueue[0]];
  game.mode = { kind: 'tournament', cpu: true, team: game.tourCfg.team };
  endMatch();
  setOverlay(null, null);
  setScreen('select', new SelectScreen(screens, { portraits, audio, mode: 'tournament', team: game.tourCfg.team, heading: t('tour.pick', { name: who.name }) }));
}

// chave do torneio. A próxima luta (em ordem) só de CPU aparece animada (sim) e se resolve sozinha; last = a luta que
// acabou de ser decidida (mostra quem venceu e quem caiu antes de seguir)
function toTourBracket(last = null) {
  endMatch();
  setOverlay(null, null);
  const next = last ? null : nextMatch(game.tour);
  setScreen('tbracket', new TournamentScreen(screens, { tour: game.tour, portraits, next, autos: game.tourAutos, sim: isCpuMatch(game.tour, next), last, cpuFights: game.tourCfg.cpuFights }));
}

// LUTAS DA CPU = RODAR: a luta de verdade (o mesmo motor, CPU × CPU) acelerada atrás de um painel "lutando…" com a vida dos
// dois; no fim volta para a chave mostrando quem venceu (sem a tela de vitória)
const TOUR_RUN_SPEED = 10;
function startTourRun() {
  game.tourRun = true;
  startTourMatch();
}

function tourRunPanel() {
  if (game.tourRunEl) return game.tourRunEl;
  const m = game.tourMatch;
  const P = game.tour.participants;
  const [a, b] = m.swapped ? [P[m.match.b], P[m.match.a]] : [P[m.match.a], P[m.match.b]];
  const side = (p, k) => `<div class="tr-f ${k}" style="--c:${p.defs[0].color}"><img src="${portraits[p.defs[0].id] || ''}" alt=""><b>${p.name}</b><small>${p.defs.map((d) => d.name).join(' · ')}</small><div class="tr-hp"><i></i></div><em class="tr-wins"></em></div>`;
  const e = document.createElement('div');
  e.className = 'screen';
  e.id = 'tourrun';
  e.innerHTML = `<div class="tr-box"><div class="tr-tag">${t('tour.running')}</div>${side(a, 'a')}<div class="tr-vs">VS</div>${side(b, 'b')}<div class="tr-skip">${t('tour.run_skip', { back: 'B/○ · Esc' })}</div></div>`;
  screens.appendChild(e);
  game.tourRunEl = e;
  return e;
}

function updateTourRunPanel() {
  const e = tourRunPanel();
  const fs = game.match.fighters;
  e.querySelectorAll('.tr-hp i').forEach((bar, i) => { bar.style.width = `${Math.max(0, (fs[i].health / fs[i].maxHealth) * 100)}%`; });
  e.querySelectorAll('.tr-wins').forEach((w, i) => { w.textContent = '◆'.repeat(game.match.wins[i]) || ''; });
}

function closeTourRun() {
  game.tourRun = false;
  if (game.tourRunEl) { game.tourRunEl.remove(); game.tourRunEl = null; }
}

function finishTourRun(winnerSide) {
  closeTourRun();
  const m = game.tourMatch;
  const sides = m.swapped ? [m.match.b, m.match.a] : [m.match.a, m.match.b];
  setWinner(game.tour, m.r, m.m, sides[winnerSide]);
  toTourBracket({ r: m.r, m: m.m, winner: sides[winnerSide] });
}

function simTourMatch() {
  const n = nextMatch(game.tour);
  if (!isCpuMatch(game.tour, n)) { toTourBracket(); return; }
  const res = simulateMatch(game.tour, n);
  game.tourAutos.add(`${res.r}:${res.m}`);
  toTourBracket(res);
}

// luta da chave: o humano fica no lado P1 (se só um for humano)
function startTourMatch() {
  const n = nextMatch(game.tour);
  if (!n) return;
  let A = game.tour.participants[n.match.a];
  let B = game.tour.participants[n.match.b];
  const swapped = !A.human && B.human;
  if (swapped) [A, B] = [B, A];
  const team = game.tourCfg.team;
  game.tourMatch = { ...n, swapped, names: [A.name, B.name] };
  game.mode = { kind: 'tournament', cpu: !(A.human && B.human), team, humans: [A.human, B.human] };
  game.pick = { p1: A.defs[0], p2: B.defs[0], teams: team ? [A.defs, B.defs] : null };
  const avail = ARENA_ORDER.filter((id) => ARENAS[id].available);
  game.arenaId = game.tourCfg.stage === 'random' ? avail[Math.floor(Math.random() * avail.length)] : game.tourCfg.stage;
  startMatch();
}

// terminou a luta: o vencedor sobe na chave; as próximas lutas seguem em ordem na chave
function tourMatchDone(winnerSide) {
  const m = game.tourMatch;
  const sides = m.swapped ? [m.match.b, m.match.a] : [m.match.a, m.match.b];
  setWinner(game.tour, m.r, m.m, sides[winnerSide]);
  toTourBracket();
}

function toConfig() {
  endMatch();
  setOverlay(null, null);
  setScreen('config', new BattleConfigScreen(screens, { audio, mode: game.mode.kind }));
}

// só quem pausou (game.pausedBy) navega no menu e despausa
function openPause(by = game.pausedBy) {
  game.pausedBy = by;
  suspendPauseController(by);
  audio.stopAllLoops();
  const tut = game.tutorial;
  const ch = game.challenge;
  const tr = !tut && !ch && game.match && game.match.training ? game.match.trainingOpts : null;
  const dungeon = game.match && game.match.isDungeon;
  soltarMouse(); // câmera livre: solta o mouse para o menu
  setOverlay('pause', new MenuScreen(screens, {
    audio,
    title: tut ? t('menu.tutorial') : ch ? t('training.challenge') : tr ? t('menu.training') : t('pause.title'),
    subtitle: tr ? t('pause.training_sub') : t('pause.sub', { n: by + 1 }),
    owner: by,
    options: [
      { id: 'resume', label: t('pause.resume') },
      ...(tut ? [
        { id: 'tut_skip', label: t('pause.tut_skip') },
        { id: 'rematch', label: t('pause.tut_restart') },
      ] : []),
      ...(ch ? [
        { id: 'ch_demo', label: t('ch.show') },
        { id: 'ch_next', label: t('ch.next') },
        { id: 'ch_prev', label: t('ch.prev') },
      ] : []),
      ...(tr ? [
        { id: 'tr_life', label: () => t('pause.tr_life', { v: t({ regen: 'pause.regen', infinite: 'pause.infinite', normal: 'pause.normal' }[tr.life]) }) },
        { id: 'tr_energy', label: () => t('pause.tr_energy', { v: t(tr.energy ? 'pause.infinite' : 'pause.normal') }) },
        { id: 'tr_cd', label: () => t('pause.tr_cd', { v: t(tr.noCooldown ? 'pause.no_wait' : 'pause.normal_pl') }) },
        { id: 'tr_dummy', label: () => t('pause.tr_dummy', { v: tr.dummy === 'cpu' ? 'CPU' : t(tr.dummy === 'block' ? 'pause.blocking' : 'pause.still') }) },
        { id: 'tr_reset', label: t('pause.tr_reset') },
      ] : []),
      { id: 'commands', label: t('pause.commands') },
      ...(tut || ch || dungeon ? [] : [{ id: 'time', label: timeLabel }, { id: 'rematch', label: t('pause.restart') }]),
      dungeon ? { id: 'pve_quit', label: game.net ? 'SAIR DA EXPEDIÇÃO ONLINE' : 'SAIR DA DUNGEON (A TENTATIVA FICA SALVA)' } : game.mode.kind === 'tower' ? { id: 'tower_quit', label: t('tower.quit') } : game.mode.kind === 'tournament' ? { id: 'tour_quit', label: t('tour.quit') } : { id: 'select', label: tut ? t('pause.other_char') : t('ui.char_select') },
      { id: 'main', label: t('ui.main_menu') },
    ],
  }));
}

// Atalho de testes: partida completa pelo fluxo real (carregamento, falas, vitória)
//   await __game.devStart({ kind: 'cpu', team: true, picks: [['dante','joui','arthur'], ['kaiser','aghata','gal_sal']], arenaId: 'ferro_velho' })
game.devStart = async ({ kind = 'cpu', team = false, picks, arenaId = DEFAULT_ARENA }) => {
  const byId = (id) => ROSTER.find((c) => c.id === id);
  const teams = picks.map((l) => (Array.isArray(l) ? l : [l]).map(byId));
  game.mode = { kind, cpu: kind !== 'pvp', team };
  game.pick = { p1: teams[0][0], p2: teams[1][0], teams: team ? teams : null };
  game.arenaId = arenaId;
  setOverlay(null, null);
  if (game.screen) { game.screen.dispose(); game.screen = null; }
  await startMatch();
  return game.match;
};

// Atalho de desenvolvimento: abre a seleção de personagens direto (__game.toSelect('cpu'))
game.toSelect = (kind = 'cpu', team = false) => { game.mode = { kind, cpu: kind !== 'pvp', team }; toSelect(); };

// Teste do online sem a internet: __game.devNet(sessão já conectada) — ver tests/ (dois navegadores via BroadcastChannel)
game.devNet = (session, opts) => startNet(session, opts);
// Atalho de desenvolvimento: await __game.load(['joui', 'gal_sal']); __game.quick('joui', 'gal_sal', true)
game.load = (ids, arenaId = DEFAULT_ARENA) => Promise.all([ensureModels(modelsFor(ids.map((id) => ROSTER.find((c) => c.id === id)))), ensureArena(arenaId)]);
game.quick = (a, b, cpu = false, arenaId = DEFAULT_ARENA, dialogue = false) => {
  setOverlay(null, null);
  if (game.screen) { game.screen.dispose(); game.screen = null; }
  endMatch();
  game.mode = { kind: cpu ? 'cpu' : 'pvp', cpu };
  game.pick = { p1: ROSTER.find((c) => c.id === a), p2: ROSTER.find((c) => c.id === b) };
  game.arenaId = arenaId;
  const match = new Match({ renderer, audio, input, hud, mode: game.mode.kind, defs: [game.pick.p1, game.pick.p2], arenaId, onEnd: () => {}, dialogue });
  setupControllers(match);
  game.match = match;
  game.state = 'fight';
  match.beginIntro();
  return match;
};

// OUTRO LADO (modo PvE): hub, escolha, dungeon e resultado (pve/flow.js)
const pve = createPveFlow({ game, screens, audio, input, hud, renderer, portraits, setScreen, setOverlay, endMatch, toMainMenu, toSelect, openOnline, notify: (s) => netToast(s), startNetPve: (s) => startNet(s, { pve: true }), leaveOnlinePve: () => { if (game.pveNet) { game.pveNet.leave(); game.pveNet = null; } } });
game.pve = pve;

window.addEventListener('pointerdown', () => audio.unlock());
window.addEventListener('keydown', () => audio.unlock());
// girar / redimensionar (no iPhone com o jogo instalado, o tamanho de verdade vem de core/viewport.js)
watchViewport(() => {
  const { w, h } = viewSize();
  applyResolution();
  for (const cam of [game.match && game.match.world.camera]) {
    if (!cam) continue;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  if (game.match) game.match.world.layoutVictoryLineup();
  if (game.explorer) game.explorer.resize(w, h);
  placeVictoryLabels();
  if (game.touch) game.touch.layout();
});

// nomes da equipe vencedora embaixo de cada modelo (projeta o pé de cada um na tela)
function placeVictoryLabels() {
  const w = game.match && game.match.world;
  if (!w || !w.victoryActors || !game.overlay || !game.overlay.placeLabels) return;
  w.camera.updateMatrixWorld();
  const pts = [];
  for (const a of w.victoryActors) {
    const v = a.rig.root.position.clone().setY(-0.05).project(w.camera);
    pts[a.index] = { x: (v.x * 0.5 + 0.5) * viewSize().w, y: (-v.y * 0.5 + 0.5) * viewSize().h + 6 };
  }
  game.overlay.placeLabels(pts);
}

const clock = new THREE.Timer(); // THREE.Clock foi descontinuado na r183
clock.connect(document); // a aba em segundo plano não acumula um dt gigante ao voltar

// contador de desempenho de dev (dev/perf.js): ?perf na URL ou F8 no `npm run dev` — carregado só quando pedido
let perf = null;
const perfScene = () => (game.match && game.match.world ? game.match.world.scene : null);
const loadPerf = () => import('./dev/perf.js').then((mod) => { perf = perf || mod.createPerf(renderer, perfScene); });
if (new URLSearchParams(location.search).has('perf')) loadPerf();
if (import.meta.env.DEV && new URLSearchParams(location.search).get('fase') === 'floresta') import('./dev/floresta.js').then((m) => m.jogar()); // a fase escondida, com o save travado
if (import.meta.env.DEV && new URLSearchParams(location.search).has('serie')) setTimeout(() => import('./dev/floresta.js').then((m) => m.serie()), 6000); // o robô em várias dificuldades
if (import.meta.env.DEV) addEventListener('keydown', (e) => { if (e.code === 'F8') { if (perf) perf.toggle(); else loadPerf(); } });
function frame(now) {
  // LIMITE DE QUADROS (OPÇÕES; 60 de fábrica): antes o PC desenhava tudo o que o monitor pedia — num de 144 Hz, mais que o
  // dobro do trabalho, com a placa de vídeo no máximo num jogo que não ganha nada com isso
  if (now && !pacer.due(now, SETTINGS.fps)) { requestAnimationFrame(frame); return; }
  clock.update(now);
  const dt = clock.getDelta();
  // um erro num quadro não pode parar o laço: antes, uma exceção no tick() pulava o requestAnimationFrame e o jogo
  // CONGELAVA de vez (P0 travamentos, 2026-11-06). O erro continua no console (uma vez por mensagem), não é escondido.
  try {
    if (game.net) netPump(dt);
    else tick(Math.min(1 / 30, dt));
  } catch (e) {
    reportFrameError(e);
  }
  // o desenho fica fora do try da lógica: um erro na lógica não pode deixar a imagem parada (2026-11-07)
  try {
    // tela de vitória: a câmera se mexe (World.updateVictoryCam), os nomes acompanham
    if (game.match && game.match.world && game.match.world.victoryCam) placeVictoryLabels();
    render();
  } catch (e) {
    reportFrameError(e);
  }
  if (perf) perf.update(dt);
  if (SETTINGS.graphics === 'auto' && game.state === 'fight' && game.match) {
    if (game.match !== adaptedMatch) { adaptedMatch = game.match; const s = adaptive.step; adaptive.begin(); if (adaptive.step !== s) applyResolution(); }
    if (!document.hidden && adaptive.frame(dt, Math.max(1 / (SETTINGS.fps || 60), 1 / Math.max(30, pacer.best)))) applyResolution();
  }
  requestAnimationFrame(frame);
}

let adaptedMatch = null; // a luta que a qualidade automática está medindo
const frameErrors = new Set();
function reportFrameError(e) {
  const key = String(e && e.message || e);
  if (frameErrors.has(key)) return;
  frameErrors.add(key);
  console.error('Erro no quadro do jogo (o laço continua):', e);
}

// ---------------------------------------------------------------- PARTIDA LAN (ver net/NetSession.js)
const NET_STEP = 1 / 60;
const nativeRandom = Math.random;
let netBadge = null;

// comandos locais de um quadro de rede (o Esc do teclado volta nos menus e só pausa na luta, como fora da LAN)
function packLocal() {
  const d = input.readLocal();
  const held = { ...d.held };
  if (d.escape && game.state !== 'fight') { held.start = false; held.physical = true; }
  // um toque na tela por quadro (código da tela + nº da tela em que foi tocado): ver Screens.js NET_UI
  const tap = game.netTaps && game.netTaps.length ? game.netTaps.shift() : 0;
  return packInput(d.mx, d.my, held, (game.netLoaded ? 1 : 0) | (tap << 1), d.look);
}

// aplica os toques que vieram no quadro sincronizado (dos dois jogadores), na tela que está aberta
function applyNetTaps() {
  const target = ['pause', 'result', 'commands'].includes(game.state) ? game.overlay : game.screen;
  input.netFrame.forEach((v, slot) => {
    const t = v.flags >> 1;
    if (!t || !target || !target.netTap) return;
    if ((t >> 10) !== game.uiSeq) return; // tocado numa tela que já fechou
    target.netTap(t & 1023, slot);
  });
}

// resumo do estado da luta para conferir a sincronia
function netHash() {
  const m = game.match;
  let s = game.state + '|';
  if (m && m.fighters) for (const f of m.fighters) s += [f.def.id, f.state, f.pos.x.toFixed(2), f.pos.z.toFixed(2), Math.round(f.health), Math.round(f.energy)].join(',') + ';';
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h;
}
function netSnapshot() {
  const m = game.match;
  if (!m || !m.fighters) return null;
  return m.fighters.map((f) => ({ id: f.def.id, p: f.pos.toArray(), v: f.vel.toArray(), yaw: f.yaw, hp: f.health, en: f.energy, dg: f.dodges, cd: { ...f.cooldowns } }));
}
function netApplyFix(snap) {
  const m = game.match;
  if (!snap || !m || !m.fighters) return;
  m.fighters.forEach((f, i) => {
    const s = snap[i];
    if (!s || s.id !== f.def.id) return;
    f.pos.fromArray(s.p);
    f.vel.fromArray(s.v);
    f.yaw = s.yaw;
    f.health = s.hp;
    f.energy = s.en;
    f.dodges = s.dg;
    Object.assign(f.cooldowns, s.cd);
  });
}

function netPump(realDt) {
  const net = game.net;
  if (net.closed) { endNet(net.closeReason || 'A partida LAN terminou.'); return; }
  // quem está à frente do outro anda um pouco mais devagar (sincronia de relógio; ver NetSession.pace)
  net.acc = Math.min(net.acc + realDt * net.pace(), 0.2);
  // quem ASSISTE e está atrás (acabou de entrar: refaz a sessão desde o começo) anda até 40 quadros por desenho
  const watch = net.role === 'watch';
  const catchUp = watch && net.behind() > 20;
  const maxSteps = catchUp ? 40 : 6;
  if (catchUp) net.acc = Math.max(net.acc, NET_STEP * maxSteps);
  let n = 0;
  while (net.acc >= NET_STEP && n < maxSteps) {
    // espectador: espera os próprios modelos carregarem antes de seguir (quem joga já começou a luta)
    if (watch && game.state === 'loading' && !game.netLoaded) { net.acc = Math.min(net.acc, NET_STEP); break; }
    net.fill(packLocal);
    if (!net.ready()) { net.waiting += realDt; break; }
    net.waiting = 0;
    input.netFrame = net.take().map(unpackInput);
    Math.random = game.simRandom; // a simulação usa o sorteio com semente (igual nos dois computadores)
    try { tick(NET_STEP); } finally { Math.random = nativeRandom; }
    if (net.role !== 'host') while (net.fixes.length) netApplyFix(net.fixes.shift());
    if (game.net) net.afterTick(netHash, netSnapshot);
    net.acc -= NET_STEP;
    n++;
    if (!game.net) return;
  }
  if (game.liveRoom) game.liveRoom.watchers = net.watchers.length; // a lista de SALAS mostra quantos assistem
  if (netBadge) {
    const wait = net.waiting > 0.4 && !watch;
    netBadge.classList.toggle('wait', wait);
    const eyes = net.watchers.length ? ` · 👁 ${net.watchers.length}` : '';
    netBadge.textContent = watch
      ? `👁 ${t('net.watching')} · ${net.names[0]} × ${net.names[1]} · ${net.behind() > 60 ? t('net.syncing') : t('net.leave_watch')}`
      : wait ? t('net.waiting') : `ONLINE · ${net.names[0]} × ${net.names[1]} · ${net.ping} ms · ${t('net.delay')} ${net.delay}${eyes}${net.desyncs ? ` · ${t('net.resynced')}` : ''}`;
  }
}

// depuração: um passo de rede manual (aba em segundo plano não roda o requestAnimationFrame)
game.netPumpOnce = () => { if (game.net) netPump(NET_STEP); };

function netToast(text) {
  const old = document.getElementById('net-toast');
  if (old) old.remove();
  const t = document.createElement('div');
  t.id = 'net-toast';
  t.textContent = tAlert(text);
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 4500);
}

// conectou: os dois começam do mesmo estado (seleção de personagens P1 × P2) e daqui em diante andam juntos
// pve: a EXPEDIÇÃO ONLINE do Outro Lado (os dois na mesma mansão, cada um com a própria câmera no próprio monitor)
function startNet(session, { pve: pveRun = false } = {}) {
  game.net = session;
  game.pveNet = null;
  game.netSettings = { ...SETTINGS };
  Object.assign(SETTINGS, session.settings || {});
  game.simRandom = seededRandom(session.seed);
  netMemory(true);
  input.netSlot = session.slot;
  input.time = 0;
  for (const p of input.players) {
    p.cpu = null;
    p.setVirtual(null);
    p._prevHeld = {};
    p._prevDir = {};
    p.pressTime = {};
    p.held = {};
    p.pressed = {};
  }
  document.body.classList.add('netplay');
  game.netTaps = [];
  game.uiSeq = 0; // os dois aparelhos contam as telas a partir daqui (igual nos dois)
  NET_UI.slot = session.slot;
  NET_UI.send = (code) => { if (game.netTaps.length < 4) game.netTaps.push(code | (game.uiSeq << 10)); };
  // espectador: os toques e botões daqui não mandam nada; o selo no alto vira o botão de SAIR
  const watching = session.role === 'watch';
  if (watching) NET_UI.send = () => {};
  document.body.classList.toggle('spectating', watching);
  setLabelNetplay(true);
  hud.names = session.names.slice();
  netBadge = document.createElement('div');
  netBadge.id = 'net-badge';
  if (watching) netBadge.addEventListener('click', () => { if (game.net && game.net.role === 'watch') endNet(null, true); });
  document.body.appendChild(netBadge);
  game.mode = pveRun ? { kind: 'pve', cpu: false, team: false, coop: true, net: true } : { kind: 'pvp', cpu: false, team: false, net: true };
  game.lastSelect = null;
  game.arenaId = null;
  game.pausedBy = 0;
  game.menuGuard = 0;
  audio.play('confirm');
  if (pveRun) pve.beginOnline(session);
  else toSelect();
}

function endNet(reason, byMe = false) {
  const net = game.net;
  const wasPve = game.mode && game.mode.kind === 'pve';
  game.net = null;
  netMemory(false);
  // a conexão caiu com a partida já montada e esperando o outro: desmonta (senão fica na memória)
  if (game.netLoaded && game.netLoaded.dispose) { try { game.netLoaded.dispose(); } catch (e) { console.warn(e); } }
  game.netLoaded = null;
  input.netFrame = null;
  input.netSlot = undefined;
  NET_UI.send = null;
  game.netTaps = null;
  if (net) { if (byMe) net.leave(); else net.close(); }
  if (game.netSettings) { Object.assign(SETTINGS, game.netSettings); game.netSettings = null; }
  document.body.classList.remove('netplay', 'spectating');
  if (game.liveLobby) { game.liveLobby.stop(); game.liveLobby = null; game.liveRoom = null; }
  setLabelNetplay(false);
  hud.names = null;
  if (netBadge) { netBadge.remove(); netBadge = null; }
  if (reason) netToast(reason);
  if (wasPve) { endMatch(); setOverlay(null, null); pve.toEntry(); } else toMainMenu();
}

window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && game.net && game.net.role === 'watch') endNet(null, true); });

// tela ONLINE / LAN (antes de conectar: roda fora da sincronia) + lista de salas abertas (Lobby)
// mode 'pve': as salas do OUTRO LADO (pedido do dono, 2026-11-06), separadas das salas de luta
function openOnline(mode = 'versus') {
  const scr = new LanScreen(screens, { mode });
  game.lanMode = mode;
  setScreen('lan', scr);
  if (game.lobby) game.lobby.stop();
  game.lobby = new Lobby({ onRooms: (list) => { if (game.screen === scr) scr.setRooms((list || []).filter((r) => (r.mode || 'versus') === mode)); } });
  game.lobby.start();
}

function leaveOnline() {
  if (game.lanPending) { game.lanPending.close('cancelado'); game.lanPending = null; }
  if (game.lobby) { game.lobby.stop(); game.lobby = null; }
}

function updateLan() {
  const scr = game.screen;
  const c = scr.update(input);
  const cancelPending = () => {
    if (game.lanPending) { game.lanPending.close('cancelado'); game.lanPending = null; }
    if (game.lobby && game.lanRoom) { game.lobby.remove(game.lanRoom); game.lanRoom = null; }
  };
  if (c === 'move') audio.play('select');
  else if (c === 'refresh') { audio.play('select'); if (game.lobby) game.lobby.refresh(); }
  else if (c === 'back') { leaveOnline(); audio.play('select'); if (scr.mode === 'pve') pve.toPlayers(); else toMainMenu(); } // voltar da sala online: QUEM VAI JOGAR?
  else if (c === 'cancel') { cancelPending(); audio.play('select'); }
  else if (c && (c.act === 'host' || c.act === 'join' || c.act === 'watch')) {
    audio.play('confirm');
    cancelPending();
    const ticket = {};
    game.lanTicket = ticket;
    const settings = scr.mode === 'pve' ? { mode: 'pve' } : { timer: SETTINGS.timer, rounds: SETTINGS.rounds };
    const onSession = (s) => { game.lanPending = s; };
    const p = c.act === 'host'
      ? NetSession.host({
        name: scr.name, password: c.password, settings, onSession,
        onCode: (code) => {
          if (game.lanTicket !== ticket || game.screen !== scr) return;
          scr.showCode(code);
          if (c.isPublic && game.lobby) { game.lanRoom = code; game.lobby.announce({ code, name: scr.name, locked: !!c.password, mode: scr.mode }); }
        },
      })
      : c.act === 'watch' ? NetSession.watch(c.code, { name: scr.name, password: c.password, onSession })
        : NetSession.join(c.code, { name: scr.name, password: c.password, onSession });
    p.then((session) => {
      if (game.lanTicket !== ticket || game.screen !== scr || session.closed) { session.close(); return; }
      game.lanPending = null;
      game.lanRoom = null;
      leaveOnline();
      // a sala e o modo precisam bater (o código de uma sala de luta na tela do Outro Lado, ou o contrário)
      const roomMode = (session.settings && session.settings.mode) || 'versus';
      if (roomMode !== scr.mode) { session.leave(); scr.fail(scr.mode === 'pve' ? 'Essa sala é de luta, não do Outro Lado.' : 'Essa sala é do Outro Lado: entre por lá.'); return; }
      if (scr.mode === 'pve') { game.pveNet = session; pve.onlineRoom(session); return; }
      // sala pública: continua na lista como AO VIVO, para quem quiser assistir
      if (session.role === 'host' && c.isPublic) {
        game.liveRoom = { code: session.code, name: scr.name, locked: !!c.password, live: true, players: session.names.slice(), watchers: 0 };
        game.liveLobby = new Lobby();
        game.liveLobby.start();
        game.liveLobby.announce(game.liveRoom);
      }
      startNet(session);
    }).catch((err) => {
      if (game.lanTicket !== ticket || game.screen !== scr) return;
      game.lanPending = null;
      if (game.lobby && game.lanRoom) { game.lobby.remove(game.lanRoom); game.lanRoom = null; }
      if (err && err.message === 'cancelado') return;
      scr.fail(tAlert((err && err.message) || 'Não foi possível conectar.'));
    });
  }
}

// Depuração: avança N frames de forma síncrona (útil com a aba em segundo plano)
game.step = (n = 1, dt = 1 / 60) => {
  for (let i = 0; i < n; i++) tick(dt);
  render();
};

// celular/tablet: botões na tela (alimentam o jogador 1)
const touch = touchDevice ? new TouchControls(input) : null;
game.touch = touch;

// app instalável: service worker (site publicado) + como instalar, na tela inicial
registerPWA();
const installHint = new InstallHint();
const updateHint = new UpdateHint(); // os apps (PC/Android) avisam quando há versão nova no GitHub

// comandos do menu que não precisam dos modelos (o resto espera os downloads)
const MENU_ONLY = new Set(['start', 'back', 'move', 'news', 'options', 'about']);

function tick(dt) {
  if (touch) touch.sync(game.state, !!input.teamMode, game.state === 'mainmenu' && game.screen.menu, game.state === 'fight' && !!game.match && ['entrance', 'dialogue'].includes(game.match.phase), game.match && game.match.fighters ? game.match.fighters[input.netSlot || 0] : null, game.match && game.match.isDungeon ? game.match : null);
  installHint.sync(game.state);
  updateHint.sync(game.state);
  if (game.tutorial) game.tutorial.el.style.display = game.state === 'fight' ? '' : 'none';
  if (game.challenge) game.challenge.el.style.display = game.state === 'fight' && game.match.phase === 'fight' ? '' : 'none';
  input.update(dt);
  if (input.netFrame) applyNetTaps();
  if (input.anyPressed) audio.unlock();

  switch (game.state) {
    case 'title':
    case 'mainmenu': {
      // a tela inicial é uma só: "pressione start" → menu (B volta para o "pressione start")
      if (game.menuGuard > 0) { game.menuGuard -= dt; break; }
      let c;
      if (game.pendingCmd) {
        // esperando o fim dos downloads para abrir o modo escolhido
        if (!booted) {
          if (game.cancelPending || input.players.some((p) => p.pressed.physical)) {
            game.pendingCmd = null;
            boot.unwait();
            audio.play('select');
          }
          game.cancelPending = false;
          break;
        }
        c = game.pendingCmd;
        game.pendingCmd = null;
      } else c = game.screen.update(input);
      game.cancelPending = false;
      // modos precisam dos modelos e cenários: ainda baixando → espera na tela de carregamento
      if (!booted && c && !MENU_ONLY.has(c)) { audio.play('confirm'); game.pendingCmd = c; boot.wait(); break; }
      if (c === 'start') {
        audio.unlock();
        audio.play('confirm');
        game.state = 'mainmenu';
        // versão nova: mostra as NOVIDADES uma vez
        let seen = null;
        try { seen = localStorage.getItem('arena_versao_vista'); } catch { /* sem armazenamento */ }
        if (String(seen) !== String(VERSION)) {
          try { localStorage.setItem('arena_versao_vista', String(VERSION)); } catch { /* sem armazenamento */ }
          setOverlay('news', new ChangelogScreen(screens));
        }
      }
      else if (c === 'news') { audio.play('confirm'); setOverlay('news', new ChangelogScreen(screens)); }
      else if (c === 'profile') { audio.play('confirm'); setOverlay('profile', new ProfileScreen(screens, { roster: ROSTER, portraits })); }
      else if (c === 'explore') { audio.play('confirm'); toExploreStage(); }
      else if (c === 'lan') { audio.play('confirm'); openOnline(); }
      else if (c === 'tournament') {
        audio.play('confirm');
        game.mode = { kind: 'tournament', cpu: true, team: false };
        toTourSetup();
      }
      else if (c === 'pve') { audio.play('confirm'); pve.toEntry(); }
      else if (c === 'tower') {
        audio.play('confirm');
        game.mode = { kind: 'tower', cpu: true, team: false };
        toTowerMenu();
      }
      else if (c === 'back') { audio.play('select'); game.state = 'title'; }
      else if (c === 'move') audio.play('select');
      else if (c && (c.includes(':') || c === 'training' || c === 'tutorial')) {
        audio.play('confirm');
        const [fmt, kind] = c === 'training' || c === 'tutorial' ? ['solo', c] : c.split(':');
        game.mode = { kind, cpu: kind !== 'pvp', team: fmt === 'team' };
        game.lastSelect = null;
        toSelect();
      } else if (c === 'options') {
        audio.play('confirm');
        toOptions();
      } else if (c === 'about') {
        // SOBRE O JOGO / BAIXAR: página à parte (sobre.html), com o "voltar ao jogo"
        audio.play('confirm');
        window.location.href = `${import.meta.env.BASE_URL}sobre.html`;
      }
      break;
    }
    case 'options': {
      const c = game.screen.update(input);
      if (c === 'relabel') toOptions(game.screen.index); // idioma novo: a tela volta traduzida, na mesma linha
      else if (c === 'controls') { const i = game.screen.index; setScreen('controls', new ControlsScreen(screens, { audio })); game.controlsFrom = i; }
      else if (c === 'back') toMainMenu();
      break;
    }
    case 'controls': {
      // TECLAS E BOTÕES: volta para as Opções, na mesma linha
      if (game.screen.update(input) === 'back') toOptions(game.controlsFrom || 0);
      break;
    }
    case 'select': {
      const pick = game.screen.update(input);
      if (pick === 'back') {
        if (game.mode.kind === 'tower' && game.towerRun) toTowerView('intro');
        else if (game.mode.kind === 'pve') pve.selectBack();
        else if (game.mode.kind === 'tournament') { const i = game.tourPickSlot; game.tourPickSlot = null; toTourSetup(i === null || i === undefined ? null : [1 + Math.floor(i / 4), i % 4]); }
        else toMainMenu();
      }
      else if (pick && game.mode.kind === 'tournament') {
        const defs = pick.teams ? pick.teams[0] : [pick.p1];
        audio.play('confirm');
        if (game.tourPickSlot !== null && game.tourPickSlot !== undefined) {
          const i = game.tourPickSlot;
          game.tourCfg.slots[i].defs = defs;
          game.tourPickSlot = null;
          toTourSetup([1 + Math.floor(i / 4), i % 4]);
        } else {
          game.tourPeople[game.tourQueue.shift()].defs = defs;
          pickNextTour();
        }
      }
      else if (pick) {
        game.lastSelect = { cursor: [...game.screen.cursor] };
        game.pick = pick;
        if (game.mode.kind === 'tower') { game.towerRun.player = pick.p1; toTowerView('diff'); }
        else if (game.mode.kind === 'pve') pve.onSelect(pick);
        else if (game.mode.kind === 'challenge' && !challengesOf(pick.p1.id).length) { // o Deus da Morte: nenhum golpe emenda no outro
          netToast(t('ch.none', { name: pick.p1.name }));
          toSelect();
        } else if (game.mode.kind === 'tutorial' || game.mode.kind === 'challenge') {
          // tutorial: direto para a luta, sem configuração nem escolha de cenário
          game.arenaId = DEFAULT_ARENA;
          if (game.mode.kind === 'challenge') game.pick = { ...pick, p2: ROSTER.find((c) => c.id === CHALLENGE_TARGET) };
          startMatch();
        } else toConfig();
      }
      break;
    }
    case 'tsetup': {
      const c = game.screen.update(input);
      if (c === 'move') audio.play('select');
      else if (c === 'denied') audio.play('denied');
      else if (c === 'go') { audio.play('confirm'); startTourPicks(); }
      else if (c && c.startsWith('pick:')) { audio.play('confirm'); pickTourSlot(Number(c.slice(5))); }
      else if (c === 'back') { audio.play('select'); toMainMenu(); }
      break;
    }
    case 'tbracket': {
      const c = game.screen.update(input);
      if (c === 'move') audio.play('select');
      else if (c === 'fight' || c === 'watch') { audio.play('confirm'); startTourMatch(); }
      else if (c === 'run') { audio.play('confirm'); startTourRun(); }
      else if (c === 'quicksim') { audio.play('ready'); simTourMatch(); }
      else if (c === 'clash') audio.play('bladeHit');
      else if (c === 'simdone') { audio.play('ready'); simTourMatch(); }
      else if (c === 'next') toTourBracket();
      else if (c === 'quit' || c === 'done') { audio.play('select'); toMainMenu(); }
      break;
    }
    case 'towers': {
      const c = game.screen.update(input);
      if (c === 'move') audio.play('select');
      else if (c === 'denied') audio.play('denied');
      else if (c === 'back') { audio.play('select'); toMainMenu(); }
      else if (typeof c === 'number') { audio.play('confirm'); openTower(c); }
      break;
    }
    case 'towerview': {
      const c = game.screen.update(input);
      if (!c) break;
      if (c === 'move') audio.play('select');
      else if (c === 'pick' || c === 'reselect') { audio.play('confirm'); game.lastSelect = null; toSelect(); }
      else if (c.startsWith('diff:')) { audio.play('confirm'); startTowerRun(c.slice(5)); }
      else if (c === 'fight') { audio.play('confirm'); startTowerFloor(); }
      else if (c === 'back' || c === 'quit' || c === 'done') { audio.play('select'); toTowerMenu(game.towerIndex || 0); }
      break;
    }
    case 'config': {
      const c = game.screen.update(input);
      if (c === 'back') toSelect();
      else if (c === 'go') toStage();
      break;
    }
    case 'explorestage': {
      const id = game.screen.update(input);
      if (id === 'back') { audio.play('select'); toMainMenu(); }
      else if (id) startExplore(id);
      break;
    }
    case 'explore':
      if (game.explorer && game.explorer.update(dt) === 'exit') { audio.play('select'); toExploreStage(); }
      break;
    case 'stage': {
      const id = game.screen.update(input);
      if (id === 'back') toConfig();
      else if (id) {
        game.arenaId = id;
        startMatch();
      }
      break;
    }
    case 'loading':
      if (game.screen && game.screen.update) game.screen.update(input, dt);
      // LAN: começa quando os dois computadores avisaram que carregaram (o aviso viaja junto com os comandos)
      if (game.net && game.netLoaded && input.netFrame && input.netFrame.every((v) => v.flags & 1)) {
        const m = game.netLoaded;
        game.netLoaded = null;
        if (m.pveStart) m.pveStart(); // Outro Lado online: a dungeon começa no MESMO quadro nos dois
        else beginLoadedMatch(m);
      }
      break;
    case 'lan':
      updateLan();
      break;
    case 'fight':
      // torneio, Lutas da CPU = RODAR: a luta corre acelerada atrás do painel; voltar (B/Esc) pula para o sorteio
      if (game.tourRun) {
        hud.show(false);
        if (input.keyPressedOnce('Escape') || input.players.some((p) => p.humanPressed && (p.humanPressed.block || p.humanPressed.start))) {
          closeTourRun();
          endMatch();
          simTourMatch();
          break;
        }
        for (let k = 0; k < TOUR_RUN_SPEED && game.tourRun && game.match; k++) game.match.update(dt);
        if (game.tourRun && game.match) updateTourRunPanel();
        break;
      }
      const pauser = input.players.findIndex((p) => (!p.cpu && p.pressed.start) || (p.humanPressed && p.humanPressed.start && (p.cpu || p._virtual)));
      // treino: Select reinicia a posição
      if (game.match.training && input.players[0].humanPressed && input.players[0].humanPressed.select) game.match.resetTraining();
      // OUTRO LADO: Select/Back (Tab) abre o menu da tentativa — build, mapa e Diário de Deus (pve/runMenu.js); pausa
      // como o Start. Online não pausa (o outro computador seguiria): lá fica sem o menu
      const runMenuBy = game.match.isDungeon && !game.net && game.match.phase !== 'over' ? input.players.findIndex((p) => !p.cpu && p.pressed.select) : -1;
      if (runMenuBy >= 0 && pauser < 0) {
        game.pausedBy = runMenuBy;
        suspendPauseController(runMenuBy);
        audio.stopAllLoops();
        audio.play('select');
        soltarMouse();
        setOverlay('pause', new PveRunMenu(screens, { audio, dungeon: game.match, owner: runMenuBy }));
        break;
      }
      if (pauser >= 0 && game.match.phase !== 'over') {
        openPause(pauser);
        break;
      }
      if (game.challenge && game.match.phase === 'fight') game.challenge.update(dt);
      game.match.update(dt);
      trackStats(dt);
      if (game.tutorial && game.match.phase === 'fight' && game.tutorial.update(dt) === 'done' && !game.tutorialEnded) {
        game.tutorialEnded = true;
        audio.play('armed');
      }
      break;
    case 'pause':
    case 'result': {
      const choice = game.overlay.update(input);
      if ((choice === 'resume' || choice === 'back') && game.state === 'pause') {
        restorePauseController();
        setOverlay('fight', null);
      } else if (choice && choice.startsWith && choice.startsWith('tr_')) {
        const tr = game.match.trainingOpts;
        if (choice === 'tr_life') tr.life = { regen: 'infinite', infinite: 'normal', normal: 'regen' }[tr.life];
        if (choice === 'tr_energy') tr.energy = !tr.energy;
        if (choice === 'tr_cd') tr.noCooldown = !tr.noCooldown;
        if (choice === 'tr_dummy') { tr.dummy = { still: 'block', block: 'cpu', cpu: 'still' }[tr.dummy]; applyDummy(); }
        if (choice === 'tr_reset') { game.match.resetTraining(); restorePauseController(); setOverlay('fight', null); }
        else { audio.play('select'); game.overlay.render(); }
      } else if (choice === 'commands') {
        // Outro Lado: só os JOGADORES (o inimigo da masmorra é um Devorado/chefe sem lista de golpes; a tela quebrava e
        // ficava presa por cima da luta — dono, 2026-11-14)
        const defs = (game.match.isDungeon && game.match.players ? game.match.players : game.match.fighters).map((f) => f.def);
        setOverlay('commands', new CommandsScreen(screens, { defs, owner: game.pausedBy }));
      } else if (choice === 'ch_demo' || choice === 'ch_next' || choice === 'ch_prev') {
        restorePauseController(); // antes: pausou no meio de uma demonstração
        if (choice === 'ch_demo') game.challenge.demo();
        else { game.challenge.go(game.challenge.i + (choice === 'ch_next' ? 1 : -1)); game.match.resetTraining(true); }
        setOverlay('fight', null);
      } else if (choice === 'tut_skip') {
        if (game.tutorial) game.tutorial.skip();
        restorePauseController();
        setOverlay('fight', null);
      } else if (choice === 'time') {
        cycleSetting('timer', TIMER_OPTIONS);
        game.overlay.render();
      } else if (choice === 'tour_next') {
        tourMatchDone(game.tourMatch.winner ?? 0);
      } else if (choice === 'tour_quit') {
        toMainMenu();
      } else if (choice === 'tower_next') {
        towerWin();
      } else if (choice === 'pve_quit') {
        restorePauseController();
        setOverlay('fight', null);
        pve.quit();
      } else if (choice === 'tower_quit') {
        toTowerMenu(game.towerIndex || 0);
      } else if (choice === 'rematch') {
        startMatch();
      } else if (choice === 'select') {
        toSelect();
      } else if (choice === 'stage') {
        toStage();
      } else if (choice === 'main') {
        toMainMenu();
      }
      if (game.state === 'result' && game.match) game.match.update(dt);
      break;
    }
    case 'commands':
      if (game.overlay.update(input) === 'back') openPause();
      break;
    case 'news':
    case 'profile':
      if (game.overlay.update(input) === 'back') {
        audio.play('select');
        setOverlay('mainmenu', null);
        game.menuGuard = 0.25; // o botão que fechou as novidades não pode valer também no menu
      }
      break;
    default:
      pve.update(game.state);
      break;
  }
}

// celular deitado: a seleção não tem espaço para os lutadores em 3D no meio (eles apareciam atrás das grades)
const PHONE_LANDSCAPE = window.matchMedia('(max-height: 520px) and (max-width: 760px)');

// SOMBRAS A 30 POR SEGUNDO (2026-12-22): o mapa de sombra redesenha tudo o que faz sombra (2.100 chamadas em Santo Berço);
// a cada dois quadros ninguém vê a diferença. Cena nova: na hora. Na tela dividida as duas metades usam o mesmo mapa.
let shadowAt = 0;
let shadowScene = null;
function paceShadows() {
  const sm = renderer.shadowMap;
  sm.autoUpdate = false;
  const w = game.match ? game.match.world : game.explorer;
  const now = performance.now();
  if (w !== shadowScene || now - shadowAt > 28) { sm.needsUpdate = true; shadowAt = now; shadowScene = w; }
}

function render() {
  paceShadows();
  if (game.match && (game.state === 'fight' || game.state === 'pause' || game.state === 'result' || game.state === 'commands')) {
    setStaticBg(false);
    game.match.render();
  } else if (game.state === 'explore' && game.explorer) {
    setStaticBg(false);
    game.explorer.render();
  } else if (game.state === 'towerview' && game.towerStage) {
    setStaticBg(false);
    game.towerStage.render(renderer);
  } else if (game.state === 'select' && game.screen && game.screen.stage && !PHONE_LANDSCAPE.matches) {
    setStaticBg(false);
    game.screen.stage.render(renderer); // seleção: lutadores em 3D no centro
  } else {
    setStaticBg(true); // menus: o fundo estático do #backdrop, sem desenhar nada em 3D
    return;
  }
  pinPrograms(renderer); // shader compilado não é apagado: efeito de golpe não recompila (core/programPin.js)
}
requestAnimationFrame(frame);

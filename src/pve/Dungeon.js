// OUTRO LADO — uma dungeon (TODO §4.1): entrar, explorar, os Devorados, o chefe, a recompensa, a porta de saída.
// Faz o papel da Match (mesma interface para o main.js: update, render, dispose, fighters, phase, timer, wins) em cima
// do World de sempre, com DOIS lutadores: o jogador (fighters[0]) e o "inimigo da vez" (fighters[1]) — primeiro os
// Devorados (cópias do lutador do jogador), depois o chefe. Entre um encontro e outro o inimigo fica escondido na próxima
// sala (`lurking`: invisível, sem agir e sem travar a mira). Os Devorados menores são NPCs (combat/npcs.js).
import { storyName } from '../characters/storyName.js';
import { ROSTER } from '../characters/index.js';
import { bossBounty } from './economy.js';
import { BossPressure } from './bossRules.js';
import * as THREE from 'three';
import { COMBAT } from '../config/combat.js';
import { World } from '../game/World.js';
import { Fighter } from '../combat/Fighter.js';
import { CameraRig } from '../camera/CameraRig.js';
import { PlayerInput } from '../input/InputManager.js';
import { buildModel, isModelLoaded } from '../models/index.js';
import { disposeRigResources } from '../models/glbRig.js';
import { CpuController } from '../ai/CpuController.js';
import { DanteClone, BloodZombie, GiantBloodZombie, InkZombie } from '../combat/npcs.js';
import { InkBeast, InkSnake } from '../combat/beasts.js';
import { ZumbiLodo, Vulto, LodoBeast, LodoSnake } from '../combat/lodoBeasts.js';
import { AraraBeast, FelinoBeast, FelinoInfernal, Quibungo, Kerberos } from '../combat/sertaoBeasts.js';
import { KerberosInferno } from './kerberosInferno.js';
import { Assombracao } from '../combat/assombracao.js';
import { SamhainVillage } from './samhain.js';
import { FarmAct, FARM } from './fazenda.js';
import { VilaAct, VILA } from './vila.js';
import { INTERIORS } from './vilaInteriors.js';
import { Casas, placeAt } from './casas.js';
import { createMinas, MinasAct, MINAS } from './minas.js';
import { createBunker, preloadBunker, BunkerAct, BUNKER } from './bunker.js';
import { createLabirinto, LabirintoAct, labChests, labDecoys, labMaze } from './labirinto.js';
import { dishMods, storyBuffs } from './bonuses.js';
import { Luzidio } from '../combat/luzidioFoe.js';
import { Desovada, DESOVADA } from '../combat/desovada.js';
import { AranhaAdulta, ADULTA, AracnasitaFoe } from '../combat/aranhaAdulta.js';
import { DA_MATA, MATA } from '../combat/aranhasMata.js';
import { createFloresta, FlorestaAct } from './floresta.js';
import { CarrierSight } from './carrierSight.js';
import { createCaverna, preloadCaverna, CavernaAct, CAVERNA } from './caverna.js';
const tm3 = (text) => tPhrase('sb3.', text); // as falas do bunker e do Labirinto (pve/bunker.js, pve/labirinto.js)
import { ARENAS, preloadPveArena } from '../arena/index.js';
import { SANTO_BERCO_CAMPO_SURFACES } from '../arena/santoBercoCampo.js';
import { accelerate } from '../render/bvh.js';
import { gradeFor } from '../render/grade.js';
import { LanternRun } from './corredor.js';
import { TreeDefense, TREE } from './arvore.js';
import { SamhainItems } from './itensSamhain.js';
import { SertaoLanterns } from './lamparinas.js';
import { Assist } from '../combat/assists.js';
import { resolveBody, topoObb } from '../combat/positioning.js';
// a marcação das conversas (stageTalk): distância mínima e máxima de quem fala até o NPC, e o espaço entre os do grupo
const TALK_STAGE = { near: 1.7, far: 3.2, gap: 1.1 };
import { distXZ } from '../core/util.js';
import { applyHit } from '../combat/damage.js';
import { RelicFx } from './relicFx.js';
import { DUNGEONS, PVE_DIFFICULTIES, BOSS_DIFF, depthScale, heatScale, diffXp, rollHeal, rollRouteLength, rollExits, rollLock, chestChance, charTune, wavePlan, treePlan, treeWeaken } from './dungeons.js';
import { RoomDoor, Drawer, InteractPrompt, makeArrow, aimArrow } from './roomDoors.js';
import { computeMods, gainXp, rollChoices, chestUpgrades, chestCount, countOf, getUpgrade, rewardChoices, kitUpgrades, slotsOf, FUSIONS, evolutionReady, RARITY, rarityOf } from './upgrades.js';
import { igniteFighter } from '../combat/burn.js';
import { weakenFoe } from '../combat/foeWeak.js';
import { tickSanity } from './cristalPreto.js';
import { torreRoomCables, pulseCables, disposeCables } from './cables.js';
import { devoradoDef, restyleDevorado, copiaOpts } from './devorado.js';
import { Pickup, Chest } from './pickups.js';
import { rollLoot, LOOT_ODDS } from './unlocks.js';
import { Breakable } from './breakables.js';
import { PveHud } from './pveHud.js';
import { Closet, EspreitadorBrain, PeekingCrack, ESPREITADOR_CFG } from './espreitador.js';
import { EspreitadorIntro } from './espreitadorIntro.js';
import { MansionAmbience } from './ambience.js';
import { DegolificadaBrain, DegolificadaIntro } from './degolificada.js';
import espreitadorDef from '../characters/bosses/espreitador.js';
import degolificadaDef from '../characters/bosses/degolificada.js';
import estrangeiroBossDef from '../characters/bosses/estrangeiro.js';
import amigoBossDef from '../characters/bosses/amigo.js';
import estrangeiroDef from '../characters/estrangeiro.js';
import { SpecialStandIn } from './duble.js';
import { PillarRoom } from './pillars.js';
import { EstrangeiroBrain } from './estrangeiro.js';
import { AmigoBrain, growBoss, AMIGO_SIZE, INK_DROP } from './amigo.js';
import { SinoMechanics } from './sino.js';
import { rollMiniboss, RastropodaRoom, BiluStalker } from './alheioMinis.js';
import { MazeRoom } from './maze.js';
import { MazeDark } from './mazeDark.js';
import { InkScreen } from './inkScreen.js';
import { DreadScreen, DREAD } from './dread.js';
import { TvStatic } from './tvStatic.js';
import { SertaoHush, HUSH } from './sertaoHush.js';
import { actionLabel, deviceOf, outroKeys } from '../ui/labels.js';
import { EstrangeiroIntro, RastropodaIntro, BiluIntro } from './torreIntros.js';
import { AmigoInkIntro } from './amigoInkIntro.js';
import { GoldFever, rollFever } from './goldFever.js';
import { CoopRescue, RESCUE, botaoSalvar } from './coopRescue.js';
import { Music } from '../audio/music.js';
import { feedback } from './feedback.js';
import { INGR_ICON, COIN_ICON, XP_ICON } from '../ui/lootIcons.js';
import { pickScene, sceneById, SPEAKERS } from './scenes.js';
import { playerVoice } from '../audio/voices.js';
import { EcoDaFase } from './eco.js';
import { TaskList } from './tasks.js';
import { DialogueBox } from '../ui/DialogueBox.js';
import { t, tl, tPhrase } from '../i18n/index.js';
import { ThiagoAlly } from './thiago.js';
import { soltarMouse } from '../input/mouse.js';

const CHEST_INTERACT_HOLD_TIME = 0.45;
const CHEST_INGR_CHANCE = 0.06; // v6.5.0: era 0.12 ("tá muito fácil de comprar tudo")
// a chance de um baú trazer +1 ingrediente ritualístico (por melhoria que ele sobe)

// a luz que anda com o jogador: atrás dele, na direção da câmera, a `back` m e `height` m de altura — ilumina o que a
// câmera vê sem ficar colada na cabeça (testado no corredor da Escola com o Chris: em cima, a 2,4 m, estourava)
export const LAMP = { intensity: 5, distance: 12, back: 3.5, height: 3.2 };
export function placeLamp(lamp, pos, cam) {
  let dx = cam.x - pos.x;
  let dz = cam.z - pos.z;
  const l = Math.hypot(dx, dz);
  if (l < 1e-3) { dx = 0; dz = 1; } else { dx /= l; dz /= l; }
  lamp.position.set(pos.x + dx * LAMP.back, pos.y + LAMP.height, pos.z + dz * LAMP.back);
  return lamp.position;
}

// AS ROUPAS dos Alheios da Torre (PROPOSTA: gente comum de Varminho que virou hospedeiro; os Homens de Terno com ternos
// de cores diferentes). Cada peça é achada pelo nome do material do .glb e TINGIDA (a textura continua por baixo).
const INTERFLORADO_OUTFITS = [
  {}, // a do cânone: a camisa xadrez marrom e a camiseta clara
  { plaid: 0xc04838 }, // a camisa xadrez vermelha
  { plaid: 0x4a68b8, jeans: 0x8a96a8 }, // a xadrez azul, o jeans desbotado
  { plaid: 0xe09a30, tee: 0xd8d0a8 }, // o colete laranja de obra
  { plaid: 0x3c3c40, tee: 0x8a8a80, jeans: 0x4a5058 }, // tudo escuro
  { plaid: 0x6a9a4a, jeans: 0x7a6a50 }, // a xadrez verde, a calça cáqui
  { plaid: 0xe8e4dc, tee: 0x7a9ab8 }, // a camisa branca de escritório
];
const DOPPEL_OUTFITS = [
  {}, // o terno preto do cânone
  { suit: 0x2a3048 }, // azul-marinho
  { suit: 0x4a4038 }, // marrom
  { suit: 0x5a5a5e, shirt: 0xd8dcc8 }, // cinza
];
const pickOutfit = (list) => list[Math.floor(Math.random() * list.length)];
function dress(m, outfit) {
  if (!m.material || m.userData.isOutline) return;
  const n = m.material.name || '';
  for (const part in outfit) {
    if (!n.includes(part)) continue;
    m.material = m.material.clone();
    m.material.color.setHex(outfit[part]);
    return;
  }
}

const BOSSES = { espreitador: espreitadorDef, degolificada: degolificadaDef, estrangeiro: estrangeiroBossDef, amigo: amigoBossDef };
// os ALHEIOS da Torre da TV Varminho (pve/dungeons.js DUNGEONS.estrangeiro; docs/TORRE-TRANSMISSAO.md): vida de cada um
// (×dificuldade) e a pistola de plasma dos Homens de Terno do kit do Estrangeiro. PROPOSTA: os números (sem bateria).
const ALHEIO_HP = { civil: 140, combatente: 260, monstro: 420, interflorado: 110 };
const DOPPEL_GUN = estrangeiroDef.abilities.find((a) => a.id === 'homensDeTerno');
const NEST = estrangeiroDef.abilities.find((a) => a.id === 'ninhoInterflorados');
const ZOMBIE_HP = { weak: 150, strong: 380 }; // os Zumbis de Sangue da escola (o bombeiro Jorge e os outros)
// os INFECTADOS DA ILHA (Tipora): a vida-base de cada tipo nas ondas e nas invocações do Amigo (PROPOSTA)
const FOE_HP = { desovada: DESOVADA.hp, aranhaAdulta: ADULTA.hp, ...Object.fromEntries(Object.entries(MATA).map(([k, C]) => [k, C.hp])), aracnasita: 2900, luzidio: 130, carenteChefe: 2500, manancial: 520, zumbiLodo: 200, ferreiroChefe: 2300, deusMorteChefe: 3600, mineradorChefe: 2600, labra: 900, succ: 1700, vulto: 110, cobraLodo: 170, toupeiraLodo: 125, nidere: 150, cavaloLodo: 420, // Santo Berço, Ato 1 (combat/lodoBeasts.js; PROPOSTA)
  zumbi: 150, forte: 380, tinta: 170, javali: 260, cao: 110, cobra: 150, assombracao: 140, assombracaoForte: 300,
  // o Sertão do Quibungo (PROPOSTA): as araras têm pouca vida (voam e somem do alcance), os felinos andam em bando
  araraDevorada: 90, araraInfernal: 200, felinoDevorado: 140, felinoInfernal: 320, quibungo: 2600,
  // dono, 2026-11-28: "deixe ele mais forte … ainda deve ser possivel derrota-lo mas só talvez depois de upar tudo do
  // jogo e pegar os personagens mais fortes" (antes 3400; ×1,4 do QUIB_HARD no Aniquilação)
  kerberos: 13440 }; // a 2ª forma do Quibungo no Aniquilação (pve/kerberosInferno.js)
// feedback do dono (2026-11-05): as salas acabavam rápido demais; os Devorados ficaram mais fortes para durar mais
// (2026-12-23, dono: "eles estão com muito mais vida que os outros mobs") o Devorado que luta inteiro tinha 820; agora é a
// vida do Zumbi FORTE da Escola. E sem barra no alto: só chefe tem barra ali
const DEVORADO_HP = 380;
const MINION_DEALT = 1; // (antes 0,8; dono, 2026-12-18: "os personagens quase não tomam dano no modo outro lado"). PROPOSTA
// o QUIBUNGO no Aniquilação (por cima da escala da dificuldade): +40% de vida e +25% de dano (vale para o Kerberos que
// nasce dele, na mesma onda). PROPOSTA.
const QUIB_HARD = { hp: 1.4, dealt: 1.25 };
const BOSS_FOES = new Set(['aracnasita', 'succ', 'labra', 'mineradorChefe', 'quibungo', 'ferreiroChefe', 'deusMorteChefe', 'carenteChefe']); // os chefes que são bichos (BOSS_DIFF.hp)
// AS ONDAS (dono, 2026-11-21: "as criaturas das ondas estão meio fracas, bastante vida e pouco dano" e "não precisa
// baixar [a vida], mantenha, ou ajuste por ondas, as primeiras com um pouco menos de vida do que as proximas"): os bichos
// das ondas batem mais (dealt) e a vida SOBE ao longo da fase — da 1ª onda (hpFirst) até a de antes da última (100%).
// A vila de Treb Ciach já tinha a própria rampa (70% → 100%) e a Árvore, o próprio dano (TREE.playerDmg). PROPOSTA.
const WAVE_FOES = { dealt: 1.25, hpFirst: 0.8 };
const COPIA_HP = 160;
const COPIA_DMG = 0.45;
const LOCK_RANGE = 15; // até onde a mira trava num inimigo
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const MATE_V = new THREE.Vector3(); // o nome do parceiro (online): a projeção na tela
const v3 = new THREE.Vector3();
// coop local: um objeto só aparece na câmera de um jogador (layer 1 = P1, 2 = P2); 0 = nas duas
const onLayer = (o, layer) => { if (layer) o.traverse((c) => c.layers.set(layer)); };

// COOP: quem cai volta sozinho em `time` s; com o amigo a até `radius` m, o tempo corre `near` vezes mais rápido

// o corpo não anda nem golpeia neste quadro
function stillInput(inp) {
  inp.moveX = 0; inp.moveY = 0;
  inp.held = {}; inp.pressed = {};
}

export class Dungeon {
  constructor({ renderer, audio, input, hud, playerDef, teamDefs = [], run, profile, dungeonId = 'espreitador', onEnd, coopDef = null, coopTeam = [], observed = [], coopProfile = null, net = null, portraits = {} }) {
    this.isDungeon = true;
    this.portraits = portraits; // os retratos (dataURL por id) da caixa de fala das cenas
    this.training = false;
    this.timer = 0;
    this.wins = [0, 0];
    this.round = 1;
    this.hud = hud;
    this.audio = audio;
    this.input = input;
    this.onEnd = onEnd;
    this.run = run; // a tentativa (pve/save.js newAttempt): nível, xp, melhorias, profundidade, dificuldade
    // melhorias que saíram do jogo (o Segundo Fôlego, v4.54.0) somem da tentativa salva: o HUD não acha a ficha delas
    if (run && Array.isArray(run.picks)) run.picks = run.picks.filter((id) => typeof id === 'string' && (id.startsWith('kit:') || getUpgrade(id)));
    this.profile = profile; // o perfil permanente do personagem (a árvore)
    // COOP LOCAL (pedido do dono, 2026-11-06): o 2º jogador no mesmo PC, com a própria câmera (tela dividida)
    this.coop = !!coopDef;
    // EXPEDIÇÃO ONLINE: os dois computadores rodam esta MESMA simulação (lockstep); net.slot = o lado deste (0 = P1)
    this.net = net;
    this.local = net ? net.slot : null; // a vista que esta tela mostra (null = todas: solo ou tela dividida)
    this.chooser = 0; // quem escolhe a próxima melhoria (no coop, alternam)
    this.coopProfile = coopProfile || profile;
    this.D = DUNGEONS[dungeonId];
    this.diff = PVE_DIFFICULTIES[run.difficulty] || PVE_DIFFICULTIES.normal;
    this.bossDiff = BOSS_DIFF[run.difficulty] || BOSS_DIFF.normal; // a vida a mais e a sobrevida dos chefes (dungeons.js)
    const depth = depthScale(run.depth) * heatScale(run);
    this.scale = { hp: this.diff.hp * depth, dealt: this.diff.dealt * depth };
    this.playerDef = playerDef;
    // EM EQUIPE (pedido do dono, 2026-11-05): o time entra só como ASSISTÊNCIA (sem trocar quem luta), e os Devorados e as
    // cópias saem de todo o time que o Espreitador está observando
    this.teamDefs = teamDefs.filter(Boolean).slice(0, 2);
    this.coopTeam = (coopTeam || []).filter(Boolean).slice(0, 2);
    // …e de gente LIGADA a eles (dono, 2026-12-23: "não precisam vir exatamente os personagens que o player escolheu"): da mesma
    // equipe, sorteada no carregamento (flow.js, `observedIds`)
    this.cloneDefs = [playerDef, ...this.teamDefs, ...(coopDef ? [coopDef, ...this.coopTeam] : []), ...observed];
    this.stats = { kills: 0, copias: 0, time: 0, damage: 0, coins: 0, chests: 0 };
    // Dungeons usam a câmera de exploração do Outro Lado; a câmera de campo ativaria split-screen
    // ao afastar o jogador, confundindo o slot da CPU com um segundo jogador.
    this.world = new World({ renderer, audio, input, ui: hud, fieldCamera: false });
    this.world.homeElement = this.D.element || null; // sem bicho por perto, a maldição do Xande escolhe por aqui
    if (net) { this.world.netplay = true; this.world.viewSlot = net.slot ? 2 : 0; }
    const devDef = devoradoDef(playerDef, { hp: Math.round(DEVORADO_HP * this.scale.hp) });
    this.devDef = devDef;
    this.world.setup([playerDef, devDef], this.D.arena);
    const w = this.world;
    // o inimigo da vez: o modelo do jogador pintado de Devorado
    const enemy = this.enemy;
    const initialEnemyRig = enemy.rig;
    w.scene.remove(initialEnemyRig.root);
    enemy.applyDef(devDef, restyleDevorado(buildModel(playerDef.model)));
    disposeRigResources(initialEnemyRig.root);
    enemy.maxHealth = devDef.stats.maxHealth;
    enemy.health = enemy.maxHealth;
    if (this.coop) {
      // o P2 usa o 2º lugar da entrada (2º controle / lado direito do teclado); a CPU do inimigo vai para um 3º lugar
      if (input.players.length < 3) input.players.push(new PlayerInput(2));
      enemy.input = input.players[2];
      const p2 = new Fighter(coopDef, 2, w, input.players[1]);
      w.fighters.push(p2);
      const baseOpp = w.opponentOf.bind(w);
      w.opponentOf = (f) => (f === this.enemy ? this.enemyTarget() : f === this.player || f === this.player2 ? this.enemy : baseOpp(f));
      // o AMIGO do coop (os curandeiros curam o amigo de perto: combat/healers.js)
      w.allyOf = (f) => (f === this.player ? this.player2 : f === this.player2 ? this.player : null);
    }
    // o KIT de cada jogador (as cartas que reforçam os golpes dele): registra as cartas para o HUD e o baú as acharem
    for (const p of this.players) { p.kitChar = p.def.id; kitUpgrades(p.def); }
    // INICIAÇÃO (loja da Aghata): a fase começa com um golpe do KIT sorteado no nível 1
    if (run.level === 1 && profile && profile.tree && profile.tree.iniciacao && !slotsOf(run.picks, 'kit', this.player.def.id)) {
      const kit = kitUpgrades(this.player.def);
      if (kit.length) run.picks.push(kit[Math.floor(Math.random() * kit.length)].id);
    }
    this.applyPlayerMods(true);
    for (const [p, defs] of [[this.player, this.teamDefs], [this.player2, this.coopTeam]]) {
      if (!p || !defs.length) continue;
      p.assists = defs.map((d, slot) => new Assist(d, p, w, slot));
      p.noSwitch = true;
    }
    input.teamMode = !!(this.teamDefs.length || this.coopTeam.length);
    w.onKO = (f) => this.onKO(f);
    w.onTransform = (f) => { if (this.players.includes(f)) this.applyPlayerMods(false, true); this.bindHud(); };
    w.onSwitch = () => this.bindHud();
    w.onDrain = () => {};
    w.cameraFocus = () => this.cameraTargets();
    // o chão: a escada (Mansão) e as pilastras sobre o precipício (Torre; só para quem joga)
    // e o RELEVO do Campo de Santo Berço (arena/terrain.js; o World.groundAt dele ficava por baixo deste e o PvE andava
    // sempre em y = 0, entrando nos morros — dono, 2026-12-13). Lido do cenário ATUAL: a noite, o dia e os interiores
    w.groundAt = (f) => {
      if (f.onStairs) return this.stairHeight(f);
      if (this.pillars && this.players.includes(f)) return this.pillars.ground(f);
      const T = w.arena && w.arena.terrain;
      if (T) return T.groundAt(f.pos.x, f.pos.z, f.pos.y);
      return w.arena?.obbs ? topoObb(w.arena, f.pos.x, f.pos.z, f.pos.y) : 0; // em cima de um tronco caído
    };
    // pontos que a câmera enquadra além do jogador; visible + chestPos: as paredes na frente deles também ficam transparentes
    const camPt = () => { const o = { pos: new THREE.Vector3(), size: 1, visible: true, chestPos: (v = new THREE.Vector3()) => v.set(o.pos.x, 1.2, o.pos.z) }; return o; };
    this.focusPt = camPt();
    this.npcPt = camPt();
    this.pickups = [];
    this.relicFx = new RelicFx(this); // as fusões e achados de mecânica (v6.2.0)
    this.gates = [];
    this.copias = [];
    this.standIn = new SpecialStandIn(this); // o dublê dos especiais nos bichos (pve/duble.js)
    w.specialStandIn = (f, kind, act) => this.standIn.begin(f, kind, act);
    w.cancelStandIn = () => this.standIn.end();
    this.doors = [];
    this.drawers = [];
    this.keys = 0; // as chaves no bolso (uma por porta com cadeado; a que sobra serve na próxima)
    this.cracks = {};
    this.phase = 'loading';
    this.phaseTime = 0;
    // o território: os armários do quarto (a sala do chefe) e a porta de saída
    this.closets = (this.D.closets || []).map((s, i) => new Closet(w, enemy, s, i));
    this.exitDoor = this.makeExitDoor(this.D.exit.door);
    // o ENIGMA DE MEDO (a Escola Nostradamus): as PROVAS que tiram o escudo da Degolificada (saem das caixas do bunker)
    this.clues = 0;
    this.cluesNeeded = this.D.enigma ? this.D.enigma.clues.length : 0;
    this.cluesFound = [];
    this.bossBoxes = [];
    this.props = []; // os barris e caixas quebráveis da sala
    this.met = {}; // os minibosses da Torre que já apareceram nesta tentativa (pve/alheioMinis.js)
    this.minis = null; // a sala do Rastropoda (a câmera do tripé)
    this.bilu = null; // o Bilu do quarto escuro
    this.maze = null; // o labirinto dos Becos (pve/maze.js)
    // a ROTA desta tentativa: quantas salas até o chefe (varia), e as salas por onde já passou
    this.routeLen = rollRouteLength(this.D, run.depth);
    this.step = 0;
    this.visited = [];
    this.recent = []; // os monstros de cada sala da rota (o ritmo: D.pacing em rollExits)
    // a ROTA para o mapa do menu do Select (pve/runMenu.js): cada sala na ordem, por qual porta se entrou e as portas que ela
    // ofereceu (só o lado e se tinha cadeado: o que havia atrás das não abertas continua segredo)
    this.route = [];
    this.scheduleMinis();
    this.lurk(null);
    this.ambience = this.D.arena === 'mansao' ? new MansionAmbience(this) : null; // as espiadas e a goteira são da Mansão
    w.cameraRig.distance = 4.4;
    w.cameraRig.height = 2.3;
    // as VISTAS: a câmera de cada jogador (no coop, a 2ª câmera é da metade direita da tela)
    this.views = [this.makeView(0, this.player, input.players[0], w.cameraRig)];
    if (this.coop) {
      const cam2 = new THREE.PerspectiveCamera(50, w.camera.aspect, 0.12, 300);
      const rig2 = new CameraRig(cam2, w);
      // as paredes que somem na frente da câmera: só a câmera de quem olha esta tela (online, a do P2 no computador dele)
      rig2.noOcclusion = this.local !== 1;
      if (this.local === 1) w.cameraRig.noOcclusion = true;
      rig2.distance = 4.4;
      rig2.height = 2.3;
      this.views.push(this.makeView(1, this.player2, input.players[1], rig2));
      this.player2.camBasis = rig2.basis;
      rig2.chase = () => this.chaseTarget(this.views[1]);
    }
    this.enterModule(this.D.start, null);
    this.arriveModule();
    // câmera fixa em 3ª pessoa (CameraRig.updateChase), começando nas costas de quem entra (olhando para +x)
    w.cameraRig.chase = () => this.chaseTarget(this.views[0]);
    w.cameraRig.update(0, [this.player], true);
    if (this.coop) this.views[1].rig.update(0, [this.player2], true);
    // a luz fraca que anda com o jogador: na 3ª pessoa a câmera olha para os cantos que as luzes da casa não pegam.
    // Fica ATRÁS dele, do lado da câmera (LAMP): em cima da cabeça (2,4 m) ela estourava em branco quem é alto ou de
    // roupa clara — o Chris de regata, o Xande (dono, 2026-11-16: "o brilho da iluminação local fixo no corpo")
    this.lamp = new THREE.PointLight(0xffd8a8, LAMP.intensity, LAMP.distance, 1.6);
    w.scene.add(this.lamp);
    // a luz dos BAÚS: criada já aqui (apagada) — acender uma luz nova no meio do jogo recompilaria os materiais
    this.chestLight = new THREE.PointLight(0xffd84a, 0, 7, 1.8);
    w.scene.add(this.chestLight);
    this.drip = 2;
    this.player.simpleKeys = true; // teclas simples no teclado + mouse (InputManager / Fighter.tryQuick)
    if (net && this.player2) this.player2.simpleKeys = true; // online o P2 também joga com o teclado do P1 do computador dele
  }

  get fighters() { return this.world.fighters; }
  get player() { return this.world.fighters[0]; }
  get enemy() { return this.world.fighters[1]; }
  get player2() { return this.coop ? this.world.fighters[2] : null; }
  get enemySlot() { return this.input.players[this.coop ? 2 : 1]; }

  bindHud() {
    this.hud.bind(this.coop ? [this.player, this.player2] : this.world.fighters);
  }

  // as classes da HUD que escondem/encolhem o painel 2 (o inimigo): no coop o painel 2 é do P2
  hudAdd(...c) { if (!this.coop) this.hud.root.classList.add(...c); }
  hudRemove(...c) { if (!this.coop) this.hud.root.classList.remove(...c); }

  // ------------------------------------------------ o jogador: melhorias da tentativa + árvore permanente
  applyPlayerMods(fill = false, keepRatio = false) {
    for (const p of this.players) {
      const m = this.modsFor(p, p === this.player ? this.profile : this.coopProfile, fill, keepRatio);
      if (p === this.player) this.mods = m;
    }
  }

  modsFor(p, profile, fill, keepRatio) {
    const m = computeMods(this.run.picks, profile.tree, p.kitChar || p.def.id);
    const tune = charTune(p.def.id); // o ajuste do personagem no modo (PVE_CHAR_TUNE)
    if (tune) {
      for (const k in m.dealt) m.dealt[k] *= tune.dealt ?? 1;
      m.taken *= tune.taken ?? 1;
    }
    dishMods(m, this.run); // os pratos da Taverna e a cesta da Fazendeira (pve/bonuses.js)
    const ratio = p.health / p.maxHealth;
    const baseHp = p.def.stats?.maxHealth ?? COMBAT.maxHealth;
    const before = p.maxHealth;
    p.maxHealth = Math.round(baseHp * m.hpMult);
    if (fill) p.health = p.maxHealth;
    else if (keepRatio) p.health = Math.max(1, Math.round(p.maxHealth * ratio));
    else p.health = Math.min(p.maxHealth, p.health + Math.max(0, p.maxHealth - before)); // ganhou vida máxima: cura o que ganhou
    p.moveSpeed = (p.def.stats?.moveSpeed ?? COMBAT.moveSpeed) * m.speedMult;
    m.onDealt = (dealt, kind, victim, o) => {
      if (m.lifesteal > 0 && kind === 'melee') p.health = Math.min(p.maxHealth, p.health + dealt * m.lifesteal);
      if (m.lifestealAll > 0) p.health = Math.min(p.maxHealth, p.health + dealt * m.lifestealAll); // Dente do Quibungo
      // os ACHADOS DAS FASES nos lutadores (o chefe, o dono das salas): sangrar, queimar e deixar lento
      if (victim && victim !== p && victim.state !== 'ko' && !(o && (o.thorns || o.relicFx))) {
        if (m.bleedChance > 0 && kind === 'melee' && victim.applyBleed && Math.random() < m.bleedChance) victim.applyBleed({ dps: 14, duration: 4, color: 0x9a0010 }, p);
        if (m.burnChance > 0 && victim.findBuff && Math.random() < m.burnChance) igniteFighter(this.world, p, victim, { dps: 12, duration: 3 });
        if (m.slowOnHit && (kind === 'ability' || kind === 'ranged') && victim.addBuff && victim.findBuff) {
          const sb = victim.findBuff('curseSlow');
          if (sb) sb.time = Math.max(sb.time, 2);
          else victim.addBuff({ type: 'curseSlow', name: 'LENTO (TINTA)', time: 2, duration: 2, speedMult: 0.7 });
        }
      }
      this.stats.damage += dealt;
      if (o && o.crit) this.world.fx.burst(victim.chestPos ? victim.chestPos(v1).clone() : p.chestPos(v1).clone(), { count: 10, color: 0xffe08a, speed: 3.2, life: 0.3, size: 0.12 });
    };
    m.onNpcDealt = (d, kind) => {
      this.stats.damage += d;
      // v6.3.0: a SANGUESSUGA (e Carnificina, Banquete, Sede de Sangue) cura também batendo nos monstros das salas
      if (m.lifesteal > 0 && kind === 'melee') p.health = Math.min(p.maxHealth, p.health + d * m.lifesteal);
      if (m.lifestealAll > 0) p.health = Math.min(p.maxHealth, p.health + d * m.lifestealAll);
    };
    // os monstros das salas não têm estados: a Tesoura e a Chama viram um golpe 50% mais forte quando pegam (npcDamage)
    m.npcProc = (kind) => ((m.bleedChance > 0 && kind === 'melee' && Math.random() < m.bleedChance) || (m.burnChance > 0 && Math.random() < m.burnChance) ? 1.5 : 1);
    // PELE DE ESPINHOS (baú): devolve parte do dano corpo a corpo a quem bateu
    m.onTaken = (dealt, kind, attacker, o) => {
      if (this.relicFx) this.relicFx.onTaken(p); // Concha do Mar (v6.2.0)
      if (!(m.thorns > 0) || o.thorns || !attacker || attacker === p) return;
      // v6.3.0: os MONSTROS das salas batem em nome do "dono" (this.enemy) e como 'ability' — antes os espinhos nunca
      // voltavam neles. Agora voltam no monstro colado em você que está atacando (até 3 m)
      if (attacker === this.enemy && this.relicFx && !(kind === 'melee' && attacker.visible !== false && attacker.state !== 'ko')) {
        let best = null;
        let bd = 3;
        for (const f of this.relicFx.foes(p.pos, 3)) {
          if (!['attack', 'charge', 'drag'].includes(f.state)) continue;
          const dd = Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z);
          if (dd < bd) { bd = dd; best = f; }
        }
        if (best) {
          best.hitBy(p, Math.max(1, Math.round(dealt * m.thorns)), { kind: 'ability', thorns: true });
          this.world.fx.burst(new THREE.Vector3(best.pos.x, 1, best.pos.z), { count: 6, color: 0xc8a0ff, speed: 2, life: 0.25, size: 0.1 });
        }
        return;
      }
      if (kind !== 'melee' || !attacker.takeDamage || attacker.state === 'ko') return;
      applyHit(this.world, p, attacker, { damage: Math.max(1, Math.round(dealt * m.thorns)), kind: 'ability', thorns: true, unblockable: true, reaction: false, knockback: 0, hitstun: 0, sound: 'clawHit', color: 0xc8a0ff, scale: 0.6 });
    };
    // v6.2.0 (pve/relicFx.js): o golpe extra (Contra-Golpe, Vela Apagada), o golpe amortecido (Retalho, Escudo de
    // Sanidade), o acerto em monstro (Ricochete) e a coleta (Pena de Arara)
    m.dealtHook = (o) => (this.relicFx ? this.relicFx.dealtMult(p, o.kind) : 1);
    m.takenHook = (o, attacker, amount) => (this.relicFx ? this.relicFx.takenMult(p, o, amount) : 1);
    m.onNpcHit = (n, dmg, kind) => this.relicFx && this.relicFx.onNpcHit(p, n, dmg, kind);
    m.onPickup = (kind) => this.relicFx && this.relicFx.onPickup(p, kind);
    // RESSURREIÇÃO (loja da Aghata): a ÚNICA segunda vida — uma vez por tentativa, volta com 50% e afasta os inimigos
    // (o Segundo Fôlego do baú saiu: dono, 2026-11-16, "deveriam ser a mesma coisa")
    const slot = p === this.player ? 0 : 1;
    if (m.revive && !(this.run.reviveUsed || []).includes(slot)) {
      p.lethalHook = () => {
        if ((this.run.reviveUsed || []).includes(slot)) return false;
        this.run.reviveUsed = [...(this.run.reviveUsed || []), slot];
        this.resurrect(p);
        return true;
      };
    } else p.lethalHook = null;
    p.pveMods = m;
    return m;
  }

  // a RESSURREIÇÃO: volta com metade da vida, 2,5 s intocável, e uma onda empurra quem estiver perto
  resurrect(p) {
    const w = this.world;
    p.health = Math.round(p.maxHealth * 0.5);
    p.invuln = Math.max(p.invuln || 0, 2.5);
    const at = p.chestPos(v1).clone();
    for (let i = 0; i < 4; i++) w.after(i * 0.1, () => w.fx.burst(at.clone().setY(0.3 + i * 0.4), { count: 30, color: 0xffe9a8, speed: 3 + i, up: 3, life: 0.9, size: 0.2, gravity: -2 }));
    w.fx.ring(new THREE.Vector3(p.pos.x, 0.08, p.pos.z), { color: 0xffe9a8, radius: 4.5, life: 0.6 });
    w.cameraRig.shake(0.3, 0.5);
    this.hud.callout('RESSURREIÇÃO', '#ffe9a8');
    this.audio.play('ritual', { volume: 1, pitch: 1.2 });
    for (const e of w.fighters || []) {
      if (e === p || this.players.includes(e) || e.state === 'ko' || distXZ(e.pos, p.pos) > 4.5) continue;
      applyHit(w, p, e, { damage: 1, kind: 'ability', knockback: 12, hitstun: 0.6, unblockable: true, sound: 'impact', color: 0xffe9a8, scale: 1.2 });
    }
  }

  // ------------------------------------------------ começo
  beginIntro() {
    const h = this.hud;
    h.reset();
    this.pveHud = new PveHud(h);
    this.pveHud.dungeon = this;
    this.fever = new GoldFever(this);
    this.rescue = new CoopRescue(this);
    this.bindHud();
    h.show(true);
    this.hudAdd('pve-noboss');
    if (this.coop) { h.root.classList.add('pve-coop'); h.root.classList.toggle('pve-online', !!this.net); this.pveHud.setSplit(!this.net); }
    this.pveHud.setPlace(this.D.place, ''); // as salas não têm nome na tela (pedido do dono, 2026-11-06)
    this.pveHud.setObjective(this.mod.objective);
    this.pveHud.setRun(this.run, this.run.depth);
    this.pveHud.setCoins(this.coinsTotal ? this.coinsTotal() : 0);
    this.pveHud.setKeys(this.keys);
    if (this.phaseRecord !== undefined) this.pveHud.setRecord(this.phaseRecord);
    this.pveHud.setClues(this.clues, this.cluesNeeded);
    this.pveHud.fade(true, 0);
    requestAnimationFrame(() => this.pveHud && this.pveHud.fade(false, 1.2));
    this.phase = 'intro';
    this.phaseTime = 0;
    for (const q of this.players) { q.setState('intro'); q.anim.play('idle', { restart: true }); }
    this.audio.play('creak', { volume: 0.7, pitch: 0.7 });
  }

  // ------------------------------------------------ salas (MÓDULOS: pedido do dono, 2026-11-05)
  // o inimigo some e espera (invisível, sem agir) até a próxima luta
  lurk(room) {
    const e = this.enemy;
    e.lurking = true;
    e.setVisible(false);
    e.setState('intro');
    e.vel.set(0, 0, 0);
    if (room && room.spawn) e.pos.set(room.spawn.x, 0, room.spawn.z);
    this.hudAdd('pve-noboss');
  }

  // monta o módulo `id`: só a área dele vale (o resto da casa fica atrás das portas), o jogador aparece na entrada, a
  // porta por onde entrou se fecha atrás dele e as saídas sorteiam o que há atrás de cada uma. `via` = a porta escolhida.
  enterModule(id, via) {
    if (this.standIn) this.standIn.end();
    const w = this.world;
    const p = this.player;
    const M = this.D.modules[id];
    // a SALA SEM SAÍDA (o almoxarifado da Escola, kind 'stash'; pedido do dono, 2026-11-16): ao entrar, guarda a sala de
    // onde se veio (as portas que ela tinha, os cadeados ainda fechados e se a chave ainda estava na gaveta); a única
    // porta do almoxarifado leva de volta para lá (via.kind 'return'), sem contar sala nem sortear nada de novo
    const back = via && via.kind === 'return' ? via.ret : null;
    let stashFrom = null;
    if (M.kind === 'stash' && via && !back) {
      stashFrom = {
        id: this.modId,
        slot: via.slot,
        exits: (this.exits || []).filter((e) => e !== via),
        padded: this.doors.filter((d) => d.exit && d.exit !== via && d.padlock).map((d) => d.exit),
        twoLocks: this.twoLocks,
        keyLeft: this.drawers.some((d) => !d.opened && d.content && d.content.kind === 'key'),
      };
    }
    this.modId = id;
    this.mod = M;
    this.via = via;
    this.setRestLight(M);
    if (M.kind !== 'start' && M.kind !== 'stash' && !back) {
      this.step++;
      if (this.recent) this.recent.push(via && via.kind === 'fight' ? via.count || 0 : 0);
    }
    if (!back) this.visited.push(id);
    if (M.rects) w.arena.bounds.rects = M.rects; // a fase de ONDAS (Tipora) não tem salas: vale o limite redondo da arena
    this.cullRooms(M.rects);
    this.setupStairs(M);
    if (this.pillars) { this.pillars.dispose(); this.pillars = null; }
    if (M.pillars) this.pillars = new PillarRoom(this, M);
    if (this.minis) { this.minis.dispose(); this.minis = null; }
    if (this.bilu) { this.bilu.dispose(); this.bilu = null; }
    this.biluLock = false;
    if (this.maze) { this.maze.dispose(); this.maze = null; }
    if (M.maze) this.maze = new MazeRoom(this, M);
    // TORRE: os feixes de cabos no teto de cada sala (dono, 2026-11-14: "cheias de tubos e fios ligados")
    if (this.roomCables) { w.scene.remove(this.roomCables); disposeCables(this.roomCables); this.roomCables = null; }
    // (o poço das pilastras não tem teto: sem os cabos lá em cima)
    if (this.D.id === 'estrangeiro' && !M.maze && !M.pillars && M.kind !== 'boss') this.roomCables = torreRoomCables(w, M.rects, Math.random, M.teto); // (`teto`: a sala dos armários é mais alta)
    // o CHIADO DE TV na fase toda da Torre (dono, 2026-11-14: "esse filtro da cutscene poderia ter em toda a fase, todas
    // as salas, mas um pouco mais fraco, e na última sala do boss fica mais forte"); styles.css #sigamb
    if (this.D.id === 'estrangeiro') {
      if (!this.sigAmb) {
        this.sigAmb = document.createElement('div');
        this.sigAmb.id = 'sigamb';
        this.sigAmb.innerHTML = '<i class="snow"></i><i class="lines"></i><i class="band"></i>';
        this.hud.root.insertBefore(this.sigAmb, this.hud.root.firstChild); // embaixo do HUD (não cobre as barras)
      }
      this.sigAmb.classList.toggle('boss', M.kind === 'boss');
      this.sigAmbHitAt = this.stats.time + 2;
    }
    for (const d of this.doors) d.dispose();
    this.doors = [];
    for (const d of this.drawers) d.dispose();
    this.drawers = [];
    // o que ficou na sala anterior some (curas não pegas, baús não abertos)
    for (const k of this.pickups) if (k !== this.reward) k.dispose();
    this.pickups = this.pickups.filter((k) => k === this.reward);
    for (const c of this.copias) if (c.alive) c.kill();
    this.copias = [];
    this.revivePlayers();
    // de volta do almoxarifado: aparece na porta por onde tinha saído, olhando para dentro da sala
    const bs = back ? M.exits[back.slot] : null;
    const at = bs ? { x: bs.x + Math.sin(bs.face) * 1.3, z: bs.z + Math.cos(bs.face) * 1.3, yaw: bs.face } : M.entry;
    p.pos.set(at.x, 0, at.z);
    p.vel.set(0, 0, 0);
    p.yaw = at.yaw;
    for (const n of w.npcs) if (n.owner === p && n.alive && n.pos) n.pos.set(at.x, 0, at.z);
    w.cameraRig.yaw = at.yaw - Math.PI;
    w.cameraRig.update(0, [p], true);
    const p2 = this.player2;
    if (p2) {
      // o P2 entra ao lado do P1 (à direita de quem entra)
      const rx = Math.cos(at.yaw);
      const rz = -Math.sin(at.yaw);
      p2.pos.set(at.x + rx * 1.1, 0, at.z + rz * 1.1);
      resolveBody(w.arena, p2.pos, p2.radius);
      p2.vel.set(0, 0, 0);
      p2.yaw = at.yaw;
      for (const n of w.npcs) if (n.owner === p2 && n.alive && n.pos) n.pos.copy(p2.pos);
      if (this.views && this.views[1]) { this.views[1].rig.yaw = at.yaw - Math.PI; this.views[1].rig.update(0, [p2], true); }
    }
    // a porta de entrada: começa aberta e se fecha atrás de quem chegou
    if (M.entry.door) {
      const d = new RoomDoor(w, M.entry.door, { locked: true, open: via && !back ? 1 : 0 });
      d.entry = true;
      this.doors.push(d);
    }
    // as saídas: cada uma com a sala sorteada e quantos monstros tem (o número aparece na porta)
    // os minibosses que SEMPRE vêm (a Torre): se a rota ia acabar antes deles, ela cresce uma sala
    let padded;
    if (back) {
      // a sala de antes, como estava (a porta do almoxarifado fica fechada)
      this.exits = back.exits;
      padded = back.padded;
      this.twoLocks = back.twoLocks;
    } else if (M.kind === 'stash') {
      this.exits = stashFrom ? [{ slot: 'back', to: stashFrom.id, kind: 'return', count: 0, ret: stashFrom }] : [];
      padded = [];
      this.twoLocks = false;
    } else {
      const owed = this.minisOwed();
      if (owed.length && M.kind !== 'boss' && this.step >= this.routeLen) this.routeLen = this.step + 1;
      this.exits = rollExits(this.D, id, { step: this.step, total: this.routeLen, visited: this.visited, prevCount: via ? via.count : 0, recent: this.recent || [] });
      this.forceMiniRooms(this.exits, M);
      padded = rollLock(this.D, id, this.exits);
      this.twoLocks = padded.length > 1;
    }
    // o mapa do menu: a sala nova entra na rota; a volta do almoxarifado só marca o desvio como fechado
    if (back) {
      const st = this.route[this.route.length - 1];
      if (st && st.kind === 'stash') st.returned = true;
    } else {
      // a sala de onde se saiu (o almoxarifado é um desvio: quem sai dele volta para a sala de antes)
      let from = null;
      for (let i = this.route.length - 1; i >= 0 && !from; i--) if (this.route[i].kind !== 'stash') from = this.route[i];
      if (from && via) { if (M.kind === 'stash') from.side = via.slot; else from.taken = via.slot; }
      this.route.push({ id, slot: via ? via.slot : null, kind: M.kind || 'fight', title: M.title || '', floor: M.floor || 0, stairs: !!(from && via && ((this.D.modules[from.id] || {}).exits || {})[via.slot]?.stairs), doors: this.exits.filter((e) => e.kind !== 'return').map((e) => ({ slot: e.slot, lock: padded.includes(e) })), taken: null });
    }
    for (const slot of Object.keys(M.exits)) {
      const spot = M.exits[slot];
      const e = this.exits.find((x) => x.slot === slot);
      // sem placa (pedido do dono, 2026-11-06): atrás da porta é surpresa — nem o nome da sala, nem quantos monstros
      const d = new RoomDoor(w, spot, { locked: true, padlock: !!(e && padded.includes(e)) });
      d.exit = e || null;
      this.doors.push(d);
    }
    // as GAVETAS: a chave do cadeado (se houver) numa delas, ao acaso; nas outras, moedas ou nada
    if (M.drawers && back) {
      // na volta as gavetas já foram mexidas: só a chave, se ela ainda não tinha sido pega
      if (back.keyLeft) this.drawers.push(new Drawer(w, M.drawers[0], { kind: 'key' }));
    } else if (M.drawers) {
      const L = this.D.locks || {};
      const keyAt = padded.length ? Math.floor(Math.random() * M.drawers.length) : -1; // UMA chave, mesmo com dois cadeados
      M.drawers.forEach((s, i) => {
        let c = null;
        if (i === keyAt) c = { kind: 'key' };
        else c = rollLoot('drawer', Math.random, this.run.depth, this.mods?.dropMult || 1); // moedas, experiência, cura ou nada
        this.drawers.push(new Drawer(w, s, c));
      });
    }
    // o baú (opcional): mais provável nas salas com mais monstros
    // a sala antes do chefe sempre tem baú: o respiro antes do clímax (skill level-design)
    const lastBefore = M.kind !== 'boss' && M.kind !== 'start' && M.kind !== 'stash' && this.step >= this.routeLen;
    const hidden = via && via.padlock;
    if (back) {
      // de volta: nenhum baú novo na sala de antes
    } else if (M.kind === 'stash' || hidden === 'vault') {
      // o almoxarifado e a sala de baús atrás do cadeado: todos os pontos de baú, com mais sorte
      // a sala de baús atrás do cadeado: todos os pontos de baú, com mais sorte
      for (const s of M.chests || []) this.spawnChest(s, (this.D.locks || {}).luck || 0.6);
    } else if (!hidden && M.chests && M.chests.length && (lastBefore || Math.random() < chestChance(this.D, M.kind, via ? via.count : 0))) {
      this.spawnChest(M.chests[Math.floor(Math.random() * M.chests.length)], 0);
    }
    // a fresta das salas de espreita
    if (M.peek && !this.cracks[id]) this.cracks[id] = new PeekingCrack(w, M.peek);
    if (back) { for (const x of this.props) x.dispose(); this.props = []; } else this.spawnProps(M);
    this.backFromStash = !!back;
    this.lurk(M);
  }

  // ------------------------------------------------ BARRIS e CAIXAS (pedido do dono, 2026-11-06): quebram com golpes e
  // soltam moedas, experiência ou cura. 1 a 3 por sala, longe da entrada e das portas.
  spawnProps(M) {
    for (const x of this.props) x.dispose();
    this.props = [];
    for (const x of this.bossBoxes) x.dispose();
    this.bossBoxes = [];
    if (M.pillars || M.maze || this.D.waves?.forest) return; // o precipício e o labirinto: nada no chão
    // a fase de ONDAS não tem salas: os barris vão no miolo da praça
    const rects = M.rects || [{ minX: -9, maxX: 9, minZ: -9, maxZ: 9 }];
    const R = rects[M.kind === 'boss' ? 1 : 0] || rects[0];
    if (!R) return;
    const avoid = [M.entry, ...Object.values(M.exits || {}), ...(M.chests || []), ...(M.drawers || [])];
    const n = 1 + Math.floor(Math.random() * 3);
    for (let k = 0, tries = 0; k < n && tries < 30; tries++) {
      const pos = new THREE.Vector3(R.minX + 1 + Math.random() * Math.max(0.1, R.maxX - R.minX - 2), 0, R.minZ + 0.9 + Math.random() * Math.max(0.1, R.maxZ - R.minZ - 1.8));
      if (avoid.some((s) => s && Math.hypot(s.x - pos.x, s.z - pos.z) < 2.2) || this.props.some((x) => distXZ(x.pos, pos) < 1.4)) continue;
      resolveBody(this.world.arena, pos, 0.55);
      const x = new Breakable(this.world, this.enemy, { x: pos.x, z: pos.z, kind: Math.random() < 0.5 ? 'barrel' : 'crate', onBreak: (o) => this.dropLoot(o.pos, 'barrel', 1) });
      this.world.addNpc(x);
      this.props.push(x);
      k++;
    }
  }

  // um drop no chão (moedas, experiência ou cura) — das gavetas, dos barris e dos monstros
  dropLoot(pos, source, mult = 1) {
    // a SORTE da loja (v6.3.0): um sorteio extra de ingrediente ANTES do loot normal (chance da fonte × ingrLuck), para
    // que +25% por grau seja +25% de ingrediente de verdade (sorteado só "quando nada caiu", rendia metade disso)
    const lucky = this.mods?.ingrLuck && Math.random() < (LOOT_ODDS[source]?.ingr || 0) * this.mods.ingrLuck;
    let r = lucky ? { kind: 'ingr', amount: 1 } : rollLoot(source, Math.random, this.run.depth, mult * (this.mods?.dropMult || 1));
    if (!r || (this.tree && r.kind === 'xp')) return null; // na Árvore Anciã não cai XP
    const at = { x: pos.x + (Math.random() - 0.5) * 0.6, z: pos.z + (Math.random() - 0.5) * 0.6 };
    const k = new Pickup(this.world, { kind: r.kind, skin: this.lootSkin, pos: at, amount: r.amount, onTake: r.kind === 'heal' ? null : () => (r.kind === 'ingr' ? this.giveIngredients(r.amount) : r.kind === 'coins' ? this.giveCoins(r.amount) : this.giveXp(r.amount)) });
    this.pickups.push(k);
    return k;
  }

  // ------------------------------------------------ AS CAIXAS DO BUNKER e as PROVAS (a luta contra a Degolificada)
  spawnBossBoxes() {
    const En = this.D.enigma;
    if (!En || !En.boxes) return;
    for (const x of this.bossBoxes) x.dispose();
    this.bossBoxes = En.boxes.map((s) => new Breakable(this.world, this.enemy, { x: s.x, z: s.z, kind: 'bossBox', yaw: s.yaw ?? 0, onBreak: (o) => this.onBossBoxBroken(o) }));
  }

  // uma caixa que ela arremessou quebrou: às vezes sai uma prova (as últimas caixas sempre têm a que falta: nunca trava)
  onBossBoxBroken(o) {
    const En = this.D.enigma;
    const dropped = this.pickups.filter((k) => k.kind === 'proof' && k.alive).map((k) => k.proof);
    const left = En.clues.map((_, i) => i).filter((i) => !this.cluesFound.includes(i) && !dropped.includes(i));
    const intact = this.bossBoxes.filter((x) => !x.broken).length;
    if (left.length && (left.length > intact || Math.random() < (En.proofChance ?? 0.5))) {
      const i = left[Math.floor(Math.random() * left.length)];
      const k = new Pickup(this.world, { kind: 'proof', pos: { x: o.pos.x, z: o.pos.z }, radius: 1.0, onTake: () => this.findProof(i) });
      k.proof = i;
      this.pickups.push(k);
      this.popup(0, 'Uma prova caiu da caixa', '#c8d8f0');
      return;
    }
    if (Math.random() < 0.35) this.dropLoot(o.pos, 'barrel', 1);
  }

  // uma PROVA (corpo da Agatha, mente do Gabriel): um terço do escudo cai
  findProof(i) {
    const En = this.D.enigma;
    if (this.cluesFound.includes(i)) return;
    this.cluesFound.push(i);
    this.clues = this.cluesFound.length;
    this.pveHud.setClues(this.clues, this.cluesNeeded);
    this.popup(0, `PROVA ${this.clues}/${this.cluesNeeded}: ${En.clues[i]}`, '#c8d8f0');
    if (this.clues < this.cluesNeeded) { this.hint(En.clueHints?.[i] || null); this.hintT = 5; }
    this.brain && this.brain.addProof && this.brain.addProof();
  }

  // coop: quem caiu volta de pé, com um terço da vida
  // ------------------------------------------------ VOLTAR À VIDA com moedas (pedido do dono, 2026-11-06; preço: PROPOSTA)
  // O preço sobe com a profundidade e a cada vez que o grupo volta nesta dungeon. Quem paga: quem apertar A/× e tiver
  // as moedas (no coop, qualquer um dos dois; online, as moedas de cada computador).
  revivePrice() {
    return Math.round(40 * (1 + 0.5 * Math.max(0, this.run.depth - 1)) * (1 + (this.revives || 0)));
  }

  // ------------------------------------------------ MINIBOSSES QUE SEMPRE VÊM (D.minibosses.always; a Torre)
  // Cada um ganha uma sala da rota (sorteada, diferente da do outro); o jogador não sabe qual. Na vez dele, TODAS as
  // portas levam a uma sala onde ele pode aparecer (D.minibosses[k].rooms).
  scheduleMinis() {
    const MB = this.D.minibosses;
    this.miniAt = {};
    if (!MB || !MB.always) return;
    const kinds = Object.keys(MB).filter((k) => k !== 'always');
    const slots = [];
    for (let s = 1; s <= this.routeLen; s++) slots.push(s);
    for (const k of kinds) {
      const i = Math.floor(Math.random() * slots.length);
      this.miniAt[k] = slots.splice(i, 1)[0] ?? this.routeLen;
    }
  }

  // os que ainda faltam e já estão na vez (a sala seguinte é a deles ou passou dela)
  minisOwed(next = this.step + 1) {
    const MB = this.D.minibosses;
    if (!MB || !MB.always || !this.miniAt) return [];
    return Object.keys(this.miniAt).filter((k) => !this.met[k] && next >= this.miniAt[k]).sort((a, b) => this.miniAt[a] - this.miniAt[b]);
  }

  forceMiniRooms(exits, cur) {
    const owed = this.minisOwed();
    if (!owed.length) return;
    const k = owed[0];
    const rooms = Object.keys(this.D.minibosses[k].rooms || {}).filter((id) => this.D.modules[id]);
    const used = new Set();
    for (const e of exits) {
      if (e.kind === 'boss') continue;
      if (rooms.includes(e.to) && !used.has(e.to)) { used.add(e.to); continue; }
      const ex = cur.exits[e.slot];
      const cand = rooms.filter((id) => id !== this.modId && !used.has(id) && (!ex.stairs || this.D.modules[id].floor !== cur.floor));
      if (!cand.length) continue;
      const fresh = cand.filter((id) => !this.visited.includes(id));
      const to = (fresh.length ? fresh : cand)[Math.floor(Math.random() * (fresh.length ? fresh : cand).length)];
      used.add(to);
      const m = this.D.modules[to];
      e.to = to;
      e.kind = m.kind;
      e.count = m.kind === 'fight' ? Math.max(e.count || 0, this.D.route.monsters[0]) : 0;
    }
  }

  // este miniboss vem nesta sala? (sempre: na vez dele; senão, a chance da sala)
  miniHere(kind) {
    const MB = this.D.minibosses;
    if (MB && MB.always && this.miniAt && this.miniAt[kind] != null) {
      return !this.met[kind] && this.step >= this.miniAt[kind] && !!(MB[kind].rooms || {})[this.modId];
    }
    return rollMiniboss(this.D, kind, this.modId, this.met);
  }

  coinsOf(i) {
    return this.wallet ? this.wallet.coins(i) : 0;
  }

  canAffordRevive() {
    if (this.villageLost) return false; // os aldeões morreram: não há o que salvar pagando
    if (this.treeLost) return false; // a porta da Árvore caiu
    const price = this.revivePrice();
    return this.players.some((q, i) => this.coinsOf(i) >= price);
  }

  openRevive() {
    const price = this.revivePrice();
    this.reviveOffer = { price, t: 12, t0: 12, sel: this.canAffordRevive() ? 0 : 1 };
    this.audio.play('select', { volume: 0.8, pitch: 0.7 });
    this.pveHud.showRevive(this.reviveLines());
  }

  reviveLines() {
    const o = this.reviveOffer;
    const names = this.hud.names || [];
    const who = this.players.map((q, i) => ({ name: (this.coop && names[i]) || (this.coop ? `P${i + 1}` : tl('Você')), coins: this.coinsOf(i), ok: this.coinsOf(i) >= o.price }));
    return { price: o.price, t: o.t, left: o.t / o.t0, sel: o.sel, who, coop: this.coop };
  }

  updateRevive(dt) {
    const o = this.reviveOffer;
    o.t -= dt;
    let payer = -1;
    let quit = o.t <= 0;
    this.views.forEach((V, i) => {
      const pr = V.inp.pressed || {};
      const mn = V.inp.menu || {};
      // ◀ ▶ (▲ ▼) troca o cartão; A confirma o cartão marcado; B desiste direto
      const to = mn.up || mn.left ? 0 : mn.down || mn.right ? 1 : o.sel;
      if (to !== o.sel) { o.sel = to; this.audio.play('select'); }
      if (pr.jump) {
        if (o.sel === 1) quit = true;
        else if (this.coinsOf(i) >= o.price && payer < 0) payer = i;
        else this.audio.play('denied');
      }
      if (pr.physical) quit = true;
    });
    // clique/toque num cartão (só vale no aparelho local: online, a escolha viaja pelo controle)
    const ck = this.pveHud.reviveClick;
    if (ck !== undefined && ck !== null) {
      this.pveHud.reviveClick = null;
      if (!this.net) {
        if (ck === 1) quit = true;
        else { const i = this.players.findIndex((q, k) => this.coinsOf(k) >= o.price); if (i >= 0) payer = i; else this.audio.play('denied'); }
      }
    }
    if (payer >= 0) {
      this.wallet.spend(payer, o.price);
      this.reviveOffer = null;
      this.pveHud.showRevive(null);
      this.pveHud.setCoins(this.coinsTotal ? this.coinsTotal() : 0);
      this.revives = (this.revives || 0) + 1;
      for (const pl of this.players) {
        this.rescue && this.rescue.clear(pl);
        pl.health = Math.round(pl.maxHealth * 0.5);
        pl.vel.set(0, 0, 0);
        pl.setState('idle');
        pl.anim.play('idle', { restart: true });
        pl.invuln = Math.max(pl.invuln || 0, 2.5);
      }
      this.phase = this.deadFrom || 'explore';
      this.phaseTime = 0;
      this.reviveAsked = false;
      this.hud.callout('DE VOLTA!', '#7dffb0');
      feedback(this.world, 'revive');
      this.popup(payer, `-${o.price} MOEDAS`, '#ffc040');
      return;
    }
    if (quit) {
      this.reviveOffer = null;
      this.pveHud.showRevive(null);
      this.phaseTime = 2.6; // segue para o fim (a tela escurece)
      return;
    }
    this.pveHud.showRevive(this.reviveLines());
  }

  // PAREDES TRANSPARENTES (feedback do dono, 2026-11-14: "em algumas salas é possível enxergar outras salas através de
  // paredes que ficam meio transparentes"): a parede entre a câmera e o jogador fica transparente (CameraRig) — e atrás
  // dela aparecia a sala vizinha, montada no mesmo cenário. Agora só a sala atual (e o que encosta nela) fica visível;
  // atrás da parede transparente fica o escuro. As peças que cobrem várias salas (o chão inteiro) continuam.
  cullRooms(rects) {
    const g = this.world.arena && this.world.arena.group;
    if (!g || !rects || !rects.length) return;
    if (!this.roomCull) {
      this.roomCull = [];
      g.updateMatrixWorld(true);
      g.traverse((o) => {
        if (!o.isMesh) return;
        this.roomCull.push({ o, bb: new THREE.Box3().setFromObject(o), vis: o.visible });
      });
    }
    const pad = 1.0;
    for (const c of this.roomCull) {
      const b = c.bb;
      const inside = rects.some((r) => b.max.x >= r.minX - pad && b.min.x <= r.maxX + pad && b.max.z >= r.minZ - pad && b.min.z <= r.maxZ + pad);
      c.o.visible = c.vis && inside;
    }
  }

  // a sala limpa / a próxima sala: quem está caído levanta (quem está no caixão não)
  revivePlayers() {
    if (!this.coop) return;
    this.rescue && this.rescue.liftAll();
  }

  // a sala começa (depois que a tela clareia): luta, chefe, espreita ou o hall
  arriveModule() {
    const M = this.mod;
    if (this.pveHud) {
      this.pveHud.setPlace(this.D.place, '');
      this.pveHud.setObjective(M.objective || (M.kind === 'fight' ? 'Derrote os monstros' : 'Escolha uma porta'));
    }
    this.activeCrack = this.cracks[this.modId] || null;
    if (this.backFromStash || M.kind === 'stash') {
      // o almoxarifado e a volta dele: sem luta, as portas abertas
      this.encounter = null;
      this.unlockExits(M.kind === 'stash' ? M.hint : null);
      if (M.kind === 'stash') this.hintT = 6;
    } else if (this.via && this.via.padlock === 'vault' && M.kind !== 'boss') {
      this.encounter = null;
      this.unlockExits(null);
    } else if (M.kind === 'waves') this.startWaves(M);
    else if (M.kind === 'fight') this.startEncounter(M, this.via ? this.via.count : 2);
    else if (M.kind === 'boss' && M.bossTrigger) {
      // a sala do chefe começa calma (a biblioteca): a luta só quando alguém passa do gatilho (o bunker)
      this.encounter = null;
      this.pendingBoss = M;
      if (this.pveHud) { this.pveHud.hint(M.hint || null); this.hintT = 8; }
    } else if (M.kind === 'boss') this.startBoss(M);
    else if (M.kind === 'parkour' || M.kind === 'maze') {
      this.encounter = null;
      this.unlockExits(M.hint);
      this.hintT = 8;
    } else {
      this.encounter = null;
      this.unlockExits(M.kind === 'stalk' ? (M.hint || 'Uma fresta… NÃO OLHE para ela (defenda para desviar o olhar) · escolha uma porta') : null);
      // o BILU (miniboss sorteado por sala): rápido e fraco, morre e volta noutro canto
      if (M.kind === 'stalk' && this.miniHere('bilu')) {
        this.met.bilu = true;
        this.bilu = new BiluStalker(this, M);
        // (dono, 2026-11-21: "na sala do Bilu tem como fugir pela porta, não deveria") as saídas ficam trancadas até
        // ele cair de vez — antes abriam na entrada, e o interagir (no P2 o mesmo botão da DEFESA, o de levantar o
        // amigo caído) levava pela porta no meio da luta
        for (const d of this.doors) if (d.exit) d.setLocked(true);
        this.biluLock = true;
        this.pveHud.setObjective('Derrote o Bilu');
        this.pveHud.hint('Um barulho de bicho no escuro… o BILU RODEIA e ataca pelas COSTAS, CORRE em cima de quem está longe e tosse de um lado para voltar pelo outro (os olhos verdes piscam). Fraco, mas VOLTA depois de cair');
        this.hintT = 7;
      }
    }
  }

  // uma sala do tipo `kind` ficou limpa: conta e, se o arquivo de cenas tiver uma para este momento, ela entra logo
  // depois do "SALA LIMPA" (nenhum código de fase aqui: quem decide é pve/scenes.js). Online não tem cena (os dois
  // computadores teriam de avançar juntos).
  afterRoom(kind) {
    this.roomsCleared = this.roomsCleared || {};
    const count = (this.roomsCleared[kind] = (this.roomsCleared[kind] || 0) + 1);
    if (this.net || this.dialogue || this.sceneQ) return;
    const scene = pickScene({ dungeon: this.D.id, kind, count, hasTeam: !!(this.teamDefs.length || this.coop), bearer: this.run?.simbolo || null, seen: (this.run && this.run.scenes) || [] });
    if (scene) this.sceneQ = { scene, t: 1.2 };
  }

  speakerOf(who) { return { who, ...this.speakerInfo(who) }; } // `who` acha a voz da fala (audio/voices.js)
  speakerInfo(who) {
    if (who === 'liz|player') { // a Liz do grupo, em qualquer versão; sem ela, quem joga
      const L = this.cloneDefs.find((d) => /^liz/.test(d.id));
      return L ? { name: storyName(L), color: L.color, portrait: this.portraits[L.id] || '', voice: playerVoice(L.id) } : this.speakerInfo('player');
    }
    // 'team': no coop quem responde é o 2º jogador; sozinho com time, o primeiro do time
    // 'bearer': quem se ofereceu para levar o Símbolo (pve/simbolo.js); 'bearer2': o 2º jogador
    const p2 = this.coop ? this.cloneDefs[1 + this.teamDefs.length] : null;
    if (who === 'bearer2' || (who === 'bearer' && (this.bearer === 1 || this.run?.simbolo === 'p2'))) who = 'team2';
    if (who === 'bearer') who = 'player';
    const def = who === 'team2' ? p2 : who === 'player' ? this.playerDef : who === 'team' ? (this.coop ? this.cloneDefs[1 + this.teamDefs.length] : this.teamDefs[0]) : this.cloneDefs.find((d) => d.id === who);
    if (def && who !== 'thiago') return { name: storyName(def), color: def.color, portrait: this.portraits[def.id] || '', voice: playerVoice(def.id) };
    if (def) return { name: storyName(def), color: def.color, portrait: this.portraits[def.id] || '' }; // o Thiago tem a voz dele
    // quem não joga (a Fazendeira do Ato 1 de Santo Berço): pve/scenes.js SPEAKERS, o nome traduzido
    const N = SPEAKERS[who];
    const C = N ? null : ROSTER.find((c) => c.id === who); // alguém do elenco que não está no grupo (a Floresta: quem está na bolsa)
    if (C) return { name: storyName(C), color: C.color, portrait: this.portraits[who] || '', voice: playerVoice(who) };
    return N ? { name: t(N.name), color: N.color, portrait: this.portraits[who] || '' } : { name: who, color: '#fff', portrait: '' };
  }

  // A FALA SOLTA de um NPC (o Minerador chamando pelo caminho nas Minas): a mesma caixa da cena, com retrato e nome,
  // mas sem parar o jogo nem pedir botão — some sozinha depois de `time` segundos (a próxima substitui)
  bark(who, text, time = 4) {
    const S = this.speakerOf(who);
    if (!this.dialogue) this.audio.sayLine({ ...S, text });
    let el = this.barkEl;
    if (!el) {
      el = document.createElement('div');
      el.id = 'npcbark';
      el.innerHTML = '<div class="dl-card"><img class="dl-face" alt=""><div class="dl-body"><b class="dl-name"></b><p class="dl-text"></p></div></div>';
      (document.getElementById('hud') || document.body).appendChild(el);
      this.barkEl = el;
    }
    const face = el.querySelector('.dl-face');
    face.src = S.portrait || '';
    face.style.display = S.portrait ? '' : 'none';
    const name = el.querySelector('.dl-name');
    name.textContent = S.name;
    name.style.color = S.color || '#fff';
    el.style.setProperty('--c', S.color || '#fff');
    el.querySelector('.dl-text').textContent = text.charAt(0).toUpperCase() + text.slice(1); // ("Minerador: fiquem…" chegava com minúscula)
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    clearTimeout(this.barkTimer);
    this.barkTimer = setTimeout(() => el.classList.remove('on'), time * 1000);
  }

  startScene(scene) {
    if (this.run) this.run.scenes = [...(this.run.scenes || []), scene.id];
    const eu = this.kenanPlays && scene.lines.some((l) => l.who === 'kenan'); // o Kenan jogável não conversa com ele mesmo: as falas do jogador saem
    const lines = scene.lines.filter((l) => (l.who !== 'thiago' || !(this.net || this.thiagoPlays)) && !(eu && l.who === 'player')).map((l) => ({ ...this.speakerOf(l.who), text: t(l.key), time: l.time && this.audio.canVoice(l.who, t(l.key)) ? l.time : 0 }));
    for (const q of this.players) { q.vel.set(0, 0, 0); if (q.state === 'run' || q.state === 'walk') q.setState('idle'); }
    this.scene = scene.id;
    // NADA MAIS NA TELA durante a fala (dono, 2026-12-13: "nenhum outro UI deve aparecer enquanto o diálogo com npc está na
    // tela"): a classe esconde o HUD, as tarefas, os avisos e as placas (styles.css body.pve-talking); a caixa fica
    document.body.classList.add('pve-talking');
    for (const V of this.views || []) { V.prompt?.hide(); for (const m of [V.arrowChest, ...(V.arrowDoors || [])]) if (m) m.visible = false; } // a placa de interagir e as setas do chão
    this.world.fieldProps?.hideMarks?.(); // a placa "Pegar" dos arremessáveis (3D) some junto
    if (this.farm?.mark) this.farm.mark.visible = false;
    this.vila?.hideMarks();
    this.minas?.hideMarks();
    this.bunker?.hideMarks();
    this.labirinto?.hideMarks();
    this.caverna?.hideMarks();
    this.audio.preloadVoices(lines);
    this.dialogue = new DialogueBox(this.hud.root, lines, {
      source: deviceOf(this.player.input?.source),
      onLine: (l) => { this.audio.play('select', { volume: 0.5 }); this.audio.sayLine(l); },
      noClick: !!this.net,
    });
  }

  endScene() {
    this.audio.stopVoice();
    this.dialogue = null;
    document.body.classList.remove('pve-talking');
    this.scene = null;
    const f = this.afterScene;
    this.afterScene = null;
    this.talkShot = null;
    this.talkWide = false;
    if (this.talkFov) { this.world.camera.fov = this.talkFov; this.world.camera.updateProjectionMatrix(); this.talkFov = null; }
    if (f) f();
  }

  // FALAR com um NPC (o botão de interagir): a cena do que ele tem a dizer agora (pve/fazenda.js talkScene)
  // A MARCAÇÃO DA CONVERSA (dono, 2026-12-21: "nos diálogos precisa de uma reposição de personagens… a fala começa de onde
  // o player estava", e ele ficava enfiado no Minerador): quem fala fica a pelo menos TALK_STAGE.near do NPC, do lado em
  // que já estava (longe demais não puxa: o Taverneiro atrás do balcão), o parceiro e o Thiago lado a lado, sem atravessar
  // parede (resolveBody)
  stageTalk(T, p = this.player) {
    const S = TALK_STAGE;
    if (!p || !T?.pos) return;
    let dx = p.pos.x - T.pos.x;
    let dz = p.pos.z - T.pos.z;
    let L = Math.hypot(dx, dz);
    if (L < 0.05 && T.face) { dx = T.face.x - T.pos.x; dz = T.face.z - T.pos.z; L = Math.hypot(dx, dz); }
    if (L < 0.05) { dx = 0; dz = 1; L = 1; }
    dx /= L; dz /= L;
    const D = Math.max(S.near, Math.min(L, S.far));
    const px = -dz; const pz = dx; // de lado
    // (quem está longe, noutra casa ou na outra ponta da vila, fica onde está)
    const who = [p, ...this.players.filter((q) => q !== p && q.state !== 'ko' && this.hears(q, T)), ...(this.thiago && !this.net ? [this.thiago] : [])];
    who.forEach((q, i) => {
      const side = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * S.gap;
      const back = i === 0 ? 0 : 0.35;
      const x = T.pos.x + dx * (D + back) + px * side;
      const z = T.pos.z + dz * (D + back) + pz * side;
      if (i === 0 && L >= S.near && L <= S.far) return; // já está num bom lugar: não mexe em quem fala
      if (i > 0 && Math.hypot(q.pos.x - x, q.pos.z - z) < 0.6) return;
      q.pos.x = x;
      q.pos.z = z;
      if (this.world.arena) resolveBody(this.world.arena, q.pos, q.radius || 0.5);
      if (q.vel) q.vel.set(0, 0, 0);
    });
  }

  hears(q, T) { return !this.vila || distXZ(q.pos, T.pos) < 14; } // na vila cada um anda por conta própria

  talkTo(T, V = null) {
    if (this.views.some((o) => o.passing)) return; // alguém no meio de uma porta: a fala espera a tela dele voltar
    const host = T.host || this.farm; // a Fazendeira (pve/fazenda.js) ou a gente da vila de dia (pve/vila.js)
    if (this.dialogue || this.sceneQ || !host) return;
    const act = host.action && host.action(T);
    if (act) { act(V ? V.i || 0 : 0); return; } // quem apertou (o P2 no coop abre a tela no controle dele) // PARTIR PARA AS MINAS: uma ação, não uma conversa
    const id = host.talkScene(T);
    const scene = sceneById(id, !!(this.teamDefs.length || this.coop), undefined, this.run?.simbolo || null);
    if (!scene) return;
    const speaker = this.vila && V ? V.p : this.player;
    this.stageTalk(T, speaker);
    for (const q of this.players) if (q.state !== 'ko' && this.hears(q, T)) q.yaw = Math.atan2(T.pos.x - q.pos.x, T.pos.z - q.pos.z);
    this.startScene(scene);
    // a câmera de CONVERSA: de frente para quem fala (o mundo para com a caixa aberta, então o plano fica parado; ao
    // fechar, a câmera da luta volta sozinha)
    const shot = host.talkShot && host.talkShot(speaker, T);
    this.hintT = 0;
    this.pveHud.hint('');
    if (this.farm?.mark) this.farm.mark.visible = false; // o farm.update para junto com o mundo
    this.vila?.hideMarks();
    this.minas?.hideMarks();
    this.bunker?.hideMarks();
    this.labirinto?.hideMarks();
    this.caverna?.hideMarks();
    if (shot) {
      const cam = this.world.camera;
      this.talkShot = shot; // aplicado a cada quadro enquanto a caixa está aberta (o update da luta deste quadro ainda mexe nela)
      if (shot.fov) { this.talkFov = cam.fov; cam.fov = shot.fov; cam.updateProjectionMatrix(); }
    }
    this.afterScene = () => host.onTalked(id, T);
  }

  unlockExits(hint) {
    for (const d of this.doors) if (d.exit) d.setLocked(false);
    if (!this.pveHud) return;
    this.pveHud.setObjective(this.mod && this.mod.kind === 'maze' ? this.mod.objective || 'Ache a saída' : 'Escolha uma porta');
    this.pveHud.hint(hint || actionLabel(0, 'interact', deviceOf(this.player.input?.source)) + ' abre portas, baús e gavetas · setas AMARELAS: as portas · seta AZUL: um baú (opcional)');
    this.hintT = 4;
  }

  // atravessou uma porta: a tela escurece, a próxima sala monta, a tela clareia
  startTransit(e) {
    this.transit = { e, t: 0, moved: false, shown: false };
    this.pveHud.fade(true, 0.35);
    for (const p of this.players) {
      if (p.state === 'ko') continue;
      p.cancelAction && p.cancelAction();
      p.setState('intro');
      p.vel.set(0, 0, 0);
      p.anim.play('walk', { restart: true });
    }
    this.audio.play('steps', { volume: 0.6 });
  }

  updateTransit(dt) {
    const T = this.transit;
    T.t += dt;
    if (T.t > 0.4 && !T.moved) {
      T.moved = true;
      this.enterModule(T.e.to, T.e);
      this.audio.play('creak', { volume: 0.7, pitch: 0.8 });
    }
    if (T.t > 0.5 && !T.shown) { T.shown = true; this.pveHud.fade(false, 0.5); }
    if (T.t > 0.8) {
      this.transit = null;
      for (const p of this.players) if (p.state === 'intro') p.setState('idle');
      this.arriveModule();
    }
  }

  // band: { z, half } = a barreira só vale nessa faixa de z (a porta de saída da Torre fica em z 0, e o labirinto e as
  // pilastras estão a leste dela, noutras faixas: sem a faixa a barreira invisível as bloqueava inteiras)
  addGate(x, side, { visual = true, band = null } = {}) {
    const g = { x, side, open: false, band };
    if (visual) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ color: 0x050306, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
      m.position.set(x, 1.6, 0);
      m.rotation.y = Math.PI / 2;
      this.world.scene.add(m);
      g.mesh = m;
      g.k = 0;
    }
    this.gates.push(g);
    return g;
  }

  openGate(g) {
    if (!g || g.open) return;
    g.open = true;
    this.audio.play('creak', { volume: 0.8 });
  }

  // a NEBLINA que engrossa a cada sala (D.mist): 0 no começo da rota, ~0,85 na última sala antes do chefe, 1 no chefe.
  // A cor e a densidade do fog da cena seguem devagar (sem salto na troca de sala) e a névoa rasteira acompanha.
  mistLevel() {
    const M = this.mod;
    if (!M) return 0;
    if (M.kind === 'boss' || this.modId === this.D.bossModule) return 1;
    if (M.kind === 'start') return 0;
    return Math.min(0.85, 0.85 * this.step / Math.max(1, this.routeLen));
  }

  updateMist(dt) {
    const fog = this.world.scene.fog;
    const X = this.D.mist;
    if (!fog || fog.density === undefined) return;
    const want = this.mistLevel();
    this.mistK = this.mistK === undefined ? want : this.mistK + (want - this.mistK) * Math.min(1, dt * 0.8);
    const k = this.mistK;
    const a = k < 0.85 ? X.from : X.to, b = k < 0.85 ? X.to : X.boss;
    const t = k < 0.85 ? k / 0.85 : (k - 0.85) / 0.15;
    fog.density = a.density + (b.density - a.density) * t;
    if (!this.mistA) { this.mistA = new THREE.Color(); this.mistB = new THREE.Color(); }
    fog.color.copy(this.mistA.setHex(a.color)).lerp(this.mistB.setHex(b.color), t);
    // a névoa rasteira: fumaça baixa e lenta em volta de quem joga (nada no corredor do começo)
    if (X.wisps && k > 0.05 && this.player && Math.random() < dt * X.wisps * k) {
      const p = this.player.pos, ang = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 5;
      const at = new THREE.Vector3(p.x + Math.sin(ang) * r, 0.15 + Math.random() * 0.35, p.z + Math.cos(ang) * r);
      this.world.fx.burst(at, { count: 1, color: 0x8a9496, kind: 'smoke', speed: 0.15, up: 0.05, life: 3.2, size: 1.6 + k * 1.2, grow: 1 });
    }
  }

  // a porta trancada: ninguém passa — os DOIS jogadores (antes só o 1º: em dupla o 2º atravessava a saída fechada e a
  // chefe ia atrás e ficava presa no corredor final, relato do dono 2026-11-08) e o inimigo (a chefe)
  applyGates(dt) {
    const bodies = [...this.players];
    if (this.enemy && !this.enemy.lurking && !bodies.includes(this.enemy)) bodies.push(this.enemy);
    for (const g of this.gates) {
      if (g.mesh) {
        g.k += ((g.open ? 0 : 0.86) - g.k) * Math.min(1, dt * 4);
        g.mesh.material.opacity = g.k;
        g.mesh.visible = g.k > 0.02;
        if (!g.open && Math.random() < dt * 10) this.world.fx.burst(v1.set(g.x, 0.4 + Math.random() * 2.2, (Math.random() - 0.5) * 2.4).clone(), { count: 1, color: Math.random() < 0.3 ? 0xf2c230 : 0x1a1418, kind: Math.random() < 0.3 ? undefined : 'smoke', speed: 0.4, life: 0.8, size: 0.25 });
      }
      if (g.open) continue;
      for (const p of bodies) {
        if (!p || !p.pos) continue;
        if (g.band && Math.abs(p.pos.z - g.band.z) > g.band.half) continue;
        if (g.side === 'max' && p.pos.x > g.x - 0.55) p.pos.x = g.x - 0.55;
        if (g.side === 'min' && p.pos.x < g.x + 0.55) p.pos.x = g.x + 0.55;
      }
    }
  }

  // a luta da sala na ESCOLA: os ZUMBIS DE SANGUE (cânone: o bombeiro Jorge virou um; PROPOSTA: os outros e quantos).
  // O inimigo da vez fica escondido (é o "dono" dos zumbis); a sala termina quando não sobra zumbi.
  startZombieEncounter(r, count = 2) {
    const e = this.enemy;
    this.encounter = { room: r, done: false, koAt: this.world.time, zombies: true };
    e.pos.set(r.spawn.x, 0, r.spawn.z);
    for (let i = 0; i < count; i++) {
      const strong = count >= 3 && i === 0;
      const ang = Math.PI / 2 + ((i + 0.5) / count) * Math.PI * 2;
      const pos = new THREE.Vector3(r.spawn.x + Math.sin(ang) * (count > 1 ? 2.2 : 0), 0, r.spawn.z + Math.cos(ang) * (count > 1 ? 2.2 : 0));
      resolveBody(this.world.arena, pos, 0.8);
      const z = new BloodZombie(e, this.world, pos, { strong, duration: Infinity, hp: Math.round(ZOMBIE_HP[strong ? 'strong' : 'weak'] * this.scale.hp) });
      z.onDestroyed = () => this.onZombieSlain(z);
      this.world.addNpc(z);
      this.copias.push(z);
    }
    e.cpuEdge = { dealt: this.scale.dealt * MINION_DEALT, taken: 1 };
    this.audio.play('fearGaze', { volume: 0.5, pitch: 0.6 });
    this.pveHud.hint(null);
  }

  onZombieSlain(z) {
    this.stats.kills++;
    if (this.relicFx && z.pos) this.relicFx.onKill(z.pos);
    this.fever && this.fever.onKill(z.pos);
    const X = this.D.xp;
    // na ÁRVORE (a parte 3 do Samhain) abate não dá XP e a cura cai menos (dono, 2026-11-19: "você chegar na parte 3
    // com oque você conseguiu upar na parte um … E na parte 3 sobreviver com oque upou antes")
    if (!this.tree) this.giveXp(z.foe === 'kerberos' && X.kerberos ? X.kerberos : z.giant ? X.gigante || X.zumbiForte * 2 : z.foe && X[z.foe] ? X[z.foe] : z.strong ? X.zumbiForte : X.zumbi);
    this.tryHeal(z.pos, (z.giant ? 2 : z.strong ? 1 : 0.6) * (this.tree ? 0.5 : 1));
    if (this.mods.killHeal) for (const pl of this.players) if (pl.state !== 'ko') pl.health = Math.min(pl.maxHealth, pl.health + pl.maxHealth * this.mods.killHeal * 0.5);
    if (z.summoned && Math.random() < INK_DROP.chance) this.dropInk(z.pos);
  }

  // a TINTA SECA (pve/amigo.js INK_DROP): devolve sanidade e, por um tempo, os golpes no Amigo racham a casca de tinta
  dropInk(pos) {
    const k = new Pickup(this.world, { kind: 'ink', pos: { x: pos.x, z: pos.z }, onTake: () => {
      for (const pl of this.players) {
        if (pl.state === 'ko') continue;
        if (pl.energy !== undefined) pl.energy = Math.min(pl.maxEnergy, pl.energy + pl.maxEnergy * INK_DROP.sanity);
      }
      const b = this.enemy;
      if (b && b.cpuEdge && b.state !== 'ko' && !this.inkCrack) {
        this.inkCrack = true;
        b.cpuEdge = { ...b.cpuEdge, taken: (b.cpuEdge.taken ?? 1) * INK_DROP.mult };
        this.world.after(INK_DROP.time, () => { this.inkCrack = false; if (b.cpuEdge) b.cpuEdge = { ...b.cpuEdge, taken: (b.cpuEdge.taken ?? 1) / INK_DROP.mult }; });
      }
      this.hud.callout('TINTA SECA: A CASCA DELE RACHA', '#d8702a');
    } });
    this.pickups.push(k);
  }

  // ------------------------------------------------ FASE DE ONDAS (a Ilha de Tipora; pedido do dono, 2026-11-18/19)
  // Mapa aberto, sem portas: as ondas de Zumbis de Sangue chegam pela borda da praça; a cada `bossEvery` ondas vem o
  // ZUMBI GIGANTE sozinho (o minichefe) e a última onda é o chefe da fase. Entre as ondas, um respiro de alguns segundos.
  startWaves(M) {
    const W = this.D.waves;
    const plan = wavePlan(this.D, this.run.difficulty);
    const total = plan.length;
    this.waves = { n: 0, total, plan, wait: W.firstDelay ?? 5, M };
    this.encounter = null;
    this.step = 0;
    this.routeLen = total - 1; // a tela do fim: as ondas antes do chefe
    // TREB CIACH: a praça ampliada até as portas das casas, e a vila (as lamparinas e os aldeões; pve/samhain.js)
    if (W.bounds && this.world.arena) this.world.arena.radius = Math.max(this.world.arena.radius, W.bounds);
    if (W.village) {
      this.village = new SamhainVillage(this, W);
      // os ITENS DA VIGÍLIA só na Árvore (dono, 2026-11-19: "Os itens como a tocha, e a lanterna de porco só devem
      // aparecer na parte 3 e nao na 1"): na vila não há mensageiro
    }
    // SANTO BERÇO, ATO 1: a vaca Jennifer, a Fazendeira e a névoa da mata (pve/fazenda.js); a conversa de abertura
    if (W.farm) {
      preloadPveArena(VILA.dayArena).catch(() => {}); // online também: os dois computadores precisam do mesmo chão na vila // a vila de dia (pve/vila.js) usa o cenário do dia
      this.farm = new FarmAct(this, W);
      // as TAREFAS no canto (pve/tasks.js); cumpridas vão para o save da campanha (as conquistas leem dali)
      if (this.tasks) this.tasks.dispose();
      this.tasks = new TaskList(this.hud.root, this.run, {
        onDone: (id) => this.onTaskDone && this.onTaskDone(this.D.id, id),
        onNotice: (txt) => this.hud.callout(txt, '#7dffb0'),
      });
      this.farm.setupTasks(this.tasks);
      this.openScene('start'); // só a ABERTURA é automática; o resto é falando com a Fazendeira
    }
    // A FLORESTA DAS ARANHAS (pve/floresta.js): sem ondas; o cenário e o andamento são do ato
    if (W.forest) {
      this.waves.n = total;
      if (this.items) { this.items.dispose(); this.items = null; } // o barril e as cadeiras do bar ficaram para trás
      this.swapArena(createFloresta, 'Floresta');
      this.floresta = new FlorestaAct(this);
    }
    const R = this.run.resume;
    if (R && R.dungeon === this.D.id && !this.net) this.applyResume(R);
    // SERTÃO DO QUIBUNGO: as lamparinas do Cristino pelo morro, para pegar e arremessar nos bichos (pve/lamparinas.js)
    if (W.lanterns) {
      if (this.items) this.items.dispose();
      this.items = new SertaoLanterns(this, W.lanterns === true ? {} : W.lanterns);
    }
    this.waveObjective();
  }

  // a vila caiu: nenhum aldeão vivo — a tentativa acaba (sem voltar à vida com moedas)
  onVillageLost() {
    if (this.phase === 'dead') return;
    this.villageLost = true;
    this.deadFrom = 'fight';
    this.phase = 'dead';
    this.phaseTime = 0;
    this.hud.callout('NENHUM ALDEÃO SOBREVIVEU', '#ff4a3a');
    this.audio.play('ko', { volume: 1.2 });
    this.pveHud.hint(null);
  }

  // a Jennifer morreu: a fase continua, os bônus da Taverna ficam bloqueados e as ondas que faltam vêm MAIS FORTES
  // (dono, 2026-12-18; FARM.mourn): a vida em spawnFoe, o dano aqui (a onda em curso) e em startWave (as seguintes)
  onFarmLost() {
    this.farmLost = true;
    if (this.run) this.run.santoBercoJenniferAlive = false;
    this.hud.callout(t('farm.dead'), '#ff4a3a');
    this.pveHud.hint(t('farm.dead_hint'));
    this.hintT = 9;
    if (this.enemy && this.enemy.cpuEdge) this.enemy.cpuEdge.dealt *= FARM.mourn.dealt;
    this.waveObjective();
  }

  // uma CENA de um momento da fase (pve/scenes.js: { kind, count }), sem sala: a abertura, depois da onda n, o fim.
  // Com câmera de abertura (a Fazenda: introShots), a cena espera os planos acabarem.
  openScene(kind, count = 1) {
    if (this.net || this.dialogue || this.sceneQ) return false;
    const scene = pickScene({ dungeon: this.D.id, kind, count, hasTeam: !!(this.teamDefs.length || this.coop), bearer: this.run?.simbolo || null, seen: (this.run && this.run.scenes) || [] });
    if (!scene) return false;
    let t = kind === 'start' ? 0.3 : 1.2;
    if (kind === 'start' && this.farm && this.world.cameraRig && this.world.cameraRig.playShots) {
      // a fala entra no último plano (a caixa de fala para o mundo e a câmera junto)
      const shots = this.farm.introShots();
      this.world.cameraRig.playShots(shots);
      t = shots.reduce((a, q) => a + q.dur, 0) - 0.6;
    }
    this.sceneQ = { scene, t };
    return true;
  }

  // a tempestade vencida: a FUGA pelo CORREDOR DAS LAMPARINAS até a Árvore Anciã (a parte 2; pve/corredor.js)
  startRunner(enc) {
    enc.done = true;
    this.checkpoint('corredor', this.waves ? this.waves.total : 0);
    this.runnerPending = true; // a cena da horda até o corredor abrir: nada de escolha no meio (o mundo pararia)
    if (this.items) { this.items.dispose(); this.items = null; }
    this.revivePlayers();
    // a cena da HORDA fechando o cerco (pve/samhain.js hordeScene) e só então a fuga
    const scene = this.village ? 3.2 : 0;
    if (this.village) this.village.hordeScene(scene, LanternRun.entrance());
    else this.hud.callout('ELAS NÃO PARAM DE VIR', '#c8d8ff');
    this.world.after(scene, () => { if (!this.disposed) this.pveHud.fade(true, 0.6); });
    this.world.after(scene + 0.8, () => {
      if (this.disposed || this.phase === 'dead') return;
      if (this.village) this.village.clearHorde();
      this.runner = new LanternRun(this);
      this.runner.start();
      this.runnerPending = false;
      this.enemy.cpuEdge = { dealt: 1, taken: 1 }; // o dano do corredor já vem pela fração da vida
      for (const v of this.views) v.rig && v.rig.update(0, [v.p], true);
      this.pveHud.fade(false, 0.6);
    });
  }

  // chegou na árvore: as lamparinas acesas ficam na tentativa e enfraquecem a parte 3, a DEFESA DA ÁRVORE ANCIÃ
  onRunnerDone(lit) {
    this.run.samhainLamps = lit;
    this.stats.lamps = lit;
    this.hud.callout(`A ÁRVORE ANCIÃ · ${lit} ${lit === 1 ? 'LAMPARINA ACESA' : 'LAMPARINAS ACESAS'}`, '#ffd84a');
    this.pveHud.fade(true, 0.7);
    // (dono, 2026-12-13: "a tela ficou preta da fase 2 para a fase 3") a escolha de nível abria NESTE instante (o corredor
    // acabou): a cortina preta fica por cima da tela de escolha e o mundo para enquanto se escolhe, então o relógio que
    // tira a cortina não andava — escolhia-se às cegas. As escolhas esperam a troca de parte terminar.
    this.partSwap = true;
    this.world.after(0.9, () => {
      if (this.disposed || this.phase === 'dead') { this.partSwap = false; return; }
      this.startTree(lit);
      this.pveHud.fade(false, 0.8);
      this.world.after(0.8, () => { this.partSwap = false; });
    });
  }

  // a PARTE 3 (pve/arvore.js): a clareira da Árvore Anciã no centro do mundo; as ondas recomeçam do zero, com fim, sem
  // mostrar o total; a porta de pedra do arsenal é o alvo e, se cair, a tentativa acaba
  startTree(lit) {
    if (this.runner) { this.runner.dispose(); this.runner = null; }
    if (this.village) { this.villagersLeft = this.village.alive; this.stats.villagersLeft = this.village.alive; this.stats.villagersTotal = this.village.total; this.village.dispose(); this.village = null; }
    for (const k of this.pickups) if (k instanceof Chest && k.dispose) k.dispose(); // os baús da praça ficam na vila
    this.pickups = this.pickups.filter((k) => k.alive !== false && !(k instanceof Chest));
    this.tree = new TreeDefense(this, lit);
    this.tree.hpMul = 1 - treeWeaken(lit) * TREE.hpCut;
    // os ITENS DA VIGÍLIA na Árvore: o aldeão sobe pelo alçapão e deixa a caixa no caminho, à frente da porta
    if (this.items) this.items.dispose();
    const hatch = this.tree.door.pos;
    this.items = new SamhainItems(this, {
      first: 8,
      shelters: () => (this.tree ? [{ x: hatch.x, z: hatch.z + 0.6 }] : []),
      dropAt: (s) => ({ x: s.x + (Math.random() - 0.5) * 7, z: s.z + 4.5 + Math.random() * 2.5 }),
    });
    const plan = treePlan(this.run.difficulty, lit);
    const M = this.waves ? this.waves.M : this.mod;
    this.waves = { n: 0, total: plan.length, plan, wait: 6, M, tree: true };
    this.encounter = null;
    this.phase = 'explore';
    for (const [i, p] of this.players.entries()) {
      p.runDir = null;
      p.pos.set(i ? 1.4 : 0, 0, 15);
      p.vel.set(0, 0, 0);
      p.yaw = Math.PI; // de frente para a árvore (-z)
      if (p.state === 'ko') continue;
      p.setState('idle');
    }
    for (const v of this.views) v.rig && v.rig.update(0, [v.p], true);
    this.tree.intro();
    this.checkpoint('arvore', 0);
    // o RESGATE: os níveis guardados (os da vila que sobraram e as brasas do corredor) abrem agora, antes da 1ª onda
    if (this.pendingUps > 0) this.world.after(1.2, () => { if (this.tree && this.pendingUps > 0) this.hud.callout(`RESGATE: ${this.pendingUps} ${this.pendingUps === 1 ? 'NÍVEL' : 'NÍVEIS'}`, '#ffd84a'); });
    this.waveObjective();
  }

  // O PONTO DE RETOMADA (dono, 2026-12-13: "quando o player volta, ele reinicia desde a onda 1, mas permanece com as
  // coisas da fase … ele deve voltar para onda de onde parou"): a cada onda e a cada parte (vila → corredor → Árvore) a
  // tentativa guarda onde está — a onda em curso recomeça do começo dela, com as casas, os aldeões e os níveis guardados
  // como estavam. Vai para o save na hora (o `onCheckpoint` do flow.js): se o jogo travar e precisar sair, volta dali.
  checkpoint(part, wave = 0) {
    if (this.net || !this.run) return;
    const r = { dungeon: this.D.id, part, wave, pendingUps: this.pendingUps || 0 };
    if (this.village) r.houses = this.village.houses.map((h) => [Math.round(h.hp), h.villagers, h.visitors, h.state === 'ko' ? 1 : 0]);
    if (this.villagersLeft !== undefined) r.villagersLeft = this.villagersLeft;
    if (part === 'minas') r.minas = this.minas ? this.minas.saveState() : this.minasSaved || null; // onde na caverna (pve/minas.js)
    if (part === 'bunker') r.bunker = this.bunker ? this.bunker.saveState() : this.bunkerSaved || null; // o que já foi lido (pve/bunker.js)
    if (part === 'caverna') r.caverna = this.caverna ? this.caverna.saveState() : this.cavernaSaved || null; // em que etapa (pve/caverna.js)
    if (this.openedChests?.size) r.chests = [...this.openedChests];
    this.run.resume = r;
    if (this.onCheckpoint) this.onCheckpoint();
  }

  applyResume(R) {
    if (R.chests) this.openedChests = new Set(R.chests);
    const S = this.waves;
    if (R.houses && this.village) {
      R.houses.forEach(([hp, vil, vis, ko], i) => {
        const h = this.village.houses[i];
        if (!h) return;
        h.villagers = vil;
        h.visitors = vis;
        h.hp = ko ? 0 : Math.min(h.maxHp, Math.max(1, hp));
        if (ko) h.state = 'ko';
      });
    }
    if (R.villagersLeft !== undefined) this.villagersLeft = R.villagersLeft;
    if (R.pendingUps) this.pendingUps = (this.pendingUps || 0) + R.pendingUps;
    if (R.part === 'ondas' && R.wave > 0) {
      S.n = Math.min(R.wave, S.total - 1);
      this.step = Math.min(S.n, S.total - 1);
      S.wait = Math.max(S.wait, 6);
    } else if (R.part === 'corredor') {
      S.n = S.total;
      this.resumeLater = () => this.startRunner({});
    } else if (R.part === 'vila') {
      S.n = S.total;
      this.resumeLater = () => this.startVila({ resume: true });
    } else if (R.part === 'minas') {
      S.n = S.total;
      this.resumeLater = () => this.startMinas({ resume: true });
    } else if (R.part === 'bunker') {
      S.n = S.total;
      this.resumeLater = () => this.startBunker({ resume: true });
    } else if (R.part === 'labirinto') {
      S.n = S.total;
      this.resumeLater = () => this.startLabirinto({ resume: true });
    } else if (R.part === 'caverna') {
      S.n = S.total;
      this.resumeLater = () => this.startCaverna({ resume: true });
    } else if (R.part === 'arvore') {
      S.n = S.total;
      this.resumeLater = () => { this.startTree(this.run.samhainLamps || 0); this.waves.n = Math.min(R.wave, this.waves.total - 1); this.waveObjective(); };
    } else if (R.part === 'patio' && this.floresta) S.n = S.total; // o ato já nasce lá (pve/floresta.js `retorna`)
    else return;
    const where = R.part === 'patio' ? 'OS FUNDOS DO BAR' : R.part === 'vila' ? 'A VILA DE SANTO BERÇO' : R.part === 'minas' ? 'AS MINAS' : R.part === 'bunker' ? 'O BUNKER' : R.part === 'labirinto' ? 'O LABIRINTO INFINITO' : R.part === 'caverna' ? 'A CAVERNA CENTRAL' : R.part === 'corredor' ? 'O CORREDOR DAS LAMPARINAS' : R.part === 'arvore' ? `A ÁRVORE ANCIÃ, ONDA ${R.wave + 1}` : `ONDA ${R.wave + 1}`;
    this.resumeNote = `RETOMANDO: ${where}`;
  }

  // a porta do arsenal caiu: a tentativa acaba (sem voltar à vida com moedas)
  onTreeLost() {
    if (this.phase === 'dead') return;
    this.treeLost = true;
    this.deadFrom = 'fight';
    this.phase = 'dead';
    this.phaseTime = 0;
    this.hud.callout('A PORTA DO ARSENAL CAIU', '#ff4a3a');
    this.audio.play('ko', { volume: 1.2 });
    this.pveHud.hint(null);
  }

  // a última onda da Árvore vencida: a fase acaba como a queda de um chefe (a recompensa onde se está)
  finishTree(enc) {
    enc.done = true;
    // a cena de fechar o alçapão (pve/arvore.js closeDoor) e só então a vitória
    // e a ÁRVORE EM CHAMAS (cânone, ep. 3, 4h03): mais 2,6 s com a câmera aberta no fogo subindo pelo tronco
    if (this.tree) this.tree.closeDoor(2.6, 2.6);
    this.world.after(5.2, () => {
      if (this.disposed || this.phase === 'dead') return;
      this.finishStorm();
      this.hud.callout('A ÁRVORE ANCIÃ RESISTIU', '#ffd84a');
    });
  }

  // a TEMPESTADE (a última onda do Samhain) vencida: a fase acaba como a queda de um chefe (a recompensa onde se está)
  // ---------------------------------------------------------------- SANTO BERÇO: A VILA DE DIA (pve/vila.js)
  // a conversa com a Fazendeira fechou a noite: a tela escurece, o mapa volta de dia e o grupo anda pela vila sem
  // ondas até achar o Minerador. Retomando (o jogo fechou no meio do passeio), entra direto aqui.
  startVila({ resume = false } = {}) {
    if (this.vila || this.disposed) return;
    if (!resume) this.payPart('fazenda');
    this.checkpoint('vila');
    this.partSwap = true;
    this.pveHud.fade(true, resume ? 0 : 0.8);
    const go = () => {
      if (this.disposed || this.phase === 'dead') { this.partSwap = false; return; }
      this.swapToDay();
      if (this.farm) this.farm.toDay();
      this.casas = new Casas(this.world); // a Ferraria e a Taverna, junto da vila
      this.vila = new VilaAct(this);
      this.vila.setupTasks(this.tasks);
      for (const [i, p] of this.players.entries()) {
        p.runDir = null;
        p.pos.set(VILA.start.x + (i ? 1.4 : 0), 0, VILA.start.z + (i ? 0.6 : 0));
        p.vel.set(0, 0, 0);
        p.yaw = VILA.start.yaw;
        if (p.state !== 'ko') p.setState('idle');
      }
      this.revivePlayers();
      for (const v of this.views) v.rig && v.rig.update(0, [v.p], true);
      this.hud.callout('SANTO BERÇO · A MANHÃ SEGUINTE', '#ffd84a');
      this.pveHud.hint('A vila está calma: ande à vontade. A luz no chão marca as portas; na Taverna dá para comprar pratos para as Minas');
      this.hintT = 8;
      this.waveObjective();
      this.pveHud.fade(false, 1.0);
      this.world.after(0.8, () => { this.partSwap = false; });
    };
    // o cenário de dia é o mesmo .glb com outra luz: já veio no carregamento (setup); se não, espera chegar
    // ONLINE (lockstep): nada de esperar a promessa — cada computador a resolveria num quadro diferente e as duas
    // simulações se separariam. O .glb de dia já foi pedido no carregamento (setup) e o Ato 1 leva minutos: a troca
    // entra no mesmo quadro nos dois
    if (this.net) { this.world.after(0.9, go); return; }
    preloadPveArena(VILA.dayArena).then(() => this.world.after(resume ? 0 : 0.9, go), () => this.world.after(0.9, go));
  }

  // o MESMO mapa de dia: o cenário do dia (mesmas superfícies e terreno, outra luz, céu e névoa) troca o da noite
  swapToDay() {
    const A = ARENAS[VILA.dayArena];
    const w = this.world;
    if (!A || !w.arena || w.arena.id === VILA.dayArena) return;
    try {
      const day = A.create();
      day.build(w.scene);
      w.arena.dispose(w.scene);
      w.arena = day;
      accelerate(day.group);
      w.grade = gradeFor(VILA.dayArena);
    } catch (e) {
      console.warn('Vila: o cenário de dia', e);
    }
  }

  // ENTRAR NA FERRARIA / NA TAVERNA (dono, 2026-12-13: "outro mapa onde o player é teleportado"; 2026-12-23: "não deve levar
  // todos os players"): só a tela de QUEM ENTRA escurece e só ele passa; a casa existe ao lado da vila (pve/casas.js) e o
  // outro segue onde estava
  enterPlace(place, i = 0, spot = null) {
    const R = INTERIORS[place];
    if (!R || !this.casas) return;
    this.passDoor(i, () => {
      const E = spot || R.entry; // (a escada da Torre chega ao pé dela, não à porta)
      this.placeOne(i, E.x, 0, E.z, E.yaw);
      this.popup(i, R.name, R.color);
      this.vila.arrived(place, i);
    });
  }

  // SAIR: de costas para a porta, olhando a vila (a fachada vira para fora da casa: do centro dela para a porta)
  leavePlace(from, i = 0) {
    this.passDoor(i, () => {
      const door = this.vila.people.find((n) => n.id === `${from}_porta`);
      const body = SANTO_BERCO_CAMPO_SURFACES.find((o) => o.name === `${from}_corpo`);
      const yaw = body ? Math.atan2(door.pos.x - body.cx, door.pos.z - body.cz) : 0;
      this.placeOne(i, door.pos.x + Math.sin(yaw) * 0.6, door.pos.y, door.pos.z + Math.cos(yaw) * 0.6, yaw);
    });
  }

  passDoor(i, go) {
    const V = this.views[i];
    if (!this.vila || this.partSwap || !V || V.passing) return;
    V.passing = true;
    this.pveHud.fadeOne(i, true, 0.3);
    this.world.after(0.35, () => {
      if (this.disposed || !this.vila || this.partSwap) { V.passing = false; return; }
      go();
      this.waveObjective();
      this.pveHud.fadeOne(i, false, 0.45);
      this.world.after(0.4, () => { V.passing = false; });
    });
  }

  placeOne(i, x, y, z, yaw) {
    const V = this.views[i];
    const p = V.p;
    p.runDir = null;
    p.pos.set(x, y, z);
    // o outro já parado na soleira: ao lado dele, não dentro
    if (this.players.some((q) => q !== p && distXZ(q.pos, p.pos) < 0.9)) { p.pos.x += Math.cos(yaw) * 1.2; p.pos.z -= Math.sin(yaw) * 1.2; resolveBody(this.world.arena, p.pos, p.radius || 0.5); }
    p.vel.set(0, 0, 0);
    p.yaw = yaw;
    if (p.state !== 'ko') p.setState('idle');
    if (V.rig) { V.rig.yaw = yaw + Math.PI; V.rig.update(0, [p], true); } // atrás de quem entra (posição = alvo + (sin yaw, cos yaw)·distância)
  }

  // o grupo todo num ponto (o 2º jogador do coop ao lado)
  placePlayers(x, y, z, yaw) {
    for (const [i, p] of this.players.entries()) {
      p.runDir = null;
      p.pos.set(x + (i ? Math.cos(yaw) * 1.2 : 0), y, z - (i ? Math.sin(yaw) * 1.2 : 0));
      p.vel.set(0, 0, 0);
      p.yaw = yaw;
      if (p.state !== 'ko') p.setState('idle');
    }
    // a câmera atrás de quem entra/sai (posição = alvo + (sin yaw, cos yaw)·distância)
    for (const v of this.views) if (v.rig) { v.rig.yaw = yaw + Math.PI; v.rig.update(0, [v.p], true); }
  }

  // o Doutor: todos de vida cheia (os caídos do coop se levantam antes)
  healAll() {
    this.revivePlayers();
    for (const p of this.players) if (p.state !== 'ko') p.heal(p.maxHealth);
  }

  // PARTIR PARA AS MINAS: o grupo vai com o Minerador para a caverna (pve/minas.js, o Ato 2)
  leaveVila() {
    this.hud.callout('PARA AS MINAS', '#ffd84a');
    this.startMinas();
  }

  // ---------------------------------------------------------------- SANTO BERÇO: AS MINAS (pve/minas.js)
  // a tela escurece, a vila (e o interior da Taverna, se for de lá) sai de vez e entra a caverna, um mapa feito em
  // código; o grupo começa na boca com o Minerador na frente. Retomando (o jogo fechou lá dentro), entra direto aqui.
  startMinas({ resume = false } = {}) {
    if (this.minas || this.disposed) return;
    this.minasSaved = resume ? this.run?.resume?.minas || null : null;
    this.checkpoint('minas');
    preloadBunker().catch(() => {}); // o bunker vem logo depois da Porta
    this.partSwap = true;
    this.pveHud.fade(true, resume ? 0 : 0.8);
    this.world.after(resume ? 0 : 1.0, () => {
      if (this.disposed || this.phase === 'dead') { this.partSwap = false; return; }
      const w = this.world;
      if (this.vila) { this.vila.dispose(); this.vila = null; }
    if (this.casas) { this.casas.dispose(); this.casas = null; }
      if (this.farm) { this.farm.dispose(); this.farm = null; }
      try {
        const cave = createMinas();
        cave.build(w.scene);
        w.arena.dispose(w.scene);
        w.arena = cave;
        accelerate(cave.group);
        w.grade = gradeFor(cave.id);
      } catch (e) {
        console.warn('Minas: o cenário', e);
      }
      // o dano da DIFICULDADE nas criaturas daqui: sem isto, quem retomava direto nas Minas lutava sem escala nenhuma (só as
      // ondas da Fazenda a definiam), e quem perdeu a Jennifer trazia o reforço da noite para cá
      if (this.enemy) this.enemy.cpuEdge = { dealt: this.scale.dealt * MINION_DEALT * WAVE_FOES.dealt, taken: 1 };
      this.minas = new MinasAct(this);
      this.minas.setupTasks(this.tasks);
      this.placeChests('minas', MINAS.chests);
      const back = resume ? this.minas.restore(this.minasSaved) : null; // volta para onde parou na caverna
      const S = back || MINAS.start;
      this.placePlayers(S.x, 0, S.z, S.yaw);
      for (const p of this.players) p.pos.y = w.arena.terrain ? w.arena.terrain.heightAt(p.pos.x, p.pos.z) : 0;
      this.revivePlayers();
      if (resume) this.pveHud.hint(null); // o aviso das ondas da Fazenda não vale aqui
      if (back) back.after();
      for (const v of this.views) v.rig && v.rig.update(0, [v.p], true);
      this.waveObjective();
      this.pveHud.fade(false, 1.0);
      this.world.after(0.8, () => { this.partSwap = false; });
    });
  }

  // o fim do que existe das Minas (os cristais pretos): a vitória de sempre. A luta do Minerador (D19) entra aqui depois
  // (com a Porta aberta e o Símbolo escolhido: o grupo desce ao BUNKER — pve/bunker.js)
  finishMinas() {
    if (this.disposed || this.phase === 'dead' || this.phase === 'bossDown') return;
    if (this.tasks) this.tasks.complete('sb_minas_pretos');
    if (this.tasks) this.tasks.complete('sb_minas_boss');
    if (this.simboloName) this.hud.callout(t('simb.done', { name: this.simboloName }), '#b48aff');
    this.world.after(this.simboloName ? 1.6 : 0, () => this.startBunker());
  }

  // ---------------------------------------------------------------- SANTO BERÇO: O BUNKER E O LABIRINTO (pve/bunker.js,
  // pve/labirinto.js). Mesma troca de mapa das Minas: a tela escurece, o cenário anterior sai e entra o novo, feito em código.
  swapArena(make, label) {
    const w = this.world;
    for (const z of this.copias || []) if (z.alive && z.kill) z.kill(); // nada das Minas vem junto
    try {
      const A = make();
      A.build(w.scene);
      w.arena.dispose(w.scene);
      w.arena = A;
      accelerate(A.group);
      w.grade = gradeFor(A.id);
    } catch (e) {
      console.warn(`${label}: o cenário`, e);
    }
  }

  // o pagamento de cada parte vencida de Santo Berço (dungeons.js partBounty): a fase é a mais longa do modo e só pagava
  // no fim do Labirinto. Sai antes do checkpoint, uma vez: o "continuar" entra com resume e não paga de novo
  payPart(part) {
    const frac = this.D.partBounty?.[part];
    if (frac) this.giveCoins(bossBounty(this.run.depth) * frac);
  }

  // quem leva o Símbolo, pelo nome (a tela final e o "LEVA O SÍMBOLO"): no "continuar" do bunker/Labirinto ele vem da
  // tentativa salva (run.simbolo), não da cena da Porta que já passou
  restoreSimbolo() {
    const id = this.run?.simbolo;
    if (!id || this.simboloName) return;
    const def = id === 'thiago' ? null : id === 'p2' ? this.players[1]?.def : this.players[0]?.def;
    this.simboloName = id === 'thiago' ? 'THIAGO' : storyName(def) || null;
  }

  startBunker({ resume = false } = {}) {
    if (this.bunker || this.disposed) return;
    this.restoreSimbolo();
    this.bunkerSaved = resume ? this.run?.resume?.bunker || null : null;
    if (!resume) this.payPart('minas');
    this.checkpoint('bunker');
    this.partSwap = true;
    this.pveHud.fade(true, resume ? 0 : 1.0);
    const go = () => {
      if (this.disposed || this.phase === 'dead') { this.partSwap = false; return; }
      if (this.minas) { this.minas.dispose(); this.minas = null; }
      if (this.vila) { this.vila.dispose(); this.vila = null; }
      if (this.casas) { this.casas.dispose(); this.casas = null; }
      if (this.farm) { this.farm.dispose(); this.farm = null; }
      this.swapArena(createBunker, 'Bunker');
      this.bunker = new BunkerAct(this);
      this.bunker.setupTasks(this.tasks);
      this.placeChests('bunker', BUNKER.chests);
      this.bunker.restore(this.bunkerSaved);
      const S = BUNKER.start;
      this.placePlayers(S.x, 0, S.z, S.yaw);
      for (const p of this.players) p.pos.y = 0;
      this.revivePlayers();
      if (resume) this.pveHud.hint(null);
      for (const v of this.views) v.rig && v.rig.update(0, [v.p], true);
      this.waveObjective();
      this.pveHud.fade(false, 1.0);
      this.world.after(0.8, () => {
        this.partSwap = false;
        if (!resume && !this.bunker.read.size) this.playSceneById('santo_berco_bunker_entrada');
      });
    };
    // o cenário do bunker já vem sendo baixado desde as Minas; se falhar, a sala em blocos serve
    const enter = () => this.world.after(resume ? 0 : 1.2, go);
    // ONLINE (lockstep): sem esperar a promessa, como em startVila: os dois computadores trocam no mesmo quadro
    if (this.net) { enter(); return; }
    preloadBunker().then(enter, enter);
  }

  startLabirinto({ resume = false } = {}) {
    if (this.labirinto || this.disposed) return;
    this.restoreSimbolo();
    if (!resume) this.payPart('bunker');
    this.checkpoint('labirinto');
    preloadCaverna().catch(() => {}); // o cenário do último ato vem baixando durante o Labirinto
    this.partSwap = true;
    this.pveHud.fade(true, resume ? 0 : 1.2);
    // a passagem (cânone, ep. 14): do quarto do Ferreiro, a equipe espera os Luzidios irem ao Bosque e entra no Labirinto
    if (!resume) this.hud.callout(tm3('ENQUANTO OS LUZIDIOS VÃO AO BOSQUE…'), '#e6e9ec');
    this.world.after(resume ? 0 : 2.4, () => {
      if (this.disposed || this.phase === 'dead') { this.partSwap = false; return; }
      if (this.bunker) { this.bunker.dispose(); this.bunker = null; }
      if (this.minas) { this.minas.dispose(); this.minas = null; }
      const M = labMaze(Math.random, this.run?.difficulty); // o tamanho e o ritmo das sebes vêm da dificuldade (LAB_DIFF)
      this.swapArena(() => createLabirinto(M), 'Labirinto');
      this.labirinto = new LabirintoAct(this, M);
      this.labirinto.setupTasks(this.tasks);
      const spots = labChests(M);
      this.placeChests('labirinto', spots);
      this.labirinto.placeDecoys(labDecoys(M, spots));
      if (this.enemy) this.enemy.cpuEdge = { dealt: this.scale.dealt * MINION_DEALT, taken: 1 }; // (os Luzidios, se o prazo acabar)
      const sp = this.world.arena.spawns[0];
      this.placePlayers(sp.x, 0, sp.z, Math.PI);
      for (const p of this.players) p.pos.y = 0;
      this.revivePlayers();
      if (resume) this.pveHud.hint(null);
      for (const v of this.views) v.rig && v.rig.update(0, [v.p], true);
      this.waveObjective();
      this.pveHud.fade(false, 1.4);
      this.world.after(1.0, () => {
        this.partSwap = false;
        if (!resume) this.playSceneById('santo_berco_labirinto_entrada');
      });
    });
  }

  // a boca da caverna central: do Labirinto para o último ato
  finishLabirinto() {
    if (this.disposed || this.phase === 'dead' || this.phase === 'bossDown') return;
    this.startCaverna();
  }

  // A CAVERNA CENTRAL (Ato 4, pve/caverna.js): a mesma troca de mapa das outras partes
  startCaverna({ resume = false } = {}) {
    if (this.caverna || this.disposed) return;
    this.restoreSimbolo();
    this.cavernaSaved = resume ? this.run?.resume?.caverna || null : null;
    if (!resume) this.payPart('labirinto');
    this.checkpoint('caverna');
    this.partSwap = true;
    this.pveHud.fade(true, resume ? 0 : 1.0);
    const go = () => {
      if (this.disposed || this.phase === 'dead') { this.partSwap = false; return; }
      for (const k of ['labirinto', 'bunker', 'minas', 'vila', 'farm']) if (this[k]) { this[k].dispose(); this[k] = null; }
      this.swapArena(createCaverna, 'Caverna Central');
      this.caverna = new CavernaAct(this);
      this.caverna.setupTasks(this.tasks);
      this.placeChests('caverna', CAVERNA.chests.map(([x, z, yaw]) => ({ x: CAVERNA.origin.x + x, z: CAVERNA.origin.z + z, yaw })));
      if (this.enemy) this.enemy.cpuEdge = { dealt: this.scale.dealt * MINION_DEALT * WAVE_FOES.dealt, taken: 1 };
      const S = { ...CAVERNA.start, ...this.caverna.restore(this.cavernaSaved) };
      this.placePlayers(CAVERNA.origin.x + S.x, 0, CAVERNA.origin.z + S.z, S.yaw);
      for (const p of this.players) p.pos.y = 0;
      this.caverna.gather(S);
      this.revivePlayers();
      if (resume) this.pveHud.hint(null);
      for (const v of this.views) v.rig && v.rig.update(0, [v.p], true);
      this.waveObjective();
      this.pveHud.fade(false, 1.2);
      this.world.after(0.9, () => {
        this.partSwap = false;
        if (S.after) S.after();
        else if (!resume) this.playSceneById('santo_berco_caverna_entrada');
      });
    };
    const enter = () => this.world.after(resume ? 0 : 1.2, go);
    if (this.net) { enter(); return; } // lockstep: sem esperar a promessa (o cenário vem sendo baixado desde o Labirinto)
    preloadCaverna().then(enter, enter);
  }

  // uma cena pelo id (sem NPC: a chegada do bunker, a entrada e o fim do Labirinto), e o que vem depois dela
  // `shot` { pos, look }: a câmera da conversa, em tela inteira. Sem ela a cena usa as câmeras de quem joga (na tela dividida,
  // uma de cada lado): não serve dentro de uma cela nem logo depois de uma cutscene, que deixa a câmera do P1 onde acabou
  playSceneById(id, then = null, shot = null) {
    const scene = sceneById(id, !!(this.teamDefs.length || this.coop), undefined, this.run?.simbolo || null);
    if (!scene || this.dialogue) { if (then) then(); return; }
    this.startScene(scene);
    this.talkShot = shot;
    this.afterScene = () => { if (then) then(); };
  }

  finishStorm(text = null, color = '#ffd84a') {
    const p = this.player;
    if (this.encounter) this.encounter.done = true; // retomando na vila de Santo Berço não há onda em curso
    this.bossDeadAt = p.pos.clone();
    this.phase = 'bossDown';
    this.phaseTime = 0;
    this.endRunUps();
    this.revivePlayers();
    this.hud.callout(text || this.D.bossDownText || 'A ONDA FINAL CAIU', color);
    feedback(this.world, 'bossDown', { at: p.pos, color: 0xffd84a });
    this.pveHud.hint(null);
  }

  waveKind(n) {
    const S = this.waves;
    return (S.plan[Math.min(n, S.total) - 1] || { kind: 'boss' }).kind;
  }

  waveObjective() {
    const S = this.waves;
    if (!S || !this.pveHud) return;
    const next = S.n + 1;
    const fighting = this.encounter && !this.encounter.done;
    const n = fighting ? S.n : next;
    const k = this.waveKind(n);
    if (this.floresta) { this.pveHud.setObjective(this.floresta.objectiveText()); return; }
    if (this.vila) { this.pveHud.setObjective(this.vila.objectiveText()); return; }
    if (this.minas) { this.pveHud.setObjective(this.minas.objectiveText()); return; }
    if (this.bunker) { this.pveHud.setObjective(this.bunker.objectiveText()); return; }
    if (this.labirinto) { this.pveHud.setObjective(this.labirinto.objectiveText()); return; }
    if (this.caverna) { this.pveHud.setObjective(this.caverna.objectiveText()); return; }
    if (this.farm && this.farm.say && this.farm.say.main) { this.pveHud.setObjective('Fale com a Fazendeira'); return; }
    if (this.farm?.chase?.on || this.farm?.chase?.back) { this.pveHud.setObjective(this.farm.chase.text()); return; }
    if (S.tree && this.tree) {
      // as ondas da Árvore têm fim, mas o total não aparece (TODO: "o jogador não sabe quantas faltam")
      this.pveHud.setObjective(`${fighting ? `Onda ${n}` : 'A próxima onda vem aí'} · ${this.tree.label()}`);
      return;
    }
    const tag = k === 'boss' || k === 'storm' || k === 'beastBoss' || k === 'lodoFinal' ? ' (FINAL)' : k === 'giant' ? ' (GIGANTE)' : k === 'flock' ? ' (REVOADA)' : '';
    const vil = this.village ? ` · ${this.village.label()}` : this.farm ? ` · ${this.farm.label()}` : '';
    this.pveHud.setObjective((fighting ? `Onda ${n} de ${S.total}${tag}` : `Próxima: onda ${n} de ${S.total}${tag}`) + vil);
  }

  updateWaves(dt) {
    const S = this.waves;
    if (this.village && this.phase !== 'dead') this.village.update(dt);
    if (this.items && this.phase !== 'dead') this.items.update(dt);
    if (this.vila) this.vila.update(dt);
    if (this.minas) this.minas.update(dt);
    if (this.bunker) this.bunker.update(dt);
    if (this.labirinto) this.labirinto.update(dt);
    if (this.floresta) this.floresta.update(dt);
    if (this.caverna) this.caverna.update(dt);
    this.updateBossLife(dt);
    for (const q of this.players) tickSanity(q, dt);
    // THIAGO acompanha o grupo em Santo Berço (pve/thiago.js; dono, 2026-12-14). No coop em rede ainda não (o convidado
    // não teria o corpo dele sincronizado)
    if (this.D.id === 'santo_berco' && !this.net && this.phase !== 'dead') {
      if (!this.thiago && this.player && !this.thiagoPlays) this.thiago = new ThiagoAlly(this);
      this.thiago?.update(dt);
    }
    if (this.farm && this.phase !== 'dead') {
      this.farm.update(dt);
      const lab = this.farm.label();
      if (lab !== this.farmShown) { this.farmShown = lab; this.waveObjective(); }
    }
    if (this.tree && this.phase !== 'dead') {
      this.tree.update(dt);
      const lab = this.tree.label();
      if (lab !== this.treeShown) { this.treeShown = lab; this.waveObjective(); }
    }
    if (!S || S.n >= S.total || this.transit) return;
    if (this.encounter && !this.encounter.done) return;
    if (this.farm?.chase?.on) return; // atrás do Manancial (pve/manancial.js): a onda final espera a sirene
    S.wait -= dt;
    if (this.hush) this.hush.update(dt, S.wait);
    if (S.wait <= 0) this.startWave(S.n + 1);
  }

  // onde os zumbis nascem: na borda da praça, longe de quem joga
  waveSpawnPoint(i, count) {
    const W = this.D.waves;
    const p = this.player;
    if (this.tree) return this.tree.spawnPoint(i, count);
    if (this.farm) return this.farm.spawnPoint(i, count);
    const away = Math.atan2(-p.pos.x, -p.pos.z) + (Math.random() - 0.5) * 1.6; // do outro lado da praça
    const ang = away + (count > 1 ? ((i / (count - 1)) - 0.5) * 2.2 : 0);
    const r = (W.spawnRadius || 13) - Math.random() * 1.5;
    const pos = new THREE.Vector3(Math.sin(ang) * r, 0, Math.cos(ang) * r);
    resolveBody(this.world.arena, pos, 1.0);
    return pos;
  }

  startWave(n) {
    const S = this.waves;
    const W = this.D.waves;
    const kind = this.waveKind(n);
    this.checkpoint(S.tree ? 'arvore' : 'ondas', n - 1);
    S.n = n;
    this.step = Math.min(n, S.total - 1);
    const e = this.enemy;
    if (kind === 'boss') {
      this.hud.callout('ONDA FINAL', '#ff4a3a');
      this.startBoss(S.M);
      this.waveObjective();
      return;
    }
    this.encounter = { room: S.M, done: false, koAt: this.world.time, zombies: true, wave: n, miniboss: kind === 'giant', storm: kind === 'storm', beastBoss: kind === 'beastBoss', final: kind === 'lodoFinal' };
    if (this.farm) this.farm.onWaveStart(n, kind, S.total); // o celeiro do pasto (pve/fazenda.js): ela entra na metade, sai na final
    if (this.hush) { this.hush.burst(); this.hush = null; }
    if (kind === 'beastBoss') {
      // o chefe-BICHO (o Quibungo no Sertão): sobe pela trilha sozinho; caiu, a fase acaba como a tempestade
      const sp = S.M.spawn || { x: 0, z: -11 };
      // MAIS FORTE NO ANIQUILAÇÃO (dono, 2026-11-21: "Quibungo está fácil mesmo no modo aniquilação"): mais vida, bate
      // mais (cpuEdge, abaixo), arremessa antes e a investida dói mais (sertaoBeasts.js `hard`). PROPOSTA: os números.
      const hard = this.run.difficulty === 'annihilation';
      const z = this.spawnFoe('quibungo', new THREE.Vector3(sp.x, 0, sp.z), { hpMul: hard ? QUIB_HARD.hp : 1 });
      z.giant = true;
      z.hard = hard;
      // no ANIQUILAÇÃO, demorou a matar: lua de sangue, chuva de sangue, ele derrete e nasce o KERBEROS
      if (this.inferno) this.inferno.dispose();
      this.inferno = this.run.difficulty === 'annihilation' ? new KerberosInferno(this, z) : null;
      this.hud.callout(this.D.bossName || 'O CHEFE', this.D.color || '#ff4a3a');
      this.audio.play('fearGaze', { volume: 0.9, pitch: 0.35 });
    } else if (kind === 'giant') {
      // o minichefe vem SOZINHO (pedido do dono)
      this.spawnFoe(W.giant || 'gigante', this.waveSpawnPoint(0, 1));
      this.hud.callout(W.giantName || 'UM ZUMBI GIGANTE', '#ff6a3a');
      this.audio.play('fearGaze', { volume: 0.8, pitch: 0.45 });
    } else if (kind === 'storm') {
      // A TEMPESTADE: troveja e a leva enorme vem de uma vez, por todos os lados
      const { count, foes } = S.plan[n - 1];
      this.village && this.village.startStorm();
      let i = 0;
      for (const [type, q] of Object.entries(foes)) for (let k = 0; k < q; k++) {
        const pos = this.waveSpawnPoint(0, 1);
        const a = (i++ / count) * Math.PI * 2 + Math.random() * 0.4;
        const r = (W.spawnRadius || 13) - Math.random() * 2;
        pos.set(Math.sin(a) * r, 0, Math.cos(a) * r);
        resolveBody(this.world.arena, pos, 1.0);
        this.spawnFoe(type, pos);
      }
      this.hud.callout('A TEMPESTADE', '#c8d8ff');
      this.audio.play('fearGaze', { volume: 0.9, pitch: 0.4 });
    } else {
      // a onda cresce e MISTURA os infectados da ilha conforme a dificuldade (dungeons.js wavePlan)
      const { count, foes } = S.plan[n - 1];
      if (this.tree) {
        // a ÁRVORE: a HORDA em levas pelas 3 frentes (pve/arvore.js packs); a onda só acaba depois da última leva
        const enc = this.encounter;
        const packs = this.tree.packs(foes);
        enc.pending = packs.length - 1;
        const spawnPack = (pack) => { for (const [type, lane] of pack) { const pos = this.tree.spawnPoint(0, count, lane); resolveBody(this.world.arena, pos, 1.0); this.spawnFoe(type, pos); } };
        spawnPack(packs[0]);
        packs.slice(1).forEach((pack, j) => this.world.after(TREE.packGap * (j + 1), () => {
          if (this.disposed || !this.tree || this.encounter !== enc || enc.done) return;
          spawnPack(pack);
          enc.pending--;
        }));
      } else {
        let i = 0;
        for (const [type, q] of Object.entries(foes)) for (let k = 0; k < q; k++) this.spawnFoe(type, this.waveSpawnPoint(i++, count));
      }
      const beasts = ['javali', 'cao', 'cobra'].filter((t) => foes[t]).length;
      if (this.farm) this.hud.callout(kind === 'lodoFinal' ? `ONDA ${n}: A NÉVOA ENGROSSA` : foes.toupeiraLodo ? `ONDA ${n}: TOUPEIRAS DE LODO` : foes.nidere ? `ONDA ${n}: O NIDERE` : foes.cobraLodo && !S.cobras ? `ONDA ${n}: AS COBRAS DE LODO` : `ONDA ${n}: OS VULTOS`, kind === 'lodoFinal' ? '#ff6a3a' : '#ffd84a');
      else if (this.tree) this.hud.callout(`ONDA ${n}: ELAS VÊM PARA A ÁRVORE`, '#ffd84a');
      else if (this.village) this.hud.callout(`ONDA ${n}: AS ASSOMBRAÇÕES`, '#ffd84a');
      else if (this.waveKind(n) === 'flock') this.hud.callout(`ONDA ${n}: A REVOADA`, '#ff6a3a');
      else if (foes.felinoDevorado || foes.araraDevorada) this.hud.callout(`ONDA ${n}: OS DEVORADOS`, '#ffd84a');
      else this.hud.callout(beasts >= 3 ? `ONDA ${n}: JAVALIS, COBRAS E LOBOS` : foes.cao && !S.wolves ? `ONDA ${n}: OS LOBOS` : `ONDA ${n}`, '#ffd84a');
      if (foes.cao) S.wolves = true;
      if (foes.cobraLodo) S.cobras = true;
      this.audio.play('fearGaze', { volume: 0.5, pitch: 0.6 });
    }
    // na ÁRVORE quem joga apanha um pouco mais (a porta não se cura mais; pve/arvore.js TREE.playerDmg)
    const waveDealt = this.tree || kind === 'beastBoss' ? 0.8 : WAVE_FOES.dealt; // a Árvore e o Quibungo/Kerberos já tinham o dano acertado
    e.cpuEdge = { dealt: this.scale.dealt * MINION_DEALT * waveDealt * (this.tree ? TREE.playerDmg : 1) * (kind === 'beastBoss' && this.run.difficulty === 'annihilation' ? QUIB_HARD.dealt : 1) * (this.mourning ? FARM.mourn.dealt : 1), taken: 1 };
    this.hudAdd('pve-noboss'); // a barra de cima é do chefe: o dono escondido dos zumbis não aparece (os zumbis têm a própria)
    this.waveObjective();
  }

  // um infectado da ilha (as ondas e as invocações do Amigo): zumbi, forte, tinta, javali, cao, cobra ou gigante.
  // Dono escondido (this.enemy), entra em this.copias, vale XP pelo tipo (D.xp[tipo]).
  spawnFoe(type, pos, o = {}) {
    const e = this.enemy;
    let hpMul = (o.hpMul ?? 1) * this.scale.hp * (this.tree && this.tree.hpMul ? this.tree.hpMul : 1);
    // a VILA (parte 1 do Samhain) começa mais fraca: quem joga chega sem nível nenhum e sobe aqui; a vida das Assombrações
    // vai de 70% na 1ª onda a 100% na penúltima (dono, 2026-11-20: "parece que as assombrações da parte 1 são mais fortes
    // que a da parte 3" — a base é a mesma, mas na Árvore já se chega com todos os níveis). PROPOSTA.
    if (this.village && !this.tree && this.waves && this.waves.total > 2) hpMul *= 0.7 + 0.3 * Math.min(1, Math.max(0, (this.waves.n - 1) / (this.waves.total - 2)));
    // as outras FASES DE ONDAS (Tipora, Sertão): a mesma ideia, mais suave (WAVE_FOES.hpFirst → 100%); o chefe fica inteiro
    else if (this.waves && !this.tree && !this.village && !this.minas && !this.labirinto && !this.caverna && this.waves.total > 2 && type !== 'quibungo' && type !== 'kerberos') hpMul *= WAVE_FOES.hpFirst + (1 - WAVE_FOES.hpFirst) * Math.min(1, Math.max(0, (this.waves.n - 1) / (this.waves.total - 2)));
    if (this.mourning) hpMul *= FARM.mourn.hp;
    const W = this.D.waves || {};
    const giant = type === 'gigante' || type === W.giant;
    if (BOSS_FOES.has(type)) hpMul *= this.bossDiff.hp; // os chefes ganham mais vida que os mobs (BOSS_DIFF)
    const base = giant ? W.giantHp || 900 : FOE_HP[type] || (type === 'morcegosa' ? 78 : type === 'succ' ? 190 : FOE_HP.zumbi);
    const opts = { duration: Infinity, hp: Math.round(base * hpMul), strong: type === 'forte' || type === 'assombracaoForte' || type === 'broen' };
    let z;
    if (type === 'assombracao' || type === 'assombracaoForte' || type === 'broen') {
      // as ASSOMBRAÇÕES de Treb Ciach: vão atrás das casas acesas e não entram na Chama de Proteção
      const targets = this.tree || this.village ? () => (this.tree ? this.tree.targets() : this.village ? this.village.targets() : []) : null;
      z = new Assombracao(e, this.world, pos, { ...opts, houses: targets });
      z.fireGuard = !this.tree; // na Árvore não há a fogueira da praça
      if (type === 'broen') {
        // A ASSOMBRAÇÃO DE BROÉN (PROPOSTA): uma forte com a roupa um pouco mais alta (~20 cm a mais que gente, como o
        // dono pediu: "no maximo algumas com uns 20cm mais alta por conta da roupa"), o minichefe das ondas pela vida
        z.giant = true;
        z.model.root.scale.multiplyScalar(1.02);
      }
    } else if (type === 'gigante') z = new GiantBloodZombie(e, this.world, pos, opts);
    else if (type === 'tinta') z = new InkZombie(e, this.world, pos, { ...opts, spitter: Math.random() < 0.4 }); // 40% cospem tinta de longe
    else if (type === 'javali' || type === 'cao') z = new InkBeast(e, this.world, pos, { ...opts, kind: type });
    else if (type === 'cobra') z = new InkSnake(e, this.world, pos, opts);
    // SANTO BERÇO, Ato 1 (combat/lodoBeasts.js): as criaturas do Lodo — e de vez em quando vão na vaca (a PRESA)
    else if (type === 'vulto') z = new Vulto(e, this.world, pos, opts);
    else if (type === 'zumbiLodo') z = new ZumbiLodo(e, this.world, pos, opts);
    else if (type === 'luzidio') z = new Luzidio(e, this.world, pos, opts);
    else if (type === 'desovada') { z = new Desovada(e, this.world, pos, opts); z.act = this.floresta; }
    else if (DA_MATA[type]) { z = new DA_MATA[type](e, this.world, pos, opts); z.act = this.floresta; }
    else if (type === 'aranhaAdulta') { z = new AranhaAdulta(e, this.world, pos, opts); z.act = this.floresta; }
    else if (type === 'aracnasita') z = new AracnasitaFoe(e, this.world, pos, opts);
    else if (type === 'ferreiroChefe' || type === 'deusMorteChefe' || type === 'manancial' || type === 'carenteChefe') z = new LodoBeast(e, this.world, pos, { ...opts, kind: type === 'manancial' ? type : type === 'carenteChefe' ? 'carente' : type === 'ferreiroChefe' ? 'ferreiro' : 'deusMorte' });
    else if (type === 'cobraLodo' || type === 'labra') z = new LodoSnake(e, this.world, pos, type === 'labra' ? { ...opts, kind: 'labra' } : opts);
    else if (type === 'nidere' || type === 'cavaloLodo' || type === 'toupeiraLodo' || type === 'morcegosa' || type === 'succ' || type === 'mineradorChefe') z = new LodoBeast(e, this.world, pos, { ...opts, kind: type === 'nidere' ? 'nidere' : type === 'toupeiraLodo' ? 'toupeira' : type === 'morcegosa' ? 'morcegosa' : type === 'succ' ? 'succ' : type === 'mineradorChefe' ? 'minerador' : 'cavalo' });
    // O SERTÃO DO QUIBUNGO (combat/sertaoBeasts.js): as Araras e os Felinos Devorados (as INFERNAIS no Aniquilação) e o chefe
    else if (type === 'araraDevorada' || type === 'araraInfernal') z = new AraraBeast(e, this.world, pos, { ...opts, kind: type === 'araraInfernal' ? 'infernal' : 'devorada' });
    else if (type === 'felinoDevorado') z = new FelinoBeast(e, this.world, pos, opts);
    else if (type === 'felinoInfernal') z = new FelinoInfernal(e, this.world, pos, opts);
    else if (type === 'quibungo') z = new Quibungo(e, this.world, pos, opts);
    else if (type === 'kerberos') z = new Kerberos(e, this.world, pos, opts);
    else z = new BloodZombie(e, this.world, pos, opts);
    z.foe = type;
    weakenFoe(z); // o elemento da criatura vale no dano (combat/foeWeak.js)
    if (this.bossDiff.life > 0 && (type === 'mineradorChefe' || type === 'quibungo')) this.bossLife(z, type);
    // CAMPO COM ALTURA (Santo Berço): as criaturas batem nas casas, celeiros, sebes do Labirinto e rochedos (sem isso
    // os mobs atravessavam tudo — o `bounds` das invocações só tem o limite do mapa)
    if (this.world.arena.terrain && z.bounds) z.bounds = { ...z.bounds, terrain: this.world.arena.terrain, colliders: this.world.arena.colliders || [] };
    if (this.farm) { z.prey = () => (this.farm ? this.farm.prey() : null); z.preyChance = FARM.preyChance; }
    if (this.caverna) z.route = (from, to) => this.caverna?.steer(from, to); // rocha no meio: segue o corredor
    if (this.labirinto) { // no Labirinto as sebes seguram e o caminho é o dos corredores
      z.bounds = { ...z.bounds, boxes: this.world.arena.boxes };
      z.route = (from, to) => this.labirinto?.steer(from, to);
    }
    z.onDestroyed = () => this.onZombieSlain(z);
    this.world.addNpc(z);
    this.copias.push(z);
    return z;
  }

  // alguém JOGA com o Thiago: o companheiro não entra (seriam dois dele na cena)
  // e alguém joga com o KENAN: a cela dele está vazia e a mochila fica com o grupo (caverna.js)
  get kenanPlays() { return this.players.some((p) => /^kenan/.test(p?.def?.id || '')); }
  get thiagoPlays() { return this.players.some((p) => /^thiago/.test(p?.def?.id || '')); }

  // a noite da Fazenda sem a Jennifer (não vale para a vila de dia nem para as Minas)
  get mourning() { return !!(this.farmLost && this.farm && !this.farm.day); }

  onWaveCleared(enc) {
    const S = this.waves;
    if (enc.storm) { if (this.D.waves.runner) this.startRunner(enc); else this.finishStorm(); return; }
    if (enc.beastBoss) { this.finishStorm(); return; }
    // a NÉVOA GROSSA vencida (Ato 1): a fase acaba e a Fazendeira fala (a cena entra por cima da tela de vitória)
    // (dono, 2026-12-13: "os diálogos não devem ser automáticos"): a fase só termina depois de FALAR com a Fazendeira
    if (enc.final) {
      // online também (2026-12-17): a conversa e a vila andam pelos controles sincronizados dos dois (lockstep)
      enc.done = true;
      this.revivePlayers();
      this.hud.callout('A NÉVOA RECUOU', '#ffd84a');
      this.pveHud.hint('Fale com a Fazendeira: vá até o " ! " amarelo e aperte o botão de interagir');
      this.hintT = 10;
      this.farm.awaitEnd(() => this.startVila()); // a conversa fecha a noite: a vila de dia (pve/vila.js)
      this.waveObjective();
      return;
    }
    if (S.tree && enc.wave >= S.total) { this.finishTree(enc); return; }
    if (S.tree && this.tree) this.tree.rest();
    if (this.village && !this.tree && !this.runner) this.village.rest();
    if (this.farm) this.farm.onWaveDone(enc.wave);
    enc.done = true;
    this.hud.callout(`ONDA ${enc.wave} VENCIDA`, '#7dffb0');
    this.revivePlayers();
    // OS BAÚS DAS ONDAS (dono, 2026-11-19: "Baús devem sumir depois de um tempo abertos e devem aparecer outros, talvez a
    // cada duas ondas"): um baú a cada 2 ondas vencidas, e o gigante sempre deixa um (com mais sorte; zera a conta).
    // Aberto, some depois de alguns segundos; no máximo 2 fechados esperando no mapa, cada um num ponto livre.
    // Normal (9 ondas): baús depois das ondas 2, 3 (gigante), 5, 6 (gigante) e 8. PROPOSTA: os números.
    S.sinceChest = (S.sinceChest || 0) + 1;
    const W = this.D.waves;
    const due = !this.tree && (enc.miniboss || S.sinceChest >= (W.chestEvery || 2)); // na Árvore não há baús
    const P = (this.tree ? this.tree.chests : this.mod.chests) || [];
    const waiting = this.pickups.filter((k) => k instanceof Chest && k.alive && !k.opened);
    if (due && P.length && waiting.length < 2) {
      S.sinceChest = 0;
      const p = this.player;
      const free = P.filter((q) => !this.pickups.some((k) => k instanceof Chest && k.alive && distXZ(k.pos, q) < 1.5));
      const s = (free.length ? free : P).slice().sort((a, b) => distXZ(a, p.pos) - distXZ(b, p.pos))[0];
      const c = this.spawnChest(s, enc.miniboss ? (this.D.locks || {}).luck || 0.6 : 0, { fadeAfter: W.chestFade || 6 });
      this.world.fx.burst(new THREE.Vector3(c.pos.x, 0.6, c.pos.z), { count: 24, color: 0x6c6a66, kind: 'smoke', speed: 1.6, life: 0.7, size: 0.5, grow: 1 });
      this.hud.callout(`ONDA ${enc.wave} VENCIDA · UM BAÚ`, '#7dffb0');
    }
    S.wait = this.D.waves.rest ?? 4;
    // o SILÊNCIO antes do Quibungo (sertaoHush.js): a música corta e as moitas da trilha começam a balançar
    if (this.waveKind(S.n + 1) === 'beastBoss') {
      S.wait = Math.max(S.wait, HUSH.time);
      if (this.hush) this.hush.dispose();
      this.hush = new SertaoHush(this.world, this.audio, S.M.spawn || { x: 0, z: -11 });
    }
    if (this.village) {
      const dim = this.village.targets().filter((h) => h.hp < h.maxHp * 0.98).length;
      if (dim > 0) { this.pveHud.hint(`${dim} ${dim > 1 ? 'lamparinas fracas' : 'lamparina fraca'}: fique parado perto da porta para reacender a chama`); this.hintT = S.wait; }
    }
    this.waveObjective();
  }

  // o Amigo Imaginário emerge da tinta do outro lado da praça (a cena com a tinta na tela: pve/amigoInkIntro.js)
  wavesBossIntro(r) {
    const e = this.enemy;
    const w = this.world;
    const p = this.player;
    const sp = r.spawn || { x: 0, z: -9 };
    // do lado oposto de quem joga
    const len = Math.hypot(p.pos.x, p.pos.z) || 1;
    const at = new THREE.Vector3(-p.pos.x / len * Math.abs(sp.z), 0, -p.pos.z / len * Math.abs(sp.z));
    growBoss(e, AMIGO_SIZE); // o chefe é bem maior que a ficha jogável (pve/amigo.js)
    resolveBody(w.arena, at, e.radius || 0.8);
    e.pos.copy(at);
    e.vel.set(0, 0, 0);
    e.yaw = Math.atan2(p.pos.x - at.x, p.pos.z - at.z);
    e.setVisible(true);
    e.setState('intro');
    e.anim.play('idle', { restart: true });
    return new AmigoInkIntro(this, at); // a tinta escorrendo pela TELA (pve/amigoInkIntro.js)
  }

  // as salas de luta da TORRE: Doppelgangers (Civis com a pistola de plasma, Combatentes no soco), a forma monstruosa no
  // laboratório e os Interflorados dos casulos (r.foes). O dono do bando é o inimigo escondido (como os Zumbis da Escola).
  startAlheioEncounter(r, count = 2) {
    const e = this.enemy;
    // o RASTROPODA (miniboss sorteado por sala: D.minibosses): sozinho, invisível, com a câmera e os sacos de farinha
    if (this.miniHere('rastropoda')) {
      this.met.rastropoda = true;
      this.encounter = { room: r, done: false, koAt: this.world.time, zombies: true, miniboss: true };
      e.pos.set(r.spawn.x, 0, r.spawn.z);
      this.minis = new RastropodaRoom(this, r);
      this.copias.push(this.minis.boss);
      e.cpuEdge = { dealt: this.scale.dealt * MINION_DEALT, taken: 1 };
      // a CENA pela lente da câmera do tripé (pve/torreIntros.js); a dica vem depois dela
      this.bossIntro = new RastropodaIntro(this, this.minis);
      this.bossIntro.onDone = () => {
        this.hud.callout('ALGO INVISÍVEL ESTÁ AQUI', '#7aff4a');
        this.pveHud.hint('O RASTROPODA é INVISÍVEL: siga o rastro de gosma · a CÂMERA do canto o mostra · PEGUE os SACOS DE FARINHA (encoste) e ARREMESSE nele (botão de tiro)');
        this.hintT = 10;
      };
      return;
    }
    this.encounter = { room: r, done: false, koAt: this.world.time, zombies: true };
    e.pos.set(r.spawn.x, 0, r.spawn.z);
    const foes = r.foes || 'doppel';
    for (let i = 0; i < count; i++) {
      // quem é cada um: nos casulos, Interflorados (um Doppelganger junto quando são 3+); no laboratório, o 1º é a forma
      // monstruosa; no resto, Civis atirando e um Combatente a cada três
      let kind = 'civil';
      if (foes === 'casulos') kind = count >= 3 && i === 0 ? 'combatente' : 'interflorado';
      else if (foes === 'monstro' && i === 0) kind = 'monstro';
      else if (i % 3 === 1) kind = 'combatente';
      const ang = Math.PI / 2 + ((i + 0.5) / count) * Math.PI * 2;
      const pos = new THREE.Vector3(r.spawn.x + Math.sin(ang) * (count > 1 ? 2.2 : 0), 0, r.spawn.z + Math.cos(ang) * (count > 1 ? 2.2 : 0));
      this.spawnAlheio(kind, pos, i);
    }
    e.cpuEdge = { dealt: this.scale.dealt * MINION_DEALT, taken: 1 };
    this.audio.play('teleport', { volume: 0.6, pitch: 0.7 });
    this.pveHud.hint(null);
  }

  // um Alheio da Torre (kind: civil | combatente | monstro | interflorado) em `pos`, com a roupa sorteada; vai para
  // this.copias (some ao trocar de sala). Usado pelas salas de luta e pelo LABIRINTO (pve/maze.js).
  spawnAlheio(kind, pos, i = 0) {
    const e = this.enemy;
    {
      const strong = kind === 'monstro' || kind === 'combatente';
      resolveBody(this.world.arena, pos, 0.8);
      const hp = Math.round(ALHEIO_HP[kind] * this.scale.hp);
      // cada um com a sua ROUPA (pedido do dono, 2026-11-13: "variações de skin, os aflorados com outras roupas")
      const outfit = pickOutfit(kind === 'interflorado' ? INTERFLORADO_OUTFITS : DOPPEL_OUTFITS);
      const o = kind === 'interflorado'
        ? { model: 'interflorado', hp, damageMult: 1, element: 'transmissao', rise: true, strikes: NEST.brood.strikes, restyle(m) { m.material.transparent = false; dress(m, outfit); } }
        : {
          model: 'doppel', hp, damageMult: kind === 'monstro' ? 1.5 : 1, element: 'transmissao', strikes: DOPPEL_GUN.strikes,
          sludge: kind === 'civil' ? { ...DOPPEL_GUN.gun, cd: 2.8 } : null,
          restyle(m) { m.material.transparent = false; dress(m, outfit); },
          setup(rig) { rig.showProp('pistol', kind === 'civil'); if (kind === 'monstro') rig.root.scale.set(1.12, 1.35, 1.12); },
        };
      o.onSlain = (c) => this.onZombieSlain(c);
      const c = new DanteClone(e, this.world, i, Infinity, o);
      c.strong = strong;
      c.isDoppel = kind !== 'interflorado';
      if (kind === 'monstro') c.height = 2.4;
      c.pos.copy(pos);
      this.world.fx.distort(new THREE.Vector3(pos.x, 1.1, pos.z), { color: 0x8aff4a, radius: 1.5, life: 0.4 });
      this.world.addNpc(c);
      this.copias.push(c);
      if (!e.cpuEdge || this.maze) e.cpuEdge = { dealt: this.scale.dealt * MINION_DEALT, taken: 1 };
      return c;
    }
  }

  startEncounter(r, count = 2) {
    if (this.D.minions === 'zumbi') { this.startZombieEncounter(r, count); return; }
    if (this.D.minions === 'alheios') { this.startAlheioEncounter(r, count); return; }
    const e = this.enemy;
    this.encounter = { room: r, done: false, koAt: null };
    e.lurking = false;
    // os monstros da sala saem MISTURADOS do time (pedido do dono, 2026-11-06): cada um do time aparece antes de repetir
    const mix = this.pickClones(count);
    const src = mix[0]; // o Devorado
    if (e.def.copyOf !== src.id) {
      const previousRig = e.rig;
      this.world.scene.remove(previousRig.root);
      this.devDef = devoradoDef(src, { hp: Math.round(DEVORADO_HP * this.scale.hp) });
      e.applyDef(this.devDef, restyleDevorado(buildModel(src.model)));
      disposeRigResources(previousRig.root);
    }
    e.maxHealth = Math.round(DEVORADO_HP * this.scale.hp);
    e.reset();
    e.pos.set(r.spawn.x, 0, r.spawn.z);
    e.yaw = Math.atan2(this.player.pos.x - e.pos.x, this.player.pos.z - e.pos.z);
    e.setVisible(true);
    this.attachEnemyCpu(this.diff.minion);
    e.cpuEdge = { dealt: this.scale.dealt * MINION_DEALT, taken: 1 };
    this.world.fx.burst(e.chestPos(v1).clone(), { count: 30, color: 0x6c6a66, kind: 'smoke', speed: 2, life: 0.7, size: 0.7, grow: 1 });
    this.audio.play('fearGaze', { volume: 0.5, pitch: 0.8 });
    this.hudAdd('pve-noboss');
    this.bindHud();
    // as cópias menores (Cópia Observada) junto do Devorado
    const n = Math.max(0, count - 1); // o Devorado + as cópias = os monstros da porta
    for (let i = 0; i < n; i++) {
      const o = copiaOpts(mix[i + 1], { hp: Math.round(COPIA_HP * this.scale.hp), damageMult: COPIA_DMG, onSlain: (c) => this.onCopiaSlain(c) });
      const c = new DanteClone(e, this.world, i, Infinity, o);
      const ang = Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2; // em volta do Devorado
      c.pos.set(r.spawn.x + Math.sin(ang) * 2.2, 0, r.spawn.z + Math.cos(ang) * 2.2);
      resolveBody(this.world.arena, c.pos, c.radius);
      this.world.addNpc(c);
      this.copias.push(c);
    }
    this.pveHud.hint(null);
  }

  // `n` lutadores do time para copiar, embaralhados: o jogador e as assistências aparecem antes de alguém repetir
  pickClones(n) {
    const out = [];
    while (out.length < n) {
      const bag = this.cloneDefs.slice();
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      if (out.length && bag[0] === out[out.length - 1] && bag.length > 1) bag.push(bag.shift()); // sem dois iguais seguidos
      out.push(...bag);
    }
    return out.slice(0, n);
  }

  // uma cópia por vez (as do chefe): um saco embaralhado que só repete depois de usar o time todo
  nextClone() {
    if (!this.cloneBag || !this.cloneBag.length) this.cloneBag = this.pickClones(this.cloneDefs.length);
    return this.cloneBag.shift();
  }

  attachEnemyCpu(level) {
    const p2 = this.enemySlot;
    p2.setVirtual(null);
    p2.cpu = new CpuController({ level });
    p2.cpu.attach(this.enemy);
  }

  // A SOBREVIDA dos chefes no Super Difícil e na Aniquilação (BOSS_DIFF.life), cada uma pelo cânone do chefe:
  // - o MINERADOR: a ARMADURA que cobre os ombros (wiki "O Minerador") — uma barra cinza por cima da vida, que se
  //   quebra antes (HUD #npcbar .armor);
  // - o QUIBUNGO: a REGENERAÇÃO ACELERADA (wiki "Quibungo": "mesmo gravemente ferido, o corpo se recompõe") — uma vez,
  //   ao cair para 30%, ele se recompõe aos poucos; um golpe de quem é de MORTE no meio corta a regeneração (a wiki: ela
  //   "ignora ferimentos causados pelo Elemento de Morte").
  bossLife(z, type) {
    const amount = Math.round(z.maxHp * this.bossDiff.life);
    const hit = z.hitBy.bind(z);
    if (type === 'mineradorChefe') {
      z.armor = z.armorMax = amount;
      z.hitBy = (attacker, dmg, info) => {
        if (z.armor > 0 && dmg > 0 && z.alive) {
          const a = Math.min(z.armor, dmg);
          z.armor -= a;
          dmg -= a;
          z.flash = 0.1;
          this.world.fx.burst(new THREE.Vector3(z.pos.x, z.pos.y + z.height * 0.7, z.pos.z), { count: 8, color: 0xb8bcc4, speed: 3.5, life: 0.25, size: 0.12 });
          this.audio.play('blockHit', { volume: 0.55, pitch: 0.8 });
          if (z.armor <= 0) {
            this.hud.callout('ARMADURA ROMPIDA', '#c8ccd4');
            this.audio.play('metalPunch', { volume: 0.9, pitch: 0.7 });
          }
          if (dmg <= 0) return;
        }
        return hit(attacker, dmg, info);
      };
      return;
    }
    const R = (this.bossRegen = { z, amount, left: 0, used: false });
    z.hitBy = (attacker, dmg, info) => {
      if (R.left > 0 && (info?.element || attacker?.def?.element) === 'morte') { R.left = 0; this.hud.callout('A MORTE NÃO CICATRIZA', '#b8a0ff'); }
      if (!R.used && z.alive && dmg > 0 && z.hp - dmg <= z.maxHp * 0.3) {
        dmg = Math.min(dmg, Math.max(0, z.hp - 1)); // não cai de uma vez: primeiro se recompõe
        R.used = true;
        R.left = 4;
        this.hud.callout('REGENERAÇÃO ACELERADA', '#ff6a5a');
        this.audio.play('fearGaze', { volume: 0.7, pitch: 0.5 });
      }
      return hit(attacker, dmg, info);
    };
  }

  updateBossLife(dt) {
    const R = this.bossRegen;
    if (R && R.left > 0) {
      if (!R.z.alive || R.z.hp <= 0) R.left = 0;
      else {
        const k = Math.min(dt, R.left);
        R.left -= k;
        R.z.hp = Math.min(R.z.maxHp, R.z.hp + (R.amount / 4) * k);
        if (Math.random() < dt * 8) this.world.fx.burst(new THREE.Vector3(R.z.pos.x, R.z.pos.y + R.z.height * 0.5, R.z.pos.z), { count: 4, color: 0xc83a2a, speed: 1.2, up: 1.5, life: 0.5, size: 0.2 });
      }
    }
    const e = this.enemy;
    if (this.frenzyPending && e && e.pveBoss && e.state !== 'ko' && e.health > 0 && e.health <= e.maxHealth * 0.5) {
      this.frenzyPending = false;
      const taken = 1 - this.bossDiff.life * 0.75;
      e.addBuff({ type: 'bloodFrenzy', name: 'FRENESI DE SANGUE', time: Infinity, duration: Infinity, takenMult: taken });
      this.hud.callout('FRENESI DE SANGUE', '#ff3a4a');
      this.world.fx.burst(e.chestPos(), { count: 30, color: 0xc81a2a, speed: 4, life: 0.6, size: 0.2 });
    }
  }

  startBoss(r) {
    const w = this.world;
    const e = this.enemy;
    const def = BOSSES[this.D.boss];
    this.encounter = { room: r, boss: true, done: false };
    const previousRig = e.rig;
    w.scene.remove(previousRig.root);
    // sem o modelo próprio (falhou o download): o corpo do Carniçal, para a luta não travar
    e.applyDef(def, buildModel(isModelLoaded(def.model) ? def.model : 'carnical'));
    disposeRigResources(previousRig.root);
    e.lurking = false;
    e.maxHealth = Math.round(def.stats.maxHealth * this.scale.hp * (this.D.bossTune?.hp ?? 1) * this.bossDiff.hp);
    e.reset();
    e.pveBoss = true; // o chefe (Olho da Fresta: damage.js)
    // FRENESI DE SANGUE (cânone, wiki "Amigo Imaginário": "conforme é ferido… mais rápido, agressivo e RESISTENTE"): no
    // Super Difícil e na Aniquilação, a partir da metade da vida ele toma menos dano (updateBossLife)
    this.frenzyPending = this.D.boss === 'amigo' && this.bossDiff.life > 0;
    this.hudAdd('pve-noboss');
    this.pveHud.hint(null);
    if (this.D.boss === 'degolificada') {
      // a PASSAGEM SECRETA se fecha atrás de quem entrou (pedido do dono, 2026-11-08: dava para voltar para a biblioteca):
      // quem ficou para trás (o 2º jogador em dupla) vem junto para dentro do bunker; abre de novo quando ela cai
      if (r.bossTrigger && !this.bossGate) {
        const gx = r.rects[0].minX - 0.2;
        this.bossGate = this.addGate(gx, 'min');
        this.audio.play('closetSlam', { volume: 0.8, pitch: 0.7 });
        for (const q of this.players) if (q.pos.x < gx + 0.6) { q.pos.set(gx + 1.6, q.pos.y, 0); resolveBody(w.arena, q.pos, q.radius || 0.5); }
      }
      // ela se forma no meio do bunker (pve/degolificada.js), depois a luta
      this.bossHome = { x: r.spawn.x, z: r.spawn.z }; // o meio do bunker: para onde ela desliza quando a encurralam
      this.bossIntro = new DegolificadaIntro(this, r.spawn);
      return;
    }
    if (this.D.boss === 'estrangeiro') {
      // a PORTA VERDE se fecha atrás de quem entrou na Sala do Sino; a CENA (pve/torreIntros.js): o sino toca sozinho e
      // ele se forma numa interferência; depois a luta
      if (r.bossTrigger && !this.bossGate) {
        const gx = r.rects[0].minX - 0.2;
        this.bossGate = this.addGate(gx, 'min');
        this.audio.play('closetSlam', { volume: 0.8, pitch: 0.6 });
        for (const q of this.players) if (q.pos.x < gx + 0.6) { q.pos.set(gx + 1.6, q.pos.y, 0); resolveBody(w.arena, q.pos, q.radius || 0.5); }
      }
      this.bossIntro = new EstrangeiroIntro(this, r.spawn, { x: 82, y: 4.4, z: 0 });
      return;
    }
    if (this.D.waves) {
      // a ONDA FINAL de Tipora: o Amigo Imaginário se ergue de uma poça de tinta do outro lado da praça
      this.bossIntro = this.wavesBossIntro(r);
      return;
    }
    // ele sai do armário mais perto da porta: primeiro a CENA (pve/espreitadorIntro.js), depois a luta
    const c0 = this.closets.slice().sort((a, b) => distXZ(a.pos, this.player.pos) - distXZ(b.pos, this.player.pos))[0];
    this.bossIntro = new EspreitadorIntro(this, c0);
  }

  // fim da cena de entrada: a luta começa
  beginBossFight() {
    const w = this.world;
    const e = this.enemy;
    this.bossIntro = null;
    resolveBody(w.arena, e.pos, e.radius);
    e.setState('idle');
    this.player.setState('idle');
    this.attachEnemyCpu(this.diff.cpu);
    // O CHEFE ACOMPANHA A BUILD (pedido do dono, 2026-11-12, "como no Vampire Survivors: mesmo com vários poderes, o chefe
    // ainda dá medo"): +4% de dano por nível da tentativa (até +80%)
    const lvl = Math.min(1.8, 1 + 0.04 * Math.max(0, (this.run.level || 1) - 1));
    e.cpuEdge = { dealt: this.scale.dealt * (this.D.bossTune?.dealt ?? 1) * lvl, taken: 1 };
    this.hudRemove('pve-noboss');
    if (this.D.boss === 'degolificada') {
      this.spawnBossBoxes();
      this.brain = new DegolificadaBrain(this);
      this.bindHud();
      this.pveHud.hint('A barra azul é o ESCUDO DE MEDO: não quebra com golpes. Desvie das CAIXAS que ela arremessa: de uma delas sai uma PROVA');
      this.hintT = 9;
      return;
    }
    if (this.D.boss === 'estrangeiro') {
      this.pressure = new BossPressure(this, e, this.diff.counter ?? 7);
      this.sino = new SinoMechanics(this); // a PRESENÇA e as cápsulas (pve/sino.js)
      this.brain = new EstrangeiroBrain(this, this.sino);
      this.bindHud();
      this.pveHud.hint('Quando ele soltar A PRESENÇA, corra para a CÁPSULA que se abrir: lá dentro você está protegido e o SINO o deixa EXPOSTO');
      this.hintT = 9;
      return;
    }
    if (this.D.waves) {
      this.pressure = new BossPressure(this, e, this.diff.counter ?? 7);
      this.brain = new AmigoBrain(this); // a FÚRIA: TODO MUNDO VAI MORRER e as invocações (pve/amigo.js); maior (o tamanho)
      this.bindHud();
      this.pveHud.hint('O AMIGO IMAGINÁRIO: os TENTÁCULOS puxam de longe e o SINO paralisa — com METADE da vida ele entra em FÚRIA e chama os bichos');
      this.hintT = 8;
      return;
    }
    for (const c of this.closets) { if (c.open) { c.alive = true; w.addNpc(c); } }
    this.pressure = new BossPressure(this, e, this.diff.counter ?? 7); // a REPULSÃO contra quem só aperta botão (bossRules.js)
    this.brain = new EspreitadorBrain(this, { closets: this.closets, playerDef: this.playerDef, cloneDefs: this.cloneDefs });
    this.bindHud();
    this.pveHud.hint('Os ARMÁRIOS são as frestas dele: bata neles para TRANCAR · OLHOS AMARELOS acesos = ele vai sair por ali');
    this.hintT = 7;
  }

  onClosetLocked(c, openLeft) {
    this.popup(0, openLeft ? `FRESTA TRANCADA (${openLeft} aberta${openLeft > 1 ? 's' : ''})` : 'TODAS AS FRESTAS TRANCADAS!', '#f2c230');
  }

  // ------------------------------------------------ baús (abrem pelo botão de interagir)
  // o desenho do baú e do frasco de cura (pve/lootModels.js): um por fase; em Santo Berço, um por parte da história
  get lootSkin() {
    if (this.D.chestSkin) return this.D.chestSkin;
    return ['caverna', 'labirinto', 'bunker', 'minas'].find((k) => this[k]) || (this.farm || this.vila ? 'fazenda' : null);
  }

  // OS BAÚS FIXOS de uma parte de Santo Berço: os da parte anterior ficam para trás, e o que já foi aberto não volta no
  // "continuar" (run.resume.chests)
  placeChests(part, spots, luck = 0.5) {
    for (const k of this.pickups) if (k instanceof Chest && k.dispose) k.dispose();
    this.pickups = this.pickups.filter((k) => !(k instanceof Chest));
    this.openedChests ||= new Set();
    spots.forEach((s, i) => { const id = `${part}:${i}`; if (!this.openedChests.has(id)) this.spawnChest(s, luck, { fixed: true }).spotId = id; });
  }

  spawnChest(s, luck = 0, o = {}) {
    const pos = new THREE.Vector3(s.x, 0, s.z);
    if (!o.fixed) resolveBody(this.world.arena, pos, 0.6); // (fixo: o lugar já foi medido, e nas Minas a sala pode estar fechada ainda)
    const c = new Chest(this.world, { pos, yaw: s.yaw ?? Math.random() * Math.PI * 2, manual: true, luck, light: this.chestLight, skin: this.lootSkin, fadeAfter: o.fadeAfter || (this.D.waves ? this.D.waves.chestFade || 6 : 0), onOpen: (pp, ch) => this.openChest(ch) });
    this.pickups.push(c);
    return c;
  }

  // o BAÚ (pedido do dono, 2026-11-06, como no Vampire Survivors): sobe de grau 1 a 3 melhorias TEMPORÁRIAS que você já
  // escolheu nesta tentativa (1 é o comum; 3 é raro — upgrades.js chestCount). O que não tiver melhoria para subir vira
  // moedas. Devolve os ícones que saem do baú (a animação em pickups.js Chest)
  openChest(c) {
    if (c.fake) return this.labirinto ? this.labirinto.fakeOpened(c) : []; // (Labirinto) vazio
    this.stats.chests++;
    if (c.spotId) {
      this.openedChests.add(c.spotId);
      if (this.run.resume && !this.net) { this.run.resume.chests = [...this.openedChests]; this.world.after(0.1, () => this.onCheckpoint?.()); } // (depois do prêmio entrar na build)
    }
    if (this.farm) this.farm.dropHay(c.pos);
    const n = chestCount(Math.random, (c.luck || 0) + (this.mods?.chestLuck || 0)); // + Baú Farto (loja da Aghata)
    // A BUILD COMEÇA VAZIA (pedido do dono, 2026-11-13): o baú só sobe habilidades que o jogador ESCOLHEU ao subir de
    // nível. Antes do nível 2 (ou sem nenhuma habilidade ainda) ele só dá moedas ou experiência — sem melhoria de graça
    if ((this.run.level || 1) < 2 || !this.run.picks.length) return this.feverChest(c, this.openEarlyChest(c, n));
    const ups = chestUpgrades(this.run.picks, Math.random, n, { discovered: this.discovered(), phase: this.D.id, difficulty: this.run.difficulty, relicLuck: this.mods?.relicLuck || 0 });
    const items = [];
    const rows = [];
    for (const id of ups) {
      this.run.picks.push(id);
      const u = getUpgrade(id);
      items.push({ icon: u.icon, colorCss: '#ffd84a' });
      const lv = countOf(this.run.picks, id);
      rows.push({ icon: u.icon, name: u.name, tag: lv > 1 ? 'subiu de nível' : 'nova!', desc: u.desc, level: lv, max: u.max, color: u.kind === 'kit' ? '#c89aff' : '#ffd84a' });
    }
    if (ups.length) {
      this.applyPlayerMods(false);
      this.pveHud.setRun(this.run, this.run.depth);
    }
    // o que sobrou (nada para subir: tudo no máximo, ou o limite de habilidades cheio e as que tem no máximo): o jogador
    // ESCOLHE moedas ou vida (pedido do dono, 2026-11-06)
    const missing = n - ups.length;
    if (missing > 0) {
      const coins = Math.round(missing * (3 + Math.random() * 3) * (1 + 0.25 * Math.max(0, this.run.depth - 1)) * (1 + (c.luck || 0))); // antes 12–24 cada (moedas menores, 2026-11-08)
      const heal = Math.min(0.75, 0.3 * missing);
      items.push({ icon: '?', colorCss: '#ffc040' });
      rows.push({ icon: '?', name: 'Moedas ou vida', tag: 'escolha', desc: 'Nada mais para subir: ao fechar, escolha moedas ou vida.', color: '#ffc040' });
      this.pendingRewards = [...(this.pendingRewards || []), { coins, heal }];
    }
    for (const id of ups) {
      const u = getUpgrade(id);
      if (u.kind === 'fusion') {
        // a FUSÃO: a 1ª vez em qualquer tentativa é uma DESCOBERTA (fica na tela DESCOBERTAS, no save)
        const fresh = this.onDiscover ? this.onDiscover(id) : false;
        this.hud.callout(`ÉPICA · ${fresh ? 'NOVA FUSÃO' : 'FUSÃO'}: ${u.name.toUpperCase()}`, '#d8a0ff');
        feedback(this.world, fresh ? 'discovery' : 'fusion', { at: this.player.pos, color: 0xd8a0ff });
        for (const r of rows) if (r.name === u.name) { r.tag = `Épica · ${fresh ? 'descoberta!' : 'fusão'}`; r.color = '#d8a0ff'; }
      } else if (u.kind === 'relic') {
        // o ACHADO DA FASE: também vai para a DESCOBERTAS (o mesmo `discovered` do save)
        const fresh = this.onDiscover ? this.onDiscover(id) : false;
        // a RARIDADE (v6.9.0) dá a cor e entra na etiqueta; o lendário ganha o aviso grande
        const R = rarityOf(u) || RARITY.comum;
        const lv = countOf(this.run.picks, id);
        this.hud.callout(`${R.label.toUpperCase()} · ${fresh ? 'NOVO ACHADO' : lv > 1 ? `NÍVEL ${lv}` : 'ACHADO DA FASE'}: ${u.name.toUpperCase()}`, R.color);
        feedback(this.world, fresh || u.rarity === 'lendaria' ? 'discovery' : 'relic', { at: this.player.pos, color: parseInt(R.color.slice(1), 16), pitch: 1.15 });
        for (const r of rows) if (r.name === u.name) { r.tag = `${R.label} · ${fresh ? 'descoberta!' : lv > 1 ? 'subiu de nível' : 'achado'}`; r.color = R.color; }
      } else if (u.chest && countOf(this.run.picks, id) === 1) this.hud.callout(u.name.toUpperCase(), '#7ec8ff');
    }
    // às vezes o baú traz também um INGREDIENTE RITUALÍSTICO (mais no baú raro e no da sala do cadeado). PROPOSTA
    if (Math.random() < CHEST_INGR_CHANCE * n * (1 + (c.luck || 0)) * (1 + (this.mods?.ingrLuck || 0))) {
      items.push({ icon: INGR_ICON, colorCss: '#7affc8' });
      rows.push({ icon: INGR_ICON, name: 'Ingrediente Ritualístico', tag: '+1', desc: 'A moeda das melhorias da Aghata (fica guardado mesmo se você cair).', color: '#7affc8' });
      this.giveIngredients(1);
    }
    this.showChest(n >= 3 ? 'Baú raro' : 'Baú', rows, n);
    return this.feverChest(c, items);
  }

  // A TELA DO BAÚ (pveHud.openChestShow): entra depois que a tampa abre e os ícones voam (a fila espera o fim de outra
  // escolha). Online fica o aviso curto antigo (a tela pararia o jogo só de um lado).
  showChest(title, rows, tier) {
    if (!rows.length) return;
    if (this.net) { this.pveHud.loot(title, rows, tier); return; }
    (this.chestShows = this.chestShows || []).push({ title, rows, tier, at: this.stats.time + 0.9 });
  }

  // a FEBRE DO OURO (pve/goldFever.js): bem rara, sai de qualquer baú além do que ele já deu
  feverChest(c, items) {
    if (!this.fever || this.fever.active || !rollFever(Math.random, c.luck || 0, this.mods?.feverChance || 0)) return items;
    this.world.after(0.7, () => { if (!this.disposed && ['explore', 'fight', 'bossDown'].includes(this.phase)) this.fever.start(); });
    return [...items, { icon: '$', colorCss: '#ffd84a' }];
  }

  // as fusões já descobertas (o flow.js põe `profile.discovered`): só para as pistas (o baú pede a receita pronta)
  discovered() { return (this.profile && this.profile.discovered) || []; }

  // o baú do começo (nível 1, build vazia): cada item é um punhado de moedas ou de experiência, sorteado
  openEarlyChest(c, n) {
    const items = [];
    const rows = [];
    let coins = 0;
    let xp = 0;
    const scale = (1 + 0.25 * Math.max(0, this.run.depth - 1)) * (1 + (c.luck || 0));
    for (let i = 0; i < n; i++) {
      if (Math.random() < 0.5) coins += Math.round((3 + Math.random() * 3) * scale);
      else xp += Math.round((18 + Math.random() * 12) * scale);
    }
    if (coins) { items.push({ icon: COIN_ICON, colorCss: '#ffc040' }); rows.push({ icon: COIN_ICON, name: 'Moedas', tag: `+${coins}`, desc: `+${coins} moedas (compram personagens; ficam mesmo se você cair).`, color: '#ffc040' }); }
    if (xp) { items.push({ icon: XP_ICON, colorCss: '#7ec8ff' }); rows.push({ icon: XP_ICON, name: 'Experiência', tag: `+${xp}`, desc: `+${xp} de experiência: as melhorias chegam ao subir de nível — e o baú só sobe as que você já escolheu.`, color: '#7ec8ff' }); }
    this.world.after(0.6, () => { if (coins) this.giveCoins(coins); if (xp) this.giveXp(xp); });
    this.showChest(n >= 3 ? 'Baú raro' : 'Baú', rows, n);
    return items;
  }

  // as moedas entram no save NA HORA (a morte não leva): o flow.js grava (onCoins)
  // INGREDIENTES RITUALÍSTICOS (a moeda das melhorias da Aghata): raros nos drops e nos baús; vão direto para o save
  giveIngredients(n = 1) {
    if (!(n > 0)) return;
    this.stats.ingredients = (this.stats.ingredients || 0) + n;
    feedback(this.world, 'coin', { pitch: 1.5 });
    this.popup(0, `+${n} INGREDIENTE${n > 1 ? 'S' : ''}`, '#7affc8');
    this.pveHud && this.pveHud.setIngredients(this.stats.ingredients);
    this.onIngredients && this.onIngredients(n);
  }

  giveCoins(n, raw = false) {
    // a dificuldade (PVE_DIFFICULTIES[].coin) e a Ganância da árvore aumentam as moedas; raw = já calculado (a recompensa)
    if (!raw) n = Math.max(1, Math.round(n * (this.diff.coin ?? 1) * (this.mods?.coinMult ?? 1)));
    if (this.fever && this.fever.active) n *= this.fever.mult(); // a Febre do Ouro: o dobro (até a recompensa já calculada)
    this.stats.coins += n;
    feedback(this.world, 'coin');
    this.popup(0, `+${n} MOEDAS`, '#ffc040');
    this.onCoins && this.onCoins(n);
    this.pveHud && this.pveHud.setCoins(this.coinsTotal ? this.coinsTotal() : this.stats.coins);
  }

  // ------------------------------------------------ mortes, drops, experiência
  onKO(f) {
    if (this.players.includes(f)) {
      if (this.phase === 'dead') return;
      if (this.coop && this.players.some((p) => p !== f && p.state !== 'ko')) {
        this.hud.callout(`${f === this.player ? 'P1' : 'P2'} CAIU`, '#ff4a3a');
        this.audio.play('ko', { volume: 0.8 });
        // (dono, 2026-11-19) quem caiu fica MORRENDO no chão, se arrastando: o amigo tem RESCUE.bleed s para chegar e
        // segurar o botão; senão vira caixão (pve/coopRescue.js). A sala limpa ou a próxima sala ainda o põem de pé
        this.rescue.down(f);
        this.hint(`${f === this.player ? 'P1' : 'P2'} está morrendo — chegue perto e SEGURE ${botaoSalvar(this.views.find((v) => v.p !== f))} (${RESCUE.bleed} s)`);
        this.hintT = 5;
        return;
      }
      if (this.vila?.hotel?.fight) { this.vila.hotel.lost(); return; } // o Carente é opcional: perder para ele não acaba a fase
      this.deadFrom = this.phase === 'bossDown' ? 'bossDown' : this.encounter && !this.encounter.done ? 'fight' : 'explore';
      this.phase = 'dead';
      this.phaseTime = 0;
      this.hud.callout(this.D.deathText || 'DEVORADO', '#ff4a3a');
      this.audio.play('ko', { volume: 1.2 });
      this.pveHud.hint(null);
      return;
    }
    if (!this.encounter || this.encounter.done) return;
    const at = f.pos.clone();
    if (this.encounter.boss) {
      this.encounter.done = true;
      this.brain && this.brain.onDeath && this.brain.onDeath();
      this.brain && this.brain.dispose();
      this.brain = null;
      this.pressure && this.pressure.dispose();
      this.pressure = null;
      this.sino && this.sino.dispose(); // a onda some; as cápsulas ficam (a saída)
      this.clearEspreitadorEyes();
      this.bossDeadAt = at;
      this.phase = 'bossDown';
      this.phaseTime = 0;
      this.endRunUps();
      if (this.bossGate) this.openGate(this.bossGate);
      this.hud.callout(this.D.bossDownText || 'O ESPREITADOR CAIU', '#ffd84a');
      feedback(this.world, 'bossDown', { at, color: 0xffd84a });
      this.pveHud.hint(null);
      for (const c of this.copias) if (c.alive) c.kill();
      // as frestas morrem com ele: os armários fecham e o quarto se abre
      for (const c of this.closets) if (c.open) c.lock({ forever: true });
      return;
    }
    this.encounter.koAt = this.world.time;
    this.stats.kills++;
    this.fever && this.fever.onKill(at);
    this.giveXp(this.D.xp.devorado);
    this.tryHeal(at, 1);
    if (this.mods.killHeal) for (const pl of this.players) if (pl.state !== 'ko') pl.health = Math.min(pl.maxHealth, pl.health + pl.maxHealth * this.mods.killHeal);
  }

  clearEspreitadorEyes() {
    for (const c of this.closets) c.hideEyes();
    for (const id in this.cracks) this.cracks[id].hideEyes();
    this.activeCrack = null;
  }

  onCopiaSlain(n) {
    this.stats.copias++;
    if (this.relicFx && n.pos) this.relicFx.onKill(n.pos);
    this.fever && this.fever.onKill(n.pos);
    this.giveXp(this.D.xp.copia);
    this.tryHeal(n.pos, 0.6);
    if (this.mods.killHeal) for (const pl of this.players) if (pl.state !== 'ko') pl.health = Math.min(pl.maxHealth, pl.health + pl.maxHealth * this.mods.killHeal * 0.5);
  }

  // o que cai de um monstro: a cura (chance da dungeon) e, à parte, moedas ou experiência (pve/unlocks.js LOOT_ODDS)
  tryHeal(pos, mult) {
    // no máximo 2 curas esperando no chão (v6.1.0: com a sorte alta o chão virava um tapete de poções)
    const waiting = this.pickups.filter((k) => k.alive && k.kind === 'heal').length;
    const amount = waiting < 2 ? rollHeal(this.D.id, Math.random, mult * this.diff.drop * (this.mods.dropMult || 1)) : 0;
    if (amount) this.pickups.push(new Pickup(this.world, { kind: 'heal', skin: this.lootSkin, pos: { x: pos.x, z: pos.z }, amount }));
    this.dropLoot({ x: pos.x + 0.7, z: pos.z }, 'monster', mult * this.diff.drop);
  }

  giveXp(n) {
    n = Math.round(n * (this.mods.xpMult || 1) * diffXp(this.run)); // a dificuldade também multiplica (dungeons.js PVE_DIFFICULTIES.xp)
    const ups = gainXp(this.run, n);
    this.popup(0, `+${n} XP`, '#ffd84a');
    if (!this.runOver) this.pendingUps = (this.pendingUps || 0) + ups;
    this.pveHud.setRun(this.run, this.run.depth);
  }

  // a vista de quem está olhando esta tela: o 2º jogador no online ou quando o 1º está no caixão. SÓ PARA O QUE SE VÊ
  // (luz, som): muda de um computador para o outro
  eye() {
    const two = this.views[1];
    return two && (this.local === 1 || (this.local === null && this.player.coffin && !two.p.coffin)) ? two : this.views[0];
  }

  popup(i, text, color) {
    this.hud.popup(i, text, color);
  }

  hint(text) {
    this.pveHud && this.pveHud.hint(text);
  }

  // MOEDAS ou VIDA (o baú sem nada para subir, ou a carta de nível quando tudo chegou ao máximo): o jogador escolhe;
  // a vida vai para os dois no coop
  openReward(r) {
    feedback(this.world, 'reward');
    this.choosing = true;
    // quem escolhe (sumiu na v4.44.0: o ReferenceError deixava choosing = true e o jogo PARADO depois de um baú sem nada
    // para subir — o travamento do dono, 2026-11-16)
    const who = this.coop ? this.chooser : 0;
    if (this.coop) this.chooser = 1 - this.chooser;
    const choices = rewardChoices(r.coins, r.heal);
    this.pveHud.openChoice(choices, this.run, (id) => {
      this.choosing = false;
      if (id === 'reward:coins') this.giveCoins(r.coins);
      else {
        for (const pl of this.players) if (pl.state !== 'ko') pl.health = Math.min(pl.maxHealth, pl.health + pl.maxHealth * r.heal);
        this.audio.play('heal', { volume: 0.8 });
        this.hud.callout('VIDA', '#7cff9a');
      }
    }, { who, coop: this.coop, noClick: !!this.net || (this.coop && who === 1), mine: this.local === null || this.local === who, title: 'NADA MAIS PARA SUBIR', sub: 'Escolha a recompensa', what: 'a recompensa' });
  }

  // abre as cartas de melhoria (o jogo para enquanto escolhe)
  openLevelUp() {
    this.pendingUps--;
    const who = this.coop ? this.chooser : 0;
    const chooserP = who === 1 && this.player2 ? this.player2 : this.player;
    const choices = rollChoices(this.run.picks, Math.random, (this.mods && this.mods.choices) || 3, chooserP.def); // Mais Opções: 4 cartas; o kit de quem escolhe
    if (!choices.length) { this.openReward({ coins: Math.round(4 * (1 + 0.25 * Math.max(0, this.run.depth - 1))), heal: 0.3 }); return; }
    feedback(this.world, 'levelUp');
    this.choosing = true;
    if (this.coop) this.chooser = 1 - this.chooser;
    this.pveHud.known = this.discovered();
    this.pveHud.openChoice(choices, this.run, (id) => {
      const wasReady = FUSIONS.filter((f) => this.discovered().includes(f.id) && !this.run.picks.includes(f.id) && evolutionReady(this.run.picks, f)).length;
      this.run.picks.push(id);
      this.applyPlayerMods(false);
      this.pveHud.setRun(this.run, this.run.depth);
      this.choosing = false;
      this.hud.callout(choices.find((u) => u.id === id).name.toUpperCase(), '#ffd84a');
      // a receita de uma FUSÃO ficou pronta: o próximo baú traz (o aviso entra depois do nome da carta)
      // só as fusões já descobertas avisam (a nunca achada vem do baú como surpresa)
      const ready = FUSIONS.filter((f) => this.discovered().includes(f.id) && !this.run.picks.includes(f.id) && evolutionReady(this.run.picks, f)).length;
      if (ready > wasReady) this.world.after(1.2, () => { if (!this.disposed) this.hud.callout('FUSÃO PRONTA: ABRA UM BAÚ!', '#d8a0ff'); });
    }, { who, coop: this.coop, noClick: !!this.net || (this.coop && who === 1), mine: this.local === null || this.local === who });
  }

  // ------------------------------------------------ câmera: luta = os dois; exploração = o jogador e um ponto à frente
  cameraTargets() {
    const p = this.player;
    const e = this.enemy;
    const active = e.visible && !e.lurking && !e.standIn && e.state !== 'intro' && distXZ(p.pos, e.pos) < 16;
    if (this.phase === 'exit') return [p, this.focusAt(p.pos.x + 3, p.pos.z)];
    if (active) return [p, e];
    let near = null; let nd = 11;
    for (const n of this.world.npcs) {
      if (!n.alive || n.isCloset || n.owner === p) continue;
      const d = distXZ(n.pos, p.pos);
      if (d < nd) { nd = d; near = n; }
    }
    if (near) { this.npcPt.pos.copy(near.pos); return [p, this.npcPt]; }
    // no quarto, com ele escondido numa fresta: enquadra o jogador e o meio do quarto (não entrega onde ele está)
    if (this.encounter && this.encounter.boss && !this.encounter.done) return [p, this.focusAt((p.pos.x + (this.D.bossCenter ?? 50)) / 2, p.pos.z * 0.5)];
    return [p, this.focusAt(p.pos.x + 4.5, p.pos.z * 0.6)]; // um ponto à frente: a câmera abre e mostra para onde ir
  }

  // ------------------------------------------------ VISTAS (coop local, pedido do dono 2026-11-06): uma por jogador —
  // a câmera dele (metade da tela), a trava de mira, as setas e o aviso de interagir, numa CAMADA (layer) só dela
  makeView(i, p, inp, rig) {
    const w = this.world;
    const layer = this.coop ? i + 1 : 0;
    // a trava começa DESLIGADA (dono, 2026-11-21: "a mira que trava buga tudo... ou remova essa mira que gruda e ajuste pra
    // um ataque que gruda no inimigo"): a câmera fica livre e o GOLPE gruda no bicho à frente (Fighter.aimTarget, o cone
    // largo do corpo a corpo), como nos jogos de ação com mira suave; a seta vermelha mostra onde está a criatura. F / R3
    // ainda trava para quem quiser
    const V = { i, p, inp, rig, layer, lockOn: false, lockT: null, lockBtnPrev: false, flick: 0, flickCd: 0, interactLatch: false, chestHoldT: 0, chestHoldTarget: null };
    V.prompt = new InteractPrompt(w);
    V.prompt.layer = layer;
    V.arrowChest = makeArrow(w.scene, 0x4aa8ff);
    V.arrowDoors = [0, 1, 2].map(() => makeArrow(w.scene, 0xf2c230));
    for (const m of [V.arrowChest, ...V.arrowDoors]) onLayer(m, layer);
    if (layer) rig.camera.layers.enable(layer);
    return V;
  }

  get players() { return this.coop ? [this.player, this.player2] : [this.player]; }
  // os testes e a pausa ligam/desligam a trava do P1
  get lockOn() { return this.views ? this.views[0].lockOn : false; }
  set lockOn(v) { if (this.views) this.views[0].lockOn = v; }
  get lockT() { return this.views ? this.views[0].lockT : null; }
  get prompt() { return this.views ? this.views[0].prompt : null; }
  get onStairs() { return !!this.player.onStairs; }

  // o alvo do inimigo no coop: o jogador de pé mais perto (segura o mesmo por um tempo, para não ficar trocando)
  enemyTarget() {
    const e = this.enemy;
    const alive = this.players.filter((p) => p.state !== 'ko');
    if (!alive.length) return this.player;
    if (this.eTgt && alive.includes(this.eTgt) && this.eTgtT > 0) return this.eTgt;
    this.eTgt = alive.sort((x, y) => distXZ(x.pos, e.pos) - distXZ(y.pos, e.pos))[0];
    this.eTgtT = 2.5;
    return this.eTgt;
  }

  // ------------------------------------------------ as SETAS (pedido do dono, 2026-11-05): com a sala limpa, AMARELAS
  // para as portas abertas (ou a recompensa / a saída, depois do chefe) e AZUL para o baú ainda fechado (opcional)
  updateArrows(dt, V = this.views[0]) {
    const p = V.p.pos;
    const time = this.world.time;
    const hide = this.bossIntro || this.choosing || this.transit || V.p.state === 'ko' || ['intro', 'dead', 'exit', 'over'].includes(this.phase) || (this.encounter && !this.encounter.done);
    let chest = null;
    const yellow = [];
    if (!hide) {
      let bd = Infinity;
      for (const k of this.pickups) {
        if (!(k instanceof Chest) || k.opened || this.caverna?.fight || this.vila?.hotel.night) continue; // (contra o Ferreiro e o Deus da Morte, sem distração)
        const d = distXZ(k.pos, p);
        if (k.spotId && d > 16) continue; // os de Santo Berço: só de perto (o mais longe pode estar numa sala fechada)
        if (this.vila && d > 45) continue; // as salas da vila ficam longe umas das outras: o baú do Hotel não aparece da praça
        if (d < bd) { bd = d; chest = k.pos; }
      }
      // as CÁPSULAS DE LOOT da Torre também são loot opcional: a seta azul aponta a mais perto (pedido do dono,
      // 2026-11-14: "não encontrei as cápsulas de loot")
      for (const dr of this.drawers) {
        if (!dr.spot.pod || dr.opened) continue;
        const d = distXZ(dr.pos, p);
        if (d < bd) { bd = d; chest = dr.pos; }
      }
      if (this.farm?.chase?.on || this.farm?.chase?.back) { const tg = this.farm.chase.target(); if (tg) yellow.push(tg); } // a PERSEGUIÇÃO do Manancial
      else if (this.vila) { const tg = this.vila.target(V.p); if (tg && !this.vila.departing) yellow.push(tg); } // a VILA: quem a história quer agora
      else if (this.minas) { if (!this.minas.departing) yellow.push(this.minas.target()); } // as MINAS: o Minerador (ou a Porta)
      else if (this.bunker) { if (!this.bunker.departing) yellow.push(this.bunker.target()); } // o BUNKER: o próximo documento
      else if (this.labirinto) { const tg = this.labirinto.target(); if (tg) yellow.push(tg); } // o LABIRINTO: o Thiago portador
      else if (this.floresta && this.phase !== 'bossDown') { const tg = this.floresta.target(V.p); if (tg) yellow.push(tg); } // a FLORESTA: só nos fundos do bar (na trilha, achar o rumo é parte do medo)
      else if (this.caverna && this.phase !== 'bossDown') { const tg = this.caverna.departing ? null : this.caverna.target(p); if (tg) yellow.push(tg); } // a CAVERNA CENTRAL: o próximo passo
      else if (this.reward && this.reward.alive) yellow.push(this.reward.pos);
      else if (this.exitDoor.unlocked) yellow.push(v3.set(this.D.exit.door.x, 0, this.D.exit.door.z));
      else if (!this.maze) for (const d of this.doors) if (d.exit && !d.locked) yellow.push(d.target(new THREE.Vector3())); // no labirinto, achar a saída é o desafio
    }
    aimArrow(V.arrowChest, p, this.floresta && this.floresta.stage !== 'trilha' ? null : chest, dt, time, 1.0);
    V.arrowDoors.forEach((m, i) => aimArrow(m, p, yellow[i] || null, dt, time, 1.35));
  }

  // ------------------------------------------------ TRAVA NO INIMIGO (pedido do dono, 2026-11-06): na luta a câmera trava
  // num inimigo (senão o avanço sai na direção da parede). Um movimento rápido do mouse / analógico direito troca de alvo;
  // F, o botão do meio do mouse ou R3 liga e desliga a trava.
  lockCandidates(p) {
    const e = this.enemy;
    const out = [];
    if (e.visible && !e.lurking && !e.standIn && e.state !== 'intro' && e.state !== 'ko' && distXZ(p.pos, e.pos) < LOCK_RANGE && this.sees(p.pos, e.pos)) out.push(e);
    for (const n of this.world.npcs) {
      if (!n.alive || n.isCloset || n.semFoco || this.players.includes(n.owner) || !n.pos) continue; // semFoco: pequena demais para puxar a câmera (as aranhas da Floresta)
      if (distXZ(n.pos, p.pos) < LOCK_RANGE && this.sees(p.pos, n.pos)) out.push(n);
    }
    return out;
  }

  // LINHA DE VISÃO no chão: nenhuma parede alta (caixa de colisão com h ≥ 1,8 — as paredes do labirinto, divisórias)
  // entre `a` e `b`. A trava de mira não pega nem segura alvo atrás de parede (pedido do dono, 2026-11-14: "a trava de
  // mira às vezes buga a câmera e atrapalha andar no labirinto")
  sees(a, b) {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    for (const x of this.world.arena.boxes) {
      if ((x.h ?? 3) < 1.8) continue;
      // o teste das faixas (slab) do segmento a→b contra a caixa
      let t0 = 0;
      let t1 = 1;
      let ok = true;
      for (const [o, d, lo, hi] of [[a.x, dx, x.minX, x.maxX], [a.z, dz, x.minZ, x.maxZ]]) {
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } continue; }
        let u0 = (lo - o) / d;
        let u1 = (hi - o) / d;
        if (u0 > u1) [u0, u1] = [u1, u0];
        t0 = Math.max(t0, u0);
        t1 = Math.min(t1, u1);
        if (t0 > t1) { ok = false; break; }
      }
      if (ok) return false;
    }
    return true;
  }

  validLock(t, p) {
    if (!t) return false;
    if (t === this.enemy) return t.visible && !t.lurking && !t.standIn && t.state !== 'ko' && t.state !== 'intro' && distXZ(t.pos, p.pos) < LOCK_RANGE + 3 && this.sees(p.pos, t.pos);
    return t.alive && !t.semFoco && distXZ(t.pos, p.pos) < LOCK_RANGE + 3 && this.sees(p.pos, t.pos);
  }

  // o alvo na direção `side` (−1 esquerda, +1 direita) a partir do atual; sem side: o mais perto do centro da tela
  pickLock(V, side = 0) {
    const p = V.p.pos;
    const cams = this.lockCandidates(V.p);
    if (!cams.length) return null;
    const fwd = V.rig.yaw + Math.PI; // a frente da câmera
    const ref = side && V.lockT ? Math.atan2(V.lockT.pos.x - p.x, V.lockT.pos.z - p.z) : fwd;
    let best = null;
    let bs = Infinity;
    for (const t of cams) {
      if (side && t === V.lockT) continue;
      const ang = Math.atan2(t.pos.x - p.x, t.pos.z - p.z);
      let da = ang - ref;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      // yaw cresce para a esquerda da tela; "direita" = da negativo
      if (side && Math.sign(-da) !== side) continue;
      const score = side ? Math.abs(da) : Math.abs(da) * 4 + distXZ(t.pos, p) * 0.25;
      if (score < bs) { bs = score; best = t; }
    }
    return best || (side ? V.lockT : null);
  }

  updateLock(dt, V = this.views[0]) {
    const L = V.inp.look || {};
    if (L.lockBtn && !V.lockBtnPrev) {
      V.lockOn = !V.lockOn;
      V.lockT = V.lockOn ? this.pickLock(V) : null;
      this.audio.play('select', { volume: 0.5, pitch: V.lockOn ? 1.2 : 0.8 });
      this.popup(V.i, V.lockOn ? 'MIRA TRAVADA' : 'MIRA LIVRE', '#f2c230');
    }
    V.lockBtnPrev = L.lockBtn;
    if (this.local === null || this.local === V.i) this.pveHud.setLock(V.i, V.lockOn, V.p.input?.source === 'gamepad' ? 'R3' : actionLabel(0, 'ol.lock'), this.views.length > 1 && !this.net); // online: só a minha mira
    const busy = this.bossIntro || this.transit || V.p.state === 'ko' || ['intro', 'dead', 'exit', 'over'].includes(this.phase);
    if (!V.lockOn || busy) { V.lockT = null; this.updateLockMark(dt, V); return; }
    if (!this.validLock(V.lockT, V.p)) V.lockT = this.pickLock(V);
    // trocar de alvo: um movimento rápido para o lado
    V.flick = V.flick * Math.max(0, 1 - dt * 6) + (L.mx || 0) + (L.x || 0) * 900 * dt;
    V.flickCd = Math.max(0, V.flickCd - dt);
    if (V.lockT && V.flickCd <= 0 && Math.abs(V.flick) > 70) {
      const nt = this.pickLock(V, Math.sign(V.flick));
      if (nt && nt !== V.lockT) { V.lockT = nt; this.audio.play('select', { volume: 0.35, pitch: 1.4 }); }
      V.flick = 0;
      V.flickCd = 0.3;
    }
    this.updateLockMark(dt, V);
  }

  // o marcador no chão, embaixo do alvo travado
  updateLockMark(dt, V) {
    if (!V.lockMark) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 4, 1), new THREE.MeshBasicMaterial({ color: V.i ? 0x4ab0ff : 0xff4a2a, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 5;
      onLayer(m, V.layer);
      this.world.scene.add(m);
      V.lockMark = m;
    }
    const m = V.lockMark;
    const t = V.lockT;
    m.material.opacity += ((t ? 0.85 : 0) - m.material.opacity) * Math.min(1, dt * 8);
    m.visible = m.material.opacity > 0.02;
    if (t) {
      m.position.set(t.pos.x, 0.05, t.pos.z);
      m.rotation.z += dt * 1.6;
      const sc = (t.size || 1) * (1 + 0.06 * Math.sin(this.world.time * 6));
      m.scale.setScalar(sc);
    }
  }

  chaseTarget(V = this.views[0]) {
    const p = V.p;
    const e = this.enemy;
    // CÂMERA LIVRE: o jogador gira a câmera (mouse / analógico direito) e o personagem mira para onde ela aponta
    const out = { player: p, focus: null, free: !this.bossIntro && this.phase !== 'exit', look: V.inp.look };
    if (this.floresta) this.floresta.camera(out); // a distância é uma só no trecho inteiro: nenhuma aranha puxa a câmera
    // o LABIRINTO DOS BECOS: vista de cima (CameraRig TOPDOWN_CFG)
    if (this.maze && !this.bossIntro && this.phase !== 'exit') { out.topDown = true; out.free = false; return out; }
    // o corredor: a câmera atrás, olhando o caminho (o jogador não gira a câmera)
    if (this.runner && !this.runner.done) { out.free = false; out.yaw = this.runner.yaw; out.lockRate = 8; out.dist = 6.4; out.height = 3.6; return out; }
    // TRAVADA: a câmera fica atrás do jogador olhando o alvo (o corpo mira nele; o mouse só troca de alvo)
    if (V.lockT && out.free) {
      const t = V.lockT.pos;
      out.focus = t;
      out.free = false;
      if (distXZ(p.pos, t) > 0.8) { out.yaw = Math.atan2(p.pos.x - t.x, p.pos.z - t.z); out.lockRate = 7; }
      return out;
    }
    if (this.floresta) return out;
    if (e.visible && !e.lurking && !e.standIn && e.state !== 'intro' && distXZ(p.pos, e.pos) < 16) { out.focus = e.pos; return out; }
    let near = null; let nd = 9;
    for (const n of this.world.npcs) {
      if (!n.alive || n.isCloset || this.players.includes(n.owner)) continue;
      const d = distXZ(n.pos, p.pos);
      if (d < nd) { nd = d; near = n; }
    }
    if (near) out.focus = near.pos;
    return out;
  }

  // ------------------------------------------------ A ESCADA DO HALL (pedido do dono, 2026-11-06): sobe-se andando pelos
  // degraus até o patamar, onde fica a porta da sala de cima. Dá para não entrar e descer de volta. Os degraus são um
  // bloco sólido: só se sobe pelo pé da escada (por baixo); pelos lados, eles barram como antes.
  setupStairs(M) {
    const a = this.world.arena;
    for (const pl of this.players) pl.onStairs = false;
    this.stairs = M.stairs || null;
    // a caixa de colisão dos degraus sai enquanto a sala tem escada (a escada cuida dela); volta nas outras salas
    if (this.stairs && !this.stairBox) {
      const S = this.stairs;
      const i = (a.boxes || []).findIndex((b) => b.minX < (S.x0 + S.x1) / 2 && b.maxX > (S.x0 + S.x1) / 2 && b.minZ < (S.minZ + S.maxZ) / 2 && b.maxZ > (S.minZ + S.maxZ) / 2);
      if (i >= 0) this.stairBox = a.boxes.splice(i, 1)[0];
      if (!this.stairBlock) {
        // o patamar lá em cima (um bloco de madeira até o chão) e o escuro da subida
        const g = new THREE.Group();
        const wood = new THREE.MeshToonMaterial({ color: 0x5a3a22, emissive: 0x1e1008 });
        const blk = new THREE.Mesh(new THREE.BoxGeometry(S.landingX - S.x1, S.top, S.maxZ - S.minZ), wood);
        blk.position.set((S.landingX + S.x1) / 2, S.top / 2, (S.minZ + S.maxZ) / 2);
        g.add(blk);
        this.world.scene.add(g);
        this.stairBlock = g;
      }
    } else if (!this.stairs && this.stairBox) {
      a.boxes.push(this.stairBox);
      this.stairBox = null;
    }
    if (this.stairBlock) this.stairBlock.visible = !!this.stairs;
  }

  // a altura do degrau em x (0 no pé, S.top no patamar); fora da escada, 0
  stairHeight(f) {
    const S = this.stairs;
    const pos = f.pos;
    if (!S || !f.onStairs) return 0;
    const k = Math.max(0, Math.min(1, (pos.x - S.x0) / (S.x1 - S.x0)));
    return k * S.top;
  }

  inStairs(x, z, m = 0) {
    const S = this.stairs;
    return S && x > S.x0 - m && x < S.landingX + m && z > S.minZ - m && z < S.maxZ + m;
  }

  updateStairs(p, prevX, prevZ) {
    const S = this.stairs;
    if (!S) return;
    const r = p.radius || 0.45;
    if (p.onStairs) {
      // nos degraus: entre os corrimãos, até o fim do patamar; descendo até o pé, volta ao chão
      p.pos.z = Math.max(S.minZ + r * 0.5, Math.min(S.maxZ - r * 0.5, p.pos.z));
      p.pos.x = Math.min(S.landingX - r * 0.6, p.pos.x);
      if (p.pos.x < S.x0 - 0.05) p.onStairs = false;
      return;
    }
    // no chão: só entra na escada pelo pé (onde o degrau ainda é baixo); pelos lados e por baixo, o bloco barra
    if (this.inStairs(p.pos.x, p.pos.z, r)) {
      const k = (p.pos.x - S.x0) / (S.x1 - S.x0);
      const fromFoot = prevX <= S.x0 + 0.15 && p.pos.z > S.minZ + 0.1 && p.pos.z < S.maxZ - 0.1;
      if (k < 0.12 && fromFoot && p.pos.y < 0.3) p.onStairs = true;
      else if (!this.inStairs(prevX, prevZ, r)) { p.pos.x = prevX; p.pos.z = prevZ; }
      else {
        // empurrado para dentro (por um golpe): sai pelo lado mais perto
        const opts = [[S.x0 - r - p.pos.x, 0], [S.landingX + r - p.pos.x, 0], [0, S.minZ - r - p.pos.z], [0, S.maxZ + r - p.pos.z]];
        opts.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
        p.pos.x += opts[0][0];
        p.pos.z += opts[0][1];
      }
    }
  }

  // ------------------------------------------------ INTERAGIR (pedido do dono, 2026-11-06): portas, escada, baús e gavetas
  // abrem pelo botão — E no teclado, B no controle. Só fora da luta (na luta o E é a defesa e o B o golpe físico).
  updateInteract(V = this.views[0], dt = this.lastDt || 0) {
    const p = V.p;
    const inp = V.inp;
    const pr = inp.pressed || {};
    const held = inp.held || {};
    // BAÚ NO MEIO DA LUTA (dono, 2026-11-21: "deveria ser possível abrir o baú mesmo depois que já começou o round"): com
    // a sala em luta (onda, encontro) só o BAÚ abre, e só segurando o interagir — o golpe físico continua sendo golpe
    const enc = this.encounter;
    const fighting = !!enc && !enc.done;
    const interactionHeld = !!held.interact || (!fighting && !!held.physical && !V.chestHoldTarget?.strict);
    // o botão apertado para interagir não vira defesa nem golpe até ser solto
    if (V.interactLatch) {
      if (!interactionHeld) V.interactLatch = false;
      else { held.block = false; pr.block = false; pr.physical = false; pr.interact = false; }
    }
    const able = !V.passing && !V.busy && !this.transit && !this.choosing && !this.bossIntro && ['explore', 'fight', 'bossDown'].includes(this.phase) && !['ko', 'intro', 'hitstun', 'stun', 'grabbed', 'downed'].includes(p.state)
      && !this.floresta?.presas(p).length; // com aranha no corpo o B é para arrancar, não para abrir
    const calm = able && !fighting;
    let best = null;
    let bd = Infinity;
    if (able) {
      const consider = (o, d, y, verb) => { if (d < bd) { bd = d; best = { o, y, verb }; } };
      if (calm) for (const d of this.doors) {
        if (!d.exit || d.locked || (d.opened && !d.stairs)) continue;
        if (d.spot.landing && !p.onStairs) continue; // a porta do patamar: só de cima da escada
        consider(d, d.reach(p.pos), (d.spot.y || 0) + (d.stairs ? 1.6 : 2.0), d.stairs ? 'Subir' : d.padlock ? (this.keys > 0 ? 'Destrancar' : 'Trancada') : d.spot.landing ? 'Entrar' : 'Abrir');
      }
      for (const k of this.pickups) {
        if (!(k instanceof Chest) || k.opened) continue;
        const dd = distXZ(k.pos, p.pos);
        if (dd < 1.5) consider(k, dd, 1.35, 'Abrir');
      }
      const barnDoor = this.farm?.barnDoor();
      if (barnDoor) { const dd = distXZ(barnDoor.pos, p.pos); if (dd < FARM.barn.door.reach) consider(barnDoor, dd, 2.5, tPhrase('sb3.', 'Segure: consertar a porta')); }
      if (this.farm) for (const bale of this.farm.hayBales) {
        const dd = distXZ(bale.pos, p.pos);
        if (dd < bale.reach) consider(bale, dd, 1.0, 'Usar feno na Jennifer');
      }
      if (calm) for (const dr of this.drawers) consider(dr, dr.reach(p.pos), (dr.spot.y ?? 0.6) + 0.7, 'Abrir');
      // os NPCs de conversa (a Fazendeira do Ato 1 de Santo Berço): FALAR pelo botão — fora da luta ou, no meio da onda,
      // sem criatura a 5 m (o descanso entre ondas é curto para atravessar o pasto; a caixa de fala pausa o mundo)
      // o CORAÇÃO DA FOGUEIRA (achado lendário de Treb Ciach): perto da fogueira, segurar o interagir enche todas as casas
      const altar = this.village && this.mods?.fireHeart ? this.village.altar : null;
      if (altar && altar.ready()) { const dd = distXZ(altar.pos, p.pos); if (dd < altar.reach) consider(altar, Math.max(0, dd - 3), 5.4, 'Segure: Coração da Fogueira'); }
      const safe = calm || !this.copias.some((z) => z.alive && z.state !== 'die' && distXZ(z.pos, p.pos) < 5);
      if (safe && this.farm) {
        const T = this.farm.talker;
        const dd = distXZ(T.pos, p.pos);
        if (dd < 2.6) consider(T, dd, 2.5, `Falar com ${T.name}`);
      }
      if (this.vila && !this.vila.departing) {
        for (const T of this.vila.talkers()) {
          const dd = distXZ(T.pos, p.pos);
          if (dd < (T.reach || VILA.reach)) consider(T, dd, T.pos.y + 2.5, this.vila.verb(T));
        }
      }
      if (this.minas && !this.minas.departing) {
        for (const T of this.minas.talkers()) {
          const dd = distXZ(T.pos, p.pos);
          if (dd < (T.reach || MINAS.reach)) consider(T, dd, T.pos.y + 2.5, this.minas.verb(T));
        }
      }
      if (this.bunker && !this.bunker.departing) {
        for (const T of this.bunker.talkers()) {
          const dd = distXZ(T.pos, p.pos);
          if (dd < (T.reach || BUNKER.reach)) consider(T, dd, 1.9, this.bunker.verb(T));
        }
      }
      if (this.floresta) for (const T of this.floresta.talkers(p)) { const dd = distXZ(T.pos, p.pos); if (dd < T.reach) consider(T, dd, 1.9, T.verb); }
      if (this.caverna) for (const T of this.caverna.talkers(p)) { // conversar só na calma; as cargas e o detonador, com bicho em cima
        const dd = distXZ(T.pos, p.pos);
        if ((safe || T.isAltar) && dd < T.reach) consider(T, dd, 1.9, this.caverna.verb(T));
      }
    }
    // solta o baú que estava sendo segurado (o tremor e a luz param)
    const releaseChest = () => { if (V.chestHoldTarget && V.chestHoldTarget.charge) V.chestHoldTarget.charge(0); };
    if (!best) {
      releaseChest();
      V.chestHoldT = 0;
      V.chestHoldTarget = null;
      V.prompt.hide();
      return;
    }
    if (best.o.strict && !held.interact) { V.chestHoldT = 0; V.chestHoldTarget = best.o; V.prompt.show(best.o.pos, best.y, `${actionLabel(V.i, 'interact', deviceOf(inp.source))}|${best.verb}`); V.prompt.progress?.(0); return; }
    const isChest = best.o instanceof Chest || !!best.o.isAltar || !!best.o.isHold; // o altar e a porta do celeiro também são de SEGURAR (com o próprio tempo)
    const holdTime = best.o.holdTime || CHEST_INTERACT_HOLD_TIME;
    if (!isChest) {
      releaseChest();
      V.chestHoldT = 0;
      V.chestHoldTarget = null;
    }
    const btn = actionLabel(V.i, 'interact', deviceOf(inp.source)); // a tecla/botão de INTERAGIR de cada um (pode ter sido trocado nas Opções)
    const at = best.o instanceof RoomDoor ? best.o.target(v3) : best.o.pos;
    // o botão de BATER também abre (dono, 2026-11-14: "fico apertando o botão de bater e ele fica batendo no ar"): só
    // com a sala calma (sem luta) e com algo ao alcance — não rouba golpe de ninguém
    const phys = inp.source === 'gamepad' || fighting ? '' : ` / ${actionLabel(V.i, 'physical', inp.source)}`;
    V.prompt.show(at, best.y, `${btn}${phys}|${isChest && !best.o.isAltar && !best.o.isHold ? 'Segure para abrir' : best.verb}`);
    if (isChest) {
      if (!interactionHeld) { releaseChest(); V.chestHoldT = 0; V.chestHoldTarget = best.o; V.prompt.progress?.(0); return; }
      if (V.chestHoldTarget !== best.o) { releaseChest(); V.chestHoldTarget = best.o; V.chestHoldT = 0; }
      if (V.chestHoldT === 0) this.audio?.play('creak', { volume: 0.35, pitch: 1.3 }); // o estalo de começar
      V.chestHoldT += dt;
      V.interactLatch = true;
      held.block = false; pr.block = false; pr.physical = false; pr.interact = false;
      const k = Math.min(1, V.chestHoldT / holdTime);
      V.prompt.progress?.(k);
      best.o.charge(k);
      if (V.chestHoldT < holdTime) return;
      V.prompt.progress?.(0);
    } else if (!pr.interact && !(pr.physical && !fighting)) return; // na luta, só o interagir (o físico é golpe)
    // usou: o aperto é do interagir
    V.interactLatch = true;
    held.block = false; pr.block = false; pr.physical = false;
    this.interact(best.o, V);
  }

  interact(o, V = this.views[0]) {
    const p = V.p;
    if (o.isHayBale && this.farm) { V.prompt.hide(); this.farm.useHay(o); return; }
    if (o.isBarnDoor && this.farm) { V.chestHoldT = 0; V.chestHoldTarget = null; this.farm.repairDoor(); return; }
    if (o.isTalker) { V.prompt.hide(); this.talkTo(o, V); return; }
    if (o.isAltar) { V.prompt.hide(); V.chestHoldT = 0; V.chestHoldTarget = null; o.fire(p); return; }
    if (o instanceof RoomDoor) {
      if (o.stairs) { V.prompt.hide(); this.startTransit(o.exit); return; }
      if (o.padlock) {
        if (this.keys <= 0) {
          this.audio.play('creak', { volume: 0.5, pitch: 0.5 });
          this.popup(V.i, 'TRANCADA — PRECISA DE UMA CHAVE', '#c8b8a0');
          return;
        }
        this.keys--;
        this.pveHud.setKeys(this.keys);
        o.unpad();
        this.audio.play('select', { volume: 0.7, pitch: 0.7 });
        this.world.fx.burst(o.target(v3).clone().setY(1.1), { count: 18, color: 0xe8c050, speed: 2.2, life: 0.5, size: 0.08 });
        this.popup(V.i, 'DESTRANCADA', '#e8c050');
      }
      o.opened = true;
      return;
    }
    if (o instanceof Chest) { o.open(p); return; }
    if (o instanceof Drawer) {
      const c = o.open();
      this.audio.play('creak', { volume: 0.45, pitch: 1.7 });
      if (!c) { this.popup(V.i, 'VAZIA', '#9a9088'); return; }
      if (c.kind === 'key') {
        this.keys++;
        this.pveHud.setKeys(this.keys);
        if (this.twoLocks && this.doors.filter((d) => d.padlock).length > 1) { this.hint('UMA CHAVE, DUAS PORTAS COM CADEADO — escolha qual caminho abrir'); this.hintT = 5; }
        feedback(this.world, 'key');
        this.popup(V.i, '+1 CHAVE', '#e8c050');
      } else if (c.kind === 'ingr') {
        this.world.fx.burst(new THREE.Vector3(o.spot.x, (o.spot.y ?? 0.6) + 0.2, o.spot.z), { count: 16, color: 0x5affc0, speed: 2, life: 0.6, size: 0.1, up: 1.4 });
        this.giveIngredients(c.amount);
      } else if (c.kind === 'coins') {
        this.world.fx.burst(new THREE.Vector3(o.spot.x, (o.spot.y ?? 0.6) + 0.2, o.spot.z), { count: 14, color: 0xffd84a, speed: 2, life: 0.5, size: 0.1, up: 1.4 });
        this.giveCoins(c.amount);
      } else if (c.kind === 'xp') {
        this.world.fx.burst(new THREE.Vector3(o.spot.x, (o.spot.y ?? 0.6) + 0.2, o.spot.z), { count: 12, color: 0x6ad1ff, speed: 2, life: 0.5, size: 0.1, up: 1.4 });
        this.giveXp(c.amount);
      } else if (c.kind === 'heal') {
        this.pickups.push(new Pickup(this.world, { kind: 'heal', skin: this.lootSkin, pos: { x: p.pos.x, z: p.pos.z }, amount: c.amount }));
      }
    }
  }

  focusAt(x, z) {
    this.focusPt.pos.set(x, 0, z);
    return this.focusPt;
  }

  // ------------------------------------------------ porta de saída
  makeExitDoor(spot) {
    const g = new THREE.Group();
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, -1.2);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 2.4), new THREE.MeshToonMaterial({ color: 0x3a2618 }));
    door.position.set(0, 1.3, 1.2);
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), new THREE.MeshBasicMaterial({ color: 0xf2c230, toneMapped: false }));
    eye.position.set(-0.07, 1.6, 1.2);
    eye.rotation.y = -Math.PI / 2;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.6), new THREE.MeshBasicMaterial({ color: 0xf2c230, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }));
    glow.position.set(0.1, 1.3, 0);
    glow.rotation.y = Math.PI / 2;
    pivot.add(door, eye);
    g.add(pivot, glow);
    g.position.set(spot.x - 0.4, 0, spot.z);
    g.visible = !spot.hidden; // a Torre: sem porta no fundo da Sala do Sino
    this.world.scene.add(g);
    return { group: g, pivot, eye, glow, open: 0, unlocked: false, gate: this.addGate(spot.x - 0.3, 'max', { visual: false, band: { z: spot.z, half: 4 } }) };
  }

  unlockExit() {
    const d = this.exitDoor;
    if (d.unlocked) return;
    if (this.D.waves) {
      // a fase de ONDAS não tem porta: a ilha sobreviveu, e a fase acaba
      d.unlocked = true;
      // Santo Berço termina na boca da caverna (finishLabirinto já anunciou): nada de "SANTO BERÇO SOBREVIVEU"
      if (this.D.exitCallout !== null) this.hud.callout(this.D.exitCallout || `${this.D.place.toUpperCase()} SOBREVIVEU`, this.D.color);
      this.pveHud.setObjective('Fase vencida');
      this.world.after(1.6, () => { if (this.phase !== 'exit' && this.phase !== 'over' && this.phase !== 'dead') this.startExit(); });
      return;
    }
    // a TORRE: depois do Estrangeiro, a saída é uma CÁPSULA (pedido do dono, 2026-11-13: "deitar numa cápsula para
    // passar para a próxima fase") — a porta fica trancada
    if (this.sino && !this.sino.exitCap) {
      this.sino.openExit(this.player.pos, this.coop ? 2 : 1);
      this.audio.play('teleport', { volume: 0.7, pitch: 0.6 });
      this.hud.callout('UM LEITO SUBIU DO CHÃO', '#7aff4a');
      this.pveHud.setObjective('Deite na cápsula');
      this.pveHud.hint('Vá até a CÁPSULA DEITADA (o anel verde) e deite nela para atravessar');
      this.hintT = 6;
      return;
    }
    d.unlocked = true;
    this.openGate(d.gate);
    this.audio.play('creak', { volume: 1, pitch: 0.6 });
    this.hud.callout('A SAÍDA SE ABRIU', '#ffd84a');
    this.pveHud.setObjective('Atravesse a porta');
    this.pveHud.hint('A porta de saída está aberta →');
    this.hintT = 4;
  }

  updateExitDoor(dt) {
    const d = this.exitDoor;
    d.open += ((d.unlocked ? 1 : 0) - d.open) * Math.min(1, dt * 1.6);
    d.pivot.rotation.y = -d.open * 1.5;
    d.glow.material.opacity = d.unlocked ? 0.12 + Math.sin(this.world.time * 3) * 0.06 : 0;
    d.eye.visible = !d.unlocked;
  }

  // ------------------------------------------------ loop
  update(dt) {
    this.lastDt = dt;
    if (this.endQueued) { this.flushEnd(); return; }
    if (this.phase === 'loading' || this.phase === 'over' || this.disposed) return;
    if (this.world) (this.eco ||= new EcoDaFase(this)).update();
    this.updateMusic();
    // a cena de entrada do Espreitador: o mundo anda (animações, câmera), mas ninguém luta
    if (this.bossIntro) {
      for (const q of this.players) q.aimYaw = null;
      this.updateArrows(dt);
      this.phaseTime += dt;
      this.world.update(dt);
      for (const c of this.closets) if (c !== this.bossIntro.c) c.tick(dt);
      if (this.bossIntro.update(dt, this.input)) {
        const B = this.bossIntro;
        if (B.onDone) { this.bossIntro = null; B.onDone(); } else this.beginBossFight();
      }
      this.hud.update(this);
      return;
    }
    // a oferta de voltar à vida: o mundo para até alguém pagar ou desistir
    if (this.reviveOffer) {
      this.updateRevive(dt);
      this.hud.update(this);
      return;
    }
    // TRAVA DE SEGURANÇA (dono, 2026-11-16: "travou ao abrir baú" / "fica brilhando"): escolher fecha a tela e solta o
    // jogo no mesmo instante, então "escolhendo" sem a tela aberta só acontece por um erro ao abri-la — e congelava o
    // mundo inteiro (a luz do baú presa no pico, estourando o personagem em branco). Solta e segue.
    if (this.choosing && this.pveHud && !this.pveHud.choice) {
      console.warn('Outro Lado: escolha sem tela aberta — soltando o jogo');
      this.choosing = false;
    }
    // escolhendo melhoria: o mundo para
    if (this.choosing) {
      this.pveHud.updateChoice(this.input, this.audio, dt);
      if (this.endQueued) this.flushEnd();
      this.hud.update(this);
      return;
    }
    storyBuffs(this.players, this.run); // a manteiga e as armas afiadas (pve/bonuses.js)
    // CENA CURTA (pve/scenes.js): o mundo para enquanto a caixa de fala está aberta
    if (this.dialogue) {
      // o quadro que abriu a cena ainda redesenha as setas do chão depois de startScene: some com elas aqui também
      for (const V of this.views || []) for (const m of [V.arrowChest, ...(V.arrowDoors || [])]) if (m) { m.visible = false; m.userData.k = 0; } // (k = 0: na volta ela não reaparece apontando para o alvo velho)
      if (this.talkShot) { const cam = this.world.camera; cam.position.copy(this.talkShot.pos); cam.lookAt(this.talkShot.look); }
      if ((this.talkShot || this.talkWide) && this.eye().i) { placeLamp(this.lamp, this.player.pos, this.world.camera.position); this.caverna?.relight(this.player.pos); } // a cena é uma só: a luz do 2º jogador vai para ela
      this.bunker?.talkTick(dt);
      this.thiago?.talkTick(dt);
      this.caverna?.kenan?.talkTick(dt);
      if (this.dialogue.update(dt, this.views.map((V) => V.inp))) this.endScene();
      this.hud.update(this);
      return;
    }
    if (this.sceneQ && !this.transit && this.phase !== 'dead' && this.phase !== 'exit' && !this.world.cinematic && (this.sceneQ.t -= dt) <= 0) {
      const S = this.sceneQ.scene;
      this.sceneQ = null;
      this.startScene(S);
      this.hud.update(this);
      return;
    }
    if ((this.resumeLater || this.resumeNote) && this.phase === 'explore' && !this.world.cinematic && !this.choosing) {
      const f = this.resumeLater;
      this.resumeLater = null;
      if (this.resumeNote) { this.hud.callout(this.resumeNote, '#ffd84a'); this.resumeNote = null; }
      if (f) f();
      this.waveObjective();
    }
    const cs = this.chestShows && this.chestShows[0];
    if (!this.choosing && !this.partSwap && cs && this.stats.time >= cs.at && this.phase !== 'dead' && this.phase !== 'exit' && !this.world.cinematic) {
      this.chestShows.shift();
      this.choosing = true;
      this.pveHud.openChestShow(cs.rows, { title: cs.title, tier: cs.tier, who: 0, onDone: () => { this.choosing = false; } });
    } else if (!this.choosing && !this.partSwap && this.pendingRewards && this.pendingRewards.length && this.phase !== 'dead' && this.phase !== 'exit' && (this.player.state !== 'ko' || this.player.coffin) && !this.world.cinematic) this.openReward(this.pendingRewards.shift());
    // no CORREDOR das lamparinas ninguém sobe de nível no meio da corrida (dono, 2026-11-19): as escolhas esperam a chegada
    else if (this.pendingUps > 0 && !this.minas?.sceneSoon() && !this.caverna?.busy() && !this.partSwap && !this.resumeLater && !this.runnerPending && !(this.runner && !this.runner.done) && this.phase !== 'dead' && this.phase !== 'exit' && (this.player.state !== 'ko' || this.player.coffin) && !this.world.cinematic) {
      this.openLevelUp();
      return;
    }
    this.phaseTime += dt;
    if (!this.vila) this.stats.time += dt; // a vila de dia é passeio: o cronômetro (e o recorde) é só da defesa
    if (this.fever && this.fever.active) {
      if (this.phase === 'dead' || this.phase === 'exit') this.fever.stop();
      else this.fever.update(dt);
    }
    if (this.coop && this.phase !== 'dead') this.rescue.tick(dt);
    const w = this.world;
    const p = this.player;
    // CÂMERA LIVRE: o mouse/analógico direito giram a câmera e o corpo mira para onde ela olha (frente = yaw + π)
    this.input.freeLook = true;
    this.input.coopLook = this.coop;
    if (this.eTgtT > 0) this.eTgtT -= dt;
    for (const V of this.views) {
      const q = V.p;
      q.aimYaw = this.phase === 'exit' || this.phase === 'dead' || q.input?.cpu ? null : V.rig.yaw + Math.PI;
      // travado: o corpo mira direto no alvo (não espera a câmera terminar de virar)
      // na vista de cima (labirinto) o corpo mira para onde anda, não para onde a câmera olha
      if (q.aimYaw !== null && this.maze) { const sp = Math.hypot(q.vel.x, q.vel.z); q.aimYaw = sp > 0.6 ? Math.atan2(q.vel.x, q.vel.z) : q.yaw; }
      if (q.aimYaw !== null && V.lockT && V.lockT.pos) q.aimYaw = Math.atan2(V.lockT.pos.x - q.pos.x, V.lockT.pos.z - q.pos.z);
      // um erro na interação (porta, gaveta, baú) não pode impedir o mundo de andar logo abaixo (travamentos, 2026-11-07)
      // o coop: levantar quem caiu / reviver do caixão tem a vez antes das portas e baús
      try { if (!(this.coop && this.rescue.input(V, dt))) this.updateInteract(V, dt); } catch (e) { console.error('Erro na interação do Outro Lado:', e); }
      // OCUPADO (a forja sozinho, arrancar a planta): os botões são da tarefa, e o corpo fica parado
      try { this.vila?.hortas.input(V, !this.dialogue && !this.choosing && ['idle', 'block', 'dashing'].includes(q.state) && !this.vila.departing); } catch (e) { console.error('Hortas', e); }
      if (V.busy) { try { V.busy(dt, V.inp); } catch (e) { console.error('Tarefa da vila', e); V.busy = null; } stillInput(V.inp); }
      if (this.minis && this.minis.input) this.minis.input(V); // os sacos de farinha do Rastropoda (pega/arremessa)
      if (this.floresta) this.floresta.input(V); // com aranha no corpo, o B arranca
      if (this.items && this.phase !== 'dead') this.items.input(V); // os itens da Vigília no Samhain (pega/arremessa)
    }
    const prev = this.players.map((q) => [q.pos.x, q.pos.z]);
    w.update(dt);
    this.standIn.update(dt);
    if (this.coop) this.views[1].rig.update(dt, [this.player2]);
    this.players.forEach((q, i) => this.updateStairs(q, prev[i][0], prev[i][1]));
    if (this.pillars) this.pillars.update(dt);
    this.applyGates(dt);
    this.updateExitDoor(dt);
    if (this.D.mist) this.updateMist(dt);
    const eye = this.eye(); // a luz é de quem está olhando: no online o 2º jogador andava no escuro, com a lamparina no parceiro
    placeLamp(this.lamp, eye.p.pos, eye.i ? eye.rig.camera.position : this.world.camera.position);
    if (eye.i && this.world.arena.focus !== undefined) this.world.arena.focus = eye.p.pos;
    this.ambience && this.ambience.update(dt);
    this.inferno && this.inferno.update(dt);
    for (const V of this.views) { this.updateLock(dt, V); this.updateArrows(dt, V); }
    if (this.transit) this.updateTransit(dt);
    for (const d of this.doors) {
      d.update(dt, p.pos);
      const pass = this.players.some((q) => q.state !== 'ko' && d.passes(q.pos) && (!d.spot.landing || q.onStairs));
      if (d.creaked) this.audio.play('creak', { volume: 0.55, pitch: d.entry ? 0.75 : 0.9 + Math.random() * 0.2 });
      if (pass && d.exit && !this.transit && (this.phase === 'explore' || this.phase === 'fight')) this.startTransit(d.exit);
    }
    for (const c of this.closets) if (!this.brain) c.tick(dt);
    for (const k of this.pickups) k.update(dt, this.players.filter((q) => q.state !== 'ko'));
    for (const d of this.drawers) d.update(dt);
    for (const x of this.bossBoxes) x.update(dt);
    this.bossBoxes = this.bossBoxes.filter((x) => x.alive);
    this.pickups = this.pickups.filter((k) => k.alive);
    this.copias = this.copias.filter((c) => c.alive);
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) this.pveHud.hint(null); }
    // a goteira (o som da Mansão)
    this.drip -= dt;
    if (this.drip <= 0 && this.ambience) { this.drip = 1.6 + Math.random() * 2.6; this.audio.play('drip', { volume: 0.35 + Math.random() * 0.25, pitch: 0.9 + Math.random() * 0.25 }); }
    // o brilho dos cabos da Torre
    if (this.roomCables) pulseCables(this.roomCables, this.stats.time);
    // o chiado da Torre: de vez em quando um corte de sinal (mais seguido na sala do chefe)
    if (this.sigAmb && this.stats.time > this.sigAmbHitAt) {
      const boss = this.sigAmb.classList.contains('boss');
      this.sigAmbHitAt = this.stats.time + (boss ? 2.5 + Math.random() * 4 : 6 + Math.random() * 9);
      this.sigAmb.classList.remove('hit');
      void this.sigAmb.offsetWidth;
      this.sigAmb.classList.add('hit');
    }
    // as melhorias de regeneração (Carne Dura)
    for (const q of this.players) if (q.pveMods && q.pveMods.regenHp > 0 && q.state !== 'ko' && !['hitstun', 'downed', 'stun', 'grabbed'].includes(q.state)) q.health = Math.min(q.maxHealth, q.health + q.maxHealth * q.pveMods.regenHp * dt);

    switch (this.phase) {
      case 'intro':
        if (this.phaseTime > 1.1) {
          for (const q of this.players) q.setState('idle');
          this.phase = 'explore';
          this.hud.banner(this.D.name.toUpperCase(), this.D.color);
          if (this.D.waves) { this.pveHud.hint(this.D.exploreHint || this.D.aboutShort); this.hintT = 6; this.waveObjective(); break; }
          this.pveHud.hint(this.player.input?.source === 'gamepad' ? (this.D.exploreHint || 'Explore a mansão →') : this.player.input?.source === 'touch' || (typeof document !== 'undefined' && document.body.classList.contains('touch-ui')) ? 'Arraste a metade direita para olhar · ▤ mapa e build · ◎ trava a mira · perto de porta ou baú aparece o botão de interagir' : tl('{golpe} golpe · {tiro} tiro · {hab} habilidades · {esp} especial · {agarra} agarrão · {defesa} defesa · {esquiva} esquiva · {sanidade} (segure) sanidade · {as1}/{as2} assistências · {mira} liga/desliga a trava de mira', outroKeys()));
          this.hintT = 8;
        }
        break;
      case 'explore':
      case 'fight':
        this.updateRooms(dt);
        break;
      case 'bossDown':
        this.updateRooms(dt);
        if (this.phaseTime > 2.2 && !this.reward) {
          const e = this.enemy;
          w.fx.burst(e.chestPos(v1).clone(), { count: 40, color: 0x2a2620, kind: 'smoke', speed: 2.4, life: 0.9, size: 0.8, grow: 1 });
          this.lurk(null);
          this.reward = new Pickup(w, { kind: 'reward', pos: { x: this.bossDeadAt.x, z: this.bossDeadAt.z }, radius: 1.1, onTake: () => this.takeReward() });
          this.pickups.push(this.reward);
          this.pveHud.setObjective('Colete a recompensa');
          this.pveHud.hint('Vá até a recompensa onde ele caiu');
          this.hintT = 4;
        }
        break;
      case 'exit':
        this.updateExit(dt);
        break;
      case 'dead':
        // VOLTAR À VIDA com moedas (pedido do dono, 2026-11-06): antes do fim, quem tiver moedas pode pagar
        if (this.phaseTime > 1.6 && !this.ended && !this.reviveAsked) {
          this.reviveAsked = true;
          if (this.canAffordRevive()) { this.openRevive(); break; }
        }
        if (this.phaseTime > 2.6 && !this.ended && !this.reviveOffer) {
          this.ended = true;
          this.pveHud.fade(true, 0.8);
          w.after(0.9, () => this.finish('death'));
        }
        break;
      default:
        break;
    }
    // a fresta das salas de espreita: só a da sala atual olha
    let draining = false;
    for (const id in this.cracks) {
      const c = this.cracks[id];
      if (c.update(dt, p, c === this.activeCrack && this.phase === 'explore' && !this.transit)) draining = true;
    }
    this.hud.vignette.classList.toggle('on', draining);
    this.pveHud.setTime(this.stats.time);
    if (this.coop) {
      const e = this.enemy;
      const show = this.encounter && this.encounter.boss && !this.encounter.done && e.visible && !e.lurking && !e.standIn && e.state !== 'intro';
      this.pveHud.setEnemy(show ? e.def.name : null, e.health / e.maxHealth, e.def.hpBar && e.def.hpBar.style === 'signal');
    }
    this.hud.update(this);
  }

  updateRooms() {
    const p = this.player;
    if (this.relicFx) this.relicFx.update(this.lastDt || 1 / 60);
    if (this.waves) this.updateWaves(this.lastDt);
    this.updateInk();
    this.updateDread();
    if (this.runner) this.runner.update(this.lastDt);
    const enc = this.encounter;
    if (enc && !enc.done && !enc.boss) {
      // o Devorado caiu: some, e a sala termina quando não sobra cópia
      if (enc.koAt !== null && this.world.time - enc.koAt > 1.3 && !this.enemy.lurking && !this.enemy.standIn) {
        this.world.fx.burst(this.enemy.chestPos(v1).clone(), { count: 30, color: 0x6c6a66, kind: 'smoke', speed: 2, life: 0.7, size: 0.7, grow: 1 });
        this.lurk(null);
      }
      if (enc.koAt !== null && this.enemy.lurking && !this.copias.length && enc.wave) { if (!(enc.pending > 0)) this.onWaveCleared(enc); }
      else if (enc.koAt !== null && this.enemy.lurking && !this.copias.length) {
        enc.done = true;
        this.hud.callout('SALA LIMPA', '#7dffb0');
        this.revivePlayers();
        if (((this.via && this.via.padlock === 'fight') || enc.miniboss) && this.mod.chests && this.mod.chests.length) {
          const s = this.mod.chests.slice().sort((a, b) => distXZ(a, p.pos) - distXZ(b, p.pos))[0];
          const c = this.spawnChest(s, (this.D.locks || {}).luck || 0.6);
          this.world.fx.burst(new THREE.Vector3(c.pos.x, 0.6, c.pos.z), { count: 24, color: 0x6c6a66, kind: 'smoke', speed: 1.6, life: 0.7, size: 0.5, grow: 1 });
        }
        this.unlockExits();
        this.afterRoom('fight');
      }
    }
    if (this.brain && enc && enc.boss && !enc.done) this.brain.update(this.lastDt);
    if (this.pressure && enc && enc.boss && !enc.done) this.pressure.update(this.lastDt);
    if (this.sino && enc && enc.boss && !enc.done) this.sino.update(this.lastDt);
    // o Devorado escondido nunca aparece enquanto espreita (rede de segurança contra habilidades que o revelam)
    if (this.enemy && this.enemy.lurking && this.enemy.visible) this.enemy.setVisible(false);
    if (this.minis) this.minis.update(this.lastDt);
    if (this.bilu) this.bilu.update(this.lastDt);
    if (this.biluLock && (!this.bilu || this.bilu.done)) { this.biluLock = false; this.unlockExits(null); }
    if (this.maze && this.phase === 'explore' && !this.transit) this.maze.update(this.lastDt);
    // a Torre: a saída é DEITAR numa cápsula (pve/sino.js)
    if (this.sino && this.sino.exitCap && this.phase !== 'exit') {
      this.sino.exitIdle(this.lastDt);
      if (this.sino.exitCaps.length > 1) this.updateCoopBeds();
      else if (this.sino.exitReached(this.players)) this.startCapsuleExit();
    }
    // a sala do chefe com gatilho (o bunker da escola): a luta começa quando alguém passa dele
    const B = this.pendingBoss;
    if (B && this.mod === B && !this.transit && this.players.some((q) => q.state !== 'ko' && q.pos.x > B.bossTrigger.x)) {
      this.pendingBoss = null;
      this.startBoss(B);
    }
    // atravessou a porta de saída
    if (this.exitDoor.unlocked && this.players.some((q) => q.state !== 'ko' && q.pos.x > this.D.exit.door.x + 0.4) && this.phase !== 'exit') this.startExit();
  }

  // a fase ACABOU (uma fase por tentativa): nem os níveis guardados nem o XP do chefe abrem mais cartas de melhoria — a
  // tentativa termina na porta de saída e as melhorias se perderiam (dono, 2026-11-20: "não precisaria escolher o poder
  // já que já acabou")
  endRunUps() {
    this.runOver = true;
    this.pendingUps = 0;
  }

  takeReward() {
    this.giveXp(this.D.xp.boss);
    this.endRunUps();
    // a recompensa do chefe em moedas (economy.js bossBounty + o bônus da dungeon); a dificuldade e a Ganância multiplicam
    const extra = this.D.chests && this.D.chests.coinsBoss ? Math.round(this.D.chests.coinsBoss * (1 + 0.25 * (this.run.depth - 1))) : 0;
    this.giveCoins(bossBounty(this.run.depth) + extra);
    this.rewardTaken = true;
    this.onReward && this.onReward(this); // o flow.js grava o nível do personagem (uma vez por dungeon)
    this.hud.callout('+1 NÍVEL DO PERSONAGEM', '#ffd84a');
    this.unlockExit();
  }

  // TODO §9: a câmera vai para trás do personagem, que anda pelo corredor; a tela escurece e a próxima carrega
  startExit() {
    const p = this.player;
    const w = this.world;
    this.phase = 'exit';
    this.phaseTime = 0;
    this.pveHud.hint(null);
    p.cancelAction && p.cancelAction();
    p.setState('intro');
    p.anim.play('walk', { restart: true });
    const cam = w.cameraRig;
    const from = cam.pos.clone();
    // as FASES DE ONDAS não têm o corredor de saída (z = 0, para +x): a câmera puxava para z/2 e o personagem para z = 0,
    // e nas Minas de Santo Berço (z ≈ −330, chão em outra altura) os dois iam parar dentro da rocha — a TELA PRETA depois de
    // "Fase vencida" (TODO). Ali ele anda para onde já olha, e a câmera vem atrás dele, na altura do chão
    this.exitAlong = !!this.D.waves;
    if (this.exitAlong) {
      const yaw = p.yaw;
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      cam.playShots([{
        dur: 4,
        fov: 50,
        pos: (k) => v1.set(p.pos.x - fx * 3.4, p.pos.y + 1.9 + 0.2 * k, p.pos.z - fz * 3.4).lerp(from, Math.max(0, 1 - k * 4)),
        look: () => new THREE.Vector3(p.pos.x + fx * 4, p.pos.y + 1.3, p.pos.z + fz * 4),
      }]);
      return;
    }
    p.yaw = Math.PI / 2;
    cam.playShots([{
      dur: 4,
      fov: 50,
      pos: (k) => v1.set(p.pos.x - 3.4, 1.9 + 0.2 * k, p.pos.z * 0.5).lerp(from, Math.max(0, 1 - k * 4)),
      look: () => new THREE.Vector3(p.pos.x + 4, 1.3, 0),
    }]);
  }

  // COOP (dono, 2026-11-19: "deve ter duas e só acaba a fase quando os dois deitarem"): cada um deita no seu leito e
  // espera o outro (pular sai do leito); quem está no caixão não precisa deitar — vai junto
  updateCoopBeds() {
    const caps = this.sino.exitCaps;
    this.players.forEach((q, i) => {
      const V = this.views[i];
      const b = q.bed;
      if (b) {
        q.vel.set(0, 0, 0);
        q.pos.set(b.spot.x, 0.5, b.spot.z);
        q.yaw = -Math.PI / 2;
        q.invuln = Math.max(q.invuln || 0, 0.3);
        if (V && V.inp.pressed && V.inp.pressed.jump) {
          b.user = null;
          q.bed = null;
          q.lying = false;
          q.pos.y = 0;
          // sai para o lado de fora do par de leitos e só deita de novo depois de se afastar
          const mid = caps.reduce((acc, c) => acc + c.spot.z, 0) / caps.length;
          q.pos.z += (b.spot.z <= mid ? -1 : 1) * 1.2;
          resolveBody(this.world.arena, q.pos, q.radius || 0.5);
          q.bedAway = true;
          q.setState('idle');
          q.anim.play('idle', { restart: true });
          V.prompt.hide();
        }
        return;
      }
      if (q.state === 'ko' || q.coffin || q.rescue) return;
      if (q.bedAway) {
        if (caps.every((c) => Math.hypot(q.pos.x - c.spot.x, q.pos.z - c.spot.z) > 1.8)) q.bedAway = false;
        else return;
      }
      const free = caps.filter((c) => !c.user && c.rise >= 1 && Math.hypot(q.pos.x - c.spot.x, q.pos.z - c.spot.z) <= 1.5);
      if (!free.length) return;
      const c = free.sort((a, b2) => Math.hypot(q.pos.x - a.spot.x, q.pos.z - a.spot.z) - Math.hypot(q.pos.x - b2.spot.x, q.pos.z - b2.spot.z))[0];
      c.user = q;
      q.bed = c;
      q.cancelAction && q.cancelAction();
      q.setState('intro');
      q.lying = true;
      q.anim.play('downed', { restart: true });
      this.audio.play('teleport', { volume: 0.6, pitch: 0.7 });
      const other = this.players.find((o) => o !== q);
      if (other && !other.bed && !other.coffin) this.popup(i, 'ESPERANDO O PARCEIRO DEITAR (PULE PARA SAIR)', '#7dffb0');
    });
    const need = this.players.filter((q) => !q.coffin);
    if (need.length && need.every((q) => q.bed)) this.startCapsuleExit();
  }

  // a saída da Torre: quem chega à cápsula entra, deita, o líquido verde sobe e a tela apaga
  startCapsuleExit() {
    const p = this.player;
    const caps = this.sino.exitCaps || [];
    const two = caps.length > 1;
    // os dois leitos: a câmera olha o meio deles
    const b = two ? { spot: { x: caps[0].spot.x, z: (caps[0].spot.z + caps[1].spot.z) / 2 }, bed: true } : this.sino.exitCap;
    this.phase = 'exit';
    this.phaseTime = 0;
    this.capsuleExit = { from: p.pos.clone(), to: { x: b.spot.x, z: b.spot.z }, bed: !!b.bed, two };
    this.pveHud.hint(null);
    for (const q of this.players) { q.cancelAction && q.cancelAction(); q.setState('intro'); }
    if (!two) p.anim.play('walk', { restart: true });
    this.audio.play('teleport', { volume: 0.8, pitch: 0.5 });
    const cam = this.world.cameraRig;
    const from = cam.pos.clone();
    const out = b.bed ? 1 : -Math.sign(b.spot.z);
    cam.playShots([{
      dur: 3.6,
      fov: 45,
      // o leito: a câmera de lado e um pouco de cima, vendo a tampa fechar
      pos: (k) => (b.bed ? v1.set(b.spot.x + 0.4, 2.6 - 0.4 * k, b.spot.z + Math.sign(b.spot.z || 1) * 3.6) : v1.set(b.spot.x + 1.6, 2.2 - 0.3 * k, b.spot.z + out * 4.2)).lerp(from, Math.max(0, 1 - k * 3)),
      look: () => new THREE.Vector3(b.spot.x, b.bed ? 0.5 : 1.0, b.bed ? b.spot.z : b.spot.z - out * 0.6),
    }]);
  }

  updateCapsuleExit(dt) {
    const X = this.capsuleExit;
    const t = this.phaseTime;
    const k = Math.min(1, t / 0.9);
    if (X.bed) { this.bedExit(X, t, k); return; }
    this.players.forEach((q, i) => {
      if (q.state === 'ko') return;
      q.pos.x = X.from.x + (X.to.x + i * 0.5 - X.from.x) * k;
      q.pos.z = X.from.z + (X.to.z - X.from.z) * k;
      // anda olhando para a cápsula; dentro, vira de costas para ela (olhando a sala)
      q.yaw = k < 1 ? Math.atan2(X.to.x - X.from.x, X.to.z - X.from.z) : Math.atan2(0, -Math.sign(X.to.z));
      // chegou: deita (o corpo vai para trás, dentro do líquido)
      if (k >= 1 && !q.lying) { q.lying = true; q.anim.play('downed', { restart: true }); }
    });
    this.sino.exitTick(Math.max(0, t - 0.9));
    if (t > 2.0 && !this.fading) { this.fading = true; this.pveHud.fade(true, 1.2); }
    if (t > 3.4 && !this.ended) { this.ended = true; for (const q of this.players) q.lying = false; this.finish('clear'); }
  }

  // o LEITO (a cápsula deitada da saída da Torre): quem pegou anda até ele e DEITA dentro; a tampa fecha e o líquido
  // enche. No coop, o outro fica de pé ao lado, com a mão no vidro
  bedExit(X, t, k) {
    const b = this.sino.exitCap;
    if (X.two) {
      // os dois já estão deitados: só a tampa fecha e o líquido enche
      for (const q of this.players) if (q.bed) { q.vel.set(0, 0, 0); q.pos.set(q.bed.spot.x, 0.5, q.bed.spot.z); q.yaw = -Math.PI / 2; }
    } else this.players.forEach((q, i) => {
      if (q.state === 'ko') return;
      q.vel.set(0, 0, 0);
      if (i === 0) {
        q.pos.x = X.from.x + (X.to.x - X.from.x) * k;
        q.pos.z = X.from.z + (X.to.z - X.from.z) * k;
        q.pos.y = k >= 1 ? 0.5 : 0;
        q.yaw = k < 1 ? Math.atan2(X.to.x - X.from.x, X.to.z - X.from.z) : -Math.PI / 2; // deitado ao comprido do leito
        if (k >= 1 && !q.lying) { q.lying = true; q.anim.play('downed', { restart: true }); }
      } else {
        q.pos.set(b.spot.x, 0, b.spot.z + (b.spot.z < 0 ? 1.0 : -1.0));
        q.yaw = Math.atan2(b.spot.x - q.pos.x, b.spot.z - q.pos.z);
      }
    });
    this.sino.exitTick(Math.max(0, t - 0.9));
    if (t > 2.2 && !this.fading) { this.fading = true; this.pveHud.fade(true, 1.2); }
    if (t > 3.6 && !this.ended) { this.ended = true; for (const q of this.players) { q.lying = false; q.pos.y = 0; if (q.bed) { q.bed.user = null; q.bed = null; } } this.finish('clear'); }
  }

  updateExit(dt) {
    if (this.capsuleExit) { this.updateCapsuleExit(dt); return; }
    const p = this.player;
    const p2 = this.player2;
    if (this.exitAlong) {
      // fase de ondas: anda devagar para a frente, sem sair do chão do mapa (o mesmo resolveBody da luta)
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      for (const [q, side] of [[p, 0], [p2, 1]]) {
        if (!q) continue;
        q.setState('intro');
        q.yaw = p.yaw;
        if (side) { q.pos.x = p.pos.x - fx * 1.2 + fz * 0.8; q.pos.z = p.pos.z - fz * 1.2 - fx * 0.8; } else { q.pos.x += fx * 1.4 * dt; q.pos.z += fz * 1.4 * dt; }
        resolveBody(this.world.arena, q.pos, q.radius || 0.5);
        if (q.anim.currentName !== q.anim.resolve('walk')) q.anim.play('walk');
      }
    } else {
    if (p2) { p2.setState('intro'); p2.pos.x = p.pos.x - 1.2; p2.pos.z = p.pos.z + 0.6; p2.yaw = Math.PI / 2; if (p2.anim.currentName !== p2.anim.resolve('walk')) p2.anim.play('walk'); }
    p.pos.x += 2.1 * dt;
    p.pos.z += (0 - p.pos.z) * Math.min(1, dt * 2);
    p.yaw = Math.PI / 2;
    if (p.anim.currentName !== p.anim.resolve('walk')) p.anim.play('walk');
    }
    if (this.phaseTime > 2.2 && !this.fading) { this.fading = true; this.pveHud.fade(true, 1.2); }
    if (this.phaseTime > 3.6 && !this.ended) { this.ended = true; this.finish('clear'); }
  }

  // o fim vai para o próximo quadro: o main.js desmonta a dungeon, e isso não pode acontecer no meio do update dela
  finish(result) {
    if (this.phase === 'over') return;
    this.phase = 'over';
    this.fever && this.fever.stop();
    // onde a tentativa parou (a tela do fim mostra a rota até o chefe) e o nível alcançado
    Object.assign(this.stats, { room: this.step, rooms: this.routeLen, boss: !!(this.mod && this.mod.kind === 'boss') || !!(this.waves && this.waves.n >= this.waves.total), waves: !!this.waves, villageLost: !!this.villageLost, treeLost: !!this.treeLost, farmLost: !!this.farmLost, simbolo: this.simboloName || null, tree: !!this.tree, treeWave: this.tree && this.waves ? this.waves.n : 0, level: this.run.level || 1 });
    // online: no próximo quadro da simulação (igual nos dois computadores); local: fora do quadro atual
    if (this.net) { this.endQueued = { result, stats: this.stats, run: this.run }; return; }
    setTimeout(() => { if (!this.disposed) this.onEnd && this.onEnd({ result, stats: this.stats, run: this.run }); }, 0);
  }

  flushEnd() {
    const e = this.endQueued;
    this.endQueued = null;
    if (e && !this.disposed && this.onEnd) this.onEnd(e);
  }

  // a tentativa abandonada pelo menu de pausa
  quit() {
    this.finish('quit');
  }

  // TELA DIVIDIDA no coop local: P1 em cima, P2 embaixo (pedido do dono), cada um com a câmera dele. A cena do chefe e a saída
  // voltam para a tela cheia (a câmera da cena é uma só).
  render() {
    const w = this.world;
    const r = w.renderer;
    this.casas?.show(w.camera.position);
    const size = r.getSize(v2);
    this.caverna?.lodoTela?.draw(); // aqui, e não no passo do jogo: ela também anda durante as cenas
    if (this.net) this.placeMate();
    // (o especial também toma a tela do 2º jogador no online, como na tela dividida: ele via as faixas da cena com a câmera de sempre)
    if (this.net && this.local === 1 && !(w.cinematic || w.cameraRig.shots || this.talkShot || this.talkWide || this.bossIntro || this.phase === 'exit' || this.phase === 'over')) {
      const cam = this.views[1].rig.camera;
      this.updateMazeDark(size, [this.views[1]], true);
      const asp = size.x / Math.max(1, size.y);
      if (Math.abs(cam.aspect - asp) > 1e-3) { cam.aspect = asp; cam.updateProjectionMatrix(); }
      this.casas?.show(cam.position);
      this.sightOf(this.views[1], cam, size.x, size.y, () => r.render(w.scene, cam));
      return;
    }
    // TELA DIVIDIDA: um ESPECIAL (cinematic do mundo ou planos na câmera principal) toma a tela toda — tira a divisão e
    // mostra a cena (pedido do dono, 2026-11-14); as cenas de entrada, a saída e o fim também
    const cine = !!(w.cinematic || w.cameraRig.shots);
    // um no CAIXÃO (dono, 2026-11-19: "a tela volta a ser de um player só"): a tela inteira é de quem ficou vivo
    const solo = this.coop && !this.net && this.views ? this.views.find((V) => !V.p.coffin && this.players.some((q) => q.coffin)) : null;
    // o CORREDOR das lamparinas (parte 2 do Samhain) VOLTOU à tela dividida (dono, 2026-11-21: "a parte 2 precisa voltar
    // pra tela dividida, se nao os player se perdem no coop"): a tela só (v5.36.0) seguia um jogador e o outro sumia;
    // cada metade segue o seu, com a câmera atrás olhando o caminho (chaseTarget)
    // as CARTAS de melhoria (e a recompensa) por cima da tela inteira: na tela dividida o menu ficava cortado
    const menu = !!this.choosing;
    const full = !this.coop || this.net || this.talkShot || this.talkWide || this.bossIntro || cine || menu || this.phase === 'exit' || this.phase === 'over' || !!solo;
    if (this.coop && !this.net && this.pveHud && this.pveHud.split === full) this.pveHud.setSplit(!full);
    if (this.coop && !this.net) this.hud.root.classList.toggle('pve-solo', full);
    this.updateMazeDark(size, full ? [solo && solo.i === 1 && !(this.bossIntro || cine) ? this.views[1] : this.views[0]] : this.views, full);
    // a visão aberta das metades (zoom < 1) volta ao normal na tela inteira
    if (full && this.views) for (const V of this.views) if (V.rig.camera.zoom !== 1) { V.rig.camera.zoom = 1; V.rig.camera.updateProjectionMatrix(); }
    if (solo && solo.i === 1 && !(this.bossIntro || cine || this.phase === 'exit' || this.phase === 'over')) {
      const cam = solo.rig.camera;
      const asp = size.x / Math.max(1, size.y);
      if (Math.abs(cam.aspect - asp) > 1e-3) { cam.aspect = asp; cam.updateProjectionMatrix(); }
      this.casas?.show(cam.position);
      this.sightOf(solo, cam, size.x, size.y, () => r.render(w.scene, cam));
      return;
    }
    if (full) {
      const asp = size.x / Math.max(1, size.y);
      if (Math.abs(w.camera.aspect - asp) > 1e-3) { w.camera.aspect = asp; w.camera.updateProjectionMatrix(); }
      // a tela inteira só é de alguém fora das cenas e dos menus
      // a CONVERSA (startScene) continua sendo vista por quem leva o Símbolo; na tela dividida o plano é dos dois: visão
      // normal, sem mexer no branco, que está inteiro quando a divisão volta
      const talk = !!this.dialogue && !!this.scene, both = this.coop && !this.net && !solo;
      if (talk && both) { w.render(); return; }
      const mine = cine || ((this.talkShot || this.talkWide) && !talk) || this.bossIntro || both ? null : solo || (this.net && this.local === 1 ? this.views[1] : this.views?.[0]);
      this.sightOf(mine, w.camera, size.x, size.y, () => w.render());
      return;
    }
    // LADO A LADO (pedido do dono, 2026-11-20: "a tela dividida deve ser lateral agora e nao cima e em baixo, um player
    // na direita e uma na esquerda"): o P1 na metade da esquerda, o P2 na da direita. A metade fica em pé (mais alta que
    // larga): a câmera abre um pouco (zoom 0,84) para não perder o que está dos lados
    const half = Math.floor(size.x / 2);
    r.setScissorTest(true);
    this.views.forEach((V, i) => {
      const cam = V.rig.camera;
      const wd = i === 0 ? half : size.x - half;
      cam.aspect = wd / Math.max(1, size.y);
      cam.zoom = 0.84;
      cam.updateProjectionMatrix();
      const x = i === 0 ? 0 : half;
      r.setViewport(x, 0, wd, size.y);
      r.setScissor(x, 0, wd, size.y);
      this.casas?.show(cam.position);
      if (this.carrierView() === V || !this.sight?.k) this.sightOf(V, cam, wd, size.y, () => r.render(w.scene, cam));
      else r.render(w.scene, cam);
    });
    r.setScissorTest(false);
    r.setViewport(0, 0, size.x, size.y);
  }

  // a vista de quem leva o Símbolo (pve/carrierSight.js), do Labirinto ao fim da Caverna
  carrierView() {
    const A = this.caverna || this.labirinto, i = { p1: 0, p2: 1 }[this.run?.simbolo];
    if (!A || i === undefined || this.caverna?.departing || ['dead', 'exit', 'over', 'bossDown'].includes(this.phase)) return null;
    return this.views?.[i] || this.views?.[0] || null;
  }
  sightOf(V, cam, wd, hg, draw) {
    const C = this.carrierView(), on = !!C && C === V && !(this.dialogue && !this.scene) && !C.p.coffin; // some nas cutscenes, fica nas falas (dono, 2026-12-24)
    // a tela inteira é dele: sem as bordas escuras do HUD (na tela dividida elas são dos dois)
    const all = on && (!this.coop || !!this.net);
    if (all !== !!this.sightAll) { this.sightAll = all; document.body.classList.toggle('pve-blind', all); }
    if (!on && !this.sight?.k) { draw(); return; }
    this.sight ||= new CarrierSight(this.world);
    this.sight.around(on, cam, wd, hg, () => this.sightBodies(C), draw);
  }
  sightBodies(C) {
    const A = this.caverna, F = A?.fight, rig = (o) => o?.rig?.root || o?.model?.root || null, all = (l) => l.filter(Boolean);
    return {
      mob: all([...(this.copias || []).filter((z) => z.alive).map(rig), rig(F?.guide), ...(F?.ghosts || []).map(rig)]),
      chest: this.pickups.filter((k) => k instanceof Chest && !k.opened).map((k) => k.group),
      item: all([...this.pickups.filter((k) => !(k instanceof Chest)).map((k) => k.group), F?.phase === 'detonador' ? F.box : null]),
      friend: all([...this.players.filter((q) => q !== C?.p).map(rig), rig(this.thiago), rig(A?.kenan), ...(A?.folk || []).map(rig)]),
    };
  }

  // o ESCURO do labirinto (pve/mazeDark.js): um círculo de luz em volta de cada jogador, só nos Becos
  // Ilha de Tipora: a tinta escorre na tela a cada onda; na luta com o Amigo Imaginário, as bordas escurecem (inkScreen.js)
  updateInk() {
    const W = this.waves;
    const tipora = this.D && this.D.id === 'tipora' && W && !W.tree && !this.village && this.phase !== 'exit';
    if (!tipora) { if (this.inkScreen) this.inkScreen.hide(); return; }
    if (!this.inkScreen) this.inkScreen = new InkScreen(this.hud.root);
    // dono, 2026-11-22: a tinta começa um pouco depois (nada na 1ª onda, `INK_FROM`) e, na ÚLTIMA onda (a do Amigo), os
    // filetes somem e fica só o fade leve escuro nas bordas
    const INK_FROM = 1;
    const last = W.total && W.n >= W.total;
    const span = Math.max(1, (W.total || 1) - 1 - INK_FROM);
    const level = last ? 1 : Math.max(0, Math.min(1, (W.n - INK_FROM) / span));
    this.inkScreen.set(level, last, last);
    this.inkScreen.update(this.lastDt || 1 / 60);
  }

  // o SUSPENSE (pve/dread.js): a sanidade baixa afunila e desbota a visão; o alçapão do arsenal ou a lamparina de uma
  // casa quase caindo deixa a borda vermelha, com o coração acelerando
  updateDread() {
    const off = ['dead', 'exit', 'over', 'bossDown'].includes(this.phase) || this.choosing;
    if (off) { if (this.dread) this.dread.hide(); if (this.tvStatic) this.tvStatic.update(1, 0); return; }
    if (!this.dread) this.dread = new DreadScreen(this.hud.root, this.world.renderer.domElement, this.audio);
    const mine = this.net ? [this.local === 1 ? this.player2 : this.player] : [this.player, this.player2];
    let sanity = null;
    for (const p of mine) if (p && p.maxEnergy > 0 && p.state !== 'ko' && !p.coffin) sanity = Math.min(sanity ?? 1, p.energy / p.maxEnergy);
    let danger = null;
    if (this.tree && this.tree.door && this.tree.door.maxHp) danger = this.tree.door.hp / this.tree.door.maxHp;
    else if (this.farm && this.farm.cow.alive) danger = this.farm.cow.hp / this.farm.cow.maxHp;
    else if (this.village && this.encounter && !this.encounter.done) {
      for (const h of this.village.houses) if (h.alive && h.maxHp) danger = Math.min(danger ?? 1, h.hp / h.maxHp);
    }
    // MANSÃO (item 4): o Espreitador escondido no armário — o coração já bate baixo; com os olhos acesos na fresta por
    // onde ele vai sair, acelera até o bote (lurk 0..1 vira a "pressa" da borda)
    const B = this.brain;
    if (B && B.state === 'hidden' && this.encounter && !this.encounter.done) {
      const W = ESPREITADOR_CFG.fresta.warn * (this.diff?.warnMult ?? 1);
      const lurk = B.warnTo ? 0.6 + 0.4 * (1 - Math.max(0, B.warnLeft) / W) : 0.3;
      danger = Math.min(danger ?? 1, DREAD.rush.below * (1 - lurk));
    }
    this.dread.update(this.lastDt || 1 / 60, sanity, danger);
    // TORRE TV (item 3): a ESTÁTICA cresce com A Presença chegando (o sino) e com o Rastropoda invisível perto — é pista
    let stat = 0;
    if (this.sino && this.encounter && !this.encounter.done) stat = this.sino.wave ? 0.9 : Math.max(0, (4 - this.sino.next) / 4) * 0.6;
    const R = this.minis && this.minis.boss && this.minis.boss.isRastropoda ? this.minis.boss : null;
    if (R && R.alive && R.reveal <= 0) {
      let d = Infinity;
      for (const p of mine) if (p && p.state !== 'ko') d = Math.min(d, distXZ(p.pos, R.pos));
      if (d < 8) stat = Math.max(stat, (1 - d / 8) * 0.8);
    }
    if (stat > 0 && !this.tvStatic) this.tvStatic = new TvStatic(this.hud.root, this.audio);
    if (this.tvStatic) this.tvStatic.update(this.lastDt || 1 / 60, stat);
  }

  updateMazeDark(size, views, full) {
    // o QUARTO DO BILU (item 2 do suspense; PROPOSTA): escuro quase total, um círculo pequeno de luz e só os olhos
    // verdes dele brilhando quando está perto
    const bl = this.bilu && !this.bilu.done ? this.bilu : null;
    // (dono, 2026-12-07: "a iluminação da fase do Bilu precisa ser ajustada") o quarto ficava PRETO: o círculo de luz era
    // 55% do normal e, dentro dele, a sala da Torre quase não tem luz — nem a Mia nem o chão apareciam. Agora a luz que
    // acompanha o jogador acende mais forte aqui e o círculo é maior; o resto do quarto continua no escuro
    const lit = !!bl;
    if (this.lamp && lit !== !!this.biluLit) {
      this.biluLit = lit;
      this.lamp.intensity = LAMP.intensity * (lit ? 2.4 : 1);
      this.lamp.distance = LAMP.distance * (lit ? 1.4 : 1);
    }
    if ((!this.maze && !bl) || !this.pveHud || this.phase === 'exit' || !views || !views[0]) { if (this.mazeDark) this.mazeDark.hide(); return; }
    const b = bl && bl.bilu && bl.bilu.alive ? bl.bilu : null;
    const eyesFor = (p) => {
      if (!b) return null;
      const dd = distXZ(b.pos, p.pos);
      return dd < 8 ? { pos: new THREE.Vector3(b.pos.x, (b.pos.y || 0) + 2.45, b.pos.z), k: 1 - dd / 8 } : null;
    };
    if (!this.mazeDark) this.mazeDark = new MazeDark(this.hud.root); // no começo do #hud: embaixo das barras e do HUD do modo
    const half = Math.floor(size.x / 2);
    const threatOf = (p) => {
      let d = Infinity;
      for (const n of this.world.npcs) if (n.alive && !n.isCloset && !this.players.includes(n.owner)) d = Math.min(d, distXZ(n.pos, p.pos));
      return d < 7 ? 1 - d / 7 : 0;
    };
    this.mazeDark.update(this.lastDt || 1 / 60, views.map((V, i) => ({
      cam: full ? (views.length === 1 && V.i === 1 && !this.world.cinematic ? V.rig.camera : this.world.camera) : V.rig.camera,
      p: V.p, x: full ? 0 : i === 0 ? 0 : half, w: full ? size.x : i === 0 ? half : size.x - half, h: size.y, threat: threatOf(V.p),
      scale: bl ? 0.9 : 1, soft: !!bl, eyes: eyesFor(V.p),
    })));
  }

  // online: o nome do outro jogador flutuando em cima dele, na câmera desta tela (só desenho: não mexe na simulação)
  placeMate() {
    if (!this.pveHud) return;
    const mate = this.local === 1 ? this.player : this.player2;
    const names = this.hud.names || [];
    const name = names[this.local === 1 ? 0 : 1];
    const fullCam = this.bossIntro || this.phase === 'exit' || this.phase === 'over';
    const cam = this.local === 1 && !fullCam ? this.views[1].rig.camera : this.world.camera;
    if (!mate || !name || !mate.visible || this.phase === 'loading') { this.pveHud.setMate(null); return; }
    const s = MATE_V.set(mate.pos.x, mate.pos.y + 2.15, mate.pos.z).project(cam);
    if (s.z > 1 || s.z < -1 || Math.abs(s.x) > 1.1 || Math.abs(s.y) > 1.1) { this.pveHud.setMate(null); return; }
    const k = mate.state === 'ko' ? ' (caído)' : '';
    const el = this.world.renderer.domElement;
    this.pveHud.setMate(name + k, (s.x + 1) / 2 * el.clientWidth, (1 - s.y) / 2 * el.clientHeight, this.local === 1 ? '#ffb24a' : '#7ec8ff');
  }

  // MÚSICA POR CAMADAS (audio/music.js): a tensão da sala escolhe as camadas; falas, especiais e a apresentação do
  // chefe abaixam a música
  updateMusic() {
    const a = this.audio;
    if (!a) return;
    if (!a.music) a.music = new Music(a);
    const E = this.encounter && !this.encounter.done ? this.encounter : null;
    let level = 'explore';
    if (['dead', 'exit', 'bossDown'].includes(this.phase)) level = 'quiet';
    else if (this.floresta?.musica()) level = this.floresta.musica();
    else if (this.vila?.hotel?.fight?.boss) level = 'boss'; // o Carente
    else if (this.hush || this.vila?.hotel?.night) level = 'hush'; // o silêncio antes do Quibungo; a noite no Hotel
    else if (this.bossIntro || (E && E.boss)) level = 'boss';
    else if (E || this.bilu) level = 'fight';
    else if (this.mod && this.mod.kind === 'stash') level = 'rest'; // o alívio: o almoxarifado não tem luta
    const duck = !!(this.bossIntro || (this.world && this.world.cameraRig.shots) || (this.hud && this.hud.subtitleState));
    if (!a.music.on) a.music.want(level);
    a.music.update(level, duck);
  }

  // O ALÍVIO (TODO "Suspense e sensações por fase", item 7, PROPOSTA): no almoxarifado, a sala sem luta, a lamparina que
  // anda com o jogador fica QUENTE e mais forte, para ele respirar entre as salas; volta ao normal ao trocar de sala.
  // (Muda a lamparina que já existe: acender uma luz nova no meio do jogo recompilaria os materiais.)
  setRestLight(M) {
    const lamp = this.lamp;
    if (!lamp) return;
    const rest = !!(M && M.kind === 'stash');
    if (rest === !!this.restLit) return;
    this.restLit = rest;
    lamp.color.set(rest ? 0xffa850 : 0xffd8a8);
    lamp.intensity = rest ? LAMP.intensity * 2.2 : LAMP.intensity;
    lamp.distance = rest ? LAMP.distance * 1.25 : LAMP.distance;
  }

  dispose() {
    this.eco?.dispose();
    document.body.classList.remove('pve-talking', 'pve-blind');
    this.audio.stopVoice();
    if (this.dialogue) { this.dialogue.close(); this.dialogue = null; }
    clearTimeout(this.barkTimer);
    this.barkEl?.remove();
    this.disposed = true;
    this.setRestLight(null);
    this.audio && this.audio.music && this.audio.music.stop();
    this.input.teamMode = false;
    this.input.freeLook = false;
    if (this.player) this.player.aimYaw = null;
    soltarMouse();
    this.bossIntro && this.bossIntro.dispose();
    this.fever && this.fever.dispose();
    this.rescue && this.rescue.dispose();
    if (this.roomCables) { disposeCables(this.roomCables); this.roomCables = null; }
    if (this.sigAmb) { this.sigAmb.remove(); this.sigAmb = null; }
    this.ambience && this.ambience.dispose();
    if (this.inferno) { this.inferno.dispose(); this.inferno = null; }
    if (this.hush) { this.hush.dispose(); this.hush = null; }
    if (this.dread) { this.dread.dispose(); this.dread = null; }
    if (this.tvStatic) { this.tvStatic.dispose(); this.tvStatic = null; }
    this.brain && this.brain.dispose();
    this.pressure && this.pressure.dispose();
    this.sino && this.sino.disposeAll();
    this.minis && this.minis.dispose();
    this.bilu && this.bilu.dispose();
    if (this.runner) { this.runner.dispose(); this.runner = null; }
    if (this.items) { this.items.dispose(); this.items = null; }
    if (this.village) { this.village.dispose(); this.village = null; }
    if (this.vila) { this.vila.dispose(); this.vila = null; }
    if (this.minas) { this.minas.dispose(); this.minas = null; }
    if (this.bunker) { this.bunker.dispose(); this.bunker = null; }
    if (this.labirinto) { this.labirinto.dispose(); this.labirinto = null; }
    if (this.floresta) { this.floresta.dispose(); this.floresta = null; }
    if (this.caverna) { this.caverna.dispose(); this.caverna = null; }
    if (this.thiago) { this.thiago.dispose(); this.thiago = null; }
    if (this.farm) { this.farm.dispose(); this.farm = null; }
    if (this.tasks) { this.tasks.dispose(); this.tasks = null; }
    if (this.tree) { this.tree.dispose(); this.tree = null; }
    this.maze && this.maze.dispose();
    if (this.mazeDark) { this.mazeDark.dispose(); this.mazeDark = null; }
    if (this.inkScreen) { this.inkScreen.dispose(); this.inkScreen = null; }
    for (const k of this.pickups) k.dispose();
    for (const c of this.closets) c.dispose();
    for (const id in this.cracks) this.cracks[id].dispose();
    for (const V of this.views || []) {
      if (V.lockMark) { this.world.scene.remove(V.lockMark); V.lockMark.geometry.dispose(); V.lockMark.material.dispose(); }
      V.prompt.hide();
      for (const m of [V.arrowChest, ...V.arrowDoors]) { this.world.scene.remove(m); m.userData.body.geometry.dispose(); m.userData.body.material.dispose(); m.userData.edge.material.dispose(); }
    }
    this.input.coopLook = false;
    if (this.coop) { this.input.players[1].cpu = null; this.input.players.length = 2; }
    for (const d of this.doors) d.dispose();
    for (const d of this.drawers) d.dispose();
    for (const x of this.bossBoxes || []) x.dispose();
    this.world.groundAt = null;
    if (this.pillars) { this.pillars.dispose(); this.pillars = null; }
    if (this.stairBlock) this.world.scene.remove(this.stairBlock);
    if (this.stairBox) { this.world.arena.boxes.push(this.stairBox); this.stairBox = null; }
    for (const g of this.gates) if (g.mesh) { this.world.scene.remove(g.mesh); g.mesh.geometry.dispose(); g.mesh.material.dispose(); }
    this.world.dispose();
    this.pveHud && this.pveHud.dispose();
    this.hud.root.classList.remove('pve', 'pve-noboss', 'pve-coop', 'pve-online');
    this.hud.reset();
    this.hud.show(false);
  }
}

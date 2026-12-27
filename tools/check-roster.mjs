// Checagem rápida das regras do elenco (roda no Node, sem navegador):
//   npm run check
import { readFileSync, readdirSync } from 'node:fs';
import { ROSTER } from '../src/characters/index.js';
import { GRAB_SCENES, FINISHERS } from '../src/combat/grabScenes.js';
import { getForm, FORMS } from '../src/characters/forms/index.js';
import { weaknessMult } from '../src/combat/forms.js';
import { COMBAT } from '../src/config/combat.js';
import { computeDrain, validatePassives, PASSIVES } from '../src/combat/passives.js';
import { CLIPS } from '../src/anim/clips.js';
import * as THREE from 'three';
import { GAMEPAD_LAYOUT } from '../src/config/controls.js';
import { RIDDLES } from '../src/config/riddles.js';
import { BEATS, ELEMENTS, elementMultiplier } from '../src/config/elements.js';
import * as ARENA_CFGS from '../src/arena/configs.js';
import { INTRO_DIALOGUES, VICTORY_LINES, introLines, victoryLine } from '../src/config/dialogues.js';

let fails = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? '✔' : '✘'} ${msg}`);
  if (!cond) fails++;
};
const get = (id) => ROSTER.find((c) => c.id === id);
const pas = (id, t) => (get(id).passives || []).some((p) => p.type === t);
const abil = (id, t) => (get(id).abilities || []).some((a) => a.type === t);
const allStrikes = (c) => [...c.melee.strikes, ...['forward', 'back', 'side', 'air', 'up', 'down'].map((k) => c.melee[k]).filter(Boolean)];

// ---------------- base preservada ----------------
// as FORMAS SELECIONÁVEIS (Juan Portador, Deus da Morte, Anfitrião — characters/selectableForms.js) já são a forma
// final de alguém: as regras do elenco base (falas em tabela, vida igual, especial 250, transformação, △ + L2) valem
// para o BASE; elas falam pelas falas do personagem base
// as SKINS da Vigília (o personagem base com a roupa da fantasia; selectableForms.js) também falam pelas falas do base
const BASE_ROSTER = ROSTER.filter((c) => !c.selectableForm && !c.skinOf);
const SEL_FORMS = ROSTER.filter((c) => c.selectableForm || c.skinOf);
const ids = BASE_ROSTER.map((c) => c.id);
ok(['kaiser', 'arthur', 'joui', 'aghata', 'dante', 'erin', 'gal_sal', 'kian', 'aguiar', 'labirinto', 'xande', 'lirio'].every((i) => ids.includes(i)), `elenco com os 12 personagens (${ids.join(', ')})`);
let validIntroPairs = 0;
let validVictoryPairs = 0;
let validIntroScenes = true;
let validVictoryLines = true;
for (const winner of ids) {
  if (Object.keys(INTRO_DIALOGUES[winner] || {}).length !== ids.length - 1) validIntroScenes = false;
  if (Object.keys(VICTORY_LINES[winner] || {}).length !== ids.length - 1) validVictoryLines = false;
  for (const opponent of ids) {
    if (winner === opponent) continue;
    const scenes = INTRO_DIALOGUES[winner]?.[opponent];
    if (Array.isArray(scenes) && scenes.length === 2
      && scenes[0].starter === scenes[1].response
      && scenes[1].starter === scenes[0].response
      && scenes[0].starter !== scenes[1].starter
      && scenes.every((scene) => typeof scene.line === 'string' && scene.line.trim()
        && typeof scene.responseLine === 'string' && scene.responseLine.trim()
        && !/\b(ganh\w*|perd\w*|venc\w*|vit[oó]ria|derrota)\b/i.test(`${scene.line} ${scene.responseLine}`))) {
      validIntroPairs++;
    } else validIntroScenes = false;
    const lines = VICTORY_LINES[winner]?.[opponent];
    if (Array.isArray(lines) && lines.length === 2 && lines.every((line) => typeof line === 'string' && line.trim())) {
      validVictoryPairs++;
    } else validVictoryLines = false;
  }
}
const sampleIntro = introLines('kaiser', 'erin');
const sampleVictory = victoryLine('kaiser', 'erin');
let randomSelectionValid = false;
let hostRandomSelectionValid = false;
const originalRandom = Math.random;
try {
  Math.random = () => 0;
  const firstIntro = introLines('kaiser', 'erin');
  const firstVictory = victoryLine('kaiser', 'erin');
  const firstHostVictory = victoryLine('anfitriao', 'verissimo');
  Math.random = () => 0.999999;
  const secondIntro = introLines('kaiser', 'erin');
  const secondVictory = victoryLine('kaiser', 'erin');
  const secondHostVictory = victoryLine('anfitriao', 'verissimo');
  randomSelectionValid = firstIntro[0][0] !== secondIntro[0][0]
    && firstVictory !== secondVictory
    && VICTORY_LINES.kaiser.erin.includes(firstVictory)
    && VICTORY_LINES.kaiser.erin.includes(secondVictory);
  hostRandomSelectionValid = firstHostVictory !== secondHostVictory
    && VICTORY_LINES.anfitriao.default.includes(firstHostVictory)
    && VICTORY_LINES.anfitriao.default.includes(secondHostVictory);
} finally {
  Math.random = originalRandom;
}
const PAIRS = ids.length * (ids.length - 1);
ok(validIntroScenes && validIntroPairs === PAIRS && sampleIntro.length === 2 && randomSelectionValid, `introduções: ${PAIRS} confrontos, duas cenas alternadas e aleatórias, sem falas de resultado`);
ok(validVictoryLines && validVictoryPairs === PAIRS && VICTORY_LINES.kaiser.erin.includes(sampleVictory) && randomSelectionValid, `vitórias: ${PAIRS} confrontos com duas falas selecionáveis aleatoriamente`);
ok(SEL_FORMS.length === 20 && SEL_FORMS.every((f) => ['kaiser', 'raziel', 'o_diabo'].every((o) => {
  const intro = introLines(f.id, o);
  const back = introLines(o, f.id);
  return intro.length === 2 && back.length === 2 && typeof victoryLine(f.id, o) === 'string' && typeof victoryLine(o, f.id) === 'string';
})), `formas selecionáveis (${SEL_FORMS.map((f) => f.id).join(', ')}) com introdução e vitória pelas falas do personagem base`);
ok(get('juan_odio')?.origin === 'Mascarados' && get('juan_odio').awakening.form === 'diabo' && get('juan').name === 'HENRI' && get('juan').awakening.form === 'juan_odio'
  && ['o_diabo', 'deus_morte', 'magistrada', 'anfitriao', 'ferreiro'].every((id) => get(id)?.origin === 'Relíquias') && ['estrangeiro', 'amigo', 'carnical'].every((id) => get(id).origin === 'Outro Lado')
  && get('arnaldo').origin === 'Ordo Realitas' && !(get('arnaldo').teams || []).length && get('celestine').origin === 'Ordo Calamitas' && !(get('celestine').teams || []).includes('Portadores'),
'equipes (2026-11-20): HENRI nos Mascarados → JUAN (Portador) → Portador do Trono; PORTADORES (Juan, Arnaldo) ≠ RELÍQUIAS (Diabo, Deus da Morte, Magistrada, Anfitrião, Ferreiro); OUTRO LADO (Estrangeiro, Amigo, Carniçal); CELESTINE na Ordo Calamitas');
ok(VICTORY_LINES.anfitriao.default.length >= 16 && new Set(VICTORY_LINES.anfitriao.default).size === VICTORY_LINES.anfitriao.default.length && hostRandomSelectionValid, 'Anfitrião: falas caóticas próprias, variadas e selecionadas aleatoriamente');
ok(ROSTER.map((c) => c.name).join() === 'ARTHUR CERVERO (OSNF),ARTHUR CERVERO,JOUI JOUKI (OSNF),JOUI JOUKI,CESAR COHEN (OSNF),KAISER,DANTE,ERIN PARKER,AGHATA,BALU,CARINA LEONE,RUBENS NALUTI,BEATRICE PORTINARI,FERNANDO CARVALHO,TRISTAN MONTEIRO,IVETE BEICUR,SENHOR VERÍSSIMO,CRISTOPHER,THIAGO · INICIAÇÃO,THIAGO FRITZ (OSNF),LIZ · INICIAÇÃO,ELIZABETH WEBBER (OSNF),LIZ · DESCONJURAÇÃO,KENAN THOMAS,KENAN — O PRISIONEIRO,MARIANA LARONA,MIGUEL CARIAD,ARNALDO FRITZ,CALISTO BESATT,CALISTO, O OBCECADO,AARON,CLARISSA LEÃO,CLARISSA · CALAMIDADE,ALEXIA GRIFO,SAMANTHA HALE,XANDE,GUIZO,LÍRIO,DARA,CHICO,MORATO,KIAN,GAL SAL,NUBI,DAMIR LUKIC,BORIS LUKIC,ARTEMIS,DALMO,COLOSSO,AGUIAR,MUTILADOR NOTURNO,JAE,X,KEMI,A FANTASMA,LABIRINTO,???,HENRI,JUAN,CRISTINO,MOSTO,GIOVANNI OPSPOR,CLEO BRISA,TARRAFA,NANDO SALLES,JASER,O DESASSOMBRADO,MIA,ELOY FURTADO,CINDY LOPES,CAIO TELES,FRANCO,ALÊ,CAÍTO ROCHA,RAZIEL,SABARA,ALVIRA,VELISAR,ZÉFERO,DAMIR LUKIC,ESCARLATA,BRAN,BRAN — O INQUEBRÁVEL,MAEL,MAEL — O HERÓI DA VIGÍLIA,GWAYNE,GWAYNE — O MORTO QUE CAMINHA,ZURI,ZURI — GUERREIRA DA VIGÍLIA,EILEEN,EILEEN — A SOBREVIVENTE,MAEDB,MAEDB — A ASSOMBRAÇÃO,FERGUS,FERGUS — A ASSOMBRAÇÃO,MARBAN,MARBAN — TUATHA DÉ DANANN,AED,AED — A ASSOMBRAÇÃO,CASCADIA,CORNELIUS,KARISE,MARCELLUS,CELESTINE,AMALIA,FAUSTUS,MARIUS,REMUS,VERITUS,SACRIFÍCIO DO RANCOR,NERO,GAIUS,FERREIRO,O DIABO,PORTADOR DO TRONO,O DEUS DA MORTE,A MAGISTRADA,AMPHITRUO,MINERADOR,PORTEIRO,O DOUTOR,O ESTRANGEIRO,AMIGO IMAGINÁRIO,CARNIÇAL,A DEGOLIFICADA,O ESPREITADOR,QUIBUNGO,SUCC,O CARENTE', 'elenco agrupado por equipe: Ordo Realitas, Os Cinco, Escriptas, Mascarados, Transtornados, Culto do Medo, PSIKOLERA, Vampiros, Couraças, A Vigília, Ordo Calamitas, Relíquias, Santo Berço, Outro Lado');
// SACRIFÍCIOS (2026-12-12): os estigmados do Hexatombe, um por equipe, com a classe, a passiva e especial próprio
const SAC = ['juan', 'caito', 'damir_hexatombe'].map(get);
ok(SAC.every((c) => c && (c.teams || []).includes('Sacrifícios') && c.sacrifice && c.passives.some((p) => p.type === 'stigma'))
  && get('caito').origin === 'PSIKOLERA' && get('damir_hexatombe').origin === 'Vampiros' && !get('damir_hexatombe').baseId
  && get('caito').special.type === 'caitoFinale' && get('damir_hexatombe').special.type === 'damirConfession'
  && get('caito').awakening.form === 'caito_odio' && get('caito').awakening.exhaust > 0
  && ['deathGlobe', 'cursedShots'].every((t) => abil('caito', t)) && abil('damir_hexatombe', 'ironMaiden'),
  'Sacrifícios: Henri (Desejo), Caíto (Rancor, PSIKOLERA: Globo da Morte, Eu Dito o Final, Ódio Suprimido) e Damir (Culpa, Vampiros: Dama da Culpa, Confissão) com O Estigma');
const jae = get('jae');
ok(jae && jae.origin === 'Mascarados' && jae.element === 'intencao' && jae.awakening.form === 'jae_x' && jae.awakening.scene === 'hood' && ['dashStrike', 'shadowVeil', 'teleportBehind', 'whisperZone'].every((t) => jae.abilities.some((a) => a.type === t)) && jae.abilities.find((a) => a.type === 'dashStrike').blind > 0 && jae.abilities.find((a) => a.type === 'teleportBehind').strike && jae.passives.some((p) => p.type === 'backstab' && p.surprised), 'Jae: Mascarada de Intenção (tocou a Coroa) — Punhal X (cega), Shhh... (some nas sombras), Assassinato Furtivo (apunhala as costas), Zona dos Sussurros, bônus em desprevenido e o Capuz de X');
const dalmo = get('dalmo');
const colosso = getForm('colosso');
ok(dalmo && dalmo.origin === 'Mascarados' && dalmo.awakening.form === 'colosso' && dalmo.awakening.scene === 'helmet' && dalmo.passives.some((p) => p.type === 'arenaBlows') && ['heavyBlow', 'arenaGrab', 'dashStrike', 'arenaGlory'].every((t) => dalmo.abilities.some((a) => a.type === t)) && dalmo.passives.some((p) => p.type === 'arenaCrowd') && dalmo.abilities.find((a) => a.type === 'heavyBlow').stun > 0, 'Dalmo: Mascarado, Golpes de Arena, Pressão Atmosférica (atordoa), Agarrão de Arena, Atropelar, A Glória Era Viciante (gasta a Plateia) e o escafandro');
ok(colosso && colosso.passives.some((p) => p.type === 'atmosphericPressure') && colosso.abilities.some((a) => a.type === 'stompQuake') && colosso.abilities.some((a) => a.id === 'esmagarCranio') && colosso.stats.maxHealth > COMBAT.maxHealth, 'Colosso: Manoplas com Pressão Atmosférica, Esmagar o Crânio, Pisão do Colosso, mais vida (cabe a vida extra)');
ok([dalmo, colosso].every((c) => c.ranged.type === 'counter' && !c.ranged.visual && c.ranged.riposte), 'Dalmo / Colosso: corpo a corpo puro — o □ é a postura Pode Vir! (segura o golpe e devolve), sem arremesso');
const guizo = get('guizo');
const guizoEt = getForm('guizo_et');
ok(guizo && guizo.origin === 'Os Cinco' && ['decadence', 'curseWeapon', 'deadlySpeedTrail', 'shuffle', 'doomSpirals', 'agingHeal'].every((t) => guizo.abilities.some((a) => a.type === t)) && guizo.ranged.visual === 'mindSigil' && guizo.ranged.element === 'conhecimento' && guizo.ranged.variants.back.ability === 'cicatrizacao' && guizo.grip.prop === 'camera', 'Guizo: Os Cinco, Decadência, Amaldiçoar Arma com Sangue, Velocidade Mortal, Embaralhar, Espirais da Perdição, Cicatrização (← + □), Invadir Mente no □ e a câmera na mão');
ok(guizo && guizo.awakening.scene === 'distort' && guizoEt && guizoEt.baseId === 'guizo' && guizoEt.element === 'conhecimento' && guizoEt.passives.some((p) => p.type === 'mindRead') && guizoEt.abilities.some((a) => a.type === 'mindLink'), 'Guizo: Distorcer Aparência → disfarce alienígena com a faca de Conhecimento (Leitura, Ligação Telepática)');
ok(get('juan').origin === 'Mascarados', 'Juan com os Mascarados');
const carn = get('carnical');
ok(carn && carn.element === 'morte' && carn.model === 'carnical' && carn.passives.some((p) => p.type === 'closedBody' && p.mult < 1) && ['hipnoseCarnical', 'boteCarnical', 'pancadaPoderosa', 'comandoCarnical'].every((id) => carn.abilities.some((a) => a.id === id)) && !carn.abilities.some((a) => a.id === 'saltoCarnical') && carn.abilities.find((a) => a.id === 'boteCarnical').type === 'latchBite' && carn.abilities.find((a) => a.id === 'pancadaPoderosa').step >= 8 && carn.ranged.onHit?.slow && carn.abilities.find((a) => a.id === 'hipnoseCarnical').type === 'spiralSelfHarm' && carn.awakening.name === 'Instinto Mortal' && carn.passives.some((p) => p.type === 'aggressorGaze' && p.chance === 0.25 && p.cooldown === 12) && carn.awakening.ranged.name === 'Investida Mortal' && carn.awakening.ranged.type === 'dashStrike' && carn.awakening.ranged.element === 'morte' && !carn.awakening.ranged.bleed, 'Carniçal (kit frio): Olhar ao Agressor (25%, recarga de 12 s e um golpe), Hipnose Espiral, o Bote que gruda (latchBite), a Pancada com o salto, Investida Mortal no Instinto Mortal e demais habilidades');
{
  const delayed = [];
  const attacker = {
    state: 'idle',
    def: { melee: { strikes: [{ anim: 'punch' }] } },
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    rig: { joints: { hd: { getWorldPosition: (p) => p.set(0, 1, 0) } } },
    anim: { play() {} },
    stun() { this.state = 'stun'; },
    notify() {},
  };
  const carni = { def: carn, state: 'idle', aggressorGazeReadyAt: 0 };
  const world = {
    time: 4,
    fx: { emitter: () => ({ stop() {} }), ring() {} },
    after: (delay, callback) => delayed.push({ delay, callback }),
  };
  const hits = [];
  const passive = carn.passives.find((p) => p.type === 'aggressorGaze');
  const originalRandom = Math.random;
  try {
    Math.random = () => 0;
    PASSIVES.aggressorGaze.onHitTaken({
      attacker, victim: carni, kind: 'melee', dealt: 10, passive, world,
      applyHit: (source, target, hit) => hits.push({ source, target, hit }),
    });
    delayed.find((entry) => entry.delay === 0.3).callback();
    PASSIVES.aggressorGaze.onHitTaken({
      attacker, victim: carni, kind: 'melee', dealt: 10, passive, world,
      applyHit: (source, target, hit) => hits.push({ source, target, hit }),
    });
    world.time = 16;
    Math.random = () => 0.99;
    PASSIVES.aggressorGaze.onHitTaken({
      attacker, victim: carni, kind: 'melee', dealt: 10, passive, world,
      applyHit: (source, target, hit) => hits.push({ source, target, hit }),
    });
  } finally {
    Math.random = originalRandom;
  }
  ok(hits.length === 1 && hits[0].hit.damage === 20 && hits[0].hit.kind === 'ability' && delayed.length === 2, 'Olhar ao Agressor: chance de 25%, recarga interna de 12 s e um golpe próprio');
}
const jaeX = getForm('jae_x');
ok(jaeX && jaeX.abilities.some((a) => a.type === 'shadowTrap' && a.blind > 0 && a.deaf > 0) && jaeX.abilities.some((a) => a.id === 'assassinatoCruel' && a.strike.damage > jae.abilities.find((b) => b.id === 'assassinatoFurtivo').strike.damage), 'X: Zona das Sombras (cego e surdo) e Assassinato Cruel no lugar do Furtivo');
const car = get('carina');
ok(car && car.origin === 'Ordo Realitas' && car.element === 'conhecimento' && car.model === 'carina' && car.ranged.showProp === 'glock' && !car.grip && car.melee.strikes.every((x) => !/kick/.test(x.anim)) && car.melee.back.counter && ['facaNoOlho', 'baterReposicionar', 'furtividade', 'pergaminhoPertinacia'].every((id) => car.abilities.some((a) => a.id === id)) && car.abilities.find((a) => a.id === 'baterReposicionar').reposition > 0 && car.passives.some((p) => p.type === 'precognition') && car.passives.some((p) => p.type === 'elementalAffinity' && p.element === 'energia' && p.resist < 1) && car.awakening.type === 'maskTransform' && car.awakening.form === 'carina_leone' && car.awakening.swap.some(([p, v]) => p === 'streakGold' && v), 'Carina Leone (Abutres): o Mangual do pai, □ Glock Silenciada, Fintar (← + ○), Faca no Olho, Bater e Reposicionar, Furtividade, Pergaminho da Pertinácia, Precognição, Resistência a Energia; a Transformação é a forma Todos os Leone');
const beaC = get('beatrice');
ok(beaC && beaC.passives.some((p) => p.type === 'merintofobia' && p.mult > 1) && getForm('beatrice_existida').passives.some((p) => p.type === 'litWhenHit' && p.mult > 1) && getForm('beatrice_existida').passives.some((p) => p.type === 'merintofobia'), 'Beatrice — cânone: Merintofobia (amarras a prendem mais) e a Existida ACESA (atacada, olhos e boca em amarelo e golpes mais fortes)');
// FERNANDO + LUCIANO (2026-11-08): um lutador, duas fichas — o Fernando (seleção) e o Luciano (forma), a troca é a
// habilidade com o nome do outro no △ + L2, o mesmo corpo (vida igual) e o Luciano assume sozinho no pânico
{
  const fer = get('fernando');
  const luc = getForm('luciano');
  const sw = fer && fer.abilities.find((a) => a.id === 'luciano');
  const back = luc && luc.abilities.find((a) => a.id === 'fernando');
  ok(fer && luc && luc.baseId === 'fernando' && luc.form && fer.model === 'fernando' && luc.model === 'luciano'
    && sw && sw.type === 'partnerSwap' && sw.to === 'luciano' && sw.input === 'carga+dodge'
    && back && back.type === 'partnerSwap' && !back.to && back.input === 'carga+dodge'
    && !(luc.stats.maxHealth) && fer.passives.some((p) => p.type === 'panicSwap' && p.to === 'luciano')
    && ['reacao', 'descarnarDiscente'].every((id) => luc.abilities.some((a) => a.id === id && a.ritual))
    && !fer.abilities.some((a) => a.ritual),
  'Fernando + Luciano: duas fichas no mesmo corpo, troca pelo nome do outro (△ + L2), pânico chama o Luciano; só o Luciano faz rituais (Reação, Descarnar Discente)');
}
const bran = get('bran');
const branFSkin = get('bran_inquebravel');
const branF = getForm('bran_inquebravel');
ok(bran && bran.origin === 'A Vigília' && bran.model === 'bran' && ['cravarJustica', 'guardiao', 'prontidao', 'seAtira'].every((id) => bran.abilities.some((a) => a.id === id)) && bran.abilities.find((a) => a.id === 'prontidao').type === 'arenaCounterStance' && bran.abilities.find((a) => a.id === 'prontidao').riposte && bran.awakening.type === 'maskTransform' && bran.awakening.form === 'bran_inquebravel' && bran.passives.some((p) => p.type === 'escapeDeath'), 'Bran (A Vigília): a Justiça e o broquel, Prontidão (segura e devolve), Guardião, Linha de Frente; a Transformação veste a fantasia de corvo');
ok(branFSkin && branFSkin.selectableForm && branFSkin.baseId === 'bran' && branFSkin.model === 'bran_inquebravel' && branFSkin.abilities === branF.abilities && branFSkin.special === branF.special && !branFSkin.awakening && branF && branF.form && branF.baseId === 'bran' && branF.abilities.some((a) => a.id === 'investidaLanca' && a.type === 'dashStrike') && !branF.abilities.some((a) => a.type === 'blink') && !branF.awakening, 'Bran — O Inquebrável: a máscara de corvo e as penas, o Voo do Corvo (a investida com a lança, sem teleporte) no lugar do Guardião; a skin na seleção usa o kit do Bran');
const mael = get('mael');
const maelFSkin = get('mael_heroi');
const maelF = getForm('mael_heroi');
ok(mael && mael.origin === 'A Vigília' && mael.model === 'mael' && ['machadada', 'chamado', 'raizes', 'chamaProtecao'].every((id) => mael.abilities.some((a) => a.id === id)) && mael.special.type === 'protectionCircle' && mael.awakening.form === 'mael_heroi' && mael.stats.maxEnergy === 120, 'Mael: machadinha, Chamado, Raízes, Chama de Proteção, o Círculo do Samhain e o Herói da Vigília');
ok(maelFSkin && maelFSkin.selectableForm && maelFSkin.baseId === 'mael' && maelFSkin.model === 'mael_heroi' && maelFSkin.abilities === maelF.abilities && maelFSkin.special === maelF.special && !maelFSkin.awakening && maelF && maelF.form && maelF.baseId === 'mael' && maelF.abilities.some((a) => a.id === 'capaFolhas' && a.residue === 'leaves') && !maelF.awakening, 'Mael — Herói da Vigília: a máscara de casca, a capa de folhas e a versão da seleção já fantasiada (o kit da forma, sem se transformar)');
// MAEDB (A Vigília, 2026-11-29): o machado de lenhadora, a machadinha do cinto e o DIN como companheiro de chão que
// pastoreia; a Assombração de Maedb como Transformação e skin (sem o Din)
const mae = get('maedb');
const maeSkin = get('maedb_assombracao');
const maeF = getForm('maedb_assombracao');
ok(mae && mae.origin === 'A Vigília' && mae.model === 'maedb' && mae.companion && mae.companion.kind === 'din' && mae.companion.ground
  && ['dinPega', 'duasMachadinhas', 'rachaLenha', 'cicatrizes', 'rastroDin'].every((id) => mae.abilities.some((a) => a.id === id))
  && mae.abilities.find((a) => a.id === 'dinPega').herd > 0 && mae.ranged.visual === 'maedbHatchet' && mae.special.hits.some((h) => h.companion)
  && mae.awakening.form === 'maedb_assombracao'
  && maeSkin && maeSkin.selectableForm && maeSkin.baseId === 'maedb' && maeSkin.abilities === maeF.abilities && !maeSkin.awakening && maeF && maeF.form && maeF.companion === null
  && maeF.abilities.some((a) => a.id === 'passoAssombracao') && !maeF.awakening,
'Maedb: o machado de lenhadora, a machadinha, o Din que pastoreia, A Caçada de Samhain e a Assombração de Maedb (forma e skin, sem o Din)');
// MIA (Enigma do Medo, 2026-12-06; arsenal canônico na v6.0.0): o Pé de Cabra, a Pistola, o Nocaute Furtivo, a
// Lanterna UV (envelhece), a Lanterna de Luz Paranormal (revela e ofusca), o LUPI medroso, o Déjà Vu (volta 5 s) e a
// Transformação O Outro Final (com o Interventus e as mechas brancas)
const mia = get('mia');
const miaF = getForm('mia_outro_final');
ok(mia && mia.origin === 'Ordo Realitas' && mia.model === 'mia' && mia.companion && mia.companion.kind === 'lupi' && mia.companion.ground && mia.companion.scared
  && mia.trail === true && mia.melee.name === 'Pé de Cabra' && mia.ranged.name === 'Pistola' && mia.ranged.showProp === 'pistol'
  && mia.melee.strikes.every((s) => s.prop === 'crowbar')
  && ['nocauteFurtivo', 'lanternaUV', 'dejaVu', 'lanternaParanormal', 'lupiLate'].every((id) => mia.abilities.some((a) => a.id === id))
  && mia.abilities.find((a) => a.id === 'nocauteFurtivo').type === 'stealthTakedown'
  && mia.abilities.find((a) => a.id === 'lanternaUV').type === 'uvLight'
  && mia.abilities.find((a) => a.id === 'dejaVu').back === 5 && mia.abilities.find((a) => a.id === 'lupiLate').type === 'lupiBark'
  && mia.special.type === 'imersao' && mia.awakening.type === 'maskTransform' && mia.awakening.form === 'mia_outro_final'
  && miaF && miaF.form && miaF.model === 'mia_outro_final' && miaF.melee.name === 'Interventus' && !miaF.awakening,
'Mia: Pé de Cabra, Pistola, Nocaute Furtivo, Lanterna UV, o Lupi medroso, o Déjà Vu (5 s atrás), Ritual de Imersão e O Outro Final (Interventus)');
// JASER (Enigma do Medo, 2026-12-06): a Espada, a Corrente do Destino, as Correntes do Perímetro, A Visão e o Não Existe
// Medo; a Transformação vira O DESASSOMBRADO (forma e versão selecionável, sem o Não Existe Medo)
const jas = get('jaser');
const jasF = getForm('jaser_desassombrado');
ok(jas && jas.origin === 'Culto do Medo' && jas.model === 'jaser' && jas.ranged.onHit && jas.ranged.onHit.pull
  && ['jaAconteceu', 'correntesPerimetro', 'todasAsVezes', 'maiorMedo'].every((id) => jas.abilities.some((a) => a.id === id))
  && jas.passives.some((p) => p.type === 'chronoSense') && jas.passives.some((p) => p.type === 'fearless')
  && jas.awakening.form === 'jaser_desassombrado' && jasF && jasF.model === 'jaser_desassombrado' && !jasF.awakening
  && !jasF.passives.some((p) => p.type === 'fearless'),
'Jaser: a Espada, as correntes, A Visão, Não Existe Medo e O Desassombrado (forma e versão, agora sente medo)');
// FERGUS (A Vigília, 2026-11-29): a espada pequena e o escudo pequeno, o GUARDIÃO (cânone) como contra-ataque no
// escudo, a Corrida do Vigia (o "Cuidado, Bran!" é só o especial) e a Assombração de Fergus como Transformação e skin
const fgs = get('fergus');
const fgsSkin = get('fergus_assombracao');
const fgsF = getForm('fergus_assombracao');
ok(fgs && fgs.origin === 'A Vigília' && fgs.model === 'fergus'
  && ['guardiao', 'corridaVigia', 'anotacao', 'escudoErguido', 'pequenoCorvo'].every((id) => fgs.abilities.some((a) => a.id === id))
  && fgs.abilities.find((a) => a.id === 'guardiao').type === 'arenaCounterStance' && fgs.special.name === 'Cuidado, Bran!' && !fgs.abilities.some((a) => a.name === fgs.special.name)
  && fgs.awakening.form === 'fergus_assombracao'
  && fgsSkin && fgsSkin.selectableForm && fgsSkin.baseId === 'fergus' && fgsSkin.abilities === fgsF.abilities && !fgsSkin.awakening && fgsF && fgsF.form
  && fgsF.abilities.some((a) => a.id === 'passoAssombracao') && fgsF.abilities.some((a) => a.id === 'guardiao') && !fgsF.awakening,
'Fergus: espada e escudo pequenos, o Guardião no escudo, o "Cuidado, Bran!" e a Assombração de Fergus (forma e skin)');
// MARBAN (A Vigília, 2026-11-29): o cajado com a ametista, os sonhos "fora da ordem natural", o Toque do Cadáver, a
// Chama de Proteção (o ritual que ele ensinou ao Mael) e a forma real (Tuatha Dé Danann) como Transformação e skin
const mbn = get('marban');
const mbnSkin = get('marban_tuatha');
const mbnF = getForm('marban_tuatha');
ok(mbn && mbn.origin === 'A Vigília' && mbn.model === 'marban'
  && ['sonhos', 'toqueCadaver', 'raizesDruida', 'chamaProtecao', 'ervasDruida'].every((id) => mbn.abilities.some((a) => a.id === id))
  && mbn.abilities.find((a) => a.id === 'sonhos').type === 'mentalMaze' && mbn.abilities.find((a) => a.id === 'toqueCadaver').type === 'deathTouch'
  && mbn.awakening.form === 'marban_tuatha'
  && mbnSkin && mbnSkin.selectableForm && mbnSkin.baseId === 'marban' && mbnSkin.abilities === mbnF.abilities && !mbnSkin.awakening && mbnF && mbnF.form && mbnF.stats.size > 1.1
  && mbnF.abilities.some((a) => a.id === 'espiralMontes' && a.type === 'hypnoSpiral') && mbnF.abilities.some((a) => a.id === 'passoLongo') && !mbnF.awakening,
'Marban: o cajado com a ametista, os sonhos, o Toque do Cadáver e a forma real dos Tuatha Dé Danann (forma e skin)');
// AED · CATHAL · TADG (A Vigília, 2026-11-29): UM lutador com TRÊS fichas — o Aed é a base e o Cathal e o Tadg são
// formas; a troca é em roda (R2 + × o próximo, △ + L2 o anterior), com o golpe de entrada, e as duas trocas entram em
// recarga juntas. Só o Aed se transforma (a Assombração de Aed: forma e skin)
const aed = get('aed');
const cth = getForm('cathal');
const tdg = getForm('tadg');
const aedF = getForm('aed_assombracao');
const aedSkin = get('aed_assombracao');
const swapTo = (d, input) => d && d.abilities.find((a) => a.type === 'partnerSwap' && a.input === input);
const nextOf = { aed: 'cathal', cathal: 'tadg', tadg: 'aed' };
const prevOf = { aed: 'tadg', cathal: 'aed', tadg: 'cathal' };
ok(aed && cth && tdg && aed.origin === 'A Vigília' && aed.cardName && aed.model === 'aed' && cth.model === 'cathal' && tdg.model === 'tadg'
  && cth.form && tdg.form && cth.baseId === 'aed' && tdg.baseId === 'aed' && !cth.stats.maxHealth && !tdg.stats.maxHealth
  && [aed, cth, tdg].every((d) => d.abilities.length === 5 && new Set(d.abilities.map((a) => a.input)).size === 5
    && (swapTo(d, 'block+jump').to || 'aed') === nextOf[d.id] && (swapTo(d, 'carga+dodge').to || 'aed') === prevOf[d.id]
    && d.abilities.filter((a) => a.type === 'partnerSwap').every((a) => a.syncSwaps && a.entry && a.entry.damage > 0 && !a.energyCost))
  && aed.awakening.form === 'aed_assombracao' && cth.awakening?.form === 'cathal_assombracao' && cth.awakening.chain && tdg.awakening?.form === 'tadg_assombracao' && tdg.awakening.chain
  && ['cathal_assombracao', 'tadg_assombracao'].every((id) => { const g = getForm(id); return g && g.form && !g.awakening && !g.abilities.some((a) => a.type === 'partnerSwap'); })
  && aedF && aedF.form && !aedF.awakening && !aedF.abilities.some((a) => a.type === 'partnerSwap')
  && aedSkin && aedSkin.selectableForm && aedSkin.baseId === 'aed' && aedSkin.abilities === aedF.abilities && !aedSkin.awakening
  && aed.melee.name !== cth.melee.name && cth.melee.name !== tdg.melee.name && cth.special.name !== tdg.special.name,
'Aed · Cathal · Tadg: um lutador, três fichas em roda (R2 + × o próximo, △ + L2 o anterior, golpe de entrada) e a Assombração de cada um (a do Aed também skin)');
const gwa = get('gwayne');
const gwaFSkin = get('gwayne_morto');
const gwaF = getForm('gwayne_morto');
ok(gwa && gwa.origin === 'A Vigília' && gwa.model === 'gwayne' && ['flechaCaca', 'salvaFlechas', 'flechasFlamejantes', 'prontidao', 'esquiva'].every((id) => gwa.abilities.some((a) => a.id === id)) && !gwa.ranged.burn && gwa.ranged.visual === 'arrow' && gwa.abilities.find((a) => a.id === 'flechasFlamejantes').rangedPatch.burn && gwa.special.type === 'twinArrows' && gwa.awakening.form === 'gwayne_morto', 'Gwayne: □ a flecha comum, as Flechas Flamejantes como poder à parte (acendem o □), Salva de Flechas, Prontidão, Esquiva, a Flecha de Gwyneth e O Morto que Caminha');
ok(get('bran') && get('bran').abilities.some((a) => a.id === 'salvaAzagaias' && a.projectile.visual === 'pilum') && get('bran').abilities.some((a) => a.id === 'barril' && a.projectile.visual === 'barrel') && getForm('bran_inquebravel').abilities.some((a) => a.id === 'barrilChamas' && a.projectile.lit && a.projectile.explode.burn) && getForm('bran_inquebravel').abilities.some((a) => a.id === 'salvaAzagaias') && getForm('bran_inquebravel').abilities.some((a) => a.id === 'inquebravel' && a.unbreakable.length === 3 && a.duration > 0) && getForm('bran_inquebravel').melee.strikes.some((s) => s.name === 'Lança da Vigília') && getForm('mael_heroi').melee.name === 'Lâmina e Escudo da Vigília', 'Vigília: o Barril e a Salva de Azagaias do Bran (o Barril em Chamas e o poder Inquebrável — levanta com 20/10/5% — no Inquebrável); nas transformações, a Lança da Vigília (Bran) e a Lâmina e o Escudo da Vigília (Mael)');
ok(gwaFSkin && gwaFSkin.selectableForm && gwaFSkin.baseId === 'gwayne' && gwaFSkin.model === 'gwayne_morto' && gwaFSkin.abilities === gwaF.abilities && gwaFSkin.special === gwaF.special && !gwaFSkin.awakening && gwaF && gwaF.form && gwaF.baseId === 'gwayne' && gwaF.abilities.some((a) => a.id === 'passoMorto' && a.residue === 'mist' && a.strike) && !gwaF.awakening, 'Gwayne — O Morto que Caminha: o crânio de lobo, o Passo do Morto e a versão da seleção já fantasiada (o kit da forma, sem se transformar)');
const zur = get('zuri');
const zurFSkin = get('zuri_guerreira');
const zurF = getForm('zuri_guerreira');
ok(zur && zur.origin === 'A Vigília' && zur.model === 'zuri' && ['analise', 'pomadaMel', 'elixirCalmante', 'tonico'].every((id) => zur.abilities.some((a) => a.id === id)) && zur.abilities.find((a) => a.id === 'analise').analysisMarks === 1 && ['combatReading', 'curandeira'].every((t) => zur.passives.some((p) => p.type === t)) && zur.special.type === 'weakPoint' && zur.awakening.form === 'zuri_guerreira', 'Zuri: a faca, Análise (marcadores), Pomada de Mel, Elixir Calmante, Tônico Fortificante, Leitura de Combate e Curandeira (cânone); o Ponto Fraco e a Guerreira da Vigília');
ok(zurFSkin && zurFSkin.selectableForm && zurFSkin.baseId === 'zuri' && zurFSkin.model === 'zuri_guerreira' && zurFSkin.abilities === zurF.abilities && zurFSkin.special === zurF.special && !zurFSkin.awakening && zurF && zurF.form && zurF.baseId === 'zuri' && zurF.abilities.some((a) => a.id === 'investidaCervo' && a.type === 'dashStrike') && !zurF.awakening, 'Zuri — Guerreira da Vigília: o crânio de cervo, a Espada da Vigília, a Investida do Cervo e a versão da seleção já fantasiada (o kit da forma, sem se transformar)');
const eil = get('eileen');
const eilFSkin = get('eileen_fantasia');
const eilF = getForm('eileen_fantasia');
const jar = eil && eil.abilities.find((a) => a.id === 'abelhas');
const jarF = eilF && eilF.abilities.find((a) => a.id === 'abelhas');
ok(eil && eil.origin === 'A Vigília' && eil.element === 'energia' && eil.ranged.visual === 'slingStone' && jar && jar.projectile.explode.bees.slow < 1 && jar.projectile.explode.bees.dizzy > 0 && eil.passives.some((p) => p.type === 'impeto') && eil.special.type === 'hiveSwarm' && eil.awakening.form === 'eileen_fantasia', 'Eileen: a foice, a funda, o Pote de Abelhas (picadas, lenta e tonta), Ímpeto e Dedicada (cânone); A Colmeia e a fantasia do Samhain');
ok(eilFSkin && eilFSkin.selectableForm && eilFSkin.baseId === 'eileen' && eilFSkin.model === 'eileen_fantasia' && eilFSkin.abilities === eilF.abilities && eilFSkin.special === eilF.special && !eilFSkin.awakening && eilF && eilF.form && eilF.baseId === 'eileen' && jarF.projectile.lit && jarF.projectile.explode.burn && jarF.projectile.explode.bees && eilF.special.burn && !eilF.awakening, 'Eileen — A Sobrevivente: o pote de abelhas PEGANDO FOGO (picadas, queimadura, lenta e tonta), o Escudo da Vigília e a versão da seleção já fantasiada (o kit da forma, sem se transformar)');
const rub = get('rubens');
ok(rub && rub.origin === 'Ordo Realitas' && rub.element === 'energia' && rub.model === 'rubens' && rub.ranged.showProp === 'glock' && rub.ranged.hideProp === 'hammer' && rub.grip.twoHand && ['saltoFantasma', 'queimaRoupa', 'miraElite', 'tratarFerimentos', 'coracaoPulsante'].every((id) => rub.abilities.some((a) => a.id === id)) && rub.abilities.find((a) => a.id === 'saltoFantasma').residue === 'glitch' && rub.abilities.find((a) => a.id === 'queimaRoupa').type === 'pointBlank' && rub.abilities.find((a) => a.id === 'coracaoPulsante').takenMult === 0.5 && rub.passives.some((p) => p.element === 'sangue' && p.resist < 1) && rub.awakening.type === 'awakenMode', 'Rubens Naluti (Abutres): o Martelo, □ Glock Silenciada, Salto Fantasma (a estática colorida), Queima-Roupa (só colado), Mira de Elite, Tratar Ferimentos, Coração Pulsante (metade do dano), Amuleto contra Sangue; o despertar Ainda Bem Que Eu Voltei');
ok(['surtoTemporal', 'arnaldoWatch', 'phantomReaction'].every((t) => rub.passives.some((p) => p.type === t)) && rub.abilities.find((a) => a.id === 'miraElite').projectile.rerollAbility === 'miraElite' && rub.passives.find((p) => p.type === 'phantomReaction').ability === 'saltoFantasma', 'Rubens — cânone da ficha: Surto Temporal (ação extra no round), Relógio de Arnaldo (a Mira de Elite que erra volta) e Salto Fantasma como reação');
const bea = get('beatrice');
ok(bea && bea.origin === 'Ordo Realitas' && bea.model === 'beatrice' && bea.ranged.showProp === 'crossbow' && bea.ranged.visual === 'bolt' && ['vooOrpheu', 'viroteSilencioso', 'vicioAdrenalina', 'claraoLeds'].every((id) => bea.abilities.some((a) => a.id === id)) && bea.abilities.find((a) => a.id === 'vooOrpheu').type === 'orpheuFlight' && bea.abilities.find((a) => a.id === 'vicioAdrenalina').coin && bea.awakening.type === 'maskTransform' && bea.awakening.form === 'beatrice_existida', 'Beatrice Portinari (Força D): o canivete, □ Balestra (virote), Voo do Orpheu (o urutau voa e ataca), Virote Silencioso, Vício em Adrenalina (a moeda), Clarão dos LEDs; a Transformação é a Existida');
const beaX = getForm('beatrice_existida');
ok(beaX && beaX.baseId === 'beatrice' && beaX.model === 'beatrice_existida' && !beaX.special && beaX.stats.moveSpeed < bea.stats.moveSpeed && beaX.ranged.type === 'counter' && beaX.abilities.length === 2 && beaX.abilities.some((a) => a.type === 'deathTouch' && a.drainAll && a.execute) && beaX.abilities.some((a) => a.type === 'fearGaze' && a.selfBuff) && !beaX.abilities.some((a) => ['orpheuFlight', 'deathShot', 'photoFlash'].includes(a.type)) && beaX.passives.some((p) => p.element === 'conhecimento' && p.resist < 1), 'Beatrice — a Existida (cânone dos Existidos): lenta, sem armas nem rituais nem especial; Pancada, Não Vai Embora (segura quem bate), Olha pra Mim (suga a sanidade, mata quem está fraco), Brilho Enlouquecedor + Fortalecimento Paranormal e o Pingente da Lua Dourada');
const carC = get('carina');
ok(['mercenaria', 'athleticRise'].every((t) => carC.passives.some((p) => p.type === t)) && carC.passives.some((p) => p.type === 'resistant' && p.kinds.includes('ranged')) && getForm('carina_leone').passives.some((p) => p.type === 'mercenaria'), 'Carina — cânone: Mercenária (ação extra no começo do round), Treinada em Atletismo (levanta rápido) e a Afinidade com Precognição contra tiros (também na forma Leone)');
const carL = getForm('carina_leone');
ok(carL && carL.baseId === 'carina' && carL.model === 'carina_leone' && !carL.grip && carL.ranged.hideProp.split('+').includes('nunchaku') && carL.abilities.some((a) => a.type === 'leoneGrimoire' && a.lock > 0 && a.damageMult > 1) && carL.passives.some((p) => p.type === 'precognition'), 'Carina — Todos os Leone: o nunchaku dourado, as mechas e os olhos dourados e o Grimório de Arnaldo (olhos brancos, o grito que toma os rituais)');
const bal = get('balu');
ok(bal && bal.origin === 'Ordo Realitas' && ['curseWeapon', 'demonAxe', 'imposingSpeech', 'dashStrike'].every((t) => bal.abilities.some((a) => a.type === t)) && !bal.abilities.some((a) => a.type === 'heavyProtection' || a.type === 'caiDentro') && bal.passives.some((p) => p.type === 'revenge' && p.label === '110%!') && bal.ranged.boomerang && bal.ranged.returnsProp === 'axe' && bal.melee.ground && bal.melee.ground.otg && bal.grip.twoHand, 'Balu: pesado da Ordo Realitas, Amaldiçoar Arma, Machado Demônio (vida), Fala Imponente (zona), Derrubar e Atacar, 110% passiva, sem Colete, machado que volta');
const banners = Object.fromEntries(ROSTER.map((c) => [c.id, c.special.banner]));
ok(banners.gal_sal === 'Injustiça né?' && banners.kaiser === 'Cinerária!' && banners.joui === 'Shi no Kage' && banners.aghata === 'Descarnar!' && banners.arthur === 'Solo do Abutre' && banners.kian === 'Inexistir', 'textos dos especiais na tela');
ok(COMBAT.maxHealth === 1500 && COMBAT.maxEnergy === 100, 'vida 1500 e energia 100');
// VIDA IGUAL PARA TODOS (1500, sem número na tela); os PORTADORES aguentam mais — Ferreiro e Arnaldo só transformados
{
  const PORT = ['o_diabo', 'magistrada', 'estrangeiro', 'amigo'];
  const base = BASE_ROSTER.filter((c) => !PORT.includes(c.id));
  ok(base.every((c) => (c.stats.maxHealth ?? COMBAT.maxHealth) === COMBAT.maxHealth), 'vida: todo o elenco com a mesma vida (fora os Portadores)');
  ok(PORT.every((id) => ROSTER.find((c) => c.id === id).stats.maxHealth > COMBAT.maxHealth), 'vida: Diabo, Magistrada, Estrangeiro e Amigo (Portadores) aguentam mais');
  ok(['deus_morte', 'anfitriao', 'diabo'].every((id) => getForm(id).stats.maxHealth > COMBAT.maxHealth), 'vida: Ferreiro e Arnaldo aguentam mais só transformados (Deus da Morte, Anfitrião); o Portador do Trono também');
  ok(['o_diabo', 'magistrada', 'estrangeiro', 'amigo'].every((id) => ROSTER.find((c) => c.id === id).hpBar) && ['deus_morte', 'anfitriao', 'diabo'].every((id) => getForm(id).hpBar) && !ROSTER.find((c) => c.id === 'ferreiro').hpBar && !ROSTER.find((c) => c.id === 'arnaldo').hpBar, 'barra de vida própria dos Portadores (Ferreiro e Arnaldo só transformados); sem barra de chefe no centro');
  ok(![...ROSTER].some((c) => c.boss) && !getForm('deus_morte').boss, 'nenhum lutador com barra de chefe no centro');
}
ok(COMBAT.startEnergy === 30 && COMBAT.energyRegen === 2.5 && COMBAT.chargeRate === 32, 'energia: início 30, regen 2,5/s, carga 32/s');

// ---------------- controles V2 ----------------
ok(GAMEPAD_LAYOUT.block[0] === 7, 'defesa no RT / R2');
ok(!GAMEPAD_LAYOUT.mod && GAMEPAD_LAYOUT.assist1[0] === 4 && GAMEPAD_LAYOUT.assist2[0] === 5, 'assistências no L1/LB e R1/RB (sem botão modificador)');
ok(COMBAT.dodge.charges === 4 && COMBAT.dodge.damagePerCharge > 0, 'barra com 4 esquivas que recupera tomando dano');
ok(ROSTER.find((c) => c.id === 'arthur').abilities[0].color === 0x3aff6a, 'Rebirth verde (a cor da HQ)');
// o R3 trava a mira só no Campo de Batalha (camera/fieldCam.js; pedido do dono, 2026-12-11); nas arenas fechadas a mira
// já é sempre travada e o botão não faz nada
ok(GAMEPAD_LAYOUT.lock && GAMEPAD_LAYOUT.lock[0] === 11, 'trava da mira no R3 (só no Campo de Batalha)');
ok(GAMEPAD_LAYOUT.dodge[0] === 6, 'esquiva no LT / L2 (separada da defesa)');

// as passivas dos módulos de personagem (ex.: a Ordo Calamitas em combat/ordoCalamitas.js) entram no registro com o Fighter
await import('../src/combat/Fighter.js');
for (const c of ROSTER) {
  for (const s of allStrikes(c)) if (!CLIPS[s.anim]) ok(false, `${c.name}: animação inexistente ${s.anim}`);
  for (const a of Object.values(c.anims)) if (!CLIPS[a]) ok(false, `${c.name}: animação inexistente ${a}`);
  if (!c.selectableForm) ok(['forward', 'back', 'side', 'air'].every((k) => c.melee[k]), `${c.name}: físico com variações neutro/frente/trás/lado/aéreo`);
  ok(c.melee.strikes.at(-1).finisher, `${c.name}: sequência termina com finalizador (${c.melee.strikes.at(-1).finisher})`);
  ok(!!c.ranged, `${c.name}: botão □/X não fica vazio (${c.ranged && c.ranged.name})`);
  ok((c.abilities || []).some((a) => a.input.startsWith('block+') || a.input.startsWith('carga+')), `${c.name}: possui habilidade secundária (△ + botão ou R2 + botão)`);
  for (const a of c.abilities || []) ok(a.cooldown > 0, `${c.name}: ${a.name} tem cooldown (${a.cooldown}s, custo ${a.energyCost})`);
  ok(validatePassives(c).length === 0, `${c.name}: configuração de passivas válida`);
}

// ---------------- especiais ----------------
const offensive = BASE_ROSTER.filter((c) => !['mistField', 'erase', 'marionette'].includes(c.special.type));
const dmg = offensive.map((c) => c.special.damage ?? COMBAT.specialDamage);
ok(dmg.every((d) => d === 250), `especiais ofensivos com 250 de dano (${dmg.join(', ')})`);
ok(dmg.every((d) => d < COMBAT.maxHealth), 'especiais comuns não são hitkill (o Inexistir é a exceção pedida, com regras próprias)');
ok(ROSTER.every((c) => (c.special.energyCost ?? COMBAT.specialEnergyCost) === 50), 'todos os especiais custam 50 de energia');

// ---------------- Kaiser ----------------
const cin = get('kaiser');
ok(cin.ranged.name === 'M4' && cin.ranged.count === 4 && cin.ranged.damage === 16 && cin.ranged.cooldown === 2.6, 'M4 mantida: rajada de 4 × 16, cooldown 2,6 s');
ok(['forward', 'back', 'side'].every((k) => cin.ranged.variants[k]), 'M4 com variações por direção');
// (as variações que chamam uma habilidade — a Foto com Flash no ← + □ — não são tiro: ficam fora da conta)
const varMax = Math.max(...Object.values(cin.ranged.variants).filter((v) => !v.ability).map((v) => v.damage * (v.count ?? cin.ranged.count)));
const flashAb = cin.abilities.find((a) => a.id === 'fotoFlash');
ok(cin.ranged.variants.back.ability === 'fotoFlash' && flashAb && flashAb.type === 'photoFlash' && flashAb.blind > 0 && flashAb.input === 'ranged+back', 'Kaiser: Foto com Flash no ← + □ (a câmera fotográfica cega quem olha para ele)');
ok(varMax <= 64, `variações da M4 não aumentam o dano da rajada (máx ${varMax})`);
ok(cin.special.type === 'mistField' && cin.special.evasion && cin.special.area && cin.special.opacity < 1, 'Cinerária é névoa: dano + evasão + área + leitura visual difícil');
ok(cin.special.damageBonus < 1.5, `Cinerária não é mais só ×1,5 (bônus ${cin.special.damageBonus})`);

// ---------------- Arthur ----------------
const abu = get('arthur');
const twoArm = ['jab', 'hook_l', 'dual_r', 'dual_l', 'dual_alt', 'dual_cross', 'dual_both', 'dual_spin', 'shove', 'block', 'shoot_rifle', 'charge'];
ok(abu.oneArm && allStrikes(abu).every((s) => !twoArm.includes(s.anim)) && !twoArm.includes(abu.anims.block), 'Arthur: nenhum golpe/defesa usa um segundo braço');
ok(abu.ranged.name === 'Sniper' && abu.ranged.damage === 110, 'Arthur: sniper mantida (110)');
const bladeMelee = abu.abilities.find((a) => a.id === 'armaDeSangue').melee;
ok(allStrikes({ melee: bladeMelee }).every((s) => !twoArm.includes(s.anim)), 'Arthur: os cortes da Arma de Sangue também são de um braço');
ok(['rebirth', 'templo', 'dystopia', 'armaDeSangue'].every((id) => abu.abilities.find((a) => a.id === id).ritual) && !abu.abilities.find((a) => a.id === 'analisarBrecha').ritual,
  'Arthur: rituais marcados (o Templo do Ódio impede conjurá-los); Analisar Brecha é habilidade, não ritual');
ok((abu.awakening.passives || []).some((p) => p.type === 'bloodAffinity'), 'Arthur: Olhos Sempre Abertos com a Afinidade com Sangue (rituais de Sangue sem custo de vida)');
const reb = abu.abilities.find((a) => a.id === 'rebirth');
ok(reb && reb.input === 'carga+ranged' && reb.type === 'weaponState' && reb.shots > 0 && reb.bonusDamage > 0, 'Rebirth: △+□, estado temporário da arma com tiros fortalecidos');
ok(abu.special.name === 'Solo do Abutre' && abu.special.type === 'eliteShot', 'Arthur: especial SOLO DO ABUTRE (o tiro de elite)');
ok(abu.awakening.name === 'Olhos Sempre Abertos', 'Arthur: transformação OLHOS SEMPRE ABERTOS');
ok(abil('arthur', 'bloodBlade') && pas('arthur', 'luckyStrike') && pas('arthur', 'longShot'), 'Arthur: Arma de Sangue (habilidade), Golpe de Sorte e Furtivo e letal');
ok(abu.ranged.chargeShot && abu.ranged.chargeShot.maxDamage > abu.ranged.chargeShot.minDamage, 'Arthur: sniper com tiro carregado (ajoelha, mais tempo = mais dano)');
const oneArmOk = ['kick_low', 'kick_round', 'kick_front', 'spin_kick', 'knee', 'side_kick', 'air_kick', 'sway_kick', 'onearm_punch', 'onearm_elbow'];
ok(allStrikes(abu).every((s) => oneArmOk.includes(s.anim)) && allStrikes(abu).some((s) => s.anim.startsWith('onearm')), 'Arthur: chutes e o braço DIREITO (soco e cotovelada de um braço); nunca o braço que não tem');
const blade = abu.abilities.find((a) => a.id === 'armaDeSangue');
ok(blade && blade.showProp === 'bloodBlade' && blade.melee && blade.melee.strikes.length >= 3, 'Arthur: Arma de Sangue nasce do punho direito e troca o físico pelos cortes com a lâmina');
ok(abu.anims.grab === 'grab_onearm', 'Arthur: agarrão com um braço só');

// ---------------- Joui ----------------
const mas = get('joui');
ok(mas.melee.strikes.every((s) => s.anim.startsWith('slash')), 'Joui: sequência só com a katana');
ok(mas.melee.back.counter, 'Joui: contra-ataque');
ok(mas.abilities.some((a) => a.type === 'teleportBehind' && a.input === 'carga+jump' && a.cooldown > 0), 'Teleporte das Sombras: Energia + Pulo, com cooldown');
const gaze = mas.abilities.find((a) => a.type === 'fearGaze');
ok(gaze && gaze.stun <= 1 && gaze.cooldown >= 10, `Olhar do Desespero: atordoamento breve (${gaze && gaze.stun}s) e cooldown`);
ok(mas.ranged.visual === 'shadow', 'Joui: □ é uma extensão de sombra');
ok(mas.abilities.some((a) => a.id === 'pavorAnormal' && a.stun > 0) && ['oneByOne', 'precognition', 'iKnewIt'].every((t) => pas('joui', t)) , 'Joui: Pavor Anormal, Um por Um, Precognição e Resistência Paranormal');
{
  const sk = getForm('joui_shinokage');
  ok(mas.awakening.type === 'maskTransform' && mas.awakening.form === 'joui_shinokage' && sk && sk.model === 'joui_shinokage', 'Joui: a Transformação é a forma Shi no Kage (fase final contra o Kian), com modelo/props próprios');
  ok(!sk.abilities.some((a) => ['teleport', 'portalSombras'].includes(a.id)) && sk.ranged.visual !== 'shadow', 'Joui (Shi no Kage): sem os poderes da máscara (Teleporte das Sombras, Portal das Sombras, Sombra Rasteira)');
  const dec = sk.abilities.find((a) => a.id === 'decepar');
  ok(dec && dec.type === 'heavyBlow' && dec.bleed && dec.noHeal && dec.lowBonus, 'Joui (Shi no Kage): Decepar (sangra, ferida aberta, decapita na vida baixa)');
  ok(sk.special.name === 'Shi no Kage' && sk.passives.some((p) => p.type === 'disarmStrike'), 'Joui (Shi no Kage): especial Shi no Kage e Técnica Secreta (Desarmar) passiva');
  const mi = mas.abilities.find((a) => a.id === 'tomadoPeloOdio');
  ok(mi && mi.type === 'arenaCounterStance' && mi.iai && mi.rage && mi.rage.meleeBleed && !sk.abilities.some((a) => a.id === 'tomadoPeloOdio'), 'Joui mascarado: Tomado pelo Ódio é o iai (postura de saque que corta primeiro e acende o ódio); não existe na forma sem máscara');
  const kc = getForm('kian_calamidade');
  ok(kc.abilities.some((a) => a.type === 'abductBeam') && kc.abilities.find((a) => a.id === 'laminaMedo').dying && kc.abilities.find((a) => a.id === 'teletransporte').cooldown < get('kian').abilities.find((a) => a.id === 'teletransporte').cooldown, 'Kian de Calamidade: kit próprio (Suspender, Lâmina que deixa MORRENDO, Teletransporte sem esforço)');
  const rn = get('kian').abilities.find((a) => a.id === 'rejeitarNevoa');
  ok(rn && rn.conjure > 0 && rn.radius > 0, 'Kian: Rejeitar Névoa pelo cânone (conjuração contínua na área, vale contra todos)');
}
ok(mas.special.type === 'teleportStrike', 'Joui mascarado: especial de sombra (Execução das Sombras)');

// ---------------- Aghata ----------------
const vam = get('aghata');
ok(allStrikes(vam).every((s) => s.trail || s.anim === 'thrust'), 'Aghata: físico só com a faca');
ok(!vam.abilities.some((a) => a.name === 'Descarnar'), 'Aghata: Descarnar não aparece repetido (só no especial)');
ok(vam.abilities.some((a) => a.type === 'curseWeapon' && a.bleed), 'Aghata: Amaldiçoar Arma (Sangue) com sangramento');
ok(vam.special.name === 'Descarnar' && vam.special.type === 'ritual', 'Aghata: especial DESCARNAR');
ok(!JSON.stringify(vam).includes('Dança Carmesim'), 'Dança Carmesim removida');

// ---------------- Injustiça ----------------
const inj = get('gal_sal');
ok(allStrikes(inj).every((s) => s.heal < s.damage), 'Injustiça: Y < X em todos os golpes físicos');
const ex = computeDrain({ X: 100, Y: 60, dealt: 100, energyRatio: 1.5 });
ok(ex.heal === 60 && ex.energyRemoved === 90, `exemplo do documento: X=100, Y=60 → +${ex.heal} vida, −${ex.energyRemoved} energia`);
ok(computeDrain({ X: 100, Y: 120, dealt: 100 }).heal < 100, 'mesmo com Y configurado errado, nunca recupera mais que X');
const partial = computeDrain({ X: 100, Y: 60, dealt: 50 });
ok(partial.heal === 30 && partial.energyRemoved === 45, 'dano parcial reduz Y na mesma proporção');
ok(inj.ranged.name === 'Corrente de Captura' && inj.ranged.chain && inj.ranged.homing > 0 && inj.ranged.onHit.pull, 'Gal: □ Corrente de Captura (procura, prende e puxa)');
ok(inj.ranged.damage <= 30, `Corrente com dano inicial baixo (${inj.ranged.damage})`);
ok(allStrikes(inj).some((s) => s.chain), 'Injustiça: correntes aparecem nos golpes físicos');
ok(inj.defense && inj.defense.perfectBlock && inj.defense.perfectBlock.window <= 0.2, 'Injustiça: Bloqueio Perfeito com janela curta');
ok(inj.special.approach === 'chain' && inj.special.applyMeleePassives === false, 'Sentença com corrente; não aplica X/Y por padrão');

// ---------------- Kian ----------------
const des = get('kian');
const fistAnims = ['jab', 'cross', 'hook_l', 'hook_r', 'uppercut', 'heavy_punch', 'wave_punch', 'body_blow', 'dash_punch', 'shove', 'meteor_punch', 'flurry'];
ok(des.unarmed && allStrikes(des).every((s) => fistAnims.includes(s.anim) && !s.trail), 'Kian: físico só com punhos');
ok(BASE_ROSTER.every((c) => c.awakening && c.awakening.name && c.awakening.type), `todos com transformação/despertar na Barra de Transformação (faltam: ${BASE_ROSTER.filter((c) => !c.awakening).map((c) => c.id).join(', ') || 'nenhum'})`);
ok([...ROSTER, ...['diabo', 'fantasma', 'deus_morte'].map(getForm)].every((c) => GRAB_SCENES[c.id] && FINISHERS[GRAB_SCENES[c.id].fin.fx]), 'agarrão próprio (cena + finalizador) para todos, formas incluídas');
ok(des.special.type === 'erase' && des.special.unblockable && des.special.resistDamage > 0, 'Kian: especial Inexistir (indefensável, resiste com sanidade cheia)');
ok(!des.special.usesPerMatch && des.special.cooldownPerUse > 0 && !des.special.bonusUseOnTranscend, 'Kian: Inexistir sem limite de usos, mas cada uso aumenta a recarga do próximo');
ok(des.abilities.some((a) => a.type === 'levitation') && !des.abilities.some((a) => a.type === 'transcend'), 'Kian: Levitação no lugar da Transcendência');
ok(des.abilities.some((a) => a.type === 'blink' && a.cooldown > 0), 'Kian: Teletransporte com cooldown');
const fb = des.abilities.find((a) => a.type === 'fearBlade');
ok(fb && fb.cooldown >= 20, `Lâmina do Medo: manifestação temporária com cooldown alto (${fb && fb.cooldown}s)`);
ok(des.dodge.style !== 'inexistir', 'Inexistir não é mais esquiva');

// ---------------- Origem e elemento ----------------
ok(ROSTER.every((c) => c.origin && ELEMENTS[c.element]), 'todos com origem e elemento válidos');
ok(Object.entries(BEATS).every(([attack, defense]) => elementMultiplier(attack, defense, COMBAT.elements.advantage, COMBAT.elements.disadvantage) === 1.15
  && elementMultiplier(defense, attack, COMBAT.elements.advantage, COMBAT.elements.disadvantage) === 0.85)
  && elementMultiplier('medo', 'morte', COMBAT.elements.advantage, COMBAT.elements.disadvantage) === 1,
'ciclo elemental: vantagem de 15%, desvantagem de 15% e Medo neutro');
const energyVulnerable = { def: { weakTo: { energia: 1.5 } } };
const energyFighter = { def: { element: 'energia' } };
ok(weaknessMult(energyVulnerable, energyFighter, { kind: 'ranged' }) === 1.5
  && weaknessMult(energyVulnerable, energyFighter, { kind: 'ranged', element: 'conhecimento' }) === 1
  && weaknessMult(energyVulnerable, energyFighter, { kind: 'melee' }) === 1,
'fraqueza à Energia: respeita elemento explícito e não transforma golpes físicos em Energia');
ok(get('joui').origin === 'Ordo Realitas' && get('joui').element === 'conhecimento', 'Joui Jouki: Ordo Realitas (Conhecimento)');
ok(get('xande').element === 'conhecimento', 'Xande: afinidade com Conhecimento');
ok(get('verissimo').element === 'medo', 'Senhor Veríssimo: afinidade com Medo');

// ---------------- Cânone e mecânicas (TODO 2026-10-01) ----------------
ok(pas('kian', 'precognition') && abil('kian', 'rejectMist'), 'Kian: Precognição + Rejeitar Névoa');
ok(get('kian').melee.strikes.reduce((n, s) => n + s.damage, 0) <= 215, 'Kian: combo reduzido (≤ 215)');
ok(new Set(get('kian').abilities.map((a) => a.id)).size === get('kian').abilities.length, 'Kian: habilidades sem id repetido');
ok(pas('kaiser', 'resistant') && abil('kaiser', 'flowerRain') && get('kaiser').special.area === 5, 'Kaiser: Resistente, Acácia, Cinerária em 5 m');
// RB + LT (mod+dodge): todo personagem tem um golpe nesse comando
ok(BASE_ROSTER.every((c) => (c.abilities || []).some((a) => a.input === 'carga+dodge')), 'todos têm habilidade em △ + L2 (Y + LT)');
ok(abil('kaiser', 'sharedSight') && abil('kaiser', 'cursedShots') && pas('kaiser', 'elementalAffinity') && get('kaiser').special.flowerStorm, 'Kaiser: Sentir Através (visão compartilhada), Balas Amaldiçoadas, Afinidade Elemental e Cinerária com tempestade de Acácia');
ok(abil('arthur', 'hatredTemple') && abil('arthur', 'bloodParalysis'), 'Arthur: Templo do Ódio + Dystopia');
ok(pas('joui', 'decepar') && get('joui').melee.strikes.slice(0, -1).every((s) => s.range <= 2.2), 'Joui: Decepar, sequência com alcance ≤ 2,2 m');
ok(pas('aghata', 'bloodNecklace'), 'Agatha: Colar Banhado em Sangue');
ok(pas('raziel', 'extraTurn'), 'Raziel: Turno Extra (o finalizador abre a ação extra)');
ok(get('raziel').passives.some((p) => p.type === 'elementalAffinity' && p.element === 'sangue' && p.resist < 1), 'Raziel: Afinidade com Sangue (rituais de Sangue mais fortes, resiste a Sangue)');
ok(pas('gal_sal', 'bulletDodge') && abil('gal_sal', 'sparkTeleport'), 'Gal: Desviar de Balas + Teletransporte');
const mods = (c) => (c.abilities || []).filter((a) => a.input.startsWith('block+') || a.input.startsWith('carga+')).map((a) => a.input);
ok(ROSTER.every((c) => new Set(mods(c)).size === mods(c).length), 'nenhum R1 + botão repetido no mesmo personagem');
ok(COMBAT.comboScaling[0] === 1 && COMBAT.comboScaling.at(-1) >= 0.5 && COMBAT.substitution && COMBAT.grabTech && COMBAT.storm && !COMBAT.awaken, 'escala de combo, substituição, escape do agarrão e Barra de Transformação configurados (sem Transcender)');

// ---------------- Arnaldo Fritz → O Anfitrião, Senhor Veríssimo ----------------
const arn = get('arnaldo');
const anf = getForm('anfitriao');
ok(arn && arn.element === 'energia', 'Arnaldo Fritz: afinidade com Energia');
const ver = get('verissimo');
ok(arn && arn.awakening.type === 'maskTransform' && arn.awakening.scene === 'watch' && arn.awakening.form === 'anfitriao' && anf && anf.baseId === 'arnaldo', 'Arnaldo: Transformação pelo relógio de bolso (Relíquia) → O Anfitrião');
ok(arn && arn.ranged.onHit.pull && arn.ranged.variants.back.launch && arn.abilities.some((a) => a.type === 'dashStrike' && a.guardBreak), 'Arnaldo: Emissor de Pulsos (atrai / ← afasta) e Finta Teatral que quebra a defesa');
ok(arn && arn.passives.some((p) => p.type === 'actorScene') && arn.abilities.some((a) => a.type === 'arnStance' && a.lockIds.includes('fintaTeatral')) && arn.abilities.some((a) => a.type === 'rehearsedFall') && arn.abilities.find((a) => a.id === 'fintaTeatral').opensScene && arn.melee.back.opensScene, 'Arnaldo (v6.5.0): passiva Ator (Cena → Ato Final), postura Ator/Aniquilador e Ensaio Geral (queda de mentira)');
{
  const gai = get('gaius');
  ok(gai && gai.abilities.some((a) => a.type === 'nullWindow' && a.window <= 1) && gai.abilities.some((a) => a.type === 'formation') && gai.passives.some((p) => p.type === 'veteranGrit') && gai.passives.some((p) => p.type === 'sonOfPain'), 'Gaius (v6.5.0): Anular como janela de anulação, Formação (rebate tiros de frente) e passiva Veterano');
}
ok(anf && anf.name === 'O ANFITRIÃO' && anf.special.type === 'hostGame' && anf.special.minDamage >= 150 && anf.special.maxDamage <= 320 && anf.abilities.some((a) => a.type === 'chaosRule') && anf.ranged.chaosShot && ['chaosWhip', 'familyTradition', 'hostAudience', 'hostButton', 'orphanGame', 'hostClones', 'hostDistortion', 'hostTime'].every((t) => anf.abilities.some((a) => a.type === t)) && anf.passives.some((p) => p.type === 'chronoSense'), 'Anfitrião: kit novo — Jogo do Anfitrião (200–300), Regra do Caos, Disparo do Caos (8 cores), Chicotada, Tradição, Plateia, Botão, Orfanato, Multiplicação, Distorção, Tempo e Percepção Anacrônica');
ok(anf && !anf.abilities.some((a) => arn.abilities.some((b) => b.id === a.id)) && anf.melee.name !== arn.melee.name, 'Anfitrião: nada do kit da forma base continua');
ok(ver && ver.passives.some((p) => p.type === 'verissimoSecret') && ver.abilities.some((a) => a.extraHit) && ver.melee.back.counter && ver.defense.perfectBlock.window > COMBAT.block.perfect.window, 'Veríssimo: Segredo de Veríssimo, Inteligência Estratégica (corte extra), Guarda do Comandante e Bloqueio Perfeito maior');
ok(GRAB_SCENES.anfitriao && GRAB_SCENES.arnaldo && GRAB_SCENES.verissimo, 'Arnaldo, Anfitrião e Veríssimo com agarrão próprio');

// ---------------- Cenários: sem frestas entre retângulos andáveis ----------------
// Onde dois retângulos se encontram, a sobreposição tem que passar do diâmetro do corpo; senão o lutador trava.
for (const cfg of Object.values(ARENA_CFGS)) {
  const rects = cfg && cfg.bounds && cfg.bounds.rects;
  if (!rects) continue;
  const need = COMBAT.bodyRadius * 2 + 0.2;
  let worst = Infinity;
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i]; const b = rects[j];
    const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
    const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
    if (ox < 0 || oz < 0) continue; // não se encostam
    worst = Math.min(worst, Math.max(Math.min(ox, oz), 0));
  }
  ok(worst === Infinity || worst >= need, `${cfg.name}: retângulos andáveis sem frestas (sobreposição mínima ${worst === Infinity ? '—' : worst.toFixed(2)} m)`);
}

// ---------------- Dante ----------------
const dan = get('dante');
ok(dan && dan.origin === 'Ordo Realitas' && dan.element === 'morte', 'Dante: Ordo Realitas, Morte');
ok(dan && dan.ranged.name === 'Decadenza' && dan.ranged.type === 'decadence' && dan.ranged.decay, 'Dante: □ Decadenza = a Decadência (espirais que apertam, decadência contínua)');
ok(dan && ['shuffle', 'lodoTentacles', 'agingHeal'].every((t) => dan.abilities.some((a) => a.type === t)), 'Dante: Trinitá (Embaralhar), Tentáculos de Lodo e Paradiso (Cicatrização)');
{
  const ab = getForm('dante_aberto');
  const tri = dan && dan.abilities.find((a) => a.id === 'trinita');
  const triA = ab && ab.abilities.find((a) => a.id === 'trinita');
  ok(tri && tri.fight && dan.awakening.type === 'maskTransform' && dan.awakening.scene === 'eyes' && dan.awakening.form === 'dante_aberto', 'Dante: as cópias do Trinitá lutam; a Transformação é Olhos Abertos (a cena dos olhos, forma dante_aberto)');
  ok(ab && ab.model === 'dante_aberto' && ['paradox', 'echoPain', 'decadence', 'agingHeal', 'lodoTentacles'].every((t) => ab.abilities.some((a) => a.type === t)) && triA && triA.copies === 4 && triA.recast
    && ab.abilities.find((a) => a.type === 'agingHeal').heal > 0 && ab.ranged.fromMouth && ab.ranged.variants.back.ability === 'rotura' && ab.special.ranged && ab.passives.some((p) => p.type === 'deathMarked'),
  'Dante de Olhos Abertos: Decadência pela boca, Trinitá Aprimorado (4 cópias + troca de lugar), Paradoxo, Eco Espiral, Paradiso mais forte, Rotura no ← + □, a Marionete com os Fios do Luto e Marcado pela Morte');
}
ok(dan && dan.special.type === 'marionette' && dan.special.duration <= 30 && dan.special.cooldown >= 30, 'Dante: especial Invocação da Marionete (NPC por tempo limitado, recarga alta)');
ok(dan && allStrikes(dan).every((s) => !s.weapon), 'Dante: sem armas');

// ---------------- Erin Parker e Aguiar
const eri = get('erin');
const agu = get('aguiar');
ok(eri && eri.origin === 'Ordo Realitas' && eri.ranged.name.startsWith('Escopeta') && eri.ranged.count > 1, 'Erin: Ordo Realitas, □ escopeta calibre 12 (leque de chumbo)');
// v6.5.0: as granadas estão no Cinto de Granadas (uma habilidade, três munições)
{ const belt = eri && eri.abilities.find((a) => a.type === 'grenadeBelt');
  ok(belt && ['Supernova', 'Nebulosa', 'Luz'].every((n) => belt.grenades.some((g) => g.name === n && g.charges > 0 && g.projectile && g.projectile.explode)), 'Erin: Cinto com Supernova, Nebulosa e Luz (cargas próprias, explodem em área)'); }
ok(eri && eri.abilities.some((a) => a.type === 'blessing') && eri.abilities.some((a) => a.id === 'blackHole'), 'Erin: rituais Bênção Maldita e Black Hole');
ok(eri && pas('erin', 'electricAmulet') && eri.special.type === 'supernova', 'Erin: Amuleto Elétrico e especial Supernova (escopeta + granada)');
ok(agu && agu.origin === 'Mascarados' && agu.element === 'intencao', 'Aguiar: Mascarados (Intenção: tocou a Coroa)');
ok(agu && agu.melee.name.includes('Machado') && agu.melee.strikes.at(-1).bleed, 'Aguiar: machado do Mutilador (o finalizador faz sangrar)');
ok(agu && ['heavyBlow', 'bearTrap', 'predatorScent', 'huntingDog'].every((t) => agu.abilities.some((a) => a.type === t)) && !agu.abilities.some((a) => a.type === 'maskForm') && !agu.special.prepare?.showProp, 'Aguiar: Ataque Especial, Armadilha de Urso, Predador de Sangue e Cães de Caça (sem a máscara no kit nem no especial)');
{
  const { getForm } = await import('../src/characters/forms/index.js');
  const mut = getForm('aguiar_mutilador');
  ok(agu.awakening.type === 'maskTransform' && agu.awakening.form === 'aguiar_mutilador' && mut && mut.baseId === 'aguiar' && mut.melee.strikes.every((s) => s.bleed) && mut.abilities.some((a) => a.name === 'Ataque Mutilador') && mut.abilities.some((a) => a.name === 'Predador Perfeito'), 'Aguiar: a máscara do Mutilador Noturno só na Transformação (Ataque Mutilador, Predador Perfeito, todo golpe sangra)');
  const caos = getForm('erin_caos');
  ok(eri.awakening.type === 'maskTransform' && eri.awakening.form === 'erin_caos' && caos && caos.special.type === 'kamikaze' && caos.special.damage >= 400 && !caos.abilities.some((a) => a.id === 'blackHole'), 'Erin: Transformação Em Nome do Caos (máscara de gás) com o especial que se explode');
}
ok(agu && pas('aguiar', 'sonOfPain'), 'Aguiar: Filho da Dor');
const lab = get('labirinto');
const xan = get('xande');
ok(lab && lab.origin === 'Mascarados' && lab.melee.name === 'A Antena' && lab.ranged.name === 'Rajada Caótica', 'Labirinto: Mascarados, A Antena e Rajada Caótica');
ok(lab && ['mentalMaze', 'predatorScent', 'blessing'].every((t) => abil('labirinto', t)) && !abil('labirinto', 'helmetForm') && !abil('labirinto', 'consumeMoment') && lab.special.type === 'abyssMaze', 'Labirinto: Labirinto Mental, Mapa Sanguíneo, Capturar Momento (sem o capacete no kit) e especial do labirinto');
{
  const { getForm } = await import('../src/characters/forms/index.js');
  const elmo = getForm('labirinto_elmo');
  ok(lab.awakening.type === 'maskTransform' && lab.awakening.form === 'labirinto_elmo' && elmo && elmo.baseId === 'labirinto' && ['mentalMaze', 'consumeMoment', 'chaosStorm', 'predatorScent'].every((t) => elmo.abilities.some((a) => a.type === t)) && elmo.ranged.name === 'Tempestade Caótica', 'Labirinto: o Capacete do ??? só na Transformação (Tempestade Caótica, Labirinto Abissal, Consumir Momento, Revelação Sanguínea)');
}
ok(xan && xan.origin === 'Os Cinco' && xan.melee.name.includes('Taco') && xan.ranged.boomerang, 'Xande: Os Cinco, taco com arame farpado e Skate Caótico que volta');
ok(xan && ['curseWeapon', 'polarize', 'noiseScreen', 'deadlySpeedTrail', 'agingHeal'].every((t) => abil('xande', t)) && pas('xande', 'paranormalGladiator'), 'Xande: Amaldiçoar Arma, Polarização Caótica, Tela de Ruído, Velocidade Mortal, Gladiador Paranormal');
const fer = get('ferreiro');
ok(fer && fer.special.type === 'cinematicCombo' && fer.awakening.type === 'santoPact' && fer.awakening.immediate && fer.awakening.form === 'deus_morte' && fer.melee.name === 'Espada Consumidora', 'Ferreiro: especial Consumir; o Pacto do Santo (Deus da Morte) é a transformação da Barra de Transformação');
{
  const { getForm } = await import('../src/characters/forms/index.js');
  const deus = getForm('deus_morte');
  ok(!getForm('miguel_luzidio') && getForm('deus_morte').baseId === 'ferreiro', 'sem a forma humana do Miguel: Ferreiro → Deus da Morte');
  ok(deus && deus.hpBar && deus.stats.size === 2 && deus.weakTo.fire > 1 && deus.weakTo.energia > 1 && deus.regen && deus.poise, 'Deus da Morte: barra de Portador, 2x maior, fraco contra fogo e Energia, regenera e não fica preso em combo');
  ok(deus && ['timelockGrab', 'deadHands', 'timeWarp'].every((t) => deus.abilities.some((a) => a.type === t)), 'Deus da Morte: Espiral Descendente, Controlar Mortos, Senhor do Tempo');
}
const jua = get('juan');
ok(jua && jua.element === 'sangue' && getForm('juan_odio').element === 'intencao' && ['ritualCuts', 'command', 'bloodLink', 'heavyProtection'].every((t) => abil('juan', t)) && pas('juan', 'lifesteal') && jua.special.type === 'cinematicCombo' && jua.special.hits.some((h) => h.bleed) && jua.awakening.type === 'maskTransform' && jua.awakening.scene === 'hate' && jua.awakening.form === 'juan_odio' && getForm('juan_odio').awakening.type === 'devilPact' && getForm('juan_odio').awakening.form === 'diabo' && getForm('juan_odio').awakening.chain && !getForm('juan_odio').awakening.duration, 'Juan: Descarnar, Perturbação, Vínculo de Sangue, Armadura de Sangue, Faca Predadora, especial Hemorragia Severa o Ódio do Diabo e, dentro dele, o Renascimento (Diabo) pela Barra de Transformação');
{
  const { getForm } = await import('../src/characters/forms/index.js');
  const dia = getForm('diabo');
  ok(dia && dia.regen && ['veinChains', 'devilHate', 'bloodTransport', 'summonBlood', 'bloodGeysers'].every((t) => dia.abilities.some((a) => a.type === t)) && dia.special.type === 'devilDeal' && dia.melee.strikes.every((x) => x.bleed) && dia.regen.low && dia.passives.some((p) => p.type === 'hatesElement' && p.element === 'conhecimento'), 'Diabo (Portador do Trono): Veias de Sangue, Ódio do Diabo (no alvo), Transportar pelo Sangue (arrasta), Senhor do Sangue, Sangue nos Arredores, Amaldiçoar Arma, Regeneração (mais forte ferido), Pacto e ódio ao Conhecimento');
  ok(dia && dia.ranged.visual === 'bloodSpear' && dia.ranged.pool && dia.ranged.onHit.impale && ['forward', 'side', 'back'].every((k) => dia.ranged.variants[k]), 'Diabo: Lança de Sangue empala, deixa poça e tem 3 variações (frente, lados, trás)');
}
const lir = get('lirio');
ok(lir && lir.origin === 'Os Cinco' && lir.melee.name === 'Leonora' && lir.stats.moveSpeed < Math.min(...BASE_ROSTER.filter((c) => c.id !== 'lirio').map((c) => c.stats.moveSpeed)), 'Lírio: Os Cinco, Leonora e o mais lento do elenco');
ok(lir && ['heavyBlow', 'throwProjectile', 'bloodBind', 'curseWeapon', 'heavyProtection'].every((t) => abil('lirio', t)) && !abil('lirio', 'caiDentro') && ['ironBlood', 'thickSkin', 'heavyHand'].every((t) => pas('lirio', t)), 'Lírio: Golpe Pesado, Puxão das Magras (sem Cai Dentro), Amarras de Sangue, Leonora Amaldiçoada, Proteção Pesada + Sangue de Ferro, Casca Grossa, Mão Pesada');
ok(lir && lir.melee.ground && lir.melee.ground.otg && lir.melee.strikes.some((s) => s.armor) && lir.assistAuto && lir.grip.twoHand, 'Lírio: golpe no chão, resistência em golpes pesados, Cai Dentro automático na equipe e Leonora com as duas mãos');
const dara = get('dara');
ok(dara && dara.origin === 'Os Cinco' && dara.element === 'transmissao', 'Dara: elemento Transmissão');
ok(abil('celestine', 'codeWhisper') && !abil('celestine', 'selfBuff') && pas('celestine', 'endorphinRush') && pas('celestine', 'nothingPersonal'), 'Celestine: Código troca os botões, Endorfina passiva, Nada Pessoal');
// o dono (2026-11-20): "chico, lirio, guizo, também são de transmissão" (os rituais seguem com o próprio elemento)
ok(['dara', 'chico', 'lirio', 'guizo'].every((id) => get(id) && get(id).element === 'transmissao'), 'Os Cinco: Dara, Chico, Lírio e Guizo de Transmissão');
{
  // as submetralhadoras do cânone (wiki, Arsenal de cada um) são o □; o que era □ virou habilidade
  const chico = get('chico');
  const smg = (c) => c.ranged.type === 'projectile' && c.ranged.showProp === 'smg' && c.ranged.visual === 'bullet' && c.ranged.count * c.ranged.damage <= 45;
  ok(dara && smg(dara) && dara.abilities.some((a) => a.id === 'lanternaUV' && a.type === 'photoFlash' && a.input === 'carga+ranged'), 'Dara: □ Submetralhadora (rajada ≤ 45) e Lanterna UV no △ + □');
  ok(chico && smg(chico) && chico.ranged.name === 'Mac-10' && chico.abilities.some((a) => a.id === 'pulsoScanner' && a.type === 'scannerMine' && a.input === 'block+jump'), 'Chico: □ Mac-10 (rajada ≤ 45) e Pulso do Scanner (mina) no R2 + ×');
  ok(chico.abilities.some((a) => a.type === 'energyScan') && get('dara').abilities.some((a) => a.type === 'paramedic' && a.guard) && get('dara').passives.some((p) => p.type === 'dedicacao') && get('morato').abilities.some((a) => a.type === 'suppressFire' && a.overheatCooldown) && get('morato').passives.some((p) => p.type === 'frontLine'), 'Os Cinco (v6.5.0): Paramédico protege, Dedicação passiva, mina e Scanner do Chico, Supressão e Linha de Frente passiva do Morato');
  const inputs = (c) => c.abilities.map((a) => a.input);
  ok([dara, chico].every((c) => new Set(inputs(c)).size === inputs(c).length), 'Dara e Chico: sem dois comandos iguais');
}

// ---------------- V2.3: combos verticais ----------------
ok(ROSTER.every((c) => c.melee.up && c.melee.up.launcher && c.melee.up.finisher === 'launchHigh'), 'todos com ↑ + ○ (lançador próprio)');
ok(ROSTER.every((c) => c.melee.down && c.melee.down.finisher === 'knockdown'), 'todos com ↓ + ○ (derruba)');
ok(COMBAT.down && COMBAT.down.lie > 0 && COMBAT.airCombo.maxHits <= 4, 'queda com recuperação e combo aéreo limitado');

// ---------------- Regras gerais V2.1 ----------------
ok(COMBAT.grab && COMBAT.grab.range < 2 && COMBAT.grab.damage > 0, 'agarrão (Defesa + ○): curta distância');
ok(!COMBAT.powered && ROSTER.every((c) => !(c.abilities || []).some((a) => a.input.startsWith('mod+'))), 'habilidades em △ + ○/□/L2 e R2 + △/× (sem versões fortes, sem R1 modificador)');

// ---------------- V3.22: invocações (Mananciais, hordas do Diabo, Existido de Morte, bichos da ilha) e o Shhh sem rastro ----------------
{
  const fer = get('ferreiro').abilities.find((a) => a.type === 'summonMananciais');
  ok(fer && fer.count === 3 && fer.strikes.every((s) => CLIPS[s.anim]) && CLIPS.man_idle && CLIPS.man_run, 'Ferreiro: Chamar os Mananciais (3, com animações man_*)');
  const hordes = (def) => def.abilities.find((a) => a.type === 'summonBlood').hordes;
  ok(hordes(get('o_diabo')).every((h) => h.length <= 2 && !h.includes('strong')) && ['felino', 'arara'].every((k) => hordes(get('o_diabo')).some((h) => h.includes(k))), 'O Diabo: Senhor do Sangue com 1 ou 2 criaturas pequenas (zumbi, felino ou arara)');
  ok(hordes(getForm('diabo')).every((h) => h.includes('strong') && h.length >= 2), 'Portador do Trono: o zumbi grande sempre com as criaturas pequenas');
  const [od, pt] = [get('o_diabo'), get('diabo')];
  ok(pt && pt.skinOf === 'o_diabo' && pt.name !== od.name && pt.model !== od.model && pt.abilities === od.abilities && pt.special === od.special && pt.stats === od.stats && getForm('diabo').abilities !== od.abilities, 'O Diabo ⇄ Portador do Trono: skins do mesmo personagem (mesmo kit, nome e modelo próprios)');
  const car = getForm('deus_morte').abilities.find((a) => a.type === 'summonExistido');
  ok(car && car.hp < COMBAT.maxHealth / 2, 'Deus da Morte: invoca um Existido de Morte (só um; bem mais fraco que um lutador)');
  const bic = get('amigo').abilities.find((a) => a.type === 'summonInkBeasts');
  ok(bic && bic.packs.length && bic.packs.every((p) => p.every((k) => ['javali', 'cao'].includes(k))), 'Amigo Imaginário: Bichos da Ilha (javalis e cães infectados pela Tinta)');
  const sh = get('jae').abilities.find((a) => a.id === 'shhh');
  ok(sh && sh.noLock, 'Jae: Shhh... sem rastro (especiais que grudam e projéteis teleguiados não a acham)');
  ok(COMBAT.roundTime >= 150, 'tempo do round cabe na vida de 1500');
}

// ---------------- REFERÊNCIAS DOS KITS: todo tipo de habilidade/especial/transformação e todo som usado existem ----------------
{
  await import('../src/combat/Fighter.js'); // carrega o registro inteiro na mesma ordem do jogo (sem import circular)
  const { ABILITY_TYPES } = await import('../src/combat/abilities.js');
  const { SPECIALS } = await import('../src/combat/specials/index.js');
  const { SOUND_NAMES } = await import('../src/audio/AudioManager.js');
  const sounds = SOUND_NAMES();
  const RANGED_BUILTIN = ['projectile', 'counter', 'beam'];
  const badType = [];
  const badSound = new Set();
  const walk = (o, owner) => {
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string' && /^(sound|hitSound|startSound|shotSound|endSound)$/.test(k) && !sounds.has(v)) badSound.add(`${owner}: ${v}`);
      else if (v && typeof v === 'object') walk(v, owner);
    }
  };
  for (const c of [...ROSTER, ...Object.values(FORMS)]) {
    for (const a of c.abilities || []) if (!ABILITY_TYPES[a.type]) badType.push(`${c.id}: ${a.name} (${a.type})`);
    if (c.ranged && c.ranged.type && !RANGED_BUILTIN.includes(c.ranged.type) && !ABILITY_TYPES[c.ranged.type]) badType.push(`${c.id}: □ ${c.ranged.name} (${c.ranged.type})`);
    if (c.special && !SPECIALS[c.special.type]) badType.push(`${c.id}: especial ${c.special.name} (${c.special.type})`);
    if (c.awakening && !SPECIALS[c.awakening.type]) badType.push(`${c.id}: transformação ${c.awakening.name} (${c.awakening.type})`);
    walk({ melee: c.melee, ranged: c.ranged, abilities: c.abilities, special: c.special, awakening: c.awakening }, c.id);
  }
  ok(!badType.length, `todo tipo de habilidade, especial e transformação existe${badType.length ? ': ' + badType.join(', ') : ''}`);
  ok(!badSound.size, `todo som usado nos kits existe${badSound.size ? ': ' + [...badSound].join(', ') : ''}`);
}

// ---------------- RITUAIS COMPARTILHADOS: o mesmo ritual do cânone funciona igual em quem o tiver (a versão mais nova) ----
{
  const SHARED = { 'Decad': 'decadence', 'Embaralhar': 'shuffle', 'Cicatriza': 'agingHeal', 'Velocidade Mortal': 'deadlySpeedTrail', 'Amaldiçoar Arma': 'curseWeapon', 'Leonora Amaldiçoada': 'curseWeapon' };
  const bad = [];
  for (const c of ROSTER) {
    for (const a of [c.ranged, ...(c.abilities || [])]) {
      for (const [k, t] of Object.entries(SHARED)) if (a && a.name && a.name.startsWith(k) && a.type !== t) bad.push(`${c.id}: ${a.name} (${a.type})`);
    }
  }
  const curses = ROSTER.flatMap((c) => (c.abilities || []).filter((a) => a.type === 'curseWeapon' && /Sangue|Amaldiçoar Arma/.test(a.name)));
  ok(!bad.length && curses.every((a) => a.energyCost === 20 && a.cooldown === 18 && a.duration === 8 && ((a.element && a.element !== 'sangue') || (a.bleed && a.bleed.dps === 4))), `rituais compartilhados na mesma versão (Decadência, Embaralhar, Cicatrização, Velocidade Mortal, Amaldiçoar Arma)${bad.length ? ': ' + bad.join(', ') : ''}`);
}

// ---------------- Cristopher "Cris" Cohen (Ordo Realitas, OSNF) ----------------
{
  const cr = get('cristopher');
  const ab = (t) => cr.abilities.find((a) => a.type === t);
  ok(cr && cr.origin === 'Ordo Realitas' && cr.element === 'sangue' && cr.melee.strikes.at(-1).anim === 'spin_kick' && cr.ranged.type === 'dashStrike' && cr.ranged.guardCrush,
    'Cristopher: Ordo Realitas (Sangue), de punhos, fecha com o chute giratório e o □ Cena de Ação (mergulho que quebra a defesa)');
  ok(ab('arenaGrab') && ab('stuntCar') && ab('stuntCar').damage > 0 && !ab('healOverTime') && cr.passives.some((p) => p.type === 'stuntFall') && ab('heavyProtection') && cr.passives.some((p) => p.type === 'thickSkin'),
    'Cristopher: Suplex de Dublê, Direção Avançada (o carro), Levanta Grandão! (passiva de queda ensaiada), A Muralha e o Couro de Dublê');
  ok(cr.special.name === 'Por Você, Filho!' && cr.awakening.type === 'awakenMode' && cr.awakening.name === 'Último Sacrifício' && cr.awakening.drain > 0 && cr.awakening.drainFloor >= 1 && cr.awakening.lowHealth && cr.awakening.lowHealth.max > cr.awakening.lowHealth.min,
    'Cristopher: especial Por Você, Filho! e a Transformação Último Sacrifício (quanto menos vida, mais força física; a vida escoa sem matar sozinha)');
}

// ---------------- Cristino (Transtornados, Hexatombe) ----------------
{
  const cri = get('cristino');
  const ab = (t) => cri.abilities.find((a) => a.type === t);
  ok(cri && cri.origin === 'Transtornados' && cri.element === 'intencao' && cri.melee.name === 'Peixeira' && cri.ranged.name === 'Espingarda Socadeira' && cri.ranged.ignitesLanterns && cri.ranged.cooldown >= 3,
    'Cristino: Transtornados (Sangue), Peixeira e a Socadeira (recarga longa, o tiro detona os lampiões)');
  ok(ab('lanternThrow') && ab('lanternThrow').fire && ab('lanternTrap') && ab('lanternTrap').max === 3 && ab('teleportBehind') && ab('teleportBehind').rope && ab('heavyBlow') && ab('heavyBlow').bleed && ab('heavyBlow').downBonus > 1,
    'Cristino: Lampião Explosivo (fogo no chão), Trilha de Lampiões (até 3), Corda do Telhado e Decepar (sangra; mais fundo em quem está preso)');
  ok(ab('heavyBlow').noHeal >= 8 && ab('heavyBlow').noHeal <= 15 && ab('heavyBlow').track && ab('heavyBlow').impact <= 0.32,
    'Cristino: Decepar acerta fácil (rápido, vira para o alvo) e deixa a FERIDA ABERTA (8 a 15 s sem cura)');
  const des = getForm('cristino_desertor');
  ok(cri.special.type === 'lanternCount' && cri.awakening.form === 'cristino_desertor' && des && des.ranged.name === 'Rifle' && des.passives.some((p) => p.type === 'precognition'),
    'Cristino: especial Odeio Gente Barulhenta e a Transformação Tocado pela Coroa (Desertor: rifle e a Intenção)');
}

// ---------------- Nubi (Escriptas) ----------------
{
  const nb = get('nubi');
  const ab = (t) => nb.abilities.find((a) => a.type === t);
  ok(nb && nb.origin === 'Escriptas' && nb.element === 'morte' && nb.melee.name === 'Bengala Ritualística' && nb.ranged.visual === 'lodoMass' && nb.dodge.style === 'calm',
    'Nubi: Escriptas (Morte), Bengala Ritualística, Lodo da Morte e a esquiva calma');
  ok(ab('calmEvade') && ab('calmEvade').input === 'carga+dodge' && ab('calmEvade').window <= 0.5 && ab('decadence') && ab('timeWarp') && ab('timeWarp').duration <= 3,
    'Nubi: Desvio Imperturbável (janela curta, não automático), Decadência e Ritual de Drenagem (lentidão curta)');
  ok(nb.special.type === 'sphinx' && nb.special.name === 'Carniçal da Esfinge' && nb.awakening.type === 'awakenMode',
    'Nubi: especial Carniçal da Esfinge e a Transformação Afinidade com a Morte (sem trocar de modelo)');
  const qs = new Set(RIDDLES.map((r) => r.q));
  ok(RIDDLES.length >= 40 && qs.size === RIDDLES.length && RIDDLES.every((r) => r.a && r.w.length === 3 && !r.w.includes(r.a) && new Set(r.w).size === 3),
    `Esfinge: ${RIDDLES.length} enigmas diferentes, cada um com 1 resposta certa e 3 erradas distintas`);
}

// ---------------- Velisar e Zéfero (Vampiros, Hexatombe) ----------------
{
  const vel = get('velisar');
  const zef = get('zefero');
  const ab = (c, t) => c.abilities.find((a) => a.type === t);
  ok(vel && vel.origin === 'Vampiros' && vel.element === 'sangue' && ab(vel, 'morbidGaze') && ab(vel, 'bloodTrap') && ab(vel, 'vampireBite') && ab(vel, 'dashStrike')
    && vel.special.name === 'O Beijo Sangrento' && vel.awakening.name === 'Lorde Ruthven',
    'Velisar: Olhar da Curiosidade Mórbida, Armadilha Sanguinária, Sugar o Sangue, Voo do Vampiro, O Beijo Sangrento e Lorde Ruthven');
  ok(zef && zef.origin === 'Vampiros' && zef.ranged.type === 'dashStrike' && ab(zef, 'vampireBite') && ab(zef, 'command') && ab(zef, 'selfBuff') && ab(zef, 'predatorScent')
    && zef.passives.some((p) => p.type === 'devour') && zef.special.name === 'Espécime' && zef.awakening.name === 'Sem Coleira',
    'Zéfero: Bote, Mordida Faminta, Rosnado, Solto da Corrente, Faro de Sangue, Devorar, Espécime e Sem Coleira');
}
// ---------------- Alvira (Vampiros, Hexatombe) ----------------
{
  const alv = get('alvira');
  const ab = (t) => alv.abilities.find((a) => a.type === t);
  ok(alv && alv.origin === 'Vampiros' && alv.element === 'sangue' && alv.melee.name === 'Cajado da Cruz de Sangue' && alv.ranged.name === 'Hastes de Metal' && alv.ranged.count === 2,
    'Alvira: Vampiros (Sangue), Cajado da Cruz de Sangue e Hastes de Metal no □');
  ok(ab('mindControl') && ab('vampirismo') && ab('healOverTime') && ab('command') && alv.passives.some((p) => p.type === 'lifesteal'),
    'Alvira: Titereira de Sangue (marionete), Vampirismo, Bolsa do Sangue, O Sino e roubo de vida passivo');
  ok(alv.special.name === 'Absolvição' && alv.awakening.name === 'O Sino Tocou' && alv.awakening.type === 'awakenMode',
    'Alvira: especial Absolvição e a Transformação O Sino Tocou');
}
// os especiais PRÓPRIOS dos vampiros (v5.31.0): cada um com a sua cena, nenhum genérico
{
  const want = { alvira: 'bellAbsolution', velisar: 'silentFilm', zefero: 'specimenHunt' };
  const reg = readFileSync(new URL('../src/combat/specials/index.js', import.meta.url), 'utf8');
  ok(Object.entries(want).every(([id, t]) => get(id) && get(id).special.type === t && (reg.includes(` ${t},`) || reg.includes(` ${t} }`))),
    'Vampiros: especiais próprios — Alvira (Absolvição do Sino), Velisar (Cinema Mudo), Zéfero (Caça ao Espécime)');
}

// ---------------- os .glb vão COMPRIMIDOS (npm run optimize) ----------------
// quem sai pelo Blender aberto (tools/blender/mcp_run.py) já escapou do compressor: 59 arquivos, 98 MB a mais (2026-12-25)
{
  const cru = ['models', 'npcs', 'arenas'].flatMap((d) => readdirSync(new URL(`../public/${d}/`, import.meta.url)).filter((f) => f.endsWith('.glb')).map((f) => [`${d}/${f}`, readFileSync(new URL(`../public/${d}/${f}`, import.meta.url))]))
    .filter(([, b]) => !b.subarray(20, 20 + b.readUInt32LE(12)).includes('EXT_meshopt_compression')).map(([f]) => f);
  ok(!cru.length, `Modelos e cenários comprimidos (npm run optimize)${cru.length ? `: falta ${cru.join(', ')}` : ''}`);
}

console.log(fails ? `\n${fails} verificação(ões) falharam.` : '\nTudo certo.');
process.exit(fails ? 1 : 0);

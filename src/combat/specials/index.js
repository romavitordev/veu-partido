import { mistField } from './mistField.js';
import { cinematicCombo } from './cinematicCombo.js';
import { bellHunt } from './mostoSpecials.js';
import { chaosRide } from './xandeSpecials.js';
import { caitoFinale, damirConfession } from './sacrificeSpecials.js';
import { teleportStrike } from './teleportStrike.js';
import { ritual } from './ritual.js';
import { erase } from './erase.js';
import { marionette } from './marionette.js';
import { supernova } from './supernova.js';
import { abyssMaze } from './abyssMaze.js';
import { santoPact } from './santoPact.js';
import { devilPact } from './devilPact.js';
import { devilDeal } from './devilDeal.js';
import { ghostBands } from './ghostBands.js';
import { spiralSnipe } from './spiralSnipe.js';
import { eliteShot } from './eliteShot.js';
import { headshot } from './headshot.js';
import { awakenMode } from './awakenMode.js';
import { realityRewrite } from './realityRewrite.js';
import { ageGrab } from './ageGrab.js';
import { maskTransform } from './maskTransform.js';
import { kamikaze } from './kamikaze.js';
import { hostGame } from './hostGame.js';
import { actFinal } from './actFinal.js';
import { mindTorture } from './mindTorture.js';
import { inkRequiem } from './inkRequiem.js';
import { lanternCount } from './lanternCount.js';
import { sphinx } from './sphinx.js';
import { racha } from './racha.js';
import { bellAbsolution, silentFilm, specimenHunt } from './vampireSpecials.js';
import { lastSacrifice, bloodMoon, romeBurns, jupiterPrayer, streetBrawl, charmTheft, ironWall, spyDossier, grandDuel, khopeshBoomerang } from './ordoSpecials.js';
import { vinteDoisAnos, dancaLeone, oitentaQuatro, demolicaoControlada, baralhoLukic, outremSangue, procedimento, cristalNegro, dejaVu } from './proprios.js';
import { imersao } from './imersao.js';
import { ateAmanhecer, cuidadoBran, circuloForaDaOrdem, tresSoldados, costeleta, poucasPalavras } from './propriosVigilia.js';
import { protectionCircle, twinArrows, weakPoint, hiveSwarm } from './vigiliaSpecials.js';

// Tipos de especial disponíveis. Cada personagem escolhe um em `special.type`.
// Para criar um tipo novo: { canStart(f, sp, world), start(f, sp, world) → {update(dt)→done, cancel()} }
// Se acerta à distância sem projétil, defina também telegraph(f, sp) → aviso antes de conectar (ver telegraph.js).

import { varreduraBunker, queimeTudo } from './lizVersoes.js';
import { ultimaSerie, euFaloVocesBatem, seisBalas, nomeDosTres, apagao } from './florestaSpecials.js'; // a Mariana e o trio de O Segredo na Floresta

import { aGaiola, casoEncerrado, oQueARedeTrouxe, manchete, euNuncaVouMorrer } from './transtornadosSpecials.js'; // os Transtornados e o Thiago de Iniciação
import { naoVaiEmbora } from './carenteSpecial.js'; // o Carente

import { todoMundoMeAma } from './couracasSpecials.js'; // os Couraças
import { silencio } from './silencio.js';
import { entradaSemConvite, tudoNoPapel, tresRiscos, tirouTudo } from './espiasSpecials.js'; // as três Espiãs e a Clarissa de Calamidade

export const SPECIALS = { todoMundoMeAma, silencio, entradaSemConvite, tudoNoPapel, tresRiscos, tirouTudo, euNuncaVouMorrer, aGaiola, casoEncerrado, oQueARedeTrouxe, manchete, naoVaiEmbora, ultimaSerie, euFaloVocesBatem, seisBalas, nomeDosTres, apagao, demolicaoControlada, varreduraBunker, queimeTudo, imersao, vinteDoisAnos, dancaLeone, oitentaQuatro, baralhoLukic, outremSangue, procedimento, cristalNegro, dejaVu, ateAmanhecer, cuidadoBran, circuloForaDaOrdem, tresSoldados, costeleta, poucasPalavras, racha, sphinx, mistField, cinematicCombo, teleportStrike, ritual, erase, marionette, supernova, abyssMaze, santoPact, devilPact, devilDeal, ghostBands, spiralSnipe, eliteShot, headshot, awakenMode, realityRewrite, ageGrab, maskTransform, kamikaze, hostGame, actFinal, mindTorture, inkRequiem, lanternCount, bellAbsolution, silentFilm, specimenHunt, lastSacrifice, bloodMoon, romeBurns, jupiterPrayer, streetBrawl, charmTheft, ironWall, spyDossier, grandDuel, khopeshBoomerang, protectionCircle, twinArrows, weakPoint, hiveSwarm, bellHunt, chaosRide, caitoFinale, damirConfession };

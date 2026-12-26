import kaiser from './kaiser.js';
import arthur from './arthur.js';
import joui from './joui.js';
import aghata from './aghata.js';
import gal_sal from './gal_sal.js';
import nubi from './nubi.js';
import kian from './kian.js';
import damir from './damir.js';
import boris from './boris.js';
import artemis from './artemis.js';
import dante from './dante.js';
import erin from './erin.js';
import aguiar from './aguiar.js';
import labirinto from './labirinto.js';
import xande from './xande.js';
import lirio from './lirio.js';
import ferreiro from './ferreiro.js';
import juan from './juan.js';
import kemi from './kemi.js';
import balu from './balu.js';
import arnaldo from './arnaldo.js';
import calisto from './calisto.js';
import calistoEnigma from './calisto_enigma.js';
import mosto from './mosto.js';
import caito from './caito.js';
import damirHexatombe from './damir_hexatombe.js';
import verissimo from './verissimo.js';
import jae from './jae.js';
import dalmo from './dalmo.js';
import guizo from './guizo.js';
import oDiabo from './o_diabo.js';
import magistrada from './magistrada.js';
import estrangeiro from './estrangeiro.js';
import amigo from './amigo.js';
import cristino from './cristino.js';
import cristopher from './cristopher.js';
import raziel from './raziel.js';
import eloy from './eloy.js';
import cindy from './cindy.js';
import caio from './caio.js';
import franco from './franco.js';
import ale from './ale.js';
import sabara from './sabara.js';
import alvira from './alvira.js';
import velisar from './velisar.js';
import zefero from './zefero.js';
import celestine from './celestine.js';
import gaius from './gaius.js';
import amalia from './amalia.js';
import veritus from './veritus.js';
import veritus_rancor from './veritus_rancor.js';
import nero from './nero.js';
import faustus from './faustus.js';
import marius from './marius.js';
import remus from './remus.js';
import cascadia from './cascadia.js';
import cornelius from './cornelius.js';
import karise from './karise.js';
import marcellus from './marcellus.js';
import carnical from './carnical.js';
import quibungo from './quibungo.js';
import carente from './carente.js';
import dara from './dara.js';
import carina from './carina.js';
import rubens from './rubens.js';
import fernando from './fernando.js';
import tristan from './tristan.js';
import ivete from './ivete.js';
import beatrice from './beatrice.js';
import chico from './chico.js';
import morato from './morato.js';
import degolificada from './degolificada.js';
import espreitador from './espreitador.js';
import bran from './bran.js';
import mael from './mael.js';
import gwayne from './gwayne.js';
import zuri from './zuri.js';
import eileen from './eileen.js';
import maedb from './maedb.js';
import mia from './mia.js';
import jaser from './jaser.js';
import fergus from './fergus.js';
import marban from './marban.js';
import aed from './aed.js';
import thiago from './thiago.js';
import kenanThomas from './kenan_thomas.js';
import mariana from './mariana.js';
import miguel from './miguel.js';
import giovanni from './giovanni.js';
import escarlata from './escarlata.js';
import nando from './nando.js';
import aaron from './aaron.js';
import clarissa from './clarissa.js';
import clarissaCalamidade from './clarissa_calamidade.js';
import alexia from './alexia.js';
import samantha from './samantha.js';
import cleo from './cleo.js';
import tarrafa from './tarrafa.js';
import thiagoIniciacao from './thiago_iniciacao.js';
import arthurOsnf from './arthur_osnf.js';
import jouiOsnf from './joui_osnf.js';
import cesarOsnf from './cesar_osnf.js';
import liz from './liz.js';
import lizIniciacao from './liz_iniciacao.js';
import lizDesconjuracao from './liz_desconjuracao.js';
import minerador from './minerador.js';
import porteiro from './porteiro.js';
import doutor from './doutor.js';
import succ from './succ.js';
import { colossoVersao, mutiladorVersao, jaeXVersao, fantasmaVersao, labirintoElmoVersao, kenanVelhoVersao, portadorTronoVersao, juanPortador, deusMorteReliquia, anfitriaoReliquia, branInquebravelVersao, maelHeroiVersao, gwayneMortoVersao, zuriGuerreiraVersao, eileenFantasiaVersao, maedbAssombracaoVersao, fergusAssombracaoVersao, marbanTuathaVersao, aedAssombracaoVersao, jaserDesassombradoVersao } from './selectableForms.js';

// Elenco jogável, na ordem da tela de seleção — AGRUPADO POR EQUIPE/TEMPORADA (a grade tem 3 colunas × 5 linhas por
// página, então cada grupo ocupa linhas inteiras):
//   página 1: Ordo Realitas — Equipe E / Força D (Arthur, Joui, Kaiser, Dante, Erin, Aghata), Equipe Abutres (Balu),
//             Veríssimo e o Cristopher (Equipe E de OSNF) · Escriptas (Kian, Gal) · Os Cinco (Xande, Guizo, Lírio)
//   página 2: Mascarados / Assassinos de Hexatombe (Dalmo, Aguiar, Jae, Kemi, Labirinto, Juan), os Transtornados de
//             Hexatombe (Cristino) e os Portadores das Relíquias (O Diabo, A Magistrada, Arnaldo, Ferreiro, O Estrangeiro,
//             O Amigo Imaginário) — a seleção quebra a página por equipe (Screens.js → SEL_PAGES),
//             então cada grupo fica junto mesmo se a página anterior não encher
// Para adicionar um personagem: crie o arquivo de definição aqui, registre o modelo em models/index.js e coloque-o
// junto da equipe dele nesta lista.
export const ROSTER = [
  arthurOsnf, arthur, jouiOsnf, joui, cesarOsnf, kaiser, dante, erin, aghata, balu, carina, rubens, beatrice, fernando, tristan, ivete, verissimo, cristopher, thiagoIniciacao, thiago, lizIniciacao, liz, lizDesconjuracao, kenanThomas, kenanVelhoVersao, mariana, miguel, arnaldo, calisto, calistoEnigma, aaron, clarissa, clarissaCalamidade, alexia, samantha, // Ordo Realitas (o Calisto nas duas versões ao lado do Arnaldo, o mestre dele — 2026-12-08) (o Cris fecha a Equipe E de OSNF; Carina e Rubens, dos Abutres, ao lado do Balu; a Beatrice, da Força D; o Arnaldo por último — 2026-11-20, sem a etiqueta de Portadores: são 16, ele abre a página 2)
  xande, guizo, lirio, dara, chico, morato, // Os Cinco (Sinais do Outro Lado) — o Guizo do lado do melhor amigo; a Dara, a médica (acima das Escriptas: dono, 2026-12-08)
  kian, gal_sal, nubi, damir, boris, artemis, // Escriptas
  dalmo, colossoVersao, aguiar, mutiladorVersao, jae, jaeXVersao, kemi, fantasmaVersao, labirinto, labirintoElmoVersao, juan, juanPortador, // Mascarados (Hexatombe) — o HENRI (id juan); no ódio ele vira o Juan
  cristino, mosto, giovanni, cleo, tarrafa, nando, // Transtornados (Hexatombe) — o cangaceiro que não queria jogar o jogo; o Mosto, o segurança ensacado (2026-12-12)
  jaser, jaserDesassombradoVersao, mia, // Enigma do Medo: a Mia continua da Ordem, mas fica ao lado do Jaser (dono, 2026-12-25; o 3º lugar é do Samuel Norte) · Culto do Medo — o Desassombrado, o Ídolo do culto; ⇄ O Desassombrado (2026-12-06)
  eloy, cindy, caio, franco, ale, caito, // PSIKOLERA (Hexatombe) — e o CAÍTO, o sacrifício da banda (classe Sacrifícios, 2026-12-12) — o baterista e fundador, a baixista, o vocalista, o guitarrista e o teclado (Alê)
  raziel, sabara, alvira, velisar, zefero, damirHexatombe, // Vampiros (Hexatombe) — e o DAMIR, o sacrifício da Culpa (classe Sacrifícios, 2026-12-12) — o líder, a batedora, a Primeira Vampira (2026-11-18), o Velisar e o Zéfero (2026-11-19)
  escarlata, // Couraças (Hexatombe) — os donos do Ferro Velho: a líder primeiro (2026-12-26); a Ana e o Argano entram aqui
  bran, branInquebravelVersao, mael, maelHeroiVersao, gwayne, gwayneMortoVersao, zuri, zuriGuerreiraVersao, eileen, eileenFantasiaVersao, maedb, maedbAssombracaoVersao, fergus, fergusAssombracaoVersao, marban, marbanTuathaVersao, aed, aedAssombracaoVersao, // A Vigília (a Maedb, o Fergus, o Marban e o trio Aed · Cathal · Tadg: 2026-11-29) (Treb Ciach, 890) — o Bran (2026-11-27), o Mael, o Gwayne, a Zuri e a Eileen (2026-11-28)
  // (2026-10-27) PORTADORES ≠ RELÍQUIAS: quem CARREGA a Relíquia e quem É a Relíquia. As formas ainda acontecem na luta
  // (Henri → Juan (Portador) → Portador do Trono; Arnaldo → Anfitrião; Ferreiro → Deus da Morte), mas também dá para
  // começar já como elas (selectableForms.js)
  // quem é de DUAS equipes (2026-10-27): `origin` é a equipe em que ele fica na seleção (e a cor do retrato); `teams`
  // lista as outras — aparecem como etiqueta extra no cartão e na ficha (ex.: o Arnaldo, Portador E Ordo Realitas)
  // ORDO CALAMITAS na grade (dono, 2026-11-20): em cima os personagens do mestre (Cascadia, Cornelius, Karise, Marcellus);
  // embaixo os jogados nos episódios — Celestine, Amalia (A Flecha), Faustus, Marius, Remus, Veritus (⇄ Rancor) e Nero —
  // perto do GAIUS (⇄ Amphitruo), o último, colado nas Relíquias. A Celestine sem a etiqueta de Portadores
  cascadia, cornelius, karise, marcellus,
  celestine, amalia, faustus, marius, remus, veritus, veritus_rancor, nero, gaius,
  ferreiro, oDiabo, portadorTronoVersao, deusMorteReliquia, magistrada, anfitriaoReliquia, // Relíquias (o Ferreiro desde 2026-11-20; Sangue, Morte, Conhecimento, Energia)
  minerador, porteiro, doutor, // Santo Berço (O Segredo na Floresta; dono, 2026-12-18) — o Ferreiro é a outra ponta da equipe (teams)
  estrangeiro, amigo, carnical, degolificada, espreitador, quibungo, succ, carente, // Outro Lado (o Quibungo, o chefe do Sertão, jogável desde 2026-11-20; os Sinos de Tenebris: Transmissão e Tinta; o Carniçal, a criatura de Morte; a Degolificada e o Espreitador, os chefes do modo Outro Lado — jogáveis desde 2026-11-06)
];

// VERSÕES do mesmo personagem (seleção: RB/LB trocam a versão sem sair do cartão). As da Vigília são SKINS (o mesmo kit;
// selectableForms.js). A ordem é a do
// ciclo: no Henri, RB → Juan → Henri; LB volta pelo outro lado. Cada versão também tem o próprio cartão na grade.
export const VERSION_GROUPS = [
  ['arthur_osnf', 'arthur'], // O Segredo na Floresta → Desconjuração, na ordem da história (como a Liz): dois kits
  ['joui_osnf', 'joui'],
  ['cesar_osnf', 'kaiser'],
  ['kenan_thomas', 'kenan_velho'], // Kenan (a Equipe Kelvin) ⇄ O Prisioneiro da cela branca (skins: o mesmo kit)
  ['o_diabo', 'diabo'], // O Diabo ⇄ Portador do Trono (skins: o mesmo kit)
  ['dalmo', 'colosso'], ['aguiar', 'aguiar_mutilador'], ['jae', 'jae_x'], ['kemi', 'fantasma'], ['labirinto', 'labirinto_elmo'], // os Mascarados → já com a máscara (skins: o mesmo kit)
  ['juan', 'juan_odio'], // Henri → Juan (Portador)
  ['gaius', 'anfitriao'], // Gaius → Amphitruo (o Anfitrião das Relíquias tem a aparência dele; o do Arnaldo é só transformação)
  ['ferreiro', 'deus_morte'], // Ferreiro → O Deus da Morte
  ['veritus', 'veritus_rancor'], // Veritus → o Sacrifício do Rancor (Hexatombe: sem armadura, o Estigma nas costas)
  ['bran', 'bran_inquebravel'], // Bran → O Inquebrável (a fantasia de corvo do Samhain)
  ['mael', 'mael_heroi'], // Mael → Herói da Vigília (a máscara de casca e a capa de folhas)
  ['gwayne', 'gwayne_morto'], // Gwayne → O Morto que Caminha (o crânio de lobo e a pele cinza)
  ['zuri', 'zuri_guerreira'], // Zuri → Guerreira da Vigília (o crânio de cervo e a capa)
  ['eileen', 'eileen_fantasia'], // Eileen → A Sobrevivente (o saco costurado, os galhos e o escudo)
  ['maedb', 'maedb_assombracao'], // Maedb → a Assombração de Maedb (o espírito azul do Samhain)
  ['fergus', 'fergus_assombracao'], // Fergus → a Assombração de Fergus (sem o manto, a espada e o escudo de espírito)
  ['aed', 'aed_assombracao'], // Aed · Cathal · Tadg → a Assombração de Aed (só o Aed se transforma)
  ['jaser', 'jaser_desassombrado'], // Jaser → O Desassombrado (depois do Outro Final; também a Transformação dele)
  ['marban', 'marban_tuatha'],
  ['clarissa', 'clarissa_calamidade'], // Clarissa de Desconjuração → de Calamidade: dois kits (dono, 2026-12-25)
  ['liz_iniciacao', 'liz', 'liz_desconjuracao'], // Liz de Iniciação → O Segredo na Floresta → Desconjuração, na ordem da história (dono, 2026-12-24): três fases, três kits
  ['thiago_iniciacao', 'thiago'], // Thiago de Iniciação (o jornalista, a espada do Arnaldo) → O Segredo na Floresta: dois kits
  ['calisto', 'calisto_enigma'], // Calisto (SDOL, 22 anos) → Calisto, o Obcecado (Enigma do Medo, 47 anos) // Marban → Tuatha Dé Danann (a forma real: o cadáver cinza e comprido do ep. 2)
];

// índices no ROSTER das versões do lutador do índice i (ele mesmo incluído; só ele quando não tem outras)
export function versionsOf(i) {
  const id = ROSTER[i] && ROSTER[i].id;
  const group = VERSION_GROUPS.find((g) => g.includes(id));
  return group ? group.map((v) => ROSTER.findIndex((c) => c.id === v)).filter((k) => k >= 0) : [i];
}

// RITMO DOS COMBOS (stats.attackSpeed): > 1 deixa os golpes físicos mais rápidos (duração, janelas de acerto,
// movimentos e invulnerabilidade escalam juntos; a animação acompanha porque toca com a duração do golpe).
// Aplicado uma vez, ao carregar. Ágeis/leves acima de 1; pesados em 1 (aguentam pela vida); Juan abaixo de 1.
export function applyAttackSpeed(def) {
  const k = def.stats && def.stats.attackSpeed;
  if (!k || k === 1 || def.attackSpeedApplied) return def;
  def.attackSpeedApplied = true;
  const scale = (s) => {
    if (!s || typeof s !== 'object') return;
    if (s.dur) s.dur /= k;
    if (s.active) s.active = s.active.map((t) => t / k);
    if (s.actives) s.actives = s.actives.map((w) => w.map((t) => t / k));
    if (s.iframes) s.iframes = s.iframes.map((t) => t / k);
    if (s.motion) s.motion = s.motion.map((m) => ({ ...m, t: m.t.map((t) => t / k) }));
  };
  const m = def.melee || {};
  (m.strikes || []).forEach(scale);
  for (const key of ['up', 'down', 'forward', 'back', 'side', 'air', 'ground']) scale(m[key]);
  return def;
}
ROSTER.forEach(applyAttackSpeed);

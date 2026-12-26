import { createGLBArena, preloadArena } from './glbArena.js';
import { createBattlefieldArena } from './battlefield.js';
import { SANTO_BERCO_CAMPO, SANTO_BERCO_CAMPO_NOITE } from './santoBercoCampo.js';
import { ORFANATO, SUVACO, COLISEU, SANTO_BERCO, SANTO_BERCO_NOITE, ACAMPAMENTO, IGREJA, PALCO, TIPORA, MANSAO, ESCOLA, TORRE, MANSAO_LUTA, ESCOLA_LUTA, TORRE_LUTA, BIBLIOTECA_LUTA, FERRO_VELHO, CIRCO, FERRO_VELHO_DIA, CIRCO_NOITE, IGREJA_DIA, ORFANATO_NOITE, TREB_CIACH, TREB_CIACH_TEMPESTADE, PASSAROS, PASSAROS_NOITE, SERTAO, SERTAO_DIA } from './configs.js';

// cenários do Blender carregados no início do jogo
const GLB_ARENAS = { orfanato: ORFANATO, suvaco: SUVACO, coliseu: COLISEU, santo_berco: SANTO_BERCO, acampamento: ACAMPAMENTO, igreja: IGREJA, palco: PALCO, tipora: TIPORA, mansao_luta: MANSAO_LUTA, escola_luta: ESCOLA_LUTA, torre_luta: TORRE_LUTA, biblioteca_luta: BIBLIOTECA_LUTA, ferro_velho: FERRO_VELHO, circo: CIRCO, treb_ciach: TREB_CIACH, passaros: PASSAROS, sertao: SERTAO };
// variantes de horário (mesmo .glb, outra luz): não carregam de novo, só seguem a disponibilidade do original
const VARIANTS = { orfanato: ['orfanato_noite'], santo_berco: ['santo_berco_noite'], santo_berco_campo: ['santo_berco_campo_noite'], ferro_velho: ['ferro_velho_dia'], circo: ['circo_noite'], igreja: ['igreja_dia'], treb_ciach: ['treb_ciach_tempestade'], passaros: ['passaros_noite'], sertao: ['sertao_dia'] };
// a ficha do .glb de um cenário (as variantes de horário dividem o arquivo do mapa)
export function arenaCfg(id) {
  if (SANTO_BERCO_CAMPO.id === id || (VARIANTS.santo_berco_campo || []).includes(id)) return SANTO_BERCO_CAMPO;
  return PVE_ARENAS[id] || GLB_ARENAS[id] || Object.values(GLB_ARENAS).find((c) => (VARIANTS[c.id] || []).includes(id)) || null;
}

// o cenário desta luta (2026-12-22: antes os 15 vinham na abertura, 41 MB). Devolve se dá para lutar nele
export async function ensureArena(id) {
  const cfg = arenaCfg(id);
  if (!cfg) return !!ARENAS[id];
  try { await preloadArena(cfg); return true; } catch (e) { console.warn('Cenário indisponível:', id, e); return false; }
}

// Registro de cenários. Para adicionar um: monte o cenário no Blender (tools/blender/arena_<id>.py, com peças
// prontas do Kenney via kenney.py), descreva luz/céu/limites em configs.js, registre aqui e coloque o id em ARENA_ORDER.
//  available: false → aparece na seleção como "EM BREVE"
//  colors: [céu, chão, destaque] — usados no cartão da seleção enquanto o preview não fica pronto
//  thumbCamera: { pos, look } — enquadramento da imagem de preview (src/ui/arenaThumbs.js)
export const ARENAS = {
  orfanato: {
    name: 'Orfanato Santa Menefreda (Dia)',
    description: 'O pátio de um casarão antigo num dia nublado: balanços nas árvores, raízes expostas e janelas que observam.',
    colors: ['#c9ccd0', '#6b5a3e', '#e8b860'],
    available: true,
    thumbCamera: { pos: [-10, 2.2, 0], look: [14, 5.5, 0] }, // enquadramento do preview na seleção
    create: () => createGLBArena(ORFANATO),
  },
  orfanato_noite: {
    name: 'Orfanato Santa Menefreda (Noite)',
    description: 'O mesmo pátio numa noite de tempestade: relâmpagos no céu escuro, janelas acesas piscando no casarão e Existidos andando além da grade, com os olhos e as escritas do corpo brilhando.',
    colors: ['#0c1220', '#3a3a2a', '#ffc040'],
    available: true,
    thumbCamera: { pos: [-10, 2.2, 0], look: [14, 5.5, 0] },
    create: () => createGLBArena(ORFANATO_NOITE),
  },
  suvaco: {
    name: 'Bar Suvaco Seco',
    description: 'A base da Ordo Realitas em Hexatombe: o sobrado de esquina com três portas. A luta começa no salão e sai para as calçadas, a esquina e a viela.',
    colors: ['#14100c', '#3a2a1a', '#ffb347'],
    available: true,
    thumbCamera: { pos: [16.5, 3.4, 15.5], look: [7, 2.4, 4.5] }, // a esquina: a placa na quina, os toldos e as duas portas
    create: () => createGLBArena(SUVACO),
  },
  coliseu: {
    name: 'Coliseu',
    description: 'Arena de areia ao entardecer cercada por muralhas e torres em ruínas, com estandartes, braseiros e catapultas destruídas.',
    colors: ['#e8915a', '#c9a46a', '#7a2a1a'],
    available: true,
    thumbCamera: { pos: [12, 2.5, -10], look: [-10, 6, 8] }, // enquadramento do preview na seleção
    create: () => createGLBArena(COLISEU),
  },
  santo_berco: {
    name: 'Santo Berço',
    description: 'A praça do vilarejo dos Luzidios, em frente ao Labirinto Infinito: casas medievais, as estátuas dos Cinco Guardiões e o Símbolo Espiral no chão.',
    colors: ['#f0c890', '#7a5a3a', '#b8a0ff'],
    available: true,
    thumbCamera: { pos: [0, 4.5, 16], look: [0, 3, -30] }, // a praça com o labirinto e as estátuas ao fundo
    create: () => createGLBArena(SANTO_BERCO),
  },
  // CAMPO DE BATALHA (v6.8, em blocos): o vilarejo inteiro, com relevo, telhados e rochedos para subir
  santo_berco_campo: {
    name: 'Santo Berço — Campo de Batalha',
    description: 'O vilarejo inteiro como campo de batalha: o Labirinto Infinito no centro, a estrada em anel, a Fazenda, a Ferraria, as Minas, a Taverna, o Hotel, a Torre do Porteiro, o Bosque da Provação e a Casa do Doutor. Dá para subir nos telhados, nos rochedos e na torre.',
    colors: ['#e8c890', '#7a5a3a', '#a8442e'],
    available: true,
    thumbCamera: { pos: [0, 34, 34], look: [0, 0, -6] },
    create: () => createBattlefieldArena(SANTO_BERCO_CAMPO),
  },
  // A NOITE NO CAMPO (dono, 2026-12-13): a névoa sai do Labirinto e cobre o vilarejo inteiro (o Ato 1 de Santo Berço)
  santo_berco_campo_noite: {
    name: 'Santo Berço — Campo de Batalha (A Noite)',
    description: 'O vilarejo inteiro na Noite: a névoa transborda do Labirinto Infinito e rola pelas ruas e pela Fazenda, a forja é a única luz quente, as janelas da Taverna e do Hotel tremem no escuro e os cristais acendem.',
    colors: ['#120c20', '#6a5a90', '#ff7a2a'],
    available: true,
    thumbCamera: { pos: [0, 34, 34], look: [0, 0, -6] },
    create: () => createBattlefieldArena(SANTO_BERCO_CAMPO_NOITE),
  },
  santo_berco_noite: {
    name: 'Santo Berço (A Noite)',
    description: 'Quando o Santo Berço se sente ameaçado, a tarde dourada some: a onda de névoa sai do Labirinto Infinito e cobre a praça, os cristais acendem no escuro, o Lodo Preto brilha hipnótico e o Símbolo Espiral pulsa em violeta no chão.',
    colors: ['#120c20', '#6a5a90', '#8a5aff'],
    available: true,
    thumbCamera: { pos: [0, 4.5, 16], look: [0, 3, -30] },
    create: () => createGLBArena(SANTO_BERCO_NOITE),
  },
  acampamento: {
    name: 'Acampamento Varminho',
    description: 'Uma clareira no mato à noite, ao lado da estação de TV abandonada de Varminho: fogueira, barracas, a van dos Cinco e um céu cheio de estrelas.',
    colors: ['#0a1430', '#1e2a1c', '#ff8a3a'],
    available: true,
    thumbCamera: { pos: [6, 3.2, 13], look: [-2, 2.5, -20] }, // a fogueira com a van e a torre ao fundo
    create: () => createGLBArena(ACAMPAMENTO),
  },
  igreja: {
    name: 'Igreja Antiga (Noite)',
    description: 'A base dos Vampiros em Hexatombe: a nave gótica trancada, a mesa do banquete, a Dama da Culpa no altar, a névoa da membrana e a lua de sangue nos vitrais.',
    colors: ['#1a0406', '#2a2220', '#ff2a1a'],
    available: true,
    thumbCamera: { pos: [0, 3.2, 11], look: [0, 4, -16] }, // a nave até o altar
    create: () => createGLBArena(IGREJA),
  },
  igreja_dia: {
    name: 'Igreja Antiga (Dia)',
    description: 'A mesma nave dos Vampiros com o sol da tarde entrando pelos vitrais: a poeira dourada no ar, a mesa do banquete e o símbolo de sangue ainda aceso no altar.',
    colors: ['#a8c0d8', '#4a4440', '#f0c880'],
    available: true,
    thumbCamera: { pos: [0, 3.2, 11], look: [0, 4, -16] },
    create: () => createGLBArena(IGREJA_DIA),
  },
  palco: {
    name: 'O Palco do Anfitrião',
    description: 'O coliseu roxo dos jogos do Anfitrião: tochas de Energia, uma plateia inteira de Anfitriões e ele mesmo narrando — e mudando as regras no meio da luta.',
    colors: ['#1a0a30', '#3a2450', '#b48cff'],
    available: true,
    thumbCamera: { pos: [0, 4, 15], look: [0, 4, -20] }, // o chão aceso com a arquibancada cheia ao fundo
    create: () => createGLBArena(PALCO),
  },
  tipora: {
    name: 'Ilha de Tipora',
    description: 'O centro do vilarejo de O Segredo na Ilha à noite: casas de tábua, lampiões, a igreja no morro e, ao longe, o mar e o farol.',
    colors: ['#123030', '#b49a78', '#ffb060'],
    available: true,
    thumbCamera: { pos: [-4, 4.5, 15], look: [4, 4, -40] }, // a praça com a igreja à direita e o mar e o farol ao fundo
    create: () => createGLBArena(TIPORA),
  },
  ferro_velho: {
    name: 'Ferro Velho (Noite)',
    description: 'A base dos Couraças em Hexatombe: o pátio entre pilhas de carcaças no fundo do cânion, a grua com a cabine do Miasma, o portão entre as torres e a lua de sangue sobre o paredão.',
    colors: ['#22080c', '#6a4a34', '#ff2a1a'],
    available: true,
    thumbCamera: { pos: [3, 3.5, 15], look: [-2, 7, -30] }, // o pátio com o portão, a grua e a lua ao fundo
    create: () => createGLBArena(FERRO_VELHO),
  },
  ferro_velho_dia: {
    name: 'Ferro Velho (Dia)',
    description: 'O desmanche dos Couraças sob o sol do cânion: as carcaças enferrujadas, a grua amarela, as torres do portão e a poeira subindo do pátio.',
    colors: ['#6aa0dc', '#6a4a34', '#c89a20'],
    available: true,
    thumbCamera: { pos: [3, 3.5, 15], look: [-2, 7, -30] },
    create: () => createGLBArena(FERRO_VELHO_DIA),
  },
  circo: {
    name: 'Circo dos Psikolera (Dia)',
    description: 'O velho Circo dos Irmãos Davo, tomado pela banda em Hexatombe: o pátio de terra entre a lona com a entrada em cara de demônio, as barracas de jogos, os canhões e o medidor de força, sob o sol da caatinga.',
    colors: ['#6aa0dc', '#c8a878', '#a82a1e'],
    available: true,
    thumbCamera: { pos: [2, 3, 14], look: [0, 6, -30] }, // a fachada de demônio com a lona listrada atrás
    create: () => createGLBArena(CIRCO),
  },
  circo_noite: {
    name: 'Circo dos Psikolera (Noite)',
    description: 'O circo da banda sob a lua de sangue: os cordões de lâmpadas acesos, a boca do demônio brilhando na lona e a caatinga no escuro.',
    colors: ['#22080c', '#6a4a34', '#ffc070'],
    available: true,
    thumbCamera: { pos: [2, 3, 14], look: [0, 6, -30] },
    create: () => createGLBArena(CIRCO_NOITE),
  },
  passaros: {
    name: 'Acampamento dos Pássaros (Dia)',
    description: 'O abrigo dos Pássaros na beira do lago, em Hexatombe, na manhã depois do massacre: a fogueira com o caldeirão, as barracas de pano vermelho e as cabeças nas estacas, sob a névoa espessa.',
    colors: ['#c8a890', '#5a4030', '#8a2a20'],
    available: true,
    thumbCamera: { pos: [1.5, 2.6, 17], look: [0, 2, -20] },
    create: () => createGLBArena(PASSAROS),
  },
  passaros_noite: {
    name: 'Acampamento dos Pássaros (Noite)',
    description: 'O Acampamento dos Pássaros sob a lua de sangue: só a fogueira e as lanternas acesas, a névoa vermelha sobre o lago e as barracas no escuro.',
    colors: ['#22080c', '#3a1a10', '#ff8a3a'],
    available: true,
    thumbCamera: { pos: [1.5, 2.6, 17], look: [0, 2, -20] },
    create: () => createGLBArena(PASSAROS_NOITE),
  },
  sertao: {
    name: 'Sertão do Quibungo (Noite)',
    description: 'O alto do morro na caatinga de Hexatombe onde armaram a emboscada para o Quibungo: a lua cheia, a névoa azul na mata seca, a placa com a lamparina vermelha, as lamparinas em fila, os barris e a trilha de fogo descendo o morro.',
    colors: ['#1c2448', '#9a8468', '#ff4a2a'],
    available: true,
    thumbCamera: { pos: [1, 2.4, 16], look: [0, 3, -30] },
    create: () => createGLBArena(SERTAO),
  },
  sertao_dia: {
    name: 'Sertão do Quibungo (Dia)',
    description: 'O mesmo morro da caatinga sob o sol forte: a terra clara da trilha, os mandacarus e xique-xiques, as árvores secas e os barris ainda lá.',
    colors: ['#b8cce0', '#9a8468', '#4a5a44'],
    available: true,
    thumbCamera: { pos: [1, 2.4, 16], look: [0, 3, -30] },
    create: () => createGLBArena(SERTAO_DIA),
  },
  treb_ciach: {
    name: 'Vilarejo de Treb Ciach (Samhain)',
    description: 'O vilarejo irlandês de A Vigília no dia do Samhain, sob o céu cinza e na névoa: a praça entre as casas compridas de enxaimel e palha, as ruas de pedra, o riacho com a ponte e, no centro, a grande fogueira de toras e ossos com a chama de proteção amarela e o símbolo de ossos com o crânio de cervo no topo.',
    colors: ['#8a8e90', '#4a3e30', '#ff8a2a'],
    available: true,
    thumbCamera: { pos: [-1.2, 2.2, 28], look: [0, 9, 0] }, // a fogueira com o símbolo, as casas e a cruz atrás
    create: () => createGLBArena(TREB_CIACH),
  },
  treb_ciach_tempestade: {
    name: 'Vilarejo de Treb Ciach (Pós-Tempestade)',
    description: 'A noite depois da tempestade de A Vigília: tudo na aura azul fantasmagórica e na névoa, a fogueira apagada sem a chama de proteção, a fumaça azulada saindo de tudo e os rastros de lama dos Afogados que subiram do pântano.',
    colors: ['#081824', '#2a4a5a', '#6ae0ff'],
    available: true,
    thumbCamera: { pos: [-1.2, 2.2, 28], look: [0, 9, 0] },
    create: () => createGLBArena(TREB_CIACH_TEMPESTADE),
  },
};

// mapas do OUTRO LADO (PvE): fora da seleção (não entram em ARENA_ORDER) e carregados só ao entrar no modo
export const PVE_ARENAS = { mansao: MANSAO, escola: ESCOLA, torre: TORRE };
ARENAS.mansao = {
  name: 'Mansão Endiabrada',
  description: 'O território do Espreitador: corredores, armários entreabertos e o relógio parado nas 2:11.',
  colors: ['#020203', '#3e2a1c', '#f2c230'],
  available: true,
  pve: true,
  create: () => createGLBArena(MANSAO),
};
ARENAS.escola = {
  name: 'Escola Nostradamus',
  description: 'O território da Degolificada: o corredor queimado, as salas de aula, a biblioteca e o bunker escondido.',
  colors: ['#020304', '#4e4e4a', '#c8d0c0'],
  available: true,
  pve: true,
  create: () => createGLBArena(ESCOLA),
};
ARENAS.torre = {
  name: 'Torre da TV Varminho',
  description: 'O território do Estrangeiro: a recepção da emissora, os Becos do 5º andar, o precipício das pilastras e a Sala do Sino.',
  colors: ['#020403', '#2e4a2a', '#8acf4a'],
  available: true,
  pve: true,
  create: () => createGLBArena(TORRE),
};
// as salas do Outro Lado como ARENAS DE LUTA (entram na seleção; o mapa inteiro continua só no PvE)
ARENAS.mansao_luta = {
  name: 'Mansão Endiabrada',
  description: 'O quarto principal da mansão do Espreitador: armários entreabertos, a lua nas janelas e o relógio parado nas 2:11.',
  colors: ['#020203', '#3e2a1c', '#f2c230'],
  available: true,
  thumbCamera: { pos: [50, 4.2, 9.2], look: [50, 1, -6] },
  create: () => createGLBArena(MANSAO_LUTA),
};
ARENAS.escola_luta = {
  name: 'Escola Nostradamus',
  description: 'O bunker escondido sob a biblioteca da escola: o círculo do ritual, as velas e as lâmpadas nuas.',
  colors: ['#020304', '#4e4e4a', '#c8d0c0'],
  available: true,
  thumbCamera: { pos: [81, 4.2, 8], look: [81, 0.6, -4] },
  create: () => createGLBArena(ESCOLA_LUTA),
};
ARENAS.biblioteca_luta = {
  name: 'Biblioteca Nostradamus',
  description: 'A biblioteca da Escola Nostradamus: as estantes altas, as mesas de leitura e a passagem secreta que desce para o bunker.',
  colors: ['#020304', '#4a3a2a', '#e8d8a8'],
  available: true,
  thumbCamera: { pos: [50, 4.2, 9], look: [50, 1, -6] },
  create: () => createGLBArena(BIBLIOTECA_LUTA),
};
ARENAS.torre_luta = {
  name: 'Sala do Sino',
  description: 'O alto da Torre da TV Varminho, onde o Estrangeiro espera: o sino pendurado sobre o poço, as cápsulas e os cabos na luz verde.',
  colors: ['#020403', '#2e4a2a', '#8acf4a'],
  available: true,
  thumbCamera: { pos: [82, 3.6, 10], look: [82, 3.2, -6] },
  create: () => createGLBArena(TORRE_LUTA),
};
// (dono, 2026-12-23: "as casas parecem ter bugado em santo berço") a busca é a MESMA de ensureArena: a cópia que ficava
// aqui não conhecia o Santo Berço, devolvia null calada e a vila era montada com os blocos cinza
export async function preloadPveArena(id) {
  const cfg = arenaCfg(id);
  if (!cfg) throw new Error(`cenário sem .glb registrado: ${id}`);
  return preloadArena(cfg);
}

export const ARENA_ORDER = ['orfanato', 'orfanato_noite', 'suvaco', 'coliseu', 'santo_berco', 'santo_berco_noite', 'santo_berco_campo', 'santo_berco_campo_noite', 'acampamento', 'igreja', 'igreja_dia', 'palco', 'tipora', 'ferro_velho', 'ferro_velho_dia', 'circo', 'circo_noite', 'passaros', 'passaros_noite', 'sertao', 'sertao_dia', 'treb_ciach', 'treb_ciach_tempestade', 'mansao_luta', 'escola_luta', 'biblioteca_luta', 'torre_luta'];
export const DEFAULT_ARENA = 'ferro_velho';

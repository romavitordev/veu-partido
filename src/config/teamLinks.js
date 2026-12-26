// Ligações de Lore para a Batalha em Equipe (equipe de 3: líder + 2 assistências)
// Inspirado na mecânica do Naruto Storm 4 (TODO, *EQUIPE — BARRA DE EQUIPE E ESPECIAIS EM EQUIPE*).
// Cada ligação muda só a ANIMAÇÃO do Especial em Equipe (o dano é o mesmo de qualquer um); a coreografia de cada uma
// fica em combat/teamSpecials.js.
//   members  os personagens da ligação (trio ou dupla; todos precisam estar na equipe)
//   group + min  grupo: vale com `min` membros na equipe e aparecem TODOS os membros, mesmo os de fora da equipe
//   as  (opcional, grupo) { entrada: id da ficha }: a versão que entra como convidada quando aquele membro não foi escolhido
//   anchor  (opcional) a ligação só vale se um destes estiver na equipe (desempata grupos com membros em comum)
//   unreleased  (opcional) a ligação está pronta mas ainda não vale no jogo (espera o resto da equipe entrar no elenco)
//   priority  (opcional) desempate manual quando duas ligações valem para a mesma equipe (maior ganha)
//
// VERSÕES DO MESMO PERSONAGEM (pedido de 2026-10-26: vão existir várias versões, e especiais diferentes com membros em
// comum — nem sempre todos, às vezes outra versão dos mesmos). Cada versão nova é uma ficha com `baseId` apontando
// para o personagem (como as formas: `baseId: 'kaiser'`). Na lista de uma ligação:
//   'kaiser'             vale para QUALQUER versão do Kaiser (o id dele ou a baseId das versões)
//   'kaiser_calamidade'  vale SÓ para essa versão
// Duas versões do mesmo personagem na equipe contam como UM membro. Se mais de uma ligação valer, ganha: `priority`,
// depois grupo > trio > dupla (regra do TODO), depois a mais ESPECÍFICA (mais versões exatas), depois a que tem o líder.

export const MASCARADOS = ['dalmo', 'aguiar', 'jae', 'kemi', 'labirinto', 'juan'];
// FORÇA D (Desconjuração): Arthur, Kaiser, Joui, Dante, Erin (v4.19.1, pedido do dono) e a Beatrice (v4.19.0). Elizabeth e
// Fernando entram quando estiverem no elenco. A Equipe Abutres é a equipe de Calamidade (sem o Kaiser) — outra
// ligação. (2026-11-02, correção do dono) THIAGO e LIZ NÃO são da Força D: são da EQUIPE E (Segredo na Floresta), com o
// Arthur, o Kaiser e o Joui MAIS NOVOS. (2026-12-22, pedido do dono) O especial da Equipe E entrou com a aparência de agora
// deles; desde 2026-12-24 quem não foi escolhido entra na versão de O Segredo na Floresta (`as`), e essas versões também
// bastam para formar a equipe. Arthur + Kaiser + Joui de Desconjuração sozinhos continuam Força D (`anchor`).
export const FORCA_D = ['arthur', 'kaiser', 'joui', 'dante', 'erin', 'beatrice', 'fernando', 'tristan']; // o Fernando (e o Luciano, a outra ficha) desde 2026-11-08; o Tristan desde 2026-11-09
// ORDO CALAMITAS (Calamidade, 67 d.C.): no especial em equipe só entram os que tiveram JOGADORES nos episódios (Celestine,
// Gaius, Amalia, Faustus, Marius e Remus) e os dois líderes, o Veritus e o Nero (pedido do dono, 2026-11-20). Cascadia,
// Cornelius, Karise e Marcellus são da Ordo, mas ficam fora do especial. O Sacrifício do Rancor conta como o Veritus.
export const ORDO_CALAMITAS = ['veritus', 'nero', 'celestine', 'gaius', 'amalia', 'faustus', 'marius', 'remus'];

export const TEAM_LINKS = {
  // Grupo dos Mascarados (3 ou mais na equipe): os seis cercam o alvo
  mascarados: {
    id: 'mascarados',
    kind: 'group',
    name: 'EXECUÇÃO DOS MASCARADOS',
    banner: 'Execução dos Mascarados!',
    group: MASCARADOS,
    min: 3,
    style: 'circle',
    color: 0xc4241c,
    // no Especial em Equipe cada um VESTE a máscara (prop do modelo: mostra → esconde no fim). A Kemi ainda não tem a
    // máscara no modelo (TODO: modelar).
    // coreografia própria (combat/teamSpecials.js CHOREO.mascarados) e quem entra transformado na cena
    choreo: 'mascarados',
    sceneForms: { kemi: 'fantasma' },
    masks: { dalmo: { show: ['helmet'] }, aguiar: { show: ['maskOn'] }, jae: { show: ['hoodX'], hide: ['hoodDown', 'hoodUp'] }, labirinto: { show: ['helmetOn'] }, juan: { show: ['hoodUp'] } },
  },
  // Força D: vale com 3 da equipe e aparecem todos os membros, cada um com o golpe próprio
  forca_d: {
    id: 'forca_d',
    kind: 'group',
    name: 'FORÇA D',
    banner: 'Força D!',
    group: FORCA_D,
    min: 3,
    color: 0x4a90e2,
    choreo: 'forca_d',
    sceneProps: { arthur: { show: ['bloodBlade'] }, beatrice: { show: ['crossbow'], hide: ['knife'] }, fernando: { show: ['glock'], hide: ['knife'] }, tristan: { show: ['flameLance', 'flameTanks'] } },
  },
  // EQUIPE E (O Segredo na Floresta): vale com 3 da equipe, um deles a Liz (qualquer fase), o Thiago, o Cristopher ou uma das
  // versões de OSNF do Arthur, do Joui e do Cesar
  equipe_e: {
    id: 'equipe_e',
    kind: 'group',
    name: 'ESPERANÇA',
    banner: 'Equipe E!',
    group: ['liz', 'thiago', 'cristopher', 'joui', 'kaiser', 'arthur'],
    min: 3,
    anchor: ['liz', 'thiago', 'cristopher', 'arthur_osnf', 'joui_osnf', 'cesar_osnf'],
    as: { arthur: 'arthur_osnf', joui: 'joui_osnf', kaiser: 'cesar_osnf' },
    color: 0x8fd4a8,
    choreo: 'equipe_e',
  },
  os_cinco: {
    id: 'os_cinco',
    kind: 'group',
    name: 'OS CINCO',
    banner: 'Os Cinco!',
    group: ['morato', 'chico', 'xande', 'lirio', 'guizo', 'dara'],
    min: 3,
    order: ['morato', 'chico', 'xande', 'lirio', 'guizo', 'dara'],
    color: 0x2ab8c8,
    choreo: 'os_cinco',
    // as armas do cânone na mão: a metralhadora do Morato, a submetralhadora da Dara e a Mac-10 do Chico
    sceneProps: { morato: { show: ['mgHand'], hide: ['mgBack'] }, chico: { show: ['smg'] }, dara: { show: ['smg'] } },
  },
  abutres: {
    id: 'abutres',
    kind: 'group',
    name: 'EQUIPE ABUTRES',
    banner: 'Equipe Abutres!',
    // a Carina (v4.17.0) e o Rubens (v4.18.0) fecham a coreografia: a equipe completa
    group: ['dante', 'carina', 'arthur', 'joui', 'balu', 'rubens'],
    min: 3,
    order: ['dante', 'balu', 'joui', 'arthur', 'carina', 'rubens'],
    color: 0x9a94ae,
    choreo: 'abutres',
    // Dante, Arthur e Joui também são da Força D: uma equipe só com os três é a dos Abutres (a de Calamidade)
    priority: 1,
    sceneProps: { arthur: { show: ['bloodBlade'] } },
  },
  // Ordo Calamitas: vale com 3 da equipe; cada um com o golpe próprio (a espada longa do Veritus, a espada curva do Nero, a
  // corrente da Celestine, a maça do Gaius, a Flecha Flamejante da Amalia, o gládio do Faustus, as manoplas do Marius e as
  // garras do Remus)
  ordo_calamitas: {
    id: 'ordo_calamitas',
    kind: 'group',
    name: 'ORDO CALAMITAS',
    banner: 'Ordo Calamitas!',
    group: ORDO_CALAMITAS,
    min: 3,
    color: 0x3ae8b8,
  },
  // A VIGÍLIA (Treb Ciach, 890; TODO do dono 2026-11-21: o vínculo quando houvesse 2 ou mais): vale com 3 da equipe e
  // aparecem todos os membros (as skins da fantasia contam como o mesmo personagem). Coreografia própria "A Noite do Samhain"
  // (combat/teamSpecials.js → CHOREO.a_vigilia, 2026-11-28): os cinco com as fantasias do Samhain em volta da Chama de Proteção
  a_vigilia: {
    id: 'a_vigilia',
    kind: 'group',
    name: 'A VIGÍLIA',
    banner: 'Até o amanhecer!',
    group: ['bran', 'mael', 'gwayne', 'zuri', 'eileen'],
    min: 3,
    order: ['bran', 'mael', 'gwayne', 'zuri', 'eileen'],
    color: 0xffd84a, // o amarelo da Chama de Proteção (antes um cinza-azulado genérico)
    choreo: 'a_vigilia',
    sceneForms: { bran: 'bran_inquebravel', mael: 'mael_heroi', gwayne: 'gwayne_morto', zuri: 'zuri_guerreira', eileen: 'eileen_fantasia' },
  },
  // Dupla Zuri + Eileen (cânone: melhores amigas, as únicas sobreviventes do Samhain e, depois, um casal). PROPOSTA: o nome
  zuri_eileen: {
    id: 'zuri_eileen',
    kind: 'duo',
    name: 'AS SOBREVIVENTES DE TREB CIACH',
    banner: 'As Sobreviventes de Treb Ciach!',
    members: ['eileen', 'zuri'],
    order: ['eileen', 'zuri'],
    color: 0xe0a83a,
    choreo: 'zuri_eileen', // combat/teamSpecials.js: a fumaça e o pote da Eileen, os três cortes da Zuri, costas com costas
  },
  // Dupla Arnaldo + Veríssimo (os melhores amigos da Ordo Realitas, a MESMA espada da fita vermelha): o Veríssimo abre a
  // guarda com a estocada do veterano e o Arnaldo fecha com o corte teatral
  arnaldo_verissimo: {
    id: 'arnaldo_verissimo',
    kind: 'duo',
    name: 'A ESPADA DA FITA VERMELHA',
    banner: 'A Espada da Fita Vermelha!',
    members: ['verissimo', 'arnaldo'],
    order: ['verissimo', 'arnaldo'],
    color: 0xd01c30,
  },
  // OS ANIQUILADORES (cânone: a equipe de 1997 do Senhor Veríssimo, do Arnaldo e do Aaron). PROPOSTA: o golpe em trio
  aniquiladores: {
    id: 'aniquiladores',
    kind: 'trio',
    name: 'ANIQUILADORES',
    banner: 'Como em noventa e sete.',
    members: ['verissimo', 'arnaldo', 'aaron'],
    order: ['aaron', 'verissimo', 'arnaldo'],
    color: 0xc9d2da,
  },
  // AS TRÊS ESPIÃS (cânone: a equipe do colégio, sob o Veríssimo; atacam em sincronia). Vale com qualquer Clarissa: com a de Calamidade as
  // outras duas também entram em cena. PROPOSTA: a cena do golpe
  espias: {
    id: 'espias',
    kind: 'trio',
    name: 'EQUIPE ESPIÃS',
    banner: 'No três. Vermelho, amarelo, verde.',
    members: ['clarissa', 'alexia', 'samantha'],
    order: ['clarissa', 'alexia', 'samantha'],
    color: 0xff5a4a,
    choreo: 'espias', // combat/teamSpecials.js: as três luzes no escuro, o mesmo golpe no mesmo instante
  },
  // AARON + ARTHUR (cânone: o mestre e o aluno; os dois trocam o sinal de "oi" em Libras). PROPOSTA: o nome
  aaron_arthur: {
    id: 'aaron_arthur',
    kind: 'duo',
    name: 'DOIS TIROS, UM SOM',
    banner: '(o sinal de "oi")',
    members: ['aaron', 'arthur'],
    order: ['arthur', 'aaron'],
    color: 0xb8433c,
  },
  // Dupla Balu + Rubens (pedido do dono, 2026-11-02; os dois amigos dos Abutres): o Balu avança gritando, o Rubens
  // corrige o nome e entra junto batendo (PROPOSTA dos golpes: machadadas do Balu, Salto Fantasma + martelada do Rubens)
  balu_rubens: {
    id: 'balu_rubens',
    kind: 'duo',
    name: 'A COÇA DOS ABUTRES',
    banner: 'Balu e Rubens!',
    members: ['balu', 'rubens'],
    order: ['balu', 'rubens'],
    choreo: 'balu_rubens',
    color: 0xc8c4d0,
  },
  // EQUIPE BRASA (Desconjuração; wiki "Tristan Monteiro"): o Tristan, a Erin (a pupila) e o casal Carvalho. Os três
  // também são da Força D: uma equipe só com os três é a Brasa (priority, como os Abutres). PROPOSTA dos golpes: o
  // molotov do Tristan, a explosão da Erin e os tiros do Fernando, cada um com o golpe próprio
  brasa: {
    id: 'brasa',
    kind: 'trio',
    name: 'EQUIPE BRASA',
    banner: 'Equipe Brasa!',
    members: ['tristan', 'erin', 'fernando'],
    order: ['tristan', 'erin', 'fernando'],
    priority: 1,
    color: 0xff7a2a,
    choreo: 'brasa', // combat/teamSpecials.js CHOREO.brasa (o fogo, a Supernova dentro dele, o Luciano no ar, o lança-chamas)
  },
  // EQUIPE KELVIN (O Segredo na Floresta, cânone: os três alunos do Arnaldo, juntos desde 2010): o Miguel, a Mariana e o Kenan.
  // A cena é PROPOSTA (combat/equipeKelvin.js). O Ferreiro NÃO conta como o Miguel
  equipe_kelvin: {
    id: 'equipe_kelvin',
    kind: 'trio',
    name: 'EQUIPE KELVIN',
    banner: 'Equipe Kelvin!',
    members: ['miguel', 'mariana', 'kenan_thomas'],
    order: ['miguel', 'mariana', 'kenan_thomas'],
    priority: 1,
    choreo: 'equipe_kelvin',
    color: 0xd8b06a,
  },
  // EQUIPE DE VARREDURA (A Ordem Paranormal e Iniciação; wiki "Elizabeth Webber"): a Liz e o Thiago no caso da Escola Nostradamus. O
  // Daniel e o Alex, os outros dois da equipe, não estão no elenco: quando entrarem, isto vira grupo. Só valem as versões de Iniciação;
  // com 3 da Equipe E ganha a Equipe E. A cena é PROPOSTA
  equipe_varredura: {
    id: 'equipe_varredura',
    kind: 'duo',
    name: 'EQUIPE DE VARREDURA',
    banner: 'Equipe de Varredura!',
    members: ['liz_iniciacao', 'thiago_iniciacao'],
    color: 0xf2c21a,
    choreo: 'equipe_varredura', // combat/equipeVarredura.js: a reconstituição antes do crime
  },
  // TRANSTORNADOS (Hexatombe): vale com 3 do grupo e aparecem os seis. A cena é PROPOSTA
  transtornados: {
    id: 'transtornados',
    kind: 'group',
    name: 'TRANSTORNADOS',
    banner: 'O jogo é nosso!',
    group: ['giovanni', 'mosto', 'tarrafa', 'cleo', 'cristino', 'nando'],
    min: 3,
    order: ['giovanni', 'mosto', 'tarrafa', 'cleo', 'cristino', 'nando'],
    color: 0xd6a344,
    choreo: 'transtornados', // combat/equipeTranstornados.js: a cerca de arame, ninguém sai, os lampiões
  },
  // MOSTO + TARRAFA (cânone: os melhores amigos). PROPOSTA: o nome
  mosto_tarrafa: {
    id: 'mosto_tarrafa',
    kind: 'duo',
    name: 'CUTELO E ARPÃO',
    banner: 'Os dois!',
    members: ['mosto', 'tarrafa'],
    color: 0xb0141a,
  },
  // IVETE + ARTHUR (wiki "Ivete Beicur": depois de O Segredo na Floresta "ambos passam a se tratar abertamente como mãe e
  // filho"). Coreografia do dono (2026-11-09, combat/teamSpecials.js CHOREO.mae_filho): o Arthur passa o Rebirth para a
  // doze dela, ela avança atirando e ele cobre de longe com a sniper
  ivete_arthur: {
    id: 'ivete_arthur',
    kind: 'duo',
    name: 'MÃE E FILHO',
    banner: 'Mãe e filho!',
    members: ['ivete', 'arthur'],
    order: ['ivete', 'arthur'],
    color: 0x3aff6a,
    choreo: 'mae_filho',
    sceneProps: { ivete: { show: ['shotgun'], hide: ['shotgunBack'] }, arthur: { show: ['sniperHand'] } },
  },
  // IRMÃOS LUKIC (pedido do dono, 2026-11-12: os gêmeos entram como dois personagens ligados): a Foice Amaldiçoada do
  // cânone — a gadanha do Boris com a bengala do Damir encaixada (combat/teamSpecials.js CHOREO.irmaos_lukic)
  irmaos_lukic: {
    id: 'irmaos_lukic',
    kind: 'duo',
    name: 'A FOICE AMALDIÇOADA',
    banner: 'Irmãos Lukic!',
    members: ['damir', 'boris'],
    order: ['damir', 'boris'],
    color: 0xf2c230,
    choreo: 'irmaos_lukic',
  },
  // ELOY + KEMI (pedido do dono, 2026-11-14; refeito 2026-11-15; cânone: o casal — ela segura o Eloy quando a focinheira
  // pesa): a focinheira, o Moeller Method no ritmo com os tiros dela, o Disparo da Morte e a baqueta do alto
  // (combat/teamSpecials.js CHOREO.eloy_kemi; a cena é PROPOSTA)
  eloy_kemi: {
    id: 'eloy_kemi',
    kind: 'duo',
    name: 'AMOR E SANGUE',
    banner: 'Amor e Sangue!',
    members: ['eloy', 'kemi'],
    order: ['eloy', 'kemi'],
    color: 0xff5a8a,
    choreo: 'eloy_kemi',
    sceneProps: { kemi: { show: ['sniperHand'], hide: ['stowed'] } },
    sceneForms: { kemi: 'fantasma' }, // ela veste as faixas para o Disparo da Morte (cânone: a Fantasma)
  },
  // PSIKOLERA (pedido do dono, 2026-11-14): a banda de Hexatombe — o Eloy (bateria), a Cindy (baixo), o Caio (vocal,
  // 2026-11-17), o Franco (guitarra) e Alê (teclado, 2026-11-18). LANÇADO em 2026-11-18 (dono, 2026-11-13: "só vai ser
  // lançado quando ter todos psikolera"; 2026-11-18: "finalize os psikolera"): vale com 3 da banda na equipe, como os outros
  // grupos, e todos entram de máscara (combat/teamSpecials.js CHOREO.psikolera)
  psikolera: {
    id: 'psikolera',
    kind: 'group',
    name: 'HORA DO SHOW!',
    banner: 'Hora do Show!',
    group: ['eloy', 'cindy', 'caio', 'franco', 'ale'],
    min: 3,
    order: ['eloy', 'cindy', 'caio', 'franco', 'ale'],
    color: 0xc6f03a,
    choreo: 'psikolera',
    masks: { eloy: { show: ['maskOn'] }, cindy: { show: ['maskOn'] }, caio: { show: ['maskOn'] }, franco: { show: ['maskOn'] }, ale: { show: ['maskOn'] } },
  },
  // VAMPIROS (pedido do dono, 2026-11-18: "personagem novo de alguma equipe que falta"): o Raziel, a Sabara e a Alvira,
  // a Primeira Vampira, e (2026-11-19) o Velisar e o Zéfero: a equipe inteira de Hexatombe
  vampiros: {
    id: 'vampiros',
    kind: 'group',
    name: 'MISSA DE SANGUE',
    banner: 'Missa de Sangue!',
    group: ['raziel', 'sabara', 'alvira', 'velisar', 'zefero'],
    min: 3,
    order: ['alvira', 'velisar', 'zefero', 'sabara', 'raziel'],
    color: 0xa01018,
    choreo: 'vampiros',
  },
  // OS ESCRIPTAS (os Marcados do Kian em Calamidade): vale com 3 na equipe e aparecem todos
  escriptas: {
    id: 'escriptas',
    kind: 'group',
    name: 'OS MARCADOS DO KIAN',
    banner: 'Escriptas!',
    group: ['kian', 'gal_sal', 'nubi', 'damir', 'boris', 'artemis'],
    min: 3,
    color: 0xf2c230,
  },
  // Dupla Cristopher + Kaiser (pai e filho: o dublê segura, o filho atira)
  cristopher_kaiser: {
    id: 'cristopher_kaiser',
    kind: 'duo',
    name: 'A MURALHA E O DISPARO',
    banner: 'A Muralha e o Disparo!',
    members: ['cristopher', 'kaiser'],
    color: 0xd9822b,
  },
};

const KIND_ORDER = { group: 0, trio: 1, duo: 2 };

// a ficha de quem está na equipe (aceita id, ficha ou lutador/assistência)
const defOf = (m) => (typeof m === 'string' ? { id: m } : (m && m.def) || m || {});

// id de base (uma versão ou forma conta como o personagem: Colosso → dalmo)
export const linkId = (m) => { const d = defOf(m); return d.baseId || d.id || ''; };

// a entrada da ligação vale para essa ficha? ('kaiser' → qualquer versão; 'kaiser_x' → só ela)
export const matchesEntry = (entry, m) => { const d = defOf(m); return d.id === entry || d.baseId === entry; };

// a ficha faz parte da ligação?
export const inLink = (link, m) => (link.group || link.members).some((e) => matchesEntry(e, m));

// a equipe tem um dos membros que a ligação exige? (sem `anchor`, sempre)
const anchored = (link, defs) => !link.anchor || link.anchor.some((e) => defs.some((d) => matchesEntry(e, d)));

// a equipe tem uma versão que só esta ligação pede pelo nome (o Arthur de OSNF na Equipe E)? Ela ganha da ligação genérica
const byVersion = (link, defs) => ((link.anchor || []).some((e) => defs.some((d) => d.baseId && d.id === e)) ? 1 : 0);

// OS CONVIDADOS: os membros do grupo que não foram escolhidos, já na versão certa. Quem carrega a luta baixa o modelo deles
// (main.js, pve/flow.js) e a cena os chama (combat/teamSpecials.js)
export function linkGuests(link, team, roster) {
  if (!link || link.kind !== 'group') return [];
  const defs = team.map(defOf);
  return link.group.filter((e) => !defs.some((d) => matchesEntry(e, d)))
    .map((e) => { const id = (link.as && link.as[e]) || e; return roster.find((d) => d.id === id) || roster.find((d) => linkId(d) === e); })
    .filter(Boolean);
}
export const guestsOfTeam = (team, roster) => { const T = (team || []).filter(Boolean); return linkGuests(getTeamLink(T), T, roster); };

// quantas entradas da ligação a equipe cobre, e quantas por versão exata
function coverage(link, defs) {
  let hit = 0;
  let exact = 0;
  for (const e of link.group || link.members) {
    const d = defs.find((x) => matchesEntry(e, x));
    if (!d) continue;
    hit++;
    if (d.baseId && d.id === e) exact++;
  }
  return { hit, exact };
}

// RECOMENDAÇÃO NA SELEÇÃO (como no Naruto Storm 4: escolheu o primeiro, o cursor já vai para quem fecha um especial de
// equipe com ele). Entre as ligações que têm TODOS os já escolhidos e ainda têm alguém que falta, ganha: `priority`,
// depois a que fecha a equipe de 3 (grupo/trio antes de dupla), depois a ordem deste arquivo (as equipes mais conhecidas
// primeiro). Devolve a entrada (id) do próximo membro — na ordem da ligação (`order`, senão a lista) — ou null.
// available(entry): o membro existe no elenco (o Rubens dos Abutres ainda não)
export function recommendNext(members, available = () => true) {
  const defs = members.map(defOf).filter((d) => d.id);
  if (!defs.length || defs.length >= 3) return null;
  const best = [];
  Object.values(TEAM_LINKS).forEach((l, order) => {
    if (!defs.every((d) => inLink(l, d))) return;
    const list = l.group || l.members;
    const ordered = l.order ? [...l.order, ...list.filter((e) => !l.order.includes(e))] : list;
    const need = anchored(l, defs) ? ordered : ordered.filter((e) => l.anchor.includes(e));
    const next = (defs.length === 2 ? need : ordered).find((e) => !defs.some((d) => matchesEntry(e, d)) && available(e));
    if (!next) return;
    const three = (l.group ? l.min : l.members.length) >= 3 ? 1 : 0;
    best.push({ next: (l.as && byVersion(l, defs) && l.as[next]) || next, three, order, pr: l.priority || 0, ver: byVersion(l, defs) });
  });
  best.sort((a, b) => b.ver - a.ver || b.pr - a.pr || b.three - a.three || a.order - b.order);
  return best.length ? best[0].next : null;
}

// A ligação da equipe (ou null). members[0] é o líder.
export function getTeamLink(members) {
  if (!members || members.length < 2) return null;
  const defs = members.map(defOf).filter((d) => d.id);
  // duas versões do mesmo personagem contam como um membro
  const people = new Set(defs.map(linkId)).size;
  const leader = defs[0];
  const ok = [];
  Object.values(TEAM_LINKS).forEach((l, order) => {
    if (l.unreleased || !anchored(l, defs)) return;
    const c = coverage(l, defs);
    const entries = (l.group || l.members).length;
    const valid = l.group ? c.hit >= l.min && people >= l.min && new Set(defs.filter((d) => inLink(l, d)).map(linkId)).size >= l.min : c.hit === entries;
    if (valid) ok.push({ l, order, exact: c.exact + byVersion(l, defs), lead: inLink(l, leader) ? 1 : 0 });
  });
  ok.sort((a, b) => (b.l.priority || 0) - (a.l.priority || 0) || KIND_ORDER[a.l.kind] - KIND_ORDER[b.l.kind] || b.exact - a.exact || b.lead - a.lead || a.order - b.order);
  return ok.length ? ok[0].l : null;
}

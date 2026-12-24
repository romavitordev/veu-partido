// CENAS CURTAS DO OUTRO LADO (TODO: "sistema de diálogo em dados", v6.7.0). Cada cena é só dado: quando roda, quem
// fala e a chave do texto. O leitor (ui/DialogueBox.js) mostra a caixa; o Dungeon só pergunta "tem cena para este
// momento?" (pickScene) e não sabe nada de fase nenhuma. O TEXTO mora nas traduções (src/i18n/locales, chaves scene.*),
// então a cena sai no idioma escolhido como o resto da interface.
//
// Formato de uma cena:
//   id       único (vai para run.scenes quando roda: uma vez por tentativa)
//   dungeon  em qual fase (o id de pve/dungeons.js); sem ele, qualquer fase
//   after    { kind, count }: depois da sala do tipo `kind` (fight, waves…) número `count` ficar limpa; nas fases de
//            ondas também 'start' (a abertura), 'wave' (depois da onda `count`) e 'end' (vencida a última; Dungeon.openScene)
//   lines    [{ who, key, if }]
//     who  'player' (quem joga), 'team' (o primeiro do time; a fala some se não houver), o id de um personagem ou
//          alguém de SPEAKERS (quem não é jogável: a Fazendeira)
//     key  chave em src/i18n/locales
//     time (opcional) segundos da gravação: com a voz ligada, a legenda anda junto com ela (as fitas da Eva)
//     if   'team' / 'solo': a fala só entra com time / sozinho
//
// O texto das falas é PROPOSTA (não é fala do cânone): situação da sala, sem inventar história de personagem.
// quem fala nas cenas sem ser do elenco jogável: o nome é uma chave de tradução; o retrato, `portraits[id]` (pve/flow.js)
export const SPEAKERS = {
  fazendeira: { name: 'npc.fazendeira', color: '#c8b070' },
  // a VILA DE DIA (pve/vila.js): o Ferreiro (o retrato do elenco), o Doutor (retrato do doutor.glb) e o Minerador (retrato do minerador.glb, pve/flow.js)
  ferreiro: { name: 'npc.ferreiro', color: '#8e9096' },
  doutor: { name: 'npc.doutor', color: '#9ad8b0' },
  minerador: { name: 'npc.minerador', color: '#e0a060' },
  taverneiro: { name: 'npc.taverneiro', color: '#e0a060' }, // retrato do taverneiro.glb (pve/flow.js)
  // o PORTEIRO nas Minas (pve/minas.js): a verdade depois da luta e as dicas do enigma (retrato do porteiro.glb, pve/flow.js)
  porteiro: { name: 'npc.porteiro', color: '#9ad8b0' },
  porta: { name: 'npc.porta', color: '#6dff9a' }, // a voz robótica do painel (pve/minasCenas.js doorScene)
  // o THIAGO, o companheiro da fase (pve/thiago.js): fala nas conversas da fase inteira (dono, 2026-12-18: "Thiago tem
  // que ter fala nos dialogos tambem") e na escolha do Símbolo. No coop em rede ele não anda junto: Dungeon.startScene tira
  thiago: { name: 'npc.thiago', color: '#e0b84a' },
  // o BUNKER (pve/bunker.js): a voz da Eva van Gloss nas fitas e o documento do Eric Jour (sem retrato: só o nome)
  eva: { name: 'npc.eva', color: '#e0c040' },
  diario: { name: 'npc.diario', color: '#c8b890' },
  kenan: { name: 'npc.kenan', color: '#a8b070' }, // a Caverna Central (pve/caverna.js): 36 anos numa cela; retrato do kenan.glb
  manancial: { name: 'npc.manancial', color: '#b8bcc4' }, // os outros presos das celas
  hoteleiro: { name: 'npc.hoteleiro', color: '#ffc890' }, // o HOTEL (pve/hotel.js)
  crianca: { name: 'npc.crianca', color: '#d8c8c0' }, // quem bate na porta, sem retrato: só a voz
  carente: { name: 'npc.carente', color: '#ff4a3a' },
};

export const SCENES = [
  // SANTO BERÇO, ATO 1 (a Noite na Fazenda): a FAZENDEIRA, a dona da vaca Jennifer, abre a noite, comenta a virada das
  // ondas e fecha o ato mandando o grupo ao Ferreiro (docs/SANTO-BERCO-FASE.md D4/D30; rabugenta, só liga para a
  // fazenda — a wiki). Falas PROPOSTA. Só a ABERTURA é automática (dono, 2026-12-13: "os diálogos não devem ser
  // automáticos, apenas o inicial"); as outras são de CONVERSA (after.kind 'talk': o jogador vai até ela e aperta o
  // interagir; pve/fazenda.js talkScene escolhe qual, Dungeon.talkTo abre por sceneById).
  {
    id: 'santo_berco_abertura',
    dungeon: 'santo_berco',
    after: { kind: 'start', count: 1 },
    lines: [
      { who: 'fazendeira', key: 'scene.santo_berco_abertura.1' },
      { who: 'fazendeira', key: 'scene.santo_berco_abertura.2' },
      { who: 'fazendeira', key: 'scene.santo_berco_abertura.3' },
      { who: 'player', key: 'scene.santo_berco_abertura.4' },
      { who: 'thiago', key: 'scene.santo_berco_abertura.7' },
      { who: 'team', key: 'scene.santo_berco_abertura.5', if: 'team' },
      { who: 'fazendeira', key: 'scene.santo_berco_abertura.6' },
    ],
  },
  {
    id: 'santo_berco_cobras',
    dungeon: 'santo_berco',
    after: { kind: 'talk', count: 1 }, // o conselho (opcional) depois da 2ª onda
    lines: [
      { who: 'fazendeira', key: 'scene.santo_berco_cobras.1' },
      { who: 'player', key: 'scene.santo_berco_cobras.2' },
      { who: 'thiago', key: 'scene.santo_berco_cobras.3' },
    ],
  },
  {
    id: 'santo_berco_fim',
    dungeon: 'santo_berco',
    after: { kind: 'talk', count: 2 }, // vencida a névoa grossa: a fase só acaba falando com ela
    lines: [
      { who: 'fazendeira', key: 'scene.santo_berco_fim.1' },
      { who: 'fazendeira', key: 'scene.santo_berco_fim.2' },
      { who: 'thiago', key: 'scene.santo_berco_fim.4' },
      { who: 'player', key: 'scene.santo_berco_fim.3' },
    ],
  },
  {
    id: 'santo_berco_fazendeira', // a fala de sempre (pode repetir), quando ela não tem nada novo
    dungeon: 'santo_berco',
    after: { kind: 'talk', count: 3 },
    lines: [{ who: 'fazendeira', key: 'scene.santo_berco_fazendeira.1' }],
  },
  // A VILA DE DIA (fim do Ato 1; docs/CLAUDE-HANDOFF-SANTO-BERCO.md, Etapa B): todas de CONVERSA (o jogador escolhe
  // quando; pve/vila.js talkScene). O Minerador fala dos cristais pelo que já está confirmado das galerias (D16/D17).
  {
    id: 'santo_berco_vila_fazendeira', // de dia, na Fazenda (pode repetir)
    dungeon: 'santo_berco',
    after: { kind: 'talk', count: 10 },
    lines: [{ who: 'fazendeira', key: 'scene.santo_berco_vila_fazendeira.1' }],
  },
  // as PLANTAS das hortas (dono, 2026-12-23; pve/hortas.js). PROPOSTA
  { id: 'santo_berco_vila_fazendeira_pede', dungeon: 'santo_berco', after: { kind: 'talk', count: 80 }, lines: [
    { who: 'fazendeira', key: 'scene.santo_berco_vila_fazendeira_pede.1' },
    { who: 'fazendeira', key: 'scene.santo_berco_vila_fazendeira_pede.2' },
  ] },
  { id: 'santo_berco_vila_fazendeira_lembra', dungeon: 'santo_berco', after: { kind: 'talk', count: 81 }, lines: [{ who: 'fazendeira', key: 'scene.santo_berco_vila_fazendeira_lembra.1' }] },
  { id: 'santo_berco_vila_fazendeira_plantas', dungeon: 'santo_berco', after: { kind: 'talk', count: 82 }, lines: [{ who: 'fazendeira', key: 'scene.santo_berco_vila_fazendeira_plantas.1' }] },
  {
    id: 'santo_berco_vila_ferreiro',
    dungeon: 'santo_berco',
    after: { kind: 'talk', count: 11 },
    lines: [
      { who: 'ferreiro', key: 'scene.santo_berco_vila_ferreiro.1' },
      { who: 'ferreiro', key: 'scene.santo_berco_vila_ferreiro.2' },
      { who: 'thiago', key: 'scene.santo_berco_vila_ferreiro.4' },
      { who: 'player', key: 'scene.santo_berco_vila_ferreiro.3' },
    ],
  },
  {
    id: 'santo_berco_vila_ferreiro_de_novo',
    dungeon: 'santo_berco',
    after: { kind: 'talk', count: 12 },
    lines: [{ who: 'ferreiro', key: 'scene.santo_berco_vila_ferreiro_de_novo.1' }],
  },
  {
    id: 'santo_berco_vila_doutor', // a cura de graça (uma vez) e o Curativo para as Minas
    dungeon: 'santo_berco',
    after: { kind: 'talk', count: 13 },
    lines: [
      // dono, 2026-12-21: cura de graça só quem está ferido; o CRISTAL VERDE (o item do cânone) em troca das ervas (pve/vila.js)
      { who: 'doutor', key: 'scene.santo_berco_vila_doutor.5' },
      { who: 'doutor', key: 'scene.santo_berco_vila_doutor.7' }, // a quantidade vem da dificuldade (vila.js herbCount)
      { who: 'thiago', key: 'scene.santo_berco_vila_doutor.3' },
    ],
  },
  { id: 'santo_berco_vila_doutor_ervas', dungeon: 'santo_berco', after: { kind: 'talk', count: 51 }, lines: [{ who: 'doutor', key: 'scene.santo_berco_vila_doutor_ervas.1' }] },
  { id: 'santo_berco_vila_doutor_cura', dungeon: 'santo_berco', after: { kind: 'talk', count: 52 }, lines: [{ who: 'doutor', key: 'scene.santo_berco_vila_doutor_cura.1' }] },
  { id: 'santo_berco_vila_doutor_lembra', dungeon: 'santo_berco', after: { kind: 'talk', count: 53 }, lines: [{ who: 'doutor', key: 'scene.santo_berco_vila_doutor_lembra.2' }] },
  // a FORJA (dono, 2026-12-21): a 2ª conversa com o Ferreiro é o pedido; a tarefa é feita na forja (pve/vila.js). PROPOSTA
  { id: 'santo_berco_vila_ferreiro_pede', dungeon: 'santo_berco', after: { kind: 'talk', count: 54 }, lines: [
    { who: 'ferreiro', key: 'scene.santo_berco_vila_ferreiro_pede.1' },
    { who: 'ferreiro', key: 'scene.santo_berco_vila_ferreiro_pede.2' },
  ] },
  { id: 'santo_berco_vila_ferreiro_lembra', dungeon: 'santo_berco', after: { kind: 'talk', count: 55 }, lines: [{ who: 'ferreiro', key: 'scene.santo_berco_vila_ferreiro_lembra.1' }] },
  // o TAVERNEIRO DE LUTO pela Jennifer (dono, 2026-12-21): sem cardápio, só a fala
  { id: 'santo_berco_vila_taverneiro_luto', dungeon: 'santo_berco', after: { kind: 'talk', count: 56 }, lines: [
    { who: 'taverneiro', key: 'scene.santo_berco_vila_taverneiro_luto.1' },
    { who: 'taverneiro', key: 'scene.santo_berco_vila_taverneiro_luto.2' },
  ] },
  {
    id: 'santo_berco_vila_doutor_de_novo',
    dungeon: 'santo_berco',
    after: { kind: 'talk', count: 14 },
    lines: [{ who: 'doutor', key: 'scene.santo_berco_vila_doutor_de_novo.1' }],
  },
  {
    id: 'santo_berco_vila_minerador', // depois dele, falar de novo é PARTIR PARA AS MINAS
    dungeon: 'santo_berco',
    after: { kind: 'talk', count: 15 },
    lines: [
      { who: 'minerador', key: 'scene.santo_berco_vila_minerador.1' },
      { who: 'minerador', key: 'scene.santo_berco_vila_minerador.2' },
      { who: 'minerador', key: 'scene.santo_berco_vila_minerador.3' },
      { who: 'player', key: 'scene.santo_berco_vila_minerador.4' },
      { who: 'thiago', key: 'scene.santo_berco_vila_minerador.5' },
    ],
  },
  // AS MINAS (pve/minas.js): o Minerador para na entrada de cada mina e explica o cristal dela (dono, 2026-12-13:
  // "Minerador pode parar em alguns momentos para diálogo e explicação sobre os cristais"). Paráfrases do ep. 13
  { id: 'santo_berco_minas_verde', dungeon: 'santo_berco', after: { kind: 'talk', count: 16 }, lines: [
    { who: 'minerador', key: 'scene.santo_berco_minas_verde.1' },
    { who: 'minerador', key: 'scene.santo_berco_minas_verde.2' },
    { who: 'thiago', key: 'scene.santo_berco_minas_verde.5' },
    { who: 'minerador', key: 'scene.santo_berco_minas_verde.3' },
    { who: 'player', key: 'scene.santo_berco_minas_verde.4' },
  ] },
  { id: 'santo_berco_minas_vermelha', dungeon: 'santo_berco', after: { kind: 'talk', count: 17 }, lines: [
    { who: 'minerador', key: 'scene.santo_berco_minas_vermelha.1' },
    { who: 'minerador', key: 'scene.santo_berco_minas_vermelha.2' },
    { who: 'player', key: 'scene.santo_berco_minas_vermelha.3' },
    { who: 'minerador', key: 'scene.santo_berco_minas_vermelha.4' },
    { who: 'thiago', key: 'scene.santo_berco_minas_vermelha.5' },
  ] },
  { id: 'santo_berco_minas_azul', dungeon: 'santo_berco', after: { kind: 'talk', count: 18 }, lines: [
    { who: 'minerador', key: 'scene.santo_berco_minas_azul.1' },
    { who: 'minerador', key: 'scene.santo_berco_minas_azul.2' },
    { who: 'player', key: 'scene.santo_berco_minas_azul.3' },
    { who: 'thiago', key: 'scene.santo_berco_minas_azul.4' },
  ] },
  // o aviso antes do MINI CHEFE da mina azul (dono, 2026-12-13: "precisa de dialogo do minerador falando para tomar
  // cuidado com ele"): o som de aspirador (ep. 13), o rosto e o ar (D10); a pedra vermelha fica de dica (D10, o fim dele)
  { id: 'santo_berco_minas_succ', dungeon: 'santo_berco', after: { kind: 'talk', count: 20 }, lines: [
    { who: 'minerador', key: 'scene.santo_berco_minas_succ.1' },
    { who: 'minerador', key: 'scene.santo_berco_minas_succ.2' },
    { who: 'player', key: 'scene.santo_berco_minas_succ.3' },
    { who: 'minerador', key: 'scene.santo_berco_minas_succ.4' },
    { who: 'thiago', key: 'scene.santo_berco_minas_succ.6' },
    { who: 'minerador', key: 'scene.santo_berco_minas_succ.5' },
  ] },
  // A VERDADE (cânone, ep. 13; D20; reescrita em 2026-12-17 pelo pedido do dono): depois da luta o Porteiro conta que foi Manancial, que libertou o Ajudante e o
  // Coletor, que os Luzidios estão sob o Santo e que o Ferreiro é o pai dele — e leva a equipe à Porta. Paráfrase PROPOSTA
  { id: 'santo_berco_minas_verdade', dungeon: 'santo_berco', after: { kind: 'talk', count: 21 }, lines: [
    { who: 'porteiro', key: 'scene.santo_berco_minas_verdade.1' },
    { who: 'porteiro', key: 'scene.santo_berco_minas_verdade.2' },
    { who: 'player', key: 'scene.santo_berco_minas_verdade.3' },
    { who: 'porteiro', key: 'scene.santo_berco_minas_verdade.4' },
    { who: 'thiago', key: 'scene.santo_berco_minas_verdade.8' },
    { who: 'porteiro', key: 'scene.santo_berco_minas_verdade.5' },
    { who: 'player', key: 'scene.santo_berco_minas_verdade.6' },
    { who: 'porteiro', key: 'scene.santo_berco_minas_verdade.7' },
  ] },
  // A ESCOLHA DO SÍMBOLO (pve/simbolo.js, dono 2026-12-18). 'bearer' = o jogador que se ofereceu (Dungeon.speakerOf)
  { id: 'santo_berco_simbolo', dungeon: 'santo_berco', after: { kind: 'talk', count: 22 }, lines: [
    { who: 'porteiro', key: 'scene.santo_berco_simbolo.1' },
    { who: 'porteiro', key: 'scene.santo_berco_simbolo.2' },
    { who: 'player', key: 'scene.santo_berco_simbolo.3' },
    { who: 'porteiro', key: 'scene.santo_berco_simbolo.4' },
    { who: 'thiago', key: 'scene.santo_berco_simbolo.5' },
  ] },
  { id: 'santo_berco_simbolo_thiago', dungeon: 'santo_berco', after: { kind: 'talk', count: 23 }, lines: [
    { who: 'player', key: 'scene.santo_berco_simbolo_thiago.1' },
    { who: 'thiago', key: 'scene.santo_berco_simbolo_thiago.2' },
    { who: 'thiago', key: 'scene.santo_berco_simbolo_thiago.3' },
    { who: 'thiago', key: 'scene.santo_berco_simbolo_thiago.4' },
  ] },
  { id: 'santo_berco_simbolo_insiste', dungeon: 'santo_berco', after: { kind: 'talk', count: 24 }, lines: [
    { who: 'bearer', key: 'scene.santo_berco_simbolo_insiste.1' },
    { who: 'thiago', key: 'scene.santo_berco_simbolo_insiste.2' },
    { who: 'bearer', key: 'scene.santo_berco_simbolo_insiste.3' },
    { who: 'thiago', key: 'scene.santo_berco_simbolo_insiste.4' },
  ] },
  { id: 'santo_berco_simbolo_perdeu', dungeon: 'santo_berco', after: { kind: 'talk', count: 25 }, lines: [
    { who: 'thiago', key: 'scene.santo_berco_simbolo_perdeu.1' },
    { who: 'thiago', key: 'scene.santo_berco_simbolo_perdeu.2' },
    { who: 'bearer', key: 'scene.santo_berco_simbolo_perdeu.3' },
    { who: 'thiago', key: 'scene.santo_berco_simbolo_perdeu.4' },
  ] },
  { id: 'santo_berco_simbolo_venceu', dungeon: 'santo_berco', after: { kind: 'talk', count: 26 }, lines: [
    { who: 'thiago', key: 'scene.santo_berco_simbolo_venceu.1' },
    { who: 'thiago', key: 'scene.santo_berco_simbolo_venceu.2' },
    { who: 'bearer', key: 'scene.santo_berco_simbolo_venceu.3' },
  ] },
  { id: 'santo_berco_simbolo_dupla', dungeon: 'santo_berco', after: { kind: 'talk', count: 27 }, lines: [ // coop em rede, sem o Thiago
    { who: 'bearer', key: 'scene.santo_berco_simbolo_dupla.1' },
    { who: 'porteiro', key: 'scene.santo_berco_simbolo_dupla.2' },
  ] },
  // o jogador levou a marca: cego, pelos olhos dele (pve/luzidio.js; cânone, ep. 14: só os companheiros têm cor)
  { id: 'santo_berco_simbolo_cego', dungeon: 'santo_berco', after: { kind: 'talk', count: 31 }, lines: [
    { who: 'bearer', key: 'scene.santo_berco_simbolo_cego.1' },
    { who: 'bearer', key: 'scene.santo_berco_simbolo_cego.2' },
    { who: 'thiago', key: 'scene.santo_berco_simbolo_cego.3' },
  ] },
  // A JENNIFER MORREU (pve/fazenda.js talkScene): as falas da Fazendeira de luto
  { id: 'santo_berco_fim_luto', dungeon: 'santo_berco', after: { kind: 'talk', count: 28 }, lines: [
    { who: 'fazendeira', key: 'scene.santo_berco_fim_luto.1' },
    { who: 'thiago', key: 'scene.santo_berco_fim_luto.5' },
    { who: 'fazendeira', key: 'scene.santo_berco_fim_luto.2' },
    { who: 'player', key: 'scene.santo_berco_fim_luto.3' },
    { who: 'fazendeira', key: 'scene.santo_berco_fim_luto.4' },
  ] },
  { id: 'santo_berco_fazendeira_luto', dungeon: 'santo_berco', after: { kind: 'talk', count: 29 }, lines: [{ who: 'fazendeira', key: 'scene.santo_berco_fazendeira_luto.1' }] },
  { id: 'santo_berco_vila_fazendeira_luto', dungeon: 'santo_berco', after: { kind: 'talk', count: 30 }, lines: [{ who: 'fazendeira', key: 'scene.santo_berco_vila_fazendeira_luto.1' }] },
  { id: 'santo_berco_minas_pretos', dungeon: 'santo_berco', after: { kind: 'talk', count: 19 }, lines: [
    { who: 'minerador', key: 'scene.santo_berco_minas_pretos.1' },
    { who: 'minerador', key: 'scene.santo_berco_minas_pretos.2' },
    { who: 'player', key: 'scene.santo_berco_minas_pretos.3' },
    { who: 'thiago', key: 'scene.santo_berco_minas_pretos.4' },
  ] },
  {
    id: 'espreitador_copias',
    dungeon: 'espreitador',
    after: { kind: 'fight', count: 1 },
    lines: [
      { who: 'player', key: 'scene.espreitador_copias.1' },
      { who: 'team', key: 'scene.espreitador_copias.2', if: 'team' },
      { who: 'player', key: 'scene.espreitador_copias.3', if: 'solo' },
      { who: 'player', key: 'scene.espreitador_copias.4' },
    ],
  },
  // OS LUGARES de Explorar Santo Berço (pve/vila.js EXPLORE; PROPOSTA as falas: o Hotel do ep. 10–13, onde a equipe
  // dormiu e ouviu o barulho de aspirador que voltou no Succ; a Torre; as estátuas dos Guardiões em volta do Labirinto)
  { id: 'santo_berco_vila_olhar_hotel', dungeon: 'santo_berco', after: { kind: 'sb3', count: 60 }, lines: [
    { who: 'player', key: 'scene.santo_berco_vila_olhar_hotel.1' },
    { who: 'thiago', key: 'scene.santo_berco_vila_olhar_hotel.2' },
  ] },
  { id: 'santo_berco_vila_olhar_torre', dungeon: 'santo_berco', after: { kind: 'sb3', count: 61 }, lines: [
    { who: 'player', key: 'scene.santo_berco_vila_olhar_torre.1' },
    { who: 'thiago', key: 'scene.santo_berco_vila_olhar_torre.2' },
    { who: 'player', key: 'scene.santo_berco_vila_olhar_torre.3' },
  ] },
  // DENTRO DA TORRE (pve/torreSino.js): as três pistas e o Ferreiro, que é o pai do Porteiro e disfarça
  { id: 'santo_berco_vila_torre_cama', dungeon: 'santo_berco', after: { kind: 'sb3', count: 80 }, lines: [
    { who: 'player', key: 'scene.santo_berco_vila_torre_cama.1' },
    { who: 'thiago', key: 'scene.santo_berco_vila_torre_cama.2' },
  ] },
  { id: 'santo_berco_vila_torre_sino', dungeon: 'santo_berco', after: { kind: 'sb3', count: 81 }, lines: [
    { who: 'player', key: 'scene.santo_berco_vila_torre_sino.1' },
    { who: 'thiago', key: 'scene.santo_berco_vila_torre_sino.2' },
  ] },
  { id: 'santo_berco_vila_torre_papeis', dungeon: 'santo_berco', after: { kind: 'sb3', count: 82 }, lines: [
    { who: 'player', key: 'scene.santo_berco_vila_torre_papeis.1' },
    { who: 'thiago', key: 'scene.santo_berco_vila_torre_papeis.2' },
  ] },
  { id: 'santo_berco_vila_torre_ferreiro', dungeon: 'santo_berco', after: { kind: 'sb3', count: 83 }, lines: [
    { who: 'player', key: 'scene.santo_berco_vila_torre_ferreiro.1' },
    { who: 'ferreiro', key: 'scene.santo_berco_vila_torre_ferreiro.2' },
    { who: 'thiago', key: 'scene.santo_berco_vila_torre_ferreiro.3' },
    { who: 'ferreiro', key: 'scene.santo_berco_vila_torre_ferreiro.4' },
  ] },
  // o HOTEL (pve/hotel.js): os quartos para arrumar, as quatro regras e o que ele diz na manhã seguinte
  { id: 'santo_berco_vila_hoteleiro', dungeon: 'santo_berco', after: { kind: 'sb3', count: 85 }, lines: [
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro.1' },
    { who: 'player', key: 'scene.santo_berco_vila_hoteleiro.2' },
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro.3' },
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro.4' },
    { who: 'thiago', key: 'scene.santo_berco_vila_hoteleiro.5' },
  ] },
  { id: 'santo_berco_vila_hoteleiro_lembra', dungeon: 'santo_berco', after: { kind: 'sb3', count: 86 }, lines: [
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_lembra.1' },
  ] },
  { id: 'santo_berco_vila_hoteleiro_paga', dungeon: 'santo_berco', after: { kind: 'sb3', count: 87 }, lines: [
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_paga.1' },
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_paga.2' },
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_paga.3' },
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_paga.4' },
    { who: 'player', key: 'scene.santo_berco_vila_hoteleiro_paga.5' },
  ] },
  { id: 'santo_berco_vila_hoteleiro_cama', dungeon: 'santo_berco', after: { kind: 'sb3', count: 88 }, lines: [
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_cama.1' },
  ] },
  { id: 'santo_berco_vila_hoteleiro_manha', dungeon: 'santo_berco', after: { kind: 'sb3', count: 89 }, lines: [
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_manha.1' },
    { who: 'player', key: 'scene.santo_berco_vila_hoteleiro_manha.2' },
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_manha.3' },
  ] },
  { id: 'santo_berco_vila_hoteleiro_venceu', dungeon: 'santo_berco', after: { kind: 'sb3', count: 90 }, lines: [
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_venceu.1' },
    { who: 'player', key: 'scene.santo_berco_vila_hoteleiro_venceu.2' },
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_venceu.3' },
  ] },
  { id: 'santo_berco_vila_hoteleiro_perdeu', dungeon: 'santo_berco', after: { kind: 'sb3', count: 91 }, lines: [
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_perdeu.1' },
    { who: 'player', key: 'scene.santo_berco_vila_hoteleiro_perdeu.2' },
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_perdeu.3' },
  ] },
  { id: 'santo_berco_vila_hoteleiro_de_novo', dungeon: 'santo_berco', after: { kind: 'sb3', count: 92 }, lines: [
    { who: 'hoteleiro', key: 'scene.santo_berco_vila_hoteleiro_de_novo.1' },
  ] },
  { id: 'santo_berco_vila_olhar_estatuas', dungeon: 'santo_berco', after: { kind: 'sb3', count: 62 }, lines: [
    { who: 'player', key: 'scene.santo_berco_vila_olhar_estatuas.1' },
    { who: 'thiago', key: 'scene.santo_berco_vila_olhar_estatuas.2' },
  ] },
  // O BUNKER E O LABIRINTO (Santo Berço, ep. 14; pve/bunker.js e pve/labirinto.js): abertas pelo próprio andamento
  // (Dungeon.playSceneById / a conversa com cada documento), não pela contagem de salas
  { id: 'santo_berco_bunker_entrada', dungeon: 'santo_berco', after: { kind: 'sb3', count: 40 }, lines: [
    { who: 'player', key: 'scene.santo_berco_bunker_entrada.1' },
    { who: 'thiago', key: 'scene.santo_berco_bunker_entrada.2' },
    { who: 'porteiro', key: 'scene.santo_berco_bunker_entrada.3' },
  ] },
  { id: 'santo_berco_bunker_maquete', dungeon: 'santo_berco', after: { kind: 'sb3', count: 41 }, lines: [
    { who: 'player', key: 'scene.santo_berco_bunker_maquete.1' },
    { who: 'thiago', key: 'scene.santo_berco_bunker_maquete.2' },
  ] },
  { id: 'santo_berco_bunker_fita_amarela', dungeon: 'santo_berco', after: { kind: 'sb3', count: 42 }, lines: [
    { who: 'eva', key: 'scene.santo_berco_bunker_fita_amarela.1', time: 13.3 },
    { who: 'eva', key: 'scene.santo_berco_bunker_fita_amarela.2', time: 15.1 },
    { who: 'eva', key: 'scene.santo_berco_bunker_fita_amarela.3', time: 37.5 },
  ] },
  { id: 'santo_berco_bunker_fita_vermelha', dungeon: 'santo_berco', after: { kind: 'sb3', count: 43 }, lines: [
    { who: 'eva', key: 'scene.santo_berco_bunker_fita_vermelha.1', time: 19.6 },
    { who: 'eva', key: 'scene.santo_berco_bunker_fita_vermelha.2', time: 27.8 },
  ] },
  { id: 'santo_berco_bunker_fita_azul', dungeon: 'santo_berco', after: { kind: 'sb3', count: 44 }, lines: [
    { who: 'eva', key: 'scene.santo_berco_bunker_fita_azul.1', time: 20.5 },
    { who: 'eva', key: 'scene.santo_berco_bunker_fita_azul.2', time: 18.4 },
    { who: 'eva', key: 'scene.santo_berco_bunker_fita_azul.3', time: 20.9 },
    { who: 'eva', key: 'scene.santo_berco_bunker_fita_azul.4', time: 24.5 },
    { who: 'player', key: 'scene.santo_berco_bunker_fita_azul.5' },
  ] },
  { id: 'santo_berco_bunker_diario', dungeon: 'santo_berco', after: { kind: 'sb3', count: 45 }, lines: [
    { who: 'diario', key: 'scene.santo_berco_bunker_diario.1' },
    { who: 'diario', key: 'scene.santo_berco_bunker_diario.2' },
    { who: 'thiago', key: 'scene.santo_berco_bunker_diario.3' },
  ] },
  { id: 'santo_berco_bunker_cobaia', dungeon: 'santo_berco', after: { kind: 'sb3', count: 46 }, lines: [
    { who: 'thiago', key: 'scene.santo_berco_bunker_cobaia.1' },
    { who: 'player', key: 'scene.santo_berco_bunker_cobaia.2' },
  ] },
  { id: 'santo_berco_bunker_folha', dungeon: 'santo_berco', after: { kind: 'sb3', count: 47 }, lines: [
    { who: 'player', key: 'scene.santo_berco_bunker_folha.1' },
  ] },
  { id: 'santo_berco_bunker_porteiro', dungeon: 'santo_berco', after: { kind: 'sb3', count: 48 }, lines: [
    { who: 'porteiro', key: 'scene.santo_berco_bunker_porteiro.1' },
    { who: 'porteiro', key: 'scene.santo_berco_bunker_porteiro.2' },
    { who: 'thiago', key: 'scene.santo_berco_bunker_porteiro.3' },
    { who: 'porteiro', key: 'scene.santo_berco_bunker_porteiro.4' },
    // QUEM LEVA O SÍMBOLO (escolhido na Porta das Minas; PROPOSTA, D25: o preço anunciado, sem dizer qual)
    { who: 'porteiro', key: 'scene.santo_berco_bunker_porteiro.b1', if: 'thiagoBears' },
    { who: 'thiago', key: 'scene.santo_berco_bunker_porteiro.b2', if: 'thiagoBears' },
    { who: 'porteiro', key: 'scene.santo_berco_bunker_porteiro.b3', if: 'playerBears' },
    { who: 'bearer', key: 'scene.santo_berco_bunker_porteiro.b4', if: 'playerBears' },
    { who: 'porteiro', key: 'scene.santo_berco_bunker_porteiro.b5', if: 'thiagoBears' },
    { who: 'porteiro', key: 'scene.santo_berco_bunker_porteiro.b5', if: 'playerBears' },
    { who: 'porteiro', key: 'scene.santo_berco_bunker_porteiro.5' },
    { who: 'player', key: 'scene.santo_berco_bunker_porteiro.6' },
    { who: 'player', key: 'scene.santo_berco_bunker_porteiro.7' }, // CÂNONE (ep. 14): quem dá o nome é a Liz; fica com ela quando a Equipe E estiver completa (TODO)
    { who: 'porteiro', key: 'scene.santo_berco_bunker_porteiro.8' },
  ] },
  { id: 'santo_berco_labirinto_entrada', dungeon: 'santo_berco', after: { kind: 'sb3', count: 49 }, lines: [
    { who: 'thiago', key: 'scene.santo_berco_labirinto_entrada.1' },
    { who: 'player', key: 'scene.santo_berco_labirinto_entrada.2' },
    { who: 'thiago', key: 'scene.santo_berco_labirinto_entrada.3' },
    { who: 'bearer', key: 'scene.santo_berco_labirinto_entrada.b1', if: 'playerBears' },
  ] },
  { id: 'santo_berco_labirinto_caverna', dungeon: 'santo_berco', after: { kind: 'sb3', count: 50 }, lines: [
    { who: 'thiago', key: 'scene.santo_berco_labirinto_caverna.1' },
    { who: 'player', key: 'scene.santo_berco_labirinto_caverna.2' },
    { who: 'thiago', key: 'scene.santo_berco_labirinto_caverna.3' },
    { who: 'thiago', key: 'scene.santo_berco_labirinto_caverna.b1', if: 'thiagoBears' },
    { who: 'bearer', key: 'scene.santo_berco_labirinto_caverna.b2', if: 'playerBears' },
  ] },
  // A CAVERNA CENTRAL (Ato 4, ep. 15 e 16; pve/caverna.js): a boca, as seis celas, o Kenan, a mochila e o coração.
  // Falas PROPOSTA (paráfrases da situação, não citações)
  { id: 'santo_berco_caverna_entrada', dungeon: 'santo_berco', after: { kind: 'sb3', count: 70 }, lines: [
    { who: 'player', key: 'scene.santo_berco_caverna_entrada.1' },
    { who: 'thiago', key: 'scene.santo_berco_caverna_entrada.2' },
    { who: 'player', key: 'scene.santo_berco_caverna_entrada.3' },
    { who: 'bearer', key: 'scene.santo_berco_caverna_entrada.4', if: 'playerBears' },
    { who: 'thiago', key: 'scene.santo_berco_caverna_entrada.5', if: 'thiagoBears' },
  ] },
  { id: 'santo_berco_caverna_celas', dungeon: 'santo_berco', after: { kind: 'sb3', count: 71 }, lines: [
    { who: 'thiago', key: 'scene.santo_berco_caverna_celas.1' },
    { who: 'player', key: 'scene.santo_berco_caverna_celas.2' },
    { who: 'kenan', key: 'scene.santo_berco_caverna_celas.3' },
  ] },
  { id: 'santo_berco_cela_vazia', dungeon: 'santo_berco', after: { kind: 'sb3', count: 72 }, lines: [
    { who: 'player', key: 'scene.santo_berco_cela_vazia.1' },
  ] },
  { id: 'santo_berco_cela_jovem', dungeon: 'santo_berco', after: { kind: 'sb3', count: 73 }, lines: [
    { who: 'manancial', key: 'scene.santo_berco_cela_jovem.1' },
    { who: 'player', key: 'scene.santo_berco_cela_jovem.2' },
    { who: 'manancial', key: 'scene.santo_berco_cela_jovem.3' },
    { who: 'thiago', key: 'scene.santo_berco_cela_jovem.4' },
  ] },
  { id: 'santo_berco_cela_velho', dungeon: 'santo_berco', after: { kind: 'sb3', count: 74 }, lines: [
    { who: 'manancial', key: 'scene.santo_berco_cela_velho.1' },
    { who: 'player', key: 'scene.santo_berco_cela_velho.2' },
    { who: 'manancial', key: 'scene.santo_berco_cela_velho.3' },
    { who: 'thiago', key: 'scene.santo_berco_cela_velho.4' },
  ] },
  { id: 'santo_berco_cela_catatonico', dungeon: 'santo_berco', after: { kind: 'sb3', count: 75 }, lines: [
    { who: 'player', key: 'scene.santo_berco_cela_catatonico.1' },
    { who: 'thiago', key: 'scene.santo_berco_cela_catatonico.2' },
  ] },
  { id: 'santo_berco_cela_ataque', dungeon: 'santo_berco', after: { kind: 'sb3', count: 76 }, lines: [
    { who: 'manancial', key: 'scene.santo_berco_cela_ataque.1' },
    { who: 'thiago', key: 'scene.santo_berco_cela_ataque.2' },
  ] },
  { id: 'santo_berco_cela_kenan', dungeon: 'santo_berco', after: { kind: 'sb3', count: 77 }, lines: [
    { who: 'kenan', key: 'scene.santo_berco_cela_kenan.1' },
    { who: 'player', key: 'scene.santo_berco_cela_kenan.2' },
    { who: 'kenan', key: 'scene.santo_berco_cela_kenan.3' },
  ] }, // aqui entra a lembrança (pve/cavernaCenas.js) e a conversa continua
  { id: 'santo_berco_cela_kenan_volta', dungeon: 'santo_berco', after: { kind: 'sb3', count: 84 }, lines: [
    { who: 'player', key: 'scene.santo_berco_cela_kenan.5' },
    { who: 'kenan', key: 'scene.santo_berco_cela_kenan.6' },
    { who: 'kenan', key: 'scene.santo_berco_cela_kenan.7' },
    { who: 'thiago', key: 'scene.santo_berco_cela_kenan.8' },
    { who: 'kenan', key: 'scene.santo_berco_cela_kenan.9' },
  ] },
  { id: 'santo_berco_caverna_mochila', dungeon: 'santo_berco', after: { kind: 'sb3', count: 78 }, lines: [
    { who: 'kenan', key: 'scene.santo_berco_caverna_mochila.1' },
    { who: 'thiago', key: 'scene.santo_berco_caverna_mochila.2' },
    { who: 'player', key: 'scene.santo_berco_caverna_mochila.3' },
    { who: 'kenan', key: 'scene.santo_berco_caverna_mochila.4' },
    { who: 'player', key: 'scene.santo_berco_caverna_mochila.5' },
    { who: 'thiago', key: 'scene.santo_berco_caverna_mochila.6' },
  ] },
  { id: 'santo_berco_caverna_coracao', dungeon: 'santo_berco', after: { kind: 'sb3', count: 79 }, lines: [
    { who: 'player', key: 'scene.santo_berco_caverna_coracao.1' },
    { who: 'kenan', key: 'scene.santo_berco_caverna_coracao.2' },
    { who: 'thiago', key: 'scene.santo_berco_caverna_coracao.3' },
    { who: 'kenan', key: 'scene.santo_berco_caverna_coracao.4' },
  ] },
];

// A cena deste momento (ou null). ctx: { dungeon, kind, count, hasTeam, seen: [ids que já rodaram] }.
// Devolve a cena com as falas já filtradas pela condição (sem fala nenhuma, não há cena).
export function pickScene(ctx, list = SCENES) {
  const seen = ctx.seen || [];
  for (const s of list) {
    if (seen.includes(s.id)) continue;
    if (s.dungeon && s.dungeon !== ctx.dungeon) continue;
    if (!s.after || s.after.kind !== ctx.kind || s.after.count !== ctx.count) continue;
    const lines = s.lines.filter((l) => lineOk(l, ctx.hasTeam, ctx.bearer));
    if (lines.length) return { id: s.id, lines };
  }
  return null;
}

// uma cena pelo id (as conversas com NPC: o jogador escolhe quando), com as falas filtradas por time/sozinho
// as condições de uma fala: 'team'/'solo' (com ou sem parceiro) e, depois da Porta das Minas, QUEM LEVA O SÍMBOLO
// (pve/simbolo.js, run.simbolo): 'thiagoBears' quando é o Thiago, 'playerBears' quando é um jogador ('p1' | 'p2')
function lineOk(l, hasTeam, bearer) {
  if (l.if === 'team' && !hasTeam) return false;
  if (l.if === 'solo' && hasTeam) return false;
  if (l.who === 'team' && !hasTeam) return false;
  if (l.if === 'thiagoBears' && bearer !== 'thiago') return false;
  if (l.if === 'playerBears' && bearer !== 'p1' && bearer !== 'p2') return false;
  return true;
}

export function sceneById(id, hasTeam = false, list = SCENES, bearer = null) {
  const s = list.find((q) => q.id === id);
  if (!s) return null;
  const lines = s.lines.filter((l) => lineOk(l, hasTeam, bearer));
  return lines.length ? { id: s.id, lines } : null;
}

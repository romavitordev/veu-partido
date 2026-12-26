// AS FALAS DOS COURAÇAS (por enquanto, a ESCARLATA). Fatos (wiki): a líder dos donos do Ferro Velho, em Hexatombe; faz os outros se
// apaixonarem e obedecerem; a guerra da equipe com os Mascarados e a PSIKOLERA; morre queimada pelo Labirinto; o Aguiar matou um
// dos dela com dinamite; a arte dela com o Eloy (Arquivos Secretos). O texto é PROPOSTA, com as nossas palavras.
export const COURACAS_NAMES = { escarlata: 'Escarlata' };

export const COURACAS_VOICES = {
  escarlata: {
    open: {
      ally: (o) => `${o.name}. Ajeita essa armadura. Os meus andam bonitos.`,
      rival: (o) => `${o.group}? Que pena, ${o.name}. Você ficaria melhor do meu lado.`,
      any: [(o) => `Olha para mim, ${o.name}. Pronto. Já começou.`, (o) => `Bem-vindo ao Ferro Velho, ${o.name}. Aqui tudo o que entra é meu.`],
    },
    reply: {
      ally: (o) => `Eu falo, ${o.name}. Você faz. Sempre deu certo assim.`,
      rival: (o) => `Já tive gente de ${o.group} aos meus pés, ${o.name}. Eles também falavam bonito.`,
      any: [(o) => `Que voz firme, ${o.name}. Vamos ver quanto tempo ela dura.`, (o) => `Continua, ${o.name}. Eu adoro quando ainda acham que têm escolha.`],
    },
  },
};

// chave = os dois ids em ordem alfabética (config/dialogues.js INTRO_EXCHANGES)
export const COURACAS_EXCHANGES = {
  'escarlata+labirinto': [
    { starter: 'escarlata', line: 'Você. Eu ainda sinto o cheiro da fumaça.', response: 'labirinto', responseLine: 'Aquele corredor só tinha uma saída. E ela estava acesa.' },
    { starter: 'labirinto', line: 'Voltou para o centro sozinha, Escarlata?', response: 'escarlata', responseLine: 'Desta vez quem escolhe o caminho sou eu. De joelhos você também anda.' },
  ],
  'eloy+escarlata': [
    { starter: 'escarlata', line: 'O baterista que cai do teto. Olha para mim, Eloy. Sem focinheira.', response: 'eloy', responseLine: 'NEM ENCOSTA. Eu sei o que você faz com quem olha.' },
    { starter: 'eloy', line: 'Devolve o meu pessoal, moça. Depois a gente conversa.', response: 'escarlata', responseLine: 'Eles vieram andando, querido. Ninguém foi arrastado.' },
  ],
  'aguiar+escarlata': [
    { starter: 'escarlata', line: 'Você explodiu uma coisa que era minha, caçador.', response: 'aguiar', responseLine: 'Fiz um favor. Ele pediu.' },
    { starter: 'aguiar', line: 'Bicho de casco duro. Eu começo pelas juntas.', response: 'escarlata', responseLine: 'Chama os cachorros. Eles também vão me obedecer.' },
  ],
  'escarlata+giovanni': [
    { starter: 'giovanni', line: 'Arame, ferro e uma gaiola na cintura. Que bom gosto, minha cara.', response: 'escarlata', responseLine: 'A sua prende você, Giovanni. A minha prende os outros.' },
    { starter: 'escarlata', line: 'Tira a gaiola da cabeça. Eu não falo com móvel.', response: 'giovanni', responseLine: 'E eu não recebo ordens de sucata. Cada um com o seu jogo.' },
  ],
  'dalmo+escarlata': [
    { starter: 'escarlata', line: 'Um gladiador inteiro. Eu tenho uma vaga para você, Dalmo.', response: 'dalmo', responseLine: 'Eu já tive dono de arena, neném. Quebrei a cara dele.' },
    { starter: 'dalmo', line: 'Essa lata toda é medo de apanhar?', response: 'escarlata', responseLine: 'É para você se cortar tentando. Pode vir.' },
  ],
};

const OWN = {
  escarlata: {
    labirinto: ['Queima agora. Eu espero.', 'Até o seu labirinto termina aos meus pés.'],
    eloy: ['Você cai do teto, eu fico com o chão.', 'Pode pôr a focinheira. Eu gosto de você quieto.'],
    aguiar: ['Essa foi pelo que era meu.', 'Presa grande se amarra pelo pescoço, caçador.'],
    giovanni: ['Agora sim: o passarinho está na gaiola certa.', 'O seu jogo era bonito. O meu tem dona.'],
    dalmo: ['Fica de joelhos. O tamanho ajuda a decorar a entrada.', 'A vaga ainda é sua, grandão.'],
    cristino: ['Homem que não obedece dura pouco. Olha você.', 'O sertão é seu. O ferro velho é meu.'],
    caito: ['Ódio é só amor com a porta trancada.', 'Grita menos, menino. Obedece mais.'],
    cindy: ['Bonita a máscara. Fica com o chão.', 'O meu silêncio é melhor que o seu.'],
    kemi: ['Quem pagou você devia ter pago mais.', 'Boa mira. Péssima escolha de lado.'],
    raziel: ['O sangue gosta mais de mim, vampiro.', 'Séculos de trono para acabar ajoelhado.'],
    o_diabo: ['Eu também faço pactos. Os meus ninguém lê antes.', 'Você compra. Eu nem preciso.'],
    ferreiro: ['Conserta a minha saia e a gente esquece isso.', 'Ferro é ferro, Ferreiro. Obedece a quem segura.'],
    verissimo: ['A Ordem manda por escrito. Eu mando com um dedo.', 'Deixa a arma aí. Você não vai precisar.'],
    dara: ['Médica? Eu tenho cortes melhores para você estudar.', 'Cuida deles, doutora. Eles são meus agora.'],
    tristan: ['Fogo de novo não. Fogo nunca mais.', 'Guarda esse brinquedo, soldado. Eu mandei.'],
  },
};
const POOL = {
  escarlata: ['Viu? Doeu menos quando você parou de resistir.', 'Mais um que caiu por mim.', 'Fica assim. De joelhos combina com você.', 'A sua dor me fez tão bem.', 'Eu disse para olhar para mim.', 'Limpem o sangue da minha saia.',
    'Ninguém sai do Ferro Velho sem deixar alguma coisa.', 'Pode levantar. Quando eu mandar.', 'Arranhei a unha. Isso você vai pagar.', 'Ferro entorta. Gente entorta mais fácil.', 'Eu perdoo você. Agora carrega isto.', 'A coroa nem saiu do lugar.',
    'Todos dizem que não. Depois agradecem.', 'Você luta bem. Vai lutar melhor por mim.'],
};

// o que cada um diz para ela
const VERSUS = {
  arthur: ['Amor assim não dá música, não, tchê.', 'Eu não obedeço nem o Veríssimo direito.'], joui: ['A minha lâmina não ouve ordens suas.', 'Muito metal. Pouca guarda.'], kaiser: ['Hipnose barata. Tenho antivírus.', 'Desliguei a sua coroa. De nada.'], dante: ['Quem ama não manda ajoelhar.', 'Rezo para que os seus acordem.'],
  erin: ['Metal voa TÃO bonito quando explode!', 'Eu já tenho alguém mandando na minha cabeça, moça!'], aghata: ['O sangue me contou o seu truque.', 'Manipular corpo eu também sei. Sem batom.'], balu: ['Moça, eu só obedeço a minha avó.', 'Essa saia enroscou no machado, foi mal!'], carina: ['Eu vi a ordem antes de você dar.', 'Bonita. E barulhenta feito uma cozinha caindo.'],
  rubens: ['Camila Perez. Tenho a sua ficha.', 'Coação. Agravante: o figurino.'], beatrice: ['Tinha amor nenhum aí, meu bem.', 'Cara: levanta. Coroa: essa eu quebrei.'], fernando: ['Desculpa... eu sou casado.', 'O Luciano não gostou nem um pouco de você.'], tristan: ['Armadura no fogo vira forno. Eu avisei.', 'Já obedeci oficial pior.'],
  ivete: ['Menina, tira isso que vai pegar tétano.', 'Quem manda nesta casa sou eu.'], verissimo: ['Libere os seus. É uma ordem de verdade.', 'Lealdade se conquista, senhora Perez.'], mia: ['Eu olhei nos seus olhos. Eram só olhos.', 'O Lupi não gostou de você. Eu também não.'], cristopher: ['Corta! Vilã excelente! Alguém ajuda ela!', 'A cena pedia eu ajoelhado. Improvisei.'],
  thiago: ['Título: a rainha da sucata.', 'Recebo ordem de editor. E nem dele eu cumpro.'], liz: ['Isso não é amor. É intoxicação.', 'Esses cortes no rosto precisam de ponto.'], kenan_thomas: ['Contei três pontos fracos nessa saia.', 'Eu só sigo o plano. O meu.'], mariana: ['Salto alto não é calçado de luta.', 'Coluna reta. Isso você tem. O resto falta.'], miguel: ['Você é linda. E é um perigo. Boa noite.', 'Quase caí no seu papo. Quase.'],
  arnaldo: ['Que entrada! Que coroa! Que queda!', 'Eu hipnotizo com relógio, querida. Sem furar ninguém.'], calisto: ['Anotado: não olhar nos olhos. Tarde, mas anotado.', 'O efeito passa em um minuto. Eu cronometrei.'], calisto_enigma: ['Obsessão eu conheço por dentro. A sua é fraca.', 'Você inventa devotos. Eu procuro respostas.'], aaron: ['(devolve uma haste da coroa, quebrada ao meio)', '(faz que não com o dedo)'],
  clarissa: ['Ai, eu quase fui! Que vozinha, hein?', 'Entrei pelo teto e saí com a sua coroa.'], alexia: ['A sua saia tinha quarenta e duas soldas. Cortei uma.', 'Sem sinal, sem ordem.'], samantha: ['Eu li este capítulo. A rainha cai no final.', 'Página marcada. Próxima.'], clarissa_calamidade: ['Quem me mandava eu já enterrei.', 'Procura outra pessoa para ajoelhar.'],
  xande: ['Marretei a lataria toda! Ficou estilosa!', 'Nem minha mãe me manda ajoelhar, tia!'], guizo: ['Som de lata caindo! Vou samplear!', 'Ela mandou eu calar a boca. EU! A boca!'], lirio: ['A Leonora não gosta de coroa.', 'Flor também tem espinho. A gente rega, não obedece.'], dara: ['Isso no seu rosto precisa de curativo.', 'Ninguém aqui é seu. Eu examinei.'],
  chico: ['Tirei uma peça da sua saia. Vai virar antena.', 'Ferro velho? Eu MORO num ferro velho!'], morato: ['Gangue se cuida. Você só usa.', 'Pelos Cinco. Ninguém ajoelha.'], kian: ['Você pede obediência. Eu a escrevo.', 'Uma rainha de sucata num roteiro meu.'], gal_sal: ['Corrente eu uso melhor.', 'Bonita. Eu faria melhor com o seu rosto.'],
  nubi: ['Coroa sem deuses é enfeite.', 'Você quer devotos. Eu tenho um templo.'], damir: ['Senta. Viu? É assim que se manda.', 'A carta era a Imperatriz. Invertida.'], boris: ['Só o meu irmão manda em mim.', 'Lata amassa. Você amassou.'], artemis: ['O gambá não gosta de perfume de sangue.', 'Fera nenhuma ama por ordem.'],
  dalmo: ['Quer um campeão? Compra outro, neném.', 'A plateia ama quem apanha de pé.'], aguiar: ['Casco aberto. O resto é fácil.', 'Leva mais um para o seu monte de sucata.'], jae: ['Shh. Eu não ouvi a sua ordem.', 'Metal range. Eu ouvi você a noite toda.'], kemi: ['Não misturo trabalho com paixão.', 'Coroa derrubada. Pagamento na conta.'],
  labirinto: ['O fogo já conhecia o caminho até você.', 'Toda gaiola termina em cinza, Escarlata.'], juan: ['Espinho! ESPINHO! De novo, vai!', 'Você machuca bem. Quase me apaixonei.'], cristino: ['Mulher nenhuma me botou de joelho, dona.', 'Recusei a mesa dele e recuso a sua.'], mosto: ['Não.', 'Já tenho chefe.'],
  giovanni: ['A dama dança bem. Mas a casa é minha.', 'Uma gaiola na cintura. Falta só fechar a porta.'], cleo: ['Cárcere privado, lesão e porte de coroa.', 'Eu não me apaixono em serviço.'], tarrafa: ['Muito espinho. Desse peixe a gente não come.', 'Me enrosquei na saia. Puxei mesmo assim.'], nando: ['Eu já sou apaixonado por alguém. Por mim.', 'Rainha de FERRO VELHO? Eu tenho cobertura duplex.'],
  jaser: ['O seu truque precisa de medo. Eu não tenho.', 'Devoção eu já vi de perto. Acaba assim.'], eloy: ['EU DISSE PARA NÃO ENCOSTAR.', 'Essa lataria deu um ótimo prato de bateria.'], cindy: ['Fã obsessiva eu bloqueio. ✩☾', 'Coração partido dá baixo pesado.'], caio: ['A placa diz PARE, moça!', 'Primeiros socorros: tira a coroa, respira.'],
  franco: ['Metal quente gruda. Doeu, né?', 'Fogo e rainha não combinam.'], ale: ['Eu li a sua palma. Solidão.', 'Transe por transe, o meu tem melodia.'], caito: ['NINGUÉM MANDA EM MIM!', 'Eu odeio quem pede para ser amado!'], raziel: ['Sangue de quem manda. Um pouco azedo.', 'Já bebi rainhas de verdade.'],
  sabara: ['Seis séculos e nunca ajoelhei. Hoje também não.', 'O seu fio de sangue passou longe da minha sombra.'], alvira: ['Confessa, filha. Quem você amou de verdade?', 'O sino não toca por coroas falsas.'], velisar: ['Uma dama de ferro! Dará uma bela cena.', 'O encanto é meu ofício, minha cara. Amadora.'], zefero: ['(lambe o sangue do espinho e cospe)', '(rosna para a coroa vazia)'],
  damir_hexatombe: ['(apoia a bengala) ...Eu conheço quem ama por obrigação.', 'Você também carrega uma culpa. Eu ouvi.'], bran: ['Líder fica na frente. Não em cima.', 'A Vigília segue a mim porque quer.'], mael: ['Quem soldou isso devia ter vergonha.', 'Espinho por espinho, o da roseira é mais honesto.'], gwayne: ['Flecha entre os aros. Fácil.', 'Lobo segue líder. Não segue ordem.'],
  zuri: ['Guerreira nenhuma se ajoelha por beleza.', 'Fica parada, eu trato esses cortes. Depois.'], eileen: ['Que vestido! Prendeu na porta, foi?', 'As abelhas não gostaram da sua coroa!'], maedb: ['Já amei de verdade. Não se parece com isso.', 'Machado abre lata.'], fergus: ['O escudo amassou a saia! Desculpa!', 'Eu quase obedeci, Bran! Quase!'],
  marban: ['Uma rainha de brinquedo no meio da ferrugem.', 'A floresta come ferro. Devagar, mas come.'], aed: ['Três contra uma ordem só.', '(Cathal) Ela mandou eu ajoelhar! (Tadg) Hm. Não.'], cascadia: ['Coluna desfeita. Ninguém ajoelhou.', 'Legionário obedece a Roma.'], cornelius: ['Registrado: comando ilegítimo, encerrado.', 'Autoridade não se usa na cabeça.'],
  karise: ['Eu escolho quem me toca. Você, não.', 'Dança pesada demais para esse salto.'], marcellus: ['Lutou com coragem. Mandou sem honra.', 'Erga-se livre, senhora.'], celestine: ['Machadinha abre corselete, gata.', 'Eu também finjo gostar das pessoas. Faço melhor.'], amalia: ['Acertei a haste do meio. Era a que eu queria.', 'Flecha não se apaixona.'],
  faustus: ['Recebo ordens de um general só.', 'Formação de sucata, abatida.'], marius: ['Bati na saia até virar panela.', 'Bom espinho. Meu punho é mais duro.'], remus: ['As minhas garras não são de enfeite.', 'Cheiro de ouro falso. Segui até aqui.'], veritus: ['Coroas caem. A calamidade fica.', 'Você pede amor. Eu não peço nada.'], veritus_rancor: ['Amor eu esqueci. Rancor, não.', 'A sua coroa quebrou nas minhas costas.'],
  nero: ['Só existe um imperador amado por todos.', 'Roma teria aplaudido. E queimado você depois.'], gaius: ['Eu conheço o preço de quem é adorado.', 'A coroa pesa. Largue-a.'], ferreiro: ['Solda fraca. Vontade forte.', 'Traz a armadura inteira. Eu desfaço.'], o_diabo: ['Amor à força? Isso é meu, e está patenteado.', 'A sua alma já veio com laço.'],
  magistrada: ['Sentença: a coroa é confiscada.', 'Previ a ordem. E a desobediência.'], minerador: ['Ouro nas unhas e ferro no resto! Reconheço de longe!', 'A piada era boa, dona. A senhora é que é dura!'], porteiro: ['Aqui ninguém entra de coroa.', 'Vai embora. O Berço já tem quem mande.'], doutor: ['Cortes, costura, tinta. Quem fez isso não era médico.', 'Repouso. E tira esse ferro da pele.'],
  estrangeiro: ['Afeto é um sinal. Eu cortei.', 'Você gravou o seu nome neles. Eu apaguei.'], amigo: ['...ela queria... todo mundo... amigo dela...', '...coroa... de desenho... pinica...'], carnical: ['(arranca uma haste e rosna)', '...AMOR... NÃO... COME...'], degolificada: ['...a coroa... prendeu... no cabelo...', '...ninguém... manda... aqui dentro...'],
  espreitador: ['(todos os olhos olharam. Nenhum obedeceu)', '(leva uma unha dourada para a fresta)'], quibungo: ['(palita os dentes com uma haste)', '(quatro mãos amassam a saia de aros)'], succ: ['(o funil cospe a coroa, torta)', '(as patas recuam dos espinhos e voltam)'], carente: ['(põe a coroa torta na cabeça) Mamãe?', '(dorme em cima da saia de aros)'],
};

const seed = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const VICTORY_COURACAS = { escarlata: {} };
for (const me of Object.keys(POOL)) {
  const p = POOL[me];
  for (const id of Object.keys(VERSUS)) {
    const a = seed(`${me}|${id}`) % p.length;
    VICTORY_COURACAS[me][id] = OWN[me][id] || [p[a], p[(a + 1 + seed(`${id}|${me}`) % (p.length - 1)) % p.length]];
    (VICTORY_COURACAS[id] ||= {})[me] = VERSUS[id];
  }
}
export const FALLBACK_COURACAS = { escarlata: 'Mais um que caiu por mim.' };

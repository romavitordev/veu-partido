// AS FALAS DOS TRANSTORNADOS (Giovanni, Cleo, Tarrafa) e do THIAGO DE INICIAÇÃO. Fatos (wiki): o Giovanni lidera o grupo e conduz
// o jogo do Hexatombe no The Monica Club; a Cleo é investigadora da polícia; o Tarrafa é pescador e o melhor amigo do Mosto; o
// Thiago é jornalista, filho do Arnaldo, no caso da Escola Nostradamus com a Liz. O texto é PROPOSTA.
import { NANDO_VOICE, NANDO_EXCHANGES, NANDO_POOL, NANDO_OWN, VERSUS_NANDO } from './falasNando.js';

export const TRANSTORNADOS_NAMES = { nando: 'Nando', giovanni: 'Giovanni', cleo: 'Cleo', tarrafa: 'Tarrafa', thiago_iniciacao: 'Thiago' };
export const TRANSTORNADOS_BASE = { thiago_iniciacao: 'thiago' };

export const TRANSTORNADOS_VOICES = {
  nando: NANDO_VOICE,
  giovanni: {
    open: {
      ally: (o) => `Endireita as costas, ${o.name}. Temos convidados.`,
      rival: (o) => `${o.group} na minha casa. Que audácia, ${o.name}. Entra.`,
      any: [(o) => `Bem-vindo ao jogo, ${o.name}. A porta já fechou.`, (o) => `Você veio pela entrada dos convidados ou pela dos fundos, ${o.name}?`],
    },
    reply: {
      ally: (o) => `Fale menos e sirva a mesa, ${o.name}.`,
      rival: (o) => `Eu esperava mais educação de ${o.group}, ${o.name}.`,
      any: [(o) => `Que bonito, ${o.name}. Canta de novo, agora de dentro da gaiola.`, (o) => `Anoto a reclamação, ${o.name}. E ignoro.`],
    },
  },
  cleo: {
    open: {
      ally: (o) => `Eu entro na frente, ${o.name}. Você cobre a saída.`,
      rival: (o) => `${o.group}. Eu tenho uma pasta sobre vocês, ${o.name}. Uma pasta gorda.`,
      any: [(o) => `Polícia. Mão onde eu possa ver, ${o.name}.`, (o) => `Documento, ${o.name}. E devagar com esse bolso.`],
    },
    reply: {
      ally: (o) => `Copiado, ${o.name}. Sem heroísmo.`,
      rival: (o) => `Guarda isso para o depoimento, ${o.name}.`,
      any: [(o) => `Eu já ouvi essa desculpa hoje, ${o.name}.`, (o) => `Tudo o que você disser eu vou usar, ${o.name}. Sem delegacia.`],
    },
  },
  tarrafa: {
    open: {
      ally: (o) => `Segura essa ponta da corda, ${o.name}. E não solta.`,
      rival: (o) => `${o.group}... isso não é peixe da minha água, ${o.name}.`,
      any: [(o) => `Fica quieto, ${o.name}. Quem se debate enrola mais.`, (o) => `Olha só o que a maré trouxe. ${o.name}.`],
    },
    reply: {
      ally: (o) => `Tá. Você faz barulho, ${o.name}, eu puxo.`,
      rival: (o) => `Fala, ${o.name}. Peixe também abre a boca.`,
      any: [(o) => `Hã? Não ouvi, ${o.name}. O arame repuxou.`, (o) => `Pode vir, ${o.name}. A rede é grande.`],
    },
  },
  thiago_iniciacao: {
    open: {
      ally: (o) => `Se isso der errado, ${o.name}, a matéria sai com o seu nome certo.`,
      rival: (o) => `${o.group}! Só três perguntas, ${o.name}. A terceira dói.`,
      any: [(o) => `Thiago Fritz, imprensa. Você tem um minuto, ${o.name}?`, (o) => `Tem fogo, ${o.name}? Não? Então vamos direto para a entrevista.`],
    },
    reply: {
      ally: (o) => `Boa frase, ${o.name}. Vou roubar.`,
      rival: (o) => `Isso eu posso publicar, ${o.name}?`,
      any: [(o) => `Anotado, ${o.name}. Com aspas e tudo.`, (o) => `Você acabou de me dar o título, ${o.name}.`],
    },
  },
};

// chave = os dois ids em ordem alfabética (config/dialogues.js INTRO_EXCHANGES)
export const TRANSTORNADOS_EXCHANGES = {
  ...NANDO_EXCHANGES,
  'giovanni+mosto': [
    { starter: 'giovanni', line: 'Mosto. A porta. Quem está cuidando da minha porta?', response: 'mosto', responseLine: 'Ninguém.' },
    { starter: 'mosto', line: 'Chefe.', response: 'giovanni', responseLine: 'Não faz essa cara. Eu sei que tem uma aí embaixo.' },
  ],
  'mosto+tarrafa': [
    { starter: 'tarrafa', line: 'Mosto! Trouxe peixe. Depois a gente come.', response: 'mosto', responseLine: 'Depois.' },
    { starter: 'mosto', line: 'Sem arpão.', response: 'tarrafa', responseLine: 'Sem cutelo, então. Combinado? ...Tá, nenhum dos dois vai cumprir.' },
  ],
  'cristino+giovanni': [
    { starter: 'giovanni', line: 'O cangaceiro que recusou a minha mesa. Mudou de ideia?', response: 'cristino', responseLine: 'Mudei não. Vim devolver o convite.' },
    { starter: 'cristino', line: 'Tira essa gaiola e fala olhando na cara, homem.', response: 'giovanni', responseLine: 'Quem vê a minha cara não conta para ninguém, Cristino.' },
  ],
  'cristino+tarrafa': [
    { starter: 'tarrafa', line: 'Você saiu sem se despedir, Cristino.', response: 'cristino', responseLine: 'Quem se despede do Giovanni não sai, menino.' },
    { starter: 'cristino', line: 'Esse arame vai acabar te matando, Tarrafa.', response: 'tarrafa', responseLine: 'Vai nada. Ele me segura inteiro.' },
  ],
  'cleo+giovanni': [
    { starter: 'cleo', line: 'Giovanni Opspor. Eu devia ter te prendido na primeira noite.', response: 'giovanni', responseLine: 'Devia. E ficou para o jogo. Por que será, detetive?' },
    { starter: 'giovanni', line: 'Guardou o distintivo na bolsa, Cleo? Que discreta.', response: 'cleo', responseLine: 'Do lado das algemas. Quer ver?' },
  ],
  'cleo+tarrafa': [
    { starter: 'tarrafa', line: 'Você cheira a delegacia.', response: 'cleo', responseLine: 'E você a cais. Empatamos.' },
    { starter: 'cleo', line: 'Esse arpão tem registro?', response: 'tarrafa', responseLine: 'Tem. De peixe.' },
  ],
  'giovanni+tarrafa': [
    { starter: 'giovanni', line: 'Tarrafa, meu pescador. O que você trouxe para a mesa?', response: 'tarrafa', responseLine: 'Hoje? O dono da mesa.' },
    { starter: 'tarrafa', line: 'O arame tá apertado, chefe.', response: 'giovanni', responseLine: 'Ótimo. É para você lembrar de quem é a linha.' },
  ],
  'degolificada+giovanni': [
    { starter: 'giovanni', line: 'Opspor. Esse sobrenome é meu, criatura. Devolve.', response: 'degolificada', responseLine: '...a porta... do banheiro... fecha...' },
    { starter: 'degolificada', line: '...você... tem... a mesma voz...', response: 'giovanni', responseLine: 'Silêncio. Esse assunto não está no jogo.' },
  ],
  'dalmo+giovanni': [
    { starter: 'dalmo', line: 'Ô da gaiola! Isso aí é proteção ou enfeite?', response: 'giovanni', responseLine: 'É aviso, gladiador. Você não lê muito, lê?' },
    { starter: 'giovanni', line: 'Você quebrou o meu segurança. Eu mando a conta.', response: 'dalmo', responseLine: 'Manda. Eu pago na porrada, neném.' },
  ],
  'dalmo+tarrafa': [
    { starter: 'tarrafa', line: 'Foi você. Você fez aquilo na cara do Mosto.', response: 'dalmo', responseLine: 'Foi luta, magrelo. Ele ficou de pé até o fim.' },
    { starter: 'dalmo', line: 'Cadê o grandão do saco de pão?', response: 'tarrafa', responseLine: 'Hoje quem veio fui eu. E eu não uso saco, uso rede.' },
  ],
  'giovanni+kemi': [
    { starter: 'kemi', line: 'Seu clube tem uma porta péssima, Giovanni. Entrei duas vezes.', response: 'giovanni', responseLine: 'Entrar é fácil, querida. Eu fiz assim de propósito.' },
    { starter: 'giovanni', line: 'O nome na lista era Carrara. O rosto, não.', response: 'kemi', responseLine: 'E ainda assim você me serviu a bebida.' },
  ],
  'cleo+verissimo': [
    { starter: 'cleo', line: 'Senhor Veríssimo. Seu nome aparece em dezessete boletins.', response: 'verissimo', responseLine: 'Dezoito, investigadora. O último a senhorita ainda não achou.' },
    { starter: 'verissimo', line: 'A senhorita é boa. Por que está do lado deles?', response: 'cleo', responseLine: 'Quem disse que eu estou do lado de alguém?' },
  ],
  'cleo+thiago_iniciacao': [
    { starter: 'thiago_iniciacao', line: 'Investigadora! Uma declaração sobre o caso?', response: 'cleo', responseLine: 'Atrás da fita, Fritz. Toda vez a mesma coisa.' },
    { starter: 'cleo', line: 'Você publicou a minha prova na capa.', response: 'thiago_iniciacao', responseLine: 'Na capa! E escrevi o seu nome certo.' },
  ],
  'thiago+thiago_iniciacao': [
    { starter: 'thiago_iniciacao', line: 'Esse escudo é meu? Eu virei o cara do escudo?', response: 'thiago', responseLine: 'Virou. Um dia você cansa de escrever sobre quem ficou para trás.' },
    { starter: 'thiago', line: 'Larga o cigarro, garoto.', response: 'thiago_iniciacao', responseLine: 'Você largou? ...Então a gente larga. Só não hoje.' },
  ],
  'arnaldo+thiago_iniciacao': [
    { starter: 'arnaldo', line: 'Essa espada tem história, meu filho. Segura com elegância!', response: 'thiago_iniciacao', responseLine: 'Eu seguro, pai. Mas sem a cartola.' },
    { starter: 'thiago_iniciacao', line: 'Pai, o senhor sabia disso tudo e não me contou nada?', response: 'arnaldo', responseLine: 'E estragar a surpresa? Nunca!' },
  ],
  'liz_iniciacao+thiago_iniciacao': [
    { starter: 'liz_iniciacao', line: 'Você pisou na minha prova. De novo.', response: 'thiago_iniciacao', responseLine: 'Em minha defesa, Webber, ela estava no chão.' },
    { starter: 'thiago_iniciacao', line: 'Doutora, isso foi um fantasma ou um cano?', response: 'liz_iniciacao', responseLine: 'Cano. Por enquanto é cano, Thiago.' },
  ],
  'liz+thiago_iniciacao': [
    { starter: 'thiago_iniciacao', line: 'Liz? Você está com cara de quem não dorme desde a escola.', response: 'liz', responseLine: 'E você está com cara de quem ainda não sabe. Aproveita.' },
    { starter: 'liz', line: 'Você ainda fuma isso.', response: 'thiago_iniciacao', responseLine: 'Ainda? Doutora, eu acabei de acender.' },
  ],
  'cristopher+thiago_iniciacao': [
    { starter: 'thiago_iniciacao', line: 'Você filma, eu escrevo, a gente divide o prêmio.', response: 'cristopher', responseLine: 'E quem segura a lanterna?' },
    { starter: 'cristopher', line: 'Você parece o Thiago. Só que com sono.', response: 'thiago_iniciacao', responseLine: 'Fechamento de edição. Todo jornalista fica assim.' },
  ],
  'degolificada+thiago_iniciacao': [
    { starter: 'thiago_iniciacao', line: 'Gabriel? Eu li sobre você. Eu queria ouvir o seu lado.', response: 'degolificada', responseLine: '...ninguém... perguntou... antes...' },
    { starter: 'degolificada', line: '...não... abre... a cabine...', response: 'thiago_iniciacao', responseLine: 'Liz, anota aí: não abrir a cabine.' },
  ],
};

// VITÓRIAS. `own` = contra quem tem história com ele; o resto sai do repertório de cada um (duas por confronto, sorteadas pelo par)
const OWN = {
  nando: NANDO_OWN,
  giovanni: {
    mosto: ['Volta para a porta, Mosto. Sem ressentimento.', 'Leal até no chão. Eu escolhi bem.'],
    tarrafa: ['A linha tem dono, Tarrafa. Sempre teve.', 'Descansa. Amanhã você pesca para mim.'],
    cleo: ['A investigação acabou, detetive. Eu confesso: gostei.', 'Guardo o seu distintivo na coleção.'],
    cristino: ['Quem recusa a mesa come no chão, Cristino.', 'O sertão é longe. A gaiola é aqui.'],
    dalmo: ['Isso foi pelo meu segurança.', 'Gladiador na gaiola. Que ironia fina.'],
    kemi: ['Desta vez você sai pela porta da frente. Carregada.', 'Carrara manda lembranças, querida.'],
    degolificada: ['Fica com o sobrenome. Eu fico com o jogo.', 'Um Opspor de pé já basta.'],
    verissimo: ['A Ordem na minha pista de dança. Que noite.', 'Um olho só, e nem assim viu a gaiola.'],
    gaius: ['Só existe um anfitrião por festa.', 'Tira a coroa. Ela não combina com o chão.'],
    guizo: ['Bom de barulho. Contrato para as quintas.', 'Alguém tira esse cabelo do meu tapete.'],
    caito: ['O show acabou, garoto. O bar continua.', 'Você toca bem. Gritando, então.'],
    labirinto: ['Eu também construo coisas sem saída.', 'O seu labirinto cabe na minha gaiola.'],
    arnaldo: ['Que espetáculo! Pena que eu sou o dono da casa.', 'Tira a cartola para o anfitrião.'],
    raziel: ['Vampiro também paga entrada.', 'Sangue velho. Safra decepcionante.'],
  },
  cleo: {
    giovanni: ['Giovanni Opspor, o senhor está preso. Finalmente.', 'A gaiola é sua. A chave é minha.'],
    tarrafa: ['Arpão apreendido. Rede também.', 'Fica deitado, Tarrafa. O Mosto vem te buscar.'],
    mosto: ['Você só estava na porta. Eu anoto isso.', 'Senta aí, grandão. Sem algema.'],
    cristino: ['Vai embora, Cristino. Eu não vi nada.', 'Bacamarte apreendido. O chapéu pode ficar.'],
    verissimo: ['Dezoito boletins, senhor Veríssimo. Achei.', 'O senhor vem comigo. Sem cruz e sem segredo.'],
    aguiar: ['Eu tenho uma parede inteira com as suas vítimas.', 'Acabou a caçada. A de verdade era a minha.'],
    jae: ['Cinco casos arquivados. Reabro todos hoje.', 'Eu ouvi você respirar. Preso.'],
    juan: ['Você ri no depoimento também?', 'Isso é por cada foto que eu tive que tirar.'],
    kemi: ['Identidade falsa, invasão e um tiro torto.', 'Bonita mira. Mão para trás.'],
    liz: ['Sua perícia é melhor que a nossa. Vem trabalhar comigo.', 'Doutora, o laudo hoje é meu.'],
    ivete: ['Arma registrada, dona Ivete? Imaginei.', 'Desculpa. A senhora parece a minha avó.'],
    thiago: ['Sem comentários, Fritz.', 'Agora você tem a exclusiva: apanhou da polícia.'],
    dalmo: ['Lesão corporal, agressão e uma máscara ridícula.', 'Grande. Algema extra, então.'],
    damir: ['O senhor sabe tudo. Então sabe os seus direitos.', 'Escreve isso no seu caderno: preso.'],
  },
  tarrafa: {
    mosto: ['Levanta, Mosto. Eu te ajudo. Desculpa.', 'Fica aí que eu trago o peixe.'],
    giovanni: ['A linha arrebentou, chefe.', 'Passarinho cai na rede também.'],
    cleo: ['Polícia não nada bem.', 'Solta o ferro. Isso aí é meu mar.'],
    cristino: ['Você devia ter levado a gente, Cristino.', 'Sertanejo não sabe nadar. Eu sabia.'],
    dalmo: ['Isso foi pelo rosto do Mosto.', 'Eu conto para o Mosto. Ele vai sorrir. Eu acho.'],
    quibungo: ['Já tirei coisa pior da água.', 'Boca grande assim? Anzol grande.'],
    succ: ['Bicho de poço. Conheço o tipo.', 'Puxou para baixo. Eu puxei para cima.'],
    minerador: ['Você cava. Eu pesco. Hoje deu peixe.', 'Sem graça a piada. Boa a queda.'],
    kemi: ['O Mosto confiou em você.', 'Entrou sem ingresso. Saiu na rede.'],
    carnical: ['Isso não se come.', 'Devolvo para a água. Lá no fundo.'],
    aguiar: ['Caçador na rede do pescador.', 'Cachorro bom. Dono ruim.'],
    nubi: ['Bonita a máscara. Fica no barco.', 'Rezou para a maré errada.'],
    jae: ['Quietinha. Peixe esperto também cai.', 'Senti a linha mexer. Era você.'],
  },
};
const POOL = {
  nando: NANDO_POOL,
  giovanni: ['O jogo segue. Tirem isso do meu tapete.', 'Bem-vindo à minha gaiola.', 'Que a próxima rodada seja mais elegante.', 'Você apostou alto. Eu sou a banca.', 'Aplausos. Agora, a conta.', 'Todo passarinho cansa de bater asa.',
    'A casa sempre fica com tudo.', 'Sangue no meu tapete. De novo.', 'Quer revanche? Entra na fila.', 'Ajoelhado você até parece educado.', 'Fecha a porta quando for arrastado.', 'Eu avisei que ninguém sai antes do fim.', 'Arame não aperta quem fica quieto.', 'Sirvam uma bebida. Para mim.'],
  cleo: ['Caso encerrado.', 'Tudo no relatório. Quase tudo.', 'Resistiu à prisão. Está escrito.', 'Senta e fica. A viatura demora.', 'Eu pedi com educação primeiro.', 'Prova número um: você, no chão.', 'Vinte e três anos e eu ainda tenho que correr atrás disso.',
    'Direito a um advogado você tem. A um segundo round, não.', 'Mão para trás. Devagar.', 'Pé de cabra não precisa de mandado.', 'Isso foi legítima defesa. Minha.', 'Próximo suspeito.', 'Assina aqui. Com a outra mão, então.', 'Eu disse parado.'],
  tarrafa: ['Olha o que a rede trouxe.', 'Fisgado.', 'Pesou, mas veio.', 'Quem se debate enrola mais. Eu avisei.', 'Esse eu não devolvo.', 'Dói, né? Depois acostuma.', 'Maré boa hoje.', 'Peixe grande cansa igual aos outros.', 'O arame cortou. Nem senti.', 'Puxa, puxa... pronto.',
    'Vou limpar o arpão. Fica aí.', 'Água parada também afoga.', 'Conto essa para o Mosto depois.', 'Pequeno. Mas serve de isca.'],
};
// o que cada um diz de pé diante de um Transtornado (serve para os três)
const VERSUS = {
  arthur: ['Esse arame não é corda de violão, tchê.', 'Fim de festa. Guarda a gaiola.'], joui: ['Hexatombe nenhum corta mais que isso.', 'Vocês cercam. Eu passo por cima.'], calisto_enigma: ['Quarenta anos estudando isso. Vocês são uma nota de rodapé.', 'Eu esperava mais do Hexatombe.'], kaiser: ['Desliguei o jogo de vocês.', 'Achei a saída no mapa do clube.'], dante: ['Rezei por vocês antes. Agora também.', 'Arame dourado continua sendo arame.'],
  erin: ['Explodi a pista de dança. De nada.', 'Transtornados? Eu sou pior, viu?'], aghata: ['O sangue de vocês nem quis me responder.', 'Que jogo pobre de ritual.'], balu: ['Gaiola não segura urso.', 'Vim, bati, quebrei a mesa do bar.'], carina: ['Vi a gaiola antes de vocês.', 'O jogo tinha regra. Eu li.'],
  rubens: ['Jogo de criminoso. Conheço todos.', 'Já saí de lugar pior que esse clube.'], beatrice: ['Cara, eu bato. Coroa, vocês caem.', 'A banca quebrou, meu bem.'], fernando: ['Dois contra um jogo só. Injusto.', 'Eu contei as regras. O outro quebrou.'], tristan: ['Arame farpado eu cortava no quartel.', 'Fogo na gaiola. Resolve.'],
  ivete: ['Vai trabalhar, vai. Todo mundo aqui.', 'Clube aberto a essa hora? Fechei.'], verissimo: ['O Hexatombe acaba hoje.', 'Menos um jogador na mesa.'], mia: ['Nem precisei abrir o olho todo.', 'Esse lugar era triste. Ficou mais.'], cristopher: ['Gravei tudo. A polícia vai adorar.', 'Que gente estranha. Todo mundo bem?'],
  thiago: ['Escudo de ferro ri de arame.', 'A matéria sobre o clube sai amanhã.'], liz: ['Tétano. Vocês deviam se preocupar com tétano.', 'Esse arame infeccionou. Deixa eu ver.'], kenan_thomas: ['Rota do clube limpa. Próximo ponto.', 'Uma carga na porta, outra na mesa.'], mariana: ['Arame não é disciplina.', 'Postura péssima. Três séries de dez.'], miguel: ['Eu ia pedir uma bebida. Perdi a sede.', 'Clube fraco. A música era boa.'],
  arnaldo: ['Que palco! Que cenário! Que plateia caída!', 'Gaiola dourada? Eu fazia pombas saírem disso!'], calisto: ['Anotei a regra do jogo. E o furo dela.', 'O padrão era um arame só.'], xande: ['Marretei a gaiola. Amassou legal.', 'Isso é festa? Festa é nos Cinco.'], guizo: ['Som ruim, clube feio, gente caída!', 'Quebrei o jukebox também, mal aí!'], lirio: ['A marreta não achou o arame bonito.', 'Machuca se enrolar assim, sabia?'], dara: ['Tira esse arame da pele. Agora. Ordem médica.', 'Sutura primeiro, briga depois.'],
  chico: ['Curto na cerca! Ela nem era elétrica!', 'Hackeei a gaiola. Tinha tranca de verdade.'], morato: ['Pelos Cinco. Fim do clube.', 'Vocês jogam gente fora. A gente não.'], kian: ['Um símbolo feito de arame. Que capricho inútil.', 'Eu escrevi esse final antes do jogo.'], gal_sal: ['Corrente contra arame. Ficou claro?', 'Fio barato.'], nubi: ['Dourado sem deus é só tinta.', 'Seu templo toca música alta.'],
  damir: ['Eu já sabia o resultado do jogo.', 'Anota aí: a banca caiu.'], boris: ['Arame dobra. Vocês também.', 'Meu irmão disse que ia ser assim.'], artemis: ['Flecha passa entre as barras.', 'Presa em gaiola não é caça.'], dalmo: ['Jogo bom é o da arena, neném!', 'Quem mais do clube quer apanhar?'], aguiar: ['Arame de cerca. Conheço bem.', 'Presa dourada. Vai para a parede.'],
  jae: ['Shh. O jogo acabou.', 'Entrei no clube. Ninguém viu.'], kemi: ['Bebida fraca, porta fraca, gente fraca.', 'Mandada pelo Carrara, obrigada.'], labirinto: ['Seu jogo tinha uma saída só. Eu fechei.', 'Gaiola é um labirinto preguiçoso.'], juan: ['Canta! Canta na gaiola! Hahaha!', 'Vocês gostam de dor? Eu gosto mais.'], cristino: ['Eu disse que não jogava esse jogo.', 'Recado entregue. Diz que fui eu.'], mosto: ['Desculpa.', 'Porta fechada.'],
  jaser: ['O medo de vocês tem cheiro de ferrugem.', 'O Culto não divide a mesa.'], eloy: ['Virada final na cabeça de vocês!', 'Público difícil, esse clube.'], cindy: ['Grave demais para esse arame aguentar.', 'Cachê adiantado da próxima vez.'], caio: ['Refrão alto, gaiola baixa!', 'Nem bis vocês merecem.'], franco: ['Solo em cima da mesa do bar. Feito.', 'Corda boa é a da guitarra.'], ale: ['Desafinou o clube inteiro.', 'Última nota. Fechou.'], caito: ['NINGUÉM ME PRENDE!', 'Sai da minha cabeça, sai do meu palco!'],
  raziel: ['Sangue com gosto de ferrugem.', 'Que jogo infantil.'], sabara: ['Cheguei pelas costas do clube.', 'Arame não pega sombra.'], alvira: ['Eu vi muitos reis em gaiolas.', 'O sino tocou para vocês.'], velisar: ['Deselegante. Dourado, mas deselegante.', 'A noite é mais velha que esse clube.'], zefero: ['Caiu rápido. Nem suei.', 'O jogo era meu desde o começo.'], damir_hexatombe: ['(guarda a bengala) ...Eu já fui preso assim.', 'O Hexatombe também me escolheu.'],
  bran: ['Nenhum jogo vale uma vida. Fica no chão.', 'A Vigília já viu cercas piores.'], mael: ['Que arma feia. Eu fazia uma melhor.', 'Ferro ruim. Bem dourado.'], gwayne: ['Flecha entre duas barras. Fácil.', 'Lobo não entra em gaiola.'], zuri: ['Esse arame arranha. A lança fura.', 'Guerreira nenhuma se ajoelha aqui.'], eileen: ['Gaiola? Eu saio de todas.', 'Fica quietinho aí, moço.'], maedb: ['A minha dor não precisa de enfeite.', 'Ouro sujo.'], fergus: ['O escudo amassou a gaiola.', 'Briga boa. Lugar ruim.'], marban: ['Um rei de brinquedo.', 'A terra não conhece esse jogo.'], aed: ['Três contra a gaiola.', 'O fogo entortou o arame.'],
  cascadia: ['Roma tinha jaulas maiores.', 'Formação quebrada.'], cornelius: ['Disciplina derruba jogo.', 'Registrado: três feridos, um clube.'], karise: ['O fio da lâmina corta o do arame.', 'Dança curta.'], marcellus: ['Combate limpo. Cenário sujo.', 'Levante com honra.'], celestine: ['A corrente é minha. O arame, lixo.', 'A Ordem encerra esse jogo.'], amalia: ['Mirei na fechadura. Acertei em você.', 'Uma flecha. Uma gaiola aberta.'], faustus: ['O gládio não aposta.', 'Fim da rodada, civil.'],
  marius: ['Bati na gaiola até ela virar bandeja.', 'Levante. Ainda tenho o outro punho.'], remus: ['Garra abre qualquer grade.', 'Cacei você dentro da própria jaula.'], veritus: ['A calamidade não joga. Ela chega.', 'Coroa de arame. Que pobreza.'], nero: ['Um palco desses e nenhum incêndio?', 'Eu dava festas melhores.'], gaius: ['Em Roma a jaula era para as feras.', 'O jogo tem outro dono agora.'],
  ferreiro: ['Arame não é obra. É sobra.', 'Isso eu derreto em um minuto.'], o_diabo: ['Pacto seu, jogo seu. Alma, minha.', 'Quem ensinou você a prender gente fui eu.'], magistrada: ['Sentença: o clube fecha.', 'Previ cada barra dessa gaiola.'], minerador: ['Passarinho na mina avisa quando falta ar! Hahaha!', 'Ouro falso, sô! Conheço de longe!'], porteiro: ['Clube, vila, é tudo igual. Fecha antes do sino.', 'Eu também cuido de porta. Melhor.'], doutor: ['Ferida de arame. Limpa, costura, dorme.', 'Esse arame sai. A mania, não sei.'],
  estrangeiro: ['Sinal cortado. O jogo parou.', 'Eu esqueci o seu rosto. Você tinha um?'], amigo: ['...gaiola... desenho... abre... foge...', '...brincadeira... de prender... acabou...'], carnical: ['(rasga o arame e rosna)', '(a espiral pulsa) ...GAIOLA... VAZIA...'], degolificada: ['...a grade... não segura... cabelo...', '...silêncio... no clube...'], espreitador: ['(os olhos entre as barras) ...ABRIU...', '(some na fresta com o arame)'],
  quibungo: ['(a boca das costas cospe o arame)', '(ri com a barriga cheia)'], succ: ['(o funil engole o arame e fecha)', '(as patas entortam as barras)'], carente: ['(sacode a gaiola vazia) Mamãe?', '(guarda o arame dourado no ninho)'],
};

const seed = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const VICTORY_TRANSTORNADOS = { nando: {}, giovanni: {}, cleo: {}, tarrafa: {} };
for (const me of Object.keys(POOL)) {
  const p = POOL[me];
  for (const id of [...Object.keys(VERSUS), ...Object.keys(POOL)]) {
    if (id === me) continue;
    const a = seed(`${me}|${id}`) % p.length;
    const b = (a + 1 + seed(`${id}|${me}`) % (p.length - 1)) % p.length;
    VICTORY_TRANSTORNADOS[me][id] = OWN[me][id] || [p[a], p[b]];
    const de = me === 'nando' ? VERSUS_NANDO[id] : VERSUS[id]; // o Nando não é da gaiola: cada um tem fala própria para ele
    if (de) (VICTORY_TRANSTORNADOS[id] ||= {})[me] = de;
  }
}

// O THIAGO DE INICIAÇÃO: as próprias primeiro; o resto vem do Thiago, menos o que ele ainda não viveu (o escudo, a vila)
export const THIAGO_INI = {
  own: {
    thiago: ['Eu fico bem de escudo, hein?', 'Me conta como termina. Não, melhor não.'],
    liz: ['Você ficou séria, Liz. O que foi que aconteceu com a gente?', 'Dorme um pouco, doutora. Eu fico de guarda.'],
    liz_iniciacao: ['Uma foto minha de pé, Webber. Para a coluna.', 'Agora me ajuda a levantar você. Sem pisar na prova.'],
    arnaldo: ['Olha, pai: sem cartola e sem aplauso.', 'A espada tá em boas mãos. Pode dormir.'],
    cristopher: ['Corta! Essa saiu ótima.', 'Levanta, Cris. A gente divide a conta.'],
    degolificada: ['Descansa, Gabriel. Eu escrevo a verdade.', 'A escola inteira vai saber o seu nome certo.'],
    giovanni: ['Dono de clube cai da própria gaiola. Capa.', 'O senhor confirma ou desmente o chão?'],
    cleo: ['Liberdade de imprensa, investigadora.', 'Agora eu tenho duas fontes na polícia. Você e o chão.'],
    tarrafa: ['História de pescador. Essa eu publico.', 'Solta a rede. Eu só vim perguntar.'],
    ferreiro: ['Não conheço essa ferraria. Mas já quero a matéria.', 'Que calor. Que matéria.'],
    verissimo: ['O senhor me deve uma entrevista.', 'Ordem Realitas. Então é esse o nome.'],
  },
  skip: /espada|escudo|cristal|santo ber|ferraria|vila|torre|explosiv|equipe|mina|outra vila|na frente|nas costas/i,
  spare: ['Obrigado pela entrevista.', 'Fechou a edição. Próximo.', 'Essa vai na capa.', 'Sem mais perguntas.', 'Erro de português eu corrijo. De guarda, não.', 'Alguém tem fogo?', 'Título: o que cai. Subtítulo: você.', 'Eu só queria uma declaração.'],
  versus: ['A imprensa caiu. Que notícia.', 'Sem mais perguntas, Fritz.'],
};
export const FALLBACK_TRANSTORNADOS = { nando: 'Eu nunca vou morrer!', giovanni: 'O jogo segue. Tirem isso do meu tapete.', cleo: 'Caso encerrado.', tarrafa: 'Olha o que a rede trouxe.' };

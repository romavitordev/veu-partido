// AS FALAS DO TRIO MAIS NOVO DA EQUIPE E, como em O SEGREDO NA FLORESTA (v7.17.0). Mesmo formato das outras Liz (falasLiz.js).
// Fatos (wiki): ARTHUR ainda com os dois braços, guitarrista dos Gaudérios Abutres, o revólver do pai (Brúlio); JOUI, 23
// anos, ex-ginasta recém-chegado do Japão, amigos Rodolfo, Mateo e Taka; CESAR, 30, hacker recluso, pavor do frio, brigado
// com o pai (Cristopher). Nenhum deles conhece ainda os casos seguintes. O texto é PROPOSTA.
export const FLORESTA_NAMES = { arthur_osnf: 'Arthur', joui_osnf: 'Joui', cesar_osnf: 'Cesar' };
export const FLORESTA_BASE = { arthur_osnf: 'arthur', joui_osnf: 'joui', cesar_osnf: 'kaiser' };

export const FLORESTA_VOICES = {
  arthur_osnf: {
    open: {
      ally: (o) => `Fica perto, ${o.name}. Se der ruim, eu canto alto.`,
      rival: (o) => `${o.group}? Nunca ouvi falar. Mas não gostei, ${o.name}.`,
      any: [(o) => `Arthur Cervero, guitarra e voz. Você é da plateia, ${o.name}?`, (o) => `Esse revólver era do meu pai, ${o.name}. Ele não errava.`],
    },
    reply: {
      ally: (o) => `Tamo junto, ${o.name}. Só não me pede para entrar no escuro primeiro.`,
      rival: (o) => `Bonito discurso, ${o.name}. Tem refrão?`,
      any: [(o) => `Bah, ${o.name}. Lá no bar isso já dava briga.`, (o) => `Tá, ${o.name}. Depois eu escrevo uma música sobre isso.`],
    },
  },
  joui_osnf: {
    open: {
      ally: (o) => `${o.name}-san! Eu vou na frente. Eu caio bem!`,
      rival: (o) => `${o.group}... O Rodolfo-san me avisou de gente assim, ${o.name}-san.`,
      any: [(o) => `Joui Jouki! Ginasta! Quer dizer... ex-ginasta, ${o.name}-san.`, (o) => `Com licença, ${o.name}-san. Eu preciso chutar você agora.`],
    },
    reply: {
      ally: (o) => `Hai, ${o.name}-san! Eu cuido das suas costas!`,
      rival: (o) => `Não entendi tudo, ${o.name}-san. Mas parecia feio.`,
      any: [(o) => `Meu português ainda é ruim, ${o.name}-san. Meu chute, não.`, (o) => `Aquecimento primeiro, ${o.name}-san! Três, dois, um!`],
    },
  },
  cesar_osnf: {
    open: {
      ally: (o) => `Eu preferia estar em casa, ${o.name}. Mas tudo bem.`,
      rival: (o) => `${o.group}. Tem fórum inteiro sobre vocês, ${o.name}.`,
      any: [(o) => `Hã... oi, ${o.name}. A gente precisa mesmo fazer isso?`, (o) => `Eu procurei seu nome antes de vir, ${o.name}. Não gostei do resultado.`],
    },
    reply: {
      ally: (o) => `Certo, ${o.name}. Só não deixa ninguém desligar o aquecedor.`,
      rival: (o) => `Já me ameaçaram em doze idiomas, ${o.name}. Por mensagem.`,
      any: [(o) => `Tá frio aqui, ${o.name}. Acaba logo com isso.`, (o) => `Fala menos, ${o.name}. Eu tô calculando a pedra.`],
    },
  },
};

// chave = os dois ids em ordem alfabética (config/dialogues.js INTRO_EXCHANGES)
export const FLORESTA_EXCHANGES = {
  'arthur_osnf+joui_osnf': [
    { starter: 'arthur_osnf', line: 'Joui, para de pular em cima da mesa do bar.', response: 'joui_osnf', responseLine: 'Era a única coisa firme aqui, Arthur-san!' },
    { starter: 'joui_osnf', line: 'Arthur-san, me ensina aquela do violão?', response: 'arthur_osnf', responseLine: 'Ensino. Se tu me ensinar o mortal.' },
  ],
  'arthur_osnf+cesar_osnf': [
    { starter: 'arthur_osnf', line: 'Cesar, tu já saiu de casa por vontade própria?', response: 'cesar_osnf', responseLine: 'Uma vez. Faltou internet.' },
    { starter: 'cesar_osnf', line: 'Sua banda tem três visualizações. Duas são minhas.', response: 'arthur_osnf', responseLine: 'Então tu gostou! Eu sabia!' },
  ],
  'cesar_osnf+joui_osnf': [
    { starter: 'joui_osnf', line: 'Cesar-kun! Trouxe casaco para você!', response: 'cesar_osnf', responseLine: '...Obrigado. Sério. Vamos acabar logo.' },
    { starter: 'cesar_osnf', line: 'Joui, a porta abre para dentro. Não precisava chutar.', response: 'joui_osnf', responseLine: 'Assim abriu mais rápido!' },
  ],
  'arthur+arthur_osnf': [
    { starter: 'arthur_osnf', line: 'Bah. O que aconteceu com o nosso braço?', response: 'arthur', responseLine: 'Uma mina, um grandão e azar. Aproveita o violão.' },
    { starter: 'arthur', line: 'Toca bastante, guri. Com as duas mãos.', response: 'arthur_osnf', responseLine: 'Tu tá me assustando, tio.' },
  ],
  'joui+joui_osnf': [
    { starter: 'joui_osnf', line: 'Você sou eu? Por que não está sorrindo?', response: 'joui', responseLine: 'Eu sorrio. Só demora mais.' },
    { starter: 'joui', line: 'Cuida bem de quem te emprestou essa espingarda.', response: 'joui_osnf', responseLine: 'O Rodolfo-san? Ele que cuida de mim!' },
  ],
  'cesar_osnf+kaiser': [
    { starter: 'cesar_osnf', line: 'Kaiser? Eu uso esse nome só na internet.', response: 'kaiser', responseLine: 'Usava. Depois sobrou só ele.' },
    { starter: 'kaiser', line: 'Liga para o pai. Hoje.', response: 'cesar_osnf', responseLine: 'Ele que ligue. ...Por quê?' },
  ],
  'cesar_osnf+cristopher': [
    { starter: 'cristopher', line: 'Filho! Você saiu de casa! E de colete!', response: 'cesar_osnf', responseLine: 'Pai. Aqui não. Por favor.' },
    { starter: 'cesar_osnf', line: 'Você sumiu a minha infância inteira gravando filme.', response: 'cristopher', responseLine: 'Eu sei. Por isso eu não saio mais da sua frente.' },
  ],
  'arthur_osnf+ivete': [
    { starter: 'ivete', line: 'Arthur! Já comeu? Essa barba está sem cuidado.', response: 'arthur_osnf', responseLine: 'Mãe, na frente dos outros não!' },
    { starter: 'arthur_osnf', line: 'Mãe, a senhora atira melhor que o pai atirava?', response: 'ivete', responseLine: 'Quem você acha que ensinou ele?' },
  ],
  'arthur_osnf+minerador': [
    { starter: 'minerador', line: 'Ô barbudo! Me dá uma mãozinha aqui? Hahaha!', response: 'arthur_osnf', responseLine: 'Não gostei da piada. Nem um pouco.' },
    { starter: 'arthur_osnf', line: 'Essa mina tem saída por onde?', response: 'minerador', responseLine: 'Tem não, sô! Essa é a graça! Hahaha!' },
  ],
  'arthur_osnf+liz': [
    { starter: 'liz', line: 'Cervero, mão longe do gatilho até eu mandar.', response: 'arthur_osnf', responseLine: 'Sim, senhora. Tu fala igual à minha mãe.' },
    { starter: 'arthur_osnf', line: 'Liz, isso vermelho no chão é tinta, né?', response: 'liz', responseLine: 'Olha para mim, Arthur. Só para mim.' },
  ],
  'joui_osnf+liz': [
    { starter: 'joui_osnf', line: 'Liz-senpai! Essa faca é para você. Dá sorte!', response: 'liz', responseLine: 'Eu não acredito em sorte. Mas obrigada, Joui.' },
    { starter: 'liz', line: 'Joui, você correu para dentro do fogo.', response: 'joui_osnf', responseLine: 'Tinha gente lá, Liz-senpai!' },
  ],
  'cesar_osnf+liz': [
    { starter: 'liz', line: 'Cesar, quantas horas você dormiu?', response: 'cesar_osnf', responseLine: 'Essa semana ou hoje?' },
    { starter: 'cesar_osnf', line: 'Eu entrei no servidor da perícia. Sua senha era ruim.', response: 'liz', responseLine: 'Era uma isca, Cesar. E você mordeu.' },
  ],
  'arthur_osnf+thiago': [
    { starter: 'thiago', line: 'Arthur, sai uma matéria sobre a banda?', response: 'arthur_osnf', responseLine: 'Só se for a capa!' },
    { starter: 'arthur_osnf', line: 'Tu nunca tem medo, Thiago?', response: 'thiago', responseLine: 'O tempo todo. Eu só ando na frente dele.' },
  ],
  'joui_osnf+thiago': [
    { starter: 'thiago', line: 'Joui, combinado: você pula, eu seguro.', response: 'joui_osnf', responseLine: 'Hai, Thiago-san! Bem alto!' },
    { starter: 'joui_osnf', line: 'Thiago-san, jornalista luta?', response: 'thiago', responseLine: 'Todo dia, Joui. Com o editor.' },
  ],
  'cesar_osnf+minerador': [
    { starter: 'minerador', line: 'Tá com frio, cabeludo? Aqui embaixo ESQUENTA! Hahaha!', response: 'cesar_osnf', responseLine: 'Alguém desliga esse cara.' },
    { starter: 'cesar_osnf', line: 'Esse cristal vermelho... tá quente. Serve.', response: 'minerador', responseLine: 'Ô, sô! Esse é da firma!' },
  ],
  'arthur_osnf+mariana': [
    { starter: 'mariana', line: 'Cervero, ombro para trás. Você toca curvado.', response: 'arthur_osnf', responseLine: 'É o peso da arte, dona.' },
    { starter: 'arthur_osnf', line: 'Tatuagem massa. Quem fez a tua?', response: 'mariana', responseLine: 'A equipe inteira tem. Você teria que merecer.' },
  ],
  'kenan_thomas+mariana': [
    { starter: 'mariana', line: 'Vovô, aposto uma semana de café que você cai primeiro.', response: 'kenan_thomas', responseLine: 'Fechado, Mari. Só não pisa ali.' },
    { starter: 'kenan_thomas', line: 'Você carrega a mochila ou eu carrego você?', response: 'mariana', responseLine: 'Eu carrego os dois. Como em toda missão.' },
  ],
  'mariana+miguel': [
    { starter: 'miguel', line: 'Mari, o primeiro que cair paga o bar. Sem lança nas costas, hein?', response: 'mariana', responseLine: 'Nas costas não. Na canela pode.' },
    { starter: 'mariana', line: 'Aqueceu, Miguel? Ou só conversou?', response: 'miguel', responseLine: 'Aqueci a garganta. Conta?' },
  ],
  'kenan_thomas+miguel': [
    { starter: 'miguel', line: 'Vovô! Desliga isso aí e me dá um abraço.', response: 'kenan_thomas', responseLine: 'Abraço não, Miguel. Você está em cima de uma.' },
    { starter: 'kenan_thomas', line: 'Quantas cervejas ontem, Miguel?', response: 'miguel', responseLine: 'Menos que as de hoje, Vovô. A noite é longa.' },
  ],
  'ferreiro+miguel': [
    { starter: 'miguel', line: 'Boa barba, amigo. A gente se conhece?', response: 'ferreiro', responseLine: 'Sai da vila. Leva a Mari. Leva o Kenan. Agora.' },
    { starter: 'ferreiro', line: 'Eu lembro dessa jaqueta. Lembro do que estava no bolso.', response: 'miguel', responseLine: 'Como você sabe disso? ...Quem é você?' },
  ],
  'arnaldo+miguel': [
    { starter: 'arnaldo', line: 'Miguel! Ainda abre a guarda quando sorri?', response: 'miguel', responseLine: 'O senhor também, mestre. Foi com quem eu aprendi.' },
    { starter: 'miguel', line: 'Mestre Fritz, sem truque de cartola hoje?', response: 'arnaldo', responseLine: 'Meu caro, o truque é fazer você perguntar.' },
  ],
  'ferreiro+mariana': [
    { starter: 'mariana', line: 'Miguel. Fala comigo. Não com essa coisa.', response: 'ferreiro', responseLine: 'Mari... eu apertei o gatilho. Eu lembro.' },
    { starter: 'ferreiro', line: 'Vai embora, Mari. Por favor.', response: 'mariana', responseLine: 'Eu nunca deixei você para trás. Não começo hoje.' },
  ],
  'arnaldo+mariana': [
    { starter: 'arnaldo', line: 'Mariana! A única que nunca faltou à aula.', response: 'mariana', responseLine: 'Fritz. E o senhor nunca chegou na hora.' },
    { starter: 'mariana', line: 'Sem fumaça hoje, professor. Mão contra mão.', response: 'arnaldo', responseLine: 'Minha cara, fumaça é o meu cardio!' },
  ],
};

export const FLORESTA_VICTORY = {
  arthur_osnf: {
    arthur: ['Tio, tu luta triste. Vai tocar alguma coisa.', 'Ganhei de mim. Isso conta como empate?'],
    joui_osnf: ['Tu pula demais, Joui. Fica quieto um pouco.', 'Desculpa, irmão. Pago o lámen.'],
    cesar_osnf: ['Viu? Sair de casa dói. Mas passa.', 'Levanta, Cesar. O show é às nove.'],
    joui: ['Esse Joui mais velho não ri das minhas piadas.', 'Pega leve, Joui. A vida já bate bastante.'],
    kaiser: ['Quem te deixou bravo assim, Cesar?', 'Baixa essa arma. Sou eu, bah.'],
    liz: ['Não me olha assim, Liz. Foi sem querer.', 'Tu me ensinou a esperar. Eu esperei.'],
    thiago: ['Essa não precisa sair no jornal.', 'Boa, Thiago. A próxima é por conta da banda.'],
    cristopher: ['Cris, tu cai até quando ganha!', 'Isso merecia uma trilha sonora.'],
    ivete: ['Desculpa, mãe! Eu lavo a louça um mês!', 'Mãe, senta. Eu faço o café.'],
    minerador: ['A última piada foi minha.', 'Meu braço fica comigo, tá?'],
    carnical: ['Uma bala do meu pai. Bem na espiral.', 'Volta para o buraco, coisa feia.'],
    mariana: ['Ganhei da dona fortona! Alguém filmou?', 'Ombro para trás, né? Funcionou.'],
    kenan_thomas: ['Mais barulho que o meu amplificador, tchê.', 'Desviei das três. No ritmo.'],
    ferreiro: ['Martelo por martelo, eu fico com o meu.', 'Isso foi por Santo Berço.'],
    dalmo: ['Grandão! Tu dava um ótimo segurança de show.', 'Caiu no compasso. Bonito.'],
  },
  joui_osnf: {
    joui: ['Eu vou ficar tão sério assim? Que susto!', 'Você luta lindo. Mas esqueceu de se divertir.'],
    arthur_osnf: ['Arthur-san, você luta como toca. Alto!', 'Perdão, Arthur-san! O mortal saiu sozinho!'],
    cesar_osnf: ['Cesar-kun, levanta! Eu faço chá quente!', 'Você quase me acertou com a pedra! Que mira!'],
    arthur: ['Arthur-san... o seu braço. Quem fez isso?', 'Mesmo com um só, você quase me pegou.'],
    kaiser: ['Cesar-kun, por que você está tão triste?', 'Eu paro. Você também para, combinado?'],
    liz: ['Perdão, Liz-senpai! Doeu?', 'Eu usei a queda que a senpai me corrigiu!'],
    thiago: ['Thiago-san, você disse que segurava!', 'Mais uma! Mais uma, Thiago-san!'],
    cristopher: ['Cristopher-san, queda perfeita! Dez!', 'Um dublê e um ginasta! Que filme!'],
    minerador: ['Eu não entendi a piada. Desculpa!', 'Saiu poeira até do meu sapato.'],
    mariana: ['Mariana-san, treino terminado?', 'Rolei por baixo da lança! Nota dez?'],
    dalmo: ['Quanto maior, mais bonito o salto!', 'Usei o seu ombro de trave. Obrigado!'],
    ferreiro: ['O fogo não me para, Ferreiro-san!', 'Sua katana seria linda. Pena que você usa martelo.'],
    jae: ['Espada rápida! Quem foi seu mestre?', 'Silêncio bonito. O chute fez barulho, desculpa.'],
  },
  cesar_osnf: {
    kaiser: ['Eu não quero virar você.', 'Tanta arma e nenhum casaco. Continua burro.'],
    arthur_osnf: ['Silêncio. Finalmente.', 'Desculpa, Arthur. Agora são quatro visualizações.'],
    joui_osnf: ['Fica no chão um minuto, Joui. Eu preciso respirar.', 'Você pulou exatamente onde eu calculei.'],
    arthur: ['O que te aconteceu, cara? ...Não, não conta.', 'Você ainda canta? Que bom.'],
    joui: ['Você ficou sério, Joui. Não combina.', 'Pega o casaco. Você deixou comigo.'],
    liz: ['Não me analisa. Só deita.', 'Dormi quatro horas. Foi por isso que eu ganhei.'],
    thiago: ['Sem comentários para a imprensa.', 'Apaga essa foto, Thiago. Eu tô péssimo.'],
    cristopher: ['Pai! Para de cair de propósito!', '...Você tá bem? Pai? Tá, tá bem.'],
    minerador: ['Seu cristal queima. Obrigado pela munição.', 'Reiniciei o senhor da pedra.'],
    mariana: ['Eu não vou acordar às seis.', 'Força bruta trava. É só mandar pedido demais.'],
    chico: ['Seu firewall é um post-it.', 'Bom equipamento. Já é meu.'],
    ferreiro: ['Pelo menos perto da forja era quente.', 'Eu só queria ter ficado em casa.'],
    guizo: ['Derrubei o seu canal também. Por engano.', 'Um milhão de inscritos e a senha é "guizo".'],
  },
};

// quem não está acima: duas destas, escolhidas pelo par
export const FLORESTA_DEFAULT = {
  arthur_osnf: ['Essa vai virar refrão.', 'Gaudérios Abutres, um. Plateia, zero.', 'Meu pai me ensinou a contar as balas. Sobrou uma.', 'Bah, que briga! Quem paga a rodada?', 'Obrigado, obrigado. Toco até sexta.', 'Fica no chão que o próximo solo é longo.', 'Tu bate bem. Eu bato no tempo.', 'Não gostei do sangue. Do resto, até que gostei.'],
  joui_osnf: ['Aterrissagem limpa! Dez, dez, nove!', 'Desculpa! Foi um bom combate!', 'O Rodolfo-san ia ficar orgulhoso!', 'Três voltas no ar e um chute. Simples!', 'Precisa de ajuda para levantar? Eu ajudo!', 'Eu ainda caio melhor do que você.', 'Obrigado pela luta! Mais uma?', 'Mateo, Taka, vocês viram essa?'],
  cesar_osnf: ['Pronto. Posso ir para casa?', 'Erro de usuário. O seu.', 'Eu avisei que tinha calculado a pedra.', 'Sessão encerrada.', 'Isso foi horrível. Nunca mais me chamem.', 'Fecha a porta quando sair. Tá frio.', 'Você era previsível desde o login.', 'Uma pedra. Custou zero reais.'],
};
export const FLORESTA_FALLBACK = {
  arthur_osnf: ['Guarda o violão, barbudo. O show acabou.', 'Sem bis hoje, Arthur.'],
  joui_osnf: ['Bonito salto, Joui. Caiu mal.', 'Fica no tapete, ginasta.'],
  cesar_osnf: ['Volta para o computador, Cesar.', 'Devia ter ficado em casa, Cesar.'],
};
// falas contra a versão de agora que não cabem na época (o braço perdido, a sniper, as máscaras, a fumaça, o ódio, o codinome)
export const FLORESTA_SKIP = {
  arthur_osnf: /braço|sniper|luneta|rifle|mira|sangue|lâmina|rebirth|exposi|ritual/i,
  joui_osnf: /máscara|sombra|shinokage|ritual|oni|mascarad/i,
  cesar_osnf: /kaiser|fumaça|fuma|cigarro|roxo|ódio|m4|rifle|ritual|máscara/i,
};

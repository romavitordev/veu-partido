// AS FALAS DAS OUTRAS DUAS LIZ. Fatos (wiki, "Elizabeth Webber"): INICIAÇÃO — 28 anos, no primeiro caso da Escola Nostradamus
// com o Thiago e o Daniel, perita que não larga a câmera; DESCONJURAÇÃO — depois dos vinte e dois anos que o Deus da Morte
// levou, mais aberta, investigando a Desconjuração sozinha. O texto é PROPOSTA.
export const LIZ_VERSION_NAMES = { liz_iniciacao: 'Liz', liz_desconjuracao: 'Liz' };

export const LIZ_VERSION_VOICES = {
  liz_iniciacao: {
    open: {
      ally: (o) => `${o.name}, atrás da fita. Eu ainda não fotografei esse canto.`,
      rival: (o) => `${o.group}? Isso explica metade das marcas na parede, ${o.name}.`,
      any: [(o) => `Webber, perícia. Fica parado, ${o.name}. É só uma foto.`, (o) => `Tem três vestígios nesta sala, ${o.name}. Dois são seus.`],
    },
    reply: {
      ally: (o) => `Eu cuido do ferimento, ${o.name}. Você cuida da porta.`,
      rival: (o) => `Anotado, ${o.name}. ${o.group} fala demais em cena de crime.`,
      any: [(o) => `Eu acredito no que dá para medir, ${o.name}. E eu já te medi.`, (o) => `Diz isso de novo, ${o.name}. Devagar, para o relatório.`],
    },
  },
  liz_desconjuracao: {
    open: {
      ally: (o) => `Fica perto de mim, ${o.name}. Eu não estou pedindo.`,
      rival: (o) => `${o.group}. Eu tenho uma parede inteira sobre vocês, ${o.name}.`,
      any: [(o) => `Eu já segui símbolo pior que você, ${o.name}.`, (o) => `Você tem idade para ser meu filho, ${o.name}. Baixa essa arma.`],
    },
    reply: {
      ally: (o) => `Eu sei, ${o.name}. Vai dar certo. Dessa vez vai.`,
      rival: (o) => `Raiva não resolve nada, ${o.name}. Eu tentei por anos.`,
      any: [(o) => `Fala mais alto, ${o.name}. A idade chegou de uma vez só.`, (o) => `Bonito, ${o.name}. Vou pregar na parede com o resto.`],
    },
  },
};

// chave = os dois ids em ordem alfabética (config/dialogues.js INTRO_EXCHANGES)
export const LIZ_VERSION_EXCHANGES = {
  'liz+liz_iniciacao': [
    { starter: 'liz_iniciacao', line: 'O seu jaleco. Onde está o seu jaleco?', response: 'liz', responseLine: 'Ficou em outro caso. Você vai entender. Desculpa.' },
    { starter: 'liz', line: 'Escuta: o Alex e o Daniel. Olha para eles primeiro.', response: 'liz_iniciacao', responseLine: 'Como você sabe esses nomes?' },
  ],
  'liz+liz_desconjuracao': [
    { starter: 'liz', line: 'Então é assim que a gente fica. O cabelo...', response: 'liz_desconjuracao', responseLine: 'Ficou branco num dia. O resto voltou devagar.' },
    { starter: 'liz_desconjuracao', line: 'Dorme, menina. Eu ainda sinto o cansaço de vocês duas.', response: 'liz', responseLine: 'Quando o caso acabar.' },
  ],
  'liz_desconjuracao+liz_iniciacao': [
    { starter: 'liz_iniciacao', line: 'Pela arcada, somos a mesma pessoa. Isso não fecha.', response: 'liz_desconjuracao', responseLine: 'Fecha. Só demora vinte e dois anos.' },
    { starter: 'liz_desconjuracao', line: 'Guarda os óculos do Alex. Eles ainda vão te levantar.', response: 'liz_iniciacao', responseLine: 'Eu não larguei deles nem um minuto.' },
  ],
  'liz_iniciacao+thiago': [
    { starter: 'thiago', line: 'Doutora Webber! Uma palavrinha para o jornal?', response: 'liz_iniciacao', responseLine: 'Thiago, você está pisando na prova.' },
    { starter: 'liz_iniciacao', line: 'Eu te arrastei por uma escola inteira. Você pesa.', response: 'thiago', responseLine: 'E eu nem agradeci direito. Obrigado, Liz.' },
  ],
  'liz_desconjuracao+thiago': [
    { starter: 'liz_desconjuracao', line: 'Thiago... deixa eu olhar para você um segundo.', response: 'thiago', responseLine: 'O tempo que quiser. O cabelo combinou.' },
    { starter: 'thiago', line: 'Você foi atrás disso tudo sozinha, Liz?', response: 'liz_desconjuracao', responseLine: 'Alguém precisava terminar a sua matéria.' },
  ],
  'arthur+liz_desconjuracao': [
    { starter: 'arthur', line: 'Liz? A gente te procurou em todo canto.', response: 'liz_desconjuracao', responseLine: 'Eu sei, Arthur. Eu li cada recado que você deixou.' },
    { starter: 'liz_desconjuracao', line: 'Mostra esse braço. E não faz essa cara.', response: 'arthur', responseLine: 'Cinquenta anos e continua mandona.' },
  ],
  'joui+liz_desconjuracao': [
    { starter: 'joui', line: 'Liz-senpai! A faca que eu te dei... serviu?', response: 'liz_desconjuracao', responseLine: 'Nunca precisei usar. Guardei porque era sua.' },
    { starter: 'liz_desconjuracao', line: 'Você cresceu, Joui. Ainda dorme sentado?', response: 'joui', responseLine: 'Só quando a senpai está de guarda!' },
  ],
  'kaiser+liz_desconjuracao': [
    { starter: 'kaiser', line: 'Você sumiu, Liz. Eu achei que era mais uma na conta.', response: 'liz_desconjuracao', responseLine: 'Risca o meu nome, Cesar. Eu só demorei.' },
    { starter: 'liz_desconjuracao', line: 'Ódio não traz ninguém de volta, Cesar. Eu conferi.', response: 'kaiser', responseLine: 'Eu sei. Mas ajuda a ficar de pé.' },
  ],
  'cristopher+liz_desconjuracao': [
    { starter: 'liz_desconjuracao', line: 'Cris. Eu cuidei do seu menino o quanto deu.', response: 'cristopher', responseLine: 'Eu sei que cuidou. Agora descansa essa cabeça.' },
    { starter: 'cristopher', line: 'Que cabelo é esse, Liz? Ficou chique!', response: 'liz_desconjuracao', responseLine: 'Só você para me fazer rir disso.' },
  ],
  'degolificada+liz_iniciacao': [
    { starter: 'liz_iniciacao', line: 'O corte no pescoço, o banheiro, a data. Eu li o seu caso.', response: 'degolificada', responseLine: '...não... olha... para mim...' },
    { starter: 'degolificada', line: '...fecha... a porta...', response: 'liz_iniciacao', responseLine: 'Daniel, não chega perto. Ela ainda está aqui.' },
  ],
  'gal_sal+liz_desconjuracao': [
    { starter: 'gal_sal', line: 'Você devia ter queimado aquelas páginas antes.', response: 'liz_desconjuracao', responseLine: 'Eu queimei. O que importava já estava com eles.' },
    { starter: 'liz_desconjuracao', line: 'Essa katana não é sua, Gal.', response: 'gal_sal', responseLine: 'Hoje ela é. Vem buscar.' },
  ],
};

// falas de vitória próprias; quem não está aqui usa as da Liz (menos as que falam das foices ou dos anos perdidos)
export const LIZ_VERSION_VICTORY = {
  liz_iniciacao: {
    liz: ['Eu fico cansada assim? Preciso dormir hoje.', 'Mesma mão, mesmo erro no cotovelo. Anotado.'],
    liz_desconjuracao: ['Esse texto no pescoço... quem fez isso com a gente?', 'Eu ainda tenho tempo de mudar isso.'],
    thiago: ['Pronto, acabou a entrevista. Deita, que eu vejo esse corte.', 'Eu já te tirei de uma escola. Tiro daqui também.'],
    degolificada: ['Caso Nostradamus, vestígio final. Descansa.', 'Isto é pelo Daniel. E pelo Alex.'],
    ferreiro: ['Impacto de martelo, uma direção só. Previsível.', 'Eu nunca vi essa ferraria. E já não gostei.'],
    nubi: ['Símbolo não é argumento.', 'Fotografei o seu símbolo. Vai para o arquivo.'],
    labirinto: ['Toda parede tem um padrão. O seu repetiu.', 'Marquei cada corredor com uma placa. Fácil.'],
    eileen: ['Corte de lâmina curva, da esquerda. Eu li antes de chegar.', 'Boa lâmina. Afia menos, mira mais.'],
    ivete: ['A senhora puxa para a esquerda depois do segundo tiro.', 'Respeito. Mas o joelho da senhora precisa de gelo.'],
  },
  liz_desconjuracao: {
    liz: ['Você ainda se culpa. Eu parei. Demora, mas para.', 'Descansa, Liz. Eu fico acordada por nós duas.'],
    liz_iniciacao: ['Guarda a câmera e abraça os seus amigos.', 'Você vai errar, menina. E vai continuar de pé.'],
    thiago: ['Levanta, Thiago. Dessa vez a gente volta junto.', 'Você teria escrito isso melhor do que eu.'],
    joui: ['Boa postura, Joui. Agora senta, que isso precisa de ponto.', 'Eu guardei a sua faca. Ainda está comigo.'],
    kaiser: ['Eu fico aqui até você respirar direito, Cesar.', 'Não foi raiva. Foi cuidado. Aprende a diferença.'],
    arthur: ['Eu li os seus recados, Arthur. Todos.', 'Fica no chão um minuto. É ordem de médica.'],
    cristopher: ['Desculpa, Cris. Você ia querer que eu lutasse de verdade.', 'O seu menino está bem. Eu olhei.'],
    gal_sal: ['A katana volta para o dono. Hoje.', 'Dessa vez eu olhei para trás, Gal.'],
    kian: ['A parede inteira apontava para você, Kian.', 'Eu queimei as páginas. Mas decorei cada uma.'],
    ferreiro: ['Devolve os meus vinte e dois anos.', 'Eu envelheci. Você acabou.'],
  },
};
// as que completam o par quando sobra pouco (sem repetir)
export const LIZ_VERSION_DEFAULT = {
  liz_iniciacao: ['Vestígio um, dois e três. Caso encerrado.', 'Não mexe em nada. Eu ainda vou fotografar.', 'Hora do laudo: foi você.'],
  liz_desconjuracao: ['Eu não vou perder mais um minuto com isso.', 'O ódio cansa. Eu parei na hora certa.', 'Última página. Pode queimar.'],
};
// o que não cabe em cada versão, venha dela ou de quem luta com ela
export const LIZ_VERSION_SKIP = {
  liz_iniciacao: /foice|vinte e dois|l[âa]minas? gêmeas|devia ouvir isso também|espiral|bunker de novo/i,
  liz_desconjuracao: /foice|a minha tem duas|jaleco/i,
};
export const VS_LIZ_FALLBACK = ['A perita achou tudo, menos a saída.', 'Boa luta, Liz. Descansa.'];

// VOZES DAS INTRODUÇÕES (2026-10-29): cada personagem fala do JEITO DELE e reage a QUEM o adversário é — não só à arma.
// Para os confrontos sem cena própria do cânone (INTRO_EXCHANGES em dialogues.js), a cena é montada daqui:
//   ally  — os dois são da mesma equipe (defTeams): conversa de colega
//   rival — equipes diferentes: a fala cita a equipe do outro (o.one = "alguém da Ordem", o.group = "a Ordem"...)
//   any   — duas falas soltas, da personalidade; o par escolhe uma (sempre a mesma para o mesmo par)
// Cada fala recebe o = { name, one, group } do OUTRO. Nada de resultado da luta aqui (ganhar/perder/vencer ficam para
// as falas de vitória — check-roster confere).

export const TEAM_REF = {
  'Ordo Realitas': { one: 'alguém da Ordem', group: 'a Ordem' },
  Escriptas: { one: 'um Escripta', group: 'os Escriptas' },
  'Os Cinco': { one: 'um dos Cinco', group: 'os Cinco' },
  Mascarados: { one: 'um Mascarado', group: 'os Mascarados' },
  Transtornados: { one: 'um Transtornado', group: 'os Transtornados' },
  'Couraças': { one: 'um Couraça', group: 'os Couraças' },
  PSIKOLERA: { one: 'alguém da PSIKOLERA', group: 'a PSIKOLERA' },
  Vampiros: { one: 'um vampiro', group: 'os Vampiros' },
  Portadores: { one: 'quem carrega uma Relíquia', group: 'os Portadores' },
  'Ordo Calamitas': { one: 'alguém da Ordo Calamitas', group: 'a Ordo Calamitas' },
  'A Vigília': { one: 'alguém da Vigília', group: 'a Vigília' },
  'Relíquias': { one: 'uma Relíquia', group: 'as Relíquias' },
  'Santo Berço': { one: 'alguém de Santo Berço', group: 'Santo Berço' },
  'Outro Lado': { one: 'algo do Outro Lado', group: 'o Outro Lado' },
  'Sacrifícios': { one: 'um sacrifício do Hexatombe', group: 'os Sacrifícios' }, // a classe dos estigmados (2026-12-12)
};

// [opener, reply] por personagem
export const VOICES = {
  kaiser: {
    open: {
      ally: (o) => `${o.name}, fica atrás de mim quando a névoa subir. Não quero ter que te achar no meio dela.`,
      rival: (o) => `${o.name}. Já fiz relatório sobre ${o.group}. Nenhum terminou bem pra vocês.`,
      any: [(o) => `${o.name}, eu tô cansado, com fome e sem paciência. Vamos resolver rápido.`, (o) => `Sorri pra foto, ${o.name}. Vai ser a última normal que você tira.`],
    },
    reply: {
      ally: (o) => `Tá, ${o.name}. Mas se a coisa apertar, você corre e eu seguro.`,
      rival: (o) => `O pessoal de ${o.group} sempre manda alguém pra conversar antes. Eu prefiro ir direto, ${o.name}.`,
      any: [(o) => `Hm. Já ouvi pior, ${o.name}. Vamos logo.`, (o) => `Respira fundo, ${o.name}. Daqui a pouco não vai dar.`],
    },
  },
  arthur: {
    open: {
      ally: (o) => `${o.name}! Que bom te ver. Só não pega leve comigo, tá?`,
      rival: (o) => `${o.name}, eu não tenho nada contra ${o.group}. Mas não vou deixar você machucar ninguém.`,
      any: [(o) => `Eu preferia resolver isso tocando uma música, ${o.name}. Mas pelo jeito não vai rolar.`, (o) => `Um braço só e ainda assim eu tô aqui, ${o.name}. Pensa nisso.`],
    },
    reply: {
      ally: (o) => `Fechado, ${o.name}. E depois a gente vai comer alguma coisa.`,
      rival: (o) => `Já cruzei com ${o.group} antes, ${o.name}. Eu lembro de cada um.`,
      any: [(o) => `Tudo bem, ${o.name}. Só promete que ninguém de fora vai sair ferido.`, (o) => `Não precisa ser assim, ${o.name}. Mas se for, eu tô pronto.`],
    },
  },
  joui: {
    open: {
      ally: (o) => `${o.name}. Treino é treino. Não segura a mão.`,
      rival: (o) => `${o.name}... eu conheço o jeito como ${o.group} pensa. É previsível.`,
      any: [(o) => `${o.name}. Você não vai me ver chegando.`, (o) => `Eu já usei uma Máscara, ${o.name}. Sei o que é perder o rosto. Não me provoca.`],
    },
    reply: {
      ally: (o) => `Sem segurar, ${o.name}. Prometo.`,
      rival: (o) => `O pessoal de ${o.group} sempre fala demais, ${o.name}.`,
      any: [(o) => `...Entendido, ${o.name}.`, (o) => `Silêncio, ${o.name}. Escuta a sua sombra.`],
    },
  },
  aghata: {
    open: {
      ally: (o) => `${o.name}, posso anotar como você luta? É pra pesquisa, juro.`,
      rival: (o) => `${o.name}, ${o.one}... interessante. Tenho uma página vazia no grimório só pra você.`,
      any: [(o) => `${o.name}, tem um padrão no seu comportamento. Eu vou descobrir qual é.`, (o) => `O Sangue me contou uma coisa sobre você, ${o.name}. Quer saber o quê?`],
    },
    reply: {
      ally: (o) => `Pode olhar, ${o.name}. Só não conta pros outros os meus segredos.`,
      rival: (o) => `${o.group}? Já li três teorias sobre vocês, ${o.name}. Todas assustadoras.`,
      any: [(o) => `Curioso, ${o.name}. Muito curioso.`, (o) => `Isso foi uma pista ou só nervosismo, ${o.name}?`],
    },
  },
  dante: {
    open: {
      ally: (o) => `${o.name}, meu caro. Uma cena entre amigos. Tente não roubar o meu momento.`,
      rival: (o) => `${o.name}... ${o.one}. Que personagem previsível me deram para contracenar.`,
      any: [(o) => `${o.name}, o roteiro deste encontro é horrível. Vamos improvisar.`, (o) => `As luzes se apagam, ${o.name}. É a sua deixa.`],
    },
    reply: {
      ally: (o) => `Roubar a cena, ${o.name}? Eu só divido o palco.`,
      rival: (o) => `O pessoal de ${o.group} sempre entra sem ensaiar, ${o.name}. Dá pra ver.`,
      any: [(o) => `Belo monólogo, ${o.name}. Ninguém pediu.`, (o) => `O tempo está do meu lado, ${o.name}. Sempre esteve.`],
    },
  },
  erin: {
    open: {
      ally: (o) => `${o.name}! Treino? Ótimo, tenho uma granada nova que eu PRECISO testar.`,
      rival: (o) => `${o.name}, ${o.one}! Sempre quis saber se vocês explodem diferente.`,
      any: [(o) => `${o.name}, fica parado um segundo. Tô calculando o raio.`, (o) => `Ei, ${o.name}! Você gosta de barulho? Porque vai ter muito.`],
    },
    reply: {
      ally: (o) => `Só não explode a minha bancada de novo, ${o.name}!`,
      rival: (o) => `${o.group}? Anotado na lista de testes, ${o.name}!`,
      any: [(o) => `Hehe. Isso foi fofo, ${o.name}. Agora se abaixa.`, (o) => `Pergunta séria, ${o.name}: você é inflamável?`],
    },
  },
  gal_sal: {
    open: {
      ally: (o) => `${o.name}, os Escriptas não brigam entre si à toa. Isto é um teste, não é?`,
      rival: (o) => `${o.name}. Eu vou te julgar por quem você é, não por ${o.group}.`,
      any: [(o) => `Você ainda pode escolher, ${o.name}. É a última vez que eu ofereço.`, (o) => `Justiça não é vingança, ${o.name}. Mas às vezes se parece.`],
    },
    reply: {
      ally: (o) => `É um teste, ${o.name}. E eu não pretendo facilitar.`,
      rival: (o) => `O pessoal de ${o.group} já me deu motivo demais, ${o.name}.`,
      any: [(o) => `Escolha feita, ${o.name}. Agora carrega o peso dela.`, (o) => `As correntes não mentem, ${o.name}.`],
    },
  },
  // DAMIR LUKIC (cânone: arrogante e ganancioso, manda no irmão; "senta")
  damir: {
    open: {
      ally: (o) => `${o.name}. Escripta ou não, aqui quem manda sou eu. Senta e aprende.`,
      rival: (o) => `${o.name}. Quanto ${o.group} pagam pra você apanhar? Eu cobro menos.`,
      any: [(o) => `${o.name}. Tudo tem preço. O seu é baixo.`, (o) => `Tira o chapéu pra mim, ${o.name}. Ah, esqueci. O chapéu é meu.`],
    },
    reply: {
      ally: (o) => `Calma, ${o.name}. Eu sei o seu truque. Sei o de todo mundo.`,
      rival: (o) => `${o.group}... gente que trabalha de graça. Que desperdício, ${o.name}.`,
      any: [(o) => `Senta, ${o.name}.`, (o) => `Anotado no caderninho, ${o.name}. Na página dos que caem.`],
    },
  },
  // BORIS LUKIC (cânone: sereno, sorriso meigo, obedece ao irmão; quer matar o Diabo "por Lucas")
  boris: {
    open: {
      ally: (o) => `${o.name}. Vamos com calma. Eu não quero te machucar muito.`,
      rival: (o) => `${o.name}. Nada contra ${o.group}. Eu só tô no caminho.`,
      any: [(o) => `Oi, ${o.name}. Pode vir. Eu espero.`, (o) => `${o.name}, meu irmão mandou. Desculpa.`],
    },
    reply: {
      ally: (o) => `Tá bom, ${o.name}. Mas não chora depois.`,
      rival: (o) => `Já enfrentei ${o.group} antes, ${o.name}. Sorrindo.`,
      any: [(o) => `Hm. Tá bem, ${o.name}.`, (o) => `Por Lucas, ${o.name}. Sempre por ele.`],
    },
  },
  // ARTEMIS (cânone: a "Mamãe", o Gambá no bolso, "o homem" na cabeça)
  // ELOY FURTADO (cânone: gentil e mediador sem a focinheira; com ela, irritável e com aversão a toque; escreve em CAPSLOCK)
  eloy: {
    open: {
      ally: (o) => `${o.name}! Bora no mesmo ritmo? Só não encosta em mim.`,
      rival: (o) => `${o.name}. Nada contra ${o.group}. Mas o show tem que continuar.`,
      any: [(o) => `${o.name}, conta comigo no tempo: um, dois, três, quatro...`, (o) => `NÃO ENCOSTA EM MIM, ${o.name.toUpperCase()}.`],
    },
    reply: {
      ally: (o) => `Tá bom, ${o.name}. Mas eu toco alto.`,
      rival: (o) => `${o.group}? Sobe no palco então, ${o.name}.`,
      any: [(o) => `Calma, ${o.name}. Respira. Depois a gente briga.`, (o) => `NO RITMO, ${o.name.toUpperCase()}.`],
    },
  },
  // CINDY LOPES (cânone: a baixista da PSIKOLERA, assina "✩☾", Silencia com um grito; tom debochado de palco = PROPOSTA)
  cindy: {
    open: {
      ally: (o) => `${o.name}! Fica do lado do palco que eu cuido do grave. ✩☾`,
      rival: (o) => `${o.name}. ${o.group} veio pro show? Primeira fila, amor.`,
      any: [(o) => `Shh, ${o.name}. Agora é o solo do baixo.`, (o) => `Sorri, ${o.name}. Tem câmera, tem plateia, tem tiro.`],
    },
    reply: {
      ally: (o) => `Tá, ${o.name}. Mas o holofote é meu.`,
      rival: (o) => `${o.group}? Fofo. Sobe no palco, ${o.name}.`,
      any: [(o) => `Grita mais alto, ${o.name}. Não te escuto.`, (o) => `Ai, ${o.name}. Que fã dedicado. ✩☾`],
    },
  },
  // CAIO TELES (cânone: o vocalista da PSIKOLERA, o curso de primeiros socorros de seis meses, simpático sem a máscara e
  // GRITANDO com ela; o tom = PROPOSTA)
  caio: {
    open: {
      ally: (o) => `${o.name}! Fica tranquilo, eu tenho curso de primeiros socorros. Seis meses!`,
      rival: (o) => `${o.name}. ${o.group} veio pro show? Tampa os ouvidos.`,
      any: [(o) => `Prontos pro show, ${o.name}?? TÁ CHEGANDO!`, (o) => `Relaxa, ${o.name}. Se eu te machucar, eu mesmo faço o curativo.`],
    },
    reply: {
      ally: (o) => `Bora, ${o.name}! Eu grito, você bate.`,
      rival: (o) => `${o.group}? Beleza. VOCÊS VÃO OUVIR A GENTE!`,
      any: [(o) => `FALA MAIS ALTO, ${o.name.toUpperCase()}!`, (o) => `Calma, ${o.name}. O refrão ainda nem começou.`],
    },
  },
  // FRANCO (cânone: o guitarrista da PSIKOLERA, 19 anos, o mais novo, queimaduras pelo corpo; o tom = PROPOSTA)
  franco: {
    open: {
      ally: (o) => `${o.name}! Fica atrás de mim. E longe do bico da guitarra.`,
      rival: (o) => `${o.group}, é? Vocês vão sair daqui chamuscados.`,
      any: [(o) => `Ô ${o.name}, gosta de calor? Eu trouxe o meu.`, (o) => `Afina aí, ${o.name}. Vai começar o solo.`],
    },
    reply: {
      ally: (o) => `Fechou, ${o.name}! Você bate, eu queimo.`,
      rival: (o) => `${o.group}? Nunca ouvi falar. Depois do show ninguém vai lembrar.`,
      any: [(o) => `Fala sério, ${o.name}. Isso foi um acorde ou um tropeço?`, (o) => `Mais alto, ${o.name}! MAIS QUENTE!`],
    },
  },
  // ALÊ (cânone: o teclado da PSIKOLERA, elu; lê mãos, põe em transe e prevê resultados; o tom = PROPOSTA)
  ale: {
    open: {
      ally: (o) => `${o.name}, me dá sua mão. ... Tá tudo bem, a gente sai dessa.`,
      rival: (o) => `${o.group}... eu já vi como isso termina. Não termina bem pra vocês.`,
      any: [(o) => `Calma, ${o.name}. Eu já sei qual vai ser o seu próximo passo.`, (o) => `Olha pra luz, ${o.name}. Respira. Isso, devagar...`],
    },
    reply: {
      ally: (o) => `Pode ir, ${o.name}. Eu te aviso antes de dar errado.`,
      rival: (o) => `${o.group}? Já li a mão de gente de vocês. Linha da vida curta.`,
      any: [(o) => `Engraçado, ${o.name}. Era exatamente isso que eu previ que você ia dizer.`, (o) => `Não precisa falar, ${o.name}. Eu já sei.`],
    },
  },
  // SABARA (cânone: arrogante, exige gestos de humilhação; tira a bandana para mostrar o rosto de vampira)
  sabara: {
    open: {
      ally: (o) => `${o.name}. Do mesmo lado ou não, você ajoelha primeiro.`,
      rival: (o) => `${o.name}. Eu caço ${o.group} há mais tempo do que você vive.`,
      any: [(o) => `De joelhos, ${o.name}. Agora.`, (o) => `Eu não tenho olhos, ${o.name}. Ainda assim te acho.`],
    },
    reply: {
      ally: (o) => `Cuidado, ${o.name}. O sangue de aliado também é doce.`,
      rival: (o) => `${o.group}... presa conhecida. Vem, ${o.name}.`,
      any: [(o) => `Hm. ${o.name} tem cheiro de sangue fresco.`, (o) => `Ajoelha e talvez eu seja rápida, ${o.name}.`],
    },
  },
  // ALVIRA (cânone: a Primeira Vampira, freira; calma, sádica, analogias religiosas; o tom = PROPOSTA)
  alvira: {
    open: {
      ally: (o) => `${o.name}, meu filho. Reze comigo antes de começar.`,
      rival: (o) => `${o.group}... tantas almas para absolver hoje.`,
      any: [(o) => `Quando o sino tocar hoje, ${o.name}, você vai alcançar a sua liberdade.`, (o) => `Ajoelhe-se, ${o.name}. Ainda dá tempo de confessar.`],
    },
    reply: {
      ally: (o) => `Venha, ${o.name}. Até os nossos precisam de penitência.`,
      rival: (o) => `${o.group}? Eu rezo por vocês. Depois.`,
      any: [(o) => `Shhh, ${o.name}. Fale baixo. Estamos na casa de Deus.`, (o) => `Que sangue bonito você tem, ${o.name}.`],
    },
  },
  // VELISAR (cânone: ator do cinema mudo, contido, curioso, sádico, fala direto; o tom = PROPOSTA)
  velisar: {
    open: {
      ally: (o) => `${o.name}! Que alegria. Conte-me tudo o que sabe antes de começarmos.`,
      rival: (o) => `${o.group}... vocês viram um passarinho passando por aqui, ${o.name}?`,
      any: [(o) => `Velisar está curioso a seu respeito, ${o.name}.`, (o) => `Olhe nos meus olhos, ${o.name}. Ou não olhe. Dá no mesmo.`],
    },
    reply: {
      ally: (o) => `Ah, ${o.name}. Velisar adora um bom ensaio.`,
      rival: (o) => `${o.group}? Excelente material para os meus experimentos.`,
      any: [(o) => `Que interessante, ${o.name}. Continue falando.`, (o) => `Eu deixei um presente para você, ${o.name}.`],
    },
  },
  // ZÉFERO (cânone: não fala, só rosna; as falas são a cena)
  zefero: {
    open: {
      ally: () => '(fareja o aliado e baixa a cabeça, rosnando baixo)',
      rival: () => '(puxa a corrente, rosnando, a baba escorrendo)',
      any: [() => '(escancara a boca cheia de dentes e rosna)', () => 'Grrrrr...'],
    },
    reply: {
      ally: () => '(gira a cabeça e solta um grunhido)',
      rival: () => '(avança até a corrente esticar)',
      any: [() => 'GRRRAAH!', () => '(lambe os dentes)'],
    },
  },
  artemis: {
    open: {
      ally: (o) => `${o.name}, querido. Vem com a mamãe. Vai doer só um pouquinho.`,
      rival: (o) => `${o.name}. A mamãe adora brincar com ${o.one}.`,
      any: [(o) => `${o.name}. O homem disse que você é bonito. Vamos ver por dentro.`, (o) => `Shh, Gambá. Fica no bolso. A mamãe vai brincar com ${o.name}.`],
    },
    reply: {
      ally: (o) => `Ai, ${o.name}. Assim a mamãe fica brava.`,
      rival: (o) => `${o.group}? O Gambá não gosta do cheiro de vocês, ${o.name}.`,
      any: [(o) => `Hihi. ${o.name}, você é engraçado.`, (o) => `O homem tá rindo de você, ${o.name}.`],
    },
  },
  nubi: {
    open: {
      ally: (o) => `${o.name}. Lute devagar comigo. Eu vou ver tudo de qualquer jeito.`,
      rival: (o) => `${o.name}. Eu já esperei séculos por ${o.group}. Posso esperar mais um pouco.`,
      any: [(o) => `${o.name}. Você piscou. Pra mim, foi uma tarde inteira.`, (o) => `A Morte é paciente, ${o.name}. Eu também.`],
    },
    reply: {
      ally: (o) => `Devagar, ${o.name}. Como sempre.`,
      rival: (o) => `${o.group}. Já vi tantos de vocês passarem, ${o.name}.`,
      any: [(o) => `Calma, ${o.name}. Respira. Ainda temos tempo.`, (o) => `Hm. ${o.name}. Eu ouvi antes de você falar.`],
    },
  },
  kian: {
    open: {
      ally: (o) => `${o.name}. Eu já vi esse treino. Você vai hesitar no terceiro golpe.`,
      rival: (o) => `${o.name}. O pessoal de ${o.group} sempre acha que tem escolha. Não tem.`,
      any: [(o) => `${o.name}, os presságios falaram de você. Pouco, mas falaram.`, (o) => `Isto já aconteceu, ${o.name}. Você só está chegando atrasado.`],
    },
    reply: {
      ally: (o) => `Então não vou hesitar, ${o.name}. Ou vou. Você já sabe.`,
      rival: (o) => `Até o pessoal de ${o.group} estava escrito, ${o.name}.`,
      any: [(o) => `Previsível, ${o.name}.`, (o) => `Você acredita mesmo nisso, ${o.name}? Que pena.`],
    },
  },
  aguiar: {
    open: {
      ally: (o) => `Ha ha... ${o.name}. Treinar com você é quase tão bom quanto caçar.`,
      rival: (o) => `${o.name}... ${o.one}. Ha ha. A carne de vocês tem outro cheiro.`,
      any: [(o) => `Corre, ${o.name}. Eu gosto quando correm.`, (o) => `O acampamento tá quieto hoje, ${o.name}. Ha ha... por enquanto.`],
    },
    reply: {
      ally: (o) => `Ha ha. Cuidado comigo, ${o.name}. Eu esqueço que é treino.`,
      rival: (o) => `${o.group}. Ha ha... já cacei um de vocês, ${o.name}.`,
      any: [(o) => `Ha ha... valente, ${o.name}. Gosto disso na presa.`, (o) => `Você tá suando, ${o.name}. Eu sinto daqui.`],
    },
  },
  labirinto: {
    open: {
      ally: (o) => `${o.name}. Entre nós, o caminho é curto. Não se perca.`,
      rival: (o) => `${o.name}. O pessoal de ${o.group} sempre entra no labirinto achando que conhece a saída.`,
      any: [(o) => `Todo caminho termina em algum lugar, ${o.name}. Escolha bem o seu.`, (o) => `Encosta em mim, ${o.name}. Só uma vez. Eu insisto.`],
    },
    reply: {
      ally: (o) => `Eu nunca me perco, ${o.name}. Eu sou o caminho.`,
      rival: (o) => `${o.group}. Mais um corredor sem saída, ${o.name}.`,
      any: [(o) => `Esquerda ou direita, ${o.name}? Dá no mesmo.`, (o) => `O centro está perto, ${o.name}. Você sente?`],
    },
  },
  xande: {
    open: {
      ally: (o) => `${o.name}! Bora treinar, mas sem mandar ninguém pro hospital dessa vez.`,
      rival: (o) => `${o.name}, eu não ligo pra ${o.group}. Só não chega perto dos meus amigos.`,
      any: [(o) => `${o.name}, a gente pode conversar antes? ...Não? Tá bom então.`, (o) => `Eu andei a cidade toda de skate pra chegar aqui, ${o.name}. Não vou voltar agora.`],
    },
    reply: {
      ally: (o) => `Sem hospital, ${o.name}. Prometo. Talvez.`,
      rival: (o) => `${o.group}? Já encarei coisa mais estranha, ${o.name}.`,
      any: [(o) => `Beleza, ${o.name}. Do meu jeito, então.`, (o) => `Pelos meus amigos, ${o.name}. Sempre por eles.`],
    },
  },
  // MORATO: o líder dos Cinco — cansado, firme, protetor; ex-agente da Ordo Realitas
  morato: {
    open: {
      ally: (o) => `${o.name}. Guarda alta. Tamo com ele.`,
      rival: (o) => `${o.group}... ${o.name}. Já vi o seu tipo antes.`,
      any: [(o) => `${o.name}, eu tô cansado. Mas não tanto.`, (o) => `Os Cinco estão atrás de mim, ${o.name}. Você não passa.`],
    },
    reply: {
      ally: (o) => `Sem moleza, ${o.name}. É treino de verdade.`,
      rival: (o) => `A Ordo Realitas não me segurou, ${o.name}. Você também não.`,
      any: [(o) => `Então vem, ${o.name}.`, (o) => `Tamo com ele, ${o.name}.`],
    },
  },
  // CHICO: o técnico dos Cinco — nerd, fala rápido, nervoso e engraçado, gambiarra pra tudo
  chico: {
    open: {
      ally: (o) => `${o.name}! Treino? Beleza, mas não encosta na minha bolsa.`,
      rival: (o) => `${o.name}... ${o.one}. Deixa eu ligar o scanner rapidinho.`,
      any: [(o) => `Calma, ${o.name}, calma. Eu tenho fita isolante pra isso.`, (o) => `${o.name}, você tá dando um pico de Energia absurdo aqui.`],
    },
    reply: {
      ally: (o) => `Pega leve, ${o.name}. Os óculos são caros.`,
      rival: (o) => `${o.group}? Já tenho isso catalogado, ${o.name}.`,
      any: [(o) => `Tá, tá, ${o.name}. Liga o farol.`, (o) => `Já tô no sistema, ${o.name}.`],
    },
  },
  // DARA: a médica de campo dos Cinco — gentil, prática, investigadora, e firme quando precisa
  dara: {
    open: {
      ally: (o) => `${o.name}! Treino? Tá, mas se machucar, fica parado que eu cuido.`,
      rival: (o) => `${o.name}... ${o.one}. Eu já li sobre vocês. Sei onde dói.`,
      any: [(o) => `${o.name}, eu tenho atadura pra nós dois. Vai precisar.`, (o) => `Lanterna, radar, alicate... pronto, ${o.name}. Pode vir.`],
    },
    reply: {
      ally: (o) => `Sem pegar pesado, ${o.name}. Sou eu que remendo depois.`,
      rival: (o) => `${o.group}? Ótimo. Mais um caso pra investigar, ${o.name}.`,
      any: [(o) => `Calma, ${o.name}. Eu já vi coisa pior na van do Chico.`, (o) => `Respira, ${o.name}. Vai ser rápido.`],
    },
  },
  lirio: {
    open: {
      ally: (o) => `${o.name}, bah, tu e eu? A Leonora vai se divertir.`,
      rival: (o) => `${o.name}, ${o.one}? Tu não assusta a Leonora, não.`,
      any: [(o) => `Fica ali, ${o.name}. Eu sou a parede, e paredes não saem do lugar.`, (o) => `${o.name}, tu chegou bem na hora. A Leonora tava com saudade de bater em alguém.`],
    },
    reply: {
      ally: (o) => `Bora, ${o.name}. Mas devagar com a Leonora, que ela é sensível.`,
      rival: (o) => `${o.group}, é? Pode vir, ${o.name}. A marreta é pesada pros dois lados.`,
      any: [(o) => `Tá, ${o.name}. Tu que pediu.`, (o) => `Eu não saio daqui, ${o.name}. Nem que tu empurre.`],
    },
  },
  ferreiro: {
    open: {
      ally: (o) => `${o.name}. Um treino honrado. Santo Berço aprova.`,
      rival: (o) => `${o.name}. Ninguém de ${o.group} pisa em Santo Berço sem a minha permissão.`,
      any: [(o) => `${o.name}, eu guardo um povo inteiro. Você guarda o quê?`, (o) => `Abaixe a voz, ${o.name}. Aqui se luta com respeito.`],
    },
    reply: {
      ally: (o) => `Com honra, ${o.name}. Sempre.`,
      rival: (o) => `Já enfrentei ${o.group} antes, ${o.name}. Santo Berço continua de pé.`,
      any: [(o) => `Entendo, ${o.name}. Que seja.`, (o) => `Meu povo me espera, ${o.name}. Não demore.`],
    },
  },
  juan: {
    open: {
      ally: (o) => `${o.name}... treino? Me machuca de verdade, vai. Eu gosto.`,
      rival: (o) => `${o.name}, ${o.one}... você também ouve as vozes, ou é só comigo?`,
      any: [(o) => `${o.name}. Eu não quero mais ser quem eu era. Me ajuda a esquecer.`, (o) => `Sangra pra mim, ${o.name}. Só um pouquinho.`],
    },
    reply: {
      ally: (o) => `Isso, ${o.name}. Assim. Mais forte.`,
      rival: (o) => `${o.group}... eu já fui um de muita coisa, ${o.name}. Nenhuma presta.`,
      any: [(o) => `Hehe... ${o.name}. Que bonito.`, (o) => `Dói? Que bom, ${o.name}. Dói em mim também.`],
    },
  },
  kemi: {
    open: {
      ally: (o) => `${o.name}. Treino não paga, então vai ser rápido.`,
      rival: (o) => `${o.name}. Já fiz contrato contra ${o.group}. O seu nome tá na lista?`,
      any: [(o) => `Nada pessoal, ${o.name}. É só trabalho.`, (o) => `${o.name}, você tá na minha mira desde que entrou.`],
    },
    reply: {
      ally: (o) => `Rápido, ${o.name}. E sem drama.`,
      rival: (o) => `${o.group}. Paga bem, ${o.name}. Pouca coisa paga tão bem.`,
      any: [(o) => `Anotado, ${o.name}.`, (o) => `Fala o que quiser, ${o.name}. A bala não escuta.`],
    },
  },
  // CARINA LEONE: fria, direta, mercenária; carrega o nome da família — "Todos os Leone vivem dentro de mim!"
  carina: {
    open: {
      ally: (o) => `${o.name}. Fica do meu lado e não atrapalha o meu giro.`,
      rival: (o) => `${o.name}... ${o.one}. Eu já matei por menos dinheiro.`,
      any: [(o) => `Eu vi o seu primeiro golpe antes de você pensar nele, ${o.name}.`, (o) => `${o.name}, os Leone não fogem. Nunca.`],
    },
    reply: {
      ally: (o) => `Tá, ${o.name}. Mas o último golpe é meu.`,
      rival: (o) => `${o.group}? Já cobrei mais caro por gente como você, ${o.name}.`,
      any: [(o) => `Fala menos, ${o.name}. Bate mais.`, (o) => `Pode vir, ${o.name}. Eu já sei pra onde você vai.`],
    },
  },
  // BRAN (A Vigília): o vigia noturno de Treb Ciach, estoico e protetor; pouco texto, muito dever (PROPOSTA)
  bran: {
    open: {
      ally: (o) => `${o.name}. Fica atrás de mim. A noite é longa.`,
      rival: (o) => `${o.name}. Já guardei a vila de coisa pior que ${o.group}.`,
      any: [(o) => `Até o amanhecer, ${o.name}. Ninguém passa.`, (o) => `Não vim brigar, ${o.name}. Vim guardar. Dá no mesmo.`],
    },
    reply: {
      ally: (o) => `Certo, ${o.name}. Eu seguro a frente.`,
      rival: (o) => `Fala o que quiser, ${o.name}. A lança responde.`,
      any: [(o) => `Eu preciso voltar, ${o.name}. Mais uma vez.`, (o) => `Pode vir. O broquel aguenta.`],
    },
  },
  // MAEL (A Vigília): o druida aprendiz do Marban, impetuoso e caloroso; fala da floresta, da chama e do destino (PROPOSTA)
  mael: {
    open: {
      ally: (o) => `${o.name}! Fica perto da fogueira. Eu cuido do resto.`,
      rival: (o) => `${o.name}. A floresta já viu coisa pior que ${o.group}.`,
      any: [(o) => `Esse é meu destino, ${o.name}. Vem.`, (o) => `Pedra, raiz ou machadinha, ${o.name}? Escolhe.`],
    },
    reply: {
      ally: (o) => `Bora, ${o.name}! A chama tá do nosso lado.`,
      rival: (o) => `Fala, ${o.name}. As raízes escutam.`,
      any: [(o) => `Apanhar só me dá mais vontade, ${o.name}.`, (o) => `O Marban me ensinou a não recuar.`],
    },
  },
  // GWAYNE (A Vigília): o Forasteiro, arqueiro direto e dedicado; fala da flecha, da irmã e da única chance (PROPOSTA;
  // "Esse lugar é minha única chance." é cânone)
  gwayne: {
    open: {
      ally: (o) => `${o.name}. Tu vai na frente, eu cubro de trás.`,
      rival: (o) => `${o.name}. Já acertei coisa pior que ${o.group} no escuro.`,
      any: [(o) => `Esse lugar é minha única chance, ${o.name}. Não vou errar.`, (o) => `Uma flecha, ${o.name}. É o que eu preciso.`],
    },
    reply: {
      ally: (o) => `Pode ir, ${o.name}. Ninguém chega em ti.`,
      rival: (o) => `Fala, ${o.name}. A corda já tá puxada.`,
      any: [(o) => `O arco era da minha irmã, ${o.name}. Ele não erra.`, (o) => `Eu sou de fora, ${o.name}. Mas esse lugar é meu agora.`],
    },
  },
  // ZURI (A Vigília): a curandeira, curta e prática; fala de ferida, de erva e de ler a luta (PROPOSTA)
  zuri: {
    open: {
      ally: (o) => `${o.name}. Vai na frente. Se cair, eu te levanto.`,
      rival: (o) => `${o.name}. Já li gente como ${o.group}. Defendem mal.`,
      any: [(o) => `Fica parado, ${o.name}. Deixa eu ver onde dói.`, (o) => `Eu curo e eu corto, ${o.name}. Escolhe.`],
    },
    reply: {
      ally: (o) => `Pode ir, ${o.name}. Eu fico com a bolsa de ervas.`,
      rival: (o) => `Fala, ${o.name}. Eu tô contando teus passos.`,
      any: [(o) => `Tu respira alto, ${o.name}. Já sei onde bater.`, (o) => `Depois eu te remendo, ${o.name}. Se der.`],
    },
  },
  // AED · CATHAL · TADG (A Vigília): os três soldados do Exército Real; quem abre é o Aed, o mais novo e inseguro
  // (PROPOSTA)
  aed: {
    open: {
      ally: (o) => `${o.name}! A gente cobre o portão. O Cathal e o Tadg também.`,
      rival: (o) => `${o.name}. Em nome do rei e de Treb Ciach. Os três.`,
      any: [(o) => `Soldados do Exército Real, ${o.name}. Um de cada vez, mas os três.`, (o) => `É Samhain, ${o.name}. Ninguém entra na vila hoje.`],
    },
    reply: {
      ally: (o) => `Boa, ${o.name}! Depois tu me ajuda com um bilhete?`,
      rival: (o) => `Fala o que quiser, ${o.name}. O Tadg nem vai responder.`,
      any: [(o) => `O Cathal disse que tu é grande, ${o.name}. Eu não acho.`, (o) => `Tu não assusta o exército do rei, ${o.name}.`],
    },
  },
  // MARBAN (A Vigília): o druida velho e sem paciência, mestre do Mael — e um dos Tuatha Dé Danann escondido (PROPOSTA; as duas
  // frases entre aspas na abertura são do cânone)
  marban: {
    open: {
      ally: (o) => `${o.name}. Fica perto e não atrapalha.`,
      rival: (o) => `${o.name}. Você é um morto que caminha. Você só não sabe disso ainda.`,
      any: [(o) => `Sonhos são momentos fora da ordem natural, ${o.name}...`, (o) => `Anda logo, ${o.name}. Eu sou velho e não tenho paciência.`],
    },
    reply: {
      ally: (o) => `Hm. Pelo menos tu sabe segurar uma arma, ${o.name}.`,
      rival: (o) => `Fala mais, ${o.name}. Eu já enterrei gente que falava mais.`,
      any: [(o) => `Eu sou mais velho que o teu nome, ${o.name}.`, (o) => `Tu não sabe o que está vendo, ${o.name}. Ninguém sabe.`],
    },
  },
  // FERGUS (A Vigília): o vigia diurno, irmão mais novo do Bran; ansioso, falante, sempre querendo tomar a frente (PROPOSTA)
  fergus: {
    open: {
      ally: (o) => `${o.name}! Fica atrás de mim. Eu sei, eu sou baixo, mas fica.`,
      rival: (o) => `${o.name}. Eu anotei tudo sobre ${o.group}. Tudo!`,
      any: [(o) => `Eu sou o vigia de dia, ${o.name}. Eu vejo tudo.`, (o) => `Tá, ${o.name}. Respira, Fergus. Respira.`],
    },
    reply: {
      ally: (o) => `Vai, ${o.name}! Eu cuido das tuas costas!`,
      rival: (o) => `Fala o que quiser, ${o.name}. Meu irmão é o Bran.`,
      any: [(o) => `Eu tô tremendo, ${o.name}, mas é de frio.`, (o) => `Cuidado, ${o.name}. O escudo é pequeno, mas é teimoso.`],
    },
  },
  // MIA (Enigma do Medo): a filha do Veríssimo, perseverante e de bom humor, sempre com o Lupi medroso (PROPOSTA)
  mia: {
    open: {
      ally: (o) => `${o.name}! Que bom que é tu. O Lupi já parou de tremer.`,
      rival: (o) => `${o.name}. Meu pai me ensinou o que fazer com ${o.group}.`,
      any: [(o) => `Fica calmo, Lupi. É só ${o.name}.`, (o) => `Eu atravessei o Perímetro, ${o.name}. Tu não me assusta.`],
    },
    reply: {
      ally: (o) => `Vai, ${o.name}. Eu e o Lupi fechamos atrás.`,
      rival: (o) => `Fala o que quiser, ${o.name}. A gente não desiste.`,
      any: [(o) => `O Lupi tá latindo pra ti, ${o.name}. Isso é raro.`, (o) => `Já vivi isso antes, ${o.name}. Sei como termina.`],
    },
  },
  // JASER (Enigma do Medo): a voz calma e fria de quem já viu tudo acontecer; não sente medo (PROPOSTA as falas)
  jaser: {
    open: {
      ally: (o) => `${o.name}. Você fica. Eu já vi como termina.`,
      rival: (o) => `${o.name}. Eu me lembro de todas as vezes.`,
      any: [(o) => `${o.name}. Isso já aconteceu.`, (o) => `Não existe medo quando se sabe, ${o.name}.`],
    },
    reply: {
      ally: (o) => `Vá na frente, ${o.name}. Eu sei onde vai estar.`,
      rival: (o) => `Fale, ${o.name}. Eu já ouvi.`,
      any: [(o) => `Qual o maior medo de todos, ${o.name}?`, (o) => `Esse final... mais uma vez, ${o.name}.`],
    },
  },
  // MAEDB (A Vigília): a caçadora e lenhadora; personalidade forte, de poucas palavras, sempre com o Din (PROPOSTA)
  maedb: {
    open: {
      ally: (o) => `${o.name}. Fica do meu lado. O Din já te farejou.`,
      rival: (o) => `${o.name}. O Din não gosta de ${o.group}. Nem eu.`,
      any: [(o) => `Já racho lenha desde cedo, ${o.name}. Tu não é mais duro que um carvalho.`, (o) => `Quieto, Din. Deixa ${o.name} vir.`],
    },
    reply: {
      ally: (o) => `Vai na frente, ${o.name}. O Din fecha por trás.`,
      rival: (o) => `Fala o que quiser, ${o.name}. O machado responde.`,
      any: [(o) => `Tu fala muito, ${o.name}. Eu caço em silêncio.`, (o) => `O Din tá rosnando pra ti, ${o.name}. Ele nunca erra.`],
    },
  },
  // EILEEN (A Vigília): a apicultora teimosa e calorosa; fala das abelhas e de tentar de novo (PROPOSTA)
  eileen: {
    open: {
      ally: (o) => `${o.name}! Fica do meu lado, que as abelhas não te picam.`,
      rival: (o) => `${o.name}. As abelhas não gostam de ${o.group}.`,
      any: [(o) => `Se eu errar, ${o.name}, eu tento de novo. E de novo.`, (o) => `Cuidado com o pote, ${o.name}. Elas acordaram.`],
    },
    reply: {
      ally: (o) => `Vai, ${o.name}! Eu solto o enxame atrás.`,
      rival: (o) => `Fala, ${o.name}. Elas já estão zumbindo.`,
      any: [(o) => `Eu falho bastante, ${o.name}. Mas nunca desisto.`, (o) => `Tu cheira a medo, ${o.name}. Abelha sente.`],
    },
  },
  // RUBENS NALUTI: fala por PALAVRAS-CHAVE, sério e econômico — "Ainda bem que eu voltei, e vou continuar voltando."
  rubens: {
    open: {
      ally: (o) => `${o.name}. Treino. Rápido. Sem machucar.`,
      rival: (o) => `${o.name}. ${o.group}. Martelo. Glock. Fim.`,
      any: [(o) => `Palavras-chave, ${o.name}. Você. Chão. Agora.`, (o) => `Eu já morri uma vez, ${o.name}. Voltei.`],
    },
    reply: {
      ally: (o) => `Certo, ${o.name}. Cuidado. Eu curo depois.`,
      rival: (o) => `Muito texto, ${o.name}. Resumo: não.`,
      any: [(o) => `Anotado. Fio, cobre, solto.`, (o) => `Fala menos, ${o.name}. Eu entendo pouco.`],
    },
  },
  // FERNANDO CARVALHO (e o Luciano no mesmo corpo): o Fernando abre gentil e nervoso; quando é rival, quem responde
  // por ele às vezes é o Luciano (olhos amarelos)
  fernando: {
    open: {
      ally: (o) => `${o.name}! Treino, né? Pega leve comigo, por favor.`,
      rival: (o) => `${o.name}... ${o.one}. Eu tô com medo, mas eu não saio daqui.`,
      any: [(o) => `Oi, ${o.name}. Se eu me assustar muito, o Lu aparece. Só avisando.`, (o) => `${o.name}, eu tenho um motivo pra lutar. Isso já basta.`],
    },
    reply: {
      ally: (o) => `Combinado, ${o.name}. Depois a gente toca alguma coisa.`,
      rival: (o) => `(olhos amarelos) Chega, ${o.name}. Agora é comigo.`,
      any: [(o) => `Tá bom, ${o.name}. Respira, Fernando. Respira.`, (o) => `(olhos amarelos) Fala com o Fê de novo e eu atiro, ${o.name}.`],
    },
  },
  // TRISTAN MONTEIRO: carismático, brincalhão e barulhento, recrutador da Ordem — piromaníaco e protetor
  tristan: {
    open: {
      ally: (o) => `${o.name}! Treino? Fechou. Só não chora quando eu acender o fogo.`,
      rival: (o) => `${o.name}... ${o.one}. Sabe o que eu faço com gente assim? Eu ponho fogo.`,
      any: [(o) => `E aí, ${o.name}! Já pensou em entrar pra Ordem? Depois dessa a gente conversa.`, (o) => `${o.name}, relaxa. Se ficar quente demais, é culpa minha mesmo.`],
    },
    reply: {
      ally: (o) => `Bora, ${o.name}! Depois a gente joga uma sinuca, eu pago.`,
      rival: (o) => `${o.group}? Pode vir, ${o.name}. Eu me jogo na frente de quem for.`,
      any: [(o) => `Hahaha! Gostei de você, ${o.name}. Vai doer igual.`, (o) => `Calma, ${o.name}. O lança-chamas tá cheio, ó.`],
    },
  },
  // IVETE BEICUR: bruta e fria com estranhos, carinhosa com os de perto; gaudéria, dona do Suvaco Seco, a mãe do Arthur
  ivete: {
    open: {
      ally: (o) => `${o.name}, querido. Aquece aí que a tia não pega leve, não.`,
      rival: (o) => `${o.name}... ${o.one}. No meu bar tu nem passava da porta.`,
      any: [(o) => `Senta, ${o.name}. Primeiro a gente briga, depois eu sirvo uma.`, (o) => `Tá olhando o quê, ${o.name}? Nunca viu véia com espingarda?`],
    },
    reply: {
      ally: (o) => `Tá bom, ${o.name}. Mas se machucar, quem cuida sou eu.`,
      rival: (o) => `${o.group}? Já enterrei gangue inteira, ${o.name}. Vem.`,
      any: [(o) => `Hm. Fala menos e vem logo, ${o.name}.`, (o) => `Deixa eu apagar o cigarro, ${o.name}. Pronto.`],
    },
  },
  // BEATRICE PORTINARI: gentil, curiosa e altruísta, mas firme com os Escriptas — "Saber tudo é perder tudo."
  beatrice: {
    open: {
      ally: (o) => `${o.name}! Treino, né? Eu e o Orpheu vamos pegar leve.`,
      rival: (o) => `${o.name}... ${o.one}. Já tiraram muita coisa de mim. Você não vai tirar mais nada.`,
      any: [(o) => `Oi, ${o.name}! Desculpa desde já. O Orpheu fica bravo quando apanha.`, (o) => `${o.name}, o Orpheu já te viu. Ele sempre vê primeiro.`],
    },
    reply: {
      ally: (o) => `Combinado, ${o.name}. Depois você me conta uma história.`,
      rival: (o) => `${o.group}? Então eu não vou errar, ${o.name}.`,
      any: [(o) => `Tá bom, ${o.name}. Vem.`, (o) => `Pode vir, ${o.name}. Eu não tenho mais medo.`],
    },
  },
  balu: {
    open: {
      ally: (o) => `Hahaha! ${o.name}! Vem, que o tio Balu ensina umas coisinhas!`,
      rival: (o) => `Opa, ${o.name}! ${o.one}, é? O tio Balu já desmontou uns três de vocês.`,
      any: [(o) => `${o.name}! Comeu bem hoje? Porque vai precisar de energia!`, (o) => `Ô ${o.name}, não precisa ficar com essa cara. Vai ser divertido!`],
    },
    reply: {
      ally: (o) => `Hahaha! É assim que se fala, ${o.name}!`,
      rival: (o) => `${o.group}? Hahaha! Manda mais, ${o.name}, que o urso tá com fome!`,
      any: [(o) => `Gostei de você, ${o.name}! Pena que vai doer.`, (o) => `Hahaha! Boa, ${o.name}! Agora segura essa!`],
    },
  },
  arnaldo: {
    open: {
      ally: (o) => `${o.name}! Que alegria dividir o palco com você. Não esqueça as falas.`,
      rival: (o) => `${o.name}... ${o.one}. Todo grande drama precisa de um bom antagonista.`,
      any: [(o) => `Senhoras e senhores, ${o.name}! Que entrada. Agora, o segundo ato.`, (o) => `${o.name}, o público está esperando. Vamos dar a eles um espetáculo.`],
    },
    reply: {
      ally: (o) => `Eu sei todas, ${o.name}. As minhas e as suas.`,
      rival: (o) => `${o.group}! Que figurino, ${o.name}. Péssimo roteiro, mas que figurino.`,
      any: [(o) => `Bravo, ${o.name}! Que deixa perfeita.`, (o) => `Improviso, ${o.name}? Eu adoro improviso.`],
    },
  },
  verissimo: {
    open: {
      ally: (o) => `${o.name}. Treino curto. Quero você descansado pra próxima missão.`,
      rival: (o) => `${o.name}. ${o.group} está no meu relatório há meses. Hoje eu fecho esse capítulo.`,
      any: [(o) => `${o.name}. Diga o que veio fazer, sem rodeios.`, (o) => `Mantenha a posição, ${o.name}. Eu dou as ordens aqui.`],
    },
    reply: {
      ally: (o) => `Sim, senhor... digo, combinado, ${o.name}.`,
      rival: (o) => `${o.group}. Anotado, ${o.name}. Nada muda o plano.`,
      any: [(o) => `Entendido, ${o.name}. Prossiga.`, (o) => `Relatório na minha mesa depois, ${o.name}.`],
    },
  },
  jae: {
    open: {
      ally: (o) => `Shh, ${o.name}. Treino de esconde-esconde. Você conta.`,
      rival: (o) => `${o.name}... ${o.one}. Shh. Eu adoro quando vocês gritam.`,
      any: [(o) => `Shh, ${o.name}. Não grita. Ainda não.`, (o) => `Você tá olhando pro lugar errado, ${o.name}.`],
    },
    reply: {
      ally: (o) => `Um... dois... shh, ${o.name}.`,
      rival: (o) => `${o.group}... que gostinho bom, ${o.name}.`,
      any: [(o) => `Que fofo, ${o.name}. Shh.`, (o) => `Grita mais alto, ${o.name}. Eu gosto.`],
    },
  },
  dalmo: {
    open: {
      ally: (o) => `${o.name}, neném! Vem, que a arena é nossa hoje.`,
      rival: (o) => `${o.name}, ${o.one}... eu sou grande, mas não sou dois. Vai ser só eu contra vocês.`,
      any: [(o) => `Pela Manu, ${o.name}. Tudo é pela Manu.`, (o) => `A plateia quer sangue, ${o.name}. Eu dou o que a plateia quer.`],
    },
    reply: {
      ally: (o) => `Aí sim, neném! Segura essa, ${o.name}!`,
      rival: (o) => `${o.group}? Já esmaguei coisa maior na arena, ${o.name}.`,
      any: [(o) => `Pode vir, ${o.name}. Eu aguento.`, (o) => `Grande e de pé, ${o.name}. Sempre.`],
    },
  },
  guizo: {
    open: {
      ally: (o) => `${o.name}! Treino gravado vale pro canal, né? Fala oi pra câmera!`,
      rival: (o) => `Mano, ${o.name}! ${o.one} DE VERDADE! O pessoal do fórum não vai acreditar!`,
      any: [(o) => `${o.name}, segura um segundo, a luz tá ruim... pronto, pode me matar.`, (o) => `Isso é real, ${o.name}. Eu tenho provas. Vou ter, daqui a pouco.`],
    },
    reply: {
      ally: (o) => `Oi, câmera! ...Vai, ${o.name}, faz a pose!`,
      rival: (o) => `${o.group}... tá, eu tô com medo, ${o.name}. Mas não paro de gravar!`,
      any: [(o) => `Mano, ${o.name}, repete isso? Não pegou o áudio.`, (o) => `Calma, calma... enquadra, Guizo... vai, ${o.name}!`],
    },
  },
  o_diabo: {
    open: {
      ally: (o) => `${o.name}... até entre nós, tudo tem um preço.`,
      rival: (o) => `${o.name}. O pessoal de ${o.group} sempre vem pedindo alguma coisa. O que você quer?`,
      any: [(o) => `Eu sei o que você deseja, ${o.name}. Assina aqui.`, (o) => `${o.name}... seu sangue tem um cheiro tão honesto.`],
    },
    reply: {
      ally: (o) => `Um preço que eu cobro com prazer, ${o.name}.`,
      rival: (o) => `${o.group}. Todos assinam no fim, ${o.name}.`,
      any: [(o) => `Que gracinha, ${o.name}. Ninguém lê as letras miúdas.`, (o) => `Interessante oferta, ${o.name}. A minha é melhor.`],
    },
  },
  magistrada: {
    open: {
      ally: (o) => `${o.name}. Eu já sei como este treino termina. Mesmo assim, venha.`,
      rival: (o) => `${o.name}. O pessoal de ${o.group} pesou demais na balança. Eu vim acertá-la.`,
      any: [(o) => `${o.name}. Eu sei tudo o que você vai dizer. Diga mesmo assim.`, (o) => `O Equilíbrio me trouxe até você, ${o.name}. Não é pessoal.`],
    },
    reply: {
      ally: (o) => `Venha, ${o.name}. Eu também já vi o fim.`,
      rival: (o) => `${o.group}... a Seita observa vocês há séculos, ${o.name}.`,
      any: [(o) => `Nostis omnia, ${o.name}. Saber tudo custa tudo. Você ainda não pagou.`, (o) => `Previsto, ${o.name}.`],
    },
  },
  estrangeiro: {
    open: {
      ally: (o) => `${o.name}. O sinal é o mesmo. A frequência, não.`,
      rival: (o) => `${o.name}. ${o.group}. Memórias tão... barulhentas.`,
      any: [(o) => `${o.name}. Amanhã ninguém vai lembrar de você.`, (o) => `O que é pior do que a Dor e a Morte, ${o.name}?`],
    },
    reply: {
      ally: (o) => `Ajustando a frequência, ${o.name}.`,
      rival: (o) => `${o.group}. Já apaguei tantos de vocês, ${o.name}.`,
      any: [(o) => `Interessante, ${o.name}. Repita.`, (o) => `Você ouviu o sinal, ${o.name}. Agora não para mais.`],
    },
  },
  // A DEGOLIFICADA: a boca vedada; o que escapa é o Gabriel, preso no corpo da Agatha, pedindo para parar
  degolificada: {
    open: {
      ally: (o) => `(os fios se abrem devagar em volta de ${o.name}) ...você... também... é daqui...`,
      rival: (o) => `(o cabelo flutua na direção de ${o.name}) ...${o.group}... CORRAM...`,
      any: [(o) => `(a boca vedada se estica num grito mudo) ...${o.name}...`, (o) => `...não... sou... ela... (os fios descem do teto até ${o.name})`],
    },
    reply: {
      ally: (o) => `(os fios recuam) ...${o.name}... sim...`,
      rival: (o) => `(o cabelo se enrola no ar) ...${o.group}... me... tirem... daqui...`,
      any: [(o) => `(os braços pendem; o cabelo responde por ela) ...${o.name}...`, (o) => `...Ga... briel... (o grito fica preso na boca)`],
    },
  },
  // O ESPREITADOR: não fala — observa. Os olhos amarelos, as lágrimas e o olho de dentro da boca
  espreitador: {
    open: {
      ally: (o) => `(as pupilas se multiplicam e acompanham ${o.name}, sem pressa)`,
      rival: (o) => `(sai de uma fresta atrás de ${o.name}; os olhos amarelos piscam todos juntos)`,
      any: [(o) => `(a porta do armário range; mil pupilas encaram ${o.name})`, (o) => `(lágrimas escorrem; o olho da boca se abre para ${o.name})`],
    },
    reply: {
      ally: (o) => `(os olhos se fecham, um por um, para ${o.name})`,
      rival: (o) => `(as pupilas viram para ${o.group} e choram)`,
      any: [(o) => `(os dedos longos batem na madeira; os olhos não saem de ${o.name})`, (o) => `(o olho da boca pisca, devagar)`],
    },
  },
  // CARNIÇAL: quase não fala. A espiral pulsa, ele rosna, e o Comando sai em ordens curtas em maiúsculas
  carnical: {
    open: {
      ally: (o) => `(rosna baixo e fareja ${o.name}) ...JUNTOS...`,
      rival: (o) => `(o Símbolo Espiral acende na testa) ...${o.name}... OLHE...`,
      any: [(o) => `(as garras arranham o chão; o Lodo escorre do crânio) ...${o.name}...`, (o) => `...VENHA... ${o.name}... (a espiral gira)`],
    },
    reply: {
      ally: (o) => `(abaixa a cabeça para ${o.name}) ...sim...`,
      rival: (o) => `(rosna para ${o.group}) ...AJOELHE...`,
      any: [(o) => `(o brilho vermelho dos ombros acende) ...${o.name}...`, (o) => `...PARE... ${o.name}...`],
    },
  },
  // SANTO BERÇO (2026-12-18). Thiago: o jornalista gentil e seguro que vai na frente (Lábia Confiante)
  // Kenan: calmo, faz a conta em voz alta; seco com estranho, brincalhão com amigo
  kenan_thomas: {
    open: {
      ally: (o) => `${o.name}, anda só onde eu andar. O resto do chão é meu.`,
      rival: (o) => `${o.group}. Eu trouxe carga suficiente para vocês, ${o.name}.`,
      any: [(o) => `Kenan Thomas, Equipe Kelvin. Fica uns cinquenta metros para trás, ${o.name}. Não? Tudo bem.`, (o) => `Eu já olhei as saídas desta sala, ${o.name}. Você olhou?`],
    },
    reply: {
      ally: (o) => `Tampa os ouvidos quando eu avisar, ${o.name}. Eu costumo avisar.`,
      rival: (o) => `Fala à vontade, ${o.name}. Enquanto isso eu desenrolo o fio.`,
      any: [(o) => `Certo, ${o.name}. Só não pisa aí. Nem aí.`, (o) => `Você tem pressa, ${o.name}. Eu tenho um botão.`],
    },
  },
  // Mariana: fria e profissional com quem não conhece, corrige a postura de todo mundo; brincalhona com a equipe
  mariana: {
    open: {
      ally: (o) => `${o.name}, atrás de mim. Se eu cair, você corre. Eu não caio.`,
      rival: (o) => `${o.group}. Bom. Eu precisava aquecer, ${o.name}.`,
      any: [(o) => `Larona, Equipe Kelvin. Peso no pé da frente, ${o.name}. Vai precisar.`, (o) => `Você luta com o ombro solto, ${o.name}. Dá para ver daqui.`],
    },
    reply: {
      ally: (o) => `Fica no meu ritmo, ${o.name}. Eu espero uma vez só.`,
      rival: (o) => `Terminou, ${o.name}? Falar também gasta fôlego.`,
      any: [(o) => `Três séries, ${o.name}. Você não chega na segunda.`, (o) => `Certo, ${o.name}. Guarda alta.`],
    },
  },
  // Miguel: simpático com todo mundo, puxa conversa até na hora da briga; com a equipe, brincalhão; na missão, some o sorriso
  miguel: {
    open: {
      ally: (o) => `Deixa que eu falo, ${o.name}. Se der errado, você bate.`,
      rival: (o) => `${o.group}! Que prazer. Mentira, ${o.name}, não é prazer nenhum.`,
      any: [(o) => `Opa. Procurando alguém, ${o.name}? Miguel Cariad, Equipe Kelvin.`, (o) => `Dá para resolver isso num bar, ${o.name}. Eu pago a primeira.`],
    },
    reply: {
      ally: (o) => `Com você do lado eu até paro de sorrir, ${o.name}. Vamos.`,
      rival: (o) => `Eu tentei ser simpático, ${o.name}. Todo mundo viu.`,
      any: [(o) => `Gostei de você, ${o.name}. Vai doer em mim também.`, (o) => `Certo, ${o.name}. Acabou a parte da conversa.`],
    },
  },
  liz: {
    open: {
      ally: (o) => `Mostra as mãos, ${o.name}. Sem tremor. Ótimo, dá para começar.`,
      rival: (o) => `${o.group}. Eu já limpei a sujeira de vocês antes, ${o.name}.`,
      any: [(o) => `Bota gasta de um lado, ${o.name}. Você protege o joelho direito. Obrigada pela pista.`, (o) => `Webber, perícia. Não toca em nada, ${o.name}. Principalmente em mim.`],
    },
    reply: {
      ally: (o) => `Se doer, avisa, ${o.name}. Fingir que não dói atrapalha o meu trabalho.`,
      rival: (o) => `Guarda o discurso, ${o.name}. ${o.group} sempre deixa prova.`,
      any: [(o) => `Terminou, ${o.name}? Eu já terminei de olhar.`, (o) => `Eu fiquei vinte e dois anos parada, ${o.name}. Paciência eu tenho.`],
    },
  },
  thiago: {
    open: {
      ally: (o) => `${o.name}, você tá pronto pra isso. Eu sei reconhecer gente boa. Vamos?`,
      rival: (o) => `${o.group}... eu já tinha uma pasta sobre vocês. Agora tenho você na minha frente, ${o.name}.`,
      any: [(o) => `Thiago Fritz, jornalista. Posso fazer umas perguntas, ${o.name}? Prometo que o escudo é só por precaução.`, (o) => `Eu já andei por uma vila que não devia existir. Você não me assusta, ${o.name}.`],
    },
    reply: {
      ally: (o) => `Fica atrás do escudo se apertar, ${o.name}. É pra isso que ele serve.`,
      rival: (o) => `Eu escuto os dois lados antes de escrever. Mas ${o.group} não ajuda, ${o.name}.`,
      any: [(o) => `Reparei na sua mão tremendo, ${o.name}. A minha também treme. Vamos assim mesmo.`, (o) => `Tudo bem, ${o.name}. Eu vou na frente.`],
    },
  },
  // Minerador: piada primeiro; a fúria só quando falam do santo
  minerador: {
    open: {
      ally: (o) => `Olha quem apareceu na mina! ${o.name}, conhece a da toupeira?`,
      rival: (o) => `Gente de ${o.group} por aqui? Hahaha! Essa já começou engraçada!`,
      any: [(o) => `${o.name}! Sabe por que a toupeira não usa lampião? Porque ela não VÊ graça! Hahaha!`, (o) => `Pode olhar a mina, ${o.name}. Só não chega perto daquela porta.`],
    },
    reply: {
      ally: (o) => `Chega mais, ${o.name}, que o capacete esquenta! Só cuidado com a picareta.`,
      rival: (o) => `${o.group} não tem graça nenhuma. Alguém precisa ensinar, ${o.name}.`,
      any: [(o) => `Sério desse jeito, ${o.name}? Vai rachar feito pedra seca!`, (o) => `Tá bom, ${o.name}, chega de piada. Ninguém fala do meu santo.`],
    },
  },
  // Doutor: acordado à toa, presunçoso, sempre procurando onde dói
  doutor: {
    open: {
      ally: (o) => `${o.name}. Se for dor de cabeça, é o cristal. Se não for, sou eu que vou ter uma.`,
      rival: (o) => `Me acordaram por causa de ${o.group}? Vamos rápido com isso, ${o.name}.`,
      any: [(o) => `Onde foram os ferimentos, ${o.name}? Ah. Ainda não tem. Já resolvo.`, (o) => `(boceja) Próximo. ${o.name}, é isso? Fica parado.`],
    },
    reply: {
      ally: (o) => `Cai no lado certo, ${o.name}, que depois eu conserto.`,
      rival: (o) => `${o.group} não tem consulta marcada. Volta amanhã, ${o.name}.`,
      any: [(o) => `Já curei coisa pior que você antes do café, ${o.name}.`, (o) => `Esse seu problema tem cura, ${o.name}. Não vai gostar.`],
    },
  },
  // Porteiro: fala pouco e baixo, sempre de olho na hora do sino
  porteiro: {
    open: {
      ally: (o) => `${o.name}. Fala baixo. Se o sino tocar, você corre comigo.`,
      rival: (o) => `O portão não abre para ${o.group}. Volta, ${o.name}.`,
      any: [(o) => `Já está escurecendo, ${o.name}. Você devia ter saído enquanto dava.`, (o) => `Não olha para a minha mão, ${o.name}. Olha para a faca.`],
    },
    reply: {
      ally: (o) => `Eu fico por último, ${o.name}. Sempre fico.`,
      rival: (o) => `Já fechei o portão na cara de coisa pior que ${o.group}, ${o.name}.`,
      any: [(o) => `Eu não quero fazer isso, ${o.name}. Mas faço.`, (o) => `Escuta, ${o.name}... o sino. Ele avisa uma vez só.`],
    },
  },
  // Succ: não tem olhos nem fala; o funil abre e puxa o ar
  succ: {
    open: {
      ally: (o) => `(o funil gira para ${o.name}, cheira e se afasta)`,
      rival: (o) => `(o pescoço se ergue devagar e escolhe um só: ${o.name})`,
      any: [(o) => `(desce do teto de cabeça para baixo até a altura do rosto de ${o.name})`, (o) => `(o ar corre para dentro do funil; as patas batem na pedra, cada vez mais perto de ${o.name})`],
    },
    reply: {
      ally: (o) => `(bate as patas da frente no chão, ao lado de ${o.name})`,
      rival: (o) => `(os dentes giram em volta da garganta roxa, virada para ${o.name})`,
      any: [(o) => `(recolhe o pescoço feito cobra, sem tirar o funil de ${o.name})`, (o) => `(puxa o ar com força; o cabelo de ${o.name} se mexe)`],
    },
  },
  // O CARENTE: a forma de criança aparece primeiro; só sabe perguntar pela mãe
  carente: {
    open: {
      ally: (o) => `(o menino segura a ponta da sombra de ${o.name} e não solta)`,
      rival: (o) => `(o menino conta ${o.group} nos dedos; faltam dedos, sobram braços) Mamãe?`,
      any: [(o) => `(três batidas numa porta que não existe; do outro lado, ${o.name}) Mamãe?`, (o) => `(um menino descalço para na frente de ${o.name}; a sombra dele tem oito braços)`],
    },
    reply: {
      ally: (o) => `(inclina a cabeça para ${o.name} e guarda o ferrão)`,
      rival: (o) => `(chora baixinho; atrás do menino, alguma coisa grande se levanta para ${o.group})`,
      any: [(o) => `(estende os braços para ${o.name}; saem mais dois das costas)`, (o) => `Mamãe? (chega mais perto de ${o.name}, um passo por pergunta)`],
    },
  },
  // QUIBUNGO: sem olhos, quase não fala. Fareja, ruge, as mandíbulas estalam e a bocarra das costas abre
  quibungo: {
    open: {
      ally: (o) => `(fareja ${o.name} e abaixa os quatro braços) ...JUNTOS...`,
      rival: (o) => `(a bocarra das costas abre devagar) ...${o.group}... COMIDA...`,
      any: [(o) => `(fareja o ar até achar ${o.name}; as mandíbulas estalam)`, (o) => `...FOME... ${o.name}... (a língua desenrola das costas)`],
    },
    reply: {
      ally: (o) => `(rosna baixo para ${o.name}) ...sim...`,
      rival: (o) => `(ruge para ${o.group}; as quatro mãos arranham o chão)`,
      any: [(o) => `(vira a cabeça sem olhos para ${o.name} e fareja)`, (o) => `...${o.name}... CHEIRO... BOM...`],
    },
  },
  amigo: {
    open: {
      ally: (o) => `...${o.name}... brincar... juntos?...`,
      rival: (o) => `...${o.name}... ${o.group}... quadro novo... na igreja...`,
      any: [(o) => `(o sino toca) ...${o.name}... ninguém lembra... quando parou...`, (o) => `...${o.name}... a tinta... gosta de você...`],
    },
    reply: {
      ally: (o) => `...sim... ${o.name}... brincar...`,
      rival: (o) => `...${o.group}... derretem... igual...`,
      any: [(o) => `(a tinta pinga no chão) ...${o.name}...`, (o) => `...todo mundo... vai morrer... ${o.name}...`],
    },
  },
  // CAÍTO: arrogante e mimado, exige e ameaça (a arma na própria cabeça); "nada termina até que Caíto dite o final"
  caito: {
    open: {
      ally: (o) => `${o.name}, fica do meu lado e faz o que eu mandar. É simples.`,
      rival: (o) => `${o.group}? Nunca ouvi falar. Sai do meu palco, ${o.name}.`,
      any: [(o) => `Tudo começa pelo Sangue, ${o.name}. E eu dito o final.`, (o) => `Ou você faz do meu jeito, ${o.name}, ou eu puxo esse gatilho. Na minha cabeça. Quer ver?`],
    },
    reply: {
      ally: (o) => `Tá. Mas o show é meu, ${o.name}.`,
      rival: (o) => `${o.group} não toca nem no meu ensaio, ${o.name}.`,
      any: [(o) => `Fala baixo comigo, ${o.name}.`, (o) => `(gira o tambor do .38) Quantas balas sobrou, ${o.name}? Adivinha.`],
    },
  },
  // DAMIR (HEXATOMBE): cansado, ferido, confessional; ainda lê as cartas e ainda manda sentar
  damir_hexatombe: {
    open: {
      ally: (o) => `${o.name}... outro estigmado. A gente carrega o peso juntos, então.`,
      rival: (o) => `${o.name}. A carta já me mostrou ${o.group}. Não muda nada.`,
      any: [(o) => `Eu achava que era forte, ${o.name}. Vem descobrir se ainda sou.`, (o) => `(ajeita a boina do irmão) ${o.name}. Senta.`],
    },
    reply: {
      ally: (o) => `Tá bom, ${o.name}. Sem pressa.`,
      rival: (o) => `${o.group}. Já me furaram pior que isso, ${o.name}.`,
      any: [(o) => `A carta saiu, ${o.name}. Não foi boa pra você.`, (o) => `(apoia na bengala) Eu levanto. Sempre levanto, ${o.name}.`],
    },
  },
  // MOSTO: fala o mínimo — uma palavra, às vezes duas (cânone)
  mosto: {
    open: {
      ally: (o) => `${o.name}. Treino.`,
      rival: (o) => `${o.group}. Ingresso, ${o.name}.`,
      any: [(o) => `...${o.name}. Vem.`, (o) => `Sem ingresso, não entra, ${o.name}.`],
    },
    reply: {
      ally: (o) => `Hm. ${o.name}.`,
      rival: (o) => `...Não.`,
      any: [(o) => `Vem.`, (o) => `(passa o polegar no cutelo) ...Tá.`],
    },
  },
  cristino: {
    open: {
      ally: (o) => `${o.name}. Treino. Rápido. E calado.`,
      rival: (o) => `${o.name}. Não ligo pra ${o.group}. Só sai do meu caminho.`,
      any: [(o) => `Não é pessoal, ${o.name}. Eu já disse que não me importo com os joguinhos de vocês.`, (o) => `Eu odeio gente barulhenta, ${o.name}. Fala baixo.`],
    },
    reply: {
      ally: (o) => `Hm. Pode vir, ${o.name}.`,
      rival: (o) => `${o.group}. Já cacei bicho pior no mato, ${o.name}.`,
      any: [(o) => `Fala menos, ${o.name}.`, (o) => `Um... dois... três, ${o.name}.`],
    },
  },
  cristopher: {
    open: {
      ally: (o) => `${o.name}! Treino de cena! Eu faço a queda, você faz o soco!`,
      rival: (o) => `HEY, ${o.name}! ${o.one}? Já fiz filme com vilão bem mais assustador!`,
      any: [(o) => `${o.name}, aqui é cena de ação, e eu faço as minhas sem dublê!`, (o) => `Ninguém encosta na minha equipe, ${o.name}! Ninguém!`],
    },
    reply: {
      ally: (o) => `Isso, ${o.name}! Sentiu a energia? AÇÃO!`,
      rival: (o) => `${o.group}? Retroceder nunca, render-se jamais, ${o.name}!`,
      any: [(o) => `Boa, ${o.name}! Mas o tio já caiu de prédio por menos!`, (o) => `Corta! Não, espera, ${o.name}, continua gravando!`],
    },
  },
  raziel: {
    open: {
      ally: (o) => `${o.name}. Um treino entre os nossos. Tente não me morder primeiro.`,
      rival: (o) => `${o.name}. ${o.group}... um prato que eu ainda não provei.`,
      any: [(o) => `${o.name}. Desculpe a entrada sem convite. O banquete é por minha conta.`, (o) => `Que cheiro esplêndido, ${o.name}. Sente-se. A ceia já vai começar.`],
    },
    reply: {
      ally: (o) => `Nunca primeiro, ${o.name}. Sou educado.`,
      rival: (o) => `${o.group}. Que gentileza virem até a minha mesa, ${o.name}.`,
      any: [(o) => `Que gentileza, ${o.name}. Eu já sinto o gosto daqui.`, (o) => `Sem pressa, ${o.name}. Uma boa refeição se aprecia.`],
    },
  },
  celestine: {
    open: {
      ally: (o) => `${o.name}! Treino? Ótimo. Não chora quando eu te trair, tá?`,
      rival: (o) => `Ih, ${o.name}, ${o.one}? Que fofo. Já tô entediada.`,
      any: [(o) => `Aproveita e reza pra deixar de ser chato, ${o.name}... Chato!`, (o) => `Nada pessoal, ${o.name}. Mentira. Um pouquinho pessoal.`],
    },
    reply: {
      ally: (o) => `Hahaha! Tá bom, ${o.name}. Nada pessoal mesmo.`,
      rival: (o) => `${o.group}? Já quebrei a cara de uns três, ${o.name}. Fica tranquilo.`,
      any: [(o) => `Que medo, ${o.name}. Vem logo, que a minha endorfina já subiu.`, (o) => `Fala mais, ${o.name}. Adoro quando ficam bravos.`],
    },
  },
  gaius: {
    open: {
      ally: (o) => `${o.name}, de novo? Minhas costas pedem trégua, mas a maça não.`,
      rival: (o) => `Ah, ${o.name}... ${o.one}. Na minha época, o pessoal de ${o.group} pelo menos dizia bom dia.`,
      any: [(o) => `Ah, a juventude, ${o.name}... Senta aí, que o velho vai te mostrar.`, (o) => `${o.name}, eu tô velho demais pra isso. Então vamos rápido.`],
    },
    reply: {
      ally: (o) => `Tá bom, ${o.name}. Mas depois você me carrega pra casa.`,
      rival: (o) => `${o.group}? Já vi Roma pegar fogo, ${o.name}. Vocês não me assustam.`,
      any: [(o) => `Já vi coisa pior, ${o.name}. Já fui coisa pior.`, (o) => `Calma, ${o.name}. O velho ainda dá conta.`],
    },
  },
  // ORDO CALAMITAS (v5.32.0) — cada um no tom do cânone (lore/ORDO-CALAMITAS.md); falas PROPOSTA, as citações marcadas
  veritus: {
    open: {
      ally: (o) => `${o.name}. A gente não tava nessa Ordem pra lutar uns contra os outros.`,
      rival: (o) => `${o.group}... ${o.one}. A Ordo Calamitas guarda Relíquias piores que você, ${o.name}.`,
      any: [(o) => `Em nome da Ordo, ${o.name}. Ponha a arma no chão.`, (o) => `${o.name}, eu já enfrentei a grande sombra. Você é só mais uma.`],
    },
    reply: {
      ally: (o) => `Então trabalhe junto, ${o.name}. Era pra isso.`,
      rival: (o) => `${o.group}? Roma já queimou, ${o.name}. Eu continuo de pé.`,
      any: [(o) => `Obediência, ${o.name}. Ou a espada.`, (o) => `Eu protejo o imperador. E você está no caminho, ${o.name}.`],
    },
  },
  // CALISTO BESATT (SDOL): calmo, viciado em café, criptólogo e filólogo, anota tudo no papel (PROPOSTA as falas)
  calisto: {
    open: {
      ally: (o) => `${o.name}. Treino? Deixa eu só terminar esse café.`,
      rival: (o) => `${o.group}... anotado. Já tenho três páginas sobre você, ${o.name}.`,
      any: [(o) => `Eu realmente não devia ter tomado tanto café.`, (o) => `Todo golpe é um sinal, ${o.name}. E eu traduzo sinais.`],
    },
    reply: {
      ally: (o) => `Calma, ${o.name}. Eu anoto, você bate.`,
      rival: (o) => `${o.group}? Interessante. Me empresta uma caneta, ${o.name}?`,
      any: [(o) => `Essa frase tem dois sentidos, ${o.name}. Eu entendi os dois.`, (o) => `Já decifrei piores, ${o.name}.`],
    },
  },
  // CALISTO, O OBCECADO (Enigma do Medo): cansado, frio, convencido da profecia do Jaser (PROPOSTA as falas)
  calisto_enigma: {
    open: {
      ally: (o) => `${o.name}. Fica do meu lado. O final já está escrito.`,
      rival: (o) => `${o.group}. ${o.one}. Qual é o seu maior medo, ${o.name}?`,
      any: [(o) => `Eu vi como isso termina, ${o.name}. Eu só vim mudar uma linha.`, (o) => `O Medo está vindo, ${o.name}. Eu vou abrir a porta.`],
    },
    reply: {
      ally: (o) => `Sem perguntas, ${o.name}. Ainda não.`,
      rival: (o) => `${o.group}... vocês nunca entendem a tempo, ${o.name}.`,
      any: [(o) => `Eu vou te esperar no Outro Final, ${o.name}.`, (o) => `Esconde os olhos, ${o.name}. Ou vê tudo, como eu.`],
    },
  },
  veritus_rancor: {
    open: {
      ally: (o) => `${o.name}... eu sobrevivi ao ritual. Fica atrás de mim.`,
      rival: (o) => `${o.group}. ${o.one}. Eu vi o Hexatombe inteiro, ${o.name}. Você não me assusta.`,
      any: [(o) => `Rancor, frustração, ansiedade, ira. Escolhe uma, ${o.name}.`, (o) => `Eu fui o sacrifício, ${o.name}. E fui o único que saiu.`],
    },
    reply: {
      ally: (o) => `Tá, ${o.name}. Mas não olha pras minhas costas.`,
      rival: (o) => `${o.group}... O Trono já foi meu, ${o.name}.`,
      any: [(o) => `Sangra mais um pouco, ${o.name}. Eu sangrei por dias.`, (o) => `O Estigma arde. Você vai arder junto, ${o.name}.`],
    },
  },
  nero: {
    open: {
      ally: (o) => `${o.name}. Regras: sem vinho, formalidade, e você luta pelo seu imperador.`,
      rival: (o) => `${o.group}? ${o.one}. Ajoelhe-se, ${o.name}. Diante de você está o imperador de Roma.`,
      any: [(o) => `Eu consigo tirar informações de quem eu quiser, ${o.name}. Eu sou o imperador de Roma!`, (o) => `${o.name}, chame-me de Majestade. Antes e depois de cair.`],
    },
    reply: {
      ally: (o) => `Muito bem, ${o.name}. Roma agradece. Eu agradeço menos.`,
      rival: (o) => `${o.group}... Roma já me culpou por um incêndio, ${o.name}. Eu aguento você.`,
      any: [(o) => `Eu não estou mentindo, ${o.name}. ...Pare de olhar para as minhas mãos.`, (o) => `Insolência, ${o.name}. Eu mando decapitar por menos.`],
    },
  },
  faustus: {
    open: {
      ally: (o) => `${o.name}. Lado a lado, como na legião.`,
      rival: (o) => `${o.group}... ${o.one}. Eu já fui general, ${o.name}. Já vi exércitos inteiros caírem.`,
      any: [(o) => `Pelos deuses de Roma, eu te vejo no inferno, ${o.name}!`, (o) => `${o.name}, eu faço o que for preciso pra sair vivo. Nada pessoal.`],
    },
    reply: {
      ally: (o) => `Por Júpiter, ${o.name}. E pelos que ficaram pra trás.`,
      rival: (o) => `${o.group}? O General não recua, ${o.name}.`,
      any: [(o) => `Vou rezar por você depois, ${o.name}.`, (o) => `Se for pra trair, ${o.name}, eu traio primeiro.`],
    },
  },
  marius: {
    open: {
      ally: (o) => `${o.name}. Junto.`,
      rival: (o) => `${o.group}. ...Não.`,
      any: [(o) => `...Vem.`, (o) => `${o.name}. Cuidado.`],
    },
    reply: {
      ally: (o) => `...Obrigado, ${o.name}.`,
      rival: (o) => `...Tá.`,
      any: [(o) => `Hm.`, (o) => `...Pronto.`],
    },
  },
  remus: {
    open: {
      ally: (o) => `${o.name}! Que bom te ver. Fica do meu lado, que eu fico bonito do seu.`,
      rival: (o) => `${o.group}... ${o.one}. Charmoso. Quase tanto quanto eu, ${o.name}.`,
      any: [(o) => `Por quê? Gostou do que viu, ${o.name}?`, (o) => `Calma, ${o.name}. Eu só quero conversar. ...Por enquanto.`],
    },
    reply: {
      ally: (o) => `Claro, ${o.name}. Confia em mim. Sempre.`,
      rival: (o) => `${o.group}? Eu compro vocês todos, ${o.name}.`,
      any: [(o) => `Sorri, ${o.name}. Fica mais bonito quando apanha.`, (o) => `Ah, ${o.name}, que voz linda. Pena.`],
    },
  },
  cascadia: {
    open: {
      ally: (o) => `${o.name}. Só não me atrapalha.`,
      rival: (o) => `${o.group}, ${o.one}... Eu tenho um filho me esperando, ${o.name}.`,
      any: [(o) => `Não lembro de ter perguntado, ${o.name}.`, (o) => `Eu tô cansada, ${o.name}. Então vai ser rápido.`],
    },
    reply: {
      ally: (o) => `Tá bom, ${o.name}. Eu cubro o seu lado.`,
      rival: (o) => `${o.group}? Já enterrei gente melhor, ${o.name}.`,
      any: [(o) => `Fala menos, ${o.name}.`, (o) => `Duas lâminas, ${o.name}. Escolhe qual você quer primeiro.`],
    },
  },
  cornelius: {
    open: {
      ally: (o) => `${o.name}! Atrás do meu escudo! Agora!`,
      rival: (o) => `${o.group}?! ${o.one}?! Eu vou furar você, ${o.name}!`,
      any: [(o) => `Você não me responde, ${o.name}! Você sabe que eu tenho pavio curto.`, (o) => `${o.name}! Fala comigo olhando nos olhos!`],
    },
    reply: {
      ally: (o) => `HAHA! Isso, ${o.name}! Ninguém passa pela gente!`,
      rival: (o) => `${o.group}! Já tô bravo, ${o.name}, e nem começou!`,
      any: [(o) => `O quê?! Repete, ${o.name}! Repete!`, (o) => `De ferro, ${o.name}. Bate à vontade.`],
    },
  },
  karise: {
    open: {
      ally: (o) => `${o.name}. Eu já sei tudo de você. Relaxa, eu não conto.`,
      rival: (o) => `${o.group}, ${o.one}... Anotado, ${o.name}. Tudo anotado.`,
      any: [(o) => `Não é nada pessoal, ${o.name}!`, (o) => `Eu já sei o que você vai fazer, ${o.name}.`],
    },
    reply: {
      ally: (o) => `Tá, ${o.name}. Eu fico na sombra.`,
      rival: (o) => `${o.group}? Já li a ficha de vocês, ${o.name}.`,
      any: [(o) => `Nada pessoal, ${o.name}. Nunca é.`, (o) => `Você nem vai me ver, ${o.name}.`],
    },
  },
  marcellus: {
    open: {
      ally: (o) => `${o.name}! Que bom, um amigo! Vamos, vamos, eu tenho que achar o meu irmão!`,
      rival: (o) => `${o.group}? ${o.one}? Em guarda, ${o.name}! Duelo justo!`,
      any: [(o) => `Eu não posso deixar de existir, ${o.name}! Eu tenho que encontrar o meu irmão!`, (o) => `Em guarda, ${o.name}! Ponta, guarda, ponta!`],
    },
    reply: {
      ally: (o) => `Isso, ${o.name}! Juntos a gente acha o Gallerius!`,
      rival: (o) => `${o.group}... tá, tá, eu aceito o duelo, ${o.name}!`,
      any: [(o) => `Você viu um homem parecido comigo por aí, ${o.name}? Não? Tá. Em guarda.`, (o) => `Duelo, ${o.name}! Um contra um!`],
    },
  },
  // AMALIA (Ordo Calamitas): quieta, fala só o necessário; a flecha fala por ela
  amalia: {
    open: {
      ally: (o) => `${o.name}. Fica fora da linha da flecha.`,
      rival: (o) => `${o.name}. ${o.one}. Já mirei em coisa pior.`,
      any: [(o) => `${o.name}. Uma flecha. Talvez duas.`, (o) => `Cabeça no lugar, ${o.name}. Eu não erro.`],
    },
    reply: {
      ally: (o) => `Tá. Mas de longe, ${o.name}.`,
      rival: (o) => `${o.group}. Anotado. Agora some da minha mira.`,
      any: [(o) => `Hm. Fala menos, ${o.name}.`, (o) => `Já te achei, ${o.name}.`],
    },
  },
  // O ANFITRIÃO — a mesma consciência no Arnaldo e no Gaius (Amphitruo): o apresentador do caos, os JOGOS com regras que
  // ele inventa na hora, a plateia, os enigmas, as vozes que trocam de tom no meio da frase
  // Irônico, debochado, o caos puro (wiki: "agitado, prepotente e confiante, rindo dos outros, sarcástico, rude,
  // interrompe as pessoas"; só quer se divertir com a agonia alheia). Interrompe a própria frase, muda as regras no meio,
  // fala com a plateia, troca de voz. O bordão de abertura dos jogos é dele.
  anfitriao: {
    open: {
      ally: (o) => `${o.name}! Meu jogador favorito! Ou era o outro? Ah, tanto faz, vocês todos têm a mesma cara de quem vai chorar.`,
      rival: (o) => `Vamos começar os jogos? HAHA! Plateia, olhem só: ${o.one}! Façam suas apostas — não nele, claro.`,
      any: [
        (o) => `${o.name}, regras do jogo: um, você não pode me tocar. Dois, eu posso. Três... ah, eu invento quando chegar lá.`,
        (o) => `Ei, ${o.name}, uma charada: o que é que sobe, desce e grita? ...Você. Daqui a pouco. HAHAHA!`,
        (o) => `Silêncio, silêncio! ${o.name} vai falar uma coisa muito importan— não, mudei de ideia, ninguém liga.`,
      ],
    },
    reply: {
      ally: (o) => `Ah, ${o.name}, que amizade linda. Vai ficar ótima no programa de hoje: "Amigos que se Machucam".`,
      rival: (o) => `${o.group}! Eu AMO o pessoal de ${o.group}! Sempre acham que entenderam as regras, ${o.name}. Ninguém entende as regras. Nem eu!`,
      any: [
        (o) => `Que discurso, ${o.name}! A plateia chorou. De rir. Mas chorou.`,
        (o) => `Hm, hm, hm. Interessante, ${o.name}. Agora repete com MENOS dignidade.`,
        (o) => `Tique. Taque. Ouviu, ${o.name}? É o relógio. Ele também tá rindo de você.`,
      ],
    },
  },
};

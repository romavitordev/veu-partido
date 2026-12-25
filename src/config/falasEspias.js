// AS FALAS DAS TRÊS ESPIÃS (Clarissa, Alexia, Samantha) e da CLARISSA DE CALAMIDADE. Fatos (wiki): a equipe nasceu no colégio, sob o
// Veríssimo; o Tristan salvou a Clarissa na primeira missão (é daí o casaco) e chamou a Sam; a Clarissa deu à Erin o aparelho que chama as
// três; no Orfanato o Gal entrou na cabeça da Clarissa: ela atirou na Alexia, e a espada dele pegou a Sam. Em Calamidade ela só quer o Gal:
// brigou com a Carina e com o Rubens, foi presa na parede pelo Diabo e traiu a Ordem num acordo com o Kian. O texto é PROPOSTA.
export const ESPIAS_NAMES = { clarissa: 'Clarissa', alexia: 'Alexia', samantha: 'Samantha', clarissa_calamidade: 'Clarissa' };
export const ESPIAS_BASE = { clarissa_calamidade: 'clarissa' };

export const ESPIAS_VOICES = {
  clarissa: {
    open: {
      ally: (o) => `${o.name}! Eu entro pelo teto e você faz cara de surpresa, tá?`,
      rival: (o) => `Oi, ${o.name}! Sou da Ordem. A gente veio pegar emprestado tudo o que ${o.group} esconde.`,
      any: [(o) => `Toc, toc, ${o.name}! Ninguém trancou o teto.`, (o) => `${o.name}, olha pra cá. Agora olha pra cima. Oi!`],
    },
    reply: {
      ally: (o) => `Combinado, ${o.name}! No três. Ou no dois, se eu me animar.`,
      rival: (o) => `Nossa, ${o.name}, que recepção! Nem um cafezinho?`,
      any: [(o) => `Fala mais alto, ${o.name}! O silenciador é só nas pistolas.`, (o) => `Gostei de você, ${o.name}. Vai doer mesmo assim.`],
    },
  },
  alexia: {
    open: {
      ally: (o) => `Fica na marca, ${o.name}. Eu medi.`,
      rival: (o) => `Eu li a planta de onde ${o.group} se esconde, ${o.name}. Faltou capricho.`,
      any: [(o) => `Duas entradas, uma janela e você, ${o.name}. Já decorei.`, (o) => `Pode conferir a gola, ${o.name}. A escuta não está aí. Está no outro lugar.`],
    },
    reply: {
      ally: (o) => `Isso eu já tinha desenhado, ${o.name}.`,
      rival: (o) => `Anotei a ameaça, ${o.name}. Canto direito, letra pequena.`,
      any: [(o) => `Repete, ${o.name}. A gravação cortou no fim.`, (o) => `Que confiança, ${o.name}. Olha onde você está pisando.`],
    },
  },
  samantha: {
    open: {
      ally: (o) => `Você segue a ordem, ${o.name}, e ninguém se machuca. Posição.`,
      rival: (o) => `${o.name}. O arquivo sobre ${o.group} tem quarenta páginas. Li duas vezes.`,
      any: [(o) => `Passo um: você olha para a luz, ${o.name}.`, (o) => `Três passos, ${o.name}. Você está no primeiro.`],
    },
    reply: {
      ally: (o) => `Certo, ${o.name}. Sem improviso.`,
      rival: (o) => `Fala à vontade, ${o.name}. Eu reservei tempo para isso.`,
      any: [(o) => `Previsto, ${o.name}. Continua.`, (o) => `Terminou, ${o.name}? O relógio já estava correndo.`],
    },
  },
  clarissa_calamidade: {
    open: {
      ally: (o) => `Se for até o fim, vem, ${o.name}. Se não for, fica.`,
      rival: (o) => `Onde está o Gal, ${o.name}? Pergunto uma vez.`,
      any: [(o) => `Você está entre mim e a porta, ${o.name}.`, (o) => `Não é você que eu procuro, ${o.name}. Ainda dá tempo de sair.`],
    },
    reply: {
      ally: (o) => `Guarda o discurso, ${o.name}. Eu já enterrei gente demais.`,
      rival: (o) => `Acabou, ${o.name}? Eu tenho dois pentes cheios.`,
      any: [(o) => `Tanto faz, ${o.name}.`, (o) => `Fala isso para as Uzis, ${o.name}.`],
    },
  },
};

const cena = (a, linha, b, resposta) => ({ starter: a, line: linha, response: b, responseLine: resposta });
const C = 'clarissa', A = 'alexia', S = 'samantha', K = 'clarissa_calamidade';
export const ESPIAS_EXCHANGES = { // chave = os dois ids em ordem alfabética
  'alexia+clarissa': [
    cena(C, 'Topa um treino? Quem cair paga o almoço!', A, 'Você já me deve quatro almoços. Eu anoto.'),
    cena(A, 'Eu estudei a sala. Você vai vir pelo teto.', C, 'Eu SEMPRE venho pelo teto! Nem precisava estudar!'),
  ],
  'alexia+samantha': [
    cena(S, 'Passo um: você tenta o choque.', A, 'Passo dois: eu finjo que não ouvi.'),
    cena(A, 'Sua faca está dois centímetros fora do lugar, Sam.', S, 'Está onde eu preciso dela.'),
  ],
  'clarissa+samantha': [
    cena(C, 'Sam! Sorri pelo menos uma vez antes da briga!', S, 'Estou sorrindo. Por dentro. Posição.'),
    cena(S, 'Sem piscadinha hoje, Clarissa.', C, '(pisca) Que piscadinha?'),
  ],
  'clarissa+clarissa_calamidade': [
    cena(C, 'Adorei o cabelo! Esse casaco não é do Tristan?', K, 'Era.'),
    cena(K, 'Se um dia as suas mãos se mexerem sozinhas, larga as pistolas.', C, 'Nossa. Quem foi que te deixou assim?'),
  ],
  'alexia+clarissa_calamidade': [
    cena(A, 'Você ainda usa as minhas bandanas?', K, 'Todo dia. Não pede de volta.'),
    cena(K, 'Não me olha, Alexia. Eu não consigo com você olhando.', A, 'Não foi você, sua boba. Eu sei ler uma planta.'),
  ],
  'clarissa_calamidade+samantha': [
    cena(S, 'Essa faca tem o meu nome no cabo.', K, 'Por isso ela não erra.'),
    cena(K, 'Qual era o plano, Sam? Eu ainda procuro.', S, 'Você sair viva. Sempre foi esse.'),
  ],
  'clarissa+gal_sal': [
    cena('gal_sal', 'Abaixe as pistolas. Ou eu escolho para onde elas apontam.', C, 'Entra na minha cabeça e você só vai achar música ruim!'),
    cena(C, 'Três contra um, grandão! Vermelho, amarelo e verde!', 'gal_sal', 'Três sombras. Uma espada basta.'),
  ],
  'alexia+gal_sal': [
    cena(A, 'Duas portas, seis janelas. Eu estudei este lugar inteiro.', 'gal_sal', 'Estudou as portas. Não estudou a mim.'),
    cena('gal_sal', 'Qual das suas amigas você acha que vai atirar?', A, 'Nenhuma. Sai da cabeça dos outros e luta.'),
  ],
  'gal_sal+samantha': [
    cena('gal_sal', 'Seu plano tem um furo. Ele confia nas mãos das suas amigas.', S, 'É a única parte que eu não reviso.'),
    cena(S, 'Sua espada é pesada. Ela demora meio segundo.', 'gal_sal', 'Meio segundo é muito para quem sangra.'),
  ],
  'clarissa_calamidade+gal_sal': [
    cena(K, 'Olha bem para mim. Você tirou tudo. Hoje eu vim cobrar.', 'gal_sal', 'Elas não estão comigo. Estão nas suas mãos.'),
    cena('gal_sal', 'A menina das pistolas. Você gritou por muito tempo.', K, 'Hoje é a sua vez.'),
  ],
  'clarissa+kian': [
    cena('kian', 'Três amigas. Que começo bonito para um capítulo triste.', C, 'Cruzes! Você fala assim até para pedir pão?'),
    cena(C, 'Você que é o tal Kian? Achei que era mais alto.', 'kian', 'Todos acham. Até eu chegar perto.'),
  ],
  'alexia+kian': [
    cena(A, 'Grampeei a sua sala. Só tem barulho de página.', 'kian', 'Então você já ouviu o seu nome.'),
    cena('kian', 'Toda planta tem um quarto que ninguém desenhou.', A, 'Eu desenhei. É onde eu vou te trancar.'),
  ],
  'kian+samantha': [
    cena('kian', 'Planejar é escrever com medo.', S, 'E discursar é ficar parado na minha mira. Obrigada.'),
    cena(S, 'Três passos e você se cala.', 'kian', 'Conte. Eu espero no segundo.'),
  ],
  'clarissa_calamidade+kian': [
    cena('kian', 'Eu cumpri a minha parte. Ele sangrou.', K, 'Eu pedi morto.'),
    cena(K, 'O acordo acabou, Kian. Agora só falta você.', 'kian', 'Você entregou todos eles por um nome. Eu guardei a página.'),
  ],
  'clarissa+tristan': [
    cena('tristan', 'Olha as costas. Da outra vez eu tive que me jogar na frente.', C, 'E saiu de lá com um casaco lindo! Me agradece!'),
    cena(C, 'Você falava cada coisa horrível pra mim no colégio!', 'tristan', 'Falava. E você continuou aparecendo.'),
  ],
  'alexia+tristan': [
    cena('tristan', 'Decorou a base inteira de novo, Alexia?', A, 'Até o lugar onde você esconde a gasolina.'),
    cena(A, 'Este piso é de madeira, Tristan. Sem fogo.', 'tristan', 'Então é melhor você correr.'),
  ],
  'samantha+tristan': [
    cena('tristan', 'Fui eu que te trouxe pra Ordem. Me mostra se valeu.', S, 'Passo um: eu agradeço. Passo dois: desvia.'),
    cena(S, 'Você nunca segue o plano.', 'tristan', 'Eu sigo. Só que pegando fogo.'),
  ],
  'clarissa_calamidade+tristan': [
    cena('tristan', 'Esse casaco é meu.', K, 'Vem buscar. Por favor.'),
    cena(K, 'Você se jogou na minha frente. Ninguém pediu.', 'tristan', 'E eu faria de novo. Arruma essa gola.'),
  ],
  'clarissa+verissimo': [
    cena('verissimo', 'Você entrou pelo teto da minha sala. De novo.', C, 'A porta tava fechada, chefe!'),
    cena(C, 'Hoje o senhor vai ter que tirar o chapéu pra mim!', 'verissimo', 'Menos conversa. Em guarda.'),
  ],
  'alexia+verissimo': [
    cena('verissimo', 'Três rotas. Qual delas é a sua?', A, 'A quarta. O senhor me ensinou.'),
    cena(A, 'Sua sala tem uma passagem atrás da estante.', 'verissimo', 'Tinha. Agora eu vou ter que mudar de sala.'),
  ],
  'samantha+verissimo': [
    cena(S, 'Relatório pronto, senhor. Inclui o senhor no chão.', 'verissimo', 'Otimista. Revise a página dois.'),
    cena('verissimo', 'Um plano dura até o primeiro tiro, Samantha.', S, 'Por isso o meu usa silenciador.'),
  ],
  'clarissa_calamidade+verissimo': [
    cena('verissimo', 'Quem está segurando essas armas é a mágoa, não você.', K, 'Então ela atira melhor do que eu.'),
    cena(K, 'O senhor levou a gente até lá. As três.', 'verissimo', 'Eu sei. Toda noite eu sei.'),
  ],
  'clarissa+erin': [
    cena('erin', 'Eu guardei o aparelhinho! Olha! Tá inteiro!', C, 'Aperta só se for sério, hein! ...Ou se for festa!'),
    cena(C, 'Erin! Se explodir sem mim eu fico com ciúme!', 'erin', 'Então vem junto! Dá tempo de contar até dois!'),
  ],
  'alexia+erin': [
    cena('erin', 'Qual parede eu posso explodir?', A, 'A do sul. SÓ a do sul. Erin? Erin!'),
    cena(A, 'Eu marquei onde você vai pisar.', 'erin', 'Nem EU sei onde eu vou pisar!'),
  ],
  'erin+samantha': [
    cena(S, 'O plano não tinha explosão.', 'erin', 'Agora tem! De nada!'),
    cena('erin', 'Você é muito séria. Quer segurar uma bomba?', S, 'Passo um: larga a bomba.'),
  ],
  'clarissa_calamidade+erin': [
    cena('erin', 'Fui eu que apertei o botão. Se eu não tivesse chamado vocês...', K, 'Para. Fui eu que te dei ele.'),
    cena(K, 'Se não veio para ir até o fim, sai da frente.', 'erin', 'Eu SEMPRE vou até o fim! Olha a minha cara!'),
  ],
  'clarissa+rubens': [
    cena('rubens', 'Nome, função e por que você está no meu teto.', C, 'Clarissa, espiã, e a vista daqui é ótima!'),
    cena(C, 'Achou alguma pista, detetive? Eu deixei três.', 'rubens', 'Achei quatro. Uma você não viu.'),
  ],
  'clarissa_calamidade+rubens': [
    cena('rubens', 'Está tudo bem, Clarissa?', K, 'Não. Faz tempo. Próxima pergunta.'),
    cena(K, 'O que eu disse do Johnny... esquece.', 'rubens', 'Não esqueço. Mas entendo. Vamos trabalhar.'),
  ],
  'carina+clarissa': [
    cena(C, 'Sua sombra acabou de me dar tchau?', 'carina', 'Ela gosta de gente barulhenta.'),
    cena('carina', 'Eu já vi onde você vai cair.', C, 'Então deixa uma almofada lá!'),
  ],
  'carina+clarissa_calamidade': [
    cena('carina', 'Repete o que você disse da minha família.', K, 'Que não foi suficiente. Eu também não fui.'),
    cena(K, 'Naquele cofre eu falei demais.', 'carina', 'Falou. A minha sombra ouviu tudo.'),
  ],
  'clarissa+dante': [
    cena(C, 'Que cara é essa? Quem morreu?', 'dante', 'Ainda ninguém. Eu só ouço antes.'),
    cena('dante', 'Há uma sombra perto das suas mãos.', C, 'É a luva! Ela é vazada, ó.'),
  ],
  'clarissa_calamidade+dante': [
    cena('dante', 'Aceita um sorvete?', K, '...De quê?'),
    cena(K, 'Se for rezar, reza rápido.', 'dante', 'Já terminei. Era por você.'),
  ],
  'balu+clarissa': [
    cena('balu', 'Menina caindo do teto? É goteira, é?', C, 'É chuva de problema, grandão!'),
    cena(C, 'Aposto que eu subo nos seus ombros em dois segundos!', 'balu', 'Sobe! Só não derruba o meu refri.'),
  ],
  'balu+clarissa_calamidade': [
    cena(K, 'Você ainda tem aquela força aí dentro. Usa.', 'balu', 'Tenho, sim. Mas contigo eu queria era uma prosa.'),
    cena('balu', 'Come alguma coisa, menina. Tu tá só o casaco.', K, 'Depois. Quando ele cair.'),
  ],
  'clarissa+o_diabo': [
    cena(C, 'Esse chifre é de verdade ou é fantasia?', 'o_diabo', 'Encoste e descubra, meu bem.'),
    cena('o_diabo', 'Três amigas. Qual você me daria primeiro?', C, 'Nenhuma! Que pergunta feia!'),
  ],
  'clarissa_calamidade+o_diabo': [
    cena('o_diabo', 'A moça da parede! Já desgrudou?', K, 'Desta vez eu trouxe duas granadas.'),
    cena(K, 'Você não me interessa. Cadê o Gal?', 'o_diabo', 'Por essa resposta eu cobro pouco.'),
  ],
  'aaron+clarissa': [
    cena(C, 'Aaron! Fala oi! Só um oi!', 'aaron', '(acena com dois dedos, sem descer do telhado)'),
    cena('aaron', '(mostra o lugar vazio ao lado dele no telhado)', C, 'Vista boa! Cabe mais duas?'),
  ],
  'aaron+samantha': [
    cena(S, 'Você chega, atira e sai. É o plano perfeito.', 'aaron', '(ergue o polegar)'),
    cena('aaron', '(desenha três passos na poeira do chão)', S, 'Quatro. Faltou a saída.'),
  ],
  'aaron+alexia': [
    cena(A, 'O melhor telhado é o do norte. Eu medi.', 'aaron', '(aponta para as próprias botas: já está nele)'),
    cena('aaron', '(devolve a escuta que ela pôs no capuz dele)', A, 'Dois meses de gravação. Nem um espirro.'),
  ],
  'aaron+clarissa_calamidade': [
    cena('aaron', '(estende a mão aberta e espera pelas armas)', K, 'Não. Você também estava lá.'),
    cena(K, 'Você viu tudo de cima. Diz alguma coisa.', 'aaron', '(abaixa a cabeça. As lentes se apagam)'),
  ],
  'clarissa+fernando': [
    cena('fernando', 'Clarissa! Da última vez o Tristan tava de cama, lembra?', C, 'E reclamando da comida! Claro que eu lembro!'),
    cena(C, 'O Luciano também briga ou só fica olhando?', 'fernando', '(olhos amarelos) Primeiro eu olho.'),
  ],
  'clarissa+cristopher': [
    cena('cristopher', 'Essa descida do teto é sem cabo? Sem dublê?', C, 'Com cabo! Sou doida, mas nem tanto!'),
    cena(C, 'Me dá um autógrafo? Depois! Primeiro eu te derrubo!', 'cristopher', 'Ensaio geral, então! Luz! Câmera!'),
  ],
  'jae+samantha': [
    cena('jae', 'Shhh.', S, 'Eu não disse nada. Era esse o plano.'),
    cena(S, 'Eu apago a luz e ninguém me acha.', 'jae', 'Eu acho.'),
  ],
  'alexia+kaiser': [
    cena('kaiser', 'Cê grampeou o MEU celular, mano?', A, 'Três vezes. Troca essa senha.'),
    cena(A, 'O seu servidor tem uma porta aberta.', 'kaiser', 'É isca. Cê não clicou, né? ...Né?'),
  ],
  'alexia+labirinto': [
    cena('labirinto', 'Desenhe o meu corredor. Eu espero.', A, 'Já desenhei. Ele mudou. Que falta de educação.'),
    cena(A, 'Todo labirinto tem planta.', 'labirinto', 'Este tem fome.'),
  ],
  'alexia+chico': [
    cena('chico', 'Escuta de botão? Eu tenho uma igual! A minha toca samba!', A, 'Então era VOCÊ na minha frequência.'),
    cena(A, 'Posso ver esse scanner por dentro?', 'chico', 'Só se eu puder ver esse choque por dentro.'),
  ],
};

// as falas de vitória próprias de cada confronto; o resto sai do POOL
const OWN = {
  clarissa: {
    alexia: ['Tá, cinco almoços. Agora a gente tá quite?', 'Previu o teto e esqueceu a janela!'], samantha: ['Sam, eu improvisei. Fica brava depois!', 'Olha! Você sorriu! Eu vi!'],
    gal_sal: ['Isso foi por três, tá? Por três!', 'Fica fora da minha cabeça.'], kian: ['Vira a página, tio.', 'Que papo pesado. Dorme aí.'],
    tristan: ['Levanta, drama. Eu carrego o casaco.', 'Agora EU te salvei. De você mesmo!'], verissimo: ['Tirou o chapéu! Todo mundo viu!', 'Aprovada, chefe? Diz que sim!'],
    erin: ['Aperta o botão que eu te busco!', 'Empate, vai! Você explodiu metade da sala!'], rubens: ['A quarta pista era eu atrás de você.', 'Caso encerrado, detetive! Sempre quis dizer isso!'],
    carina: ['Dá um tchauzinho pra sua sombra por mim!', 'Nem com almofada, hein?'], dante: ['Viu? Ninguém morreu. Respira!', 'Eu te pago um sorvete. De quê?'],
    balu: ['Consegui! Três segundos! Quase dois!', 'Refri por minha conta, grandão!'], o_diabo: ['Chifre de verdade. Descobri.', 'Nenhuma das três. Nunca.'],
    fernando: ['Fernando! Machucou? Manda beijo pro Luciano!', 'O Tristan ia rir muito disso.'], aaron: ['Nem um "ai"? Você é incrível!', 'Agora o telhado é meu!'],
    cristopher: ['E... corta! Fiquei bem no enquadramento?', 'Me ensina a cair bonito assim?'], beatrice: ['Deu cara! Quer dizer, deu você no chão!', 'Blefe por blefe, eu tenho dois gatilhos.'],
    arnaldo: ['Plateia, ela caiu do teto e foi DE PROPÓSITO!', 'Gostei do seu show! O final foi meu.'], jae: ['Te achei! Agora conta até dez que é minha vez.', 'Shhh nada! Eu gosto de barulho!'],
  },
  alexia: {
    clarissa: ['Sexto almoço. Quero sobremesa.', 'Pelo teto. Como previsto.'], samantha: ['Eu ouvi o passo dois. E o três.', 'Seu plano estava ótimo. Eu tirei cópia.'],
    gal_sal: ['A saída era por aqui. Você não estudou.', 'Fica fora da cabeça delas.'], kian: ['Página grampeada.', 'Tranquei. Fica aí com o seu livro.'],
    tristan: ['Eu avisei que o piso era de madeira.', 'Escondi a gasolina. De nada.'], verissimo: ['A quarta rota, senhor. Sempre ela.', 'O senhor treinou a gente bem demais.'],
    erin: ['Era a parede do SUL, Erin.', 'Vou ter que redesenhar o prédio inteiro.'], kaiser: ['Senha nova: "alexia". Não esquece.', 'Eu cliquei na isca. Ela era ruim.'],
    labirinto: ['Achei a planta. Estava em você.', 'Próximo corredor: saída.'], chico: ['Samba desligado. Troca de frequência.', 'Bom equipamento. Ligação ruim.'],
    rubens: ['As provas estão etiquetadas. Pode agradecer.', 'Detetive, o microfone estava no seu chapéu.'], aaron: ['Dois meses e um dia. Ainda nada.', 'O telhado do sul era melhor. Eu menti.'],
    o_diabo: ['Li o contrato. Tem um erro na cláusula três.', 'Nem o inferno tem planta boa.'], kenan_thomas: ['Carga boa. Lugar errado.', 'Eu mudei a sua rota no mapa.'],
  },
  samantha: {
    clarissa: ['Sem piscadinha. Eu pedi.', 'Improviso: um. Plano: dois.'], alexia: ['Você ouviu tudo, menos o passo quatro.', 'Eu sabia da escuta. Falei errado de propósito.'],
    gal_sal: ['Meio segundo. Eu avisei.', 'Você confiou na espada. Eu confio nelas.'], kian: ['Terceiro passo. Você parou no segundo.', 'Sem discurso no chão, por favor.'],
    tristan: ['Obrigada por me chamar. Fica deitado.', 'O fogo não estava no plano. Agora está anotado.'], verissimo: ['Página dois revisada, senhor.', 'O plano durou o tiro inteiro.'],
    erin: ['Passo dois: você não explode mais nada hoje.', 'Eu contei as bombas. Faltou uma. Achei.'], jae: ['Apaguei a luz e contei até três. Você se mexeu no dois.', 'Boa. Quase me pegou.'],
    aaron: ['Chega, atira e sai. Eu copiei.', 'Quatro passos. O quarto era este.'], rubens: ['O relatório já está na sua mesa.', 'Você ia chegar à verdade. Eu cheguei antes.'],
    carina: ['A sua sombra tem um atraso. Anotei.', 'Você previu o golpe. Não previu a faca voltando.'], dante: ['Reza baixo. Eu preciso de silêncio.', 'Você ficou sentindo. Eu fiquei contando.'],
    karise: ['Duas invisíveis. Uma com plano.', 'Sua dança tem um tempo morto.'], o_diabo: ['Não assino o que eu não escrevi.', 'Item um da lista: feito.'],
  },
};
const POOL = {
  clarissa: ['Toc, toc! Ah, você já caiu.', 'Sem barulho, sem bagunça. Tá, um pouco de bagunça.', 'Nem suei. Suei? Não suei!', 'Os óculos continuam no lugar. Dia bom!', 'Meninas, pode descer! Acabou!', 'Essa era pra você ter desviado, viu?', 'Da próxima eu entro pela porta. Mentira!',
    'Duas pistolas e uma de mim. Você fez a conta errada.', 'Dorme bem! Eu apago a luz.', 'Missão cumprida e ainda dá tempo do almoço!', 'Fala a verdade: a entrada foi linda.', 'Opa! Licença! Obrigada!', 'Piscou, caiu.', 'Ninguém ouviu nada. Só você.'],
  alexia: ['Exatamente em cima do xis.', 'Três saídas. Eu tranquei as três.', 'Erro de dois centímetros. Vou refazer a planta.', 'Previsto na folha quatro.', 'Eu ouvi você pensar nisso. Quer dizer, tem uma escuta.', 'Parede não mente. Você bateu nela.', 'Guarda o rascunho. Foi bom.',
    'Estudar na véspera funciona, sim.', 'Olha a planta. Agora olha você. Achou o erro?', 'O prédio está ótimo. Você, nem tanto.', 'Choque de realidade. E um de verdade.', 'A saída de emergência é ali. Dá para ir rastejando.', 'Dez para a planta. Zero para a guarda.', 'Bateria do choque: nove por cento. Sobrou.'],
  samantha: ['Passo três: você no chão. Confere.', 'O plano era este.', 'Sem improviso. Viu como funciona?', 'Sete segundos. Eu tinha reservado dez.', 'A faca volta sozinha. Você fica.', 'Plano B? Nem abri o envelope.', 'Respira pelo nariz. Passa em um minuto.',
    'Golpe, tiro, fim. Eu avisei a ordem.', 'Revisei três vezes. Você, nenhuma.', 'Próximo item da lista.', 'Você olhou para a luz verde. Todo mundo olha.', 'Silêncio. Assim está melhor.', 'Faltou um detalhe no seu plano: eu.', 'Limpar a lâmina, apagar a luz, ir embora.'],
};
// o que cada um diz de pé diante de uma das três (serve para as três)
const VERSUS = {
  arthur: ['Bah, nem ouvi os tiros. Ouvi o tombo.', 'Levanta, guria. A Ordem precisa de ti inteira.'], joui: ['Você é leve nos pés. Falta raiz.', 'Treino encerrado. Com respeito.'], kaiser: ['Desliguei o ponto no teu ouvido, mano.', 'Cê entrou pelo teto? Eu entrei pela rede.'], dante: ['Vocês andam sem barulho. A dor, não.', 'Descanse. Eu rezo pelas três.'],
  erin: ['Desculpa, desculpa! Eu aperto o botão e chamo as outras, tá?', 'Vocês são silenciosas. Eu sou o CONTRÁRIO!'], aghata: ['O sangue faz mais barulho que a sua pistola.', 'Rápida. O ritual foi mais.'], balu: ['Ô menina, tu é boa demais! Cadê as outras duas?', 'Quase caiu em pé! Vale um refri.'], carina: ['Três sombras ensaiadas. A minha improvisa.', 'Eu vi o seu passo antes de você dar.'],
  rubens: ['Palavras-chave: teto, cabo, chão.', 'Três suspeitas, um flagrante.'], beatrice: ['Espiã boa não pisca antes, meu bem.', 'Cara ou coroa? Deu chão.'], fernando: ['Você tá bem? Eu conheço uma médica na base!', '(olhos amarelos) Boa entrada. Péssima saída.'], tristan: ['Tá enferrujada? O velho ia te fazer correr a base inteira.', 'Levanta, espiã. Eu não conto pro Veríssimo.'],
  ivete: ['Menina, desce desse teto que a janta tá na mesa!', 'Bonito esse macacão. Não dá frio?'], verissimo: ['De novo. Do começo. Sem o cabo desta vez.', 'Você olhou para a arma. Olhe para mim.'], mia: ['O Lupi ouviu você no telhado.', 'Sem barulho também dá para cair, viu?'], cristopher: ['Isso sim é entrada de filme! Faz de novo pra câmera?', 'Dublê reconhece dublê. Bela queda!'],
  thiago: ['Fonte anônima, no chão, confirma a notícia.', 'Nem vou perguntar para quem você trabalha. Eu sei.'], liz: ['Ombro luxado. Isso é de tanto cabo, viu?', 'Fica deitada. É ordem.'], kenan_thomas: ['Silenciador é bonito. Explosivo é honesto.', 'Rota de fuga fechada. Fui eu.'], mariana: ['Abdômen bom. Pendurar no teto ajuda.', 'Mais dez na barra e você me alcança.'],
  miguel: ['Entrada linda. Me ensina a do teto?', 'Eu deixava você fugir, mas a Mari ia me matar.'], arnaldo: ['Cabos, truques, figurino! CONTRATADA!', 'E a assistente desapareceu! ...Achei. No chão.'], calisto: ['Preto com uma cor só. É um código, não é?', 'Anotado: três cores, uma no chão.'], calisto_enigma: ['Três luzes. Eu já tinha visto esse desenho.', 'Espiãs. E nenhuma espiou o que importa.'],
  aaron: ['(corta o cabo com dois dedos e faz que não)', '(aponta para o telhado: da próxima, mais alto)'],
  xande: ['Ninja com luz no colete? Da hora, parça.', 'Cê pula bem. O skate pula mais.'], guizo: ['Filmei do teto até o chão! Três ângulos!', 'Espiã famosa não dá certo, parceira!'], lirio: ['A Leonora não gosta de quem anda no teto.', 'Machucou? Eu seguro a sua mão.'], dara: ['Não se mexe. Fui eu que bati, mas não se mexe.', 'Três costelas. Depois eu conto de novo.'],
  chico: ['Essa luz do colete é de quantos volts?', 'Achei a frequência do seu ponto. Agora toca samba.'], morato: ['Boa equipe. Hoje faltou a equipe.', 'Pelos Cinco. Vocês treinam direito.'], kian: ['Três nomes no rodapé da minha história.', 'Alguém já escreveu como você termina.'], gal_sal: ['Três vieram. Eu me lembro de três.', 'Suas mãos são fáceis de guiar.'],
  nubi: ['Nem os ladrões de tumba andavam tão leves.', 'A esfinge viu você entrar.'], damir: ['Três cartas. Uma caiu primeiro.', 'Eu vi o teto antes de você.'], boris: ['Leve e rápida. Meu irmão avisou.', 'Caiu do teto no meu punho. Obrigado.'], artemis: ['Passo leve. Vento contra.', 'Boa caçadora. Luz demais no corpo.'],
  dalmo: ['Desce do teto que eu te pego no ar, neném!', 'Na arena ninguém se esconde!'], aguiar: ['Meus cachorros acharam você pelo cheiro.', 'Boa presa. Sabe a hora de ficar quieta.'], jae: ['Shhh. Você faz barulho demais.', 'Eu estava no teto antes.'], kemi: ['Silenciador é coisa de quem tem vergonha.', 'Cabo, óculos, colete. Eu só trouxe seis balas.'],
  labirinto: ['Você estudou a planta. Eu mudei a planta.', 'Nem o teto daqui é o mesmo.'], juan: ['Grita! Ninguém me avisou que você era QUIETA!', 'Cadê as outras? Traz! Traz, traz!'], cristino: ['Moça que anda no telhado acorda o povo.', 'Pelo menos é gente quieta.'], mosto: ['A porta era ali.', 'Descansa. Eu fico na porta.'],
  giovanni: ['Da próxima vez use a porta, senhorita. Temos uma.', 'Espiãs na minha casa. Que elogio.'], cleo: ['Invasão, porte de arma e cabo de aço. Três crimes.', 'Espionagem sem mandado. Eu faço igual.'], tarrafa: ['Veio pendurada na linha. Nem precisei puxar.', 'Cabo de aço? Eu uso arame.'], nando: ['Eu pago o dobro do que te pagam! Fiado!', 'Viu tudo? Esquece tudo. Eu tenho advogado.'],
  jaser: ['Quem se esconde tem medo. Eu ouvi o seu.', 'O Culto sempre soube do telhado.'], eloy: ['Entrou no contratempo. Bonito, mas saiu do tom.', 'Três vozes! Vocês davam um coral!'], cindy: ['Você abafa o som. Eu aumento.', 'Grave derruba até quem não faz barulho.'], caio: ['Macacão com luz! Quem fez o seu figurino?', 'Um refrão pra quem caiu do teto!'],
  franco: ['Silenciador no meu palco? Nunca.', 'Um solo e o cabo arrebentou.'], ale: ['Marquei o seu passo no compasso.', 'Você errou a deixa. Eu não.'], caito: ['PARA de sussurrar no meu ouvido! ...Não era você?', 'Eram três! Eu vi TRÊS!'], raziel: ['Ouço o seu coração daqui. Não tem silenciador para isso.', 'Espreitar é coisa nossa, menina.'],
  sabara: ['Luzes no colete? À noite? Que descuido.', 'Você se esconde no escuro. Eu sou ele.'], alvira: ['Já tive espiãs melhores. Séculos atrás.', 'O sino também toca para quem se esconde.'], velisar: ['Pelo teto! Enfim alguém com modos.', 'Encantadora. Fique para o jantar.'], zefero: ['Cheiro de pólvora e de medo. Delícia.', 'Achei uma. Faltam duas.'],
  damir_hexatombe: ['(tateia o cabo no ar) ...Eu ouvi você descer.', 'Três passos. Dois eram mentira.'], bran: ['Entrou na muralha sem pedir. Agora descanse.', 'Coragem você tem. Falta escudo.'], mael: ['Esse cabo aguenta quanto? Eu faço um melhor.', 'Fivela boa, trava boa, dona teimosa.'], gwayne: ['O lobo rosnou para o telhado. Eu só mirei.', 'Boa tocaia. Eu teria chegado mais cedo.'],
  zuri: ['Guerreira luta de frente!', 'Podia ter trazido as três.'], eileen: ['Eu também gosto de óculos coloridos! Levanta!', 'Fumaça é melhor que silenciador, viu?'], maedb: ['Eu ouço até quem já se foi. Você é fácil.', 'Choro abafado também é choro.'], fergus: ['Do teto? HA! De novo, de novo!', 'Leve e brava! Bebe comigo!'],
  marban: ['Pisaste leve em raiz velha. Ela acordou.', 'A floresta não guarda segredo de espiã.'], aed: ['Pequena essa chama no teu colete.', 'Fogo não se apaga com silêncio.'], cascadia: ['Batedora abatida. Formação intacta.', 'Roma também tinha ouvidos nas paredes.'], cornelius: ['Registrado: infiltração notada no terceiro passo.', 'Boa batedora. Nenhuma retaguarda.'],
  karise: ['O seu silêncio tem cor. O meu, não.', 'Você dança a três. Eu danço sozinha.'], marcellus: ['Tome a minha mão. Da próxima, venha de frente.', 'Ágil. Honrada, eu decido depois.'], celestine: ['Uma escuta em MIM? Que audácia.', 'Nada pessoal. Eu também tenho olhos por aí.'], amalia: ['O telhado é dos arqueiros.', 'Vi a luz do seu colete. Bastou.'],
  faustus: ['A arena não tem teto, moça.', 'Gladiador também sabe cair em silêncio.'], marius: ['Caiu no meu punho. Literalmente.', 'Leve demais. Coma mais.'], remus: ['Farejei você no teto.', 'Presa que sobe sempre desce.'], veritus: ['Quem espia a calamidade é vista primeiro.', 'Três luzes. Apago uma.'],
  nero: ['Uma queda do teto! Façam de novo, com fogo!', 'Todo imperador tem espiãs. As minhas queimavam.'], gaius: ['Roma inteira me vigiava. Você é só uma.', 'Relate isto: eu continuo de pé.'], ferreiro: ['Cabo fino. Eu faria de outro jeito.', 'Fivela, cabo, gatilho. Tudo peça pequena.'], o_diabo: ['Segredos são a minha moeda. Obrigado pelos seus.', 'Três almas no mesmo passo. Eu faço desconto.'],
  magistrada: ['Invasão, escuta, fuga. Sentença cumprida.', 'Eu previ o teto.'], minerador: ['Caiu do teto! Achei que era desabamento! Hahaha!', 'Silêncio na mina é mau sinal, sô!'], porteiro: ['Pelo teto não vale. A entrada é aqui.', 'Nome, documento e desce daí.'], doutor: ['Queda de altura. Uma noite em observação.', 'Tire os óculos. Siga a luz. Pronto, dormiu.'],
  estrangeiro: ['Eu troquei a sua escuta pela minha.', 'Frequência de três vozes. Agora, de nenhuma.'], amigo: ['...esconde-esconde... eu achei... você...', '...três... duas... uma...'], carnical: ['(fareja o cabo de aço e rosna)', '(arranha o colete até a luz apagar)'], degolificada: ['(enrola o cabo nos cabelos)', '(inclina a cabeça para a luz do colete)'],
  espreitador: ['(os olhos amarelos já estavam no teto)', '(fecha o armário com o cabo para fora)'], quibungo: ['(mastiga os óculos e cospe a lente)', '(a boca das costas engole o cabo de aço)'], succ: ['(o funil suga a luz do colete)', '(enrola o cabo no fundo do poço)'], carente: ['(põe os óculos coloridos tortos no rosto) Mamãe?', '(dorme abraçado ao cabo de aço)'],
};
// quem tem algo a dizer para uma delas em especial
const VERSUS_UMA = {
  clarissa: { gal_sal: ['Suas mãos lembram de mim, não lembram?', 'Atire de novo. Eu escolho em quem.'], tristan: ['Eu te salvo, eu te derrubo. Hoje foi a segunda.', 'Levanta. E devolve o meu casaco.'], verissimo: ['Você ria mais e errava menos, Clarissa.', 'De novo. Pela porta, desta vez.'], erin: ['Eu ainda tenho o botão! Quer que eu chame alguém?', 'Desculpa! Você falou pra não segurar!'],
    kian: ['O riso é sempre a primeira coisa que o capítulo apaga.', 'Volte quando tiver algo para me vender.'], carina: ['Caiu onde eu disse. Sem almofada.', 'A minha sombra gostou de você.'], balu: ['Tu subiu! Só não ficou, né?', 'Refri é meu, menina! Mas eu divido.'] },
  alexia: { gal_sal: ['A bala nem precisou ser minha.', 'Você desenhou todas as saídas. Menos essa.'], tristan: ['Nenhum mapa ensina a correr do fogo.', 'Achei outro lugar para a gasolina.'], verissimo: ['A quinta rota, Alexia. Estude.', 'Bom olho. Confie nele mais rápido.'], kaiser: ['Troquei a senha. E a sua também.', 'Cê caiu na isca, mano.'],
    labirinto: ['Seu papel mostra o que era. Eu sou o que é.', 'Mais uma planta para a minha parede.'], erin: ['Achei a parede do sul! Era essa?', 'Eu não segui o mapa! Funcionou!'] },
  samantha: { gal_sal: ['A mesma espada. O mesmo lugar.', 'Alta. Cai igual.'], tristan: ['Eu te chamei porque você era a melhor. Ainda é.', 'O plano pegou fogo, Sam. Acontece.'], verissimo: ['O primeiro tiro foi meu. O plano acabou nele.', 'Você pensou bem. Pense de novo.'], jae: ['Achei.', 'Shhh. Luz verde.'],
    kian: ['Parou no segundo. Como eu disse.', 'Um plano é só um conto curto.'], erin: ['O plano era BUM o tempo todo!', 'Segura essa bomba pra mim? Brincadeira!'] },
};

const seed = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const VICTORY_ESPIAS = { clarissa: {}, alexia: {}, samantha: {} };
for (const me of Object.keys(POOL)) {
  const p = POOL[me];
  for (const id of [...Object.keys(VERSUS), ...Object.keys(POOL)]) {
    if (id === me) continue;
    const a = seed(`${me}|${id}`) % p.length;
    const b = (a + 1 + seed(`${id}|${me}`) % (p.length - 1)) % p.length;
    VICTORY_ESPIAS[me][id] = OWN[me][id] || [p[a], p[b]];
    if (VERSUS[id]) (VICTORY_ESPIAS[id] ||= {})[me] = VERSUS_UMA[me][id] || VERSUS[id];
  }
}

// A CLARISSA DE CALAMIDADE não fala como a de antes: só as próprias e as secas
export const CALAMIDADE_FALAS = {
  own: {
    gal_sal: ['Isso é por elas.', 'Levanta. Eu ainda não terminei.'], clarissa: ['Aproveita. Dura pouco.', 'Liga para elas hoje. Só liga.'], alexia: ['Fica no chão. No chão ninguém atira em você.', 'Desculpa. De novo, desculpa.'],
    samantha: ['Eu cuido da faca. Eu prometi.', 'Descansa, Sam. O plano agora é meu.'], kian: ['Nosso acordo está pago.', 'Eu sei o que eu fiz. Não precisa ler.'], tristan: ['Não se joga na minha frente. Nunca mais.', 'O casaco fica. Desculpa.'],
    verissimo: ['O senhor me ensinou a não errar. Olha aí.', 'Não me espera na base.'], erin: ['Guarda o botão. Ninguém mais vem.', 'A culpa não é sua. Levanta.'], rubens: ['Não pergunta se eu estou bem.', 'O Johnny ia gostar de você ainda estar de pé. Levanta.'],
    carina: ['Agora foi suficiente.', 'Sua família lutou mais do que eu. Eu devia ter dito isso.'], dante: ['O sorvete. Era bom.', 'Reza por elas. Por mim, não.'], balu: ['Você ainda tem a força. Guarda para ele.', 'Fica aí, Balu. Eu não quero carregar mais ninguém.'],
    o_diabo: ['Agora quem ficou na parede foi você.', 'Não assino nada.'], fernando: ['Vai para casa, Fernando. Os dois.', 'Eu ainda lembro da ala médica.'], aaron: ['Você viu. Eu sei que você viu.', 'Não me segue.'], arthur: ['Não é com você, Arthur.', 'Se o Gal aparecer, ele é meu.'],
    nubi: ['Mais um Escripta. Faltam os outros.', 'Diz onde ele está e eu vou embora.'], damir: ['Você já sabia? Então devia ter saído.', 'As cartas não disseram o nome dele?'], boris: ['Avisa o seu irmão. E avisa o Gal.', 'Tamanho não segura bala.'],
  },
  skip: /./, // nada vem da ficha base: aquela Clarissa ria
  spare: ['Próximo.', 'Você me fez gastar tempo.', 'Não era você. Nunca é.', 'Sobrou um pente. É dele.', 'Eu já enterrei gente melhor.', 'Não encosta no casaco.', 'Fica no chão. É mais fácil.', 'Acabou? Então sai da frente.', 'Nem doeu. Nada mais dói.', 'Um a menos no caminho.', 'Elas teriam feito isso rindo.', 'Eu não vim conversar.'],
  versus: ['Muita raiva. Pouca guarda.', 'Fique aí.'],
};
// o que cada um diz de pé diante dela
export const VERSUS_CALAMIDADE = {
  clarissa: ['Ei... eu. Vai ficar tudo bem, né?', 'Eu não quero virar isso.'], alexia: ['Não foi você. Repete comigo.', 'Devolve a bandana quando estiver bem.'], samantha: ['O plano era você viver. Cumpre.', 'Cuida da minha faca.'],
  arthur: ['Eu também já fui só raiva, guria. Passa.', 'Larga essas Uzis e vem tomar um mate.'], joui: ['Lutar com ódio cansa o dobro.', 'Eu também carrego os meus. Levante.'], kaiser: ['Cê tá no automático, mano. Desliga um pouco.', 'Eu sei como é não dormir.'], dante: ['Eu ouço as duas perto de você. Elas não estão bravas.', 'Descanse. A dor espera.'],
  erin: ['Eu não vou deixar você ir sozinha. Eu já deixei uma vez.', 'Desculpa! Desculpa por tudo!'], aghata: ['Vingança também cobra em sangue. O seu.', 'Você sangra igual a quem você caça.'], balu: ['Chega, menina. Senta aqui um pouco.', 'Tu bate forte. Quem te bateu foi mais.'], carina: ['Foi suficiente para você?', 'Eu também não tenho mais ninguém. Levanta.'],
  rubens: ['Eu pergunto de novo: está tudo bem?', 'Caso aberto, Clarissa. O seu.'], beatrice: ['Quem aposta tudo num nome só quebra a banca, meu bem.', 'Guarda esse blefe. Eu vi o seu olho.'], fernando: ['Você ainda tem a gente, viu?', '(olhos amarelos) Luto não é plano de combate.'], tristan: ['O casaco ficou bom em você.', 'Eu me jogaria de novo. Aprende isso.'],
  ivete: ['Vem cá, filha. Vem comer.', 'Lavei o seu casaco. Senta.'], verissimo: ['Eu enterrei as duas com você. Não me faça enterrar a terceira.', 'Abaixe as armas. Acabou por hoje.'], mia: ['Você olha como quem não volta. Volta, tá?', 'O Lupi ficou com pena. Eu também.'], cristopher: ['Isso não era cena. Era de verdade, né?', 'Ei. Eu fico aqui até você levantar.'],
  thiago: ['Essa história eu não publico.', 'Quem te fez isso tem nome. Eu escrevo.'], liz: ['Você não dorme há quantos dias?', 'Fica deitada. Eu não estou pedindo.'], kenan_thomas: ['Raiva é pavio curto. Eu entendo de pavio.', 'Duas granadas e nenhuma rota de saída. Erro.'], mariana: ['Você treina para morrer. Treina direito.', 'Come, dorme, volta. Nessa ordem.'],
  miguel: ['Eu ia fazer uma piada. Deixa pra lá.', 'Fica aí. Eu busco uma água.'], arnaldo: ['Plateia... hoje sem palmas. Levante, menina.', 'Nem todo número tem final feliz. Eu conheço bem.'], calisto: ['Bandana, luva, faca, casaco. Nada disso é seu.', 'Anotei o nome que você repete.'], calisto_enigma: ['Eu sei o que uma obsessão faz. Olhe para mim.', 'Você procura um homem. Ele já foi embora.'],
  aaron: ['(recolhe as duas Uzis e trava uma por uma)', '(ajeita o casaco nos ombros dela e fica ali)'],
  xande: ['Respira, parça. Cê tá tremendo.', 'Bate mais nada hoje, beleza?'], guizo: ['...Desliguei a câmera. Tá tudo bem?', 'Essa eu não vou postar.'], lirio: ['Quem você guarda nesse casaco?', 'A Leonora ficou quieta. Ela também sentiu.'], dara: ['Pressão baixa, punho aberto. Me dá esse braço.', 'Os Cinco têm uma cama sobrando. Pensa nisso.'],
  chico: ['Essa tatuagem é de Tecnologia! Você nunca acendeu? Sério?', 'Fica com o meu rádio. Se precisar, chama.'], morato: ['Soldado sozinho não é soldado.', 'Eu já perdi gente assim. Levante.'], kian: ['Você já fez a sua escolha. Eu só virei a página.', 'O acordo também tinha letras pequenas.'], gal_sal: ['Vingança é uma corrente. Eu seguro a ponta.', 'Vendeu todos eles por mim. E continua no chão.'],
  nubi: ['Quem caça um Escripta cava dois túmulos.', 'O Gal nem lembra do seu nome.'], damir: ['A carta era a Torre. Duas vezes.', 'Ele também não vai voltar para você.'], boris: ['Meu irmão viu você chorando. Eu não vi nada.', 'Luta bem. Luta triste.'], artemis: ['Quem persegue uma presa só morre de fome.', 'Eu ouvi você chorar na ronda.'],
  dalmo: ['Raiva boa! Falta braço, neném!', 'Levanta e tenta de novo! Eu espero!'], aguiar: ['Você caça como eu. Só não gosta.', 'Rastro de pólvora e sal. Fácil.'], jae: ['Shhh. Chora baixo.', 'Eu vi você no jardim.'], kemi: ['Duas Uzis e erra de perto. É a mão tremendo.', 'Bebe. É por conta da casa.'],
  labirinto: ['Você já anda em círculos sem mim.', 'Há uma sala com as três vozes. Quer entrar?'], juan: ['Isso! DÓI! Você entende! Você ENTENDE!', 'Mais ódio! Mais!'], cristino: ['Dona, essa dor não se mata no tiro.', 'Barulho demais. Tristeza demais.'], mosto: ['Eu também queria que voltassem.', 'Deixa a porta aberta. Às vezes ajuda.'],
  giovanni: ['Uma viúva de três. Que jogadora trágica.', 'Eu compro essa vingança. Diga o preço.'], cleo: ['Eu te prenderia. Mas eu te entendo.', 'Homem procurado tem ficha. Fala comigo da próxima vez.'], tarrafa: ['Rede vazia pesa mais, né?', 'Solta a linha, moça. Vai te cortar.'], nando: ['Vingança não dá lucro! Eu fiz a conta!', 'Calma! Calma! Quer um lenço? Um cartão?'],
  jaser: ['Seu medo é ficar viva. Que delicado.', 'O Culto daria a você um lugar entre as vozes.'], eloy: ['Essa música é triste demais. Troca o tom.', 'Um réquiem com duas Uzis. Pesado.'], cindy: ['Bate no tambor, não na vida.', 'Seu grave é de dentro. Eu ouvi.'], caio: ['Essa letra eu não consigo cantar.', 'Fica. A próxima é calma.'],
  franco: ['Corda esticada demais arrebenta.', 'Você toca só uma nota. A mesma.'], ale: ['Descansa um compasso.', 'O silêncio depois do tiro. Eu conheço.'], caito: ['Eu também ouço eles! Eu também!', 'Não era você apertando. Eu SEI como é!'], raziel: ['O seu sangue é amargo.', 'Três séculos atrás eu também jurei vingança. Passa.'],
  sabara: ['Eu conheço essa fome. Ela não acaba no homem certo.', 'Você já morreu. Só não caiu.'], alvira: ['Eu poderia trazer as duas de volta. Você não ia gostar.', 'O sino tocou três vezes.'], velisar: ['Que tragédia refinada. Um brinde às ausentes.', 'O luto lhe cai bem.'], zefero: ['Cheiro de cemitério nesse casaco.', 'Triste. O gosto muda.'],
  damir_hexatombe: ['(vira o rosto) ...Tem duas mãos no seu ombro.', 'Eu também fiz o que não queria.'], bran: ['A Vigília guarda os vivos. Seja um deles.', 'Baixe as armas. Eu fico de guarda.'], mael: ['Essa faca foi bem cuidada. Quem era ela?', 'Arma quente, mão fria. Descansa.'], gwayne: ['O lobo sentou ao seu lado. Ele não faz isso.', 'Eu também segui um rastro só. Custou caro.'],
  zuri: ['Eu também fui das poucas que sobraram.', 'Luta por quem ficou.'], eileen: ['Quer ficar aqui comigo e com a Zuri?', 'Não precisa sorrir. Só levanta.'], maedb: ['Eu choro pelos mortos. Hoje chorei pelas suas.', 'Grita. Eu respondo.'], fergus: ['Um gole pelas suas amigas. Outro por você.', 'Boa briga. Olhos tristes.'],
  marban: ['Raiz queimada também brota.', 'Dorme sob as folhas. Elas não perguntam.'], aed: ['Esse fogo te consome a ti primeiro.', 'Apaga, menina. Apaga e dorme.'], cascadia: ['Quem rompe a formação cai sozinha.', 'Roma enterrava os seus e marchava. Marche.'], cornelius: ['Registrado: combateu sem apoio. Não recomendado.', 'Tire uma licença, soldado.'],
  karise: ['Eu ouvi você contar os nomes.', 'Dança de uma só. Eu conheço.'], marcellus: ['Uma causa justa pede mão firme. A sua treme.', 'Honre as duas vivendo.'], celestine: ['Você traiu os seus por um homem. Eu li o relatório.', 'Dor não é desculpa. É só dor.'], amalia: ['Você mira no passado. Eu mirei em você.', 'Baixe o arco. As armas. Tanto faz.'],
  faustus: ['Todo gladiador já lutou por alguém que se foi.', 'Caiu de frente. Bom.'], marius: ['Fica aí, irmãzinha. Chega.', 'Já apanhou muito antes de mim.'], remus: ['Loba sem matilha.', 'Eu conheço esse uivo.'], veritus: ['Eu sou a calamidade. Você é o que sobra dela.', 'Ajoelhe-se ao lado das suas.'],
  nero: ['Uma tragédia de verdade! Finalmente!', 'Chore mais alto. A plateia de trás não ouviu.'], gaius: ['Você vendeu um exército por um homem. Eu já vi isso ruir.', 'Tolice de general.'], ferreiro: ['Ferro que só esquenta quebra.', 'Deixe a faca. Eu afio.'], o_diabo: ['Eu devolveria as duas, meu bem. Era só ter pedido.', 'De volta para a parede.'],
  magistrada: ['Você já se condenou. Eu só li em voz alta.', 'Traição. Atenuante: luto.'], minerador: ['Ô, moça... hoje eu não tenho piada, não.', 'Lá embaixo a gente também enterrou amigo.'], porteiro: ['Quem sai com esse olhar não volta. Fica.', 'Elas não passaram por aqui. Eu ia lembrar.'], doutor: ['Para isso eu não tenho remédio.', 'Durma. Eu troco o curativo.'],
  estrangeiro: ['Quer ouvir a voz delas? Eu gravei.', 'Sinal fraco. Duas linhas cortadas.'], amigo: ['...cadê... as suas amigas...', '...eu brinco... com você... não chora...'], carnical: ['(fareja o casaco e recua um passo)', '(morde a bandana amarela e larga)'], degolificada: ['(aponta para o pescoço dela, depois para o próprio)', '(o cabelo cobre as duas Uzis)'],
  espreitador: ['(olha de dentro do armário e não sai)', '(os olhos amarelos contam: uma, e não três)'], quibungo: ['(cheira a bandana e cospe)', '(a boca das costas mastiga uma granada apagada)'], succ: ['(o funil suga o pelo do casaco)', '(guarda as duas Uzis no fundo do poço)'], carente: ['(puxa a manga do casaco, devagar) Mamãe?', '(deita ao lado dela e fica quieto)'],
};
export const FALLBACK_ESPIAS = { clarissa: 'Toc, toc! Ah, você já caiu.', alexia: 'Exatamente em cima do xis.', samantha: 'O plano era este.', clarissa_calamidade: 'Próximo.' };

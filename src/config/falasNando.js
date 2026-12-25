// AS FALAS DO NANDO SALLES (Transtornados, o sacrifício do Orgulho). Fatos (wiki): vendia curso de finanças, investia em cripto,
// apostava no Colosso (o Dalmo), bateu no rosto dele pedindo o soco, desrespeitou a Kemi, humilhou Jae na internet, atirou no
// Henri pelas costas, perdeu o braço e a Kemi o matou com a própria pistola. O texto é PROPOSTA. Entram por falasTranstornados.js.
export const NANDO_VOICE = {
  open: {
    ally: (o) => `Fica na minha frente, ${o.name}. Eu sou o ativo, você é a despesa.`,
    rival: (o) => `${o.group}? Isso ainda dá dinheiro, ${o.name}?`,
    any: [(o) => `Você sabe quanto custa me tocar, ${o.name}? Pois é. Você não tem.`, (o) => `Bate, ${o.name}. Aqui, ó. Na cara. Eu espero.`],
  },
  reply: {
    ally: (o) => `Boa, ${o.name}. Põe isso no meu nome.`,
    rival: (o) => `Já ouvi gente de ${o.group} falar melhor, ${o.name}. E cobrar menos.`,
    any: [(o) => `Que papo de pobre, ${o.name}.`, (o) => `Repete olhando para mim, ${o.name}. Eu gosto de plateia.`],
  },
};

export const NANDO_EXCHANGES = { // chave = os dois ids em ordem alfabética
  'giovanni+nando': [
    { starter: 'giovanni', line: 'Eu mandei você ficar escondido.', response: 'nando', responseLine: 'E eu mandei você relaxar. Quem é o sacrifício aqui?' },
    { starter: 'nando', line: 'Sem mim você é só um homem numa gaiola, Giovanni.', response: 'giovanni', responseLine: 'Por isso você ainda tem língua.' },
  ],
  'cleo+nando': [
    { starter: 'cleo', line: 'Pirâmide financeira, aposta ilegal, estelionato. Escolhe por qual eu começo.', response: 'nando', responseLine: 'Marketing multinível, detetive. É diferente.' },
    { starter: 'nando', line: 'Quanto paga a polícia? Eu tenho um curso.', response: 'cleo', responseLine: 'Eu tenho uma algema. De graça.' },
  ],
  'mosto+nando': [
    { starter: 'nando', line: 'Segurança! Cadê o meu café?', response: 'mosto', responseLine: 'Não.' },
    { starter: 'mosto', line: 'Você fala muito.', response: 'nando', responseLine: 'E você me protege mesmo assim. Que vida, hein?' },
  ],
  'nando+tarrafa': [
    { starter: 'nando', line: 'Tarrafa, já pensou em digitalizar a peixaria?', response: 'tarrafa', responseLine: 'Já pensei em te usar de isca.' },
    { starter: 'tarrafa', line: 'Fica quietinho, que você vale a pescaria toda.', response: 'nando', responseLine: 'Finalmente alguém entendeu o meu preço.' },
  ],
  'cristino+nando': [
    { starter: 'cristino', line: 'Tu nunca pegou num cabo de enxada, foi?', response: 'nando', responseLine: 'Eu terceirizo, meu querido.' },
    { starter: 'nando', line: 'O desertor! Você caiu muito de valor desde que saiu.', response: 'cristino', responseLine: 'Pois eu dormi melhor.' },
  ],
  'dalmo+nando': [
    { starter: 'nando', line: 'Colosso! Eu já fiz uma nota em cima de você. Bate aqui, vai. Que nem na arena.', response: 'dalmo', responseLine: 'Quando amanhecer eu te cobro, neném.' },
    { starter: 'dalmo', line: 'Tira a mão da minha cara.', response: 'nando', responseLine: 'Senão o quê? Eu morro e o estigma passa para você.' },
  ],
  'kemi+nando': [
    { starter: 'kemi', line: 'Bonita a sua pistola. Já me serviu uma vez.', response: 'nando', responseLine: 'Dessa vez ela fica comigo.' },
    { starter: 'nando', line: 'Voltou? Eu sabia que você ia pensar melhor na proposta.', response: 'kemi', responseLine: 'Pensei. Vou mirar no mesmo lugar.' },
  ],
  'juan+nando': [
    { starter: 'nando', line: 'Henri! Fica de costas um segundinho?', response: 'juan', responseLine: 'De novo? E eu arranco o outro braço?' },
    { starter: 'juan', line: 'Você sente falta do seu braço, Nando?', response: 'nando', responseLine: 'Vou mandar a conta. Com juros.' },
  ],
  'jae+nando': [
    { starter: 'nando', line: 'Olha quem saiu da internet! Ainda chorando pelo que eu postei?', response: 'jae', responseLine: 'Não. Eu salvei tudo. Data e hora.' },
    { starter: 'jae', line: 'Agora não tem plateia, Nando.', response: 'nando', responseLine: 'Sempre tem. Eu estou gravando.' },
  ],
  'caito+nando': [
    { starter: 'caito', line: 'Eu sou o sacrifício mais importante daqui!', response: 'nando', responseLine: 'Garoto, você ameaça se matar. Eu cobro para ficar vivo.' },
    { starter: 'nando', line: 'Banda não dá dinheiro, Caíto. Quer uma mentoria?', response: 'caito', responseLine: 'Quer uma bala?' },
  ],
  'damir_hexatombe+nando': [
    { starter: 'damir_hexatombe', line: 'Eu também achava que era intocável.', response: 'nando', responseLine: 'A diferença é que eu sou, velho.' },
    { starter: 'nando', line: 'Culpa é coisa de quem não sabe vender.', response: 'damir_hexatombe', responseLine: 'Eu disse essa frase. Palavra por palavra.' },
  ],
  'arthur+nando': [
    { starter: 'nando', line: 'Motoqueiro com violão. Você sabe que tem jeito de monetizar isso?', response: 'arthur', responseLine: 'Tem jeito de tu calar a boca?' },
    { starter: 'arthur', line: 'Tu fala que nem vendedor de rodoviária, tchê.', response: 'nando', responseLine: 'E você se veste como quem dorme numa.' },
  ],
  'beatrice+nando': [
    { starter: 'nando', line: 'Uma apostadora! Finalmente alguém do meu nível.', response: 'beatrice', responseLine: 'Eu aposto o meu dinheiro, bonitinho. Você aposta o dos outros.' },
    { starter: 'beatrice', line: 'Cara, você cala a boca. Coroa, eu calo ela.', response: 'nando', responseLine: 'E se cair em pé? Eu fico com a moeda.' },
  ],
  'arnaldo+nando': [
    { starter: 'arnaldo', line: 'Um vendedor de ilusões! Colega!', response: 'nando', responseLine: 'O senhor devolve o ingresso. Eu, nunca.' },
    { starter: 'nando', line: 'Cartola em pleno século vinte e um? Contrata um consultor de imagem.', response: 'arnaldo', responseLine: 'E você, meu jovem, contrate um guarda-costas!' },
  ],
  'nando+o_diabo': [
    { starter: 'o_diabo', line: 'Seu corpo já foi meu por uma noite. Apertado nos ombros.', response: 'nando', responseLine: 'E o aluguel? Ninguém me pagou.' },
    { starter: 'nando', line: 'Meu corpo, minhas regras. E a minha comissão.', response: 'o_diabo', responseLine: 'Eu já fiquei com a sua alma. Fica com o troco.' },
  ],
};

export const NANDO_POOL = ['Eu nunca vou morrer!', 'Mais um que achou que era o meu nível.', 'Paga quem perde. Pix ou espécie?', 'Previsível. Igual ao mercado.', 'Isso vai para a aula três do meu curso.', 'Olha o estado. E eu nem amassei a gravata.',
  'Você não perdeu de mim. Você perdeu do meu mindset.', 'Risco calculado. O seu, no caso.', 'Levanta. Eu ainda não terminei de humilhar.', 'Sangue na camisa de linho. Vou descontar.', 'Eu avisei: ninguém tem coragem.', 'Vendido na alta. Tchau.', 'Fica no chão, é o seu patamar.', 'Tira foto. Cobra depois.'];

export const NANDO_OWN = {
  giovanni: ['Agora o clube é meu, Giovanni. Vai ter área VIP.', 'Fica na gaiola. Combina com funcionário.'],
  mosto: ['Segurança despedido por justa causa.', 'Eu ia te dar aumento. Mentira.'],
  tarrafa: ['Fedor de peixe na minha camisa. Que nojo.', 'Vende o arpão e investe, Tarrafa.'],
  cleo: ['Não deu em nada, detetive. Nunca dá.', 'O meu advogado agradece.'],
  cristino: ['Desertor. Ativo podre.', 'Chapéu bonito. Quanto?'],
  dalmo: ['Apostei contra você dessa vez, Colosso. Dobrei.', 'Eu era seu fã. ERA.'],
  kemi: ['A pistola é minha. E o último tiro também.', 'Viu? Era só ter aceitado o convite.'],
  juan: ['Um sacrifício a menos. Eu vivo mais um dia.', 'Pelas costas, Henri. Funcionou, no fim.'],
  jae: ['Vai virar postagem.', 'Continua sendo piada, Jae. Eu só dou o alcance.'],
  labirinto: ['Achei a saída: pisar em você.', 'Terreno mal aproveitado, esse labirinto.'],
  aguiar: ['Delegado, eu financio a sua próxima campanha.', 'Cachorro obedece. Aprende com ele.'],
  caito: ['Show cancelado. Sem reembolso.', 'Dita o final agora, garoto.'],
  damir_hexatombe: ['Confessa aí: eu sou melhor.', 'Vende a boina, velho. É vintage.'],
  beatrice: ['A casa ganhou, querida. A casa sou eu.', 'Cara ou coroa? Tanto faz, as duas são minhas.'],
  verissimo: ['Uma organização secreta sem fins lucrativos. Que desperdício.', 'Quanto você quer pela Ordem?'],
  arnaldo: ['O truque é bom. O preço é péssimo.', 'Mágico some. Eu apareço.'],
  minerador: ['Ouro de verdade a gente minera no computador, vovô.', 'Compro a mina. Com você dentro.'],
  o_diabo: ['Até o Diabo precisa de sócio.', 'Pacto renegociado.'],
};

// o que cada um diz de pé diante do Nando
export const VERSUS_NANDO = {
  cleo: ['Estelionato, artigo cento e setenta e um. Decorei por sua causa.', 'O senhor tem o direito de ficar calado. Por favor.'], tarrafa: ['Bagre. Muito bigode, pouca carne.', 'Se debateu mais que todos.'],
  giovanni: ['Eu preciso de você vivo. Não inteiro.', 'Sente-se, investimento.'], mosto: ['Silêncio. Bom.', 'O Giovanni disse vivo. Está vivo.'], cristino: ['Tanta prosa pra cair tão ligeiro.', 'Dinheiro num compra coragem não.'],
  arthur: ['Mas que guri chato, tchê.', 'Vende curso de levantar agora.'], joui: ['Você fala mais rápido do que luta.', 'Sua guarda também era promessa.'], kaiser: ['Derrubei a sua conta. As três.', 'Senha com a data de nascimento? Sério?'], dante: ['O orgulho vem antes da queda. Está escrito.', 'Reza. É de graça.'],
  erin: ['Bum! Foi-se o lucro.', 'Explodi a sua carteira. A de couro e a outra.'], aghata: ['Nem o seu sangue vale tanto assim.', 'O ritual pediu alguém com alma.'], balu: ['Eu nem fiz força, cara.', 'Quer um abraço ou um advogado?'], carina: ['Eu vi essa queda no gráfico.', 'Os Leone já compraram gente melhor.'],
  rubens: ['Golpista. Conheço o tipo pelo sapato.', 'Caso simples. Culpado.'], beatrice: ['Blefe barato, bonitinho.', 'Apostou alto com carta baixa.'], fernando: ['Nós dois achamos você insuportável.', 'A conta não fechou. Conferi duas vezes.'], tristan: ['No meu tempo isso se chamava agiota.', 'Atirar pelas costas? Que vergonha, rapaz.'],
  ivete: ['Vai arrumar um serviço, menino.', 'Gravata desamarrada, vergonha nenhuma.'], verissimo: ['A Ordem não está à venda.', 'Já interroguei gente mais cara.'], mia: ['O Lupi não foi com a sua cara.', 'Que sono que você dá.'], cristopher: ['Corta. O figurante exagerou.', 'Caiu errado. Quer que eu ensine?'],
  thiago: ['Obrigado pela matéria. "Influenciador é preso."', 'Sem declaração? Que milagre.'], liz: ['O ferimento é leve. O ego, irreversível.', 'Causa da queda: excesso de confiança.'], kenan_thomas: ['Seu investimento foi pelos ares.', 'Entrega feita. Assina aqui.'], mariana: ['Falta perna, falta braço e falta vergonha.', 'Músculo não se compra pela internet.'],
  miguel: ['Eu sou bonito E simpático. Aprende.', 'Seu sorriso é de catálogo.'], calisto: ['Anotado: fala muito, resiste pouco.', 'Seu gráfico tem um erro. Você.'], calisto_enigma: ['Quarenta anos de pesquisa e eu nunca vi algo tão raso.', 'Nem para nota de rodapé.'], arnaldo: ['E o dinheiro dele... SUMIU! Aplausos!', 'Vendedor de fumaça! Eu ao menos uso gelo seco!'],
  xande: ['Playboy caiu do salto.', 'Curso de quê? De tomar pancada?'], guizo: ['Gravei! Vai viralizar, parceiro!', 'Paga o ingresso do show, magnata!'], lirio: ['Tanto barulho por tão pouco.', 'O seu jardim está seco.'], dara: ['Respira. O ego não tem remédio.', 'Eu trato todo mundo. Até você, amanhã.'], chico: ['Hackeei a sua cripto. Tinha doze reais!', 'Sua senha era "nando123", mano!'], morato: ['Os Cinco não têm preço.', 'Líder serve. Você só manda.'],
  kian: ['Uma linha apagada no meu texto.', 'Você achou que era o autor?'], gal_sal: ['Orgulho enferruja.', 'Dinheiro não prende ninguém. Corrente, sim.'], nubi: ['O ouro do templo é para os deuses.', 'Sua pergunta não merecia enigma.'],
  damir: ['Eu sabia que você ia falar isso. E cair.', 'A carta era o Louco.'], boris: ['Homem pequeno, voz grande.', 'Meu irmão mandou eu bater. Eu bati.'], artemis: ['Pavão. Caça fácil.', 'Flecha não aceita suborno.'],
  dalmo: ['Pediu, neném. Eu dei.', 'Aposta em mim agora, fã.'], aguiar: ['Nem para a parede serve.', 'Os cachorros não quiseram.'], jae: ['Postei a sua queda.', 'Shh. Acabou o alcance.'], kemi: ['Mesmo lugar, mesma arma.', 'Recusei o convite com educação.'], labirinto: ['Você se perdeu na primeira curva.', 'Dinheiro não compra mapa.'], juan: ['Um braço, dois braços! Hahaha!', 'Agora EU estou atrás de você!'],
  jaser: ['Você vende promessa. Eu vendo medo. O meu entrega.', 'Seu público nem percebeu.'], eloy: ['Dei bis na sua cara.', 'Cachê bom é esse.'], cindy: ['Nem de graça eu tocava na sua festa.', 'Desafinou até caindo.'], caio: ['Vaia! Vaia para o moço de gravata!', 'Esse hit é meu.'], franco: ['Quebrei a guitarra em você. Valeu cada centavo.', 'Solo de encerramento.'], ale: ['O teclado custa mais que você.', 'Nota falsa. Ouvi de longe.'], caito: ['Sacrifício de shopping.', 'O palco é MEU. Sai.'],
  raziel: ['Sangue de quem bebe energético. Repulsivo.', 'O orgulho é um pecado antigo. Você é uma cópia.'], sabara: ['Pelas costas? Eu faço melhor.', 'Nem ouviu eu chegar.'], alvira: ['Reis mais ricos me imploraram.', 'Mil anos, e os tolos não mudam.'], velisar: ['Já fui ator. Você é só vaidoso.', 'Que gravata lamentável.'], zefero: ['Coleira de seda também é coleira.', 'Mordi a mão que não alimenta.'], damir_hexatombe: ['Confessa. Alivia, eu juro.', 'O orgulho cai. O meu caiu primeiro.'],
  bran: ['Riqueza não segura escudo.', 'Levanta e pede desculpa.'], mael: ['Essa arma é uma vergonha para o ferro.', 'Arame em cabo de pistola. Amador.'], gwayne: ['Pavão não aguenta inverno.', 'O lobo nem achou graça.'], zuri: ['Você não aguentaria um dia na mata.', 'Lança honesta, tiro covarde.'], eileen: ['Tanto dinheiro e nenhuma coragem, moço.', 'Eu sobrevivi a coisa pior que você.'], maedb: ['O vento leva o seu nome.', 'Fantasma assusta mais que preço.'], fergus: ['Rei sem povo, homem sem honra.', 'Pelas costas não se vence.'], marban: ['O bosque não aceita moeda.', 'Folha seca. Queda leve.'], aed: ['Três contra a sua lábia.', 'Queimou rápido. Era papel.'],
  cascadia: ['Roma já teve banqueiros. Caíram também.', 'Sem disciplina, sem vitória.'], cornelius: ['Registrado: civil arrogante, fora de combate.', 'O soldo de um recruta vale mais.'], karise: ['Pés errados desde o primeiro passo.', 'Cortei a gravata. De nada.'], marcellus: ['Combate sem honra. Do seu lado.', 'Vire de frente da próxima vez.'], celestine: ['Sua oferta foi recusada.', 'Eu engano com elegância. Você, nem isso.'], amalia: ['Mirei no bolso.', 'Seu ponto fraco era o espelho.'], faustus: ['Nem todo ouro compra sabedoria.', 'Lição gratuita.'], marius: ['Bati em cofre mais duro.', 'Troco? Fica com o troco.'], remus: ['Cheiro de perfume. Achei fácil.', 'Presa que fala demais.'], veritus: ['O Orgulho já teve portadores maiores.', 'Calamidade não negocia.'], nero: ['Vaidoso! Quase gostei de você.', 'Eu queimei fortunas por diversão.'], gaius: ['Compravam-se homens assim no mercado.', 'Curve-se. É mais barato.'],
  ferreiro: ['Metal ruim. Trinca no primeiro golpe.', 'Isso não tem conserto.'], o_diabo: ['Orgulho. O meu favorito. O mais fácil.', 'Eu devolvo o corpo. Não gostei.'], magistrada: ['Sentença: soberba. Pena: esta.', 'Dinheiro não abre este tribunal.'], minerador: ['Cavei a sua cova de valor! Hahaha!', 'Ouro de tolo, uai! Brilha e num vale nada!'], porteiro: ['Rico ou pobre, o sino toca igual.', 'Fora. Já é tarde.'], doutor: ['Prognóstico: arrogância crônica.', 'O tratamento já começou.'],
  estrangeiro: ['Conexão perdida com a sua conta.', 'Você era um anúncio. Eu pulei.'], amigo: ['...moço... gritava... parou...', '...dinheiro... é papel... faz barquinho...'], carnical: ['(mastiga uma nota e cospe)', '(a espiral pulsa) ...VALE... NADA...'], degolificada: ['...a gravata... parecia corda...', '...cabeça erguida... melhor de cortar...'], espreitador: ['(os olhos se fecham, um por um) ...VAIDOSO...', '(some na parede com os óculos dele)'],
  quibungo: ['(engole a gravata e arrota)', '(ri com a boca das costas)'], succ: ['(o funil suga as notas do chão)', '(guarda os sapatos no poço)'], carente: ['(põe os óculos tortos no rosto vazio) Mamãe?', '(faz um ninho com as notas)'],
};

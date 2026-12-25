// O AARON (Ordo Realitas) NUNCA fala (wiki): as "falas" dele são GESTOS entre parênteses. Fatos: ensinou o Arthur a atirar e troca com
// ele o sinal de "oi" em Libras; foi dos Aniquiladores (1997) com o Veríssimo e o Arnaldo; saiu de perto quando o Balu puxou conversa;
// no Orfanato atirou de uma árvore no Gal, que desviou; no Coliseu acertou o braço do Kian e carregou a Agatha para fora; no Hexatombe
// tirou os agentes do galpão e fechou a porta na cara dos Mascarados. Os gestos e as respostas são PROPOSTA.
export const AARON_NAMES = { aaron: 'Aaron' };

export const AARON_VOICES = {
  aaron: {
    open: {
      ally: () => '(acena com a cabeça e escolhe o ponto mais alto)',
      rival: () => '(as lentes vermelhas acendem, uma de cada vez)',
      any: [() => '(tira o rifle das costas sem fazer barulho)', () => '(mede a distância com o polegar)'],
    },
    reply: {
      ally: () => '(ergue o polegar, já de costas)',
      rival: () => '(não responde. Um ponto vermelho aparece no peito do outro)',
      any: [() => '(ergue um dedo na frente da máscara)', () => '(respira pelo filtro, devagar. Só isso)'],
    },
  },
};

export const AARON_EXCHANGES = { // chave = os dois ids em ordem alfabética
  'aaron+arthur': [
    { starter: 'arthur', line: 'Oi, mestre. (faz o sinal com a mão)', response: 'aaron', responseLine: '(devolve o mesmo sinal, devagar)' },
    { starter: 'aaron', line: '(ergue o cotovelo do Arthur dois dedos)', response: 'arthur', responseLine: 'Bah, eu sei. Cotovelo baixo. Eu sei!' },
  ],
  'aaron+verissimo': [
    { starter: 'verissimo', line: 'Desde noventa e sete você chega antes de mim, Aaron.', response: 'aaron', responseLine: '(inclina a cabeça um centímetro)' },
    { starter: 'aaron', line: '(mostra quatro dedos e baixa um por um)', response: 'verissimo', responseLine: 'Eu também penso neles. Vamos trabalhar.' },
  ],
  'aaron+arnaldo': [
    { starter: 'arnaldo', line: 'Aaron! O único da plateia que nunca riu das minhas piadas!', response: 'aaron', responseLine: '(bate palma. Uma vez)' },
    { starter: 'aaron', line: '(puxa uma carta da manga do Arnaldo e devolve)', response: 'arnaldo', responseLine: 'Esse truque era MEU! Quem foi que contou?' },
  ],
  'aaron+balu': [
    { starter: 'balu', line: 'E aí, meu camarada! Sumido! Tu torce pra quem?', response: 'aaron', responseLine: '(dá dois passos para o lado)' },
    { starter: 'aaron', line: '(olha para o Balu. Olha para a porta)', response: 'balu', responseLine: 'Tá bom! Eu conto a história e tu finge que ouviu.' },
  ],
  'aaron+aghata': [
    { starter: 'aghata', line: 'Eu não lembro de sair daquele Coliseu. Lembro de um capuz.', response: 'aaron', responseLine: '(ajeita a alça do rifle e olha para o outro lado)' },
    { starter: 'aaron', line: '(aponta para ela, depois para o chão: de pé, dessa vez)', response: 'aghata', responseLine: 'De pé. Eu prometo.' },
  ],
  'aaron+kian': [
    { starter: 'kian', line: 'Este braço ainda sabe o peso da sua bala.', response: 'aaron', responseLine: '(aponta dois dedos para o outro braço)' },
    { starter: 'aaron', line: '(o ponto vermelho sobe do peito até a mão do Kian)', response: 'kian', responseLine: 'A mesma frase, no mesmo lugar. Você se repete.' },
  ],
  'aaron+gal_sal': [
    { starter: 'gal_sal', line: 'Homem da árvore. Eu ouvi o galho antes do tiro.', response: 'aaron', responseLine: '(procura uma árvore. Não acha. Mostra o gancho)' },
    { starter: 'aaron', line: '(desenha no ar o buraco que ficou no chão)', response: 'gal_sal', responseLine: 'Era para ser em mim. A corrente não deixou.' },
  ],
  'aaron+dalmo': [
    { starter: 'dalmo', line: 'Ô do capuz! Desce daí e vem na mão!', response: 'aaron', responseLine: '(mede a distância com o polegar)' },
    { starter: 'aaron', line: '(fecha na cara dele uma porta que não existe)', response: 'dalmo', responseLine: 'Daquela vez tinha galpão, neném. Hoje não tem.' },
  ],
  'aaron+aguiar': [
    { starter: 'aguiar', line: 'Meus cachorros já pegaram o cheiro dessa borracha.', response: 'aaron', responseLine: '(destrava a cápsula de fumaça, sem pressa)' },
    { starter: 'aaron', line: '(conta os cachorros com dois dedos)', response: 'aguiar', responseLine: 'Eles também já contaram você.' },
  ],
  'aaron+jae': [
    { starter: 'jae', line: 'Shhh...', response: 'aaron', responseLine: '(o dedo já estava na frente da máscara)' },
    { starter: 'aaron', line: '(olha direto para a sombra certa)', response: 'jae', responseLine: 'Ninguém nunca olha para cá.' },
  ],
  'aaron+kemi': [
    { starter: 'kemi', line: 'Um rifle desse tamanho? Eu resolvo com seis.', response: 'aaron', responseLine: '(mostra um dedo)' },
    { starter: 'aaron', line: '(deixa uma bala calibre cinquenta em pé no balcão)', response: 'kemi', responseLine: 'Aceito como gorjeta.' },
  ],
  'aaron+labirinto': [
    { starter: 'labirinto', line: 'Aqui dentro nenhuma porta é a sua.', response: 'aaron', responseLine: '(aponta para cima e balança o gancho)' },
    { starter: 'aaron', line: '(risca um xis na parede)', response: 'labirinto', responseLine: 'A parede anda. O seu xis já ficou para trás.' },
  ],
  'aaron+kaiser': [
    { starter: 'kaiser', line: 'Sem celular, sem cadastro, sem foto. Como é que cê existe?', response: 'aaron', responseLine: '(cobre a câmera do celular dele com o polegar)' },
    { starter: 'aaron', line: '(entrega um bilhete dobrado: "atrás de você")', response: 'kaiser', responseLine: 'Cê podia ter mandado mensagem, mano.' },
  ],
  'aaron+joui': [
    { starter: 'joui', line: 'Seus pés não fazem som. Quem te treinou, senhor?', response: 'aaron', responseLine: '(aponta para o próprio cabelo grisalho, por cima do capuz)' },
    { starter: 'aaron', line: '(inclina a cabeça: pode vir)', response: 'joui', responseLine: 'Com respeito, então. E com a katana.' },
  ],
  'aaron+beatrice': [
    { starter: 'beatrice', line: 'Aposto uma moeda que hoje você fala, bonitinho.', response: 'aaron', responseLine: '(estende a mão aberta e espera a moeda)' },
    { starter: 'aaron', line: '(vira a moeda dela: cara dos dois lados)', response: 'beatrice', responseLine: 'E ainda conta o meu segredo. Sem dizer um pio.' },
  ],
  'aaron+ivete': [
    { starter: 'ivete', line: 'Tira esse capuz, homem. Deixa eu ver se tu comeu.', response: 'aaron', responseLine: '(segura o capuz com as duas mãos)' },
    { starter: 'aaron', line: '(aceita o café e não tira a máscara)', response: 'ivete', responseLine: 'E vai beber por onde, criatura?' },
  ],
  'aaron+liz': [
    { starter: 'liz', line: 'Esse filtro passou do prazo há meses. Você sabe disso?', response: 'aaron', responseLine: '(troca o filtro na frente dela, olhando nos olhos)' },
    { starter: 'aaron', line: '(mostra a ela uma cicatriz e dá de ombros)', response: 'liz', responseLine: 'Quem costurou isso? Um sapateiro?' },
  ],
  'aaron+thiago': [
    { starter: 'thiago', line: 'Uma palavra para o jornal, Aaron. Uma só.', response: 'aaron', responseLine: '(devolve o bloco de notas em branco)' },
    { starter: 'aaron', line: '(aponta para o escudo e faz que sim)', response: 'thiago', responseLine: 'Vindo de você isso é um discurso.' },
  ],
  'aaron+kenan_thomas': [
    { starter: 'kenan_thomas', line: 'Eu entro com barulho, você entra sem. Fechado?', response: 'aaron', responseLine: '(ergue o polegar)' },
    { starter: 'aaron', line: '(tapa os ouvidos por cima do capuz)', response: 'kenan_thomas', responseLine: 'Ainda nem liguei o detonador.' },
  ],
  'aaron+calisto': [
    { starter: 'calisto', line: 'Vou anotar tudo o que você disser.', response: 'aaron', responseLine: '(espera. A página continua em branco)' },
    { starter: 'aaron', line: '(vira o caderno do Calisto de cabeça para cima)', response: 'calisto', responseLine: 'Eu sabia! Era um teste!' },
  ],
  'aaron+guizo': [
    { starter: 'guizo', line: 'Fala alguma coisa pro canal! Qualquer coisa, parceiro!', response: 'aaron', responseLine: '(vira a câmera para o Guizo)' },
    { starter: 'aaron', line: '(abaixa o volume da caixa de som)', response: 'guizo', responseLine: 'Ô! O silêncio não dá visualização!' },
  ],
  'aaron+artemis': [
    { starter: 'artemis', line: 'Você sabe esperar. É raro.', response: 'aaron', responseLine: '(senta no chão e espera)' },
    { starter: 'aaron', line: '(solta um fio de lã e mostra para onde foi o vento)', response: 'artemis', responseLine: 'Da esquerda. As folhas já tinham me contado.' },
  ],
  'aaron+amalia': [
    { starter: 'amalia', line: 'A minha flecha vai mais longe que o seu ferro.', response: 'aaron', responseLine: '(abre as duas tampas da luneta)' },
    { starter: 'aaron', line: '(aponta para um ponto lá no horizonte)', response: 'amalia', responseLine: 'O segundo estandarte. Visto.' },
  ],
  'aaron+sabara': [
    { starter: 'sabara', line: 'Quem anda sem barulho nesta noite sou eu.', response: 'aaron', responseLine: '(bate palma bem atrás dela)' },
    { starter: 'aaron', line: '(as lentes acendem no escuro, à altura dos olhos dela)', response: 'sabara', responseLine: 'Vermelhos também. Quase bonito.' },
  ],
  'aaron+fernando': [
    { starter: 'fernando', line: 'O Luciano gostou de você. Diz que é bom ter silêncio aqui dentro.', response: 'aaron', responseLine: '(mostra dois dedos: um aceno para cada um)' },
    { starter: 'aaron', line: '(oferece a garrafa de água)', response: 'fernando', responseLine: 'Obrigado... Era isso. Era só isso que eu precisava.' },
  ],
  'aaron+carente': [
    { starter: 'carente', line: 'Mamãe?', response: 'aaron', responseLine: '(abaixa o rifle, devagar)' },
    { starter: 'aaron', line: '(deixa uma lanterna acesa no chão e recua)', response: 'carente', responseLine: 'Mamãe...' },
  ],
};

const POOL = ['(apaga as lentes e vai embora)', '(recolhe a cápsula do chão e guarda no bolso)', '(enrola o cabo do gancho, volta por volta)', '(ergue um dedo na frente da máscara)', '(troca o carregador sem olhar)',
  '(quando a poeira baixa, não há mais ninguém ali)', '(puxa o capuz dois dedos para a frente)', '(ajoelha, confere o pulso e se levanta)', '(limpa a lente esquerda com o polegar)', '(aponta para o chão: fica)',
  '(balança a cabeça, uma vez)', '(guarda o rifle nas costas sem fazer barulho)', '(mostra a palma da mão: acabou)', '(olha para o telhado e sobe)', '(encosta a porta com cuidado ao sair)',
  '(bate duas vezes no filtro e respira)', '(espera mais um minuto, para ter certeza)', '(fecha as tampas da luneta: uma, duas)', '(olha para onde o vento foi)', '(risca um nome num papel e queima o papel)'];

const OWN = {
  arthur: ['(faz o sinal de "oi". Depois, o de "de novo")', '(ajeita o cotovelo do Arthur e aponta para o alvo)'],
  verissimo: ['(estende a mão e o levanta)', '(devolve o chapéu, limpo)'],
  arnaldo: ['(joga uma rosa de papel no palco)', '(bate palma. Duas vezes, agora)'],
  balu: ['(finalmente, silêncio)', '(põe o machado do Balu ao lado dele, com cuidado)'],
  aghata: ['(a levanta no colo, como da outra vez)', '(deixa o casaco sobre os ombros dela)'],
  kian: ['(aponta para o braço e faz que sim)', '(o mesmo braço)'],
  gal_sal: ['(aponta para a marca. Dessa vez não foi no chão)', '(guarda o gancho. Nem precisou de árvore)'],
  dalmo: ['(mostra o tamanho da distância que faltou)', '(fecha a porta. De verdade)'],
  aguiar: ['(deixa um pedaço de carne para os cachorros)', '(mostra a coleira vazia)'],
  jae: ['(o dedo na frente da máscara. Primeiro)', '(aponta para o esconderijo e faz que não)'],
  kemi: ['(recolhe a bala do balcão)', '(mostra um dedo. Foi um só)'],
  labirinto: ['(sai por cima)', '(risca o último xis)'],
  kaiser: ['(devolve o celular, desligado)', '(escreve num bilhete: "bateria")'],
  liz: ['(entrega a maleta dela, aberta no lugar certo)', '(mostra o filtro novo)'],
  carente: ['(deixa a lanterna acesa ao lado dele)', '(fica ali até a criatura dormir)'],
};

// o que cada um diz de pé diante de alguém que não vai responder
const VERSUS = {
  arthur: ['Acertei primeiro, mestre. Uma vez na vida.', '(faz o sinal de "oi" e o ajuda a levantar)'], joui: ['Uma honra, senhor. Mesmo sem palavras.', 'Eu ouvi o senhor chegar. Só no final.'], kaiser: ['Cê caiu e nem reclamou, mano.', 'Rastrear você foi mais difícil do que bater.'],
  dante: ['O silêncio também é uma resposta.', 'Fique. Eu falo por nós dois.'], erin: ['Nem um "ai"? Que sem graça!', 'Bum! ...Agora VOCÊ faz o barulho.'], aghata: ['Agora eu carrego você. Estamos quites.', 'Eu lembro do capuz. Obrigada.'], balu: ['Agora tu vai ouvir a história inteira!', 'Foi sem querer, parceiro. Tu tá bem? Pisca uma vez.'],
  carina: ['Nem a sua sombra fez barulho. A minha fez.', 'Respira. Eu só precisava passar.'], rubens: ['Nenhuma declaração. O caso fecha assim mesmo.', 'Interroguei paredes mais simpáticas.'], beatrice: ['Deu cara. Você fica devendo uma palavra.', 'O blefe perfeito: não ter rosto.'], fernando: ['Desculpa! Pisca se doeu!', 'O Luciano pediu para eu não te acordar.'],
  tristan: ['Esse filtro aguenta fumaça. Fogo, não.', 'Aprovei a máscara. Onde compra?'], ivete: ['Levanta que o café esfriou, homem.', 'Calado e teimoso. Igual ao meu filho.'], verissimo: ['Ainda somos dois, Aaron. Levante.', 'Você deixou o flanco. Em noventa e sete não deixava.'], mia: ['O Lupi sentou no seu capuz. Ele gostou.', 'Que sossego. Vou dormir aqui do lado.'],
  cristopher: ['Corta! Que presença! Nem uma fala e roubou a cena!', 'Vilão mudo é o mais difícil de derrubar.'], thiago: ['Manchete: "Atirador não comenta".', 'Eu escrevo, você confere. Pisca se estiver certo.'], liz: ['Fica deitado. E troca esse filtro.', 'Sem fratura. Você podia ter avisado que doía.'], kenan_thomas: ['Posição limpa. Boa mira, a sua.', 'Barulho resolve também, viu?'],
  mariana: ['Fôlego bom. Perna fraca.', 'Dez agachamentos com o rifle nas costas. Amanhã.'], miguel: ['Eu não vi o seu rosto, mas aposto que é bonito.', 'Um sorriso já respondia, amigo.'], arnaldo: ['E o silencioso cai em SILÊNCIO! Que classe!', 'Trinta anos e você ainda não riu. Eu não desisto.'], calisto: ['Página três: continua sem falar.', 'Eu traduzi o seu silêncio. Dizia "ai".'], calisto_enigma: ['Ele sabe de alguma coisa! Por isso não fala!', 'Quarenta anos de perguntas e me aparece um mudo.'],
  xande: ['Falou pouco, apanhou bem. Respeito.', 'Ô parça, deu bom aí debaixo dessa máscara?'], guizo: ['Primeiro convidado que não me interrompeu!', 'Vou legendar: "ai".'], lirio: ['As flores também não falam. E ouvem tudo.', 'Descanse à sombra. Ela combina com você.'], dara: ['Mostra com a mão onde dói.', 'Respiração regular. Pelo filtro, mas regular.'],
  chico: ['Rádio desligado o tempo todo? Ah, não. É ele mesmo.', 'Curti a luneta. Posso desmontar?'], morato: ['Soldado bom não precisa gritar. Mas precisa de guarda.', 'Pelos Cinco. Sem ressentimento.'], kian: ['Um parágrafo em branco. Virei a página.', 'Desta vez o braço que caiu foi o seu.'], gal_sal: ['Sem árvore, você é só um homem.', 'O ferro da corrente fala por mim.'],
  nubi: ['A pirâmide também guarda silêncio. Há mais tempo.', 'Os deuses ouviram o que você não disse.'], damir: ['Eu vi você cair antes de você subir.', 'A carta era o Eremita.'], boris: ['Homem quieto. Meu irmão ia gostar.', 'Caiu sem barulho. Educado.'], artemis: ['Caçador cansado erra o vento.', 'Boa espera. A minha foi mais longa.'],
  dalmo: ['Fala agora, neném! ...Nada? Nada mesmo?', 'De perto esse rifle é só um cabo de vassoura.'], aguiar: ['Os cachorros acharam você em dois minutos.', 'Quem cala consente. Algeme.'], jae: ['Shhh. Agora sim.', 'Eu era a sombra atrás da sua luneta.'], kemi: ['Sobrou uma bala. Fica de lembrança.', 'Homem calado é bom de balcão.'], labirinto: ['Você olhou para cima. Eu fechei o teto.', 'O silêncio daqui agora tem o seu nome.'], juan: ['Doeu e ele nem gritou. Que desperdício.', 'Me ensina a ficar quieto? Mentira.'],
  cristino: ['Cabra calado dá medo. Mas cai igual.', 'Nem uma prosa. Tá certo, tá certo.'], mosto: ['...Bom. Quieto.', 'Gostei desse.'], giovanni: ['O convidado mais educado da noite. Não disse nada.', 'Pássaro que não canta também fica na gaiola.'], cleo: ['Tem o direito de permanecer calado. Pelo visto já sabia.', 'Porte de arma? Ele nem piscou.'], tarrafa: ['Peixe também não fala. Vem na rede do mesmo jeito.', 'Esse aí nem se debateu.'], nando: ['Sem resposta? Vou considerar um sim.', 'Quanto você cobra para falar de mim?'],
  jaser: ['O medo não precisa de voz. Nem a sua máscara escondeu.', 'O culto respeita quem sabe calar.'], eloy: ['Um solo inteiro e nem uma palma?', 'Pausa também é música, tá certo.'], cindy: ['Público calado é o pior público.', 'Compasso de espera. Eu entrei antes.'], caio: ['Eu grito por nós dois!', 'Sem refrão, sem bis.'], franco: ['Afinou no silêncio. Curioso.', 'Uma corda só e acertei você.'], ale: ['Pus você no mudo.', 'Esse filtro faz um chiado bonito. Vou samplear.'], caito: ['Fala alguma coisa! Todo mundo fala alguma coisa de mim!', 'Tá. Melhor assim. Melhor quieto.'],
  raziel: ['Nem implorou. Isso eu respeito.', 'Sangue velho. Paciente.'], sabara: ['O meu silêncio tem mais séculos.', 'Boa palma. Eu respondo com a faca.'], alvira: ['Já vi mudos virarem reis. Você, não.', 'Durma. A noite fala por você.'], velisar: ['Modos impecáveis. Conversa, péssima.', 'Cavalheiros anunciam a chegada.'], zefero: ['Achei você pelo chiado da máscara.', 'O caçador também tem cheiro.'], damir_hexatombe: ['Você calou o que sabia. Eu também. Olha onde deu.', 'Silêncio também é culpa, meu velho.'],
  bran: ['Cumpriu a guarda até cair. Honrado.', 'Descanse. A minha muralha cuida daqui.'], mael: ['Que arma. Me deixa ver o ferrolho?', 'Aço bom, trava boa, dono teimoso.'], gwayne: ['O lobo ouviu você. Só ele.', 'Boa posição. A minha era a melhor.'], zuri: ['Li o seu passo, não a sua voz.', 'Três marcas de análise. Nenhuma palavra.'], eileen: ['Pisca se a poção ficou forte demais!', 'Fumaça contra fumaça! Eu tinha o pote maior!'], maedb: ['Rainha nenhuma tolera quem não responde.', 'Ajoelhado. Isso eu entendo como sim.'], fergus: ['Há! Um brinde ao que não reclamou!', 'Homem de poucas palavras e bom queixo.'], marban: ['A mata fala baixo, também.', 'Descansa na raiz.'], aed: ['O fogo falou primeiro.', 'Não gritou. Nem com a brasa no casaco.'],
  cascadia: ['Sentinela abatida.', 'Roma também usava homens sem nome.'], cornelius: ['Registrado: não informou nome nem posto.', 'Disciplina exemplar. Guarda, nem tanto.'], karise: ['Você ouviu tudo, menos o meu passo.', 'A dança também não tem palavras.'], marcellus: ['Lutou como soldado. Caiu como soldado.', 'Eu o saúdo.'], celestine: ['Eu cantei. Você não acompanhou.', 'Nem a dor arrancou um som. Inspirador.'], amalia: ['Eu disse que ia mais longe.', 'Segundo estandarte. Alvo no chão.'], faustus: ['Sem último desejo? Que prático.', 'Preencho por você: "rendo-me".'], marius: ['Bati até ouvir alguma coisa. Foi o chão.', 'Levante. Você é dos bons.'], remus: ['Presa quieta. Presa boa.', 'Farejei a borracha de longe.'], veritus: ['A calamidade também chega sem avisar.', 'Até o silêncio se curva.'], nero: ['Nem uma palma para o imperador?', 'Queimei a sua torre. Não havia torre? Pena.'], gaius: ['Um ator que esqueceu as falas!', 'Palco grande demais para um figurante.'],
  ferreiro: ['Cano reto. Quem fez isso sabia o que fazia.', 'Ferro bom não precisa falar.'], o_diabo: ['Ele nem quis ouvir a proposta. Ninguém faz isso.', 'Silêncio não é recusa. Eu li o contrato.'], magistrada: ['O réu permaneceu calado. Sentença mantida.', 'Eu vi este tiro antes de ele sair.'], deus_morte: ['O fim não faz barulho.', 'Você já sabia o caminho.'], diabo: ['Nem uma súplica.', 'Curve-se em silêncio, então.'],
  minerador: ['Contei a melhor da mina e nada! NADA!', 'Lá embaixo eu também ficava dias sem falar.'], porteiro: ['Sem senha, sem entrada.', 'Nome? ...Nome? ...Próximo.'], doutor: ['Diga trinta e três. Não? Então é grave.', 'O paciente não se queixa. Os melhores não se queixam.'],
  estrangeiro: ['Você não transmite nada. Eu não gosto disso.', 'Canal vazio. Desligo.'], amigo: ['...ele não brinca... ele só olha...', '...moço da máscara... dormiu...'], carnical: ['(morde o filtro e cospe)', '(a espiral para. Escuta. Segue)'], degolificada: ['(inclina a cabeça: outro que não fala)', '(o pescoço chia, no ritmo do filtro)'], espreitador: ['(fecha a porta do armário sem ranger)', '(o olho da boca pisca para as lentes)'],
  quibungo: ['(mastiga a alça de couro)', '(a boca das costas ronca)'], succ: ['(o funil suga a fumaça da cápsula)', '(guarda as lentes no fundo do poço)'], carente: ['(põe a máscara de gás e olha pelos vidros vermelhos) Mamãe?', '(dorme em cima do capuz)'],
};

const seed = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const FORMAS = ['deus_morte', 'diabo']; // contra elas ele usa o gesto da ficha base
export const VICTORY_AARON = { aaron: {} };
for (const id of Object.keys(VERSUS)) {
  const a = seed(`aaron|${id}`) % POOL.length;
  if (!FORMAS.includes(id)) VICTORY_AARON.aaron[id] = OWN[id] || [POOL[a], POOL[(a + 1 + seed(`${id}|aaron`) % (POOL.length - 1)) % POOL.length]];
  VICTORY_AARON[id] = { aaron: VERSUS[id] };
}

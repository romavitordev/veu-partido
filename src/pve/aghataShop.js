// OUTRO LADO — o BALCÃO DA AGHATA na tela de Melhorias permanentes (pedido do dono, 2026-11-12: "a página de melhorias
// pode ter um balcão da loja dela no RPG; quem atende é a Aghata, perguntando o que ele vai querer hoje, e depois
// comentando sobre o que ele escolheu"). PROPOSTA: todas as falas (escritas no tom dela: sorri antes de cortar).
import { tl } from '../i18n/index.js';
export const AGHATA_LINES = {
  hello: [
    'Moeda eu não aceito mais pra isso. Trouxe ingredientes ritualísticos?',
    'Bem-vindo de volta. O que vai querer hoje?',
    'Ah, você sobreviveu. Que bom, eu ia sentir falta das moedas. O que vai ser?',
    'Entra, fecha a porta. O Outro Lado escuta. O que você precisa?',
    'Mais uma descida? Então vamos te deixar inteiro. O que vai querer?',
  ],
  buy: {
    vida: ['Mais vida. Escolha sensata: morto não volta pra comprar.', 'Isso aqui segura uma pancada a mais. Às vezes é a que importa.'],
    dano: ['Gostei. Quem bate mais forte termina mais cedo.', 'Dano. Ótimo. Só não corta o que não deve.'],
    defesa: ['Defesa. Você aprende rápido, ou apanhou muito.', 'Isso não impede o golpe. Só faz ele doer menos. É o melhor que eu tenho.'],
    sanidade: ['Sanidade é a moeda mais cara de todas. Esta saiu barata.', 'Cabeça no lugar. Lá embaixo ela tenta fugir.'],
    velocidade: ['Pernas mais rápidas. Fugir também é estratégia.', 'Mais rápido. A Degolificada não gosta de quem corre.'],
    recuperacao: ['Recuperar rápido é o segredo. Ninguém sai lá de baixo sem um arranhão.', 'Volta mais rápido do susto. Eu queria uma dessas pra mim.'],
    crescimento: ['Aprender mais rápido. A escola nunca te ensinou isso, né?', 'Mais experiência por inimigo. Eles vão te ensinar de graça.'],
    sorte: ['Sorte. Eu não acredito nela, mas vendo mesmo assim.', 'Mais baús bons. Se vier coisa ruim, não fui eu.'],
    ganancia: ['Ganância. Agora a gente se entende.', 'Mais moedas por descida. Eu também ganho com isso, não vou mentir.'],
    precisao: ['Precisão. Um corte bem dado vale por três.', 'Mira no ponto fraco. Todo mundo tem um.'],
    farto: ['Baús mais cheios. O Outro Lado guarda coisa boa pra quem procura.', 'Mais coisa por baú. Não me pergunta de onde vem.'],
    cacaChefe: ['Chefe também sangra. Agora sangra mais.', 'Os grandes caem do mesmo jeito. Só fazem mais barulho.'],
    colheita: ['Cada um que cai devolve um pouco de você. Não pensa muito nisso.', 'Colheita. Bonito o nome, feio o jeito.'],
    faro: ['O Outro Lado esconde o que é bom. Agora você sente o cheiro.', 'Faro. Se achar duas, uma é minha.'],
    midas: ['A febre passa. Com isto, demora mais.', 'Ouro nos dedos. Lava antes de comer.'],
    ressurreicao: ['…Você juntou tudo isso? Leva. Mas a morte cobra os juros depois.', 'Ressurreição. Eu nunca vendi uma dessas. Não desperdice.'],
    _: ['Boa escolha. Volta inteiro.'],
  },
  poor: ['Sem ingredientes, sem ritual. Procura nas gavetas e nos baús lá embaixo, e vence mais um chefe.', 'Isso pede mais ingredientes do que você tem. Personagem repetido no gacha também rende alguns.'],
  refundAsk: ['Quer desfazer tudo? Eu devolvo cada ingrediente. Aperta de novo pra confirmar.', 'Trocar de estratégia? Tudo bem, confirma que eu devolvo.'],
  refund: ['Pronto. {n} de volta. Monta algo melhor dessa vez.', 'Desfeito. {n} na sua mão. Eu gosto de quem muda de ideia.'],
  max: ['Essa já está no máximo. Nem eu consigo melhorar mais.', 'Mais que isso, só transcendendo. E eu não recomendo.'],
};

export const pickLine = (list) => tl(list[Math.floor(Math.random() * list.length)]);
export const buyLine = (id) => pickLine(AGHATA_LINES.buy[id] || AGHATA_LINES.buy._);

// a quantia muda a cada vez: a legenda mostra o número e a voz diz "tudo" (tools/voices.mjs grava assim)
export const falada = (s) => s.replace('{n}', 'Tudo');

# O Segredo na Floresta, PARTE 1: a Floresta das Aranhas

Planta da fase (Parte F do `TODO.md`). ✅ = está na wiki (episódios 3 e 8, páginas da Aracnasita e das Aranhas Desovadas). O que não
tem ✅ é PROPOSTA. **Lançada na v7.22.0.**

## Decisões do dono (2026-12-24)

- **F1. Salvar o Thiago.** Ele está preso na bolsa da aranha gigante e o jogador o tira de lá vivo. **O Cristopher não aparece**, nem o
  sacrifício dele.
- **F2. Lanterna e barulho.** Quase tudo escuro. A luz afasta as pequenas; correr, bater e pisar em teia faz barulho e chama mais. Sem
  medidor na tela: o coração e a vinheta contam.
- **F3. Duas fases separadas.** Cada uma com cartão, recorde e recompensa. A parte 1 acaba na chegada a Santo Berço e convida para a 2.
- **F4. O site avisa que a fase está em desenvolvimento** enquanto ela não sai.
- Do pedido original: noite, floresta densa, pequenas que sobem no corpo (apertar B rápido), aranhas do tamanho de gente que batem as patas no
  chão, teias que caem das árvores, chefe com QTE nas pernas e na cabeça.

## O que a série conta

- ✅ Atrás do bar Suvaco Seco, em Carpazinha, no posto em frente: um corpo, uma aranha no rosto dele e um rastro de lodo até a mata.
- ✅ Na mata: sons finos, silhuetas atrás das árvores, o lodo cada vez mais visível, um brilho vermelho.
- ✅ A Aracnasita (Morte, com Medo): colossal, patas que terminam em mãos humanas, rosto de olhos vermelhos e dentes, bolsa translúcida nas
  costas com o Thiago desacordado dentro, espiral vermelha no abdômen peludo.
- ✅ O maior perigo são as pequenas: saltam em grupo, agarram numa parte do corpo e esperam as outras.
- ✅ Acertar a espiral funciona; acertar a bolsa machuca o Thiago. Ela sente tudo o que toca a teia, mesmo cega.
- ✅ Morre com o sinalizador da Liz dentro da boca. As pequenas morrem junto e a floresta pega fogo.
- ✅ Santo Berço (ep. 8): sem trilha no começo, depois árvores curvadas em espiral, névoa cada vez mais densa, um túnel de folhas e o arco de
  madeira visto do alto, com a vila lá embaixo.

## A fase, trecho a trecho (15 a 20 minutos)

| Trecho | O que acontece | Tensão |
|---|---|---|
| 1. O posto | Cena curta: o rastro de lodo e a ligação do Thiago que ninguém atende. Pegue a lanterna. | 10% |
| 2. A trilha | Mata fechada, só a lanterna. Primeira pequena sozinha: ensina o B. Nada mais ataca se o jogador andar com calma. | 15 → 35% |
| 3. O teial | Teias no chão e entre as árvores. Pisar avisa a mata inteira. Casulos que caem. Dá para passar sem lutar. | 35 → 60% |
| 4. A clareira | Luta: duas aranhas do tamanho de gente e pequenas em grupo. Baú no fim. | 70%, depois cai |
| 5. O brilho | Silêncio total. A luz vermelha entre as árvores é a espiral dela. Ela se levanta: cena. | 20 → 100% |
| 6. A fuga | Perseguição: ela derruba árvores atrás, pequenas pulam na frente. Quem cai é apanhado, não morre na hora. | 100% |
| 7. Encurralados | O fundo do Suvaco Seco, parede dos dois lados. Segurar as pequenas até achar o sinalizador da Liz. | 85% |
| 8. O duelo | A Aracnasita, com o Thiago na bolsa. | sobe e desce |
| 9. A manhã | A mata em chamas atrás, o Thiago de pé. O caminho em espiral, a névoa, o túnel e o arco: SANTO BERÇO. Tela "PARTE 2". | 0% |

A curva sobe em dente de serra: depois de cada pico há um respiro, senão o medo cansa.

## Lanterna e barulho

- **Lanterna:** cone de luz para onde o personagem olha. Pequenas dentro da luz recuam; as que estão fora chegam mais perto. Ela falha por
  1 a 2 s quando a tensão está alta, nunca durante um aviso de golpe.
- **Barulho:** andar 0, correr médio, bater alto, teia pisada muito alto. Baixa sozinho em uns 6 s parado ou andando.
- **O que ele chama:** baixo, silhuetas longe; médio, 2 ou 3 pequenas pelas costas; alto, um grupo e uma grande.
- **Como o jogador percebe:** vinheta de galhos que vai virando teia, coração, sons finos do lado de onde elas vêm. Sem barra.
- **A regra que segura tudo:** quem joga com calma quase não luta. Quem corre luta muito, mas não perde a fase por isso.

**A lanterna mede a cena** (`FL.light` em `src/pve/floresta.js`): `mede(p)` acha quantos metros há até a primeira coisa na frente do facho, e a força
cai de perto e sobe de longe (1x a 7,5 m, entre 0,17x e 1,3x). Assim a parede a um palmo não estoura e o fundo da trilha aparece.

**O som tem lugar** (`SPATIAL` em `src/audio/acoustics.js`): perde o brilho com a distância, atrás da câmera e do outro lado da parede do bar
(`audio.paredes`). A mata é quase seca; a sala do bar tem eco próprio (`floresta_bar`).

**A pata na porta** (`Pata` em `src/pve/florestaPatio.js`, PROPOSTA): 3 s depois de pegar a munição, a perna dela entra pela porta do bar, até três vezes.
Marca o chão por 1,05 s, crava e fica presa 0,85 s; bater a menos de 2 m manda a pata embora (+25 XP). No primeiro golpe a câmera se vira para a porta.

**A perseguição**: ela atira teia de até 18 m e corre 22% mais quando fica a mais de 9 m, para nunca deixar a corrida vazia.

## Os inimigos

1. **Aranha Desovada (pequena).** Mãozinhas no lugar das patas ✅. Salta e se agarra. Cada uma deixa o passo mais lento e tira um pouco de
   vida; com três o personagem ajoelha. **B rápido** arranca. Quem está do lado também tira batendo. Vira poça de lodo ao morrer ✅.
2. **Aranha adulta (do tamanho de gente).** Levanta as patas da frente e bate no chão: marca no chão antes, pular ou esquivar. Solta teia que
   prende os pés.
3. **Casulo.** Cai da árvore quando o barulho está alto; sombra no chão antes. Alguns têm espólio, um tem uma pessoa (tarefa secundária).
4. **A Aracnasita.** Abaixo.

Quantas ao mesmo tempo: 6 pequenas no Fácil a 14 no Aniquilação, metade disso no celular. O enxame de fundo é só desenho, em malha instanciada.

## O duelo

- **Fase 1, as pernas.** Ela investe mordendo. Quem esquiva para o lado vê a pata cravada: **aviso de botão**, e o golpe derruba a pata. Três
  patas e ela cai.
- **Fase 2, a cabeça.** Caída ou depois de errar a mordida, a cabeça fica baixa: aí ela leva dano de verdade. A espiral no abdômen vale para
  quem luta de longe.
- **O Thiago.** A bolsa fica entre a cabeça e a espiral. Golpe ali não fere a aranha: fere ele. O corpo dele se mexe e a luz da bolsa fica
  mais fraca, sem barra na tela. Se ele morrer, a fase termina com outra cena, e não com derrota.
- **Teia.** Cobre partes da arena. Quem pisa é sentido e vira alvo, mesmo com ela cega.
- **O fim.** Com pouca vida ela abre a boca para gritar: é a hora do sinalizador. **Primeiro rasgar a bolsa e puxar o Thiago**, depois atirar.
  Quem atira antes vence, mas perde o Thiago. As pequenas morrem junto ✅.

Conquistas propostas: *Ainda respirava* (salvar o Thiago), *Pé leve* (passar o teial sem tocar em teia), *Aracnofobia* (nenhuma pequena agarrada
a fase toda).

## Cuidados

- **Medo de aranha:** opção em ACESSIBILIDADE que troca as pequenas por bolas de lodo sem patas. Fazer junto, não depois.
- **Tela:** nada pisca mais de 2 vezes por segundo; com efeitos reduzidos, a vinheta não respira. No escuro, o contorno dos inimigos e os
  avisos no chão continuam legíveis.
- **Online:** barulho, lanterna e agarradas entram na simulação (iguais nos dois lados). Vinheta, galhos e sons são só de cada tela.
- **B** (golpe físico; L no teclado, ○ no toque): com aranha no corpo ele arranca, e volta a bater quando a última cai. A esquiva também serve. O botão fica grande na tela enquanto houver aranha agarrada.

## Ordem de construção

1. [x] A tensão reutilizável (`src/pve/tensao.js`), já no Labirinto.
2. [x] Trilha e teial em blocos, com lanterna e barulho, para jogar e acertar o ritmo antes da arte.
3. [x] Aranha Desovada: modelo (Blender aberto, com as skills e as artes), agarrar e arrancar.
4. [x] Aranha adulta e casulos. Clareira completa.
5. [x] Aracnasita: modelo, cena do brilho, perseguição.
6. [x] Encurralados, duelo e finais.
7. [x] O caminho em espiral, o arco e a ligação com a parte 2. Cartão, tarefas, conquistas, vozes, 13 idiomas.
8. [x] Mata final no Blender (headless), desempenho no celular, dupla e online, balanço.
9. [ ] A Aracnasita no modo de luta.

Referências: "Arte da Aracnasita no Livro de Regras", "Equipe E encontrando Aracnasita em OSNF Parte 1", "Documento sobre Aranha Preta",
"Miniatura Aracnasita em Vendeta Oculta 2" e "Arte Aranha Desovada no Livro de Regras", todas na wiki.

# Handoff para o Claude — Santo Berço (Ato 1 e preparação do Ato 2)

Este documento e [santoBercoVillage.js](../src/pve/santoBercoVillage.js) preparam a próxima etapa de desenvolvimento. O módulo de dados/progresso está começado, mas a vila ainda não foi ligada ao jogo. Use junto com [SANTO-BERCO-FASE.md](./SANTO-BERCO-FASE.md), que é a fonte das decisões já confirmadas.

## Estado em 2026-12-13 (entregue)

- **Etapa A feita:** a pedido do dono ("o labirinto atrapalha bastante"), Jennifer e a Fazendeira ganharam um pasto
  próprio no campo plano a LESTE: vaca em `(42, -6)` (8,8 m livres, 42 m do Labirinto) e Fazendeira em `(38.4, -7.6)`.
  Junto com elas foram movidos:
  - a entrada do módulo, ao sul da vaca;
  - os baús, a miniatura e os 8 pontos das criaturas.

  Tudo está em [santoBercoFarmLayout.js](../src/pve/santoBercoFarmLayout.js) e `dungeons.js`. Conferido no jogo: as
  criaturas alcançam a vaca e a câmera fica no aberto.
- **Etapa B feita** ([vila.js](../src/pve/vila.js), [vilaInteriors.js](../src/pve/vilaInteriors.js), `Dungeon.startVila`):
  - a última fala da Fazendeira escurece a tela e o Campo volta de dia (`santo_berco_campo`): sem ondas, dano ou
    cronômetro; checkpoint `part: 'vila'` para continuar ali.
  - Pedido do dono: os interiores são **mapas à parte** (o grupo é levado ao interior por "Entrar na …"):
    - na **Ferraria** fica o Ferreiro;
    - na **Taverna** ficam o Minerador e as **melhorias**: os três pratos da D16 no balcão, uma vez cada, guardados
      em `attempt.santoBercoFood`. São de graça por ora, porque os favores da D29 seguem em aberto, e o efeito ainda
      não existe porque as Minas não existem.
  - O Doutor fica na porta do consultório e cura uma vez.
  - As portas de passagem têm um círculo de luz no chão (dourado no caminho da história).
  - A Taverna avisa que dá para comprar os pratos.
  - "Partir para as Minas" com o Minerador encerra a fase: o Ato 2 é o próximo passo.
  - `SANTO_BERCO_SERVICES` continua como catálogo; a lógica ativa está em `vila.js`.
- **Correção junto:** o PvE andava sempre em y = 0 no Campo (o `world.groundAt` do Dungeon escondia o do terreno);
  agora lê o terreno do cenário atual.
- **Pendente:** modelos do Minerador e do Doutor (hoje o Minerador é um boneco provisório); interiores pelo Blender;
  efeitos dos pratos e custo em favores no Ato 2.

## Objetivo do próximo trabalho

Completar o Ato 1 sem transformá-lo numa fase que termina imediatamente após a defesa da Jennifer: quando a névoa recuar, abrir uma pausa diurna e livre na vila de Santo Berço. O jogador deve poder andar, conversar com NPCs e encontrar o Minerador, seguindo o rumo para as Minas. Reposicionar Jennifer no trecho da Fazenda antes disso para um pasto mais amplo e legível, pois o ponto atual está apertado.

O escopo pedido agora é **preparação e implementação do Ato 1 restante**. Deixar o Ato 2 organizado para continuação; não tentar construir Minas, Labirinto ou caverna central como parte desse mesmo passo.

## Fonte de verdade e decisões confirmadas

- **D4:** após a noite na Fazenda, o Ferreiro manda encontrar o Minerador; o jogador explora a vila para achá-lo. O pedido explícito é deixar o jogador andar pelo mapa para explorar melhor.
- **D8:** cada região é um mapa separado, ligado por transição. Não fazer a vila inteira e as Minas num único mapa contínuo.
- **D11:** fim da Fazenda → Ferreiro; vila → Minerador na Taverna, com avisos das Minas.
- **D13:** se Jennifer morrer durante a defesa, a tentativa acaba.
- **D14:** vila de dia, sem combate; é uma pausa tranquila para andar, conversar e se preparar.
- **D15 revisada por D29:** Doutor cura de graça; trocas são por favores, não por moedas. Não introduzir economia em dinheiro na vila.
- **D16:** três pratos da Taverna têm utilidades ligadas às galerias das Minas: manteiga (esquiva contra Toupeiras/Morcegosas), água (proteção dos cristais vermelhos) e sanduíche (reduz a sucção do Succ).
- **D26:** no solo, Thiago acompanha como aliado no arco completo. A presença dele já desde a Fazenda ainda é uma decisão em aberto; não exigir esse personagem para entregar a vila livre.
- **D30:** Ato 1 começa pela Noite na Fazenda; depois dele, seguir para o Ato 2.

Consultar o fluxograma e decisões D1–D30 em [SANTO-BERCO-FASE.md](./SANTO-BERCO-FASE.md), sobretudo D4, D8, D11–D17, D26 e D29.

## Inventário do que já existe (não refazer)

- Noite na Fazenda e vila usam o cenário aberto de [santoBercoCampo.js](../src/arena/santoBercoCampo.js); há versão diurna e noturna do mesmo GLB.
- A fase `santo_berco`, ondas, Jennifer, barra/condição de derrota, Fazendeira, diálogo inicial, conselho opcional e conversa final estão em [dungeons.js](../src/pve/dungeons.js), [fazenda.js](../src/pve/fazenda.js), [Dungeon.js](../src/pve/Dungeon.js) e [scenes.js](../src/pve/scenes.js).
- As falas existentes têm chaves por idioma em `src/i18n/locales/*`; manter o sistema de localização, sem texto novo hardcoded na lógica.
- Modelos e retratos da Fazendeira, Jennifer, criaturas e Ferreiro já existem. **Não encontrei modelo/implementação do Minerador** no código atual; planejar sua criação como NPC (e futuro chefe/aliado), sem registrá-lo como selecionável por engano. Usar a documentação e referências visuais disponíveis antes de modelar.
- A conversa final atual da Fazendeira chama `finishStorm()` ao terminar. Esse é o ponto provável para trocar o encerramento imediato por transição para a vila.
- A vila ainda não tem fluxo jogável livre com NPCs/objetivos; existe como cenário e como referência de planejamento.

## Código preparatório já iniciado (intencionalmente desconectado)

[santoBercoVillage.js](../src/pve/santoBercoVillage.js) é um primeiro módulo de dados/lógica pura para a vila. Ele resolve pontos diante das fachadas usando as superfícies reais do mapa, registra a ordem de objetivos Ferreiro → Minerador → Minas e fornece helpers puros para progresso/conversas. **Ainda não** instancia NPCs, não apresenta HUD nem diálogos traduzidos, não cura/compra itens, não move o jogador e não altera a conclusão da fase. Ele não é importado por `Dungeon.js` nem por `dungeons.js`, então a gameplay atual continua inalterada.

Na próxima etapa, o Claude deve validar spawn, frentes das casas e entrada das Minas no mapa real; criar/ligar atores e cenas localizadas; depois conectar o módulo ao estado diurno de exploração e ao fluxo da Fazenda. Remover ou ajustar os anchors que não passarem na validação visual, em vez de tratar esta configuração como posição final aprovada.

## Etapa A — corrigir composição da Fazenda antes da exploração

Preparação já feita: os parâmetros atuais da defesa foram centralizados em [`santoBercoFarmLayout.js`](../src/pve/santoBercoFarmLayout.js), importados por [`fazenda.js`](../src/pve/fazenda.js). Posições, spawns, vida, corrente/estaca, anel de vida e câmeras de conversa/abertura agora têm um único ponto de edição, mantendo os valores atuais. `layoutReview.status` continua pendente; nenhuma posição nova foi escolhida sem revisão navegável/visual.

Ponto atual: `FARM.cow` está em `(-9, -17.6)` e `FARM.fazendeira` em `(-5.4, -19.6)`; a Jennifer fica entre construções e o espaço de circulação parece apertado.

1. Abrir o jogo/cenário em câmera de gameplay e conferir o chão navegável, as colisões e o enquadramento antes de escolher coordenadas. Não deduzir posição final somente olhando os valores no código.
2. Mover Jennifer para uma clareira de pasto mais larga, com espaço livre em volta para o jogador circular e para as criaturas chegarem de direções legíveis. A área deve continuar visualmente pertencendo à Fazenda e próxima o bastante do celeiro/refúgio.
3. Reposicionar a estaca, corrente, anel de vida, ponto de conversa da Fazendeira e o enquadramento da cena de abertura junto com Jennifer. Evitar que corrente, celeiro, estátuas ou sebes escondam o modelo ou a interação.
4. Recalcular os pontos de surgimento dos mobs e os limites de perseguição em relação ao novo pasto; não criar spawns dentro de obstáculos nem conduzir inimigos através das construções.
5. Preservar a regra da D13: a vaca continua sendo a presa e morrer encerra a tentativa. Não remover a defesa nem torná-la invulnerável para resolver o espaço.

**Critérios de aceite:** Jennifer e Fazendeira ficam visíveis no plano de jogo; há caminho livre em torno da vaca; interagir não exige ficar preso entre objetos; mobs alcançam a área sem atravessar paredes; HUD, anel, cena de abertura e conversas acompanham as novas posições.

## Etapa B — vila livre depois da defesa

### Fluxo pretendido

Preparação já feita: [`santoBercoVillage.js`](../src/pve/santoBercoVillage.js) segue desligado do Dungeon e descreve chaves planejadas de localização para objetivos e falas de Ferreiro, Doutor e Minerador. O Minerador está marcado como `character-pending`; isso não cria NPC, modelo, cena ou tradução. `SANTO_BERCO_SERVICES` é somente catálogo inativo: cura gratuita do Doutor conforme D29; comida da Taverna e melhoria da Ferraria indicadas com favor, ainda sem custos/regras definidos e sem lógica de compra/efeito ativa. Não integrar até as decisões em aberto serem confirmadas.

1. Terminar a última onda e continuar exigindo a conversa final já prevista com a Fazendeira. Não saltar direto para a tela de vitória.
2. A conversa conclui o momento da Fazenda e a Fazendeira encaminha o grupo ao Ferreiro. Usar uma transição/fade curta para a **versão diurna** do mapa compartilhado; trocar a fase de noite para dia é parte do avanço narrativo.
3. Devolver o controle ao jogador numa zona inicial ampla da vila. Sem ondas, inimigos, cronômetro de combate ou pressão de derrota nessa etapa. Objetivo obrigatório inicial: **“Fale com o Ferreiro”**.
4. O Ferreiro recebe o grupo na Ferraria, explica que o Minerador será o guia e atualiza o objetivo para **“Encontre o Minerador na Taverna”**. A Taverna é a localização confirmada em D11; conferir caminho e entrada com o mapa antes de fixar coordenadas.
5. Deixar o jogador explorar sem ordem obrigatória até encontrar o Minerador: visitar Doutor, Taverna e pontos de interesse, ouvir falas opcionais e preparar-se. Serviços opcionais não devem bloquear a missão.
6. Ao conversar com o Minerador, apresentar os avisos das Minas e uma confirmação/saída para a região seguinte. Fazer transição para o Ato 2 somente depois da interação/ação de partida; não iniciar automaticamente ao entrar na Taverna.

### Reposicionar Jennifer no contexto da vila

A Jennifer não deve continuar ocupando o ponto congestionado só para manter a continuidade espacial. Após a defesa, colocá-la em espaço aberto e seguro da Fazenda, cuidada pela Fazendeira; na vila, usar fala/referência a ela ou uma cena curta de despedida se o mapa comportar. Não levar a vaca para a praça nem bloqueá-la no caminho do jogador. Não inventar cura especial: cristal verde na graphic novel está documentado como referência, mas não foi confirmado como evento desta adaptação.

### NPCs e diálogos: plano de conteúdo

Falas novas abaixo são **rascunhos para implementação, não citações canônicas**. Preservar o tom curto e rabugento da Fazendeira; evitar inventar eventos/biografia. Usar caixas de diálogo existentes, sem outros HUDs sobrepostos enquanto há conversa.

| Local/personagem | Função | Intenção das falas |
|---|---|---|
| Fazenda — Fazendeira | fechar a defesa e apontar ao Ferreiro | reconhecer que Jennifer está viva; pedir para falar com o Ferreiro; continuar disponível com comentário opcional sobre a fazenda |
| Ferraria — Ferreiro | direcionar à Taverna/Minerador | reconhecer a noite; dizer que o Minerador será o guia; dar o contexto mínimo de que a saída para as Minas fica a oeste |
| Casa do Doutor — Doutor | serviço opcional | agradecer a defesa e curar gratuitamente; uma fala curta sobre cristal verde/estado da vila |
| Taverna — Minerador | concluir exploração e abrir Ato 2 | avisar dos perigos por galeria; explicar que vai guiar o grupo; pergunta/ação clara para partir |
| Taverna — atendente/moradores | ambiente opcional | uma ou duas falas, sem missões obrigatórias nem novo arco inventado |
| Bosque, Hotel e Labirinto | ambientação | pequenos comentários opcionais; não iniciar combate ou Ato 3 por visitar esses lugares |

Rascunho-base de encadeamento, adaptar ao diálogo já existente e traduzir para todos os idiomas suportados:

- **Fazendeira:** “A névoa recuou. A Pequenina fica comigo. O Ferreiro está na ferraria — vá falar com ele.”
- **Ferreiro:** “O Minerador conhece a caverna. Procure-o na Taverna; quando estiver pronto, ele leva vocês até a entrada.”
- **Doutor:** “Vocês ajudaram a Fazenda. Venha, deixe-me cuidar desses ferimentos. Não vou cobrar por isso.”
- **Minerador:** introduzir sucintamente os cristais verde/vermelho/azul e perguntar se o jogador está pronto para descer.

Essas frases são propostas. A revisão de português, os nomes e a ordem das falas devem respeitar `SPEAKERS`, `SCENES` e as traduções existentes.

### Serviços e progressão leve

- Doutor: cura gratuita uma vez ao visitar, sem conceder vida acima do máximo.
- Taverna: manteiga na manteiga, água na água e sanduíche no sanduíche; escolher/consumir cada prato no máximo uma vez antes das Minas, com efeitos D16 e duração até o fim delas.
- Ferraria: melhoria opcional paga por favores (D29). A fórmula e os custos continuam em aberto no documento de fase; propor números simples ligados ao desempenho na defesa e apresentar o custo/efeito antes da compra. Sem moedas como moeda local.
- Evitar loot/baús aleatórios na vila por enquanto: D29 dá preferência a favores e o passeio é uma pausa narrativa, não outra fase de farm.

### Critérios de aceite da vila

- A conversa final da defesa leva, com fade, à versão diurna e devolve movimento/câmera ao jogador.
- Caminhar por ruas e pontos de interesse não começa combate, não perde vida e não ativa acidentalmente a transição às Minas.
- O objetivo/seta conduz primeiro ao Ferreiro e, depois da conversa, ao Minerador; a exploração opcional não é bloqueada.
- Conversas só iniciam pelo botão de interagir e não empilham HUDs; cada fala obrigatória ocorre uma vez e as opcionais podem repetir sem reabrir progressão.
- Cura gratuita, favores e três consumíveis respeitam D15/D16/D29; estado de compras/consumo persiste até completar a fase/tentativa conforme o save existente.
- Ao partir, fade e spawn point colocam o grupo na entrada correta do Ato 2, sem perder os aliados ou estado da tentativa.
- Em coop, ambos os jogadores são movidos juntos; em solo, não depender do modelo futuro de Thiago para concluir a vila.

## Etapa C — preparar Ato 2 sem implementá-lo junto

O roteiro confirmado é D3/D8/D10/D11/D17: entrada/escada com névoa e luz do capacete do Minerador → galeria verde (Toupeiras/Morcegosas; cristal cura e causa tontura) → galeria vermelha (Labra e calor) → galeria azul (Succ e sucção) → Porta do Símbolo → cristais pretos; o Minerador trai o grupo e é o chefe do ato; Porteiro revela a verdade e ajuda a abrir a Porta. Mapas separados com fade, não um cenário contínuo.

Organizar o Ato 2 como entregável seguinte e inventariar antes de codar: mapas/GLBs disponíveis, modelos de Toupeira/Morcegosa/Labra/Succ/Minerador/Porteiro, efeitos dos cristais, regras dos consumíveis, checkpoints/resume entre partes, falas em todos os idiomas e comportamento solo/coop. Não fechar as propostas abertas das galerias nem a luta do Porteiro sem registrar claramente o que foi confirmado e o que continua proposta.

## Mapa de integração para a próxima implementação

Este mapa identifica pontos de encaixe; **não é uma autorização para ativar a vila agora**.

1. **Fecho da Fazenda:** `Dungeon.onWaveCleared` (`src/pve/Dungeon.js`) chama `FarmAct.awaitEnd`; depois da conversa final, o callback atual chama `finishStorm()` e encerra a tentativa. A futura exploração diurna precisa entrar nesse limite narrativo (depois da conversa e antes do encerramento), mantendo o comportamento atual enquanto a integração estiver desligada.
2. **Cena e interação:** preservar o sistema de dados `SCENES`/`SPEAKERS` em [`scenes.js`](../src/pve/scenes.js), as chaves `scene.*` nas 13 localidades e o acionamento explícito pelo sistema de interação (`Dungeon.talkTo`). As falas novas não devem ser disparadas só por entrar na vila.
3. **Estado da vila:** usar [`santoBercoVillage.js`](../src/pve/santoBercoVillage.js) como descrição/progresso puro. A futura integração deverá decidir onde guardar o progresso durante a tentativa, atualizar objetivo/seta após cada fala e permitir visitas opcionais sem bloquear a rota Ferreiro → Minerador → Minas.
4. **Mapa diurno:** reutilizar `santo_berco_campo` e seus anchors de fachada. O módulo já deriva pontos a partir de [`santoBercoCampo.js`](../src/arena/santoBercoCampo.js); validar spawn, colisão, acessibilidade e lado correto das fachadas antes de materializar atores.
5. **Saída para as Minas:** D8 pede regiões separadas e transição com fade. Implementar a troca de arena somente quando o mapa/arena das Minas e seus pontos de entrada estiverem definidos; não transformar a boca da caverna atual em transição automática durante a preparação.
6. **Solo e coop:** a conclusão atual da cena final tem um caminho especial para rede (`this.net` termina sem conversa). A vila precisa de decisão explícita para solo, coop local e rede antes de reutilizar esse caminho; não presumir que um ator futuro, como Thiago, existe.
7. **Serviços:** manter `SANTO_BERCO_SERVICES.active === false`. Cura do Doutor é gratuita (D29); efeitos dos pratos seguem D16; valores de favores e custo da Ferraria continuam pendentes. Não conectar HUD de compra, save, inventário ou modificadores antes das regras econômicas serem definidas.

### Chaves planejadas de conteúdo

Contrato atual do módulo preparatório (IDs de cena e loc keys abaixo ainda **não** estão em `SCENES` nem nas traduções):

| Conteúdo | Speaker key | Scene ID | Chaves de fala | Objetivo/localização |
|---|---|---|---|---|
| Ferreiro | `npc.ferreiro` | `santo_berco_vila_ferreiro` | `scene.santo_berco_vila_ferreiro.1–2` | `task.santo_berco_vila.talk_ferreiro` → Ferraria |
| Doutor | `npc.doutor` | `santo_berco_vila_doutor` | `scene.santo_berco_vila_doutor.1–2` | serviço opcional; sem objetivo obrigatório |
| Minerador | `npc.minerador` | `santo_berco_vila_minerador` | `scene.santo_berco_vila_minerador.1–2` | `task.santo_berco_vila.find_minerador` → Taverna; ator/personagem pendente |
| Partida | — | — | — | `task.santo_berco_vila.ready_for_mines` → entrada das Minas |

Ao implementar, confirmar com o sistema de localização se intervalos `.1–2` serão IDs literais independentes; não cadastrar chaves com intervalo literal. Completar todas as localidades existentes e adicionar nomes de speaker em `SPEAKERS` antes de inserir atores/cenas. Estas chaves são identificadores de conteúdo, não texto aprovado: revisar as falas com o dono.

## Inventário preparatório do Ato 2 (checagem do código atual)

| Peça | Existe hoje | Falta para o Ato 2 |
|---|---|---|
| Praça/vila e Campo aberto | Arenas `santo_berco`, variantes noturnas e `santo_berco_campo` em [`src/arena/index.js`](../src/arena/index.js); Campo tem casas, entrada de caverna e versão dia/noite. | Não há arenas próprias das galerias, Porta/minas ou bunker identificadas no registro de arenas. Separar mapas como D8 exige novos layouts/entradas. |
| Fazenda/Ato 1 | `santo_berco`, ondas e `FarmAct` implementados em [`dungeons.js`](../src/pve/dungeons.js) e [`fazenda.js`](../src/pve/fazenda.js); Fazendeira tem ator/modelo. | Perseguição, sirene, refúgio no celeiro e integração da vila seguem TODO. |
| Diálogo | [`scenes.js`](../src/pve/scenes.js) e localizações já sustentam abertura, conselho, fim e fala recorrente da Fazendeira; há 13 arquivos de idioma. | No código, `SPEAKERS` de Santo Berço só registra a Fazendeira. Ferreiro, Doutor, Minerador, Porteiro, Kenan e registros do bunker ainda precisam de conteúdo/atores, conforme cada parte for produzida. |
| Personagens/minas | Ferreiro existe como personagem jogável e o modelo da Fazendeira existe. | A Toupeira de Lodo ganhou classe de combate e modelo procedural provisório em v6.9.5; falta substituir por arte/GLB final. Ainda não há implementação específica para NPC Minerador, Doutor, Porteiro, Morcegosas, Labra ou Succ. Tratar cada um como trabalho separado, sem reaproveitar silenciosamente outro modelo. |
| Sistemas de fase | [`Dungeon.js`](../src/pve/Dungeon.js) já tem ondas, encontros, fim de fase e retomada geral de tentativa; [`dungeons.js`](../src/pve/dungeons.js) descreve módulos de rota. | Ato 2 ainda não possui módulos de galerias, estados ambientais, aliado Minerador, enigma da Porta, chefe Minerador ou checkpoint entre atos registrado como implementação Santo Berço. Planejar cada um conforme D3/D17–D20 e política de retomada D1. |
| Serviços e favores | O módulo preparatório enumera Doutor/Taverna/Ferraria, sem ativação. | Persistência de usos até o fim das Minas, origem/saldo de favores e custo da melhoria continuam sem implementação; custo não deve ser inferido das antigas referências a moedas (D29 revisa para favores). |

Esta é uma leitura de presença no código, não uma decisão sobre recortar conteúdo canônico. A especificação narrativa e as decisões continuam em [`SANTO-BERCO-FASE.md`](./SANTO-BERCO-FASE.md); quando o inventário mudar, atualizar esta tabela para não duplicar assets ou sistemas.

## Ordem de trabalho para o Claude

1. Ler este handoff, [SANTO-BERCO-FASE.md](./SANTO-BERCO-FASE.md), [fazenda.js](../src/pve/fazenda.js), [Dungeon.js](../src/pve/Dungeon.js), [dungeons.js](../src/pve/dungeons.js), [scenes.js](../src/pve/scenes.js) e a configuração do mapa.
2. Fazer a revisão visual/navegação da Fazenda e selecionar/validar a nova área ampla para Jennifer.
3. Implementar e verificar apenas a mudança de composição/posição da Fazenda.
4. Construir o estado de vila livre diurna reaproveitando o mapa, integrar transição e objetivo, NPCs e interações.
5. Implementar cura, favores e comida só no limite aprovado acima; todas as falas nos arquivos de localização.
6. Marcar em TODO o que foi feito e o que ficou pendente; atualizar este documento se uma proposta virar decisão confirmada.
7. Tratar o Ato 2 como próxima etapa, não inflar a primeira entrega com cenas/mapas que ainda não existem.

## Fora do escopo deste handoff

- Construir já as Minas, o Labirinto, o bunker, a caverna central ou o final do Parasita.
- Começar o Ato 2 automaticamente ao fim da última onda, sem pausa explorável.
- Alterar as regras de combate da Jennifer, transformar a Fazendeira em personagem jogável ou acrescentar inimigos à vila diurna.
- Definir como fatos as propostas de diálogo, custos, posição exata no mapa, número de atos ou presença de Thiago antes de o usuário confirmar.

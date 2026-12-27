# Registro administrativo de alterações

## v7.28.0 — Não Deixa Cair

- Pedidos do dono (2026-12-27): "Pode começar" (Perfil), "Sim e teste se A Vigília fantasiada também para de se transformar, como os Mascarados" e "finalize e já lance a versão".
- Perfil: `src/game/stats.js` (gravação `arena_perfil`, só no aparelho) e `src/ui/ProfileScreen.js`. CPU contra CPU e quem assiste não contam; treino e Outro Lado somam só tempo. Conferido em luta, equipe, torneio, fase e online (dois jogos ligados no mesmo computador).
- Desafios: `src/game/comboChallenge.js` (regras e a mão da demonstração), `src/ui/ChallengePanel.js`, `src/config/comboChallenges.js` (gerado). `npm run desafios` procura as sequências jogando de verdade com três tempos de reação; `npm run desafios -- --conferir` repete todas depois de mudar um kit.
- Vigília fantasiada: as nove versões passaram de `skin()` para `mascarado()` em `selectableForms.js`, com linhas próprias em `balance.js`. Substitui o pedido de 2026-11-28 (skin com o kit do personagem). O personagem comum continua se transformando.
- Balanço medido (44 a 64 lutas): Eileen 48%, Zuri 52%, Maedb 55%, Fergus 56%. Mael (36%), Bran (61%) e Gwayne (36%) tiveram um último ajuste, sem nova medida; Aed e Marban (38%) também foram ajustados e não medidos de novo.
- O smoke pegou um defeito antes do envio: a estatística do Perfil derrubava a fase aberta sem passar pelo menu. Corrigido.
- Feito sem a equipe de agentes e sem o Juiz, para caber no limite semanal.

## v7.27.1 — Cada Torre, Sua Gente

- Pedidos do dono de 2026-12-26: formas que voltavam ao normal no 2º round e se transformavam de novo; lista de adversários por torre; nome do especial do Thiago (Iniciação); Thiago de OSNF luzidio.
- `maskTransform.js` devolve ao corpo de base o estado em que ele entrou na cena (antes tirava sempre a máscara). Os cinco Mascarados usam `selectable()` com `awakening: null` e a vida do personagem; linhas próprias em `balance.js`.
- `poolOf` (`towerRoster.js`): todo lutador está em uma torre, e só em uma (`tests/tower-listas.test.js`). PROPOSTA: temas, vilões por torre e `bossBuff` de 0,92 a 1,18. No Normal, só a Torre I libera lutadores.
- `forms/thiago_luzidio.js` usa o modelo da história. A Vigília fantasiada continua se transformando (pedido de 2026-11-28).

## v7.27.0 — Quem Cai, Sobe

- Pedidos do dono (2026-12-26): a Torre de vencer para liberar ("Pode fazer"), "faça os itens do TODONOW" e "faça tudo que falta e lance a versão, planeje oque cabe dentro do limite".
- Torre: regras e gravação em `src/game/towerRoster.js` (`arena_torre_elenco`), sorteio em `src/game/tower.js`, telas em `src/ui/Screens.js` e `src/ui/towerStage.js`. O cadeado vale só na Torre. Quem já tinha zerado torres ganha personagens na primeira abertura. PROPOSTA: a dificuldade de cada um, as moedas (20 a 160) e os oito títulos.
- Torre jogada do começo ao fim por script: perder, tentar de novo, zerar, desistir, save antigo, alemão, russo e celular deitado.
- Mouse preso: `src/input/mouse.js` separa o Esc do jogador do mouse que o próprio jogo soltou.
- Ferramentas: `npm run kits` (todos os golpes de todos, sem janela), `npm run balance -- <id>`, `node tools/avesso.mjs` (malha do avesso; o `build.mjs` chama sozinho).
- Defeitos achados pelo teste dos kits: `length` faltando no especial do Calisto de Enigma, clipe `dual_shoot` que não existe na Mariana, Bran errado na cena do Fergus. `tests/clipes-existem.test.js` e `tests/modelos-da-luta.test.js` não deixam voltar.
- Juiz (agente): Torre, Esc e teclas PASSAM. Depois dele: a vitória sobre o vilão do topo só mostra CONTINUAR (desistir ali jogava fora a torre zerada) e o Arnaldo, Portador, foi para o Muito Difícil, como no plano.
- Cinco modelos antigos têm pedaços do avesso (Carniçal, manto do Portador do Trono, marionete, coração do Santo e o Carniçal das salas); no jogo, com o contorno, não se vê diferença. O `build.mjs` agora vira sozinho quando gera.
- Pedido do dono depois do primeiro envio: "Faça mais coisas e lance nessa mesma versao". O commit `3954b7e8` levou a primeira parte ao site; os aplicativos só foram gerados no envio final, com a tag v7.27.0 movida para ele.
- Escarlata (Couraças): modelo do zero pelo Blender (`tools/blender/char_escarlata.py`, 102 mil triângulos), kit em `src/combat/couracasPowers.js`, especial em `src/combat/specials/couracasSpecials.js`. PROPOSTA: altura de 1,75 m e o que o código marca. Ana, Argano, Chispa e Torvo ainda faltam.
- Balanço (CPU × CPU): Calisto 8% → 52% (64 lutas), Calisto de Enigma 70% → 45%. `balanceOf` ignorava a linha própria de quem é versão de outro (Calisto de Enigma e Thiago de Iniciação): consertado, com `tests/balance-linhas.test.js`.
- Som: `src/pve/eco.js` troca o eco pelo lugar e usa as paredes do cenário. Torre: com o armazenamento cheio, o liberado vale até fechar o jogo.
- Conferido: 339 testes, check, build e smoke. Não testado: celular de verdade, controle físico e dois computadores.

## v7.26.0 — Badala o Sino

- Pedidos do dono (2026-12-26): "siga o TODONOW", "veja se não tem uns mapas que já estão prontos e poderiam ser adicionados para o modo de luta" e "Só os dois fáceis".
- Cenários: `TORRE_LUTA` e `BIBLIOTECA_LUTA` em `src/arena/configs.js` (receita `fightRoom` da Mansão e do bunker, mesmos .glb das fases), com som, cor, marcas no chão e prévia. `lift` em `src/arena/roomShell.js` sobe as luminárias da Biblioteca até o forro.
- Medido nos cenários: 2 lutas de 70 s na Sala do Sino, uma de 70 s e uma de 30 s na Biblioteca (CPU contra CPU), ninguém dentro do poço nem fora da sala.
- Floresta: `src/pve/desvio.js` contorna os troncos lembrando o lado; depois de 1,6 s presa, a aranha passa por cima. 0 presas em 11.820 simulações; dupla em rede com 12.996 quadros iguais.
- Celular: as barras de transformação e de equipe cabem fora dos botões em 4 telas, 3 tamanhos e as duas mãos (`src/styles.css`, `tests/touch-botoes.test.js`).
- Couraças: pesquisa guardada em `lore/EQUIPES-HEXATOMBE.md` e ordem proposta no `TODO.md`. Nada deles no jogo ainda.
- Salvar o amigo (dono, 2026-12-26: "mudar o botao de salvar o amigo para RT porque quando tem aranhas em cima de você não da pra salvar"): `querSalvar` em `src/pve/coopRescue.js` conta a defesa e o interagir, mas não o B do controle, que é interagir e golpe juntos; a conta não olha o aparelho, para a rede não divergir. Testado no jogo com controle simulado.
- O commit `ec85814f` ("Atualização do Véu Partido", 15h24) levou a versão ao site antes do botão; o lançamento fecha por cima dele.
- Conferido: 318 testes, check, build e smoke. Não testado: celular de verdade, controle físico e dois computadores.

## v7.25.1 — Olha Pra Cima

- Pedido do dono (2026-12-26): "siga com oque faltou", as pendências da v7.25.0. Três agentes e o coordenador; o Juiz fez quatro rodadas (`docs/equipe/relatorios/2026-12-26-juiz.md`).
- Bônus contra chefes: `Marionette.hitBy` (`src/combat/npcs.js`) passa a somar `pveMods.bossDealt`; antes só os chefes `pveBoss` (Hospital) contavam, em `damage.js`. Até +27% com tudo comprado.
- Kerberos: vida base 12000 → 13440 (`src/pve/Dungeon.js`). Robô com build cheia: 5 de 6 vitórias com o bônus e a vida antiga, 2 de 3 com a nova; sem a árvore completa, nenhuma.
- Teclas 6 a 9: `src/config/controls.js`, `src/input/InputManager.js`, `Fighter.tryQuick`; em rede, 4 comandos novos no fim de `NET_ACTIONS` (os dois lados precisam da mesma versão).
- Celular: `arcos()` em `src/ui/touchControls.js` calcula os botões pelo tamanho deles, em um ou dois arcos; `tests/touch-botoes.test.js` confere 8 telas, 3 tamanhos e 0 a 9 habilidades. As falas usam a faixa livre (`touch-falas` no `styles.css`).
- Floresta: teia da fuga com 1,5 s de aviso (era 0,85) em `src/pve/florestaChefe.js`; investidas em `src/combat/{aranhaAdulta,aranhasMata}.js`; `tests/golpes-visiveis.test.js` lê também `src/combat`.
- Aghata: a voz do reembolso diz "tudo" e a legenda mostra a quantia (`falada`, em `src/pve/aghataShop.js`). 626 de 626 falas com áudio.
- Só para medir: `src/dev/coop.js` (dois jogos ligados: Floresta com 14.797 quadros e Kerberos com 8.671, iguais nos dois lados) e `src/dev/toque.js` (botões e falas).
- Conferido: 313 testes, check, build e smoke; a Floresta no Difícil do começo ao fim duas vezes com o robô; Labirinto em 45% de vitórias (96 lutas), sem ajuste. O Juiz não rejulgou o conserto das falas no celular. Não testado: celular de verdade, controle físico e dois computadores; ninguém ouviu ainda as 2 falas novas.
- Ficou anotado no `TODO.md`: aranhas que não desviam de tronco; no tamanho "grande", o especial cobre a barra de transformação ou a de equipe; em 640 px, a pausa pega 4 px da vida do adversário.

## v7.25.0 — Abre a Boca

- Pedidos do dono (2026-12-25 e 26): a reforma da Floresta das Aranhas (plano aprovado), o Kerberos, os kits do Dante e do Labirinto, os invocados, a voz da Aghata, o retrato da Aracnasita e o trabalho em equipe de agentes.
- Floresta: `src/pve/{floresta,florestaMapa,florestaCenario,florestaChefe,florestaAchados,florestaPatio,ritmo}.js`, aranhas em `src/combat/{aranhasMata,aranhaAdulta,desovada}.js`, corpo e andar em `src/models/aranhaRig.js`. Planta e regras em `docs/FLORESTA-DAS-ARANHAS.md`.
- Modelos: Aracnasita, Aranha Adulta e Desovada refeitas; do Rosto, Tecelã, Cuspideira, Prenhe e Cega novas (`tools/blender/npc_*.py`, base `aranhas_kit.py`).
- Golpes que se veem: `src/pve/golpesVisiveis.js`, ligado em todos os chefes das fases; `tests/golpes-visiveis.test.js` acusa marca no chão sem corpo.
- Kerberos (`src/combat/sertaoBeasts.js`, `src/pve/kerberosInferno.js`): cura de 120–161 para 8–14 por segundo, vida base 11000 → 12000, dano +10% a cada 25 s, conquista secreta. Robô: build cheia tira 10% em 20–32 s e venceu 3 de 6; cartas fortes sem a árvore, 0 de 7. PROPOSTA: os números, os golpes e o nome da conquista.
- Kits: `src/characters/{dante,labirinto}.js`, `src/combat/{danteAbilities,labirintoAbilities}.js`, `src/anim/labirintoClips.js`. Dante em 1.02/0.98 no `balance.js`: 47% em 64 lutas de robô (era 39%). PROPOSTA: números e comandos; os poderes seguem o cânone.
- Invocados: `src/combat/alvos.js` reparte os alvos; no 1 contra 1 nada muda.
- Vozes: `tools/voices.mjs` lê todos os formatos de fala; 624 de 624 falas com áudio. A Aghata usa uma voz só de português (a anterior era multilíngue). Ainda mudas: as 2 falas de reembolso dela, que têm número no meio.
- Idiomas: 114 textos novos em 13 línguas. O teste passou a ver frases curtas e verbos soltos, que escapavam.
- PROPOSTA (não é cânone): os fundos do bar com gerador e gasolina, a pata que entra pela porta, a Tecelã, a Cuspideira e a Prenhe.
- Equipe de agentes: `.claude/agents/`, `docs/METODOLOGIA-EQUIPE.md` e o painel LABORATÓRIO DE PRODUÇÃO (`tools/laboratorio/`), que não vai para o jogo.
- Conferido: 304 testes, check, build e smoke. O robô jogou a Floresta nas cinco dificuldades e em dupla na mesma tela, sem erro. Não testado: online, celular de verdade e controle físico; ninguém ouviu ainda as vozes regravadas.

## v7.24.3 — Agora Ela Morde

- Correção pequena, pedida pelo dono em 2026-12-25; a reforma da Floresta das Aranhas segue fora do ar.
- Causa: `AranhaAdulta` (`src/combat/aranhaAdulta.js`) herdava `pickAttack` do Zumbi de Sangue, que lê `attacks.claw`; ela não tem garra, o erro acontecia ao perseguir e o inimigo era retirado do jogo. Agora ela escolhe só a mordida.
- Teste novo em `tests/floresta.test.js`: falha na v7.24.2 e passa aqui.
- Efeito: a clareira e as caçadas ficam mais difíceis do que eram, porque a adulta agora luta de verdade.
- Conferido: 258 testes, check, build e smoke; o robô jogou da trilha ao fim no Normal, com o Arthur, sem erro (as adultas viveram mais de 25 s e morderam 6 vezes). Não testado nas outras dificuldades, online nem no celular.

## v7.24.2 — Olhos Fechados

- Pedidos do dono em 2026-12-25; a reforma da Floresta das Aranhas segue em andamento e NÃO está nesta versão.
- Dante e A Marionete: `char_dante.py` e `npc_marionette.py` escritos do zero no Blender aberto; as poses de golpe da Marionete estão em `src/combat/npcs.js` (MARIONETTE_FRAMES). `src/dev/invocacao.js` fotografa a invocação lutando.
- Sala dos armários: `teto: 5.55` em `dungeons.js`, os fios acompanham (`cables.js`) e as luzes foram refeitas (`configs.js`).
- Vozes: o edge-tts manda `xml:lang='en-US'` fixo e as vozes multilíngues liam frases curtas em inglês; `tools/falar_ptbr.py` pede pt-BR. `node tools/voices.mjs --who a,b` refaz as falas de quem se quer.
- Pele: `cloneMat` (`src/models/glbRig.js`) mantém o tratamento da pele nas formas; `Material.clone()` o perdia.
- Conferido: 257 testes, check, build e smoke; fotos em jogo do Dante, da Marionete, da sala e das formas.
- Limitação: as falas novas não foram ouvidas uma a uma. Não testado online nem no celular.

## v7.24.1 — Lado a Lado

- Dois pedidos do dono (2026-12-25), com imagem do Remus.
- Remus: `face_remus` em `src/models/textures.js` sem bigode nem sombra de barba; o modelo não mudou. Retratos refeitos (seleção e Sobre).
- Seleção: `layout()` em `src/ui/Screens.js` lê `grade` (outro bloco só na grade: Mia e Jaser) e `vaga` (lugares vazios depois do cartão: Veríssimo). A equipe da Mia não muda.
- Conferido: 257 testes, check, build e smoke; as páginas 1, 4 e 7 vistas na tela e as setas passando pelo lugar vazio.
- Limitação: não testado online nem no celular. O terceiro lugar da fileira do Jaser espera o Samuel Norte, que ainda não existe no jogo.

## v7.24.0 — No Três

- Pedidos do dono (2026-12-25): as três Espiãs em cartões diferentes, a Clarissa de Calamidade como versão da Clarissa, nove personagens refeitos do zero ("parece que você só melhorou o modelo antigo") e o braço do Fernando.
- Lutadoras: `src/characters/{clarissa,alexia,samantha,clarissa_calamidade}.js`, golpes em `src/combat/espiasPowers.js`, especiais em `src/combat/specials/espiasSpecials.js`, especial em equipe em `src/combat/equipeEspias.js`, falas em `src/config/falasEspias.js`, armas e óculos em `src/models/espiasProps.js`.
- Do cânone: o par de pistolas silenciadas, o aparelho que chama as três, o ataque em sincronia, as Uzis, a faca da Sam, o tiro nas pernas, o casaco do Tristan e a tatuagem de Amaldiçoar Tecnologia. PROPOSTA (a wiki não dá): os kits da Alexia e da Samantha, os números e as cenas dos especiais.
- Modelos refeitos do zero no Blender com `tools/blender/{corpo_lib,roupa_lib}.py`; os quatro novos usam o molde `espias_common.py`. Retratos da seleção e do Sobre refeitos.
- Seleção: o corte do título comia os acentos (`.plate .pn b` em `src/styles.css`).
- Combate: um efeito novo tira a corrida e o avanço de quem está com a perna ferida (`Fighter.js`).
- Balanço com robô contra 26 adversários (52 lutas por medição): Clarissa 58%, Samantha 48% e Clarissa de Calamidade 50%; a Alexia deu 38% e subiu mais um passo, sem medir de novo.
- Conferido: 257 testes, check, build e smoke; os quatro especiais com acerto, esquiva, ataque, defesa e interrupção; o especial em equipe com as duas Clarissas; os avisos e as falas de luta traduzidos nos 13 idiomas.
- Tamanho: `public/` foi de 174 MB (v7.23.0) para 182 MB, pelos quatro modelos novos e pelos nove refeitos.
- Limitação: não testado online nem no celular. A skin do Kaiser de Desconjuração, sem a cicatriz, fica para uma próxima versão.

## v7.23.0 — Ninguém Viu de Onde

- Pedidos do dono (2026-12-25): Nando Salles, o Aaron no espaço vazio da Ordem, o revólver do Arthur (OSNF), o especial do Arthur Cervero, a dica da aranha no corpo e remodelar quem estava há muito tempo sem atualização ("tipo o kaiser, erin, joui").
- Lutadores: `src/characters/{aaron,nando}.js`, golpes em `src/combat/{aaronPowers,nandoPowers}.js`, especiais em `src/combat/specials/{silencio,transtornadosSpecials}.js`, falas em `src/config/{falasAaron,falasNando}.js`, cabo em `src/fx/cabo.js`. As "falas" do Aaron são gestos entre parênteses.
- PROPOSTA (não é cânone): elementos, números, a Aposta Alta e Cala e Pega do Nando, o Cabo Esticado e a Cápsula de Fumaça do Aaron, as cenas dos especiais e os nomes dos especiais em equipe.
- Modelos refeitos com a biblioteca nova `tools/blender/corpo_lib.py`: Kaiser, Erin, Joui, Arnaldo, Damir, Boris, Balu, Cristopher e Fernando/Luciano (um corpo só). Texturas em `src/models/textures.js`; retratos da seleção e do Sobre refeitos.
- Armas: `src/anim/aim.js` alinha o cano com o alvo nos 32 personagens que atiram; `src/dev/gunCheck.js` mede. Especial do Arthur em `specials/eliteShot.js` e `anim/abutreClips.js`.
- Outro Lado: o Aaron não tem voz nas cenas (`src/audio/voices.js`); a fala de quem joga continua escrita.
- Compressão: 59 arquivos `.glb` exportados pelo Blender aberto tinham escapado do `npm run optimize`. O `check` agora acusa, e `tools/blender/mcp_run.py` comprime sozinho. `public/` foi de 240 MB (v7.22.0) para 174 MB.
- Conferido: 257 testes, check, build e smoke; o especial de dez personagens com acerto, esquiva, defesa e interrupção; os especiais em equipe do Aaron; a estrutura dos 59 modelos antes e depois da compressão. Balanço do Aaron com robô: 36 vitórias em 72 lutas (50%).
- Limitação: não testado online nem no celular; o especial em grupo dos Transtornados ainda usa a coreografia padrão.

## v7.22.0 — Não Corra

- Pedido do dono (2026-12-24): seguir o TODO com personagens novos, correções em Santo Berço e a fase das aranhas, e lançar. Decisões dele: salvar o Thiago, sem Cristopher e sem o sacrifício; lanterna e barulho; fases separadas.
- Fase `floresta_aranhas` (`src/pve/floresta.js`, `florestaMapa.js`, `florestaCenario.js`, `florestaChefe.js`; inimigos em `src/combat/desovada.js` e `aranhaAdulta.js`; modelos `public/npcs/{desovada,aranha_adulta,aracnasita,mata}.glb`). Retoma no pátio. Planta em `docs/FLORESTA-DAS-ARANHAS.md`.
- Lutadores: `src/characters/{giovanni,cleo,tarrafa,thiago_iniciacao}.js`, golpes em `src/combat/transtornadosPowers.js`, especiais em `src/combat/specials/transtornadosSpecials.js`, falas em `src/config/falasTranstornados.js`. Modelos feitos no Blender pelas artes oficiais (`tools/blender/char_*.py`), primeira versão.
- PROPOSTA (não é cânone): elementos e nomes dos golpes, os números, as falas, as cenas dos especiais, as aranhas adultas como inimigo comum e o Thiago dentro da bolsa.
- Santo Berço: `kenanPlays` em `Dungeon.js` e `caverna.js`; `liz|player` em `scenes.js`.
- Correção: `Dungeon.js` usava `ROSTER` sem importar. A fita da espada do Arnaldo e do Thiago não atravessa mais o cenário esticada quando o personagem muda de lugar de uma vez.
- Site: A Floresta das Aranhas deixa de ser "em desenvolvimento" e vira a fase 7; Santo Berço passa a ser a 8.
- Conferido: 255 testes, check, build e smoke; a fase inteira com robô (Normal, Difícil, Aniquilação e dupla), a retomada, o modo sem aranhas; a Caverna do começo ao fim com o Kenan e com o Tarrafa; os quatro especiais em quadros. Balanço com robô: Giovanni 41%, Cleo 44%, Tarrafa 45% e Thiago de Iniciação 44% de vitórias.
- Limitação: a Floresta não foi testada online nem no celular; a dificuldade só foi medida com robô.

## v7.21.0 — Ninguém Fica Para Trás

- Pedido do dono (2026-12-24): "Faltou o especial em equipe da equipe E".
- `config/teamLinks.js`: `as` escolhe a versão do convidado, `linkGuests`/`guestsOfTeam` listam os convidados e as versões de OSNF entram em `anchor` e na sugestão da seleção.
- `combat/equipeE.js`: armas e falas por versão. Quem escolheu a versão de Desconjuração continua com ela. A cena e as falas são PROPOSTA.
- Correção: desde a v7.8.0 (modelos sob demanda) os convidados dos especiais de grupo não eram baixados e usavam um corpo emprestado. `main.js` e `pve/flow.js` agora os pedem.
- Dev: `sendTeam()` em `src/dev/specials.js` manda a cena em quadros.
- Conferido: 255 testes, check, build e smoke; a cena com quatro equipes; uma luta em equipe pela tela de carregamento, com a Equipe E e os Mascarados.
- Limitação: não testado online nem com o especial dentro do Outro Lado; as duas falas novas não têm voz gravada.

## v7.20.1 — Sem Perder o Branco

- Dois bugs mostrados pelo dono em imagens (2026-12-24), na Caverna em dupla.
- Visão branca: `sightOf` (`src/pve/Dungeon.js`) desligava em qualquer diálogo; agora só nas cutscenes. Em dupla, o plano de conversa em tela inteira é dos dois e fica com a visão normal.
- Celas: `playSceneById(id, then, shot)` aceita a câmera da conversa; `cellShot(i)` em `src/pve/caverna.js`.
- Roteiros de teste: `celas()` e `branco()` em `src/dev/parteD.js`.
- Conferido: 254 testes, check, build e smoke; fotos das três celas em dupla e das falas com a marca, sozinho e em dupla.
- Limitação: não testado online.

## v7.20.0 — Passos Atrás de Você

- Pedidos do dono (2026-12-24): mais tensão no Labirinto, sem vulto; a Parte F começada e marcada como em desenvolvimento no site; elenco novo na tela inicial; citar os personagens refeitos.
- Tensão: `src/pve/tensao.js` (vinheta, coração, ruídos), usada por `labirinto.js`. Sons novos `rustle`, `twig` e `breath` no `AudioManager.js`.
- Tela inicial: `public/title/elenco.webp`, feita por `src/dev/titleCast.js`.
- Modelos refeitos: conferidos no git, versão por versão. O changelog já citava os nomes; o resumo do site não citava.
- EM OBRA, fora dos menus: o protótipo em blocos da Floresta das Aranhas (`src/pve/floresta.js`, `florestaMapa.js`, `src/combat/desovada.js`, fase `floresta_aranhas` com `hidden` e `dev`). Abre só no `npm run dev`, em `/?fase=floresta`, com o save travado. Planta em `docs/FLORESTA-DAS-ARANHAS.md`.
- Os textos dessa fase ficam fora da checagem de tradução enquanto a marca `dev` existir (`tools/i18n-outro-lado.mjs`).
- Conferido: 254 testes, check, build e smoke; Labirinto sozinho e em dupla sem dessincronia; tela inicial no PC; protótipo atravessado por um robô andando e correndo, sem erros.
- Limitação: os sons novos não foram ouvidos por uma pessoa; no protótipo, a corrida ainda deixa as aranhas para trás, e dupla e online não foram testados.

## v7.19.0 — Não Abra a Porta

- Fecha a Parte D do `TODO.md` ("siga o TODO", 2026-12-24) e traz o Miguel, pedido pelo dono como personagem separado do Ferreiro.
- Hotel: `src/pve/hotel.js`, salas em `hotelSalas.js`, chefe em `hotelCarente.js`. Estado em `run.santoBercoHotel`. Conquistas secretas `sb_vila_hotel` e `sb_vila_carente`.
- Carente jogável: `src/characters/carente.js`, `src/combat/carentePowers.js`, especial `naoVaiEmbora`. Miguel: `miguel.js`, `miguelPowers.js`, especial `euFaloVocesBatem`.
- Modelos feitos no Blender aberto, pelo MCP: Miguel, Hoteleiro, Carente e a criança (`tools/blender/char_*.py`). São primeiras versões, listadas no `TODO.md`.
- Correção: `hotelCarente.js` e `cavernaFights.js` se importavam em círculo. A base das lutas de chefe foi para `src/pve/bossBase.js`, que não importa as fases.
- Vozes: 479 falas em `tools/voices.mjs` (edge-tts), com vozes novas para o Hoteleiro e a criança. A lista de exceções do teste saiu.
- PROPOSTA, fora do cânone: a planta do Hotel, as falas, os números do chefe e dos dois kits, a Carência como velocidade, os especiais e os despertares.
- Balanço (CPU × CPU): Miguel 62% em 116 lutas, Carente 44% em 118. Sem ajuste eram 9% e 5%.
- Conferido: 252 testes, check, build e smoke; Hotel e chefe sozinho e em dupla na mesma tela; os três finais do Hotel; abraço com e sem escape, espelho, queda no meio do golpe e os quatro modos do especial.
- Limitação: o Hotel não foi testado em dois computadores nem em celular ou controle de verdade; as traduções novas não passaram por nativos.

## v7.18.5 — O sino não tocou

- Primeira fatia da Parte D do `TODO.md`. O dono pediu para lançar como x.x.5 e deixar o resto para depois (2026-12-24).
- A Torre: `src/pve/torreSino.js` (missão, quarto do Porteiro e alto do sino), salas novas em `vilaInteriors.js`, passagem de escada em `vila.js` e `Dungeon.enterPlace`. Conquista `sb_vila_torre`. Textos nos 13 idiomas.
- PROPOSTA, fora do cânone: a planta das duas salas, o badalo amarrado e as falas. As pistas vêm do episódio 12.
- Conferido: missão inteira sozinho e a dois (um na Torre, outro na Ferraria) sem dessincronia, com `src/dev/parteD.js` e `tower` em `src/dev/coop.js`; testes, check, build e smoke.
- Limitação: não testado em celular nem controle de verdade, nem fechando o jogo no meio da missão; as traduções novas não passaram por nativos.
- Ficou para depois: as vozes das falas da Torre (só legenda, por ora), Hotel, Hoteleiro, Carente (chefe e lutador), a cena do Kenan sobre o Miguel e a Mariana, e os finais do Deus da Morte.

## v7.18.0 — Perdidos no Labirinto

- Partes B e C do grande pedido do dono (2026-12-24), anotadas no `TODO.md`.
- Luzidio: `tools/blender/npc_luzidio.py`, `src/combat/luzidioFoe.js`, duas roupas. Labirinto: perdas por jogador, baús e espirais falsas em `src/pve/labirinto.js`.
- Bônus reunidos em `src/pve/bonuses.js` (pratos, forja, cesta, cristal); aba TAREFAS em `src/pve/runMenu.js`. A Sopa sai do favor da Fazendeira (`vila.js`).
- Mascarados: cinco versões em `selectableForms.js` e `VERSION_GROUPS`, 900 moedas cada no Outro Lado.
- PROPOSTA, fora do cânone: os números dos pratos, a Sopa na sopa, os baús e espirais falsos, o preço dos Mascarados e o parceiro poder levantar quem se perdeu três vezes.
- Conferido: testes, check, build e smoke; Labirinto e vila a dois sem dessincronia; aba TAREFAS em 844×390 e nos 13 idiomas; uma luta com cada Mascarado.
- Limitação: não testado em celular nem controle de verdade; as traduções novas não passaram por nativos; os cinco Mascarados usam o kit e o balanço do personagem de origem, sem rodada nova.

## v7.17.0 — O Trio da Floresta

- Pedido do dono (2026-12-24): o grande pedido do Outro Lado, anotado em partes no `TODO.md`, com "Já prepare umas correções e upds leves para entrar no lançamento da 7.17.0". Também o retorno sobre os modelos (Dara, Xande, Jae, Artemis, Arthur, Kian, Dalmo), a Mariana e os nomes com (OSNF).
- Lutadores novos: `mariana.js`, `arthur_osnf.js`, `joui_osnf.js`, `cesar_osnf.js` em `src/characters/`. `storyName.js` tira o "(OSNF)" das legendas das cenas.
- Correções: enxame da Eileen em área (`src/combat/bees.js`); envelhecimento dos modelos de cabelo pintado e o shader da pele perdido na cópia (`specials/ageGrab.js`); Dara antiga presa no cache (`sw.js` confere o conteúdo); tatuagem do Artemis no braço certo.
- Banho de lodo do Ferreiro em `src/combat/mudCoat.js`, usado no modo de luta e na Caverna. Interrompe com 5% da vida em dano.
- PROPOSTA, fora do cânone: números dos kits, as quatro melhorias da Aghata, as seis conquistas, a cura do Ferreiro e os prazos do Labirinto (160 a 180 s).
- Balanço (CPU × CPU, 52 lutas cada): Mariana 38%, Arthur 38%, Joui 52%, Cesar 50%. Sem ajuste eram 2%, 23%, 24% e 29%.
- Conferido: 241 testes, check, build e smoke; enxame, envelhecimento, banho de lodo, loja e os quatro kits dentro do jogo.
- Limitação: LIZ · INICIAÇÃO e LIZ · DESCONJURAÇÃO seguem com o nome antigo. O especial em equipe da Equipe E foi adiado pelo dono. Não testado: celular de verdade, controle de verdade e revisão de nativos nas traduções.

## v7.16.0 — A Equipe Kelvin

- Pedido do dono (2026-12-23): "siga o todo depois lance a versão", com a lista de correções do Estrangeiro, do Espreitador, da Mansão, do Outro Lado online, da Fazendeira e dos botões do Deus da Morte.
- Kenan: `src/characters/kenan_thomas.js`, cargas em `src/combat/kenanPowers.js`, especial `demolicaoControlada`. O id `kenan` segue sendo o companheiro da Caverna; o velho jogável é `kenan_velho`. Preço no Outro Lado: 350.
- PROPOSTA, fora do cânone: a pistola, o elemento, os nomes dos golpes e os números do Kenan; os adversários aparentados da Mansão; a tarefa das hortas.
- Golpes de direção (`ranged+forward`, `ranged+back`, `ranged+side`), aberturas de round em `src/combat/roundOpeners.js`, parentesco da Mansão em `src/pve/observados.js`, casas com entrada separada em `src/pve/casas.js`, hortas em `src/pve/hortas.js`.
- Modelos refeitos no Blender pelas artes oficiais, com peças comuns em `tools/blender/corpo_lib.py`. Cabelo do Guizo refeito depois do retorno do dono; o Aguiar também, ainda sem novo retorno.
- Balanço (CPU × CPU): Kenan 56% em 62 lutas, Estrangeiro 51% em 61, Espreitador 53% em 62.
- Falas dos poderes em 13 idiomas (`av.567` em diante) e enigmas da Esfinge em `src/i18n/riddles.js`; `node tools/i18n-poderes.mjs` lista o que falta.
- Conferido: 238 testes, check, build e smoke; Caverna no online simulado até o fim com os finais da saída e da bomba, sem diferença entre os lados.
- Limitação: quem joga O Segredo na Floresta com o Kenan ainda encontra o companheiro Kenan (no TODO). Não testado: dois computadores de verdade, celular de verdade e revisão de nativos nas traduções.

## v7.15.1 — Cada Um na Sua Língua

- Pedido do dono (2026-12-23): traduzir os avisos de dentro das fases.
- 🐞 Erro que saiu na v7.15.0: `tl` sem import em `pve/Dungeon.js` impedia a tela "Voltar à vida?" de quem joga sozinho. `tests/nomes-sem-import.test.js` acusa qualquer nome usado sem importar.
- Avisos no grupo `av.*` (566 textos em 13 idiomas), traduzidos na hora de desenhar por `tHud` (`src/i18n/index.js`). `node tools/i18n-outro-lado.mjs` lista o que falta e um teste confere, incluindo mobs e chefes em `src/combat`.
- `src/dev/avisosIdioma.js` joga as fases num idioma, mostra o que sobrou em português e mede o que estoura a tela.
- Conferido: 231 testes, build e smoke; cerca de 20 s de cada uma das sete fases em inglês; perseguição do Santo Berço no coop simulado (japonês e alemão), sem diferença entre os lados.
- Falta: umas 400 falas dos poderes dos personagens, a Esfinge e a Marionete (no TODO). Não testado: revisão de nativos nas traduções e celular de verdade.

## v7.15.0 — Ninguém Fica no Chão

- Pedido do dono (2026-12-23): "está bem dificil esse Ferreiro e Deus da morte na dificuldade Super Dificil…" e "Coloquei em ingles, mas permanece em portugues… falta suporte de idiomas ainda nesses menus."
- Ajuda dos companheiros em `pve/allyAid.js`; bombas do Kenan em `CAVERNA.bomb`; sanidade encolhida em `pve/cristalPreto.js`; fraqueza das criaturas em `combat/foeWeak.js`. O Ferreiro passou de Físico para Morte.
- Menus do Outro Lado traduzidos pelo grupo `ol.*` (689 textos em 13 idiomas); `node tools/i18n-outro-lado.mjs` lista o que falta e um teste confere.
- PROPOSTA, fora do cânone: a ajuda, as bombas na luta, a cura do lodo e todos os números.
- Robô (0,45 s de reação, nível 12, Super Difícil): Ferreiro de 9 quedas em 180 s para 0 a 1 em 89 a 106 s; Deus da Morte de 3 a 6 quedas para 2 a 3. É uma amostra pequena: ajustar jogando.
- Conferido: 229 testes, build e smoke; Caverna inteira no solo e nos três finais do coop online simulado, sem diferença entre os lados.
- Falta: traduzir os avisos e as dicas dentro das fases e do carregamento (no TODO). Não testado: dois computadores de verdade, celular de verdade e revisão de nativos nas traduções.

## v7.14.0 — O Tempo Parado

- Pedido do dono (2026-12-23): "Pisar no lodo deve tirar sanidade. A caverna com o coração deve ser maior… Deus da morte deve ter mecanicas de batalha proprias, ser bem dificil, só derrotavel com sacrificio com as bombas… ferreiro também deve ter suas mecanicas e uma armadura", mais os baús e poções por fase, o preso na cela e a câmera da Caverna.
- Golpes telegrafados e o quick time event em `pve/cavernaGolpes.js`; as duas lutas em `pve/cavernaFights.js` (números em `FERREIRO` e `DEUS`).
- Armadura do Ferreiro modelada no Blender (`npc_armadura_ferreiro.py`); sala do Santo maior (`arena_santo_berco_caverna.py`).
- Baús fixos por parte (`Dungeon.placeChests`), com os abertos guardados no "continuar"; cinco baús e frascos novos em `lootModels.js`.
- PROPOSTA, fora do cânone: a armadura, os golpes dos dois chefes e seus números, os abrigos do Tempo Parado, os baús da Caverna e o Thiago soltar o portador uma vez na fuga solo.
- Dificuldade medida com um robô que reage em 0,45 s (`src/dev/cavernaBot.js`, normal, nível 12): Ferreiro em 81 s com 2 quedas; Deus da Morte entre 90 e 183 s com 1 a 3 quedas. É uma amostra pequena: ajustar jogando.
- Conferido: 225 testes; Caverna inteira no solo com os dois portadores; coop online simulado em três roteiros, sem diferença entre os lados. 19 textos novos em 13 idiomas.
- Não testado: dois computadores de verdade, celular de verdade, tela dividida na câmera nova e revisão de nativos nas traduções.

## v7.13.1 — Lado a Lado

- Pedido do dono (2026-12-23): "Testar o coop".
- O sorteio da partida online era gasto por som, efeito, textura e pelo uuid do three: agora usam `core/localRandom.js` (e um plugin no `vite.config.js`). `tests/sorteio-local.test.js` protege a regra.
- Fala online com tempo fixo por linha (`DialogueBox.js`); memória da IA em branco durante o online (`learner.js netMemory`).
- Luz, seta, conversa e especiais do 2º jogador (`Dungeon.js eye()`, `caverna.js relight()`); as cenas da Caverna abrem com qualquer um dos dois.
- PROPOSTA, fora do cânone: a marca do Símbolo passa para o parceiro quando o portador vai para o caixão (`passMark`).
- Ferramenta `src/dev/coop.js`: duas cópias do jogo comparadas quadro a quadro; o Manancial e a Caverna foram jogados inteiros assim, com idioma, som e gráficos diferentes em cada lado.
- Não testado: dois computadores de verdade, o versus online e a câmera dos especiais na tela do 2º jogador.

## v7.13.0 — O Coração de Santo Berço

- Pedido do dono (2026-12-23): "Agora foque em melhorar o santo berço adicionar mais partes, veja oque planejamos, veja o canone, veja oque pode melhorar e qual será a proxima parte da história."
- Ato 4 em `pve/caverna.js` e `pve/cavernaFights.js` (sete etapas, retoma por etapa); perseguição do Ato 1 (D12) em `pve/manancial.js`, com o caminho em `FARM.chase`.
- Modelos novos, primeiras versões (no TODO para polir): Kenan, Zumbi de Lodo, coração do Santo, mochila do Kenan e árvore oca; cenário `santo_berco_caverna.glb`.
- PROPOSTA, fora do cânone: a batida do coração que se pula, a raiz do corredor, os outros moradores das celas, conter sem machucar e todas as falas.
- 143 textos novos em 13 idiomas e as falas novas com voz sintética (`tools/voices.mjs`).
- Os dois atos foram jogados por roteiro no navegador (dois finais, com o jogador e com o Thiago levando o Símbolo; com e sem a Jennifer viva); 219 testes, checagem, build e smoke.
- Não testado: coop online nos atos novos e celular de verdade. As vozes não foram ouvidas uma a uma e as traduções não tiveram revisão de nativos.

## v7.12.1 — Fases de Cara Nova

- Pedido do dono (2026-12-23): "O site sobre precisa ser atualizado e algumas imagens na seleção de fases do outro lado também".
- Imagens em `public/previas/fase_<id>.webp` (960×540), refeitas com `src/dev/phaseArt.js` (`bake()`). Capturas do Sobre em `src/dev/aboutShots.js`.
- `flow.js` e `choiceScreen.js` não renderizam mais miniaturas; `dungeons.js` perdeu os campos `thumb`. O Sobre não monta mais os retratos dos chefes em WebGL.
- Um teste novo confere se toda fase tem a sua imagem.
- Vida, dano e golpes não mudaram.
- Conferido no navegador em tamanho de PC e de celular; testes, checagem, build e smoke. Não testado num celular de verdade.

## v7.12.0 — Dara e o Amigo Imaginário

- Pedido do dono (2026-12-23): "siga o TODO" (Dara) e "você esqueceu de refazer o amigo imaginario, já adicione a essa versao".
- Modelos: `tools/blender/char_dara.py` (~104 mil triângulos, acima dos 56 a 90 mil dos outros) e `char_amigo.py` (49 mil, 3 malhas). `liz_common.py` ganhou parâmetros opcionais no `LizBody`; o padrão não mudou.
- Rosto novo em `face_dara` (`src/models/textures.js`). Luzes mais baixas em `src/dev/titleCast.js`, que gera `public/title/elenco.webp`. `poseTest.js` ignora o `portrait` da ficha.
- Vida, dano e golpes não mudaram.
- Conferido: Dara em luta (submetralhadora, especial, vitória) e em 8 poses; Amigo numa luta e como chefe de Tipora; testes, checagem, build e smoke. Não medido no celular.
- A polir: mais dobras na calça da Dara e menos triângulos.

## v7.11.0 — As Feras da Ilha

- Pedido do dono (2026-12-23): "os bichos de tipora também precisam ser atualizados".
- Modelos: `tools/blender/npc_tinta_lib.py` (novo: pelo em mechas, veias, olho com raios, `juntar` para dividir materiais), `npc_javali_tinta.py`, `npc_cao_tinta.py`, `npc_cobra_tinta.py` e `npc_zumbi_tinta_lib.py` (`zumbi_tinta` = camisa, `zumbi_tinta_b` = regata, sorteados em `buildInkZombie`). `npc_bicho_lib.py` saiu: ninguém usava mais.
- De 16 a 23 mil triângulos e de 22 a 24 malhas por bicho. Onda com cerca de 12 bichos: 6,1 ms por quadro no PC do dono; não medido no celular.
- PROPOSTA (não está na série): os dois moradores genéricos, com roupas inspiradas nas miniaturas.
- Vida, dano e golpes não mudaram.
- Conferido: fumaça nas 7 fases e numa luta, 40 s de cada bicho andando e atacando, testes e build. A fase não foi jogada até o Amigo.

## v7.10.0 — O Bestiário Refeito

- Pedidos do dono (2026-12-23): o Estrangeiro não estava fiel às referências, faltavam as melhorias dos mobs (Sertão e Santo Berço primeiro) e "as casas parecem ter bugado em santo berço".
- Casas: `preloadPveArena` não conhecia o mapa `santo_berco_campo_noite`, devolvia nulo calado e a vila era montada com blocos. Só apareceu na v7.8.0, quando os cenários deixaram de ser todos baixados na abertura. Agora usa `arenaCfg(id)` e reclama se o mapa não existir; `tests/phase-maps.test.js` confere o .glb de todos os mapas das fases.
- Modelos: `tools/blender/npc_fera_lib.py` (novo, peças comuns), `npc_arara_lib.py`, `npc_felino_*.py`, `npc_nidere.py`, `npc_cavalo_lodo.py`, `npc_toupeira_lodo.py`, `npc_cobra_lodo.py`, `npc_vulto.py`, `npc_labra.py`, `npc_morcegosa.py`, `npc_succ.py` e `char_estrangeiro.py`. De 16 a 23 mil triângulos por mob.
- Vida, dano e golpes dos mobs não mudaram.
- O retrato do Estrangeiro na página Sobre estava corrompido desde a v7.7.0 (o arquivo tinha um pedaço de código dentro); foi refeito.
- Conferido: fumaça nas 7 fases e numa luta, 40 s de cada mob andando e atacando, testes e build. Não foi medido o desempenho com ondas cheias.

## v7.9.0 — As Três Vidas de Liz

- Pedidos do dono (2026-12-22): "siga o TODO e busque mais coisas pra resolver", "faça as outras duas skins da liz e faça o especial em equipe da equipe E" e, depois, que cada Liz tivesse o próprio kit, conforme a wiki.
- As duas Liz: `characters/liz_iniciacao.js` e `liz_desconjuracao.js`, com `combat/lizPowers.js` (vestígios), `specials/lizVersoes.js`, `config/falasLiz.js` e `models/lizVersoesProps.js`. Modelos em `tools/blender/liz_common.py`. `ownBalance` em `config/balance.js`: versão com kit próprio tem o próprio ajuste.
- PROPOSTA (não está na série): usar a Faca Sanguinária em luta, os nomes dos golpes e todos os números.
- Equipe E (`combat/equipeE.js`): usa Arthur, Kaiser e Joui com a aparência de agora, porque as versões jovens não existem. Os três sozinhos continuam sendo a Força D (`anchor` em `teamLinks.js`).
- Bug achado antes de lançar: `apply_modifiers` levava junto o ARMATURE da blusa, e ela ficava parada enquanto o corpo dobrava.
- As falas novas são só texto, sem áudio.
- Balanço (CPU contra CPU): Estrangeiro vencia 97% das lutas, Quibungo 69% e Beatrice 3% depois dos poderes novos; depois do ajuste, 54%, 57% e 55%. Guizo: 49%, sem mudança. As duas Liz ficaram no ponto do meio entre duas medições (58% e 40%; 67% e 31%), sem uma bateria própria com o valor final.

## v7.8.0 — Mais Leve e no Seu Bolso

- Lançamento preparado em 2026-12-22. Pedido do dono: "o pc se esforça muito pra um jogo web" e "é quase impossível jogar num celular" (HUD, controles, desempenho e mecânicas).
- Medido na GTX 1660 Super, 1920×1080, qualidade alta, tempo por quadro antes → depois (chamadas de desenho): Escola 8,3 → 5,1 ms (316 → 277); Santo Berço 12,5 → 5,2 ms (2629 → 212); Mansão de luta 8,3 → 4,8 ms (855 → 258); Acampamento 8,4 → 5,1 ms (1252 → 320); Mansão do Espreitador 6,4 → 5,5 ms (346 → 205). Em pixel ratio 1,5 a Escola foi de 16,0 para 5,9 ms.
- Sombra de contato: o GTAOPass saiu; `render/contactAO.js` lê a profundidade já escrita, em meia resolução, 8 amostras.
- Ritmo: `core/pacer.js` (limite de 60 por padrão, opção Limite de quadros) e `render/adaptive.js` (resolução automática, só quando não dá conta).
- Abertura: de 158 arquivos / 165 MB para 37 arquivos / 8,8 MB. Os lutadores vêm com a luta (`models/needs.js`, `ensureModels`); no PC o resto chega depois, no celular não. Retratos e prévias agora são imagens prontas (`public/retratos`, `public/previas`): **rodar `src/dev/bakeImages.js` quando um modelo mudar**.
- Celular: malhas simplificadas (`models/lite.js`) e modelos soltos entre lutas (`trimModels`).
- Bug grave: `fitLabel` entrava em laço infinito quando a letra máxima nascia abaixo de 7,5 px (tela em pé ou estreita): a página congelava ao girar o celular na luta. Já existia na v7.7.0. Agora em `ui/fitLabel.js`, com teste.
- Outro Lado no toque: antes não havia como girar a câmera, interagir, travar a mira nem abrir o mapa.
- `CameraRig.frameForThumbs` só mexe na janela da projeção; a simulação e a partida online não mudam. Celular segue SEM vibração (decisão do dono, 2026-11-15).
- Verificado: 204 testes, roteiro de fumaça (7 fases e uma luta) sem erro, telas em 640×320, 667×375, 760×350, 844×390 e em pé. Não testado: celular de verdade, online entre dois aparelhos.
- Build: `modelos` e `personagens` se importavam em círculo (já antes, sem quebrar); com `needs.js` o jogo publicado não abria. As constantes comuns foram para `config/shared.js`, os pedaços `base` e `idiomas` são novos, e o plugin `sem-circulo` (vite.config.js) para o build se voltar a acontecer. **Abrir sempre a build (`arena-dist`) antes de lançar.**
- `npm run smoke` não abre nesta máquina: `node_modules/playwright-core/lib/coreBundle.js` está com 0 bytes. O roteiro foi rodado dentro da página.

## v7.7.0 — A Mansão Endiabrada

- Lançada em 2026-12-22. Pedido do dono: legendas das fitas, falas mudas, itens do TODO, melhorar as fases do Outro Lado, o Estrangeiro e os mobs ruins, e o bug dos mobs que rastejam. Lançada com o dono ausente, a pedido dele.
- Mobs que travavam: `Marionette.held` guardava a vítima do agarrão e também dizia "pausado em cena"; agora a pausa é `frozen`. `tests/agarrao-mobs.test.js` falha no código antigo. `src/dev/mobSheet.js`: 48 s com agarrões forçados, cobra 7, Cobra de Lodo 7, Labra 6, marionete 2, todos seguindo no ataque. Bilu e Rastropoda não foram medidos. Efeito colateral: a Marionete do Dante e a Esfinge da Nubi agem depois do agarrão (um pouco mais fortes).
- Fitas: legendas condensadas, em palavras nossas, com tempo próprio por linha (`DialogueBox` `time`), nos 13 idiomas. 303 de 303 falas com voz.
- Mansão: `mansao_lib.py` + `arena_mansao.py`, mesmo mapa, portas e colisões, com malhas fundidas por cômodo (`arena_lib.finalize(cell=)`); 2,9 MB. `optimize-glb.mjs` arredonda posições a 1/1024 m e aceita `force`.
- Ferraria e Taverna: `vilaInteriors.js` com texturas em canvas, chanfro e peças torneadas; `marcenaria.mergeStatic` funde tudo por material (28 e 49 chamadas de desenho).
- Poderes (números PROPOSTA): passivas `devilWish`, `fastRegen`, `lacerate`; `bloodCurse` com `drawOut`; `shadowPortal` com `prop`. `tests/canone-poderes.test.js`.
- Balanço em CPU × CPU contra 14 adversários (cerca de 56 lutas cada, margem de uns ±13 pontos): Raziel 59%, Magistrada 55%, Quibungo 45%, Henri 39%. Dentro da faixa, sem ajuste.
- Não testado: dois controles de verdade, online entre dois computadores e celular de verdade. A licença das vozes do edge-tts continua em aberto (docs/VOZES.md).

## v7.6.0 — A Voz do Bunker

- Lançada em 2026-12-22. Pedidos do dono depois da v7.5.0: a pedra multiplicada, Liz jogável, cenas e vozes de Santo Berço, porão refeito, O Diabo/Portador como duas skins, Espreitador e Carniçal, especiais próprios, melhorias em outras fases. Lançada com o dono ausente, a pedido dele.
- Especiais (PROPOSTA): `src/combat/specials/cenaPropria.js` (base: aberturas rush/cast/zone/stance, passos no tempo, limpeza automática), `proprios.js` e `propriosVigilia.js`; auditoria em `src/dev/specials.js` (acertar, esquivar, atacar, defender).
- Liz: `liz.js`, `char_liz.py`, `lizProps.js` (as foices estavam viradas para trás), `victoryLiz.js`. Só a versão de Santo Berço; Iniciação (jaleco) e Desconjuração ficam no TODO.
- Vozes: `tools/voices.mjs` gera `public/voices` (6,4 MB); `src/audio/voices.js`. As três fitas (`tools/fitas`) são as gravações originais publicadas na wiki da série, com crédito na página Sobre; a licença delas não está escrita em lugar nenhum. Ver docs/VOZES.md.
- Torre: `arena_torre.py` refeito (570 KB → 5,5 MB), luz ambiente dobrada. `src/dev/rooms.js` fotografa as salas e confere se dá para chegar a cada porta, baú e gaveta (as 14 passam). `arena_lib.finalize` faz o UV direto na malha: de mais de 20 minutos para menos de 1.
- Economia: `tools/pve-economy.mjs` não contava os mobs das ondas; contando, as fases rendem parecido. `partBounty` em `dungeons.js` paga Santo Berço por parte (PROPOSTA).
- Balanço medido em CPU × CPU (cerca de 51 lutas por personagem, margem de ±7 pontos): O Diabo e o Portador 41% (eram 83 a 88% com o kit novo), Liz 60%, Carina 60% (era 77%), Bran 51% (era 22%), Fergus 51% (era 31%), Jaser Desassombrado 54% (era 73%), Jaser 57%, Doutor 62%, Damir 49%, Minerador 44%, Marban 43%, Thiago 43%. Artemis (65%) e Aed (entre 34% e 71%) levaram um último ajuste sem nova medição.
- Testado por roteiro (`src/dev/santoBerco.js`): Fazenda → vila → Minas → bunker → Labirinto com as moedas de cada parte, e a luta do Minerador da traição à morte, com a fúria. `src/dev/smoke.js`: as sete fases e uma luta sem erro. Não testado: dois controles de verdade e online entre dois computadores.
- Corrigido na revisão: a entrada no bunker esperava o download do cenário também no online, o que separaria as duas partidas; agora entra no mesmo quadro nos dois, como a vila.

## v7.5.0 — O Celeiro e o Preço do Símbolo

- Lançada em 2026-12-22. Pedido do dono depois da v7.4.0: "teste tudo e corrija" (4 bugs) e as frentes que sobravam de Santo Berço (Símbolo, celeiro, Explorar, Minerador em fúria).
- Correções: `Dungeon.talkTo` passa quem interagiu para `openTavern/openForge` (P2 no coop); Labirinto com `HEDGE` limitado e `pathCells` sem crescer; sebes não fecham entre o Thiago e o seguidor; tarefa principal `mainThiago` enquanto ele guia. Testes em `labirinto.test.js`.
- Símbolo (PROPOSTA): `scenes.js lineOk` com `if: 'thiagoBears'|'playerBears'`, `sceneById(..., bearer)`, `speakerOf('bearer')` → team2 com `run.simbolo === 'p2'`; `restoreSimbolo()` no bunker/Labirinto; `LAB_WHISPER` (1ª em 9 s, depois a cada 15 s); quadro final com "o preço fica para a Caverna Central".
- Celeiro (escolha do dono: junto ao pasto): `FARM.barn` em `santoBercoFarmLayout.js`, `BarnDoor` (isPrey/isHold) em `fazenda.js`, `onWaveStart` chamado pelo `Dungeon.startWave`; abriga na metade das ondas, porta = 60% da vida da Jennifer, conserto +22% segurando 1 s, `run.santoBercoDoorBroken`, `lodoFinal` solta.
- Explorar: `vila.js EXPLORE` (6), POIs de olhar `hotel/torre/estatuas` em `santoBercoVillage.js`, `run.santoBercoExplorado`, cenas `santo_berco_vila_olhar_*`.
- Minerador em fúria: `tools/blender/char_minerador_furia.py` (deriva do `char_minerador.py`, feito e conferido pelo Blender MCP), `minerador_furia.glb` (0,54 MB, meshopt), textura `face_minerador_furia`, `minas.js furyForm()` no clarão da cena da fúria e no "continuar" depois do chefe.
- 37 chaves novas em cada um dos 13 idiomas. Não testado com dois controles nem online; a luta do chefe até a fúria não foi jogada inteira (troca conferida chamando `furyForm`).

## v7.4.0 — Desafios de Santo Berço

- Lançada em 2026-12-21. Retorno do dono depois da v7.3.1: tela do Taverneiro sem abrir, forja e porta sem coop, "O Santo Berço sobreviveu" no fim do Labirinto, Labirinto fácil demais ("veja o cânone"); depois, pratos por favores, tarefas sem spoiler e mobs das Minas espaçados.
- Taverna: `pveHud` pegava `.pv-tavern` e achava a caixa da forja (`pv-tavern pv-forge`) depois de usada; seletor `.pv-tavern:not(.pv-forge)`.
- Favores (PROPOSTA): `TAVERNA_FOOD[].favor/need`, `favorDone`/`favorPaid` (aviso "NA TAVERNA"), lenha `LENHA.byDiff` 3/3/4/5/5 (`woodSpots`, `run.santoBercoLenha*`, tarefa `sb_vila_lenha`).
- Coop: `ForgeRules(rand, players)` com `who` (no máx. 2 seguidos), `pveHud.updateForge` com o dt da simulação (antes `performance.now()`, dessincronizava no online) e Esc/Enter fora no net; `DoorPuzzle({coop})` com `owner(step)` e `door.go_coop`.
- Labirinto (PROPOSTA pelo cânone do ep. 14): `LAB_DIFF` por dificuldade (normal 7×10, prazo 85 s; travessia ideal medida em 38 s), sebes vivas (`planShift`, `arena.hedges`, broto antes de fechar, a que abre não encurta o caminho), prazo `sb_lab_tempo` e estado `late` (névoa ×1,45, sebes mais rápidas, puxão mais cedo). `exitCallout: null` + `finishStorm('A CAVERNA CENTRAL')`, `wonText` antes do texto da Fazenda.
- Minas: `TRICKLE` (40% na frente, depois 1 a 1 com 2 vivos ou a cada 3,2 s até 4 vivos), `spawnQueued`.
- Testes: `labirinto.test.js` (sebes nunca desconectam), `forja.test.js` (coop). Não testado com dois controles nem online: conferido no jogo com passos forçados por script.

## v7.3.1 — Correções da Vila

- Lançada em 2026-12-21. Retorno do dono depois da v7.3.0: pretidão nos objetos, forja atropelando as falas, Taverneiro "sem diálogo" com a Jennifer morta, personagens sobrepostos nas conversas, ervas iguais em toda dificuldade.
- `glbArena.splitPieces`: copiava `attr.array` de atributos intercalados/quantizados (meshopt) e embaralhava normais; agora `getComponent` em Float32.
- Forja: cena `santo_berco_vila_ferreiro_pede` (2ª conversa, `run.santoBercoForjaPedida`), ponto `forja` (`F.spots.forja`, station com brilho), `santo_berco_vila_ferreiro_lembra`; `FORJA.intro` 3 s com contagem visível (`pveHud.updateForge` `c.count`).
- Taverneiro: com `santoBercoJenniferAlive === false`, `action` não abre a tela; cena `santo_berco_vila_taverneiro_luto` (SPEAKERS.taverneiro), `takeDish` em todos os pratos, sem a tarefa dos pratos. Antes a tela abria com tudo riscado.
- `Dungeon.stageTalk` (TALK_STAGE near 1,7 / far 3,2 / gap 1,1), chamado em `talkTo`.
- Ervas: `DOUTOR.byDiff` 4/4/6/8/8, `herbSpots` (ao lado das casas; atrás e longe acima do Normal), espalhadas a 9 m.
- `DialogueBox`: o avanço sozinho (HOLD 4,5 s) só com `{ auto: true }`; por padrão a fala espera botão/clique (pedido do dono depois do lançamento; incluído na mesma 7.3.1).
- Não testado jogando de ponta a ponta: fluxos conferidos no jogo com passos forçados por script.

## v7.3.0 — O Bunker e o Labirinto

- Lançada em 2026-12-21. Pedidos do dono: continuar Santo Berço (bunker e Labirinto), Labirinto sem mobs (o obstáculo ainda a decidir), Taverneiro modelado pelas skills com tela própria, Doutor dando o item do cânone só em troca de uma tarefa, e a melhoria de arma pelo ferreiro.
- `pve/bunker.js` e `pve/labirinto.js` (novos, `Dungeon.js` encadeia farm → vila → minas → bunker → labirinto); `tests/labirinto.test.js`. Labirinto sem `LAB.waves`/`LAB.foes`.
- Taverneiro: `tools/blender/char_taverneiro.py` (Blender MCP, gates com `bx_review`/`bx_audit`, ~51k tris), `public/models/taverneiro.glb`, `face_taverneiro`; `pveHud.openTavern` refeito (retrato de `renderPortraits`, cardápio de lousa).
- Doutor (`vila.js DOUTOR`): cura grátis abaixo de 60% de vida; cristal verde (`run.santoBercoCurativo`) só após 4 ervas (`buildHerbs`/`updateHerbs`, `run.santoBercoErvas`). Ervas = PROPOSTA.
- Forja (`pve/forja.js ForgeRules`, `pveHud.openForge`, `tests/forja.test.js`): 8 acertos antes de 3 erros → `run.santoBercoForja`, buff `minasForja` ×1,1 corpo a corpo (`minas.js applyForge`). Cânone: o Ajudante morre no ep. 9, então quem pede é o Ferreiro.
- Palco do Anfitrião: `splitStatics` só no Campo de Santo Berço (`configs.js`, `glbArena.js`).
- Não testado jogando de ponta a ponta: forja e ervas conferidas no jogo com passos forçados por script.

## v7.2.2 — Chefes com Sobrevida

- Lançada em 2026-12-21. Pedido do dono: chefes mudam pouco com a dificuldade; mais vida e uma sobrevida (armadura) no Super Difícil e na Aniquilação, fiel ao cânone e sem ficar impossível.
- `BOSS_DIFF` em `pve/dungeons.js` (PROPOSTA): hp ×1 / ×1 / ×1,05 / ×1,12 / ×1,22 e sobrevida 0 / 0 / 0 / 20% / 30%. Aplicado em `startBoss` (chefes-lutadores) e em `spawnFoe` para `BOSS_FOES` (succ, labra, mineradorChefe, quibungo).
- `Dungeon.bossLife`: armadura do Minerador (envolve `hitBy`, barra `#npcbar .armor` no HUD), Regeneração Acelerada do Quibungo (uma vez aos 30%, 4 s; golpe de Morte corta). `updateBossLife`: Frenesi de Sangue do Amigo (buff `takenMult` 1 − 0,75×sobrevida abaixo de 50%).
- Primeiros números (×1,35 e 40%) davam ao Minerador da Aniquilação mais de 14 mil de vida+armadura; reduzidos para cerca de 12 mil.
- Sobre: novidades v7.0–v7.2 e o cartão de dificuldade.
- Não testado: as lutas jogando de verdade (só golpes simulados).

## v7.2.1 — O Outro Lado Mais Difícil

- Lançada em 2026-12-21. Pedidos do dono: Thiago, Porteiro, Doutor e Minerador no Outro Lado; Minerador e Succ mais fortes; poção mais rara; criaturas mais agressivas por dificuldade; duelo do Thiago mais rápido; kits fiéis ao cânone.
- Dificuldade: `CAVE_RAGE`/`enrage` em `pve/minas.js` (PROPOSTA, números medidos no comentário); chefes com `bossRage` mais brando. `FOE_HP` (Minerador 2600, Succ 1700, Labra 900), `MINION_DEALT` 1, cura no chão no máx. 2, `drops.heal` cortado em `pve/dungeons.js`, `CHEST_ODDS.heal` 0,12. Doc D33 em `docs/SANTO-BERCO-FASE.md`.
- `FIGHT_ONLY` saiu de `pve/unlocks.js`; `Dungeon.thiagoPlays` tira o aliado e as falas do Thiago.
- Kits revistos pela wiki: Desert Eagle (prop em `models/santoBercoProps.js`), `luzCapacete` (photoFlash com `from: 'head'`), Mordida Projetada (onHit pull, elemento energia), `espiralPedra`, `anestesiaCristal` (buff DORMENTE). `HABILIDADES.md` regenerado.
- Tela preta: `Dungeon.startExit/updateExit` com `exitAlong` nas fases de ondas (anda para a frente, câmera atrás). Afeta também Tipora, Sertão e Treb Ciach (não conferidas no jogo).
- Câmera: `glbArena.splitPieces` separa blocos `static_*` juntados pelo Blender (grupos até 10 m) e `CameraRig.updateOcclusion` testa também o meio entre os lutadores. Todas as arenas carregaram.
- i18n: `minas.l121`–`l130` (barras e efeitos) nos 13 idiomas. Duelo: `DUEL` 0,9 s / mín. 0,45 s / intervalo 0,18 s.
- Não testado: coop em rede, dificuldade nova jogando de verdade.

## v7.2.0 — Os Luzidios de Santo Berço

- Lançada em 2026-12-18. Pedidos do dono: os personagens de Santo Berço no modo de luta, o modelo Luzidio do Thiago e o jogador virar Luzidio ao levar o Símbolo.
- Lutadores: `characters/{minerador,porteiro,succ,thiago,doutor}.js`, poderes em `combat/santoBercoPowers.js`, falas em `config/victory{SantoBerco,Succ,Doutor}.js`. Só no modo de luta (`FIGHT_ONLY` em `pve/unlocks.js`).
- `pve/luzidio.js` (novo): `MarkScene` (a cena) e `WhiteWorld` (névoa branca, companheiros sem névoa). `rig.setLuzidio(k)` acinzenta a pele; `MOOD.blind` tira a vinheta. Sozinho, a vista branca dura até o fim da fase; no coop local, só durante a cena.
- Modelos novos: `succ.glb` e `thiago_luzidio.glb`; `doutor.glb` comprimido (2,43 → 0,86 MB).
- Animação `idle` criada em `anim/clips.js`: os NPCs a pediam e ela não existia.
- Vitórias contra a CPU: Thiago 48%, Porteiro 46%, Minerador e Succ 41%; Doutor 65%, reduzido depois sem medir de novo.
- Não testado no coop em rede. Teste novo em `tests/simbolo.test.js`.

## v7.1.2 — Paredes de Pedra e o Save das Minas

- Lançada em 2026-12-18. Pedidos do dono: o save voltava para a entrada da caverna, e dava para andar pelas salas sem o Minerador.
- `pve/minasWalls.js` (novo): `GATES` (5 paredes), `openRects` (a área andável por trecho; é ela que segura o jogador, não as pedras), `RockWall` e `minasFromScenes` (recupera saves sem o ponto gravado, pelas cenas vistas).
- `pve/minas.js`: `saveState`/`restore`, `breakWall` (3 picaretadas) e `checkpoint('minas')` a cada onda, parede, Porta, traição, queda do Minerador e verdade.
- `pve/Dungeon.js`: `run.resume.minas` guarda o ponto; `startMinas` o devolve ao retomar.
- 3 falas novas nos 13 idiomas. Não testado no coop. Teste novo: `tests/minasParedes.test.js`.

## v7.1.1 — O Porteiro e a Traição do Minerador

- Lançada em 2026-12-18. Correção urgente: na 7.1.0 não dava para terminar as Minas.
- `pve/minas.js`: `porteiroT` sem `isTalker`, e o `Dungeon.interact` ignorava o botão. `freeSpot` põe o Porteiro em chão livre; em `afterTruth` ele fica ao lado da Porta (antes, dentro da parede).
- `pve/minasReveal.js` (novo): a cena da traição pelo ep. 13, no lugar do aviso de 1,8 s; 2 falas novas e 3 reescritas nos 13 idiomas.
- `pve/minasFights.js` `MinasCutscene`: opção `hush` (plano em silêncio antes de uma fala; pular pula a cena toda).
- `NPC_ANIMS`: `play('idle')` não existe na biblioteca de clipes; corrigido no Minerador e no Porteiro, falta Vila, Fazendeira e Thiago (TODO).
- Não testado no coop. Teste novo: `tests/minasPorteiro.test.js`.

## v7.1.0 — As Minas de Santo Berço e o Símbolo

- Lançada em 2026-12-18. Pedidos do dono: Jennifer, Símbolo, Thiago, Doutor e "deveria vir mais ondas na caverna".
- `pve/minas.js`: `CAVE_WAVES` + `caveWaves(zona, dificuldade, jogadores)` no lugar das 2 ondas fixas de 3 (PROPOSTA: os números); até 9 criaturas na sala.
- `pve/Dungeon.js` `startMinas`: define o dano da dificuldade (`cpuEdge`); quem retomava direto nas Minas lutava sem escala. O reforço do luto da Jennifer fica só na noite da Fazenda.
- `pve/simbolo.js` (novo): cena, cartões de escolha e `ThiagoDuel`; resultado em `run.simbolo`. O sacrifício em si ainda não existe.
- `pve/fazenda.js` `FARM.mourn`: vida e dano das ondas restantes; retomar a tentativa mantém a Jennifer morta.
- `char_thiago.py` refeito, `char_doutor.py` novo (Blender MCP); 14 falas do Thiago nos 13 idiomas (no coop em rede as cenas omitem as falas dele).
- Também entram os commits desde a 7.0.0: Succ, Labra, Toupeira e Morcegosa modeladas, enigma da Porta, luta do Minerador em duas fases e mira dos arremessos.
- Testes novos: `tests/simbolo.test.js` e `tests/minasOndas.test.js`.

## v7.0.0 — Santo Berço: Vila e Minas

- Versão estável `7.0.0` (2026-12-13); o aviso de desenvolvimento se refere somente ao conteúdo de Santo Berço/Ato 2.
- `pve/vila.js` + `pve/vilaInteriors.js`: exploração diurna livre após a defesa da Fazenda, com Ferraria, Taverna, Doutor e interações localizadas.
- `pve/minas.js`: primeira etapa explorável das Minas, guia do Minerador, minas de cristais e pacotes de combate. O Ato 2 permanece incompleto; há inimigos substitutos e faltam a Porta funcional, inimigos próprios e conclusão narrativa.
- `pve/Dungeon.js`, `pve/fazenda.js` e `pve/santoBercoFarmLayout.js`: integração da exploração e reposicionamento da Fazenda.
- `pve/scenes.js` e `i18n/locales/*.js`: novas cenas e traduções nos 13 idiomas.
- Minerador adicionado ao registro de modelos; Mosto e Veritus Rancor receberam modelos atualizados.
- `package.json`, lockfile, `src/config/version.js` e README alinhados em `7.0.0`.

## v6.9.5 — Controles Mobile e Correções de Combate

- Lançada em 2026-12-13 (VERSION 6.9.5; package.json/README). Pedido do dono: "Faça a responsividade mobile do jogo e esses itens que você citou agora".
- `ui/touchControls.js` adapta escala e arco dos botões em telas estreitas; `styles.css` compacta e permite rolar tarefas no touch.
- `pve/flow.js` + `ui/HUD.js`: avisos enfileirados para conquistas inéditas durante a partida, incluindo as registradas na vitória.
- `combat/abilities.js` + `combat/npcs.js`: Hipnose Espiral, Transe e Blackout redirecionam mobs comuns para outros mobs próximos; chefes sem `confuse()` ficam imunes.
- Marcas do chão: símbolos Medo, Conhecimento/Medo e Sombras distintos; X preservado para as zonas da Jae.
- `combat/teamSpecials.js`: confirmação de especial em equipe agora avança assist 1 → assist 2 → líder, iniciando a coreografia existente no primeiro acerto; abertura é defendível e a energia/cooldown só são consumidos ao confirmar.
- `config/combat.js`: velocidade e dano das três investidas configuráveis.
- `combat/beasts.js`: Cobra Infectada e Cobra de Lodo (herda `INK_SNAKE`) agora percorrem o bote antes da janela de acerto; janela de agarrão posicionada depois do golpe.
- `pve/pickups.js`: baú mantém o Y ajustado por `resolveBody` e ancora efeitos e animação nessa altura, corrigindo o afundamento em terreno elevado de Santo Berço.
- `combat/lodoBeasts.js` + `models/beasts.js` + `pve/dungeons.js`: Toupeira de Lodo implementada com modelo procedural provisório, ataques de arranhão/investida e entrada/saída do chão; aparece em ondas alternadas da Fazenda. GLB final permanece pendente.
- Versão mantida em 6.9.5; sem alteração de package/version/tag.
- Sem testes executados nesta etapa.
- Aviso de versão nova (`ui/updateHint.js`, só Electron/Capacitor): consulta `api.github.com/repos/romavitordev/veu-partido/releases/latest` ao abrir (8 s de limite, sem dado do jogador), compara com `VERSION` (`isNewer`, testado em `tests/updateHint.test.js`) e mostra no título/menu o link do APK ou do .exe; fechar guarda a versão em `arena_versao_nova_fechada`. Só funciona a partir dos apps v6.9.5: quem está na v6.9.0 ou antes precisa instalar uma vez à mão.

## v6.9.0 — Santo Berço e as Raridades

- Lançada em 2026-12-13 (VERSION 6.9.0; package.json/README). Origem: dono, 2026-12-13 ("comece o ato 1, suas cutscenes, diálogos, npcs no mapa"; "quanto maior a dificuldade mais exp"; "jogue a fase, veja se tem bugs … entrando dentro da parede do labirinto"; "os objetos arremessáveis … ainda não estão interagíveis"; "os diálogos não devem ser automáticos, apenas o inicial … tasks ao canto da tela"; "não precisa ter o aviso de opcional"; "falta indicação visual para pegar objetos"; "criaturas de lodo precisam de um retrato para irem para wiki"; "adicione como 'Santo Berço' mesmo"; "tela de seleção de fase … carrossel"; "falta a página de conquistas"; "troque dados por Conquistas … mini aba dados"; "está muito poluída visualmente"; "o cadeado pode ficar parado … shake").
- Fase `santo_berco` (`pve/dungeons.js`, storyOrder 5): `waves.foes 'fazenda'`, `fazendaPlan` (última onda `lodoFinal`), `modules.fazenda` (entrada, baús), xp por mob. `pve/fazenda.js`: `FARM` (vida da vaca por dificuldade, calma, preyChance 0,5), `Jennifer` (alvo `isPrey`), `FarmAct` (vaca, anel de vida, Fazendeira, pontos de nascer na borda, planos de abertura, "!" , `talkShot`, `awaitEnd`). `combat/lodoBeasts.js`: Vulto, LodoBeast (nidere/cavalo), LodoSnake. `combat/npcs.js`: `pickPrey` (cada mob decide ao nascer se vai na presa).
- Conversas: `Dungeon.talkTo` (o interagir abre `sceneById`, câmera de lado aplicada a cada quadro da caixa; `afterScene` → `farm.onTalked`), fala também no meio da onda sem criatura a 5 m (o ○ continua sendo golpe na luta). Fim do ato: `onWaveCleared` com `enc.final` espera a conversa e só então `finishStorm`. Cenas `santo_berco_*` em `pve/scenes.js` (after.kind 'talk'), chaves nos 13 idiomas.
- Tarefas: `pve/tasks.js` (`TaskList`: main/optional/hidden/past; `run.tasksDone`), `flow.js` grava `campaign.tasks[fase]` no save (para as conquistas).
- XP: `PVE_DIFFICULTIES[*].xp` + `diffXp(run)` (× (1 + 0,1 × calor)) em `Dungeon.giveXp`; cartão da dificuldade mostra "XP ×". PROPOSTA: multiplicadores.
- Correções: colisor redondo do Labirinto (`cfg.colliders` em `glbArena.js`, `{x:0,z:0,r:9,6}` no Campo); mobs com terreno e colisores (`spawnFoe`); arremessáveis (`Fighter.updateBlock` → `fieldProps.command` antes do agarrão; `fieldProps.aimAt`).
- Indicação de pegar: `FieldProps.makeMark/setMarkText/updateMarks` (anel + placa em sprite com `actionLabel`, uma por jogador humano, só visual). Wiki: cartão "Fase 7 · Santo Berço" em `sobre.html`, retrato `portraits.lodo` em `sobre.js` (`renderGroupPortrait` ganhou `layout:false` e `camX`). Nome da fase: `name/cardName 'Santo Berço'`.
- Carrossel da escolha de fase (dono: "poderia … se tornar um carrossel"): `PveChoiceScreen` opção `carousel` (`render` com `--off/--abs`, `step/go/spinTo`), CSS `.pc-carousel/.pc-stage/.pc-arrow/.pc-dots` (respeita `prefers-reduced-motion`); `flow.toPhase` com `campaign.phasesSeen` e `spinTo` na fase recém-liberada; `toPhase` exposto no objeto do flow. Névoa (`.pc-fog` no palco com máscara nos dois eixos + `.pc-mist` por cartão, pela distância do meio) e correntes/cadeado em SVG nas veladas (`CHAINS` em `choiceScreen.js`; o cadeado balança no cartão do meio). Origem: "falta uma névoa entre os cards … corrente com um cadeado nos cards que não foram desbloqueados".
- Conquistas: `pve/achievements.js` (`buildAchievements`/`evaluate`/`recordWin`; 41, lidas de `bestTimes`, `tasks`, `feats`, `winners`, chefes, descobertas, loja, melhorias, moedas), `pve/achievementsScreen.js` (abas FASES/CONQUISTAS/⚙ DADOS, tabela de medalhas, medalhões, painel de detalhe, navegação por posição, L/R nas abas), `flow.toAchievements`/`achCtx`, `toData` → mini aba DADOS; hub: rodapé CONQUISTAS (`data.seenAch` para as NOVAS). Objetivo secreto (`secret`: nome à vista, objetivo e barra só depois de feita): sb_conselho, sb_fazendeira, solo_anni, coins1000. Cadeado do carrossel parado, treme ao clicar numa fase trancada (`PveChoiceScreen.deny`).
- Aleatório (dono: "aleatória … deve ser o botão Y/triângulo/I e não um card novo"): `PveChoiceScreen` opção `random: { id, label }` (botão no rodapé; `pressed.carga` = Y/△/I, o mesmo do Aleatório da seleção de personagens); `flow` `phase:random` (sorteia entre `phaseUnlocked`, `toDifficulty(..., { drawn })` mostra "FASE SORTEADA") e `diff:random` (entre `diffUnlocked`); `attempt.drawn` quando os dois foram sorteados.
- Raridades: `upgrades.js` `RARITY` (comum/incomum/rara/epica/lendaria: cor + `chance`), `rarityOf`, `RELIC_RARITY` (1º achado de cada fase comum, 2º incomum, o de mecânica raro), fusões `epica`. `chestUpgrades(..., { difficulty })`: cada achado tem a faixa `RELIC_CHANCE/3 × chance` (os três de sempre somam os 18% de antes; o lendário ~0,7%), `minDiff` e achado com `max > 1` volta para subir. Baú (`Dungeon.openChest`): cor/etiqueta/aviso da raridade; DESCOBERTAS: filete e nome da raridade, "só do X para cima", "sobe até o nível N".
- Treb Ciach: `pavioTrancado` (rara, minDiff hard, max 3, `mods.houseHeal` +0,4/nível: × no reacender e no fôlego + `VILLAGE.selfHeal` 10/s × houseHeal sem ataque há `selfDelay` 3 s) e `coracaoFogueira` (lendária, minDiff annihilation, `mods.fireHeart`): `SamhainVillage.altar` (r 6,4 da fogueira, segurar 2,5 s no caminho do baú em `updateInteract` com `holdTime`, enche as casas acesas, recarga 75 s). PROPOSTA: nomes e números. Conferido no jogo: 8 vida/s com 2 níveis; canalização enche as 8 casas e arma a recarga.
- Conquistas novas (`achievements.js`): `treb_all`, `bell5` (tarefas), `record`, `drawn` (secreta), `rare_all`, `legend` (secreta); `recordWin(campaign, attempt, { beatRecord, villagers, villagersTotal })`, `recordFeat`; `Dungeon.stats.bells/villagersLeft/villagersTotal`; `achCtx` com `rare/rareTotal/legend`.
- Diálogo sem HUD (dono: "nenhum outro UI deve aparecer enquanto o diálogo com npc está na tela"): `startScene` liga `body.pve-talking` (CSS esconde `#hud` exceto a caixa, `#pvehud`, `#pvetasks`, `#npcbar`, `#subtitle`, `#hostline`, `#banner`, `.pv-house-arrow`) e esconde as placas de interagir, as setas do chão, as placas dos arremessáveis (`FieldProps.hideMarks`) e o "!" da Fazendeira; `endScene`/`dispose` tiram.
- Retrato do VS de Santo Berço: `flow` monta `portraits._lodo` (o mesmo grupo da página Sobre) quando `waves.foes === 'fazenda'`.
- Verificação: fase inteira no navegador (Normal e Aniquilação, CPU difícil), conversa pelo botão, tarefas e save conferidos; colisão do Labirinto (25 posições) e arremesso do barril conferidos; `npm run check`, `npm test` (167/167), `npm run build`.

## v6.8.2 — Treb Ciach e a Noite no Campo

- Versão 6.8.1 → **6.8.2**. Origem: dono, 2026-12-13 ("coloque moedas na fase 2 de treb ciach"; "faça o sino de treb ciach alcançar o mapa todo"; "faça segurar o lançamento do sino para jogar mais longe"; "o mapa de santo berço arena de batalha já existe, só precisa ser melhorado e mudar o dia para noite").
- Moedas: `RUN.coinEvery/coinFirst/coinRow/coinGap` em `pve/corredor.js`; `spawnCoins` (fileira numa das 3 faixas, 16 m à frente) e `takeCoin` (`d.giveCoins(1)`, com dificuldade/Ganância/save). PROPOSTA: quantidade e posição.
- Sino: `ITEMS.bell.lure = Infinity` (o anel visual usa `wave: 22`); `chargeBell` com `fx/chargeBar.js` — `toss 4` → `tossMax 16` em `charge 1.0` s; cair/KO cancela a carga. PROPOSTA: distâncias.
- Noite do Campo: `SANTO_BERCO_CAMPO_NOITE` (`arena/santoBercoCampo.js`, id `santo_berco_campo_noite`) — céu/estrelas/materiais da Noite da praça, copas escurecidas por material, luar/hemi mais fortes, luzes da forja, Labirinto, Taverna, Hotel e cristal; névoa só fora da área da largada. Registro em `arena/index.js` (ARENAS, ARENA_ORDER, VARIANTS), `audio/acoustics.js`, `render/grade.js`. `thumbCamera` do Campo (dia e noite) para `[0, 34, 34]`.
- Docs: `docs/SANTO-BERCO-FASE.md` (planejamento da fase de Santo Berço, decisões D1–D29). TODO: mobs brigando sob hipnose, marcas com visual próprio, melhorias do Campo para a fase.
- Verificação: moedas, sino (alcance e carga 4/10/16 m) e a noite do Campo conferidos no navegador; `npm run check`, `npm test`, `npm run build`.

## v6.8.1 — Correções do Outro Lado

- Versão 6.8.0 → **6.8.1** (correções). Origem: dono, 2026-12-13 ("a tela ficou preta da fase 2 para fase 3 de treb ciach … coloque no TODO como item urgente"; "quando o player volta, ele reinicia desde a onda 1 … deve voltar para onda de onde parou"; "pé de cabra da mia está em posição errada").
- Tela preta: `Dungeon.onRunnerDone` liga `partSwap` durante a cortina (`pveHud.fade`); nível, recompensa e baú não abrem enquanto ela dura (o mundo parado na escolha impedia o `world.after` de tirar a cortina). CSS: `#pvehud .pv-choose` z-index 2 acima de `.pv-fade` (1).
- Retomada: `Dungeon.checkpoint(part, wave)` grava `run.resume` (`{dungeon, part: 'ondas'|'corredor'|'arvore', wave, pendingUps, houses: [hp, aldeões, visitantes, apagada], villagersLeft}`) em `startWave`, `startRunner` e `startTree`; `flow.js` salva na hora (`onCheckpoint`, só local). `applyResume` na montagem das ondas; corredor e Árvore entram adiados (`resumeLater`) quando a fase está em `explore`; `runnerPending` segura as escolhas até o corredor abrir. Torre/salas sem mudança.
- Mia: `inFist(miaCrowbar(), GRIP + Math.PI)` e `crowbar.visible = !outro` (`models/miaProps.js`).
- TODO: seção "Outro Lado: travas de Treb Ciach, conquistas e habilidades lendárias" (conquistas, raridades, habilidades de cura das casas, fase/dificuldade aleatória, HUD da seleção) e "Mia: pé de cabra e especial".
- Verificação: as três correções reproduzidas e conferidas no navegador; `npm run check`, `npm test`, `npm run build`.

## v6.8.0 — Sacrifícios do Hexatombe

- Versão 6.7.0 → **6.8.0**. Origem: dono ("Santo Berço Beta", commit fa1283d; "melhorias nos kits de Enigma do Medo e comece os Transtornados"; "Mosto precisa de especial…"; "Refazer o Xande"; "Gal e Kian no cânone"; "Caíto e Damir de Hexatombe como sacrifícios… uma classe só para os Sacrifícios"; "melhore o modelo do Caíto… nada parecido com o original"; "ler a wiki de todos os personagens"; "Henri: Escripta / Sacrifício / Mascarados; Juan: Sacrifício / Mascarados").
- Sacrifícios: `teams: ['Sacrifícios']` + `sacrifice: { stigma, team }`; cor em `config/teams.js`; passiva `stigma` (`passives.js`: abaixo de 35%, ×1,15); HUD sem a barra de vampiro para sacrifícios. `combat/sacrificePowers.js` (`deathGlobe`, `ironMaiden`), `combat/specials/sacrificeSpecials.js` (`caitoFinale`, `damirConfession`); `maskTransform` ganhou a cena `rage` e o `exhaust`; `blink.away`; `cursedShots.emptyClick`. Henri (`juan.js`) e Juan (`selectableForms.js` `juanPortador`) com a etiqueta.
- Caíto (`characters/caito.js`, forma `forms/caito_odio.js`) na 6ª vaga da PSIKOLERA; Damir de Hexatombe (`characters/damir_hexatombe.js`, cartão próprio) na 6ª dos Vampiros. Modelos `tools/blender/char_caito.py` (refeito pelas artes da wiki: wolf cut com risca e grampo, óculos retangulares em `models/sacrificeProps.js`, camiseta oversized com logo e SETLIST em `textures.js`, dois cintos, zíperes, sola vermelha) e `char_damir_hexatombe.py`; retratos do Sobre; falas em `config/victorySacrifices.js`, `introVoices.js`, `battleRecent.js`; clipes em `anim/sacrificeClips.js`; agarrões, poses, loja (faixa 250); `tools/check-roster.mjs` com a ordem nova.
- Mosto (`characters/mosto.js`, `forms/mosto_sem_mascara.js`, `combat/specials/mostoSpecials.js` `bellHunt`, cena `unbag`), Xande (`chaosRide` em `specials/xandeSpecials.js`, `ritualCuts.bleed`, `cursedBlade`), Gal (`vitalDrain`, `cursedBlessing`), Kian (`immortality` no `Fighter.takeDamage`, `thickSkin`, `trueConjuring`), Enigma do Medo (`rivalry`, `fearless.except`, `tongueLash.label`), Lupi (`models/lupi.js`), Mia e Jaser (`char_mia.py`, `char_jaser.py`).
- Santo Berço — Campo de Batalha (beta, commit fa1283d): `arena/santoBercoCampo.js` (colisão e `art` numa fonte só), `arena/terrain.js`, `arena/battlefield.js`, `arena/fieldProps.js`, `camera/fieldCam.js`; `.glb` montado por `tools/blender/arena_santo_berco_campo.py` com peças Kenney (CC0).
- Auditoria da wiki: 82 páginas lidas pela API da wiki no navegador; as faltas que viram golpe estão no TODO ("Auditoria do elenco contra a wiki").
- Fogo: `addFireZone` (`combat/cristinoAbilities.js`) trocou o disco aditivo por `MeshBasicMaterial` com textura de brasa em gradiente (blending normal, opacidade 0.62) — o aditivo somava com o bloom e estourava em chão claro. `Fighter.takeDamage`: dano < 8 (DoT) só acende o clarão de acerto a cada 0.45 s (`dotFlashCd`).
- Cristino Desertor (`addCristinoDesertorProps`, `models/props.js`): lentes emissivas, estrelas de espinho (8 cones + octaedro) no socket da cabeça no lugar das faíscas em X, lágrimas de sangue e tiras na barra (medidas no contorno real da calça, 0.267 m). Cores do modelo base mantidas (o dono: "já bate com a referência, só mais detalhes").
- Modelos refeitos no Blender ao vivo (MCP) com conferência por `look`: Caíto (cabelo pelo método do Calisto — `shaggy(fringe, part)` em `calisto_hair.py` + mechas `rod` achatadas; nada de metaball), Damir de Hexatombe (cores e coleira pela arte) e Mosto. Novo `tools/blender/mcp_run.py`: roda um `char_*.py` dentro do Blender sem reset de fábrica e pinta as cores de prévia.
- Balanceamento (bateria de foco, ~160–186 lutas): Mosto 26% → 48% (1.12/0.93), Mia 36% → 52% (1.15/0.93), Jaser 37% → 61% (1.06/0.96), Xande 59%, Gal 46%, Kian 62%; Caíto 13% → 50% (79% com 1.35/0.8; final `BALANCE.caito` 1.16/0.86), Damir de Hexatombe 17% → 46% (78% com 1.32/0.8; final 1.15/0.87), Henri 66% → 52% (1.0/0.98).
- Verificação: `npm run check`, `npm test`, `npm run build`; seleção conferida no navegador (PSIKOLERA e Vampiros com 6 vagas).

## v6.7.0 — Calisto em Duas Versões

- Versão 6.6.0 → **6.7.0**. Origem: dono ("Calisto em duas versões", pedido de 2026-11-01; "o Enigma tem cabelo curto, olheiras profundas… compare e refaça"; "coloque os personagens de SDOL acima das Escriptas"; TODO "curva de ritmo", "diálogo em dados", "sino e abelhas", "teste de fumaça").
- Calisto: `characters/calisto.js` e `characters/calisto_enigma.js` (grupo de versões `['calisto', 'calisto_enigma']`, ROSTER logo depois do `arnaldo`); `combat/calistoPowers.js` (`ritualBlast`, prior em `CpuController` só dentro do raio − 0,3); despertares Café Demais e Imersão; agarrões em `grabScenes.js`; falas em `dialogues.js`, `introVoices.js`, `battleRecent.js` e `config/victoryCalisto.js` (todas as duplas de base); `victoryClips.js`; loja (`unlocks.js` 110/250). Números do kit: PROPOSTA.
- Modelos: `tools/blender/char_calisto.py`, `char_calisto_enigma.py` e o cabelo comum `calisto_hair.py` (`shaggy` com raycast em BVH na cabeça, calota de elipsoides, versão longa/curta; `braid_beads`); rostos `face_calisto`/`face_calisto_enigma` em `models/textures.js`; props do Enigma em `miaProps.js`; retratos `public/sobre/elenco/calisto*.webp`. Feitos a partir de 3–4 artes oficiais por versão (comparação em `docs/calisto_comparacao.png`).
- Seleção: a linha d'Os Cinco subiu acima das Escriptas no ROSTER; `tools/check-roster.mjs` atualizado (ordem dos nomes e mensagem).
- Carniçal (commit 0f1ac00): Salto + Pancada num golpe só; `combat/carnicalPowers.js` `latchBite` (mordida a cada 0,5 s, solta no mash, 50%).
- Outro Lado: `D.pacing` nas fases de salas e `rollExits` com o histórico da rota (nunca 3 pesadas seguidas, respiro antes do chefe; teste em `pve.test.js`). `npcDamage` nas áreas contínuas do Cristino, Dante e Tristan. Diálogo em dados: `pve/scenes.js` + `ui/DialogueBox.js` + `Dungeon.afterRoom` (chaves `scene.*`/`dialogue.*` nos 13 idiomas; teste em `scenes.test.js`).
- Samhain: `pve/itensSamhain.js` com o Sino Amaldiçoado (raio 14 m, 8 s) e o Jarro de Abelhas (raio 3,2 m, 6 s, 26 dps, lentidão 50% por 4 s) depois da lanterna no rodízio da caixa; `combat/assombracao.js` obedece ao sino. Números: PROPOSTA.
- Ferramentas: `dev/smoke.js` + `npm run smoke` (`tools/smoke.mjs`, Playwright como devDependency: 6 fases + 1 luta); `dev/phaseBattery.js` grava por sala monstros, tempo, dano e camada da música.
- Balanceamento: `BALANCE.eileen` 1.15/0.90 (30% → 53%); Gwayne 59% sem ajuste. **Pendente:** bateria do Calisto (as duas versões).
- Verificação: `npm run check`, `npm test`, `npm run build`; lutas CPU × CPU com as duas versões sem erros no console; página 2 da seleção conferida no navegador.

## v6.6.0 — Plateia, Tambor e Iai

- Versão 6.5.0 → **6.6.0**. Origem: dono (reanálise dos kits defasados, prioridades média e baixa: Dalmo, Kemi, Balu/Lírio, Celestine; Kaiser, Joui, Amalia, Aghata, Cristopher; "medir o Dalmo no Outro Lado"; fila de balanço em ordem alfabética).
- Kits: novos módulos `combat/{dalmo,kemi,balu,celestine,joui,aghata}Powers.js` ligados em `abilities.js` (`ritualCopy` no `NOT_RITUAL`, `linkAghata` com o filtro de rituais). Passivas novas em `passives.js`: `arenaCrowd` (Plateia), `revolverDrum`, `endorphinRush`, `stuntFall`. `Fighter.js`: `arenaRiposte` com `iai`, `hold.sweet` (mira em barra, `bar.perfect` dourado em `fx/chargeBar.js`), queda ensaiada em `updateDowned`; `reset` limpa `copiedRitual`, `stuntFallCd`, `painAcc` e `swapButtons`. `InputManager.applyHeld` troca os botões com `swapButtons` (Código). `cincoPowers.weakPointMult` aceita `sniperOnly`.
- Números (PROPOSTA): Kemi .38 10 de dano/3 de sanidade, recarga cheia 5 s; Pistola Transtornada sangra 2/s, recarga 13 s; sniper 60–135. Celestine: Nada Pessoal +5% até 3, Talhos 27. Joui iai 75 + sangramento 4/s, ódio 4 s (+20%). Amalia janela 0,18 s, +40%, CPU 50%. Aghata leitura 15, recarga de conjurar 14 s. Cristopher +25 de vida a cada 6 s.
- Botões: Kaiser sem a Nebulosa (Balas Amaldiçoadas no △ + L2); Cristopher com A Muralha no △ + L2.
- Balanceamento (luta, 80 lutas dois lados): Dalmo 50%, Kemi 66 → 61%, Balu 57%, Lírio 43%, Celestine 74 → 61%, Kaiser 56%, Joui 40%, Amalia 64%, Aghata 41%, Cristopher 65%. CPU: priors de `arenaCounterStance` e `ritualCopy` em `CpuController`.
- Outro Lado: `PVE_CHAR_TUNE` dalmo 1.15/0.85 (sem ajuste caía 2/3 no chefe; com ele, 0 quedas, chefe com 16% no tempo).
- Ferramentas: `dev/balance.js` ordena a fila pelo nome; `tools/check-roster.mjs` cobre os kits novos.
- Verificação: `npm run check`, `npm test` (151), `npm run build`; iai, cópia de ritual e queda ensaiada conferidos no navegador.

## v6.5.0 — Kits Refeitos

- Versão 6.4.1 → **6.5.0**. Origem: dono (TODO "kits defasados": Veríssimo, Erin, Kaiser, Arnaldo, Gaius, Os Cinco; "comece um balanceamento"; "tá muito fácil de comprar tudo"; print do HUD com nomes cortados e seta errada; teto da TV Varminho; retrato antigo da Mia).
- Kits: novos módulos `combat/{verissimo,boris,erin,kaiser,arnaldo,gaius,cinco}Powers.js`, ligados em `abilities.js`; ganchos em `damage.js` (`allianceStance`, `nullifyCounter`, `formationDeflect`, `veteranHolds`, `weakPointMult`), `Fighter.js` (`lockIds`, `openScene`/`tryEncore`, `deathGuardSave`, `energyRegen` passivo) e `passives.js` (actorScene, veteranGrit, dedicacao, frontLine). Heurísticas da CPU em `CpuController.abilityUsePrior`. `tools/check-roster.mjs` cobre os novos kits. Detalhes em `docs/reanalise-kits-defasados.md`.
- Balanceamento (luta, `config/balance.js`): 3 rodadas focadas (cada um × 20 adversários, dois lados). Final: Boris 1.18/0.89, Gaius 1.05/0.92, Veríssimo 1.28/0.95, Dara 0.86/1.06 — rodada 3: Veríssimo 43%, Boris 55%, Gaius 43%.
- Balanceamento (Outro Lado, `PVE_CHAR_TUNE`): Veríssimo 1.2/0.85, Boris 1.25/0.9, Erin 1.1, Kaiser 1.3, Gaius 1.3/0.85, Dara 1.3/0.9. Kaiser/Gaius/Dara subiram depois da última medição (0/2 no chefe): falta medir de novo. `dev/pveBattery.js` aperta o "Pressione A".
- Economia: `LOOT_ODDS` ingr 0.06/0.04/0.03 → 0.03/0.02/0.015, `CHEST_INGR_CHANCE` 0.12 → 0.06, `BOSS_INGREDIENTS` 3 → 2, `DUP_INGREDIENTS` 2/3/6/12 → 1/2/3/6, `TREE_PRICE_MULT` 1.25 (árvore 741 → 933 ⚗; Normal ~158 → ~329 fases). Teste da loja: teto 900 → 1000.
- HUD: setas ↑/↓/↔ (`HUD.keyText`, `Screens.INPUT_KEYS`); `.ab` 78×50, `isLongName` também nos nomes dinâmicos, recarga (`.s`) na linha do comando com `.ab.cool`.
- Correções: `CameraRig.camGround` (último chão pisado) e `pillars.raiseLamps` na TV Varminho; `mia.webp` regerado e recarga única no `installHint.js`.
- Verificação: `npm run check`, `npm test` (151), HUD conferido no navegador (Kaiser × Veríssimo).

## v6.4.1 — O Pé de Cabra no Lugar

- Versão 6.4.0 → **6.4.1**. Origem: dono (print do retrato da Mia: "ainda está com a linha"; "o pé de cabra dela está ao contrário").
- Causa da linha: no `renderPortraits` os contornos (`userData.isOutline`) de acessórios escondidos (pé de cabra fora do golpe) ficavam acesos; na luta o `Fighter` já os esconde. `portraits.js` agora esconde o contorno cujo `source` está oculto.
- `miaCrowbar` (miaProps.js): barra, gancho e ponta espelhados no eixo da pegada (gancho em +0,45).
- Verificação: retrato renderizado no navegador sem as linhas.

## v6.4.0 — Cães, Flores e Passos

- Versão: `VERSION` 6.3.1 → **6.4.0**. Data: 2026-12-07. Origem: dono (reanálise dos kits; Aguiar com 2 cães; pets presos ao dono; Acácia feia; combate geral).
- **Reanálise dos kits:** `docs/reanalise-kits-defasados.md` (kit a kit, cruzado com a data de entrada). Decisões do dono: Dara sem envelhecer; Aguiar continua no assobio.
- **`huntingDog`** (`abilities.js`): `a.count` cães (Aguiar: 2, `stagger` 0,18 s), saindo de lados opostos em curva; só o primeiro prende (`hold`); o segundo usa `damage2` e sangramento. Aguiar: damage 24 + 16.
- **`companion.js` reescrito:** o bicho sai do `rig.root` e vai para um `Group` no mundo (`holder`, visível com a dona). Movimento próprio no chão: alvo ao lado (`SIDE_SPOT`), aceleração/frenagem com inércia, curva limitada (7,5 rad/s), passo pela velocidade dele, vagar/farejar com a dona parada, Lupi (`scared`) atrás da dona; reaparece ao lado se ficar a >14 m. Ombro/bolso/bote/latido mantidos. `removeCompanion` quando a forma não tem bicho (`Fighter.updateVisuals` chama também com `this.companion`).
- **Acácia:** `src/fx/acacia.js` (`acaciaStorm`: InstancedMesh de flores de 5 pétalas, queda balançando → redemoinho no alvo → chão; `showPolaroid`: a polaroide com o Símbolo na mão direita). `flowerRain` com `a.flowers` (Kaiser, castTime 0,6, olhos roxos, aviso "Acácia."); `mistField` usa o mesmo efeito. Amalia sem mudança.
- **Combate (`Fighter.js`):** `approachVel` com `MOVE = { accel 0,08 s, decel 0,08 s }` (velocidade herdada limitada à de andar); golpe: embalo da corrida lido antes do `setState` + passo até o alvo (`CLOSE_STEP.max` 0,9 m) nos 3 golpes parados, um segmento só; segmentos de movimento com perfil 2·(1−u) (`seg.linear` desliga); defesa com amortecimento `0,6^(dt·60)`. Medido: arrancada ~80 ms, jab acerta até 2,2 m (antes 1,7), da corrida a 3 m.
- Verificação: `npm run check`, `npm test` (151), navegador (Mia × Maedb, Artemis × Mia, Aguiar × Kaiser, Kaiser × Dante). Bateria de balanço NÃO rodada.

## v6.3.1 — A Aghata no Balcão

- Versão: `VERSION` 6.3.0 → **6.3.1**. Data: 2026-12-07. Origem: dono, "melhore a Aghata na loja, olhe como está atualmente".
- **Diagnóstico (navegador, 800 × 782 e 1366 × 768):** o `aghata_loja.webp` era o retrato padrão (`renderPortraits`: idle, luz branca/roxa de estúdio) — de pé, braços em guarda no ar, pequena (`--clerk` até 27vw), com o balcão cortando no quadril e a máscara apagando as pernas; a luz fria não batia com a loja de velas. No celular (≤ 640 px) o painel ficava no meio da tela (`.screen` centraliza) e cobria a Aghata inteira.
- **Render novo** (feito no jogo, mesmas peças do `renderPortraits`: `buildModel` + `Animator` idle 0,3 + giro de ossos como o `posePortrait`): `turn 0.35`; `sp side +0.12` (inclina), `sR/sL side −0.7`, `fwd ±0.25` (braços para a frente e para dentro), `eR/eL side +1.2` (antebraços na altura do tampo), `hd up +0.45`, `hd fwd −0.1` (a cabeça para o painel). Luz: hemisfério 0x8a6a90/0x1a0c08 0,9; chave 0xffc890 2,6 da esquerda; vela pontual 0xff9a40 6 embaixo à frente; contraluz 0xe0204a 3,2. Câmera 26° em (0,45; 1,48; 2,8) olhando y 1,22. 720 × 960 RGBA → webp q84 (41 KB). As mãos ficam a ~76% da altura.
- **`styles.css` (`.pve-shop`):** `--clerk: clamp(200px, min(30vw, 44vh), 440px)` (o `vh` evita a fala cobrir a placa em telas largas); `.ps-clerk` com `bottom: calc(31% − clerk × 0,31)` (as mãos na borda do `.ps-desk`), `left` 10% mais para a esquerda e `z-index 0` (o balcão, z 1, passa na frente); `::before` com o brilho das velas (`psGlow`); a imagem sem máscara, com `psBreath` (`scale` 1 → 1,006 × 1,014 em 4,6 s, separado do `transform` do `--look`) e parada em `prefers-reduced-motion`. Celular: `.pve-shop` com `justify-content: flex-end` e o painel em `max-height: calc(100% − 158px)` — a borda do painel corta a Aghata nas mãos, como o balcão.
- Verificação no navegador: 800 × 782, 1366 × 768 e 375 × 812; save do Outro Lado conferido igual.

## v6.3.0 — O Preço da Aghata

- Versão: `VERSION` 6.2.0 → **6.3.0**. Data: 2026-12-07. Origem: pedido do dono "revisão das melhorias da Aghata" (TODO P1 "Revisão geral das melhorias", parte da `TREE`).
- **Diagnóstico (`tools/pve-ingredients.mjs`, novo):** simula os ingredientes por fase vencida (gavetas/barris/monstros/baús + chefe × dificuldade) contra o custo da árvore. Antes: `treeCost = round(cost/25) × (grau+1)` → 2579 ⚗ no total, ~4,7 ⚗ por fase no Normal (~550 fases). Fases de ondas (Tipora, Samhain, Sertão) não são simuladas com fidelidade (rendem mais monstros que o modelo).
- **`pve/upgrades.js`:** cada nó da `TREE` ganhou `ingr: [base, passo]` (preço do grau r = base + passo·r). Total 741 ⚗. `sorte` passa a somar `ingrLuck` (+0,25/grau) em vez de `coinMult`/`chestLuck`; `velocidade` 0,03 → 0,04. `baseMods.ingrLuck = 0`.
- **`pve/save.js` `treeCost`:** usa `node.ingr` quando existe (fórmula antiga fica de reserva). `treeCoinCost` intacto para devolver compras legadas em moedas.
- **`pve/Dungeon.js` `dropLoot`:** sorteio extra de ingrediente ANTES do `rollLoot` com chance `LOOT_ODDS[fonte].ingr × ingrLuck` (a 1ª versão sorteava só quando nada caía e rendia metade do prometido — medido no navegador e corrigido). Baús: `CHEST_INGR_CHANCE × (1 + ingrLuck)`.
- Testes: teste novo (árvore < 900 ⚗, todo nó com `ingr`, `ingrLuck` por grau); `npm test` 149/149, `npm run check` ok. Navegador (40 000 sorteios de `dropLoot`): monstro 2,85% → 5,14%, gaveta 6,14% → 10,22% com Sorte 3.
- **Revisão das cartas da partida e das fusões (TODO P1, 2ª parte):** o dano do jogador nos monstros das salas passa por `npcDamage`, e o golpe dos monstros no jogador sai em nome do `Dungeon.enemy` com `kind: 'ability'`. Por isso três famílias não faziam nada contra eles:
  - **crítico** (só no `applyHit`): `npcDamage` agora sorteia `m.crit` (×2);
  - **roubo de vida físico** (só no `onDealt`): `onNpcDealt(d, kind)` cura `d × lifesteal` no `melee`;
  - **espinhos** (`onTaken` pedia `kind === 'melee'` e um `attacker.takeDamage`): com `attacker === this.enemy`, devolve `dealt × thorns` via `hitBy` ao monstro mais perto (≤ 3 m) em `attack`/`charge`/`drag`.
- **Números (`pve/upgrades.js`, PROPOSTA):** `couraca` 0,95 → 0,94; `KIT_STEP.melee.dmg` 0,08 → 0,1; `carapaca` + `taken × 0,95`; sinergia `mente` + `regenMult 0,1`.
- Medido no navegador (Tipora, Mia, Fácil, Certeiro 3 + Sanguessuga 3 + Espinhos 3, zumbi real, 14 combos): golpes de 25 → 50/52 nos críticos; cura 34 = 9% de 378 de dano físico; espinhos 18 = 35% de 51 recebidos. Save do Outro Lado guardado antes e restaurado idêntico. Teste novo de crítico e `kind` no `npcDamage`; `npm test` 150/150.
- **Ícones (`ui/lootIcons.js`, novo):** cada item (`ingr`, `coin`, `xp`, `heal`) é uma lista de caminhos SVG 24×24 → `lootSvg`/`ingrSvg`/`coinSvg` (HTML, classe `.loot-ico` com brilho por tipo) e `drawLoot` (Path2D no canvas, para o `iconSprite` do baú). As listas de itens do baú usam a ficha (`INGR_ICON`, `COIN_ICON`, `XP_ICON`; `rewardChoices` com `coin`/`heal`) e `iconHtml` desenha. Trocados: `hubScreen`, `pveHud` (contadores, tela do baú, cartas de recompensa, ressurreição), `treeScreen`, `unlockScreen` (vários `textContent` → `innerHTML`, só números), `flow` (dados, avisos, confirmações), `choiceScreen`. Os ⚗ das pistas de FUSÃO no HUD ficaram (são de fusão, não de ingrediente).
- **Modelos (`pve/lootModels.js`, novo):** `pickupModel(kind)` (poção em `LatheGeometry` com vidro/líquido/rolha; moeda com a face em `CanvasTexture` do ícone; 3 octaedros de XP; bolsinha torneada com sigilo e cristal) em `MeshToonMaterial`, geometrias e materiais **compartilhados** (`userData.shared`; `Pickup.dispose` pula). `chestModel(skin)` com 6 skins (`mansao`, `escola`, `tipora`, `vigilia`, `sertao`, `torre`) e as mesmas peças animadas (`lid`, `inner`, `glow`); tampa com as laterais fechadas. `dungeons.js` ganhou `chestSkin` em todas as fases.
- **Barras de rolagem:** `styles.css` (`::-webkit-scrollbar*` + `scrollbar-color` no Firefox via `@supports not selector(::-webkit-scrollbar)`), `sobre.css` no tom carmesim. **HUD:** `.pv-lock` 80 → 98 px (cobria o `.pv-ingr`).
- Verificação no navegador: o símbolo a 12/16/22/40/96 px e no canvas (o couro clareado e com borda clara depois do 1º teste, porque sumia no fundo escuro); hub, loja da Aghata, tela do baú, HUD e gacha com os ícones novos; os 6 baús e os 4 itens em close numa fase real; a barra nova na grade do Comprar Direto. Save do Outro Lado guardado e restaurado idêntico (o recarregamento do Vite gravou a tentativa de teste uma vez; a cópia foi reposta e conferida).
- **Correção de texto:** o Menu da Tentativa abre no `Select` (e `Tab`), não no `Start` — os changelogs da v6.0.0 diziam `Start`.
- **Menu da Tentativa refeito (`pve/runMenu.js`, bloco `.pve-runmenu` de `styles.css`; dono, 2026-12-07: "confuso, tudo jogado, sem organização e não está sólido visualmente"):** referência pesquisada = pausa e Grimório do Vampire Survivors (coluna de atributos fixa, painel central, barra de botões; receitas "ícone + ícone = ícone" em 2 colunas). Painel 1180 × 700 em grid: `aside.rm-agent` (nome, nível + barra de XP por `xpForLevel`, sala/onda, tempo, dificuldade, `statBlocks(d.mods)` em 4 blocos, cada linha em % com o sinal de "melhor"), `main` com as abas e `footer` com as teclas e `.rm-resume`. BUILD: vagas `MAX_KIT`/`MAX_PASSIVE` (as vazias tracejadas; kit filtrado pelo personagem de quem abriu), pips de nível, fusões e achados, `.rm-detail` (descrição + em que fusões descobertas a passiva entra). DIÁRIO: `diaryList()` ordena em uso → pronta → a caminho → descoberta → secreta; linhas `.rm-rcp` com contagem n/precisa em cada ingrediente. Cursor genérico `move(dx, dy)` (vizinho mais perto pela posição na tela) + mouseover. **Navegação de qualquer controle humano** (no teclado o P1 é WASD e as setas são do P2 — antes as setas não faziam nada na tela).
- **Mapa (correção):** `mapSvg` antigo desenhava `D.modules[id].rects` (a posição no mundo, que não segue a rota). Agora `Dungeon.route` (novo, em `enterModule`): `{id, slot (porta de entrada), kind, title, floor, stairs (a saída tinha `stairs`), doors: [{slot, lock}], taken, side}`; o almoxarifado (kind `stash`) marca `side` na sala de origem e a volta (`via.kind 'return'`) não empilha. `routeLayout` → coluna x += {left −1, front/up 0, right +1}, uma linha por sala; `mapSvg(route, current)` com curvas entre salas, escada pontilhada com o andar, tocos das portas não abertas (? ou 🔒; acesos na sala atual), o desvio ao lado e o halo na sala atual. Rota longa encolhe até 65% e rola centrada na sala atual. Fase de ondas: trilha das ondas com o chefe.
- **Aghata da loja:** `public/sobre/elenco/aghata_loja.webp` (720 × 960, RGBA) era de 2026-11-13, antes do `body_weights` da v6.0.0 — os vértices do jeans presos no osso da mão faziam as duas faixas. Re-renderizado com `renderPortraits([aghata], renderer, {w: 720, h: 960, background: false})` (mesmo enquadramento do antigo) e convertido em webp q82 (PIL).
- **Tela de dificuldade (correção):** o selo das moedas (`flow.js` `toDifficulty`) passava o `coinSvg()` pelo `esc()` do `choiceScreen` e o SVG aparecia como texto em cima das opções. Agora vai em `tagHtml` (novo campo do `choiceScreen`, sem escapar); o `tag` comum continua escapado.
- **Quarto do Bilu (`Dungeon.updateMazeDark`, `mazeDark.js`, `styles.css`):** com o `MazeDark` em `scale 0.55` e a sala da Torre quase sem luz, a tela ficava preta (conferido no navegador: o personagem não aparecia). Agora `scale 0.9`, classe `.soft` (borda 0,88 em vez de 0,97) e o `lamp` do jogador × 2,4 de intensidade e × 1,4 de alcance enquanto o Bilu está vivo (flag `biluLit`, volta ao `LAMP` depois).
- **Mapa:** nas salas anteriores os tocos das portas não abertas ficam curtos e nos cantos da própria sala (o da frente ao lado da ligação quando a sala de cima está na mesma coluna); só a sala atual tem os tocos longos.
- Testes: teste novo (`routeLayout`/`mapSvg`: lados, escada, desvio, cadeado, nada das salas não visitadas; `statBlocks`); `npm test` 151/151, `npm run check` ok. Navegador (Espreitador e Degolificada, Mia, Fácil): BUILD com 2/6 kit e 6/6 passivas, cursor por setas e WASD, Q/E trocando as abas, mapa com escada só na subida e almoxarifado forçado como desvio, Diário com a Carnificina em uso; save restaurado e conferido igual.
- **Propostas para o dono (`docs/propostas-revisao-pos-lancamento.md`):** 7 melhorias permanentes novas para a loja da Aghata e a lista priorizada dos kits antigos (Veríssimo, Erin e Arnaldo no topo), medida pelos tipos de habilidade repetidos em 8+ personagens. Nada implementado.
- Fica para partidas reais: o Caçador (3% da vida por abate por grau) pode ser obrigatório nas fases de ondas; a Sabedoria e o Ocultista Estudioso parecem fracos; a confirmar: várias habilidades de área parecem não passar pelo `npcDamage` (Foco e cartas do kit não valeriam nelas contra monstros).

## v6.2.0 — O Que Muda o Jogo

- Versão: `VERSION` 6.1.0 → **6.2.0**. Data: 2026-12-07. Origem: TODO "Revisão geral pós-lançamento", P2 "mais fusões, achados e habilidades que MUDAM o jeito de jogar".
- **`pve/relicFx.js` (novo):** classe `RelicFx` (uma por `Dungeon`) com estado por jogador e os efeitos na sala: `update(dt)` (Passo Fantasma, Eco do Ritual, recarga da Vela Apagada, Pena de Arara, pulso do Rádio Chiado), `dealtMult` (Contra-Golpe, Vela Apagada), `takenMult` (Retalho, Escudo de Sanidade), `onTaken` (Concha do Mar), `onNpcHit` (Ricochete), `onKill` (Cadáver Explosivo com teto de 8 por quadro, Retalho, Sino de Ferro), `onPickup` (Pena de Arara). Alvos: NPCs vivos fora de `die`/`leave`, sem armários, barris e ajudantes dos jogadores, mais o chefe visível da sala. Dano escala com `1 + 0,25·(depth−1)`.
- **Ganchos:** `pve/upgrades.js` (6 fusões, 6 achados, 12 campos novos em `baseMods`); `pve/Dungeon.js` (`m.dealtHook`, `m.takenHook`, `m.onNpcHit`, `m.onPickup`, `onTaken` geral, `onKill` em `onZombieSlain`/`onCopiaSlain`, `relicFx.update` em `updateRooms`); `combat/damage.js` (`dealtHook`/`takenHook` em `applyHit` e `npcDamage`); `combat/Fighter.js` e `combat/projectiles.js` (`onNpcHit` depois do `hitBy`); `pve/pickups.js` (`onPickup`).
- Testes: `tests/pve.test.js` (23 fusões, 18 achados — 3 por fase, e um teste novo de que cada efeito liga o campo certo). `npm test` 148/148, `npm run check` ok.
- Verificação no navegador (Tipora, Mia, Fácil): Cadáver Explosivo −45 nos vizinhos, Ricochete −30, Rádio Chiado −15, Vela Apagada ×2 consumida, Contra-Golpe ×1,8 consumido, Retalho ~10% do golpe, Escudo de Sanidade −30% (custo de Sanidade subido para 2,5× a fração absorvida), Eco do Ritual −30, Passo Fantasma −35 com a esquiva real, Concha do Mar −20, Sino de Ferro +20 de Sanidade, Pena de Arara 8,6 → 10,75 → 8,6.

## v6.1.0 — As Mãos no Céu

- Versão: `VERSION` 6.0.0 → **6.1.0**. Data: 2026-12-07. Origem: revisão geral pós-lançamento (TODO.md, P0 e P1).
- **Boot sem travar (`ui/portraits.js` `renderPortraitsAsync`, `main.js`):** os 91 retratos (~6 s síncronos) são renderizados em fatias de 10 ms cedendo ao laço; as prévias dos cenários, uma por tick. Maior intervalo entre quadros medido: 288 ms.
- **Mia (`models/miaProps.js`):** `miaCrowbar` com raio 0,011 → 0,02, gancho e ponta maiores. Skinning conferido em jogo (nenhuma aresta esticada nos golpes); a "linha" era a barra fina.
- **O Outro Final (`combat/specials/maskTransform.js`):** `enigmaHand` refeita (palma, pulso, 4 dedos de 3 falanges e polegar; base montada com `makeBasis`), escala 3,4×, descendo de 10 m até 2,6 m acima dela; 14 fragmentos do Perímetro subindo; plano de câmera de baixo (`orbit` com `lookH` 3,6, fov 62); as mãos sobem a partir de 2,5 s e somem em 2,95 s.
- **Assombrações do trio (`characters/forms/vigilia_ghosts.js`, `forms/cathal.js`, `forms/tadg.js`, `models/vigiliaProps.js`, `models/index.js`):** `cathal_assombracao` e `tadg_assombracao` (golpes em Morte, rastro azul-frio, 1600 de vida, sem `partnerSwap`, `resistant` 0,92). `awakening.chain` + `maskTransform.canStart` aceitando `sp.chain` (a ficha já é forma do Aed). `tools/check-roster.mjs` atualizado.
- **Marban (`combat/abilities.js` `rootTrap` com `a.organic`, `characters/marban.js`, `forms/marban_tuatha.js`):** 7 `inkTentacle` que enrolam no alvo + 10 flores; `rootColors`/`petals` cinzas na Tuatha. Raízes: recarga 11, raio 1,7, dano 42; Toque do Cadáver: recarga 20 (PROPOSTA).
- **Cores (`arena/configs.js`, `characters/ale.js`):** `spiral_symbol` preto sem emissivo, luz pontual do símbolo removida, faíscas viram cinza preta; `TRANCE` do Alê 0x9a7aff → 0xe8e2d4.
- **Controles (`config/controls.js`, `input/InputManager.js`, `docs/outro-lado-playtest.md`):** `interact` volta para `[1]` (B/○); a migração descarta o `[7]` salvo na v6.0.0.
- **Outro Lado (`pve/pickups.js`, `pve/upgrades.js`, `pve/Dungeon.js`, `pve/pveHud.js`, `pve/flow.js`, `pve/fusionScreen.js`, `pve/hubScreen.js`, `styles.css`):** ímã com alcance `1 + 4·(magnet−1)` e velocidade `7 + 6·(magnet−1)` m/s; Sorte → `coinMult` +0,08 e `chestLuck` +0,1 por grau; teto de 4 curas no chão em `tryHeal`; `.pv-ingr` + `setIngredients`; pickup `ingr` vira bolsinha; `seenFound` no save (inicializado com o já descoberto) e etiquetas `.pf-new` / `.ph-new`.
- Validação: `npm run check` (Tudo certo), `npm test` (147/147), verificação no navegador (fps no boot, cena do Outro Final, Cathal → Assombração, Raízes do Marban, tela Descobertas).

## v6.0.0 — Enigma do Medo

- Versão: `VERSION` 5.58.5 → **6.0.0**. Data: 2026-12-06.
- **Mia + Lupi (Ordo Realitas — `characters/mia.js`, `characters/forms/mia_outro_final.js`, `combat/miaPowers.js`, `models/miaProps.js`, `models/lupi.js`):**
  - Remodel pela arte oficial de *Enigma do Medo* (`tools/blender/char_mia.py`: jaqueta azul-marinho com vivo amarelo, blusa cinza, jeans azul-escuro, tênis cano alto e `prop_streaks` com as duas mechas brancas exibidas só na transformação).
  - Kit refeito pelo cânone de *Enigma do Medo*: **Pé de Cabra** vermelho nos golpes base; **Pistola** orientada em `handR` com `rig.muzzle` no `□`; **Nocaute Furtivo** (`stealthTakedown`: apaga a lanterna do cinto, some no escuro e surge pelas costas com golpe de pé de cabra que atordoa, batendo na guarda se o alvo estiver defendendo); **Lanterna UV** (`uvLight`: feixe cônico roxo com `lanternHand` que aplica `aged`, -25% velocidade e +20% dano recebido de golpes corpo a corpo); **Lanterna de Luz Paranormal** (`photoFlash` adaptado para `lanternHand` verde, revelando o buff `veil` de furtividade e ofuscando); **Déjà Vu** (volta 5 s no rastro recuperando 50% da vida perdida); **Lupi, Late!** e especial **Ritual de Imersão**.
  - Transformação **O Outro Final** (`maskTransform.js` cena `'outroFinal'`): mãos gigantes do Enigma do Medo apagam a Mia da Realidade; o Lupi late sobre o sigilo da Imersão para trazê-la de volta como `mia_outro_final` (mechas brancas + **Interventus** formado das sombras por `swordTicker`).
- **Jaser Strach e O Desassombrado (`characters/jaser.js`, `characters/forms/jaser_desassombrado.js`, `models/jaserProps.js`, `tools/blender/char_jaser.py`):**
  - Remodel da veste (decote branco, punhos, calça curta rasgada, pés descalços, `cloth_pass`) e adição da habilidade **A Marca do Medo** (`shadowTrap` com `blood: true` e `selfCost: 30` em `combat/abilities.js`).
  - Forma e versão selecionável **O Desassombrado** (`A Escolha Impossível`), passiva **Não Existe Medo** e **A Visão**.
  - Falas de abertura/vitória (`dialogues.js`, `introVoices.js`, `battleRecent.js`, `victoryMia.js`, `victoryJaser.js`) e retratos em `public/sobre/elenco/`.
- **Outro Lado — Economia em Ingredientes Ritualísticos (`pve/economy.js`, `pve/save.js`, `pve/unlocks.js`, `pve/aghataShop.js`, `pve/treeScreen.js`, `pve/hubScreen.js`, `pve/unlockScreen.js`, `pve/Dungeon.js`):**
  - Melhorias da loja da Aghata passam a usar **Ingredientes Ritualísticos (`⚗`)**, dropados raramente em gavetas (6%), barris (4%), monstros (3%), baús, chefes e personagens repetidos no gacha (`DUP_INGREDIENTS`). Migração preserva compras e reembolsos em moedas de saves antigos (`ingrEra`, `migrateIngredients`).
- **Outro Lado — Menu da Tentativa (`pve/runMenu.js`, `main.js`, `styles.css`):**
  - Abas **Build**, **Mapa** (salas visitadas do andar atual) e **Diário de Deus** (progresso das fusões descobertas/prontas), aberto por `Tab` ou `Start` na fase.
- **Outro Lado — Suspense por fase & Controles:**
  - `pve/dread.js` (Sanidade < 25% e Pressa < 30% nas ondas), `pve/tvStatic.js` (estática da Torre), `pve/sertaoHush.js` (silêncio de 9 s antes do Quibungo), luz/coop nas lamparinas do Corredor (`pve/corredor.js`), árvore em chamas ao fechar o alçapão (`pve/arvore.js`), ajuste na tinta de Tipora (`INK_FROM`).
  - Botão de interação no controle alterado de `B`/`○` para **RT/R2** (`controls.js`, `InputManager.js`, `docs/outro-lado-playtest.md`).
- **Combate, áudio e modelos:** contagem `3 · 2 · 1 · LUTE!` (`Match.js`) e sons `count`, `fightGo`, `roundCall`, `versus` (`AudioManager.js`); trovões e silhuetas em Treb Ciach; `body_weights` em `tools/blender/lib.py` corrigindo pesos de quadril/braços nos `.glb`.
- Validação: `node tools/check-roster.mjs` ok, `npm test` (147/147) ok, `npm run moves` ok, `npm run build` ok.

## v5.38.0 — O Morro do Quibungo

- Versão: `VERSION` 5.37.1 → **5.38.0**. Data: 2026-11-20.
- Dono: "prepare um novo mapa, o sertão onde teve a luta contra o quimbungo, busque referências nos episódios"; depois
  "pode lançar o mapa por enquanto" (vai virar uma fase nova do Outro Lado).
- Referências: HEX ep. 5, 2h05–2h48 (19 prints em `Referencias visuais/Mapas/sertao-quibungo/`); seção 4b em
  docs/REFERENCIAS-MAPAS.md. Disposição dos objetos e a versão de dia: PROPOSTA.
- Testado no navegador (Explorar, as duas versões, console sem erros); `npm test` (125), `npm run check`, `npm run moves`,
  `vite build` (em outra pasta) ok.

## v5.37.1 — Os Visitantes do Samhain

- Versão: `VERSION` 5.37.0 → **5.37.1**. Data: 2026-11-20.
- Dono: "deixe 20 aldeões em treb e não apenas 15, pois tem os visitantes de treb ciach. Então 5 casas terão 2 aldões e
  caso um morra, tem o outro ainda, como duas chances." "Sim, lance". Quais casas e a meia vida da volta: PROPOSTA.
- Testado no navegador (SamhainVillage isolada): 20/20 → 19/20 com a casa acesa → 17/20 ao apagar de novo.
- `npm test` (125), `npm run check` ("Tudo certo.") ok.

## v5.37.0 — O Carniçal de Lodo

- Versão: `VERSION` 5.36.0 → **5.37.0**. Data: 2026-11-20.
- Dono: "termine o modelo do carniçal e suba ele."
- Construído pelo Blender MCP (`mcp_build`), comparado com as referências; renders de retrato, frente e costas no jogo.
- `npm test` (125), `npm run check` ("Tudo certo."), `npm run moves`, `vite build` (em outra pasta) ok.

## v5.36.0 — A Noite Mais Justa

- Versão: `VERSION` 5.35.0 → **5.36.0**. Data: 2026-11-20.
- Dono: feedback de Treb Ciach no coop (parte 2 em tela só, menu de melhorias sobre a divisão, parte 1 difícil demais
  no Difícil/Super Difícil e parte 3 fácil, a árvore recuperando rápido), sem escolha de poder depois do chefe final,
  dano ao resgatar sem ficar impossível, gacha de 4 h para 3 h e o preço errado no botão. "Sim, lance".
- Testado no navegador (coop local, Treb Ciach Normal): cartas em tela cheia, corredor em tela única, plano da Árvore
  7-8-8-9-10-11-12-17, resgate com 3 Assombrações em volta (apanhou, foi interrompido, retomou e levantou), XP depois
  do fim sem cartas; console sem erros. Números de equilíbrio: PROPOSTA.
- `npm test` (125), `npm run check` ("Tudo certo."), `npm run moves`, `vite build` (em outra pasta) ok.

## v5.35.0 — O Sobre em Dia

- Versão: `VERSION` 5.34.1 → **5.35.0**. Data: 2026-11-20.
- Dono: "atualize a pagina de sobre"; "e na verdade chico, lirio, guizo, também são de transmissão".
- Testado no navegador: os 5 retratos de chefe carregam, filtro Transmissão com Dara, Chico, Lírio, Guizo e o
  Estrangeiro, sem erros no console, sem rolagem lateral no celular (375 px).
- `npm test` (125), `npm run check` ("Tudo certo."), `vite build` (em outra pasta) ok.
- Fora deste lançamento: o Carniçal (remodelagem pausada) e as mudanças do Outro Lado em andamento em outra sessão.

## v5.34.1 — Cada Arma no Seu Jeito

- Versão: `VERSION` 5.34.0 → **5.34.1**. Data: 2026-11-20.
- Dono: "arrume isso depois pode dar commit push e fazer a tag" (a maça do Gaius, o mangual da Carina e o arco da
  Amália usavam cortes de espada).
- Testado no navegador: folhas das poses de acerto dos três (a maça abaixava demais e foi erguida); combo em luta contra
  o Marius sem erros (Gaius 142, Carina 108, Amália 99 de dano).
- `npm test` (125), `npm run check` ("Tudo certo."), `npm run moves`, `vite build` (em outra pasta) ok.

## v5.34.0 — A Lança e o Metal

- Versão: `VERSION` 5.33.0 → **5.34.0**. Data: 2026-11-20.
- Dono: "Marius deveria ser um personagem grande como o dalmo"; "veja se é possivel adicionar textura de metal nessas
  armaduras"; "As animações de bater com uma lança [...] Deve ser possivel segurar o botão de lançar a lança [...] Xande
  precisa de um upd, ao ele usar o amaldiçoar arma, deveria amaldiçoar o skate dele também".
- Referências: wiki (aparência dos dez da Ordo); Marius "cerca de 2 metros, bem parrudo e robusto".
- Testado no navegador: Marius ao lado do Dalmo no Blender; closes do metal; folha das poses de lança; arremesso em luta
  (toque 38, carregado 68 = 1,8×) com a barra; Xande amaldiçoado bloqueando o Marius (14 devolvidos, Conhecimento).
- `npm test` (125), `npm run check` ("Tudo certo."), `npm run moves`, `vite build` (em outra pasta) ok.

## v5.33.0 — Fiéis ao Cânone

- Versão: `VERSION` 5.32.1 → **5.33.0**. Data: 2026-11-20.
- Dono: "os personagens precisam estar fieis, com mecanicas proprias, especiais proprios [...] o sacrificio do rancor é
  o kian no corpo do veritus"; "o veritus fugiu do hexatombe e nao se tornou monstruoso, ele ganhou mesmo sendo um
  sacrificio".
- Referências: wiki Ordem Paranormal (fichas de cada um, "Kian", "Ritos do Hexatombe"), lidas no navegador.
- Testado no navegador (Igreja): as 40 habilidades e os 10 especiais disparados por script, sem erros; Mãos Nuas
  executando no último ponto, Pavio Curto (raiva 200 → 160, −40% pela Imperceptível), De Ferro (absorveu 300 → 272),
  Duelo prendendo no círculo, A Revelação virando `veritus_kian` (sem elmo, cabelo, rituais do Kian).
- `npm test` (125), `npm run check` ("Tudo certo."), `npm run moves`, `vite build` (em outra pasta) ok.

## v5.32.1 — O Líder Loiro

- Versão: `VERSION` 5.32.0 → **5.32.1**. Data: 2026-11-20.
- Dono: "faça oque faltou"; "celestine tem que ficar junto a eles, pode tirar o titulo portadores e dar o titulo de
  reliquia pro ferreiro"; "veritos é loiro e está muito feio, precisa de um remodel completo".
- Referências: wiki "Veritus" (arte do Livro de Regras, miniaturas com e sem elmo, Hexatombe), vistas no navegador.
- Modelos no Blender vivo (MCP, 4 vistas + closes da cabeça), cabelo conferido por raio contra o elmo; `build.mjs`.
- Testado no navegador: lineup das duas versões (frente e costas), `hair` escondido por padrão, closes do Nero e da
  Karise, barras dos Vampiros (`hb-vampRed` e `hb-vampire` com o `awakened`). Retratos regenerados (Veritus, Rancor,
  Cornelius, Nero, Karise).
- `npm test` (125), `npm run check` ("Tudo certo."), `npm run moves`, `vite build` (em outra pasta) ok.

## v5.32.0 — A Ordo Calamitas Completa

- Versão: `VERSION` 5.31.2 → **5.32.0**. Data: 2026-11-20.
- Dono: "foque 100% agora em finalizar a equipe da ordo calamitas [...] modele-os e quando finalizar dê commit e push numa
  versão nova"; o especial só com Nero, Veritus, Amalia, Celestine, Faustus, Gaius, Marius e Remus; o Veritus com duas
  versões (a de armadura e a do Hexatombe, com o Estigma nas costas); barras da Ordo em azul e dos Vampiros em vermelho.
- Cânone: `lore/ORDO-CALAMITAS.md` (wiki de cada um). Números, nomes de golpes, especiais e falas são PROPOSTA.
- Modelos feitos e conferidos no Blender vivo (MCP, 4 vistas), depois `build.mjs` (meshopt; ~0,64–0,94 MB cada).
- Testado no navegador: os dez no lineup (frente e costas), luta Faustus × Cornelius (lança, escudo, gládio, barras azuis,
  Tirar Capacete some com o elmo), o Estigma nas costas, o especial de equipe da Ordo (Veritus + Nero + Faustus).
- `npm test` (125), `npm run check` ("Tudo certo."), `npm run moves`, `vite build` (em outra pasta) ok.

## v5.31.2 — Uma Cartela de Cada Vez

- Versão: `VERSION` 5.31.1 → **5.31.2**. Data: 2026-11-20.
- Dono: "vi que o especial do velisar está incrível, mas alguns textos sobrepõem outros, aparecem antes de sumir o outro".
- Testado no navegador: registro quadro a quadro dos textos na tela durante o especial (uma cartela por vez, nada junto)
  e prints das duas cartelas.
- `npm test` (125), `npm run check`, `vite build` (em outra pasta) ok.

## v5.31.1 — O Passe no Blender

- Versão: `VERSION` 5.31.0 → **5.31.1**. Data: 2026-11-20.
- Dono: "liguei o MCP do blender, faça o passe nos modelos".
- Passe ao vivo: 4 vistas (frente, costas, lado, 3/4) a cada rodada no Blender MCP; conferido no jogo de perto.
- `npm test` (125), `npm run check`, `vite build` (em outra pasta) ok.

## v5.31.0 — A Missa Completa

- Versão: `VERSION` 5.30.0 → **5.31.0**. Data: 2026-11-20.
- Dono: capa do Velisar melhor; especiais próprios para Alvira, Velisar e Zéfero; Zéfero mais animalesco, curvado,
  quase de quatro, com a corrente no pescoço arrastando; cadeiras da igreja viradas para a mesa; o especial dos
  Vampiros com todos juntos (Zéfero solto da coleira, Alvira crava a arma, Raziel devora e arranca um membro só no
  fim da partida, Velisar voando do alto com a capa aberta contra a luz, Sabara crava as espadas e morde). Referência
  da cena do Velisar: a imagem com a capa aberta em asas.
- PROPOSTA: falas e nomes dos especiais próprios.
- Testado no navegador (passos manuais): os três especiais próprios; a Missa de Sangue completa; o braço arrancado
  só no ponto de partida; sem erros no console.
- O passe pelo Blender MCP ao vivo ficou pendente: o servidor do addon não estava ligado (porta 9876). Os modelos foram
  refeitos pelo Blender sem interface (`build.mjs`).
- `npm test` (125), `npm run check`, `vite build` (em outra pasta) e `npm run moves` ok.

## v5.30.0 — O Ator e o Espécime

- Versão: `VERSION` 5.29.0 → **5.30.0**. Data: 2026-11-19.
- Dono: "faça os membros que faltam dos vampiros".
- Cânone pelas páginas da wiki (Velisar, Zéfero, Vampiros) e a arte de corpo inteiro de cada um. PROPOSTA: os números,
  o Navalhas e o Bote no □, o Rosnado, Solto da Corrente, Faro de Sangue, os especiais (O Beijo Sangrento, Espécime) e
  os despertares (Lorde Ruthven, Sem Coleira), as falas.
- Telemetria focada (12 personagens, 2 lutas por par, Igreja): Velisar 25% sem ajuste → 66% com 1.2/0.88 (ficou o meio-termo 1.12/0.92); Zéfero 34% sem ajuste (+6% de dano). Medir de novo numa rodada geral.
- Testado no navegador: os dois modelos de frente e de perto, luta CPU × CPU sem erros.
- `npm test`, `npm run check`, `vite build` (em outra pasta) e `npm run moves` ok.

## v5.29.0 — O Suvaco de Hexatombe

- Versão: `VERSION` 5.28.0 → **5.29.0**. Data: 2026-11-19.
- Dono: "rever o mapa do suvaco seco por completo, arrumar os bugs, tem predios se sobrepondo e predio dentro do suvaco
  seco, sem contar que a geladeira foi removida … quero que busque referencias em hexatombe e refaça esse mapa na
  mesma ideia de jogar dentro e fora do bar, mas dessa vez fiel ao original".
- Referências: ep. 2 de Hexatombe (37:10–39:15: a rua, a fachada e o salão) e os renders do modelo 3D oficial na wiki
  (Base da Ordo Realitas). PROPOSTA onde as imagens não mostram: as medidas do salão, o lado da viela, os prédios em
  volta, os nomes nos panfletos.
- Testado no navegador: a fachada e o salão vistos de várias câmeras, a câmera da luta na calçada, a colisão nas três
  portas, na viela e nas duas ruas.
- `npm test`, `npm run check`, `vite build` (em outra pasta: `dist/fx` no disco E: dá "arquivo corrompido e
  ilegível") e `npm run moves` ok.

## v5.28.0 — Febre do Ouro

- Versão: `VERSION` 5.27.2 → **5.28.0**. Data: 2026-11-19.
- Dono: "adicionar ao modo outro lado: Febre do Ouro … Arrumar as capsulas do final do mapa da tv varminho, caso esteja
  jogando coop, deve ter duas … Quando apenas um dos players no coop morrem, o player morto deve ficar caido no chão se
  rastejando …".
- Números (PROPOSTA): Febre 4% por baú, 30 s (uma sala de luta dura 40–70 s; quem mata a cada 3 s segura a sala
  inteira), +3 s por abate, moedas ×2. Caído: 25 s, 0,5 m/s; resgate 2 s; caixão 5 s a metade do preço.
- A sala limpa e a próxima sala ainda levantam quem está caído (regra antiga do dono), mas não quem está no caixão.
- Testado no navegador (coop na Torre): febre (barra, moedas, abate +3 s, fim), rastejar, resgate com a mão e a aura,
  caixão, reviver pago (20 moedas) com a tampa abrindo e a luz, os dois leitos (só sai com os dois; pular sai do leito).
- `npm test`, `npm run check`, `vite build` e `npm run moves` ok.

## v5.27.2 — A Foto do Bar

- Versão: `VERSION` 5.27.1 → **5.27.2**. Data: 2026-11-19.
- Dono: "ARRUME A FOTO DO CENARIO SUVACO SECO".
- Testados 4 enquadramentos com `renderArenaThumbs`; escolhido o do canto da porta pegando o salão inteiro.
- `npm test`, `npm run check`, `vite build` e `npm run moves` ok.

## v5.27.1 — O Bar Inteiro

- Versão: `VERSION` 5.27.0 → **5.27.1**. Data: 2026-11-19.
- Dono: "faz esse negócio de kenney entao"; "acho que já baixou tudo que precisava na pasta".
- Kits do Kenney (CC0) baixados pelo site e extraídos em `assets_src/kenney/` (fora do git): Furniture, City Roads,
  City Commercial 2.1, Car e Nature — os que o Suvaco usa. Faltam, para os outros cenários: Fantasy Town 2.0,
  Graveyard 5.0, Castle e City Suburban.
- Conferido no jogo: o salão (mesa branca com cadeiras brancas, o jogo amarelo de cervejaria) e a calçada.
- `npm test`, `npm run check`, `vite build` e `npm run moves` ok.

## v5.27.0 — Mesa de Bar

- Versão: `VERSION` 5.26.1 → **5.27.0**. Data: 2026-11-19.
- Dono: "o suvaco seco, precisa arrumar as cadeiras que estão viradas pro lado contrario da mesa, deveriam parecer
  cadeiras de bar brasileiro, aquelas brancas, e as mesas deveriam ser aquelas brancas ou da skol" (com as fotos de
  referência: o jogo branco de plástico e o jogo amarelo de cervejaria). "faça oque está pendente".
- Conferido no navegador: o especial nos bichos pelo teclado de verdade (Z) — o nome, a cena e o dano no bicho; o
  Racha com a van, as faixas e "Segura o volante!"; a van some no fim. Bateria dos carros em 8 arenas (orfanato,
  suvaco, coliseu, santo_berco, acampamento, igreja, palco, tipora) e, depois da correção, nas falhas + as que
  faltavam até o dono dizer que bastava: Van/Direção Avançada no Suvaco com dano e sem carro sobrando.
- A mesa de cervejaria tem só o redemoinho, SEM a marca escrita. Para o build completo do Suvaco
  (`node tools/blender/build.mjs suvaco`) faltam os kits do Kenney em `assets_src/kenney` nesta máquina.
- Sobra: o Racha encostado na parede ainda passa por cima de uma mesa do Suvaco por ~0,3 s num dos cantos.
- PROPOSTA: o formato das cadeiras/mesas e quais mesas são de cervejaria.
- `npm test`, `npm run check`, `vite build` e `npm run moves` ok.

## v5.26.1 — A Assombração Refeita

- Versão: `VERSION` 5.26.0 → **5.26.1**. Data: 2026-11-19.
- Dono: "as assombrações azuis devem ter remodel" (item do TODO).
- Feito pelo pipeline sem interface (`node tools/blender/build.mjs assombracao`) com renders de conferência (frente,
  lado, 3/4, cabeça, mão); conferido no jogo com a fantasia rasgada na vila do Samhain.
- PROPOSTA: o visual do espírito (o rosto, as garras, a saia, o rosto da nuca).
- `npm test`, `npm run check`, `vite build` e `npm run moves` ok.

## v5.26.0 — O Dublê e o Racha

- Versão: `VERSION` 5.25.1 → **5.26.0**. Data: 2026-11-19.
- Dono: "pode seguir o todo"; "as lanternas quando estao quase apagando atualmente piscam em amarelho e vermelho, mas
  deveria permanecer amarelo e piscar desligando e ligando. E o especial deve pegar assim como pega no modo de luta com
  o nome do especial e a animação"; "o especial da dara … pegando a van e dirigindo bem rapido dando voltas e
  atropelando o inimigo 3 vezes … arrume como esses carros de especiais vem no jogo, porque em algumas fases eles travam
  na parede, outras eles permanecem no mapa mesmo depois de acabar o golpe".
- Bateria (vila do Samhain, bicho a 3 m, jogador protegido): 53 personagens — 49 com a cena e o nome no bicho e dano;
  sem dano só os de invocar/pacto (Marionete, Esfinge, Pacto do Diabo) e o Racha antigo (a van batia nas casas). 48
  habilidades de 10 personagens sem erro, o dublê sempre voltando escondido com a vida cheia. Racha novo: 3 passadas
  (228 de dano), nenhuma van sobrando na cena.
- Não conferido com controle humano: a cena dos especiais nos bichos vista na tela, o Racha numa arena de luta, a van
  do Chico/carro do Cristopher nas arenas onde travavam.
- Ainda no TODO: o REMODEL da Assombração azul (Blender).
- PROPOSTA: o dublê (regras de tempo e de quem segue quem), a rosácea do Racha e os números, o piscar da lamparina.
- `npm test`, `npm run check`, `vite build` e `npm run moves` ok.

## v5.25.1 — A Brecha do Corredor

- Versão: `VERSION` 5.25.0 → **5.25.1**. Data: 2026-11-19.
- Dono: "nao pode ser possivel usar habilidades na parte 2 de treb ciach, ainda tem essa moita verde que tampa o
  caminho. A sniper de arthur agora nao está funcionando nem o especial está … como o dystopia deveria se chamar
  dystopia … arma de sangue + templo do ódio, deveria dar … a movimentação lateral da parte 2 está muito lenta, usei um
  ataque de teste na parte 2 e a tela ficou preta. As assombrações nao deveriam cercar o personagem na cutscene, mas
  encurralar ele pra ele fugir pelo corredor".
- A "moita": raios da câmera no corredor acertavam `static_MAT_CLOTH_hill_moor` (#3c4937) a 0,3 m — um morro grande
  que a limpeza por peça deixava. Depois do corte, o mais perto ficou a 4 m (fora do caminho).
- A cena: conferida por números (nenhuma Assombração a menos de 90° da saída vista de quem joga; ele termina virado para
  a entrada). A tela preta: provavelmente a cena de um golpe/especial no corredor; agora não há golpes lá.
- Não conferido em jogo com controle humano: a sniper e o Solo do Abutre nos bichos, o lado mais rápido, a cena nova.
- PROPOSTA: a abertura do arco, a velocidade do lado (×1,15) e o corte dos morros.
- `npm test`, `npm run check`, `vite build` e `npm run moves` ok.

## v5.25.0 — A Horda e a Porta Aberta

- Versão: `VERSION` 5.24.2 → **5.25.0**. Data: 2026-11-19.
- Dono (jogou com o Chris no Normal e o Henri no Fácil): "o mapa está no de dia e não o pós tempestade … as 3 partes em
  tempestade"; "A fase 3 durou muito pouco"; "tem que ter pelo menos algo pegavel na parte 2, atualmente tudo pegavel
  fica no meio do ataque"; "Deve ter mais um indicador visual que as casas nao estao protegidas pelo fogo … é bem dificil
  de distinguir qual casa está sendo atacada"; "o final da parte 1 no modo normal está muito dificil"; "a porta … deve
  estar aberta … até a ultima onda onde aparece a cutscene onde conseguimos fechar a porta"; "o player tem que estar
  fugindo de uma onda de bichos que aparece em uma cutscene"; "os baus de loot poderiam ser customizados dessa fase";
  "as assombrações azuis … devem dar mais dano que a fantasia, os primeiros assombrações estao muito fracos"; Tipora:
  "zumbis de sangue enormes deviam dar mais dano e te arremessar pra longe, devia ter alguns zumbis de tinta que jogam
  tinta"; "Amigo imaginario aparentemente nao tem aquela fraqueza … matar as criaturas que ele invoca devia ter a chance
  de dropar algo relacionado a tinta"; "a mira parece meio bugada … a sniper do arthur".
- Teste (`dev/samhainPlay.js`, Normal, CPU Difícil + roteiro): antes, a vila caía na tempestade (15 → 0). Depois: vila
  460 s (5 aldeões no começo da tempestade, venceu), corredor 63 s (5 brasas/fagulhas), Árvore (7 ondas) 220 s com a porta
  no mínimo em 85% → a Árvore passou a 8 ondas maiores: 285 s, porta mínima 73%, a cena do alçapão fechando rodou.
- Não conferido: o visual (o painel do navegador estava oculto: domo, coluna, seta, horda, alçapão aberto, caixa da
  Vigília, o cuspe de tinta); a mira da sniper e a brecha do Amigo em jogo; o cuspidor e os gigantes em Tipora.
- Não feito nesta versão: a animação dos ESPECIAIS nos bichos do Outro Lado (cada especial tem só o golpe nos bichos,
  sem a cena — são 27 especiais) e o REMODEL da Assombração azul (Blender MCP); a árvore/folhagem que tampa a vista do
  corredor (não achei o objeto sem ver a tela).
- PROPOSTA: todos os números, o domo/coluna/seta, a horda, as fagulhas, o alçapão aberto e a cena, a caixa da Vigília,
  o cuspe, a brecha e a Tinta Seca.
- `npm test`, `npm run check`, `vite build` e `npm run moves` ok.

## v5.24.2 — A Barreira que Queima

- Versão: `VERSION` 5.24.1 → **5.24.2**. Data: 2026-11-19.
- Dono: "o fogo deveria ficar no chão até eu acender a lanterna e devia ser maior para dar dano nas assombrações".
- Achado: o fogo nunca queimava (a Assombração empurrada para a borda saía do teste de distância). Conferido numa
  simulação em Node (mundo falso): 60 s aceso sem lanterna, a Assombração parada na borda (4,65 m) perdendo 60/s; depois
  da lanterna, apagou entre 11 e 13 s.
- PROPOSTA: raio, dano e os 12 s depois da lanterna.
- `npm test`, `npm run check` e `vite build` ok. Não conferido em jogo com controle humano.

## v5.24.1 — Itens Só na Árvore

- Versão: `VERSION` 5.24.0 → **5.24.1**. Data: 2026-11-19.
- Dono: "Os itens como a tocha, e a lanterna de porco só devem aparecer na parte 3 e nao na 1". O combustível também
  saiu da vila (sem a tocha ele não serve para nada).
- Conferido: na fase inteira (bateria), os itens existem na Árvore; a única criação de `SamhainItems` é a do `startTree`.
- `npm test`, `npm run check` e `vite build` ok.

## v5.24.0 — A Noite Inteira em Treb Ciach

- Versão: `VERSION` 5.23.0 → **5.24.0**. Data: 2026-11-19.
- Dono: "a primeira parte tem que durar um pouco mais e não ter que ficar upando na parte 3 … sem essas caixas de xp na
  parte 3. O player tem que conseguir upar o maximo possivel na parte 1, pegar umas recompensas que ficam no caminho da
  parte dois … que não pode ser fácil de pegar, e nada interrompe a parte 2, ele só resgata ao chegar na parte 3"; e
  "lance essa fase numa versão só".
- Consolidação: no menu (`version.js` `CHANGELOG`) e no `CHANGELOG-CLIENTE.md`, as entradas 5.22.0 e 5.23.0 foram
  trocadas por esta, que descreve a fase inteira com os números atuais (o texto da 5.22.0 estava velho: lamparinas
  "3% até 45%", "14 tiram uma onda"). `CHANGELOG.md` e este arquivo mantêm o histórico técnico.
- Bateria da fase inteira (`fullRun`, CPU Difícil sem guardar o alçapão, sem itens e sem pegar brasas): a vila passou de
  ~300 s para 420–650 s, chegando à Árvore no nível 9–10; Normal venceu 2/2 (porta 47% e 59%); Difícil perdeu na
  última onda (5/5) → a porta do Difícil 1800 → 1900 (Muito Difícil 1750), sem nova rodada.
- PROPOSTA: as brasas (nome, XP, posição no bote), a cura ×0,5 na Árvore e os números de ondas/XP.
- Não conferido em jogo com controle humano: pegar a brasa no corredor e a janela "RESGATE" abrindo na Árvore (a CPU da
  bateria corre pelo meio e não pega brasas).
- `npm test`, `npm run check`, `vite build` e `npm run moves` ok.

## v5.23.0 — O Fogo da Vigília

- Versão: `VERSION` 5.22.0 → **5.23.0**. Data: 2026-11-19.
- Dono: "isso no jogo já está ultrapassado, poderia ter um jeito melhor de explicar pro jogador, talvez num roda pé da tela
  de carregamento poderia ter umas dicas … o player pode mudar a dica clicando pros lados e clicar A para sair quando
  carregar por completo"; "temos que melhorar a responsividade e jogabilidade dos outros dispositivos, como o mobile".
- Dono sobre os itens: "a lanterna de porco que é como uma flashbang nos monstros, mas tem que atear fogo nela"; "o player
  tem que achar oque a eileen usa pra atear fogo no chão … depois ele tem que achar a lanterna de porco"; "o gwayne acha um
  combustivel … e quem coloca fogo é a eileen … pode ser algum npc que vem de tempos em tempos trazendo alguns itens";
  "melhor o aldeão vir e dropar o item no chão e voltar pra dentro". E: "o efeito das lamparinas nas ondas é apenas um
  leve enfraquecimento"; "Melhore o mapa por completo com mais detalhes nesses pontos, nao só o da arvore, as 3 partes".
- Conferido no jogo: o rodapé (troca, sozinho, A/toque para começar) no PC e no celular deitado (740×360, toque); a HUD do
  Outro Lado no celular (vila e Árvore); o ciclo inteiro dos itens (combustível → tocha → barreira → lanterna acesa →
  clarão ofuscando 2 Assombrações).
- Balanceamento da Árvore (`dev/samhainBattery.js`, CPU Difícil sem guardar o alçapão e sem usar itens), com o
  enfraquecimento leve: Normal 8 venceu 2/2 (19%, 47%), Difícil 10 venceu 2/2 (31%, 7%); Normal 0 perdeu 2/2 → a porta
  do Normal 1950 → 2150. Depois: Normal 0 venceu 2/3 (37%, 33%) e a 3ª chegou ao limite de 420 s com a porta em pé (6%).
- PROPOSTA: o aldeão mensageiro (genérico, sem Gwayne/Eileen), a ordem dos itens, tempos, alcance e dano, e todos os
  enfeites novos (alçapão, portas, corredor).
- `npm test`, `npm run check`, `vite build` e `npm run moves` ok.

## v5.22.0 — A Noite do Samhain em Treb Ciach

- Versão: `VERSION` 5.21.2 → **5.22.0**. Data: 2026-11-19. O MAPA NOVO DE TREB CIACH numa versão só (dono: "Quero que todo esse
  mapa novo de treb ciach lance numa unica versão com uma unica changelog explicando tudo"): parte 1 (a vila), parte 2 (o
  corredor) e parte 3 (a Árvore Anciã). Referências: o REVELANDO, os eps. 1–3 de A Vigília e o mapa da wiki em
  `Referencias visuais/Mapas/treb-ciach/` (a Árvore: AV01_0h55–1h52 e AV03_3h27–3h31; o ep. 2 não mostra o campo).
- Dono sobre a Árvore: "bem maior e mais grossa, use a da série como referencia, compare com o tamanho dos personagens";
  "a porta que deve ser protegida deve ser quase uma porta de porão, mais pro chão"; "uma barra de vida pra mostrar o quão
  protegidas as pessoas que estão na arvore estão". Escala medida no ep. 3 (3h30): o tronco ~4 personagens de largura.
- Conferido no jogo: a vila (perde sem reacender; vence com as casas protegidas), o corredor (45 s no Normal, as lamparinas
  acendem, as escolhas de nível esperam a chegada), a passagem corredor → Árvore (fade, sem erros, o cenário volta), a
  derrota na Árvore ("A porta do arsenal caiu", sem voltar à vida com moedas) e a vitória (a recompensa).
- BALANCEAMENTO da Árvore (`dev/samhainBattery.js`, a CPU Difícil lutando SEM guardar o alçapão): Normal vence com 0
  lamparinas (fim 22%) e com 8 (27–51%); Difícil com 10 em metade das vezes; Muito Difícil e Aniquilação perdem sem
  guardar o alçapão (de propósito: ali é preciso defendê-lo). Antes do ajuste o Normal perdia com 0 e com 8.
- Dono: "porque a assombração estava tão grande? Elas tem que ter tamanho normal, no maximo algumas com uns 20cm mais
  alta por conta da roupa": o modelo a 0,93 (`ASSOMBRACAO_FIT`), a forte do mesmo tamanho, Broén 2% maior (antes 1,18 e
  1,71), flutuando 6 cm (antes 18), a multidão do corredor 0,96–1,05 (antes até 1,2). Medido no jogo: a mais alta, com a
  máscara de chifres, fica ~20 cm acima do personagem. A bateria da Árvore repetida depois: o equilíbrio se manteve.
- PROPOSTA: a Assombração de Broén, todas as quantidades, a vida das lamparinas e do alçapão, o reacender, os tempos e
  o dano do corredor, o corte das lamparinas; o corredor e a clareira são procedurais provisórios (refazer no Blender MCP).
- `npm test`, `npm run check`, `vite build` e `npm run moves` ok.

## v5.21.2 — Agarrões na Medida

- Versão: `VERSION` 5.21.1 → **5.21.2**. Data: 2026-11-19. O que ficou pendente na v5.21.1 (as animações de golpe com o
  Amigo maior), conferido a pedido do dono ("continue") e lançado com o "Pode lançar".
- Conferido no jogo (luta Amigo × Dante, golpes disparados à mão): o Derreter prendia o Dante a 1,0 m, dentro do manto;
  agora a 1,22 m, na frente, com a garra e o capuz por cima. Agarrão: puxa de 6 m até 1,6 m. Dissolver: engole (dentro
  do manto, como deve) e solta a 2,5 m, com as escalas de volta a 1. O chefe (maior) não foi testado. Save do Outro
  Lado sem tentativa pendurada.
- `npm test` 124/124, `npm run check`, `vite build` e `npm run moves` ok.

## v5.21.1 — O Amigo Enorme

- Versão: `VERSION` 5.21.0 → **5.21.1**. Data: 2026-11-19. Dono: "cobras ficam bugadas no chão, percebi agora que o
  amigo imaginario está pequeno, ele devia ser maior. Baús devem sumir depois de um tempo abertos e devem aparecer
  outros, talvez a cada duas ondas, balanceie isso. falta a foto no menu de escolher fase." / "nao é pra aumentar só o
  amigo imaginario chefe, é pra melhorar o personagem dele jogavel e ajustar o tamanho dele também". Lançada com o
  "Pode lançar".
- Cânone (wiki "Amigo Imaginário"): "aparência curvada e enorme", "dois enormes braços secos e escuros", e o "Frenesi de
  Sangue" (mais rápido, agressivo e resistente). PROPOSTA: as medidas (≈ 2,9 m; a wiki diz "chegando aos dois metros"),
  o chefe ×1,2/×1,35 e os números dos baús.
- Conferido: o modelo no Blender MCP (4 vistas, ao lado de um cilindro de 1,75 m); no jogo, as cobras deitadas, os baús
  (aberto some, o fechado fica), a foto no menu de fases e o Amigo jogável ao lado do chefe e de um zumbi. Não
  conferido de perto: as animações de golpe com os ombros abertos. Save do Outro Lado guardado e devolvido.
- `npm test` 124/124, `npm run check`, `vite build` e `npm run moves` ok.

## v5.21.0 — Os Infectados da Ilha

- Versão: `VERSION` 5.20.0 → **5.21.0**. Data: 2026-11-19. Dono: "Faltou as ondas de porcos infectados, cobras, e lobos.
  Ondas onde tem os 3 tipos de infectados. Isso altera conforme a dificuldade selecionada" / "na sua forma transformada
  pode ser TODO MUNDO VAI MORRER e ele fica com raiva, invoca esses zumbis de tinta e as cobras juntos aos outros
  animais" / a descrição do Zumbi de Tinta (sem rosto, buraco de mordida com sangue, cabelo cobrindo, curvado, rastro
  de tinta). Lançada depois do "Pode lançar", com Tipora completa (o dono pediu para segurar até lá).
- PROPOSTA: as proporções das ondas (`WAVE_DIFF`), as vidas (`FOE_HP`), o limiar da fúria (50%), o bando e os reforços
  por dificuldade, os números da cobra e do Zumbi de Tinta.
- Conferido no jogo (Normal, save guardado e devolvido): a onda 4 nasceu com zumbi, Zumbi de Tinta, javali, cobra e
  lobo; com 49% de vida o Amigo virou TODO MUNDO VAI MORRER e chamou 2 Zumbis de Tinta, cobra, javali e lobo. Os modelos
  conferidos no Blender MCP (o Zumbi de Tinta já posado curvado). Não conferido: a fase inteira jogada do começo ao fim.
- `npm test` 124/124, `npm run check`, `vite build` e `npm run moves` ok.

## v5.20.0 — Dificuldades Trancadas

- Versão: `VERSION` 5.19.0 → **5.20.0**. Data: 2026-11-19. Dono: "Tranque as dificuldades, para jogar no dificil o
  player tem que ter ganhado essa mesma fase no normal, assim por diante, apenas o normal e fácil são liberados, mas
  fácil nao libera o dificil, para liberar a proxima fase tem que ter ganhado pelo menos no fácil para liberar, mas
  apenas terá fácil e normal na proxima, tem que ganha-la no normal para liberar o dificil dela."
- Conferido: a regra não se contradiz. A abertura da próxima fase já era por qualquer vitória (`phaseCleared`). Decisões
  de implementação: uma dificuldade já vencida antes da regra nunca tranca; online (dois saves) fica tudo aberto; o
  "PRÓXIMA FASE" com uma dificuldade ainda trancada lá cai para a mais alta aberta e avisa no botão.
- Também: o nome "Proteja a Ilha de Tipora" (pedido do dono). Conferido no jogo: a dificuldade de Tipora num save novo
  mostra Fácil e Normal abertos e Difícil, Super Difícil e Aniquilação trancados com o que falta.
- Fora desta versão (em andamento, sem commit): javali e cão de tinta remodelados e a cobra infectada nova.
- `npm test` 124/124, `npm run check`, `vite build` e `npm run moves` ok.

## v5.19.0 — Ondas em Tipora

- Versão: `VERSION` 5.18.1 → **5.19.0**. Data: 2026-11-19. Dono: "Ondas em Tipora" (escolhido entre as opções do modo
  Ondas), com a decisão de 2026-11-18: "essas fases de ondas como treb ciach e ilha de tipora serão fases do modo outro
  lado, e terá uma explicação de como funciona a fase, tanto no menu de seleção quanto na propria fase".
- Cânone: as criaturas da ilha (wiki, imagem enviada pelo dono em 2026-11-19): Zumbis de Sangue, Amigo Imaginário,
  Zumbi de Tinta, Javalis Infectados, Cobras Infectadas e Cachorros Selvagens Infectados. Nesta versão só os que já têm
  modelo (Zumbis de Sangue e o Amigo); os outros quatro ficam no TODO (modelos no Blender MCP).
- PROPOSTA: o Zumbi Gigante como minichefe, o Amigo como chefe da última onda, as quantidades e a posição na ordem
  (O Segredo na Ilha, 2021, antes de Sinais do Outro Lado, 2022).
- Conferido no jogo (CPU Difícil no lugar do Joui, vida reposta abaixo de 30%): Fácil com 7 ondas (3, 4, gigante, 5, 5,
  gigante, chefe), o Amigo caiu aos 274 s, recompensa → fim → tela "FASE CONCLUÍDA" abrindo a Torre. Prints da onda 1,
  do gigante e do chefe. O save do Outro Lado foi guardado antes e devolvido depois.
- `npm test` 123/123, `npm run check`, `vite build` e `npm run moves` ok.

## v5.18.1 — CPU Contorna

- Versão: `VERSION` 5.18.0 → **5.18.1**. Data: 2026-11-18. Dono: "vi que os cpu x cpu ficam presos na fogueira, eles
  deveriam identificar se tem algo no caminho deles impedindo de atacar o adversario".
- Causa: a CPU andava em linha reta até o adversário (`move`); só o atirador fugindo olhava o cenário
  (`fleeDirection`). Agora todo andar da CPU passa por `steerAround` (em `produce`), que contorna o obstáculo.
  Fora quando há botão apertado (a direção escolhe o golpe) e colado no adversário.
- Medido no jogo (Treb Ciach, Dante × Kaiser, CPU Difícil dos dois lados, 3 largadas em lados opostos da fogueira,
  6 s cada): quadros parados encostados na fogueira 242 → 68 (o que sobra é em boa parte a CPU parada mirando).
- `npm test` 122/122, `npm run check`, `vite build` e `npm run moves` ok.

## v5.18.0 — A Vila do Samhain

- Versão: `VERSION` 5.17.0 → **5.18.0**. Data: 2026-11-18. Dono: "assista o ep 3 de a vigilia para ter mais noção do
  mapa" + "era só pra você ver se tem algo pra atualizar na parte da vila".
- Ep. 3 visto no VOD do YouTube (miniaturas a cada 2,5 min e 24 prints em `Referencias visuais/Mapas/treb-ciach/
  episodios/AV03_*.jpg`). Entrou na vila (base canônica nos prints; forma PROPOSTA): o PÓRTICO de madeira com a GALHADA
  de cervo clara na frente de cada casa (2h48), a LAMPARINA da Chama de Proteção pendurada nele (o episódio é a Vigília
  acendendo de porta em porta) e os CORDÕES de globos de vidro azul, âmbar e rosa entre as casas (0h58, 2h48).
- A galhada e a lamparina iam primeiro em cima da porta, mas o beiral de palha desce na frente dela e tudo ficou por cima
  do telhado: viraram o pórtico, fora do beiral (como no print). Os cordões também saíram para fora do beiral.
- Ficam para depois (TODO): silhuetas fantasiadas e Assombrações na fogueira, a tempestade com trovões na versão do
  Samhain, a Árvore Anciã e as fases de ondas.
- Conferido no jogo nas duas versões; sem erro no console. `npm test`, `npm run check`, `vite build` e `npm run moves` ok.

## v5.17.0 — Mais Fusões

- Versão: `VERSION` 5.16.0 → **5.17.0**. Data: 2026-11-18. Dono: lista colada ("Mais fusões de poderes").
- 5 fusões novas (PROPOSTA: nomes, receitas e números), uma por par de passivas que ainda não tinha fusão, no mesmo
  molde das 7 da v4.54.0 (a 1ª passiva no máximo + a 2ª em nível 1; 30% por baú com a receita pronta, 3% depois
  de descoberta): MENTE DESPERTA (Sanidade +30%, recargas ×0,94, Drenar Energia ×0,7), FLUXO PARANORMAL (recargas
  ×0,9, habilidades +8%), EXECUÇÃO (crítico +8%, físico +10%), BANQUETE DE SANGUE (roubo de vida +3%, cura ao
  derrotar +3%) e OCULTISTA ESTUDIOSO (XP +15%, ímã +50%). A tela DESCOBERTAS fecha 3 linhas de 4.
- Fusões do KIT do personagem ficam para depois (o TODO dizia "talvez").
- `npm test` 121/121, `npm run check`, `vite build` e `npm run moves` ok.

## v5.16.0 — A Escola Cresce

- Versão: `VERSION` 5.15.0 → **5.16.0**. Data: 2026-11-18. Dono: lista colada ("Escola Nostradamus com mais variedade
  de salas (pátio com cantina, almoxarifado sem saída e outras)") e "aproveite pra atualizar o site do Sobre".
- Escola: 4 salas novas no `escola.glb`, à direita das atuais (x 0…68, z −36…−20), feitas no Blender MCP:
  PÁTIO DA CANTINA (6 pilastras com vigas, 4 mesas, balcão com cardápio, máquina de refrigerante), ALMOXARIFADO
  (3 estantes de aço, armário, carrinho, balde e esfregão), SALA DOS PROFESSORES (mesa de reunião, escaninhos, sofá;
  PROPOSTA) e BANHEIRO (4 cabines, pias e espelho rachado, poça; PROPOSTA, sala de espreita).
- Almoxarifado sem saída (`kind: 'stash'`): sem luta, todos os pontos de baú com sorte (como o cofre), 2 gavetas;
  a única porta volta à sala de antes no mesmo estado (portas sorteadas, cadeados ainda fechados, a chave se ainda
  estava na gaveta), sem baú novo e sem contar sala. Nunca é a única porta, aparece no máximo uma vez por descida.
- Sobre: eyebrow do Outro Lado na v5.16.0, Escola com as salas novas, especiais de equipe com momento próprio, card
  "Fusões de poderes" (grade de 2 colunas); os 4 retratos que faltavam no elenco renderizados no jogo (webp 0,82).
- Conferido no jogo: almoxarifado (3 baús, 2 gavetas, a volta na porta certa com as portas de antes), pátio e
  professores com zumbis, banheiro com espreita; sem erro no console. `npm test` 120/120, `npm run check`,
  `vite build` e `npm run moves` ok.

## v5.15.0 — A Névoa da Força D

- Versão: `VERSION` 5.14.0 → **5.15.0**. Data: 2026-11-18. Dono: "sim, Força D" (momento próprio do especial da Força D).
- `CHOREO.forca_d`: a NÉVOA DA FORÇA D (PROPOSTA; base canônica: a CINERÁRIA do Kaiser e a fala "a névoa fecha o
  caminho"; os golpes de antes ficam). Em S+6,0 o Kaiser diz "Cinerária.", a névoa (fumaça clara, `kind: 'smoke'`,
  renovada por 1,5 s) fecha em volta do alvo e todos somem nela a 3,6 m; cada membro sai a 1,05 m de um lado diferente,
  golpeia (`STRIKE` por id) e volta para a névoa, em ~1 s para o grupo todo; a névoa abre para fora e a equipe aparece
  em leque atrás do Kaiser (`pullBack`). A névoa leva um pedaço do dano (`splitDamage` em n+1). A cena passa de 6,4 s
  para ~7,5 s com os oito.
- A primeira névoa (cinza-escura) sumia no cenário vermelho do Ferro Velho; clareada e engrossada depois do 1º print.
- Conferido no jogo (Kaiser, Joui e Dante × Nubi): falas em ordem, a névoa visível, os golpes e a equipe formada no
  fim; sem erro no console. `npm test` 119/119, `npm run check`, `vite build` e `npm run moves` ok.

## v5.14.0 — A Roda dos Abutres

- Versão: `VERSION` 5.13.0 → **5.14.0**. Data: 2026-11-18. Dono: "sim, comece um" (dar um momento próprio a um dos
  especiais em equipe que eram só golpes em fila).
- `CHOREO.abutres`: a RODA DOS ABUTRES (PROPOSTA, pelo nome da equipe; os golpes de antes ficam). Em S+4,95 todos
  ficam num círculo de 2,7 m em volta do alvo e giram (`tl.each`, 3,2 rad/s) com a câmera do alto (`orbit` a 7,5 m) e
  dois anéis roxos no chão; em S+5,6 o Balu grita "VAMOS DAR UMA COÇA NELE!" (a fala do pedido de 2026-11-02); em
  S+5,85 o círculo fecha para 0,95 m em 0,2 s e cada um solta o golpe próprio; o mergulho leva um pedaço do dano
  (`splitDamage` em n+1). A cena passa de 5,4 s para 6,1 s.
- Conferido no jogo (Dante, Balu e Carina × Nubi): as falas em ordem, a roda vista de cima com os seis e o mergulho
  fechando no alvo; sem erro no console. `npm test` 119/119, `npm run check`, `vite build` e `npm run moves` ok.

## v5.13.0 — Equipes Falam

- Versão: `VERSION` 5.12.0 → **5.13.0**. Data: 2026-11-18. Dono: "siga o todo, próximo da lista de prioridade" → os
  especiais em equipe restantes (Polimento dos personagens recentes).
- `src/combat/teamSpecials.js`: `sayer` em `forca_d`, `os_cinco`, `abutres` e `mascarados` (não tinham nenhuma fala).
  Uma fala por membro no início do golpe dele, alternando o lado da legenda. Reaproveitadas as falas de especial do
  elenco (Kaiser, Joui, Dante, Arthur, Xande, Lírio, Guizo, Balu, Kemi, Jae, Labirinto, Dalmo, Aguiar, Juan), o
  "KABOOOM!" da Erin e o "Deixa comigo, Fê." do Luciano (Brasa) e o "Ainda bem que eu voltei" do Rubens; as demais
  (Morato, Chico, Dara, Carina, Beatrice, "Abutres. Ao trabalho.") = PROPOSTA. Na Força D o "QUEIMA!" do Tristan só
  sai sem o Fernando (os dois entram com 0,25 s de diferença).
- `teamScene` → `cleanup`: limpa a legenda no fim ou no cancelamento de qualquer especial em equipe.
- Conferido no jogo (`devStart` + `tryTeamSpecial`): as quatro cenas mostram as falas em ordem e a legenda some no fim,
  sem erro no console. `npm test` 119/119, `npm run check`, `vite build` e `npm run moves` ok.

## v5.12.0 — Alvira (Vampiros)

- Versão: `VERSION` 5.11.1 → **5.12.0**. Data: 2026-11-18. Dono: "veja oque faltou o claude fazer sobre a nova personagem Alvira depois faça oque falta, de commit push".
- **Personagem jogável Alvira** (`src/characters/alvira.js`, `public/models/alvira.glb`, `tools/blender/char_alvira.py`): a Primeira Vampira ("Czerwona Demonica", Hexatombe), fecha a equipe dos Vampiros com Raziel e Sabara. Cânone: 1,70 m, hábito de freira preto com véu rasgado, franja e ataduras sobre os olhos mutilados, sorriso de dentes afiados, cruzes de Sangue no cinto e diadema, cajado nas costas.
- **Arma e Kit**: Cajado da Cruz de Sangue (golpes lentos e longos de martelo/lança), Hastes de Metal no □ (`metalRod`, bleed), Titereira de Sangue (`mindControl` com cordas e `struggleDamage`), Vampirismo (marca que devolve 33% do dano como cura), Bolsa do Sangue (`healOverTime` + `cleanse`), O Sino (`command` PARE!).
- **Especial e Despertar**: Absolvição (`cinematicCombo` com reza, hastes, dreno e finalização de lança) e O Sino Tocou (`awakenMode` com regeneração).
- **Especial em Equipe Vampiros** ("Missa de Sangue", `src/combat/teamSpecials.js`): coreografia dos 3 Vampiros (Raziel salta e morde, Sabara corta pelas costas, Alvira puxa nas cordas da Titereira e os três atacam juntos).
- **Áudio, Texturas e Animações**: `ALVIRA_FACE` e `alviraFace` em `textures.js`, `face_alvira` registrado, `idle_pray` em `clips.js`, `vic_alvira` em `victoryClips.js`, `VOICES.alvira` em `introVoices.js`, `VICTORY_ALVIRA` em `dialogues.js`, `cajadoCruzSangue` em `weapons.js` e `addAlviraProps` em `props.js`.
- **Balanço** (`src/config/balance.js`): bateria focada em 4 abas (106 lutas): 7% sem ajuste (causava metade do dano que
  recebia) → `dealt 1.3, taken 0.8` → **56%**.
- **Modelo** feito e conferido no Blender MCP (vistas de frente, costas, 3/4 e de cima; cabelo pelo método da Cindy e do
  Guizo: calota contínua sob o véu e mechas achatadas). No jogo: a oração parada com o cajado nas costas, as cordas de
  sangue da Titereira, o especial Absolvição e a Missa de Sangue (Alvira, Sabara e Raziel × Kaiser) sem erro no console.
- Validação: `npm test` 119/119, `npm run check` ("Tudo certo."), `vite build`, `npm run moves`.

## v5.11.1 — Só o Keytar

- Dono: "o ale tá com baquetas na mão parece, era pra ser só o keytar". As tiras `armTail`/`armTailTip` de
  `char_ale.py` (presas à região do antebraço, ficavam retas para a frente com o braço dobrado) saíram; `ale.glb`
  reexportado pelo Blender MCP e conferido na galeria.

## v5.11.0 — Alê Ao Vivo

- Versão: `VERSION` 5.10.0 → **5.11.0**. Data: 2026-11-18. Dono: "siga oque falta" e "a mascara do ale precisa ser
  arrumada tambem".
- **Keytar na horizontal** (as artes da wiki: Alê toca pendurado na alça): clipe `idle_keytar` (`src/anim/clips.js`,
  `ale.js` `anims.idle`). Ticker em `addAleProps` (`props.js`, mesmo método do Berrão do Caio): em `idle_keytar` ou
  `bass_play`, depois de 0,25 s parade, o keytar sai da pegada e vai para entre as mãos (o braço para a mão esquerda,
  as teclas para a frente, a lâmina para baixo), com troca suave. Nos golpes volta à pegada de espada.
- **Máscara de corpse paint refeita** (`char_ale.py`, `prop_maskOn`) pelo pôster "PSIKOLERA - Alê" (wiki: "branca com
  detalhes pretos"). Antes eram duas manchas pretas cobrindo os olhos. Agora: casca branca, olhos brancos com a íris
  azul à mostra, contorno borrado, rachaduras finas com galhos, três escorridos por olho, riscos em X na bochecha
  direita, lábios escuros caídos e a boca costurada. Materiais `fine_paint_ale`, `fine_mask_ale_eye`,
  `fine_mask_ale_iris` (`fine_`: sem contorno, `glbRig.js`; com contorno os traços viravam borrão).
- Conferido: luta Franco × Alê na CPU sem erro no console (64 pulsos de QUEIMANDO em 12 s), o keytar na horizontal
  parade e a máscara de perto no jogo; `npm test` 119/119, `npm run check`, `vite build`, `npm run moves`.

## v5.10.0 — PSIKOLERA Afinada

- Versão: `VERSION` 5.9.0 → **5.10.0**. Data: 2026-11-18. Dono: "Sim, rodar bateria" e "se estiverem fracos analise o
  cannon, wiki, e aproveite pra melhorar o modelo dos dois, estao bem feios"; depois "cabelo do ale esta bugado no topo".
- **Balanço** (`src/config/balance.js`, 110 lutas cada, `runBalance`): sem ajuste Franco 6% e Alê 15% (~2500 de dano
  feito contra ~3600 recebido). Agora `franco` 1,22/0,86 e `ale` 1,22/0,87 → **55%** e **54%**.
- **FOGO EM GERAL** (cânone: o bônus de aliado do Franco deixa o alvo "Em chamas" com a guitarra): passiva
  `fogoEmGeral` (`passives.js`, lida em `damage.js`): golpe de perto acende o alvo (QUEIMANDO, 7/s por 2,5 s).
  `igniteFighter` passou para `src/combat/burn.js` (sem dependências; `tristanAbilities.js` reexporta), porque o import
  em `damage.js` fazia um ciclo de módulos.
- **Modelos refeitos pelas artes oficiais no Blender MCP** (`char_franco.py`, `char_ale.py` → `public/models/*.glb`):
  - Franco: macacão creme com as pernas bufantes até acima do joelho e tiras queimadas, joelheiras redondas, botas
    marrons até o joelho com tiras e espinhos, correntes do quadril às joelheiras, faixas e fivela de argola no peito,
    braçadeiras de couro, gola com espinhos, piercings (sobrancelha, glabela, lábio) e brincos. Cabelo pelo método do
    Guizo: mechas `rod` achatadas que afinam em ponta, no alto, nos lados e na nuca (no Sculpt as pontas viravam bolinhas).
  - Alê: pernas largas até o tornozelo, joelho esquerdo rasgado, tênis preto de lona com sola e biqueira brancas, argola
    grande no peito, alça preta do keytar, tiras compridas com ponta triangular, mangas desfiadas, franja, piercings
    canônicos (bridge no nariz, três na orelha). Topo do cabelo corrigido: a raiz vermelha era uma touca lisa acima das
    mechas; agora a calota loira é contínua (método da Cindy) e a raiz é uma camada rente recortada só no alto
    (`crown_only`), com a risca do meio.
- **Armas** (`weapons.js`): `guitarraLancaChamas` com o corpo laranja, chamas, cano de metal e espinhos na cabeça;
  `tanqueFranco` maior e cinza, faixas escuras e selo de chama (`props.js`: tanque recuado para −0,165);
  `mascaraFranco` com o tubo vermelho sanfonado; `laminaKeytar` com 24 teclas e a lâmina serrilhada que passa das duas
  pontas do teclado. `textures.js`: `pants_franco` creme (o mesmo pano do macacão).
- Conferido: galeria dos dois, `npm test` 119/119, `npm run check`, `vite build`, `npm run moves`.

## v5.9.0 — PSIKOLERA Completa

- Versão: `VERSION` 5.8.0 → **5.9.0**. Data: 2026-11-18. Dono: "Agora quero que finalize os psikolera, adicione
  Franco e Alê".
- **FRANCO** (`src/characters/franco.js`, `tools/blender/char_franco.py` → `public/models/franco.glb`). Cânone
  (`lore/EQUIPES-HEXATOMBE.md`): ruivo espetado, queimaduras, tatuagem tribal na canela, camisa de força com espinhos na
  gola, manto cinza queimado, calça até a canela, caneleiras de metal com espinhos, máscara de gás com tanque, Guitarra
  Lança-Chamas. Em código: `guitarraLancaChamas` / `mascaraFranco` / `tanqueFranco` (`weapons.js`), `addFrancoProps`.
  Texturas `face_franco`, `suit_franco`, `sleeve_franco`, `pants_franco`, `skin_franco_leg`, `cloak_franco`. Kit
  INTEIRO = PROPOSTA (a wiki não lista habilidade): Labareda, Solo Incendiário (`flameStream` com o novo `nozzle`: o
  bico vem de uma peça sempre à mostra, `tristanAbilities.js`), Power Chord, Guitarrada, Distorção, especial Tormenta
  Tardia, despertar Fogo na Plateia.
- **ALÊ** (elu; `src/characters/ale.js`, `tools/blender/char_ale.py` → `public/models/ale.glb`). Cânone: cabelo loiro
  longo com raiz vermelho-alaranjada, olhos azuis, macacão de camisa de força, piercings, pregos na gola, colar com a
  pedra vermelha, máscara de corpse paint (peça `prop_maskOn`), Lâmina Keytar (`laminaKeytar`, `addAleProps`), Prever
  Resultados (passiva `precognition` + o estado Prever Resultados: esquivas de volta, -20% de dano, +10% de
  velocidade), lê mãos (Leitura de Mão: `fearGaze` de perto) e põe em transe (Transe: `hypnoSpiral`). Corte de
  Teclado (`dashStrike`), Nota Aguda, especial Acorde Final e despertar Máscara do Humor = PROPOSTA.
- Registros dos dois: `characters/index.js`, `models/index.js`, `textures.js`, `dialogues.js` (nomes e falas de
  vitória contra todo o elenco nos dois sentidos), `battleRecent.js`, `introVoices.js`, `grabScenes.js`,
  `victoryClips.js` (`vic_franco`, `vic_ale`), `balance.js` (1,0/1,0: bateria pendente), `pve/unlocks.js` (170),
  `tools/check-roster.mjs`.
- **HORA DO SHOW! lançado** (`teamLinks.js`: sem `unreleased`, `min` 3, os cinco em `group`/`order`/`masks`).
  `CHOREO.psikolera`: Franco e Alê entram nas pontas do palco; depois do leque da Cindy vêm o SOLO DE FOGO do Franco
  (o jato sai do bico da guitarra) e o TRANSE de Alê (o alvo para no lugar e a lâmina corta); a Última Nota fecha. O
  dano passa a ser dividido em 10 partes e a parte de quem não está em cena vai no golpe final (o total não muda).
- Conferido: galeria dos dois modelos, lutas CPU × CPU (Franco × Caio, Alê × Franco), Solo Incendiário, especiais
  e o Hora do Show! numa equipe Alê/Franco/Cindy (todas as falas na ordem, sem erro no console).

## v5.8.0 — Praça de Tipora

- Versão: `VERSION` 5.7.0 → **5.8.0**. Data: 2026-11-18. Dono: "Sim, próximo item".
- **Item do TODO "Polir os mapas antigos" (ordem de `docs/AUDITORIA-MAPAS.md`, 1º: Tipora, "o pior: um disco de terra
  lisa com grama em volta").** O Blender MCP não estava conectado; montado pelo script de sempre
  (`node tools/blender/build.mjs tipora`, Blender 5.2 em segundo plano).
- Regra da vistoria seguida: a área de luta (r = 17) fica livre; o detalhe vai no CHÃO e na BORDA. Novas peças no anel
  de grama entre a praça e as casas (r 17,8–19,2), longe das três trilhas: o POÇO de pedra com telhadinho, a BANCA DO
  PEIXE com toldo, as REDES secando, COVOS e caixas da permuta, a LENHA e o machado no cepo, o VARAL de roupa, o MURAL
  da praça, o COCHO e um BOTE virado no setor aberto do mar. `edge_spot()` guarda o lugar de cada uma e os arbustos
  aleatórios desviam. Chão: 70 pedrinhas achatadas (cor da terra), sulcos de carroça nas trilhas do porto e da praia,
  70 tufos de grama na divisa terra/grama. Sem colisão nova (tudo fora da luta ou rente ao chão).
- PROPOSTA visual (vila de pescadores sem eletricidade, wiki "Vilarejo de Tipora"); nada disso é citado nominalmente.
- Conferido no Explorar (4 direções a partir do centro) e numa luta CPU × CPU: sem erros, a luta livre.
- `.glb`: 848 → 989 KB. Próximo da ordem: Palco do Anfitrião.

## v5.7.0 — Download Guardado

- Versão: `VERSION` 5.6.0 → **5.7.0**. Data: 2026-11-18. Dono: "Sim, próximo item" (seguir o TODO).
- **Achado ao seguir o item "Abrir o menu antes de baixar tudo":** o `sw-template.js` guardava modelos, sons e
  imagens num cache com a VERSÃO no nome (`arena-arquivos-<versão>`, desde a v3.41.0, para o Arthur novo chegar).
  Como saem várias versões por dia, cada uma apagava os ~62 MB guardados no app instalado e o jogo os pedia de novo
  (no melhor caso o cache HTTP do navegador respondia; no pior, outro download inteiro).
- Agora: `vite.config.js` (`publicHashes()`) calcula o sha1 (12 letras) de cada arquivo de `public/` (338; fora
  `ai/learned.json` e o manifesto, que vêm da rede primeiro) e grava em `HASHES` no `sw.js`. O service worker guarda
  cada arquivo como `caminho?h=<hash>` em `arena-arquivos` (sem versão; o `?r=` das novas tentativas é ignorado) e,
  no `activate` de uma versão nova, apaga só as entradas cujo hash mudou ou que saíram do jogo. Arquivo sem hash
  (não estava em `public/` no build) usa `arena-antigos-<versão>`, como antes.
- Testado no build (`vite preview`): 93 `.glb` guardados com `?h=`; uma entrada falsa velha (`juan.glb?h=velho000`)
  posta à mão; versão subida para 5.7.0 e build de novo → o cache `arena-5.6.0` sumiu, a entrada velha também, os 94
  arquivos ficaram, e o jogo abriu na v5.7.0 com tudo carregado.
- A primeira atualização para a 5.7.0 ainda baixa tudo uma vez (o cache antigo tinha a versão no nome); depois só o
  que mudar.

## v5.6.0 — Menu Sem Espera

- Versão: `VERSION` 5.5.0 → **5.6.0**. Data: 2026-11-18. Dono: "siga o todo".
- **Item do TODO "Abrir o menu antes de baixar tudo":** o menu esperava os ~62 MB (o PC do amigo ficou minutos
  sem menu). Agora a tela de carregamento sai da frente ~300 ms depois do primeiro quadro (`boot.menuReady()`; tira o
  `body.booting`) e os downloads continuam por trás, com o selo `#netbadge` no alto (só nos menus, `static-bg`).
  O "pressione start", o menu, NOVIDADES, OPÇÕES e SOBRE funcionam já (`MENU_ONLY` em `main.js`); qualquer outro
  comando (lutas, Torre, Torneio, Outro Lado, Online, Treino, Tutorial, Explorar) com o download incompleto vira
  `game.pendingCmd`: a tela volta com "TERMINANDO DE BAIXAR — O MODO ABRE SOZINHO" e o botão VOLTAR AO MENU (B
  também cancela); quando `booted` fica verdadeiro o comando roda sozinho. Erro de download continua mostrando a
  tela de erro, mesmo com o menu aberto (`fail()` tira o `.hide`).
- Três textos novos nos 13 idiomas (`boot.wait`, `boot.cancel`, `boot.badge`).
- Teste só no `npm run dev`: `?slownet=1500` atrasa cada download (`netLoad.js`). Testado: menu com "BAIXANDO 5%",
  Torre escolhida → espera, VOLTAR volta ao menu, Torre de novo → abriu sozinha ao fim; o selo some.
- Ainda não é "baixar só os lutadores escolhidos": a seleção precisa dos retratos, que são feitos dos modelos 3D.
  Próximo passo (anotado no TODO): retratos prontos em imagem e download por personagem.

## v5.5.0 — Carregando a Luta

- Versão: `VERSION` 5.4.1 → **5.5.0**. Data: 2026-11-18.
- Item que eu tinha anotado na v5.2.0 ("tela de carregamento da luta"): o dono achou o carregamento feio; a
  `LoadingScreen` era uma caixa com dois retratos. Agora recebe `thumb` (o preview do cenário, gerado no início) e
  ganha `.ld-bg` (desfocado, escuro, leve movimento), `.ld-tint` (cor de P1 à esquerda, de P2 à direita), retratos
  em paralelogramo com brilho da cor, VS inclinado e `.ld-pct`. Sem preview (antes de ficar pronto), cai no fundo
  roxo antigo. O PvE usa a mesma tela (sem `thumb`). Conferido no navegador (Caio × Balu no Coliseu).
 — Lançamento Seguro

- Versão: `VERSION` 5.4.0 → **5.4.1**. Data: 2026-11-18.
- `release.bat` do dono tinha a v4.58.0 escrita em todos os passos (foi por ele que a tag v4.58.0 saiu no commit
  errado). Agora lê `VERSÃO|TÍTULO` de `tools/release-info.mjs` (a entrada do topo do `CHANGELOG` precisa ser da
  `VERSION`), para se a tag já existe ou se não há nada para commitar, faz `git add -A -- . ':!.claude'` e para no
  primeiro passo que falhar. Testado só a leitura e a recusa de tag repetida (sem commit de verdade).
 — Explorar no Celular

- Versão: `VERSION` 5.3.0 → **5.4.0** (`package.json`/lock junto). Data: 2026-11-18.
- **TODO "Modo Explorar" (dono, 2026-11-15):** "Celular: olhar arrastando o dedo e botões de subir/descer na tela".
  `game/Explorer.js` cria `.ex-touch` quando a tela é de toque (mesmo critério de `ui/touchControls.js`; `?touch=1`
  força no PC): metade esquerda = analógico que nasce onde o dedo encosta; metade direita = arrastar olha
  (`EXPLORE.lookTouch` 0,005 rad/px); ▲ ▼ enquanto segura; » liga/desliga a corrida; o ← (`#touch .t-back`) sai.
  A camada fica fora do `.explore-hud` (ele tem `transform`, que prenderia o `position: fixed`).
- Testado no navegador em 812×375 com `?touch=1`: olhar (+0,3 rad), andar (5 m) e subir (3,2 m), e o ← volta à
  seleção de cenários sem deixar a camada para trás. **Não testado num celular de verdade.**
 — Sangue nos Ferimentos

- Versão: `VERSION` 5.2.0 → **5.3.0** (`package.json`/lock junto). Data: 2026-11-18.
- **Pedido do dono (2026-11-18):** "adicione nas opções a opção de ligar/deligar efeitos visuais de sangue no jogo
  (serão novos efeitos de sangue em ferimentos e não sobre os antigos)."
- **Feito:** `src/fx/woundBlood.js` (classe `WoundBlood`: pool próprio de 500 gotas em `Points` com mistura normal — sangue
  não brilha —, 48 manchas com uma geometria e três texturas de canvas compartilhadas; `hit(p, dir, power)`, `drip(follow,
  time)`, gotas que tocam y≈0 viram mancha, manchas próximas engrossam em vez de empilhar). `Effects` cria, atualiza e
  limpa (`clear()` no fim do round). `applyHit` chama com força `0,35 + dano/90` (+0,5 no lançamento, máx. 2,5).
- **Opção:** `SETTINGS.blood` (padrão `true`), linha nas Opções (Vídeo), textos nos 13 idiomas. Com a opção desligada
  nada é criado e o que estava na tela some no quadro seguinte.
- **Testado no jogo** (Caio × Balu, Coliseu): ligado → ~30 gotas por sequência e manchas no chão atrás do alvo;
  desligado → 0 gotas e 0 manchas com o dano normal. Testes 119/119, `npm run check` "Tudo certo.", build e moves ok.

## v5.2.0 — Tela de Carregamento

- Versão: `VERSION` 5.1.0 → **5.2.0** (`package.json`/lock junto). Data: 2026-11-18.
- **Pedido do dono (2026-11-18):** "essa tela de loading carregando as lutas está feia deveria ter uma tela propria pro
  loading. E no pc do meu amigo nao abriu, ficou só no loading por varios minutos e nao abriu o menu do jogo".
- **Causas encontradas:** o menu só abria depois de baixar os ~95 `.glb` (~62 MB) todos de uma vez; não havia tempo
  limite (um download parado segurava o jogo para sempre), nem progresso (numa conexão lenta parecia travado), e um erro
  depois dos downloads (retratos, placa de vídeo) caía num `.then` sem `catch` e o jogo ficava parado sem aviso. Se o
  WebGL falhar ao criar o renderizador, o script parava antes de qualquer tela.
- **Correções:** `src/models/netLoad.js` (fila de 6, 30 s sem bytes → cancela, progresso por bytes/arquivos;
  teste `tests/netLoad.test.js`); `loadGLB` baixa pela fila e monta com `GLTFLoader.parse`; `loadGLBRetry` (4
  tentativas) agora também nos cenários e invocações; `#bootscreen` no `index.html` com script inline que mostra erro de
  script/WebGL e um aviso se o jogo não iniciar em 90 s; `src/ui/bootScreen.js` (barra, %, MB, arquivos, dicas, aviso
  de conexão parada após 15 s, erro com TENTAR DE NOVO). Chaves `boot.*` nos 13 idiomas.
- **Não verificado:** o PC do amigo (sem acesso). Se ainda falhar, a tela agora mostra o motivo — pedir a mensagem.

## v5.1.0 — Equipes em Cena

- Versão: `VERSION` 5.0.0 → **5.1.0** (`package.json`/lock junto). Data: 2026-11-18.
- **Regra de versão (dono, 2026-11-18: "sempre que passar de x.59.9, x muda a versão pra x.0.0"):** depois de x.59.y
  vem (x+1).0.0. A v4.60.0 foi renomeada para **v5.0.0** em todos os documentos e no `version.js`; a tag `v4.60.0`
  foi trocada pela `v5.0.0` (mesmo commit `442641f`).
- **Especiais em equipe simples (TODO "Polimento dos personagens recentes"; dono, 2026-11-18: "Sim, revisar"):**
  medidos os nove por duração, golpes (`tools.impact`), falas e cortes de câmera; os três mais curtos e com menos cenas
  foram refeitos no padrão do Amor e Sangue (v4.51.2), com o cânone das fichas:
  - `balu_rubens` (4,8 → 6,8 s; 3 → 10 golpes): o Salto Fantasma do Rubens (a estática rosa/azul/ciano/verde, some e
    reaparece atrás do alvo), as palavras-chave "Fio. Cobre. Solto.", o Balu crava o pomo no peito (`demonMace`),
    a Pancada do Urso com a maça de sangue, o Queima-Roupa no alvo caído e a piada do nome ("Viu, Rubinho?" / "Rubens.").
  - `irmaos_lukic` (4,6 → 6,6 s): o NÚMERO DO TRAPÉZIO (o Boris lança o Damir pelo cabo da Foice Amaldiçoada; os dois
    eram trapezistas do "Show do Diabo"), seis Cartas do Destino lá de cima, a Colheita e a bengala do Damir caindo no
    mesmo instante (dois cortes cruzados) e os aplausos (`applause`).
  - `mae_filho` (3,6 → 6,6 s; 3 → 10 golpes): a garrafada do Suvaco Seco (`bottle`, atordoa), o Arthur chega nos
    chutes (um braço só), o JURAMENTO DOS GAUDÉRIOS (a tatuagem dos dois acende e um fio vermelho liga o braço dela ao
    pescoço dele; a fala canônica dela, encurtada) e o fecho: o chute alto joga o alvo para cima e a doze o pega no ar.
  Falas novas, ordem e tempos são PROPOSTA. Testados no jogo (Coliseu): sem erros, todas as falas na ordem, o alvo
  volta ao chão; câmera do Balu cravando o pomo trocada para o lado (de frente o alvo tapava).
- Os outros seis ficam para depois; anotado no TODO o pedido novo da opção de sangue.

## v5.0.0 — Marcas no Chão

- Versão: `VERSION` 4.59.0 → **5.0.0** (`package.json`/lock junto). Data: 2026-11-18.
- **Decalques no chão (dono, 2026-11-18: "Decalques no chão"; TODO "Melhoria de Gráficos — Parte 2b";
  `docs/AUDITORIA-MAPAS.md` item 3):** `src/arena/groundDecals.js`. Nove desenhos pintados em canvas, sem download
  (`blood`, `crack`, `scorch`, `oil`, `dirt`, `mud`, `puddle`, `leaves`, `scratch`), cada um num atlas 3 × 1 com três
  variações; `DECALS` dá a receita de cada mapa (tipo, quantidade, tamanho em m; folhas verdes ou de outono). São
  planos deitados em y ≈ 0,012 (o chão da luta), transparentes, sem escrever profundidade, com `polygonOffset`, sem
  sombra e recebendo sombra; espalhados em volta do meio dos pontos de partida (até 10 m), dentro da área andável
  (`inBounds`) e fora de `colliders`/`boxes`. Semente = id do mapa (sempre os mesmos). Ficam fora do grupo do cenário
  (não entram nos raios do BVH); texturas guardadas entre lutas (`sharedMap`, `sharedGeometry`). Ligado em
  `World.setup` e no modo Explorar. Ajustes de leitura no jogo: manchas maiores, riscos mais fortes, lama mais clara
  (à noite parecia buraco) e poças com o céu refletido e `roughness` 0,6 (a fogueira de Treb Ciach virava brilho
  branco). Conferido no Coliseu, Ferro Velho (dia), Orfanato (noite), Treb Ciach (tempestade), Escola, Suvaco e Circo,
  sem erros. PROPOSTA: o que suja cada chão saiu da descrição do cenário.

## v4.59.0 — Olhos Brancos e a Cor dos Mapas

- Versão: `VERSION` 4.58.1 → **4.59.0** (`package.json`/lock junto). Data: 2026-11-18.
- **Olhos brancos do Caio com a máscara (dono, 2026-11-17, item do TODO):** `mask_caio` (`src/models/textures.js`)
  pinta os olhos brancos com halo dentro das frestas; o rosto ganhou `face_caio_white` (o mesmo `caioFace` + `CAIO_FACE`
  com a íris branca e o brilho, sem pupila à vista), trocado no despertar por `awakening.face` (`awakenMode` já fazia a
  troca, como a Nubi). Conferido no jogo: com a máscara, os olhos aparecem brancos de frente e o rosto trocado de lado.
- **Gradação de cor por mapa (TODO "Melhoria de Gráficos — Parte 2"):** `src/render/grade.js` (`GRADE` por cenário:
  `sat`, `contrast`, `gain` RGB e `lift` RGB; `NEUTRAL` para quem não tem) aplicada no `ScreenShader` de
  `src/render/postfx.js` antes da vinheta; muda suave como o clima (`render(..., grade)`). `World.setup` e o modo
  Explorar guardam `gradeFor(arenaId)`. Só nas qualidades média e alta (na baixa não há passes). Valores leves e
  PROPOSTA (escolhidos pela descrição e as cores de cada cenário). Conferido no Ferro Velho e no Orfanato, sem erros.
  Os decalques no chão ficam para a parte 2b.

## v4.58.1 — O Berrão de Duas Mãos

- Versão: `VERSION` 4.58.0 → **4.58.1** (`package.json`/lock junto). Data: 2026-11-18.
- Lançamento do commit `d8dded6` (Berrão de duas mãos e balanceamento do Caio, descritos na v4.58.0 abaixo) com tag
  própria: a tag `v4.58.0` foi criada antes, apontando para o commit da v4.57.0 (`1a3c619`), e já estava no GitHub
  (dono, 2026-11-18: "Criar v4.58.1" em vez de mover a tag).

## v4.58.0 — Caio Teles

- Versão: `VERSION` 4.57.0 → **4.58.0** (`package.json`/lock junto). Data: 2026-11-17.
- **Caio Teles jogável (dono, 2026-11-17: "adicione um novo Psikolera, o vocalista com a mascara de placa de Pare"):**
  - Modelo `tools/blender/char_caio.py` (`public/models/caio.glb`): macacão de camisa de força creme com tiras caídas,
    manchas de sangue nos punhos e joelhos, corrente no pescoço, algemas com espinhos e cabelo curto preto com topo vermelho.
  - Máscara de ferro da placa PARE (`prop_maskOn`), exibida no despertar/transformação.
  - Arma `espadaMicrofone()` em `src/models/weapons.js`: espadona com arame farpado e microfone adaptado na ponta.
  - Habilidade canônica **Berrão**: durante o clipe `caio_berro`, a espada crava verticalmente no chão à frente dele de
    ponta-cabeça e Caio segura o microfone com as duas mãos para gritar (`addCaioProps` em `src/models/props.js`).
  - Ficha de combate completa em `src/characters/caio.js` (golpes com sangramento, primeiro socorro, refrão e bônus de aliado).
- **O Berrão de duas mãos (dono, 2026-11-17: "a espada deveria cravar na vertical, ele pegar ela com as duas mãos e
  cravar no chão reta, para ele gritar nela"):** `caio_berro` refeito (`src/anim/clips.js`, `HANDS_ON_HILT`): sobe a
  espada com as duas mãos, crava e grita curvado sobre o cabo. O ticker de `addCaioProps` põe a espada em pé com o
  microfone 10 cm à frente da boca (socket `mouth`) e a lâmina enterrada. Medido no jogo: microfone a 1,50 m, boca a
  1,51 m, mãos a 1,08 m no cabo; o Show Final atordoa (ATORDOADO) e a espada volta à mão para os cortes.
- **Balanceamento:** `caio` 20% (sem ajuste, 212 lutas) → `dealt 1.15 / taken 0.9` → **50%** (212 lutas).
- **Seleção de Cenários (Mapas):**
  - Paginação em grade de no máximo 16 mapas (8 colunas × 2 linhas) com navegação lateral por páginas e indicadores visuais.

## v4.57.0 — A Magistrada Refeita

- Versão: `VERSION` 4.56.0 → **4.57.0** (`package.json`/lock junto). Data: 2026-11-17.
- **Remodel da Magistrada (dono, 2026-11-17: "tem personagens mais antigos que precisam de remodel primeiro, como a
  magistrada"):** referência vista na wiki pelo navegador (sem baixar): "Arte da Magistrada no Livro de Regras" (e a
  miniatura de Desconjuração, base da revisão de 2026-10-31). `tools/blender/char_magistrada.py` no Blender vivo pelo MCP:
  manga bufante por `Sculpt` (franzida no cotovelo, pregas), antebraço esculpido, 5 PULSEIRAS douradas por braço, calça
  larga esculpida (dobras, barra amontoada no sapato) na cor `#7c766d` (antes `#d6d2c8`), as faixas brancas viraram
  pano de duas faces (grid ondulando, franja de 9 fios), a gola abre em leque (`spread` 0,22 → 0,42) com 46 raios
  dourados longos. `cyl_uv` nas peças esculpidas. Juntas e regiões preservadas. `.glb` 0,66 MB (meshopt); `.blend` em
  `tools/blender/fonte/magistrada.blend`. Conferido no jogo, sem erros no console.
- **Orientação da Bengala da Magistrada:**
  Ajustado o socket em `src/models/props.js` (`addMagistradaProps`) usando `inFist(cane, 0)`, garantindo empunhadura
  vertical apontada para baixo com a ponta em direção ao chão, igual à pose da bengala do Damir Lukic.
- Ordem dos próximos remodelamentos pela idade do modelo: Erin, Labirinto, Ferreiro, Jae, Guizo, Amigo, Estrangeiro.

## v4.56.0 — O Colosso Refeito

- Versão: `VERSION` 4.55.0 → **4.56.0** (`package.json`/lock junto). Data: 2026-11-17.
- **Remodel do Dalmo (dono, 2026-11-17: "siga com upd de remodel dos personagens que faltam"; TODO §23.5):** referências
  da wiki vistas no navegador (sem baixar): "Arte de Dalmo em Natal Macabro" (corpo inteiro) e "Arte Completa Portrait
  Dalmo" (Hexatombe). `tools/blender/char_dalmo.py`, rodado e conferido no Blender vivo pelo MCP (`mcp_build`), 4 vistas:
  braços por escultura (`Sculpt`: deltoide redondo emendado no trapézio, bíceps na manga, antebraço com o músculo de
  fora), manga arregaçada em três voltas, calça cargo esculpida (dobras, o pano franzido no cano, o rasgo do joelho com a
  pele), dreads em mechas de tamanhos e pontas diferentes (64), cabeça 0,13/0,138/0,146 (antes 0,15/0,158/0,168), fralda
  mais comprida. `cyl_uv` dá UV cilíndrico (frente em u = 0,5) às peças esculpidas para `shirt_dalmo`/`pants_dalmo`.
  Colosso igual (capa `extra` 0,2 → 0,15). Juntas, regiões e nomes `prop_*` preservados. `.glb` comprimido (meshopt,
  0,70 MB); `.blend` em `tools/blender/fonte/dalmo.blend`. Conferido no jogo (tela de carregamento com as texturas).

## v4.55.0 — Brechas

- Versão: `VERSION` 4.54.0 → **4.55.0** (`package.json`/lock junto). Data: 2026-11-17.
- **Brechas (dono, 2026-11-16: "todos os bosses têm que [...] ter suas fraquezas também"):** `combat/alheios.js`
  `startDaze/tickDaze` + `daze` no RASTROPODA (`leap` 1,7 s) e no BILU (`sprint` 1,4 s): o golpe grande que não acerta
  ninguém (`atk.done` vazio) deixa o bicho no estado `dazed` (parado, inclinado, balançando, faíscas), sem atacar,
  levando ×1,5 (`hitBy`). O Rastropoda fica visível (pó) enquanto tonto. Espreitador: `fresta.lunge.miss` 1,0 s de
  `stun('stagger')` quando o bote não pega. Estrangeiro: sem mudança (o Sino já expõe). Conferido no jogo.
- **Espreitador mais difícil (dono, 2026-11-17):** `ESPREITADOR_CFG` duel [4.5,7.5]→[3,5]; gaze drain 17→20, burn
  22→26, turn 1.1→1.4; fresta hide [1.6,2.6]→[1.1,1.9], lunge speed 13→14; `fresta.chain { below: 0.5, chance: 0.6, max: 2 }`
  (o bote que acerta emenda outra fresta abaixo de 50%); copia hp 110→140; terror 7 s ×2,0/×2,4 → 5,5 s ×1,7/×2,1;
  shy keep 6→4,5, corner 2,6→3,2; stalk drain 3,5→4,5; closet lockTime 20→14. PROPOSTA, sem bateria ainda.
- Teste novo em `tests/pve.test.js` (118 passando).

## v4.54.0 — Fusões

- Versão: `VERSION` 4.53.4 → **4.54.0** (`package.json`/lock junto). Data: 2026-11-17.
- **Uma segunda vida (dono: "segundo fôlego e ressurreição deveriam ser a mesma coisa"):** a carta `folego` saiu de
  `UPGRADES` e o gancho dela do `Dungeon.modsFor`; o `lethalHook` agora é só a Ressurreição (TREE `ressurreicao`).
  O construtor do Dungeon tira da tentativa salva os ids que não existem mais.
- **Fusões (dono: "essas fusões de poderes encontrados nas partidas que deveria ter uma tela separada pra todos
  descobertos. Assim como no Vampire Survivors"):** pesquisa — no VS a evolução pede a arma no nível máximo + o item
  passivo e sai de um baú aberto depois, por chance (wiki "Evolution"). Aqui: `kind: 'fusion'` em `UPGRADES`, com
  `needs` [[1ª, nível máximo], [2ª, 1]] e `evolve { chance: 0.3, rare: 0.03 }`. `chestUpgrades(picks, rng, n,
  { discovered })` sorteia a fusão primeiro (receita pronta → 30%; já descoberta → 3%) e tira as fusões do sorteio
  comum. Não ocupa vaga (`slotsOf` conta só passive/kit). Receitas (PROPOSTA): Carnificina (Fúria 5 + Sanguessuga),
  Muralha Viva (Couraça 5 + Vigor), Transe Ritual (Foco 5 + Calma), Olho Morto (Mira 5 + Golpe Certeiro), Passo de
  Sombra (Agilidade 3 + Reflexos), Carapaça de Espinhos (Pele de Espinhos 3 + Couraça), Predador (Caçador 3 + Agilidade).
- Descoberta: `save.js discover/isDiscovered` (`data.discovered`); o flow passa `profile.discovered` e
  `dungeon.onDiscover` (grava na hora). O baú anuncia "NOVA FUSÃO: …" / "FUSÃO: …".
- Tela **DESCOBERTAS** (`pve/fusionScreen.js`, estado `pvefound`): botão no hub (`found`), grade 4 colunas, a que falta
  é "???"; a descoberta mostra a receita e o efeito. Conferido no navegador.
- **Brechas da Degolificada (dono: "momentos na batalha onde o player pode atacar... atualmente a Degolificada não tem
  esse momento"):** estado `tired` (`DEGOLIFICADA_CFG.tired`): Grito 1,8 s, Investida que erra 1,3 s (acertou: 0,35 s),
  Agarrar no vazio 1,4 s, Explosão de cabelo 1,0 s; leva ×1,35, não usa Defesa nem Explosão, o corpo desce 0,2 e
  curva 0,35 rad, fios pingando; depois a Defesa espera 0,9 s. Na Fúria ×0,7. Conferido no jogo (Grito → `tired`,
  `taken` 1,35, corpo curvado) e em `tests/pve.test.js`.
- **Transformação "que não funciona" (a foto do Dalmo com a barra cheia e 85% de vida):** não é bug — a regra é vida
  ≤ 35% (`COMBAT.storm.healthRatio`). O HUD agora mostra `hud.transform_low` ("TRANSFORMAR: VIDA ≤ 35%") com a barra
  cheia e a forma disponível; chave nova nos 13 idiomas.

## v4.53.4 — Luz nas Costas

- Versão: `VERSION` 4.53.3 → **4.53.4** (`package.json`/lock junto). Data: 2026-11-16.
- **Brilho branco andando (dono: "os personagens andavam, com o brilho da iluminação local fixa no seu corpo"):** a
  v4.53.3 tinha atribuído a foto à luz do baú congelada — errado. Reproduzido no corredor da Escola com o Chris: a
  `lamp` do Dungeon (PointLight 0xffd8a8, 7, alcance 8, decay 1,6, posta em `pos.y + 2,4` bem em cima do jogador
  desde a v4.26) ficava a ~40 cm do topo da cabeça (ossos até 1,81 m) e estourava a regata branca e a pele clara em
  branco, com halo do bloom; com a luz em 0 ele fica normal. Subir a luz não resolve (em cima, a cabeça sempre leva
  mais luz que o chão).
- Agora `placeLamp(lamp, pos, cameraPos)` (exportada de Dungeon.js, com `LAMP`): 3,5 m atrás do jogador na direção da
  câmera, 3,2 m de altura, intensidade 5, alcance 12. Conferido no jogo: cabeça e cabelo normais, corredor ainda
  iluminado. Teste em `tests/pve-interaction.test.js` (longe da cabeça, do lado da câmera).

## v4.53.3 — Sem Brilho Preso

- Versão: `VERSION` 4.53.2 → **4.53.3** (`package.json`/lock junto). Data: 2026-11-16.
- **Brilho preso (dono: "às vezes os personagens bugam e ficam brilhando em toda fase, assim como essa foto do
  Chris, já ocorreu com o Xande"):** a foto é a do travamento do baú. O mundo congelava no pico da abertura
  (`Chest.updateAnim`: `chestLight` 18 a 0,9 m de altura), e a luz forte estourava a pele e a camisa clara em branco
  com o bloom; a calça escura ficava escura (é luz, não o `glowTint`, que pinta o corpo inteiro). A causa foi a da
  v4.53.2 (`who` sem declarar no `openReward`).
- Trava de segurança em `Dungeon.update`: `choosing` sem `pveHud.choice` (escolher sempre fecha a tela e solta o jogo
  no mesmo instante, então isso só acontece por erro) avisa no console e solta. Teste em
  `tests/pve-interaction.test.js`.

## v4.53.2 — O Baú que Travava

- Versão: `VERSION` 4.53.1 → **4.53.2** (`package.json`/lock junto). Data: 2026-11-16.
- **Travamento do baú (dono: "travou duas vezes ao abrir baú na fase da degolificada, mas não é o primeiro ao abrir,
  é depois de algumas salas"):** `Dungeon.openReward` usava `who` sem declarar (a linha `const who = this.coop ?
  this.chooser : 0` saiu na v4.44.0 junto com a mudança do `openLevelUp`). Ele roda quando o baú sobra "Moedas ou
  vida" (nível 2+ e nada para subir), e por isso nunca no primeiro baú (nível 1 vai pelo `openEarlyChest`). Marcava
  `choosing = true` e quebrava antes de abrir a escolha: o jogo ficava pausado para sempre. Vale para todas as
  fases; na Escola aparece mais por ser a 2ª (build já cheia).
- `tests/pve-interaction.test.js`: abre a recompensa (solo e coop), confere que a escolha abre e que escolher solta o
  jogo. Falha sem a correção (`ReferenceError: who is not defined`).
- TODO: a Escola Nostradamus precisa de mais variedade de salas (pátio com pilastras e cantina; almoxarifado sem saída).

## v4.53.1 — A Chama de Proteção

- Versão: `VERSION` 4.53.0 → **4.53.1** (`package.json`/lock junto). Data: 2026-11-15.
- **Chama de proteção (dono: "melhore a chama da proteção para parecer fogo mesmo, como as fogueiras que tem nos
  outros mapas"):** em `TREB_CIACH` e `TREB_CIACH_TEMPESTADE` o material `fire_flame` (os 15 cones `FLICKER_flame*`
  do GLB, opacos e parados) ficou `hide: true`; entrou `fires: [{ pos: [0, 0.45, 0], scale: 4.2, spread: 1, count:
  1.4, opacity: 0.26, colors: [...] }]` (a tempestade herda do Samhain). Continua AMARELA (cânone do dono).
- `makeFire` (glbArena.js) ganhou `colors` ([fora, meio, miolo, brilho]), `spread` (abertura da base), `count`
  (multiplica as línguas) e `opacity` (multiplica a opacidade: numa fogueira grande as línguas aditivas somadas
  estouravam em branco). Sem essas opções as fogueiras antigas ficam iguais.
- Conferido no jogo nos dois mapas: as línguas sobem por entre as toras da pirâmide.

## v4.53.0 — Melhoria de Gráficos — Parte 1

- Título trocado de "Luz e Contato" para "Melhoria de Gráficos — Parte 1" (pedido do dono; a Parte 2 traz os
  decalques no chão e a cor por mapa). A tag e a mensagem do commit ficam como estavam.

- Versão: `VERSION` 4.52.1 → **4.53.0** (`package.json`/lock junto). Data: 2026-11-15. Dono: "Gráficos primeiro".
- `render/postfx.js`: `ContactAO` (o `GTAOPass` do Three r187, sem dependência nova) entre a cena e o bloom, só com
  `gfxProfile().ao` (nível alta). Criado no primeiro render com a câmera da cena (`ensureAO`; refeito quando a câmera
  muda: luta nova, modo Explorar). Tira do passe de normais os transparentes sem profundidade (efeitos), o céu
  (`BackSide`), sprites, pontos e linhas. Parâmetros em `AO` (raio 0,6 m, 12 amostras, força 0,9, meia resolução).
  Custo medido: +1,4 ms (Coliseu) e +2,8 ms (Acampamento).
- `arena/glbArena.js`: `fixMetal` em todo material Standard do cenário — metalness > 0 sem nome de metal → 0 (o
  Kenney exporta 0,4 em madeira/pedra/barraca/árvore, o que apagava 40% da cor sem mapa de ambiente); com nome de
  metal → `envMap` de um degradê (céu → chão) com intensidade 0,7. Comparado no Acampamento, Coliseu e Santo Berço:
  as peças ganham a cor delas, o chão e a luz do mapa ficam iguais.
- `tests/graphics.test.js`.
- O commit `342c8fa` (pedido do dono no meio do trabalho) foi o GTAO em andamento; esta versão fecha o pacote.

## v4.52.1 — Explorador

- Versão: `VERSION` 4.52.0 → **4.52.1** (`package.json`/lock junto). Data: 2026-11-15.
- **Bug (dono: "às vezes ocorre um bug que impede de transformar mesmo com a barra cheia ... mais no Outro Lado"):**
  `canTransform()` e o enchimento da barra (`takeDamage`) não perguntavam se a transformação podia começar. O
  `awakenMode` põe o buff `awakened` com duração infinita (vale até o `resetRound`); a barra enchia de novo, a HUD
  acendia "segure para transformar" e o `startAwakening` recusava ("JÁ DESPERTOU"). No Outro Lado não há
  `resetRound`, então acontecia sempre depois do primeiro despertar. Novo `Fighter.awakeningAvailable()` (o `canStart`
  do tipo da transformação) barra os dois. Vale também para o Santo Pacto do Ferreiro. Conferido no jogo com o Eloy.
- **Amor e Sangue (dono: "no final do especial da Kemi e do Eloy eles devem se beijar"):** +1,5 s (END = S + 7,7). O
  Eloy tira a focinheira, a Kemi some no lodo e os dois reaparecem a 5 m do alvo caído; clipes novos `kiss_lead` /
  `kiss_follow` (`anim/victoryClips.js`, PROPOSTA); câmera de perfil calculada a cada quadro (perpendicular ao casal,
  do lado do alvo, que fica atrás dela); pétalas rosa; fala do Eloy "Sempre no seu tempo." (PROPOSTA).

## v4.52.0 — Explorador

- Versão: `VERSION` 4.51.3 → **4.52.0** (`package.json`/lock junto). Data: 2026-11-15.
- **Modo Explorar (dono: "um botão meio escondido, não no menu ... tipo o modo espectador do Minecraft, só que com
  colisão nas paredes e chão"):** `HomeScreen` ganhou o botão `.hexplore` (◉, opacidade 0,14, canto de cima à
  direita; L3 + R3 juntos no controle) → estado `explorestage` (a `StageSelectScreen` com `title`/`confirmLabel` novos;
  o aleatório sorteia um cenário) → estado `explore` com `game/Explorer.js`. Esc/B volta à seleção; de lá, ao menu.
- `Explorer`: um `World` só com o cenário (sem lutadores), câmera de voo para onde olha (yaw/pitch, ordem YXZ), o
  `input.freeLook` do Outro Lado para o mouse (trava o ponteiro já ao entrar; clique trava se o navegador recusar) e o
  analógico direito. Teclas pedidas pelo dono: Espaço sobe, Shift desce (R2/L2 no controle); dois toques no W correm
  (`EXPLORE.doubleTap` 0,3 s; soltar o W para) e L3 no controle. Primeiro foi Ctrl para descer, mas Ctrl + W fecha a
  aba do navegador — o dono trocou para Shift no mesmo dia (sem versão nova).
- Colisão: `moveWithCollision` anda em passos de 0,25 m; cada passo é um raio (BVH) contra `solidMeshes` (tudo visível
  do cenário menos céu de lado de dentro, transparências e névoa); ao bater fica a 0,35 m e desliza pela superfície
  (até 3 por passo), depois empurra para fora pelos seis eixos. Teto 70 m, raio 3× o da arena. Conferido no Coliseu:
  para a 21,03 m na muralha (raio 21,4) e sai só pelo portão aberto.

## v4.51.3 — Animações e Queda

- Versão: `VERSION` 4.51.2 → **4.51.3** (`package.json`/lock junto). Data: 2026-11-15.
- **Falas (dono: "veja falas, vá polindo essas coisas que nos últimos personagens fizemos meio por cima"):** o
  inventário mostrou as falas de vitória completas (49 adversários para todos), mas 19 personagens sem NENHUMA fala de
  combate — e o `battleLines()` exige fala dos dois lados, então a luta inteira ficava muda. Novo
  `config/battleRecent.js` (`BATTLE_RECENT` / `BATTLE_REPLIES_RECENT`, mesclados como o `BATTLE_EXTRA`): Carina, Rubens,
  Beatrice, Fernando, Luciano, Tristan, Ivete, Damir, Boris, Artemis, Dara, Chico, Morato, Eloy, Cindy, Sabara, Amalia,
  Carniçal, Degolificada e Espreitador. Fala de transformação para carina_leone, luciano, fernando (a volta),
  beatrice_existida, erin_caos, aguiar_mutilador, labirinto_elmo, joui_shinokage, raziel_verdadeiro e
  celestine_magistrada. Citações literais do cânone marcadas; o resto é PROPOSTA.
- `battleLines()`: a forma sem fala própria cai na ficha base (`DIALOGUE_BASE_IDS` → `BASE_CHARACTER` → `FORM_BASE`
  para beatrice_existida e joui_shinokage). Antes Erin em nome do Caos, o Mutilador etc. ficavam mudos.
- **Relações (dono: "polir relações entre personagens"):** 29 pares novos em `INTRO_EXCHANGES` (antes caíam na fala
  genérica de rival — a Ivete chamava o filho de "alguém da Ordem"): arthur/kaiser/joui + ivete; tristan + veríssimo,
  erin, beatrice, fernando; fernando + erin, arthur, joui, dante, aghata, kian, arnaldo, rubens, beatrice; beatrice +
  dante, arnaldo; balu/carina/rubens; Os Cinco (morato + chico, dara, lirio, xande, estrangeiro; chico + dara, guizo;
  dara + xande).
- `tests/battle-lines.test.js`: todo par do ROSTER com troca de vida baixa e de especial; as formas falam ao transformar.
  Conferido no jogo (Ivete × Arthur: a cena de entrada da mãe e a troca no especial).

## v4.51.2 — Animações e Queda

- Versão: `VERSION` 4.51.1 → **4.51.2** (`package.json`/lock junto). Data: 2026-11-15.
- **Amor e Sangue (dono: "alguns especiais em equipe como o da Kemi e Eloy que está bem simples"):** `CHOREO.eloy_kemi`
  em `combat/teamSpecials.js` reescrito. Duração S + 6,2 s, 11 golpes repartidos pelo `splitDamage` (o total segue o
  `teamSpecial.damage`). Roteiro (detalhes PROPOSTA a partir do cânone: focinheira, Método Moeller, Sniper/Disparo da
  Morte da Kemi): focinheira + "NÃO ENCOSTA EM MIM!" → Kemi ajoelhada "Respira, amor. No meu tempo." → salto do Eloy
  → 8 batidas aceleradas com tiros da Kemi nas batidas 4 e 8 → uppercut que ergue o alvo → "Disparo da Morte." com
  a bala em espiral de fumaça e câmera lateral seguindo a bala → "PRATO!" com o Eloy caindo de cima no impacto →
  "No tempo, amor. Eu tô aqui.".
- `config/teamLinks.js` eloy_kemi: `sceneForms: { kemi: 'fantasma' }`.
- Conferido no jogo quadro a quadro (câmeras do salto, da bala e do impacto ajustadas para o alvo não tapar o quadro).

## v4.51.1 — Animações e Queda

- Versão: `VERSION` 4.51.0 → **4.51.1** (`package.json`/lock junto). Data: 2026-11-15. A v4.51.0 foi renomeada de
  "Boneco de Pano" para "**Animações e Queda**" (pedido do dono) nos changelogs e no menu; a tag e a mensagem do
  commit da v4.51.0 ficam como estavam.
- **Poses de vitória (dono: "veja os personagens que ainda não têm uma pose de vitória própria"):** 20 clipes novos
  em `anim/victoryClips.js` (todos PROPOSTA a partir do cabeçalho de cânone de cada personagem): `vic_artemis,
  vic_beatrice, vic_carina, vic_cindy, vic_damir, vic_eloy, vic_fernando, vic_luciano, vic_ivete, vic_rubens,
  vic_sabara, vic_tristan, vic_amalia, vic_gaius, vic_celestine, vic_chico, vic_morato, vic_dara, vic_boris,
  vic_lirio`. Antes: 12 usavam a genérica `victory`, Amalia e Gaius a da Magistrada, Celestine a do Gal, Chico e
  Morato a do Xande, Dara a do Guizo, Boris e Lírio dividiam `victory_hammer`.
- `World.showVictoryLineup`: `def.victoryProp` aceita `'a+b'` e o novo `def.victoryHide` esconde uma peça. Tristan
  `flameLance+flameTanks`, Ivete `shotgun` (esconde `shotgunBack`), Chico `smg`.
- `tests/victory-poses.test.js`: todo personagem do ROSTER com pose própria (versões do mesmo `baseId` podem dividir;
  as três criaturas do Outro Lado rugem). Conferido no jogo, retrato por retrato; ajustados a mão do Fernando, as
  lâminas da Sabara, o joinha da Dara, a cintura da Artemis e o braço do Tristan.

## v4.51.0 — Animações e Queda

- Versão: `VERSION` 4.50.0 → **4.51.0** (`package.json`/lock junto). Data: 2026-11-15.
- **@dimforge/rapier3d-deterministic-compat 0.21.0 (Apache-2.0, dependência; dono: "Sim, próximo item"):** a versão
  DETERMINÍSTICA que o guia pede (item 9), com o WebAssembly embutido. Carregada por `import()` em
  `preloadRagdoll()` (chamado em `World.setup`): vira um pedaço próprio no build (`assets/rapier-*.js`, 4,37 MB, 1,65 MB
  gzip), fora do carregamento inicial. Se não chegou a tempo do nocaute, cai com a animação `ko` de antes.
- **`src/physics/ragdoll.js`:** só VISUAL — escreve nos ossos do modelo, nunca em `pos`/`health`/estado (o `netHash`
  do online lê esses; nada de `Math.random`). 11 cápsulas pelo esqueleto padrão (`hips, sp, hd, sL, eL, sR, eR, lL, kL,
  lR, kR`; pontas pelas mãos/pés extras). Corpos começam sem rotação (a cápsula vai inclinada dentro), então a
  dobradiça usa o mesmo eixo nos dois lados: joelho e cotovelo `revolute` no eixo X do personagem levado pelo osso de
  cima (`rig.rest[n].A`, exposto em `glbRig.js`), limite 0–2,5/2,6 rad a partir da dobra do momento (o Rapier mede
  positivo pela regra da mão direita — conferido no Node); coluna e pescoço `revolute` ±0,7/±0,6; ombros e quadris
  `spherical` com amortecimento. As peças só batem no chão (grupos de colisão), com contato entre peças ligadas
  desligado. Empurrão = `fighter.vel` (o golpe) + tombo do alto do corpo; sem empurrão, para trás. Gravidade 18,
  passo fixo 1/60 (até 4 por quadro).
- `Fighter.updateVisuals`: no `ko` começa o ragdoll uma vez e pula o `anim.update`; sai do `ko`, troca de modelo ou
  some → `dispose` (a pose volta no quadro seguinte). `World.dispose` libera o mundo físico.
- `tests/ragdoll.test.js`: cai e assenta (quadril < 0,35 m), nenhum osso abaixo do chão, joelho entre 0 e o limite,
  `pos`/`health` intactos e duas quedas iguais dão o mesmo resultado. Testado no jogo (Coliseu, Sabara e Amigo): cai e
  assenta em ~1 s, cotovelos 22°/40°, joelhos retos, 0,06 ms por quadro.

## v4.50.0 — Ecos da Sala

- Versão: `VERSION` 4.49.0 → **4.50.0** (`package.json`/lock junto). Data: 2026-11-15. Sem dependência nova.
- **Som 3D sem mexer nas ~700 chamadas de `audio.play`:** o `AudioManager` ganhou `listener` (a câmera, posta em
  `World.setup`) e `emitter` (a posição de quem está agindo). `World.update` marca o emissor em volta de
  `f.update`, das assistências/convidados, dos NPCs e do ator da cena (`emitAt`, que devolve o anterior);
  `projectiles.update` marca cada projétil (try/finally). `damage.js` passa `pos: victim.pos` no impacto e no Bloqueio
  Perfeito. Só o canal `sfx` é posicionado (menu e zumbidos não): `_route` põe ganho + `StereoPannerNode` antes do
  canal. `spatialize(cam, pos)` em `src/audio/acoustics.js`: lado = x na câmera / profundidade (até ±0,8), volume 1
  até 12 m e depois 12/d (mínimo 0,35). StereoPanner em vez de PannerNode/HRTF: a luta é lida da tela e custa menos.
- **Eco por cenário:** canal `sfx` → `reverbSend` (wet) → `ConvolverNode` → geral. Resposta gerada na hora
  (`_impulse`: ruído estéreo caindo 60 dB em `time` s, filtro de um polo que escurece a cauda por `damp`), sem
  arquivo. Tabela `ACOUSTICS` para todos os cenários (Igreja 3,2 s/0,30; Torre 2,2 s; Mansão 1,6 s; Escola 1,4 s;
  Bar 0,9 s/0,16; ar livre 0,5–0,8 s/0,05–0,09). `World.setup` chama `setAcoustics(acousticsFor(arenaId))`;
  `World.dispose` desliga (menus sem eco).
- `tests/acoustics.test.js` (2): lado e volume pela câmera; todo id de `ARENAS` tem eco. Testado no jogo (Igreja,
  CPU × CPU por 30 s): 87 de 87 sons posicionados, lados de -0,28 a +0,4, nenhum emissor preso, sem erro; eco de
  3,2 s montado. NÃO ouvido com fone pelo dono.

## v4.49.0 — O Peso do Golpe

- Versão: `VERSION` 4.48.1 → **4.49.0** (`package.json`/lock junto). Data: 2026-11-15.
- **Vibração (dono: "sem vibração no cll, só no controle"):** `src/input/rumble.js` com a Gamepad API
  (`vibrationActuator.playEffect('dual-rumble')`), sem dependência e sem `navigator.vibrate`/@capacitor/haptics.
  Tabela `RUMBLE` [motor forte, fraco, ms]: defesa, golpe leve, pesado (lançou, 60+ de dano, quebra de defesa), agarrão,
  especial, nocaute, e o retorno de quem acertou (leve/pesado). Só quem joga com o controle (`input.source ===
  'gamepad'`); CPU, teclado, toque não vibram; online, só o lado deste computador (`viewSlot`) pelo aparelho do P1. Um
  tremor fraco não corta um forte no meio. Ganchos em `combat/damage.js` (`rumble` na defesa, `rumbleHit` no golpe).
- Opção `SETTINGS.rumble` (padrão ligada) em OPÇÕES › vídeo, `opt.rumble.*`/`opt.desc.rumble` nos 13 idiomas.
- `tests/rumble.test.js` (3 testes). Testado no jogo com um controle simulado: golpe leve [0,15; 0,35; 90 ms], pesado
  [0,7; 0,5; 170 ms], acerto [0; 0,25; 55 ms], a CPU não vibra. NÃO testado com um controle físico.

## v4.48.1 — Raios Rápidos

- Versão: `VERSION` 4.48.0 → **4.48.1** (`package.json`/lock junto). Data: 2026-11-15.
- **three-mesh-bvh 0.9.18 (MIT, dependência; dono: "Sim, próximo item"):** `src/render/bvh.js` troca
  `Mesh.prototype.raycast` pelo `acceleratedRaycast` e `accelerate(root)` monta a árvore das malhas com 48+ triângulos
  (fora `SkinnedMesh`/`InstancedMesh`); `World.setup` chama em `arena.group`. `CameraRig.avoidSolids` usa
  `firstHitOnly`. Medido no jogo: `avoidSolids` 1,58 → 0,008 ms (Santo Berço) e 1,65 → 0,006 ms (Igreja); 400 raios
  contra os blocos e oclusores do Santo Berço 1208 → 24 ms, com 1 diferença em 400 (um raio raspando a quina de um
  galho a 28 m — precisão do teste de triângulo). `tests/bvh.test.js`: mesmos acertos com e sem a árvore.
- **Correção do pós-processamento (achada no teste acima):** com alvo linear + `OutputPass`, a NÉVOA era misturada
  antes do tom ACES e do sRGB (no desenho direto o Three mistura depois) — Santo Berço +35% de brilho médio (136 × 100).
  Agora os alvos do compositor são `isXRRenderTarget` com `colorSpace` sRGB (o único caminho do `WebGLRenderer` para
  aplicar tom e sRGB nos materiais fora da tela); sem `OutputPass`, a vinheta escreve na tela e a cor do clima é
  convertida para sRGB; limiar do bloom 0,82 (a imagem já está em 0–1). Conferido: com e sem efeito o brilho médio
  fica igual a menos da vinheta (Santo Berço 90 × 94, Coliseu 98 × 102, Orfanato 127 × 134); sem avisos no console.

## v4.48.0 — A Luz do Outro Lado

- Versão: `VERSION` 4.47.2 → **4.48.0** (`package.json`/lock junto). Data: 2026-11-15.
- **Pós-processamento (dono: "siga o todo"; item da seção "Tecnologias novas do guia"):** `src/render/postfx.js`, só
  com o EffectComposer do Three.js (nenhuma dependência nova): `RenderPass` → `UnrealBloomPass` (força 0,32, raio
  0,45, limiar 0,92: só o que passa da luz comum) → `ShaderPass` próprio (vinheta com cor + aberração cromática mais
  forte na borda) → `OutputPass` (ACES + sRGB, os mesmos do renderer). Alvo HalfFloat com MSAA 4× quando o antialias
  está ligado. `MOOD` (o mais forte vence, transição suave): `cinematic` (`world.cinematic`) > `awakened` (buff
  `awakened` em alguém) > `outroLado` (`world.cameraFocus`) > `lowHealth` (lutador do `viewSlot` < 25%) > `base`.
  Pulso de aberração pelo tremor da câmera (`cameraRig.shakeAmt`). `SETTINGS.reduceFx` zera aberração e pulsos.
- Qualidade: `GFX_PROFILES.post` — alta `full`, média `light` (bloom em meia resolução), baixa `off` (desenha direto, como
  antes). `World.render()` passa pelo `postFX`; `main.js` ajusta em `applyGraphics()` e no redimensionar.
- Testado no jogo: Igreja (velas e tochas com brilho), Coliseu de dia (sem estourar o céu), despertar forçado (borda
  vermelha). Custo medido a 1024×768 na alta: 2,0 → 3,3 ms por quadro.

## v4.47.2 — Sem Engasgo

- Versão: `VERSION` 4.47.1 → **4.47.2** (`package.json`/lock junto). Data: 2026-11-15.
- **Online (dono escolheu "Netcode rollback" e depois "Atraso adaptativo agora"):** o rollback completo precisa salvar e
  restaurar o estado inteiro da luta a cada quadro, e hoje 126 habilidades e 165 `Timeline` guardam estado em closures
  (não serializáveis) — fica como projeto no TODO. Feito agora, em `src/net/NetSession.js`:
  - **Atraso adaptativo:** `this.delay` no lugar do `DELAY` fixo (4 vira só o valor inicial). Ping a cada 0,5 s;
    `onRtt()` faz média e variação (EMA 0,25) e `targetDelay(rtt, jitter)` = ⌈(rtt/2 + 2·jitter + ½ quadro)/quadro⌉
    entre `DELAY_MIN` 2 e `DELAY_MAX` 10. Sobe na hora; desce 1 quadro por vez após 3 s com folga. Cada lado cuida do
    próprio atraso (os quadros são numerados): `fill()` repete o comando do momento quando o atraso sobe e não registra
    nada quando desce até alcançar.
  - **Sincronia de relógio:** o ping leva o quadro de quem mandou (`f`); `onRemoteFrame()` estima a vantagem em
    quadros (`adv`) e `pace()` devolve 0,94 para quem está mais de 1,5 quadro à frente; `netPump` (main.js) multiplica
    o tempo por `pace()`.
  - Selo ONLINE mostra `atraso N` (chave `net.delay` nos 13 idiomas).
- `tests/net-delay.test.js` (6 testes): o alvo por ping, subir/descer, `fill` com o atraso mudando e um simulador de dois
  computadores com latência e variação. Resultado do simulador em 30 s: ping ~140 ms — fixo rodava a 81% da velocidade
  (1461 de 1800 quadros), adaptativo 100% com atraso 7; ping ~240 ms — fixo 48%, adaptativo ~100% com atraso 10; rede
  local — atraso 2 (antes 4: dois quadros a menos de resposta).
- NÃO testado: uma partida online real entre dois computadores (só o simulador e o carregamento no jogo).

## v4.47.1 — Mais Leve

- Versão: `VERSION` 4.47.0 → **4.47.1** (`package.json`/lock junto). Data: 2026-11-15.
- **Compressão dos .glb (dono escolheu "Comprimir os modelos", 1º item da seção 10 do guia de tecnologias):**
  `tools/optimize-glb.mjs` (`npm run optimize`) com glTF-Transform 4.5 + meshoptimizer 1.3 (MIT, devDependencies):
  `dedup` de accessors, `reorder` e `EXT_meshopt_compression`. Só NORMAL/TANGENT/COLOR/WEIGHTS são quantizados;
  POSIÇÃO e UV ficam em float de propósito (quantizar posição muda a matriz dos nós ou cria nó filho sem nome, e o código
  usa nós pelo nome — CROWD_, COL_, FLICKER_, soquetes; quantizar UV põe KHR_texture_transform, que se perderia na troca
  de textura por nome de material). Sem prune/join/flatten. Resultado: models 121 → 42 MB, arenas 38 → 20 MB,
  npcs 7,7 → 4,0 MB (61% menor); `dist` 173 → 72 MB. Os 94 arquivos são idempotentes (pula o que já está comprimido).
- `src/models/glbRig.js`: `GLTFLoader().setMeshoptDecoder(MeshoptDecoder)` (o decodificador do próprio Three.js).
- `tools/blender/build.mjs` comprime cada .glb que gera; `tools/blender/audit.mjs` audita uma cópia descompactada
  (`descompactar()`), porque o importador do Blender não lê meshopt.
- Testado no jogo: os 94 .glb carregam (alturas e normais conferidas), lutas no Coliseu (Sabara × Amigo) e na Igreja
  (Raziel × Estrangeiro) sem erro no console e com a mesma aparência. npm test 91/91, check "Tudo certo.", build OK.

## v4.47.0 — O Outro Lado responde

- Versão: `VERSION` 4.46.0 → **4.47.0** (`package.json`/lock junto). Data: 2026-11-14.
- **Outro Lado Coop:** Mecânica de retorno após 60 segundos com aceleração por proximidade do aliado. Ajuste na altura e profundidade do poço das pilastras com controle suave de câmera.
- **Salas e Navegação:** Correção da oclusão e transparência de paredes que deixavam vazar salas adjacentes. Lógica de portas trancadas com chave única exigindo escolha de rota pelo jogador.
- **Estrangeiro & Criaturas:** Ninho de Interflorados conjurado sob o adversário e ativação solo de poderes do Outro Lado durante o despertar. Bilu retrabalhado com maior agressividade, aproximação em corrida, fintas auditivas e visuais no escuro.
- **Combate no Outro Lado:** Retargeting de especiais de investida contra Alheios próximos caso o adversário principal esteja oculto.
- **Golpes e Transformações:**
  - Amigo: habilidade Dissolver aprimorada com tentáculos prendendo os pés, tragando o alvo para o interior do manto e expelindo-o impregnado de tinta.
  - Raziel: cena cinematográfica personalizada para a transformação em O Verdadeiro Raziel com animação de desenrolar da língua e rasgo das vestes.
  - Sabara: despertar Gosto de Sangue com persistência visual de ferimentos e sangue na face até o término do round.
- **Seleção de Cenários (StageSelectScreen):** Paginação em grade de 16 mapas (8 colunas × 2 linhas) sem overflow vertical. Navegação contínua lateral (ao cruzar a borda direita/esquerda muda de página), setas laterais com pulsação dourada quando há páginas adicionais e indicador visual central `◀ PÁGINA X / Y ▶` com dots.
- **Guia de tecnologias (2026-11-15):** `GUIA_TECNOLOGIAS_GAME_DEV.txt` ganhou a seção 0, conferida no código: o que o jogo usa de verdade (Three.js, Vite, Web Audio, WebRTC/PeerJS, Electron, Capacitor, pipeline do Blender, recursos CC0, MCPs e skills). As bibliotecas das seções 2, 6 e 7 ficam marcadas como recomendação.
- **Tecnologias novas para o jogo (dono: "esse guia deve ter novas tecnologias para usar no nosso próprio jogo"):** seção 10 do guia, com prioridade, onde entra no código e o cuidado de cada uma (glTF-Transform, rollback, PeerServer/TURN, pós-processamento, three-mesh-bvh, vibração, som 3D, Rapier determinístico, bateria sem navegador, lil-gui, electron-updater e outras). Tudo PROPOSTA; virou a seção "Tecnologias novas do guia" no TODO.

## v4.46.0 — O Acampamento dos Pássaros

- **Acampamento dos Pássaros (dono: "Faça o acampamento dos pássaros"; TODO "Mapas que ainda faltam"):**
  `tools/blender/arena_passaros.py` → `public/arenas/passaros.glb` (feito à mão, ~10 s de build). Referências em
  `Referencias visuais/Mapas/acampamento-dos-passaros/` (os 8 renders do modelo 3D do RPG, as 5 barracas, HEX ep. 4
  4h14–4h23) e o texto da wiki. Canon: a fogueira central de troncos e pedaços de corpos com o caldeirão e os bancos
  (colisor r 2,05; o caldeirão também colide); as barracas de cada Pássaro (pano vermelho trançado sobre a cumeeira
  apoiada em varas em X, a entrada virada para a fogueira) com a cabeça na estaca na frente: Corvo (o símbolo de Sangue
  de madeira e as anotações), Coruja (barris com o Serafim Vermelho e a lamparina), Harpia (o braço cravado na garra, a
  cabeça da Suellen e o caixote com os papéis), Papagaio (a maior, duas camas e os panfletos da PSIKOLERA) e Pomba (a
  mais distante da porteira, lona cinza, sem sangue: a mesinha com a garrafa térmica e a lamparina); o lago no fundo
  (-z) com juncos; a porteira e a cerca na entrada (+z); árvores secas e capim alto (avermelhado perto das barracas).
  PROPOSTA: a disposição das barracas, as estruturas de cano de ferro com panos, a pilha de mantimentos (−10,5; 6,5) e
  a carroça tombada (11; −6,5) como obstáculos do pátio (r 18). Texturas novas: `bird_tent_red`, `bird_tent_grey`,
  `bird_earth`. Configs `PASSAROS` (manhã: céu e névoa bege-avermelhados, `mist` com bancos no lago, fogueira animada)
  e `PASSAROS_NOITE` (lua de sangue, névoa vermelha, lanternas acesas); variantes `passaros`/`passaros_noite` em
  `index.js`.
- **Henri × Juan (dono: "Henri era pra ser de sangue e Juan de Intenção"):** `juan.js` volta a `sangue`; a forma
  `juan_odio` (JUAN) ganhou `element: 'intencao'`. `check-roster` confere os dois.

## v4.45.2 — A Coroa de Espinhos

- **Elemento Intenção (dono: "falta transformar os personagens de intenção que hoje estão como sangue, alguns apenas,
  analise com base na lore, quais tocaram no sino"):** `intencao` em `src/config/elements.js` (#ff5a1f, fora do ciclo:
  `elementMultiplier` já devolve 1 para chaves fora de `BEATS`). Pela wiki (páginas Intenção, Cristino, Juan, Remi,
  Jasper, Maria Helena Rodrigues, Lena Viegas): depois do sacrifício do Caíto, Cristino abre a porta e TOCA a Coroa de
  Espinhos; em seguida Labirinto (Remi), Jae (Maria) e Aguiar (Jasper) tocam, Kemi (Lena) abraça o sino e Henri, por
  último, toca e vira Juan. Os seis passam a `element: 'intencao'` (antes: Cristino, Jae, Juan e Aguiar Sangue; Kemi
  Morte; Labirinto Energia). Os `element` dos golpes, rituais e projéteis continuam os do cânone (Sangue, Morte,
  Energia, Conhecimento); as formas (jae_x, juan_odio, labirinto_elmo, aguiar_mutilador, cristino_desertor) herdam do
  base. Arma amaldiçoada de Intenção usa a textura de Sangue (o fallback de `elementCoat`). Dalmo não tocou (o Elmo do
  Colosso só foi influenciado): segue Sangue. `tools/check-roster.mjs` atualizado.
- **Página Sobre, símbolos dos elementos (dono: "era pra baixar as imagens dos símbolos originais"; "faltou o símbolo
  de transmissão"):** imagens da Ordem Paranormal Wiki (`Sangue.png`, `Morte.png`, `Conhecimento.png`, `Energia.png`,
  `Medo.png`, `Símbolo Estigma do Desejo.png`, `Sino de Transmissão (concept).png`, `Sino de Tipora (sem fundo).png`)
  recortadas e salvas em 256 px em `public/sobre/elementos/*.webp`. As brancas viram máscara CSS pintada com
  `var(--c)`; os dois Sinos aparecem em cor (`.el-obj`). O card de Intenção agora lista o elenco pelo roster
  (`sobre.js`), sem o texto fixo que citava personagens de fora do jogo.

## v4.45.1 — O símbolo do cervo

- **Treb Ciach refeito (dono: "a versão do vilarejo normal pode ser de dia, mas lembre do céu ser cinza. não dá pra ver
  o sol apenas um dia todo nublado e névoa por todos os lugares. Já a versão pós tempestade, pode ser de noite, tudo
  fica com aquela aura azul fantasmagórica"; "lembre-se da fogueira com a chama de proteção e com o símbolo com o osso
  de cervo no topo"):**
  - Referências novas em `Referencias visuais/Mapas/treb-ciach/episodios/AV01_5h20…5h43_*` (a vila no festival, a rua
    de pedra com lanterna, a estrutura da fogueira e o símbolo de perto) e o mapa da wiki (`wiki/Mapa_de_Treb_Ciach.png`).
  - Fogueira (canon, AV ep. 1 5h40–5h43; dono: "a fogueira é bem maior, com ossos, um símbolo de ossos no topo com um
    crânio de cervo"; "a chama de proteção é amarela e com sigilos de energia saindo como brasa"): base r 4,4 (colisão
    r 4,8), 14 camadas de toras em grade sobre um monte de ossos e crânios, varões em pirâmide até 12 m com peles,
    ossos amarrados e crânios pendurados; no topo (y 14,2) a roda r 2,6 com 8 raios de fêmur, costelas e 14 chifres,
    e o crânio de cervo com a galhada (×1,6). Chama AMARELA; os SIGILOS são partículas novas (`glyphs: true` em
    `cfg.particles`, `sigilTexture` em `glbArena.js`: 4 desenhos em canvas, mistura aditiva; PROPOSTA o desenho).
    10 estacas em volta, alternando tocha e escudo de couro com crânio espetado. A arena abriu: bounds r 18,5, spawns
    z ±10,5 (antes os lutadores nasciam colados na fogueira), casas e muro 2 m mais longe, câmera r 24.
  - Sem barracas (dono: "não tem barracas de acampamento em Treb Ciach"); tochas acesas também de dia.
  - A aura da noite (print do ep. mandado pelo dono: flores e mato ciano no escuro, bétulas, nabos-lanterna com
    rosto): `ghost_flower` (110 canteiros), `grass_tuft`/`irish_grass`/`birch_bark` com brilho ciano só na
    pós-tempestade, 18 bétulas, 6 forcas com nabo-lanterna entalhado.
  - Vila (o mapa da wiki e AV ep. 1 5h08/5h39): 8 casas compridas de enxaimel (base de pedra, esteios, travessas e
    mãos-francesas, palha íngreme com cumeeira de musgo e galhos cruzados, chaminé, portadas, lenha); ruas de pedra,
    calçamento em volta da fogueira, poças, mato alto; cercas de pau a pique, a horta cercada, o quadro de avisos,
    lanternas de ferro, árvores velhas. PROPOSTA: o riacho com cerca e ponte a leste (no mapa ele corta a vila).
  - Texturas novas em `arenaTextures.js` (pelo nome do material): irish_grass, village_mud, cobble_street, wattle_daub,
    thatch_straw, thatch_old, thatch_moss, oak_timber, rough_wood, field_stone(_dark), bone_skull, hide_drape.
  - `TREB_CIACH`: dia nublado (céu cinza chapado, luz de cima e difusa, névoa clara com 4 bancos em volta, fumaça da
    fogueira). `TREB_CIACH_TEMPESTADE`: noite azul (fogo e tochas escondidos; janelas, lanternas, nabos e brasas com
    brilho azul — PROPOSTA; flores e mato ciano; névoa azul e fumaça azulada em toda parte). A fogueira continua ACESA
    e amarela à noite, com os sigilos (dono: "devia estar acesa mesmo no mapa de noite com chamas amarelas e sigilos de
    conhecimento"; no ep. 2 ela amanhece apagada) e os RAIOS da tempestade (`lightning`, como no Orfanato).
  - O SÍMBOLO DO RITUAL dourado no chão (dono: "faltou o símbolo do ritual da chama de proteção em dourado no chão em
    volta da fogueira"): `DECAL_protectionSigil` 17,6 m com a textura `protection_sigil` (anéis r 5–8,3 m, 12 raios,
    12 sigilos, nós; brilha). PROPOSTA o desenho.
  - Sem poças (dono: "por que tem poças de lodo no mapa? não era pra ter"): saíram as poças do Treb Ciach e as 3 da
    Mansão (`arena_mansao.py`: corredor e quarto — a do quarto aparecia embaixo do tapete), e o `materials` da
    MANSAO_LUTA que tingia a poça.
- **Página Sobre, elemento Intenção (dono: "está faltando o elemento de Intenção, o elemento de alguns personagens de
  Hexatombe"):** card novo (wiki "Intenção"): União Impossível de Sangue e Conhecimento, da Coroa de Espinhos. Poderes
  de Intenção em Hexatombe: Juan/Henri (Desejo Diabólico), Jasper (Filho da Dor), Remi (Novo Caminho), Maria (Sabor do
  Silêncio) e Lena (Sede de Vingança); as máscaras dos Mascarados foram influenciadas (Elmo do Colosso, Máscara de
  Alê). No jogo nenhum lutador tem `element: 'intencao'` (o Henri segue Sangue): o texto do card é fixo.
- **Entrada da luta (`Match.js`):** no "3, 2, 1" os dois andavam até 1,1 m do meio — no Treb Ciach o meio é a fogueira e
  eles entravam nela. Agora o alvo recua 0,25 m por vez enquanto `arena.blocksPoint(alvo, 0,9)`.

## v4.45.0 — A Vigília

- **Mapas pendentes (levantamento):** dos 8 lugares do repertório (`docs/REFERENCIAS-MAPAS.md`), faltavam 6: Acampamento
  dos Pássaros, Sertão, Lua da Benquerença, Granja Abobrinha, Mansão Leone e Treb Ciach. Entrou o Treb Ciach.
- **Vilarejo de Treb Ciach em duas versões (dono: "uma normal do vilarejo e uma dele em forma pós tempestade"):**
  `tools/blender/arena_treb_ciach.py` → `arenas/treb_ciach.glb`; `TREB_CIACH` e `TREB_CIACH_TEMPESTADE` (o mesmo .glb,
  `cfg.materials` esconde o que é só de uma versão).
  - Canon (wiki "Treb Ciach" e "A Vigília - Episódio 2"; prints novos do ep. 2 em `Referencias visuais/Mapas/treb-ciach/episodios/AV02_*`):
    casas de barro, madeira e palha com chaminé de pedra, a grande fogueira da chama de proteção, os nabos de proteção,
    a cruz celta no muro de pedra, floresta e montanhas. A tempestade: a nuvem azul engole a vila; ao amanhecer a
    fogueira está apagada, tudo exala fumaça azulada, os Afogados sobem do pântano e as tendas são derrubadas.
  - PROPOSTA: a praça em volta da fogueira é a arena (r 17); a disposição das casas, as tendas do festival, a carroça e
    os rastros de lama vindo do oeste (o lado do pântano).
  - Samhain: neblina cinza, fogo laranja como única cor, janelas acesas. Pós-tempestade: amanhecer cinza-azulado,
    chama escondida, nabos e janelas apagados, tendas caídas, névoa e partículas azuis.
- **Sala do Sino sem porta no fundo (dono: "devia ser uma sala sem portas além da porta do corredor onde entra"):** o
  vão leste e o corredor da saída (x 94…104) saíram do `torre.glb`; no lugar, um painel de transmissão com tubos. A
  porta de saída do Dungeon fica escondida na Torre (`exit.door.hidden`); a saída continua sendo a cápsula.

## v4.44.3 — Segure o baú

- **Baú: retorno ao segurar (dono, cap. 6 do TODO complementar: "precisa de um estímulo visual para saber se está
  abrindo"):** `InteractPrompt.progress(k)` redesenha o aviso em 24 degraus (a tecla enche de dourado de baixo para
  cima, uma barra corre embaixo do verbo, o aviso cresce 12%); `Chest.charge(k)` faz o baú tremer cada vez mais, a tampa
  estalar e a luz vazar pela fresta; um estalo baixo ao começar. Soltar antes de 0,45 s zera tudo. Conferido no jogo.
- **Bateria da fase inteira (`src/dev/phaseBattery.js`, novo):** a CPU Difícil joga todas as salas até o chefe (pega
  o que cai, abre os baús, sobe na 1ª carta; a vida volta abaixo de 25%). 6 personagens (Cindy, Joui, Kian, Nubi, Balu,
  Dante), normal:
  - Espreitador: ~590 s, 7–8 salas, nível 5 no chefe, vida voltou ~7× (dano ~775%); sala de luta ~72 s, chefe ~210 s.
  - Escola: ~300 s, 7–8 salas, nível 4–5, ~2,8×; sala ~16 s, chefe ~210 s.
  - Torre: ~320 s, 9–11 salas, nível 4–5, ~1,7×; sala ~32 s, chefe ~125 s.
  - Ajuste: Espreitador `route.monsters` [2, 4] → [2, 3] (cada cópia do Devorado é um lutador inteiro). As salas e o
    XP ficam (nível 4–5 no chefe nas três).

## v4.44.2 — Chiado da Torre

- **Chiado de TV durante toda a fase da Torre:** o filtro de transmissão agora permanece entre as salas e fica mais
  intenso na sala do chefe; os cortes de sinal são mais frequentes durante a luta final. O efeito é removido ao sair
  da dungeon e respeita a preferência por movimento reduzido.
- **Feedback de golpes e baús (2026-11-14):**
  - Os três primeiros golpes da sequência comum B/L não avançam mais; o quarto golpe em diante mantém o movimento
    definido pelo personagem. Golpes direcionais continuam com o avanço próprio.
  - Baús do Outro Lado agora abrem ao segurar a tecla de interação ou de golpe por 0,45 s. Portas continuam abrindo
    com um toque.

## v4.44.1 — Teste da Torre

- **Teste na aba separada (dono: "teste então"), Torre, Alheios e o kit numa fase:**
  - Conferidos: cápsula de loot em pé (ovo) com cabos e os feixes no teto; Sino com conduítes e o tubo de vidro fechando
    ("PROTEGIDO NA CÁPSULA", o corpo preso no centro); Rastropoda invisível (bate e foge, a câmera do tripé pisca,
    farinha: ENFARINHADO com a vida real, lento, sem fugir; 9 s direta / 6 s respingo); Bilu rodeia, bote pelas costas
    (22 de dano), foge e volta; cartas do kit numa fase da Escola (4 salas com a CPU, sem erro).
  - **Bilu impaciente:** com o jogador de costas para a parede ele rodeava para sempre sem atacar. Agora, depois de 3 s
    rodeando sem chegar às costas, fecha e dá o bote de onde estiver (`circleT`).
  - **Rastropoda foge para o canto:** fugindo reto "para longe" empacava na parede a ~3 m. Agora corre para o canto da
    sala mais longe do alvo (`fleeSpot`) e de lá arremessa e salta de volta.
  - Cabos: o brilho de transmissão mais forte (quase não aparecia no escuro).
  - Dica do Outro Lado (`.pv-hint`) a no mínimo 250 px do chão: em telas baixas cobria a barra de vida.
  - DANO da tela do fim: os acertos nos monstros (npcDamage → `onNpcDealt`) agora somam; antes só o chefe contava.

## v4.44.0 — Fases e Kits

- **Lista do dono (2026-11-14): menus, chefes, fases separadas:**
  - **Fases separadas, como no Vampire Survivors:** cada tentativa é UMA fase. Primeiro ESCOLHA A FASE (o cartão diz
    em quais dificuldades ela já foi vencida, ★ n/5), depois a DIFICULDADE (★ e o recorde em cada uma já vencida; o
    cursor começa na mais fácil ainda não vencida). Começa no nível 1, tem mais salas (Escola e Mansão 5–6, Torre 7–9; PROPOSTA) e termina no chefe.
    Não leva mais da Escola para a Mansão. A fase seguinte abre ao vencer a anterior; cada fase usa a profundidade
    para que foi ajustada (Escola 1, Mansão 2, Torre 3). Fim: FASE CONCLUÍDA com PRÓXIMA FASE / JOGAR DE NOVO.
  - **Cronômetro de recorde:** o recorde da fase (por dificuldade) aparece embaixo do cronômetro e ele fica vermelho
    ao passar dele. Na morte há TENTAR DE NOVO. (O cronômetro contava; o que parecia parado era ele zerar a cada
    dungeon da tentativa encadeada.)
  - **Tela do fim da fase refeita (morte e vitória):** a ROTA em barra (as salas vencidas, a sala onde caiu pulsando
    e o ☠ do chefe), os números em blocos (TEMPO grande com o recorde da fase/dificuldade, abatidos, baús, moedas,
    dano, nível alcançado), selos NOVO RECORDE / FASE NOVA ABERTA na vitória. Ação principal larga e já selecionada
    (TENTAR DE NOVO / PRÓXIMA FASE), as outras duas lado a lado e MENU PRINCIPAL pequeno no rodapé (o cartão
    sobrava sozinho numa linha). O subtítulo diz lugar · dificuldade · personagem.
  - **Voltar à vida refeito:** dois cartões (VOLTAR com o preço / DESISTIR), a barra do tempo esvaziando, as
    teclas reais, quem tem moedas; escolhe com a direção, o mouse ou o dedo.
  - **COMANDOS na pausa do Outro Lado:** quebrava (a ficha do Devorado não tem lista de golpes), a tela ficava presa
    por cima da luta. Agora lista só os jogadores, e uma ficha que falhe não derruba a tela.
  - **Escudo da Degolificada:** o Vínculo de Sangue (Henri/Juan) chamava `takeDamage` direto e furava o escudo. O
    `takeDamage` agora respeita `cpuEdge.taken = 0` (vale para sangramento e outros danos diretos também).
  - **Cápsulas do Sino:** o Comandar (2,5 s andando até ele) e a Abdução (~3,6 s no ar + 1,8 s com o movimento
    invertido) roubavam o tempo de chegar à cápsula. Agora ele não lança nada nos 7 s antes da Presença, a onda não
    começa com alguém no ar/agarrado, ela solta quem ele controla, quem está dentro da cápsula não toma dano de
    ninguém (nem dos Homens de Terno) e a área de entrada cresceu (1,15 → 1,35 m).
  - **Cápsulas em pé e deitadas:** as seis do Sino ficam em pé; a da SAÍDA virou um LEITO deitado que sobe do chão:
    o jogador deita dentro, a tampa de vidro fecha e o líquido enche. As cápsulas de loot saem em pé ou deitadas.
  - **Saco de farinha:** aviso em cima do saco; pega com E/B ou com o botão de bater (ou encostando); com ele nas
    mãos, qualquer ataque arremessa, e o arremesso puxa para o Rastropoda quando ele está à frente (cone de 70°, 14 m).
  - **Baús e gavetas:** o botão de bater também abre quando há algo ao alcance e a sala está calma (o aviso mostra as
    duas teclas).
  - **Minibosses da Torre sempre vêm:** o Rastropoda e o Bilu aparecem uma vez cada, numa sala sorteada da rota (o
    jogador não sabe qual); na vez deles todas as portas levam a uma sala onde podem aparecer, e a rota cresce se
    preciso. Depois, o chefe.
  - Testado numa aba separada: voltar à vida, comandos, escolha de fase, fim da fase e próxima fase, agenda dos
    minibosses numa rota inteira, leito da saída, cápsulas deitadas, sacos e as habilidades do Joui no labirinto.
- **Lista do dono (2026-11-14, 2ª): kit do personagem, Torre, Alheios, menus:**
  - **Cartas de nível ligadas ao personagem:** saíram as ativas automáticas (Lâminas de Sangue, Raio de Energia etc.:
    misturavam elementos, sem ligação com a lore). As cartas do KIT reforçam os golpes que o próprio personagem já tem,
    pelo nome: cada habilidade, o tiro, o combo e o especial (recarga menor, menos Sanidade, mais dano; PROPOSTA:
    números). Geradas da ficha (`kitUpgrades`), valem para o elenco inteiro. Limite: 6 do kit + 6 passivas. No co-op
    cada um escolhe na sua vez e a carta mostra o dono. Passivas novas: Reflexos (esquiva) e Ritmo (recargas);
    sinergia Esquivo.
  - **Dano nos monstros das salas:** os golpes, tiros e habilidades do jogador nos npcs (zumbis, clones, Alheios)
    passam agora pelas melhorias (Fúria, Foco, Mira e o kit). Antes só o chefe sentia as melhorias.
  - **Loja da Aghata 4 × 5:** Poções (a 20ª). Iniciação (um golpe do kit no nível 1), Mais Opções (4 cartas),
    Especialista (o kit vale 30% a mais), Reflexos, Ritmo, Mente Clara e Ímã. Ids antigos mantidos: quem comprou
    não perde.
  - **Ordem das telas do Outro Lado:** a loja/hub vem primeiro; QUEM VAI JOGAR? (só você / dois neste PC / online)
    vem depois, ao começar a tentativa.
  - **ESCOLHA A FASE com imagem** de cada fase (como no escolher mapa).
  - **Máscara só na transformação:** a Dança da PSIKOLERA (Cindy) e a Aversão ao Toque (Eloy) não vestem mais a
    máscara; o especial também não. Só os despertares.
  - **Cindy andando para trás ao bater:** o "Recua atirando" disparava porque o Devorado escondido contava como o
    oponente. A direção do golpe ignora quem está escondido, invisível ou caído.
  - **Portas da Escola que abriam mas não deixavam entrar:** a passagem só valia perto demais (1,05 m). Agora vale a
    1,75 m.
  - **Torre:** cápsulas de loot em pé (ovo ou tubo) com cabos e conduítes de transmissão ligados ao teto. Feixes de
    cabos pendurados no teto das salas. No Sino, conduítes das seis cápsulas até o sino. Ao entrar na cápsula durante
    a Presença, um tubo de vidro sobe e fecha em volta ("PROTEGIDO NA CÁPSULA") e o corpo fica preso no centro. Só o
    leito da saída é deitado.
  - **Rastropoda:** invisível de verdade (nem o contorno), um tremor só ao preparar o golpe. Bate e foge (recua 2–3 s
    depois da garra ou do gás) e deixa o rastro de gosma mais espaçado. Enfarinhado: aparece inteiro, a barra mostra a
    vida de verdade, anda mais devagar e demora mais para atacar, sem fugir. Não é um atordoamento: ainda bate.
  - **Bilu (PROPOSTA):** rodeia fora do alcance com os olhos piscando e dá o bote PELAS COSTAS (mais forte). Depois
    foge para o escuro. Virar-se para ele o faz hesitar.
- **Balanceamento da Cindy:** rodada focada contra o elenco inteiro (125 lutas, sem ajuste): 18%, dano feito/recebido
  0,73 (o kit sai inteiro, só bate pouco). `balance.js` cindy dealt 1,15 / taken 0,92 → 50% na confirmação (78 lutas).
- **Tela de K.O. refeita (dono: "a faixa está na frente do K.O"):** quando o golpe final era um especial, a faixa com o
  nome dele (`#banner`) ficava por cima do K.O. Agora o K.O. tem camada própria (`#koFx`, `HUD.ko`) acima de tudo e
  apaga a faixa. Animação nova: clarão, duas ondas de choque, riscos de luz cruzando atrás, letras carimbando uma a uma
  com um tranco no fim e vinheta escura (sem as ondas e o tranco com "reduzir movimento").

## v4.43.0 — A Torre continua

- **Torre: teste do labirinto e da tela dividida (dono, 2026-11-14):**
  - Especial em tela dividida: a cena ocupa a TELA TODA (sai a divisão) e volta dividida no fim. Vale também para as
    cenas de entrada, a saída e o fim da tentativa.
  - Trava de mira com linha de visão: não escolhe nem mantém alvo atrás de parede (o labirinto puxava a câmera).
  - Cápsulas de loot maiores, com brilho no chão, a 1,4 m dos cantos; a seta azul também aponta para a cápsula fechada.
  - Labirinto: objetivo "Ache a saída", portas e entrada no centro das células, Alheios surgem a 3–5 passos dos
    jogadores; as entradas das salas da Torre ficam 2,2 m para dentro (a câmera prendia na parede).
  - O "Joui cinza parado" do labirinto era o Devorado escondido da sala (a cópia cinza do personagem que fica
    `lurking`): um especial/habilidade que mira "o oponente" o acertava e o `cancelAction` o deixava visível. Agora
    quem está `lurking` não é alvo (`applyHit`), não reaparece no `cancelAction`, e o Dungeon o esconde de novo.
## v4.42.0 — Sinais da Torre

- **Orfanato: escada da porta consertada (dono, 2026-11-13: "a escada dele está bugada na porta", nas duas versões):**
  a `stairs-wide-stone` do kit do Kenney entrava girada, subia de lado pela fachada até a parede do 1º andar e tampava
  metade da porta. Agora é uma escadinha de pedra de três degraus (0,12 / 0,24 / 0,36 m) de frente para o pátio, e um
  painel de madeira escura tapa o buraco em ampulheta da porta do kit (dois triângulos faltando, antes escondidos pela
  escada). O obstáculo da entrada acompanha a escadinha (x 20,15–22). Os kits não estão na máquina, então o .glb foi
  corrigido direto por `tools/blender/fix_orfanato_escada.py` (Blender em segundo plano); o `arena_orfanato.py` já tem a
  mesma escadinha para a próxima reconstrução. Conferido no jogo, de dia e de noite.
- **Loja da Aghata:** retrato maior (`aghata_loja.webp`, 720 × 960). **Economia:** `tools/pve-economy.mjs` mede a renda
  por dungeon e por tentativa (resultado no TODO). **Torre da TV Varminho:** estudo em `docs/TORRE-TRANSMISSAO.md`.
- **Torre da TV Varminho, 3ª dungeon do Outro Lado (lançada na v4.42.0: saiu o `hidden`):** pedido do dono (2026-11-13), chefe
  o Estrangeiro. Arena em blocos `torre.glb` (`tools/blender/arena_torre.py`) com as salas do cânone dos ep. 6 e 7 de
  Sinais do Outro Lado. Dungeon `estrangeiro` com `hidden: true` (`DUNGEON_ORDER` e a economia ignoram as escondidas).
  Inimigos: Doppelgangers Civis (pistola de plasma), Combatentes e em forma monstruosa (laboratório), e Interflorados
  saindo dos casulos (dono: "canônicas + Interflorados"). **Sala das pilastras** (`src/pve/pillars.js`): pular de
  pilastra em pilastra sobre o precipício; quem cai volta do alto na entrada com 12% de dano (nunca mata), as pilastras
  mudam de lugar e, no coop, os dois voltam (PROPOSTA). **Chefe:** o Estrangeiro com o kit jogável, sem especial e
  despertar, e um cérebro que chama os Homens de Terno, o Ninho de Interflorados e a Abdução. Testado no jogo: rota,
  pilastras (queda, dano, troca), salas de luta e chefe sem erros. Faltam Rastropoda, Bilu, a cena de entrada e a bateria.
  Levantamento das criaturas da Torre no wiki em `docs/TORRE-TRANSMISSAO.md`.
- **Torre: modelos fiéis, chefe com mecânicas da série, minibosses, labirinto e cenas (dono, 2026-11-13):**
  - Rastropoda, Bilu e Estrangeiro refeitos no Blender MCP a partir da arte das miniaturas (wiki, vista no navegador).
  - Roupas variadas: 7 para os Interflorados e 4 ternos para os Doppelgangers.
  - **O Estrangeiro:** começa com o Oblívio ("você não se lembrava dele") e lança **A PRESENÇA**, uma onda verde que
    paralisa e dá ORDENS (ajoelhe, ataque-se, e na fase 3 esqueça as recargas). Uma CÁPSULA se abre: quem está dentro
    fica protegido, e o SINO responde e o deixa EXPOSTO (mais dano por 7 s). Quem fica paralisado perto dele leva o
    toque que derrete. São 3 fases. Ao vencer, a saída é **deitar numa cápsula**.
  - **Minibosses sorteados por sala** (`pve/alheioMinis.js`, uma vez por tentativa):
    - **Rastropoda:** invisível. Aparece no cone da câmera do tripé ou coberto de farinha: encoste num saco para pegar
      e use o botão de tiro para ARREMESSAR (os sacos voltam). A barra de vida dele é **SINAL PERDIDO**: a largura é
      ruído e ninguém sabe quanto falta. Arremessa entulho com a mente.
    - **Bilu:** fraco e rápido; volta duas vezes noutro canto.
  - **Salas maiores** (17 × 14 m) e duas salas novas: o escritório de análise e o quarto escuro.
  - **Cápsulas de loot:** gavetas-casulo que se abrem e escoam o líquido.
  - **Labirinto dos Becos** (`pve/maze.js`): as paredes são sorteadas a cada visita, Alheios surgem nos corredores e as
    portas de saída ficam no fundo.
  - **Barras de transmissão:** chiado, linhas e o nome falhando (chefe, Bilu e Rastropoda). A barra do chefe vira
    interferência pura durante a Presença.
  - **Cenas de entrada** (`pve/torreIntros.js`; pula com pulo ou start):
    - Estrangeiro: a porta bate, o sino toca sozinho e ele se forma piscando na interferência.
    - Rastropoda: visto pela lente da câmera, com REC; no corte não há nada na sala.
    - Bilu: dois olhos verdes no escuro e um clarão.
  - **Consertos:**
    - a barreira invisível da porta de saída antiga (x 94) bloqueava o labirinto e o fim das pilastras; agora só vale
      na faixa da porta;
    - o limite da câmera da Torre não cobria as salas novas;
    - a tabela de chances dos minibosses estava na dungeon da mansão.
  - Testado no jogo numa aba separada: cenas, sacos (acerto direto revela por 9 s), barras, Bilu, labirinto (colisão e
    surgimento).

## v4.41.0 — Amor e Sangue

- **Cindy Lopes (PSIKOLERA) jogável (kit aprovado pelo dono, 2026-11-14):** a baixista da banda, de Sangue, pequena e
  rápida. Usa o **Fuzil Baixo**: o baixo branco com o salto alto amarrado na ponta e o fuzil por baixo. Ela segura como
  baixo, com o corpo na cintura e o braço apontado para o inimigo, e atira pela ponta (poses próprias `idle_bass` e
  `shoot_bass`).
  - **Ataques:** sequência com o corpo do baixo, coronhada, o salto alto, giro e tiro colado. O □ é uma rajada de 3
    tiros.
  - **Habilidades:** **Silenciar** (cânone): o grito em cone deixa o alvo SILENCIADO, sem habilidades, mais fraco e
    mais lento. **Tiro do Palco:** o tiro pesado mirado. **Máscara PSIKOLERA:** mais rápida e mais forte, com a idle
    dançando. **Pirueta no Cânion:** leque de tiros girando para trás. **Última Nota:** cone de som que empurra e
    queima.
  - **Passiva Tiros de Aviso:** tiros extras saem nos golpes corpo a corpo, com mais chance de máscara.
  - **Especial Show no Monica Club:** ela toca o baixo, veste a máscara e entra dançando no mosh.
  - **Despertar Pegadas de Sangue:** a máscara fica no rosto, com a idle dançando.
  - **Remodel pelas referências (pedido do dono, 2026-11-14):** comparado com as artes oficiais da wiki ("Arte Cindy
    com Baixo" de frente e de costas, "Arte Cindy sem Máscara" de frente e de costas, a arte conceitual, o pôster e a
    "Arte Fuzil de Cindy"), com as fanarts do Pinterest só para confirmar as cores.
    - **Modelo:** o arnês agora é em X, com a argola no alto e três cintas largas embaixo do peito. Cada braço tem
      três faixas com abas chatas e manga longa rasgada, com uma tira de ponta triangular. Correntes em V descem até
      a argola da frente e em U nas costas, e duas tiras com ponta de metal pendem na frente. A alça preta do baixo
      cruza o peito e as costas. As botas ganharam fivelas largas e cravos na sola.
    - **Cabelo:** loiro-acinzentado e fofo, cobrindo a nuca, com a franja até a sobrancelha. A parte de baixo
      vermelha fica só nas laterais (antes era rosa e cobria a nuca inteira).
    - **Máscara:** olhos vermelhos e três lágrimas vermelhas escorrendo de cada olho (antes, triângulos e sorriso).
      Sem a máscara, a boca ficou mais vermelha.
    - **Fuzil Baixo:** corpo assimétrico com o chifre longo e espinhos, coberto de respingos de sangue. A escala é
      preta com marcações vermelhas acesas. O cano com freio de boca passa da cabeça do braço, e o carregador curvo
      vermelho-escuro sai da lateral do corpo.
    - O retrato do Sobre (`public/sobre/elenco/cindy.webp`) foi renderizado com o modelo novo.
  - **Registro:** falas de vitória contra todos e de todos contra ela; cenas próprias com o Eloy, a Kemi e o Raziel;
    voz nas introduções; cena de agarrão; Outro Lado no grupo de 170 moedas.
- **Especiais em equipe (pedido do dono, 2026-11-14; nomes do dono):**
  - **Amor e Sangue (Eloy + Kemi):** o Eloy conta o tempo na bateria e a Kemi, ajoelhada com a sniper, atira nas
    batidas. Depois ele veste a focinheira, chuta a bateria e fecha com o prato de ataque no mesmo tempo do último tiro
    dela. Os golpes são PROPOSTA; o casal é cânone.
  - **Hora do Show! (PSIKOLERA) — pronto, mas NÃO LANÇADO** (dono: só sai com a PSIKOLERA completa; `unreleased`
    em `teamLinks.js`): Eloy na bateria e Cindy no baixo, os dois de máscara. Ela grita e prende o alvo,
    ele entra no rufo, ela gira atirando em leque e os dois fecham juntos com a Última Nota e o prato. Vale com os dois
    na equipe. Franco, Caio e Alê entram no grupo quando estiverem no elenco.
- **Modelos polidos pelas referências (pedido do dono, 2026-11-13):**
  - **Eloy** (pôster "PSIKOLERA - Eloy" e arte conceitual da wiki): o macacão ficou cáqui-oliva (antes bege claro, que
    no jogo saía quase branco). O X do peito virou o arnês da camisa de força: duas faixas descem dos ombros em V até
    o cadeado. Ganhou também a faixa larga enrolada no peito, o zíper no meio, as tiras penduradas na cintura (duas
    com fivela e uma longa com ponta triangular de metal) e a barra dobrada na perna esquerda. A focinheira agora tem
    a tira por cima da cabeça com o espinho no alto. As faixas do peito e das costas, que flutuavam fora do corpo,
    agora ficam rentes ao tecido.
  - **Artemis** (banner de Calamidade): a regata preta agora é justa e vai até a cintura (antes era um top em caixa,
    com uma "prateleira" que escondia as alças). O peitilho oliva acompanha o corpo e tem a bolsa grande cáqui com aba
    e fivela. As alças de lona sobem do peitilho, passam por cima dos ombros com fivelas e cruzam nas costas. Os bolsos
    das coxas ficaram cáqui. O gancho da calça agora é fechado (antes aparecia pele). O cabelo ganhou mechas mais finas
    com as pontas viradas e uma franja reta que termina acima da sobrancelha (antes cobria os olhos).
  - **Ferramentas:** `sculpt_lib` ganhou `hug()`, que gruda faixas na superfície do corpo, e `smooth_border()`, que
    alisa a borda serrilhada das roupas cortadas com `clothe()`.
  - Os retratos do Sobre (`public/sobre/elenco/eloy.webp` e `artemis.webp`) foram renderizados de novo.

## v4.40.0 — O show continua

- **Eloy (pedido do dono, 2026-11-13):**
  - **Despertar com a máscara:** como os Mascarados, a PSIKOLERA fica mais forte com as máscaras. No O Show Não Para ele
    ruge, tranca a focinheira e fica com ela e com a postura selvagem (`idle_wild`) até o fim do round. A Focinheira
    usada durante o despertar não tira mais a máscara ao acabar.
  - **Solo de Bateria como cinematic:** enquanto ele toca a bateria, o mundo congela e a câmera fica nele (plano baixo,
    órbita, close na focinheira, órbita no chute da bateria). Antes a câmera ficava aberta e o adversário podia andar.
- **Sabara — Valsa de Sangue:** a mordida cura mais (2,5× o dano dela, ~100 de vida; antes ~33).
- **Outro Lado — a build começa vazia (pedido do dono):** antes do nível 2, ou sem nenhuma habilidade escolhida, o baú
  só dá moedas ou experiência. Depois disso ele volta a subir as habilidades que o jogador escolheu.
- **Gacha mais difícil (pedido do dono: "muito fácil de pegar um épico"):** o giro custa ● 200 (antes 150) e as chances
  ficaram comum 71%, raro 25%, épico 3,9% (antes 9,9%) e lendário 0,1% (0,5% aos domingos). O repetido continua
  devolvendo ● 60, então quem tira repetido perde ● 140.
  - **Moedas por fase:** pelo código, uma dungeon no Normal rende ~80–100 moedas (drops de 1–3 moedas e a recompensa do
    chefe, ~57). Muitas moedas logo de cara vêm da conversão dos pontos antigos de melhoria (100 moedas por ponto,
    `MIGRATE_COINS`). A renda das fases não mudou; o giro agora custa ~2–2,5 dungeons.
- **Balanceamento dos personagens novos (pedido do dono, 2026-11-13):** medição CPU × CPU focada contra o elenco
  inteiro (102 lutas por personagem, 4 abas). Sem ajuste: Ivete 46%, Sabara 31%, Artemis 24%, Boris 10%, Damir 5% e
  Eloy 3%. Nenhum golpe travado: os kits novos causavam ~40% menos dano por luta que a média. Coeficientes novos em
  `src/config/balance.js` (dano causado/recebido): Sabara 1,08/0,95 → 40%; Artemis 1,12/0,93 → 37%; Boris
  1,25/0,86 → 51% (com 1,2/0,88 deu 32%); Damir 1,22/0,87 → 40%; Eloy 1,28/0,85 → 42%. A Ivete fica como estava (46%).
  Todos na faixa de 35–65%. Uma rodada tem ruído de ±7%: vale medir de novo na próxima rodada geral.
- **Cânone do Damir:** faltavam duas coisas da ficha. Ganhou a passiva **Força Paranormal** (golpes físicos +8%,
  `forcaParanormal` em `passives.js`) e o **Ódio Incontrolável** entrou no despertar O Olho Amarelo, que agora também
  fortalece a bengala. As 6 combinações de habilidade dele já estavam ocupadas. Os outros cinco já batiam com a wiki
  (tabela em `lore/ESCALA.md`).
- **Registro do que já foi na v4.39.0 sem nota:** baquetas na empunhadura de baterista (ponta para cima, 30% maiores);
  Focinheira agressiva (rugido, vapor vermelho nos olhos, postura `idle_wild`, golpes 15% mais rápidos); o Solo de
  Bateria com a bateria procedural (`bateriaEloy`, sons `drumSnare`/`drumTom`/`drumKick`/`drumCrash`), a focinheira no
  meio da virada e o chute na bateria (PROPOSTA, base: o show no The Monica Club); e a Valsa de Sangue da Sabara, com
  piruetas (`blade_waltz`, `blade_low_spin`), giro para as costas do alvo e a mordida que cura (PROPOSTA, base: a Dança
  das Lâminas e a mordida canônica).

## v4.39.0 — Eloy, Sabara e a página Sobre

- **Eloy Furtado (PSIKOLERA):** novo personagem jogável, com baquetas, combo no ritmo, Moeller Method, Do Alto, Focinheira
  e Porrada Rítmica. Modelo, retrato, animações, armas, diálogos e voz de apresentação integrados.
- **Sabara (Vampiros):** nova personagem jogável, com espada, adaga cerimonial e facas; Aparar e Revidar, Dança das
  Lâminas, Mordida, Emboscada e De Joelhos!. Modelo, retrato, armas, diálogos e voz de apresentação integrados.
- **Escriptas:** acabamento adicional nos modelos de Damir, Boris e Artemis e nas armas do grupo.
- **Página Sobre:** o Outro Lado ganhou uma seção própria em destaque, com fundo carmesim, ciclo da descida em 4 passos,
  masmorras com retratos dos chefes e o que fazer entre descidas (loja, gacha e dificuldades). O menu troca "Chefes" por
  "Outro Lado"; a âncora `#chefes` continua válida. Conferido no desktop e em 375 px sem rolagem lateral.
- **Validação:** `npm test` (86 testes), `npm run check`, `npm run build` e `npm run moves` concluídos. O build mantém
  apenas o aviso conhecido do Vite sobre chunks acima de 650 kB.
- **Auditoria de segredos:** varredura de padrões de credenciais nos arquivos de código e conteúdo sem correspondências.

## v4.38.0 — A loja da Aghata (Outro Lado reformulado)

- **As outras telas do Outro Lado no visual novo** (pedido do dono, 2026-11-13): a entrada (LOCAL/ONLINE), SOLO ou
  MULTIPLAYER, SOZINHO ou EM EQUIPE, DIFICULDADE (caveiras, descrição e o multiplicador de moedas em selo), DADOS, BACKUP,
  as confirmações e as telas de resultado agora usam cartões grandes com ícone e uma linha explicando cada opção, o saldo de
  moedas no canto, e VOLTAR/NÃO pequenos no rodapé (`src/pve/choiceScreen.js`). Apagar/reiniciar ficam em vermelho, e a
  tela de DADOS continua abrindo com VOLTAR selecionado. As telas da sala ONLINE seguem no menu antigo (toque em rede).

- **As armas dos Escriptas polidas** (2026-11-13, contra as artes do Arsenal na wiki):
  - **Gadanha do Boris:** agora toda de aço escuro, cabo fino com a luva perto da mão e a lâmina estreita em gancho (o
    dourado, o círculo e a escrita eram da Foice e saíram dela).
  - **Foice Amaldiçoada:** lâmina longa e escura descendo ao lado do cabo, com a escrita acesa e o fio claro; o círculo dos
    Lukic com o anel interno e os espinhos; o CABO DA BENGALA encaixado agora é um gancho de verdade; ponteira dourada.
  - **Bengala do Damir:** levemente curvada, ponteira de prata comprida e o castão de prata angulado (era uma bola).
  - **Revólver Apache da Artemis:** aço escuro, sem cano (como no cânone), soqueira, tambor e a lâmina ondulada para a frente.
  - **Rifle de Precisão da Artemis:** modelo próprio (`rifleArtemis`), preto e moderno: coronha vazada, punho, carregador
    de tambor, empunhadura frontal, luneta, alça de mira e freio de boca (antes usava o rifle de madeira genérico).
- **Escriptas polidos no Blender MCP ao vivo** (2026-11-13, comparados com os banners de Calamidade da wiki):
  - **Damir:** blazer índigo escuro e mangas menos infladas; a gola vinho sobe enrolada no pescoço como cachecol, com mais
    dobras; fedora mais alto e beliscado na frente, em roxo escuro; o broche dos Lukic na lapela.
  - **Boris:** sobretudo no cinza do banner (verde só de leve), mangas mais finas, calça marrom mais escura.
  - **Artemis:** o macacão agora vestido (peitilho até o peito, bolso, alças cáqui cruzando nas costas, fivelas) em vez de
    dobrado na cintura; oliva mais escuro e faixas cáqui nas laterais das pernas.

- **Melhorias permanentes GLOBAIS** (pedido do dono, 2026-11-12: "fixas, valem para todos, um pouco caras"): `data.tree` no save (antes uma árvore por personagem com pontos). Só se compra com moedas; cada grau custa `TREE[].cost × (grau + 1)` (`save.js treeCoinCost`, PROPOSTA: Vida 160, Dano/Defesa 200, Sanidade 150, Velocidade 180, Recuperação 220, Crescimento 120, Sorte 140 e a nova **Ganância** 250, +6% de moedas por grau). Sem pontos e sem devolver (`refundTree` saiu). Migração única (`migrateTree`): cada ponto/grau antigo vira 100 moedas e o hub avisa uma vez. O chefe dá +1 nível do personagem e as moedas da recompensa (`economy.js bossBounty`).
- **3 melhorias novas e DEVOLVER TUDO** (pedido do dono, 2026-11-13): **Precisão** (300, 3 graus, +2% de crítico cada; o Golpe Certeiro do baú soma por cima — `critChest`), **Baú Farto** (280, 3 graus, +8% de chance de baú com mais itens; `mods.chestLuck` em `openChest`) e **Ressurreição** (● 15.000, 1 grau, PROPOSTA "absurda de cara": uma vez por tentativa, ao cair volta com 50% da vida, 2,5 s intocável e uma onda que empurra os inimigos — `Dungeon.resurrect`; o gancho de morte encadeia Segundo Fôlego → Ressurreição e se rearma, já que o `Fighter` limpa o gancho antes de chamar). **DEVOLVER TUDO** na loja da Aghata (`save.js refundTree`): zera a árvore e devolve cada moeda gasta para montar outra build, como no Vampire Survivors; o 1º aperto mostra quanto volta e a Aghata pede confirmação, o 2º devolve. Falas novas dela para as três e para o reembolso.
- **Poderes de nível rebalanceados** (`upgrades.js`): Vigor 10%, Fúria 8%, Foco 9%, Mira 10%, Couraça −6%, Sanguessuga 3%, Caçador 4%; sinergias menores; piso do dano recebido `MIN_TAKEN = 0,72` (nem empilhando passa de −28%). O chefe ganha +4% de dano por nível da tentativa (até +80%, `Dungeon.beginBossFight`), como no Vampire Survivors.
- **Dificuldades** (`dungeons.js PVE_DIFFICULTIES`): Normal mais duro (CPU muito difícil, vida 1,25×, dano 1,3×) e duas novas, **Super Difícil** (1,9×/2,05×, CPU super difícil, fúria antecipada) e **Aniquilação** (2,4×/2,6×, cura 0,55×, olhos do Espreitador avisam em 45% do tempo). Cada uma multiplica as moedas (0,7× no Fácil até 2,6× na Aniquilação; `Dungeon.giveCoins`). A tela de dificuldade mostra o multiplicador. `DIFF_ORDER` estende o ciclo.
- **Anti-spam dos chefes** (novo `pve/bossRules.js`, `BossPressure`): o chefe conta os golpes numa janela de 2,4 s; passou do limite da dificuldade (`counter`: 9 no Fácil … 4 na Aniquilação), avisa com um anel vermelho (0,42 s, sem reagir) e REPELE — empurrão, dano, atordoamento de 0,55 s e 0,9 s intocável; dica na primeira vez. Ligado ao Espreitador. As habilidades do Espreitador ganham `superArmor` (aguentam 4 golpes leves no começo; golpes fortes, lançamentos e especiais ainda interrompem).
- **Degolificada** (`degolificada.js`): **Explosão de cabelo** quando encurralada (quer fugir, a parede não deixa, alguém perto por 0,45 s): empurra todos com dano e atordoamento (não dá para defender) e desliza para o meio do bunker quase intocável (`Dungeon.bossHome`). **FÚRIA** ao achar todas as provas (no Super Difícil e na Aniquilação, já com uma faltando): recargas ×0,72, dano ×1,2, velocidade ×1,25, Defesa de cabelo mais rápida e o aviso "FÚRIA".
- **Loja de personagens com GACHA** (novo `pve/economy.js`, `unlockScreen.js` refeita): raridades Comum 250 / Raro 500 / Épico 900 / Lendário 1600 (`unlocks.js priceOf`). Aba GACHA: vitrine de 6 (2 comuns, 2 raros, 1 épico, 1 lendário; pedido do dono: "no máximo uns 6") que troca a cada 4 horas, a mesma em todo computador (semente = janela de 4 h); giro 150, chances 62/28/9,9/0,1% (lendário 0,5% aos domingos); repetido devolve 60. Visual no estilo da referência do dono (banner com o lendário da vez em destaque, de corpo inteiro; a grade com a chance de CADA personagem; relógio da troca); só giro ×1, sem giro ×10. **Roleta** ao girar (pedido do dono): uma fita de retratos da vitrine corre pela janela com o marcador dourado, desacelera em ~4 s com um clique por carta e para no sorteado (o resultado já vem de `spin`), que brilha na cor da raridade (lampejo em épico/lendário) antes do cartão; em 40% dos giros sem lendário, o lendário da vitrine aparece colado ao sorteado e a fita para puxando para o lado dele. Aba COMPRAR DIRETO: garantido e mais caro. Só moedas do jogo.
- **Menu do Outro Lado novo** (`pve/hubScreen.js`): moedas em destaque, cartão da tentativa (retrato, profundidade, nível, dificuldade) com CONTINUAR/COMEÇAR, atalhos LOJA·GACHA e MELHORIAS, recorde no rodapé; backup, reiniciar e apagar foram para o submenu **DADOS** (o apagar mostra quantas moedas se perdem).
- **A loja da Aghata** (pedido do dono): a tela de Melhorias virou a loja dela — prateleiras, velas, a placa, o balcão; a Aghata fica de pé atrás do balcão (render `sobre/elenco/aghata.webp`), inclina para o quadrado escolhido, cumprimenta ao abrir e comenta cada compra, a falta de moedas e o grau no máximo (`pve/aghataShop.js`, falas PROPOSTA). As melhorias ficam no painel ao lado.
- Damir, Boris e Artemis estavam fora de `UNLOCK_TIERS` e caíam como lendários: Artemis vira **Comum** (pedido do dono: "não é tão forte"), Damir e Boris **Raros** (PROPOSTA). Teste novo garante que todo personagem do modo tem degrau de preço.
- Pesquisa da wiki (pedido do dono): `lore/EQUIPES-HEXATOMBE.md` com cada membro dos PSIKOLERA (instrumento-arma, habilidade, aparência para modelar, destino), dos Vampiros e da Equipe Transtornados; recomendação (PROPOSTA) do próximo Psikolera: Eloy ou Cindy.
- Testes: `tests/pve.test.js` atualizado (árvore global, migração, valores novos, vitrine 2/2/1/1, raridade de todos); `npm test` 86/86.

## v4.37.0 — Os Lukic e a Artemis

- Versão: `VERSION` 4.36.0 → **4.37.0** (`package.json`, `package-lock.json` e `src/config/version.js`). Data: 2026-11-12. Testes: `npm test` 83/83; `npm run check` e `vite build` ok.
- Retratos `public/sobre/elenco/damir.webp`, `boris.webp` e `artemis.webp` (240 × 320, `renderPortraits` com o fundo padrão): os três entram no elenco da página Sobre (o card sai do ROSTER).
- **Damir Lukic, Boris Lukic e Artemis** (Escriptas, Calamidade; pedido do dono): três personagens novos (`src/characters/damir.js`, `boris.js`, `artemis.js`), modelos pelo Builder (`tools/blender/char_*.py` → `public/models/*.glb`), rostos em `models/textures.js`, armas em `models/weapons.js` (`gadanha` refeita pela referência do dono, `bengalaDamir`, `caderninho`, `apache`, `elmoSangrento`), props em `models/props.js`, falas e vitórias em `config/dialogues.js`, vozes, agarrões. Tipos novos: `blackout` e `gambaCall` (`combat/abilities.js`); `command` aceita `orders` ("SENTA!"); `teleportBehind` com `vanishFx: 'blood'`; passivas `escapeDeath`, `devour` e `companionAttack`; carta de projétil `card`. IA: regras para `gambaCall` e `blackout` (`ai/CpuController.js`).
- **Companheiro da Artemis** (`combat/companion.js` + `models/gamba.js`): o Gambá fica preso ao rig da dona, alterna ombro/chão a cada 6–13 s, se esconde no bolso em KO/derrubada/agarrão/atordoado, morde no ○ com 30% de chance (intervalo 6 s) e no "Gambá!" (dano, sangramento, atordoa). Pensado para servir depois à Mia e ao Lupi.
- **Ligações de equipe:** dupla `irmaos_lukic` (coreografia em `combat/teamSpecials.js`) e grupo `escriptas` (min 3). `tools/check-roster.mjs`: o "Amaldiçoar Arma" só exige sangramento quando o elemento é Sangue.
- Mansão Endiabrada e Escola Nostradamus no modo de luta (pedido do dono: "nem portas tem"): as portas, os armários do Espreitador, as gavetas e as caixas do bunker são objetos do jogo no Outro Lado (`pve/Dungeon.js`), não do .glb, e a sala recortada para a luta ficava com buracos pretos no lugar das portas. Novo `arena/fightDressing.js` (`dressFightRoom`) coloca esses objetos parados: Mansão com a porta de entrada e a de saída do quarto, os 4 armários entreabertos com os olhos piscando e as 3 gavetas; Escola com a passagem secreta e a saída do bunker fechadas e as 8 caixas de mantimentos. Posições de `pve/dungeons.js` (`dressing` em `MANSAO_LUTA`/`ESCOLA_LUTA`, `configs.js`); o `World` cria em `setup`, atualiza com o cenário e descarta no `dispose` (fica a partida inteira, não some no fim do round).
- Repertório de referências dos mapas (pedido do dono: "tenha um repertório grande sobre todos mapas"): `docs/REFERENCIAS-MAPAS.md` compara os 8 lugares candidatos (Ferro Velho, Circo dos Psikolera, Acampamento dos Pássaros, Lua da Benquerença, Granja, Mansão Leone, Treb Ciach, Sertão) com links da wiki e dos episódios (com minuto), o que é canon e o que é PROPOSTA. As imagens (139 da wiki, 32 prints) ficam em `Referencias visuais/Mapas/` (fora do git).
- Mapas de Hexatombe em DUAS VERSÕES, dia e noite de lua de sangue (pedido do dono): a noite do Ferro Velho troca a lua azul pela lua de sangue (céu, névoa e luar vermelhos); novos `ferro_velho_dia` (sol no cânion, lâmpadas apagadas, poeira), `circo_noite` (lua de sangue atrás da lona, cordões de lâmpadas acesos, a boca do demônio brilhando, estrelas) e `igreja_dia` (vitrais dourados com o sol da tarde, poeira no facho; o símbolo de sangue continua aceso). As variantes usam o mesmo .glb: `cfg.materials` em `glbArena.js` troca cor/brilho ou esconde materiais pelo nome, numa cópia do material (o .glb em cache é compartilhado); a lua `moon_blood` entrou no `arena_circo.py` e some no dia. Configs `FERRO_VELHO_DIA`, `CIRCO_NOITE`, `IGREJA_DIA`; nomes "(Dia)/(Noite)" na seleção; `VARIANTS` em `arena/index.js` faz a variante seguir a disponibilidade do original.
- Nova tela de escolha do cenário: o cenário selecionado ocupa a tela inteira (troca cruzada e zoom lento), o título inclinado no alto à esquerda, o nome e a descrição numa faixa escura no meio e a bandeja de miniaturas em duas fileiras embaixo (8 por fileira; 6 ou 4 no celular), com a ajuda dos botões à direita. Previews dos cenários agora em 960 × 540 (`arenaThumbs.js`) para servir de fundo. `StageSelectScreen` em `ui/Screens.js` e o bloco `#stage` de `styles.css`.
- Orfanato: o nome canônico é **Orfanato Santa Menefreda** (antes "Santa Mega-Freira"; configs, registro, textura e o script do Blender). A versão de sempre virou "(Dia)" e entrou a **(Noite)** (`orfanato_noite`, pedido do dono): céu escuro de tempestade, RELÂMPAGOS (o céu inteiro clareia em dois ou três estalos e um raio em zigue-zague risca ao longe, a cada 5–11 s), as JANELAS do casarão acesas (um vidro atrás de cada janela da fachada, umas apagadas, outras piscando com apagões) e cinco EXISTIDOS andando devagar no corredor entre a grade de ferro e a sebe (fora da área de luta), parando e olhando para o pátio, com os olhos e as escritas do corpo brilhando em dourado e pulsando. Tudo do jogo, sem mexer no .glb (os kits do Kenney não estão nesta máquina): novo `arena/nightLife.js` (`windows`, `lightning`, `walkers` na config, ligados no `glbArena.js`).
- Novo modelo **Existido de Conhecimento** (`tools/blender/npc_existido.py` → `public/npcs/existido.glb`), pela wiki "Existidos e Lembrados" (Desconjuração ep. 4): humano quase mumificado, magro e de pé, pele pálida e amarelada coberta das frases tatuadas, rosto cadavérico, careca, olhos brancos vazios, sem o Lodo Preto do Existido de Morte (derivado do mesmo escultor e esqueleto). `buildExistido(kind)` em `models/beasts.js`; o brilho (olhos e o traço das letras, tirado da própria textura) é aceso pelo `nightLife.js`.
- Mansão Endiabrada e Escola Nostradamus no modo de luta (TODO de 2026-11-09, "estão feias comparadas aos outros"): o quarto e o bunker ganham uma CASCA (novo `arena/roomShell.js`, `cfg.shell`): as paredes sobem mais uma camada (cópia da própria parede, com a mesma textura, ficando transparente quando tampa a luta), o vão acima das portas é fechado e entra um teto com vigas (forro de madeira escura no quarto, laje de concreto no bunker). A câmera da luta agora fica dentro da sala (antes saía pela parede da frente e mostrava o vazio preto em volta). Quarto: retratos de moldura dourada na parte alta das paredes (PROPOSTA) e a poça da goteira vira mancha molhada no tapete (era um buraco preto). Bunker: canos pelas paredes e pelo teto, grades de ventilação e arandelas acesas.

## v4.36.0 — Ferro Velho e Circo dos Psikolera

- **Ferro Velho** (`ferro_velho`, Hexatombe ep. 5 e 7): base dos Couraças no fundo do cânion, com o pátio entre pilhas de carcaças, muralha de chapas, portão entre torres, grua com a cabine do Miasma, oficina, Abrigo, F4000 e obstáculos.
- **Circo dos Psikolera** (`circo`, Hexatombe ep. 4, 7 e 8): circo dos Irmãos Davo, com a lona de entrada em cara de demônio, barracas de jogos, tenda de leitura de mão, canhões, medidor de força e a caatinga ao fundo.

## v4.35.1 — Nomes dos especiais

- Versão: `VERSION` 4.35.0 → **4.35.1** (`package.json`, `package-lock.json` e `src/config/version.js`). Data: 2026-11-09. Testes: `npm test` 83/83; `npm run check` e `vite build` ok.
- Nome dos especiais (pedido do dono): a faixa grande agora mostra o NOME do especial (`sp.name`, ex.: "Ninguém Mexe com os Meus Meninos") e a frase do personagem (`sp.banner`), quando é outra, sai como legenda embaixo com o nome dele e some sozinha depois de dar tempo de ler (`World.specialBanner`, que substitui os 40 `showBanner(sp.banner || …)` dos especiais; `hold` em `HUD.subtitle`). A faixa fica na tela pelo tamanho do texto, de 1,5 s a 4,2 s (`--bdur` em `HUD.banner` e `styles.css`); antes eram 1,5 s para qualquer frase.
- Fernando/Luciano (pedido do dono): a fala de vitória marcada "(olhos amarelos)" sai com o nome LUCIANO CARVALHO em amarelo, sem a marca, e o Fernando da pose de vitória fica com os olhos amarelos (`main.js` → `showVictoryLineup(lineup, { altFace })` em `World.js` e `speaker` no `VictoryScreen`; `swapPaintedTexture` em `models/glbRig.js` troca `face_fernando` → `face_luciano` só nessa cópia do modelo; `altSpeaker.face` em `fernando.js`). A habilidade "Fernando" do Luciano não funciona com a vida abaixo de 30% (`lockBelow: 0.3` em `forms/luciano.js`, checado no `partnerSwap` de `abilities.js`; avisa "O FÊ ESTÁ APAVORADO" e não gasta nada).

## v4.35.0 — Tristan e Ivete

- Versão: `VERSION` 4.34.0 → **4.35.0** (`package.json`, `package-lock.json` e `src/config/version.js`). Data: 2026-11-09. Testes: `npm test` 83/83; `npm run check` e `vite build` ok.
- Kian sobre o corpo do Luciano, bem mais musculoso (pedido do dono): `tools/blender/char_kian.py` (Builder 1,12/1,22/0,99, cabeça e pele do casal, braços, deltoides, peitoral, dorsais e trapézio) → `public/models/kian.glb`; `textures.js`: pele #5a3a28 e a cicatriz do Luciano em `face_desconjurado`, `skin_torso_kian` e `arms_kian`. Barba de Calamidade pela miniatura da wiki: `beard_sculpt` com bochecha a partir de el −0,4, costeletas a ±1,15 rad e 0,7 r, grão `n3` no lugar do `ridge`; `prop_beard_m` (−0,001 H, 0,0065 H) e `prop_beard_f` (0,0005 H, 0,0085 H, queixo 0,006 H). Corpo remodelado (`char_kian.py`): Builder 1,06/1,16, tabela `TT` em V com trapézio, escápulas no `muscles`, braços afinando com vão na axila, deltoide mais baixo, `hand_part` 0,084 com UV plano, calça e cós, pés com arco e 5 dedos, faixas `flat` 0,22. Calça: 28 anéis × 22 lados, `pants_folds` (joelho, tornozelo, virilha), `pants_hip` até −0,19 e topo da coxa a +0,075 H. `anim/victoryClips.js`: `vic_kian` com os braços cruzados no peito (antes antebraços na frente do rosto).
- **Tristan Monteiro** (novo; Equipe Brasa e Força D): `characters/tristan.js`, `combat/tristanAbilities.js` (`igniteFighter` = buff `burn` com DoT; tipo `flameStream` segurável com `holdChannel`, `minHold` 0,4 s e teto `duration` 2,4 s), Molotov por `lanternThrow` com `lob: 'molotov'` (`cristinoAbilities.js`: mapa `LOBBED`) deixando zona de fogo, passiva `pyromania` (`passives.js`, `damageMod` ×1,15 em alvo queimando). Props `molotov`, `flameTanks`, `flameLance`, `glockTatica` (`weapons.js`) e `addTristanProps` (`props.js`, `models/index.js`); texturas `face_tristan`, `skin_torso_tristan`, `arms_tristan` com `burnPatches` (`textures.js`). Ligação nova `brasa` (Tristan, Erin, Fernando) e o Tristan na `forca_d` (`teamLinks.js`, `teamSpecials.js`); falas (`dialogues.js`), voz (`introVoices.js`), agarrão (`grabScenes.js`), preço 170 (`pve/unlocks.js`), `check-roster.mjs`, `HABILIDADES.md`, retrato `public/sobre/elenco/tristan.webp`. Modelo `tools/blender/char_tristan.py` → `public/models/tristan.glb` (regata azul lisa, Jaqueta do Veríssimo nos ombros, tênis bege), feito pelo Blender MCP.
- Segurar com limite: `startBeam` (`Fighter.js`) para ao soltar o □ depois de `minHold` ou no `duration` (o raio do "???" em `forms/labirinto_elmo.js` era infinito segurando); `CpuController.js` segura o botão enquanto `f.holdChannel`.
- Polimento do Tristan (`char_tristan.py`, no MCP): `snap_tank_edges` (borda da regata na linha de corte), costas por superelipse `bpt` e linhas `back_row` (escápulas → barra franzida, cantos arredondados), `jacketYokeSeam`/`jacketCenterSeam`, capa com `yoke_row(droop)` caindo sobre o braço, frentes `front_row` com `off_torso` afinando para dentro, 30 mechas de trás descendo do alto com comprimento alternado; retrato `tristan.webp` refeito.
- **Ivete Beicur** (nova; mãe do Arthur, dona do bar Suvaco Seco): `characters/ivete.js` (corpo a corpo "Briga de Bar", espingarda de 6 bagos, `suvacoSeco` à queima-roupa, `garrafada` arremessada com atordoamento, `charuto` em nuvem que lentifica e come projéteis, `juramento` = buff de equipe, especial `cinematicCombo`, despertar "A Última Gaudéria", passiva `revenge` abaixo de 30%). Elemento sangue e a insígnia do braço são PROPOSTA. Props `ivetePump` e `barBottle` (`weapons.js`), `addIveteProps` (espingarda nas costas ↔ na mão, garrafa no punho; `props.js`, `models/index.js`), visual `bottle` (`projectiles.js`), texturas `face_ivete`, `arms_ivete`, `denim_ivete`. Ligações `ivete_arthur` (MÃE E FILHO) e `casa_ivete` (O JURAMENTO DOS GAUDÉRIOS, com o Kaiser) em `teamLinks.js`; falas de vitória contra todo o elenco (`dialogues.js`), voz, agarrão, preço 170, `check-roster.mjs`, `HABILIDADES.md`, retrato `ivete.webp`. Modelo `tools/blender/char_ivete.py` → `public/models/ivete.glb` pelo Blender MCP (regata preta, jaqueta jeans aberta com mangas arregaçadas, jeans escuro, cabelo grisalho preso em rabo, cigarro).
- Especial em Equipe **Mãe e Filho** com coreografia própria (`CHOREO.mae_filho` em `combat/teamSpecials.js`, pedido do dono): o Arthur abre os olhos e passa o Rebirth para a doze da Ivete (raios e caveiras verdes no cano), ela avança atirando chumbo amaldiçoado enquanto ele ajoelha e cobre de longe com a sniper, e fecha com a doze colada no peito e o tiro dele no mesmo instante. O trio com o Kaiser virou **A Casa da Ivete** (cânone: os três moram juntos; o juramento dos Gaudérios é só dela e do Arthur) e usa a mesma cena, com o Kaiser entrando no meio com a M4. `teamLinks.js`: `choreo: 'mae_filho'`, sniper na mão do Arthur e M4 na mão do Kaiser na cena.
- Especial em Equipe **Equipe Brasa** com coreografia própria (`CHOREO.brasa`, `teamLinks.js` `choreo: 'brasa'`): o Molotov do Tristan voa em arco e acende o chão em volta do alvo, a Supernova da Erin cai dentro do fogo e a explosão joga o alvo para cima, no ar os olhos ficam amarelos (o Luciano assume) e a Glock 17 acerta três vezes, e no chão o lança-chamas do Tristan fecha com os três juntos.
- Falas do Fernando e do Luciano (pedido do dono): o Fernando chama o Luciano de "Lu" (o Luciano segue chamando o marido de "Fê", como na wiki) (`dialogues.js`, `introVoices.js`, `forms/luciano.js`, cena da Brasa); `altSpeaker` em `fernando.js` faz a legenda da abertura (`game/Match.js`) mostrar LUCIANO CARVALHO nas falas "(olhos amarelos)"; a frase do especial Varredura virou "Descansa, meu amor. Eu cuido disso." (os dois estão no mesmo corpo).
- Auditoria rápida pela wiki (TODO §9 e §23): nomes dos elementos, Dystopia, Templo do Ódio, Acácia e Resistente conferem; a Cinerária do Kaiser fica como está por decisão do dono (no cânone a névoa é em volta dele e fortalece rituais; no jogo segue a nuvem à frente que lentifica). No Mãe e Filho o Arthur agora fica colado na Ivete, porque o Rebirth (Amaldiçoar Tecnologia) sobe pela mão que toca a arma.
- Removido o Especial em Equipe **A Casa da Ivete** (Ivete, Arthur e Kaiser), a pedido do dono: sai a ligação `casa_ivete` de `teamLinks.js` e a entrada do Kaiser no `CHOREO.mae_filho`. Com os três na equipe vale o **Mãe e Filho**.
- Ivete: o △+L2 **Bem-vindo ao Suvaco Seco** (a queima-roupa) virou uma **tacada de sinuca** (pedido do dono; PROPOSTA, a base canônica é a mesa de sinuca do bar): `heavyBlow` com o taco de lado (`hammer_h`, 58 de dano, empurrão 7, alcance 2,7, arco 150°). Prop `poolCue` (`weapons.js`) na mão direita (`props.cue` em `addIveteProps`); o `heavyBlow` (`abilities.js`) ganhou `showProp`/`hideProp`, que mostram o objeto durante o golpe e escondem no fim ou no cancelamento.
- `config/balance.js` (bateria focada, 92 lutas cada): fernando 1.13/0.93 (20% sem ajuste → 47%; o Luciano herda), tristan 1.19/0.89 (12% → 48%), ivete 1.13/0.92 (20% → 49%, já com a tacada).
- **Three.js 0.169 → 0.187** (`package.json`/`package-lock.json`): `THREE.Clock` (descontinuado na r183) virou `THREE.Timer` em `main.js` (com `connect(document)`, a aba em segundo plano não acumula dt) e `gallery.js`; sombra sempre `PCFShadowMap` (desde a r182 já é suave; o `PCFSoftShadowMap` foi descontinuado). Conferidos os trechos de shader do `onBeforeCompile` (`glbRig.js`, `npcRig.js`, `bloodArmor.js`): `begin_vertex`, `skinning_vertex`, `color_fragment`, `opaque_fragment` e as variáveis usadas seguem iguais. Depois de atualizar, apagar `node_modules/.vite` (o Vite servia o 0.169 do cache).
- Blender MCP: `tools/blender/mcp_build.py` (roda `char_*.py` no Blender aberto trocando `wm.read_factory_settings` por limpeza manual; recarrega todo módulo da pasta). Kian, Fernando e Luciano reconstruídos por ele. Cabelo: `char_kaiser.py` com fileiras no alto da cabeça e calota no cocuruto; `carvalho_common.py` com a calota raspada adiantada (centro −0,02 H, ry 0,175 H) e a testa em +0,07 H.

## v4.34.0 — Fernando e Luciano

- Versão: `VERSION` 4.33.0 → **4.34.0** (`package.json`, `package-lock.json` e `src/config/version.js`). Data: 2026-11-08. Testes: `npm test` 83/83; `npm run check` e `vite build` ok.
- **Fernando Carvalho** (novo, Força D) com a segunda ficha **Luciano** (`characters/fernando.js`, `characters/forms/luciano.js`): habilidade `partnerSwap` (`abilities.js`, troca de forma sem barra, `pairWith` põe a volta em recarga), passiva `panicSwap` (`passives.js`, `Fighter.panicSwapped`), buff `reacao` com `reflect`/`mindCost` (`damage.js`, `applySelfBuff`), `ai.when: 'never'` e `partnerSwap` em `SELF_TYPES` (`CpuController.js`). Modelos `tools/blender/carvalho_common.py` + `char_fernando.py`/`char_luciano.py` → `public/models/fernando.glb`/`luciano.glb`; `carvalhoFace`, `face_fernando`, `face_luciano`, `sleeve_carvalho` (`textures.js`); `glock17` (`weapons.js`); `addFernandoProps`/`addLucianoProps` (`props.js`). Força D com o Fernando (`teamLinks.js`, `teamSpecials.js`); falas (`dialogues.js`), voz (`introVoices.js`), agarrões (`grabScenes.js`), preço 170 (`pve/unlocks.js`), regra do casal no `check-roster.mjs`; `gen-moves.mjs` gera também a ficha do Luciano.
- Fontes das cenas: `docs/FONTES-CENAS.md` (habilidade → campanha, episódio e minuto pelas citações da wiki; 118 de 295 com fonte). Joui Shi no Kage: o △+L2 "Decepar" (poder da máscara na wiki) virou **Corte Ceifador** (`forms/joui_shinokage.js`, mesmo id e números; rótulo CEIFOU!).
- Auditoria de cânone (TODO §3.31–§3.40): Amalia, Beatrice, Carina, Carniçal, Celestine, Chico, Dara, Gaius, Morato e Rubens contra o wikitext da wiki; nenhuma mudança de código. §3.30: as 22 formas classificadas (temporária / entidade selecionável / estado narrativo).
- Outro Lado (feedback do dono): moedas menores (`rollLoot` 1–3 ×prof., `rollChest` 3–7, `openChest` sobra 3–6/item, `openLevelUp` 4, `coinsBoss` 12/14); Escola com corredores largos (`arena_escola.py`: corredor −4,5…4,5, fundos 50,5…57,5; `dungeons.js` rects/portas/gavetas/baús); `applyGates` segura todos os jogadores e o inimigo (não `lurking`); `bossGate` fecha a passagem do bunker em `startBoss` (Degolificada) e abre no `bossDown`. Teste de moedas em `tests/pve.test.js`.
- Escola: 3ª amostra da bateria (Chico, Arnaldo, Kemi × 3): a chefe caiu em 8 de 9; item fechado.
- Modelos: `sculpt_lib.pleat_pass` (pregas verticais que se abrem para baixo) + `cloth_pass` em `char_seita.py` e `char_estrangeiro.py`.
- Animação (docs/REFERENCIAS-ANIMACAO.md, as 3 propostas aprovadas): `COMBAT.hitstopBy.finisher` 0,14 s no último golpe com `finisher` (`Fighter.js`); `Fighter.poseHold` (pose segurada) aplicado em cada impacto do `cinematicCombo` (0,05 s / 0,085 s no final; `h.hold`, `sp.poseHold`); câmera `orbit` em volta do alvo nos `cinematicCombo` de enxame (`burst.count` ≥ 6 ou `bird`; `sp.swarmCam`).
- `balu_rubens`: Machado em Giro (cópia do prop `axe` voando e voltando), Pancada do Urso (`shoulder_bash` + `hammer_ground`), Martelo do Rubens e Queima-Roupa (troca `hammer` → `glock`, desfeito no fim); END = S + 4,8.
- Apagado `public/ordo-realitas.ico` (sem uso). Tag v4.7.1: decidido não criar.

- `combat/npcs.js`: `Marionette.kill()` (some na hora); o `Dungeon` chamava `kill()` nos Zumbis de Sangue que sobram na troca de sala e na queda do chefe e quebrava.
- `config/balance.js`: espreitador 1.17/0.89 → 1.32/0.8 (20% → 48% em 172 lutas); degolificada mantida (43%).
- `arena/arenaTextures.js`: texturas da Escola (`wall_escola`, `wall_escola_queimada`, `floor_escola`, `wood_escola`, `wood_light_escola`, `locker_escola`, `steel_escola`, `wall_bunker`, `rust_bunker`) e a função `woodGrain`.
- `pve/roomDoors.js`: `Drawer` com `spot.locker` (armário de aço com porta na dobradiça); `pve/dungeons.js` usa nos escaninhos da Escola.
- Degolificada: fita em X, boca devoradora e alunos presos (`char_degolificada.py`, `models/props.js`); `awakenMode` com `sp.grow`; Grito abre a boca (`outroLadoAbilities.js`, `pve/degolificada.js`).
- Espreitador: pupilas em 8 (`char_espreitador.py`, prop `morePupils`).
- Correção dos travamentos: `disposeClonedRig` (`models/glbRig.js`) e erros isolados por quadro (`World.js`, `main.js`, `Dungeon.updateInteract`).
- `pve/degolificada.js`: a Devoradora chega 120 s depois que o escudo cai (antes: 120 s do início da luta).
- `pve/dungeons.js`: `bossTune` por dungeon (Escola: vida ×0,75, dano ×0,6 na Degolificada; aplicado em `Dungeon.startBoss`/`beginBossFight`); `PVE_CHAR_TUNE` pela metade (saíram celestine, chico e deus_morte).
- `ai/CpuController.js`: com o adversário escondido (`lurking`), qualquer monstro da sala vira alvo (antes ignorava os com mais de 120 de vida).
- Estrangeiro: habilidade **Ninho de Interflorados** (Trás + □; tipo `interfloradoNest`, `InterfloradoNest` em `combat/npcs.js`); modelo novo `char_interflorado.py` → `public/models/interflorado.glb`; texturas `tee_/plaid_/jeans_/arms_interflorado` em `models/textures.js`.
- `tools/gen-moves.mjs`: nomes dos comandos `ranged+back`/`ranged+forward` no HABILIDADES.md.
- `dev/pveBattery.js`: parâmetro de dungeon; provas contam como achadas no chefe-enigma.
- `pve/dungeons.js` + `Dungeon.updateMist`: neblina crescente na Escola (`mist`: fog 0.045 → 0.085, 0.09 no chefe, fumaça rasteira); `PVE_CHAR_TUNE` dano ×1,1 para chico, arnaldo e kemi (2ª amostra da Escola).
- Balanceamento: Estrangeiro com o Ninho 58% em 170 lutas (mantido 1.06/0.92).
- `combat/specials/cinematicCombo.js`: opção `h.bird` (o Orpheu voa no especial da Beatrice, movido pelo update do especial porque os tickers do World param na cena); `characters/beatrice.js` usa `bird`.
- Especial de dupla Balu + Rubens: `config/teamLinks.js` `balu_rubens` + coreografia em `combat/teamSpecials.js` (falas na legenda `ui.subtitle`); teste novo em `tests/team-links.test.js`.
- Modelos: `char_diabo.py` (Portador do Trono maior, pernas, braços de baixo e massa esculpidos com `sculpt_lib`, `legs=False` no corpo base) e `char_magistrada.py` (pregas na capa, `cloth_pass`/`hair_pass`); `public/models/diabo.glb` e `magistrada.glb` refeitos.
- Tela inicial: fundo estático `#backdrop` no `index.html` + CSS em `styles.css` (sai `ui/titleStage.js` e o render 3D dos menus; `body.static-bg` esconde o canvas); `body.booting` troca o "pressione start" por `menu.loading` (13 idiomas) até o preload terminar. O elenco aparece como imagem `public/title/elenco.webp` (`.bd-cast`), gerada por `src/dev/titleCast.js`. Refeita como key art em duas fileiras (heróis iluminados na frente, vilões em silhueta atrás; recorte automático do alfa). Recomposição: logo no topo, `.press`/`.boot` absolutos no rodapé, `#backdrop::after` (faixa escura), `body:has(#home.menu-on) .bd-cast` recua; bloco `max-height: 520px` no fim do CSS. `sobre.html`: capa `public/sobre/titulo.webp`/`titulo-480.webp` nova, alt, Balu + Rubens, neblina da Escola.
- `docs/REFERENCIAS-ANIMACAO.md`: pesquisa de referências de animação e timing (TODO 2.1).
- Testes: `npm test` 82/82; `npm run check` e `vite build` ok.

## v4.33.0 — Kits do cânone e frestas

- Versão: `VERSION` 4.32.0 → **4.33.0** (`package.json`, `package-lock.json` e `src/config/version.js`). Data: 2026-11-06.
- Novo `src/combat/outroLadoAbilities.js` (importado em `Fighter.js`): tipos `hairLash`, `hairGrab`, `hairCrawl`, `hairRain`, `hairGuard`, `hairScream`, `hairToss`, `openFresta`, `frestaTravel`, `fortifyDevorado`; specials `hairStrangle` e `frestaAmbush`. Reusa `Closet` de `pve/espreitador.js`.
- Fichas `characters/degolificada.js` e `characters/espreitador.js` reescritas (sem import do Joui; Degolificada só importa o Amigo para o modelo/base). PROPOSTA: botões, números e cenas.
- `arena/configs.js`: `brighten()` e luz de preenchimento em `fightRoom`; névoa 0.012. `arena/index.js`: thumbCamera de `mansao_luta`/`escola_luta`.
- `styles.css`: `#stage` em grid de duas colunas para ≥ 900×521.
- Balanceamento: coeficientes 1.36/0.79 e 1.17/0.89 mantidos; medir de novo com o kit novo.
- Testes: `npm test` 80/80; `npm run check` e `vite build` ok.

## v4.32.0 — Degolificada e Espreitador jogáveis

- Versão: `VERSION` 4.31.2 → **4.32.0** (`package.json`, `package-lock.json` e `src/config/version.js`). Data: 2026-11-06.
- Fichas novas `src/characters/degolificada.js` e `src/characters/espreitador.js`; `characters/bosses/*.js` derivam delas (sem special/awakening/ranged/abilities/passives). ROSTER, `GRAB_SCENES`, falas (`dialogues.js`, `introVoices.js`, `palcoLines.js`), `check-roster.mjs`, modelos sem `lazy`.
- Extensões: `inkTentacles` (alwaysThrow, tentColor, element, caughtLabel), `bellToll` (scream), `fearGaze` (lookArc, drain, damage), `shadowClones` (copyOpponent), `lodoTentacles` (caughtLabel).
- `config/balance.js`: degolificada 1.36/0.79, espreitador 1.17/0.89 (rodada focada de 86 lutas: 33% e 34% com 1.3/0.82 e 1.1/0.93; sem ajuste a Degolificada tinha 8%). Falta medir de novo.
- Arenas `MANSAO_LUTA`/`ESCOLA_LUTA` (`arena/configs.js`, ids `mansao_luta`/`escola_luta`); o cache de `.glb` em `glbArena.js` passou a ser por arquivo.
- `pve/upgrades.js`: upgrades `chest: true`, `MAX_KINDS` = 6, `kindsOf`, `rewardChoices`; `combat/damage.js`: `pveMods.crit` e o gancho `pveMods.onTaken`; `pve/Dungeon.js`: pulso, espinhos, segundo fôlego (`lethalHook`, uma vez por tentativa e jogador), `openReward`/`pendingRewards`.
- `pve/pveHud.js`: `.pv-enemy.low` na tela dividida; `setShield(n, total, boss)` + `shieldBar()`.
- Carniçal: `tools/blender/char_carnical.py` → `public/models/carnical.glb`; `public/sobre/elenco/carnical.webp` refeito; retratos novos degolificada/espreitador.
- Moedas: conferido que o coop local divide a carteira do save e o online separa por jogador (`net.coins[slot]`).
- Testes: `npm test` 80/80.

## v4.31.2 — Outro Lado sem travamentos

- Versão: `VERSION` 4.31.1 → **4.31.2** (`package.json`, `package-lock.json` e `src/config/version.js`). Data: 2026-11-06.
- `src/pve/breakables.js`: `hitTest(p, r)` no Breakable (projéteis em `combat/projectiles.js` e `combat/cristinoAbilities.js` chamam em todo NPC do mundo).
- `src/core/programPin.js` + `main.js` render(): cada programa WebGL ganha um uso extra (`usedTimes`) e não é destruído quando o último material do efeito é descartado (teto de 600).
- `main.js` frame(): try/catch em tick/render com `console.error` uma vez por mensagem; o `requestAnimationFrame` é sempre pedido.
- `src/pve/unlocks.js` `pveBanned(def)` (equipe 'Outro Lado'): `lockedMap`, `allowedEverywhere` (`flow.js`) e a loja (`unlockScreen.js`). Estrangeiro, Amigo e Carniçal saíram do último degrau de preço.
- Medição: sala com 4 monstros, 900 quadros — antes 24–66 quadros > 40 ms (pico 420 ms, todos com shader novo); depois 3 (pico 98 ms), 0 shaders novos. Bateria dos 39 personagens permitidos (CPU Difícil, 2 salas + chefe): nenhum erro; resultados no TODO.
- Testes: `npm test` 77/77 (`tests/program-pin.test.js`, `tests/pve.test.js`).

## v4.31.1 — Outro Lado: retratos dos chefes e tela de carregamento

- Versão: `VERSION` 4.31.0 → **4.31.1** (`package.json`, `package-lock.json` e `src/config/version.js`). Data: 2026-11-06.
- Tela de carregamento PVE (`src/ui/Screens.js`, `src/pve/flow.js`): P1 e P2 no coop local contra o chefe da dungeon; retrato do adversário preenchido depois que o modelo carrega, com fallback para o jogador e falha de retrato isolada do início da dungeon.
- Página Sobre (`sobre.html`, `src/sobre.js`, `src/sobre.css`): seção para o Espreitador e a Degolificada, com retratos gerados ao aproximar a seção da tela.
- Recursos gráficos (`src/models/glbRig.js`, `src/pve/Dungeon.js`, `src/ui/portraits.js`): descarte de recursos próprios de rigs substituídos, restauração do estado do renderer e limpeza mesmo se a geração de um retrato falhar.
- Testes: `npm test` 71/71; `npm run build` OK; `git diff --check` OK.

## v4.31.0 — Outro Lado: a Escola Nostradamus e a Degolificada

- Versão: `VERSION` 4.30.0 → **4.31.0** (`package.json`, `package-lock.json` e `src/config/version.js`). Data: 2026-11-06.
- Dungeon `degolificada` (`src/pve/dungeons.js`, arena `escola` em `src/arena/configs.js`, `public/arenas/escola.glb` de `tools/blender/arena_escola.py`); chefe `src/characters/bosses/degolificada.js` (modelo `public/models/degolificada.glb`, `tools/blender/char_degolificada.py`).
- IA da chefe (`src/pve/degolificada.js`): sem CPU de luta, `noFlinch` (novo em `damage.js`), escudo = `cpuEdge.taken` 0 + `lethalHook` até as 3 provas; caixas/barris em `src/pve/breakables.js` (`lift`/`moveTo` para o arremesso).
- Baús (`src/pve/pickups.js` Chest): animação com uma PointLight criada apagada no início da dungeon (não recompila materiais); `chestCount` em `src/pve/upgrades.js` (1: 69%, 2: 24%, 3: 7% — PROPOSTA).
- Loot por fonte (`LOOT_ODDS` em `src/pve/unlocks.js`); árvore com moedas (`treeCoinCost` = 45 + 30×grau, PROPOSTA).
- HUD (`src/styles.css`, `src/pve/pveHud.js` setShield/moveName/loot, `src/pve/roomDoors.js` promptSprite).
- Backup/cópia automática do save do Outro Lado (`src/pve/save.js`, `src/pve/flow.js`).
- Site: `sobre.html` — o Outro Lado sai de "em desenvolvimento" para "já jogável", com as duas masmorras e o estado atual.
- Testes: `npm test` 70/70; `npm run check` OK (emendas da passagem do bunker alargadas para 1,5 m).

## v4.30.0 — Outro Lado: coop online e volta à vida com moedas

- Versão: `VERSION` 4.29.0 → **4.30.0** (`package.json`, `package-lock.json` e `src/config/version.js`). Data: 2026-11-06.
- Expedição online sincronizada: P1 e P2 jogam em computadores diferentes, cada um com seus dados de personagem/progresso permanente; a tentativa online não altera o save local da tentativa.
- Voltar à vida (sozinho ou coop): quem apertar pagar e tiver moedas cobre o custo; todos retornam com 50% da vida e 2,5 s de invulnerabilidade. Preço (PROPOSTA): 40 moedas na profundidade 1 (+50% por profundidade), e cada resgate na mesma dungeon soma o preço base outra vez (40, 80, 120…). Online as moedas de cada um são contadas igual nos dois computadores e só o save de quem pagou desconta. Sem pagador elegível ou ao desistir, segue o encerramento normal.
- Correção da documentação (depois da tag): o texto original dizia que o preço "dobra" e que valia só no coop.
- Testes: `npm test` 68/68; `npm run check` OK.
- Build: o Vite passou; `npm run dist:pc` parou ao extrair links simbólicos do `winCodeSign` sem privilégio no Windows. O instalador foi gerado com `npx electron-builder --win --publish never --config.win.signAndEditExecutable=false`; a tag também aciona a build normal do PC e do Android no GitHub Actions.

## v4.29.0 — Outro Lado: rodada 5 — coop local em tela dividida, Local x Online e a câmera nas paredes

- Versão: `VERSION` 4.28.0 → **4.29.0** (`package.json` e `package-lock.json`). Data: 2026-11-06.
- Origem: pedidos do dono (tecla da sanidade, câmera nas paredes e cantos, coop local em tela dividida — corrigido para cima/baixo —, menu Local x Online com salas e Solo x Multiplayer).
- Código comum, sem efeito fora do modo: `PLAYER_DEVICES[2]` (lugar só de CPU, fica parado sem CPU), `InputManager.coopLook`, `Fighter.camBasis`/`camFade`, `CameraRig.noOcclusion` e o novo `keepInside`, `LanScreen` com `mode` e `Lobby.store` com `mode`.
- Online: só a sala (etapa 1); a expedição sincronizada é a próxima etapa.
- Testes: `npm test` 68/68, `npm run check` ok, `vite build` ok; conferido no navegador numa aba separada.

## v4.28.0 — Outro Lado: rodada 4 — mira travada, teclas simples, gavetas, cadeados e a escada

- Versão: `VERSION` 4.27.0 → **4.28.0** (`package.json` e `package-lock.json`). Data: 2026-11-06.
- Origem: pedidos do dono sobre a v4.27.0 (trava de câmera, clones misturados, salas sem nome, teclas simples, setas flutuantes, câmera atravessando parede, luz que atordoa, interagir, gavetas, cadeados, escada).
- Código comum, sem efeito fora do modo: `World.groundAt`/`Fighter.groundY`, a altura da câmera por `groundY`, `stunNpc`, `photoFlash` em área (vale também no modo de luta), ações novas no `InputManager`.
- Mapa: `arena_mansao.py` e `mansao.glb` reconstruídos; texturas novas em `arenaTextures.js`; luzes em `configs.js`.
- Testes: `npm test` 68/68, `npm run check` ok, `vite build` ok; conferido no navegador numa aba separada.

## v4.27.0 — Outro Lado: rodada 3 — caminhos com escolha, portas, câmera livre e o time como assistência

- Versão: `VERSION` 4.26.0 → **4.27.0** (`package.json` e `package-lock.json`). Data: 2026-11-05.
- Origem: feedback do dono sobre a v4.26.0 (câmera, mira, equipe, frestas, seta, clones, cânone, dificuldade) e os pedidos seguintes (salas variáveis, caminhos com escolha, escada, portas e setas coloridas).
- Arquivo novo: `src/pve/roomDoors.js`.
- Formato novo de dungeon: `modules`, `route`, `start`, `bossModule` e `exit` substituem a lista `rooms` em linha. A área andável é trocada por sala (`arena.bounds.rects`).
- Código comum, sem efeito fora do modo:
  - `CameraRig.keepInside` e o tremor suave;
  - `InputManager.freeLook`;
  - `Fighter.aimYaw`, `aimTarget` e `noSwitch`;
  - o HUD esconde a troca com `noSwitch`.
- Save do Outro Lado: `team` na tentativa, `heat` e `played` no ciclo de dificuldade.
- Modelo e mapa: `char_espreitador.py` e `arena_mansao.py` refeitos. Conferidos em renders headless (o Blender MCP estava desconectado) e no jogo.
- Testes: `npm test` 68/68 (teste novo de rotas), `npm run check` ok, `vite build` ok.

## v4.26.0 — Outro Lado: rodada 2 — câmera, moedas e o Espreitador refeito

- Versão: `VERSION` 4.25.0 → **4.26.0** (`package.json` e `package-lock.json`). Data: 2026-11-05.
- Origem: feedback do dono sobre a v4.25.0 (câmera, Espreitador humanoide, clones, speedrun, olhos de aviso, HUD no estilo VS, desbloqueio por moedas, cutscene, Doors).
- Arquivos novos em `src/pve/`: `ambience.js`, `espreitadorIntro.js`, `treeScreen.js`, `unlockScreen.js` e `unlocks.js`.
- Código comum, sem efeito fora do modo:
  - `CameraRig.chase`;
  - `arena.dim` no `glbArena`;
  - `SelectScreen` com a opção `locked`;
  - sons novos no `AudioManager`;
  - `npcs.js` aceita golpes só com `actives`.
- Save do Outro Lado: `coins`, `unlocked` e `campaign.bestTimes`, saneados no `loadPve`.
- Modelo:
  - esqueleto próprio agachado, com os mesmos ossos e nomes do lutador;
  - o `glbRig` aplica as poses no espaço do personagem, então as animações compartilhadas funcionam;
  - pesos por distância aos ossos;
  - conferido nas 4 vistas no Blender MCP e no jogo.
- Balanceamento pela CPU: a sala passou de ~22 s para ~58 s.
- Testes: `npm test` 68/68, `npm run check` ok, `vite build` ok.

## v4.25.0 — Outro Lado: o Território do Espreitador

- Versão: `VERSION` 4.24.1 → **4.25.0** (`package.json` e `package-lock.json`). Data: 2026-11-05. Pedido do dono: "leia tudo sobre o modo Outro Lado e comece a produção. Quero que tenha pelo menos uma fase jogável pra lançar".
- Plano escrito antes de produzir: TODO §3.4 (cânone, arquitetura, mapa, progressão, save, transição, HUD, fora do escopo e a ordem). Os 9 passos foram feitos.
- Módulos novos em `src/pve/`: `Dungeon.js` (no lugar da `Match`, sobre o `World` com 2 lutadores, o jogador e o "inimigo da vez", trocado por `applyDef`; quem espera fica `lurking`), `espreitador.js` (cérebro do chefe, `Closet`, `PeekingCrack`), `devorado.js`, `pickups.js`, `pveHud.js`, `upgrades.js`, `save.js`, `dungeons.js` e `flow.js` (telas). Chefe em `src/characters/bosses/espreitador.js`, fora do elenco.
- Ganchos no código comum, sem efeito fora do modo: `World.cameraFocus`, `arena.focus` + `lightPool` no `glbArena` (7 luzes reaproveitadas pelas mais perto do jogador), `opp.lurking` em `lostTrack`/`separate`, `pveMods` em `damage.js` e `Fighter` (dano, dano recebido, custo, regeneração, roubo de vida), `ensureModels`/modelos `lazy`, sons sintetizados `drip`, `closetSlam`, `creak`, `pickup` e `levelUp`.
- `Screens.js`: sai o `soon` do Outro Lado; `MODES.pve` (só o P1 escolhe). `main.js`: estados `pve*` delegados ao `flow.js`, opção de pausa "sair da dungeon". `menu.pve.desc` nas 13 línguas sem o "em breve".
- Arquivos: `public/arenas/mansao.glb` (824 KB) e `public/models/espreitador.glb` (1,5 MB), carregados só ao entrar no modo.
- Playtest (rodada 1, `docs/outro-lado-playtest.md`): achados e corrigidos a saída trancada depois do chefe, os armários abertos depois da morte dele, a 1ª sala pesada (Devorado 700 → 560, −20% de dano), o chefe pesado (2600 → 2100, armário trancado 15 → 20 s), o 1º nível tardio (XP 25/12 → 35/15), a luta escapando de sala, a falta do modelo, o fim desmontando o mundo no meio do quadro e a câmera de exploração.
- O Blender MCP estava desconectado: o modelo foi conferido nas 4 vistas dentro do jogo. Fica a passada de polimento no Blender MCP.
- Testes: `tests/pve.test.js` (6). `npm test` 68/68, `npm run check` ok, `vite build` ok.

## v4.24.1 — Ajustes: Existida e o mangual da Carina

- Versão: `VERSION` 4.24.0 → **4.24.1** (`package.json` e `package-lock.json`, que tinha ficado em 4.23.0). Data: 2026-11-05. Revisão do commit `8866b77` (v4.24.0, feito fora desta sessão) contra o pedido do dono.
- Saiu `combat/specials/lembraDeMim.js` e o `special` da `beatrice_existida`: não é canônico e contraria a decisão de 2026-11-03 (Existida sem especial). O HUD da v4.24.0 já esconde o espaço vazio.
- `models/weapons.js ropeChain`: opção `whip` (0,35); `tick(dt, fighter)`; com `fighter.state === 'attack'`, cada partícula é puxada para o eixo do cabo (`dirs[0]` girado por `rest[0]` e pelo quaternion do pai). `Fighter` passa `this` aos tickers. Medido: a bola fica 0,15–0,4 m à frente da mão no `slash_h` (antes ficava atrás).
- `characters/carina.js`: `kick_round` → `slash_d`, Rasteira → Bola no chão (`hammer_ground`), Chute lateral → Bola em movimento (`slash_h`), Chute aéreo → Bola aérea (`air_slash`), riposte do Fintar `spin_kick` → `slash_finisher`. `forms/carina_leone.js`: `grip: undefined` (o `updateGrip` guardava o nunchaku nas costas no ataque; conferido no jogo, agora fica na `handR`).
- `tools/check-roster.mjs`: lia `car.grip.prop` e quebrava desde a v4.24.0; agora checa a falta da pegada e que o combo do mangual não tem chute.
- `.claude/prompt-copilot.md` voltou a sair do controle de versão (entrou de novo no `8866b77`); o arquivo local fica.
- Tag `v4.24.0` criada no `8866b77`, que tinha ficado sem.
- Testado no navegador: Existida com a barra EXISTÊNCIA, Sanidade travada em amarelo, HUD sem espaço vazio, o Brilho custando 22 de vida, ACESA ×1,8; mangual e nunchaku na mão no ataque. `npm test` 62/62, `npm run check` ok.

## v4.24.0 — Beatrice Existida (Existência e Lembra de Mim) e Mangual da Carina

- Versão: `VERSION` 4.23.0 → **4.24.0** (`package.json`/lock junto). Data: 2026-11-03. Pedido do dono: correções e canonicidade de Beatrice Existida (sem sanidade, barra amarela de existência, especial e velocidade) e bug da animação de mangual da Carina.
- `characters/carina.js`: remoção da propriedade `grip: { prop: 'flail', reach: 0.42 }`. O manuseio de empunhadura bimanual em `Fighter.updateGrip` forçava o item para as costas (`sockets.back`) e bloqueava os braços com poses de soco/chute durante ataques. Sem o `grip`, o mangual permanece firmemente acoplado ao socket da mão direita (`sockets.handR`) e executa as animações de balanço da maça normalmente.
- `characters/forms/beatrice_existida.js`:
  - `stats.moveSpeed`: reduzido de 5.2 para 4.4 m/s (passo decrépito e hesitante de criatura existida).
  - `hpBar`: `{ style: 'existida', label: 'EXISTÊNCIA' }`.
  - Passivas: adicionada `{ type: 'noSanity' }` e `{ type: 'bloodPrice', resource: 'EXISTÊNCIA', color: 0xf2c230, hpPerPoint: 1, minHealth: 0.03 }`. Atualizado `litWhenHit` para `{ type: 'litWhenHit', time: 3.5, mult: 1.25, speedMult: 1.8 }`.
  - `special`: implementado "Lembra de Mim" (`id: 'lembraDeMim'`), com dano de 360, custo 0 de sanidade (gasta existência via `bloodPrice` se aplicável), paralisação por terror e tempestade de sigilos e textos dourados.
- `combat/specials/lembraDeMim.js`: novo arquivo de especial canônico para a Existida ("Lembra de Mim"), registrando a sequência dramática de olhos/boca acesos em dourado e expulsão de letras e sigilos de Conhecimento que congelam a mente do oponente.
- `combat/specials/index.js`: registro do especial `lembraDeMim`.
- `combat/Fighter.js`:
  - `takeDamage`: aprimorado o manipulador da passiva `litWhenHit` para registrar `speedMult` no buff `ACESA` e atualizar o multiplicador em golpes subsequentes.
  - `spendEnergy`: suporte para consumir nome de recurso personalizado (`resource: 'EXISTÊNCIA'`) nas notificações de custo em vida/existência (`−X DE EXISTÊNCIA`) e cores de partículas correspondentes.
- `ui/HUD.js`:
  - Suporte à exibição da classe e rótulo `.hb-existida` na barra de vida (`f.def.hpBar?.label`).
  - Atualização do indicador de sanidade bloqueada (`.energy.locked`) para renderizar a classe `.knowledge` quando o personagem é de Conhecimento, com texto "SEM SANIDADE" dourado.
  - Correção na montagem da lista de habilidades e slots: eliminação da geração de botão vazio `'—'` quando `special` ou `ranged` não estavam definidos.
- `styles.css`: estilos visuais para `.hb-existida` com paleta de Conhecimento (`#f2c230`, `#fff0a0`, `#b08010`), scanlines de sigilos e visualização refinada de "SEM SANIDADE".

## v4.23.0 — Carina: Mercenária e Atletismo

- Versão: `VERSION` 4.22.0 → **4.23.0** (`package.json`/lock junto). Data: 2026-11-03. Pedido do dono: o pacote de cânone da Carina, depois do Rubens e da Beatrice.
- `Fighter.useAbility`: o código do Surto Temporal passou a aceitar também a passiva `mercenaria` (o mesmo `surgeUsed` por round; rótulo MERCENÁRIA).
- `Fighter.updateDowned`: a passiva `athleticRise` multiplica `COMBAT.down.lie` e `getup` por `mult` (0,5).
- `characters/carina.js`: `resistant` com `kinds: ['ranged']` (0,88), `mercenaria` (2,5 s) e `athleticRise` (0,5). A forma Leone herda pelo `...base.passives`.
- `tools/gen-moves.mjs`: descreve as passivas novas, e a Resistente agora lê `kinds`. Isso corrigiu o texto de outros dois personagens no HABILIDADES.md, que diziam "físico" numa resistência que vale também contra tiros. `check-roster` ganhou a checagem.
- Testado no navegador contra o Kaiser: Pergaminho da Pertinácia abriu a MERCENÁRIA e a Furtividade saiu sem recarga; derrubada, levantou em 46 quadros (o Kaiser em 91); um tiro de 100 tirou 88, um golpe físico de 100 tirou 100. `npm test` 62/62, `npm run check` ok.

## v4.22.0 — Beatrice: Merintofobia e a Existida acesa

- Versão: `VERSION` 4.21.0 → **4.22.0** (`package.json`/lock junto). Data: 2026-11-03. Pedido do dono: seguir com o pacote de cânone da Beatrice depois do Rubens.
- `Fighter.stun(time, anim, { bind })`: devolve o tempo efetivo; com `bind` e a passiva `merintofobia`, multiplica por `mult` e avisa MERINTOFOBIA. Marcados como amarra: as Magras/cordas (`ropes`, o tempo devolvido alimenta as voltas e a corda), as raízes e as Veias de Sangue.
- `Fighter.takeDamage`: a passiva `litWhenHit` acende ou renova o buff ACESA (`mult` em melee e ability) e mostra `props.litGlow`; o `onEnd` apaga. `models/props.js` (`addBeatriceExistidaProps`): dois olhos e a boca em `glowMat` amarelo na `sockets.head`, posições conferidas de perto no jogo.
- `tools/blender/char_beatrice.py`: duas foicinhas (cabo de madeira e lâmina curva) saindo da bolsa; `beatrice.glb` reexportado.
- Ficaram no TODO para decidir com o dono: o canivete embaixo da asa do Orpheu e a moeda do Vício em Adrenalina atacando o aliado.
- Testado no navegador: amarra 1 s → 1,4 s na Beatrice e na Existida; atordoamento comum continua 1 s; um golpe na Existida acende o brilho (dano ×1,2) e ele apaga depois de 3 s. `npm test` 62/62, `npm run check` ok.

## v4.21.0 — Rubens: Surto Temporal e Relógio de Arnaldo

- Versão: `VERSION` 4.20.0 → **4.21.0** (`package.json`/lock junto). Data: 2026-11-03. Pedido do dono: ver o que falta do cânone nos personagens novos, começando pelo Rubens. A comparação com a wiki da Beatrice e da Carina ficou no TODO.
- Passivas novas (`combat/passives.js`, registradas vazias como a `extraTurn`):
  - `surtoTemporal` em `Fighter.useAbility`: reaproveita o buff `extraTurn` do Raziel com o nome SURTO TEMPORAL; `surgeUsed` zera no `reset()` do round.
  - `arnaldoWatch` em `Projectiles.rerollMiss`: chamado quando o projétil com `rerollAbility` acaba o alcance ou bate na parede; zera a recarga e devolve `abilityCost − cost`. `watchUsed` zera no round.
  - `phantomReaction` em `Fighter.trySubstitution`: sem carga de esquiva e com o ritual pronto, paga `abilityCost + extraCost` de sanidade no lugar das cargas, põe o ritual em recarga, usa o rótulo SALTO FANTASMA!, a estática nas 4 cores do cânone e o dobro do passo lateral e 5× o recuo da Substituição.
- `characters/rubens.js`: as três passivas; `miraElite.projectile.rerollAbility = 'miraElite'`. `tools/gen-moves.mjs` descreve as passivas; `check-roster` ganhou a checagem.
- Testado no navegador contra o Kaiser: Coração Pulsante abriu o SURTO TEMPORAL e o Tratar Ferimentos saiu sem recarga; a 3ª habilidade recarregou normal. A Mira de Elite que errou voltou com recarga 0, e a segunda que errou recarregou normal. Sem cargas, apanhando, a Substituição virou o Salto Fantasma (60 → 36 de sanidade, ritual em 7 s, 3,1 m); sem sanidade, não sai. `npm test` 62/62, `npm run check` ok.

## v4.20.0 — As armas da Carina

- Versão: `VERSION` 4.19.1 → **4.20.0** (`package.json`/lock junto). Data: 2026-11-03. Pedido do dono: o item do TODO "Carina — armas: melhorar o USO e os MODELOS".
- Modelos no Blender (`tools/blender/npc_carina_{flail,glock,knife,nunchaku}.py`, peças em comum em `npc_carina_lib.py`: cabeça de leão, corrente em juntas, texto em relevo) → `public/npcs/carina_*.glb`, registrados em `NPC_MODELS` (`models/npcRig.js`). Cada elo da corrente é uma junta `J_c0..J_c11` / `J_n0..J_n3`; a bola é `J_ball`, o 2º bastão `J_stickB`, a boca do silenciador `J_muzzle`.
- O Blender MCP não conectou nesta sessão (localhost:9876 sem resposta): as 4 vistas foram conferidas em renders sem interface (`preview_npc.py`). Falta a conferência pelo MCP.
- `models/weapons.js`: `ropeChain(joints, tail, opts)` (verlet com gravidade, amortecimento e chão; re-semeia se a âncora saltar mais de 2 m) devolve `tick(dt)`; `mangual()`, `nunchaku({gold})`, `glockLeone()` e o novo `leoneKnife()` usam o GLB e caem no modelo em código se faltar.
- `models/props.js`: `holsterGlock` (2ª Glock presa na coxa direita, `rig.attach('lR')`), `throwKnife` na mão esquerda, `addTicker` registra o `tick` da arma em `rig.tickers`; `combat/Fighter.js` chama os tickers depois do `anim.update`.
- `characters/carina.js`: ranged `hideProp: 'flail+holsterGlock'`; Faca no Olho com `throw_l`, `hand: 'L'`, `showProp: 'throwKnife'`, `hideProp: 'beltKnifeH+beltKnifeB'`, projétil `leoneKnife`; guarda `idle_flail` (novo clipe em `anim/clips.js`). `forms/carina_leone.js`: ranged esconde `nunchaku+holsterGlock`. `combat/abilities.js`: `throwProjectile` sai da mão do `a.hand`.
- `tools/blender/char_carina.py`: a faca do cinto virou `prop_beltKnifeH`/`prop_beltKnifeB` (some no arremesso); `carina.glb` reexportado. `check-roster` aceita `hideProp` com vários props.
- Testado no navegador: a bola atrasa e varre o arco no combo; □ troca a Glock do coldre para a mão e volta; a faca do cinto some, aparece na mão e volta; na forma Leone o 2º bastão balança. `npm test` 62/62, `npm run check` ok.

## v4.19.1 — Força D completa

- Versão: `VERSION` 4.19.0 → **4.19.1** (`package.json`/lock junto). Data: 2026-11-03. Pedido do dono: colocar Dante e Erin na ligação da Força D (pergunta deixada no TODO na v4.19.0).
- `config/teamLinks.js`: `FORCA_D` = arthur, kaiser, joui, dante, erin, beatrice; `abutres.priority = 1` (Dante + Arthur + Joui é subconjunto dos dois grupos e o teste existente espera os Abutres).
- `combat/teamSpecials.js` (CHOREO.forca_d): Dante em S+2,2 (wave_punch, twoShot, impacto em S+2,6), Arthur passa para S+3,0–3,6, Erin em S+3,95 (throw_r, explosão em S+4,35), Beatrice para S+4,75/5,2, fim em S+6,4. Correção: `head(opp)` chamava `opp.chest()` (não existe no Fighter) e lançava TypeError na entrada da Beatrice — trocado por `opp.chestPos()`.
- `tests/team-links.test.js`: Erin + Kaiser + Dante e Erin + Beatrice + Joui valem Força D.
- Testado no navegador (Erin, Dante, Kaiser contra o Balu): os seis golpes entram em ordem (3,3 / 4,4 / 5,25 / 6,3 / 7,1 / 8,05 s) e o final em 9,7 s, 395 de dano no total, sem erro. `npm test` 62/62, `npm run check` ok.

## v4.19.0 — Beatrice Portinari

- Versão: `VERSION` 4.18.0 → **4.19.0** (`package.json`/lock junto). Data: 2026-11-03. Pedido do dono: a próxima personagem que completa uma equipe (Força D); o Orpheu lutando com ela e a Existida refeita pelo cânone dos Existidos foram pedidos durante o trabalho.
- O código do kit, do modelo e das falas já tinha subido no commit do dono `b860ed5` ("Adiciona Beatrice Portinari ao elenco"). Esta versão traz a Existida refeita, o retrato, a correção de uma fala de introdução e a documentação. `.claude/prompt-copilot.md` (subiu junto no `b860ed5`) saiu do controle de versão; o arquivo local fica.
- Novos (desde a v4.18.0): `characters/beatrice.js`, `characters/forms/beatrice_existida.js`, `models/orpheu.js` (`buildOrpheu`, o urutau em voo), `tools/blender/char_beatrice.py` → `public/models/beatrice.glb` + `fonte/beatrice.blend`, retrato `public/sobre/elenco/beatrice.webp`.
- `models/weapons.js`: `balestra()`. `models/props.js`: `ORPHEU_PROPS`, `beatriceWeapons`, `addBeatriceProps`, `addBeatriceExistidaProps` (esconde o Orpheu e o canivete; troca o rosto e a pele pelas texturas da Existida). `models/textures.js`: `face_beatrice`, `face_beatrice_existida`, `skin_beatrice_existida`. `combat/projectiles.js`: visual `bolt`.
- `combat/abilities.js`: tipo novo `orpheuFlight`; `selfBuff.coin` (cara ou coroa); `deathTouch` ganhou `anim`, `label`, `element` e `execute` (mata quem está com essa fração da vida ou menos); `fearGaze.selfBuff` (o estado vem com o brilho). `specials/maskTransform.js`: cena `existida`. `ai/CpuController.js`: a CPU não chama o Orpheu enquanto ele está fora.
- `teamLinks.js` (FORCA_D + Beatrice, props da cena), `teamSpecials.js` (a Beatrice na coreografia da Força D), `grabScenes.js`, `dialogues.js` (vitórias contra os 38 e de volta), `introVoices.js` (sem palavras de resultado na intro), `characters/index.js` (depois do Rubens), `tools/check-roster.mjs`; HABILIDADES.md regenerado.
- Testado no navegador: Voo do Orpheu 3 acertos (o ombro esvazia e volta), moeda (COROA ×1,35 / recebe ×1,2), Virote Silencioso 56, Clarão cega 1,5 s, especial 254 com os props restaurados; Existida sem canivete nem Orpheu, Pancada mais lenta (37 contra 19 quadros), Não Vai Embora segurou o golpe e devolveu 49, Olha pra Mim zerou a sanidade e matou o alvo com 25% de vida, Brilho paralisou e aplicou o Fortalecimento. `npm test` 62/62, `npm run check` ok. Balanceamento da Beatrice fica para a próxima rodada.

## v4.18.0 — Rubens Naluti

- Versão: `VERSION` 4.17.1 → **4.18.0** (`package.json`/lock junto). Data: 2026-11-02. Pedido do dono: o último Abutre que faltava; o especial ligado ao Johnny foi pedido durante o trabalho.
- Novos: `characters/rubens.js`, `tools/blender/char_rubens.py` → `public/models/rubens.glb` (57,6k tris; cabelo de cachos com o coque, jaqueta curta, flanela e bainha conferidos no Blender ao vivo pelo MCP em 4 vistas; mangas engrossadas para a camisa não vazar) + `fonte/rubens.blend`, retrato `public/sobre/elenco/rubens.webp`.
- `models/weapons.js`: `martelo()` (cabeça em −Y, face para −Z, espigão +Z) e `glockSilenciada()`. `models/props.js`: `addRubensProps` (martelo com GRIP_HEAVY, Glock escondida com `rig.muzzle`, faca do Johnny escondida na mão direita). `models/textures.js`: `face_rubens`, `plaid_rubens`.
- `combat/abilities.js`: `blink.residue: 'glitch'` (estática rosa/azul/ciano/verde) e o tipo novo `pointBlank` (só até `a.range`; senão "LONGE DEMAIS"). `ai/CpuController.js`: a CPU só usa o `pointBlank` colada no alvo. `specials/cinematicCombo.js`: opção por golpe `props` (troca peças no passo e desfaz no fim).
- `teamSpecials.js`: Rubens na coreografia dos Abutres (fim em S+5,4). `teamLinks.js` (nota), `grabScenes.js`, `dialogues.js` (vitórias contra os 37 e de volta), `introVoices.js`, `characters/index.js` (depois da Carina).
- `tools/check-roster.mjs` (nome no elenco e checagem do kit); HABILIDADES.md regenerado.
- Testado no navegador: Queima-Roupa 44 colado e recusado a 9 m, Mira de Elite 45, Salto Fantasma moveu 9,6 m, Coração Pulsante aplicado, especial 229 com martelo → Glock → faca → martelo e sangramento, despertar curou e aplicou o buff. `npm test` 62/62, `npm run check` ok. Balanceamento do Rubens fica para a próxima rodada.

## v4.17.1 — O Grimório de Arnaldo

- Versão: `VERSION` 4.17.0 → **4.17.1** (`package.json`/lock junto). Data: 2026-11-02. Pedido do dono: animação de abrir o grimório com o brilho e habilidade sem distância; as armas da Carina foram para o TODO (seção MODELOS).
- `models/props.js`: `arnaldoGrimoire()` com as metades em pivôs na lombada (`userData.setOpen`) e o brilho (`userData.setGlow`: opacidade dos sigilos + plano de clarão); o livro na mão esquerda virado com as páginas para fora (`rotation.x = -2.1`).
- `anim/clips.js`: `grimoire_open` (livro na frente do peito, a direita abre a capa) e `grimoire_raise` (ergue o livro acima da cabeça, cabeça para trás).
- `combat/abilities.js` `leoneGrimoire`: castTime 1,2; a capa abre entre 0,25 e 0,6 do preparo, o brilho sobe até o grito; emissor e runas no livro; o rosto troca para os olhos brancos no fim da leitura; sem checagem de raio (o alvo é atingido em qualquer distância, com o traço e o clarão no alvo). `forms/carina_leone.js`: sem `radius`, sem `ai.when: 'near'`, texto atualizado.
- Testado no navegador: Balu a 17,6 m levou o dano, ficou surdo e com as habilidades tomadas; capa abrindo (rotação 3,05 → −0,18), olhos brancos, livro erguido no grito. `npm test` 62/62, `npm run check` ok, build ok.

## v4.17.0 — Carina Leone

- Versão: `VERSION` 4.16.0 → **4.17.0** (`package.json`/lock junto). Data: 2026-11-02. Pedido do usuário: personagem que completa equipe existente (Abutres); a forma transformada e o grimório seguem a decisão do dono.
- Novos: `characters/carina.js`, `characters/forms/carina_leone.js` (registrada em `forms/index.js`), `tools/blender/char_carina.py` → `public/models/carina.glb` (59,5k tris; cabelo solto prototipado e conferido no Blender ao vivo pelo MCP em 4 vistas, a parte de baixo do cabelo pesada no peito; mangas e quadril afinados) + `fonte/carina.blend`, retrato `public/sobre/elenco/carina.webp`.
- `models/weapons.js`: `nunchaku({gold})`, `glockLeone()`, `mangual()`. `models/props.js`: `addCarinaProps`, `addCarinaLeoneProps`, `arnaldoGrimoire()`; `prop_streakCyan/streakGold` vêm do GLB. `models/textures.js`: `face_carina`, `face_carina_gold`, `face_carina_white`, `arms_carina`.
- `combat/abilities.js`: `dashStrike.reposition` (vai para as costas com `findSpotBehind`, alvo desprevenido salvo Precognição); `selfBuff.energy`; tipo novo `leoneGrimoire` (troca o rosto com `swapFace`, grito com guardBreak, `deafFighter`, buff `ritualsTaken` com `noAbilities`, buff próprio de dano/velocidade/defesa). `specials/maskTransform.js`: cena `leone`.
- `teamSpecials.js`: Carina na coreografia dos Abutres. `grabScenes.js`, `dialogues.js` (vitórias contra os 37 e de volta), `introVoices.js`, `teams.js`/`teamLinks.js` (FORÇA D sem Thiago/Liz, nota da Equipe E; Ordo → Ordem nas falas e na tag curta).
- `tools/check-roster.mjs` (checagens da Carina e da forma) e `tools/gen-moves.mjs` (texto de resistência elemental); HABILIDADES.md regenerado.
- Testado no navegador: Bater e Reposicionar (34, termina atrás, desprevenido 0,6), Faca no Olho (31, atordoa e sangra), Glock (2 tiros, 38), transformação (nunchaku, mecha e olhos dourados), Grimório (olhos brancos, livro, 80 no Balu com guarda, surdo + habilidade bloqueada). `npm test` 62/62, `npm run check` ok, build ok. Balanceamento da Carina fica para a próxima rodada.

## v4.16.0 — O Kit da Aghata

- Versão: `VERSION` 4.15.1 → **4.16.0** (`package.json`/lock junto). Data: 2026-11-02. Revisão do kit pedida pelo usuário (itens 1–4 da revisão; o Projétil de Sangue ficou para decidir).
- `passives.js`: `bloodNecklace.damageMod` (+`ritualMult` em habilidade/especial de Sangue); `macabreId` novo. `aghata.js`: colar 0.8/1.15/1.1 e `macabreId`.
- `Fighter`: `lostTrack` e `untrackable(by)` ignoram a furtividade para quem tem `macabreId` (chamadas em projectiles.js e no especial pegajoso passam quem procura); `updateMacabreMark` desenha o sigilo debaixo do verdadeiro quando ele está furtivo ou tem clones/ilusões, só na tela de quem controla a Aghata.
- `props.js`: grimório (`props.grimoire`, mão esquerda); `selfBuff` aceita `a.showProp` durante a conjuração; `specials/ritual.js` mostra o livro do concentrar até o fim.
- `awakenMode.stealRanged`: o buff `awakened` leva o `ranged` do adversário (forma atual), recarga zerada e aviso; fio dourado ligando os dois no clarão.
- `tools/gen-moves.mjs`: textos do colar, da Identificação Macabra e do □ roubado; HABILIDADES.md regenerado.
- Testado no navegador: colar (ritual 100 → 111 contra Morte, físico 119), grimório na Leitura, □ roubado da Kemi (Sniper Fantasma, 77) e do Dante (Decadenza, 95), Jae furtiva rastreável e marcada, clones do Anfitrião com o sigilo no verdadeiro. Os 39 adversários do □ roubado e o balanceamento ficam para depois.

## v4.15.1 — Descarnar

- Versão: `VERSION` 4.15.0 → **4.15.1** (`package.json`/lock junto). Data: 2026-11-02. Correção de cânone pedida pelo usuário: o Descarnar não tem nada de eletrificado.
- `specials/ritual.js`: helpers `fleshCut(world, joint)` (corte em carne viva + pedaços de pele + sangue, partículas `debris`) e `rawFlesh(world, opp)` (tinta de carne viva que some num ticker). No especial: sangue escorrendo da mão, tinta de carne viva no alvo a cada onda, emissores de pingos e vapor (até 1,6 s depois do fim) e a poça só visual (`splatGeo`, não é a poça do Diabo). Sem `tracer`.
- Usam os helpers: `abilities.js` (`ritualCuts`, do Juan), `assists.js` (`ritualCuts`) e `grabScenes.js` (`descarnar`, Aghata/Xande).
- Testado no navegador: especial da Aghata (carne viva 0,55, poça, tinta some depois) e o Descarnar do Juan (62 de dano, sem erro).

## v4.15.0 — Aghata Remodelada

- Versão: `VERSION` 4.14.1 → **4.15.0** (`package.json`/lock junto). Data: 2026-11-02.
- `tools/blender/char_aghata.py` reescrito com `sculpt_lib` (técnica do Cristino/Cristopher): jaqueta, gola e camisa amarrada em `shell_grid` (o xadrez mantém o UV), mangas/jeans/coturnos/cabelo/gola alta por metaballs com relevo de dobras e fios, correntes com `chain_mesh`, busto por `relief`. Materiais e texturas do jogo mantidos (`face_vampira`, `arms_vampira`, `plaid`…); peças novas: `jacket_red`, `symbol_vampira`. Fonte em `tools/blender/fonte/aghata.blend`.
- Auditoria: 61,5k triângulos e cabelo sem UV, no mesmo patamar dos outros modelos da técnica nova (Cristino 62,9k, Dante 64,5k). Conferido no Blender (frente, 3/4, costas, lado) e no jogo (Tipora).
- TODO: §23.5 Aghata e "Utilizar referência visual definida" marcados.

## v4.14.1 — A Plateia em Toda Arena

- Versão: `VERSION` 4.14.0 → **4.14.1** (`package.json`/lock junto). Data: 2026-11-02.
- `hostAbilities.js`: `spawnAudience(world, f)` — quando `arena.crowdPoint` não existe, 8 cópias de `f.def.model` (materiais clonados, transparentes) num anel de 6,2–7,8 m em volta do meio da luta (`findFreeSpotNear`), viradas para o centro, clipe `host_clap`; entram uma a uma (0,12 s) com distorção/anel neon, somem nos últimos 0,4 s (vida 4,2 s). Ticker do mundo + `drive(dt)` chamado pelo `tl.each` da habilidade enquanto `world.cinematic` congela os tickers. A câmera do plano 1 olha para o mais perto da câmera.
- `charClips.js`: clipe `host_clap` (loop 0,34 s).
- `HUD`/`styles.css`: `.dmg` sem projeção 3D; `.dmg.p1`/`.dmg.p2` fixos a 36% da altura nos cantos.
- Testado no navegador (Anfitrião × Kemi em Tipora): plateia visível durante a cena e depois; contador no canto do P1 com "3 ACERTOS".

## v4.14.0 — Contagem de Acertos

- Versão: `VERSION` 4.13.1 → **4.14.0** (`package.json`/lock junto). Data: 2026-11-02.
- `HUD`: `.dmg` ganhou `<i>` com `t('hud.hits', { n: opp.comboHits })` a partir de 2 acertos; chave `hud.hits` nos 13 idiomas; estilo em `styles.css`.
- `specials/ageGrab.js`: `startAt = world.inputTime`; no fim do preparo, `lastEvadeAt >= startAt` ou dentro de `TELEGRAPH.evadeWindow` → erra (`DESVIOU!`, a esquiva marca `threat`). Testado: esquiva aos 0–0,45 s escapa, 0,55 s pega; sem esquiva 146 de dano e ENVELHECIDO, que some no round seguinte.
- `Fighter.spendEnergy` (passiva `noSanity`): o preço em vida mostra sangue e `−N DE VIDA`.
- Testes no navegador (sem mudança de código): finalizadores dos 39 + 20 formas; △ + ○ dos 39 contra a defesa; □ dos 39 a 7 m (livre e na defesa); golpe no preparo do especial cancela nos 39; especiais e habilidades do Anfitrião/Arnaldo; as 37 transformações sem erro e com cinemática; custos/recargas de todos os kits.
- TODO: §9, §13, §16, §17, §18, §19, §22 e itens do §5–7, KEMI e §32 (balanceamento da v4.13.1) marcados.

## v4.13.1 — Balanceamento com os 39

- Versão: `VERSION` 4.13.0 → **4.13.1** (`package.json`/lock junto). Data: 2026-11-02.
- `src/config/balance.js`: 4 rodadas de `runBalance({ fights: 1, maxTime: 120 })` com os 39 (1482 lutas cada, 6 abas, ~1,5 h por rodada) + focadas no O Diabo e no Cristopher (76 lutas cada). Na faixa de 35–65%: 23 → 33 → 31 → 34 dos 39; os de fora na última rodada ficaram em 32–34% (Morato, Arnaldo, Cristino, Cristopher), dentro do ruído de ±7%. Histórico por personagem nos comentários do arquivo.
- Entradas novas: `juan_odio` 0.82/1.1, `anfitriao` 0.92/1.05, `amalia` 0.93/1.04, `chico` 0.9/1.05, `dara` 0.95, `gaius` 1.15/0.9, `xande` 1.05/0.97, `jae` 1.04. O Diabo 0.7/1.2 → 0.76/1.14 (22% → 41% na focada).
- `balanceOf`: forma selecionável (`def.selectableForm`, sem `baseForm`) usa `BALANCE[def.id]` em vez do `baseId` (o Anfitrião herdava o Gaius, o Portador o Henri e o Deus da Morte o Ferreiro). Transformado continua usando o personagem de origem.
- TODO §80: "Balanceamento testado" marcado.

## v4.13.0 — Esquiva nos Especiais

- Versão: `VERSION` 4.12.1 → **4.13.0** (`package.json`/lock junto). Data: 2026-11-02.
- `cinematicCombo` (fase `dash`): no contato, se o alvo está invulnerável (fora de caído/agarrado) ou esquivou/substituiu desde a saída da investida (`lastEvadeAt >= dashAt`) ou na janela `TELEGRAPH.evadeWindow`, o especial vai para `whiff` e a esquiva marca `threat` (gasta a carga), como já fazia a variante da corrente.
- Testado no jogo (navegador, `setVirtual` + `__game.step`): Esquiva (reflexo até 2 quadros evita o golpe de 6 atacantes; tiro único evitado, rajada parcial); Substituição (atordoado, combo — o L2 no hitstop fica guardado —, defensor pune em 6/6, os 39 no meio e na borda, 78/78); Levantar (ataque invulnerável, golpe "meaty" não entra, 15–18 quadros livres entre quedas); Buffer (□ △ L2 até 6 quadros, descartados com 10+); Agarrão dos 39 (53–79, câmera e cena próprias), agarrão passa pela defesa, defesa só quebra com pressão contínua; os 39 especiais sem erro; janela de esquiva: Carniçal ~0,3 s, Lírio/Morato ~0,15 s, Arthur/Kaiser (aviso) ~0,33 s.
- TODO: seções 10, 11, 12, 14, 15, 16 e 18 atualizadas.

## v4.12.1 — Os Cinco Armados

- Versão: `VERSION` 4.12.0 → **4.12.1** (`package.json`/lock junto). Data: 2026-11-02.
- `teamLinks.os_cinco.sceneProps`: `smg` na mão do Chico e da Dara durante a cena.
- `teamSpecials.js os_cinco`: `smgBurst` (traçantes do `rig.muzzle`, dano no último tiro). Chico: pulso (½ do dano) + Mac-10 (6 tiros, ½). Dara: submetralhadora (5 tiros, ½), clarão da Lanterna UV e soco (½).
- **Testado no jogo** (Morato, Chico e Dara contra Kaiser, Joui e Arthur): 450 de dano, as duas armas aparecem disparando. Testes 62/62, `check` e `build` verdes.

## v4.12.0 — Especiais pelo Cânone

- Versão: `VERSION` 4.11.0 → **4.12.0** (`package.json`/lock junto). Data: 2026-11-02.
- `cinematicCombo`: opções novas `standOff` (distância da cena), `selfStrike` (o alvo toca o próprio golpe), `tears` (Lodo dos olhos), `rage` (aura vermelha), `burst` (rajada da `rig.muzzle`), `closeIn` (encurta até 1,15 m), `smoke`, `mine` (`proximityMine`) e `boom` (explosão); o close de rosto do `shots: 'control'` usa a altura do `sockets.head`.
- `specials/racha.js` (novo, em `SPECIALS`): a van (`vanDosCinco`) surge atrás da Dara, duas passadas com cavalo de pau entre elas, para em parede (`vehicleBlocked`); a 1ª passada só atordoa (lançado, o alvo passava por cima da van na volta).
- Carniçal, Morato, Chico e Dara: `special` trocado (fontes da wiki nos comentários; nomes e números PROPOSTA).
- **Testado no jogo:** Controle Absoluto 247 + LENTO; Pelos Cinco 238; Mina de Proximidade 213 + cego; Racha 251 (as duas passadas). Testes 62/62, `check` e `build` verdes.

## v4.11.0 — Submetralhadoras dos Cinco

- Versão: `VERSION` 4.10.0 → **4.11.0** (`package.json`/lock junto). Data: 2026-11-02.
- `weapons.js`: `daraSmg()` (vermelha/azul, chaveiro de carinha) e `mac10()` (faixa vermelha, ponto `userData.wire`), na orientação do m4.
- `props.js`: `addDaraProps`/`addChicoProps` (registrados em `models/index.js`): `props.smg` na mão, escondida fora do □, e `rig.muzzle`. `gunWires`: dois fios em segmentos refeitos no `onBeforeRender` entre a arma e `sockets.hip` (cores PROPOSTA), somem com a arma.
- Dara: `ranged` = Submetralhadora (5 × 8, cd 2,6 s); `lanternaUV` (photoFlash) no `carga+ranged`. Chico: `ranged` = Mac-10 (6 × 7, cd 2,6 s); `pulsoScanner` (throwProjectile, onda de 42) no `block+jump`, custo 10, cd 6.
- `check-roster`: submetralhadoras como □ (rajada ≤ 45), habilidades movidas e comandos sem repetição.
- **Testado no jogo:** rajadas (≈30 de dano após as resistências), arma só na mão durante o □, fios seguindo a mão, Lanterna UV cegando de perto, Pulso do Scanner (36 após a resistência da Dara).

## v4.10.0 — A Jaqueta de Veríssimo

- Versão: `VERSION` 4.9.1 → **4.10.0** (`package.json`/lock junto). Data: 2026-11-02.
- `tools/blender/char_verissimo.py`: `prop_jacket` (corpo pelo `clothe` do tronco aberto na frente, mangas por cima da dobra arregaçada da camisa, barra, punhos, gola e lapelas de pele) e `prop_ordoSeams` (costuras emissivas, PROPOSTA). `verissimo.glb` 1,75 → 2,29 MB.
- `props.js addVerissimoProps`: as duas peças começam escondidas. `verissimo.js`: `jaqueta.prop = 'jacket'`; `awakening.props`.
- `awakenMode`: nova opção `props` ([peça, visível]) aplicada no close e desfeita no `onEnd` (fim do round) ou no cancelamento; o buff `awakened` leva `keepProps` e o `heavyProtection` não esconde uma peça que o despertar mantém.
- Página Sobre: `luta.webp` (Arthur × Kaiser, câmera própria sem HUD) e `marionete.webp` (Hipnose fora do clarão de dano — o `setTint` branco do acerto tinha pegado o Joui) refeitas; `alt` revisados.
- TODO: especial de grupo de Os Cinco e "completar o grupo" marcados como feitos (v4.8.0).

## v4.9.1 — Retoques

- Versão: `VERSION` 4.9.0 → **4.9.1** (`package.json`/lock junto). Data: 2026-11-02.
- Revisão do trabalho do Copilot (v4.7.1–v4.9.0): passiva `aggressorGaze` e `awakening.ranged` do Carniçal conferidas no jogo.
- Página Sobre: `marionete.webp`/`-480` trocadas por um close da Hipnose Espiral (câmera a ~3,5 m, render 1600×900 → WebP 800/480); parágrafo de especiais cita o Carniçal; `alt` revisado.
- `char_carnical.py`: comentários "PROPOSTA visual" reescritos (ajuste de leitura, não de cânone); sem rebuild.
- TODO: repositório `veu-partido` marcado como feito; pendências registradas (tag v4.7.1 opcional, fotos da seleção/luta).

## v4.9.0 — O Carniçal Desperta

- Versão: `VERSION` 4.8.0 → **4.9.0** (`package.json`/lock junto). Data: 2026-11-02.
- `combat/selfHarm.js`: lógica compartilhada de transe e auto-golpe; `aggressorGaze` em `combat/passives.js` reage somente a dano corpo a corpo efetivamente causado, com chance de 25%, recarga interna de 12 s, transe de 0,8 s e um golpe de 20 — parâmetros PROPOSTA.
- Carniçal: `awakening.ranged` usa Investida Mortal durante Instinto Mortal; Fighter, HUD e CPU consultam o ataque ativo.
- Blender: cristas e peitorais do Carniçal suavizados; Tipora recebeu casas e uma Torre do Sino de geometria visual PROPOSTA, conforme o marco descrito na wiki.
- Página Sobre: capturas novas da seleção do elenco atual, da luta em Tipora e da Hipnose Espiral, convertidas para WebP 800×450 e 480×270; `alt` revisados.
- **Validado:** `npm test` (62/62), `npm run check`, `npm run build`, `npm run moves`; builds Blender de Carniçal e Tipora concluídos e capturas conferidas no jogo.

## v4.8.0 — Especiais em Equipe

- Versão: `VERSION` 4.7.1 → **4.8.0** (`package.json`/lock junto). Data: 2026-11-02.
- `combat/teamSpecials.js`: coreografias próprias da Força D, Os Cinco e Abutres. Os grupos de Os Cinco e Força D usam todos os membros disponíveis; a cena dos Abutres usa Dante, Balu, Joui e Arthur até Carina/Rubens entrarem no elenco.
- `camera/shots.js`: novo plano de close para impactos enquadra atacante e alvo; aplicado apenas quando estão próximos, preservando planos de ataques à distância.
- Props temporários de `teamLinks.sceneProps` agora são restaurados tanto no fim quanto no cancelamento da cinemática.
- Com uma assistência, LB/RB e as duas direções de troca selecionam o mesmo parceiro; com duas, os mapeamentos continuam independentes.
- Van dos Cinco: colisão com objetos decorativos da Ilha de Tipora ignora apenas esses obstáculos e continua respeitando o limite circular da arena.
- TODO registra Jaqueta de Veríssimo na habilidade e na transformação como trabalho futuro; não foi implementada nesta versão.
- **Validado:** `npm test` (62 testes), `npm run check`, `npm run build`; enquadramento da Força D conferido no Treinamento em Equipe. Os Cinco e Abutres ainda precisam de conferência visual.

## v4.7.1 — Transmissão nos Cinco

- Versão: `VERSION` 4.7.0 → **4.7.1** (`package.json`/lock junto). Data: 2026-11-01.
- **Correção de elemento:** Dara passa de Medo para Transmissão conforme a correção canônica do dono. Conferidos os demais personagens com origem Os Cinco: nenhum outro usa Transmissão como elemento-base; a forma ET do Guizo é de Conhecimento.
- **Página Sobre:** `sobre.html` identifica Dara junto de O Estrangeiro e dos Alheios na Transmissão; o elenco e seus filtros seguem o elemento dos dados do jogo.
- **Retratos:** geradas no jogo e convertidas para WebP as imagens de Dara, Chico, Morato e Carniçal em `public/sobre/elenco/`.

## v4.7.0 — Os Cinco Completos

- Versão: `VERSION` 4.6.0 → **4.7.0** (package.json/lock junto). Data: 2026-11-01.
- **Chico e Morato** pelo TODO "completar Os Cinco"; o kit segue a wiki (itens e rituais) e o resto está marcado como PROPOSTA nos arquivos. A arma do Morato é a METRALHADORA do cânone (arte da wiki).
- **Balanço** (harness, 3 lutas por par contra Arthur, Kaiser, Lírio, Jae e Dara): Dara 5×8; Chico começou 1×15 e foi reforçado duas vezes (golpes ×1,35, resistant 0,85, scanner +35%, pulso 42) → 6×8; Morato 6×9 (mais 6×0 sobre o Chico).
- **Pedidos do dono no meio do lote:** falas do Anfitrião separadas das falas dos lutadores (primeiro no topo, perto do tempo — tapava os comandos; depois abaixo dos painéis — tapava a luta; ficou no CENTRO INFERIOR); A Plateia como cena com a plateia comemorando e batendo palmas; modelos improvisados (Dara, Carniçal) refeitos com referências (wiki: artes promocionais, Livro de Regras, arte conceitual do Morato, armas).
- **Blender:** o MCP caiu depois de `bpy.ops.wm.read_homefile` (o addon reinicia) — os modelos foram refeitos com o Blender em modo background e prévias renderizadas (scratchpad `prev.sh`).
- **Testado:** `npm test` (55), `npm run check`; no navegador: lineup dos 4 modelos com textura, luta no Palco com a fala no centro inferior e a cena da Plateia, console sem erro.
- **Carniçal refeito no Blender MCP (pedido do dono, 2026-11-01):** a caveira e o corpo de metaballs ficaram fracos; o dono aprovou baixar o pacote CC0 "Human Base Meshes" da Blender Studio (47 MB, fora do git). O corpo realista foi encaixado no esqueleto de lutador (proporção ajustada com o dono: dedos longos, cintura fina, membros secos), com fibras de Lodo e o vermelho nas costas pela referência que o dono gerou no Tripo AI (não deu para baixar o modelo dele; serviu só de referência visual). O dono corrigiu: o Carniçal NÃO tem mandíbula — é de Lodo. Conferido no jogo (anima com os clipes de garra, 1,7 MB). Junto, o KIT FRIO pela wiki: Hipnose Espiral que faz a vítima se golpear (testado: 2 × 35 de dano e LENTO depois) e □ Lágrimas de Lodo (LENTO 2,5 s). O addon do Blender MCP foi atualizado (protocolo 15) e o `lib.py` passou a achar o Principled BSDF por tipo.
- **Morato com as Magras (pedido do dono, 2026-11-01):** as Amarras de Sangue "Magras" eram do Morato antes de ele dar ao Lírio; a Calabresa só dava dano. Agora estala as mesmas Magras (mesmo visual) e liga o ódio em seguida. Testado no navegador (prende, 21 de dano no Dante, CALABRESA ativa). Pedido junto: o CALISTO em duas versões (Sinais do Outro Lado e o do futuro de Enigma do Medo) ficou só no TODO, com a análise das habilidades antes/depois; a página Sobre ganhou Os Cinco, o Carniçal e as arenas novas (o elenco dela já vem do ROSTER).
- **Mais pedidos do dono no mesmo lote:** a VAN DOS CINCO do Chico (como o carro do Cristopher, com a Dara no volante; PROPOSTA) — testada: atropela e tira 85 de vida; a FOGUEIRA do Acampamento pisável com dano (testado parado no fogo por 4 s: Carniçal −8, Morato −4); o cenário ILHA DE TIPORA (sem cenário pendente no TODO, o dono sugeriu Tipora): referências da wiki (abertura da ilha, vilarejo, farol, casa do pescador, plantas da delegacia e dos Nemiera, mapa da ilha) e prints do Episódio 1 no YouTube (chão de terra clara rachada, telhas com musgo, as caixas de frutas da loja do Barnabé). Correções do dono durante: só a praça, sem interiores; distâncias pelo mapa inteiro; a ilha é UMA SÓ (o farol e a mansão no mesmo pedaço de terra, com muita mata entre a vila e a mansão e o farol na praia).
- **URL:** o dono pediu o repositório como `veu-partido`. O código já aponta para o endereço novo; o `gh repo rename` e o Pages são feitos no momento do push (o GitHub redireciona o repositório antigo, mas NÃO o endereço antigo do Pages). Saves do navegador ficam (mesma origem `romavitordev.github.io`).
- **Blender MCP:** ainda "Not connected" (addon desatualizado: protocolo esperado 15) — o polimento dos modelos pelo MCP fica para quando reconectar (`uvx mcp-for-blender install-addon` e religar o addon).

## v4.6.0 — A Médica dos Cinco

- Versão: `VERSION` 4.5.1 → **4.6.0** (package.json/lock junto). Data: 2026-11-01.
- **Pedido do TODO (2026-10-31): "completar Os Cinco"** — primeira do grupo: a Dara. Kit pelas habilidades da wiki (Paramédico, Perito/Eclético, Dedicação) e pelos itens da arte; o resto marcado como PROPOSTA no arquivo. Chico e Morato continuam pendentes.
- **Balanço:** a primeira versão perdeu 1×5 (causava 41% do dano recebido); reforçada (golpes ×1,05, velocidade 7,9 e ataque 1,08, Paramédico cura 150, passiva `resistant` 0,9 em físico e tiro). Segunda rodada: 2×5 (dano 48%); reforçada de novo (golpes ×1,15, Olho de Investigadora +30% em físico e especial, resistant 0,86) — o balanço final dessa versão NÃO foi conferido.
- **Testado:** `npm test`, `npm run check`; seleção e luta no navegador sem erro.

## v4.5.0 — O Palco do Anfitrião

- Versão: `VERSION` 4.4.0 → **4.5.0** → **4.5.1** (provocações do narrador; package.json/lock junto). Data: 2026-11-01.
- **Pedido do TODO (2026-10-31): "cenário O Palco do Anfitrião"**, dentro de "siga com o TODO, finalize tudo sem contar o Outro Lado". Feito: cenário, plateia que reage, narrador e eventos. Pendente (no TODO): poses da plateia por evento, vaia/grito, zoeira por personagem, close da Plateia, teste no celular.
- **Testado:** `npm test`, `npm run check`; luta CPU × CPU no Palco sem erro no console (narrador, evento "só golpe físico" aplicado aos dois, plateia carregada); preview da seleção conferido.

## v4.4.0 — O Carniçal

- Versão: `VERSION` 4.3.0 → **4.4.0** (package.json/lock junto). Data: 2026-11-01.
- **Pedido do TODO: "O Carniçal como personagem jogável"**, dentro de "siga com o TODO, finalize tudo sem contar o Outro Lado". Kit pela wiki "Carniçal Preto da Morte"; Reanimar Corpos ficou de fora; Corpo Fechado reduzido (imunidade total anularia os atiradores).
- **Testado:** `npm test` 55/55, `npm run check`; seleção e luta no navegador sem erro; CPU × CPU (normal, 36 lutas): Carniçal 12×15 no total (Arthur 4×1, Kaiser 3×1, Kemi 3×2, Balu 1×3, Joui 1×3, Raziel 0×5), dano causado ≈ recebido.

## v4.3.0 — Fiel ao Cânone

- Versão: `VERSION` 4.2.0 → **4.3.0** (package.json/lock junto). Data: 2026-11-01.
- **Pedido do dono: "siga com o TODO, finalize tudo sem contar o Outro Lado"** (e "a Kemi já tem a forma Fantasma" — a máscara dela no especial em equipe é a forma). Auditoria de cânone 3.3–3.30 pela wiki (wikitext pela API): tabela/resumo por personagem no TODO; mudanças só onde havia divergência.
- **Pedido do dono: nomes de Transformação com a cara do personagem** ("Kaiser transformado deveria ser Angel of the Night").
- **Testado:** `npm test` 55/55, `npm run check`; CPU × CPU (normal) Arthur × Raziel 3×1 (antes 0×3), Kaiser × Jae/Balu/Arthur sem regressão; lutas com os estilos novos sem erro.
- **Pendente:** modelos (Magistrada, Portador do Trono, antigos), personagens novos, arena do Anfitrião, Carniçal jogável, Equipe Abutres; Decepar da Shi no Kage (decisão do dono).

## v4.2.0 — Véu Partido

- Versão: `VERSION` 4.1.0 → **4.2.0** (package.json/lock junto). Data: 2026-11-01. Atualização concreta (`x.y.0`), sem reiniciar a numeração.
- **Pedido do dono: reformulação de marca Arena Paranormal → VÉU PARTIDO** (identidade, não reconstrução). Auditoria de todas as ocorrências separadas em visuais (trocadas), técnicas (mantidas: URL `/arena-paranormal/`, `appId` do Android — trocar instalaria como outro app —, chaves `arena-paranormal:*` do save, `ID_PREFIX` do online, nome npm), downloads (`Arena-Paranormal-*.exe/.apk` mantidos para não quebrar os links `latest/download`) e históricas (changelogs, notas antigas do `version.js`, docs — preservadas). Plano aprovado pelo dono antes de executar.
- **Pedido do dono: padronizar o fundo dos personagens na seleção** ("várias cores está estranho"): fundo único; a equipe continua no selo do cartão.
- **Pedido do dono (durante os testes): "tela do menu no mobile não funciona, não cabem todas as opções"** — duas colunas em tela baixa; testado em 812×375 e 640×300 (toque), submenus continuam em uma coluna, ordem do cursor igual.
- **Também nesta versão (trabalho anterior ainda não publicado):** especial em equipe cinematográfico (pedidos do dono de 2026-11-01), animações levas 2–5 e estilos, janela de fuga da CPU, auditoria 3.2 do Joui (Ataque Volátil — o nome "Ataque Poderoso" foi recusado pelo dono por ser genérico).
- **Pendente:** Decepar da forma Shi no Kage (poder da máscara, pedido do dono — decidir); máscara da Kemi no modelo; renomear o repositório/URL só se o dono pedir.

## v4.1.0 — Dupla Recomendada

- Versão: `VERSION` 4.0.0 → **4.1.0** (package.json/lock junto). Data: 2026-10-31.
- **Pedidos do dono:** "balas de kaiser atravessam paredes" (era na parede do Suvaco Seco); "deve ser possível escolher apenas dois personagens na equipe... Kaiser → Chris → Chris"; "o personagem que combina com o primeiro deve ser recomendado... como funciona no Storm 4" (pesquisado: no Storm 4 o cursor vai para o parceiro do golpe de equipe e o ícone ganha a chama dourada); "ver mais" no changelog; revisar a página Sobre.
- **Acréscimo (pedido do dono: "tem que ter a opção treinamento em equipe"; "pode subir como 4.1.0 mesmo"):** Treinamento → Solo / Em Equipe. Testado: treino Kaiser + Cristopher + Arthur × Balu + Lírio, a Barra de Equipe volta a 100, assistência pronta com Sem Recarga, troca para o Cristopher, sem erro.
- **Testado:** Suvaco, Kaiser no salão atirando na calçada: 0 de dano pela parede, 156 pela porta; seleção: Kaiser → cursor no Arthur (cartão dourado), Cristopher → dica de dupla, Cristopher de novo → equipe pronta com 2; luta Kaiser + Cristopher × trio por 60 s sem erro; Novidades com 6 itens e Ver mais (+15) / Ver menos; `npm test` 55/0, `check` sem ✖, build ok.

## v4.0.0 — Cada Um com o Seu

- Versão: `VERSION` 3.53.0 → **4.0.0** (package.json/lock junto). Data: 2026-10-31.
- **Por que 4.0.0:** pela regra do README (grandes marcos = `x.0.0`). A v3.0.0 foi o Despertar para 13 personagens de uma vez; esta fecha o mesmo tamanho de marco — os 13 lutadores que usavam o especial genérico ganharam especial próprio e o elenco inteiro passa a ter um especial com identidade. A linha 3.x teve 54 versões (3.0.0 → 3.53.0, de 2026-10-04 a 2026-10-31).
- **Pedidos do dono:** "resolver o TODO por completo antes do modo Outro Lado"; Amalia sem especial e a maça do Gaius diferente da série; a Chuva de Flechas com área e tempo de reação; "e os especiais que faltam?" (feitos na ordem pedida: Balu e Lírio, Celestine e Gaius, Veríssimo e Ferreiro, Xande, Aguiar e Cristopher, Dalmo, Jae e Juan).
- **Testado:** os 12 especiais novos sem erro (dano contra o Balu: Balu 231, Lírio 237, Celestine 164, Gaius 200, Veríssimo 225, Ferreiro 224, Xande 160, Aguiar 210, Cristopher 216, Dalmo 196, Jae 204, Juan 201 — Celestine e Xande menores pelo ciclo de elementos); estados depois da cena conferidos (ANULADO, ANALISADO, CONSUMIDO, ATORDOADO, CEGO, sangramento); `npm test` 54/0, `check` sem ✖, build ok.
- **Pendente (TODO):** animações de movimento, revisão de cânone §3.2–3.23/3.28/3.30, personagens novos, remodelos (Portador do Trono, Magistrada, Amigo), arena do Anfitrião, Carniçal jogável; depois o modo Outro Lado (PvE).

## v3.53.0 — A Flecha

- Versão: `VERSION` 3.52.0 → **3.53.0** (package.json/lock junto). Data: 2026-10-31.
- **Pedido do dono: "siga o TODO, do mais simples ao mais difícil".** Feitos nesta ordem: TODO arrumado (a skin do Anfitrião e o Henri nos Escriptas já entregues), a Transformação do Estrangeiro pelo cânone (wiki "Estrangeiro": não tem forma nova; Incubar é a habilidade dele), a CPU atiradora, a postura da Esfinge, os soldados do Estrangeiro (wiki "Doppelganger": os Homens de Terno, Fuzis Alheios), a Magistrada e o Amigo pelas miniaturas, o Portador do Trono pela arte da cinematic, o acabamento dos 7 modelos antigos e a AMALIA (wiki "Amalia").
- **Testado:** Homens de Terno (3 surgem, 68 de dano em 7 s); Incubar (15 de sanidade em 5 s, eclosão 124 com o Alheio, larva de volta em 8 s — achado e corrigido o `energyRegenMult` 0 ignorado); Amalia (combo 46, flecha 31, Longa-Distância 97 atravessando a esquiva, Chuva 62, Flechas Caóticas 58, especial 212, Altruísmo 90 de vida → 40 de sanidade, Transformação); CPU × CPU sem erro (Amalia como atiradora venceu Gaius, empatou com o Raziel, perdeu para Jae, Kaiser, Balu e Celestine — de olho no equilíbrio).
- **Pendente (TODO):** os outros membros da Ordo Calamitas; a CPU atiradora ainda perde dos perseguidores rápidos (usar o cenário); refazer completo dos modelos antigos, um por vez.

## v3.52.0 — O Primeiro Anfitrião

- Versão: `VERSION` 3.51.0 → **3.52.0** (package.json/lock junto). Data: 2026-10-30.
- **Levitação (pedido do dono: bugava e era lenta):** testada — sem interrupção ~1,2 s parado e as 5 pedras acertam (84); interrompida, as pedras somem em menos de 0,6 s (antes giravam por 3 s+).
- **Gaius / Amphitruo (pedido do dono: o Anfitrião separado do Arnaldo com o visual do Amphitruo; depois, o Gaius na Ordo Calamitas com o Amphitruo como versão):** referências da wiki (Amphitruo, Gaius, O Anfitrião; arte de Arquivos Secretos, a arte dos Anfitriões, a "Máscara de Amphitruo", as miniaturas). Testado: combo 167, maça arremessada (some e volta), as 4 habilidades, especial 214, Transformação → Amphitruo (máscara aparece, maça some); o Anular zerou a Levitação da Magistrada (0 contra 78 sem ele — achado e corrigido o `takenMult` 0 ignorado); RB no cartão do Gaius → Amphitruo.
- **Falas (pedido do dono: "todas genéricas, citando a arma do outro"; o Anfitrião irônico e caótico, pelas falas do ep. 6):** introduções refeitas pela voz de cada personagem e pela equipe do adversário; o tom do Anfitrião foi tirado da descrição da wiki, com frases escritas para o jogo (sem copiar o texto da série além dos bordões curtos). As falas de vitória por par continuam; entraram as contra o Anfitrião e as do Anfitrião.
- **Pendente (TODO):** a Magistrada e o Amigo Imaginário pelas artes oficiais; os demais membros da Ordo Calamitas.

## v3.51.0 — Nada Pessoal

- Versão: `VERSION` 3.50.0 → **3.51.0** (package.json/lock junto). Data: 2026-10-29.
- **Seleção (pedido do dono, "como no Naruto Storm"):** ←/→ trocam de página pela ponta da linha (testado: Kaiser → Dalmo; Henri → a página das Relíquias na mesma linha); depois, também a pedido, as versões repetidas saíram da grade (30 cartões para 33 lutadores, 2 páginas) e ficam no RB/LB com o selo ⇄ e a lista na placa. Conferido na tela (P1 e P2).
- **Celestine (pedido do dono: fidelidade ao cânone e habilidades mais únicas):** pesquisa na wiki (Celestine, Amalia, Calamidade ep. 6 — Baile dos Mascarados, Sala da Morte com a caveira e as alianças, o duelo final). Testado no jogo: Aliança Falsa contra o Dalmo atacando — ela não leva dano, 60 de dano pelas costas e 2 dados; sem ataque, nada acontece; Código → o golpe seguinte vira traição; a caveira persegue a 9 m e acerta (83). A corrente some no arremesso e volta.
- **Pendente (TODO):** a Magistrada e o Amigo Imaginário pelas artes oficiais; os demais membros da Ordo Calamitas.

## v3.50.0 — Chamas e Sinais

- Versão: `VERSION` 3.49.0 → **3.50.0** (package.json/lock junto). Data: 2026-10-27. Reúne os commits 8f2c89a (retratos) e 6b5ef7c (chamas) e o Estrangeiro.
- **Página Sobre:** faltavam 5 retratos (ids novos desde a v3.39); os 33 foram renderizados de novo dos modelos atuais. O Deus da Morte ganhou a câmera mais afastada (enquadramento × 1,35). Conferido: nenhuma imagem quebrada; filtro com a Ordo Calamitas.
- **Celestine (pedido do dono, pelas miniaturas da wiki):** chamas turquesa no corpo e no cabelo. Conferidas na luta, na seleção e no retrato; o turquesa foi escurecido porque as chamas somadas estouravam para o branco.
- **Estrangeiro (pedido do dono):** ajustado pela arte do Livro de Regras e pela miniatura de Sinais do Outro Lado; depois, também a pedido do dono, ROSTO refeito do zero (máscara esculpida pela miniatura, de perto) e POSE PARADA própria (`est_idle`; antes usava a agachada do Diabo). Conferido no jogo de perto e de longe e no retrato.

## v3.49.0 — Celestine e a Máscara do Desespero

- Versão: `VERSION` 3.48.0 → **3.49.0** (package.json/lock junto). Data: 2026-10-27. Reúne os commits 557eb3e, fa60ee0 e fe06547.
- **Pesquisa na wiki (pedido do dono):** faltava uma Portadora de Conhecimento e a transformação da Magistrada não era canônica. Plano registrado no TODO ("Distribuição pelo cânone").
- **Magistrada:** Reescrever a Realidade testado (vida 450 → 987, sanidade 100, sangramento limpo, recargas zeradas, buff do adversário apagado); Conjuração Verdadeira (Olhar 25 → 19); Destronar o Anfitrião (127 de dano contra 94 no Kaiser).
- **Celestine (pedido do dono: Ordo Calamitas, que vira a Magistrada com os mesmos poderes e outra aparência):** testada no jogo — combo 154, □ puxa até 1,5 m e a machadinha volta, as 4 habilidades, especial 245, Transformação com a Máscara e as machadinhas; CPU × CPU contra a Magistrada sem erro. Fica nos Portadores logo depois do Ferreiro (pedido do dono); o grupo Ordo Calamitas recebe Gaius, Amalia, Cornelius depois. Pendente: retrato da página Sobre.
- **Equipes duplas (pedido do dono):** Celestine, Arnaldo (Aniquiladores, Ordo Realitas), Henri (Escripta da Desconjuração) e Juan Portador (Mascarados). Luzidios removida (o dono: a equipe não existe no jogo).
- **Seita das Máscaras:** modelo próprio conferido no jogo de perto (túnica branca predominante, faixas pretas, forca e cinto de corda colados ao corpo, as máscaras 3D por membro).
- **Retratos:** o Anfitrião e o Deus da Morte da seleção saíam sem a cor das Relíquias (o retrato de vilão das Torres, com o mesmo id, era gerado depois) — corrigido.

## v3.48.0 — Portadores e Relíquias

- Versão: `VERSION` 3.47.0 → **3.48.0** (package.json/lock junto). Data: 2026-10-27. Inclui o commit do dono "3.48.0 snapshot 1 teste" (09fb45e: equipes, Henri, Arma de Sangue no antebraço, selos da tela inicial).
- **Equipes (pedido do dono):** Portadores ≠ Relíquias. Portadores: Juan (forma `juan_odio`, selecionável), Arnaldo, Ferreiro. Relíquias: O Diabo, O Deus da Morte (selecionável), A Magistrada, O Anfitrião (selecionável). Outro Lado: Estrangeiro e Amigo. Henri (id `juan`) nos Mascarados. As formas selecionáveis usam as falas do personagem base e ficam fora das regras do elenco base (vida igual, especial 250, transformação obrigatória).
- **Arthur:** Arma de Sangue cobrindo o antebraço (`bloodForearmBlade`), conferida no jogo.
- **Kaiser:** Foto com Flash (← + □, energia 15, recarga 12 s, cega 2 s) — testado: olhando cega; de costas e esquivando escapa; a karambit volta depois.
- **Ferreiro:** 50% de chance de um Manancial ficar a ~6 m arremessando Lodo que tira 12 de sanidade — testado (5–6 m, "−12 SANIDADE").
- **CPU — inteligência única:** `kitProfile` + `matchupPlan` (os dois kits). Validado em 10 confrontos (5 sorteados), sem erro. Melhor: Kaiser × Dalmo 2,5 → 4,3 m; Arthur × Kian 6,2 m; quem enfrenta atirador pressiona e ganha. Pendente (TODO): atirador × perseguidor rápido com as duas CPUs ainda fica perto (~2 m).
- **Botão do Anfitrião:** a CPU corre e aperta primeiro (Fácil e Difícil, ~3 s com a contagem).
- **TODO (para depois):** modelos da Magistrada (e máscaras), do Estrangeiro (e os "soldados" alheios de terno com metralhadora) e do Amigo; transformação canônica do Estrangeiro; skin própria do Anfitrião do Arnaldo.

## v3.47.0 — Menus e Combos

- Versão: `VERSION` 3.46.0 → **3.47.0** (package.json/lock junto). Data: 2026-10-27. A troca de versão também renova o cache de modelos do service worker (`arena-arquivos-<versão>`): sem ela, quem já tinha a v3.46.0 continuava vendo os Mananciais antigos.
- **Menu principal:** seções LUTAR / PRATICAR / JOGO, opção OUTRO LADO com EM BREVE e aviso (pedido do dono: o PvE fica só a opção com o popup por enquanto); cartão de descrição ao lado; testado no teclado (Enter, ▼×4, Enter abre, Esc fecha) e em 375×812.
- **Torneio:** visual novo; LUTAS DA CPU (sorteio / rodar / assistir) testadas: RODAR — a luta corre a 10× atrás do painel e volta à chave com "CPU 1 VENCEU"; ASSISTIR — a final CPU × CPU na tela; PULAR → sorteio. Correção da navegação das regras pelo controle.
- **Combos:** limite de 3 s / 12 acertos (`comboBreak`); CPU usa a Substituição em combo longo. Bateria de 10 partidas CPU × CPU do Raziel contra 5 perfis: hitstun máximo caiu de ~7 s para ~3,5 s na maioria, 0–12 escapes por partida, sem erro.
- **Raziel balanceado:** roubo de vida 0,08 → 0,05 (forma 0,2 → 0,14), Bote 92 → 84: de 9/10 para 6/10 vitórias na mesma bateria.
- **Mananciais refeitos** (commit 162d942, entram nesta versão).
- **Animações (1ª leva):** `strikePolish.js` em 15 golpes genéricos; validado (sem NaN, cotovelos/joelhos sem inverter, acerto no mesmo instante).

## v3.46.0 — Sede Incontrolável

- Versão: `VERSION` 3.45.0 → **3.46.0** (package.json/lock junto). Data: 2026-10-26.
- **Revisão do v3.45.0 (feito por outra IA):** dois `hideRangedProps` no `Fighter.js` — o segundo, declarado depois, sobrescrevia o primeiro e perdia o `propLock` (maça do Machado Demônio do Balu). Juntados num só que usa `activeRanged` e mantém o `propLock`. O `CHANGELOG.md` técnico não tinha a v3.45.0: entrada incluída.
- **Raziel — plano RZ-01 a RZ-09 (TODO §2.5):**
  - RZ-01 Turno Extra: passiva `extraTurn` (finalizador → janela de 2 s; a próxima habilidade não entra em recarga; recarga interna 10 s, zera no round).
  - RZ-02 Sede Incontrolável: `thirst` no Devorar (alvo < 30%: +1,6 m de bote, ×1,4, dreno 100%); prioridade na CPU só com o alvo no alcance.
  - RZ-03 Banquete Bestial com roteiro próprio no `cinematicCombo` (+ opção `gore`), `endReaction.lowLaunch`.
  - RZ-04 □ Rasgo de Sangue (projétil sem base na ficha) → Vulto Retalhador (`dashStrike` 10 m, `bleed`, `aiRange`).
  - RZ-05 Maldição Sanguínea: 6 s, +10% dano recebido, gotejamento com `onEnd`, renova sem acumular.
  - RZ-06 Endurecer Sangue: crosta `bright`; testado −40%, 3 golpes de armadura, agarrão ainda pega.
  - RZ-07 forma com kit próprio: Língua (`tongueLash`, `unblockable`), Vulto Bestial, passiva `predator`.
  - RZ-08 Afinidade com Sangue: `elementalAffinity` ganhou `element` e `resist` (Kaiser/Nubi sem mudança).
  - RZ-09: 10 partidas CPU × CPU contra 5 perfis, sem erro/NaN/cena travada. Para o balanceamento: Raziel venceu 9 de 10; combos longos (5–7 s de hitstun) no motor.
  - Barra `hb-vampire` na forma verdadeira.
- **Auditoria 3.1 Arthur (TODO §3.1):** Templo do Ódio com `noRituals` (cânone: o afetado não conjura rituais); `ritual: true` em Rebirth, Templo, Dystopia e Arma de Sangue; Olhos Sempre Abertos com `bloodAffinity` (rituais de Sangue sem custo de vida, cânone de Calamidade); comentário das mechas brancas corrigido; check dos cortes de um braço da Arma de Sangue.
- **Testes:** `tests/raziel.test.js` (5); check com Raziel (Turno Extra, Afinidade) e Arthur (rituais, afinidade, um braço).

## v3.45.0 — Banquete de Sangue

- Versão: `VERSION` 3.44.0 → **3.45.0** (package.json/lock junto). Data: 2026-10-26.
- **Novo Personagem: Raziel (`src/characters/raziel.js`)**:
  - Nova equipe jogável **Vampiros** (tema vermelho-sangue).
  - Modelo 3D (`public/models/raziel.glb` via `char_raziel.py`): casacão escuro até o chão com forro e gola alta vermelha, dragonas com franjas, jabô com pedra vermelha, laços e correntes, cabeça descarnada sem olhos com o estigma da Coroa de Espinhos, dentes pontiagudos e garras longas.
  - Kit canônico:
    - Bote Retalhador com mecânica de raspão (`grazeOnDodge`: quem esquiva ainda leva metade do dano);
    - Mordida Vampírica (`vampireBite`: aproximação, agarra, desfere duas mordidas e cura vida);
    - Endurecer Sangue (crosta de sangue que reduz o dano sofrido);
    - Maldição Sanguínea (`bloodCurse`: debuff `ABALADO` reduzindo ataque e defesa do alvo);
    - Rasgo de Sangue (□) e passiva Turno Extra.
  - Especial: **Banquete de Sangue** (investida veloz, agarrão e mordida com drenagem de vida e fala canônica).
  - Transformação: **O Verdadeiro Raziel** (`forms/raziel_verdadeiro.js`): o mesmo `.glb` com troca de peças (`prop_up` off, `prop_true` on) exibindo costelas abertas, braços descarnados até o osso e língua bestial; mobilidade aprimorada, sede incontrolável, Devorar e Banquete Bestial.
  - Falas de intro contra Cristino, Juan, Jae, Labirinto e Dalmo; falas de vitória contra todo o elenco.
- **Novo Cenário: Igreja Antiga (`public/arenas/igreja.glb`, id `igreja`)**:
  - Interior gótico da Igreja de Sangue de Hexatombe (ep. 9 "Banho de Sangue").
  - Arquitetura com nave de pilares entalhados, arcos ogivais, vitrais vermelhos iluminados pela lua de sangue.
  - Altar com retábulo dourado e trono, Serafim Vermelho decapitado, Dama da Culpa com o leque de espinhos e pedra de sangue, símbolo de Sangue entalhado no lugar da cruz, porta trancada com correntes e cadeado, mesa do banquete macabro (toalha manchada, candelabros, taças), anzóis e névoa da Membrana.
- **Skate Caótico no Projétil do Xande**:
  - `VISUALS.skate` em `src/combat/projectiles.js` atualizado para clonar dinamicamente o modelo 3D atual do skate (`owner.rig.props.skate` ou `chaosSkate()` com mesh GLB detalhado, lâminas curvas, rodas vermelhas com espinhos e runas verdes do Caos), sem recorrer à geometria primitiva em caixa antiga.
  - O skate é ocultado da mão ao ser arremessado (`hideProp: 'skate'`) e restaurado ao retornar (`returnsProp: 'skate'`).
  - Salvaguarda na montaria (`mount(on)` em `Fighter.js` impede subir no skate enquanto ele estiver em voo/arremessado).
  - Implementado o método `hideRangedProps()` e registro de `activeRanged` em `Fighter.js`, garantindo limpeza e restauração de props em ataques à distância e charge shots.
- **Testes Unitários**:
  - Criado `tests/team-links.test.js` cobrindo o detector de ligações de equipe (*Mascarados*, *Força D*, *Cristopher + Kaiser*) e as propriedades de arremesso do *Skate Caótico*.
- **Planejamento no TODO**:
  - Incorporado o **Capítulo Complementar de Auditoria de Fidelidade ao Cânone** (§2.5) com plano de refinamento do Raziel (RZ-01 a RZ-09) e auditoria sistemática de todos os 28 personagens do elenco (§3.1 a §3.30).
  - Adicionada a meta de melhoria geral de todas as animações (§2.1) com base em referências de jogos de luta e animes.

## v3.44.0 — Laços de Equipe

- Versão: `VERSION` 3.43.0 → **3.44.0** (package.json/lock junto). Data: 2026-10-26.
- **Limpeza do projeto** (pedido: começar pela limpeza): varredura de código morto em todo `src`; build voltou a sair sem
  aviso; versão compilada testada (menu → seleção → cenário → luta, galeria).
- **F4 — Especiais em Equipe com ligação**: as três ligações e a tela da seleção. Pedidos durante o trabalho: o trio
  Joui/Kaiser/Arthur não é a Equipe Abutres (essa é de Calamidade, sem o Kaiser) — virou **Força D** (Desconjuração,
  conferido em `lore/`), com Thiago e Liz previstos; vão existir **várias versões do mesmo personagem** e especiais com
  membros em comum → entradas por versão (`baseId`) e regra de desempate. Testado no jogo: as três ligações, a equipe
  sem ligação e casos de versão com ligações de teste.
- **2.1 — Animações** (pacote aprovado pelo dono): Quaternius Universal Animation Library Standard (CC0, License.txt
  conferido), baixado de quaternius.itch.io e guardado em `assets_src/` (fora do git). Corrida, caminhada e queda
  trocadas; a reação a golpe do pacote foi comparada na tela e ficou a antiga (fraca demais para luta).
- **2.4 — Câmera de cutscenes**: transições, recuo no cenário e saída sem pulo; medido quadro a quadro nos especiais
  dos 28 personagens (maior salto 5,2 m → ~1 m).
- `npm run check`, `npm test` (43) e `npm run build` passando.

## v3.43.0 — Escrita e Raios

- Versão: `VERSION` 3.42.0 → **3.43.0** (package.json/lock junto). Data: 2026-10-26.
- **Animações próprias** (pendente do feedback de Kian e Joui: os kits novos usavam clipes emprestados): 6 clipes em
  `src/anim/powerClips.js` ligados ao Shi no Kage, Portal das Sombras, Suspender, Lâmina do Medo e à transformação do Kian.
- **Cena da Escrita** do Realizador da Calamidade: os sigilos sobem pelo corpo. Os tickers do mundo param na cinemática,
  então a lógica ficou na timeline (`tl.each`).
- **Leonora** remodelada no Blender pela arte oficial ("Marreta de Lírio em Sinais do Outro Lado"), revisada em 4 vistas;
  testada no jogo (orientação, escala e a maldição do Xande continua pegando).
- **Efeito de Energia** (pedido: "energia deveria ter raios e eletricidade em volta como efeito"): `energyHitFx` no
  `applyHit`. O `fx.lightning` (linhas de 1 px) não aparecia; os raios são feitos de segmentos grossos de `tracer`.
- Testes: partidas CPU × CPU sem erro, golpes de Energia conferidos na tela. `npm run check`, `npm test` (43) e
  `npm run build` passando.

## v3.42.0 — Sombra da Morte

- Versão: `VERSION` 3.41.0 → **3.42.0** (package.json/lock junto). Data: 2026-10-26.
- **Feedback do Vitor (TODO, 25/10/2026) sobre Kian e Joui**: auditoria primeiro (`docs/AUDITORIA-KIAN-JOUI.md`, wiki:
  Kian, Rituais, Joui Jouki, A Magistrada), depois a implementação. Decisões e pedidos durante o trabalho:
  - Rejeitar Névoa pelo texto do ritual (conjuração contínua no raio); vale contra todos; Kaiser preservada.
  - Kian transformado: nome **"Realizador da Calamidade"** (pedido: o nome "Kian de Calamidade" estava ruim; título
    canônico "destinado a realizar a Calamidade" / tema "Realizador da Calamidade") e kit próprio. Pedido "as habilidades
    devem ser realmente melhores, não só %" → cada uma conferida contra a versão normal e com função nova.
  - Joui transformado = fase final contra o Kian (pedido: "a transformação pode usar a katana Shi no Kage"), sem os
    poderes da máscara; **Decepar** como o do Cristino (pedido); ultimate diferente e mais forte na forma (pedido);
    a forma ficava mais fraca que o normal com o Tomado pelo Ódio → cortes +20%, ordem igual e velocidade maior
    (medido: Balu 144 / 180 / 182, Kian 159 / 197 / 203).
  - Joui mascarado: habilidade dos poderes da máscara sem a cena de pôr a máscara (pedido); nome **"Tomado pelo
    Ódio"** (do dono). Portal das Sombras canônico no lugar do Corte das Sombras.
- Arthur: Rebirth de volta ao **verde** (pedido: "são verdes, mudaram na HQ — cânone real").
- A cura que envelhece não deixa mais o cabelo branco em **ninguém** (pedido); o cabelo branco fica só no Guizo velho e
  no envelhecimento do Deus da Morte (outro código, intocado).
- **Modelos velhos na v3.41.0** (pedido: "a 3.41.0 não está com os modelos novos"): o service worker guardava os `.glb`
  num cache sem versão (`arena-arquivos`) e nunca apagava → agora `arena-arquivos-<versão>`; no PC o Electron limpa o
  cache e os service workers quando a versão muda. Os pacotes da v3.41.0 foram gerados do commit certo (5512bd4).
- Testes no jogo: transformação e volta (máscara, katana, Relíquia), cada habilidade nova, interrupção da conjuração,
  Kaiser, ultimate (~250 × ~180, ~5,4 s), e 12 partidas CPU × CPU (difícil) sem erro nem estado preso. `npm run check`,
  `npm test` (43) e `npm run build` passando.

## v3.41.0 — Lâmina de Sangue

- Versão: `VERSION` 3.40.0 → **3.41.0** (package.json/lock junto). Data: 2026-10-26.
- **Arma de Sangue no braço certo** (pedido: "o arthur estava colocando a arma de sangue no braço que ele não tem. Era
  pra ser no braço que ele tem, e nem estava usando esse braço pra bater na animação, apenas chutava"): o braço de sangue
  no ombro esquerdo (`claw`, `bloodArm`) saiu do Arthur; entra a lâmina `bloodBlade` no punho direito, e a habilidade
  troca o físico pela sequência de cortes (`a.melee`) enquanto dura — testado: cortes saem, 128 de dano em 3 golpes na
  Kaiser, e no fim volta ao "Combate de um braço" com a lâmina escondida. O físico normal do Arthur passa a ter o soco
  de direita (`onearm_punch`) e a cotovelada (`onearm_elbow`) entre os chutes.
- **Arthur e Joui remodelados no Blender** (o pendente da v3.39.0): os dois scripts reescritos na técnica atual e
  revisados pelo MCP em 4 vistas contra as miniaturas de Calamidade. Arthur: colete fechado (cava só do lado direito,
  o esquerdo fecha porque não tem braço), a calça subindo até o cinto, bolsos colados na coxa, barba e bigode refeitos
  pela altura da boca, o cabelo cobrindo as orelhas. Joui: casaco de cima a partir do tronco + a saia longa com dobras e
  o forro vermelho recuado (não vaza), mangas até o cotovelo, capuz, a risca no meio do cabelo (metaball negativa) e a
  nuca raspada; as duas máscaras (`prop_maskOn`/`prop_maskSide`) seguem como antes.

## v3.40.0 — Peso e Pelo

- Versão: `VERSION` 3.39.0 → **3.40.0** (package.json/lock junto). Data: 2026-10-25.
- **Balu e Lírio remodelados no Blender** (pedido: "Balu e Lirio precisam de remodel agora"; e a correção do dono: "voce
  não usou o blender pra recriar... Não recriou da melhor maneira"). Desta vez com o ciclo do pipeline: script na técnica
  atual, `.blend` fonte aberto no Blender pelo MCP com as cores de prévia, revisão em 4 vistas contra a arte e nova volta.
  - **Balu** (miniatura "Antônio em Calamidade"): `char_balu.py` reescrito do zero — tronco largo com a barriga em
    relevo, polo folgada com dobras e a barra por cima do cinto, gola larga em V e carcela, mangas curtas com a barra,
    cinto com a fivela do Amuleto, jeans com dobras, mocassim com a tira, topete em metaballs (corrigido: estava em dois
    andares e cobrindo a sobrancelha), bigode cheio, cavanhaque e sobrancelhas; sem a orelha direita (como antes).
  - **Lírio** (miniatura de Sinais do Outro Lado): sobretudo com dobras verticais (`relief`) em vez do tubo liso, pelo em
    tufos de metaball cinza (`fur_lirio`, para não mudar o `fur_white` do Ferreiro), ombreiras em 4 camadas sobrepostas,
    duas tiras horizontais no peito com fivelas, e o cabelo refeito em metaballs (calota, alto armado, mechas jogadas
    para trás até os ombros, cobrindo a nuca, e a mecha laranja por cima).
- **Arthur e Joui**: o remodel de verdade (no Blender, na técnica atual) ficou para a próxima atualização; o esboço do
  Arthur foi descartado e os modelos seguem os da v3.39.0.

## v3.39.0 — Olhos Sempre Abertos

- Versão: `VERSION` 3.38.0 → **3.39.0** (package.json/lock junto). Data: 2026-10-25.
- **Retratos cortados** (pedido: "alguns personagens ficam meio cortados... como kian nessa cinematic"): a câmera fixa
  do `renderPortraits` cortava as cabeças altas. Agora mede a altura do osso da cabeça e enquadra por ela (margem de
  0,42 acima). Vale para menu, seleção, versus, tríptico da equipe e os 28 retratos da página Sobre (regerados).
- **Arthur pelo cânone de Calamidade** (wiki "Arthur Cervero"): o especial virou o tiro de elite `eliteShot` —
  Treinado em Furtividade (some na fumaça), reaparece ajoelhado, Rebirth com os raios roxos, Mira de Elite e Golpe de
  Sorte (crítico ×1,1). Nome pedido pelo dono "algo que realmente seja do Arthur": **Solo do Abutre** ("O Guitarrista"
  que guarda o rifle na capa da guitarra, último dos Gaudérios Abutres). Transformação renomeada para **Olhos Sempre
  Abertos** (nome do dono). Arma de Sangue (2 PV no cânone) passou a habilidade R2 + × (40 de vida, 8 s, alcance +0,6
  e sangramento). Passivas Golpe de Sorte (25% de crítico ×1,5 no tiro) e Furtivo e letal (≥ 10 m, ×1,2). Rebirth roxo
  e de Energia. Testado no jogo: especial 319 de dano contra a Kaiser e termina limpo; Arma de Sangue cobra 40 e mostra
  a lâmina.
- **Joui pelo cânone** (wiki "Joui Jouki"): Pavor Anormal (Desconjuração) como armadilha △ + □ — 25 de dano de
  Conhecimento e 1,1 s de paralisia; Um por Um (finalizador +8 de sanidade), Precognição, Resistência Paranormal
  (`iKnewIt` ×0,85) e +5 de defesa no curto alcance (`resistant` ×0,93); a Técnica Secreta (despertar) ganha o
  Desarmar: o finalizador trava o ataque à distância do alvo por 4 s. Testado: a armadilha paralisou, o Desarmar
  avisou "DESARMADO" e travou o □ por 4 s.
- **Remodelos pela arte oficial** (pedido "faltou remodel do arthur e joui"): Arthur pela miniatura de Calamidade —
  cabelo até os ombros meio-preso com rabinho, mechas brancas largas, colete preto fechado com bolsos e o brasão
  (escudo com asas) do lado esquerdo, a alça da capa de guitarra cruzando o peito, sem os suspensórios, calça com
  bolsos grandes e amarrações, tênis de cano alto com cadarço e solado claros. Joui pela miniatura de Calamidade —
  laterais raspadas, o topo repartido no meio caindo para os lados (mechas presas à casca da cabeça), chinelos com
  meias (cânone) no lugar das botas.

## v3.38.0 — Todos Juntos

- Versão: `VERSION` 3.37.0 → **3.38.0** (package.json/lock junto). Data: 2026-10-25.
- **Transformação em equipe (F3 do TODO › EQUIPE)**, pedido "siga pra próxima upd, sem ser remodel": com a Barra de
  Equipe cheia, a transformação do líder gasta a barra e transforma as assistências (`Assist.empower`): quem tem
  `awakening.form` troca para a forma (modelo e ficha da forma; a ação genérica da assistência usa o kit dela) com dano
  ×1,15; quem só desperta (`awakenMode`) ganha aura na cor do líder e dano ×1,25. Dura até o fim do round (`reset` chama
  `revertEmpower`) ou até a assistência entrar em campo numa troca (`trySwitch` reverte antes). Conferido no jogo:
  Kian líder com Dante e Arthur — o Dante virou `dante_aberto` (×1,15), o Arthur ficou com aura (×1,25), a barra zerou.
- **Cinemática do tríptico** (referência do dono: três painéis inclinados com o personagem sobre linhas verticais
  coloridas): `HUD.teamCut` monta assistência 1 / líder / assistência 2 com o retrato aproximado no rosto, as linhas
  verticais animadas na cor do ELEMENTO de cada um, as divisórias pretas inclinadas e o nome; entram em sequência e
  somem juntos (~1,75 s). Os retratos do menu têm o fundo colorido do time e cobriam o painel, então a partida em
  equipe gera no começo retratos SEM fundo só dos 6 integrantes (`hud.cutPortraits`, `main.js`).

- **Kaiser remodelada pela arte oficial** (`tools/blender/char_kaiser.py` → `public/models/kaiser.glb`; referência
  "Miniatura Kaiser 50% em Desconjuração" e o texto da wiki "Cesar Oliveira Cohen": depois do orfanato a metade esquerda
  do corpo queimada, o casaco do avesso cheio de buracos, olhos roxos com 50% de exposição). Gola alta canelada (relevo
  no tronco + gola), casacão cinza-claro largo e ABERTO feito do corpo, bordas e laterais roxas, bolsos com aba, capuz
  caído, manga direita até o cotovelo e a esquerda queimada (só a cava) com a PELE QUEIMADA do braço até o cotovelo,
  faixas coladas por raio no antebraço/mão direitos e nas canelas, alça marrom transversal e a Polaroid branca e amarela,
  mochila com alças roxas, tênis com a faixa roxa, cabelo em metaballs (calota + mechas, a franja sobre o olho direito,
  ralo no lado queimado), argola na orelha direita e o cigarro. Materiais próprios (`*_kaiser`) para não mexer nas
  texturas antigas `jacket`/`turtleneck`, usadas por outros. Texturas novas `jacket_kaiser` (avesso, fuligem, buracos
  queimados), `turtleneck_kaiser`, `pants_kaiser` e `skin_burn_kaiser`; `face_cineraria` agora com os olhos roxos, sem
  barba e sem a sobrancelha esquerda. Revisado no Blender pelo MCP (4 vistas) e na galeria.

## v3.37.0 — Em Movimento

- Versão: `VERSION` 3.36.0 → **3.37.0** (package.json/lock junto). Data: 2026-10-23.
- **Empunhadura das armas** (`models/props.js`, pedido: "estão miradas pra frente atravessando os dedos"): no punho
  fechado dos modelos o canal do cabo corre de frente para trás (do indicador ao mínimo), perpendicular ao antebraço;
  as armas brancas eram giradas só ~−0,3 rad e a lâmina saía por dentro dos dedos. O ajudante novo `inFist` gira o cabo
  para atravessar o punho (−1,35 rad; −1,15 nas pesadas: machados, marreta, taco, lança, maça) e o desce até o meio da
  mão. Aplicado nas 22 armas brancas de mão (facas, adagas, karambit, katana, espadas, lâminas do Gal, Leonora, taco,
  machados, Antena, peixeira, Faca Predadora e a lâmina do Medo do Kian). As armas de fogo já eram giradas assim;
  a bengala da Nubi continua apontando para o chão. Conferido de perto (a lâmina sai do lado do polegar, o pomo embaixo)
  e na galeria.
- **Locomoção refeita** (`anim/locomotionClips.js`, 1ª parte do REAJUSTE DAS ANIMAÇÕES): corrida, caminhada, pulo,
  queda, dash, esquiva e reação a golpe com as fases de verdade (contato, absorção, passagem, impulso), giro do quadril,
  contra-giro do tronco, braços opostos às pernas e a cabeça desfazendo o giro; meio ciclo desenhado e o outro
  espelhado (`mirrorPose`). `stride` igual (o pé não escorrega). A caminhada de costas e as locomoções das formas
  continuam derivadas delas. As definições antigas saíram de `clips.js`. Conferido no jogo (corrida de lado em duas
  fases do ciclo) e numa rodada CPU × CPU com 8 personagens sem erro. A importação de um pacote gratuito de animações
  ficou para quando o dono aprovar o pacote (baixar arquivos de terceiros precisa do OK dele).

- **Esfinge mais perto da arte oficial** (`npc_esfinge.py`, pedido "a Esfinge não foi terminada ainda"): a pele e os
  ossos saíram do lilás (lia como um cão roxo) para o verde-oliva escuro da arte; a Menés virou oliva com listras roxas
  e ganhou o LEQUE de espinhos roxos em volta; o colar de crânios ficou maior, em duas fileiras; as asas têm membrana
  roxa; a cauda ficou fina e longa com a ponta enrolada; as garras ficaram mais longas. Mesmas juntas (o
  `SphinxGhoul` anima igual). A postura agachada da arte fica para o reajuste das animações.
- **Posturas paradas próprias** (`src/anim/idleClips.js`, registrado no fim de `clips.js`): 18 idles novos para quem
  dividia `idle_knife` (Aghata, Aguiar, Cristino, Fantasma, Jae, Juan, Kemi, Xande), `idle_katana` (Ferreiro, Joui,
  Labirinto, Veríssimo) e `idle_fist` (Cristopher, Dalmo, Dante, Guizo Bombado, Kaiser, Kian). A galeria passou a usar o
  `anims.idle` de cada ficha. Conferidos na galeria.
- TODO: saíram os testes online (funcionam) e a velocidade das legendas (pedido do dono); entrou o **REAJUSTE DAS
  ANIMAÇÕES** (importar animações de movimento gratuitas e de licença livre e redirecionar para o esqueleto do jogo).

- **Página Sobre / Baixar (`sobre.html`) ampliada com a wiki** (pedido: "melhorar ela com base na wiki, exemplo: sistema
  de elementos e explicar como isso funciona no jogo"). Duas seções novas, com links no menu do topo:
  - **O universo**: quatro cartões "na série / no jogo": o Outro Lado e a Membrana, a Ordem e os ocultistas, rituais e
    exposição paranormal (no jogo, a sanidade e o despertar), e os Marcados e as Relíquias da Calamidade (Trono, Máscara
    do Desespero, Relíquia de Energia e Parasita de Dimensões, com o portador de cada uma no elenco).
  - **Elementos**: o ciclo desenhado em SVG (Medo no centro, neutro), a regra do jogo ao lado (rituais +15% / −15%,
    físico fora do ciclo salvo arma amaldiçoada, Transmissão e Tinta neutras) e um cartão por elemento com a descrição
    resumida, quem supera e quem o supera, e "No elenco", preenchido pelos dados do jogo (`sobre.js` carrega o elenco uma
    vez, quando os elementos ou o elenco chegam perto da tela).
  - Fonte: as páginas Ocultismo, Sangue, Morte, Conhecimento, Energia, Medo e Relíquias da Calamidade da wiki, resumidas
    com palavras próprias. A wiki confirma o ciclo do código (`config/elements.js`): Sangue supera Conhecimento, que supera
    Energia, que supera Morte, que supera Sangue. Conferido no PC e no celular (375 px, sem rolagem lateral).
- **Elenco da página refeito:** um cartão por lutador com retrato (28 `.webp` de ~9 KB em `public/sobre/elenco`,
  renderizados uma vez dos modelos do jogo com `renderPortraits`), origem, elemento, frase, arma, especial e transformação,
  e filtros por origem e por elemento (`aria-pressed`, contagem anunciada para leitor de tela).
- **Modo futuro "Outro Lado"** explicado em Modos, marcado como em desenvolvimento e sem data (resumo do planejamento
  PvE do TODO).
- **Changelog corrigida:** a nota da v3.33.0 (no jogo e na CHANGELOG-CLIENTE) dizia o ciclo ao contrário ("Sangue supera
  Morte..."); agora diz "Morte supera Sangue, Energia supera Morte, Conhecimento supera Energia, Sangue supera
  Conhecimento". A CHANGELOG técnica passou a dizer a escolha do Xande sem ambiguidade ("contra Sangue usa Morte...").

## v3.36.0 — Na Faixa Certa

- Versão: `VERSION` 3.35.0 → **3.36.0** (package.json/lock junto). Data: 2026-10-22.
- **Gal — nomes:** a Ultimate passa a se chamar **"Injustiça né?"** (nome e banner; a fala inteira ficava enorme na
  tela) e a transformação **"O Realizador do Destino"** (apelido oficial do Gal na wiki; o poder continua sendo a
  Afinidade com Precognição). Substitui o pendente anterior, que trocava o nome da Ultimate.
- **Banner do especial/transformação refeito** (`#banner` em `styles.css`, `HUD.banner`): a faixa e o texto ficam na
  mesma célula de grade, então a faixa cresce com o texto; a inclinação é do conjunto; o tamanho da letra sai da
  largura real da tela (~0,6 em por letra) com teto de 17% da altura, e nomes longos quebram em duas linhas
  equilibradas (`text-wrap: balance`). Conferido no PC e no celular deitado (812×375) com "Injustiça né?",
  "Afinidade com Precognição" e a fala inteira do Gal: tudo dentro da faixa.
- **Gal — a venda brilha no despertar:** opção nova `glowMat` do `awakenMode` — clona o material (o espelho não muda),
  usa a própria textura como emissivo (só as marcas douradas acendem), pulsa enquanto durar e devolve o original no
  fim. Conferido no close.
- **Contador de desempenho de dev** (`src/dev/perf.js`): FPS, tempo de quadro (média e pior), chamadas de desenho,
  triângulos, geometrias e texturas na GPU, objetos na cena (contados 1×/s) e memória do JS. Liga com `?perf` na URL
  (vale no celular e no site) ou F8 no `npm run dev`; o módulo só carrega quando pedido.
- **Opções › Partida › Falas na luta (Ligadas/Desligadas)** (`SETTINGS.fightLines`, 13 idiomas): desligada, as falas
  do meio da luta (provocações, vida baixa) não aparecem; entrada e vitória continuam. A escolha da fala continua
  rodando e só a legenda some — ela usa o sorteio da simulação, e pular a escolha de um lado desencontraria uma
  partida em rede. Conferido: ligada mostra, desligada esconde, o estado interno é igual nos dois casos.

## v3.35.0 — Eu Sou a Injustiça

- Versão: `VERSION` 3.34.0 → **3.35.0** (package.json/lock junto). Data: 2026-10-22.
- **Gal Sal — Ultimate e despertar revistos pelo cânone** (pedido: `arena_paranormal_gal_sal_ultimate_transformacao.txt`).
  - Auditoria antes de mexer: a Injustiça era o `cinematicCombo` genérico (corrente → 5 golpes de espadachim → lançado)
    e o despertar só tinha números. A wiki "Gal" confirma: a fala inteira ("Injustiça, né? Muito prazer, eu sou a
    injustiça.") vem logo depois do Controle Mental em Joui (ajoelha numa reverência forçada) e antes da execução de
    Elizabeth; a Afinidade com Precognição (Calamidade) dá defesa a mais de perto e de longe e "não pode mais ser pego
    desprevenido"; a Bênção Maldita Discente sabe o resultado dos próximos ataques; "O Realizador do Destino" é apelido
    oficial (a proposta achava que não).
  - **Injustiça** (`gal_sal.js`): a corrente prende e puxa como antes (esquiva/defesa continuam valendo; errar não abre
    cena) → o sigilo do Controle Mental acende e o alvo AJOELHA (`forced_kneel`) → a fala inteira no banner → 3 cortes
    com o lampejo dourado no ponto do impacto um instante antes (Bênção Maldita) → a cruz final com as duas correntes,
    que DERRUBA o alvo (em vez de lançar longe). Dano 250, custo 50 e recarga 14 iguais; o dano cai em cada impacto
    (15/15/20/50%). Câmera nova `shots: 'control'` (por cima do ombro, aberta para o alvo ajoelhado aparecer).
  - `cinematicCombo.js` ganhou opções opcionais por golpe (`victimAnim`, `sigil`, `foresee`, `push`) e
    `sp.endReaction`; quem não as usa não muda. Também passou a tratar o passo `noHit` como parte 0 do dano — sem
    `share`, a divisão dava `NaN` no último golpe (pego no teste: a vida do alvo virava `null`).
  - **Despertar Afinidade com Precognição**: agora dá a passiva `precognition` enquanto durar (`awakenMode`
    `passives`, lida por `hasPassive`, que passou a considerar passivas de estados ativos) e alarga o Bloqueio Perfeito
    para 0,2 s (`perfectBlockWindow`, lido em `damage.js`); velocidade +15% → +10%. Dano +10%, −15% de dano recebido
    (a defesa é canônica) e cura de 10% ficam. A ficha de movimentos mostra os dois efeitos novos.
  - Testado no jogo (CPU × CPU no modo local, passo a passo): acerto (dano 36/36/44/98 contra o Joui), alvo nocauteado
    no meio da cena (termina no KO, sem travar), corrente longe demais (erra, sem cena), alvo defendendo (bloqueada,
    como antes), esquiva no tempo certo (escapa); despertar: Precognição só durante o estado, aparar com 0,18 s funciona
    e com 0,25 s vira defesa normal, sem despertar 0,18 s é defesa normal, e tudo some no round seguinte. Não testado:
    partida LAN/online.
  - Telemetria focada (`runBalance({ focus: 'gal_sal', fights: 1 })`, 54 lutas em 2 abas): **41%** de vitórias (48% como
    P1, 33% como P2), antes 52% (v3.32.0). Dentro da faixa 35–65% e perto do ruído de uma rodada (±7%); sem ajuste em
    `balance.js` nesta tarefa — rodar de novo na próxima rodada geral antes de mexer.

- CI: as ações dos fluxos `release-apps.yml` e `deploy-pages.yml` foram para as versões atuais (checkout v7,
  setup-node v7, setup-java v6, upload-artifact v7, download-artifact v8, action-gh-release v3, configure-pages v6,
  upload-pages-artifact v5, deploy-pages v5) e o Node do build de 20 para 24 — some o aviso de Node 20 obsoleto e o
  do setup-java v4.

## v3.34.0 — Faixas e Correntes

- Versão: `VERSION` 3.33.0 → **3.34.0** (package.json/lock junto). Data: 2026-10-22.
- Revisão dos commits de 18/10 feitos fora das sessões (pedido: "mexi em algumas coisas no jogo e na documentação"):
  - `93f415f` — Xande: `hideProp`/`returnsProp: 'skate'` no □ (o motor já trata os dois no ataque à distância, como o
    machado do Balu: `Fighter.hideRangedProps` e `Projectiles` ao terminar); o visual `skate` clona a peça da mão do
    dono (`owner.rig.props.skate`) e cai em `chaosSkate()` sem ela. Correto. O import de `getForm` em `assists.js`
    não era usado e saiu. `src/config/teamLinks.js` (tabela + `getTeamLink`) bate com a regra de prioridade do TODO,
    mas ainda não está ligado a nada — registrado como F4 em andamento.
  - `c1abe78` — galeria `?face`: câmera mais afastada e centralizada. `21bd324` — título do README sem "protótipo".
  - `410138e` — o planejamento da próxima grande atualização (PvE, dungeons, Espreitador) e a REGRA PRIORITÁRIA foram
    colados no TODO; virou a seção *PRÓXIMA GRANDE ATUALIZAÇÃO* (sem as aspas e a nota "atualizar o TODO"), com o
    estado de cada item.
- **Fantasma** (forma da Kemi; `tools/blender/char_fantasma.py` → `public/models/fantasma.glb`) remodelada pela arte e
  pelo texto oficiais ("faixas que agora escondem seu rosto, deixando apenas seus olhos à mostra"). O script ficou
  independente do antigo `kemi_common.py`: sobretudo de couro marrom feito a partir do corpo
  (`clothe` + saia em `shell_grid` até acima do joelho), gola alta aberta em V, ombreiras e remendos escuros, botões,
  faixa na cintura com nó e pontas, três facas curvas em bainhas, a alça do rifle, faixas em espiral nos antebraços e
  cruzadas nas canelas, calça cargo, botas esculpidas com sola e cadarço, voltas de faixa coladas na cabeça por raio
  (a volta da altura dos olhos só passa por trás, deixando a fresta à mostra) e os dreads loiros num rabo alto. As
  orelhas antigas saíram (ficavam por cima das faixas). Texturas novas `coat_fantasma`, `pants_fantasma` e
  `bandage_fantasma`; `face_fantasma` refeita (voltas de faixa com trama, fresta escura puída e olhos âmbar com
  brilho). Revisado no Blender pelo MCP (4 vistas) e na galeria; check, 43 testes e build ok.

- **Kemi** (`tools/blender/char_kemi.py` → `public/models/kemi.glb`) remodelada pelas artes oficiais "Arte de Kemi em
  Hexatombe" (de frente e de costas): dreads loiros puxados do couro cabeludo para o rabo alto e caindo até o meio das
  costas, com mechas soltas dos lados do rosto; argolas na orelha esquerda; top branco curto de alças largas com a
  barra do decote e a faixa marrom por baixo do busto; barriga à mostra com o abdômen e o umbigo em relevo; mochila
  preta (metaballs) com a tampa, as alças de couro claro pelos ombros e a tira cruzada; faixas coladas por raio no
  braço esquerdo inteiro e no antebraço/mão direitos, com as pontas penduradas; calça cáqui larga com o cós dobrado e
  dobras em relevo, bolsa de couro na coxa esquerda, faixas cruzadas na perna esquerda e no joelho direito; o casaco
  marrom amarrado na cintura (nó no quadril esquerdo, pontas das mangas) caindo pelo lado direito e por trás até o meio
  da canela, abotoado na borda, com a barra escura e sempre por cima da calça; coturnos cinza-escuros de cadarço com
  sola marrom. O `kemi_common.py` foi removido (a Fantasma já era independente). Texturas novas `top_kemi`,
  `pants_kemi` e `coat_kemi`. A sniper das costas da Kemi ficou mais afastada para passar por cima da mochila
  (`models/props.js`). Revisado no Blender pelo MCP (4 vistas a cada etapa) e na galeria; check, 43 testes e build ok.

- **Gal Sal** (`tools/blender/char_gal_sal.py` → `public/models/gal_sal.glb`) remodelado pelas artes oficiais de
  Desconjuração ("Miniatura Gal em Desconjuração", "... em combate" e "Arte promocional - Gal"): o PONCHO agora cai de
  verdade — o perfil de cada direção sai do pescoço, passa por cima dos ombros e dos braços (raio de cima) e cai na
  vertical a partir da borda do corpo até a barra em ponta (frente/trás) e no cotovelo (lados), com a barra rasgada,
  as dobras e nunca por dentro do corpo; decote em V aberto com a costura dourada em pontos; franja dourada de fios de
  tamanhos diferentes; cabelo preto liso em metaballs repartido no meio (da testa à nuca), caindo na frente dos ombros
  e pelas costas; venda por cima do cabelo com o nó e as pontas; gargantilha colada no pescoço; brinco pendurado na
  orelha direita; correntes de elos reais (`chain_mesh`) enroladas nos antebraços; calça com dobras. As lâminas
  **Ereškigal** foram modeladas no Blender (`npc_gal_blade.py` → `public/npcs/gal_blade.glb`): meia-lua de aço escuro
  com as pontas para a frente, escrita cuneiforme dourada, empunhadura enrolada e guarda em anel; `sickleBlade`
  (`models/weapons.js`) usa o .glb (a versão em código fica de reserva). Texturas novas `poncho_gal` (pano gasto com
  remendos costurados) e `pants_inj`. Revisado no Blender pelo MCP (4 vistas a cada etapa) e na galeria; check,
  43 testes e build ok.

## v3.33.0 — O Ocultista e o Mutilador

- Versão: `VERSION` 3.32.0 → **3.33.0** (package.json/lock junto). Data: 2026-10-18.
- Modelos remodelados pelas artes oficiais: **Xande** (Sinais do Outro Lado) e **Aguiar / Mutilador Noturno** (Natal Macabro), além das armas no Blender e mãos/pés anatômicos de todos os 33 lutadores.
- **Aguiar / Mutilador Noturno** (`tools/blender/char_aguiar.py` → `public/models/aguiar.glb`): musculatura aumentada e esculpida, cabelo preto ondulado até a nuca com mechas em Sculpt chain e mecha na testa, faixa de couro alta no pescoço, distintivo de delegado com corrente 3D em elos reais (`chain_mesh`), camiseta creme justa, colete vermelho esfiapado com gola levantada, suspensórios em X no cinto largo com tiras soltas penduradas, braçadeiras e munhequeiras com fivelas, jeans escuro rasgado nos joelhos com a pele aparecendo e tênis vermelhos/creme com esporas de roseta de ferro atrás. Machado do Mutilador modelado no Blender (`npc_aguiar_axe.py`).
- Pedido: "pegue o modelo que faz mais tempo que não é atualizado e melhore-o com as tecnologias que temos agora, se
  baseando de novo nas imagens do personagem, o mais próximo possível da imagem". O mais antigo era o do **Xande**
  (`char_xande.py`, último ajuste em 2026-10-01, ainda na técnica básica de tubos).
- Referência: a arte oficial de Sinais do Outro Lado (wiki "Alexandre", vista inteira e em detalhe no navegador do app —
  o CDN de imagens bloqueia download por linha de comando) e o texto de aparência da wiki.
- `tools/blender/char_xande.py` reescrito com a técnica atual (sculpt_lib): roupa a partir do corpo (`clothe`), cabelo
  longo ondulado em metaballs (40 mechas fundidas, nascendo sob o boné, emoldurando o rosto e caindo no peito), peças
  coladas na superfície por raio (BVH: suspensório em X, cinto, frascos, rádio, bolsas, broche dos Cinco, marcas do
  boné), balaclava embolada, fones no pescoço, mangas cinza largas e a blusa preta arregaçada, bermuda com pregas, a
  barra amarela de triângulos e as fitas, as JOELHEIRAS DE OLHO, correntes com elos de verdade (`chain_mesh`) no
  antebraço direito e na canela esquerda, tênis de cano alto com lingueta e cadarço. Texturas novas `legs_xande`
  (arranhões e mordidas nas canelas) e `trim_xande`. 37 mil faces, 2,1 MB (era 27 mil / 1,0 MB). O taco e o skate
  continuam em código. Revisado no Blender pelo MCP (4 vistas) a cada etapa e no jogo (galeria e luta CPU × CPU sem erro).
- Depois (pedido: "falta melhorar as armas dele, a textura das roupas, a do rosto, remodelar o skate/escudo; para todos
  os personagens, melhorar os sapatos e principalmente as mãos"):
  - **Mãos de todos** (`lib.py hand_part`): palma e dorso esculpidos + cada dedo em 3 falanges (tubo liso Catmull-Rom),
    nós marcados e o polegar cruzando por cima — antes eram elipsoides colados. **Sapatos de todos** (`foot_part`): bico
    redondo, calcanhar, peito do pé e sola reta (era uma caixa); as 12 solas em caixa dos personagens viraram
    `sole_part` (contorno de pé com a borda chanfrada) e o pé descalço ganhou arco e 5 dedos (`bare_foot_part`).
    Os 33 modelos refeitos e conferidos numa folha de contato (render de mãos e pés de todos).
  - **Armas do Xande no Blender**: o taco (`npc_xande_bat.py`: madeira com veios, fita enrolada, arame farpado com as
    farpas, pregos e a corrente no pomo) e o **Skate Caótico** refeito pela arte oficial (`npc_xande_skate.py`: guardas
    de metal com rebites, lâminas serrilhadas, rodas vermelhas com espinhos dourados, a alça vermelha do escudo,
    "OCULTO", o triângulo e o símbolo em relevo e as runas verdes). Carregados pelo `buildNpcModel`; o código antigo
    fica de reserva. O skate arremessado usa o mesmo modelo.
  - Texturas novas do Xande: rosto (limpo, olhos azuis, sombras suaves), camiseta (trama, dobras, gola canelada e a
    estampa dos 3 triângulos com "oculto" — havia um `shirt_xande` antigo duplicado que sobrescrevia o novo, removido),
    mangas, bermuda e balaclava com texturas próprias.
- **Amaldiçoar Arma por elemento** (pedido: "o Xande é um ocultista que sabe amaldiçoar arma com diversos elementos,
  para o elemento mais forte que o inimigo atual; uma textura para cada elemento"; "isso deve se aplicar a ele como
  assistência também"): `curseWeapon` com `adaptive` escolhe o elemento que supera o adversário (Sangue → Morte,
  Morte → Energia, Energia → Conhecimento, Conhecimento → Sangue; fora do ciclo, Sangue). Efeitos: Sangue sangra, Morte
  apodrece e deixa lento, Conhecimento drena 6 de sanidade por golpe, Energia 30% de choque extra (14); os golpes da
  arma amaldiçoada levam a vantagem do elemento. `weapons.js elementCoat` pinta uma textura por elemento (sangue
  molhado, Lodo com espirais, sigilos dourados que pulsam, raios violeta que piscam) — vale para todos que amaldiçoam
  (Aghata, Balu, Ferreiro com Morte, Guizo, Lírio). A **assistência do Xande andando** agora amaldiçoa a arma do
  parceiro (`applyWeaponCurse`, as armas que estão nas mãos dele; sem arma, o efeito vale no punho) — conferido com a
  Leonora do Lírio contra o Juan (Morte).

## v3.32.0 — O Enigma

- Versão: `VERSION` 3.31.0 → **3.32.0** (package.json/lock junto). Data: 2026-10-18.
- Também nesta versão (pedidos de 2026-10-17): Decepar do Cristino mais fácil de acertar + "não poder se curar por
  uns 15 s" (ficou 12 s); Barra de Equipe (F1) e Especial em Equipe simplificado △ △ △ ○ (F2) — "a barra está
  aumentando muito, tem que ser algo não frequente" (+6 por chamada, +3 por troca); página de download com os passos
  quebrados. As fases F3/F4 da equipe seguem documentadas no TODO.
- Nubi, a Escripta:

- Pedido: "Vamos adicionar uma nova personagem, uma escripta. Nubi" (com a ficha de implementação e a imagem de
  referência); especial **Carniçal da Esfinge**. Depois: "tem que ser uma invocação com barra de vida assim como a
  Marionete e, diferente da Marionete, não ataca o usuário"; "no meio da partida ela pode fazer um enigma com 4 opções
  Y A B X — errou toma dano considerável, acertou a criatura fica paralisada e toma dano"; "muitas variações, sem
  repetição"; "pode ter pontos da vida dela (3 na barra) onde você tem que responder um enigma"; "depois melhore o
  modelo, foque no funcionamento".
- Fontes: wiki Nubi (aparência, Orfanato Santa Menefreda, a percepção de tempo distorcida, Calamidade ep. 10) e wiki
  Carniçal da Esfinge (corpo quadrúpede esquelético com mãos e cauda, costelas em volta do estômago, pescoço em Menés,
  colar de crânios, roxo, asas rasgadas, Lodo; Amedrontar, Saltar, Vomitar Lodo, Enigma, Estômago).
- Cânone × adaptação documentados no cabeçalho de `src/characters/nubi.js` e de `src/combat/beasts.js` (SphinxGhoul).
  Os enigmas do jogo (`src/config/riddles.js`, 52) são adivinhas populares reescritas — **não** são os da série.
- Novo: modelo `tools/blender/char_nubi.py` → `public/models/nubi.glb`; `npc_esfinge.py` → `public/npcs/esfinge.glb`
  (base funcional; o acabamento do modelo fica para depois, a pedido); habilidade `calmEvade` (Desvio Imperturbável,
  janela de 0,45 s que usa a Substituição, não vale contra especiais); visual `lodoMass`; esquiva `calm`; cena de
  agarrão; especial `sphinx` (formação em etapas, poça sem objeto órfão); `combat/riddle.js` (o mundo para durante o
  enigma; no online o sorteio usa a semente da partida e a memória de "já vistos" fica desligada); a barra do topo
  vale para qualquer invocação com `bossBar` e mostra as 3 marcas do enigma.
- Conferido no jogo: invocação, Amedrontar, Saltar (46), marca de 75% → enigma, acerto (paralisada 4,5 s, −18%, +50%
  de dano), erro (mordida e Estômago curando a Esfinge), as marcas na barra; Nubi: Lodo da Morte, Decadência, Ritual
  de Drenagem, Desvio (0 de dano dentro da janela, dano normal fora dela e em especial), agarrão (70). `npm run check`,
  `npm test`, `npm run build` ok.
- Ajustes pedidos depois do teste ("quem congela ao acertar é o player, o certo era a esfinge; ela não deveria sumir";
  "a Nubi precisa de mais habilidades"; "a esfinge deve durar mais"; "transformação com olho preto"): a Esfinge dura
  35 s com 480 de vida e o relógio dela PARA enquanto está paralisada ou no urro do enigma (antes, o tempo de 14 s
  acabava durante a paralisia e ela afundava); a paralisia aparece nela (PARALISADA na barra, amarras roxas) e o aviso
  da vítima virou "ACERTOU! ATAQUE A ESFINGE"; a pausa do resultado caiu de 1,3 para 0,9 s e quem respondeu volta
  livre (atordoamento anterior limpo). Nubi ganhou **Lodo que Prende** (△+□, tentáculos de Lodo) e **Sentença do
  Chacal** (R2+×, pancada da bengala, 8 s sem cura). Afinidade com a Morte troca o rosto por `face_nubi_open` (olho
  inteiro preto, Lodo mais grosso) no close da transformação, com Lodo pingando do rosto; volta ao normal no fim do
  round (conferido).
- Modelo da Esfinge refeito (`npc_esfinge.py`): silhueta de leão (peito fundo, ombros e ancas fortes), patas grossas
  com mãos grandes, a Menés como superfície de pano de verdade com listras pretas/roxas nítidas, abas nos ombros e
  borda roxa emoldurando o crânio, asas maiores rasgadas só na borda, pele cinza-arroxeada legível no jogo. Revisado
  no Blender pelo MCP (4 vistas) e na luta. A esquiva da Nubi virou "Passo Imperturbável" (o nome repetia o da
  habilidade △+L2).
- **Balanceamento geral** (pedido: "pode começar o balanceamento geral dos personagens antes de lançar"; não era feito
  há muitas versões). Ferramenta: `src/dev/balance.js` (CPU × CPU, todos os 756 pares) agora divide a rodada entre
  abas (`attackers`) e não é segurada pela aba em segundo plano; 4 rodadas em 6 abas. Alvo do TODO §34: 35%–65%.
  Ajustes num lugar só, `src/config/balance.js` (multiplicador de dano causado/recebido por personagem, vale nas
  formas e nas invocações), mais correções de kit onde o problema era de mecânica: **Inexistir** (Kian) só apaga quem
  está com ≤35% da vida — antes matava na hora em qualquer vida; a **Escrita** do Kian detona com 30 de dano e 0,3 s
  (era 45 e 0,5 s); **O Diabo** com menos vida (1550; forma 1850), regeneração e roubo de vida menores e +150 de vida
  no Renascimento (era 300). A CPU passou a usar o Desvio Imperturbável só como reação.
  Resultado: personagens fora de 35–65% por rodada 14 → 10 → 4 → 4, e os ajustes finais (O Diabo 74% → **51%**,
  Nubi → **48%**, conferidos numa rodada focada de 54 lutas cada; Lírio, Veríssimo, Cristino e Aguiar subiram um
  pouco pela média das rodadas 3 e 4). Uma rodada tem ruído de ±7% por personagem: os valores ficam em
  `src/config/balance.js` com o histórico de cada um.
- Bug encontrado pela telemetria: o **Eco Espiral** do Dante travava o jogo contra a **Kemi** (a cópia tentava copiar
  um grupo lógico de armas que não é um nó 3D) — corrigido em `combat/holo.js`.
- Falta: testar o enigma numa partida online de verdade (dois aparelhos) — registrado no TODO.

## v3.31.0 — Fios e Escritas

- Versão: `VERSION` 3.30.1 → **3.31.0** (package.json/lock junto).
- Pedidos: (1) "por ter apertado antes o Y ele usa o Especial — sem esse salvamento, Y-B é o poder, Y-Y-B é especial,
  como no Storm"; (2) a Marionete com ataque à distância baseado nas habilidades dela na série → escolhido **Fios do
  Luto**; (3) "remover o Carniçal (vai ser jogável), transformar em Existido de Morte com habilidades mais simples e o
  movimento que varia do nada, lento e rápido" — sem barra própria, como os Zumbis; (4) "não parece nada com as imagens,
  busque mais referências e melhore via MCP".
- Fontes: wiki A Marionete (Foice Óssea, Momento Passivo, Reflexos Guiados por Corda, Ironia do Destino — nenhuma à
  distância; o fio veio dos fios que a erguem + "arrasta a vítima"), wiki Existidos de Morte (corpo, Lodo nos olhos e
  braços, Distorção Temporal, Aceleração, movimento errático) e as três artes da galeria (miniatura e variação de
  Desconjuração, arte de Vendeta Oculta).
- Conferido: os 6 casos da carga (só △ → △ → ○ seguido dá o especial; o caso do pedido virou habilidade); os Fios do
  Luto prendendo a 6,6 m, puxando e emendando o corte; o Existido com os dois ritmos, Pancadas, Aceleração e Distorção
  Temporal deixando o alvo lento; o modelo visto no jogo (npcs.html).
- O MCP do Blender perdeu a conexão no meio (script longo); o modelo foi terminado pelo Blender sem janela com
  prévias renderizadas (`preview_npc.py`).

## v3.30.1 — Tela Inteira

- Versão: `VERSION` 3.30.0 → **3.30.1** (package.json/lock junto).
- Pedido (com 3 fotos do iPhone): "a tela no app de iPhone está bugada, a partida fica cortada pra esquerda (no outro
  teste não ocorreu)"; "3 botões da Erin com o nome Granada, sendo que cada uma tem um nome"; "a tela de seleção de
  personagem do mobile está toda apertada — melhorar todo HUD do mobile nessa upd".
- Diagnóstico do iPhone: o pedaço que faltava tinha a altura da barra de status (~47 pt) e só acontecia ao abrir em pé e
  girar — erro conhecido do iOS em app da tela de início. A correção só liga quando o tamanho informado não bate com a tela.
- Conferido no navegador em 852 × 393 e 667 × 375: seleção solo e equipe até o COMEÇAR, configurações, cenário, luta,
  pausa, comandos, vitória e torneio (chave e duelo). Os rótulos dos 27 lutadores conferidos (nenhum repetido).
- Falta: confirmar a correção num iPhone de verdade (abrir em pé e deitar).

## v3.30.0 — Na Tela de Início

- Versão: `VERSION` 3.29.0 → **3.30.0** (package.json/lock junto).
- Pedido: "tem como fazer instalador pra iPhone?" → opções apresentadas (App Store/TestFlight: US$ 99/ano e risco alto
  de recusa por propriedade intelectual, guideline 5.2; sideload: expira em 7 dias; PWA) → escolhida a **3, PWA**.
- Conferido no build de produção (`vite preview`): service worker ativo controlando a página, casca com 16 arquivos,
  44 modelos e os cenários guardados depois de abrir o jogo; com o servidor DESLIGADO a página recarregou e uma luta
  começou, sem erro no console. Botão INSTALAR chama o pedido de instalação do navegador.
- Falta: testar num iPhone de verdade (Safari → Adicionar à Tela de Início) e num Android.

## v3.29.0 — Arquibancada

- Versão: `VERSION` 3.28.0 → **3.29.0** (package.json/lock junto).
- Pedidos: "opção de assistir as partidas das salas online que estão acontecendo" e "arrume o torneio: começo e
  instantaneamente todas as batalhas dos bots já aconteceram — tem que ser em ordem, uma de cada vez, mostrando quem
  ganhou e quem perdeu", com o desenho `Personagem 1 - - - I ⚔️ Personagem 2 - - - I`.
- Conferido no navegador: torneio de 5 CPUs do começo ao campeão (quartas → semis → final, cada luta ~3 s de duelo e
  ~3 s de resultado). Partida online real pelo corretor público (anfitrião, convidado e espectador em 3 abas): o
  espectador entrou com a luta carregando, refez ~1100 quadros em ~1 s e ficou igual quadro a quadro (uma diferença de
  0,2 na posição depois do fim da luta, corrigida pelo envio seguinte dos números); Esc sai e o anfitrião continua.
- Falta: testar com aparelhos diferentes (celular assistindo partida de PC) e com muitos espectadores ao mesmo tempo.

## v3.28.0 — Na Palma da Mão

- Versão: `VERSION` 3.27.1 → **3.28.0** (package.json/lock junto).
- Pedido: "o hud pode ser todo reformulado, não funciona pra uma tela de celular, está cheio de botões; facilitar a
  gameplay mobile e ajustar a posição dos botões".
- Antes: losango no canto, ESQ perdido à esquerda, ESPECIAL e DEF no alto, e duas filas de comandos (DEF+△, N8-N8...) na
  HUD que no toque não serviam — as habilidades pediam dois botões ao mesmo tempo.
- Conferido no navegador em modo celular (844 × 390, 667 × 375 e tablet 1024 × 768): todos os botões de habilidade
  soltam a habilidade (inclusive Rotura, ← + □, no Olhos Abertos), especial, esquiva, joystick flutuante, assistência
  e troca na equipe; os botões se refazem após a transformação e a troca. Falta testar em aparelho de verdade.
- Achado no caminho: o `node_modules/three` local estava com um arquivo corrompido (GLTFLoader.js com bytes binários);
  `npm ci` resolveu. Os arquivos do repositório estavam íntegros.

## v3.27.1 — Baixe e Jogue

- Versão: `VERSION` 3.27.0 → **3.27.1** (package.json/lock junto).
- Pedido: "antes do push, reformule a página de jogo/baixar com a skill de padrão de qualidade de sites" (a 3.27.0 já
  tinha subido; esta versão leva a página nova).
- Padrão aplicado: §1 (referências → ThoughtLab no Refero Styles; tokens antes das telas), §2 (layout, CTA, desempenho,
  acessibilidade, SEO) e §5 (entrega). §3 (backend) e §4 (LGPD) não se aplicam a uma página estática sem coleta de
  dados — o motivo de cada item está em `docs/QUALIDADE-SOBRE.md`.
- Lighthouse 12 no celular (Edge headless, build de produção): 92 → **99** de desempenho (as fontes bloqueavam a primeira
  pintura e as imagens eram maiores que o celular precisa), acessibilidade/boas práticas/SEO **100**; LCP 1,7 s, CLS 0,059.
- Telas da página capturadas no próprio jogo (título, luta com o Paradoxo e as cópias, o rosto de Olhos Abertos, a
  Marionete, a seleção). As capturas mostraram três problemas do Dante, corrigidos aqui: cópias acinzentadas, a franja
  cobrindo os olhos e a cena de transformação estourada de luz.
- Pendente (fora do alcance do código): Search Console com a conta do dono; testar no Safari do iPhone e no Samsung
  Internet.

## v3.27.0 — Do Seu Jeito

- Versão: `VERSION` 3.26.1 → **3.27.0** (package.json/lock junto).
- Pedido: "faça o menu melhor, volume com barra arrastável (slide) e opções de quais volumes vai mexer; toda a área de
  menu pode ser repensada para ficar mais fácil e intuitiva" e "a parte de Jogo fan made pode ser menor — Jogo Fan Made
  por romavitordev inspirado em Ordem Paranormal".
- Canais de volume: GERAL, EFEITOS DA LUTA, MENUS e CARGA DE PODER. Não há canal de MÚSICA porque o jogo ainda não tem
  música (§71 do TODO) — entra quando a música existir; as falas são só texto.
- Conferido no preview: arrastar com mouse (efeitos 49%) e com toque no modo celular (geral 40%), ◀ ▶ do teclado
  (menus 100 → 80), mudo pelo número, qualidade gráfica trocando na hora (pixel ratio e sombras), salvo no navegador;
  layout no PC e no celular deitado (rolagem, botões de canto do toque fora do painel).
- Verificações: `check-roster`, `npm test` (41), `npm run build`.

## v3.26.1 — Celular Mais Leve

- Versão: `VERSION` 3.26.0 → **3.26.1** (package.json/lock junto).
- Pedidos: "pegue e faça as mais simples [do TODO] e em seguida dê push" e, no meio, "o jogo está injogável em
  qualquer celular, trava muito" — o celular virou a prioridade; das simples entrou a correção do erro da galeria.
- **Diagnóstico** (medido no preview): numa luta, 801 texturas e 1415 geometrias na GPU, e as texturas cresciam ~35
  por luta. Rastreado (gancho no `needsUpdate` das texturas): a textura de ossos dos esqueletos, criada a cada cópia de
  modelo e nunca liberada. Lógica do jogo leve (0,7 ms por passo) e ~84 chamadas de desenho: o gargalo do celular é a
  GPU — resolução dobrada, antialias, sombras suaves de 2048 e as luzes pontuais em todo pixel do material toon.
- **Feito:** a liberação dos esqueletos (texturas estáveis em ~260 em seis lutas seguidas), as texturas pintadas
  compartilhadas e a QUALIDADE GRÁFICA com o automático (baixa no celular). Conferido no preview no modo celular:
  baixa automática, pixel ratio 1, sem sombras, 1 luz, 60 quadros desenhados por segundo.
- **Não mexido de propósito:** a quantidade de partículas — os efeitos sorteiam com o mesmo `Math.random` com semente
  do online; cortar partículas só de um lado dessincronizaria a luta em rede.
- **Ainda falta testar** num celular de verdade (o preview não simula a GPU do celular). Próximos passos se ainda pesar:
  carregar os modelos sob demanda e comprimir os `.glb` (§76.5).
- TODO: §23.5 com os modelos que ainda não passaram pela técnica nova (23 lutadores, 3 formas, 3 invocações); a versão
  instalável saiu do adendo (já feita na v3.25.0); a QUALIDADE GRÁFICA saiu do §76.5.

## v3.26.0 — Olhos Abertos

- Versão: `VERSION` 3.25.1 → **3.26.0** (package.json/lock junto).
- Pedidos: "Dante, quando usar o Trinitá na forma normal, pode deixar os clones andarem e baterem no inimigo, assim
  como outras invocações; a Marionete poderá usar ataques de longa distância se for invocada quando o Dante estiver
  transformado"; depois "quero uma transformação canônica pra ele, uma boa transformação com um kit de habilidades
  melhoradas" (aprovado: Olhos Abertos com o kit proposto) e "pode melhorar o modelo dele e da Marionete também?".
- **Cânone** (wiki "Dante" e "A Marionete", lidas de novo — as referências locais se perderam com a pasta antiga):
  - em Calamidade o Dante fica de olhos fechados e sem as tatuagens à mostra; "ao abrir seus olhos [...] as tatuagens
    reaparecem, seus olhos se tornam completamente pretos e duas faixas surgem [...] orelhas levemente pontudas —
    bastante similar à de um Luzidio";
  - o Trinitá aprimorado ("clones que agem de forma independente [...] trocar a sua posição com qualquer uma das
    cópias"), o Paradoxo e o Eco Espiral "Eco Dolor" estão na lista de rituais de Calamidade;
  - Marcado pela Morte (vantagem contra Morte) é habilidade da ficha.
- **Modelos:** Dante v2 (~47 mil triângulos, um pouco acima do orçamento de 40 mil, como os outros remodelados) e a
  Marionete v2. A forma usa o mesmo .glb com as texturas trocadas.
- **Números:** Paradoxo 16/s (raio 3 m, 5 s, lentidão 0,65; invocações 60/s); Eco 40% de cada golpe 0,35 s depois
  (medido: golpe de 27 → eco de 9 no Kaiser, Morte contra Energia); Trinitá Aprimorado 4 cópias (17% cada), 9 s, troca
  a cada 1,2 s; Decadência 72 (11 m, 6/s por 4 s); Paradiso 110 sem envelhecer; Marcado pela Morte ×0,8; +100 de vida.
- **Ambiente:** a pasta antiga (D:\arena-paranormal) foi apagada e o repositório foi baixado de novo em
  E:\arena paranormal. O cache do npm apontava para D:\npm-cache (não existe mais): o `npm ci` precisou de
  `--cache` em outra pasta. As referências visuais e os .blend que não estavam no git se perderam (o dante.blend é novo).
- Observado: a `gallery.html` já mostrava o erro "Cannot access 'BloodZombie' before initialization" (ciclo de
  imports antigo; o jogo não é afetado) — fica para depois.
- Verificações: `check-roster` (regras novas), `npm test` (41), `npm run build`; a cena da transformação, cada habilidade
  da forma, as cópias, o Paradoxo e a Marionete nova conferidos no preview.

## v3.25.1 — Feito por Fãs

- Versão: `VERSION` 3.25.0 → **3.25.1** (package.json/lock junto).
- Pedido: "deixe um aviso no título que o jogo é fan made e deixe Dalmo como Sangue".
  - aviso na tela de "pressione start", abaixo das origens (some com o menu aberto, para não apertar as 10 opções);
  - Dalmo: no cânone as Manoplas do Colosso são de Energia (ficha de Hexatombe) — no jogo vira tudo Sangue, a pedido do
    usuário; os comentários registram o cânone.
- Verificações: `check-roster`, `npm test` (41), `npm run build` e `npm run moves`; o aviso conferido no preview (desktop
  e 812×375).

## v3.25.0 — Leve a Arena com Você

- Versão: `VERSION` 3.24.1 → **3.25.0** (package.json/lock junto).
- **Download** (pedido: "um botão no menu principal que leva pra uma página explicando como o jogo funciona, opção de
  download para jogar em executável sem ser web, isso pra celular e pc, dois diferentes"):
  - página `sobre.html` com o "voltar ao jogo"; o TODO adiava a versão instalável, mas o pedido trouxe agora;
  - **PC:** Electron 33 + electron-builder 25 (instalador NSIS, ~95 MB, sem assinatura de código: o Windows mostra o
    aviso "Executar assim mesmo", explicado na página). Gerado e aberto aqui: menu, modelos, a página e o voltar
    funcionando dentro do app. No Windows sem modo desenvolvedor o electron-builder falha ao extrair o `winCodeSign`
    (links simbólicos do macOS) — extraído à mão no cache (`winCodeSign-2.6.0`);
  - **Android:** Capacitor 6; sem Java/Android SDK nesta máquina, o APK só é gerado no GitHub Actions
    (`release-apps.yml`). É o APK de debug (instala com "fontes desconhecidas"); para a Play Store faltaria uma chave
    de assinatura de release;
  - **iPhone:** fora da App Store não dá para instalar — a página manda jogar pelo site;
  - os botões apontam para `releases/latest/download/...`: dão 404 até a primeira release dos apps existir. **Para
    publicar:** depois do push, criar e enviar a tag `v3.25.0`; o workflow gera os dois arquivos e a release (com as
    notas desta versão).
- **Pergunta do usuário** ("por que essa última versão não teve changelog?"): a 3.24.1 tinha a entrada em `version.js`
  e no site publicado (conferido no bundle em produção); provavelmente o navegador ainda estava com a versão anterior
  em cache. A partir desta versão as notas também saem na release do GitHub.
- Verificações: `check-roster`, `npm test` (41) e `npm run build`; o menu (desktop e 812×375) e a página (375 px, sem
  rolagem lateral) conferidos no preview; o `.exe` instalado e testado por CDP.

## v3.24.1 — Último Sacrifício

- Versão: `VERSION` 3.24.0 → **3.24.1** (package.json/lock junto).
- **Cristopher** (pedidos: o especial "Por você, Filho!"; a Transformação "Último Sacrifício": "perde vida com o tempo,
  de pouco em pouco, mas ganha mais força física com seu instinto protetor"; depois "uns 3-5 de vida em troca de mais
  força"; e por fim "quanto menos vida, mais força — analise o quanto aumentar para quanto de vida"):
  - curva: entra com ≤ 35% da vida (~525) a ×1,25; em linha reta até ×1,8 perto de zero (com ~17%, ×1,52); medido no
    preview: o jab vai de 22 para 28 / 34 / 39;
  - perda: começa em 3/s e sobe até 5/s em 40 s (medido: ~3,5/s nos primeiros 20 s, ~4,8/s depois); para em 1 de vida —
    o sacrifício leva ao pico de força, mas o golpe final é sempre do adversário; o Levanta, Grandão! repõe 80;
  - vale só para a força física (socos, chutes, o mergulho, o suplex e o carro); o especial fica de fora.
- **TODO revisado** (pedido: "veja quais outras upds tem no todo para resolver"): 751 itens abertos, muitos defasados
  (o documento ainda dizia v3.10.0). Desta lista entraram os rápidos: volume, efeitos de tela reduzidos (as falas são
  só texto, então não há volume de falas), o cabo do Anfitrião e as checagens novas do `check-roster`. Continuam
  abertos, entre outros: a tradução das falas/golpes/descrições para os 13 idiomas, carregar sob demanda e comprimir os
  `.glb`, qualidade gráfica, a Máscara das Pessoas nas Sombras do Joui, a referência visual da Aghata, idles próprios,
  o `npm run balance`, o teste automático dos kits e os modos (Torre: modificadores/recompensas; Torneio online).
- Verificações: `check-roster` (com as regras novas), `npm test` (41) e `npm run build`; Opções, efeitos reduzidos, o
  cabo e a transformação conferidos no preview.

## v3.24.0 — Retroceder Nunca

- Versão: `VERSION` 3.23.1 → **3.24.0** (package.json/lock junto). O especial do Cristino ("Odeio Gente Barulhenta") já
  foi no commit do usuário "upd cristino".
- **Cristopher "Cris" Cohen** (pedido: "pesquise sobre Christopher Cohen"; kit aprovado com o elemento **Sangue**):
  - grafia oficial **Cristopher** (sem h; "Christopher" só na ficha do LJoga e na graphic novel); já estava no banco de
    lore, sem id; não tem afinidade no cânone — Sangue escolhido pelo usuário;
  - referências: wiki (arte promocional de OSNF, Desconjuração, graphic novel, miniatura) e Pinterest pelo Chrome do
    usuário; a wiki não lista arsenal — ele luta de punhos (a miniatura);
  - kit: Pancadaria de Dublê (fecha no chute giratório); □ Cena de Ação (`dashStrike` pelo □ de habilidade); Suplex
    de Dublê (`arenaGrab`); Direção Avançada (`stuntCar`, 78, quebra a defesa); Levanta, Grandão! (`healOverTime` 80);
    A Muralha (`heavyProtection`, −30% de dano, 3 golpes); passivas `thickSkin` + `heavyHand`; especial Retroceder
    Nunca, Render-se Jamais (`cinematicCombo`, 250); Transformação O Protetor (`awakenMode`: ×1,2 de dano, −20% de dano
    recebido, armadura a cada 3 s, 40% do empurrão, 3 de vida por segundo);
  - vida 1500 como todo o elenco humano; ~37 mil triângulos;
  - aprendido no caminho: o metaball negativo alcança bem além do próprio raio (cascas finas não funcionam por
    subtração) — o cabelo e a regata saíram melhor como cópia da malha do corpo (`clothe`).
- Verificações: `check-roster` (702 confrontos com falas + regras do Cristopher), `npm test` (41) e `npm run build`;
  todas as habilidades, o especial e a transformação executados no preview sem erro.

## v3.23.1 — Os Mesmos Rituais

- Versão: `VERSION` 3.23.0 → **3.23.1** (package.json/lock junto). A 3.22.0 e a 3.23.0 continuam sem commit.
- **Rituais padronizados** (pedido: "o Decadenza do Dante é de um jeito e o do Guizo é de outro, veja se acontece com
  outros golpes e deixe-os nas suas versões mais atualizadas"):
  - auditoria de todo o elenco e das formas pelo nome do ritual; divergências encontradas e a versão escolhida (a mais
    nova pelo `git log`): Decadência (espirais, v3.16), Embaralhar (`shuffle`, v3.16), Cicatrização (`agingHeal`, v3.16),
    Velocidade Mortal (`deadlySpeedTrail`, v3.16/v3.19), Amaldiçoar Arma com Sangue (números do Guizo, v3.16);
  - ficaram como estão, por serem da mesma versão e terem mecânicas próprias: o Teletransporte do Kian (`blink`) e o
    da Gal (`sparkTeleport`); Envelhecimento Localizado, Olhar do Desespero, Levitação e Controle Mental já eram iguais;
  - a Cicatrização só deixa grisalho quem tem a peça `hair` (o Guizo); no Dante e no Xande ela cura sem isso;
  - o Dante agora tem duas habilidades do tipo `decadence` (o □ Decadenza e a Destruição Temporal "Rotura").
- **Juan e Deus da Morte remodelados** (pedido: "os dois precisam de um remodel com a qualidade do Cristino"):
  - Juan: referências locais `Referencias visuais/Personagens/Juan Henri`; ~36 mil triângulos (o antigo tinha 29 mil);
    os acessórios em código (faca, braço de sangue, capuz erguido, olho vermelho) continuam no mesmo lugar;
  - Deus da Morte: referências da wiki "O Deus da Morte" (Livro de Regras, miniatura e cena de O Segredo na Floresta);
    mesmo esqueleto (~3,9 m); ~43 mil triângulos (o antigo tinha 37 mil); as texturas `lodo_tendon`/`lodo_chest`
    deixaram de ser usadas por ele;
  - corrigido no caminho: o contorno preto engolia as peças finas (grampos, franja) — material `fine_*` sem contorno.
- **Peixeira do Cristino** (pedido: "ele devia usar uma peixeira, uma espécie de machete brasileiro nordestino").
- Verificações: `check-roster` (com a regra nova), `npm test` (41) e `npm run build`; os três modelos conferidos no
  preview do jogo e as habilidades trocadas executadas sem erro.

## v3.23.0 — O Cangaceiro

- Versão: `VERSION` 3.22.0 → **3.23.0** (package.json/lock junto). A 3.22.0 continua sem commit; esta versão vai por cima.
- **Cristino** (pedido: "criar um novo personagem para testar a skill de modelagem"; referências: wiki "Cristino" — artes
  de frente, de costas, concept, Desertor, lampião, pingente, espingarda — e fan arts do Pinterest pelo Chrome do usuário,
  só para conferir leitura; equipe escolhida pelo usuário: **Transtornados**, página 2):
  - não existia em nenhuma documentação do projeto; a ficha alternativa dos Arquivos Secretos (Pacote 01) é paga e não
    está na wiki;
  - kit pelo cânone: Peixeira; Espingarda Socadeira (7 × 13, recarga 3,2 s, detona os lampiões em cadeia); Lampião
    Explosivo (55 + fogo 16/s por 5 s); Trilha de Lampiões (até 3, estouram a 1 m: 42 + fogo); Corda do Telhado
    (`teleportBehind` com `rope`); Decepar (60, sangra 6/s por 4 s, ×1,5 em alvo atordoado/agarrado/puxado); passiva
    Couro Curtido (`thickSkin` 0,7/0,7); especial Um, Dois, Três (`lanternCount`, 250 dividido 18/18/18/46%);
  - Transformação Tocado pela Coroa (`maskTransform` genérico, `cast_up`, vermelho) → **Cristino Desertor**: rifle
    3 × 26 sem a recarga longa, lampiões maiores, Corda e Decepar 25% mais rápidos, `precognition` (a Intenção),
    especial 300, +80 de vida;
  - vida 1500 como todo o elenco humano;
  - modelo: Builder (pesos do esqueleto) + escultura por metaballs em `sculpt_lib.py`, usada no cabelo, bigode, lenço,
    bolsa, copa do chapéu e calça bufante; ~45 mil triângulos (Jae 49 mil, Dalmo 38 mil);
  - corrigido no caminho: `irisR` no `eye()` é o raio da íris, não a cor do olho direito (o olho cego é pintado por cima);
    os rabiscos do Desertor só vão nas malhas com esqueleto e material toon (a chama do lampião é `MeshBasicMaterial`
    e quebrava o render).
- **Carniçal refeito do zero** (pedido; referências: arte do livro de regras e miniatura de O Segredo na Floresta; o
  usuário corrigiu: "não tem coroa de espinhos, é um crânio tomado por lodo" e "parece formas geométricas coladas"):
  - técnica nova: metaballs fundidos (negativos cavam órbitas e o topo do crânio), suavização, estrias por deslocamento,
    decimação e cor por vértice; ~18 mil triângulos (acima dos 5–15 mil sugeridos: as estrias precisam de geometria,
    porque o toon do jogo não usa normal map);
  - `npc_carnical.py` continua no `build.mjs` (é ele que gera o modelo novo); fonte `tools/blender/fonte/carnical.blend`;
  - `npcRig.js` liga `vertexColors` só em malha com `COLOR_0` (os outros NPCs não têm: conferido nos .glb).
- O Blender MCP conectou, mas sem Blender aberto com o addon; os modelos foram gerados pelo Blender do projeto em modo
  background (o mesmo `bpy`), com renders de conferência em 4 vistas e testes no preview do jogo.
- Verificações: `node tools/check-roster.mjs` (650 confrontos com falas + regras do Cristino), `npm test` (41) e
  `npm run build`.

## v3.22.0 — Do Outro Lado

- Versão: `VERSION` 3.21.0 → **3.22.0**. Parte do código já tinha ido no commit "upd pela metade" (4e64b97); esta
  versão fecha o pacote (verificações, changelogs, `.gitignore`).

- **Vida** (pedidos: "todos com a mesma vida 1500, sem mostrar o número"; "vida pesada não terá mais"; "os únicos com
  vida a mais serão os do Outro Lado — relíquias e futuramente criaturas"; "o tempo de round tem que caber na vida"):
  - `COMBAT.maxHealth` 1500. Saíram todos os `stats.maxHealth` do elenco humano (Lírio, Dalmo, Balu, Aguiar, Jae etc.).
  - Portadores 1800: O Diabo, Magistrada, Estrangeiro e Amigo. Ferreiro e Arnaldo só transformados:
    - Deus da Morte: máximo 1800, ergue-se com 1500 (`formHealth`);
    - Anfitrião: máximo 1800, `bonusHealth` 300.
  - Portador do Trono: máximo 2100 (O Diabo com `bonusHealth` 300). Demais formas: 1500 + o bônus da transformação.
  - O HUD não mostra mais o número (`.num` removido); o `HABILIDADES.md` também não.
  - Round: `roundTime` e `SETTINGS.timer` 150; `TIMER_OPTIONS` [45, 90, 120, 150, 180, ∞]. Um valor salvo antigo volta
    para 150.
  - A passiva Sangue de Ferro do Lírio virou só a marca do cânone.
- **Barras de vida**:
  - acabou a barra de chefe centralizada (`def.boss` removido do Deus da Morte); a da Marionete continua, porque é
    invocação;
  - `def.hpBar.style` → classes `.hb-blood`, `.hb-knowledge`, `.hb-signal`, `.hb-ink`, `.hb-death` e `.hb-energy`, com
    animação CSS; a vida baixa pulsa.
- **Mananciais** (wiki "Manancial": filhos do Ferreiro, salas brancas da Caverna, Símbolo Espiral):
  - `summonMananciais`: 3 `DanteClone` com o modelo `manancial`, animações `man_idle`/`man_run`/`man_scratch`/
    `man_grab`/`man_lunge`, 80 de vida, 10 s;
  - `onSlain`: toca a sirene (`siren`), escurece a tela e devolve 10 de sanidade ao Ferreiro.
- **O Carniçal** (wiki "Carniçal Preto da Morte"):
  - `npc_carnical.py`: corpo de Lodo em tendões, crânio apodrecido aberto e a espiral vermelha emissiva;
  - `Carnical` estende `BloodZombie` (claw, slam com knockback 7, bite como salto com derrubada, hypno que paralisa 1 s);
  - Corpo Fechado: imune a projéteis de bala (`isBullet`);
  - Instinto Mortal: abaixo de 50% fica 1,35× mais rápido e com recargas ×0,6;
  - um por vez, 380 de vida, 18 s.
- **Bichos da ilha** (wiki "Javalis Infectados" e os Cachorros Selvagens Infectados):
  - `npc_bicho_lib.py`: quadrúpedes de carne derretida, costelas, veias marrons, tinta escorrendo dos olhos e presas;
  - `InkBeast` estende `Marionette`: galope em diagonal, tremor e derrete numa poça ao morrer;
  - javali 170 (gore + charge que derruba), cão 80 (bite + pounce); matilhas sorteadas, 12 s.
- **Diabo**: hordas do O Diabo `[['weak'], ['weak', 'weak']]`; do Portador do Trono `[['weak', 'strong'], ['weak',
  'strong', 'weak']]`.
- **Jae**: o buff `veil` com `noLock`, usando `Fighter.untrackable()`:
  - os especiais de `STICKY_SPECIALS` erram com `whiffSpecial('hidden')`;
  - a bala curva e os projéteis teleguiados não a seguem.
- Testado:
  - Mananciais 62 de dano em 4 s, sirene e +10 de sanidade;
  - O Diabo sempre "ww" e o Portador do Trono "wSw";
  - Carniçal só 1, imune a tiro, Instinto Mortal ativa, 82 de dano em 5 s;
  - bichos 44 de dano em 5 s;
  - especial do Amigo contra a Jae no Shhh: erra; sem o Shhh: 206;
  - CPU × CPU sem erros.

## v3.21.0 — Quando o Sino Tocar

- Versão: `VERSION` 3.20.0 → **3.21.0**.

- **Amigo Imaginário: modelo, animações e golpes únicos** (pedido: "melhore o modelo do amigo imaginário, crie os golpes únicos
  dele, animações").
  - Modelo (`char_amigo.py`, referências: miniatura de perfil e a arte de frente da wiki). O capuz deixou de ser um tubo
    reto: virou um bulbo que cai em visor sobre o rosto, com bico pontudo e pregas, e se funde aos ombros caídos. A borda do
    rosto tem dentes de pano pendurados, inclusive na testa. Os espinhos de cone viraram BARBATANAS de pano: 5 no capuz e
    5 nas costas, diminuindo, e 3 de cada lado do capuz. O manto ganhou pregas e uma cauda que arrasta para trás, além de
    9 fitas que escorrem das costas até o chão. Na frente aparece o lado de baixo fibroso (tendões verticais e costelas
    em `sinew_amigo`). São 12 tentáculos, com as pontas enroladas, mangas rasgadas no cotovelo e garras longas e curvas.
    As mãos mudaram para o material das garras, porque com `skin` ficavam claras demais.
  - O JORRO de tinta (`def.inkStream`, `Fighter.updateInkStream`): dois cilindros ondulantes, presos ao `rig.root`, vão do
    socket `mouth` até o chão, com uma poça quando alcançam o chão. Somem em KO, derrubado ou invisível.
  - Animações `ai_*` (`charClips.js`): desliza em vez de correr, garras altas em diagonal (espelhadas por `mir`), chicote
    de corpo inteiro, dez garras, rasgar o quadro (cruza alto e rasga para fora), erguer, esmagar, desabar, arremesso do
    tentáculo, apontar, derramar (curva o capuz sobre a vítima), o sino (braços abertos, tremendo a cada badalada),
    dissolver, defesa de braços cruzados, carga e frenesi. O `anims` do Amigo remapeia point, gaze e breath para elas.
  - Golpes:
    - os chicotes (○ 3, ↑, trás, lado) fazem um `inkTentacle` sair do chão até o alvo (`s.tentacle`), e todo acerto
      espirra tinta (`impactFx: 'ink'`; os finalizadores também deixam poça);
    - □ com corda de tentáculo (`rope` + `ropeColor`/`ropeThick`) e a ponta `inkClaw`;
    - agarrão próprio: garras + `ai_tear`, com o finalizador `ink`.
  - Habilidades (`amigoPowers.js`):
    - **Derreter** (`inkMelt`): investida curta e agarrão de frente (110°), a tinta escorre por 0,9 s em 4 pulsos
      (44, sem defesa) e solta com `meltedFace` (5 s, 6/s, lento 0,85, fraco 0,9);
    - **Tentáculos que Prendem** (`inkTentacles`): poça de aviso debaixo do alvo (0,55 s), depois 4 tentáculos que se
      enrolam; preso por 1,3 s (32);
    - **O Sino** (`bellToll`): sino fantasma (`ghostBell`), 3 badaladas com ondas de 6 m (6 + 6 + 14, sem defesa); na
      última, atordoa (0,9 s) e aplica `bellDazed`, vulnerável ×1,2 por 4 s;
    - **Dissolver** (`inkDissolve`): o `rig.root` achata numa poça, invulnerável por 1,45 s, cura 90 e se refaz com um
      respingo (24 em 2,2 m).
  - Especial **Todo Mundo Vai Morrer** (`inkRequiem`):
    - aviso 0,6 s;
    - badalada, e 5 tentáculos erguem a vítima a 0,85 m;
    - desliza e dá 3 garras;
    - derrama tinta em 2 pulsos;
    - última badalada e o tentáculo bate a vítima no chão: `launch` + `lowLaunch`, com `meltedFace` de 4 s.
  - Testado:
    - Derreter 39 no Xande, com `meltedFace`;
    - Tentáculos 32, preso;
    - O Sino 25, com `bellDazed`;
    - Dissolver curou 88 e a escala voltou a 1;
    - especial 212, vítima derrubada;
    - combo com o tentáculo saindo do chão;
    - □ puxa.
  - CPU × CPU (10 lutas contra 5 do elenco): sem erros, com todos os golpes usados.

## v3.20.0 — O Amigo Imaginário

- Versão: `VERSION` 3.19.1 → **3.20.0**.

- **O Amigo Imaginário** (pedido: "comece a fazer o amigo imaginário de segredo na ilha"; elemento Tinta, marrom).
  Wiki "Amigo Imaginário" (arte da cinematic do corpo e a miniatura de perfil): 2 m, curvado para a frente, coluna
  retorcida com espinhos, capuz enorme e pontudo fundido ao corpo e rasgado em tiras até o chão, tentáculos negros,
  braços secos e escuros de garras, sem rosto (o buraco de onde escorre a tinta marrom).
  - Modelo `char_amigo.py`: capuz em `grid` que se projeta para a frente como um bico e, embaixo, se FUNDE aos ombros
    (a primeira versão deixava o capuz solto e um buraco no alto do manto); a borda do rosto em dentes de pano; o
    material do rosto escuro (sem textura ficava branco dentro do capuz); fios de tinta pendurados do rosto
    (`ink_amigo`) + `drips` no socket da boca em código; fileira de espinhos da nuca pelas costas; manto até o chão
    com a barra recortada em pontas; 40 tiras e 9 tentáculos pelo chão; braços com garras. Clip `ai_idle` (curvado).
  - Kit (elemento `tinta`): garras (`db_*`) e chicotes de tentáculo (`wave_punch`, 3,8 m); □ "Tentáculo" (`chainHook`
    que prende e puxa — o Agarrão da wiki); Derreter (`deathTouch`); Tentáculos que Prendem (`veinChains`); O Sino
    (`fearGaze` em 360°, 6 m); Dissolver (`healOverTime` 90); especial Todo Mundo Vai Morrer (`cinematicCombo`
    com `approach: 'chain'`); despertar Frenesi de Sangue (`awakenMode`: +20%, 1,3× velocidade, sangramento);
    passiva `lifesteal` 0,06. Vida 1100, tamanho 1,15, velocidade 7,0 (o Lírio continua o mais lento: 6,9).
  - Testado em luta: Derreter 57, Tentáculos 32, Dissolver cura 90, O Sino atordoa até quem está atrás, especial 216,
    Frenesi ativa. Falas: aberturas sussurradas ("o sino ecoa de dentro da criatura"), `VICTORY_AMIGO` com todo o
    elenco, vida baixa / especial / reação.
  - Agarrão: o do Diabo (garras). Os Portadores agora têm 6 (página 2: Mascarados + Portadores = 12 cartões).

## v3.19.1 — Transmissão e Tortura Mental

- Versão: `VERSION` 3.19.0 → **3.19.1**.

- **Elementos** (pedido: "Estrangeiro é do elemento de Transmissão (verde) e o Amigo Imaginário é de Tinta
  (marrom)"): `ELEMENTS.transmissao` e `ELEMENTS.tinta`. Fora do ciclo `BEATS` (Sangue > Conhecimento > Energia >
  Morte), então `elementMultiplier` devolve 1 contra eles. Todos os lugares que leem `ELEMENTS[...]` (HUD, seleção,
  lista de golpes, assistências, a cor do Fighter) já tinham reserva. O título mostra 7 losangos agora.
- **Estrangeiro** (pedidos: "rever os ataques do estrangeiro, melhorar a ultimate dele assim como ele faz com Xande no
  final de SDOL" e, corrigindo a primeira versão, "ele não abduz o Xande, ele o tortura fazendo se bater, o paralisa,
  controla seus movimentos"; "a abdução pode ser só mais um ataque, menos forte"). Wiki "Alexandre": "torturado pelo
  Estrangeiro e derretido pelo ser, perdendo todas as suas memórias".
  - Especial `mindTorture` "Tortura Mental" (`specials/mindTorture.js`): aviso de 0,75 s (sigilo verde debaixo do
    alvo; esquiva desvia; de frente defendendo → `trySpecialBlock`), o alvo TRAVA no chão (`stagger`) com fios de
    sinal (raios) da mão dele até cabeça/cotovelos/joelhos, três AUTOGOLPES com os próprios golpes do alvo
    (`melee.strikes[0..2]`, 15% cada, impacto na cabeça), `forced_kneel` (clip novo), APAGAR MEMÓRIA (recargas das
    habilidades no máximo × `sp.forget`, sanidade 0) e, depois de flutuar até a vítima, o TOQUE SUTIL (55%, lança
    baixo). 250 no total. Testado contra o Xande: 37/37/33 + 111 = 218, todas as recargas cheias, sanidade 1.
  - Habilidade `abductBeam` "Abdução" (R2 + △, 25 de custo, recarga 14 s, 40 de dano): círculo de aviso de 0,7 s; quem
    ficou dentro é ERGUIDO (`launch` alto, 16 de dano) e, 0,65 s depois, CRAVADO no chão (`spike`, 24). Testado: sobe
    2,3 m e cai derrubado.
  - Elemento `transmissao` em tudo; golpe novo "Pulso de Sinal" (3º da sequência, `wave_punch`, 3,6 m).
- **Menu** (pedido: "um personagem de cada equipe no lugar dos que estão no menu"): `titleStage` LINEUP era Aghata,
  Kaiser, Arthur, Joui e Gal (4 da Ordo + 1 Escripta) → Xande (Os Cinco), Kian (Escriptas), Arthur (Ordo, no centro),
  Jae (Mascarados) e O Diabo (Portadores).
- **Amigo Imaginário**: não fazer ainda (o usuário avisa); anotado no TODO com o elemento Tinta e o kit da wiki.
- **Conferência dos pedidos anteriores** (pedido: "conferir o que te pedi"): Dalmo Energia; Mascarados (Aguiar, Jae,
  Juan Sangue; Kemi Morte; Labirinto Energia); Diabo canônico com a transformação no Portador do Trono; Juan Ódio do
  Diabo → Portador do Trono; Magistrada (Máscaras, golpes novos, teleporte dourado, esfera); Guizo sorteando ET /
  bombado / velho; Gal e Guizo com a mesma Velocidade Mortal; Estrangeiro nos Portadores — tudo conferido no código.

## v3.19.0 — O Diabo, o Estrangeiro e as Máscaras

- Versão: `VERSION` 3.18.0 → **3.19.0**.

- **O Estrangeiro** (decisão do usuário: o Estrangeiro e o Amigo Imaginário entram nos Portadores mesmo sem portar
  Relíquia). Wiki "Estrangeiro" (arte do Livro de Regras): 2,5 m, máscara cinza de olhos verdes com a divisão, fios
  da máscara ao corpo, capa verde até o chão com ombreiras, roupa metálica esverdeada com detalhes pretos, manto que
  cobre as pernas, braços longos de pele cinza com braceletes e cinco garras. `char_estrangeiro.py` (Builder altura
  1,2; olhos e as formas do peito em material emissivo). Kit (Conhecimento — a ficha antes de Tenebris): garras nas
  animações do Diabo (`db_*`), □ `mindSigil` verde "Rajada Psíquica", Comandar (`mindControl`), Oblívio
  (`shadowVeil`), Aparição (`teleportBehind` `vanishFx: 'signal'`), Toque Sutil (`deathTouch`), especial Abdução
  (`cinematicCombo`), despertar Incubar (`awakenMode`), passiva `mindRead`. Falas completas e pares com Xande, Lírio
  e Guizo.
- **O Diabo canônico** (pedido: "o diabo não parece o diabo de Ordem Paranormal e sim a fusão dele com o Henri"):
  modelo novo `o_diabo.glb` pela miniatura que o usuário mandou (pele vermelha, chifres anelados curvados para trás,
  orelhas pontudas, sorriso de dentes finos, manto preto de capuz com frisos vermelhos, mangas largas, garras,
  pés de garras; o manto com abas sobrepostas para não mostrar as pernas). `o_diabo.awakening`: `awakenMode` Coroa de
  Espinhos → `devilPact` (Renascimento) para a forma `diabo` (o Portador do Trono, +150). O tamanho volta ao padrão.
  O Juan mantém Ódio do Diabo → Portador do Trono.
- **Magistrada**:
  - "Chamar as Máscaras" (pedido: "deve chamar as máscaras... pesquise sobre Nathaniel"; wiki "Seita das
    Máscaras" / "Nathaniel": túnicas brancas com partes pretas, corda de forca, cada máscara diferente — a do
    Nathaniel branca com o coração dourado invertido, estrelas de quatro pontas e lágrimas pretas). Habilidade
    `summonMasks` (△ → □, 35 de custo, recarga 24 s): 3 `DanteClone` com o modelo da Magistrada repintado
    (`restyle`), sem a bengala, subindo da sombra (`rise`), 70 de vida cada, socos e empurrões de sombra, 10 s.
    `DanteClone` ganhou `o` (`restyle`, `setup`, `strikes`, `hp`, `damageMult`, `element`, `rise`, `model`).
  - Físico refeito (pedido: os ataques "podem ser melhores"): no lugar da esgrima teatral do Arnaldo, a bengala
    (`slash_h` / `slash_h_back` / `slash_d` / `slash_finisher`) e a Mão das Sombras (`wave_punch`, 3,4 m); todo acerto
    com `impactFx: 'sigil'`.
  - Prisão das Sombras com `sp.sphere` (nova opção do `cinematicCombo`: esfera escura com anéis e Sigilos dourados
    girando; animada pelo update do especial, porque os tickers do mundo param na cinemática).
  - Teleporte (pedido: "está igual ao do Joui em vermelho"): `shadowDisc` aceita `rim` (a borda era vermelha fixa) e
    `teleportBehind` usa `a.color` + `a.vanishFx` ('sigil': distorção + anel dourado; 'signal': raios verdes).
- **Guizo** (pedido: "transformação aleatória... versão ET, versão bombado e outras"): `maskTransform` aceita
  `sp.randomForms` (sorteia `form`/`formBanner`/`swap`/`tint`; durante a partida em rede o `Math.random` é o sorteio
  com semente). Formas `guizo_bombado` (variante `addGuizoBombadoProps`: corpo ×1,24 de largura, sem a faca; socos do
  Kian ×1,25 de dano e ×1,3 de empurrão, 1100 de vida, `thickSkin`) e `guizo_velho` (referência "Guizo velho":
  cabelo grisalho e bigode; mais lento, □ ×1,35, rituais ×1,25 e recargas ×0,75). Testado: 0,1 → ET, 0,5 → bombado,
  0,9 → velho.
- **Gal** (pedido: "velocidade mortal de gal deve ser igual a do guizo"): `selfBuff` → `deadlySpeedTrail` com os
  mesmos números do Guizo (1,35 de velocidade, 1,25 de ritmo, esquivas de volta, rastros). ⚠ O Xande ainda usa a
  versão simples.
- **Elementos** (pedido: "dalmo é de sangue... pesquise"): a wiki diz Energia para as Manoplas do Colosso (Pressão
  Atmosférica) — o usuário mandou manter Energia. Os Assassinos fazem rituais de sacrifício de Sangue, mas cada um tem
  o seu: Kemi Morte (o rifle é amaldiçoado com Morte), Labirinto Energia, Aguiar/Jae/Juan Sangue. Nada mudou.
- **Revisão dos golpes pela wiki** (pedido: "verifique a documentação de todos os golpes"): script comparando o kit
  de cada um com os rituais/habilidades do `lore/MEMBROS.md`. Quase tudo bate; o que não está na wiki são itens do
  arsenal (granadas, correntes, revólver). Corrigido: Dante "Poça de Lodo" (inventada) → Destruição Temporal "Rotura"
  (`decadence`, cânone); Joui ganha Envelhecimento Localizado "Mateo" (R2 + △, `healOverTime` 80). O Xande está como
  Conhecimento por uma correção antiga; o `MEMBROS.md` diz Sangue, mas a wiki não define elemento para ele (rituais de
  Sangue, Conhecimento e Energia) — mantido. `gen-moves`: `launchHigh` mostrava "undefined" e as variações do □ que
  disparam habilidade também; `HABILIDADES.md` regenerado (agora com O Diabo, a Magistrada e o Estrangeiro).

## v3.18.0 — Portadores das Relíquias

- Versão: `VERSION` 3.17.1 → **3.18.0**.

- **Decisão do usuário**: separar o Diabo do Juan num grupo próprio, "Portadores das Relíquias", com Arnaldo e
  Ferreiro (que MANTÊM as transformações — Anfitrião e Deus da Morte) e, no futuro, a Magistrada, o Estrangeiro e o
  Amigo Imaginário (anotados no TODO). O Juan fica nos Mascarados com DUAS transformações: primeiro o Ódio do Diabo,
  depois, dentro dela, o Portador do Trono (a forma `diabo` de sempre). O Diabo também existe como lutador separado.
- **Equipe**: `TEAM_COLORS['Portadores das Relíquias'] = '#d8cfb8'` (branco-osso: não confunde com o amarelo da Ordo
  nem o vermelho dos Mascarados), `TEAM_SHORT` "Portadores". `ROSTER` termina em `oDiabo, arnaldo, ferreiro`; a seleção
  quebra a página por equipe (página 2: Mascarados + Portadores). Título: "... OS CINCO · MASCARADOS · PORTADORES".
- **O Diabo** (`o_diabo`): reaproveita o kit de `forms/diabo.js` (sem `form`/`baseId`). Como joga a luta inteira (a
  forma entra no fim do round, já ferida): vida padrão (1000, a forma tem 1150) e regeneração menor
  (`every` 6 → 8, `amount` 22 → 16; ferido 3,5 s/34 → 5 s/24). Golpes novos: Bote do Diabo (frente), Recua e Rasga
  (trás, dois acertos, invulnerável no recuo), Garra em Giro (lado) — todos fazem sangrar. Transformação
  `awakenMode` "Coroa de Espinhos": +15% de dano, −12% de dano recebido, todo golpe sangra, 3 de vida/s, cura 12%.
  `GRAB_SCENES.o_diabo = diabo`; diálogos: nome, gancho "um pacto", abertura/resposta, `VICTORY_DIABO` (21 × 2),
  fallback, vida baixa/especial/reação à transformação e o par especial `'juan+o_diabo'` na introdução.
  ⚠ Balanceamento não testado em partidas: valores de partida escolhidos por segurança; ajustar se o usuário pedir.
- **Juan — Ódio do Diabo** (`juan.awakening`: `maskTransform`, `scene: 'hate'`, `form: 'juan_odio'`, +80 de vida):
  cena nova em `maskTransform.js` — close na mão, corta o antebraço (sangue), o sangue sobe pelo braço (emissor),
  aparece `bloodHand` (o `bloodArm(...).fore` do Arthur preso em `eR`) e a faca some, `hood_pull` + `hoodUp` (capuz
  vermelho em código, `juanHood()`), `maskOn` acende o `hateEye` e a cena fica vermelha. Forma `juan_odio`: golpes
  físicos ×1,18, +0,3 de alcance, todos sangram, som de garra, roubo de vida 10% → 14%, velocidade 7,6 → 8,1, ritmo
  normal (attackSpeed 1,0), pinga sangue da mão direita.
- **Dois estágios** (`awakening.chain`): `Fighter.takeDamage` enche a Barra dentro de uma forma se o `awakening` dela
  tiver `chain` (com `fill` multiplicando — 3 no Ódio: ~240 de dano enchem); `canTransform` aceita forma com `chain`;
  `devilPact.canStart(f, sp)` aceita `sp.chain`. O `transform()` mantém o `baseForm` original (Juan), então o fim do
  round volta para o Juan. O trono afunda pelo flag `transformed` em vez de `!f.baseForm` (que agora já existe no 2º
  estágio). Testado: Juan → `juan_odio` (330/1000) → `diabo` (380/1150), `baseForm` = juan.
- **A Magistrada** (pedido "siga com o todo": o próximo Portador do TODO). Pesquisa na wiki ("A Magistrada",
  "Relíquias da Calamidade"): existem só QUATRO Relíquias — Sangue (Diabo), Conhecimento (Magistrada), Energia
  (Anfitrião) e Morte (Deus da Morte). ⚠ O Estrangeiro e o Amigo Imaginário NÃO são portadores no cânone (perguntar ao
  usuário se entram no grupo mesmo assim). Visual da última Magistrada (arte do Livro de Regras): `char_magistrada.py`
  com tronco próprio esguio, camisa branca, luvas pretas e pulseiras douradas, calça cinza-clara, capa marrom até os
  pés com franja e borda dourada, GOLA alta espetada atrás da cabeça (a face de dentro afastada — as duas na mesma
  superfície piscavam em xadrez), tecido branco do pescoço aos joelhos, corda de forca com o nó enrolado, corda na
  cintura, três correntes douradas, tranças. O rosto é a Máscara do Desespero pintada em `face_magistrada` (oval
  branca, três sulcos em folha, fenda de coração invertido, o Símbolo na testa). `bengala()` em `weapons.js` (haste,
  cabo em L dourado, corrente). Kit (Conhecimento): esgrima com a bengala nas animações do Arnaldo, □ `mindSigil`,
  `teleportBehind`, `fearGaze`, `mindControl` (2,5 s), `heavyProtection` (metade do dano por 5 s), `levitation`;
  especial `cinematicCombo` Prisão das Sombras (250); despertar `awakenMode` "Saber Tudo é Perder Tudo"; passiva
  `precognition` (Onipresença). Falas: abertura/resposta, `VICTORY_MAGISTRADA`, pares `kian+magistrada`,
  `joui+magistrada`, `arnaldo+magistrada`. Testado em luta: todas as habilidades rodam sem erro, especial 244 de dano.
- `check-roster`: ordem do elenco nova e o Juan conferindo os dois estágios.

## v3.17.1 — Retoques no elenco II

- Versão: `VERSION` 3.17.0 → **3.17.1**.

- Continuação da análise da v3.17.0 (pedido: "pode seguir com as upds"), agora com Dante, Juan, Erin e Xande.
- **Juan** (`char_juan.py`, arte "juan normal"): o cabelo era uma calota com um rabo em tubo e uma "placa" de franja.
  Agora: 26 mechas da testa até a nuca caindo nas costas (o lado esquerdo pulado), mechas da têmpora direita até o
  ombro, franja desfiada mais comprida sobre o olho esquerdo, meio rabo preso no alto de trás com a amarra vermelha e o
  raspado escuro atrás da orelha esquerda (`on_skull` cola a peça no crânio). Manto: manga direita inteira até o punho
  (abrindo), tiras esfiapadas na barra (`TEAR`) e nas bordas da abertura.
- **Pele do tronco** do Juan e do Diabo: `torso_juan`/`torso_diabo` caíam na categoria CLOTH (sem "skin" no nome) e
  eram tingidas pela luz da arena — ficavam rosadas/desbotadas ao lado dos braços. Renomeadas para `skin_torso_*`
  (texturas e materiais), como já tinha sido feito com o Kian e o Colosso. O `maskTransform` continua achando os
  materiais pelo sufixo `_juan`.
- **Dante** (`char_dante.py`, "dante corpo inteiro desenho"): o xale ficava quase todo atrás; `GAP` 0.13 → 0.075 e
  `cloak_len` com a frente bem mais curta (cobre o peito e para na barriga, os braços saem por baixo). `skin_dante`:
  manchas graúdas irregulares + pontilhado + espirais maiores (de longe lia como pontinhos soltos).
- **Erin** (`char_erin.py`): `hair_back` (tubo aberto) + 14 cones trocados por 24 mechas onduladas do alto da cabeça
  até os ombros, pontas virando para fora, uma em cada quatro no ruivo claro.
- **Xande**: o modelo já segue a descrição da wiki (não há imagens dele na pasta); o cabelo loiro-escuro fica rosado só
  sob a luz roxa do Cemitério. **Kaiser**: já fiel às referências. Sem mudanças nos dois.

## v3.17.0 — Retoques no elenco

- Versão: `VERSION` 3.16.4 → **3.17.0**.

- **Análise dos modelos** (pedido: "analise os modelos que precisam de update, como o da espada do joui"): os scripts
  mais antigos e simples eram Arthur, Aghata, Labirinto, Joui, Xande, Kaiser, Erin, Juan e Dante (90–180 linhas contra
  340–600 dos refeitos). Comparados com a pasta "Referencias visuais": Labirinto, Arthur, Aghata e a katana do Joui eram
  os mais distantes da arte; Kaiser já segue as referências; Xande não tem referência na pasta.
- **Katana do Joui** (`katana()`): `katanaShape(len, width, sori, side)` gera o perfil curvo em duas partes (`ji` aço
  escuro / `ha` fio claro com o hamon ondulado) e a ponta kissaki; tsuba vermelha octogonal com aro e seppa, habaki
  dourado, cabo branco com o ito vermelho em losangos, menuki, fuchi/kashira pretos e borla. `tipLength` 0.92 → 0.93.
  **Bainha** (`scabbard()`): `TubeGeometry` curva achatada, boca, kojiri com tampa, kurigata e o sageo enrolado com a
  laçada. Só visual.
- **Joui** (`char_joui.py`): o capuz caído virou um tubo grande nas costas com a borda vermelha e a costura.
- **Labirinto** (`char_labirinto.py` reescrito, mesmo esquema do Lírio): tronco `TT` magro, robe em `grid` com abertura
  `robe_gap(z)` — V fundo no peito e abas SOBREPOSTAS abaixo (gap negativo + `lap` empurrando a aba de cima para fora),
  dobra do transpasse, farrapos no decote e nos ombros, tiras na barra, saia de retalhos por baixo, mangas de robe que
  alargam até o punho com a barra esfiapada, corda diagonal dando a volta pelas costas + duas voltas na cintura com o
  nó, pernas e pés descalços, orelhas de abano. O elmo `prop_helmetOn` (+ papéis) continua igual. Textura da pele
  `#e2d2c6` com linhas avermelhadas → `#a99f95` com linhas finas escuras.
- **Arthur** (`char_arthur.py`): cabelo em mechas (`hair_pt`) que vão da testa até o COQUE no alto, grisalhas do lado
  direito, laterais soltas até a nuca, mecha na testa; barba `beard_shell` com borda em fios e o queixo em ponta, bigode
  castanho descendo até o cavanhaque; gola grande sobre o colete; suspensórios soltos nas coxas.
- **Aghata** (`char_aghata.py`): saem o colete com capuz e o lenço; entram a jaqueta curta (`leather_jacket`) de gola
  alta com bolsos e mangas até o meio do antebraço, a blusa de gola alta, correntes, luvas (`glove_red`), a flanela
  cáqui (`plaid` redesenhada) com a aba comprida na perna esquerda, jeans azul-petróleo e coturnos com cadarço e sola.
- **Correção dos contornos**: `Fighter.setOpacity` fazia `outline.visible = a > 0.95` em TODOS os contornos, inclusive
  os de props escondidos (`showProp(..., false)`) — o elmo do Labirinto, a `maskSide` do Joui etc. apareciam como
  silhuetas pretas. `rigFromGLB` grava `ol.userData.source` e `setOpacity` só mostra o contorno se a malha de origem e
  todos os pais estiverem visíveis (`shownInRig`).

## v3.16.4 — A Marreta Leonora

- Versão: `VERSION` 3.16.3 → **3.16.4**.

- **Lírio sem barba cheia** (pedido: "só uma barba rala"): `char_lirio.py` perdeu a malha de barba, o bigode e o
  material `beardm`; fica só a barba rala pintada em `face_lirio`. `lirio.glb` reconstruído.
- **Leonora refeita** (`leonora()` em `src/models/weapons.js`, arte da wiki "Marreta de Lírio"): cabeça um pouco mais
  comprida e estreita (R 0.19 → 0.17, L 0.42 → 0.46) com frisos de tábuas; as duas fileiras de espinhos de MADEIRA viraram
  espinhos curtos de METAL cravados nas cintas de ferro; tufo de pelo branco no encaixe do cabo; faixa preta enrolada no
  meio do cabo. Pata dourada e `userData.head` mantidos (só visual, sem mudança de alcance ou dano).

## v3.16.3 — A Escrita

- Versão: `VERSION` 3.16.2 → **3.16.3**.

- **Lírio refeito (referências da wiki: arte de Sinais do Outro Lado, miniatura, arte conceitual).** `char_lirio.py` novo:
  tronco robusto próprio, mangas azuis RASGADAS no cotovelo (farrapos), antebraços com cicatrizes e ataduras, luva com
  pelo e pata dourada (direita) e o pano laranja amarrado com as pontas (esquerda); sobretudo azul-escuro ABERTO e sem
  mangas até a canela, com pelo contínuo na barra, nas bordas, na gola e nas cavas (antes eram "cordas" de pelo);
  ombreiras de couro em camadas nos dois ombros, alças cruzando o peito, cinto com seis bolsinhas e fivela dourada, pata
  dourada, rádio e o colar "Voytek"; joelheiras e caneleiras de couro com tiras, sapatos marrons; cabelo longo jogado
  para trás com volume (mechas que descem da testa até a nuca e caem no ombro, mechas mais escuras, espetos no alto,
  mechas na testa) e a mecha LARANJA; barba rente com costeletas e bigode. `shirt_lirio` desenhada "em pé" (o emblema e a
  gola em V ficavam de cabeça para baixo).
- **Poderes do Kian — A ESCRITA** (`src/combat/kianPowers.js`, passiva `kianScript`): cada golpe físico escreve uma
  marca no adversário (a escrita brilha mais a cada marca); com 5 a escrita DETONA (45 de Conhecimento, não dá para
  defender, atordoa 0,5 s); as marcas somem com 5 s sem marcar. O Impacto Sigilar virou uma ONDA DE ESCRITA (visual
  `scriptWave`, deixa 2 marcas), o Teletransporte sem direção surge do lado dele já socando (34, 1 marca —
  `blink.strike`) e cada pedra da Levitação marca. Calamidade: detona com 4 marcas (60, atordoa 0,7 s).
- **Correção:** o tronco nu do Kian e do Colosso ficava roxo/rosa sob a luz das arenas (o material não era de pele) →
  `skin_torso_kian` / `skin_torso_dalmo`.

## v3.16.2 — Calamidade

- Versão: `VERSION` 3.16.1 → **3.16.2**.
- **Tatuagens do peito do Kian refeitas** (`torso_kian`): duas linhas paralelas de cada lado do pescoço até a clavícula e
  por cima dela até o ombro (seta), o V do ombro ao ESTERNO no meio do peito (antes cruzava baixo demais), a faixa sob o
  peitoral com setas, as diagonais de baixo que fecham o losango no umbigo, a linha do esterno; cada linha com halo de
  brilho; escrita escura em colunas dos dois lados da linha do meio e em fileiras nas clavículas.

- **Kian refeito (pedido do usuário; referências da pasta + miniaturas da wiki "Kian marcado em Desconjuração" e "Kian
  em Calamidade").** `char_kian.py` novo: tronco forte próprio (`TT`), braços com bíceps e antebraço, cabelo curto RENTE
  (como nas referências da pasta), calça cinza-escura, pés descalços com dedos. Texturas novas com brilho (`emissiveMap`):
  `torso_kian` (as linhas douradas dos lados do pescoço, por cima dos ombros com setas, o V até o esterno, a faixa sob o
  peitoral e a linha do abdômen; colunas de escrita escura; peito e gomos sombreados) e `arms_kian` (fileiras de escrita
  clara cobrindo braços, mãos e pés, com anéis dourados). Rosto refeito (`face_desconjurado`): SEM barba fora da Transformação, o sigilo anguloso na testa abaixo do cabelo, o
  traço dourado descendo do olho com o gancho e os três riscos escuros na diagonal (saíram o "KI AN" e a cruz), pele no
  tom do corpo, lábios mais cheios.
- **Transformação do Kian = Desconjuração → CALAMIDADE (pedido do usuário: "a barba cresce e ele fica mais
  poderoso").** Era o despertar Invólucro do Conhecimento (`awakenMode`); agora é `maskTransform` cena `calamity`: concentra, a
  escrita acende, a barba CRESCE (nenhuma → `prop_beard_m` → `prop_beard_f`:
  malha que contorna a mandíbula das costeletas ao queixo, abaixo do lábio, com bigode — a boca continua à mostra), as faixas se enrolam nos
  antebraços (`prop_wraps` com pontas soltas) e a luz dourada explode → forma `forms/kian_calamidade.js` (modelo
  `kian_calamidade`): físico +20% e impossível de defender (`unblockableMelee`, o Invólucro do Conhecimento continua),
  Impacto Sigilar 85, rituais +20%, mais rápido, Inexistir mais pesado, +100 de vida. Agarrão e fala de transformação.
- **Guizo:** pele bronzeada (`#c98d64`, era clara e rosada), cabelo refeito (mechas com volume que descem do topo e
  soltam as pontas, franja em pontas na testa, lados por cima das orelhas, espetos no alto inteiro, raiz preta); ombros arredondados da camiseta (antes quadrados) e manga que abre na barra, gola da camiseta e a gola
  listrada da camisa de baixo aparecendo, barra da calça dobrada em cima do coturno.

## v3.16.1 — Sombras no P1 vs P2

- Versão: `VERSION` 3.16.0 → **3.16.1**.

- **Habilidades que não funcionavam no P1 vs P2 (pedido do usuário: a invisibilidade da Jae).** Levantamento: nenhuma
  habilidade depende de a vítima ser CPU (cegueira, surdez e "perder o rastro" já valiam para humanos: o lutador para de
  se virar sozinho). Os clarões de tela são curtos e de cena (iguais para os dois). O problema era VISUAL — quem vê o
  quê numa tela só:
  - **Cego e surdo legíveis:** névoa escura na cabeça de quem está CEGO e chiado cinza em volta da cabeça de quem está
    SURDO, enquanto durarem (antes só o aviso escrito).
  - **"Shhh..." da Jae por quem olha a tela** (`stealth` no buff; `Fighter.ownerSees/stealthOpacity`): quem controla a
    Jae a vê como silhueta (38%) com um anel no chão na cor do jogador (P1 azul, P2 vermelho); no P1 vs P2 local os dois
    veem a silhueta e o que vale é o efeito em jogo (o adversário não se vira sozinho para ela, emboscada, bônus de
    assassina); contra a CPU continua quase invisível (12%); ONLINE ela some de verdade (6%) só na tela do adversário
    (`world.viewSlot` = lado deste computador — a transparência é só desenho, não mexe na simulação em lockstep).
  - **Câmera não entrega a Jae da CPU:** escondida de quem olha, a câmera enquadra o último lugar em que ela foi vista
    (`Fighter.camPos` → `CameraRig.update`). Só contra a CPU: no online a câmera define a direção do controle e precisa
    ser igual nos dois computadores; no P1 vs P2 a tela é uma só.

## v3.16.0 — Os Cinco gravando

- Versão: `VERSION` 3.15.1 → **3.16.0**.

- **Novo lutador: GUIZO (Guilherme R. Santos, Os Cinco, Morte)** — pedido do usuário com `Referencias visuais/Personagens/
  Guizo` (+ `guizo.txt`). Pesquisa na wiki (Guilherme_Santos, Alexandre): aparência, 9 rituais, habilidades (Eu Já
  Sabia...), arsenal (faca/machete de detalhes dourados), galeria (faca, adagas de Sangue e de Conhecimento, 7 disfarces
  do Distorcer Aparência), relação com o Alexandre (cumprimento secreto — não descrito, então não inventado).
  - **Modelo** `char_guizo.py`: tronco próprio (`TT`), camiseta AHLEVO (textura `shirt_guizo`: ovelha de cabeça para
    baixo, △ X O), camisa listrada (`sleeve_guizo`), fone no pescoço, colete de alças com bolsinhas e o rádio "GUIZO",
    fivela de alienígena dourada, pochete com adesivos e o pano xadrez (`plaid_guizo`), cinto atravessado com frascos,
    saco e a bainha, bolsas na coxa, calça rasgada (`pants_guizo`), coturnos com cadarço branco, mochila com adesivo de
    diabo, corrente, antena e lanterna; cabelo espetado vinho com raiz preta (`prop_hair`). Em código (`props.js`):
    `guizoKnife`, `camcorder` (mão esquerda; no ataque vai para o quadril — `grip.stow: 'hip'`), `etHead`.
  - **Kit** (`characters/guizo.js`): faca (5 golpes, o último com espiral de Morte — `impactFx: 'spiral'`), □ Invadir Mente
    (`mindSigil`, Conhecimento, "OS CINCO!" — o que ele fez no Fummu), △→○ Decadência, △→□ Amaldiçoar Arma com Sangue
    (`curseWeapon`), △+L2 Velocidade Mortal com rastros (`deadlySpeedTrail`, conjunto fixo de 5 rastros; 2 em tela de
    toque), R2+△ Embaralhar (`shuffle`: cópias `HoloCopy` que copiam a pose; `shuffleDodge` em damage.js), R2+×
    Espirais da Perdição (`doomSpirals`), ← + □ Cicatrização (`agingHeal`: cura e envelhece o cabelo), passivas
    Desacelerar Impacto (`slowImpact`) e Eu Já Sabia (`iKnewIt`). Especial Registro do Outro Lado (`cinematicCombo` com
    `copies` em volta do alvo, do lado oposto à câmera, e `outro`). Clipes `idle_guizo`, `film_cam`, `face_wipe`,
    `vic_guizo`.
  - **Transformação** Distorcer Aparência (cena `distort`) → `forms/guizo_et.js`: Conhecimento, faca dourada
    (`mindRead`), Rajada x3, Embaralhar com 4 cópias, Ligação Telepática (`mindLink`).
  - Falas (abertura/resposta, cenas com Xande e Lírio — "Chiquinho" e "Esquisito da Internet" são apelidos da wiki,
    20 vitórias e 20 derrotas, batalha), agarrões `guizo`/`guizo_et`, assistência genérica, `lore/membros.json`,
    `check-roster`. Seleção: Os Cinco = Xande, Guizo, Lírio (página 1 cheia).
  - Testado: combo 113, □ 30, Decadência 55 + decadência, Espirais 10 + lento/−25%, Embaralhar (2 golpes do Kaiser
    em cópias), Velocidade Mortal (rastros), Amaldiçoar (sangramento), Cicatrização 85 + cabelo, especial (3 cópias,
    sem sobras), transformação completa, Ligação Telepática, CPU × CPU sem NaN, ~7 ms/quadro no pior caso.
- **CPU (pergunta do usuário: "a inteligência não devia ser a mesma para todos?").** É a mesma lógica, mas ela ficava sem
  sanidade (só carregava a mais de 9 m) e a chance de habilidade era fixa e baixa — com qualquer personagem quase só
  socava; kits que funcionam sem sanidade (Gal) pareciam mais espertos. Agora: carrega o que falta quando nenhuma
  habilidade pronta cabe na sanidade e há espaço (> 4,5 m, sem ameaça); a chance cresce com a barra cheia
  (`spend`); a habilidade escolhida no meio de um combo vale por 1,6 s (era 0,9); chance base maior em todos os níveis.
  Tipos do Guizo nas listas da CPU (`SELF_TYPES`, `ACTIVE_BUFF_TYPES`, cura como `healOverTime`).
- **Correção:** a cena de abertura `'xande+lirio'` nunca aparecia (as chaves são em ordem alfabética) → `'lirio+xande'`.

- **Ferreiro refeito (pedido do usuário).** Referências da galeria da wiki (Portrait_Ferreiro, miniaturas de O Segredo
  na Floresta, arte dos Luzidios no Livro de Regras, capa do ep. 10, graphic novel) + a descrição da wiki. Modelo novo
  `tools/blender/char_ferreiro.py`: tronco em V próprio (`TT`, mesmo esquema do Dalmo), braços enormes com bíceps,
  cotovelo estreito e antebraço de ferreiro, inteiros com as queimaduras (textura `arms_luzidio` refeita: placas
  marrom-avermelhadas com contorno escuro, mais densas no antebraço); braceletes largos e lisos com bordas; peitoral de
  placa com decote, vinco e bordas grossas + 3 lâminas na barriga; alças de couro por cima dos ombros (o "avental"),
  rebites; pano vermelho (faixa na cintura + abas na frente e atrás) com duas correntes penduradas e uma em volta;
  calça marrom mais grossa, faixas abaixo do joelho, caneleira segmentada, joelheira, meia preta e chinela com tiras;
  orelhas pontudas longas; cabelo branco penteado para trás com topete (mechas da testa até a nuca); barba longa e
  pontuda até o peito com mechas e bigode caído (material `fur_white`). Saíram as ombreiras e a saia com tachas.
- `src/dev/lineup.js`: opção `size` (enquadra personagens grandes).

## v3.15.1 — Aí sim, neném!

- Versão: `VERSION` 3.15.0 → **3.15.1**.

- **"Aí Sim, Neném!" com o choque dos punhos (pedido do usuário).** Clipe novo `fist_clang` (abre os braços e bate um
  punho no outro na frente do peito, duas vezes). O especial do Colosso bate os punhos na preparação e de novo cara a
  cara, antes da sequência; o letreiro entra no segundo CLANG. `cinematicCombo` ganhou `prepare.beats` e golpes de cena
  `noHit` (sem dano) com `beats` → `beatFx` (som `fistClang`, faíscas, clarão, anel e distorção entre as mãos).
- **Manoplas de metal** (wiki: "manoplas com espinhos feitas de metal"): no Colosso a luva de couro virou manopla de
  ferro (`iron_colosso`) fechando o punho, placa de cobre nas costas da mão, punho rebitado, barra nos nós dos dedos
  com 4 espinhos para a frente e 2 nas costas.
- **Sons de porrada:** sons novos sintetizados `metalPunch` (soco gravado + tinido de metal) e `fistClang`. Colosso:
  todo golpe, habilidade, agarrão, contra-ataque e o especial soam `metalPunch` (`hitSound` em `heavyBlow`, `arenaGrab`,
  `stompQuake` e na passiva `arenaBlows`). Dalmo: joelhada com `heavyPunch` (era `kick`); o Pisão do Colosso não
  toca mais explosão — pancada grave + impacto.
- **Cor da equipe no fundo dos retratos** (`src/config/teams.js`, usado por `portraits.js` e `Screens.js`): Ordo
  amarelo, Mascarados vermelho, Os Cinco verde, Escriptas roxo, Luzidios azul-claro; quem não tem equipe usa a cor
  própria.
- **Menu de cenários:** grade 3 × 2 (antes 5 colunas com um cartão sozinho na 2ª linha); ◀ ▶ andam na linha e ▲ ▼
  trocam de linha na mesma coluna, dando a volta nas bordas (`cols()` lê a grade da tela, então vale no celular). Dica
  atualizada nos 13 idiomas.
- **TODO:** seção da Transcendência do Kian marcada como obsoleta (não está mais no kit); marcados como feitos os
  itens que já existem no código (Arma de Sangue consome vida, sniper carregado, Decepar +30%, habilidades do Joui e
  do Kaiser, elementos só nos rituais). Falta de verdade: Máscara das Pessoas nas Sombras (Joui).
- Testado: especial 263 de dano (igual a antes), 4 CLANGs e 5 socos de manopla; navegação dos cenários;
  check-roster 0 ✘, 41 testes, build.

## v3.15.0 — O Colosso

- Versão: `VERSION` 3.14.0 → **3.15.0** (Dalmo / O Colosso, Juan nos Mascarados, seleção por equipe, câmera NaN).

- **Dalmo refeito (pedido do usuário: o modelo base não estava bom e ele não deve ter arremessável).**
  - **Modelo** (`char_dalmo.py`): o tronco agora é próprio (`TT`: meia-largura, profundidade da FRENTE e das COSTAS por
    altura; `lib.torso_part` trocado por `dalmo_torso` antes do `b.body`), com barriga e peitoral para a frente e o
    trapézio descendo do pescoço largo até o ombro — acabou o "caixote". Braços montados à parte: manga com bíceps cheio,
    deltoide redondo, antebraço grosso de pele com faixas, punho maior. Camisa folgada (`shirt_pt`): decote aberto, fralda
    para fora mais comprida na frente e atrás, vincos; gola social grande (faixa + duas abas pontudas); textura nova
    `shirt_dalmo`. Calça cargo larga com quadril próprio, bolsos laterais, faixa abaixo do joelho e o pano franzido por
    cima do coturno; textura `pants_dalmo` com o joelho rasgado desfiado (antes era um círculo escuro). Coturno de cano
    alto com biqueira e sola escuras; o cadarço virou `prop_laces` (some no Colosso, por baixo da bota de cobre — `swap`
    e `addColossoProps`). Dreads (84) seguem o crânio e caem por gravidade: testa até a sobrancelha, lados até a
    mandíbula, nuca. Peças do Colosso reajustadas ao corpo novo (cinturão, caneleiras, botas, bolsos, braçadeiras, luvas).
  - **□ PODE VIR!** no lugar do Pneu Estourado (visual `tire` removido): `ranged.type = 'counter'` →
    `ABILITY_TYPES.arenaCounterStance` (clipe novo `arena_wall`). Na janela (0,10–0,85 s), golpe físico ou habilidade do
    ADVERSÁRIO vindo da frente e a até 3,4 m é anulado em `damage.js` (`'countered'`) → `Fighter.arenaRiposte` → um
    `arenaGrab` (`ranged.riposte`: cabeçada + empurrão, 52). Projéteis e especiais passam; no vazio, 0,4 s de
    recuperação. Colosso: **VEM, NENÉM!** (janela até 1,0 s; soco + cabeçada com pressão e crava no chão, 74). CPU: usa
    a postura quando o golpe vem chegando (`threat`), nunca de longe nem para interromper especial. Lista de golpes,
    tutorial e HABILIDADES.md mostram a descrição; assistência própria do Dalmo (sem tiro). `check-roster`: Dalmo e
    Colosso sem arremesso.
  - Testado: contra-ataque Dalmo 44 / Colosso 70 de dano (com escala de combo); no vazio volta ao normal em ~1,2 s;
    projétil da Kemi acerta normalmente durante a postura; CPU × CPU 90 s: 6 posturas, 2 contra-ataques, sem NaN.

- **Juan de volta aos Mascarados** (pedido do usuário; no futuro talvez vá para os "Sacrifícios"). A seleção agora quebra
  a página POR EQUIPE (`SEL_PAGES` em `Screens.js`): uma equipe que não cabe inteira no resto da página começa a
  próxima — os seis Mascarados ficam juntos na página 2.
- **Novo lutador: DALMO MAGNO / O COLOSSO (Mascarados, Energia).** Referências do usuário (`Referencias visuais/
  Personagens/Dalmo`, com o dossiê) + wiki (1,85 m, dreads, cicatrizes, axolote da filha Manu; o escafandro com três
  visores vermelhos rachados e o axolote pendurado; ficha FOR 4 / VIG 3 / AGI 1; Golpes de Arena, Pressão Atmosférica,
  Manoplas do Colosso). Modelo `tools/blender/char_dalmo.py` → `public/models/dalmo.glb` (enorme: camisa social escura
  `prop_shirt` com mangas arregaçadas, antebraços enfaixados, pulseira com o axolote, cargo verde rasgada, coturnos;
  `prop_colosso`: gola de cobre rebitada com espinhos, capa de pano cru no ombro, retalhos, mangueiras vermelhas, arnês e
  cinturão de espinhos, Manoplas de cobre, botas/caneleiras com espinhos). O escafandro é `colossoHelmet` (props.js).
  Texturas `face_dalmo`, `torso_dalmo` (cicatrizes), `pants_dalmo`.
  - **Kit:** combo de socos/cotovelada/joelhada (`arenaBlows`: o finalizador emenda uma cabeçada), □ **Pneu
    Estourado** (pneu de ônibus em arco, visual `tire`), △→○ **Pressão Atmosférica** (`heavyBlow` com `stun` e
    `pressure`: atordoa em vez de lançar, onda de pressão), △→□ **Agarrão de Arena** (tipo novo `arenaGrab`: agarra
    pela cabeça, cabeçadas segurando e crava no chão), △+L2 **Atropelar** (`dashStrike` que quebra a guarda), R2+△ **A
    Glória Era Viciante** (`selfBuff`: 3 golpes sem recuar, +15% dano, −15% recebido), especial **Finalização de Arena**
    (castiga, cabeçada, gancho e o PISÃO — a finalização do Mosto). Clipes novos `headbutt`, `stomp`, `head_hold`,
    `colosso_roar`, vitórias `vic_dalmo`/`vic_colosso`.
  - **Transformação O Colosso** (cena `helmet` do `maskTransform` + `sp.swap` + `sp.finalAnim`): segura o escafandro
    no peito, ergue, encaixa, a camisa some e o traje aparece, agacha de braços abertos e a aura vermelha explode (o gif).
    Forma `forms/colosso.js`: Manoplas (`atmosphericPressure`: todo soco solta pressão de Energia; finalizador atordoa),
    `thickSkin`, □ **Onda de Choque**, **Pressão Demolidora**, **Esmagar o Crânio**, **Pisão do Colosso** (tipo novo
    `stompQuake`), especial **Aí Sim, Neném!**. Entra na lista de vilões das Torres.
  - Falas (abertura/resposta/gancho, cenas com Aguiar, Kemi e Jae, 38 vitórias dele e 38 contra ele, falas de batalha),
    agarrões `dalmo`/`colosso`, `check-roster` com as regras do Dalmo/Colosso.
  - Testado: Pressão Atmosférica 58 + atordoa, Agarrão 72, Atropelar 44, pneu 42, especial 209; transformação na ordem
    certa (capacete → traje → urro → Colosso, 1420 de vida máx.); Pressão Demolidora 74 + atordoa, Esmagar o Crânio 103,
    Pisão 52, Onda de Choque 36, Aí Sim Neném 263; CPU usa Pressão/Agarrão/Glória e os Golpes de Arena emendam.
- **CORREÇÃO (câmera/NaN):** com a tela de tamanho zero (janela minimizada) o `aspect` da câmera virava NaN, a câmera e a
  direção do controle também, e um golpe lateral levava o lutador para posição NaN (sumia da arena para sempre). Agora a
  câmera usa 16:9 enquanto não há tamanho e a direção do controle nunca fica inválida.

- **Seleção agrupada por equipe/temporada (pedido do usuário).** `ROSTER` reordenado pelas associações da wiki
  (`lore/membros.json`): Ordo Realitas (Equipe E/Força D: Arthur, Joui, Kaiser, Dante, Erin, Aghata; Equipe Abutres:
  Balu; Aniquiladores: Arnaldo, Veríssimo) → Escriptas (Kian, Gal, Juan) → Os Cinco (Xande, Lírio) → Luzidios
  (Ferreiro) → página 2: Mascarados (Aguiar, Labirinto, Kemi, Jae). A grade é 3 × 5, então cada grupo ocupa linhas
  inteiras. Etiqueta colorida de equipe no canto de cada cartão (`TEAM_COLORS`/`TEAM_SHORT` em `Screens.js`, `.tm` no
  CSS). Juan passou a mostrar a origem "Escriptas" (a wiki o lista entre os Escriptas; antes aparecia como
  Mascarado). `check-roster` com a nova ordem.

## v3.14.0 — Acampamento Varminho

- Versão: `VERSION` 3.13.0 → **3.14.0** (Acampamento Varminho, sniper desviável, modelos antigos removidos).

- **Novo cenário: ACAMPAMENTO VARMINHO (Sinais do Outro Lado, ep. 2).** Pesquisa na wiki: o acampamento
  fica ao lado da Estação de Transmissão de Varminho (galpão queimado com o símbolo da emissora pichado, torre de
  treliça com antenas), gente esperando ser abduzida (Edimeia, Eriberto, Ludismila — que vive olhando as estrelas); a
  arte da recapitulação mostra a fogueira com toras de banco, o violão e as árvores em volta; a van dos Cinco é a
  "Chico Eletrônicos" (escura, grafite verde neon com alienígena de asas, parabólica e bagageiro, placa AR0051).
  `tools/blender/arena_acampamento.py` → `public/arenas/acampamento.glb`: fogueira com colisão, clareira de terra,
  toras, barracas coloridas viradas para o fogo com lampiões, cadeiras, mesa com rádio, 4 placas de papelão, prato de
  satélite caseiro de papel-alumínio, varal de lâmpadas, violão, telescópio e manta da Ludismila, a van feita à mão
  (com faróis e o grafite nas laterais), o galpão e a torre de 26 m com a luz vermelha, ~200 árvores escuras e pinheiros,
  grama e arbustos. Peças prontas do Nature Kit do Kenney (CC0, já baixado). Texturas novas em `arenaTextures.js`
  (`ground_camp`, `camp_dirt`, `van_side`, placas `sign_*` via `cardboard()`, `shed_metal`, `shed_door`,
  `station_tag`). `glbArena.js` ganhou `stars` (cúpula de estrelas), `fires` (fogueira animada com cones aditivos) e
  `particles` em lista (brasas na fogueira + vaga-lumes). Config `ACAMPAMENTO` (luar azul, luz da fogueira piscando,
  lâmpadas, faróis, luz verde na van, luz da torre), registrado em `ARENAS`/`ARENA_ORDER`. Testado: carrega sem erros,
  fogueira bloqueia (não dá para atravessar), limite em 19,5 m, luta com CPU.

- **Sniper do Arthur dava para desviar? Não dava — agora dá (usuário: "o tiro gruda").** Três causas: o laser ficava
  sempre colado no alvo, a mira cheia disparava sozinha na hora sem aviso e a bala a 170 m/s chegava praticamente no
  mesmo quadro. `startChargeShot` (Fighter): o ponto do laser persegue o alvo com atraso (`chargeShot.track`, 5 m/s —
  correndo de lado você sai da mira), o tiro vai para onde o LASER está (`r.aimAt` no `fireProjectile`), e com a mira
  cheia o laser trava e pisca vermelho por `lockWarn` (0,35 s) antes do disparo automático. Bala do Arthur 170 → 95 e
  da Kemi 170 → 100 (a Kemi e a Fantasma usam o mesmo tiro carregado e ganham o mesmo comportamento). Testado (alvo a
  12 m): parado leva 160 (a 25 m também); correndo de lado o tempo todo ou só no fim: erra; esquivando no aviso:
  erra; toque rápido parado: 70; Kemi parado 150 e de lado erra; CPU do Arthur continua atirando.

- **Modelos antigos apagados (Erin aparecia com o corpo antigo da Aghata).** Quando um `.glb` falhava ao baixar (o
  servidor devolvia HTML no lugar do arquivo), `preloadModels` só avisava no console e `buildModel` montava o modelo
  procedural provisório registrado para aquele id — a Erin caía no `buildAghata`. Apagados `src/models/characters/`
  (kaiser, arthur, joui, aghata, gal_sal, kian, dante), `MODEL_BUILDERS` e o rig humanoide antigo do `rig.js`
  (`buildHumanoid`, `faceTexture`, `paintEyes`, `paintMouth`); `addJouiProps` foi para `props.js`. Agora:
  `loadGLB` não guarda a falha no cache, `preloadModels` tenta cada modelo 4 vezes (com espera e `?r=n` para não
  reaproveitar resposta ruim) e, se ainda falhar, o jogo mostra "Não foi possível carregar os modelos" com
  RECARREGAR. `MODEL_IDS` (galeria) no lugar de `MODEL_BUILDERS`. Testado: os 27 modelos (personagens e formas)
  montam do Blender; Erin, Aghata, Joui (com a katana) e Kaiser conferidos na tela; luta Joui × Erin sem erros.

## v3.13.0 — Torneio e o X

- Versão: `VERSION` 3.12.0 → **3.13.0** (Torneio, Jae, correções da CPU e do Juan).
- **CPU se transforma de verdade:** a Transformação só era tentada a mais de 4 m e depois das habilidades — colada no
  adversário a CPU ficava carregando e nunca passava do limite. Agora é prioridade a partir de 1,8 m e a CPU carrega
  andando para longe. Testado: Juan, Jae e Aguiar transformam em 13–23 s contra um P1 agressivo, sem erros.

- **Nova lutadora: JAE (Park Jae-Yoon, Mascarados/Hexatombe, Sangue)** — referências do usuário em
  `Referencias visuais/Personagens/Jae`. `src/characters/jae.js` (kit exportado em `JAE_KIT`) e a forma X
  (`forms/jae_x.js`: +20% nos golpes, cooldowns −30%, cegueira +0,4 s, bônus de assassina 1,45). Modelo próprio
  `tools/blender/char_jae.py` → `public/models/jae.glb` (sobretudo vermelho longo aberto com lapelas, botões e tiras
  cinza com fivelas, laços em X e tiras na barra, arnês nas costas, gola alta canelada, tiras vermelhas em X nas
  pernas, polainas, cabelo com franja). Rosto `face_jae` (maquiagem preta, batom vermelho, pinta) e
  `turtleneck_jae` em `textures.js`. Props (`props.js`): Punhal X (adaga de guarda de latão) e o capuz do X (casca
  vermelha aberta, interior escuro, tiras e rebites, rosto escuro com o X vermelho em pinceladas) — variante `jae_x`
  em `MODEL_VARIANTS`. Habilidades novas em `abilities.js`: `whisperZone` (X no chão; dentro: +25% dano e +12%
  velocidade), `shadowTrap` (armadilha de Conhecimento quase invisível que cega) e `blindFighter` (CEGO: `noBlock`,
  derruba a guarda e deixa desprevenido); `dashStrike` aceita `blind`. Passiva `backstab` com `surprised: true`
  (vale também em desprevenido/cego). Especial Assassinato Cruel (`cinematicCombo`, final em X). Pose de vitória
  `vic_jae` (o "shh" com a mão esquerda). Falas: abertura/resposta/gancho, cenas próprias com Aguiar e Kemi, 36
  falas de vitória dela e 36 contra ela, falas de batalha. Agarrão `jae`/`jae_x` (corte na garganta). CPU:
  Zona dos Sussurros como habilidade de si mesma. `check-roster` com a regra da Jae. Testado no navegador: todas as
  habilidades, especial, agarrão, transformação, CPU × CPU, introdução e seleção.
- **Jae refeita (pedido do usuário: modelo e habilidades abaixo dos outros e das referências).** Pesquisa na wiki
  (Park Jae-Yoon, Natal Macabro/Hexatombe): anuncia o ataque com "Shhh...", espreita nas sombras, inspirada no
  Ghostface, pessoa não-binária (qualquer pronome); Punhal X = cabo preto, guarda amarela, lâmina longa com recorte;
  Capuz de X melhora as habilidades (Assassinato Furtivo → Assassinato Cruel, ganha a Zona das Sombras: cego e surdo).
  - **Modelo novo** (`char_jae.py` reescrito): sobretudo de couro AJUSTADO ao tronco (antes era um tubo que engolia os
    braços), aberto na frente e abrindo abaixo da cintura; lapelas largas com debrum cinza e botões; cordão do capuz;
    CAPELETA nos ombros com arnês de tiras e rebites nas costas; tiras na cintura de trás; barra com faixa cinza, laços
    em X e tirinhas; mangas com faixas/fivelas e X pretos; suspensórios, cinto, abas de bolso, tiras vermelhas em X,
    meias caneladas e coturnos de sola grossa; cabelo em mechas pontudas (duas cores para separar), franja varrida
    sobre o olho direito, nuca repicada. Capuz agora é do próprio modelo: `prop_hoodDown` (embolado nas costas),
    `prop_hoodUp` (alto e pontudo, desce nos ombros, tira em X com rebites) e `prop_hoodX` (escuridão + X brilhando).
    Textura `coat_jae` (couro com vincos e costura das costas); delineado gatinho no `face_jae` (não parece mais olho
    roxo). Punhal X refeito em `props.js`. Ferramenta `src/dev/lineup.js` para comparar modelos lado a lado.
  - **Kit novo:** △→□ **Shhh...** (`shadowVeil`/`veilFighter`: quase invisível 4 s, +15% velocidade, o adversário
    perde o rastro — `Fighter.lostTrack` não deixa a mira/defesa virar sozinha; a CPU fica perdida — e o primeiro
    ataque deixa o alvo desprevenido e a revela; dentro da Zona dos Sussurros atacar não revela; tomar dano revela).
    △+L2 **Assassinato Furtivo** agora surge APUNHALANDO (`teleportBehind` com `strike`). Punhal X com o segundo risco
    do X (`xSlash`). Zona dos Sussurros: lá dentro todo golpe dela entra como assassinato (`backstab` lê o buff;
    mult 1,1). Especial **A Marca do X** (começa com o "shh", termina sangrando). Forma X: **Zona das Sombras** no
    △→□ (cega e deixa **SURDO** 3,5 s — `deafFighter` — e ela some 2,5 s ao armar) e **Assassinato Cruel** (58 + sangra)
    no △+L2; especial com 300 de dano.
  - **Transformação com cena própria** (`maskTransform` cena `'hood'`, o gif "jae colocando mascara"): segura o capuz
    (`hood_grab`), puxa por cima da cabeça (`hood_pull`, o rosto ainda aparece), "Shhh..." (som sintetizado `shhh`) e o
    vermelho com o X acendendo. `sp.swap` troca as peças do capuz e desfaz no modelo base/na cena interrompida.
  - Testado no navegador: Shhh (esconde, a CPU perde o rastro, o golpe do escuro entra com bônus: 26 no Kaiser),
    Furtivo 44, Punhal X 38 + cego, Zona, transformação (sequência das peças certa, vira X com 280 → +80), Zona das
    Sombras 69 + cego + surdo, Assassinato Cruel 86 + sangra, especial 251, luta contra a CPU sem erros.
    `check-roster` atualizado; checagens, 41 testes e build ok.
  - **Sorriso na cena do capuz:** `face_jae_grin` (sorriso com dentes e batom) em `textures.js` (`jaeFace(grin)`); a
    cena `'hood'` troca a textura do rosto (`sp.grin`, `swapFace` em `maskTransform.js`) quando o capuz sobe e desfaz
    no fim/na interrupção.
  - **CORREÇÃO: os punhais arremessados (□) da Jae nunca acertavam.** `spread: 4` foi escrito como graus, mas o
    `Fighter` soma o spread direto no vetor de mira (fração): as facas saíam para cima e até para trás. Agora 0,06 —
    testado: as duas facas acertam (44) de 3 a 22 m, de lado, com o alvo andando e na forma X.
- **CPU usa mais as habilidades (todos os personagens):** a escolha de habilidade feita no meio de um golpe se perdia
  (o jogo ignora △/R2 + botão enquanto o lutador não está livre). Agora `pressAbility` guarda a escolha
  (`pendingAbility`, 0,9 s) e aperta no primeiro quadro livre. `def.ai.abilityRate` multiplica a chance por
  personagem (Jae 1,8). Medido em 60 s contra um P1 ativo: a Jae foi de 1 para 4–5 habilidades (o limite agora é a
  sanidade).
- **Transformação do Juan reverificada (não trava):** pelo comando real (segurar △ com a barra cheia) como P1 e P2,
  espelho Juan × Juan, interrompida por golpe, contra Kaiser/Jae, e o round seguinte volta normal — sem erros.
- **CORREÇÃO (travava o jogo): Renascimento do Juan.** No fim da transformação a sequência (`seq.update`) troca a forma
  e zera `this.seq` por dentro; o `Fighter.update` lia `this.seq` de novo depois e dava `TypeError` (onDone de null),
  que derrubava o laço do jogo — tela congelada. Agora guarda a sequência antes de atualizar e não reseta se ela foi
  trocada por outra. Testadas as transformações de todos os 18 personagens sem erro.

- **TORNEIO local (v1):** escopo escolhido pelo usuário — local primeiro (online numa próxima versão) e lutas só de
  CPU sempre sorteadas. `src/game/tournament.js`: chave de eliminatória simples (tamanho = potência de 2; a 1ª rodada
  junta `order[i]` com `order[i + size/2]`, então nunca sobra luta vazia; quem fica sozinho passa direto),
  `nextMatch`, `setWinner`, `autoResolve` (resolve TODAS as lutas só de CPU prontas, mesmo com uma de humano antes).
  Telas `TournamentSetupScreen` (quantidade 2–8, solo/equipe, humano/CPU por vaga, tempo, rounds, dificuldade,
  cenário fixo/aleatório) e `TournamentScreen` (colunas por rodada, vencedor ✔, sorteadas 🎲, PRÓXIMA LUTA ou
  CAMPEÃO). Cada humano escolhe na `SelectScreen` (modo `tournament`, `heading` "VEZ DE: JOGADOR n", equipe com 3);
  CPUs sorteiam. Humano × CPU: humano no P1 (troca os lados se preciso); humano × humano: P1 × P2. A tela de
  vitória mostra o nome do participante e só CONTINUAR; na pausa SELEÇÃO vira SAIR DO TORNEIO. 26 chaves novas × 13
  idiomas. 6 testes novos.
- TODO: tradução do resto do jogo (diálogos, golpes, descrições, nome do jogo…) anotada como a PRÓXIMA TAREFA.
- **Torneio refeito no estilo Naruto Storm (o usuário achou a 1ª versão feia e pouco intuitiva):** montagem em 3
  passos numerados (① formato, ② participantes, ③ regras) com 8 cartas de vaga — seletor VAZIO | HUMANO | CPU sempre
  visível em cada carta (clique direto ou A/×), a área do retrato é o botão de escolher o lutador (Y/△ ou clique;
  CPU sem escolha = sorteado), vagas vazias com "+ ADICIONAR", contador de participantes, regras em pílulas com
  ◀ ▶ clicáveis, COMEÇAR que avisa quando faltam participantes e barra de dicas que mostra só os botões do item
  selecionado. A chave virou uma árvore espelhada (SVG) convergindo para o troféu no centro, com medalhões de
  retrato, caminho do vencedor aceso em dourado, eliminados em cinza, a luta da vez pulsando, painel VS grande e o
  campeão no centro. Fundo opaco (o 3D do menu atrapalhava).

## v3.12.0 — Golpes que se ouvem

- Versão: `VERSION` 3.11.0 → **3.12.0** (sons e efeitos). Risada gravada do Anfitrião removida a pedido do usuário
  (`laugh` volta ao sintetizado).

- **Efeitos sonoros importados (CC0, Kenney):** `tools/import-sounds.py` converte (ffmpeg, mono, 64 kbps) os arquivos
  escolhidos de `assets_src/kenney/` para `public/sounds/<nome>_<n>.ogg` e gera `src/audio/soundFiles.js`. 20 nomes
  (punch, heavyPunch, kick, impact, bladeHit, axeHit, knifeThrow, trapSnap, grenadePin, reload, blockHit, guardBreak,
  perfectBlock, explosion, shockwave, select, confirm, denied, tick, button), 74 arquivos, 428 KB. O `AudioManager`
  guarda várias variações por nome, sorteia uma e varia o tom ±5%; se um arquivo não carregar (ou o navegador não
  decodificar .ogg) volta ao som sintetizado.
- **Golpes refeitos (o usuário reprovou soco e espada do Kenney):** pacotes CC0 de combate do OpenGameArt em
  `assets_src/oga/` (37 hits/punches, Punch do qubodup, 20 Sword Sound Effects, swishes). Medido sem ouvir: os do
  Kenney tinham 0,4–0,65 s de cauda abafada e o chute era só grave (centroide 88 Hz); o pacote de golpes tinha até
  270 ms de silêncio antes do impacto. O script agora corta o silêncio inicial, normaliza o pico (−1 dB), descarta
  variações com pico tardio (> 90 ms) e monta `bladeHit`/`slashFinal`/`axeHit` misturando aço + golpe no corpo.
  `swing`/`blade` (whoosh) agora gravados. Sem camada sintetizada por cima (tentativa intermediária, removida).
- **Tiros e o resto dos sons (2º pedido):** biblioteca de armas CC0 (194 MB, fora do git) — cada arquivo tem 2–4
  disparos; achados por análise de energia e cortados um a um (`shots(..., at=)`). Descartadas as gravações que eram
  só o estalo (20–70 ms acima de −30 dB). `m4` 4 × AR-15 (0,4 s), `shotgun` 8 (Model 12, Nova, Mossberg), `sniper` 8
  (Tikka, Arisaka, Springfield 1917). Também: clawHit/bloodClaw/descarnar (carne molhada + golpe), chainThrow/
  chainPull, whip (whoosh + estalo), teleport/blink, heartbeat, land, jump, fearGaze (gemido fantasma), ko (golpe +
  estrondo grave). 39 nomes, 884 KB.
- **Sons paranormais (3º pedido):** "Magic Spell SFX", "Spell sounds", "Evil laughter" (OpenGameArt) e aplausos do
  BigSoundBank (todos CC0) + campo de força / propulsor / motor do Kenney Sci-Fi. Os arquivos de "Spell sounds" têm o
  mesmo efeito várias vezes em 8–22 s: trechos achados por energia e cortados (`at`, também por camada no `mix`).
  `startLoop` usa a gravação em loop quando existe (`chargeHum`: motor grave subindo o tom de 0,85× a 1,35× em
  2,5 s), senão o oscilador de antes. 53 nomes, 155 arquivos, 1,16 MB. Restam sintetizados `ready` e `bladeWave`
  (sem uso).
- **VFX de corte e impacto:** `slash()` com UV polar e textura de degradê (cauda transparente → ponta forte, borda
  externa quase branca), varredura da ponta no 1º terço da vida e camada de brilho largo por trás. `FX_HIT_SMALL`:
  núcleo branco em estrela + estouro espinhoso da cor crescendo + faíscas mais rápidas e finas.
- **Texturas de efeitos (CC0, Kenney Particle Pack):** `tools/import-fx.py` → `public/fx/*.png` (7 texturas, ~75 KB).
  `ParticlePool` aceita textura (girada por partícula no shader); a fumaça usa `smoke`; pools novos `debris` e
  `spark`; `fx.flash({ tex, grow })`. Receitas da `library.js`: golpe (estrela), golpe pesado (pedrinhas), bloqueio
  perfeito (flare), energia (faíscas), explosão (fogo + estouro + pedrinhas), marretada no chão (pedrinhas).
  Créditos/links em `assets_src/README.md`.

## v3.11.0 — As Torres

- Versão: `VERSION` 3.10.1 → **3.11.0** (modo novo + idiomas ligados). Changelog dos jogadores com tudo o que
  estava "em andamento".

- Arthur: pose de vitória própria `vic_arthur` (a sniper apoiada no ombro do único braço, corpo de lado, olhar baixo)
  no lugar de `victory_onearm` (era o punho erguido genérico). Campo novo `def.victoryProp`: `World.showVictoryLineup`
  mostra uma arma que no resto do tempo só aparece em uso (aqui `sniperHand`). A Lírio já tinha pose própria
  (`victory_hammer`) — a análise da v3.10.1 tinha contado errado.
- TODO: removida a lista de ferramentas de Treino da §76.5 (pedido do usuário).
- **Idiomas ligados:** trocar o idioma em OPÇÕES traduz a interface na hora (a tela de opções é remontada no novo
  idioma sem sair da linha IDIOMA; as outras telas leem o idioma ao serem montadas; os botões de toque escutam o
  `onLanguageChange`). 222 chaves × 13 idiomas em `src/i18n/locales/` (gerados da mesma tabela; pt-PT tem arquivo
  próprio). Ligados ao `t()`: Screens.js (início, submenus, título, seleção, configurações, vitória, cenário, dicas do
  carregamento, online, novidades, comandos/controles), main.js (opções, pausa/treino/tutorial, opções da vitória),
  HUD.js, Match.js (LUTEM, ROUND n, K.O., TEMPO!, RESET, popups do dreno), settings.js (`timerLabel`, `cpuLabel`) e
  touchControls.js. Teste novo: todo idioma tem todas as chaves, sem texto vazio e com os mesmos marcadores `{x}`.
  Fica em português (anotado na §37): conteúdo dos personagens, novidades (com aviso), cenários, Tutorial, `notify`
  de combate e erros da conexão.
- **Idiomas — avisos de combate e online:** `tAlert(texto)` (`src/i18n/index.js`) acha a chave `alert.*` / `combat.*` /
  `net.*` cujo texto em pt-BR é igual ao do código e devolve no idioma atual (padrões: "X: RECARREGANDO",
  "PRECISA DE N% DE SANIDADE", versões diferentes). Chamado em `Fighter.notify`, no `netToast` e no erro da tela ONLINE;
  o selo ONLINE usa `t()`. Assim as ~195 chamadas de `notify` não mudaram: o que é sistema traduz, o que é nome de
  poder/frase de personagem fica como conteúdo. 279 chaves × 13 idiomas; teste novo do `tAlert`.
- **TORRES v2 (refeito a pedido do usuário):** menu `TowerSelectScreen` com 8 torres 4 × 2 (cadeado até zerar a
  anterior; mostra a dificuldade mais difícil zerada, `saveTowerClear` só troca por uma mais difícil). Torre 3D em
  `src/ui/towerStage.js` (zigurate redondo de andares com arcos acesos, rampa em espiral, santuário com feixe de luz,
  placas com os retratos dos adversários; câmera `intro()` base → topo → afasta e `focus(i)`), desenhada no
  `render()` no estado `towerview`. `TowerScreen` com modos intro / diff / map / done. Vilão do topo sorteado
  (`pickBoss`, `VILLAINS`) e buffado em `setupControllers` (maxHealth × e `cpuEdge` dealt/taken × por dificuldade,
  `BOSS_BUFF`; o jogador não vê esses números — pedido do usuário); Torre VIII (Babel) fixa. A dificuldade escolhida vale para todos os andares. Lutador fixo: na pausa da
  torre SELEÇÃO DE PERSONAGENS vira DESISTIR. Retratos dos vilões gerados com o elenco. Correções junto: luta
  espelho (Kaiser × Kaiser) travava na introdução por não ter fala registrada — agora entra sem falas; Mutilador,
  Erin do Caos e ??? (Elmo) usam as falas da base (`BASE_CHARACTER`).
- **TORRE (modo novo, menu principal) — v1, substituída pela v2 acima:** `src/game/tower.js` (montagem com semente + recorde em
  `localStorage['arena_torre_recorde']`) e `TowerScreen` (mapa vertical). Seleção com `MODES.tower.soloPick` (só o P1
  escolhe; o lado 2 some). 7 adversários sem repetir com a dificuldade subindo + O DEUS DA MORTE (`getForm`) no topo;
  `setupControllers` usa o nível do andar; a vitória mostra PRÓXIMO ANDAR / DESISTIR ou TENTAR DE NOVO / DESISTIR.
  Retrato do chefe gerado junto com o elenco. Correção junto: `Match` achava quem fala na introdução só pelo id —
  com uma forma (Deus da Morte usa as falas do Ferreiro) quebrava; agora cai para o id da base e, sem achar, para a
  ordem da fala. Teste novo `tests/tower.test.js`. ETAPAS 3–5 marcadas (testadas pelo usuário).
- **Removida a opção MOVIMENTO "relativo ao inimigo"** (pedido do usuário: ruim de jogar). `moveBasis()` devolve
  sempre a base da câmera; `moveMode` saiu dos padrões, é apagado das configurações salvas e não vai mais no
  `settings` da sala online.

## v3.10.1 — Olhos sempre abertos

- Fita da espada (o usuário viu que continuava preta depois do `baseEmissive` da v3.10.0): a causa real era a largura
  em `physicsRibbon` — `side = (dir.z, 0, −dir.x)` dá ZERO com a fita pendurada reta para baixo → triângulos sem área →
  normais NaN → a luz do `MeshToonMaterial` virava NaN e o pixel saía PRETO (o brilho junto). Agora a largura é
  `dir × eixo Z da espada` (com fallback), sem NaN; brilho próprio 0,35 → 0,7 para o vermelho não sumir na sombra.
  Medido renderizando num render target: pixel da fita 0,0,0 → 255,5,44 (Veríssimo) e 255,4,27 (Arnaldo).
- Veríssimo (pedido do usuário: nomes genéricos, "Aniquiladores" não aparece na série — na wiki é a equipe de Varredura
  que ele liderou, citada em Calamidade 4×12): só NOMES/descrições mudaram, nenhum número. Fontes: wiki "Senhor
  Veríssimo" ("Olhos sempre abertos!" ao bloquear o golpe do Gal e salvar o Arthur com a espada do Arnaldo; a fala
  "…que também sintam medo. Porque nós estaremos em seu caminho"; Varredura) e a trilha Comandante de Campo do RPG
  (Brecha na Guarda, Oficial Comandante — nomes do livro de regras, não confirmados na wiki). Golpes: Estocada do
  Veterano, Corte de Varredura, Revés do Comandante, Pela Ordo Realitas, Ergam-se Agentes (↑), Fim da Varredura (↓),
  Interceptação (frente), Olhos Sempre Abertos! (trás, contra-ataque), Flanco da Ordem (lado), Salto do Veterano (ar);
  □ Escopeta de Varredura; Análise Tática → Brecha na Guarda; Investida dos Aniquiladores → Em Seu Caminho; especial
  Ordem de Ataque → Oficial Comandante (banner "Que também sintam medo!"); Despertar → Líder da Ordo Realitas;
  frase de seleção "Olhos sempre abertos.". O "Aniquilador" do Arnaldo ficou (decisão pendente com o usuário).

## v3.10.0 — Os Aniquiladores (versão estável: Arnaldo, Anfitrião, Veríssimo e correções do TODO)

- Estado do repositório (2026-10-08): o diretório de trabalho tinha 61 arquivos sobrescritos às 14:27:46 com o
  conteúdo antigo da v3.5 (VERSION 35) por cima do HEAD 3.9.4+. Mesmo padrão da reversão das 03:45: guardado no
  `git stash` ("reversão acidental 2026-10-08 14:27:46 …", não aplicar) e o trabalho seguiu do HEAD.
- Tela preta (estabilidade): `liveCable` (`models/props.js`, cabo peito → relógio do Anfitrião) refazia o
  `TubeGeometry` no `onBeforeRender`; num modelo recém-criado (antes da primeira pose, juntas no mesmo ponto) a curva
  tinha comprimento zero e o `CatmullRomCurve3` lançava erro DENTRO da renderização — o quadro inteiro ficava preto
  (visto na tela de vitória com O Anfitrião). Agora o cabo degenerado/NaN não é refeito naquele quadro.
- Balu (pedido do usuário): o Machado em Giro arremessa a arma que está NA MÃO. `ranged.whileBuff` (novo, Fighter):
  com o buff `bloodBlade` (Machado Demônio) o □ usa a variante `{ hideProp/returnsProp: 'demonMace', visual:
  'demonMace' }` (visual novo em projectiles.js com a `demonMace()` de weapons.js). `returnsFallback` (novo,
  `giveBack`): se o buff acabar no meio do voo, volta para a mão o machado. `demonAxe.onEnd` conta a maça no ar.
  Dano igual. Testado: machado normal vai e volta; com o Demônio a maça vai e volta; buff acabando no ar → machado.
- Gal (pedido do usuário): a cura que cobra sanidade deixou de ser passiva. `meleeDrain` aceita `whileBuff` (só vale
  com o buff); habilidade nova **Ativar Ereshkigal** (nome escolhido pelo usuário — as lâminas Ereshkigal do Gal) em trás + □ (`ranged.variants.back.ability`,
  mesmo mecanismo do Anfitrião — os 5 atalhos △○/△□/△L2/R2△/R2× já estavam ocupados): `selfBuff` `ereshkigal` por 6 s,
  15 de sanidade, recarga 14 s, dica de IA `max: 5`. Mesmas proporções da passiva antiga (Y dos golpes, ×1,5 de
  sanidade para o Gal). Testado: sem a Ereshkigal o golpe não cura nem drena; com ela, cura o alvo, drena e dá ao Gal;
  desliga em 6 s.
- Fita da espada do Arnaldo/Veríssimo voltou a ficar vermelha (pergunta do usuário): desde a física da fita
  (`physicsRibbon`, commit 52b00c0) o material é criado em código e entrava na lista do "flash" de dano do rig
  (`glbRig.setTint`), que zera o `emissive` a cada quadro; sem o brilho próprio, o vermelho `0xd01c30` ficava quase
  preto na luz dos cenários. Agora a fita e o nó marcam `userData.baseEmissive` (vermelho, 0,35), que o `setTint`
  devolve. Conferido: emissive `#d01c30@0.35` nas duas espadas depois de um flash de dano.
- Arnaldo, Anfitrião e Veríssimo finalizados (escopo obrigatório da versão): poses de vitória próprias
  (`vic_arnaldo` — reverência teatral com a espada aberta; `vic_verissimo` — espada de ponta para baixo, as duas mãos
  no punho; `vic_anfitriao` — braços abertos para a plateia, cabeça tombada) em `anim/victoryClips.js`; comentários de
  "modelo PROVISÓRIO" atualizados (os `.glb` próprios já existem). Testes no navegador: todas as habilidades, □,
  especiais (Ato Final 217, Ordem de Ataque 214, O Jogo do Anfitrião 239), agarrões, Transformação pela Barra
  (Arnaldo → Anfitrião), Segredo de Veríssimo, Guarda do Comandante, corte extra da Inteligência Estratégica,
  Percepção Anacrônica — sem erro de console; 30 lutas CPU × CPU (nível difícil) com os três usando o kit inteiro.
  Animações referenciadas pelos três: todas existem em `CLIPS`. README: linhas do elenco do Arnaldo e do Veríssimo,
  Super Difícil na lista de níveis. HABILIDADES.md regenerado.
- Limpeza: imports sem uso removidos (`abilities.js`: buildModel/Animator; `props.js`: hostMask, mustache, necktie,
  watchChain; `Screens.js`: COMBAT). Build: o `main` passava de 650 kB (aviso) → chunk `textos` (falas + i18n) no
  `manualChunks`; `main` 595 kB, sem aviso. Versão compilada (`vite preview`) testada: abre, luta, vitória, revanche,
  menu principal, treinamento, seleção com a página 2 (Balu, Arnaldo, Veríssimo).
- Versão: `VERSION` 3.9.4 → **3.10.0** ("atualização concreta": 3 lutadores novos anunciados). Changelog dos
  jogadores com o que estava "em andamento" sem anúncio (Arnaldo/Anfitrião/Veríssimo, afinidades ±15%, falas de
  batalha, passo da defesa contínuo, throw tech nas duas ordens) + o desta versão.
- NÃO anunciado aos jogadores: o seletor de idioma (CONFIGURAÇÕES → IDIOMA) existe, mas as telas ainda não usam o
  `t()` do `src/i18n` — trocar o idioma não traduz o jogo. Ligar os textos é a ETAPA 5 do TODO; esconder o seletor até
  lá depende de decisão do usuário (anotado no TODO).

## (anunciado na v3.10.0) — estabilidade, limpeza e mecânicas universais de combate (Dodge e Throw Tech)

- Limpeza Git: exclusão da branch remota `refs-gifs`, exclusão da branch local `refs-gifs` e atualização de referências em `ANALISE.md` e `maskTransform.js`.
- Correção de teste unitário: corrigido mock em `tests/cpu-ai.test.js` para garantir cobertura correta de múltiplos buffs ativos (`heavyProtection` e `healing`).
- Regeneração da documentação de habilidades: `HABILIDADES.md` atualizado via `npm run moves` incluindo Arnaldo Fritz, Senhor Veríssimo e vantagens elementais ajustadas (+15% / −15%).
- Esquiva contínua da defesa: `COMBAT.dash.step.cooldown` igualado à duração (0.2s) e `Fighter.updateDash` atualizado para encadear passos rápidos continuamente ao segurar Defesa + Direção e retornar imediatamente à postura de guarda ao soltar a direção.
- Escape de agarrão (Throw Tech): `Fighter.tryGrab` atualizado para registrar a evasão tanto ao apertar físico segurando defesa quanto ao apertar defesa segurando físico dentro da janela de `grabTech.window` (0.22s).
- Nova suíte de testes unitários: adicionado `tests/combat-universal.test.js` cobrindo regras de esquiva, passos da defesa, substituição, throw tech e ciclo elemental.
- Sistema centralizado de internacionalização (i18n): criado módulo `src/i18n/` com suporte estruturado aos 13 idiomas do TODO (`pt-BR`, `pt-PT`, `en`, `es`, `de`, `fr`, `it`, `ru`, `zh`, `ja`, `ko`, `tr`, `pl`), fallback para `pt-BR`, detecção automática de navegador com prioridade manual e interpolação dinâmica (`t(key, params)`).
- Opção de idioma nas configurações: adicionado seletor `CONFIGURAÇÕES → IDIOMA` integrado ao `SETTINGS.language` e persistido em `localStorage`.
- Suíte de testes de internacionalização: adicionado `tests/i18n.test.js` cobrindo tradução, interpolação, fallback e troca de idiomas (28 testes passando com sucesso).

## (anunciado na v3.10.0) — falas do Anfitrião, falas de batalha e afinidade do Xande

- Afinidade do Xande corrigida para Conhecimento; adicionada verificação ao `npm run check`.
- Falas de batalha adicionadas para vida crítica, especiais e transformações. São trocas curtas de legendas sem
  pausar o combate, com intervalo mínimo para não se repetirem em excesso.
- Falas do Anfitrião reescritas com humor ácido, absurdo e provocações pessoais.
- `src/config/dialogues.js` continua concentrando as falas de introdução e vitória, além das novas falas de batalha.
  `npm run export:dialogues` exporta todas as falas para `dialogues-export.json`.

## (anunciado na v3.10.0) — afinidades e vantagem elemental

- Bônus do ciclo em `COMBAT.elements`: vantagem passou de +10% para +15% e desvantagem de −10% para −15%; Medo
  permanece neutro. O ciclo só modifica habilidades e especiais, não golpes físicos nem ataques principais à distância.
- Projéteis em arco agora encaminham o elemento declarado para `applyHit`; a fraqueza específica à Energia respeita
  elemento explícito e só infere Energia da afinidade do atacante quando o golpe não declara elemento.
- Afinidades corrigidas: Arnaldo Fritz → Energia (o Emissor continua Conhecimento por usar Sigilos de Conhecimento);
  Senhor Veríssimo → Medo.
- Cobertura adicionada ao `npm run check` para o ciclo, neutralidade de Medo, exceções da fraqueza à Energia e as
  afinidades de Arnaldo e Veríssimo. Validado também com `npm test` e `npm run build`.

## (anunciado na v3.10.0) — UPD etapas 10-11: O Anfitrião e o sistema de caos

- Botão do Anfitrião: substituído o evento automático por uma disputa; após o estalo, ambos voltam aos pontos de
  início da arena, correm até o botão central e acionam-no com o botão físico. Quem apertar primeiro dispara o evento
  do caos contra o adversário; empate no mesmo quadro usa desempate determinístico. A disputa tem contagem
  regressiva, bloqueia ataques durante a corrida e encerra com segurança em KO, cancelamento, reset ou timeout.
- `combat/chaos.js` (novo): `pickChaos` com raridade (comum 60 · incomum 28 · raro 10 · muito raro 2), histórico de 3
  por sorteio (sem repetir), `chaosBoost` (A Plateia deixa o raro mais provável), combinações só em pares permitidos;
  `world.chaosLog[chave][id]` conta tudo (testes). Disparo do Caos de 8 cores (`rollChaosShot`: ROXO impacto, AZUL
  lento, ROSA repulsão, AMARELO choque, VERDE troca, VERMELHO explosão, BRANCO duplicação, PRETO falha que volta de
  outra direção) com ganchos novos nos projéteis (`hitFn`, `expireFn`, `afterFire`, `color2`). Eventos do caos (Botão,
  roleta gigante, raros): raio, choque, empurrão, lento, explosão, troca, teleporte, controles invertidos, chicote,
  ataque falso, clone, distorção, sumir, falha na realidade, tiro de outra direção, multidão, relógios, tempestade,
  Jogo do Orfanato. `HostClone` (máx. 3, tempo limitado, explode no fim perto do alvo). Manias de ambiente
  (`def.quirks` → `tickHostQuirks`; `Fighter.gestureT` segura o gesto parado).
- `combat/hostAbilities.js` (novo): `chaosRule` (8 regras, castigo sorteado), `chaosWhip`, `hostDistortion` (pode
  falhar), `hostTime`, `hostAudience`, `hostButton`, `orphanGame`, `hostClones`, `familyTradition`.
- `□ + direção` pode soltar uma habilidade (`ranged.variants.X.ability`; recarregando, sai o □ normal); inputs
  `ranged+forward/back/side` na HUD, lista de comandos e seleção.
- `hostGame` refeito: apresentador → palco → roleta de 7 casas (textura em canvas) → resultado (RAIO, CHOQUE, CHICOTE,
  TROCA, DISTORÇÃO, EXPLOSÃO, CLONES) → reverência; variações raras (risada, relógio, roleta falha e gira de novo,
  reverência atrás do alvo, clone na reverência). Dano 200–300.
- Agarrão: Visão Traumática (close na máscara via `scene.shots`, tela escura, −20 de sanidade, controles invertidos
  1,8 s — `fin.invert`). Percepção Anacrônica: o desvio automático dá +20% de dano por 1,5 s.
- CPU: usa o kit todo (inclusive □ + direção) e obedece às 8 regras. Sons novos: `whip`, `laugh`, `tick`, `button`,
  `applause`. Clipes novos: `host_press`, `host_charge`, `host_cast`.
- Testado no navegador: as 9 habilidades sem erro (voltam a `idle`, visível, sem NPC sobrando), □ + frente solta a
  Chicotada, 300 tiros com as 8 cores e combinações, 40 eventos do Botão, 6 ultimates (237–267, sem cinemática presa,
  variações sorteadas), agarrão com controles invertidos.

## v3.9.4 — Balu tanque

- `balu.awakening` (Resistência à Dor): `takenMult` 0,8 → 0,55, `armorEvery` 3,5 → 1,5 com `armorMax: 2` (novo em
  `awakenMode`: acumula golpes de armadura), `knockbackTakenMult: 0.4` (novo: buff que reduz o empurrão, lido em
  `damage.applyHit`), `heal` 0,1 → 0,25, `speedMult: 0.92`.
- Testado: golpe de abertura do Kaiser 20 → 11 (8 nos seguintes com a escala de combo), golpes absorvidos sem recuar,
  empurrão ~0.

## v3.9.3 — Balu novo (+ Arnaldo/Anfitrião/Veríssimo provisórios na main, sem anúncio)

- Referências do usuário na branch `refs-arnaldo` (pastas `Balu/` e `arnaldo verissimo ref/`; pode ser apagada depois).
- `char_balu.py` v2 (gerado aqui com o `bpy` 4.5 do pip — o mesmo `lib.py`): o cabelo era uma calota menor que a
  cabeça (ficava careca com uma faixa das mechas em volta) → massa fechada (`hair_volume`: topo, topete e nuca) +
  mechas com brilho de gel (`hairshine_balu`); bigode maior com pontas caídas e cavanhaque achatado no queixo; tronco e
  braços mais largos (`width 1.12`, perfil e `arm_r` maiores, mangas mais grossas); gola de polo aberta; `jeans_hip`
  cobrindo o quadril (a barra da polo aparecia entre as pernas). Textura `shirt_balu`: polo verde-clara (desenho base).
- `baluAxe` refeito pela referência (lâmina em barba, miolo escuro com furos, ponta-lança, gancho, cabo de madeira com
  faixa de pano em espiral); pomo de pantera e veias mantidos.
- Arnaldo/Anfitrião/Veríssimo: visual provisório pelas referências (espada da referência, óculos rosa, fios neon,
  Veríssimo sem casaco) — entram na main e na seleção, mas continuam fora do changelog dos jogadores.

## (anunciado na v3.10.0) — Arnaldo Fritz → O Anfitrião e Senhor Veríssimo

Pedido do usuário: só entra no changelog dos jogadores depois da implementação completa (modelos do Blender).
- Novos no elenco: `arnaldo`, `verissimo`; forma `anfitriao` (detalhes do kit no TODO, seção dos próximos lutadores).
- Modelos provisórios em `MODEL_VARIANTS` (corpo do Joui / Lírio + `addArnaldoProps` / `addAnfitriaoProps` /
  `addVerissimoProps`); acessórios novos em `weapons.js`: `swordArnaldo` (fita vermelha), `pocketWatch` (tampa
  articulada; com a Relíquia os ponteiros giram sem parar), `hostMask`, `roundGlasses`, `mustache`, `necktie`.
- `maskTransform` cena `watch` + clipes `watch_open` / `watch_raise`.
- Especial novo `hostGame` (roleta; aviso por `telegraph`); habilidade nova `gameRule` (ticker do mundo,
  `world.activeRule`; conta pulos e dashes por `Fighter.jumps` / `Fighter.dashes`).
- `ranged.chaos` (efeito sorteado por disparo, em `fireProjectile`); projéteis aceitam `launch`; puxão do projétil
  aceita `onHit.pull.anim/sound`; `dashStrike` aceita `guardBreak`; `selfBuff` aceita `extraHit`
  (`checkMeleeHit`: corte extra depois de cada golpe físico que acerta).
- Passivas `chronoSense` (em `applyHit`: `trySubstitution({ free: true })`, recarga `chronoCd`) e `verissimoSecret`
  (em `takeDamage`; `secretUsed` por partida, `secretRound` contra o Kian).
- Testado no navegador: transformação, roleta (aviso + dano 200–300), Regra do Jogo, Disparo do Caos, Percepção
  Cronológica, corte extra (26 → 38), Segredo de Veríssimo (fica com 1, o próximo golpe derruba), Emissor puxando e
  Finta quebrando a defesa. `npm run check` com as regras novas.

## v3.9.2 — Seleção online no celular

- Causa: na partida online `body.netplay #screens` tinha `pointer-events: none` (cliques não eram sincronizados entre
  os dois aparelhos), então no celular — sem teclado/controle — não havia como escolher.
- `Screens.js` `NET_UI` + `onTap`: no online o toque vira um código (1–249: item/lutador, 250: confirmar/COMEÇAR,
  251/252: página) que viaja nos `flags` do quadro sincronizado (`main.js` `packLocal`, bit 1+, com o nº da tela
  `uiSeq` nos bits 11+); `applyNetTaps` aplica nos dois aparelhos no mesmo quadro via `screen.netTap(code, slot)`.
  Toque de uma tela que já fechou é descartado. Telas: seleção, configurações, cenário, pausa (só quem pausou) e
  vitória (classe `net-taps` libera o toque nelas).
- Seleção online: cada jogador só toca na própria grade (cabeçalho "VOCÊ"); os dois escolhem e confirmam ao mesmo
  tempo.
- `__game.devNet(sessão)`: teste do online sem internet (duas abas ligadas por `BroadcastChannel`).
- Testado com Playwright: dois celulares deitados (844×390, toque) escolhendo juntos, convidado confirmando antes do
  anfitrião, COMEÇAR, configurações e cenário — os dois chegam ao carregamento com as mesmas escolhas.

## v3.9.1 — Celular

- `HomeScreen`: destaque da opção por `pointerenter` só com `pointerType === 'mouse'` (o `mouseenter` mudava a tela
  no "hover" do toque e o navegador engolia o 1º toque).
- CSS (celular deitado): `.panel .abilities` compacta (38×26, só `.k`, recarga e `.ready`) em vez de escondida.
- `HUD`: `nocost` ignora quem tem a passiva `bloodPrice`.
- `actionLabel` com `source === 'touch'` usa `BUTTON_LABELS.touch` (antes caía nas teclas do teclado: "J", "E+K").
- Testado com Playwright em modo celular (844×390, toque): um toque abre o submenu e um toque escolhe.

## v3.9.0 — Tela inicial nova

- `ui/titleStage.js` (`TitleStage`): fundo 3D dos menus — 5 lutadores (`LINEUP`) em idle com `SpotLight` de contorno
  na cor do poder, chão + círculo ritual aditivo girando, `FogExp2`, cinzas (`Points`), câmera com push-in/balanço;
  montado em `ready()` quando os .glb carregam. Substitui os anéis antigos (`menuScene`) em `main.js`.
- `HomeScreen`: logo novo (`.t-arena`, `h1[data-text]` com gradiente animado + glitch em `::before/::after`,
  `.elements`), `.vignette` e `.grain`; sem o SVG do sigilo. CSS: layout de tela grande (título no terço de cima,
  menu em coluna à esquerda com o logo no canto).
- Bug dos modelos invisíveis: `rigFromGLB` marca `userData.sharedGeometry` / `material.userData.sharedMap`;
  `World.dispose`, `SelectStage.dispose`, `portraits` e a Marionete não liberam mais geometria/textura compartilhada
  do .glb (liberar derrubava as cópias da seleção).
- `maskTransform`: esconde `sp.prop` no modelo base depois de transformar (e se a cena for cancelada).
- `kamikaze` reescrito: granada de luz (mesma regra da Supernova, `f.threatLob` para a CPU) → cutscene
  (corre, escopeta `shotShare`, pinos, explosão) → morte; erro = `stun` com `whiffRecovery`, sem se explodir.
- Ranged `type: 'beam'` (`Fighter.startBeam`): raio canalizado com ponta que persegue (`track` m/s), pulsos de
  `damage` a cada `tick` sem reação (dá para fugir). `labirinto_elmo.ranged` usa ele.

## v3.8.2 — Supernova com granada de luz

- `supernova`: sem `telegraph`; o especial começa com uma granada de luz real (arco de `sp.flash.flight` s até onde o
  alvo estava, raio `sp.flash.radius`). No estouro: fora do raio / invulnerável → "DESVIOU" ou erro; defendendo de
  frente para a Erin → "COBRIU OS OLHOS!"; senão "CEGO!" e a cinemática antiga (corre, escopeta, granada) começa
  (`startCinematic`, alvo com a animação `fear`). Erro: `stun(missRecovery)` com `whiffRecovery`.
- `f.threatLob` expõe a granada no ar; a CPU esquiva/defende perto do estouro (mesma chance do aviso).
- Testado: parado → cinemática (225); saindo de baixo → erro; esquiva → erro; defesa de frente → erro.

## v3.8.1 — A máscara de gás da Erin

- `gasMask()` (weapons.js) refeita: concha de borracha (metade frontal de esfera), lentes com aro + vidro/halo
  `glowMat`, bocal e tampa, cartucho na bochecha, dois `TubeGeometry` brilhantes até o peito, alças.
- `addErinProps` cria a máscara escondida no socket `mouth` (a cena leva das mãos ao rosto com `carryProp`);
  `addErinCaosProps` só a mostra.
- `maskTransform`: cena `gasmask` (clipe novo `madness_kneel` → `mask_lift`) e `sp.tint` (cor da cena/aura; Erin verde).

## v3.8.0 — Máscaras como nas referências

- Referências: GIFs do usuário (branch `refs-gifs`, `mascarados ref anm/`), análise em `Referencias visuais/ANALISE.md`.
- `maskTransform`: cenas `helmet` (Labirinto) e `mutilador` (Aguiar) com planos pela altura real do rosto, `PointLight`
  que vai da cor do poder ao vermelho, clarão vermelho e buff `killerIntent` (aura vermelha até o fim do round).
  `carryProp` leva o acessório das mãos à cabeça (malha presa ao esqueleto não é movida — a do Aguiar só aparece).
  `labirinto` expõe `props.helmetOn.parts`. Clipes novos: `mask_hold`, `mask_lift`, `mutilador_mask`, `bands_spread`.
- `ghostBands` (Kemi): anéis nos cotovelos/ombros que chicoteiam (rastro vermelho), `bands_spread` e `killerIntent`.
- Juan: `bloodEruption` na `heavyProtection` com `bloodArmor`; forma `diabo` com nome "PORTADOR DO TRONO".
- Erin (`erin_caos`): passivas `noSanity` (energia travada em 0 — `addEnergy`, regen e `spendEnergy` pagam em vida) +
  `bloodPrice` (1 de vida por ponto, mínimo 3%); dano ×1,35; especial sem custo. HUD: `.bar.energy.locked`
  ("SEM SANIDADE"). `kamikaze`: ao encostar num alvo que não esquiva → cinemática (rosto, granadas, os dois,
  `pullBack`) e a explosão aos 1,9 s; a morte dela espera o fim da cena (`setVisible(false)` até lá).

## v3.7.1 — Nomes dos assassinos

- `name` das formas dos Mascarados sem o nome do agente: `fantasma` → "A FANTASMA", `labirinto_elmo` → "???",
  `aguiar_mutilador` → "MUTILADOR NOTURNO" (a HUD mostra `def.name` da forma ativa).

## v3.7.0 — Especiais com aviso + máscaras na Transformação

- Novos tipos de especial: `maskTransform` (cena de pôr a máscara/capacete → `transform` para `sp.form`, +bonusHealth;
  `sp.prop` aparece no modelo base durante a cena) e `kamikaze` (pinos → corre `sp.speed` até `sp.contact` ou `sp.run`
  s → explode `sp.damage` em `sp.radius`; defesa de frente leva `guardedMult` e quebra; quem usa marca
  `sacrificeWin` e morre). `Match.endRound`: os dois em K.O. → vence quem tem `sacrificeWin`.
- `MODEL_VARIANTS` em `models/index.js`: formas que reaproveitam um .glb com acessórios diferentes
  (`labirinto_elmo` com `helmetOn`, `aguiar_mutilador` com `maskOn`, `erin_caos` com `gasMask()` procedural no socket
  `mouth`).
- Formas novas (`characters/forms/`): `labirinto_elmo`, `aguiar_mutilador`, `erin_caos` (espalham o kit base e
  sobrescrevem). Awakenings de Labirinto/Aguiar/Erin viraram `maskTransform`.
- Labirinto: sem `helmetForm`/`consumeMoment`/`chaosStorm` no kit base (entram Mapa Sanguíneo `predatorScent` e
  Capturar Momento `blessing`); `abyssMaze` não mostra mais o capacete. Aguiar: sem `maskForm` (entra Ataque Especial
  `heavyBlow`), especial sem `prepare.showProp`.
- CPU: `sacrificeOk` — só usa o especial `kamikaze` se o adversário tiver vida ≤ 80% do dano.

- Novo `src/combat/specials/telegraph.js`: tipos de especial que acertam à distância sem projétil definem
  `telegraph(f, sp)` → `{ time, anim, mark }` (ritual 0,85 s `cast_up` · abyssMaze 0,85 s · spiralSnipe 0,8 s
  `sniper_kneel` + mira · supernova 0,75 s · teleportStrike 0,7 s `iai_ready` · mistField 0,8 s só com
  `flowerStorm`). `special.telegraph` no personagem sobrescreve (objeto) ou desliga (`false`).
- `Fighter.updateSpecialStart`: depois do preparo (0,45 s) roda o aviso (ainda em `specialStart`, então golpe
  interrompe); no fim, `telegraphMissed`: fora de alcance / alvo sumiu / alvo em `dodge`, invulnerável ou que
  esquivou/substituiu nos últimos `TELEGRAPH.evadeWindow` (0,45 s) → `whiffSpecial` (ERROU, `stun` 0,6 s sem
  Substituição — `whiffRecovery`). Defesa de frente continua no `trySpecialBlock` de cada tipo.
- `lastEvadeAt` marcado em `tryDodge` e `trySubstitution`; `senseDodgeThreat` conta o aviso como ameaça (gasta a carga).
- CPU: perto do fim do aviso esquiva para o lado (ou defende sem carga) com chance `min(0,92, (block + dodge) × 2)`.
- Esquiva: `COMBAT.dodge.emptyLockout` 3 s — `spendDodges` ao zerar trava o acúmulo de dano (e zera o acumulado);
  HUD marca a barra com `.dodges.locked`.
- TODO: seções dos próximos lutadores (Arnaldo Fritz → O Anfitrião, Senhor Veríssimo, espada compartilhada) e do
  redesenho da tela de início / HUD / identidade.

## v3.6.0 — Defesa estilo Storm + escapes

- Esquiva: `COMBAT.dodge.damagePerCharge` 120 → 70.
- △ → ○ / △ → □: `chordWithCarga` passa a medir o tempo desde o aperto do △ (`COMBAT.cargaComboWindow` 0,4 s) em vez de
  usar a janela da sequência do especial (`cargaWindow` 2,5 s, que ainda vale para △ → △ → ○).
- Defesa + direção: `updateBlock` não anda mais (removidos a defesa andando e `block.moveSpeedMult`); com a direção
  segurada emenda `startDash('step')` (passo 2,6 m / 0,2 s / recarga 0,38 s, animação `dodge`), de frente para o rival.
- Substituição: também no estado `stun`; marca `opp.combo.blocked` (a sequência do atacante não emenda e ele recua como
  em golpe defendido) e zera `opp.airCombo`.
- Verificado no navegador com `src/dev/testkit.js` (substituição no meio do combo de ○, saindo de atordoamento, △ → ○
  rápido × lento, passos da defesa).

## v3.5.1 — Substituição corrigida

### Posicionamento da substituição (v3.5.1)
- Bug: `Fighter.trySubstitution` chamava `findSpotBehind(arena, opp.pos, …)`; `opp.pos` (Vector3) não tem `yaw`, o
  cálculo dava `NaN` e a função sempre retornava `null` — a substituição nunca acontecia (L2 apanhando não fazia nada).
- Novo `findSubstitutionSpot` (`positioning.js`): passo curto para o lado em relação ao atacante
  (`COMBAT.substitution.sidestep` 1,2 m + `back` 0,4 m), lado escolhido pelo direcional (sem direcional: direita,
  depois esquerda), recua se os lados estiverem bloqueados e, sem espaço, fica no mesmo lugar. Determinístico (online).
  Remove `COMBAT.substitution.behind`. Testes em `tests/positioning.test.js`.

## v3.5.0 — Substituição aprimorada + Online pronto

### Posicionamento da substituição (v3.5.0)
- `Fighter.trySubstitution` usa `findSpotBehind` para escolher um local livre atrás do oponente, considerando hitboxes, obstáculos e limites da arena. Sem local seguro, a ação não consome carga nem recarga.
- A substituição mantém o cancelamento do hitstun/combo, a invulnerabilidade breve e os efeitos; a lógica é determinística para os dois lados no modo online.

### Modo online pronto
- A changelog para jogadores registra a disponibilidade das salas públicas/privadas por código e das partidas sincronizadas já implementadas em `NetSession`.

## v3.4.1 — Substituição no lugar

### Posicionamento da substituição (v3.4.1)
- `Fighter.trySubstitution`: remove o cálculo de coordenadas atrás do oponente; o lutador conserva X/Z ao escapar, zera Y/velocidade e recebe invulnerabilidade breve. Player e CPU usam a mesma implementação.
- Remove `COMBAT.substitution.behind`; atualiza os textos do README, dos movimentos e do TODO.

## v3.4.0 — Super Difícil de verdade

### Vitória sem duplicar formas + Super Difícil mais forte (v3.4.0)
- `Match` (fim da partida): na equipe, a forma (`winningFighter.def`) entra NO LUGAR do personagem base.
- `superhard`: think 0,05–0,1 s, block 0,42, dodge 0,3, perfect 0,75, subst 0,12, combo 5–7, rush 0,85, vertical
  0,9, tech 1; `edge` { dealt 1,15, taken 0,85 } → `Fighter.cpuEdge` (damage.js). Reações novas (smart): punição
  imediata de abertura a < 2,4 m (combo sem esperar o think) e esquiva lateral de projétil vindo na direção dela.
- Medido (12 lutas, Super Difícil × Muito Difícil): 7 × 5 → **11 × 1** (10 vitórias por 2 × 0).
- Deus da Morte: especial `ageGrab` (novo, `specials/ageGrab.js`) — preparo de 0,55 s avançando (`dm_lift`), agarra
  se estiver a ≤ 2,6 m × tamanho × 0,6; cena de 2,8 s pelo pescoço; `ageVictim`: materiais de cabelo/barba → branco e
  pele → acinzentada (clonados por malha, restaurados no fim), `rig.body` 0,9 de altura e inclinado; buff `aged`
  até o fim do round (mult 0,6 em tudo, speedMult 0,7, noRegen). `canStart` recusa quem já está `aged` (1x por
  round). 150 de dano, recarga 60 s.

## v3.3.0 — CPU que aprende

### IA que aprende + esquiva (v3.3.0)
- Nível `superhard` (Super Difícil) em `CPU_LEVELS` (IA e configurações): mistake 0, think 0,07–0,14 s, perfect 0,5,
  `smart` (defesa lida pelo perfil do jogador; atiradores — □ com alcance ≥ 14 e tiro carregado/forte — ficam a 7 m) e
  `learn`.
- `src/ai/learner.js`: bandit contextual por tabela. Estado = distância (4 faixas) × estado do adversário (ataca /
  defende / vulnerável / neutro) × vida baixa. Ações (`CpuController.options`): combo, agarrão, defender, recuar,
  dash, □, cada habilidade, especial, teleporte/dash longo, carregar, esperar — cada uma com um prior. Escolha:
  softmax(log prior × 0,6 + Q × 2,2 × confiança) com 8% de exploração. Recompensa 1,5 s depois: (dano causado −
  1,1 × dano recebido) / 100 (`Fighter.dmgTaken`, total da partida). Tabela do personagem + geral (`_all`).
  Perfil dos jogadores HUMANOS (adversário sem `input.cpu`): por faixa de distância, quanto atacam / defendem / pulam /
  atiram (`playerTendency`).
- Persistência: `localStorage` 'arena.ai.v1' (só o delta deste navegador) + `public/ai/learned.json` (vai com o jogo,
  `loadLearned` no boot). No dev, `saveLearned` faz POST `/__ai/learned` e o plugin `ai-learned` (vite.config.js) soma
  o delta no arquivo (o watch ignora `public/ai/**` para não recarregar a página). Salva no fim de cada round
  (`World.roundNo`) e de vez em quando. O servidor de equilíbrio usa os mesmos plugins (treino CPU × CPU também salva).
- Esquiva: `tryDodge` não gasta mais na hora; `settleDodge` (ao sair do estado) gasta 1 carga só se `dodge.threat`:
  golpe/ritual/especial do adversário em andamento a < 3,6 m, projétil inimigo a < 1,8 m, ou acerto anulado pela
  invulnerabilidade (damage.js). Desviar de Balas (Gal): projétil não gasta.
- Medido (12 lutas CPU × CPU, Super Difícil × Muito Difícil, pares variados): do zero 6 × 6; com os priors ajustados
  (combo pesa mais de perto, habilidades sem abertura pesam menos) e o que aprendeu nas 12 anteriores, 7 × 5. O
  `public/ai/learned.json` sai com esse treino inicial CPU × CPU (sem perfil de jogador — esse só vem de humanos).

## v3.2.1 — Cinzas da Decadenza

### Decadenza de médio alcance (v3.2.1)
- Projéteis: `a.grow` (novo) — raio de acerto `p.r = radius × (1 + grow × fração do alcance)` e a malha escala junto
  (também vale para NPCs). Visual `decay` solta cinzas claras além da fumaça.
- Dante: Decadenza `range` 20 → 8, `speed` 17 → 12, `radius` 0,65 → 0,5, `grow` 1,6 (até ~1,3 m).
- CPU: só usa o □ se a distância for menor que `ranged.range` + 0,5.

## v3.2.0 — Cada um agarra do seu jeito

### Agarrão próprio de cada um (v3.2.0)
- `src/combat/grabScenes.js`: `GRAB_SCENES[id]` = { beats (2 golpes com anims do kit), fin { t, anim, dur, fx, sound,
  bleed, drain, heal, slow } } para os 16 + Diabo, Fantasma e Deus da Morte; `FINISHERS` (efeitos visuais por poder).
  `Fighter.tryGrab` → `startGrabScene` usa a cena do `def.id` (fallback: os dois primeiros golpes do combo). Dano
  20% + 20% + 60% de 70; o finalizador roda o efeito, fecha a cinemática e arremessa. `check-roster` exige cena para
  todos (forms incluídas).

## v3.1.0 — Agarrão de cinema

### Agarrão em cutscene (v3.1.0)
- `Fighter.tryGrab`: passada a janela `COMBAT.grabTech.window`, `startGrabScene()` — `beginCinematic(self, caught)`,
  `twoShot` + `orbit`, golpes em `def.grab.scene` (opcional: [{ t, anim, dur, share, fx, sound }]) ou, sem ela, os dois
  primeiros golpes do combo do kit (anim + trail → fx 'slash'/'punch'), 20% + 20% + arremesso 60% de `G.damage` (70);
  o arremesso sai com o mundo andando (`endCinematic` antes do `applyHit` final). Escape e erro sem mudança.

## v3.0.0 — Todos despertam

### Despertar para todos (v3.0.0)
- `awakenMode` (novo tipo em `src/combat/specials/awakenMode.js`): cena de 1,4 s (faceClose + orbit, banner, anel,
  flash) e o buff `awakened` até o fim do round (`time: Infinity`; `reset()` limpa os buffs). Campos: `mult`/`affects`,
  `takenMult`, `speedMult`, `cdRate`, `energyRegenMult`, `regen`, `armorEvery`, `unblockable`, `meleeBleed`,
  `bloodArmSide` (+ `bloodArmor`), `heal`, `aura` ('flame' | 'smoke' | 'sigil' | 'blood').
- Fighter: `cdRate` dos buffs acelera as recargas (menos a da esquiva); `energyRegenMult` multiplica a regeneração de
  sanidade; `unblockable` de qualquer buff vale para o físico (antes só o buff `transcend`).
- `awakening` nos 13 kits sem forma (nomes do cânone, ver `lore/membros.json`); `check-roster` exige `awakening` em
  todos; `specialSummary` descreve o `awakenMode`; HUD corta nomes longos na barra.

## v2.7.0 — Barra de Transformação

### Barra de Transformação (v2.7.0)
- `COMBAT.storm` { fillPerHealth 1,4, healthRatio 0,35, overcharge 1 s, decay 1,5 } no lugar de `COMBAT.awaken`.
  `Fighter.storm` (0–100) enche em `takeDamage` (só com `def.awakening` e na forma base) e zera em `reset()`.
  `canTransform()`: barra cheia + vida ≤ 35% (no treino com sanidade infinita: barra cheia e sem a exigência da vida,
  `trainingAwaken`). Em `updateCharging`, com a sanidade cheia, `overcharge` sobe 1/s; em 1 → `startAwakening()`, que
  roda o tipo de especial de `def.awakening` (devilPact / ghostBands / santoPact) direto, sem o preparo vulnerável.
  Fora da carga o `overcharge` cai 1,5/s. Saíram `canAwaken`/`awaken`/`awakened` e o `bonusUseOnTranscend` do Kian.
- HUD: `.bar.storm` (só para quem tem `awakening`), com o nome da transformação, `full` / `ready` (pulsa) e o branco
  do `overcharge`; aviso "SEGURE △: TRANSFORMAR". CPU: com `canTransform()` segura a carga o tempo de encher a
  sanidade + overcharge.
- `santoPact` com `immediate`: a mesma cena, e no fim `riseAsDeathGod` (antes só ao morrer dentro do pacto de 45 s).
- Especiais novos (250, padrão): Juan `cinematicCombo` Hemorragia Severa (faca; `hits[].bleed` novo no cinematicCombo:
  8/s por 5 s no último corte; Faca Predadora rouba vida); Kemi `spiralSnipe` com `path: 'straight'` (novo: bala reta,
  1 s de voo, espiral em volta); Ferreiro `cinematicCombo` Consumir (espada, prep `bladeGlow`).
- Kian: `levitation` (novo tipo): 5 pedras sobem e giram em volta dele em 0,55 s e partem a cada 0,16 s para onde o
  alvo está (24 m/s, 16 de dano cada, dá para defender/sair). A Transcendência (tipo `transcend`) ficou só na
  assistência do Kian (buff no parceiro).
- Gal: buff ainda NÃO aplicado (a medição saiu inválida — servidor de equilíbrio com código antigo); ficaram no motor
  `mindControl.walkTo/noBlock` e `sweepStrike.pull`, sem uso por enquanto. Detalhes no TODO.

## v2.6.0 — Múmia, rastros e vitória de cinema

### Lote 2 do TODO (v2.6.0)
- Fantasma: `bloodBind` com `mummy: true` → `mummyWrap` (`abilities.js`): 10 faixas (cilindros abertos com textura de pano)
  dos pés ao rosto, uma a cada 0,04 s, apertando; pontas soltas; `hold` 1,1 → 2,2 s e o alvo se solta mais cedo
  apertando botões (cada toque tira 0,15 s do `stunTime`). Não está na wiki (adaptação anotada no código).
- `blink` com `a.residue`: 'sigil' (Kian) e 'smoke' (Fantasma).
- Vitória: `World.updateVictoryCam` (aproxima de 1,35× a distância e +0,9 m em 1,6 s, depois balança ±0,07 rad);
  `main.js` reprojeta os nomes a cada quadro enquanto `victoryCam` existe.
- Conferidos e marcados no TODO: ciclo dos elementos (1.1), Sanidade/PE (1.2), tiros amaldiçoados restantes (já
  diferentes), equilíbrio do Dante/Juan com as invocações.
- Equilíbrio depois da v2.5.0 (1 luta por par, 30 lutas cada): Labirinto 50% (era 39%, com a Tempestade em área),
  Erin 60% (Black Hole mais forte), Ferreiro 57% (Conforto/Hipnose) — todos na faixa 35–65%.

## v2.5.0 — Rituais com cara própria

### Lote do TODO (v2.5.0)
- `healOverTime` com `a.style` ('mist' Dante, 'ash' Erin, 'blood' Xande, 'comfort' Ferreiro), `a.stillBonus` (Dante 1,25)
  e `a.breakOnHit` (Ferreiro); buff `healing` com o nome do ritual (antes todos eram "PARADISO"). Valores: Erin 80 em
  1,8 s (cânone: mais forte que Dante/Joui), Dante 60 (75 parado), Xande 70, Ferreiro 100 em 4 s.
  Nota: a anotação antiga do TODO (Black Hole como zona de dano) estava errada — no cânone é cura.
- `hypnoSpiral` (novo, Ferreiro): tubo em espiral de Lodo no chão; buff `hypno` com `spiralTo` (em
  `Fighter.moveInputWorld`: o corpo anda em volta e para dentro do centro, os comandos valem 30%) e `noBlock`;
  centro a `offset` 1,6 m do alvo, do lado do Ferreiro; chegou (ou acabou o tempo) → `stun` 0,8.
- `chaosStorm` (novo, Labirinto): aviso de 0,55 s e 8 raios em 2 s num círculo de 3,2 m (metade mira o alvo se ele
  ainda estiver na área), 20 de dano cada. Teste: parado na área 72, saindo 0.
- Aghata: Facas Amaldiçoadas com `boomerang` (alcance 20, velocidade 30).
- `spiralSnipe`: trajetória `CatmullRomCurve3` em volta do alvo (raio até 8 m) em `sp.flight` 1,6 s com a espiral em
  volta da curva; câmera `chaseShot` presa à bala e corte no rosto do alvo; fim em 1,5 + voo + 1 s.

## v2.4.0 — Chegou o Balu

### Novo lutador: BALU (`src/characters/balu.js`)
- Modelo `tools/blender/char_balu.py` (Builder 1,08 × 1,14 × 1,05 ≈ 1,90 m; sem a orelha direita — espiral pintada no
  rosto; polo com gola grande e mangas arregaçadas, cinto com a fivela do Amuleto, sapato social; cabelo com gel,
  bigode e cavanhaque em malha). Texturas `face_balu`, `shirt_balu` (flores amarelas), `arms_balu`, `jeans_balu`,
  `amulet_balu` (`textures.js`). Armas `baluAxe` (pomo de pantera, veias) e `demonMace` (`weapons.js`);
  `addBaluProps`. Auditoria: 21k triângulos, altura 2,14 (Lírio 2,09).
- Kit: animações de duas mãos da Lírio (`hammer_*`, `grip.twoHand`); `ground` com `otg` (Derrubar e Atacar);
  □ bumerangue com `returnsProp: 'axe'` (novo: o projétil devolve a peça ao dono em todos os caminhos de remoção —
  `Projectiles.giveBack`; `hideRangedProps` espera o machado voltar). `demonAxe` (novo tipo): custo em vida
  (`hpCost`), troca `axe` → `demonMace`, buff `bloodBlade` (alcance + sangramento) com `mult` 1,25 e armadura;
  `propLock` impede o machado de reaparecer por cima da maça. Fala Imponente = `caiDentro` com `near: 99`.
  Especial `cinematicCombo` com `prepare.hideProp` (novo: troca de peça no especial e devolve no fim).
- Integração: `ROSTER`, `models/index.js`, `vic_balu`, falas (`dialogues.js`: 30 vitórias novas + trocas com
  Arthur/Dante/Agatha/Joui/Kian/Juan), assistência (Colete no parceiro / machadada), `lore/membros.json` (id),
  `check-roster` com contagem de confrontos dinâmica (240) e verificação do kit do Balu.
- Equilíbrio (CPU × CPU, 2 lutas por par, 60 lutas): **Balu 50%** — melhor contra Arthur e Kemi (4/4), pior contra
  Joui, Erin e Juan (0/4). Dano: sangramento do Amaldiçoar Arma, machadadas laterais/cruzadas, especial e o giro.

## v2.3.2 — Equilíbrio: rápidos e pesados

### Equilíbrio (CPU × CPU, 75 s)
- `stats.attackSpeed` (novo, `characters/index.js` → `applyAttackSpeed`): divide `dur`, `active`/`actives`, `iframes` e
  `motion.t` de todos os golpes físicos; a animação acompanha (toca com a duração do golpe). Ágeis: Joui/Aghata/Erin
  1,12–1,18, Xande 1,1, Gal 1,1, Kian 1,14, Labirinto 1,08, Dante/Kaiser 1,06; Juan 0,92; pesados 1,0.
- Pesados com mais vida: Lírio 1350, Ferreiro 1250, Aguiar 1150 (1200 deu 71%, 1100 deu 36%).
- Juan: velocidade 8,1 → 7,6; `lifesteal` 0,15 → 0,10; `masochist` 0,12 → 0,08; sangramento do Banho de Sangue 5/s·2,5 s
  → 4/s·2 s e da meia-lua 3 → 2/s; Vínculo 0,4 → 0,3; `bloodHardens` 220 → 400, a armadura automática dura
  `autoDuration` 0,6 e põe a habilidade na recarga inteira (era a causa: 82% mesmo depois dos outros cortes).
- Gal: Velocidade Mortal (R2 + △, `selfBuff` ×1,3) e `meleeDrain.giveEnergyToAttacker: true`.
- Medições: rodada geral (1 luta por par) Aguiar 71 · Juan 71 · Kemi 61 · Joui/Ferreiro 57 · Kaiser 54 · Xande/Lírio 50 ·
  Dante/Erin 43 · Arthur/Labirinto 39 · Aghata/Kian 32 · Gal 29. Depois dos ajustes: Juan 61% (56 lutas), Gal 41% (56),
  Kian 54% (28), Aghata 39% (28).

## v2.3.1 — Interface e carregamento

### HUD e carregamento
- `.ab .n` com `line-clamp: 2` + `overflow-wrap: break-word`; classe `long` (8,5 px) para nome > 18 letras ou com palavra > 10 letras; `title` com o nome inteiro (`HUD.js`).
- `vite.config.js`: `manualChunks` → `three` (node_modules/three, ~608 kB) e `personagens` (`src/characters`, `src/anim`, ~144 kB); principal ~488 kB; `chunkSizeWarningLimit` 650 só por causa do three. Testado no build (`vite preview`, porta 3032): carrega e luta sem erros.

## v2.3.0 — Ajustes do TODO

### Lote 1 do TODO
- Santo Berço: `cfg.mist` → `makeMist` (`glbArena.js`): sprites com textura radial (canvas), anel baixo girando (`inner`/`radius`/`swirl`) e `banks` fixos (sobre o labirinto em z ≈ −40); `raycast` vazio (não entra nos raios da câmera); névoa do céu 0,014 → 0,018.
- CPU (`CpuController.produce`): antes de pensar, procura invocação hostil FRACA (`isClone` ou `maxHp ≤ 120`) a < 5 m e mais perto que o rival (ou rival > 4 m): anda até ela e bate (a mira do golpe já escolhe o NPC mais perto). Transportar do Diabo com `ai: { max: 2.2 }`.
- Arthur: passiva `bloodPrice` (`hpPerPoint` 2, `minHealth` 0,15). `Fighter.bloodPrice(cost)` → vida a pagar (0 = sanidade; −1 = não dá) e `payCost(cost, blood)`, usados em `useAbility` e `trySpecial`.
- Diabo: novo tipo `veinChains` (o `bloodBind` continua para Lírio e Fantasma): acerto direto no alcance/arco, `stun` pelo `hold`, 4 correntes `fx.chain` do peito do alvo (segue o alvo) até âncoras fixas no chão a 1,4 m; ticker pingando sangue. `def.drips` + `Fighter.updateDrips` (gotas alternando entre os soquetes das mãos).
- Juan: visual `bloodCrescent` (meia-lua de toro deitada, fio claro) + gotas no caminho (também na Lança); dano 28 → 24 com sangramento 3/s por 1,5 s. Passiva `bloodHardens` (`onHitTaken` acumula `bloodLost`; ≥ 220 → `autoArmor`), ativada em `Fighter.updateBloodShell` com o mesmo buff da habilidade (sem custo; recarga da habilidade vai a ≥ 50%).

### Lote 2
- Aghata: novo tipo `mindSwap` (troca as posições, `stun` + `surprised` e o alvo virado de costas; falha em cinemática/invulnerável) em R2 + ×; Leitura de Rituais em R2 + △ com `selfBuff` (o `selfBuff` agora repassa `takenMult`/`takenKinds`), ×0,6 contra `ability`/`special` por 7 s.
- Aguiar: o `meleeBleed` da máscara vale para `melee` E `ranged` em `damage.js` (antes o machado na corda não sangrava); o `strike.bleed` continua só no corpo a corpo.

## v2.2.0 — O Diabo reformulado (cânone: wiki "O Diabo", habilidades de Hexatombe)

### Poças de sangue (`src/combat/bloodPools.js`, novo)
- `addBloodPool(world, owner, x, z, { radius, life })`: ticker do mundo (some sozinha e no fim do round), contorno de
  respingo determinístico (`splatGeo`, sem `Math.random` — não mexe no sorteio do netplay), até 6 por dono, poça em
  cima de outra só renova/cresce. Atola quem é do outro lado (`bloodPool`, ×0,75). `poolsOf`, `poolAt`.
- Fontes: Lança (onde para, no alvo ou antes da parede), Sangue nos Arredores (`a.pools`), Senhor do Sangue (uma por
  zumbi; o zumbi não desenha mais a própria poça: `noPool`), zumbi morto, Transportar e Pacto.

### Diabo (`src/characters/forms/diabo.js`)
- Lança de Sangue: visual `bloodSpear`; `stick` (fica cravada: o mesh passa a um ticker), `pool`,
  `onHit.impale` (buff `impaled`, velocidade ×0,1). Variações: frente (Lança Cravada 46), lados (Quatro Lanças 4×13
  com passo lateral), trás (recuo 24).
- `devilHate` (novo tipo): buff `enraged` no alvo (`noBlock`, `meleeOnly` + `lockMsg`, `takenMult` 1,2, +10% físico)
  e `hateFeed` no Diabo (+20% dano, ×1,12 velocidade). `Fighter.meleeLocked()` generaliza o "Provocado".
  CPU: `ai: { max: 10 }`.
- `bloodTransport` (novo tipo): poça mais perto do alvo, ou atrás dele; com o alvo a ≤ 2,2 m, arrasta (estado
  `grabbed`, os dois somem) para a poça mais longe (ou uma fenda a ~6 m) e o cospe caído (34 + sangramento).
- `regen.low` (abaixo de 40%: a cada 3,5 s, +34) e `regen.onPool` (relógio ×2 em cima das poças) em `forms.js`.
- Passiva `hatesElement` (Conhecimento ×1,15, "Decepar Máscara").
- Pacto (`specials/devilDeal.js` refeito): cinemática; o Diabo sai na frente do alvo; janela de escolha
  (`sp.choice` 1,6 s) lida no `input` da vítima (○ = `pressed.physical`; Defesa = `held.block` depois de soltar;
  sem escolha = aceita). Aceitar: cura 15%, sanidade cheia, `transtornado` 9 s (sem defesa, ×1,25, drena 9/s e
  metade vai para o Diabo), Diabo +80. Recusar: 3 × 36 sem reação + 70 que arremessa, sangramento 8/s, Transtorno
  4 s. Câmera proporcional a `stats.size`. CPU decide uma vez (`f.pactOffer`; aceita mais com pouca vida).

### Armadura de Sangue (referência: arte do Henri com a armadura)
- `src/models/bloodArmor.js` (novo) — `buildBloodArmor(rig, { weaponSide, yaw })`: peças presas DIRETO nos ossos
  (os ossos crescem no +Y local até o filho; `along()` alinha o −Y da peça com o osso, então acompanha qualquer pose —
  o `rig.attach` copia a orientação do osso NO MOMENTO e ficava torto quando nascia numa pose de guarda). Ombro, peito
  e pés usam um quadro alinhado ao mundo no momento (`worldFrame`) com as direções do personagem (`yaw`).
- Material poroso: furos por células (Voronoi no espaço do objeto, `discard`) com borda escura, carne escura por
  baixo. Lado esquerdo: manga no braço/antebraço, punho, ombro com espinhos, placa e veias no peito, coxa e canela
  (por cima da calça); garras nos dois pés.
- Quem conjura (`a.bloodArm: { side, meleeMult }`, só o Juan, braço da faca): manga porosa no antebraço, mão de
  sangue e `bloodCoat` na faca; +25% físico (`bloodArmBuff`). Assistência do Juan: `takenKinds: ['melee', 'ranged']`.
- `bloodCoat` não pinta mais malhas transparentes/escondidas (o halo da faca virava uma bola vermelha).
- A casca no corpo inteiro (`bloodShell`) saiu (ficou feia).

### Equilíbrio (`runBalance` com `g.quick` envolvido para transformar o Juan no começo de cada luta)
- Diabo desde o 1º round, 28 lutas: 86% → 82% (Lança `bleed` 4/s·2 s → 3/s·1,5 s, `selfMult` 1,2 → 1,15,
  `lifesteal` 0,12 → 0,08) → 75% (`stats.maxHealth` 1250 → 1150). Dante 46% (28 lutas), Juan base 64% (56 lutas).

### Arthur
- Armadura de Sangue removida (não está nos rituais/habilidades dele na wiki); no △ + L2 entra **Analisar Brecha**
  (cânone, Desconjuração 40%): tipo `analyze` com `buffType: 'brecha'` e `takenKinds: ['melee']` (×1,25, 7 s).
  `analyze` passou a aceitar `buffType`/`takenKinds`.

### Outros
- Passo da defesa: `COMBAT.dash.step` (3,4 m / 0,18 s); em `updateBlock`, toque saindo do neutro (`blockStickPrev`).
- Poça de Lodo: `mist.pool` → mancha no chão (MeshStandard brilhante, `splatGeo`) com bolhas; fumaça a 20%.
- NPCs: `riseTime/risePose/vanishPose` (Zumbi rasteja para fora e derrete ao morrer), `scytheTrail` (ponta da foice
  no chão), mash para soltar o agarrão da Marionete (−0,15 s por toque).
- CRLF: arquivos editados por script no Windows voltaram para LF (o repositório é LF).

## v2.1.0 — Marionete e Zumbis de Sangue refeitos

### Modelos das invocações (Blender, `tools/blender/npc_*.py` → `public/npcs/*.glb`)
- Novo tipo `npc_` no `build.mjs` (sai em `public/npcs`); `*_lib.py` são bibliotecas e não viram modelo.
- `npc_lib.py`: ajudantes de peças rígidas (tubo por curva com transporte paralelo, Bézier, anel de corda, elipsoide,
  cone, fita) e juntas (empties `J_*`); `finish()` junta as peças de cada junta numa malha `P_*`.
- `npc_marionette.py`: crânio com mandíbula (`J_jaw`) aberta por fios, cabelo (`J_hair`) com a frente livre, foice de
  ossos no `J_handR`, garra no `J_handL`, estacas, vestido em tiras, Lodo com brilho. Sem cruzeta (fios invisíveis).
- `npc_zumbi_lib.py` + `npc_zumbi_sangue.py` (fraco, magro, cabeça-boca para cima) e `npc_zumbi_sangue_forte.py`
  (massa de músculo, trapézio enorme, cabeça afundada). Saem em pé e retos: a postura vem do jogo.
- `src/models/npcRig.js`: carrega os GLB junto com os personagens (`preloadNpcModels`), converte para toon e põe
  contorno por normal. **Correção:** o contorno era adicionado durante o `traverse` e o `traverse` o visitava de novo
  (recursão sem fim) — agora a lista de malhas é juntada antes.
- `src/models/bloodZombie.js`; `marionette.js` usa o GLB e mantém o provisório (`buildMarionetteProcedural`) como
  reserva.

### Comportamento (`src/combat/npcs.js`)
- `Marionette` generalizada (`configFor`, `buildModel`, `restY`, `pickAttack`, `stepSpeed`, `swingFx`, `bob`) para os
  Zumbis herdarem. Pose de marionete (`posePuppet`) com ruído em degraus (`jerk`, sem `Math.random`: não mexe no
  sorteio do netplay); a pose antiga ficou em `poseLegacy` para o modelo provisório.
- Movimentos Desconexos (passos aos trancos, média 3,6 m/s), Momento Passivo (colisão só com os limites:
  `this.bounds`), Reflexos Perfeitos (`reflex` < 1,6 m), Ironia do Destino (`irony`: cortes em 0,35 s e 0,62 s,
  agarra em 0,82 s → estado `drag` por até 1,1 s, solta com 26 de dano e derrubada; `hitBy` repassa 50% do dano para
  quem está preso com `reaction: false`). `special` (giro) saiu. Traição × 0,4 contra adversário de Energia.
- `BLOOD_ZOMBIE.weak` (90 de vida, 5,2 m/s, garra 12 / mordida em investida 20) e `.strong` (260, 4 m/s, garra 24,
  pancada 42 que derruba, mordida 30). Leais; agachados com os pés no chão (`restY` pela dobra das pernas).
  `isMarionette` agora é só da Marionete (o Zumbi herdava e mostrava a barra preta e bloqueava o especial do Dante).
- `summonBlood` (`abilities.js`): sorteia uma horda de `a.hordes` (`diabo.js`: [f], [f, f], [f, f, f], [f, F, f]) em
  leque do lado do Diabo; uma horda por vez.

### Outros
- `src/ui/portraits.js`: o canvas reaproveitado não era limpo entre personagens — o retrato anterior aparecia atrás
  (fundo semitransparente embaixo). `clearRect` antes de desenhar.
- `npcs.html` + `src/dev/npcView.js` (só no dev): as três invocações lado a lado, com cada golpe em loop e parâmetros
  de câmera/pose na URL (`#focus=0&mode=heavy&at=0.55`).

## v2.0.0 — reanálise geral, recuperação e correções

### Recuperação do histórico
- O commit `29f1170` ("improve mobile play") partiu de uma cópia antiga (`aa0b93d`) e desfez os IDs novos, as 420
  introduções, as vitórias variadas e os valores da Fantasma. Reconstruído a partir de `da2771b` + só a parte mobile do
  `29f1170` + os commits seguintes (`9541e7f`, `5d529c3`, `4fe62ee`), num commit novo (sem reescrever o histórico).
- Uma segunda reversão acidental (12 arquivos antigos gravados às 03:45 por cima do HEAD) foi guardada com
  `git stash` ("reversao acidental 03:45") e não entrou no commit.

### Tela de vitória (`src/game/World.js`, `src/main.js`, `src/ui/Screens.js`)
- `layoutVictoryLineup`: centro na posição do vencedor; câmera testa 16 direções × 4 distâncias com linha livre
  (`arena.blocksPoint`) e sem bloco grande no caminho (raio contra `arena.solids`), preferindo olhar para o meio da
  arena; espaçamento calculado pela largura visível; vencedor no centro e equipe alternando dos lados.
- Nomes da equipe projetados sob cada modelo (`placeVictoryLabels`, refeito no resize).
- Poses próprias em `src/anim/victoryClips.js` (`vic_*`), ligadas em `anims.victory` de cada personagem.

### Interface
- Seleção (PC): ficha com uma linha por habilidade (`.abl` com reticências), especial antes das habilidades, estilo
  em até 2 linhas. Classe `.ab` evitada (colidia com os botões da HUD).
- `specialSummary` em `src/ui/moves.js` usado na seleção, em COMANDOS e no gerador do HABILIDADES.md.
- COMANDOS: `.content` rolável e ▲ ▼ rolam pelo controle.
- Online: `font: … inherit` inválido trocado por propriedades separadas nos campos.

### Mobile (`src/styles.css`, `src/ui/touchControls.js`, `src/main.js`, `src/ui/Screens.js`)
- Altura ≤ 520 px: `.hopt` compacto e logo oculto com o menu aberto (a regra antiga mirava `.menu-home .opt`).
- Altura ≤ 520 px e largura ≤ 760 px: grade 5 × 3, retrato com foco no rosto, lados opacos e sem render 3D da
  seleção (`PHONE_LANDSCAPE` em main.js).
- `touch.sync(..., scene)`: classe `scene` esconde `.t-fight` durante `entrance`/`dialogue`; toque fora dos botões
  vira × (pula). Botão de tela cheia oculto em `.fighting`. Textos de toque no título (`touchOnly`).

### Desempenho (`src/camera/CameraRig.js`)
- `updateOcclusion` e `avoidSolids` a 10 Hz (distância livre guardada entre as checagens): simulação de ~1,9 para
  ~0,45 ms por quadro (CPU × CPU, Orfanato/Santo Berço/Suvaco).

### Equilíbrio
- Rodada geral (210 lutas, CPU normal, 60 s, melhor de 3): Kaiser 75% e Gal Sal 25% fora da margem (±18).
- `gal_sal.js`: `heal` × 0,6 em todos os golpes → 46% (28 lutas). `kaiser.js`: Jab 20, Direto 23, karambit 30, Chute
  giratório 56 (combo 194) → 63% (56 lutas). Tabela completa no TODO.md ("Estado na v2.0.0").

### Validação
- `npm run check`, `npm run build`, `npm run audit`, `npm run moves`.
- Navegador: fluxo completo no PC (título → menu → seleção → configurações → cenário → apresentação → luta → vitória
  solo e equipe em Suvaco, Santo Berço e Ruínas), pausa → comandos, tutorial, online; celular deitado (740 × 360 com
  toque emulado) do título até a luta; retrato pede para girar.

## Correção da tela de vitória
- Restaurada a formação 3D da equipe vencedora sobre a arena da luta; a versão anterior mostrava um retrato recortado em um fundo separado.
- `src/game/World.js` posiciona e anima os modelos de vitória no cenário e ajusta a câmera ao redimensionar.
- `src/ui/Screens.js` e `src/styles.css` exibem texto e opções sem cobrir a arena; a HUD de combate é ocultada no resultado.
- Validação: `npm.cmd run build`, `npm.cmd run check` e simulações no navegador confirmaram a arena e os modelos em vitórias solo e em equipe.

## v1.6.0 — melhorias mobile e navegação
- Registro público correspondente adicionado a `CHANGELOG-CLIENTE.md`; as entradas v1.5.0 e v1.4.0 foram preservadas.
- `src/config/version.js` passou a anunciar a versão 1.6.0, com as novidades v1.6.0, v1.5.0 e v1.4.0 também disponíveis no menu do jogo.

## Interface responsiva sem rolagem
- As telas `.screen`, a página e o documento bloqueiam rolagem e overscroll.
- Seleção de personagens e cenários usam grades e espaçamentos responsivos; em telas baixas, previews e textos secundários são reduzidos.
- A caixa de comandos não rola; menus e novidades usam espaçamento e tipografia compactos em viewports baixos.
- Uma seta no canto superior esquerdo permite voltar das telas internas por toque; os atalhos existentes continuam funcionando.

## Controles touch e navegação
- O HUD de combate virtual só é exibido no estado `fight`; os menus não recebem direcional nem botões virtuais de confirmar.
- As opções e cartões de personagem/cenário continuam acessíveis por toque/clique direto; o changelog tem botões touch para trocar de versão.
- Menus touch exibem a seta de voltar quando aplicável e a opção de fullscreen.
- A opção local P1 vs P2 é ocultada nos modos solo e equipe em dispositivos touch.
- A interface touch bloqueia o modo retrato com um aviso para girar o dispositivo.
- O viewport desativa zoom e os gestos de pinça do Safari são prevenidos.
- Foi incluído um botão de fullscreen com atualização de estado, tratamento de erros e aviso quando a API não está disponível.
- As instruções de teclado/PC são ocultadas em dispositivos touch e substituídas por orientações de toque na tela inicial.

## Texto público
- Os textos do changelog exibido no jogo foram reescritos em linguagem voltada a jogadores, removendo contagens, nomes de estruturas internas, ferramentas e detalhes de implementação.
- `CHANGELOG-CLIENTE.md` contém a versão pública e o histórico de novidades para jogadores.
- Este arquivo administrativo registra as alterações de implementação e validação desta entrega.

## Arquivos de implementação
- `index.html`: bloqueio de zoom via configuração do viewport.
- `src/main.js`: detecção compartilhada de dispositivo touch e prevenção de gestos de zoom no iOS.
- `src/ui/touchControls.js`: visibilidade dos controles por estado, botão fullscreen e aviso de orientação.
- `src/ui/Screens.js`: menus adaptados a touch; ações de navegação na seleção de cenários.
- `src/styles.css`: layouts compactos e sem rolagem para telas, menus, seleções e comandos.
- `src/config/version.js`: linguagem simplificada nas novidades exibidas dentro do jogo.

## Validação
- `npm.cmd run build` — concluído; Vite reporta o aviso já conhecido de bundle acima de 500 kB.
- `npm.cmd run check` — verificações de elenco, diálogos e nomes concluídas.
- `git diff --check` — sem erros de whitespace.
- Testes no navegador confirmaram a orientação obrigatória em retrato, menus sem controles de combate, toque direto nas opções e P1 vs P2 local disponível no desktop, mas não em touch.
- Medições no navegador confirmaram que a seleção de cenários cabe na viewport em desktop e paisagem mobile sem sobreposição.

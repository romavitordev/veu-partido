# TODONOW: só o que falta fazer

Separado do [TODO.md](TODO.md) em 2026-12-25, a pedido do dono. O `TODO.md` continua sendo o original, com o histórico, as decisões e os
detalhes de cada pedido. Aqui fica só o que ainda não foi feito, em ordem de prioridade.

**Como usar:** terminou uma tarefa? Apague a linha daqui e marque `[x]` com a versão no `TODO.md`. Pedido novo entra nos dois.

- **Lançada:** v7.26.0 (Badala o Sino), 2026-12-26.
- **PROPOSTA** = ideia nossa, o dono pode mudar.
- **[dono]** = depende de uma decisão, de um aparelho ou de uma conta do dono.

---

## 1. Conferir jogando

- [ ] Floresta à mão do começo ao fim, com controle e no celular. **[dono]**
- [ ] Ouvir a Aghata e as vozes regravadas. **[dono]**
- [ ] Coop entre dois computadores de verdade: Floresta e Kerberos (no mesmo computador, dois jogos ligados ficaram iguais). **[dono]**
- [ ] Labirinto e Dante com controle e toque de verdade; os botões novos no celular. **[dono]**

## 2. Personagens

**Começado**
- [ ] **Cenas dos especiais em equipe** (Transtornados, Kelvin e Varredura): o código está guardado no computador (`git stash`, "Cenas dos especiais em equipe"). Falta terminar,
      traduzir as falas, ver as cenas e passar pelo Juiz.

**Novos**
- [ ] **Equipe dos Couraças** (Hexatombe, donos do Ferro Velho): pedida em 2026-12-26. Pesquisa pronta em `lore/EQUIPES-HEXATOMBE.md`; ordem e kits propostos no
      `TODO.md`. Próximo passo: modelos de Escarlata, Ana e Argano. **[dono]** Torvo, preso à cruz: lutador ou apoio da Escarlata?
- [ ] **Samuel Norte**, para fechar a fileira do Jaser e da Mia. O dono disse "agora não". Aparência, kit e ligações já planejados no `TODO.md`.
- [ ] **Aracnasita jogável**, equipe Outro Lado, ao lado do Carente.
- [ ] **Nova ordem das equipes na seleção**: só quando todos acima estiverem prontos, senão ficam buracos.
- [ ] **Skin do Kaiser de Desconjuração**, sem a cicatriz.
- [ ] Mais para a frente: protagonistas de O Segredo na Ilha, os outros membros da Vigília, versões por temporada, Daniel Hartmann
      (ideia nossa).

**Especiais em equipe com cena própria** (hoje usam a cena padrão)
- [ ] Transtornados · [ ] Equipe Kelvin · [ ] Equipe de Varredura

**Especial próprio**: 35 personagens ainda usam o padrão (contado no código em 2026-12-25)
- [ ] Ordem: Balu, Rubens, Beatrice, Fernando, Tristan, Ivete, Veríssimo, Cristopher, Calisto (Enigma do Medo)
- [ ] Os Cinco: Guizo, Lírio, Chico, Morato
- [ ] Escriptas: Gal, Boris
- [ ] Mascarados: Dalmo, Aguiar, Jae, Juan
- [ ] PSIKOLERA: Eloy, Cindy, Caio, Franco, Alê
- [ ] Vampiros: Raziel, Sabara · [ ] Vigília: Maedb · [ ] Ordo Calamitas: Celestine, Gaius
- [ ] Relíquias e Santo Berço: Ferreiro, Magistrada, Porteiro · [ ] Outro Lado: Carniçal, Quibungo, Succ

**Kits**
- [ ] Lista dos kits antigos que ficaram para trás, para o dono escolher por onde começar. **[dono]**
- [ ] Bateria de balanço do Calisto, as duas versões.
- [ ] Kaiser: a C.R.I.S (Joui, Beatrice e Gal já estão resolvidos no código).

**Falas e vozes**
- [ ] Aaron nas cenas do Outro Lado: trocar as falas escritas por gestos ou Libras.
- [ ] Thiago Luzidio: falas próprias depois da transformação.
- [ ] Voz para as duas Liz e a Equipe E.
- [ ] Trocar o serviço de voz por um com licença clara. Outro projeto do dono usa o Piper, com duas vozes masculinas em português. **[dono]** ouvir uma amostra;
      precisa baixar uns 60 MB por voz.

## 3. Modelos a refazer ou polir

**Refazer do zero**
- [ ] Eloy, Carina, Veríssimo, Fantasma e Ferreiro.

**Polir, com o defeito já anotado**
- [ ] Nando (dobras da calça, gola) · [ ] Aaron · [ ] Giovanni (arames) · [ ] Cleo (franja) · [ ] Tarrafa (costura da barriga) · [ ] Thiago de Iniciação
- [ ] Miguel · [ ] Hoteleiro · [ ] Carente e a criança · [ ] Luzidio · [ ] Mariana · [ ] Arthur, Joui e Cesar de O Segredo na Floresta
- [ ] Kenan (os dois) · [ ] Zumbi de Lodo (boca) · [ ] coração do Santo · [ ] árvore oca · [ ] Liz (as três versões) · [ ] Portador do Trono
- [ ] Minerador (braços curtos, picareta) e Minerador em fúria (caco do olho, veias) · [ ] Succ (calombos, língua que estica) · [ ] Porteiro (mangas, colete)
- [ ] Taverneiro (bigode, mancha do avental) · [ ] Fazendeira (peitilho, chapéu) · [ ] Jennifer (cicatriz, versão da graphic novel)
- [ ] Rancor e Mosto (ombros e costas de boneco) · [ ] Dara (dobras; pesada demais) · [ ] Damir de Hexatombe (rasgos, bandagem) · [ ] Espreitador · [ ] Carniçal
- [ ] Thiago: animação própria da espada longa.

**Cenários**
- [ ] A Mansão, a Torre (4,2 MB, a meta é 2,5) e o bunker.

**Ferramentas de modelagem** (as três últimas vieram de outro projeto)
- [ ] A mão padrão tem uma face presa entre os dedos em todos os personagens.
- [ ] Conferir sozinho, no `build.mjs`, se algum pedaço da malha ficou do avesso.
- [ ] Osso auxiliar de ombro e pesos espalhados para corpos largos: Ferreiro, Mosto, Rancor.
- [ ] Mão que fecha até tocar a arma. Começar pelas de cena de perto: revólver, sinalizador, espadas.

## 4. Outro Lado

- [ ] Revisão das melhorias: achar as fracas, as repetidas e as que nunca compensam. Medir antes de mexer.
- [ ] Novas melhorias permanentes para a loja da Aghata: levar a lista ao dono. **[dono]**
- [ ] Olhos que seguem o jogador no Estrangeiro, no Anfitrião e no Carente.
- [ ] Som abafado e eco por sala no Labirinto, no Hotel, na Mansão e no bunker.
- [ ] Ato 1 de Santo Berço: a cena do Ferreiro na Ferraria e os favores.
- [ ] Requisitos secretos de fase: quais fases e quais requisitos. **[dono]**
- [ ] Painel do baú: passa sozinho de item em item ou o jogador escolhe? **[dono]**
- [ ] Teclas ainda fixas: 1 a 5, Z, G, C, F, Q, R e os cliques do mouse.
- [ ] Conferir se é preciso apertar Esc duas vezes para pausar jogando com o mouse.
- [ ] Samhain: inimigos fantasiados, em que acertar um aldeão de verdade custa caro.
- [ ] Mais para a frente: uma fase só do Carente, dupla online com até 4 jogadores, fusões do kit do personagem, outros mapas de ondas.

## 5. Cenários de luta

- [ ] Polir: Palco do Anfitrião, Santo Berço, Coliseu, Orfanato, Igreja e a arena da Torre.
- [ ] Orfanato: reconstruir o arquivo do cenário quando os kits do Kenney estiverem na pasta.
- [ ] Mapas da Vigília: Árvore Anciã em chamas, Arsenal, Torre por dentro, Treb Ciach em 2023, Pântano dos Afogados, Igreja abandonada, Lago.
- [ ] Salas das fases que ainda dariam cenário de luta: a Área do Santo, da Caverna, e a clareira da Floresta das Aranhas.
- [ ] Outros: Lua da Benquerença, Granja Abobrinha, Mansão Leone.
- [ ] Bandeirolas e Árvore Anciã ao norte de Treb Ciach; criaturas vagando na borda do pântano e de Santo Berço à noite.

## 6. Idiomas

- [ ] Ainda só em português: falas do narrador no Palco do Anfitrião, frase e descrição dos personagens na seleção, lista de golpes e os diálogos de entrada
      e de vitória.
- [ ] Conferir em alemão os objetivos das ondas, as dicas de carregamento e as conquistas.
- [ ] Idiomas futuros: holandês, sueco, tcheco, árabe e hindi.

## 7. Só o dono consegue testar

- [ ] **[dono]** Celular de verdade: fluidez, aquecimento, tela cheia e giro. Vale para as lutas, o Explorar e cada fase do Outro Lado.
- [ ] **[dono]** Dois controles de verdade, e a troca de botões com um controle ligado.
- [ ] **[dono]** Online entre dois computadores. Pela internet ainda não dá: precisa de um servidor próprio (item 9).
- [ ] **[dono]** Dificuldade sentida jogando: chefes no Super Difícil e na Aniquilação, os dois da Caverna, a escolha do Símbolo em dupla, a morte da Jennifer.
- [ ] Câmera da Caverna com mira travada, na tela dividida e no segundo jogador online.

## 8. Online, desempenho e código

- [ ] Servidor de conexão para jogar pela internet. **[dono]** onde hospedar e em que conta.
- [ ] Rollback no lugar do atraso fixo (decisão do dono: depois).
- [ ] Torneio online; luta em equipe pela rede local.
- [ ] Medir cada fase no celular, com meta de 16 ms por quadro.
- [ ] Dividir os arquivos gigantes: `abilities.js` (5.472 linhas), `weapons.js` (4.420), `Dungeon.js` (4.220) e `Fighter.js` (3.939).
- [ ] Teste automático de todos os kits: habilidades, especiais, agarrões e transformações sem erro.
- [ ] `npm run balance`: a bateria de balanço sem abrir o navegador.
- [ ] Retratos por acúmulo de quadros: sombra macia e borda lisa.
- [ ] Não atualizar o three.js para a 0.188 sem trocar a oclusão e a biblioteca de efeitos.
- [ ] Mais para a frente: atualização automática no PC, cenário que quebra, painel para o `balance.js`, WebGPU, itch.io e Steam.

## 9. Ideias aprovadas pelo dono (2026-12-25)

- [ ] **Sons gravados de verdade para a Floresta** (passos na mata, galho, vento), de uma biblioteca livre. Lista de 10 arquivos pronta em `docs/equipe/relatorios/2026-12-25-referencias.md`; falta o dono autorizar baixar.
- [ ] **Perfil com estatísticas**: vitórias por personagem, mais usado, maior combo, tempo jogado.
- [ ] **Desafios de combo** dentro do Treino.
- [ ] **Galeria** com a história de cada personagem.
- [ ] **Torre**: recompensas, modificadores, escolha de caminho e continuar de onde parou.
- [ ] **Música nas lutas e nos menus** (hoje só no Outro Lado).

**A decidir**
- [ ] **[dono]** Luta 2 contra 2 com troca: cada lado leva dois personagens, um luta por vez, e um botão troca pelo parceiro (como em Marvel vs. Capcom).

---

## O que ficou de fora desta lista

O `TODO.md` ainda tem cerca de 570 caixas vazias no plano antigo (seções 0 a 81, de outubro). Elas não são tarefas soltas:

- **Listas de conferência** antes de lançar ("sem combo infinito", "todos carregam", "menu no celular"). Valem a cada versão, nunca ficam prontas.
- **Regras** escritas como caixa ("não balancear com uma única partida").
- **Itens já feitos e nunca marcados**, conferidos no código: opções do Treino, Torneio local, trocar teclas e botões, introduções e vitórias, arquivos comprimidos.

O que era pendência de verdade ali foi trazido para as seções acima.

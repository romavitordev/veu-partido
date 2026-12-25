# Véu Partido

> **Nova identidade (v4.2.0):** o jogo que se chamava **Arena Paranormal** agora é **VÉU PARTIDO**. O nome vem da
> mitologia de Ordem Paranormal: a **Membrana** que separa a realidade do **Outro Lado** — e que, quando se rompe, deixa
> o paranormal entrar. O logo é a palavra PARTIDO rachada na diagonal, com o rasgo roxo do Outro Lado e a borda carmesim;
> o ícone é o "V" partido pela mesma fenda, sobre a linha dos cinco elementos. É o mesmo jogo, com todo o elenco, os
> modos e o histórico de versões preservados. O repositório e o endereço do site passaram para `veu-partido`
> (`romavitordev.github.io/veu-partido/`; o GitHub redireciona os links antigos do repositório). Os nomes dos
> arquivos baixados (`Arena-Paranormal-*.exe/.apk`), o ID do app Android e as chaves de salvamento continuam os mesmos,
> para não quebrar links, atualizações nem configurações salvas.

Jogo de luta 3D em arena com temática paranormal. Combate rápido e acessível, com
movimentação livre, ataques direcionais, defesa, esquiva, habilidades por combinação de
botões e especiais cinematográficos. Feito com **Three.js + Vite**, roda no navegador.

Versão atual do jogo: **v7.8.0**.

> **Kits refeitos (v6.5.0):** nove personagens com kits que eram só buffs genéricos ganharam mecânicas próprias —
> Veríssimo (ordens e flancos), Boris (carga segurada, Elmo Sangrento, Salto do Trapezista), Erin (cinto de granadas
> com munição, Granada Cozida), Kaiser (Sentir Através compartilha a visão), Arnaldo (passiva Ator, postura
> Ator/Aniquilador, queda ensaiada), Gaius (Anular como janela, Formação que rebate tiros, passiva Veterano) e Os Cinco:
> Dara (Paramédico que protege de um golpe fatal, Dedicação passiva), Chico (mina do scanner, Scanner que marca o ponto
> fraco) e Morato (Supressão segurada que superaquece, Linha de Frente passiva). Detalhes em
> [docs/reanalise-kits-defasados.md](docs/reanalise-kits-defasados.md).
>
> **Balanceamento e economia (v6.5.0):** os nove refeitos passaram pela bateria CPU × CPU (todos entre 35% e 65% de
> vitórias) e pela bateria do Outro Lado (ajustes só no PvE em `PVE_CHAR_TUNE`). Os Ingredientes Ritualísticos ficaram
> mais raros (drops, chefe e repetido do gacha pela metade) e a árvore da Aghata 25% mais cara: comprar tudo pede ~330
> fases no Normal, antes ~160. No HUD, os cartões de habilidade ficaram maiores, o nome cabe inteiro, a recarga não cobre
> mais o nome e as setas do □ + direção são ↑ ↓ ↔.
>
> **Mais kits refeitos (v6.6.0):** **Dalmo** (passiva Plateia: agarrões e quedas enchem; A Glória Era Viciante
> gasta a plateia e dura 4–8 s), **Kemi** (Revólver .38 com tambor de 6 balas; Perita marca o ponto fraco da sniper),
> **Balu e Lírio** separados (Puxão das Magras; Fala Imponente em zona, Derrubar e Atacar e 110% passivo),
> **Celestine** (o Código troca os botões do adversário por 1,5 s; Endorfina passiva), **Joui** (Tomado pelo Ódio vira
> iai: corta primeiro quem atacar), **Amalia** (tiro perfeito ao soltar o arco na hora em que a barra enche), **Aghata**
> (Leitura de Rituais copia o último ritual do adversário), **Cristopher** (Levanta, Grandão! vira queda ensaiada
> passiva) e **Kaiser** (sem a Nebulosa, 5 habilidades). Todos entre 35% e 65% na bateria CPU × CPU.
>
> **Calisto em duas versões (v6.7.0):** **Calisto Besatt** (SDOL: punhos, Tradução dos Sinais, Café Forte, Passagem
> Secreta, Bíper Falso; Transformação Café Demais) e **Calisto, o Obcecado** (Enigma do Medo: Interventus e pistola,
> Esconder dos Olhos, Embaralhar, Explosão ritual; Transformação Imersão), ao lado do Arnaldo (RB/LB troca a versão).
> Os Cinco subiram acima das Escriptas na seleção. **Carniçal** refeito (Pancada Poderosa com salto, O Bote). No Outro
> Lado, a rota nunca tem 3 salas pesadas seguidas e sempre dá um respiro antes do chefe; cenas de diálogo entre salas;
> Sino Amaldiçoado e Jarro de Abelhas na Vigília de Samhain. `npm run smoke` roda o teste de fumaça no navegador.
>
> **Sacrifícios do Hexatombe (v6.8.0):** classe nova **Sacrifícios** (o Estigma acende abaixo de 35% de vida): **Caíto
> Rocha** fecha a PSIKOLERA (revólver, Globo da Morte, Transformação Ódio Suprimido) e o **Damir de Hexatombe** fecha os
> Vampiros (Dama da Culpa, especial Confissão); o Henri entra como Sacrifício dos Mascarados. **Mosto** abre os
> Transtornados; **Xande** refeito; **Gal** e **Kian** no cânone; Mia, Lupi e Jaser pelas artes. Mapa beta **Santo
> Berço — Campo de Batalha** (o vilarejo inteiro, com telhados e rochedos para subir).
>
> **Santo Berço e as Raridades (v6.9.0):** fase nova do Outro Lado, **Santo Berço — Ato 1, a Noite na Fazenda**
> (proteja a vaca Jennifer das Criaturas do Lodo; a Fazendeira conversa pelo botão de interagir e as tarefas ficam no
> canto da tela). Escolha de fase em **carrossel**, fase e dificuldade **aleatórias** no Y/△/I, tela de **Conquistas**
> (47, algumas com objetivo secreto, e a mini aba Dados), **raridades** de Comum a Lendária nas fusões e achados, e dois
> achados novos em Treb Ciach: **Pavio Trançado** (Raro, Difícil+) e **Coração da Fogueira** (Lendário, Aniquilação).
> Mais experiência nas dificuldades altas; diálogo com NPC sem outra interface na tela.

> Jogo **fan made**: projeto de fã sem fins lucrativos, baseado em *Ordem Paranormal* (Cellbit). Não é um jogo oficial.

A numeração segue **MAJOR.MINOR.PATCH**: microatualizações usam `x.y.z`, atualizações concretas usam `x.y.0` e grandes marcos usam `x.0.0`.

```bash
npm install
npm run dev      # abre em http://localhost:5173 (ou a porta indicada)
npm run check    # verifica as regras do elenco (dano, X/Y da Injustiça, Kian sem armas…)
npm run moves    # regenera HABILIDADES.md a partir dos dados dos personagens
npm test         # testes automáticos (Node)
npm run smoke    # teste de fumaça: abre o jogo num navegador do Playwright, joga cada fase do Outro Lado e uma luta
                 # e falha se aparecer erro no console (rodar antes de lançar; `-- --headed` mostra a janela)
```

O teste de fumaça usa o Chromium do Playwright: depois do `npm install`, rode uma vez `npx playwright install chromium`.
Sem placa de vídeo, `npm run smoke -- --soft` usa o WebGL por software (bem mais lento: o carregamento leva minutos).

- **[HABILIDADES.md](HABILIDADES.md)** — todos os golpes e habilidades com números (gerado dos dados).
- `gallery.html` — mostra todos os modelos e animações (ferramenta de desenvolvimento).

## Controles

| Ação | PlayStation | Xbox | P1 teclado | P2 teclado | Celular |
|---|---|---|---|---|---|
| Mover | Analógico | Analógico | W A S D | Setas | Joystick |
| Carga de Poder (segurar = energia) | △ | Y | **I** | Num8 | △ |
| Ataque/habilidade principal | □ | X | **J** | Num4 | □ |
| Ataque físico | ○ | B | **L** | Num6 | ○ |
| Pulo | × | A | **K** / Espaço | Num2 / Num0 | × |
| **Assistência 1 / 2** (equipe) | L1 / R1 | LB / RB | **Q** / **R** (ou 1 / 2) | Num7 / Num3 | AS1 / AS2 |
| Defesa (segurar) | R2 | RT | **E** | Num9 | DEF |
| **Esquiva** (+ direção) | L2 | LT | Shift | Num1 | ESQ |
| **Dash** | × + × | A + A | K + K | Num2 + Num2 | × + × |
| **Dash longo** (Joui: teleporte) | △ + × | Y + A | I + K | Num8 + Num2 | △ + × |
| **Agarrão** (não defensável) | R2 + ○ | RT + B | E + L | Num9 + Num6 | DEF + ○ |
| **Habilidade de △ → ○** | △ → ○ | Y → B | I → L | Num8 → Num6 | △ → ○ |
| **Habilidade de △ → □** | △ → □ | Y → X | I → J | Num8 → Num4 | △ → □ |
| **Habilidade de △ + L2** | △ + L2 | Y + LT | I + Shift | Num8 + Num1 | △ + ESQ |
| **Habilidade de R2 + △** | R2 + △ | RT + Y | E + I | Num9 + Num8 | DEF + △ |
| **Habilidade de R2 + ×** | R2 + × | RT + A | E + K | Num9 + Num2 | DEF + × |
| **Especial** | △ → △ → ○ | Y → Y → B | I → I → L | Num8 → Num8 → Num6 | ESPECIAL |
| Trocar de personagem (equipe) | analógico dir. ◀ ▶ | analógico dir. ◀ ▶ | 3 / 4 | N- / N+ | ⇄1 ⇄2 |
| Página da seleção | L1 / R1 | LB / RB | Q / E | PgUp / PgDn | ◀ ▶ na grade |
| Pausa | Start | Start | Esc | Backspace | II |

- **Teclado:** os quatro botões de ação ficam em **losango (I J K L)**, na mesma posição do △ □ × ○ do controle;
  a mão esquerda fica com WASD + E (R2) + Shift (L2), e Q / R são o L1 / R1 (assistências). O jogador 2 usa o mesmo losango no teclado numérico.
- **Celular/tablet:** os botões aparecem sozinhos com tela de toque (no PC dá para testar com `?touch=1`); jogue
  com o aparelho deitado. Os cartões e opções dos menus também aceitam toque direto.

- **Variações do físico:** ○ parado = sequência · frente + ○ = avanço · trás + ○ = defensivo/evasivo ·
  lado + ○ = golpe com passo lateral · no ar + ○ = golpe aéreo. A sequência termina num finalizador
  (lança, derruba, afasta ou atordoa).
- **Especial:** △ → △ → ○ (Y → Y → B; teclado I → I → L). Custa 50 de sanidade.
- **Habilidades secundárias** (sem botão modificador): **△ → ○** e **△ → □** como no Storm 4 (toque △, solte e
  toque ○ / □ logo em seguida, em até 0,4 s — também valem juntos ou segurando △), **△ + L2** (juntos ou △ logo antes) e **R2 + △** / **R2 + ×** (segurando a defesa). R2 + ○ é o agarrão.
  Segurando △ para carregar, L2 sozinho continua sendo **esquiva** — dá para fugir no meio da carga.
- **Dash:** × + × (toque duplo no pulo) avança rápido. △ + × é o dash longo, que persegue o adversário (10 de sanidade); no Joui, △ + × é o Teleporte das Sombras.
- **Agarrão:** Defesa + ○ (RT + B). Pega de perto e arremessa; não pode ser defendido, só esquivado. Errar deixa você exposto.
- **Substituição:** aperte L2 enquanto apanha para gastar uma carga, escapar do combo e desviar com um passo curto para o lado (para onde o direcional aponta), reaparecendo perto de onde estava — nunca nas costas do adversário.
- **Câmera:** sempre travada no adversário. **L1 / R1** chamam as assistências na batalha em equipe.
- Cada jogador lê teclado **e** controle ao mesmo tempo.
- **Menus:** A/× (Pulo, Enter) confirma · B/○ (Ataque físico, Esc) volta. Com o mouse, passar por uma opção a
  destaca e o clique confirma (em todos os menus; na partida online o destaque só anda pelo controle/teclado).
- **Fluxo:** Tela inicial → Batalha Solo / Batalha em Equipe (P1 VS P2, P1 VS CPU, CPU VS CPU), Tutorial ou Treinamento →
  Personagens (os dois confirmam) → **COMEÇAR** → **Configurações** (tempo 30/60/90/99/120/∞, dificuldade da CPU
  Fácil/Normal/Difícil/Muito Difícil/Super Difícil, rounds 1–3) → Cenário (com preview) → Carregamento → entrada dos lutadores com
  falas → **LUTEM** → round. ×/Start pula a apresentação; nos rounds seguintes, a chamada mostra o número do round.
- **Seleção:** Y/△ escolhe personagem ou cenário **aleatório**; B/○ na seleção de personagens (com ninguém confirmado) volta para a tela inicial.
- **Opções** (menu principal e pausa): Tempo da luta · **Idioma** (13 idiomas: troca na hora menus, seleção, pausa,
  HUD e chamadas da luta; nomes de golpes, descrições, falas e novidades continuam em português) · **Volume** · **Efeitos
  de tela** (Reduzidos: sem clarões de tela cheia e com pouco tremor de câmera). O movimento é sempre
  pelas direções da tela (a opção "relativo ao inimigo" foi removida).
- **Especial pode ser interrompido:** ao ativar, o lutador concentra a energia por 0,45 s e fica vulnerável — um projétil
  (ou qualquer golpe) nesse momento cancela o especial (a sanidade gasta se perde; recarga curta de 4 s).
- **Combo infinito (estilo Storm):** na sequência de ○, antes do finalizador, aperte **△ + ×** depois de acertar: o
  personagem dá um rush atrás do alvo e a sequência de ○ recomeça do 1º golpe — dá para repetir ○○○ → △+× → ○○○...
  Cada rush gasta 8 de sanidade; o dano cai com a escala de combo e quem apanha pode usar a Substituição.
- **Online / LAN (pronto):** no menu inicial, **ONLINE / LAN**: escreva seu **nome de usuário** (fica salvo) e
  - **CRIAR SALA** — senha opcional e visibilidade **PÚBLICA** (aparece em SALAS ABERTAS) ou **PRIVADA** (só com o
    código); a sala recebe um código de 5 letras;
  - **SALAS ABERTAS** — lista das salas públicas abertas agora (🔒 = com senha); escolha uma para entrar;
  - **ENTRAR COM CÓDIGO** — código + senha (se tiver).
  Funciona pela internet, na mesma rede ou pela rede virtual do Radmin (precisa de internet para a apresentação e
  para a lista de salas). Quem cria a sala é o P1; cada um joga com o teclado do P1 (ou controle) do próprio
  computador. Os dois rodam a mesma luta, quadro a quadro; o canto da tela mostra os nomes, o ping e avisa quando está
  esperando o outro. Por enquanto só batalha solo (1 × 1).
  **Hoje só a LAN funciona** (mesma rede ou Radmin): pela internet a conexão ainda não fecha; falta um servidor
  próprio de sinalização/TURN (ver o TODO).
- **Tutorial:** escolha um personagem e aprenda todos os golpes dele, passo a passo, contra um alvo parado: o cartão
  mostra o comando com as teclas do aparelho que você está usando e só avança quando você faz o golpe (a pausa pula
  um passo). Os comandos de cada ataque também aparecem sempre nos ícones da HUD.
- **Batalha em equipe:** líder + 2 assistências. **L1 / R1** (teclado P1 Q / R ou 1 / 2, P2 Num7 / Num3) **chama** a assistência:
  com você **andando** ela apoia (buff, névoa, puxão, cura); **parado** ela ataca. Recarga de 18 s.
  **Analógico direito ◀ / ▶** (teclado P1 3 / 4, P2 Num- / Num+) **troca** o personagem em campo pelo daquela
  assistência (estilo Storm 4): vida e sanidade são da equipe; quem sai vira a assistência. Recarga de 5 s.
- **Pausa:** enquanto o menu está aberto, os controladores de CPU ficam suspensos; CPUs não movem a seleção nem
  escolhem opções. Ao continuar, o controle da luta é restaurado.
- **Treinamento:** alvo parado (ou defendendo, ou CPU), vida que volta depois do combo, sanidade infinita, recargas
  sem espera — tudo na pausa. Select (Tab no teclado) reinicia a posição.
- **Tela de vitória:** os vencedores ficam no cenário, onde a luta terminou, de frente para a câmera — quem terminou
  a luta no meio, a equipe dos lados, cada um com a **pose de vitória própria** e o nome embaixo; a câmera escolhe um
  ângulo com visão livre. A fala, centralizada abaixo, é do personagem que terminou a luta. Os botões permitem revanche,
  retorno e saída.
- **PAUSA → COMANDOS** mostra todos os golpes dos dois lutadores (a lista rola com ▲ ▼, roda do mouse ou dedo).
- Teclas em `src/config/controls.js`. Nada no código usa tecla fixa.

## Modos

- **Batalha Solo / Batalha em Equipe:** P1 VS P2, P1 VS CPU ou CPU VS CPU (em equipe: líder + 2 assistências).
- **Torre:** 8 torres de andares contra a CPU, cada uma aberta ao zerar a anterior, com o recorde de dificuldade.
- **Torneio:** chave de 2 a 8 participantes (humanos ou CPU), solo ou em equipe, com as regras escolhidas.
- **Outro Lado:** o modo PvE com tentativas (roguelite). Fases: Território do Espreitador, Território da
  Degolificada, Proteja a Ilha de Tipora, Proteja Treb Ciach (a vila, o Corredor das Lamparinas e a Árvore Anciã),
  Sertão do Quibungo, Território do Estrangeiro e Santo Berço (Ato 1, a Noite na Fazenda). A escolha de fase é um
  carrossel; Y/△/I sorteia a fase e a dificuldade. Dificuldades do Fácil ao **Aniquilação** (cada uma abre vencendo a
  de baixo; mais moedas e mais experiência quanto mais difícil). Cartas de melhoria a cada nível, fusões e achados nos
  baús com raridade (Comum a Lendária), tarefas nas fases, 65 conquistas, moedas para a loja/gacha e as melhorias
  permanentes da Aghata. Joga-se sozinho, em dois no mesmo PC (tela dividida **lado a lado**: P1 à esquerda, P2 à
  direita) ou online.
- **Tutorial e Treinamento:** os golpes de cada personagem passo a passo e o alvo de treino.
- **Explorar:** o olho no canto da tela inicial (L3 + R3) abre um voo livre pelos cenários.

## Elenco

**90 lutadores em 11 equipes** (sem contar as versões do mesmo personagem):

- **Ordo Realitas (28):** **Clarissa Leão**, a Espiã (par de pistolas silenciadas e o aparelho que chama as amigas; a versão de Calamidade tem outro kit, com Uzis e granadas), **Alexia Grifo** (escuta, planta baixa e holograma), **Samantha Hale** (faca no cabo, camuflagem e um plano de três passos), **Aaron** (o atirador que nunca fala: rifle silenciado, gancho e cabo de aço), **Miguel Cariad** (o líder da Equipe Kelvin antes de Santo Berço: punhos, Magnum e o machado da mestra), **Mariana Larona** (a tenente da Equipe Kelvin: lança, faca e duas pistolas), **Elizabeth Webber**, a Liz (três fases da vida, três kits), **Kenan Thomas** (o técnico em detonação da Equipe Kelvin: cargas plantadas e um detonador), **Thiago Fritz** (o jornalista da Equipe E: espada, escudo de ferro e explosivos das Minas), Arthur Cervero, Joui Jouki, Kaiser, Dante, Erin Parker, Aghata, Balu, Carina Leone,
  Rubens Naluti, Beatrice Portinari, Fernando Carvalho, Tristan Monteiro, Ivete Beicur, Senhor Veríssimo, Mia (com o Lupi), Cristopher,
  Arnaldo Fritz, Calisto Besatt (SDOL) e Calisto, o Obcecado (Enigma do Medo; também do Culto do Medo).
- **Escriptas (6):** Kian, Gal Sal, Nubi, Damir Lukic, Boris Lukic, Artemis.
- **Os Cinco (6):** Xande, Guizo, Lírio, Dara, Chico, Morato.
- **Mascarados (7):** Dalmo, Aguiar, Jae, Kemi, Labirinto, Henri, Juan.
- **Transtornados (6):** Cristino, Mosto, **Nando Salles** (o sacrifício: desafia, aposta a própria vida e atira pelas costas), **Giovanni Opspor** (o anfitrião, com a gaiola na cabeça), **Cleo Brisa** (pé de cabra e 9 mm) e **Tarrafa** (arpão e rede).
- **PSIKOLERA (5):** Eloy Furtado, Cindy Lopes, Caio Teles, Franco, Alê.
- **Vampiros (5):** Raziel, Sabara, Alvira, Velisar, Zéfero.
- **A Vigília (9):** Bran, Mael, Gwayne, Zuri, Eileen, Maedb, Fergus, Marban e o trio **Aed · Cathal · Tadg**. O trio
  dos soldados reais é UM lutador com três fichas: R2 + × chama o próximo irmão de farda (Aed → Cathal → Tadg), △ + L2 o
  anterior; quem entra chega batendo e a vida é uma só. Aed atira com o arco, Cathal agarra e cozinha, Tadg contra-ataca
  com a espada; só o Aed vira a **Assombração de Aed**. O **Marban**, o druida mestre do Mael,
  luta com o cajado torcido da ametista: "Fora da Ordem Natural" tira o adversário do rumo, o **Toque do Cadáver** o
  faz definhar e a Chama de Proteção é o ritual que ele ensinou ao Mael; a transformação é a forma real, **Marban — Tuatha
  Dé Danann**. O **Fergus**, irmão mais novo do Bran, luta
  com a espada e o escudo pequenos: o **Guardião** segura o golpe no escudo e devolve, e o "Cuidado, Bran!" se joga
  atrás do escudo; a transformação é a **Assombração de Fergus**. A **Maedb** luta com o machado de lenhadora e as
  machadinhas, com o **Din** (o border collie) correndo do lado: "Din, pega!" morde e arrasta o adversário até ela; a
  transformação é a **Assombração de Maedb** (também skin na seleção). Os cinco primeiros: cada um tem a fantasia do Samhain como **skin** na seleção
  (RB/LB): mesmo kit do personagem; ao se transformar na luta, ganha o kit da forma (O Inquebrável, Herói da Vigília,
  O Morto que Caminha, Guerreira da Vigília e Eileen — A Sobrevivente). Com 3 ou mais na Batalha em Equipe, o especial
  em equipe é **A Noite do Samhain**: os cinco fantasiados, cada um com o próprio golpe, e a Chama de Proteção no fim. Só Zuri + Eileen, o especial
  em dupla é **As Sobreviventes de Treb Ciach**: a fumaça e o pote de abelhas da Eileen, os três cortes da Zuri e o golpe
  das duas costas com costas.
- **Ordo Calamitas (13):** Cascadia, Cornelius, Karise, Marcellus, Celestine, Amalia, Faustus, Marius, Remus, Veritus,
  Sacrifício do Rancor, Nero, Gaius.
- **Relíquias (5):** Ferreiro, O Diabo, O Deus da Morte, A Magistrada, Amphitruo.
- **Santo Berço (3):** **O Doutor** (as mãos pesadas e os Cristais Verdes: a Anestesia de Cristal e o Procedimento), **Minerador** (a picareta nas duas mãos, o Arrasto ao Cristal Negro e a piada da toupeira) e
  **Porteiro** (a faca, o Sino da Torre e a Espiral na Pedra). O Ferreiro também é da vila (2ª equipe).
- **Outro Lado (8):** O Estrangeiro, Amigo Imaginário, Carniçal, A Degolificada, O Espreitador, Quibungo, o **Succ**
  (gruda no rosto, puxa o ar e odeia fogo) e **O Carente** (a criança do Hotel: abraça, e o que cresce do abraço tem oito
  braços, uma cauda e um ferrão).

A tabela abaixo detalha os primeiros lutadores; os golpes e números de **todos** estão em [HABILIDADES.md](HABILIDADES.md).


| Personagem | Origem | Elemento | □ principal | Habilidades (□ / ○ / L2 = △ + botão · △ / × = R2 + botão) | Especial | Passiva |
|---|---|---|---|---|---|---|
| KAISER | Ordo Realitas | Energia | M4 (varia com a direção) | □ Baforada Cinerária · ○ Acácia · △ Sentir Através "Dendrobium" (flor de olhos acima da cabeça do alvo: avisa cada ataque dele, Bloqueio Perfeito maior, tiros que procuram o alvo) · × Balas Amaldiçoadas (Desert Eagle) · L2 Granada Nebulosa | Cinerária (névoa → Acácia amplificada, 250; a névoa fica no mapa) | Resistente · Afinidade Elemental (rituais +15%) |
| ARTHUR CERVERO | Ordo Realitas | Sangue | Sniper (segure □: ajoelha e mira — mais tempo, mais dano) | □ Rebirth · ○ Ódio Incontrolável "Templo do Ódio" · △ Paralisia de Sangue "Dystopia" · L2 Analisar Brecha (+25% de dano físico no alvo) | Arma de Sangue | — (luta só com chutes: tem um braço) |
|JOUI JOUKI | Ordo Realitas | Conhecimento | Sombra Rasteira | ○ Olhar do Desespero · L2 Corte das Sombras (investida) (△ + × Teleporte das Sombras) | Shi no Kage | Golpe pelas costas · Decepar |
| AGHATA | Ordo Realitas | Sangue | Faca Arremessada | □ Amaldiçoar Arma (Sangue) · L2 Facas Amaldiçoadas · R2+× Passagem de Conhecimento · R2+△ Leitura de Rituais (3 em leque) | Descarnar | Colar Banhado em Sangue |
| DANTE | Ordo Realitas | Morte | Decadenza (a Decadência: espirais que apertam e fazem definhar) | □ Embaralhar "Trinitá" (3 cópias que andam, cercam e batem, e levam o golpe no lugar dele) · ○ Tentáculos de Lodo · △ Cicatrização "Paradiso" (cura em instantes, envelhece) · L2 Destruição Temporal "Rotura" | Invocação: A Marionete (NPC por 18 s, barra preta, pode ser destruída; anda aos trancos, atravessa obstáculos e agarra com a Ironia do Destino) · **Transformação:** Olhos Abertos até o fim do round (olhos pretos, "como um Luzidio": Decadência pela boca, Trinitá Aprimorado com troca de lugar, Paradoxo, Eco Espiral, Paradiso sem envelhecer, a Marionete com o corte à distância) | Concentração Inquebrável (rituais −10% de sanidade) · Marcado pela Morte (na forma) |
| ERIN PARKER | Ordo Realitas | Energia | Escopeta calibre 12 (leque de chumbo) | □ Cinto de Granadas (Supernova, Nebulosa e Luz com cargas próprias; trás troca) · × Granada Cozida (segura: passou do pavio, explode na mão) · ○ Bênção Maldita · △ Black Hole (cura) · L2 Amuleto Elétrico (pulso + contra-agarrão) | Supernova (granada de luz que dá para evitar; se cegar: corre, tiro de escopeta e granada) · **Transformação:** Em Nome do Caos (máscara de gás, enlouquece: golpes e granadas mais fortes, sem cura; especial Em Nome do Caos — corre e se explode: 450 de dano, ela morre; se levar o rival junto ganha o round, senão perde) | Amuleto Elétrico (choque em quem bate nela) |
| GAL SAL | Escriptas | Conhecimento | Corrente de Captura (procura, prende e puxa) | □ Corrente Gancho · × Teletransporte · L2 Corrente Giratória (área) · trás + □ Ativar Ereshkigal (liga a cura que cobra sanidade por 6 s) | Injustiça né? | Desviar de Balas · Bloqueio Perfeito |
| KIAN | Escriptas | Conhecimento | Impacto Sigilar | □ Teletransporte · ○ Lâmina do Medo · △ Levitação · × Rejeitar Névoa | Inexistir (2x por partida) | Precognição |
| LABIRINTO | Mascarados | Energia | Rajada Caótica (raio da Antena) | □ Labirinto Mental · ○ Mapa Sanguíneo · L2 Capturar Momento | O Labirinto é a Resposta · **Transformação:** Capacete do ??? → **???** até o fim do round (□ Tempestade Caótica · Labirinto Abissal · Consumir Momento · Tempestade Caótica em área · Revelação Sanguínea; especial mais forte) | Mente Labiríntica (atordoamentos −40%) |
| LÍRIO | Os Cinco | Sangue | Canivete de osso (curto e fraco: ele é de perto) | △ Golpe Pesado · ○ Cai Dentro (corre, ombrada, provoca) · □ Amarras de Sangue "Magras" · × Leonora Amaldiçoada · L2 Proteção Pesada | Leonora ("Hoje 'cê vai conhecer a Leonora!") | Sangue de Ferro (+15% de vida) · Casca Grossa (menos recuo e desgaste na defesa) · Mão Pesada (mais impacto) |
| FERREIRO | Luzidios | Morte | Lodo arremessado | ○ Hipnose Espiral · × Espada Consumidora (sangra) · △ Banho de Lodo (cura) · L2 Armadura do Ferreiro | Consumir (4 cortes da Espada Consumidora) · **Transformação:** Pacto do Santo → **DEUS DA MORTE** (chefe 2x maior, barra preta, fraco a fogo e Energia, regenera) | Corpo de Luzidio (−8% de dano físico) |
| JUAN | Mascarados | Sangue | Lâmina de Sangue | △ Descarnar Discente · ○ Perturbação Discente · □ Vínculo de Sangue · L2 Armadura de Sangue Diabólica | Hemorragia Severa (5 cortes, o último sangra) · **Transformação:** Renascimento → sobe no Trono do Diabo e vira **O PORTADOR DO TRONO** até o fim do round (Senhor do Sangue — horda de 1–3 Zumbis de Sangue fracos ou 2 fracos + 1 forte, Sangue nos Arredores, Lança de Sangue que empala e deixa poça, Amaldiçoar Arma, Veias, Ódio do Diabo no alvo, Transportar que arrasta, Regeneração; especial Pacto: o alvo escolhe aceitar ou recusar) | Faca Predadora (cura 10%) · Masoquista (apanhar dá sanidade) · Sangue que Endurece (armadura a cada 400 de dano) |
| KEMI | Mascarados | Morte | Sniper Fantasma (segurar para mirar) | △ Disparo da Morte (tempo lento) · ○ Pistola Transtornada (arame farpado) · □ Perita · L2 Revólver .38 | Contrato de Morte (bala reta em câmera lenta com a espiral) · **Transformação:** Vestir as Faixas → **A FANTASMA** até o fim do round (Disparo Espiral: bala curva e rápida que acha o caminho por qualquer brecha e pega em qualquer lugar do mapa — só a esquiva escapa — e gasta muito da defesa · Sniper da Morte · Faixas · Some na Escuridão · Analítica) | Sede de Vingança (abaixo de 30% de vida: mais dano, velocidade e sanidade, 1x por round) |
| BALU | Ordo Realitas | Sangue | Machado em Giro (o machado volta para a mão) | △ Amaldiçoar Arma com Sangue · ○ Machado Demônio (paga com vida: maça de sangue) · R2+△ Fala Imponente (provoca) · L2 110% · R2+× Colete Físico-Balístico | Pancada do Urso | Resistência à Dor · Força Física · Derrubar e Atacar |
| XANDE | Os Cinco | Sangue | Skate Caótico (vai e volta) | □ Amaldiçoar Arma · ○ Polarização Caótica · △ Tela de Ruído (escudo de 140) · × Velocidade Mortal (com os rastros) · L2 Cicatrização (cura em instantes, envelhece) | Por Eles | Gladiador Paranormal (+3 sanidade por golpe) |
| AGUIAR | Mascarados | Sangue | Machado na Corda (arremessa, sangra e puxa) | ○ Ataque Especial · L2 Armadilha de Urso · × Predador de Sangue · △ Cães de Caça | Caçada no Acampamento · **Transformação:** Máscara do Mutilador Noturno → **MUTILADOR NOTURNO** até o fim do round (todo golpe sangra, Ataque Mutilador, Predador Perfeito, Finalização do Mutilador) | Filho da Dor (apanhando seguido, resiste mais) |
| CRISTINO | Transtornados | Sangue | Espingarda Socadeira (chumbo grosso, recarga longa; o tiro detona os lampiões em cadeia) | ○ Lampião Explosivo (fogo no chão) · □ Trilha de Lampiões (até 3) · L2 Corda do Telhado · R2+△ Decepar (sangra) | Odeio Gente Barulhenta (lampiões em cerco, a contagem até três e o tiro) · **Transformação:** Tocado pela Coroa → **CRISTINO DESERTOR** até o fim do round (rifle sem recarga, lampiões maiores, sente a intenção do adversário) | Couro Curtido (segura empurrão e desgaste na defesa) |
| CRISTOPHER | Ordo Realitas | Sangue | Cena de Ação (mergulho de dublê que quebra a defesa) | ○ Suplex de Dublê · □ Direção Avançada (o carro atropela) · L2 Levanta, Grandão! (cura) · R2+△ A Muralha | Por Você, Filho! (a sequência de chutes de dublê) · **Transformação:** Último Sacrifício até o fim do round (quanto menos vida, mais força física — de +25% a +80% —, quase não recua, mas a vida escoa de 3 a 5 por segundo sem matar sozinha) | Couro de Dublê (segura empurrão e desgaste) · Mão Pesada |
| ARNALDO FRITZ | Ordo Realitas | Energia | Emissor de Pulsos Paranormais (atrai e emenda a estocada; trás + □ afasta) | ○ Finta Teatral (quebra a defesa; abre a cena) · □ Pulso Paranormal (atrai longe / joga longe perto) · × Rodopio da Fita · L2 Ator ⇄ Aniquilador (postura: golpes +20% e mais rápidos, sem finta) · △ Ensaio Geral (apanhou na janela: cai de mentira, rola até as costas e corta) | Ato Final (execução teatral: reverência, avanço esquivável, 4 golpes e o impacto chega depois) · **Transformação:** A Relíquia do Relógio → **O ANFITRIÃO** até o fim do round (Disparo do Caos de 8 cores, Regra do Caos, Multiplicação, Distorção, Tempo Distorcido, Jogo do Orfanato, Botão do Anfitrião, □ + direção: Chicotada do Caos / Tradição de Família / A Plateia; especial O Jogo do Anfitrião — a roleta; passiva Percepção Anacrônica) | Ator (a finta abre a cena; 4 golpes = Ato Final, a próxima habilidade com dano dobrado) |
| CALISTO BESATT | Ordo Realitas | Conhecimento | Sinais Traduzidos (2 sigilos) | △+L2 Tradução dos Sinais (marca o ponto fraco) · R2+△ Café Forte · △+× Passagem Secreta (some e reaparece com um soco) · R2+× Bíper Falso ("mensagem do Morato") | Sinais Decifrados · **Transformação:** Café Demais (PROPOSTA) | Afinidade com Conhecimento · Leitura de Combate (cada golpe defendido marca) |
| CALISTO, O OBCECADO | Ordo Realitas · Culto do Medo | Conhecimento | Pistola (a Interventus no corpo a corpo) | △+L2 Esconder dos Olhos · R2+△ Embaralhar · R2+× Explosão (o círculo em volta dele: lança, quebra a defesa e o empurra para trás) · △+○ Interventus (avanço que quebra a defesa) | Até o Outro Final (cortes, tiros e "Qual é o seu maior medo?") · **Transformação:** Imersão | Afinidade com Conhecimento · Conjuração Verdadeira (rituais mais baratos) |
| SENHOR VERÍSSIMO | Ordo Realitas | Medo | Escopeta de Varredura (leque forte de perto) | ○ Inteligência Estratégica (ordens: Avançar / Segurar / Flanquear) · □ Brecha na Guarda (flancos que quebram a defesa) · × Em Seu Caminho (intercepta quem avança) · L2 Estrategista (passo até o flanco) | Oficial Comandante · trás + ○ Olhos Sempre Abertos! (bloqueia e contra-ataca) · Despertar: Líder da Ordo Realitas | Segredo de Veríssimo (o primeiro golpe fatal da partida o deixa com 1 de vida) · Jaqueta de Veríssimo (anula o primeiro lançamento do round) · Bloqueio Perfeito maior |
| MIA | Ordo Realitas | Conhecimento | Luz Paranormal (o facho verde da lanterna) | ○ Lupi, Pega! (mordida, sangra) · □ Lanterna de Luz Paranormal (cega quem olha) · L2 Déjà Vu (volta 5 s no tempo e recupera metade da vida perdida) · R2+△ Perito · R2+× Lupi, Late! (atordoa de medo) | Enigma do Medo (Espada Sombria com o Lupi) · **Transformação:** O Outro Final até o fim do round | O Lupi morde de vez em quando nos golpes dela |

Todos os especiais ofensivos causam 250 de 1000 de vida (`COMBAT.specialDamage`), nenhum é hitkill.
Números de tudo em [HABILIDADES.md](HABILIDADES.md). Banco de outros membros das origens (para novos lutadores):
[lore/MEMBROS.md](lore/MEMBROS.md) · guia em [lore/NOTAS.md](lore/NOTAS.md).

**Regra do Gal Sal** (golpe físico, só com **Ativar Ereshkigal** ligado — trás + □, 6 s): o golpe tira X de vida do
inimigo, em seguida o **inimigo** recupera Y (Y < X) e perde Y × 1,5 de sanidade, que vai para o Gal. O Gal não se cura.
Exemplo: X=100, Y=60 → o inimigo perde 100, recupera 60 (saldo −40) e perde 90 de sanidade.

## Mecânicas

- **Sanidade (barra azul):** é o PE do cânone — gasta em rituais, habilidades e especial; enche segurando △.
- **Elementos:** Sangue supera Conhecimento, que supera Energia, que supera Morte, que supera Sangue (ciclo do
  *Diário de Deus*). Vale só para **rituais** (habilidades e especiais): ritual de quem supera causa +10%; de quem é
  superado, −10%. Golpes físicos e o ataque principal não mudam. Medo (Lâmina do Medo) é neutro.
- **Escala de combo:** a partir do 3º acerto seguido, cada golpe vale menos (até 50%). Especial e agarrão nunca
  caem abaixo de 75%. Só 1 lançamento por combo — o próximo vira empurrão. O contador "N ACERTOS" aparece na HUD.
- **Pausa no impacto** varia com o peso do golpe (leve, médio, pesado, lançamento).
- **Buffer:** ○ □ △ e L2 apertados um pouco antes de poder agir saem no primeiro quadro livre.
- **Marcador de dano:** mostra só o dano do combo atual, perto de quem bate, na cor do jogador (P1 azul, P2 vermelho);
  some pouco depois do combo acabar.
- **Combo vertical (dentro do combo):** ↑ + ○ lança para cima e o atacante sobe junto (até 3 golpes aéreos e o último
  crava no chão); ↓ + ○ derruba. × depois de acertar = dash de perseguição (até 2 por combo, inclusive no ar).
- **Queda:** todo fim de combo derruba. Derrubado fica no chão sem tomar dano (~1,4 s e mais 0,35 s ao levantar) —
  tempo para os dois carregarem a sanidade; × ou L2 logo ao cair levanta rolando; senão levanta sozinho.
- **Dash direcional:** × + × vai na direção do analógico (frente, trás, lados, diagonais); sem direção, vai até o inimigo.
- **Órbita:** com o lock-on, andar para o lado gira em volta do adversário mantendo a distância.
- **Carregar andando:** dá para andar segurando △ (anda a 45% e carrega a 50%).
- **Mira carregada (Flecha de Caça e afins):** nada de linha até o alvo — uma barra enche SOZINHA em cima de quem
  mira (não precisa segurar) e o tiro sai com ela cheia, com +10% ("TIRO PERFEITO"). Tomar um golpe antes de encher
  corta o dano pela metade ("MIRA ABALADA"); andar durante a mira cancela o tiro. Os especiais que avisam antes de acertar de longe também mostram essa barra.
- **Arcos (Gwayne e Amalia):** o □ não tem recarga — segure até a barra encher para a flecha sair; soltar antes desarma
  o arco e nada sai.

## Defesa, esquiva e escapes

- **Defesa:** segurar R2/RT bloqueia golpes vindos da frente. Passa só 15% do dano físico (35% do resto),
  gasta a resistência (barra fina abaixo da sanidade) e quebra ao zerar, deixando o personagem
  atordoado. Quem bate na defesa fica exposto para contra-ataque. Defende até especiais (menos o Inexistir).
- **Perfect Block (todos):** apertar a defesa no instante do impacto anula o dano; golpe físico deixa o atacante aberto
  para contra-atacar. O Gal tem uma janela maior e atordoa mais.
- **Defesa direcional:** parado, a defesa gira devagar para acompanhar o adversário — golpes pelos lados podem passar e
  pelas costas não defende.
- **Passo da defesa:** segurando R2/RT, a direção não anda: o personagem emenda passos rápidos para os lados / trás,
  sempre de frente para o rival (como no Storm 4).
- **Esquiva:** L2/LT + direção. 4 cargas; recupera 1 a cada 70 de dano recebido. Gastou todas: por 3 s o dano não conta.
- **Especiais à distância têm aviso:** depois do preparo, o lutador faz o gesto e um sigilo pulsa no chão do alvo (ou a mira
  brilha nele). Esquive / Substituição no fim do aviso para desviar (quem usou fica exposto) ou defenda de frente.
- **Substituição:** L2/LT **enquanto apanha ou atordoado** gasta 1 carga, interrompe o combo do adversário (ele fica exposto) e desvia com um passo curto para o lado (direcional escolhe o lado); sem espaço, fica no mesmo lugar.
- **Agarrão:** R2 + ○. Não pode ser defendido; quem é agarrado escapa com **R2 + ○ logo no começo**, ou esquivando antes.
- **Barra de Transformação (todos):** enche conforme apanha. Cheia e com a vida em 35% ou menos, segure
  △ até a sanidade encher e passar do limite (+1 s): Juan, Kemi e Ferreiro se transformam (Diabo, Fantasma, Deus da
  Morte); os outros DESPERTAM num estado do cânone até o fim do round (Magnum Opus, Predador Perfeito, Sangue de Ferro...).
  Zera a cada round. (O antigo Transcender para todos saiu na v2.7.0.)
- **Falas de introdução:** antes do ROUND 1, cada dupla tem entradas caminhando e falas originais baseadas na
  personalidade e nas relações conhecidas (pule com × ou Start); depois aparece **LUTEM**. As falas de vitória também
  variam por confronto. Quando não há relação canônica conhecida, as provocações evitam inventar um passado comum.

### Identificadores internos dos personagens

Os IDs do elenco usam os nomes atuais: `kian`, `arthur`, `kaiser`, `joui`, `aghata` e `gal_sal`. Eles também nomeiam
seus arquivos de definição, scripts de modelo e assets `.glb`; nomes de rituais, habilidades e grupos da história
continuam com seus próprios termos canônicos.

## Arquitetura

```
src/
  config/        combat.js (regras globais, defesa, esquiva, finalizadores), controls.js
  characters/    UM arquivo de dados por personagem + index.js (elenco)
  models/        modelos 3D (separados das habilidades) + armas
  anim/          animações procedurais por keyframes (clips.js) e Animator
  combat/        Fighter (genérico), dano (defesa/contra-ataque/costas), projéteis, passivas,
                 abilities.js (habilidades por tipo), chargeFx, specials/ (mistField, cinematicCombo,
                 teleportStrike, ritual)
  camera/        CameraRig (enquadramento, colisão) e shots.js (planos de cinematic)
  arena/         cenários .glb (configs.js: luz/céu/limites) + registro (index.js) + texturas
  fx/ audio/     partículas, correntes, marcas de corte, distorções; sons substituíveis;
                 fx/library.js = efeitos com nome (FX_HIT_SMALL, FX_HIT_HEAVY, FX_DASH, FX_BLOCK,
                 FX_PERFECT_BLOCK, FX_BLOOD, FX_ENERGY, FX_EXPLOSION, FX_TELEPORT) via world.fx.play(nome, pos, opções)
  ui/ game/ ai/  HUD, telas, partida/rodadas, mundo da luta (zonas de névoa), CPU opcional
  dev/           ferramentas de teste usadas no console do navegador
```

O `Fighter` não tem código específico de personagem: tudo vem da definição.

### Adicionar um personagem ou habilidade
1. Crie `src/characters/novo.js` copiando um existente e ajuste golpes (`melee.strikes`,
   `forward`, `back`, `side`, `air`), `ranged`, `abilities` (escolha um `type` de `combat/abilities.js`),
   `special` (um `type` de `combat/specials/`), `passives`, `dodge` e `defense`.
2. Crie o modelo (`tools/blender/char_novo.py`), registre em `BLENDER_MODELS` (`src/models/index.js`) e adicione na lista `ROSTER`.
3. `npm run check` e `npm run moves`.

### Modelos dos personagens (Blender)
Cada personagem tem o seu modelo em `public/models/<id>.glb`, gerado por `tools/blender/char_<id>.py`
(`node tools/blender/build.mjs <id>`) e registrado em `BLENDER_MODELS` (`src/models/index.js`); formas que só trocam
acessórios ficam em `MODEL_VARIANTS`. Armas e acessórios em código ficam em `src/models/props.js`. Não existem mais
modelos procedurais provisórios: se um `.glb` não carregar, o jogo tenta de novo e, se ainda falhar, avisa na tela.

### Cenários (Blender + modelos prontos)
Os cenários (Orfanato, Bar Suvaco Seco, Coliseu, Santo Berço, Acampamento, Igreja, o Palco do Anfitrião, a Ilha de
Tipora, Ferro Velho, Circo dos Psikolera, Treb Ciach e Acampamento dos Pássaros) são montados no Blender por
`tools/blender/arena_<id>.py` com **peças prontas e gratuitas dos kits do Kenney** (CC0) — casas, árvores, muralhas,
lápides, móveis, ruas, carros — posicionadas por `tools/blender/kenney.py` (`put`, `house`, `tower`). Só os
elementos únicos de cada lugar são feitos à mão (Símbolo Espiral, estátuas, placas). Os kits ficam em
`assets_src/kenney/` (fora do git; ver `assets_src/README.md`). Gerar: `node tools/blender/build.mjs <id>`.
O **Palco do Anfitrião** é todo feito à mão (o roxo não sai do atlas do Kenney) e tem regras próprias em
`src/arena/palcoHost.js`: o Anfitrião narra a luta, a plateia (objetos `CROWD_*`) pula com os golpes e, de tempos em
tempos, entra uma regra nova igual para os dois.

### Animações de movimento (pacote CC0)
A corrida, a caminhada e a queda vêm do **Universal Animation Library** de **Quaternius** (CC0), redirecionadas para o
esqueleto do jogo por `tools/anim/retarget-ual.mjs` → `src/anim/ualClips.js` (o pacote fica em `assets_src/`, fora do
git). As feitas à mão continuam como `run_classic`, `walk_classic` e `fall_classic`.

### Sons
Os sons são sintetizados na hora. Para usar arquivos, coloque-os em `public/sounds/` e liste
em `SOUND_FILES` (`src/audio/AudioManager.js`) com o mesmo nome do som.

## Página Sobre / Baixar

`sobre.html` segue o padrão de qualidade de sites do estúdio. Referência visual: **ThoughtLab** no
[Refero Styles](https://styles.refero.design/style/82d52a5f-b1bb-4a69-91a3-15a7eb8bbe99) — direção e tokens em
[docs/DESIGN-SOBRE.md](docs/DESIGN-SOBRE.md); status do checklist (e o que não se aplica) em
[docs/QUALIDADE-SOBRE.md](docs/QUALIDADE-SOBRE.md). As fotos (`public/sobre/`) são capturas do próprio jogo.

## App instalável (iPhone, iPad e navegador)

O site é um app instalável (PWA): no iPhone/iPad, Safari → Compartilhar → **Adicionar à Tela de Início**; no
Chrome/Edge, o botão **INSTALAR** da tela inicial. Manifesto em `public/manifest.webmanifest`, ícones em `public/icons/`,
service worker gerado no build a partir de `src/sw-template.js` (só no site publicado). Funciona sem internet depois da
primeira partida (o modo online precisa de internet).

## Apps para PC e celular

O menu principal tem **SOBRE O JOGO / BAIXAR** (`sobre.html`), com os downloads da última release do GitHub:

- **PC (Windows):** Electron (`electron/main.cjs`). `npm run pc` abre o jogo no app; `npm run dist:pc` gera
  `release/Arena-Paranormal-Windows.exe`.
- **Android:** Capacitor (`capacitor.config.json`). O APK é gerado no GitHub Actions (precisa de Java/Android SDK).
- **Publicar:** envie uma tag de versão (`git tag v3.25.0 && git push origin v3.25.0`); o workflow
  `.github/workflows/release-apps.yml` gera o `.exe` e o `.apk` e cria a release com as notas do CHANGELOG.

## Limitações conhecidas
- Suporte a controle usa a Gamepad API do navegador (layout padrão Xbox/PlayStation); conferido com controle físico,
  inclusive a vibração.
- Online só pela LAN (mesma rede ou Radmin) por enquanto: pela internet falta o servidor de sinalização/TURN.
- No celular, os botões de habilidade ainda ocupam bastante do lado direito (falta testar num aparelho de verdade).
- Os cenários dependem dos kits do Kenney baixados em `assets_src/` para serem gerados de novo (o `.glb` pronto já está em `public/arenas/`).

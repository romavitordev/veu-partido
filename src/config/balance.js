// BALANCEAMENTO GERAL (ajuste fino por personagem). Um lugar só para o equilíbrio do elenco, em vez de mexer em dezenas de
// números espalhados pelos kits: `dealt` multiplica todo o dano que o personagem causa (golpes, tiros, rituais, especial
// e as invocações dele), `taken` multiplica o dano que ele recebe. Vale também nas formas (Transformação) — o
// coeficiente é o do personagem de origem. 1 = sem ajuste.
//
// Medido com `src/dev/balance.js` (CPU × CPU no nível normal, todos os pares). Alvo: 35%–65% de vitórias para todos
// (TODO §34 — o tier diz a função do personagem, não obriga uma taxa). Os ajustes são moderados de propósito: uma
// rodada tem ruído de uns ±7% por personagem, então a gente aproxima e mede de novo em vez de corrigir de uma vez.
//
// v3.32.0 — 1ª rodada (≈650 lutas): O Diabo 100%, Kian 90%, Dante 86%, Joui 73%, Gal Sal 66% | Nubi 10%,
// Cristopher 20%, Balu 24%, Arthur 25%, Erin 26%, Aghata 28%, Lírio 30%, Estrangeiro 30%, Veríssimo 34%.
// (O Diabo e o Kian também tiveram correções de kit: a regeneração do Diabo e o Inexistir do Kian.)
// v4.13.1 — rodada com os 39 (1482 lutas): Juan (Ódio) 91%, Anfitrião 75%, Amália 71%, Chico 70% | Gaius 20%,
// Amigo 25%, Aguiar 28%, Joui 29%, Nubi 30%, Lírio 32%, Aghata 32%, Cristino 33%, Dalmo 33%, Balu 33%, Cristopher 34%,
// Dante 34%. Os outros 23 ficaram entre 36% e 64%. Rodada 2: 33 dos 39 na faixa; as formas selecionáveis usavam a
// linha do personagem de origem (o Anfitrião pegou o reforço do Gaius) — corrigido no balanceOf. Rodada 3: 31 dos 39,
// os de fora na beirada (32–34% e 67–70%, dentro do ruído; a Nubi oscila 30 → 62 → 28%). Ajuste fino pela média das 3.
// Rodada 4: 34 dos 39 na faixa (Morato, Arnaldo, Cristino e Cristopher em 32–34%, no ruído; O Diabo caiu para 22%).
// v7.7.0 (poderes da wiki; ~56 lutas focadas contra 14): Raziel 59%, Magistrada 55%, Quibungo 45%, Henri 39% — sem ajuste.
export const BALANCE = {
  // rodada 1 → 2 → 3 → 4 (o ruído de uma rodada é de uns ±7%: para quem não mudou, vale a média das rodadas 3 e 4)
  o_diabo: { dealt: 0.66, taken: 1.3 }, // v7.6 (kit novo pelo cânone): 83–88% com 0.76/1.14 → 33% com 0.62/1.36 (51 lutas) → 41% (103 lutas somando as duas skins) | 100 → 94 → 93 → 74 → 51% (focada) (o kit também perdeu vida, regeneração e roubo de vida) | v4.13: 42 → 39 → 37 → 22% → 41% (focada)
  diabo: { dealt: 0.66, taken: 1.3 }, // a skin Portador do Trono: o mesmo kit d'O Diabo, a mesma linha (sem ela ganhava 26 de 28)
  kian: { dealt: 0.86 }, // 90 → 93 → 59 → 59% (+ kit: Inexistir e Escrita)
  kemi: { dealt: 0.97 }, // 56 → 54 → 63 → 43%
  juan: { dealt: 1.0, taken: 0.98 }, // v6.8 com o Estigma: 66% com 1.06/0.95 → 52% com 1.0/0.98 (189 lutas) | 62 → 65 → 46 → 57% | v4.13: 36 → 18% (o Henri; o Portador selecionável é a linha juan_odio) → 42% → 57%
  ferreiro: { dealt: 0.97 }, // 63 → 65 → 49 → 59%
  dante: { dealt: 1.02, taken: 0.98 }, // 86 → 59 → 56 → 57% | v4.13: 34% → 39% → 41% → 36% | v7.25 (kit novo): 39% com 0.94/1.02
  joui: { dealt: 1, taken: 0.97 }, // 73 → 59 → 48 → 48% | v4.13: 29% → 38% → 42% → 45%
  gal_sal: { dealt: 0.97 }, // 66 → 46 → 59 → 52%
  erin: { dealt: 1.04, taken: 0.97 }, // 26 → 59 → 57 → 52%
  cristopher: { dealt: 1.2, taken: 0.9 }, // 20 → 56 → 26 → 41% (oscila muito entre rodadas) | v4.13: 34% → 38% → 32% → 32% → 34% (focada; segue na beirada)
  nubi: { dealt: 1.25, taken: 0.87 }, // 10 → 39 → 44 → 28 → 48% (focada) | v4.13: 30% → 62% → 28% → 43%
  balu: { dealt: 1.24, taken: 0.86 }, // 24 → 37 → 26 → 46% | v4.13: 33% → 41% → 28% → 51%
  guizo: { dealt: 1.12, taken: 0.95 }, // 48 → 37 → 32 → 65% | v4.13: 39 → 29% → 38% → 37%
  magistrada: { dealt: 1.04 }, // 50 → 37 → 45 → 56%
  verissimo: { dealt: 1.28, taken: 0.95 }, // 34 → 35 → 35 → 33% | v4.13: 45 → 32% → 32% → 36% | v6.5.0 (kit refeito): 13% — a CPU não sabia usar o Em Seu Caminho (CpuController) → 33%
  dalmo: { dealt: 1.09, taken: 0.97 }, // 44 → 56 → 37 → 50% | v4.13: 33% → 39% → 36% → 38%
  aguiar: { dealt: 1.15, taken: 0.94 }, // 46 → 50 → 37 → 37% | v4.13: 28% → 37% → 34% → 51%
  lirio: { dealt: 1.22, taken: 0.88 }, // 30 → 35 → 44 → 28% | v4.13: 32% → 33% → 50% → 46%
  labirinto: { dealt: 1.12, taken: 0.92 }, // 44 → 33 → 44 → 46% | v4.13: 41 → 25% → 47% → 43%
  arnaldo: { dealt: 1.08, taken: 0.94 }, // 42 → 32 → 56 → 46%
  amigo: { dealt: 1.14, taken: 0.91 }, // 40 → 30 → 62 → 44% | v4.13: 25% → 43% → 34% → 39%
  aghata: { dealt: 1.19, taken: 0.88 }, // 28 → 28 → 57 → 46% | v4.13: 32% → 50% → 46% → 41%
  estrangeiro: { dealt: 0.81, taken: 1.2 }, // v7.16 (kit do Outro Lado): 34% com 0.77/1.26 (53 lutas) → 51% (61 lutas) | v7.9 (Voo e Apagar Memória): 97% com 1.06/0.92, 83% com 0.85/1.15, 40% com 0.74/1.3, 54% assim (104 lutas) | 30 → 28 → 46 → 48% | v4.13: 61 → 67% → 67% → 46%
  arthur: { dealt: 1.16, taken: 0.9 }, // 25 → 24 → 48 → 52%
  caito: { dealt: 1.16, taken: 0.86 }, // novo (2026-12-12, Sacrifício da PSIKOLERA): 13% com 1.0/1.0 → 79% com 1.35/0.8 → 50% (186 lutas)
  damir_hexatombe: { dealt: 1.15, taken: 0.87 }, // novo (2026-12-12, Sacrifício dos Vampiros): 17% com 1.0/1.0 → 78% com 1.32/0.8 → 46% (183 lutas)
  mosto: { dealt: 1.12, taken: 0.93 }, // novo (2026-12-12): 26% com 1.0/1.0, 65% com 1.2/0.88 → 48% (186 lutas de foco cada)
  cristino: { dealt: 1.08, taken: 0.97 }, // 48 → 57 → 42 → 35% | v4.13: 33% → 43% → 42% → 33%
  // v4.13 (39 personagens, 1482 lutas): entram os que ainda não tinham ajuste
  juan_odio: { dealt: 0.82, taken: 1.1 }, // 91 → 91% (a linha só passou a valer com a correção do balanceOf) → 58% → 61%
  anfitriao: { dealt: 0.92, taken: 1.05 }, // 75 → 89% (usava a linha do Gaius; idem) → 64% → 63%
  amalia: { dealt: 0.85, taken: 1.09 }, // 71 → 59% → 54% → 64% | v5.59 (focada, 154 lutas, com 0.93/1.04): 80% — a mira sozinha e o arco sem recarga
  veritus: { dealt: 1, taken: 1 }, // Ordo Calamitas (v5.32.0): neutro até a próxima telemetria
  veritus_rancor: { dealt: 1, taken: 1 }, // Ordo Calamitas (v5.32.0): neutro até a próxima telemetria
  nero: { dealt: 1, taken: 1 }, // Ordo Calamitas (v5.32.0): neutro até a próxima telemetria
  faustus: { dealt: 1, taken: 1 }, // Ordo Calamitas (v5.32.0): neutro até a próxima telemetria
  marius: { dealt: 1, taken: 1 }, // Ordo Calamitas (v5.32.0): neutro até a próxima telemetria
  remus: { dealt: 1, taken: 1 }, // Ordo Calamitas (v5.32.0): neutro até a próxima telemetria
  cascadia: { dealt: 1, taken: 1 }, // Ordo Calamitas (v5.32.0): neutro até a próxima telemetria
  cornelius: { dealt: 1, taken: 1 }, // Ordo Calamitas (v5.32.0): neutro até a próxima telemetria
  karise: { dealt: 1, taken: 1 }, // Ordo Calamitas (v5.32.0): neutro até a próxima telemetria
  marcellus: { dealt: 1, taken: 1 }, // Ordo Calamitas (v5.32.0): neutro até a próxima telemetria
  chico: { dealt: 0.9, taken: 1.05 }, // 70 → 62% → 67% → 57%
  gaius: { dealt: 1.05, taken: 0.92 }, // 20 → 46% → 39% → 50% | v6.5.0 (Anular/Formação, focada): 40% → 68% com a CPU usando as posturas
  xande: { dealt: 1.05, taken: 0.97 }, // 37 → 32% → 41% → 42%
  dara: { dealt: 0.86, taken: 1.06 }, // 64 → 59 → 70% → 51% | v6.5.0 (kit refeito, focada 40 lutas): 83% → ajuste
  jae: { dealt: 1.04 }, // 43 → 37 → 34% → 45%
  // v4.32 — as criaturas do Outro Lado jogáveis (focadas): a Degolificada herda os golpes do Amigo sem os 1800 de vida
  // nem o roubo de vida dele
  degolificada: { dealt: 1.36, taken: 0.79 }, // 8% (sem ajuste) → 33% (1.3/0.82, 86 lutas); kit novo (v4.33): 43% (172 lutas)
  espreitador: { dealt: 1.37, taken: 0.77 }, // v7.16 (kit do Outro Lado): 33% com 1.32/0.8 (54 lutas) → 53% (62 lutas) | kit novo (v4.33): 20% com 1.17/0.89 (132 lutas) → 48% (172 lutas)
  // 2026-11-09 — os novos, focados (92 lutas cada, sem ajuste): Fernando 20%, Tristan 12%, Ivete 20%
  fernando: { dealt: 1.13, taken: 0.93 }, // 20% (sem ajuste) → 70% (1.24/0.86) → 47% (92 lutas) (o Luciano é a mesma ficha: herda a linha)
  tristan: { dealt: 1.19, taken: 0.89 }, // 12% (sem ajuste) → 80% (1.34/0.8) → 48% (92 lutas)
  ivete: { dealt: 1.13, taken: 0.92 }, // 20% (sem ajuste) → 79% (1.26/0.84, 70 lutas) → 49% (92 lutas, já com a tacada de sinuca no lugar do Suvaco Seco) → 46% (102 lutas, 2026-11-13)
  // 2026-11-13 — Escriptas e Hexatombe, focados (102 lutas cada, sem ajuste): Sabara 31%, Artemis 24%, Boris 10%,
  // Damir 5%, Eloy 3%. Nenhum golpe travado: os kits novos só causam ~40% menos dano por luta (Eloy ~1800, Damir
  // ~1400 contra ~3300 da Ivete e do Kaiser). O Damir também ganhou a Força Paranormal (cânone) no físico.
  alvira: { dealt: 1.3, taken: 0.8 }, // 7% (sem ajuste, 106 lutas) → 56% (106 lutas)
  sabara: { dealt: 1.08, taken: 0.95 }, // 31% (sem ajuste) → 40%
  velisar: { dealt: 1.12, taken: 0.92 }, // 25% (sem ajuste, 44 lutas focadas) → 66% (1.2/0.88) → meio-termo
  zefero: { dealt: 1.06, taken: 0.96 }, // 34% (sem ajuste, 44 lutas focadas)
  quibungo: { dealt: 1.1, taken: 0.92 }, // v7.9 (poderes da wiki): 69% com 1.2/0.86, 63% com 1.14/0.89, 57% assim (104 lutas) | 11% (sem ajuste e com size 1.15, 109 lutas focadas; o dano do Kerberos conta para ele) → 69% (1.3/0.8, size 1, 128) → 32% (1.12/0.9, 111) → 49% (1.2/0.86 com a língua nova: □ só chicote, △→□ puxa e morde; 74 lutas)
  artemis: { dealt: 1.08, taken: 0.95 }, // v7.6: 65% com 1.12/0.93 e o especial próprio | 24% (sem ajuste) → 37%
  boris: { dealt: 1.18, taken: 0.89 }, // 10% (sem ajuste) → 32% (1.2/0.88) → 51% | v6.5.0 (kit refeito, focada): 73% → 28% (1.12/0.92) → meio-termo
  beatrice: { dealt: 1.38, taken: 0.78 }, // v7.9 (Descarnar): 3% sem ajuste, 25% com 1.24/0.86, 55% assim (70 lutas)
  liz_iniciacao: { dealt: 1.08, taken: 0.95 }, // nova (v7.9), 104 lutas cada: 58% com 1.1/0.93, 40% com 1.06/0.97 → ponto do meio
  liz_desconjuracao: { dealt: 1.035, taken: 0.99 }, // nova (v7.9): 67% com 1.06/0.96 (104 lutas), 31% com 1.01/1.02 (65) → ponto do meio
  liz: { dealt: 1.12, taken: 0.92 }, // nova (v7.6): 34% sem ajuste (204 lutas) → 60% (52 lutas)
  damir: { dealt: 1.22, taken: 0.87 }, // v7.6: 49% com o especial próprio | 5% (sem ajuste; + Força Paranormal 1.08 no físico) → 40%
  eloy: { dealt: 1.28, taken: 0.85 }, // 3% (sem ajuste) → 42%
  // 2026-11-14 — Cindy focada (125 lutas, sem ajuste): 18%; dano feito/recebido 0,73. O kit sai inteiro (a rajada, o
  // sangramento do salto alto e a queimadura da Última Nota são o grosso), só bate pouco
  caio: { dealt: 1.15, taken: 0.9 }, // 20% (sem ajuste) → 50% (212 lutas)
  // 2026-11-18 — Franco e Alê focados (110 lutas cada, sem ajuste): 6% e 15%; ~2500 de dano feito contra ~3600 recebido
  franco: { dealt: 1.22, taken: 0.86 }, // 6% (sem ajuste) → 55% (com o Fogo em Geral, cânone; 110 lutas)
  ale: { dealt: 1.22, taken: 0.87 }, // 15% (sem ajuste) → 54% (110 lutas)
  cindy: { dealt: 1.15, taken: 0.92 }, // 18% (sem ajuste) → 50% (78 lutas)
  // 2026-11-29 — A VIGÍLIA focada (154 lutas cada contra os 77 outros kits, sem ajuste; dono: "faça balanceamento de
  // personagens"): Gwayne 80%, Eileen 32%, Maedb 23%, Fergus 17%, Zuri 12%, Marban 12%. As skins (fantasias e
  // Assombrações) e as Transformações herdam a linha do personagem. A Zuri apanha muito (≈4250 por luta contra ≈3400
  // dos outros): a Pomada e o Elixir não seguram; o Marban e o Fergus batem pouco (≈2500–2700)
  gwayne: { dealt: 0.86, taken: 1.08 }, // 80% (sem ajuste) → ? | v6.7.0 (focada, 80 lutas): 59%
  eileen: { dealt: 1.15, taken: 0.9 }, // 32% (sem ajuste) → ? | v6.7.0 (focada, 80 lutas, com 1.06/0.96): 30% → 1.15/0.9
  maedb: { dealt: 1.13, taken: 0.92 }, // 23% (sem ajuste) → ?
  // v6.8 (2026-12-12, focada: 184 lutas cada contra os 92 outros): Mia 36% (com 1.1/0.95) e Jaser 37% (sem ajuste)
  mia: { dealt: 1.15, taken: 0.93 }, // 36% → 59% com 1.2/0.9 (e o Lupi morde mais: 35% a cada 5 s) → 52% com 1.15/0.93
  jaser: { dealt: 1.06, taken: 0.96 }, // 37% → 64% com 1.12/0.92 (e a Visão volta em 13 s) → 61% com 1.06/0.96
  jaser_desassombrado: { dealt: 0.9, taken: 1.07 }, // o selecionável (na luta, a forma usa a linha do jaser): 73% sem ajuste → 54% (v7.6)
  fergus: { dealt: 1.21, taken: 0.87 }, // 17% (sem ajuste) → v7.6: 31% com 1.18/0.89, 65% com 1.24/0.85, 51% com 1.21/0.87
  bran: { dealt: 1.16, taken: 0.88 }, // v7.6: 22% sem ajuste → 51% (51 lutas, com o especial próprio)
  aed: { dealt: 1.13, taken: 0.9 }, // v7.6 (especial próprio): 20% sem ajuste, 71% com 1.17/0.87, 34% com 1.09/0.93 → no meio (sem medir de novo)
  carina: { dealt: 0.88, taken: 1.08 }, // v7.6: 77% sem ajuste → 60% (52 lutas, com o especial próprio)
  zuri: { dealt: 1.2, taken: 0.85 }, // 12% (sem ajuste) → ?
  marban: { dealt: 1.22, taken: 0.87 }, // 12% (sem ajuste) → 43% (v7.6, 51 lutas)
  mariana: { dealt: 1.27, taken: 0.83 }, // novo (v7.17): 2% sem ajuste → 38% (52 lutas cada)
  arthur_osnf: { dealt: 1.14, taken: 0.91 }, // novo (v7.17): 23% sem ajuste → 38% (52 lutas cada)
  joui_osnf: { dealt: 1.12, taken: 0.92 }, // novo (v7.17): 24% sem ajuste → 52% (52 lutas)
  cesar_osnf: { dealt: 1.09, taken: 0.94 }, // novo (v7.17): 29% sem ajuste → 50% (52 lutas cada)
  clarissa: { dealt: 1.0, taken: 1.0 }, // novas (v7.24), 52 lutas por medição contra 26: 75% com 1.1/0.92, 58% assim
  alexia: { dealt: 0.95, taken: 1.05 }, // 90% com 1.1/0.92, 38% com 0.93/1.07 → um passo acima (sem medir de novo)
  samantha: { dealt: 0.96, taken: 1.04 }, // 85% com 1.1/0.92, 48% assim
  clarissa_calamidade: { dealt: 0.92, taken: 1.08 }, // 92% com 1.1/0.92, 50% assim
  aaron: { dealt: 0.96, taken: 1.03 }, // novo (2026-12-25): 36 vitórias em 72 lutas contra 12 adversários
  nando: { dealt: 1.22, taken: 0.84 }, // novo (2026-12-25): 12% (16) com 1.0/1.0; 50% assim (36)
  escarlata: { dealt: 1.15, taken: 0.9 }, // nova (2026-12-26): 39% em 44 lutas (±15) com 1.1/0.92; subiu um pouco, sem medir de novo
  giovanni: { dealt: 1.04, taken: 0.98 }, // novo (v7.22): 75% (12 lutas) com 1.1/0.92; 41% assim (32)
  // os Mascarados já de máscara (2026-12-26): kit da forma desde o começo, uns 20% mais forte, então o ajuste é menor
  colosso: { dealt: 0.9, taken: 1 }, aguiar_mutilador: { dealt: 0.83, taken: 1.06 }, jae_x: { dealt: 0.8, taken: 1.06 }, fantasma: { dealt: 0.76, taken: 1.04 }, labirinto_elmo: { dealt: 0.94, taken: 0.95 },
  // A Vigília já fantasiada (2026-12-27): kit da forma desde o começo, como os Mascarados
  bran_inquebravel: { dealt: 1.06, taken: 0.91 }, // 36% (64) com 1.04/0.92, 61% (44) com 1.08/0.9 → no meio
  mael_heroi: { dealt: 1.15, taken: 0.83 }, // 0% (64 lutas) com 0.89/1.05 → 36% (44) com 1.12/0.85; um passo acima, sem medir de novo
  gwayne_morto: { dealt: 0.68, taken: 1.21 }, // 73% (44) com 0.73/1.16, 36% (44) com 0.64/1.27 → no meio; a queimadura não passa pelo ajuste
  zuri_guerreira: { dealt: 1.07, taken: 0.89 },
  eileen_fantasia: { dealt: 1.08, taken: 0.92 },
  maedb_assombracao: { dealt: 1.01, taken: 0.97 },
  fergus_assombracao: { dealt: 1.08, taken: 0.91 },
  aed_assombracao: { dealt: 1.03, taken: 0.94 },
  marban_tuatha: { dealt: 1.11, taken: 0.9 },
  calisto: { dealt: 1.3, taken: 0.8 }, // v7.27: 8% sem ajuste → 52% (64 lutas cada)
  calisto_enigma: { dealt: 0.93, taken: 1.04 }, // v7.27: 70% sem ajuste (64) → 45% (44), já com o especial que travava a luta consertado
  cleo: { dealt: 1.18, taken: 0.86 }, // novo (v7.22): 27% (15) com 1.1/0.92; 44% assim (32)
  tarrafa: { dealt: 1.23, taken: 0.83 }, // novo (v7.22): 12% (16) com 1.1/0.92; 45% assim (31)
  thiago_iniciacao: { dealt: 1, taken: 1 }, // 44% (36) na v7.22. A linha antiga (1.26/0.8) nunca valeu: ele usava a do Thiago; valendo, dava 95% (44)
  miguel: { dealt: 1.15, taken: 0.9 }, // novo (v7.19): 9% sem ajuste (22 lutas); 68% com 1.2/0.86 (116); 62% assim (116)
  carente: { dealt: 1.17, taken: 0.88 }, // novo (v7.19): 5% sem ajuste (37 lutas) → 44% (118 lutas)
  kenan_thomas: { dealt: 1.2, taken: 0.86 }, // novo (v7.16): 8% sem ajuste (60 lutas) → 56% (62 lutas)
  // SANTO BERÇO (2026-12-18): 1ª medição sem ajuste (40 lutas cada) e a CPU sem saber usar os poderes novos
  minerador: { dealt: 1.12, taken: 0.92 }, // 29% → 41%
  porteiro: { dealt: 1.04, taken: 0.97 }, // 36% → 46%
  succ: { dealt: 1.12, taken: 0.94 }, // 3% (a CPU errava os golpes dele) → 41%
  doutor: { dealt: 1.08, taken: 0.88 }, // 26% → 65% com 1.1 e 0.86; um pouco menos, sem medir de novo
};

// o coeficiente de um lutador (transformado: o do personagem de origem). As formas selecionáveis (o Portador, o Anfitrião
// e o Deus da Morte das Relíquias) têm linha própria: herdam o baseId da forma, mas são outro lutador na seleção.
export function balanceOf(f) {
  if (!f || !f.def) return null;
  if (f.def.selectableForm && !f.baseForm) return BALANCE[f.def.id] || null;
  if (!f.baseForm && (f.def.ownBalance || (!f.def.form && BALANCE[f.def.id]))) return BALANCE[f.def.id] || null; // versão com kit próprio (as Liz) ou com linha própria
  const id = f.baseForm && f.baseForm.def ? f.baseForm.def.id : f.def.baseId || f.def.id;
  return BALANCE[id] || null;
}

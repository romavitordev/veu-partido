# Propostas para decidir — revisão pós-lançamento (2026-12-07)

Duas tarefas do TODO ("Revisão geral pós-lançamento da v6.0.0", P2) pediam uma **lista para o dono decidir antes de
implementar**. Nada aqui foi implementado. Tudo é **PROPOSTA**.

---

## 1. Novas melhorias permanentes (loja da Aghata, em ingredientes)

Critério do pedido: cada uma deve **abrir uma estratégia nova** e **não virar obrigatória**.

Preços na escala da loja nova da v6.3.0:
- a loja inteira custa ~740 ⚗;
- uma fase no Normal rende ~4,7 ⚗.

| # | Nome | O que faz | Graus · preço | Por que não vira obrigatória |
|---|---|---|---|---|
| 1 | **Baralho Marcado** | 1 "trocar cartas" por fase ao subir de nível (sorteia as 3 de novo). | 2 graus (1 e 2 trocas) · 18 / 30 ⚗ | É conforto para montar uma build específica; não dá número nenhum. |
| 2 | **Riscar do Diário** | Na escolha de nível, "riscar" uma carta: ela não sai mais na tentativa. | 1 grau (2 riscos) · 30 ⚗ | Só vale para quem já quer uma fusão certa. |
| 3 | **Pacto do Medo** | Liga ou desliga no hub. Com ele ligado: monstros com +20% de vida e dano, e **+40% de ingredientes e moedas**. | 1 grau · 40 ⚗ | Risco contra recompensa: quem joga mal perde mais do que ganha. |
| 4 | **Faro de Achados** | +50% de chance do **achado da fase** sair no baú (18% → 27%). | 2 graus · 12 / 20 ⚗ | Ajuda a completar a Descobertas; não aumenta a força direto. |
| 5 | **Mochila da Aghata** | A **primeira poção** de cada fase cura o dobro. | 1 grau · 16 ⚗ | Pequena, situacional; compete com Poções. |
| 6 | **Contrato de Sangue** | Começa a fase com **uma passiva sorteada** no nível 1 (como a Iniciação, mas para as passivas). | 1 grau · 30 ⚗ | Sorteada: às vezes atrapalha a build planejada (ocupa vaga). |
| 7 | **Olho da Aghata** | Mostra no mapa do Menu da Tentativa **onde estão os baús** das salas já vistas. | 1 grau · 10 ⚗ | Só informação. |

**A evitar:** +1 vaga de passiva ou de kit (7 em vez de 6). Seria obrigatória para todo mundo.

**Para decidir:**
1. Quais entram?
2. O Pacto do Medo vale também na Ressurreição (com ele ligado)?

---

## 2. Kits antigos que ficaram para trás (só os casos críticos)

> **Atualizado:** a reanálise completa, kit a kit e com propostas de mecânica, está em
> [`reanalise-kits-defasados.md`](reanalise-kits-defasados.md). A tabela abaixo é a primeira leitura, só por contagem.

**Medição:**
- Extraí das fichas os tipos de habilidade de cada um dos 91 lutadores.
- Chamei de **genérico** o tipo de habilidade repetido em 8 ou mais personagens: `selfBuff` (50), `heavyBlow` (25), `heavyProtection` (19), `dashStrike` (19), `healOverTime` (14), `cursedShots` (14), `throwProjectile` (12), `analyze` (11), `deathShot` (10).
- Média de habilidades genéricas por kit: os antigos (outubro) têm **2,0**; os 25 mais recentes, **1,6**.
- Não rodei a bateria de balanço; isto é só a leitura do kit.

Prioridade pela quantidade de genéricos e pela falta de mecânica própria:

| Prioridade | Personagem | Kit hoje | O que falta (comparando com os recentes) |
|---|---|---|---|
| **Alta** | **Veríssimo** | 4 de 4 genéricas: selfBuff, analyze, dashStrike, heavyProtection | Nenhuma habilidade com cara dele. Candidato a 1–2 habilidades próprias pelo cânone. |
| **Alta** | **Erin** | 3 das 5 são `throwProjectile`; além delas, blessing e healOverTime | Três arremessos parecidos. Usar a mira em barra (v5.54) e um efeito de status próprio. |
| **Alta** | **Arnaldo** | dashStrike, sweepStrike, polarize e **dois** selfBuff; **sem passiva** | Com o Caio, é um dos dois lutadores jogáveis sem passiva. Dois buffs iguais. |
| Média | **Kemi** | deathShot, analyze e **dois** cursedShots | Atiradora sem a mira em barra que os arcos novos têm. Tiros repetidos. |
| Média | **Joui** | 4 genéricas (teleportBehind, healOverTime, fearGaze, selfBuff) | Tem bastante passiva. As habilidades é que são comuns. |
| Média | **Balu** e **Lírio** | Dividem caiDentro, curseWeapon, heavyProtection, thickSkin e heavyHand | Os dois jogam quase igual. Separar pelo cânone (o Lírio e o sangue; o Balu e o machado). |
| Média | **Dalmo** | heavyBlow, dashStrike, selfBuff + arenaGrab (próprio) | Uma mecânica própria de arena, o resto comum. |
| Baixa | **Magistrada** | 3 genéricas, mas 3 próprias fortes (máscaras, levitação, controle) | Já tem identidade. Só polir. |

**Sem crise de kit:** Dante, Labirinto, O Diabo, Guizo, Xande, Aguiar, Jae e Juan têm 0–2 genéricas e mecânicas
próprias.

**Para decidir:**
1. Por qual começar (sugiro Veríssimo, Erin e Arnaldo)?
2. Pode mexer no kit ou só nos efeitos visuais?
3. Antes de mexer, reler o cânone de cada um e rodar a bateria (`balance-telemetry`) antes e depois.

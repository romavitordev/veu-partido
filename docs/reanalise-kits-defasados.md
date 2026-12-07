# Reanálise dos kits — quem ficou para trás (v6.3.1)

Substitui a leitura da §2 de `propostas-revisao-pos-lancamento.md`, que só contava tipos genéricos.

## Método

Li o kit inteiro de cada lutador e cruzei com a data em que ele entrou no jogo (`git log`):
- habilidades (tipo e texto);
- passivas, mira em barra (`ranged.chargeShot`), companheiro, despertar, especial.

**O que os kits novos (fim de novembro e dezembro) fazem e os antigos não fazem:**

| Padrão novo | Exemplo | O que muda na luta |
|---|---|---|
| **Companheiro de verdade** (`companion` + passiva `companionAttack`) | Lupi (Mia), Gambá (Artemis), Din (Maedb) | O bicho fica em campo, ataca sozinho e tem habilidade própria. |
| **Postura de contra-ataque** | `arenaCounterStance` (Bran, Fergus), `calmEvade` (Nubi, Jaser) | Recompensa a leitura do adversário em vez de "aperta e ganha buff". |
| **Mira em barra** (`chargeShot`) | Kemi, Arthur, Artemis | O tiro forte depende de segurar e soltar na hora certa. |
| **Segurar para manter** | `flameStream` (Tristan, Franco) | Habilidade que dura enquanto o botão está apertado. |
| **Regra de duelo / zona** | `duelRing`, `whisperZone`, `protectionCircle` | Cria um lugar no chão que muda as regras. |
| **Marcar e revelar** | `spyReveal`, `weakPoint`, `uvLight` | O efeito tem alvo, duração e leitura visual próprios. |
| **Forma / dança temporária** | `maskForm`, `bladeDance`, `ultimaNota` | O buff muda o moveset, não só os números. |
| **Comentário de cânone no código** | `miaPowers.js`: cada poder cita a fonte e marca o que é PROPOSTA | — |

**O que conta como defasado:** a maior parte do kit é buff de número (`selfBuff`, `heavyProtection`, `analyze`, `healOverTime`), golpe pesado genérico, ou arremesso repetido.

Não rodei a bateria de balanço. Toda mecânica abaixo é **PROPOSTA** de jogo. O que diz "cânone" vem só do que a ficha do personagem já cita; antes de implementar, reler o cânone de cada um.

---

## Prioridade alta — o kit inteiro é genérico

### 1. Senhor Veríssimo (out/06)
**Hoje:**
- Inteligência Estratégica `selfBuff`
- Brecha na Guarda `analyze`
- Em Seu Caminho `dashStrike`
- Jaqueta `heavyProtection`

As 4 são genéricas e a passiva é uma só.

**Proposta:**
- **"Nós estaremos em seu caminho" → postura de interceptação.** Ele finca a espada. Se o adversário avançar (dash, investida, teleporte para perto), Veríssimo corta primeiro e o derruba. Encaixa no `arenaCounterStance`, mas pega aproximação em vez de golpe.
- **Inteligência Estratégica → "Ordens" em sequência.** Cada uso dá uma ordem diferente, em ciclo:
  - *Avançar*: velocidade.
  - *Segurar*: aguenta golpes.
  - *Flanquear*: o próximo golpe pelas costas dobra.

  O ícone mostra a próxima ordem. Na batalha em equipe, a ordem vale para o parceiro que entrar.
- **Brecha na Guarda → marcar e revelar.** Marca um ponto (frente, costas ou lado) no adversário por 6 s. Golpe naquele lado quebra a defesa. Usa o visual do `weakPoint`.
- **Jaqueta → passiva.** "Jaqueta de Veríssimo": o primeiro golpe pesado de cada round não o derruba. Libera um espaço de habilidade.

### 2. Boris Lukic (nov/12 — recente, mas genérico)
**Hoje:**
- Ataque Volátil `selfBuff`
- Ataque Poderoso `heavyBlow`
- Elmo Sangrento `heavyProtection`
- Investida do Trapezista `dashStrike`

**Proposta:**
- **Gadanha com alcance de verdade.** "Puxada da Gadanha": engancha o adversário pela lâmina e o traz, como o `khopeshHook` da Cascadia, só que com alcance maior e mais lento.
- **Trapezista como mobilidade.** Crava a gadanha, gira no cabo e escolhe onde cair: na direção do analógico, ou em cima do alvo se não houver direção. Fica intocável no giro.
- **Elmo Sangrento como forma** (`maskForm`). Por 8 s o moveset vira golpes de cabeçada e ombro, e o □ vira "Onda de Morte" mais forte. Hoje é só uma redução de dano.
- **Ataque Volátil + Ataque Poderoso viram um só,** com carga. Segurar aumenta o dano. Solto cedo, sai rápido e fraco; carregado, atravessa a defesa.

### 3. Erin Parker (out/01)
**Hoje:**
- 3 granadas `throwProjectile`: Supernova, Nebulosa, Luz
- Bênção Maldita `blessing`
- Black Hole `healOverTime`

**Proposta:**
- **Cinto de Granadas: uma habilidade, três munições.** Apertar arremessa a granada selecionada; trás + botão troca o tipo. Cada tipo tem carga própria (2 Supernova, 2 Nebulosa, 1 Luz) e recarrega devagar. Usa a **marca no chão que segue o alvo**, igual ao `hairToss`, para mostrar onde cai. Libera dois espaços.
- **Nos espaços livres:**
  - **"Granada Cozida"**: segura para cozinhar a granada; solta antes de explodir na mão. Usa a mira em barra (`chargeShot`): quanto mais segura, mais rápido explode no chão.
  - **"Amuleto Elétrico" ativo**: a passiva vira descarga em área quando ela é agarrada (anti-agarrão).
- A Nebulosa sai do kit do **Kaiser** (ver abaixo), e o arremesso dela vira só da Erin.

### 4. Arnaldo Fritz (out/06)
**Hoje:**
- Finta `dashStrike`
- Pulso `polarize`
- Rodopio `sweepStrike`
- Aniquilador `selfBuff`
- Ensaio Geral `selfBuff`

**Nenhuma passiva** (o único jogável sem passiva, ao lado do Caio).

**Proposta:**
- **Passiva "Ator":** cada golpe que entra depois de uma finta enche um medidor de *Cena*. Cheio, a próxima habilidade sai como "ato final" (efeito dobrado). É o caminho natural para o despertar em Anfitrião.
- **Ensaio Geral → contra-ataque teatral.** Ele "já ensaiou essa cena": se for atingido na janela, cai de mentira, rola e reaparece atrás do adversário com um corte. Parecido com a Aliança Falsa da Celestine, mas reage ao golpe e não à aproximação.
- **Aniquilador → postura alternável.** Troca entre *Ator* (finta e esquiva) e *Aniquilador* (golpes mais fortes, sem finta). Um botão, sem recarga longa.

### 5. Gaius (out/30)
**Hoje:**
- Golpe do Veterano `heavyBlow`
- Anular `selfBuff`
- Carga `dashStrike`
- Cansado, Mas Firme `selfBuff`

O elenco romano de novembro (Cascadia, Marcellus, Faustus, Nero…) ganhou mecânicas próprias. Gaius, o mais antigo deles, não.

**Proposta:**
- **Anular → janela de anulação.** Por 0,8 s, a habilidade que o acertar é desfeita: o efeito some e o adversário perde a recarga dela. É o `calmEvade` para habilidades.
- **Cansado, Mas Firme → passiva de veterano.** Abaixo de 30% de vida, aguenta golpes sem recuar e bate mais forte. Combina com `sonOfPain`.
- **Nova: "Formação"** (o veterano de legião). Planta o escudo e a maça; projéteis que vêm de frente quicam de volta. Postura parada, igual ao `ironWall`, mas devolve o tiro.

---

## Prioridade média — uma marca própria, o resto genérico

| Personagem | Já tem de próprio | O que trocar (PROPOSTA) |
|---|---|---|
| **Dara** (nov/01) | Racha (especial) | **Lanterna UV** continua cegando (NÃO envelhece — decisão do dono: o envelhecimento é da lanterna da Mia). **Paramédico:** cura um aliado na equipe ou revive com 1 de vida uma vez (`escapeDeath` ativo). **Dedicação:** fica sem função ao lado da Paramédico, então vira passiva. |
| **Chico** (nov/01) | Van dos Cinco (`stuntCar`) | **Pulso do Scanner** vira **mina plantada** (até 2), no estilo do `lanternTrap`, conversando com o especial "Mina de Proximidade". **Scanner de Energia** vira **revelar** (`spyReveal`): mostra a próxima habilidade pronta do adversário e marca o ponto fraco. **Remendão** pode ficar. |
| **Morato** (nov/01) | Larva Calabresa (`bloodBind`) | Só 3 habilidades. **Metralhadora "Supressão":** segurar para manter, como o `flameStream`. Os tiros empurram e prendem no lugar; se esquenta, trava. **Linha de Frente** vira passiva que protege o parceiro na equipe. |
| **Dalmo** (out/09) | Agarrão de Arena, contra-ataque no ranged | **A Glória Era Viciante:** vira **medidor de plateia**. Agarrões e quedas enchem; cheio, os golpes ficam fortes e ele não recua. Ele é o lutador de arena; o Arnaldo fica com a "cena". **Atropelar:** pode ficar. |
| **Kemi** (out/02) | Mira em barra, Contrato de Morte | Tem **dois** `cursedShots`. **Revólver .38** vira **tambor de 6 balas**: cada aperto é um tiro rápido e o tambor recarrega sozinho. Seria a primeira **munição** do jogo e casaria com a Erin. **Perita** (+12%) é fraca e sem cara: vira `weakPoint`, marcando o próximo tiro da sniper como crítico. |
| **Aguiar** (out/01) | Armadilha de urso, Predador | **Cães de Caça** continuam chamados pelo **assobio** (não viram companheiro fixo — decisão do dono), mas agora vêm **2 Rottweilers** por assobio. **Ataque Especial** (`heavyBlow`) pode ficar. |
| **Balu** e **Lírio** (out) | Machado Demônio (Balu); Magras (Lírio) | Os dois têm caiDentro + curseWeapon + heavyProtection + thickSkin + heavyHand. **Separar:** o **Lírio** perde caiDentro e ganha uma habilidade de **puxar com as Magras** (prende e traz, combo com a Leonora). O **Balu** perde o Colete e ganha **"Fala Imponente" como zona** (`duelRing` curto: quem sair leva dano). **110%** vira passiva do Balu. |
| **Celestine** (out/27) | Aliança Falsa, Caveira da Sala da Morte | Só a **Endorfina** (`selfBuff`) é genérica. Trocar pelo **Código** como ativo real: o adversário "ouve" a mensagem e fica com os **comandos trocados** por 2 s, à la `blackout`. Hoje o Código é um `analyze`. |
| **Carniçal** (nov/01) | Hipnose Espiral, Comando | Dois `heavyBlow` (Salto, Pancada). Juntar num só e criar um **bote que gruda** e morde repetido até o adversário apertar botões. |

---

## Prioridade baixa — identidade boa, um enchimento só

- **Kaiser:** 6 habilidades. A Nebulosa repete o efeito da Baforada Cinerária e o arremesso da Erin; tirar e ficar com 5.
- **Joui:** **Tomado pelo Ódio** já fala em "postura de saque". Pode virar um **iai real**: postura parada que, se atacada, corta primeiro (`arenaCounterStance`).
- **Amalia:** o arco é o melhor encaixe para a **mira em barra** no ranged. Arqueiras recentes ainda não têm.
- **Aghata:** **Leitura de Rituais** (`selfBuff` de redução) pode virar **"copiar ritual"**: lê o último ritual do adversário e o guarda para usar uma vez. Encaixa no grimório e no `existenceTheft`.
- **Cristopher:** **Levanta, Grandão!** vira passiva de **queda ensaiada**: ao ser derrubado, levanta rolando sem ficar no chão. Libera um espaço.
- **Rubens, Fernando, Tristan, Ivete, Carina, Beatrice** (início de novembro): cada um já tem uma marca forte (`blink`, `partnerSwap`, `flameStream`, `pointBlank`, `orpheuFlight`). O resto é `selfBuff` / `healOverTime`. Não é urgente.

## Mesmo recentes, já repetem enchimento

- **Vigília** (Mael, Zuri, Fergus, Gwayne, Eileen, Marban, Aed): 2 `selfBuff` cada, quase todos.
- **Exemplos:**
  - Zuri: Elixir e Tônico.
  - Mael: Chamado e Chama de Proteção.
  - Marban: Chama de Proteção.

  Nestes casos, a forma "Assombração/Herói" já os diferencia.

## Repetição que é cânone (não mexer)

Dante, Guizo, Xande, Damir e Nubi dividem Cicatrização, Decadência, Embaralhar e Velocidade Mortal. Esses são rituais compartilhados do cânone; já diferem na animação e no texto.

---

## Ordem sugerida

1. **Veríssimo, Boris e Erin:** kit todo genérico. A Erin também libera o sistema de **munição/carga**, que a Kemi reaproveita.
2. **Arnaldo e Gaius:** passiva que falta e postura de contra-ataque.
3. **Aguiar:** feito na v6.4.0 (2 cães por assobio).
4. **Dara, Chico e Morato:** a Equipe dos Cinco junta, para manter coerência.
5. **Os de prioridade média e baixa,** um por versão.

**Antes de cada um:**
- reler o cânone e marcar no código o que é cânone e o que é PROPOSTA (padrão do `miaPowers.js`);
- rodar a bateria (`balance-telemetry`) antes e depois.

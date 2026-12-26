# Metodologia de equipe (multiagentes)

Pedido do dono em 2026-12-25: **toda atualização, a partir de hoje, é feita por uma equipe de agentes**. Os papéis ficam em
`.claude/agents/`; o que cada um está fazendo agora, em [equipe/QUADRO.md](equipe/QUADRO.md).

## Quem é quem

| Papel | Faz | Pode escrever | Modelo |
|---|---|---|---|
| **Coordenador** (a conversa principal) | divide, distribui, confere, junta e diz quantos trabalharam e em quê | quadro, TODO, junções | o da conversa |
| **Juiz** | decide se cada entrega **passa**, é **refeita** ou **repensada**, repetindo a prova | nada | o da conversa |
| **Planejador** | lê o TODO, confere no código e diz a ordem | nada | Sonnet |
| **Pesquisador** | artes oficiais, cânone, referências, listas de som livre | só o relatório dele | Sonnet |
| **Estudioso de skills** | escolhe as skills de cada papel e tira delas as regras que valem aqui | só o relatório dele | Haiku |
| **Modelador** | modelos no Blender aberto | `tools/blender/` e os `.glb` dele | o da conversa |
| **Analista de modelo** | compara o modelo com as artes, no Blender e no jogo; dá nota | nada | Sonnet |
| **Programador** | o código que falta | só os arquivos listados na tarefa | Opus |
| **Analista de código** | procura defeitos no que mudou e prova cada um | nada | Sonnet |
| **Corretor** | conserta os defeitos confirmados e deixa um teste | só os arquivos do defeito | Opus |

O coordenador é a conversa principal porque só ela pode chamar os outros e falar com o dono. Um papel pode ter mais de uma pessoa
(dois programadores em arquivos diferentes) e um papel sem trabalho não é chamado.

## A rodada

1. **Preparar.** O planejador lê o TODO e propõe a ordem; o coordenador escreve no quadro: o que falta, quem faz, em que arquivos, como se prova que ficou pronto.
2. **Estudar** (em paralelo). Pesquisador e estudioso entregam um relatório curto, com fonte, antes de alguém construir.
3. **Construir** (em paralelo, sem arquivo em comum). Modelador e programadores.
4. **Analisar** (em paralelo, com olhos novos). Quem analisa não construiu, não edita e recebe só o pedido, as referências e o resultado.
5. **Corrigir.** O corretor recebe só os defeitos **confirmados**, do mais grave para o menor. Depois, quem analisou confere de novo.
6. **Julgar.** O juiz lê o pedido do dono com as palavras dele, repete a prova principal e dá o veredito de cada entrega:
   **PASSA** segue; **REFAZER** volta para quem fez, com o que mudar; **REPENSAR** volta para o coordenador trocar o caminho. Nada é dado como pronto
   sem o PASSA, nem o que o próprio coordenador fez.
7. **Juntar.** Coordenador roda o jogo, os testes e o build, atualiza TODO e TODONOW e dá o balanço ao dono.

Voltas entre analisar e corrigir: no máximo **duas**. Se na segunda ainda falhar, refaz-se a peça ou se pergunta ao dono.

## O painel: LABORATÓRIO DE PRODUÇÃO
Pedido do dono em 2026-12-25: ele quer **sempre ver a equipe trabalhando**. No começo de toda atualização o coordenador abre o painel na lateral
(servidor `laboratorio`, porta 3070, em `tools/laboratorio/`) e o deixa à vista; só troca pela aba do jogo enquanto testa, e volta.

- Tudo ali é real: vem dos registros que o Claude Code grava nesta máquina. Mostra o que cada agente faz, o programa, a skill e para quem envia.
- Para o papel aparecer certo, a tarefa de cada agente começa com **"Você é o PAPEL da equipe"**.
- A frase que aparece é a descrição do comando: **escreva as descrições em português**, dizendo o que se faz e não o comando.

## As regras que evitam o caos

- **Um autor por arquivo.** Cada tarefa lista os arquivos que pode tocar. Precisou de outro: pede ao coordenador, não edita.
- **Decisão tomada fica escrita.** Nome, medida, tamanho e regra que outro papel vai usar vão para o quadro *antes* de dividir.
- **A tarefa diz tudo.** Objetivo, contexto, arquivos, o que não fazer, como provar, formato da resposta. Quem chega não viu a conversa.
- **Relatório curto.** Até 300 palavras: o que fez, prova (comando e resultado, ou foto), o que ficou de fora, defeitos fora do escopo.
- **Prova, não opinião.** Defeito vem com o jeito de repetir; modelo vem com foto ao lado da arte; "pronto" vem com o teste rodado.
- **Ninguém publica.** Commit, push, versão, download e apagar são só do coordenador, e só quando o dono pede.

## As regras deste computador

- Memória de 16 GB: no máximo **2 abas do jogo**, **1 Blender aberto** (só o modelador) e **3 Blenders por trás**.
- Quem testa usa o servidor **3050** (`node tools/dev-fixo.mjs 3050`), que não recarrega quando outro edita. O 3041 é de quem programa.
- O save do jogo fica travado nos testes (`lockSave`). `public/ai/learned.json` não entra em commit de teste.

## O limite de uso

Uma equipe gasta cerca de 15 vezes mais que uma conversa. Antes de cada rodada o coordenador olha o limite de 5 horas:

| Usado | O que roda |
|---|---|
| até 60% | a rodada inteira |
| 60 a 85% | até 3 agentes por vez; quem constrói continua em Opus (decisão do dono, 26/12) |
| acima de 85% | só leitura curta (pesquisa, skills, revisão pequena); construir espera zerar |

Como o quadro guarda o estado, a equipe retoma do ponto em que parou.

## De onde veio

- [Anthropic, sistema de pesquisa com vários agentes](https://www.anthropic.com/engineering/multi-agent-research-system): coordenador e
  trabalhadores; objetivo, formato, ferramentas e limites em cada tarefa; tamanho da equipe conforme a dificuldade; o custo de ~15×.
- [Claude Code, equipes de agentes](https://code.claude.com/docs/en/agent-teams): paralelo só para o que é independente; mesmo arquivo ou
  passos em sequência rendem mais com um só.
- [Cognition, "Don't Build Multi-Agents"](https://cognition.ai/blog/dont-build-multi-agents): decisões que se contradizem estragam o
  resultado; por isso um só escreve e os outros contribuem com análise.

(Lidos por trechos de busca em 2026-12-25.) As regras do computador e os papéis de modelo vêm da experiência deste projeto.

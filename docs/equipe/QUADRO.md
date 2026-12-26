# Quadro da equipe: a reforma da Floresta das Aranhas (próxima versão)

Começou em 2026-12-25. Método: [METODOLOGIA-EQUIPE.md](../METODOLOGIA-EQUIPE.md). Pedido e plano: seção "Floresta das Aranhas: a reforma"
do [TODO.md](../../TODO.md). **Nada disto foi para o ar**: o commit e a versão esperam o dono pedir.

## Decisões que valem para todos
- Tamanho das aranhas no jogo: mãe 2,5 · adulta 1 · cega 0,88 · prenhe 0,8 · tecelã 0,62 · cuspideira 0,6 · do rosto 0,46 · desovada 0,4.
  Os `.glb` têm o corpo a 1 m do chão.
- Juntas: `J_body, J_head, J_jaw, J_belly, J_sac, J_leg/J_knee/J_foot{L,R}{0..3}`. As pequenas têm a pata numa peça só; tecelã e
  cuspideira não têm punho. Quem anima é `src/models/aranhaRig.js`; as espirais são de `src/models/entalhe.js`.
- A bolsa com Thiago fica **atrás**, no fim do abdômen. Sinalizador: 3 cargas (+1 no bar, máximo 4), a última guardada para ela.
- Recusado pelo dono: modo foto e kit das Assombrações da Vigília.

## Tarefas
| Nº | Papel | Tarefa | Arquivos que pode tocar | Pronto quando | Estado |
|---|---|---|---|---|---|
| 1 | Modelador | Aracnasita e 7 filhas do zero | `tools/blender/aranhas_kit.py`, `npc_ar*`, `npc_desovada.py`, os `.glb` delas | analista dá 8 ou mais | 1ª versão analisada; 6 correções na rodada 2 |
| 2 | Analista de modelo | nota e defeitos das 8 aranhas | nenhum | relatório com medidas | **entregue**: nenhuma passou de 8 em tudo |
| 3 | Pesquisador | sons livres para a mata; jogos em que o golpe do chefe se vê | nenhum | lista com link, licença e tamanho | **entregue**: 10 sons (dono autoriza), regras do golpe |
| 4 | Estudioso | skills e regras para as tarefas 5 a 9 | nenhum | até 3 skills por papel | **entregue** |
| 5 | Analista de código | código da Floresta ainda não lançado | nenhum | defeitos com prova | **entregue**: 2 confirmados, 3 prováveis |
| 6 | Programador A | **todos os chefes**: a marca no chão ganha um golpe que se vê; teste que acusa marca sem golpe | `cavernaGolpes/Fights`, `hotelCarente`, `minasFights`, chefes do Sertão, `tests/golpes-visiveis.test.js` | teste passa e foto de cada golpe | espera |
| 7 | Programador B | Floresta: lanterna mede a distância; som abafado longe e atrás da parede; testes de `ritmo`, `Passada` e mapa | `src/pve/floresta*.js`, `ritmo.js`, `src/audio/`, `tests/floresta.test.js` | testes e fase inteira pelo robô | espera |
| 8 | Programador C | falas sem voz (gerador lê os 4 formatos; `liz` no elenco; teste que acusa fala muda) e textos novos nos 13 idiomas | `tools/voices.mjs`, `src/i18n/`, `public/audio`, `tests/voices.test.js` | zero fala muda, teste de idioma passa | espera (por último) |
| 9 | Corretor | defeitos confirmados pelas tarefas 2 e 5 | os do defeito | cada um com teste | espera |
| 10 | Coordenador | 5 dificuldades, coop, online, celular; `node --test`, `npm run check`, build; TODO e balanço | listas e junção | tudo passa | espera |

Golpes sem corpo já conhecidos (tarefa 6): `lama` do Ferreiro; `OS MORTOS OBEDECEM` e `onda de lodo` do Deus da Morte; o chicote da
Carente. Ainda sem conferir: Minerador, Succ, Espreitador, Quibungo, Degolificada, Kerberos, Amigo.

## Rodada 2 (26/12): pedidos novos do dono + defeitos da Floresta

Pedido, com as palavras do dono: "Kit de dante e labirinto precisam ser atualizados, clones de dante e zumbis de sangue invocados por outros personagens
poderiam se separar para ir derrotando criaturas de forma inteligente. Labirinto tem poucos ataques. (…) Ajustar Kerberos, hoje mesmo com os personagens mais
fortes e bem upadas as melhorias é impossivel tirar 10% da vida dele, ele recupera muito rapido, devia ser hiper dificil mata-lo questao apenas de quanto tempo
você sobrevive, mas ele nao está agressivo o suficiente nem está sendo possivel dar um dano consideravel nele. Devia ser quase uma conquista secreta matar o
kerberos, porque para conseguir você tem que estar com uma build muito boa e com quase todas melhorias ativas."

Só leitura para todos: `CLAUDE.md`, `TODO.md`, `TODONOW.md`. Um dono por arquivo. Quem precisa do jogo usa o servidor sem recarga na sua porta e a sua própria aba.

| Nº | Papel | Tarefa | Arquivos que pode tocar | Pronto quando |
|---|---|---|---|---|
| 11 | Planejador | ler TODONOW/TODO, conferir no código e dizer a ordem do que falta | nenhum | lista ordenada, com o que já existe e o que roda junto |
| 12 | Pesquisador | cânone de Dante e Labirinto: rituais, armas, cenas; proposta de golpes novos | nenhum | cada golpe com a página e o que se veria na tela |
| 13 | Programador Kerberos | a cura para de apagar o dano; golpes novos que se veem; fúria maior; conquista secreta | `src/combat/sertaoBeasts.js` (só o Kerberos), `src/pve/kerberosInferno.js`, `src/pve/achievements.js`, `src/pve/Dungeon.js` (só as linhas do Kerberos), `tests/kerberos.test.js`, `src/dev/kerberos.js` | medido: build fraca cai em 40 a 90 s; build máxima tira 10% em menos de 45 s e vence em 4 a 7 min jogando bem; ninguém vence sem as melhorias |
| 14 | Programador Invocados | clones do Dante, Zumbis de Sangue e os outros invocados do jogador dividem os alvos | `src/combat/npcs.js`, `src/combat/alvos.js` (novo), `src/combat/danteAbilities.js` (só os clones), `src/combat/beasts.js`, `src/combat/alheios.js`, `src/combat/assombracao.js`, `tests/invocados.test.js` | 3 invocados e 5 criaturas: 3 alvos diferentes; no chefe sozinho, todos nele; no 1 contra 1 nada muda |
| 15 | Programador Vozes | Aghata com voz que só fala português; achar outras falas lidas em inglês; falas mudas da Floresta, Caverna e Hotel | `tools/voices.mjs`, `tools/falar_ptbr.py`, `tools/ouvir_idioma.py` (novo), `public/voices/pt-BR/`, `src/audio/voiceLines.js`, `tests/voices.test.js` | o detector acusa a gravação antiga e absolve a nova; nenhuma fala muda no teste |
| 16 | Corretor | os 5 defeitos da análise de código da rodada 1 | `src/pve/floresta*.js`, `src/pve/ritmo.js`, `src/combat/aranhasMata.js`, `tests/floresta.test.js` | cada um com teste que falharia antes |
| 17 | Modelador | correções da nota da rodada 1, em ordem | `tools/blender/aranhas_kit.py`, `npc_ar*`, `npc_desovada.py`, os `.glb` delas | foto na luz da fase, antes e depois |
| 18 | Juiz | veredito de cada entrega e do que o coordenador fez (golpes que se veem) | nenhum | PASSA, REFAZER ou REPENSAR com a prova repetida |
| 19 | Programador Labirinto | golpes novos do kit: Ritual Guardado, Aparar com a Parabólica, Momento Marcado, Laço de Arame, Fincada do Cabo | `src/characters/labirinto.js`, `forms/labirinto_elmo.js`, `src/combat/labirintoAbilities.js` (novo), ganchos em `abilities.js` e `Fighter.js`, `tests/labirinto-kit.test.js` | cada golpe visto no jogo, IA usa, luta entre 45% e 60% |
| 20 | Programador Dante | Mergulho Mental no lugar da Rotura, Leitura Psíquica no defender + pulo, arma do cânone | `src/characters/dante.js`, `forms/dante_aberto.js`, `src/combat/danteAbilities.js`, ganchos, `tests/dante-kit.test.js` | 20 a 22 golpes, nada envelhece, visto no jogo |

**Modelo:** a partir de 26/12 quem constrói usa Opus (decisão do dono); quem lê e pesquisa usa Sonnet.

Depois dela: kits do Dante e do Labirinto (com o que o pesquisador trouxer), os golpes que se veem em todos os chefes (tarefa 6) e a lanterna e o som da Floresta (tarefa 7).

## Fora da reforma
A aranha do tamanho de gente que sumia: corrigida e lançada na **v7.24.3**.

## Balanço
| Rodada | Agentes | O que entregaram |
|---|---|---|
| 1, estudar e analisar (25/12) | 4 + coordenador | estudioso: skills de 7 papéis · pesquisador: 10 sons livres e regras do golpe · analista de modelo: notas das 8 aranhas e 6 correções · analista de código: 5 defeitos |
| painel do dono (25/12) | 1 + coordenador | coordenador: LABORATÓRIO DE PRODUÇÃO · analista de código: 6 defeitos no painel, 5 corrigidos |
| 2, construir (26/12) | 10 + coordenador | planejador: ordem do TODO · pesquisador: cânone do Dante e do Labirinto · corretor: 5 defeitos da Floresta · programadores: invocados que se separam, vozes (624 de 624), Kerberos, kit do Labirinto, kit do Dante · modelador: 8 aranhas corrigidas · tradutor: 98 textos em 13 idiomas · coordenador: golpes que se veem, lanterna, som, pata na porta, perseguição, painel de energia |
| 3, julgar | 1 | juiz: ver `docs/equipe/relatorios/2026-12-26-juiz.md` |
| 4, o que faltou (26/12) | 3 + coordenador | juiz: aprovou as 4 entregas que faltavam e pediu mais vida no Kerberos · programador: teia da perseguição e golpes das aranhas comuns · programador: medida dos golpes novos e teclas 6 a 9 · coordenador: bônus contra chefes, falas mudas, botões do celular, coop em rede, Difícil completo |

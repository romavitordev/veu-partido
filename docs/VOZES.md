# As vozes de Santo Berço

- **O que tem voz:** os NPCs da fase (Fazendeira, Ferreiro, Doutor, Taverneiro, Minerador, Porteiro), o Thiago, o
  documento do Eric Jour e a Porta. O jogador e o time não têm. Só em português do Brasil.
- **São vozes sintéticas genéricas**, com o tom mudado por personagem. Nenhuma imita o elenco da série.
- **As três fitas da Eva são as gravações originais da série**, da Ordem Paranormal Wiki (página "Eva van Gloss"), em
  `tools/fitas`. `TAPES`, em `tools/voices.mjs`, corta cada uma nos trechos das legendas, que são resumos. A wiki as marca
  com a licença de RPG, sem dizer que podem ser redistribuídas; o dono decidiu usar com crédito (2026-12-22).
- **Gerar:** `node tools/voices.mjs` faz só as que faltam e apaga as órfãs; `--who eva` refaz as de uma pessoa; `--list`
  mostra quem fala o quê. A voz de cada um está em `CAST`, no topo do arquivo.
- **Mudou o texto de uma fala?** Ela fica muda até gerar de novo, e `tests/voices.test.js` acusa.
- **Volume:** Opções → Som → Vozes. A música abaixa enquanto alguém fala.

## Licença: decidir antes de publicar

As vozes saem do `edge-tts`, que usa o serviço de leitura em voz alta do Edge. Ele não é um serviço oficial para gerar e
redistribuir áudio, e os termos não dizem com clareza que os arquivos podem ir num jogo público. As saídas mais seguras:

1. **Azure Speech** (as mesmas vozes, com conta e contrato; tem faixa grátis).
2. **Piper** (roda no PC, vozes livres em pt-BR; som um pouco mais robótico; precisa baixar uns 60 MB por voz).

Para trocar, muda só a função `speak` de `tools/voices.mjs`.

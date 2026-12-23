// O SORTEIO DESTE COMPUTADOR. Na partida online a simulação troca o Math.random por um com semente, igual nos dois
// (main.js netPump); quem sorteia aí precisa sortear a MESMA quantidade de vezes nos dois. Som, textura guardada em cache,
// sangue, partículas e luzes mudam de um computador para o outro (qualidade gráfica, som desligado ou ainda baixando,
// fase já aberta antes): eles usam este aqui, para não gastar o sorteio da luta (2026-12-23, src/dev/coop.js).
// Guardado na abertura do jogo, antes de qualquer partida.
export const localRandom = Math.random;

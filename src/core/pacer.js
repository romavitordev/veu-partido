// RITMO DOS QUADROS (2026-12-22): decide em qual batida do monitor o jogo anda e desenha. O limite antigo ("faz menos de
// 1000/60 − 2 ms? pula") só acertava em 60 e 120 Hz: num celular de 90 Hz saíam 45 quadros e num monitor de 144 Hz, 48.
// - o divisor inteiro mais perto do limite, quando ele fica entre 0,9 e 1,25 × (144 Hz → 72, 165 → 55, 75 → 75): cada quadro
//   dura o mesmo tanto, sem tremer;
// - senão (90 Hz) um acumulador: 60 em média.
export function createPacer() {
  const gaps = new Float32Array(31).fill(16.7);
  const sorted = new Float32Array(31);
  let gi = 0;
  let last = 0;
  let count = 0;
  let next = 0;
  let hz = 60;
  let best = 0; // a taxa mais alta já vista: a do monitor (com o jogo pesado as batidas atrasam e `hz` cai junto)
  return {
    get hz() { return hz; },
    get best() { return best || hz; },
    // cap: quadros por segundo (0 = sem limite); devolve se este é um quadro para desenhar
    due(now, cap) {
      const gap = now - last;
      last = now;
      if (gap > 0 && gap < 100) {
        gaps[gi] = gap;
        gi = (gi + 1) % gaps.length;
        if (gi === 0 || gi === 15) { sorted.set(gaps); sorted.sort(); hz = 1000 / sorted[15]; best = Math.max(best, hz); }
      }
      if (!cap || hz <= cap * 1.26) return true;
      const n = Math.round(hz / cap);
      const real = hz / n;
      if (real >= cap * 0.9 && real <= cap * 1.25) {
        count++;
        if (count < n) return false;
        count = 0;
        return true;
      }
      if (now < next - 1) return false;
      next = Math.max(next + 1000 / cap, now - 1000 / cap);
      return true;
    },
  };
}

// QUALIDADE QUE SE AJUSTA AO APARELHO (2026-12-22; só com a qualidade em AUTOMÁTICA): mede os quadros de verdade durante a
// luta e, se o aparelho não dá conta do limite, desce um degrau: primeiro a sombra de contato, depois a resolução. Não mexe
// em luzes nem em sombras (o material recompilaria no meio da luta) e nada disso entra na simulação.
// Cada luta nova tenta um degrau acima do último; o degrau fica guardado para a próxima vez que o jogo abrir.
const KEY = 'arena-paranormal:gfx-step';
export const STEPS = [
  { scale: 1, ao: true },
  { scale: 1, ao: false },
  { scale: 0.85, ao: false },
  { scale: 0.7, ao: false },
  { scale: 0.58, ao: false },
];
const WINDOW = 1.5; // s de quadros por medida
const SLOW = 1.22; // quadro médio 22% acima do alvo = não dá conta

export function createAdaptive({ store = null } = {}) {
  let step = 0;
  try { step = Math.max(0, Math.min(STEPS.length - 1, Number(store && store.getItem(KEY)) || 0)); } catch { /* sem armazenamento */ }
  let acc = 0;
  let n = 0;
  let rest = 2.5; // segundos sem medir (carregando, compilando)
  let bad = 0;
  return {
    get step() { return step; },
    get now() { return STEPS[step]; },
    // luta nova: tenta voltar um degrau
    begin() { if (step > 0) step--; rest = 2.5; acc = 0; n = 0; bad = 0; },
    // dt: segundos desde o último quadro; target: segundos por quadro pedidos. Devolve true quando o degrau mudou
    frame(dt, target) {
      if (dt > 0.25) { rest = 1; acc = 0; n = 0; return false; } // aba parada ou travada de carregamento
      if (rest > 0) { rest -= dt; return false; }
      acc += dt;
      n++;
      if (acc < WINDOW) return false;
      const avg = acc / n;
      acc = 0;
      n = 0;
      bad = avg > target * SLOW ? bad + 1 : 0;
      if (bad < 2 || step >= STEPS.length - 1) return false; // duas medidas ruins seguidas (uma sozinha é um efeito grande)
      step++;
      bad = 0;
      rest = 1;
      try { if (store) store.setItem(KEY, String(step)); } catch { /* idem */ }
      return true;
    },
  };
}

// a resolução do desenho: o teto do nível, o do aparelho e um limite de pontos (uma tela 4K não desenha 4K inteira)
export function pixelRatioFor(G, w, h, dpr, scale = 1) {
  const budget = Math.sqrt((G.maxPixels || 1e9) / Math.max(1, w * h));
  return Math.max(0.5, Math.min(G.pixelRatio, dpr, budget) * scale);
}

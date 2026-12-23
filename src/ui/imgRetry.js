// RETRATOS E PRÉVIAS QUE FALHARAM (internet que cai na hora errada): sem isto a imagem quebrada ficava na seleção até
// recarregar a página. O erro de <img> não sobe na página, mas passa pela fase de captura: um ouvinte só cobre todas as
// telas. Tenta de novo com ?r=N (o sw.js guarda pelo caminho, sem o ?r) e, sem rede, espera a conexão voltar.
export const RETRY_WAIT = [800, 2500, 7000];
const OURS = /\/(retratos|previas)\/[^/?]+\.webp(\?r=\d+)?$/;

// o próximo endereço, ou null quando a imagem não é nossa ou as tentativas acabaram
export function nextTry(src, tries) {
  return OURS.test(src || '') && tries < RETRY_WAIT.length ? `${src.split('?')[0]}?r=${tries + 1}` : null;
}

export function watchImages(doc = document, win = window) {
  const lost = new Set(); // desistiu: volta a tentar quando a conexão voltar
  const again = (img, src, to) => {
    if (img.isConnected && img.getAttribute('src') === src) img.src = to; // a tela já trocou de lutador: deixa quieto
  };
  doc.addEventListener('error', (e) => {
    const img = e.target;
    if (!img || img.tagName !== 'IMG') return;
    const src = img.getAttribute('src') || '';
    if (!OURS.test(src)) return;
    img.classList.add('img-lost');
    const base = src.split('?')[0];
    if (img.dataset.tryOf !== base) { img.dataset.tryOf = base; img.dataset.tries = 0; }
    const n = Number(img.dataset.tries);
    const to = nextTry(src, n);
    if (!to) { lost.add(img); return; }
    img.dataset.tries = n + 1;
    setTimeout(() => again(img, src, to), RETRY_WAIT[n]);
  }, true);
  doc.addEventListener('load', (e) => {
    if (e.target && e.target.tagName === 'IMG') { e.target.classList.remove('img-lost'); lost.delete(e.target); }
  }, true);
  win.addEventListener('online', () => {
    for (const img of lost) {
      const src = img.getAttribute('src') || '';
      img.dataset.tries = 0;
      if (OURS.test(src)) again(img, src, `${src.split('?')[0]}?r=${Date.now() % 1e6}`);
    }
    lost.clear();
  });
}

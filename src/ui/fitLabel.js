// Tamanho da letra para o nome caber num botão redondo; abaixo de `min` abrevia a palavra comprida ("Cicatriz.").
// `measure(palavra)` = largura dela com letra de 1 px.
// (v7.8.0) Com a tela em pé `maxPx` já nascia menor que 7,5 e o laço não terminava: o jogo congelava ao girar o celular.
export function fitLabel(text, width, maxPx, measure, min = 7.5) {
  const fit = (s) => Math.min(maxPx, width / Math.max(...s.split(' ').map(measure), 1e-6));
  const goal = Math.min(min, maxPx);
  let s = text;
  let px = fit(s);
  while (px < goal) {
    const next = s.split(' ').map((w) => (w.length > 6 && measure(w) * goal > width ? `${w.replace(/\.$/, '').slice(0, -1)}.` : w)).join(' ');
    if (next === s) break; // nada mais para encurtar
    s = next;
    px = fit(s);
  }
  return { text: s, px: Math.max(7, Math.floor(px * 10) / 10) };
}

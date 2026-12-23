// A ESTÁTICA DE TV da Torre (TODO "Suspense e sensações por fase", item 3; PROPOSTA): chiado e linhas de sinal por cima
// da tela, que crescem com A PRESENÇA chegando (o sino do Estrangeiro) e com o RASTROPODA invisível perto — serve de
// pista de onde ele está. Só desenho e som: um canvas pequeno (esticado) no começo do #hud. A estática é ruído, não
// clarão: o quadro de ruído troca a 12 por segundo e a opacidade sobe e desce devagar. Com "Efeitos de tela reduzidos",
// o ruído fica parado e mais fraco.
import { localRandom } from '../core/localRandom.js';
import { SETTINGS } from '../config/settings.js';

const W = 160;
const H = 90;
const FPS = 12;

export class TvStatic {
  constructor(parent, audio) {
    const cv = document.createElement('canvas');
    cv.className = 'tv-static';
    cv.width = W;
    cv.height = H;
    cv.hidden = true;
    parent.insertBefore(cv, parent.firstChild);
    this.cv = cv;
    this.g = cv.getContext('2d');
    this.img = this.g.createImageData(W, H);
    this.audio = audio;
    this.level = 0;
    this.t = 0;
    this.frameT = 0;
    this.buzzT = 0;
    this.roll = 0;
  }

  // want 0..1: o quanto de estática agora
  update(dt, want) {
    this.t += dt;
    this.level += (want - this.level) * Math.min(1, dt * 2);
    const calm = SETTINGS.reduceFx;
    if (this.level < 0.02) { if (!this.cv.hidden) this.cv.hidden = true; return; }
    this.cv.hidden = false;
    this.cv.style.opacity = (this.level * (calm ? 0.09 : 0.18)).toFixed(3);
    this.frameT -= dt;
    if (this.frameT <= 0 && !(calm && this.drawn)) {
      this.frameT = 1 / FPS;
      this.draw();
    }
    // o chiado: um zumbido curto, mais seguido quanto mais forte
    if (this.audio) {
      this.buzzT -= dt;
      if (this.buzzT <= 0 && this.level > 0.15) {
        this.buzzT = 1.6 - this.level * 0.9;
        this.audio.play('buzz', { volume: 0.25 + 0.5 * this.level });
      }
    }
  }

  // um quadro de ruído com as linhas de varredura e a faixa de sinal que rola para baixo
  draw() {
    this.drawn = true;
    const d = this.img.data;
    this.roll = (this.roll + 7) % H;
    for (let y = 0; y < H; y++) {
      const scan = y % 2 ? 0.55 : 1; // as linhas
      const band = Math.abs(y - this.roll) < 5 ? 1.6 : 1; // a faixa de sinal
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const n = localRandom() * 255 * scan * band;
        d[i] = n * 0.9;
        d[i + 1] = n;
        d[i + 2] = n * 0.95;
        d[i + 3] = 255;
      }
    }
    this.g.putImageData(this.img, 0, 0);
  }

  dispose() { this.cv.remove(); }
}

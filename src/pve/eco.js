// SOM DO LUGAR nas fases: o eco de onde o jogador está (mina, caverna, bunker, hotel, casa…) e o som abafado do outro lado
// da parede. Só o que se ouve neste aparelho: não entra na conta da luta. A Floresta cuida do dela (pve/floresta.js).
import { ACOUSTICS } from '../audio/acoustics.js';
import { placeAt } from './casas.js';

export function lugar(d) {
  if (d.caverna) return 'santo_berco_caverna';
  if (d.labirinto) return 'labirinto';
  if (d.bunker) return 'bunker';
  if (d.minas) return 'minas';
  if (d.vila) {
    const p = d.eye().p.pos, k = placeAt(p.x, p.z);
    if (k !== 'vila') return k.startsWith('hotel') ? 'hotel' : 'casa';
  }
  return null; // o do cenário da fase
}

export class EcoDaFase {
  constructor(d) {
    this.d = d;
    this.onde = null;
    this.daFase = d.world.audio.acoustics; // o do cenário, que o World já ligou
    const w = d.world;
    // `caixas` é lida na hora do som: cada lugar troca as paredes do cenário
    this.paredes = { get caixas() { return w.arena.boxes || []; }, de: () => d.eye().p.pos };
  }

  update() {
    const { d } = this, { audio } = d.world;
    if (d.floresta) return;
    audio.paredes = this.paredes;
    const k = lugar(d);
    if (k === this.onde) return;
    this.onde = k;
    audio.setAcoustics?.(k ? ACOUSTICS[k] : this.daFase);
  }

  dispose() { if (this.d.world.audio.paredes === this.paredes) this.d.world.audio.paredes = null; }
}

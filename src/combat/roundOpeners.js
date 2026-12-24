// COMEÇO DO ROUND: o que certos personagens já trazem prontos quando o "LUTE!" sai — a ficha declara em `opening`.
//   veil ...... A MENTIRA (Estrangeiro, como o chefe da Torre): ninguém lembrava que ele existia — começa furtivo
//   frestas ... O QUARTO (Espreitador, como na Mansão): os armários entreabertos já estão ali
import { veilFighter } from './abilities.js';
import { openRoomFrestas } from './outroLadoAbilities.js';

const OPENERS = {
  veil(f, o, world) {
    veilFighter(world, f, o);
    if (o.text) f.notify(o.text, true);
  },
  frestas(f, o, world) { openRoomFrestas(world, f, o.count ?? 2, o.max ?? 3); },
};

export function openRound(world) {
  for (const f of world.fighters) {
    const o = f.def && f.def.opening;
    if (o && f.state !== 'ko') OPENERS[o.type](f, o, world);
  }
}

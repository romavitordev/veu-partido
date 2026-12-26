// TODOS OS KITS (TODO "Teste automático de todos os kits"): cada lutador e cada forma usa, uma por uma, as habilidades, o tiro, o
// agarrão e o especial. Acusa erro no console, número quebrado (NaN) e lutador que não sai do golpe. `npm run kits` roda sem janela.
//   const K = await import('/src/dev/kits.js'); await K.kit('miguel')
import { T } from './testkit.js';
import { ROSTER } from '../characters/index.js';
import { FORMS } from '../characters/forms/index.js';
import { modelsFor } from '../models/needs.js';
import { transform } from '../combat/forms.js';

const LIVRES = ['idle', 'run', 'walk', 'dash', 'jump', 'fall', 'land', 'block'];
const errors = [];
const push = (...a) => errors.push(a.map((x) => (x && x.stack) || String(x)).join(' ').slice(0, 300));
for (const k of ['error', 'warn']) { const o = console[k]; console[k] = (...a) => { push(...a); o.apply(console, a); }; }
addEventListener('error', (e) => push(e.error || e.message));
addEventListener('unhandledrejection', (e) => push(e.reason));

// a forma sai de quem vira ela (é quem baixa o modelo dela); sem dono, do Arthur
const dono = (f) => (ROSTER.find((c) => modelsFor([c]).includes(FORMS[f].model)) || { id: 'arthur' }).id;
export const casos = () => [...ROSTER.map((c) => ({ id: c.id })), ...Object.keys(FORMS).filter((f) => !ROSTER.some((c) => c.id === f)).map((f) => ({ id: dono(f), forma: f }))];

const quebrado = (f) => ![f.pos.x, f.pos.y, f.pos.z, f.yaw, f.health, f.energy].every(Number.isFinite);

export async function kit(id, { forma = null, foe = 'joui', arena = 'sertao_dia' } = {}) {
  const g = window.__game;
  const nome = forma || id;
  const def = forma ? FORMS[forma] : ROSTER.find((c) => c.id === id);
  await g.load([id, foe], arena);
  const falhas = [];
  const golpes = [...(def.abilities || []).map((a) => a.id), 'tiro', 'agarrão', 'especial'];
  for (const golpe of golpes) {
    errors.length = 0;
    try {
      const [m, a, b] = T.setup(id, foe, golpe === 'tiro' ? 5 : 2, arena);
      if (forma) transform(a, forma);
      a.energy = a.maxEnergy;
      a.cooldowns.special = 0;
      const ab = a.def.abilities && a.def.abilities.find((x) => x.id === golpe);
      if (ab) a.useAbility(ab);
      else if (golpe === 'tiro') T.set(0, { ranged: true });
      else if (golpe === 'agarrão') a.tryGrab();
      else a.trySpecial();
      let s = 0;
      do { T.step(15); T.set(0); s += 0.25; if (quebrado(a) || quebrado(b)) throw new Error('número quebrado (NaN)'); } while (s < 15 && (s < 2.5 || m.world.cinematic || !LIVRES.includes(a.state)) && m.phase === 'fight');
      if (s >= 15) falhas.push(`${golpe}: preso em "${a.state}" depois de 15 s`);
    } catch (e) { push(e); }
    if (errors.length) falhas.push(`${golpe}: ${[...new Set(errors)].slice(0, 2).join(' | ')}`);
    await new Promise((r) => setTimeout(r));
  }
  return { nome, golpes: golpes.length, falhas };
}

// AS FALAS DOS PODERES NOS IDIOMAS (dev): CPU contra CPU com cada lutador em outro idioma; anota o que ainda sai em português.
// Os nomes de poderes, personagens e formas ficam em português em todas as línguas. Não grava o save.
//   const P = await import('/src/dev/poderesIdioma.js'); await P.duelo('jaser', 'fernando', 'en'); await P.equipe(['jaser','mia','liz'], 'en')
import { watch, setLanguage } from './avisosIdioma.js';
import { runTeam, loadTeam } from './specials.js';
import { CpuController } from '../ai/CpuController.js';
import { ROSTER } from '../characters/index.js';

const PT = /[ãõ]|ção|ções|(^|[^\p{L}])(não|uma|você|os|das|dos|da|do|pela|pelo|meu|minha|eu|vida|sem|em|que|ele|ela|está|são|sua|seu|cada|nunca|ninguém)([^\p{L}]|$)/iu;
const NAMES = new Set();
(function walk(x, seen = new Set()) {
  if (!x || typeof x !== 'object' || seen.has(x)) return;
  seen.add(x);
  for (const [k, v] of Object.entries(x)) if (typeof v === 'string' && /^(name|title|label)$/.test(k)) NAMES.add(v.toUpperCase()); else walk(v, seen);
})(ROSTER);
const pt = (seen) => [...seen].filter(([s]) => PT.test(s) && !/ — [\d.]+s/.test(s) && !NAMES.has(s.toUpperCase().replace(/[!.]$/, ''))).map(([s, c]) => `${s}   <${c}>`);

export async function duelo(p1, p2, lang = 'en', secs = 60) {
  const g = window.__game;
  setLanguage(lang);
  await g.load([p1, p2], 'sertao_dia');
  const W = watch(), m = g.quick(p1, p2, false, 'sertao_dia');
  const t0 = performance.now();
  for (let t = 0; t < secs * 6 && g.match === m && performance.now() - t0 < 14000; t++) {
    m.fighters.slice(0, 2).forEach((f, i) => {
      const slot = g.input.players[i];
      if (!slot.cpu || slot.cpu.f !== f) { slot.cpu = new CpuController({ level: 'hard' }); slot.cpu.attach(f); }
      if (f.health < f.maxHealth * 0.3) f.health = f.maxHealth * 0.6; // a luta não acaba: mais poderes por minuto
      if (t % 30 === 0) f.energy = f.maxEnergy;
      if (t % 60 === 0) { f.cooldowns.special = 0; f.trySpecial(); }
    });
    g.step(10);
    if (t % 10 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  g.input.players.forEach((s) => { if (s) s.cpu = null; });
  await new Promise((r) => setTimeout(r, 50));
  W.stop();
  return { luta: `${p1}×${p2}`, vistos: W.seen.size, pt: pt(W.seen), todos: [...W.seen.keys()] };
}

export async function equipe(team, lang = 'en') {
  setLanguage(lang);
  await loadTeam(team);
  const W = watch(), r = runTeam(team);
  await new Promise((r2) => setTimeout(r2, 50));
  W.stop();
  return { equipe: r.team, dano: r.dmg, erros: r.errors, pt: pt(W.seen), todos: [...W.seen.keys()] };
}
export { setLanguage };

// BUSCA DOS DESAFIOS DE COMBO (`npm run desafios`): joga o personagem de verdade contra o alvo do Treino e fica só com as
// sequências que acertam inteiras com três tempos de reação (rápido, médio e lento).
import { ComboTracker, ComboHand, CHALLENGE_TARGET } from '../game/comboChallenge.js';

const DELAYS = [3, 8, 13]; // quadros
const INPUTS = ['carga+ranged', 'carga+physical', 'carga+dodge', 'block+jump', 'block+carga', 'carga+jump'];

// sorteio com semente: a mesma ficha dá sempre os mesmos desafios
function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
}
const shuffle = (list, rnd) => list.map((v) => [rnd(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

export async function abre(id) {
  const g = window.__game;
  (await import('./parteD.js')).lockSave();
  await g.load([id, CHALLENGE_TARGET]);
  const m = g.quick(id, CHALLENGE_TARGET, false), inp = g.input; // sem a tela de carregamento: cabe mais de uma página na placa
  m.training = true; // as mesmas regras do modo (main.js → beginLoadedMatch)
  Object.assign(m.trainingOpts, { life: 'infinite', energy: true, noCooldown: true, noAwaken: true, dummy: 'still' });
  for (const p of inp.players) { p.cpu = null; p.setVirtual({ moveX: 0, moveY: 0, held: {} }); }
  const quadro = (hand) => { if (hand) hand.update(); inp.update(1 / 60); m.update(1 / 60); };
  for (let i = 0; i < 1800 && m.phase !== 'fight'; i++) quadro();
  if (m.phase !== 'fight') throw new Error(`${id}: a luta não começou (${m.phase})`);
  const tracker = new ComboTracker(m);
  // joga a sequência uma vez: quantos passos acertaram, quantos acertos e quanto dano
  const joga = (steps, delay) => {
    inp.players[0].setVirtual({ moveX: 0, moveY: 0, held: {} });
    m.resetTraining(true);
    for (let i = 0; i < 24; i++) quadro();
    tracker.set(steps);
    let best = 0, fell = false;
    tracker.on = (e) => { if (e === 'drop' || e === 'wrong') fell = true; };
    const hand = new ComboHand(tracker, inp.players[0], delay);
    let still = 0;
    for (let i = 0; i < 1500 && !tracker.done && !fell; i++) {
      quadro(hand);
      still = tracker.i > best ? 0 : still + 1;
      best = Math.max(best, tracker.i);
      if (still > 300) break; // cinco segundos sem avançar
    }
    return { ok: tracker.done, best, hits: tracker.hits, damage: tracker.damage };
  };
  return { m, joga, def: tracker.f.def };
}

// onde uma habilidade pode encaixar
const LUGARES = [['s', 's'], ['s'], ['s', 's', 's'], ['s', 's', 'u'], ['s', 's', 'd'], ['s', 's', 'u', 'n']];
const marca = (steps) => new Set(steps.filter((x) => x !== 's' && x !== 'n')); // o que dá a cara do combo

export async function procura(id) {
  const { joga, def } = await abre(id);
  const rnd = seeded(id);
  let runs = 0;
  const memo = new Map();
  const vale = (steps, delay = 6) => {
    const k = steps.join(' ') + delay;
    if (!memo.has(k)) { runs++; memo.set(k, joga(steps, delay)); }
    return memo.get(k);
  };
  const ok = (steps) => vale(steps).ok;
  const firme = (steps) => DELAYS.every((d) => vale(steps, d).ok) && [...DELAYS, ...DELAYS].every((d) => joga(steps, d).ok); // de novo: há golpe com sorteio
  const respira = () => new Promise((r) => setTimeout(r, 0)); // não trava a página
  const poderes = [...(def.abilities || []).filter((a) => INPUTS.includes(a.input) && a.type !== 'partnerSwap').map((a) => 'a:' + a.id), ...(def.ranged ? ['r'] : [])];
  const comecos = [], encaixa = new Set();
  for (const a of poderes) {
    const onde = shuffle(LUGARES.filter((c) => ok([...c, a])), rnd);
    if (onde.length) encaixa.add(a);
    comecos.push(...onde.slice(0, 2).map((c) => [...c, a]));
    if (ok([a, 's'])) { encaixa.add(a); comecos.push([a, 's']); }
    await respira();
  }
  const cresce = (steps, max) => {
    while (steps.length < max) {
      const p = steps[steps.length - 1];
      const novas = shuffle([...encaixa].filter((a) => !steps.includes(a)), rnd);
      const solta = p === 's' ? shuffle(['u', 'd'].filter((x) => !steps.includes(x)), rnd) : [];
      const seguidos = steps.length > 1 && p === 's' && steps[steps.length - 2] === 's';
      const ordem = p === 'u' || p === 'n' ? (rnd() < 0.5 ? ['n', ...novas] : [...novas, 'n']) : seguidos ? [...novas, ...solta, 's'] : ['s', ...novas, ...solta];
      const x = ordem.find((k) => ok([...steps, k]));
      if (!x) break;
      steps = [...steps, x];
    }
    return steps;
  };
  const pool = new Map();
  const junta = (s) => { for (let n = 3; n <= s.length; n++) pool.set(s.slice(0, n).join(' '), s.slice(0, n)); };
  for (const c of shuffle(comecos, rnd).slice(0, 10)) { junta(cresce(c, 9)); await respira(); }
  for (const c of [['s', 's', 'u'], ['s', 's', 'd'], ['s', 's', 's', 's']]) if (ok(c)) { junta(cresce(c, 8)); await respira(); }
  const usadas = new Set(), saem = [];
  const nota = (s) => { const m = [...marca(s)]; return m.filter((x) => !usadas.has(x)).length * 4 + m.length * 2 + (s[s.length - 1] === 's' ? -1 : 0) - (s.filter((x) => x === 'n').length > 2 ? 2 : 0); };
  for (const [min, max] of [[3, 4], [5, 6], [7, 9]]) {
    const cand = [...pool.values()].filter((s) => s.length >= min && s.length <= max && !saem.includes(s)).map((s) => [nota(s) + rnd(), s]).sort((a, b) => b[0] - a[0]);
    let s = (cand.slice(0, 12).find((c) => firme(c[1])) || [])[1];
    if (s && max === 9 && def.special && firme([...s, 'x'])) s = [...s, 'x'];
    if (s) { saem.push(s); marca(s).forEach((x) => usadas.add(x)); }
    await respira();
  }
  // kit sem sequência longa: completa os três com as que sobraram
  for (const s of [...pool.values()].sort((a, b) => nota(b) - nota(a)).slice(0, 25)) { if (saem.length >= 3) break; if (!saem.some((o) => o.join(' ') === s.join(' ')) && firme(s)) saem.push(s); }
  saem.sort((a, b) => a.length - b.length);
  return { id, runs, desafios: saem.map((s) => ({ s: s.join(' '), hits: vale(s).hits, damage: vale(s).damage })) };
}

// joga de novo os que estão gravados
export async function confere(id, lista) {
  const { joga } = await abre(id);
  return lista.map((s) => DELAYS.map((d) => joga(s.split(' '), d).ok));
}

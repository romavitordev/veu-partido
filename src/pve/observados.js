// QUEM O ESPREITADOR ANDOU OLHANDO (dono, 2026-12-23: os Devorados "não precisam vir exatamente os personagens que o player
// escolheu, pode ser personagens relacionados aos que ele escolheu"): além de quem joga, saem da mansão as cópias de gente
// LIGADA a ele — primeiro quem divide uma ligação de história (config/teamLinks.js), depois a mesma equipe. PROPOSTA.
import { TEAM_LINKS, inLink, linkId } from '../config/teamLinks.js';
import { defTeams } from '../config/teams.js';

export const OBSERVED = 2; // quantos entram além dos escolhidos (cada um é um modelo a mais para carregar)

// chosen: as fichas de quem joga; roster: o elenco; ok(def): pode aparecer; rand: o sorteio (com semente no online)
export function observedDefs(chosen, roster, { n = OBSERVED, ok = () => true, rand = Math.random } = {}) {
  const used = new Set(chosen.map(linkId));
  const rank = (d) => {
    if (used.has(linkId(d)) || !ok(d)) return 0;
    if (Object.values(TEAM_LINKS).some((L) => !L.unreleased && inLink(L, d) && chosen.some((c) => inLink(L, c)))) return 2;
    return chosen.some((c) => defTeams(c).some((t) => defTeams(d).includes(t))) ? 1 : 0;
  };
  const pool = roster.map((d) => ({ d, k: rank(d), r: rand() })).filter((q) => q.k).sort((a, b) => b.k - a.k || a.r - b.r);
  const out = [];
  for (const q of pool) if (out.length < n && !out.some((o) => linkId(o) === linkId(q.d))) out.push(q.d); // uma versão por pessoa
  return out;
}

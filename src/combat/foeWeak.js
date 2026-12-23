// O ELEMENTO NAS CRIATURAS DO OUTRO LADO (dono, 2026-12-23: "xande está usando amaldiçoar arma com sangue nessa fase, deveria
// ser energia e ele deveria dar mais dano. Fogo também deve dar mais dano em morte"). Os mobs e os chefes que são bichos têm
// `cfg.element`, mas só os lutadores entravam na conta do ciclo (combat/damage.js). Aqui a vantagem vale também neles; a
// desvantagem não (seria um castigo novo para quem já joga). PROPOSTA: os números.
import { BEATS } from '../config/elements.js';

export const WEAK = { fire: 1.4, curse: 1.45, ritual: 1.15 };

export function foeWeak(element, who, info = {}) {
  let m = 1;
  if (element === 'morte' && info.fire) m = WEAK.fire;
  const kind = info.kind;
  if (kind === 'melee' || kind === 'ranged') {
    const c = who?.findBuff?.('curse');
    if (c && BEATS[c.element] === element) m = Math.max(m, WEAK.curse);
  } else if (kind === 'ability' || kind === 'special') {
    const el = info.element || who?.def?.element;
    if (el && BEATS[el] === element) m = Math.max(m, WEAK.ritual);
  }
  return m;
}

// chamado uma vez quando a criatura nasce (pve/Dungeon.js spawnFoe). rawHit: o golpe sem a conta, para quem a faz antes
// (os chefes da Caverna, por causa da armadura e do piso de vida)
export function weakenFoe(z) {
  const element = z.cfg?.element || null;
  let shown = -9;
  z.weak = (who, info) => {
    const m = foeWeak(element, who, info);
    const now = z.world?.time ?? 0;
    if (m >= 1.4 && who?.notify && now - shown > 2.5) { shown = now; who.notify('FRAQUEZA!', true); }
    return m;
  };
  z.rawHit = z.hitBy.bind(z);
  z.hitBy = (who, dmg, info) => z.rawHit(who, dmg * z.weak(who, info), info);
}

// o elemento que interessa para quem está no Outro Lado: o da criatura viva mais perto (até 25 m) ou o da fase
export function foeElement(f) {
  if (!f.pveMods) return null;
  const e = f.opponent;
  if (e && e.visible && !e.lurking && !e.standIn && e.state !== 'ko' && e.def?.element) return null; // luta com gente: vale o dele
  let best = null, bd = 25;
  for (const n of f.world.npcs || []) {
    if (!n.alive || n.owner === f || !n.pos || !(n.cfg?.element in BEATS)) continue; // o Físico está fora do ciclo: vale o da fase
    const d = Math.hypot(n.pos.x - f.pos.x, n.pos.z - f.pos.z);
    if (d < bd) { bd = d; best = n.cfg.element; }
  }
  return best || f.world.homeElement || null;
}

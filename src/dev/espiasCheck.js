// AS REGRAS DO KIT DAS ESPIÃS (dev): cada conferência monta uma luta, faz a jogada e devolve o que aconteceu.
// const E = await import('/src/dev/espiasCheck.js'); await E.tudo()
import { T } from './testkit.js';
const ab = (f, id) => f.def.abilities.find((x) => x.id === id);
const usa = (f, id) => { f.energy = f.maxEnergy; f.cooldowns[id] = 0; f.useAbility(ab(f, id)); };
const buffs = (f) => f.buffs.map((b) => b.name || b.type);
export async function tudo({ arena = 'sertao_dia' } = {}) {
  const g = window.__game, R = {};
  await g.load(['clarissa', 'alexia', 'samantha', 'clarissa_calamidade', 'arthur'], arena);
  { // o soco na guarda aberta
    const [, a, b] = T.setup('clarissa', 'arthur', 1.6, arena);
    const hp = b.health; usa(a, 'piscadinha'); T.step(8);
    T.set(1, { physical: true }); T.step(3); T.set(1, {});
    const e = []; for (let i = 0; i < 14; i++) { T.step(3); e.push(a.state + '/' + b.state); }
    T.sec(1);
    R.piscadinha = { danoNoAlvo: Math.round(hp - b.health), danoNela: a.maxHealth - a.health, estados: [...new Set(e)].join(' ') };
  }
  { // sozinha e com a amiga em campo
    let [, a, b] = T.setup('clarissa', 'arthur', 2.2, arena);
    let hp = b.health; usa(a, 'emSincronia'); T.sec(1.4); const so = Math.round(hp - b.health);
    [, a, b] = T.setup('clarissa', 'arthur', 2.2, arena);
    usa(a, 'aparelhoChamada'); T.sec(0.7); a.setState('idle'); a.seq = null; b.pos.set(0, 0, 2.2); b.setState('idle'); hp = b.health;
    usa(a, 'emSincronia'); T.sec(1.4);
    R.emSincronia = { sozinha: so, comAmiga: Math.round(hp - b.health) };
    T.sec(3); R.amigaSaiu = Object.values(a.espias).every((x) => !x.rig.root.parent);
  }
  { // a escuta ouve o tiro dele; o curto
    const [, a, b] = T.setup('alexia', 'arthur', 4, arena);
    usa(a, 'grampo'); T.sec(0.9);
    const grampo = buffs(b).join(); a.energy = 40; a.cooldowns.plantaBaixa = 9;
    T.set(1, { ranged: true }); T.step(3); T.set(1, {}); T.sec(0.25);
    R.grampo = { alvo: grampo, sanidade: +(a.energy - 40).toFixed(1), recarga: +(9 - a.cooldowns.plantaBaixa).toFixed(2) };
    T.sec(1.2); b.setState('idle'); b.pos.set(a.pos.x, a.pos.y, a.pos.z + 2); a.setState('idle'); const hp = b.health; usa(a, 'choque'); T.sec(0.35);
    R.curto = { dano: Math.round(hp - b.health), alvo: buffs(b).join(), estado: b.state };
  }
  { // o golpe perto do holograma
    const [, a, b] = T.setup('alexia', 'arthur', 1.8, arena);
    usa(a, 'holograma'); T.sec(0.45); const hp = b.health;
    T.set(1, { physical: true }); T.step(3); T.set(1, {}); T.sec(0.4);
    R.holograma = { dano: Math.round(hp - b.health), estado: b.state };
  }
  { // golpe, tiro, habilidade
    const [, a, b] = T.setup('samantha', 'arthur', 1.4, arena);
    usa(a, 'oPlano'); T.sec(0.8); const passos = [buffs(a).join()];
    T.set(0, { physical: true }); T.step(3); T.set(0, {}); T.sec(0.7); passos.push(buffs(a).join());
    b.pos.set(a.pos.x, a.pos.y, a.pos.z + 3); T.set(0, { ranged: true }); T.step(3); T.set(0, {}); T.sec(1.1); passos.push(buffs(a).join());
    b.setState('idle'); b.pos.set(a.pos.x, a.pos.y, a.pos.z + 3); a.cooldowns.facaNoCabo = 0; a.energy = 60; const hp = b.health; a.useAbility(ab(a, 'facaNoCabo')); T.sec(0.7); passos.push(buffs(a).join() || 'fechou');
    R.plano = { passos, dano: Math.round(hp - b.health), sanidade: Math.round(a.energy) };
  }
  { // a faca crava e puxa
    const [, a, b] = T.setup('samantha', 'arthur', 7, arena);
    usa(a, 'facaNoCabo'); T.sec(0.7); const d0 = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z), hp = b.health, presa = !!a.facaPresa;
    a.useAbility(ab(a, 'facaNoCabo')); T.sec(0.45);
    R.faca = { presa, antes: +d0.toFixed(1), dano: Math.round(hp - b.health), perto: +Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z).toFixed(1), limpou: !a.facaPresa };
  }
  { // ferido na perna não corre; o casaco
    const [, a, b] = T.setup('clarissa_calamidade', 'arthur', 5, arena);
    usa(a, 'tiroPernas'); T.sec(0.9); b.setState('idle'); b.cooldowns.dash = 0; b.startDash('long'); R.perna = { alvo: buffs(b).join(), correu: b.state === 'dashing' };
    usa(a, 'casacoTristan'); T.sec(0.6); R.casaco = { eu: buffs(a).join(), golpes: a.armorHits };
  }
  return R;
}

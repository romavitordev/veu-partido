// O CRISTAL PRETO ENCOLHE A SANIDADE (dono, 2026-12-23: "a remoção da sanidade máxima tem que vir do cristal preto, e durar um
// certo tempo, a barra diminuiria seu tamanho total ao encostar nele, mas depois de um tempo volta ao normal"). Vale nas Minas
// (pve/minas.js) e na Caverna Central (pve/caverna.js). Encostar de novo só renova o tempo. PROPOSTA: os números.
import { tPhrase } from '../i18n/index.js';

export const SHRINK = { cut: 0.4, time: 25 }; // 40% da barra some por 25 s
const tb = (text) => tPhrase('sb3.', text);

// devolve true quando a barra encolheu agora (false: já estava encolhida)
export function shrinkSanity(p, { cut = SHRINK.cut, time = SHRINK.time } = {}) {
  if (!p || p.state === 'ko' || (p.def.passives || []).some((q) => q.type === 'noSanity')) return false;
  const S = p.sanCut;
  if (S) { S.buff.time = S.t = time; return false; }
  const base = p.maxEnergy;
  p.maxEnergy = base * (1 - cut);
  p.energy = Math.min(p.energy, p.maxEnergy);
  const buff = { type: 'sanCut', name: tb('SANIDADE ENCOLHIDA'), time, duration: time };
  p.addBuff(buff);
  p.sanCut = { base, t: time, buff };
  p.notify(tb('O CRISTAL PRETO ENCOLHEU A SUA SANIDADE'));
  return true;
}

// o relógio (e não o fim do buff: cair ou trocar de forma limpa os buffs)
export function tickSanity(p, dt) {
  const S = p.sanCut;
  if (!S) return;
  S.t -= dt;
  if (S.t > 0) return;
  p.maxEnergy = S.base;
  p.sanCut = null;
  p.notify(tb('A SANIDADE VOLTOU AO TAMANHO'));
}

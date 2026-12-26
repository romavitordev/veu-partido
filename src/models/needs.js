// OS MODELOS QUE UMA LUTA PODE USAR (2026-12-22): o jogo baixava os ~105 lutadores e os 15 cenários ao abrir (165 MB) e ficava
// com todos na memória — no celular era o que mais pesava. Agora cada luta pede só os dela, e esta lista sai da própria ficha:
// as formas (Dante → Olhos Abertos), as invocações com `model`, os aliados das cenas de especial. tests/modelos-da-luta.test.js
// confere que nenhum modelo citado no código de combate ficou de fora.
import { getForm } from '../characters/forms/index.js';
import { MODEL_IDS } from './index.js';

// invocações cujo modelo está escrito na habilidade (combat/abilities.js, npcs.js), pelo `type` dela
// e o especial `cuidadoBran`, em que o irmão entra na cena: pelo `type`, vale para o Fergus e para a skin dele
export const BY_TYPE = { summonMasks: ['seita'], summonDoppels: ['doppel'], summonMananciais: ['manancial'], cuidadoBran: ['bran'] };
// aliados que entram na cena do especial (combat/specials/propriosVigilia.js, florestaSpecials.js) e outros corpos do mesmo
// lutador (a forma infantil do Carente), por lutador
export const BY_CHAR = { aed: ['cathal', 'tadg'], miguel: ['mariana', 'kenan_jovem'], carente: ['carente_menino'], clarissa: ['alexia', 'samantha'], clarissa_calamidade: ['alexia', 'samantha'] };

export function modelsFor(defs) {
  const ids = new Set();
  const seen = new Set();
  const known = new Set(MODEL_IDS);
  const visit = (v, key) => {
    if (typeof v === 'string') {
      if (key === 'model' && known.has(v)) ids.add(v);
      if (key === 'type' && BY_TYPE[v]) BY_TYPE[v].forEach((m) => ids.add(m));
      if (key === 'brood') ids.add('interflorado');
      const form = getForm(v);
      if (form && key !== 'id') visit(form, 'form');
      return;
    }
    if (!v || typeof v !== 'object' || seen.has(v)) return;
    seen.add(v);
    if (key === 'brood') ids.add('interflorado');
    if (v.id && BY_CHAR[v.id]) BY_CHAR[v.id].forEach((m) => ids.add(m));
    if (Array.isArray(v)) v.forEach((x) => visit(x, key));
    else for (const [k, x] of Object.entries(v)) if (typeof x !== 'function') visit(x, k);
  };
  defs.filter(Boolean).forEach((d) => visit(d, 'def'));
  return [...ids];
}

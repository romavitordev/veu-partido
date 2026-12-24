// OS BÔNUS DA TENTATIVA: o que a vila deu em troca dos favores, num lugar só. O menu do Select mostra a lista (runMenu.js,
// aba TAREFAS) e o Dungeon aplica os pratos (dishMods, storyBuffs).
// dono, 2026-12-24: "Aba de tarefas deve ir para o menu do select … junto aos bonus das tasks" e "os bonus dos itens do
// taverneiro devem ser melhorados". Cada prato segue contra o seu perigo das Minas e agora vale também até o FIM DA FASE
// (Labirinto e Caverna), com um segundo efeito. PROPOSTA: os números.
import { tPhrase } from '../i18n/index.js';
import { TAVERNA_FOOD } from './vila.js';
import { FORJA } from './forja.js';
import { HORTA } from './hortas.js';

export const DISH = {
  butter: { speed: 1.08, dodge: 0.6, distance: 1.3, iframes: 1.25 },
  water: { regen: 1.3 },
  sandwich: { taken: 0.9 },
  soup: { killHeal: 0.015 },
};

// os pratos que valem: com a Jennifer morta a Taverna está de luto (D16)
export function dishSet(run) {
  return new Set(!run || run.santoBercoJenniferAlive === false ? [] : run.santoBercoFood || []);
}

// os pratos e a cesta da Fazendeira nos números de quem joga (Dungeon.modsFor, depois da build e da loja)
export function dishMods(m, run) {
  const F = dishSet(run);
  if (run?.santoBercoCesta) m.hpMult *= HORTA.life;
  if (F.has('butter')) { m.speedMult *= DISH.butter.speed; m.dodgeMult *= DISH.butter.dodge; }
  if (F.has('water')) m.regenMult *= DISH.water.regen;
  if (F.has('sandwich')) m.taken *= DISH.sandwich.taken;
  if (F.has('soup')) m.killHeal += DISH.soup.killHeal;
  return m;
}

// o que é estado no corpo: a esquiva mais longa da manteiga e as armas afiadas. Chamado a cada quadro: quem volta à vida
// ou retoma a fase recebe de novo
export function storyBuffs(players, run) {
  const butter = dishSet(run).has('butter');
  if (!butter && !run?.santoBercoForja) return;
  for (const p of players) {
    if (p.state === 'ko' || !p.findBuff) continue;
    if (butter && !p.findBuff('minasButter')) p.addBuff({ type: 'minasButter', name: tPhrase('minas.', 'MANTEIGA'), time: Infinity, duration: Infinity, dodge: { distanceMult: DISH.butter.distance, cooldownMult: 1, iframesMult: DISH.butter.iframes } });
    if (run.santoBercoForja && !p.findBuff('minasForja')) p.addBuff({ type: 'minasForja', name: tPhrase('sb3.', 'ARMAS AFIADAS'), time: Infinity, duration: Infinity, mult: FORJA.mult, affects: ['melee'] });
  }
}

// a lista para a tela: { id, icon, name, effect, from, state: 'on' | 'held' | 'used' | 'off' } em português (quem mostra traduz)
export function runBonuses(run) {
  if (!run) return [];
  const out = [];
  if (run.santoBercoForja) out.push({ id: 'forja', icon: '⚒', name: 'Armas afiadas', effect: '+10% DE DANO FÍSICO', from: 'O Ferreiro', state: 'on' });
  if (run.santoBercoCesta) out.push({ id: 'cesta', icon: '🧺', name: 'Cesta da fazenda', effect: '+10% DE VIDA ATÉ O FIM DA FASE', from: 'A Fazendeira', state: 'on' });
  if (run.santoBercoErvasDone) out.push({ id: 'cristal', icon: '◆', name: 'Cristal verde', effect: 'CURA 45% DA VIDA DE QUEM CAIR ABAIXO DE 30%, UMA VEZ, NAS MINAS', from: 'O Doutor', state: run.santoBercoCurativo ? 'held' : 'used' });
  const live = dishSet(run);
  for (const id of run.santoBercoFood || []) {
    const F = TAVERNA_FOOD[id];
    if (F) out.push({ id, icon: F.icon, name: F.name, effect: F.effect, from: 'O Taverneiro', state: live.has(id) ? 'on' : 'off' });
  }
  return out;
}

// que bônus saiu de cada tarefa (o selo ao lado da tarefa cumprida)
export const TASK_BONUS = { sb_vila_forja: 'forja', sb_vila_plantas: 'cesta', sb_vila_ervas: 'cristal', sb_vila_lenha: 'sandwich' };

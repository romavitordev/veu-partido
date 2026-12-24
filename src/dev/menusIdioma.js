// OS MENUS DO OUTRO LADO NOS IDIOMAS (dev): abre cada tela em pt-BR e em outro idioma e lista o que ficou igual (texto sem
// tradução) e o que vaza da caixa. No console: await (await import('/src/dev/menusIdioma.js')).menus('en')   (não grava)
import { setLanguage } from '../i18n/index.js';

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const g = () => window.__game;
if (!window.__noSave) { window.__noSave = true; Storage.prototype.setItem = ((f) => function (k, v) { if (/^(veu_|arena_|arena-)/.test(k)) return; return f.call(this, k, v); })(Storage.prototype.setItem); }

const S = () => g().screen;
const go = async (id) => { const O = S().options, i = O?.findIndex((o) => o.id === id); S().clicked = i >= 0 ? i : id; await pause(450); }; // cartões pelo índice, o resto pelo id
const press = async (sel, i = 0) => { S().el.querySelectorAll(sel)[i]?.click(); await pause(250); };
export const PATHS = {
  hub: async () => {},
  loja: async () => { await go('unlock'); },
  loja_direta: async () => { await go('unlock'); await press('[data-tab]', 1); },
  melhorias: async () => { await go('tree'); },
  descobertas: async () => { await go('found'); },
  conquistas: async () => { await go('ach'); },
  conquistas_2: async () => { await go('ach'); S().setTab(1); await pause(250); },
  dados: async () => { await go('ach'); S().setTab(S().tabs.length - 1); await pause(250); },
  quem_joga: async () => { await go('new'); },
  como_entra: async () => { await go('new'); await go('solo'); },
  fase: async () => { g().pveChar = 'arthur'; g().pveTeam = []; g().pveCoopPick = null; g().pve.toPhase(); await pause(250); },
  dificuldade: async () => { g().pveChar = 'arthur'; g().pveTeam = []; g().pve.toDifficulty('santo_berco'); await pause(250); },
};
export async function open(name, lang) {
  setLanguage(lang);
  g().pve.toHub();
  await pause(450);
  await PATHS[name]();
  return S();
}
function texts(el) {
  const out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const s = n.data.trim(); if (/[A-Za-zÀ-ú]{3}/.test(s)) out.push(s); }
  for (const e of el.querySelectorAll('[title],[aria-label],[placeholder]')) for (const a of ['title', 'aria-label', 'placeholder']) { const s = e.getAttribute(a); if (s && /[A-Za-zÀ-ú]{3}/.test(s)) out.push(s); }
  return out;
}
const over = (el) => [...el.querySelectorAll('*')].filter((e) => {
  const c = getComputedStyle(e);
  return e.clientWidth && e.childElementCount < 4 && e.textContent.trim() && c.display !== 'inline' && (e.scrollWidth > e.clientWidth + 2) && c.overflowX !== 'auto' && c.overflowX !== 'scroll';
}).map((e) => `${e.className || e.tagName}: ${e.textContent.trim().slice(0, 50)} (+${e.scrollWidth - e.clientWidth})`);

export async function menus(lang = 'en', names = Object.keys(PATHS)) {
  const out = {};
  for (const n of names) {
    const a = new Set(texts((await open(n, 'pt-BR')).el)), pt = over(S().el);
    const el = (await open(n, lang)).el;
    out[n] = { tela: g().state, iguais: [...new Set(texts(el))].filter((x) => a.has(x)), vaza: over(el).filter((x) => !pt.includes(x)).slice(0, 8) };
  }
  return out;
}

// NA PARTIDA (depois de abrir uma fase): o menu da tentativa (Select), as cartas do nível e as duas telas do fim
export async function match(lang = 'en') {
  const { PveRunMenu } = await import('../pve/runMenu.js');
  const m = g().match, out = {}, root = document.getElementById('screens') || document.body;
  const pair = async (name, make) => {
    setLanguage('pt-BR');
    const a = new Set(texts(await make()));
    setLanguage(lang);
    const el = await make();
    out[name] = { iguais: [...new Set(texts(el))].filter((x) => a.has(x)), vaza: over(el).slice(0, 8) };
  };
  let R = null;
  for (let t = 0; t < 4; t++) await pair(`tentativa_${t}`, async () => { R?.el.remove(); R = new PveRunMenu(root, { audio: g().audio || m.audio, dungeon: m, owner: 0 }); if (R.setTab) R.setTab(t); await pause(150); return R.el; });
  R.el.remove();
  const stats = { ...m.stats, time: 754, kills: 41, chests: 5, coins: 380, damage: 9120, level: 12, room: 3, rooms: 8 };
  for (const result of ['death', 'clear']) await pair(result, async () => { g().match = m; g().pve.data.attempt ||= m.run; m.onEnd({ result, stats: { ...stats } }); await pause(400); return S().el; });
  return out;
}

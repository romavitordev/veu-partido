// OS AVISOS DE DENTRO DAS FASES NOS IDIOMAS (dev): a CPU joga um trecho da fase em outro idioma e o script anota todo texto
// que ainda sai em português; `fit` põe cada aviso traduzido na tela e diz qual sai dela. Não grava o save.
//   const A = await import('/src/dev/avisosIdioma.js'); await A.play('tipora', 'en', 240); A.fit('de')
import { setLanguage, LOCALES, tHud } from '../i18n/index.js';
import { newAttempt } from '../pve/save.js';
import { CpuController } from '../ai/CpuController.js';

if (!window.__noSave) { window.__noSave = true; Storage.prototype.setItem = ((f) => function (k, v) { if (/^(veu_|arena_|arena-)/.test(k)) return; return f.call(this, k, v); })(Storage.prototype.setItem); }
const g = () => window.__game;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
// palavras que só o português tem (os nomes próprios ficam em português em todos os idiomas)
const PT = /[ãõ]|ção|ções|(^|[^\p{L}])(não|uma|você|os|das|dos|pela|pelo|onda|porta|baú|fase|nível|vida|abrir|aldeões|moedas|perto|chegue|segure|proteja|escolhe|confirma|também|que|em|sem|ele|ela|está|são)([^\p{L}]|$)/iu;
const NAMES = /IMAGINÁRIO|Santo Berço|Devoção/gi;

export function watch() {
  const seen = new Map();
  const note = (n) => {
    const s = (n.nodeType === 3 ? n.data : n.textContent || '').trim();
    if (s.length > 2 && s.length < 400 && !seen.has(s)) seen.set(s, (n.nodeType === 3 ? n.parentElement : n)?.className || '');
  };
  const leaf = (n) => { if (n.nodeType === 3) note(n); else if (n.nodeType === 1 && !/^(STYLE|SCRIPT)$/.test(n.tagName)) n.childNodes.forEach(leaf); };
  const ob = new MutationObserver((l) => l.forEach((m) => { if (m.type === 'characterData') note(m.target); else m.addedNodes.forEach(leaf); }));
  ob.observe(document.body, { subtree: true, childList: true, characterData: true });
  return { seen, stop: () => ob.disconnect() };
}

export async function start(dungeon, char = 'arthur', opts = {}) {
  const G = g();
  G.pve.data.attempt = newAttempt({ charId: char, team: [], difficulty: 'normal', dungeon, ...opts });
  G.pve.startDungeon();
  for (let w = 0; w < 400 && !(G.state === 'fight' && G.match?.isDungeon && G.match.player); w++) {
    if (G.state === 'loading' && G.screen?.go) { try { G.screen.go(); } catch { /* ainda carregando */ } }
    await pause(100);
  }
  return G.match;
}

export async function play(dungeon, lang = 'en', secs = 240, opts) {
  setLanguage(lang);
  const W = watch(), G = g(), m = await start(dungeon, opts?.char, opts);
  const slot = m.input.players[0];
  const t0 = performance.now();
  for (let t = 0; t < secs * 4 && G.match === m && performance.now() - t0 < 18000; t++) {
    if (!slot.cpu || slot.cpu.f !== m.player) { slot.cpu = new CpuController({ level: 'hard' }); slot.cpu.attach(m.player); }
    G.step(15);
    if (m.pveHud?.choice) m.pveHud.pick();
    m.bossIntro?.finish?.();
    if (m.dialogue) m.dialogue.close();
    if (m.player.health < m.player.maxHealth * 0.4) m.player.health = m.player.maxHealth;
    if (t % 16 === 0) for (const z of m.copias || []) if (z.alive && z.health > 2) z.health = 2; // anda depressa pelas ondas
    for (const k of m.pickups || []) if (k.alive && k.open && !k.opened && !k.manualLocked) { try { k.open(m.player); } catch { /* já aberto */ } }
    if (!m.transit && m.exits?.length && m.doors?.some((d) => d.exit && !d.locked)) { const e = m.exits.filter((x) => !x.padlock); if (e[0]) m.startTransit(e[0]); }
    if (t % 20 === 0) await pause(0);
  }
  slot.cpu = null;
  await pause(100);
  W.stop();
  const all = [...W.seen.entries()];
  return { fase: dungeon, sala: m.modId, onda: m.wave?.n ?? m.waveN, vistos: all.length, pt: all.filter(([s]) => PT.test(s.replace(NAMES, ''))).map(([s, c]) => `${s}   <${c}>`), amostra: all.map(([s]) => s).slice(0, 90) };
}

// cada aviso no lugar de um cartaz e de uma dica: o que sai da tela no idioma e não saía em pt-BR
export function fit(lang) {
  const m = g().match, out = [];
  const size = (text, l, how) => {
    setLanguage(l);
    const e = how(text);
    if (!e) return 0;
    e.style.animation = 'none'; // o cartaz curto nasce com zoom de 2,2×: medir parado
    const r = e.getBoundingClientRect();
    e.style.animation = '';
    return Math.max(-r.left, r.right - innerWidth, e.scrollWidth - e.clientWidth, r.bottom - innerHeight, -r.top);
  };
  const HOW = {
    cartaz: (s) => { m.hud.callout(s, '#fff'); return m.hud.callEl; },
    dica: (s) => { m.pveHud.hint(s); return m.pveHud.q('.pv-hint'); },
    objetivo: (s) => { m.pveHud.setObjective(s); return m.pveHud.q('.pv-obj'); },
  };
  for (const [k, v] of Object.entries(LOCALES['pt-BR'])) {
    if (!/^av\./.test(k) || v.includes('<b>')) continue;
    const s = v.replace(/\{\w+\}/g, '12');
    for (const [name, how] of Object.entries(HOW)) {
      if (name === 'cartaz' && v.length > 60) continue;
      const a = size(s, 'pt-BR', how), b = size(s, lang, how);
      if (b > 2 && b > a + 2) out.push(`${name} ${k} +${Math.round(b)}px: ${tHud(s)}`);
    }
  }
  return out;
}
export { setLanguage };

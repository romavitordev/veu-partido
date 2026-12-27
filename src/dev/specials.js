// CONFERE UM ESPECIAL (dev): roda o especial de cada lutador contra um alvo parado e devolve o dano, os erros e as
// fotos da cena. No console: const S = await import('/src/dev/specials.js'); await S.film('liz'); await S.audit(['liz'])
import { T } from './testkit.js';
import { transform } from '../combat/forms.js';
import { Assist } from '../combat/assists.js';
import { ROSTER } from '../characters/index.js';
import { guestsOfTeam } from '../config/teamLinks.js';
import { COMBAT } from '../config/combat.js';

// formas que só existem no meio da luta: começam no personagem de base e trocam antes do especial
const BASE = { cathal: 'aed', tadg: 'aed', carina_leone: 'carina', mia_outro_final: 'mia', jaser_desassombrado: 'jaser', thiago_luzidio: 'thiago', quibungo_kerberos: 'quibungo' };

const errors = [];
for (const k of ['error', 'warn']) {
  const orig = console[k];
  console[k] = (...a) => { errors.push(a.map((x) => (x && x.stack) || String(x)).join(' ').slice(0, 300)); orig.apply(console, a); };
}

function ready(id, foe, dist, arena) {
  const [m, a, b] = T.setup(BASE[id] || id, foe, dist, arena);
  if (BASE[id]) transform(a, id);
  a.energy = a.maxEnergy;
  a.cooldowns.special = 0;
  return [m, a, b];
}

// mode: 'hit' (parado), 'dodge' (o alvo esquiva o tempo todo), 'attack' (o alvo ataca na postura), 'block', 'interrupt'
export function run(id, { foe = 'arthur', dist = 3, mode = 'hit', arena, onFrame, sp } = {}) {
  errors.length = 0;
  const [m, a, b] = ready(id, foe, dist, arena);
  if (sp) a.def = { ...a.def, special: { ...a.def.special, ...sp } };
  const nodes = m.world.scene.children.length;
  const hp = b.health;
  const hpA = a.health;
  a.trySpecial();
  let frames = 0;
  let cine = 0;
  let maxDist = 0;
  const notes = new Set();
  while ((a.state === 'specialStart' || a.state === 'special') && frames < 900) {
    if (mode === 'dodge' && a.state === 'special' && !cine) { b.invuln = 0.2; b.lastEvadeAt = m.world.inputTime; }
    if (mode === 'attack' && a.state === 'special' && !cine && frames % 12 === 0) T.set(1, { physical: true }); else T.set(1, mode === 'block' ? { block: true } : {});
    if (mode === 'interrupt' && a.state === 'special' && cine === 0 && frames > 70) { a.cancelAction(); a.stun(0.5, 'stagger'); } // no jogo o cancelamento vem sempre com o atordoamento
    window.__game.step(1);
    frames++;
    if (m.world.cinematic) cine++;
    maxDist = Math.max(maxDist, a.pos.distanceTo(b.pos));
    if (onFrame) onFrame({ m, a, b, frames, cine });
  }
  T.set(1, {});
  const buffs = b.buffs.map((x) => x.name || x.type);
  T.sec(3);
  return { id, mode, dmg: Math.round(hp - b.health), self: Math.round(hpA - a.health), s: +(frames / 60).toFixed(2), cine: +(cine / 60).toFixed(2), end: a.state, foe: b.state, stuck: !!m.world.cinematic, leak: m.world.scene.children.length - nodes, y: +((b.rig.body?.position.y || 0).toFixed(2)), vis: a.visible, buffs, errors: [...new Set(errors)] };
}

export const audit = async (ids, modes = ['hit', 'dodge', 'attack', 'block'], o = {}) => {
  const out = [];
  for (const id of ids) for (const mode of modes) {
    try { out.push(run(id, { mode, ...o })); } catch (e) { out.push({ id, mode, crash: String(e.stack).slice(0, 400) }); }
    await new Promise((r) => setTimeout(r, 0));
  }
  return out;
};

// uma tira com `n` quadros da cena (do começo da cinemática ao fim), na câmera do jogo
export async function film(id, { n = 8, w = 260, h = 170, every = 0.42, ...o } = {}) {
  const shots = [];
  let next = 0;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  run(id, { ...o, onFrame({ m, cine }) {
    if (cine < next || shots.length >= n || !cine) return;
    next += every * 60;
    m.render();
    c.getContext('2d').drawImage(m.world.renderer.domElement, 0, 0, w, h);
    shots.push(c.toDataURL('image/jpeg', 0.85));
  } });
  return shots;
}

export async function sheet(ids, o = {}) {
  const box = document.getElementById('spx') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'spx' }));
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;overflow:auto;font:12px sans-serif;color:#fff';
  box.innerHTML = '';
  for (const id of ids) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:2px;margin-bottom:6px';
    row.innerHTML = `<div style="width:100%">${id}</div>`;
    for (const u of await film(id, o)) { const i = new Image(); i.src = u; row.appendChild(i); }
    box.appendChild(row);
    await new Promise((r) => setTimeout(r, 0));
  }
}

// ESPECIAL EM EQUIPE: team = [líder, assistência, assistência]. Antes: loadTeam(team) (baixa também os convidados do grupo)
export const loadTeam = (team, { foe = 'doutor', arena = 'sertao_dia' } = {}) => {
  const guests = guestsOfTeam(team.map((id) => ROSTER.find((c) => c.id === id)), ROSTER).map((d) => d.id);
  return window.__game.load([...new Set([...team, foe, ...guests])].filter((id) => ROSTER.some((c) => c.id === id)), arena);
};
// lado: 0 = a equipe é o jogador da esquerda, 1 = o da direita; onde: [x, z] de quem ataca
export function runTeam(team, { foe = 'doutor', arena = 'sertao_dia', dist = 3, lado = 0, onde = [0, 0], onFrame } = {}) {
  errors.length = 0;
  const m = lado ? window.__game.quick(foe, team[0], false, arena) : window.__game.quick(team[0], foe, false, arena);
  T.set(0); T.set(1);
  T.sec(3.1);
  const [a, b] = lado ? [m.fighters[1], m.fighters[0]] : m.fighters;
  a.assists = team.slice(1).map((id, slot) => new Assist(ROSTER.find((c) => c.id === id), a, m.world, slot));
  const chao = (x, z) => (m.world.arena.terrain ? m.world.arena.terrain.heightAt(x, z) : 0);
  a.pos.set(onde[0], chao(onde[0], onde[1]), onde[1]); b.pos.set(onde[0], chao(onde[0], onde[1] + dist), onde[1] + dist); a.yaw = 0; b.yaw = Math.PI;
  a.teamGauge = COMBAT.teamGauge.max;
  a.energy = a.maxEnergy;
  a.cooldowns.special = 0;
  const nodes = m.world.scene.children.length;
  const hp = b.health;
  a.tryTeamSpecial();
  let frames = 0, cine = 0;
  while (frames < 1500 && (frames < 30 || m.world.cinematic || !cine) && b.state !== 'ko') {
    window.__game.step(1);
    frames++;
    if (m.world.cinematic) cine++;
    if (onFrame) onFrame({ m, a, b, frames, cine });
  }
  T.sec(3);
  return { team: team.join('+'), dmg: Math.round(hp - b.health), cine: +(cine / 60).toFixed(2), end: a.state, foe: b.state, stuck: !!m.world.cinematic, extra: m.world.scene.children.length - nodes, y: +b.pos.y.toFixed(2), errors: [...new Set(errors)] };
}
// a tira de quadros do especial em equipe (de `from` segundos em diante)
export async function sheetTeam(team, { n = 24, w = 300, h = 190, every = 0.3, from = 0, ...o } = {}) {
  const box = document.getElementById('spx') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'spx' }));
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;overflow:auto;display:flex;flex-wrap:wrap;gap:2px;align-content:flex-start';
  box.innerHTML = '';
  let next = from * 60;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return runTeam(team, { ...o, onFrame({ m, cine }) {
    if (!cine || cine < next || box.children.length >= n) return;
    next += every * 60;
    m.render();
    c.getContext('2d').drawImage(m.world.renderer.domElement, 0, 0, w, h);
    const i = new Image(); i.src = c.toDataURL('image/jpeg', 0.85); box.appendChild(i);
  } });
}

// a folha acima numa imagem só, mandada para o receptor da porta 3098
export async function sendTeam(team, name, { n = 30, w = 320, h = 200, every = 0.33, cols = 5, load = true, ...o } = {}) {
  if (load) await loadTeam(team, o);
  const c = document.createElement('canvas');
  c.width = w * cols; c.height = h * Math.ceil(n / cols);
  const x = c.getContext('2d');
  let next = 0, i = 0;
  const out = runTeam(team, { ...o, onFrame({ m, cine }) {
    if (!cine || cine < next || i >= n) return;
    next += every * 60;
    m.render();
    x.drawImage(m.world.renderer.domElement, (i % cols) * w, Math.floor(i / cols) * h, w, h);
    i++;
  } });
  const b = await new Promise((q) => c.toBlob(q, 'image/jpeg', 0.86));
  await fetch(`http://127.0.0.1:3098/${name}`, { method: 'POST', body: await b.arrayBuffer() }).catch(() => {});
  return { ...out, errors: [...errors] };
}

// A LUTA DO KERBEROS (dev): abre o Sertão no Aniquilação já com ele nascendo da gosma, com o save travado, e mede a luta.
//   const K = await import('/src/dev/kerberos.js');
//   await K.medir({ quem: 'arthur', build: 'fraca' | 'semArvore' | 'cheia', jeito: 'comum' | 'bom' | 'parado', sec: 480 })
//   await K.abrir({ build: 'cheia' }) só deixa o jogador na frente dele (para jogar com a mão)
//   await K.fotos(porta) tira as fotos dos golpes da fúria, no aviso e no contato, e manda para o receptor da porta
// O robô joga pelos botões: chega perto, bate no combo, usa as habilidades e o especial, e sai dos golpes. `jeito`: em quanto tempo
// ele reage, quantos golpes ele lê e quanto tempo passa batendo.
import { newAttempt } from '../pve/save.js';
import { TREE } from '../pve/upgrades.js';
import { INFERNO } from '../pve/kerberosInferno.js';
import { lockSave } from './parteD.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const respira = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); // com a aba escondida, setTimeout só volta 1 vez por segundo
const rep = (id, n) => Array(n).fill(id);
const D2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// as cartas de quem chega na última onda do Aniquilação (as 10 ondas rendem de 11 a 14 níveis, mais os baús: umas 20 cartas)
export const BUILDS = {
  fraca: { arvore: 0, cartas: () => ['vigor', 'furia', 'calma', 'ima', 'sabedoria', 'mira', 'agilidade', 'lucidez', 'cacador', 'reflexos'] },
  semArvore: { arvore: 0, cartas: (q) => forte(q) },
  cheia: { arvore: 1, cartas: (q) => forte(q) },
};
const forte = (q) => [...rep(`kit:${q}:melee`, 5), ...rep('furia', 5), ...rep('vigor', 3), ...rep('couraca', 3), ...rep('sanguessuga', 2), ...rep('certeiro', 2), 'carnificina', 'muralhaViva'];
export const JEITOS = {
  parado: { reage: 9, le: 0, bate: 0 }, // só apanha
  comum: { reage: 0.3, le: 0.55, bate: 0.75 },
  bom: { reage: 0.2, le: 0.9, bate: 1 },
};

export async function abrir({ quem = 'arthur', build = 'cheia', coop = null } = {}) {
  lockSave();
  for (let i = 0; i < 300 && !window.__game?.isBooted?.(); i++) await wait(200);
  const g = window.__game, B = BUILDS[build];
  g.pve.data.tree = B.arvore ? Object.fromEntries(TREE.map((n) => [n.id, n.ranks])) : {};
  g.pve.data.attempt = newAttempt({ charId: quem, team: [], coop: coop ? { charId: coop, team: [] } : null, difficulty: 'annihilation', dungeon: 'sertao' });
  g.pve.data.attempt.picks = B.cartas(quem);
  const old = g.match;
  g.pve.startDungeon();
  for (let i = 0; i < 700 && !(g.state === 'fight' && g.match !== old && g.match?.waves); i++) { if (g.state === 'loading') g.screen?.go?.(); await wait(100); }
  const m = g.match, p = m.player;
  if (!m?.waves) throw new Error('a fase não abriu');
  for (let i = 0; i < 80 && m.phase === 'intro'; i++) g.step(5);
  // direto à última onda: o Quibungo sobe e a lua vira na hora
  m.waves.n = m.waves.total - 1;
  m.waves.wait = 0;
  for (let i = 0; i < 200 && !m.inferno; i++) g.step(1);
  const q = m.inferno.quib;
  for (let i = 0; i < 900 && !m.inferno.kerberos; i++) { if (q.state !== 'rise') m.inferno.t = INFERNO.trigger; p.health = p.maxHealth; if (m.pveHud?.choice) m.pveHud.pick(); g.step(1); if (i % 60 === 0) await respira(); }
  const kb = m.inferno.kerberos;
  if (!kb) throw new Error('o Kerberos não nasceu');
  for (let i = 0; i < 400 && kb.state === 'rise'; i++) { p.health = p.maxHealth; g.step(1); }
  p.health = p.maxHealth;
  p.energy = p.maxEnergy;
  return { g, m, p, kb };
}

// o que ameaça `p` neste quadro: { t: segundos até o contato, sai: para onde andar (x, z) ou null, id: o golpe }
function ameaca(kb, p) {
  const out = [];
  const a = kb.state === 'attack' ? kb.atk : null, d = D2(p.pos, kb.pos), st = kb.stateT;
  const longe = { x: p.pos.x - kb.pos.x, z: p.pos.z - kb.pos.z };
  if (a && a.run) { // a investida: sai da faixa pelo lado
    const s = Math.sin(kb.yaw), c = Math.cos(kb.yaw), f = longe.x * s + longe.z * c, l = longe.x * c - longe.z * s;
    if (f > -1 && Math.abs(l) < kb.radius + 1.2) out.push({ t: Math.max(0, a.windup - st) + Math.max(0, f - 2) / a.run, sai: { x: c * Math.sign(l || 1), z: -s * Math.sign(l || 1) }, id: a });
  } else if (a && a.range && !a.volley && !a.rain && !a.howl) {
    const hit = (a.hits || [a.windup]).find((h, i) => !a.done[i] && st < h + (a.hits ? 0.1 : a.active));
    if (hit !== undefined && d - 0.4 <= a.range + (a.dash ? a.dash * a.active : 0) + 0.4) out.push({ t: Math.max(0, hit - st) + (a.dash ? Math.max(0, d - a.range) / a.dash : 0), sai: longe, id: a, n: a.done.length });
  }
  for (const s of kb.spikes || []) {
    const c = p.chestPos(), v = c.clone().sub(s.mesh.position), t = v.dot(s.dir) / 26;
    if (!s.dead && t > 0 && t < 0.5 && v.addScaledVector(s.dir, -t * 26).length() < 1) out.push({ t, sai: { x: s.dir.z, z: -s.dir.x }, id: s });
  }
  for (const h of kb.falls || []) if (!h.hit && D2(p.pos, h) < h.r + 0.6) out.push({ t: h.time - h.t, sai: { x: p.pos.x - h.x || 0.1, z: p.pos.z - h.z }, id: h });
  return out.sort((x, y) => x.t - y.t);
}

// o robô: devolve o que a luta mediu
export async function medir({ quem = 'arthur', build = 'cheia', jeito = 'bom', sec = 480, semente = 1, imortal = false, coop = null } = {}) {
  const J = JEITOS[jeito], erros = [];
  const onErr = (e) => erros.push(e.message);
  addEventListener('error', onErr);
  const ce = console.error;
  console.error = (...a) => { if (erros.length < 6) erros.push(a.map((x) => String(x?.stack || x)).join(' ').slice(0, 300)); ce(...a); };
  const { g, m, p, kb } = await abrir({ quem, build, coop });
  const draw = g.renderer.render;
  g.renderer.render = () => {}; // sem desenhar: a luta inteira sai em segundos
  let sd = semente * 7919;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const inp = g.input.players[0], w = m.world, R = window.__kb = { quem, build, jeito, vida: p.maxHealth, vidaDele: kb.maxHp, marcos: {}, golpes: {}, fim: false };
  let dado = 0, cura = 0, tomou = 0, hp = kb.hp, t = 0, k = 0, fila = [], lido = new Map(), combo = 0, atk = null, livre = 0;
  const bate = kb.hitBy.bind(kb), sofre = p.takeDamage.bind(p), porGolpe = R.levou = {};
  kb.hitBy = (a, d, i) => { const h = kb.hp; bate(a, d, i); dado += h - kb.hp; hp = kb.hp; };
  p.takeDamage = (n, ...a) => { const q = sofre(n, ...a); tomou += n; const nome = kb.atk?.name || 'solto'; porGolpe[nome] = Math.round((porGolpe[nome] || 0) + n); return q; };
  const seg = [];
  for (; t < sec && kb.alive && kb.hp > 0 && m.phase !== 'dead' && !m.disposed; t += 1 / 60, k++) {
    if (m.pveHud?.choice) { m.pveHud.pick(); g.step(1); continue; }
    if (m.dialogue) { m.dialogue.close(); g.step(1); continue; }
    if (kb.hp > hp) cura += kb.hp - hp;
    hp = kb.hp;
    for (let x = 9; x >= 0; x--) if (kb.hp <= kb.maxHp * x / 10 && !R.marcos[x * 10]) R.marcos[x * 10] = +t.toFixed(1);
    if (kb.atk && kb.atk !== atk) { R.golpes[kb.atk.name] = (R.golpes[kb.atk.name] || 0) + 1; }
    atk = kb.atk;
    if (kb.state === 'chase') livre += 1 / 60;
    if (imortal && p.health < p.maxHealth * 0.4) p.health = p.maxHealth;
    const rig = m.views[0].rig, d = D2(p.pos, kb.pos), q = { moveX: 0, moveY: 0, held: {}, pressed: {} };
    rig.yaw = Math.atan2(kb.pos.x - p.pos.x, kb.pos.z - p.pos.z) + Math.PI;
    const vai = (x, z) => { const b = p.moveBasis(), l = Math.hypot(x, z) || 1; q.moveX = (x * b.right.x + z * b.right.z) / l; q.moveY = (x * b.forward.x + z * b.forward.z) / l; };
    // a ameaça mais próxima que ele LEU (cada golpe é lido, ou não, uma vez)
    let am = null;
    for (const x of ameaca(kb, p)) {
      if (!lido.has(x.id)) lido.set(x.id, { t, ok: rnd() < J.le });
      const L = lido.get(x.id);
      if (L.ok && t - L.t >= J.reage) { am = x; break; }
    }
    if (J.bate === 0) { /* parado */ } else if (am && am.t < 0.75 && !['hitstun', 'downed', 'stun', 'grabbed', 'launched'].includes(p.state)) {
      fila = [];
      vai(am.sai.x, am.sai.z);
      if (am.t < 0.13) {
        if (p.dodges > 0 && !(p.cooldowns.dodge > 0)) q.held.dodge = k % 2 === 0;
        else { q.held.block = true; q.moveX = q.moveY = 0; }
      }
    } else if (fila.length) { Object.assign(q.held, fila[0][1]); if (--fila[0][0] <= 0) fila.shift(); } else {
      const perto = d - kb.radius < 1.7;
      if (!perto) vai(kb.pos.x - p.pos.x, kb.pos.z - p.pos.z);
      if (p.canAct() && k % 20 === 0) {
        const a = (p.def.abilities || []).find((x) => x.input && !x.hidden && !(p.cooldowns[x.id] > 0) && p.energy >= (x.energyCost || 0) && (perto || (x.range || 0) > d) && rnd() < 0.5);
        if (a) { const [mod, btn] = a.input.split('+'); if (mod !== 'ranged') fila = [[3, { [mod]: true }], [4, { [mod]: true, [btn]: true }], [3, {}]]; }
        else if (p.specialAvailable() && d < 5) fila = [[4, { carga: true }], [3, {}], [4, { carga: true }], [3, {}], [4, { physical: true }], [3, {}]];
        else if (!perto && !(p.cooldowns.ranged > 0)) fila = [[6, { ranged: true }], [3, {}]];
      }
      if (perto && !fila.length) { if (k % 60 === 0) combo = rnd() < J.bate; if (combo) q.held.physical = k % 8 < 3; }
    }
    inp.setVirtual(q);
    g.step(1);
    if (k % 600 === 0) seg.push(`${t.toFixed(0)}s vida ${(p.health / p.maxHealth).toFixed(2)} ele ${(kb.hp / kb.maxHp).toFixed(3)} fúria ${(kb.rage || 1).toFixed(2)}`);
    if (k % 120 === 0) await respira();
  }
  inp.setVirtual({ moveX: 0, moveY: 0, held: {}, pressed: {} });
  g.renderer.render = draw;
  console.error = ce;
  removeEventListener('error', onErr);
  return Object.assign(R, {
    fim: true, tempo: +t.toFixed(1), venceu: kb.hp <= 0, caiu: m.phase === 'dead', reviveu: !!m.run.reviveUsed?.length,
    ele: +(kb.hp / kb.maxHp).toFixed(3), dps: Math.round(dado / t), curaPorSeg: Math.round(cura / t), levaPorSeg: Math.round(tomou / t), andando: +(livre / t).toFixed(2), conquista: g.pve.data.campaign.tasks?.sertao || [], linha: seg, erros,
  });
}

// uma foto por instante de cada golpe da fúria: [golpe, segundos dentro dele]
export async function fotos(porta = 3098, lista = [['trio', 0.42], ['trio', 1.0], ['charge', 0.9], ['charge', 1.35], ['rain', 1.45], ['rain', 1.8], ['howl', 0.8], ['howl', 2.12]]) {
  const { g, m, p, kb } = await abrir({ build: 'cheia' });
  for (const [nome, em] of lista) {
    for (let i = 0; i < 400 && (kb.falls.length || kb.spikes.length); i++) { kb.state = 'chase'; kb.stateT = 0; for (const k in kb.cds) kb.cds[k] = 9; p.health = p.maxHealth; g.step(1); }
    kb.pos.set(-4, 0, -3);
    p.pos.set(nome === 'trio' ? -1 : 3, 0, nome === 'trio' ? 0 : 4);
    p.health = p.maxHealth;
    if (['downed', 'launched', 'hitstun'].includes(p.state)) p.setState('idle');
    m.views[0].rig.yaw = Math.atan2(kb.pos.x - p.pos.x, kb.pos.z - p.pos.z) + Math.PI + 0.5;
    for (let i = 0; i < 40; i++) { kb.setState('chase'); for (const k in kb.cds) kb.cds[k] = 9; g.step(1); }
    kb.pos.set(-4, 0, -3);
    kb.atk = { name: nome, ...kb.cfg.attacks[nome], done: [], swung: [] };
    kb.setState('attack');
    for (let t = 0; t < em; t += 1 / 60) g.step(1);
    m.render();
    const src = g.renderer.domElement, c = document.createElement('canvas');
    c.width = 960; c.height = Math.round((960 * src.height) / src.width);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    const b = await new Promise((q) => c.toBlob(q, 'image/jpeg', 0.86));
    await fetch(`http://127.0.0.1:${porta}/kb_${nome}_${String(em).replace('.', '')}`, { method: 'POST', body: await b.arrayBuffer() }).catch(() => {});
  }
}

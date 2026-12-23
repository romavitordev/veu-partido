// MEDE os chefes da Caverna Central: a CPU Difícil bate no lugar do jogador; `react` = s até sair do aviso (null: não sai).
// const r = await (await import('/src/dev/cavernaBot.js')).bot('deus', { react: 0.45, difficulty: 'hard' })
import { CpuController } from '../ai/CpuController.js';
import { inShape } from '../pve/cavernaGolpes.js';
import * as Bt from './boot.js';

export async function bot(what = 'ferreiro', { react = 0.45, sec = 260, difficulty = 'normal', level = 1, charId, who } = {}) {
  const K = window.K = await Bt.boot(what, { difficulty, charId, who }), m = K.m, g = window.__game, A = m.caverna, P = m.player;
  for (let i = 1; i < level; i++) { m.openLevelUp(); if (m.pveHud.choice) m.pveHud.pick(); m.choosing = false; g.step(2); }
  P.health = P.maxHealth;
  const slot = m.input.players[0];
  slot.cpu = new CpuController({ level: 'hard' });
  slot.cpu.attach(P);
  const F0 = A.fight, r = { what, react, falls: 0, taken: 0, aged: 0, grabs: 0, free: 0, moves: {}, level };
  const hurt = P.takeDamage.bind(P);
  r.by = {};
  P.takeDamage = (n, ...a) => { r.taken += n / P.maxHealth; const w = (new Error().stack.match(/at (\S+) \(/g) || []).slice(1, 6).map((x) => x.slice(3, -2)).join('<'); r.by[w] = +((r.by[w] || 0) + n / P.maxHealth).toFixed(2); return hurt(n, ...a); };
  let wasAged = false, E0 = null, last = null, f = 0;
  const seen = new Map();
  for (; f < sec * 60 && A.fight === F0 && !(F0.phase && F0.phase !== 'luta') && !m.disposed; f++) {
    if (m.dialogue) { Bt.hush(); continue; }
    if (P.health < P.maxHealth * 0.2) { r.falls++; P.health = P.maxHealth; }
    const E = F0.escape;
    if (E && E !== E0) { E0 = E; r.grabs++; E.p = { input: { pressed: {} } }; }
    if (E) E.p.input.pressed = react !== null && E.R.limit - E.R.left > react && Math.random() < 0.5 ? { [Math.random() < 0.9 ? E.R.want : 'jump']: true } : {};
    if (E0 && !F0.escape) { if (!P.findBuff('aged')) r.free++; E0 = null; }
    const old = !!P.findBuff('aged');
    if (old && !wasAged) r.aged++;
    wasAged = old;
    const B = F0.boss;
    if (B && F0.move && F0.move !== last) { last = F0.move; const k = F0.last || F0.n; r.moves[k] = (r.moves[k] || 0) + 1; }
    if (react !== null && P.state !== 'grabbed' && P.state !== 'stun' && F0.golpes) for (const o of F0.golpes.list) {
      if (o.color === 0x3aff9a) continue;
      if (!seen.has(o)) seen.set(o, f);
      if (f - seen.get(o) < react * 60 || !inShape(o, P.pos, 0.4)) continue;
      const a = o.shape === 'circle' ? Math.atan2(P.pos.x - o.x || 0.1, P.pos.z - o.z) : o.yaw + Math.PI / 2;
      P.pos.x += Math.sin(a) * 5.5 / 60; P.pos.z += Math.cos(a) * 5.5 / 60;
    }
    if (react !== null && F0.golpes && P.state !== 'grabbed') {
      const safe = F0.golpes.list.filter((o) => o.color === 0x3aff9a).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0];
      if (safe && safe.t > react) { const dx = safe.x - P.pos.x, dz = safe.z - P.pos.z, dd = Math.hypot(dx, dz); if (dd > 0.5) { P.pos.x += (dx / dd) * 0.1; P.pos.z += (dz / dd) * 0.1; } }
      const rings = [...F0.golpes.rings, ...(A.pulseRing ? [{ x: A.O?.x ?? 640, z: -750, r: A.pulseRing.r }] : [])];
      if (rings.some((R) => Math.abs(Math.hypot(P.pos.x - R.x, P.pos.z - R.z) - R.r) < 0.8) && f % 10 < 8) P.pos.y = Math.max(P.pos.y, 0.6); // o pulo (erra uns 20%)
    }
    g.step(1);
    if (f % 600 === 0) await new Promise((q) => setTimeout(q, 0));
  }
  slot.cpu = null;
  r.ajuda = { bombas: A.kenan?.bombs || 0, frascos: { ...m.run.allyFlasks } };
  return { ...r, s: Math.round(f / 60), taken: +r.taken.toFixed(2), end: F0.phase || (F0.boss ? 'de pé' : 'caiu'), hp: F0.boss ? +(F0.boss.hp / F0.max).toFixed(2) : 0, armor: Math.round(F0.boss?.armor || 0), dif: m.run.difficulty, form: F0.form };
}

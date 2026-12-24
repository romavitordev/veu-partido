// A FLORESTA DAS ARANHAS em desenvolvimento (dev): abre a fase escondida, com o save travado.
//   jogar: http://localhost:3041/?fase=floresta  (opções: &quem=dante &dif=hard &coop=arthur)
//   testar: const F = await import('/src/dev/floresta.js'); await F.testar('calma' | 'pressa' | 'agarrar')
import { newAttempt } from '../pve/save.js';
import { lockSave, shot } from './parteD.js';
import { FLO, TOTAL, noCaminho, ponto, vao } from '../pve/florestaMapa.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export { shot };

export async function abrir({ quem = 'arthur', dif = 'normal', coop = null } = {}) {
  lockSave();
  for (let i = 0; i < 200 && !window.__game?.isBooted?.(); i++) await wait(200);
  const g = window.__game;
  g.pve.data.attempt = newAttempt({ charId: quem, team: [], coop: coop ? { charId: coop, team: [] } : null, difficulty: dif, dungeon: 'floresta_aranhas' });
  g.pve.startDungeon();
  // a tela VS espera um botão: aperta por quem testa
  for (let i = 0; i < 700 && !g.match?.floresta; i++) { if (i % 5 === 0) { dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter' })); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter', key: 'Enter' })), 60); } await wait(100); }
  if (!g.match?.floresta) throw new Error('a fase não abriu');
  return { g, m: g.match, A: g.match.floresta };
}
export function jogar() { const q = new URLSearchParams(location.search); return abrir({ quem: q.get('quem') || 'arthur', dif: q.get('dif') || 'normal', coop: q.get('coop') }); }

// um robô atravessa o trecho: 'calma' (anda, desvia das teias, vira a lanterna para quem chega), 'pressa' (corre reto e não olha),
// 'agarrar' (fica parado e não arranca). `arranca`: aperta a esquiva 5 vezes por segundo
export async function testar(modo = 'calma', { sec = 240, dif = 'normal', arranca = modo !== 'agarrar', luta = true, coop = null, fotos = null } = {}) {
  const erros = [];
  addEventListener('error', (e) => erros.push(e.message));
  const { g, m, A } = await abrir({ dif, coop });
  const p = m.player, inp = g.input.players[0], log = [];
  const R = window.__res = { modo, log, erros, S: A.stats, fim: false };
  for (let i = 0; i < 80 && m.phase === 'intro'; i++) g.step(5);
  let vida = p.health, dano = 0, preso = 0, kmax = 0, k = 0;
  const T = [];
  for (let t = 0; t < sec && !A.done && m.phase !== 'dead'; t += 0.1, k++) {
    if (m.pveHud?.choice) { m.pveHud.pick(); g.step(6); continue; }
    if (m.dialogue) m.dialogue.close();
    const n = noCaminho(p.pos.x, p.pos.z), s = Math.min(TOTAL - 1, n.s + 2.2);
    const alvo = modo === 'calma' && s > FLO.teial[0] - 3 && s < FLO.teial[1] + 3 ? vao(s) : ponto(s);
    const cam = m.views[0].rig, on = A.presas(p).length;
    const z = A.vivas().filter((q) => q.state !== 'cling').sort((a, b) => Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) - Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z))[0];
    const zd = z ? Math.hypot(z.pos.x - p.pos.x, z.pos.z - p.pos.z) : 99;
    const olha = modo === 'calma' && zd < 8 ? z.pos : alvo;
    cam.yaw = Math.atan2(olha.x - p.pos.x, olha.z - p.pos.z) + Math.PI;
    const ax = alvo.x - p.pos.x, az = alvo.z - p.pos.z, l = Math.hypot(ax, az) || 1, y = cam.yaw + Math.PI;
    const fx = Math.sin(y), fz = Math.cos(y), go = modo !== 'agarrar' || n.s < FLO.first + 1;
    const q = { moveX: 0, moveY: 0, held: {}, pressed: {} };
    if (go && !(modo === 'calma' && luta && zd < 2.6)) { q.moveY = (ax * fx + az * fz) / l; q.moveX = (-ax * fz + az * fx) / l; }
    if (modo === 'pressa') q.held.dodge = true;
    if (on && arranca && k % 2 === 0) q.pressed.dodge = true;
    else if (luta && modo === 'calma' && zd < 2.2 && k % 4 === 0) q.pressed.physical = true;
    inp.setVirtual(q);
    g.step(1); inp.setVirtual({ ...q, pressed: {} }); g.step(5);
    if (p.health < vida) dano += vida - p.health;
    vida = p.health;
    if (on) preso += 0.1;
    kmax = Math.max(kmax, A.tensao.k);
    if (k % 50 === 0) T.push(`${t.toFixed(0)}s s${n.s.toFixed(0)} t${A.tensao.k.toFixed(2)} b${A.noise.toFixed(2)} v${A.vivas().length}`);
    if (fotos && fotos[0] <= n.s) { fotos.shift(); await shot(`floresta_${modo}_${n.s.toFixed(0)}`); }
    if (k % 12 === 0) await wait(2);
  }
  inp.setVirtual({ moveX: 0, moveY: 0, held: {}, pressed: {} });
  Object.assign(R, { fim: true, chegou: A.done, morto: m.phase === 'dead', S: { ...A.stats }, dano: +(dano / p.maxHealth).toFixed(2), preso: +preso.toFixed(1), kmax: +kmax.toFixed(2), linha: T });
  return R;
}

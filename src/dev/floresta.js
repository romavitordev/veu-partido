// A FLORESTA DAS ARANHAS em desenvolvimento (dev): abre a fase escondida, com o save travado.
//   jogar: http://localhost:3041/?fase=floresta  (opções: &quem=dante &dif=hard &coop=arthur)
//   a fase inteira: const F = await import('/src/dev/floresta.js'); F.tudo({ dif: 'normal', de: 'patio' }) e olhar window.__tudo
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
  for (let i = 0; i < 700 && !g.match?.floresta; i++) { g.screen?.go?.(); if (i % 5 === 0) { dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter' })); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter', key: 'Enter' })), 60); } await wait(100); }
  if (!g.match?.floresta) throw new Error('a fase não abriu');
  return { g, m: g.match, A: g.match.floresta };
}
export function jogar() { const q = new URLSearchParams(location.search); return abrir({ quem: q.get('quem') || 'arthur', dif: q.get('dif') || 'normal', coop: q.get('coop') }); }

// um robô atravessa o trecho: 'calma' (anda, desvia das teias, vira a lanterna para quem chega), 'pressa' (corre reto e não olha),
// 'agarrar' (fica parado e não arranca). `arranca`: aperta o golpe físico (B) 5 vezes por segundo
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
    if (on && arranca && k % 2 === 0) q.pressed.physical = true;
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

// O ROBÔ DA FASE INTEIRA: anda pela trilha, luta com a CPU Difícil, pula os troncos, procura, arranca patas, rasga a bolsa e atira.
// de: 'trilha' | 'clareira' | 'brilho' | 'patio' | 'manha' (pula para lá). react: s até sair de um aviso no chão. imortal: conta as quedas
export async function tudo({ dif = 'normal', quem = 'arthur', de = 'trilha', react = 0.45, sec = 1100, bolsa = true, fotos = false, coop = null, ate = null } = {}) {
  const [{ CpuController }, { inShape }, { TRECHOS, QUEDAS }] = await Promise.all([import('../ai/CpuController.js'), import('../pve/cavernaGolpes.js'), import('../pve/florestaMapa.js')]);
  const erros = [], r = window.__tudo = { erros, marcos: [], falas: [], quedas: 0, levou: {}, fim: false };
  addEventListener('error', (e) => erros.push(e.message));
  addEventListener('unhandledrejection', (e) => erros.push(String(e.reason?.stack || e.reason).slice(0, 300)));
  const { g, m, A } = await abrir({ dif, quem, coop });
  const p = m.player, inp = g.input.players[0], cpu = new CpuController({ level: 'hard' });
  cpu.attach(p);
  for (let i = 0; i < 80 && m.phase === 'intro'; i++) g.step(5);
  if (de !== 'trilha') {
    A.comecou = true; A.first = true;
    const s = { clareira: TRECHOS.clareira[0], brilho: TRECHOS.brilho[0] - 6, patio: TRECHOS.patio[0] + 5, manha: TRECHOS.patio[1] - 3 }[de];
    if (de !== 'clareira') A.limpa = true;
    const q = ponto(s);
    p.pos.set(q.x, 0, q.z);
    if (de === 'patio' || de === 'manha') { const { Fera } = await import('../pve/florestaChefe.js'); A.fera ||= new Fera(A); A.entraPatio(); }
    if (de === 'manha') { A.achou = true; for (const z of A.vivas()) z.kill(); A.resgata({ x: q.x + 2, z: q.z }, 1); A.manha(true); }
  }
  let f = 0, dt = 0, st = '', seg = 0, foto = 0;
  const seen = new Map(), hurt = p.takeDamage.bind(p);
  p.takeDamage = (n, ...a) => { r.levou[A.stage] = +((r.levou[A.stage] || 0) + n / p.maxHealth).toFixed(3); return hurt(n, ...a); };
  const sec0 = () => (f / 60).toFixed(0);
  const snap = async (n) => { if (fotos) await shot(`flo_${n}`); };
  for (; f < sec * 60 && !m.disposed && m.phase !== 'bossDown'; f++) {
    if (A.stage !== st) { st = A.stage; r.marcos.push(`${sec0()}s ${st} vida ${(p.health / p.maxHealth).toFixed(2)}`); foto = f + 90; if (ate === st) break; }
    if (f === foto) await snap(st);
    if (m.pveHud?.choice) { m.pveHud.pick(); g.step(6); f += 6; continue; }
    if (m.dialogue) {
      const D = m.dialogue; if (D !== dt) { dt = D; seg = 0; }
      if (++seg % 150 === 60 && fotos) await snap(`${st}_cena${D.i ?? ''}`);
      inp.setVirtual({ moveX: 0, moveY: 0, held: seg % 150 === 149 ? { jump: true } : {} });
      const l = D.box?.lines?.[D.box.i]; if (l && r.falas[r.falas.length - 1] !== l.text) r.falas.push(l.text);
      g.step(1); continue;
    }
    if (p.state === 'ko' || p.health < p.maxHealth * 0.15) { r.quedas++; p.health = p.maxHealth; if (p.state === 'ko') p.setState('idle'); }
    const q = { moveX: 0, moveY: 0, held: {}, pressed: {} }, n = noCaminho(p.pos.x, p.pos.z), on = A.presas(p).length, E = A.fuga?.E || A.fight?.E;
    const vai = (x, z) => { const cam = m.views[0].rig, l = Math.hypot(x - p.pos.x, z - p.pos.z); cam.yaw = Math.atan2(x - p.pos.x, z - p.pos.z) + Math.PI; if (l > 0.4) q.moveY = 1; return l; };
    let luta = false;
    const T = A.talkers(p).sort((a, b) => Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) - Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z));
    if (E) q.pressed = E.R.limit - E.R.left > react && f % 2 ? { [E.R.want]: true } : {};
    else if (on) { if (f % 12 === 0) q.pressed.physical = true; } else if (['trilha', 'manha', 'fuga'].includes(A.stage)) {
      const z = A.vivas().filter((o) => o.state !== 'cling').map((o) => [Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z), o]).sort((a, b) => a[0] - b[0])[0];
      if (z && z[0] < 3 && A.stage === 'trilha') luta = true;
      else { const s = Math.min(TOTAL - 0.5, n.s + 2.2), a = s > FLO.teial[0] - 3 && s < FLO.teial[1] + 3 ? vao(s) : ponto(s); vai(a.x, a.z); if (A.stage === 'fuga') { q.held.dodge = true; if (QUEDAS.some((k) => k - n.s > 0 && k - n.s < 2.4) && f % 8 === 0) q.pressed.jump = true; } }
    } else if (A.fight?.passo === 'fim') { const a = bolsa && !A.fight.rasgada ? T.find((o) => /rasgar/.test(o.verb)) : T.find((o) => /atirar/.test(o.verb)); if (a && vai(a.pos.x, a.pos.z) < a.reach - 0.5) { q.moveY = 0; q.held.interact = true; } } else if (T[0] && (A.stage === 'patio' ? !A.vivas().some((o) => o.state !== 'daze' && Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < 1.8) : A.fight?.presa)) { if (vai(T[0].pos.x, T[0].pos.z) < T[0].reach - 0.4) { q.moveY = 0; q.held.interact = true; } } else luta = true;
    inp.cpu = luta ? cpu : null;
    Object.assign(q.held, q.pressed); // o aperto é a borda do `held` (InputManager)
    if (!luta) inp.setVirtual(q);
    if (react !== null && !['grabbed', 'stun', 'ko'].includes(p.state) && !q.held.interact) {
      for (const o of A.golpes.list) {
        if (!seen.has(o)) seen.set(o, f);
        if (f - seen.get(o) < react * 60 || !inShape(o, p.pos, 0.4)) continue;
        const a = o.shape === 'circle' ? Math.atan2(p.pos.x - o.x || 0.1, p.pos.z - o.z) : o.yaw + Math.PI / 2;
        p.pos.x += Math.sin(a) * 5.5 / 60; p.pos.z += Math.cos(a) * 5.5 / 60;
      }
      if (A.golpes.rings.some((R) => Math.abs(Math.hypot(p.pos.x - R.x, p.pos.z - R.z) - R.r) < 0.9) && f % 10 < 8) p.pos.y = Math.max(p.pos.y, 0.6);
    }
    g.step(1);
    if (fotos && A.fight?.move && f % 260 === 0) await snap(`luta_${A.fight.ultimo}`);
    if (f % 240 === 0) { r.agora = `${sec0()}s ${A.stage} s${n.s.toFixed(0)} vida ${(p.health / p.maxHealth).toFixed(2)} chefe ${A.fight?.boss ? (A.fight.boss.hp / A.fight.max).toFixed(2) : '-'} ${A.fight?.passo || ''}`; await wait(0); }
  }
  inp.cpu = null; inp.setVirtual({ moveX: 0, moveY: 0, held: {}, pressed: {} });
  await snap('fim');
  return Object.assign(r, { fim: true, fase: m.phase, S: { ...A.stats }, arrancadas: A.fight?.arrancadas, salvou: A.salvou, pegos: A.fuga?.pegos });
}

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
export async function tudo({ dif = 'normal', quem = 'arthur', de = 'trilha', react = 0.45, sec = 1100, bolsa = true, fotos = false, coop = null, ate = null, erra = false } = {}) {
  const [{ CpuController }, { inShape }, { TRECHOS, TORAS, CORTINA }] = await Promise.all([import('../ai/CpuController.js'), import('../pve/cavernaGolpes.js'), import('../pve/florestaMapa.js')]);
  const erros = [], r = window.__tudo = { erros, marcos: [], falas: [], quedas: 0, levou: {}, fim: false };
  addEventListener('error', (e) => erros.push(e.message));
  addEventListener('unhandledrejection', (e) => erros.push(String(e.reason?.stack || e.reason).slice(0, 300)));
  const ce = console.error; // o jogo isola os erros de uma peça e segue: aqui eles contam (foi assim que a aranha adulta sumiu sem ninguém ver)
  console.error = (...a) => { const t = a.map((x) => String(x?.stack || x)).join(' ').slice(0, 420); if (erros.length < 12 && !erros.includes(t)) erros.push(t); ce(...a); };
  const { g, m, A } = await abrir({ dif, quem, coop });
  const p = m.player, inp = g.input.players[0], cpu = new CpuController({ level: 'hard' });
  cpu.attach(p);
  for (let i = 0; i < 80 && m.phase === 'intro'; i++) g.step(5);
  if (de !== 'trilha') {
    A.comecou = true; A.first = true;
    const s = { clareira: TRECHOS.clareira[0], brilho: TRECHOS.brilho[0] - 6, patio: TRECHOS.patio[0] + 5, manha: TRECHOS.patio[1] - 3 }[de];
    if (de !== 'clareira') { A.limpa = true; A.achados.achou = true; A.achados.cargas = 3; CORTINA.off = true; A.mata.cortina.visible = false; A.moradoras.length = 0; }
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
    if (st === 'fuga' && A.fuga && f % 60 === 0) (r.gap ||= []).push(+(A.sDe(p) - A.fuga.s).toFixed(1));
    if (fotos && st === 'fuga') { const o = (A.golpes.list || []).find((q) => q.seda && q.t / q.wind > 0.28 && !q.vista); if (o) { o.vista = true; await snap(`teia${r.teias = (r.teias || 0) + 1}`); } }
    if (m.pveHud?.choice) { m.pveHud.pick(); g.step(6); f += 6; continue; }
    if (m.dialogue) {
      const D = m.dialogue; if (D !== dt) { dt = D; seg = 0; }
      if (++seg % 150 === 60 && fotos) await snap(`${st}_cena${D.i ?? ''}`);
      inp.setVirtual({ moveX: 0, moveY: 0, held: seg % 150 === 149 ? { jump: true } : {} });
      const l = D.box?.lines?.[D.box.i]; if (l && r.falas[r.falas.length - 1] !== l.text) r.falas.push(l.text);
      g.step(1); continue;
    }
    if (p.state === 'ko' || p.health < p.maxHealth * 0.15) { r.quedas++; p.health = p.maxHealth; if (p.state === 'ko') p.setState('idle'); }
    const q = { moveX: 0, moveY: 0, held: {}, pressed: {} }, n = noCaminho(p.pos.x, p.pos.z), on = A.presas(p).length, E = A.st(p).casulo?.E || A.fuga?.E || A.fight?.E;
    const vai = (x, z) => { const cam = m.views[0].rig, l = Math.hypot(x - p.pos.x, z - p.pos.z); cam.yaw = Math.atan2(x - p.pos.x, z - p.pos.z) + Math.PI; if (l > 0.4) q.moveY = 1; return l; };
    const segura = (o, folga = 0.4) => { if (vai(o.pos.x, o.pos.z) < o.reach - folga) { q.moveY = 0; q.held.interact = true; } };
    const F0 = A.fight, anel = (F0?.montado?.R || F0?.M?.R)?.R; // o golpe no tempo certo
    let luta = false;
    const T = A.talkers(p).sort((a, b) => Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) - Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z)), acha = (re) => T.find((o) => re.test(o.verb));
    const z0 = A.vivas().filter((o) => o.state !== 'cling' && o.state !== 'daze').map((o) => [Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z), o]).sort((a, b) => a[0] - b[0])[0];
    if (anel) { if (anel.t >= anel.time - 0.05 + (erra ? 0.4 : 0)) q.pressed.physical = true; } else if (E) q.pressed = E.R.limit - E.R.left > react && f % 2 ? { [E.R.want]: true } : {};
    else if (on) { if (f % 12 === 0) q.pressed.physical = true; } else if (['trilha', 'manha', 'fuga'].includes(A.stage)) {
      const sinal = A.stage === 'trilha' && A.limpa && !A.achados.achou ? acha(/pisca/) || { pos: { ...A.achados.sinal(), y: 0 }, reach: 0.5 } : null, tiro = acha(/queimar|disparar|atirar para/);
      if (z0 && z0[0] < 3 && A.stage === 'trilha') luta = true;
      else if (sinal) segura(sinal);
      else if (tiro && (A.stage === 'fuga' || A.achados.cortinaPerto(p, 4.6))) { segura(tiro, 0.1); if (A.stage === 'fuga') q.moveY = 1; } else {
        const s = Math.min(TOTAL - 0.5, n.s + 2.2), a = s > FLO.teial[0] - 3 && s < FLO.teial[1] + 3 ? vao(s) : ponto(s);
        vai(a.x, a.z);
        if (A.stage === 'fuga') q.held.dodge = true;
        if (TORAS.some((k) => k.s - n.s > 0 && k.s - n.s < (A.stage === 'fuga' ? 2.4 : 1.3)) && f % 8 === 0) q.pressed.jump = true;
      }
    } else if (A.stage === 'patio') {
      const P = A.patio, alvo = !P ? null : P.aberta ? acha(/cartuchos/) : P.chave ? acha(/destrancar/) : T.find((o) => /procurar/.test(o.verb));
      if (z0 && z0[0] < 1.9 && !(P?.aberta)) luta = true;
      else if (P?.pegou) vai(p.pos.z < -405.5 ? -1.2 : -1.2, -403);
      else if (P?.aberta && p.pos.z > -404.4 && Math.abs(p.pos.x + 1.2) > 0.3) vai(-1.2, -404.2);
      else if (alvo) segura(alvo);
    } else if (F0?.passo === 'fim') { const a = bolsa && !F0.rasgada ? acha(/rasgar/) : acha(/mirar|atirar/); if (a) segura(a, 0.5); } else if (F0?.presa || F0?.open > 0.8) { const a = acha(/arrancar|subir/); if (a) segura(a); else luta = true; } else luta = true;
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
    if (f % 240 === 0) { if (A.stage === 'patio' && A.patio) r.patio = { t: Math.round(A.patio.t), chave: A.patio.chave, aberta: A.patio.aberta, pegou: A.patio.pegou, n: A.patio.n, vivos: A.vivos().length, pos: [p.pos.x.toFixed(1), p.pos.z.toFixed(1)], estado: p.state, luta, pertos: T.map((o) => o.verb), z0: z0 && +z0[0].toFixed(1), z0e: z0 && z0[1]?.state }; r.agora = `${sec0()}s ${A.stage} s${n.s.toFixed(0)} vida ${(p.health / p.maxHealth).toFixed(2)} chefe ${A.fight?.boss ? (A.fight.boss.hp / A.fight.max).toFixed(2) : '-'} ${A.fight?.passo || ''}`; await wait(0); }
  }
  inp.cpu = null; inp.setVirtual({ moveX: 0, moveY: 0, held: {}, pressed: {} });
  await snap('fim');
  return Object.assign(r, { fim: true, fase: m.phase, S: { ...A.stats }, arrancadas: A.fight?.arrancadas, salvou: A.salvou, pegos: A.fuga?.pegos });
}

// FOTOS paradas de pontos da mata, sem gatilhos: passeio([['nome', s, lado, graus em volta do caminho], …])
export async function passeio(lista, o = {}) {
  const { g, m, A } = window.__game?.match?.floresta ? { g: window.__game, m: window.__game.match, A: window.__game.match.floresta } : await abrir(o);
  for (let i = 0; i < 80 && m.phase === 'intro'; i++) g.step(5);
  A.clareira = A.brilho = A.entraPatio = A.povoa = A.chama = A.segura = () => {};
  A.comecou = true;
  const p = m.player;
  for (const [nome, s, lado = 0, giro = 0, x = null, z = null] of lista) {
    const q = x === null ? ponto(s, lado) : { x, z, yaw: ponto(s).yaw };
    p.pos.set(q.x, 0, q.z); p.health = p.maxHealth;
    const yaw = q.yaw + (giro * Math.PI) / 180;
    for (let i = 0; i < 14; i++) { if (m.dialogue) m.dialogue.close(); p.yaw = yaw; m.views[0].rig.yaw = yaw + Math.PI; g.input.players[0].setVirtual({ moveX: 0, moveY: 0, held: {}, pressed: {} }); g.step(5); }
    await shot(`flo_${nome}`, 1100);
  }
  return { cam: m.world.camera.position.toArray().map((v) => +v.toFixed(1)), calls: g.renderer.info.render.calls };
}

// A ARACNASITA de perto: fera([['nome', dist, alt, graus, { P da pose }], …], { s, lado, anda }) põe ela no caminho e fotografa em volta
export async function fera(lista, o = {}) {
  const { g, m, A } = window.__game?.match?.floresta ? { g: window.__game, m: window.__game.match, A: window.__game.match.floresta } : await abrir(o);
  for (let i = 0; i < 80 && m.phase === 'intro'; i++) g.step(5);
  A.clareira = A.brilho = A.entraPatio = A.povoa = A.chama = A.segura = () => {};
  A.comecou = true;
  const { Fera } = await import('../pve/florestaChefe.js');
  A.fera ||= new Fera(A);
  const F = A.fera, p = m.player, q = o.x !== undefined ? { x: o.x, z: o.z, yaw: o.yaw || 0 } : ponto(o.s ?? 225, o.lado ?? 0), cam = m.world.camera;
  p.pos.set(q.x + Math.sin(q.yaw) * 9, 0, q.z + Math.cos(q.yaw) * 9); p.health = p.maxHealth;
  F.mostra(q.x, q.z, q.yaw);
  const quadros = (n) => { for (let i = 0; i < n; i++) { if (m.dialogue) m.dialogue.close(); g.input.players[0].setVirtual({ moveX: 0, moveY: 0, held: {}, pressed: {} }); if (o.anda) { F.pos.x += Math.sin(F.yaw) * o.anda / 60; F.pos.z += Math.cos(F.yaw) * o.anda / 60; } g.step(1); F.update(1 / 60); } };
  quadros(50);
  for (const [nome, dist, alt, graus = 0, P = {}, olha = 1.9] of lista) {
    F.P = P; quadros(o.anda ? 9 : 40);
    const a = F.yaw + (graus * Math.PI) / 180;
    cam.position.set(F.pos.x + Math.sin(a) * dist, alt, F.pos.z + Math.cos(a) * dist); cam.lookAt(F.pos.x, olha, F.pos.z); cam.updateMatrixWorld();
    await shot(`flo_${nome}`, 1100);
  }
  return { pos: F.pos.toArray(), pes: F.R.J.legs.map((l) => +(l.foot?.getWorldPosition(F.pos.clone()).y || 0).toFixed(2)) };
}

// quem fotografa espera por este texto na página (em vez de um tempo fixo)
export async function pronto(f) { document.getElementById('fotoPronta')?.remove(); let r; try { r = await f(); } catch (e) { r = String(e.stack).slice(0, 900); } window.__p = r; const d = document.createElement('i'); d.id = 'fotoPronta'; d.textContent = 'FOTO_PRONTA'; document.body.append(d); }

// AS ARANHAS em fila, paradas e com luz de estúdio, para comparar: fila([['aranha_adulta', 1], …], 'nome')
export async function fila(lista, nome, { graus = [25, 150], dist = 5.2, alt = 1.9 } = {}) {
  const { g, m, A } = window.__game?.match?.floresta ? { g: window.__game, m: window.__game.match, A: window.__game.match.floresta } : await abrir();
  for (let i = 0; i < 80 && m.phase === 'intro'; i++) g.step(5);
  A.clareira = A.brilho = A.entraPatio = A.povoa = A.chama = A.segura = () => {}; A.comecou = true;
  const [{ aranhaRig, posar }, THREE] = await Promise.all([import('../models/aranhaRig.js'), import('three')]), q = ponto(225), cam = m.world.camera, sc = m.world.scene;
  const luz = new THREE.PointLight(0xfff0dc, 60, 30, 1.4); sc.add(luz); m.player.pos.set(q.x, 0, q.z + 30); for (let i = 0; i < 20; i++) g.step(1);
  for (const [id, k] of lista) {
    const R = aranhaRig(id, k, 0.008); if (!R) continue;
    R.root.position.set(q.x, 0, q.z); sc.add(R.root); posar(R, { t: 1, jaw: 0.35 });
    for (const [n, a] of graus.entries()) { const r = (a * Math.PI) / 180, D = dist * k; cam.position.set(q.x + Math.sin(r) * D, alt * k, q.z + Math.cos(r) * D); cam.lookAt(q.x, 0.85 * k, q.z - 0.25 * k); cam.updateMatrixWorld(); luz.position.copy(cam.position).add(new THREE.Vector3(1, 1.6, 0)); await shot(`${nome}_${id}_${n}`, 900); }
    sc.remove(R.root);
  }
  sc.remove(luz);
}

// A PATA NA PORTA e a LANTERNA: abre o bar, pega a munição e fotografa a perna entrando, presa no chão e indo embora
export async function pata({ bate = false, ...o } = {}) {
  const { g, m, A } = await abrir(o), p = m.player, inp = g.input.players[0], r = { fotos: [], vida: [], luz: [] };
  const { PORTA, SALA, BAR, TRECHOS: T } = await import('../pve/florestaMapa.js');
  for (let i = 0; i < 80 && m.phase === 'intro'; i++) g.step(5);
  A.comecou = true; A.first = true; A.limpa = true; A.achados.achou = true; A.achados.cargas = 3; A.moradoras.length = 0; A.povoa = () => {};
  const q = ponto(T.patio[0] + 5); p.pos.set(q.x, 0, q.z);
  const { Fera } = await import('../pve/florestaChefe.js'); A.fera ||= new Fera(A); A.entraPatio();
  const anda = (n, held = {}, pressed = {}) => { for (let i = 0; i < n; i++) { m.dialogue?.close?.(); inp.setVirtual({ moveX: 0, moveY: 0, held, pressed: i ? {} : pressed }); g.step(1); } };
  for (let i = 0; i < 200 && !A.patio; i++) anda(6);
  if (!A.patio) throw new Error(`o pátio não abriu: ${A.stage}, ${m.phase}`);
  const P = A.patio; P.chave = true; P.solta = () => {}; P.destranca();
  p.pos.set((SALA.minX + SALA.maxX) / 2, 0, BAR.z - 2.4); p.yaw = Math.PI; anda(50);
  P.municao();
  const ve = m.views[0].rig, foto = async (n) => { await shot(`pata_${n}`, 1000); r.fotos.push(`${n}:${P.pata?.passo ?? 'fim'} ${P.pata?.n ?? ''}`); r.vida.push(+(p.health / p.maxHealth).toFixed(2)); r.eco = m.world.audio.acoustics?.wet; };
  let n = 0;
  for (let f = 0; f < 760 && A.patio && A.stage === 'patio'; f += 6) {
    const L = P.pata; if (!L) break;
    // quem joga bem: sai do círculo enquanto ela mira e bate quando ela fica presa
    if (bate && L.passo === 'mira') { p.pos.x += (L.alvo.x > (SALA.minX + SALA.maxX) / 2 ? -1 : 1) * 0.16; p.yaw = Math.atan2(L.alvo.x - p.pos.x, L.alvo.z - p.pos.z); }
    anda(6, {}, bate && L.passo === 'presa' ? { physical: true } : {});
    const marca = `${L.passo}${L.n}`;
    if (L.passo !== 'espera' && r.ult !== marca && (L.passo !== 'mira' || L.t > 0.6)) { r.ult = marca; await foto(n++); }
  }
  r.fim = A.stage; r.pata = !!P.pata; r.ferida = P.pata?.ferida; r.x = [PORTA.x, ve.yaw];
  return r;
}

// AS MORADORAS onde elas ficam no jogo, vistas por quem chega de lanterna: moradoras([['cega', 6], ['cuspideira', 5]])
export async function moradoras(lista, o = {}) {
  const { g, m, A } = window.__game?.match?.floresta ? { g: window.__game, m: window.__game.match, A: window.__game.match.floresta } : await abrir(o), r = [], p = m.player;
  for (let i = 0; i < 80 && m.phase === 'intro'; i++) g.step(5);
  A.comecou = true; A.clareira = A.brilho = A.entraPatio = A.chama = A.segura = () => {};
  const anda = (n) => { for (let i = 0; i < n; i++) { m.dialogue?.close?.(); p.health = p.maxHealth; g.input.players[0].setVirtual({ moveX: 0, moveY: 0, held: {}, pressed: {} }); g.step(1); } };
  for (const [tipo, dist, s] of lista) {
    p.pos.set(ponto(s - 18).x, 0, ponto(s - 18).z); anda(10);
    p.pos.set(ponto(s - dist).x, 0, ponto(s - dist).z); anda(6);
    const b = m.copias.filter((q) => q.foe === tipo && !q.dead).sort((q, k) => q.pos.distanceTo(p.pos) - k.pos.distanceTo(p.pos))[0];
    if (b && o.perto) { const c = ponto(s), d = Math.hypot(c.x - b.pos.x, c.z - b.pos.z) || 1, k = d > 1 ? Math.min(o.perto, d) / d : 0, e = ponto(s - o.perto); p.pos.set(k ? b.pos.x + (c.x - b.pos.x) * k : e.x, 0, k ? b.pos.z + (c.z - b.pos.z) * k : e.z); }
    if (b) { const a = Math.atan2(b.pos.x - p.pos.x, b.pos.z - p.pos.z); p.yaw = a; m.views[0].rig.yaw = a + Math.PI; }
    anda(o.quadros ?? 16); await shot(`mor_${tipo}`, 1200); r.push([tipo, !!b, b && +Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z).toFixed(1)]);
  }
  return r;
}

// O AR DO SUCC e a PAREDE DA REPULSÃO, na clareira: só o que se vê e quem acerta (a luta de cada um está em pve/minasFights.js e bossRules.js)
export async function corpos() {
  const { g, m, A } = await abrir({ coop: 'liz_iniciacao' }), r = {}, p = m.player, b = m.players[1];
  for (let i = 0; i < 80 && m.phase === 'intro'; i++) g.step(5);
  A.comecou = true; A.clareira = A.brilho = A.entraPatio = A.povoa = A.chama = A.segura = () => {};
  const { BossPressure, BOSS_RULES } = await import('../pve/bossRules.js'), { vestir } = await import('../pve/golpesVisiveis.js'), q = ponto(208);
  const anda = (n) => { for (let i = 0; i < n; i++) { m.dialogue?.close?.(); for (const k of [0, 1]) g.input.players[k]?.setVirtual({ moveX: 0, moveY: 0, held: {}, pressed: {} }); g.step(1); } };
  p.pos.set(q.x, 0, q.z); b.pos.set(q.x, 0, q.z - 3.2); p.yaw = Math.PI; m.views[0].rig.yaw = 0; anda(40);
  const d = Object.create(m, { players: { value: [p] } }), R = new BossPressure(d, b, 7);
  R.startWarn(); r.antes = p.health;
  for (let i = 0; i < 90 && !R.wave; i++) { R.updateWarn(1 / 60); g.step(1); }
  R.updateWave(0.05); await shot('rep_0', 1000); R.updateWave(0.05); anda(1); await shot('rep_1', 1000);
  for (let i = 0; i < 40 && R.wave; i++) { R.updateWave(1 / 60); g.step(1); }
  r.levou = +(r.antes - p.health).toFixed(1); r.raio = BOSS_RULES.radius; r.sobrou = !!R.wave;
  p.health = p.maxHealth; p.setState('idle'); p.pos.set(q.x, 0, q.z + 2);
  const o = { ver: 'redemoinho', vento: true, x: b.pos.x, z: b.pos.z, r: 3.4, wind: 3 }, c = vestir(o, A.group);
  for (const n of [40, 50]) { for (let i = 0; i < n; i++) { c.passo(1 / 60); g.step(1); } await shot(`ar_${n}`, 1000); }
  c.tira();
  return r;
}

// VÁRIAS TENTATIVAS seguidas, cada uma numa página nova: ?serie=easy:brilho,hard:trilha,normal:brilho:liz_iniciacao (dificuldade:de:coop:até).
// O resultado de cada uma fica na aba (sessionStorage.serie) até a lista acabar
export async function serie(lista) {
  const S = sessionStorage, fila = lista ? lista.split(',') : JSON.parse(S.serieFila || '[]');
  if (lista) S.serie = '[]';
  if (!fila.length) return 'fim';
  const [dif, de, coop, ate] = fila[0].split(':');
  let r; try { r = await tudo({ dif, de, coop: coop || null, sec: ate ? 200 : 900, ate: ate || null }); } catch (e) { r = { erros: [String(e.stack).slice(0, 400)], marcos: [] }; }
  S.serie = JSON.stringify([...JSON.parse(S.serie || '[]'), { q: fila[0], m: r.marcos, e: r.erros, l: r.levou, k: r.quedas, p: r.patio }]);
  S.serieFila = JSON.stringify(fila.slice(1));
  if (fila.length > 1) location.href = `/?serie=1&n=${Date.now()}`;
  return 'fim';
}

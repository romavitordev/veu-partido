// O COOP ONLINE DE VERDADE NUMA PÁGINA SÓ (dev): dois jogos inteiros em iframes, ligados pela NetSession real (lockstep,
// quadros, conferência), sem servidor nem segunda aba. Um roteiro roda igual nos dois lados a cada quadro e aperta os botões
// de cada jogador; a cada quadro o estado dos dois é comparado, e a primeira diferença para o teste.
// Numa página leve (npcs.html): const C = await (await import('/src/dev/coop.js')).open({ langs: ['pt-BR', 'en'] })
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const n2 = (v) => (Number.isFinite(v) ? v.toFixed(3) : String(v));
const IDLE = () => ({ mx: 0, my: 0, held: {}, look: null, source: 'keyboard' });

// tudo que os dois computadores têm de ter igual (nada de câmera desenhada, texto ou som)
export function stateOf(g) {
  const m = g.match, o = { tela: g.state };
  if (!m?.isDungeon) return o;
  o.fase = `${m.phase} troca ${!!m.partSwap} fim ${m.ended || ''} t ${n2(m.world?.time)}`;
  (m.players || []).forEach((p, i) => { o[`p${i + 1}`] = [p.state, n2(p.pos.x), n2(p.pos.y), n2(p.pos.z), n2(p.yaw), n2(p.health), n2(p.energy), !!p.coffin].join(' '); });
  o.mobs = (m.copias || []).map((z) => [z.foe, z.state, n2(z.pos.x), n2(z.pos.z), n2(z.hp)].join(' ')).join(' | ');
  o.itens = (m.pickups || []).map((k) => [k.kind || k.constructor.name, k.alive ?? '', n2(k.pos?.x), n2(k.pos?.z), n2(k.t || 0)].join(' ')).join(' | ');
  o.moedas = m.stats?.coins;
  o.nivel = `${m.run?.level} ${n2(m.run?.xp || 0)} ${(m.run?.picks || []).length} ${m.pendingUps || 0}`;
  const D = m.dialogue, B = D?.box || D;
  o.fala = D ? `${B.i ?? '-'} ${D.constructor.name} ${n2(D.mute || 0)}` : 'livre';
  o.escolha = !!m.pveHud?.choice;
  o.tarefas = (m.tasks?.tasks || []).map((q) => `${q.id}:${q.done ? 1 : 0}`).join(' ');
  o.cam = (m.views || []).map((V) => n2(V.rig?.yaw)).join(' ');
  const C = m.farm?.chase;
  if (C) o.fuga = [C.state, C.leg, n2(C.guide.pos.x), n2(C.guide.pos.z), C.sprung.size, C.back].join(' ');
  if (m.farm?.cow) o.vaca = n2(m.farm.cow.hp);
  if (m.vila) o.vila = [m.views.map((V) => `${!!V.busy} ${!!V.passing}`).join(), [...m.vila.hortas.got].join(), m.vila.forja, m.pveHud.side ? `${m.pveHud.side.rules.want} ${n2(m.pveHud.side.count)}` : '', m.players.map((p) => p.maxHealth).join()].join(' | ');
  // os invocados de cada um (clones, zumbis, a prateleira do Samuel…): quem são, onde estão e quanto têm de vida
  o.invocados = (m.world?.npcs || []).map((z) => [z.foe || '', z.state || '', n2(z.pos?.x), n2(z.pos?.z), n2(z.hp)].join(' ')).join(' | ');
  if (m.inferno) { const B = m.inferno.kerberos || m.inferno.quib; o.chefe = [m.inferno.kerberos ? 'kerberos' : 'quibungo', B?.state, n2(B?.hp), n2(B?.pos.x), n2(B?.pos.z), n2(B?.rage || 0), n2(B?.power || 0), B?.atk?.id || '', (B?.spikes || []).length].join(' '); }
  const T = m.floresta;
  if (T) {
    const F = T.fight, P = T.patio;
    o.floresta = [T.stage, n2(T.far), T.serie || 0, (T.bolas || []).map((b) => `${n2(b.p.x)} ${n2(b.p.z)}`).join(','), T.golpes.list.map((q) => `${q.shape} ${n2(q.x)} ${n2(q.z)} ${n2(q.t)}`).join(','), T.golpes.rings.length].join(' ; ');
    if (T.fuga) o.fuga = [n2(T.fuga.s), n2(T.fuga.t || 0), !!T.fuga.E].join(' ');
    if (F) o.chefe = [F.passo || '', n2(F.boss?.hp), n2(F.boss?.pos.x), n2(F.boss?.pos.z), n2(F.open || 0), F.ultimo || '', !!F.move, !!F.presa].join(' ');
    if (P) o.patio = [n2(P.t), P.n, P.chave, P.aberta, P.pegou, P.tabuas, P.gasolina, n2(P.luz), n2(P.fogo), P.pata ? `${P.pata.passo} ${n2(P.pata.t)}` : ''].join(' ');
  }
  const A = m.caverna;
  if (A) {
    o.caverna = [A.stage, A.opened.size, A.charges.size, !!A.kenan, A.hug ? `${A.hug.n} ${n2(A.hug.t)}` : '', A.fuse ? n2(A.fuse.t) : '', A.pulseRing ? n2(A.pulseRing.r) : '', A.ended].join(' ');
    o.presos = A.folk.map((P) => (P ? `${n2(P.pos.x)} ${n2(P.pos.z)} ${P.moving} ${!!P.gone}` : '-')).join(' | ');
    if (A.kenan) o.kenan = `${n2(A.kenan.pos.x)} ${n2(A.kenan.pos.z)}`;
    const F = A.fight;
    if (F) o.chefe = [F.constructor.name, F.phase, n2(F.boss?.hp), n2(F.boss?.pos.x), n2(F.boss?.pos.z), F.grab ? `${n2(F.grab.t)} ${F.grab.held}` : '', n2(F.skipT || 0), n2(F.stunT || 0), !!F.move, F.form || '', n2(F.open), n2(F.moveT), n2(F.boss?.armor || 0), F.golpes?.list.length, F.golpes?.rings.length, F.escape ? `${F.escape.R.want} ${F.escape.R.hits} ${F.escape.R.misses} ${n2(F.escape.R.left)}` : ''].join(' ');
    o.lodo = A.mud.map((M) => `${n2(M.x)} ${n2(M.z)}`).join(' | ');
  }
  return o;
}

async function frame(lang, i) {
  const f = document.createElement('iframe');
  f.style.cssText = `position:fixed;top:0;left:${i * 50}%;width:50%;height:100%;border:0;z-index:9999`;
  localStorage.setItem('arena-paranormal:lang', lang); // lido uma vez, ao abrir (o open() devolve o de antes)
  document.body.appendChild(f);
  f.src = '/index.html';
  for (let k = 0; k < 600 && !(f.contentWindow.__game?.isBooted?.()); k++) {
    const P = f.contentWindow.Storage?.prototype;
    if (P && !P.travado && f.contentWindow.location.pathname !== 'blank') { P.travado = true; const o = P.setItem; P.setItem = function (k2, v) { if (!/^(veu_|arena_|arena-)/.test(k2)) o.call(this, k2, v); }; }
    await pause(100);
  }
  const w = f.contentWindow;
  w.requestAnimationFrame = () => 0; // só anda quando o teste manda
  return w;
}

export async function open({ langs = ['pt-BR', 'pt-BR'], picks = ['arthur', 'dante'], phase = 'santo_berco', seed = 4242, difficulty = 'normal', outro = { graphics: 'low', blood: false, reduceFx: true, fightLines: false, mudo: true } } = {}) {
  document.body.innerHTML = '';
  const before = localStorage.getItem('arena-paranormal:lang');
  const W = [];
  try { for (let i = 0; i < 2; i++) W.push(await frame(langs[i], i)); } finally { if (before === null) localStorage.removeItem('arena-paranormal:lang'); else localStorage.setItem('arena-paranormal:lang', before); }
  const C = { W, G: W.map((w) => w.__game), log: [], errors: [], frames: [new Map(), new Map()], bad: null, bot: null, last: -1, mem: [{}, {}] };
  W.forEach((w, i) => { w.addEventListener('error', (e) => C.errors.push(`P${i + 1} ${e.message}`)); w.addEventListener('unhandledrejection', (e) => C.errors.push(`P${i + 1} ${e.reason?.stack || e.reason}`)); });
  // o 2º computador é DIFERENTE do 1º de propósito: gráficos leves, sem sangue, sem som (o que muda de um jogador para o outro)
  Object.assign((await W[1].eval("import('/src/config/settings.js')")).SETTINGS, outro);
  for (let i = 0; i < 2; i++) { // o idioma de cada um (o de SETTINGS vence o do localStorage)
    (await W[i].eval("import('/src/config/settings.js')")).SETTINGS.language = langs[i];
    await (await W[i].eval("import('/src/i18n/index.js')")).setLanguage(langs[i]);
    W[i].document.getElementById('bootscreen')?.remove();
  }
  const S = [];
  for (let i = 0; i < 2; i++) {
    const { NetSession } = await W[i].eval("import('/src/net/NetSession.js')");
    const s = new NetSession(i ? 'guest' : 'host');
    s.seed = seed; s.settings = { mode: 'pve' }; s.names = ['UM', 'DOIS'];
    s.myData = { unlocked: [], profiles: {}, coins: 0 }; s.peerData = { unlocked: [], profiles: {}, coins: 0 };
    s.pace = () => 1;
    S.push(s);
  }
  S.forEach((s, i) => {
    s.link = { send: (m) => S[1 - i].onMessage(JSON.parse(JSON.stringify(m))), close() {} };
    C.G[i].devNet(s, { pve: true });
    const g = C.G[i], sim = g.simRandom;
    s.draws = 0;
    const seen = new Map(); // quem sorteou neste quadro (para achar o sorteio a mais)
    const ErrorW = W[i].Error;
    ErrorW.stackTraceLimit = 7;
    g.simRandom = () => { s.draws++; if (++s.n < 400) { const at = new ErrorW().stack.split('\n').slice(2, 6).map((l) => l.replace(/^.*?at /, '').replace(/https?:\/\/[^/]+\/src\//, '').replace(/\?t=\d+/, '')).join(' < '); seen.set(at, (seen.get(at) || 0) + 1); } return sim(); };
    C.keys = [IDLE(), IDLE()];
    g.input.readLocal = () => ({ ...IDLE(), ...C.keys[i], held: { ...C.keys[i].held } });
    const take = s.take.bind(s), after = s.afterTick.bind(s);
    s.take = () => { seen.clear(); s.n = 0; const f = s.frame, r = take(); if (C.bot && g.match?.isDungeon) { const M = W[i].Math, nat = M.random; M.random = g.simRandom; try { const k = C.bot(g, g.match, C.mem[i], f, i); if (k) C.keys[i] = k[i] || IDLE(); } finally { M.random = nat; } } return r; }; // (o roteiro também usa o sorteio da partida)
    s.afterTick = (h, sn) => { after(h, sn); C.frames[i].set(s.frame - 1, { ...stateOf(g), sorteios: s.draws }); s.seen = s.seen || new Map(); s.seen.set(s.frame - 1, [...seen]); s.seen.delete(s.frame - 12); };
  });
  C.S = S;
  const who = (f) => { const [a, b] = S.map((s) => new Map(s.seen?.get(f) || [])); return [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k)).map((k) => `${a.get(k) || 0} x ${b.get(k) || 0} · ${k}`).slice(0, 8); };
  // um quadro nos dois; compara os quadros que os dois já simularam
  C.tick = () => {
    for (let i = 0; i < 2; i++) { S[i].acc = 1e-6; try { C.G[i].netPumpOnce(); } catch (e) { S[i].afterTick(() => 0, () => null); if (C.errors.length < 12) C.errors.push(`P${i + 1} quadro ${S[i].frame} ${e.stack.split('\n').slice(0, 5).join(' < ')}`); } }
    for (const [f, a] of C.frames[0]) {
      const b = C.frames[1].get(f);
      if (!b) continue;
      C.frames[0].delete(f); C.frames[1].delete(f);
      C.last = f; C.now = a;
      const diff = Object.keys({ ...a, ...b }).filter((k) => String(a[k]) !== String(b[k]));
      if (diff.length && !C.bad) C.bad = { quadro: f, antes: C.prev, difs: Object.fromEntries(diff.map((k) => [k, [a[k], b[k]]])), quem: who(f), golpes: S.map((s) => s.seen2) };
      C.prev = a;
    }
  };
  // anda até `ok(jogo do anfitrião)`, no máximo `sec` segundos de jogo
  C.until = async (ok, sec = 30, name = '') => {
    const m = () => C.G[0].match;
    let k = 0, t0 = performance.now();
    for (; k < sec * 60 && !C.bad; k++) {
      if (ok(m())) break;
      C.tick();
      if (performance.now() - t0 > 60) { await pause(0); t0 = performance.now(); }
    }
    const done = !C.bad && !!ok(m());
    if (name) C.log.push(`${done ? 'ok ' : 'FALHOU'} ${name} · ${(k / 60).toFixed(1)} s · quadro ${C.last}${C.bad ? ` · FORA DE SINCRONIA ${JSON.stringify(C.bad.difs).slice(0, 500)} ${JSON.stringify(C.bad.quem)} ` : ''}`);
    return done;
  };
  // desenha as duas telas (o laço do jogo está parado, então quem tira o fundo do menu é o teste)
  C.draw = () => C.G.forEach((g, i) => { W[i].document.body.classList.remove('static-bg'); g.match.render(); });
  // a fase começa no mesmo quadro nos dois
  C.G.forEach((g) => { g.pveChar = picks[0]; g.pveTeam = []; g.pveCoopPick = { charId: picks[1], team: [] }; g.pveDiff = difficulty; g.simRandom && g.pve.beginPhase(phase); });
  for (let k = 0; k < 900 && !C.G.every((g) => g.netLoaded); k++) await pause(100);
  C.log.push(C.G.every((g) => g.netLoaded) ? 'ok  os dois carregaram' : 'FALHOU carregar');
  await C.until((m) => m?.isDungeon && C.G[0].state === 'fight', 10, 'começou');
  return C;
}

// ------------------------------------------------------------------ OS ROTEIROS (geradores: um passo por quadro, iguais nos dois lados)
const K = (o = {}) => ({ ...IDLE(), ...o });
const btn = (f, every, name, off = 0) => ((f + off) % every < 3 ? { [name]: true } : {});
// roda um roteiro; ele devolve as teclas [P1, P2] de cada quadro. `log(nome)` anota no lado do anfitrião
export async function play(C, script, sec = 600, opts = {}) {
  const its = [null, null];
  let over = false;
  C.bot = (g, m, mem, f, i) => {
    if (i && opts.mudo !== false && !m.audio.mudo) { m.audio.mudo = true; m.audio.play = () => {}; m.audio.voice = () => {}; }
    const X = { g, m, f, opts, note: (s) => { if (!i) C.log.push(`${s} · quadro ${f}`); } };
    if (!its[i]) { mem.X = X; its[i] = script(mem.X); }
    Object.assign(mem.X, X);
    // quem tirou vida de quem (para achar o golpe que só um dos lados levou)
    m.players.forEach((p, n) => {
      if (p.visto) return;
      p.visto = true;
      const hurt = p.takeDamage;
      p.takeDamage = function (...a) { C.S[i].seen2 = C.S[i].seen2 || []; C.S[i].seen2.push(`q${C.S[i].frame - 1} p${n + 1} ${a[0]} ${new Error().stack.split('\n').slice(2, 8).map((l) => l.replace(/^.*?at /, '').replace(/https?:\/\/[^/]+\/src\//, '')).join(' < ')}`); if (C.S[i].seen2.length > 6) C.S[i].seen2.shift(); return hurt.apply(this, a); };
    });
    // vida cheia e a carta de nível escolhida nos dois (o teste é da história, não da luta)
    for (const p of m.players) if (!p.coffin && !opts.mortal) p.health = Math.max(p.health, p.maxHealth * 0.6);
    if (m.pveHud?.choice) m.pveHud.pick();
    const r = its[i].next();
    if (i) C.mudo = !!m.audio.mudo;
    if (r.done && !i) over = true;
    if (r.done) return [IDLE(), IDLE()];
    const talk = m.dialogue && !m.dialogue.R; // a fala: os dois apertam PULO, fora de compasso
    return talk ? [K({ held: btn(f, 26, 'jump') }), K({ held: btn(f, 34, 'jump', 11) })] : r.value || [IDLE(), IDLE()];
  };
  await C.until(() => over || (opts.ate && C.last >= opts.ate), sec, 'roteiro'); // ate: para neste quadro (para olhar a tela)
  C.bot = null;
  return { log: C.log, bad: C.bad, errors: C.errors, now: C.now, desyncs: C.S[0].desyncs };
}
function* wait(n) { for (let i = 0; i < n; i++) yield null; }
function* till(X, ok, sec, name) {
  let k = 0;
  for (; k < sec * 60 && !ok(); k++) yield null;
  if (name) X.note(`${ok() ? 'ok ' : 'FALHOU'} ${name} (${(k / 60).toFixed(1)} s)`);
}
const put = (p, x, z) => { p.pos.set(x, p.pos.y, z); p.vel?.set(0, 0, 0); };
const step = (p, T, v = 0.117, near = 2.2) => { const dx = T.x - p.pos.x, dz = T.z - p.pos.z, d = Math.hypot(dx, dz); if (d > near && !p.coffin && p.state !== 'ko') { p.pos.x += (dx / d) * v; p.pos.z += (dz / d) * v; } return d; };

// A PERSEGUIÇÃO do Manancial (Ato 1) a dois. opts.cow = false: a Jennifer já morreu
export function* chase(X) {
  const { m } = X;
  yield* till(X, () => m.farm && m.phase !== 'intro' && !m.world.cinematic && !m.dialogue, 40, 'a fazenda');
  yield* wait(60);
  const F = m.farm, S = m.waves, R = F.constructor && (m.farm.route || null);
  if (X.opts.cow === false) F.cow.hurt(1e6);
  for (const z of [...m.copias]) z.dispose?.();
  m.copias.length = 0;
  S.n = S.total - 1;
  m.encounter = { done: false, zombies: true, wave: S.n };
  if (X.opts.cow !== false) F.shelter(true);
  m.onWaveCleared(m.encounter);
  const C = F.chase, route = X.opts.route, my = [1, 1];
  put(m.players[0], 42, -2); put(m.players[1], 44, -3);
  yield* till(X, () => !!m.dialogue, 12, 'a cena do celeiro');
  yield* till(X, () => C.state === 'run' && !m.dialogue, 40, 'a fuga');
  let last = '';
  for (let k = 0; k < 150 * 60 && !(C.back && !m.dialogue); k++) {
    if (C.state !== last) { X.note(`    ${C.state} · fala ${!!m.dialogue}`); last = C.state; }
    if (!m.dialogue) m.players.forEach((p, i) => {
      while (my[i] < C.leg && Math.hypot(route[my[i]][0] - p.pos.x, route[my[i]][1] - p.pos.z) < 2.5) my[i]++;
      const T = C.boss ? C.boss.pos : C.state === 'run' && my[i] < C.leg ? { x: route[my[i]][0], z: route[my[i]][1] } : C.guide.pos;
      if (i && X.opts.late && C.state === 'run') return; // o 2º ficou no pasto
      if (step(p, T, i ? 0.1 : 0.117) < 3 && C.boss && X.f % 40 === i * 20) C.boss.hitBy(p, C.max * 0.05, { kind: 'melee' });
    });
    yield [K({ held: btn(X.f, 22, 'physical') }), K({ held: btn(X.f, 30, 'physical', 9) })];
  }
  X.note(`${C.back ? 'ok ' : 'FALHOU'} a sirene`);
  yield* till(X, () => S.n === S.total, 40, 'a onda final');
  yield* wait(120);
}

// A CAVERNA CENTRAL (Ato 4) a dois. opts: carrier 'p1' | 'p2', end 'saida' | 'sacrificio' | 'bomba' (acende em si; o parceiro teima um pouco no círculo e corre)
export function* cave(X) {
  const { m } = X, O = { x: 640, z: -700 };
  yield* till(X, () => m.farm && m.phase !== 'intro' && !m.dialogue, 40, 'a fazenda');
  m.waves.n = m.waves.total;
  for (const z of [...m.copias]) z.dispose?.();
  m.copias.length = 0;
  m.run.simbolo = X.opts.carrier || 'p1';
  m.startCaverna();
  yield* till(X, () => m.caverna && !m.partSwap, 20, 'a troca de mapa');
  const A = m.caverna, [p1, p2] = m.players, p1Leva = X.opts.carrier !== 'p2';
  let who = p1Leva ? p1 : p2, mate = p1Leva ? p2 : p1;
  yield* wait(60);
  yield* till(X, () => !m.dialogue, 40, 'a chegada');
  const kill = () => { for (const z of [...m.copias]) if (z.alive && z !== A.fight?.boss) z.hitBy(p2, 9999, { kind: 'melee' }); };
  // chega e SEGURA o interagir até acontecer
  const use = function* (p, T, ok, name, sec = 14) {
    let k = 0;
    for (; k < sec * 60 && !ok(); k++) {
      kill();
      if (!m.dialogue && Math.hypot(p.pos.x - T.pos.x, p.pos.z - T.pos.z) > 0.9) put(p, T.pos.x, T.pos.z);
      const h = k % 150 > 20 ? { interact: true } : {};
      yield p === p1 ? [K({ held: h }), IDLE()] : [IDLE(), K({ held: h })];
    }
    if (name || !ok()) X.note(`${ok() ? 'ok ' : 'FALHOU'} ${name || T.name || T.id} (${(k / 60).toFixed(1)} s)`);
  };
  put(p1, O.x, O.z + 10); put(p2, O.x + 1, O.z + 12);
  yield* wait(30); yield* till(X, () => !m.dialogue, 40);
  for (let i = 0; i < 6; i++) {
    const p = i % 2 ? p2 : p1; // cada um abre três
    yield* use(p, A.cellItems[i], () => A.opened.has(i), `cela ${i + 1} por P${i % 2 ? 2 : 1}`);
    yield* wait(80); yield* till(X, () => !m.dialogue, 40);
    if (i === 4) {
      yield* till(X, () => !!A.hug, 10, 'o preso agarrou');
      X.note(`    agarrado: P${A.hug?.p === p1 ? 1 : 2}`);
      const q = A.hug?.p === p1 ? p2 : p1;
      let k = 0;
      for (; k < 900 && A.hug; k++) { step(q, A.hug.p.pos, 0.1, 1.6); yield [K({ held: btn(X.f, 14, 'physical') }), K({ held: btn(X.f, 18, 'jump') })]; }
      X.note(`${A.hug ? 'FALHOU' : 'ok '} os dois soltaram (${(k / 60).toFixed(1)} s)`);
      put(p1, O.x - 6, O.z - 13); // ainda lá dentro quando ele volta para o canto
      yield* till(X, () => !A.folk[4].moving, 12, 'voltou para a cela');
      yield* wait(120);
      X.note(`${A.A.open.cells.has(4) ? 'ok ' : 'FALHOU'} a grade espera quem está dentro`);
      put(p1, O.x, O.z - 12);
      yield* till(X, () => !A.A.open.cells.has(4), 3, 'a grade fechou depois que saiu');
    }
    if (A.talkItems[i] && A.folk[i] && !A.folk[i].said) { yield* use(p, A.talkItems[i], () => !!A.folk[i].said, `conversa ${i + 1}`, 40); yield* till(X, () => !m.dialogue, 40); }
  }
  X.note(`${A.stage === 'mochila' && A.kenan ? 'ok ' : 'FALHOU'} Kenan no grupo · ${A.stage}`);
  put(p2, O.x - 20, O.z + 25.5); // só o 2º entra no labirinto
  yield* till(X, () => m.copias.some((z) => z.alive), 6, 'emboscada só com o P2');
  yield* use(p2, A.bagItem, () => A.stage === 'raiz' && !m.dialogue, 'a mochila', 40);
  yield* use(p1, A.rootItem, () => !!A.fuse, 'o pavio');
  yield* till(X, () => A.stage === 'cargas', 10, 'a raiz');
  put(p2, O.x, O.z - 31);
  yield* wait(90); kill();
  for (let i = 0; i < A.tentItems.length; i++) { yield* use(i % 2 ? p1 : p2, A.tentItems[i], () => A.charges.has(i), `carga ${i + 1}`); yield* wait(20); yield* till(X, () => !m.dialogue, 40); }
  X.note(`    a cena do coração ${A.seenHeart ? 'passou' : 'NÃO passou'}`);
  // quem está preso aperta o botão que a tela pede (o P2 erra tudo na primeira vez: envelhece)
  let old = 0;
  const qte = (i, alt) => { const E = A.fight?.escape; if (!E || E.p !== m.players[i]) return alt; return K({ held: btn(X.f, 12, i && !old ? (E.R.want === 'jump' ? 'block' : 'jump') : E.R.want) }); };
  const fight = function* (name, over, sec) {
    let k = 0;
    for (; k < sec * 60 && !over(); k++) {
      const B = A.fight?.boss;
      if (B?.alive && !m.dialogue) m.players.forEach((p, i) => { if (step(p, B.pos, 0.075, 2.4) < 3.6 && X.f % 50 === i * 25) B.hitBy(p, A.fight.max * 0.02, { kind: 'melee' }); });
      m.players.forEach((p, i) => { p.health = p.maxHealth; if (i && !old && p.findBuff('aged')) { old = 1; X.note('    o P2 envelheceu'); } });
      yield [qte(0, K({ held: btn(X.f, 24, 'physical') })), qte(1, K({ held: btn(X.f, 32, 'physical', 7) }))];
    }
    X.note(`${over() ? 'ok ' : 'FALHOU'} ${name} (${(k / 60).toFixed(0)} s)`);
  };
  yield* till(X, () => !!A.fight, 10, 'o Ferreiro');
  // A AJUDA DO GRUPO: o parceiro está longe e não levanta ninguém: quem levanta é o Kenan. Depois, um frasco para quem está mal
  yield* till(X, () => !m.dialogue, 20);
  put(p1, O.x + 6, O.z - 20); put(p2, O.x - 4, O.z - 20);
  yield* wait(20);
  const had = A.kenan.aid?.flasks; // quem levanta com pouca vida já ganha o frasco
  m.rescue.down(p2); p2.setState('ko');
  let up = 0;
  for (; up < 25 * 60 && p2.state === 'ko' && !p2.coffin; up++) { p1.health = p1.maxHealth; yield null; }
  X.note(`${p2.state !== 'ko' && !p2.coffin ? 'ok ' : 'FALHOU'} o Kenan levantou o P2 (${(up / 60).toFixed(1)} s)`);
  let sip = 0;
  for (; sip < 25 * 60 && A.kenan.aid && A.kenan.aid.flasks >= had && had > 0; sip++) { p2.health = p2.maxHealth; p1.health = p1.maxHealth * 0.3; yield null; }
  X.note(`${A.kenan.aid?.flasks < had ? 'ok ' : 'FALHOU'} o Kenan jogou um frasco (${had} → ${A.kenan.aid?.flasks}, ${(sip / 60).toFixed(1)} s)`);
  yield* fight('Ferreiro caiu', () => A.stage === 'deus', 200);
  yield* fight('Deus até o sacrifício do Kenan', () => A.stage === 'fim' && A.fight?.item, 200);
  X.note(`    portador P${A.carrier() === p1 ? 1 : 2}`);
  if (X.opts.end === 'caixao') { // o portador morre de vez: a marca e o detonador passam para o parceiro
    m.rescue.down(who); who.setState('ko'); m.rescue.toCoffin(who);
    [who, mate] = [mate, who];
    yield* till(X, () => A.carrier() === who, 5, 'a marca passou para o parceiro');
  } else X.note(`${A.fight.items(mate).length ? 'FALHOU' : 'ok '} o parceiro não pega o detonador`);
  yield* use(who, A.fight.item, () => A.fight?.phase === 'fuga', 'o portador pega o detonador');
  if (X.opts.end === 'bomba') {
    const B = () => A.fight.boss.pos, dist = (p) => Math.hypot(p.pos.x - B().x, p.pos.z - B().z);
    let b = 0, lit = 0;
    for (; b < 90 * 60 && !A.departing && A.fight?.phase !== 'fim'; b++) {
      kill();
      const F = A.fight, on = F.phase === 'bomba';
      if (on && !lit) { lit = b; X.note(`ok  a bomba acesa (${(b / 60).toFixed(1)} s) · parceiro a ${dist(mate).toFixed(1)} m`); }
      if (!m.dialogue && !on && dist(who) > 3) step(who, B(), 0.075, 2.4);
      if (!m.dialogue && !on) step(mate, B(), 0.075, 3); // o parceiro fica dentro
      if (on && b - lit > 180) step(mate, { x: O.x, z: O.z + 30 }, 0.08, 0.1);
      const w = F.grab?.held && !on ? qte(m.players.indexOf(who), null) : K({ held: on ? {} : { interact: true } });
      yield who === p1 ? [w, IDLE()] : [IDLE(), w];
    }
    X.note(`${A.fight?.byBomb ? 'ok ' : 'FALHOU'} a explosão (${((b - lit) / 60).toFixed(1)} s de pavio) · parceiro a ${dist(mate).toFixed(1)} m, vida ${Math.round((100 * mate.health) / mate.maxHealth)}%`);
  }
  let k = 0, held = 0;
  for (; k < 150 * 60 && !A.departing && m.phase !== 'bossDown'; k++) {
    const F = A.fight, G = F?.grab?.held;
    if (X.opts.end !== 'sacrificio') kill();
    if (G) held++;
    if (!m.dialogue && F) {
      if (!G && X.opts.end !== 'sacrificio') { const q = A.steer(who.pos, { x: O.x, z: O.z + 35 }) || { x: O.x, z: O.z + 35 }; step(who, q, 0.06, 0.1); }
      step(mate, F.boss.pos, 0.1, 2);
      if (G && X.opts.end !== 'sacrificio' && X.f % 30 === 0) F.boss.hitBy(mate, F.max * 0.02, { kind: 'melee' });
    }
    yield X.opts.end === 'sacrificio' ? null : [qte(0, null), qte(1, null)];
  }
  X.note(`${A.departing || m.phase === 'bossDown' ? 'ok ' : 'FALHOU'} a fuga (${(k / 60).toFixed(0)} s) · preso ${(held / 60).toFixed(1)} s`);
  yield* till(X, () => m.phase === 'bossDown', 90, 'o final');
  X.note(`    acabou em ${A.ended}`);
  yield* wait(240);
}

// A VILA a dois, cada um num lugar: o P1 entra na Ferraria e trabalha sozinho enquanto o P2 arranca plantas; depois trocam
export function* village(X) {
  const { m } = X;
  yield* till(X, () => m.farm && m.phase !== 'intro' && !m.dialogue, 40, 'a fazenda');
  m.waves.n = m.waves.total;
  for (const z of [...m.copias]) z.dispose?.();
  m.copias.length = 0;
  m.startVila();
  yield* till(X, () => m.vila && !m.partSwap, 20, 'a manhã');
  yield* wait(90);
  yield* till(X, () => !m.dialogue, 40, 'a chegada');
  const v = m.vila, H = v.hortas, [p1, p2] = m.players;
  H.onTalked('santo_berco_vila_fazendeira_pede');
  v.forgeAsked = true;
  const pull = (i) => { // as teclas de quem está numa planta
    const V = m.views[i], P = H.plants.find((q) => q.by === m.players[i]);
    if (V.busy && P?.phase === 'arrancar') return K({ held: btn(X.f, 9, 'physical', i) });
    return K({ my: V.busy ? -1 : 0, held: { block: true } });
  };
  const go = (p, i) => { const P = H.plants[i]; put(p, P.pos.x + 0.5, P.pos.z + 1.3); };
  m.enterPlace('ferraria', 0);
  go(p2, 0);
  yield* wait(80);
  v.openForge(0);
  X.note(`${m.pveHud.side && !m.choosing ? 'ok ' : 'FALHOU'} a forja não para o mundo`);
  for (let k = 0; k < 60 * 60 && (m.pveHud.side || H.got.size < 1); k++) {
    const S = m.pveHud.side;
    yield [S ? K({ held: S.rules.want && !S.end ? btn(X.f, 24, S.rules.want) : {} }) : IDLE(), H.got.size < 1 ? pull(1) : IDLE()];
  }
  X.note(`${v.forja && H.got.has(0) ? 'ok ' : 'FALHOU'} forja ${v.forja} · plantas ${[...H.got]}`);
  m.leavePlace('ferraria', 0);
  m.enterPlace('taverna', 1);
  yield* wait(90);
  go(p1, 1);
  for (let k = 0; k < 20 * 60 && H.got.size < 2; k++) yield [pull(0), IDLE()];
  m.leavePlace('taverna', 1);
  yield* wait(80);
  go(p2, 2);
  for (let k = 0; k < 20 * 60 && H.got.size < 3; k++) yield [IDLE(), pull(1)];
  X.note(`${H.ready() ? 'ok ' : 'FALHOU'} as três plantas`);
  H.onTalked('santo_berco_vila_fazendeira_plantas');
  X.note(`${p1.maxHealth > 1500 && p2.maxHealth > 1500 ? 'ok ' : 'FALHOU'} a cesta: ${p1.maxHealth} e ${p2.maxHealth} de vida`);
  yield* wait(120);
}

// A TORRE a dois: o P2 acha as pistas (quarto e sino) enquanto o P1 está na Ferraria, e é o P1 quem conta ao Ferreiro
export function* tower(X) {
  const { m } = X;
  yield* till(X, () => m.farm && m.phase !== 'intro' && !m.dialogue, 40, 'a fazenda');
  m.waves.n = m.waves.total;
  for (const z of [...m.copias]) z.dispose?.();
  m.copias.length = 0;
  m.startVila();
  yield* till(X, () => m.vila && !m.partSwap, 20, 'a manhã');
  yield* wait(120);
  yield* till(X, () => !m.dialogue && !m.sceneQ, 40, 'a chegada');
  const v = m.vila, by = (id) => v.people.find((n) => n.id === id);
  const talk = function* (id, i) {
    const n = by(id), p = m.players[i];
    put(p, n.pos.x + 0.5, n.pos.z + 0.9);
    yield* wait(10);
    const want = v.talkScene(n);
    m.talkTo(n, m.views[i]);
    X.note(`${m.scene === want ? 'ok ' : 'FALHOU'} P${i + 1} ${want}`);
    yield* till(X, () => !m.dialogue, 40);
    yield* wait(10);
  };
  m.enterPlace('ferraria', 0);
  yield* wait(90);
  yield* talk('ferreiro', 0);
  yield* talk('torre', 1);
  for (const [id, clues] of [['torre_porta', ['pista_cama']], ['torre_sobe', ['pista_sino', 'pista_papeis']]]) {
    v.action(by(id))(1);
    yield* wait(100);
    for (const c of clues) yield* talk(c, 1);
  }
  yield* talk('ferreiro', 0);
  X.note(`${v.torre.told && m.run.santoBercoTorreContada ? 'ok ' : 'FALHOU'} contada · ${[...v.torre.seen]}`);
  for (const id of ['torre_desce', 'torre_saida']) { v.action(by(id))(1); yield* wait(100); }
  X.note(`${Math.abs(m.players[1].pos.z) < 300 ? 'ok ' : 'FALHOU'} o P2 voltou à vila`);
}

// atalho do console: `const { go } = await import('/src/dev/coop.js'); go('cave', { carrier: 'p2' }); await see()`
// A FLORESTA a dois: o robô de floresta.js nos dois jogadores, andando pela posição. opts.de: 'trilha' | 'clareira' | 'brilho' | 'patio';
// opts.sec: quanto tempo de jogo, no máximo. Cada jogo usa os módulos DELE (open: g.mapa e g.dentro), nunca os desta página
export function* floresta(X) {
  const { m, g, opts } = X, { ponto, noCaminho, TRECHOS, CORTINA, TOTAL } = g.mapa;
  yield* till(X, () => m.floresta && m.phase === 'explore' && !m.dialogue, 60, 'a mata');
  const A = m.floresta, de = opts.de || 'trilha';
  if (de !== 'trilha') {
    A.comecou = true; A.first = true;
    if (de !== 'clareira') { A.limpa = true; A.achados.achou = true; A.achados.cargas = 3; CORTINA.off = true; A.mata.cortina.visible = false; A.moradoras.length = 0; }
    const q = ponto({ clareira: TRECHOS.clareira[0], brilho: TRECHOS.brilho[0] - 6, patio: TRECHOS.patio[0] + 5 }[de]);
    m.players.forEach((p, i) => put(p, q.x + i, q.z));
    if (de === 'patio') { A.fera ||= new g.dentro.Fera(A); A.entraPatio(); }
  }
  let st = '', inv = 0;
  const usou = [new Set(), new Set()], olha = (p, x, z) => { p.yaw = Math.atan2(x - p.pos.x, z - p.pos.z); const R = m.views.find((v) => v.p === p)?.rig; if (R) R.yaw = p.yaw + Math.PI; }; // o golpe sai para onde a câmera de cada um olha
  const joga = (p, i) => {
    const f = X.f + i * 37, held = {}, T = A.talkers(p).sort((a, b) => Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) - Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z)), acha = (re) => T.find((o) => re.test(o.verb));
    if (p.state === 'ko' || p.coffin) return K();
    p.energy = p.maxEnergy;
    if (p.state === 'ability' && p.lastAbilityId) usou[i].add(p.lastAbilityId);
    if (p.state === 'special') usou[i].add('ESPECIAL');
    const F = A.fight, E = A.st(p).casulo?.E || A.fuga?.E || F?.E, anel = (F?.montado?.R || F?.M?.R)?.R;
    if (anel) return K({ held: anel.t >= anel.time - 0.08 ? { physical: true } : {} });
    if (E) return K({ held: f % 4 < 2 ? { [E.R.want]: true } : {} });
    if (A.presas(p).length) return K({ held: f % 12 < 3 ? { physical: true } : {} });
    const segura = (o, folga = 0.4) => { if (step(p, o.pos, 0.1, Math.max(0.3, o.reach - folga)) < o.reach - folga + 0.1) held.interact = true; return K({ held }); };
    const z = [...A.vivas(), ...A.adultas()].filter((o) => o.state !== 'cling' && o.state !== 'daze').map((o) => [Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z), o]).sort((a, b) => a[0] - b[0])[0] || (F?.boss?.alive ? [Math.hypot(F.boss.pos.x - p.pos.x, F.boss.pos.z - p.pos.z), F.boss] : null);
    const luta = () => { // uma habilidade (ou o especial, ou o agarrão) por segundo, com um combo curto no meio
      if (z) { step(p, z[1].pos, 0.09, 1.7 + (z[1].radius || 0.4)); olha(p, z[1].pos.x, z[1].pos.z); }
      const n = Math.floor(f / 60) % 9, t = f % 60;
      if (t < 3) { held[n < 7 ? `quick${n + 1}` : n === 7 ? 'quickSp' : 'grab'] = true; } else if (t > 8 && t < 30 && t % 12 < 3) held.physical = true;
      return K({ held });
    };
    const anda = () => {
      const s = noCaminho(p.pos.x, p.pos.z).s, a = ponto(Math.min(TOTAL - 0.5, s + 2));
      step(p, a, A.stage === 'fuga' ? 0.125 : 0.1, 0.2); olha(p, a.x, a.z);
      if (f % 50 < 3) held.jump = true;
      return K({ held });
    };
    if (A.stage === 'patio') {
      const P = A.patio, alvo = !P || P.pegou ? null : P.aberta ? acha(/cartuchos/) : P.chave ? acha(/destrancar/) : i ? acha(/tábuas|gerador|gasolina|rádio/) : T.find((o) => /procurar/.test(o.verb));
      if (P?.pegou) { step(p, { x: -1.2, z: -402.5 }, 0.1, 0.4); return K(); }
      if (P?.aberta && p.pos.z > -404.4 && Math.abs(p.pos.x + 1.2) > 0.3) { step(p, { x: -1.2, z: -404.2 }, 0.1, 0.2); return K(); }
      return z && z[0] < 1.9 && !P?.aberta ? luta() : alvo ? segura(alvo) : luta();
    }
    if (A.stage === 'clareira' || A.stage === 'duelo') {
      const a = F?.passo === 'fim' ? (i ? null : acha(F.rasgada ? /mirar|atirar/ : /rasgar/)) : F?.presa || F?.open > 0.8 ? acha(/arrancar|subir/) : null;
      return a ? segura(a, 0.5) : luta();
    }
    if (z && z[0] < 3 && A.stage === 'trilha') return luta();
    const sinal = A.stage === 'trilha' && A.limpa && !A.achados.achou ? acha(/pisca/) || { pos: { ...A.achados.sinal(), y: 0 }, reach: 0.5 } : null, tiro = acha(/queimar|disparar|atirar para/);
    return sinal ? segura(sinal) : tiro && !i ? segura(tiro, 0.1) : anda();
  };
  for (let k = 0; k < (opts.sec || 420) * 60 && A.stage !== 'fim' && m.phase !== 'bossDown'; k++) {
    if (A.stage !== st) { st = A.stage; X.note(`    ${st}`); }
    inv = Math.max(inv, m.world.npcs.filter((n) => m.players.includes(n.owner) && !m.copias.includes(n)).length);
    yield m.players.map(joga);
  }
  X.note(`${A.stage === 'fim' || m.phase === 'bossDown' ? 'ok ' : opts.sec ? '    parou em' : 'FALHOU parou em'} ${A.stage} · ${usou.map((s, i) => `P${i + 1}: ${[...s].join(', ')}`).join(' · ')} · até ${inv} invocados juntos`);
}
// O KERBEROS a dois, na Aniquilação: direto à última onda (como src/dev/kerberos.js); opts.sec de luta. A vida nunca acaba (play)
export function* kerberos(X) {
  const { m, opts, g } = X;
  yield* till(X, () => m.waves && m.phase !== 'intro' && !m.dialogue, 60, 'o Sertão');
  m.waves.n = m.waves.total - 1; m.waves.wait = 0;
  yield* till(X, () => m.inferno, 20, 'o Quibungo');
  for (let k = 0; k < 60 * 60 && !m.inferno.kerberos; k++) { if (m.inferno.quib.state !== 'rise') m.inferno.t = g.gatilho; yield null; }
  const kb = m.inferno.kerberos;
  X.note(`${kb ? 'ok ' : 'FALHOU'} ele nasceu`);
  if (!kb) return;
  const golpes = new Set(), usou = [new Set(), new Set()], hp0 = kb.hp;
  let inv = 0;
  for (let k = 0; k < (opts.sec || 130) * 60 && kb.alive; k++) {
    if (kb.state === 'attack' && kb.atk) golpes.add(kb.atk.name);
    inv = Math.max(inv, m.world.npcs.filter((n) => m.players.includes(n.owner)).length);
    yield m.players.map((p, i) => {
      if (p.state === 'ko' || p.coffin) return K();
      p.energy = p.maxEnergy;
      if (p.state === 'ability' && p.lastAbilityId) usou[i].add(p.lastAbilityId);
      const f = X.f + i * 37, t = f % 60, n = Math.floor(f / 60) % 9, held = {};
      step(p, kb.pos, 0.09, 2.4); p.yaw = Math.atan2(kb.pos.x - p.pos.x, kb.pos.z - p.pos.z);
      const R = m.views.find((v) => v.p === p)?.rig; if (R) R.yaw = p.yaw + Math.PI;
      if (t < 3) held[n < 7 ? `quick${n + 1}` : n === 7 ? 'quickSp' : 'dodge'] = true; else if (t > 8 && t < 30 && t % 12 < 3) held.physical = true;
      return K({ held });
    });
  }
  X.note(`ok  ${golpes.size} golpes dele: ${[...golpes].join(', ')} · tiraram ${Math.round(hp0 - kb.hp)} de ${Math.round(hp0)} · ${usou.map((s, i) => `P${i + 1}: ${[...s].join(', ')}`).join(' · ')} · até ${inv} invocados`);
}
const SCRIPTS = { chase, cave, village, tower, floresta, kerberos };
export function go(script, opts = {}, o = {}) {
  window.R = null; window.C = null;
  (async () => {
    const { FARM } = await import('../pve/santoBercoFarmLayout.js');
    window.C = await open({ langs: ['pt-BR', 'de'], picks: ['arthur', 'aguiar'], ...(script === 'floresta' ? { phase: 'floresta_aranhas', picks: ['dante', 'labirinto'] } : script === 'kerberos' ? { phase: 'sertao', picks: ['dante', 'labirinto'], difficulty: 'annihilation' } : {}), ...o });
    if (script === 'floresta') for (let i = 0; i < 2; i++) Object.assign(window.C.G[i], { mapa: await window.C.W[i].eval("import('/src/pve/florestaMapa.js')"), dentro: await window.C.W[i].eval("import('/src/pve/florestaChefe.js')") });
    if (script === 'kerberos') for (let i = 0; i < 2; i++) window.C.G[i].gatilho = (await window.C.W[i].eval("import('/src/pve/kerberosInferno.js')")).INFERNO.trigger;
    window.R = await play(window.C, SCRIPTS[script], 900, { route: FARM.chase.route, ...opts });
  })().catch((e) => { window.R = { e: e.stack }; });
}
window.see = async (s = 27) => {
  for (let i = 0; i < s && !window.R; i++) await pause(1000);
  const r = window.R, c = window.C;
  return JSON.stringify(r ? { fim: true, e: r.e, log: r.log, err: r.errors, ds: r.desyncs, mudo: c?.mudo } : { log: c?.log, last: c?.last, err: c?.errors, now: c?.now }, null, 1).slice(0, 7000);
};

// O LABIRINTO a dois: o P2 se perde três vezes do portador (P1) e cai; o P1 o levanta; o baú falso; o prazo e os Luzidios
export function* labyrinth(X) {
  const { m } = X;
  yield* till(X, () => m.farm && m.phase !== 'intro' && !m.dialogue, 40, 'a fazenda');
  m.waves.n = m.waves.total;
  for (const z of [...m.copias]) z.dispose?.();
  m.copias.length = 0;
  m.run.simbolo = 'p1';
  m.startLabirinto();
  yield* till(X, () => m.labirinto && !m.partSwap, 20, 'a troca de mapa');
  yield* wait(60);
  yield* till(X, () => !m.dialogue, 40, 'a chegada');
  const L = m.labirinto, [p1, p2] = m.players, at = { x: p1.pos.x, z: p1.pos.z };
  const lost = () => L.losses.get(p2) || 0;
  for (let n = 1; n <= 3; n++) {
    let k = 0;
    for (; k < 600 && (n < 3 ? lost() < n : p2.state !== 'ko'); k++) { put(p2, at.x, at.z + (L.M.dir || -1) * 26); yield null; }
    X.note(`${k < 600 ? 'ok ' : 'FALHOU'} perdido ${n}/3 (${(k / 60).toFixed(1)} s) · vida ${Math.round((100 * p2.health) / p2.maxHealth)}% · ${p2.state}`);
    yield* wait(40);
  }
  let k = 0;
  for (; k < 20 * 60 && p2.state === 'ko'; k++) { put(p1, p2.pos.x + 0.8, p2.pos.z); yield [K({ held: { interact: true } }), IDLE()]; }
  X.note(`${p2.state !== 'ko' ? 'ok ' : 'FALHOU'} o parceiro levantou (${(k / 60).toFixed(1)} s) · conta ${lost()}`);
  const F = m.pickups.find((c) => c.fake), coins = m.stats.coins;
  if (F) {
    for (k = 0; k < 600 && !F.opened; k++) { put(p1, F.pos.x, F.pos.z + 1); put(p2, F.pos.x + 0.8, F.pos.z + 1); yield [K({ held: k % 90 > 15 ? { interact: true } : {} }), IDLE()]; }
    X.note(`${F.opened && m.stats.coins === coins ? 'ok ' : 'FALHOU'} o baú falso não paga (${(k / 60).toFixed(1)} s)`);
    yield* wait(120);
    X.note(`    saiu de dentro: ${m.copias.filter((z) => z.alive).length} Luzidio(s)`);
  } else X.note('    sem baú falso neste labirinto');
  L.timeLeft = 0.5;
  let top = 0;
  for (k = 0; k < 25 * 60; k++) { top = Math.max(top, m.copias.filter((z) => z.alive).length); yield [K({ held: btn(X.f, 24, 'physical') }), K({ held: btn(X.f, 31, 'physical', 9) })]; }
  X.note(`${top > 1 ? 'ok ' : 'FALHOU'} depois do prazo: até ${top} Luzidios juntos`);
}

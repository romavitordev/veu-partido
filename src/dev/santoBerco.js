// CONFERE AS PASSAGENS DE SANTO BERÇO (dev): Fazenda → vila → Minas → bunker → Labirinto, com as moedas de cada parte.
// No console: const B = await import('/src/dev/santoBerco.js'); await B.run()   (não grava: rode com o save bloqueado)
import { newAttempt } from '../pve/save.js';
import { FARM } from '../pve/santoBercoFarmLayout.js';

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export async function open({ team = [], charId = 'arthur', difficulty = 'normal', coop = null } = {}) {
  const g = window.__game;
  const log = [];
  window.__sb = log;
  window.addEventListener('error', (e) => log.push(`ERRO ${e.message}`));
  g.pve.data.attempt = newAttempt({ charId, team, coop, difficulty, dungeon: 'santo_berco' });
  g.pve.startDungeon();
  for (let w = 0; w < 400 && !(g.state === 'fight' && g.match?.isDungeon && g.match.player); w++) {
    if (g.state === 'loading' && g.screen?.go) { try { g.screen.go(); } catch { /* ainda carregando */ } }
    await pause(100);
  }
  const m = g.match;
  // avança até `ok`, fechando as conversas; devolve se chegou
  const until = async (ok, sec = 40, talk = true) => {
    for (let i = 0; i < sec * 6; i++) {
      if (ok()) return true;
      if (talk && m.dialogue) m.dialogue.close();
      if (m.pveHud?.choice) m.pveHud.pick(); // subiu de nível: escolhe a carta
      m.player.health = m.player.maxHealth;
      g.step(10);
      if (i % 6 === 0) await pause(8);
    }
    return ok();
  };
  const note = (name, ok) => log.push(`${ok ? 'ok ' : 'FALHOU'} ${name} · moedas ${m.stats.coins} · parte ${m.run.resume?.part || JSON.stringify(m.run.resume)?.slice(0, 60)}`);
  return { g, m, log, until, note };
}

export async function run() {
  const { m, log, until, note } = await open();
  await until(() => m.phase !== 'intro' && m.farm);
  note('fazenda', !!m.farm);
  m.waves.n = m.waves.total; // a vila só abre depois da última onda
  m.startVila(); note('vila', await until(() => m.vila && !m.partSwap));
  m.startMinas(); note('minas', await until(() => m.minas && !m.partSwap));
  // a Porta: a cena até o fim
  const { doorScene } = await import('../pve/minasCenas.js');
  let opened = false;
  doorScene(m.minas, { skipped: false }, () => { opened = true; });
  note('a Porta abre', await until(() => opened, 30));
  m.run.simbolo = 'p1';
  m.startBunker(); note('bunker', await until(() => m.bunker && !m.partSwap));
  const b = m.bunker;
  log.push(`cenário do bunker: ${m.world.arena.model ? 'glb' : 'BLOCOS'}`);
  for (const T of b.items.filter((x) => x.id !== 'porteiro' && x.id !== 'escotilha')) {
    b.talkShot(m.player, T);
    const r0 = m.world.arena.reels[0].rotation.y;
    b.talkTick(0.1);
    if (T.id.startsWith('fita_') && m.world.arena.reels[0].rotation.y === r0) log.push(`FALHOU carretel ${T.id}`);
    b.onTalked(T.id, T);
    await until(() => !m.dialogue, 5);
  }
  note(`lidos ${b.read.size}`, b.requiredDone());
  b.onTalked('porteiro', b.byId.porteiro);
  note('o Porteiro sai', await until(() => !b.leaving, 10));
  b.leave();
  log.push(`escotilha ${m.world.arena.hatch.rotation.x}`);
  note('labirinto', await until(() => m.labirinto && !m.partSwap));
  await until(() => false, 5);
  log.push('FIM');
  return log;
}

// A LUTA DO MINERADOR inteira, até a cena da morte: quem joga bate de perto num ritmo de gente e anda atrás dele
export async function minerador({ share = 0.02 } = {}) {
  const { g, m, log, until, note } = await open();
  await until(() => m.phase !== 'intro' && m.farm);
  m.waves.n = m.waves.total;
  m.startVila(); await until(() => m.vila && !m.partSwap);
  m.startMinas(); note('minas', await until(() => m.minas && !m.partSwap));
  const M = m.minas;
  M.pending = 'pretos'; // a conversa dos cristais pretos acabou: a cena da traição e o chefe, pelo caminho do jogo
  M.onTalked('pretos', M.guideT);
  note('a traição', await until(() => !!M.boss, 40));
  const B = M.boss;
  const seen = {};
  const first = (k, sec) => { if (seen[k] === undefined) { seen[k] = +sec.toFixed(1); log.push(`${k} aos ${seen[k]} s · vida ${Math.round((B.hp / M.bossMaxHp) * 100)}%`); } };
  let sec = 0;
  let shots = 0;
  for (; sec < 240 && !M.bossDown; sec += 0.1) {
    const p = m.player;
    p.health = p.maxHealth;
    if (m.pveHud?.choice) m.pveHud.pick();
    if (m.dialogue) {
      first(M.fight?.furyStarted ? (B.alive ? 'cena da fúria' : 'cena da morte') : 'conversa', sec);
      if (shots++ > 40) { m.dialogue.close(); shots = 0; } // deixa a cena andar 4 s
    } else if (B.alive) {
      if (M.fight?.fury) first('fúria', sec);
      if (M.drag) first('arrasto', sec);
      if (M.fight?.strike) first('golpe do braço', sec);
      const dx = B.pos.x - p.pos.x, dz = B.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d > 2 && !M.drag && p.state === 'idle') { const k = Math.min(0.45, d - 1.8) / d; p.pos.x += dx * k; p.pos.z += dz * k; }
      if (d < 3 && Math.round(sec * 10) % 6 === 0) B.hitBy(p, M.bossMaxHp * share, { kind: 'melee' });
      if (![B.pos.x, B.pos.y, B.pos.z, p.pos.x, p.pos.y].every(Number.isFinite)) { log.push('FALHOU posição NaN'); break; }
    }
    g.step(6);
    if (Math.round(sec * 10) % 15 === 0) await pause(4);
  }
  log.push(`${M.bossDown ? 'ok ' : 'FALHOU'} derrotado aos ${sec.toFixed(0)} s · ${JSON.stringify(seen)}`);
  log.push(`${await until(() => !!M.porteiroT, 20) ? 'ok ' : 'FALHOU'} o Porteiro chega`);
  log.push('FIM');
  return log;
}

// A PORTA E O SÍMBOLO pelo caminho do jogo: a conversa do Porteiro, o enigma, a cena, a escolha (`who`: 'p1' | 'thiago') e
// o duelo, apertando os botões das caixas de verdade (fechar por fora esconde os erros). `win`: vence ou perde o duelo
export async function simbolo({ who = 'p1', win = true, team = ['cristopher', 'rubens'] } = {}) {
  const { g, m, log, until, note } = await open({ team });
  await until(() => m.phase !== 'intro' && m.farm);
  m.waves.n = m.waves.total;
  m.startVila(); await until(() => m.vila && !m.partSwap);
  m.startMinas(); note('minas', await until(() => m.minas && !m.partSwap));
  const M = m.minas;
  // o estado de quem acabou de derrubar o Minerador
  M.pending = null;
  const at = M.restore({ open: 99, wi: 99, doorSeen: true, boss: true, rooms: {} }); // as paredes abertas: com elas fechadas a câmera acha que tudo é rocha
  m.player.pos.set(at.x, m.player.pos.y, at.z);
  at.after();
  const names = [];
  let cur = null;
  const kind = (D) => (D.R ? 'DUELO' : D.options ? 'ESCOLHA' : D.steps || D.order || D.fails !== undefined ? 'ENIGMA' : D.shots ? 'cena' : D.box || D.i !== undefined ? 'fala' : D.constructor.name);
  const none = { pressed: {}, menu: {}, held: {}, down: {} };
  let sec = 0;
  const seta = () => { const V = m.views[0]; const T = M.target?.(); return `seta ${V.arrowDoors.some((q) => q.visible) ? 'visível' : 'apagada'} alvo ${T ? `${T.x.toFixed(1)},${T.z.toFixed(1)}` : 'nenhum'} · guia ${M.guide.pos.x.toFixed(1)},${M.guide.pos.z.toFixed(1)}`; };
  const drive = async (ok, max) => {
    for (const end = sec + max; sec < end; sec += 0.1) {
      if (ok()) return true;
      const D = m.dialogue;
      if (D !== cur) { cur = D; names.push(D ? kind(D) : 'livre'); log.push(`${sec.toFixed(1)} s · ${D ? kind(D) : 'livre'} · ${seta()}`); }
      if (m.pveHud?.choice) m.pveHud.pick();
      if (D && !D.driven) {
        D.driven = true;
        const u = D.update.bind(D);
        let n = 0;
        D.update = (dt, inp) => {
          const pressed = {};
          n++;
          if (D.R) { if (D.started && !D.endT && !(D.wait > 0)) { if (win) pressed[D.R.want] = n % 6 === 0; else pressed.jump = n % 6 === 0 && D.R.want !== 'jump'; } }
          else if (D.options) { const i = D.options.findIndex((o) => o.id === who); if (D.index !== i) { D.index = i; D.paint(); } pressed.jump = n % 40 === 0; } else pressed.jump = n % 40 === 0;
          return u(dt, (inp.length ? inp : [none]).map((q, i) => (i ? q : { ...q, source: q?.source, menu: {}, pressed })));
        };
        if (D.fails !== undefined && !D.R) D.fails = 99; // o enigma: pula pelo botão dele
      }
      if (D && D.fails === 99) { D.update = ((u) => () => { D.skipped = true; D.close(); return true; })(); }
      m.player.health = m.player.maxHealth;
      g.step(6);
      if (Math.round(sec * 10) % 10 === 0) await pause(4);
    }
    return ok();
  };
  await drive(() => !!M.porteiroT && !m.dialogue && sec > 1, 10);
  m.talkTo(M.porteiroT);
  await drive(() => M.truthDone && !m.dialogue, 90);
  log.push(`verdade contada · ${seta()}`);
  m.talkTo(M.door);
  await drive(() => !!m.run.simbolo, 240);
  log.push(`${m.run.simbolo ? 'ok ' : 'FALHOU'} símbolo ${m.run.simbolo} · ${names.join(' > ')}`);
  note('bunker', await drive(() => m.bunker && !m.partSwap, 60));
  log.push('FIM');
  return log;
}

// A CAVERNA CENTRAL inteira (Ato 4): `who` leva o Símbolo ('p1' | 'thiago'), `end` escolhe o final ('saida' | 'sacrificio').
// Quem joga é teleportado para cada passo e usa os itens de verdade; os chefes apanham num ritmo de gente.
export async function caverna({ who = 'p1', end = 'saida', stage = null, team = ['cristopher', 'rubens'], stop = null, charId, difficulty, coop } = {}) {
  const { g, m, log, until, note } = await open({ team, charId, difficulty, coop });
  await until(() => m.phase !== 'intro' && m.farm);
  m.waves.n = m.waves.total;
  m.run.simbolo = who;
  if (stage) { m.run.resume = { dungeon: 'santo_berco', part: 'caverna', caverna: { stage, opened: [0, 1, 2, 3, 4, 5], charges: [] } }; m.startCaverna({ resume: true }); } else m.startCaverna();
  note('caverna', await until(() => m.caverna && !m.partSwap));
  const A = m.caverna, O = { x: 640, z: -700 }, p = m.player;
  if (!stage) await until(() => !m.dialogue, 12);
  const go = (q) => { p.pos.set(q.x, 0, q.z); p.vel?.set(0, 0, 0); };
  const kill = () => { for (const z of [...m.copias]) if (z.alive && z !== A.fight?.boss) z.hitBy(p, 9999, { kind: 'melee' }); };
  const use = async (T) => { go(T.pos); await until(() => !m.dialogue, 10); if (T.isAltar) T.fire(p); else { m.talkTo?.(T, p); } await until(() => !m.dialogue, 30); };
  if (stop) return { m, A, until, go, kill, use, log, O };
  if (A.stage === 'celas') for (let i = 0; i < 6; i++) {
    await use(A.cellItems[i]);
    await until(() => false, 1.5);
    if (i === 4) { note('o preso agarrou', await until(() => !!A.hug, 8)); if (A.hug) A.hug.n = 99; await until(() => !A.hug, 4); await until(() => !A.folk[4].moving, 8); }
    if (A.folk[i] && !A.folk[i].said) { A.onTalked('x', A.talkItems[i]); await until(() => false, 1); }
  }
  if (!stage) note(`celas ${A.opened.size} · Kenan ${!!A.kenan}`, A.stage === 'mochila');
  if (A.stage === 'mochila') { go({ x: O.x - 20, z: O.z + 25.5 }); await until(() => m.copias.some((z) => z.alive), 6); log.push(`emboscada: ${m.copias.filter((z) => z.alive).length}`); kill(); await use(A.bagItem); }
  if (!stage) note('mochila', A.stage === 'raiz');
  kill();
  if (A.stage === 'raiz') { A.rootItem.fire(p); note('raiz', await until(() => A.stage === 'cargas', 8)); }
  if (A.stage === 'cargas') { go({ x: O.x, z: O.z - 27 }); kill(); await until(() => A.seenHeart, 8); for (const T of A.tentItems) { kill(); await use(T); await until(() => false, 1); } note('cargas', A.charges.size === 4); }
  const fight = async (name, over, sec) => {
    let t = 0;
    for (; t < sec && !over(); t += 0.1) {
      p.health = p.maxHealth;
      if (m.pveHud?.choice) m.pveHud.pick();
      if (m.dialogue && Math.round(t * 10) % 25 === 0) m.dialogue.close();
      const B = A.fight?.boss;
      if (B?.alive && !m.dialogue) {
        const dx = B.pos.x - p.pos.x, dz = B.pos.z - p.pos.z, d = Math.hypot(dx, dz);
        if (d > 2.4 && p.state === 'idle') { p.pos.x += dx / d * 0.45; p.pos.z += dz / d * 0.45; }
        if (d < 3.4 && Math.round(t * 10) % 6 === 0) B.hitBy(p, A.fight.max * 0.02, { kind: 'melee' });
      }
      g.step(6);
      if (Math.round(t * 10) % 15 === 0) await pause(4);
    }
    note(`${name} em ${t.toFixed(0)} s`, over());
  };
  if (['cargas', 'ferreiro'].includes(A.stage)) { await until(() => !!A.fight, 6); await fight('Ferreiro', () => A.stage === 'deus', 160); }
  await fight('Deus até o Kenan', () => A.stage === 'fim', 160);
  if (who === 'p1') { const T = A.fight.item; go(T.pos); T.fire(p); }
  let t = 0, held = 0;
  for (; t < 120 && !A.departing; t += 0.1) {
    p.health = p.maxHealth;
    if (m.pveHud?.choice) m.pveHud.pick();
    if (end === 'saida') kill(); // no sacrifício ninguém abre caminho para o Thiago
    const F = A.fight;
    if (F?.grab?.held) { held++; if (end === 'saida' && who === 'thiago') F.boss.hitBy(p, F.max * 0.02, { kind: 'melee' }); }
    if (who === 'p1' && end === 'bomba' && F?.phase === 'fuga' && !F.grab?.held && !m.dialogue && t > 3) { go({ x: F.boss.pos.x + 3, z: F.boss.pos.z }); note('acender a bomba em si', !!F.items(p)[0]?.strict); F.items(p)[0]?.fire(p); }
    if (who === 'p1' && end === 'saida' && F && !F.grab?.held) { const q = A.steer(p.pos, { x: O.x, z: O.z + 35 }) || { x: O.x, z: O.z + 35 }; const dx = q.x - p.pos.x, dz = q.z - p.pos.z, L = Math.hypot(dx, dz) || 1; p.pos.x += dx / L * Math.min(L, 0.55); p.pos.z += dz / L * Math.min(L, 0.55); }
    g.step(6);
    if (Math.round(t * 10) % 15 === 0) await pause(4);
  }
  note(`fuga ${t.toFixed(0)} s · agarrado ${(held / 10).toFixed(1)} s`, A.departing);
  note('acabou', await until(() => m.phase === 'bossDown', 60));
  log.push(`final ${A.ended} · FIM`);
  return log;
}

// fotos da Caverna Central: deixa o jogo no momento pedido. `const K = await B.photo('jovem')`
export async function photo(what, { who = 'p1', team = [], charId, difficulty, coop } = {}) { // coop: { charId: 'aguiar', team: [] } = tela dividida
  const st = { mochila: 'mochila', cargas: 'cargas', ferreiro: 'ferreiro', deus: 'deus' }[what] || null;
  const K = await caverna({ who, team, stop: true, stage: st, charId, difficulty, coop });
  const { m, A, O } = K;
  const g = window.__game;
  K.at = (x, z, yaw) => { const p = m.player; p.pos.set(O.x + x, 0, O.z + z); p.yaw = yaw; for (const v of m.views) v.rig?.update(0, [v.p], true); };
  for (let i = 0; i < 40; i++) { m.dialogue?.close(); m.sceneQ = null; g.step(6); }
  K.step = (n = 30) => { for (let i = 0; i < n; i += 5) g.step(5); };
  return K;
}

// A PERSEGUIÇÃO DO MANANCIAL (Ato 1): vence a penúltima onda e corre atrás dele até a sirene. `stop`: 'cena' | 'corrida' |
// 'arvore' | 'luta' | 'morte' (para ali, para fotografar); devolve { m, g, C, step, log } em window.K
export async function manancial({ team = ['cristopher'], stop = null, cow = true } = {}) {
  const { g, m, log, until } = await open({ team });
  await until(() => m.phase !== 'intro' && m.farm && !m.world.cinematic);
  await until(() => !m.dialogue && m.phase !== 'intro', 10);
  const F = m.farm, S = m.waves;
  if (!cow) F.cow.hurt(1e6);
  for (const z of [...m.copias]) z.dispose?.();
  m.copias.length = 0;
  S.n = S.total - 1;
  m.encounter = { done: false, zombies: true, wave: S.n };
  if (cow) F.shelter(true);
  m.onWaveCleared(m.encounter);
  const C = F.chase, p = m.player;
  window.K = { m, g, C, log, step: (n) => g.step(n) };
  let my = 1;
  const go = async (ok, sec, talk) => {
    for (let t = 0; t < sec; t += 0.1) {
      if (ok()) return true;
      if (m.pveHud?.choice) m.pveHud.pick();
      if (m.dialogue && talk) m.dialogue.close();
      p.health = p.maxHealth;
      if (!m.dialogue && C.on && (C.state === 'run' || C.state === 'hide' || C.state === 'fight')) {
        const R = FARM.chase.route; // vai pela estrada, como gente
        while (my < C.leg && Math.hypot(R[my][0] - p.pos.x, R[my][1] - p.pos.z) < 2.5) my++;
        const T = C.boss ? C.boss.pos : C.state === 'run' && my < C.leg ? { x: R[my][0], z: R[my][1] } : C.guide.pos, dx = T.x - p.pos.x, dz = T.z - p.pos.z, d = Math.hypot(dx, dz);
        if (d > 2.4) { p.pos.x += (dx / d) * 0.7; p.pos.z += (dz / d) * 0.7; } // 7 m/s
        else if (C.boss && Math.round(t * 10) % 5 === 0) C.boss.hitBy(p, C.max * 0.06, { kind: 'melee' });
      }
      g.step(6);
      if (Math.round(t * 10) % 12 === 0) await pause(4);
    }
    return ok();
  };
  window.K.go = go;
  const note = (name, ok) => log.push(`${ok ? 'ok ' : 'FALHOU'} ${name} · vaca ${Math.round(F.cow.hp / F.cow.maxHp * 100)}% · ${C.text()}`);
  p.pos.set(42, 0, -2);
  note('a cena do celeiro', await go(() => !!m.dialogue && C.guide.rig?.root.visible, 12, false));
  if (stop === 'cena') return log;
  note('a fuga', await go(() => C.state === 'run', 8, true));
  if (stop === 'corrida') { await go(() => C.leg >= 5, 20, true); return log; }
  const t0 = m.world.time;
  note('a árvore', await go(() => C.state === 'scene', 60, true));
  log.push(`corrida de ${(m.world.time - t0).toFixed(1)} s · emboscadas ${C.sprung.size}`);
  await go(() => !!m.dialogue, 5, false);
  if (stop === 'arvore') return log;
  note('a luta', await go(() => !!C.boss, 8, true));
  if (stop === 'luta') return log;
  note('a morte', await go(() => C.state === 'over' && !!m.dialogue, 60, false));
  if (stop === 'morte') return log;
  note('a sirene', await go(() => C.back, 8, true));
  note('a onda final', await go(() => S.n === S.total, 25, true));
  log.push(`seta de volta apagada: ${!C.back} · porta ${F.barn} · cicatriz ${F.scarMesh?.visible}`);
  log.push('FIM');
  return log;
}

// A VILA pronta para testar as tarefas: `const { m, st, vir } = await B.vila({ coop: { charId: 'dante', team: [] } })`
export async function vila(o = {}) {
  const X = await open(o), { g, m } = X;
  await X.until(() => m.phase !== 'intro' && m.farm);
  m.waves.n = m.waves.total;
  m.startVila();
  await X.until(() => m.vila && !m.partSwap);
  const st = (n) => { for (let i = 0; i < n; i++) g.step(1); };
  for (let i = 0; i < 120; i++) { if (m.dialogue) m.dialogue.close(); st(3); }
  const vir = (i, q = {}) => g.input.players[i].setVirtual({ moveX: 0, moveY: 0, held: {}, pressed: {}, ...q });
  return { ...X, st, vir, H: m.vila.hortas };
}

// CONFERE AS PASSAGENS DE SANTO BERÇO (dev): Fazenda → vila → Minas → bunker → Labirinto, com as moedas de cada parte.
// No console: const B = await import('/src/dev/santoBerco.js'); await B.run()   (não grava: rode com o save bloqueado)
import { newAttempt } from '../pve/save.js';

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function open({ team = [], charId = 'arthur' } = {}) {
  const g = window.__game;
  const log = [];
  window.__sb = log;
  window.addEventListener('error', (e) => log.push(`ERRO ${e.message}`));
  g.pve.data.attempt = newAttempt({ charId, team, difficulty: 'normal', dungeon: 'santo_berco' });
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

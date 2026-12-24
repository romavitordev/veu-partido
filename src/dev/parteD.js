// ROTEIROS DA PARTE D de Santo Berço (dev): a Torre, o Hotel e o que mais a vila ganhar. O save tem de estar bloqueado.
//   const D = await import('/src/dev/parteD.js'); await D.torre()     // → { log, erros }; as fotos vão para a porta 3098, se houver
import { open } from './santoBerco.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function lockSave() {
  if (window.__noSave) return;
  const si = Storage.prototype.setItem;
  Storage.prototype.setItem = function set(k, v) { if (!/^(veu_|arena_|arena-)/.test(k)) si.call(this, k, v); };
  window.__noSave = true;
}
export async function shot(name, w = 960) {
  const g = window.__game, m = g.match, src = g.renderer.domElement;
  m.render();
  const c = document.createElement('canvas');
  c.width = w; c.height = Math.round((w * src.height) / src.width);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  const b = await new Promise((q) => c.toBlob(q, 'image/jpeg', 0.86));
  try { await fetch(`http://127.0.0.1:3098/${name}`, { method: 'POST', body: await b.arrayBuffer() }); } catch { /* sem o receptor */ }
}
export async function vila(opt) {
  lockSave();
  const erros = [];
  window.addEventListener('error', (e) => erros.push(e.message));
  for (let i = 0; i < 90 && !window.__game?.isBooted?.(); i++) await wait(400);
  const o = await open(opt), { m, g } = o;
  await o.until(() => m.phase !== 'intro' && m.farm);
  m.waves.n = m.waves.total;
  m.startVila();
  await o.until(() => m.vila && !m.partSwap);
  await o.until(() => false, 6); await o.until(() => !m.dialogue && !m.sceneQ, 20); // a cena da chegada: aberta, ela engole a primeira conversa
  const v = m.vila, p = m.player, log = [];
  // chega perto de alguém (ou de uma porta) e usa, como o jogador; as conversas são fotografadas e fechadas
  const use = async (id, photo) => {
    const n = v.people.find((q) => q.id === id);
    if (id === 'hoteleiro') p.pos.set(n.pos.x - 2.1, 0, n.pos.z + 0.3); else p.pos.set(n.pos.x + 0.5, n.pos.y, n.pos.z + 0.9);
    g.step(8);
    if (!v.talkers().includes(n)) { log.push(`FALHOU ${id}: não está disponível`); return; }
    log.push(`${id}: ${v.verb(n)}`);
    const a = v.action(n);
    if (a) { a(0); await o.until(() => false, 2, false); } else {
      const want = v.talkScene(n);
      m.talkTo(n, m.views[0]);
      g.step(70);
      log.push(`   ${m.scene === want ? 'conversa' : `FALHOU abriu ${m.scene}`}`);
      if (photo) await shot(photo);
      await o.until(() => !m.dialogue, 60);
      g.step(4); // o registro da conversa sai no quadro seguinte
    }
  };
  window.__d = { ...o, v, p, use, log, erros, shot };
  return window.__d;
}

export async function torre() {
  const D = await vila(), { v, p, use, log, m, erros } = D;
  const has = (id) => v.talkers().some((n) => n.id === id);
  if (has('torre_porta')) log.push('FALHOU a porta já aberta');
  await use('ferraria_porta'); await use('ferreiro'); await use('ferraria_saida');
  await use('torre');
  await use('torre_porta'); await shot('t_terreo'); await use('pista_cama', 't_cama');
  await use('torre_sobe'); await shot('t_alto'); await use('pista_sino', 't_sino'); await use('pista_papeis', 't_papeis');
  await use('torre_desce'); await shot('t_volta'); await use('torre_saida'); await shot('t_fora');
  await use('ferraria_porta'); await use('ferreiro', 't_ferreiro');
  const t = v.tasks.tasks.find((q) => q.id === 'sb_vila_torre');
  log.push(`${m.run.santoBercoTorreContada && t?.done ? 'ok ' : 'FALHOU'} contada · ${JSON.stringify(t)} · ${p.pos.x.toFixed(1)}`);
  return { log, erros };
}

// AS CENAS DA CAVERNA (pve/cavernaCenas.js), uma foto por plano. await D.lembranca(); await D.fim('sacrificio' | 'saida')
async function boca(photoId, opt) {
  lockSave();
  for (let i = 0; i < 90 && !window.__game?.isBooted?.(); i++) await wait(400);
  return (await import('./santoBerco.js')).photo(photoId, opt);
}
export async function lembranca(opt) {
  const K = await boca('celas', opt), { m, A } = K, log = [];
  await wait(3000); // os modelos do trio
  K.at(5, -12, 0); K.step(60);
  A.onTalked('x', A.talkItems[5]);
  const c = m.dialogue;
  if (!c?.beat) return 'sem cena';
  for (let i = 0; i < c.box.lines.length; i++) { c.box.i = i; c.beat(i); K.step(i ? 50 : 20); await shot(`mem_${i}`); }
  K.step(60); await shot('mem_5');
  c.close(); K.step(20);
  log.push(`segunda parte: ${!!m.dialogue} · ainda ${A.stage}`);
  for (let i = 0; i < 20 && m.dialogue; i++) { m.dialogue.close(); K.step(10); }
  log.push(`Kenan ${!!A.kenan} · ${A.stage} · telas ${document.querySelectorAll('.sb-cena').length}`);
  return log;
}
export async function fim(kind = 'sacrificio', opt) {
  const K = await boca('deus', opt), { m, A } = K, log = [];
  await wait(4000);
  A.fight.finish(kind);
  for (let t = 0; t < 40 && !A.fimVila; t++) { if (t % 3 === 2) m.dialogue?.close(); K.step(20); }
  const X = A.fimVila;
  if (!X) return 'a vila não apareceu';
  for (let i = 0; i < X.steps.length; i++) {
    while (X.i === i && X.t < X.steps[i].t * 0.22) K.step(5);
    if (i === 1) await shot('fim_1a');
    while (X.i === i && X.t < X.steps[i].t * 0.6) K.step(5);
    await shot(`fim_${i}`);
    log.push(`${i} ${X.el.textContent}`);
    while (X.i === i && m.dialogue === X) K.step(5);
  }
  K.step(60);
  log.push(`fim: ${m.phase} · ${A.ended} · céu ${m.world.scene.background?.getHexString?.()} · caverna ${A.A.group.visible}`);
  return log;
}

// O HOTEL (pve/hotel.js). await D.hotel() até a manhã sem abrir; D.noite() deixa na batida da porta; D.carente() abre a porta
// e para no começo da luta.
export async function hotel(opt) {
  const D = await vila(opt), { v, p, use, log, erros, g } = D, H = v.hotel, has = (id) => v.talkers().some((n) => n.id === id);
  if (has('hotel_porta')) log.push('FALHOU a porta já aberta');
  await use('hotel'); await use('hotel_porta'); await shot('h_saguao'); await use('hoteleiro', 'h_fala');
  log.push(`asked ${H.s.asked}`);
  await use('hotel_sobe'); g.step(20); await shot('h_corredor');
  const O = (await import('../pve/vilaInteriors.js')).INTERIORS.hotel_alto.origin;
  for (const id of ['101', '102', '103']) {
    const Q = H.salas.alto.quartos[id];
    p.pos.set(O.x + Q.itens[0].x, 0, 401.0); p.yaw = Math.PI; g.step(25); await shot(`h_${id}a`);
    for (const o of Q.itens) { p.pos.set(O.x + o.x, 0, O.z + o.z); g.step(4); }
    await use(`cama_${id}`); g.step(30); await shot(`h_${id}b`);
  }
  log.push(`quartos ${H.s.rooms}`);
  await use('hotel_desce'); await use('hoteleiro'); await shot('h_bau');
  await use('hotel_sobe');
  return D;
}
export async function noite(opt) {
  const D = await hotel(opt), { v, use, g } = D;
  await use('cama_104'); await D.until(() => v.hotel.night && !v.hotel.busy, 20); g.step(60); await shot('h_noite');
  await D.until(() => v.hotel.bate > 0, 20); g.step(80); await shot('h_bate');
  return D;
}
// foto de câmera livre numa sala: await D.cam('hotel', [x, y, z], [x, y, z], 'nome') (coordenadas da sala)
export async function cam(place, from, to, name, fov = 60) {
  const R = (await import('../pve/vilaInteriors.js')).INTERIORS[place], m = window.__game.match, c = m.world.camera, O = R.origin;
  const keep = [c.position.clone(), c.quaternion.clone(), c.fov];
  c.position.set(O.x + from[0], from[1], O.z + from[2]); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(O.x + to[0], to[1], O.z + to[2]);
  await shot(name);
  c.position.copy(keep[0]); c.quaternion.copy(keep[1]); c.fov = keep[2]; c.updateProjectionMatrix();
}
// abre a porta à noite e fotografa cada plano da cena; deixa a luta começar
export async function carente(opt) {
  const D = await noite(opt), { v, use, g, m, log } = D;
  await use('porta_104');
  const cut = m.dialogue;
  for (let n = 0; n < 5 && m.dialogue === cut; n++) {
    g.step(22); await shot(`k_${n}a`, 640); g.step(80); await shot(`k_${n}b`, 640);
    for (let k = 0; k < 200 && m.dialogue === cut && cut.box.i === n; k++) { g.step(1); if (k % 8 === 0) cut.box.next?.(); }
    await wait(0);
  }
  for (let i = 0; i < 40 && !v.hotel.fight?.boss; i++) { g.step(6); await wait(0); }
  log.push(`luta: ${!!v.hotel.fight?.boss} hp ${v.hotel.fight?.boss?.hp}`);
  g.step(50); await shot('k_luta');
  return D;
}
// foto de câmera livre numa sala: await D.cam('hotel', [x, y, z], [x, y, z], 'nome') (coordenadas da sala)
// cada golpe do Carente, forçado e fotografado no meio e no fim; depois a vitória ou a derrota
export async function golpes(lista = ['ferrao', 'chicote', 'rasteira', 'salto', 'bracos', 'mamae']) {
  const { v, g, m, p, log } = window.__d, F = v.hotel.fight, B = F.boss, O = (await import('../pve/vilaInteriors.js')).INTERIORS.hotel.origin;
  for (const k of lista) {
    F.stopMove(); F.small && F.forma(false);
    p.health = p.maxHealth; p.invuln = 0; p.setState('idle'); p.vel.set(0, 0, 0);
    B.pos.set(O.x - 3, 0, O.z + 0.5); p.pos.set(O.x + (k === 'bracos' ? -0.6 : 2), 0, O.z + 0.5);
    F.last = k; F.begin(F[k](p));
    const hp = p.health, bh = B.hp;
    let n = 0, t = 0;
    while (F.move && t < 12) { g.step(3); t += 0.05; if (t > [0.6, 1.1, 1.9, 3.2][n]) await cam('hotel', [1, 3.4, 6], [-1.4, 1, 0.3], `g_${k}${n++}`, 68); if (Math.round(t * 20) % 20 === 0) await wait(0); }
    log.push(`${k}: ${t.toFixed(1)} s · dano ${Math.round(((hp - p.health) / p.maxHealth) * 100)}% · ele ${Math.round(B.hp - bh)} · ${p.state}`);
  }
  return log;
}
// os finais da luta e da noite: 'vence' (com Energia no meio), 'perde', 'cama'
export async function final(kind) {
  const { v, g, m, p, log, use } = window.__d, H = v.hotel, F = H.fight, step = async (n) => { for (let i = 0; i < n; i++) { if (m.pveHud.choice) m.pveHud.pick(); g.step(6); if (i % 10 === 0) await wait(0); } };
  if (kind === 'cama') { await use('cama_104'); await step(60); } else if (kind === 'perde') {
    p.health = 1; p.invuln = 0; const B = F.boss; F.golpes.hurt(p, 0.5, { sure: true }); await step(12); log.push(`caiu ${p.state} fase ${m.phase}`); await step(60);
  } else {
    const B = F.boss; p.invuln = 99;
    B.hp = F.max * 0.45; await step(2); B.hitBy(p, 1, { kind: 'melee' }); log.push(`regen ${F.regen} cauter ${!!F.cauterized}`);
    const a = B.hp; F.quiet = 0; F.feche(1); log.push(`em 1 s: +${Math.round(B.hp - a)}`);
    B.hitBy(p, 1, { kind: 'ability', element: 'energia' }); const b = B.hp; F.quiet = 0; F.feche(1); log.push(`com Energia: +${Math.round(B.hp - b)} ${F.cauterized}`);
    F.stopMove(); F.begin(F.abraco(p)); await step(2); log.push(`preso ${p.state}`); B.hitBy(m.thiago || p, 1, { kind: 'ability', element: 'energia' }); await step(2); log.push(`solto ${p.state}`);
    B.hp = 1; B.hitBy(p, 50, { kind: 'melee' }); await step(8); await shot('f_vence'); await step(60);
  }
  log.push(`${kind}: ${JSON.stringify(H.s)} noite ${H.night} luta ${!!H.fight} fase ${m.phase} vida ${Math.round(p.health / p.maxHealth * 100)}% ${p.state} baus ${m.pickups.filter((q) => q.group && !q.opened).length} inimigos ${m.copias.length} tarefas ${v.tasks.tasks.filter((t) => t.done).map((t) => t.id)}`);
  await shot(`f_${kind}_fim`);
  if (kind !== 'perde') await use('hotel_desce');
  await use('hoteleiro', `f_${kind}_fala`); log.push(`saida ${v.talkers().some((n) => n.id === 'hotel_saida')}`);
  return log;
}
// em dupla: um deitado espera o outro; um caído não acaba a luta; os dois, sim
export async function dupla() {
  const D = await noite({ coop: { charId: 'aguiar', team: [] } }), { v, g, m, log, use } = D, H = v.hotel, [a, b] = m.players;
  const step = async (n) => { for (let i = 0; i < n; i++) { if (m.pveHud.choice) m.pveHud.pick(); g.step(6); if (i % 10 === 0) await wait(0); } };
  log.push(`acordam ${a.pos.x.toFixed(1)} e ${b.pos.x.toFixed(1)}`); await shot('d_noite');
  H.deita(0); await step(20); log.push(`um deitado: noite ${H.night}`); H.abed.clear();
  await use('porta_105');
  const cut = m.dialogue; for (let k = 0; k < 400 && m.dialogue; k++) { g.step(2); if (k % 6 === 0 && cut.box.i < cut.box.lines.length) cut.box.next(); if (k % 20 === 0) await wait(0); }
  await step(20); log.push(`luta ${!!H.fight?.boss} hp ${Math.round(H.fight?.boss?.hp)}`); await shot('d_luta');
  a.health = 1; a.invuln = 0; H.fight.golpes.hurt(a, 0.5, { sure: true }); await step(10); log.push(`um caído: ${a.state} luta ${!!H.fight?.boss}`);
  b.health = 1; b.invuln = 0; H.fight.golpes.hurt(b, 0.5, { sure: true }); await step(80);
  log.push(`os dois: ${a.state} ${b.state} fase ${m.phase} luta ${!!H.fight} vidas ${Math.round(a.health / a.maxHealth * 100)} ${Math.round(b.health / b.maxHealth * 100)} em ${a.pos.x.toFixed(0)} ${b.pos.x.toFixed(0)}`);
  await shot('d_fim');
  return log;
}

// A CÂMERA DAS CELAS em dupla: uma foto por cena; `cheia` = tela inteira com o plano da cela
export async function celas(opt = { coop: { charId: 'liz_iniciacao', team: [] } }) {
  const K = await boca('celas', opt), { m, A } = K, log = [];
  await wait(3000);
  const poe = (x, z, yaw) => { K.at(x, z, yaw); const q = m.player2, p = m.player; if (q) { q.pos.set(p.pos.x + (x > 0 ? 0.9 : -0.9), 0, p.pos.z - 0.9); q.yaw = yaw; m.views[1].rig.update(0, [q], true); } };
  const ve = async (nome) => { K.step(10); log.push(`${nome}: ${m.scene || 'sem cena'} · cheia ${!!m.talkShot}`); await shot(`cel_${nome}`); };
  const fecha = () => { for (let i = 0; i < 30 && m.dialogue; i++) { m.dialogue.close(); K.step(5); if (m.scene === 'santo_berco_cela_kenan_volta') break; } };
  poe(-5, 5, -Math.PI / 2); A.forceBars(0); for (let i = 0; i < 20 && !m.dialogue; i++) K.step(5); await ve('vazia'); fecha();
  poe(-4.4, -12, -Math.PI / 2); A.forceBars(4); for (let i = 0; i < 20 && !m.dialogue; i++) K.step(5); await ve('ataque'); fecha();
  A.hug = null; A.vanish(A.folk[4]); // sem o abraço no caminho da próxima
  A.openCell(5); poe(4.6, -12, Math.PI / 2); m.talkTo(A.talkItems[5], m.views[0]); await ve('kenan');
  fecha(); await ve('volta'); m.dialogue?.close(); K.step(20); await ve('depois');
  log.push(`Kenan ${!!A.kenan} · ${A.stage}`);
  return log;
}

// A VISÃO BRANCA DAS FALAS: a cena do coração com a marca em `who`. Fotos antes, durante e depois; `k` = o quanto está branco
export async function branco({ who = 'p1', coop = null } = {}) {
  lockSave();
  for (let i = 0; i < 90 && !window.__game?.isBooted?.(); i++) await wait(400);
  const K = await (await import('./santoBerco.js')).photo('cargas', { who, coop }), { m, A } = K, log = [], nome = `${who}${coop ? '_dupla' : ''}`;
  const ve = async (q) => { for (let i = 0; i < 14; i++) { m.render(); await wait(60); } await shot(`br_${nome}_${q}`); log.push(`${q}: fala ${m.scene || '-'} · branco ${(m.sight?.k || 0).toFixed(2)}`); };
  K.at(0, -24, Math.PI); if (m.player2) { m.player2.pos.set(m.player.pos.x + 1.4, 0, m.player.pos.z + 1); m.player2.yaw = Math.PI; m.views[1].rig.update(0, [m.player2], true); }
  await ve('antes');
  m.playSceneById('santo_berco_caverna_coracao'); K.step(10); await ve('fala'); for (let i = 0; i < 9 && m.dialogue; i++) { m.dialogue.close(); K.step(5); }
  m.playSceneById('santo_berco_cela_kenan_volta', null, A.cellShot(5)); K.step(10); await ve('plano'); for (let i = 0; i < 9 && m.dialogue; i++) { m.dialogue.close(); K.step(5); }
  m.render(); await shot(`br_${nome}_logo`); log.push(`logo depois: branco ${(m.sight?.k || 0).toFixed(2)}`);
  return log;
}

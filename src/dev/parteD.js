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
    p.pos.set(n.pos.x + 0.5, n.pos.y, n.pos.z + 0.9);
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

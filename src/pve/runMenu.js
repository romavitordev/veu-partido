// OUTRO LADO — O MENU DA TENTATIVA no Select/Back (Tab no teclado). Pedido do dono, 2026-12-06: "Pode ter um menu para
// ver quais habilidades você está na partida, com o botão back/select do controle, assim como no Vampire Survivors,
// mostraria um mapa de quais salas você já passou, sem mostrar o que tem nas próximas e teria como escolher entre a
// opção mapa ou Diário de Deus, onde fica as fusões que podem ser feitas com a receita (apenas as descobertas) e as que
// você está usando no momento".
// Três abas (LB/RB, ◀ ▶ ou clique): BUILD (as melhorias e cartas do kit desta tentativa, com o nível de cada uma),
// MAPA (a planta vista de cima SÓ das salas já atravessadas, na ordem, com a sala atual acesa; as portas que ainda não
// foram abertas não aparecem) e DIÁRIO DE DEUS (as fusões em uso, as já descobertas com a receita e o que a build tem de
// cada ingrediente; a nunca achada fica "???", como na tela de Descobertas).
// O jogo fica PAUSADO enquanto a tela está aberta (main.js abre como a pausa). Devolve 'back'.
import { FUSIONS, getUpgrade, countOf, fusionProgress, isKit, isFusion, isRelic } from './upgrades.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const RUN_TABS = [
  { id: 'build', label: 'BUILD' },
  { id: 'map', label: 'MAPA' },
  { id: 'diary', label: 'DIÁRIO DE DEUS' },
];

// a build da tentativa: cada melhoria uma vez, com o nível (quantas vezes foi escolhida)
export function runBuild(picks = []) {
  const seen = new Map();
  for (const id of picks) {
    const u = getUpgrade(id);
    if (!u) continue;
    seen.set(id, { u, lv: countOf(picks, id) });
  }
  const all = [...seen.values()];
  return {
    fusion: all.filter((x) => isFusion(x.u.id)),
    relic: all.filter((x) => isRelic(x.u.id)),
    kit: all.filter((x) => isKit(x.u.id)),
    passive: all.filter((x) => !isFusion(x.u.id) && !isRelic(x.u.id) && !isKit(x.u.id)),
  };
}

// a PLANTA das salas já visitadas (só elas): os retângulos de cada sala, do andar onde o jogador está, em SVG.
// visited: ids na ordem; current: a sala atual; modules: D.modules. Devolve '' quando a fase não tem salas (ondas).
export function mapSvg(modules = {}, visited = [], current = null) {
  const cur = modules[current];
  const floor = cur ? cur.floor || 0 : 0;
  const rooms = [...new Set(visited)].map((id) => ({ id, M: modules[id] })).filter((r) => r.M && Array.isArray(r.M.rects) && r.M.rects.length);
  const here = rooms.filter((r) => (r.M.floor || 0) === floor);
  if (!here.length) return '';
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const r of here) for (const q of r.M.rects) { x0 = Math.min(x0, q.minX); x1 = Math.max(x1, q.maxX); z0 = Math.min(z0, q.minZ); z1 = Math.max(z1, q.maxZ); }
  const pad = 2;
  x0 -= pad; z0 -= pad; x1 += pad; z1 += pad;
  const w = x1 - x0;
  const h = z1 - z0;
  const cx = (q) => (q.minX + q.maxX) / 2;
  const cz = (q) => (q.minZ + q.maxZ) / 2;
  const order = visited.filter((id) => here.some((r) => r.id === id));
  // o caminho: do centro de uma sala ao da seguinte, na ordem em que foram atravessadas
  const pts = order.map((id) => modules[id].rects[0]).map((q) => `${cx(q).toFixed(2)},${cz(q).toFixed(2)}`).join(' ');
  const fs = Math.max(0.9, Math.min(w, h) / 22);
  const body = here.map((r) => {
    const on = r.id === current;
    const rects = r.M.rects.map((q) => `<rect x="${q.minX}" y="${q.minZ}" width="${q.maxX - q.minX}" height="${q.maxZ - q.minZ}" rx="0.4" class="rm-room ${on ? 'on' : ''} k-${esc(r.M.kind || 'fight')}"/>`).join('');
    const big = r.M.rects.reduce((a, q) => ((q.maxX - q.minX) * (q.maxZ - q.minZ) > (a.maxX - a.minX) * (a.maxZ - a.minZ) ? q : a), r.M.rects[0]);
    const n = order.indexOf(r.id) + 1;
    const name = r.M.title ? `<text x="${cx(big)}" y="${cz(big) + fs * 1.1}" class="rm-name">${esc(r.M.title)}</text>` : '';
    return `${rects}<text x="${cx(big)}" y="${cz(big) - fs * 0.25}" class="rm-num">${n}</text>${name}`;
  }).join('');
  return `<svg class="rm-svg" viewBox="${x0} ${z0} ${w} ${h}" preserveAspectRatio="xMidYMid meet" style="--fs:${fs.toFixed(2)}px;--fn:${(fs * 0.72).toFixed(2)}px">${body}${order.length > 1 ? `<polyline points="${pts}" class="rm-path"/>` : ''}</svg>`;
}

export class PveRunMenu {
  // dungeon: o Dungeon (run.picks, visited, modId, D.modules, profile.discovered); owner: quem abriu (só ele navega)
  constructor(root, { audio, dungeon, owner = 0, tab = 'build' }) {
    this.audio = audio;
    this.d = dungeon;
    this.owner = owner;
    this.tab = Math.max(0, RUN_TABS.findIndex((t) => t.id === tab));
    const el = document.createElement('div');
    el.className = 'screen pve-runmenu';
    el.innerHTML = `
      <div class="rm-wrap">
        <header><small>OUTRO LADO · ${esc(dungeon?.D?.name || 'tentativa')}</small>
          <nav>${RUN_TABS.map((t, i) => `<button data-t="${i}">${t.label}</button>`).join('')}</nav></header>
        <section class="rm-body"></section>
        <p class="rm-tip">LB / RB ou ◀ ▶ trocam a aba · Select, B/○ ou Esc voltam para a luta (o jogo fica pausado aqui)</p>
      </div>`;
    root.appendChild(el);
    this.el = el;
    el.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => { this.tab = Number(b.dataset.t); this.audio?.play('select'); this.render(); }));
    el.addEventListener('click', (e) => { if (e.target === el) this.clicked = 'back'; });
    this.render();
  }

  get picks() { return (this.d && this.d.run && this.d.run.picks) || []; }
  get known() { return (this.d && this.d.profile && this.d.profile.discovered) || []; }

  buildHtml() {
    const b = runBuild(this.picks);
    const row = (x) => `<div class="rm-up ${isFusion(x.u.id) ? 'fus' : isRelic(x.u.id) ? 'rel' : isKit(x.u.id) ? 'kit' : ''}"><i>${esc(x.u.icon || '◆')}</i><div><b>${esc(x.u.name)}${x.u.max > 1 ? ` <em>nv ${Math.min(x.lv, x.u.max)}/${x.u.max}</em>` : ''}</b>${x.u.who ? `<small>${esc(x.u.who)}</small>` : ''}<p>${esc(x.u.desc || '')}</p></div></div>`;
    const sec = (title, list, empty) => `<h3>${title} <span>${list.length}</span></h3>${list.length ? `<div class="rm-grid">${list.map(row).join('')}</div>` : `<p class="rm-empty">${empty}</p>`}`;
    const r = this.d && this.d.run;
    const head = r ? `<p class="rm-stat">Nível <b>${r.level || 1}</b> · profundidade <b>${r.depth || 1}</b> · ${esc((this.d.diff && this.d.diff.label) || '')}</p>` : '';
    return head
      + sec('FUSÕES EM USO', b.fusion, 'Nenhuma ainda: veja no Diário de Deus o que falta para a próxima.')
      + sec('MELHORIAS', b.passive, 'Nenhuma: suba de nível para escolher.')
      + sec('HABILIDADES DO KIT', b.kit, 'Nenhuma carta do kit nesta tentativa.')
      + (b.relic.length ? sec('ACHADOS DA FASE', b.relic, '') : '');
  }

  mapHtml() {
    const d = this.d;
    const svg = d && d.D ? mapSvg(d.D.modules, d.visited || [], d.modId) : '';
    if (!svg) return '<p class="rm-empty">Esta fase não tem salas: é uma arena aberta. Não há mapa para desenhar.</p>';
    const M = d.D.modules[d.modId];
    const floors = new Set((d.visited || []).map((id) => (d.D.modules[id] || {}).floor || 0));
    return `<div class="rm-map">${svg}</div>
      <p class="rm-stat">Você está em <b>${esc((M && M.title) || 'uma sala')}</b>${floors.size > 1 ? ` · andar ${((M && M.floor) || 0) + 1} (o mapa mostra o andar de agora)` : ''} · <b>${d.step || 0}</b> ${d.step === 1 ? 'sala atravessada' : 'salas atravessadas'}</p>
      <p class="rm-tip">Só aparecem as salas por onde você já passou, numeradas na ordem. O que há atrás das portas fechadas continua escondido.</p>`;
  }

  diaryHtml() {
    const picks = this.picks;
    const known = this.known;
    const using = FUSIONS.filter((f) => picks.includes(f.id));
    const prog = new Map(fusionProgress(picks, known).map((p) => [p.f.id, p]));
    const card = (f) => {
      const on = picks.includes(f.id);
      const ok = on || known.includes(f.id);
      if (!ok) return '<div class="rm-fus locked"><i>?</i><div><b>???</b><p>Receita secreta: junte as melhorias certas e um baú revela.</p></div></div>';
      const needs = (f.evolve && f.evolve.needs) || f.needs || [];
      const p = prog.get(f.id);
      const parts = needs.map(([id, need]) => {
        const u = getUpgrade(id);
        const have = Math.min(need, countOf(picks, id));
        return `<span class="${on || have >= need ? 'got' : have ? 'half' : ''}">${esc(u ? u.name : id)}${need > 1 ? ` ${on ? need : have}/${need}` : ''}</span>`;
      }).join('<em>+</em>');
      const tag = on ? '<u class="use">EM USO</u>' : p && p.ready ? '<u class="ready">PRONTA · abra um baú</u>' : '';
      return `<div class="rm-fus ${on ? 'on' : ''}"><i>${esc(f.icon)}</i><div><b>${esc(f.name)} ${tag}</b><p>${esc(f.desc || '')}</p><div class="rm-rec">${parts}</div></div></div>`;
    };
    const found = FUSIONS.filter((f) => known.includes(f.id) || picks.includes(f.id)).length;
    // em uso primeiro, depois as mais perto de ficar prontas, depois as outras descobertas, e as secretas por último
    const rank = (f) => (picks.includes(f.id) ? 0 : prog.has(f.id) ? 1 + prog.get(f.id).missing / 100 : known.includes(f.id) ? 2 : 3);
    const list = [...FUSIONS].sort((a, b) => rank(a) - rank(b));
    const open = list.filter((f) => rank(f) < 3);
    const secret = FUSIONS.length - open.length;
    return `<p class="rm-stat"><b>${using.length}</b> em uso · <b>${found}/${FUSIONS.length}</b> descobertas</p>${open.length ? `<div class="rm-grid diary">${open.map(card).join('')}</div>` : '<p class="rm-empty">Nenhuma fusão descoberta ainda.</p>'}${secret ? `<p class="rm-secret">? × ${secret} — ${secret === 1 ? 'uma fusão ainda secreta' : `${secret} fusões ainda secretas`}: junte as melhorias certas numa tentativa e um baú revela a receita.</p>` : ''}`;
  }

  render() {
    this.el.querySelectorAll('nav button').forEach((b, i) => b.classList.toggle('on', i === this.tab));
    const id = RUN_TABS[this.tab].id;
    const body = this.el.querySelector('.rm-body');
    body.innerHTML = id === 'map' ? this.mapHtml() : id === 'diary' ? this.diaryHtml() : this.buildHtml();
    body.scrollTop = 0;
  }

  update(input) {
    if (this.clicked) { const k = this.clicked; this.clicked = null; this.audio?.play('select'); return k; }
    const p = input.players[this.owner] || input.players[0];
    const h = p.humanPressed || {};
    let t = this.tab;
    if (p.menu.right || p.pressed.pageR) t = (t + 1) % RUN_TABS.length;
    if (p.menu.left || p.pressed.pageL) t = (t + RUN_TABS.length - 1) % RUN_TABS.length;
    if (t !== this.tab) { this.tab = t; this.audio?.play('select'); this.render(); }
    const body = this.el.querySelector('.rm-body');
    if (p.menu.down) body.scrollTop += 90;
    if (p.menu.up) body.scrollTop -= 90;
    if (p.pressed.select || h.select || p.pressed.physical || p.pressed.start || input.keyPressedOnce('Escape') || input.keyPressedOnce('Tab')) { this.audio?.play('select'); return 'back'; }
    return null;
  }

  dispose() { this.el.remove(); }
}

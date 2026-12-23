// A tela de CONQUISTAS do Outro Lado (dono, 2026-12-13: "falta a página de conquistas"; refeita no mesmo dia: "está muito
// poluída visualmente"). Menos texto na tela, uma coisa em foco por vez:
//  - FASES: uma TABELA DE MEDALHAS — uma linha por fase, três medalhas (vencida, Difícil, Aniquilação); no pé, as duas
//    conquistas de campanha;
//  - CONQUISTAS: as tarefas das fases e as gerais como MEDALHÕES (ícone + nome curto), em grupos;
//  - à direita, o PAINEL DE DETALHE: só o que está em foco ganha descrição e barra de progresso;
//  - ⚙ DADOS (dono: "troque dados por Conquistas e dentro dessa aba terá a mini aba 'dados'"): o resumo da campanha e
//    BACKUP / REINICIAR / APAGAR (as confirmações seguem no flow.js).
// Feita = dourada; por fazer = apagada; objetivo secreto = "?" na medalha, o nome à vista. As feitas desde a última visita ganham um ponto (NOVA).
// Navegação (skill game-ui-ux): sempre há algo em foco ao abrir; ←↑→↓ andam pela POSIÇÃO na tela (vale para a tabela e
// para a grade); L/R (pageL/pageR), Q/E ou Tab trocam de aba; o mouse foca ao passar.
// Contrato das telas: update() → 'back' | 'backup' | 'restart' | 'wipe' | null; dispose().
import { tl } from '../i18n/index.js';
import { DUNGEONS, DUNGEON_ORDER } from './dungeons.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// a caveira das dificuldades altas (o caractere ☠ não existe na fonte da tela e virava um rabisco)
const SKULL = '<svg viewBox="0 0 20 22" aria-hidden="true"><path fill="currentColor" d="M10 1C5 1 2 4.4 2 8.6c0 2.6 1.2 4.3 2.8 5.3V17c0 .8.6 1.4 1.4 1.4h1v1.6c0 .6.4 1 1 1h.6c.6 0 1-.4 1-1v-1.6h.4V20c0 .6.4 1 1 1h.6c.6 0 1-.4 1-1v-1.6h1c.8 0 1.4-.6 1.4-1.4v-3.1C16.8 12.9 18 11.2 18 8.6 18 4.4 15 1 10 1Zm-3.6 11a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2Zm7.2 0a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2ZM10 13.2l-1.2 2.1h2.4L10 13.2Z"/></svg>';
const iconHtml = (ic) => (ic === 'skull' ? SKULL : ic === 'skull2' ? `<span class="two">${SKULL}${SKULL}</span>` : esc(ic));
const TABS = [{ id: 'fases', label: 'FASES' }, { id: 'outras', label: 'CONQUISTAS' }];
const GROUP_NAME = { tarefas: 'Tarefas das fases', geral: 'Geral' };

export class PveAchievementsScreen {
  // list: evaluate(ctx); seen: as já vistas (ids) ou null; onSeen(ids)
  // dados: { stats: [[rótulo, valor]], canRestart }; tab: 'dados' abre direto nela (voltando do backup/confirmação)
  constructor(root, { audio, list, seen = null, onSeen = null, dados = null, tab = null }) {
    this.audio = audio;
    this.list = list;
    this.byId = Object.fromEntries(list.map((a) => [a.id, a]));
    const done = list.filter((a) => a.done);
    this.fresh = new Set(seen ? done.filter((a) => !seen.includes(a.id)).map((a) => a.id) : []);
    if (onSeen) onSeen(done.map((a) => a.id));
    this.dados = dados;
    const el = document.createElement('div');
    el.className = 'screen pve-hub pve-ach';
    const pct = Math.round((done.length / Math.max(1, list.length)) * 100);
    const tabs = [...TABS, ...(dados ? [{ id: 'dados', label: `⚙ ${tl('DADOS')}`, mini: true }] : [])];
    this.tabIds = tabs.map((t) => t.id);
    el.innerHTML = `
      <div class="ph-wrap">
        <header class="ph-top">
          <div><small>${tl('OUTRO LADO')}</small><h1>${tl('CONQUISTAS')}</h1></div>
          <div class="ach-total"><b>${done.length}<small> / ${list.length}</small></b><i style="--p:${pct}%"></i></div>
        </header>
        <nav class="ach-tabs" role="tablist">${tabs.map((t, i) => `<button role="tab" class="${t.mini ? 'mini' : ''}" data-tab="${i}">${tl(t.label)}${t.mini ? '' : ` <em>${this.countTab(t.id)}</em>`}</button>`).join('')}</nav>
        <div class="ach-body">
          <section class="ach-main"></section>
          <aside class="ach-detail" aria-live="polite"></aside>
        </div>
        <footer class="ph-foot"><span class="ach-hint">${tl('←↑→↓ escolhem · L/R trocam de aba')}</span><span class="ph-sm"><button data-back>${tl('VOLTAR')}</button></span></footer>
      </div>`;
    root.appendChild(el);
    this.el = el;
    this.tabs = [...el.querySelectorAll('[data-tab]')];
    this.tabs.forEach((b, i) => b.addEventListener('click', () => this.setTab(i)));
    el.querySelector('[data-back]').addEventListener('click', () => { this.clicked = 'back'; });
    this.setTab(tab === 'dados' && dados ? this.tabIds.indexOf('dados') : 0, true);
  }

  countTab(id) {
    const L = this.list.filter((a) => (id === 'fases' ? a.group === 'fases' : a.group !== 'fases'));
    return `${L.filter((a) => a.done).length}/${L.length}`;
  }

  medal(a, cls = '') {
    const secret = a.secret && !a.done;
    return `<button class="md ${cls} ${a.done ? 'done' : ''} ${a.tier || ''} ${secret ? 'secret' : ''}" data-ach="${esc(a.id)}" aria-label="${esc(a.name)}${secret ? `, ${tl('objetivo secreto')}` : ''}${a.done ? `, ${tl('feita')}` : ''}"><i>${secret ? '?' : iconHtml(a.icon)}</i>${this.fresh.has(a.id) ? '<s class="dot"></s>' : ''}</button>`;
  }

  setTab(i, quiet = false) {
    this.tab = i;
    if (!quiet) this.audio?.play('select');
    this.tabs.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); });
    const id = this.tabIds[i];
    const main = this.el.querySelector('.ach-main');
    const detail = this.el.querySelector('.ach-detail');
    this.el.classList.toggle('is-data', id === 'dados');
    if (id === 'fases') {
      const head = `<div class="ft-row ft-head"><span></span><b>${tl('VENCIDA')}</b><b>${tl('DIFÍCIL')}</b><b>${tl('ANIQUILAÇÃO')}</b></div>`;
      const rows = DUNGEON_ORDER.map((ph) => {
        const D = DUNGEONS[ph];
        const [w, h, n] = ['win', 'hard', 'anni'].map((k) => this.byId[`${k}:${ph}`]);
        return `<div class="ft-row ${w.done ? '' : 'todo'}"><span class="ft-name">${esc(D.cardName || D.place)}</span>${this.medal(w)}${this.medal(h)}${this.medal(n)}</div>`;
      }).join('');
      const meta = ['all_phases', 'all_anni'].map((k) => this.byId[k]).filter(Boolean);
      main.innerHTML = `<div class="ft">${head}${rows}</div><div class="ach-meta">${meta.map((a) => `<div class="mt">${this.medal(a, 'sm')}<span>${esc(a.name)}</span></div>`).join('')}</div>`;
    } else if (id === 'outras') {
      main.innerHTML = ['tarefas', 'geral'].map((g) => {
        const L = this.list.filter((a) => a.group === g);
        return `<h3>${tl(GROUP_NAME[g])} <em>${L.filter((a) => a.done).length}/${L.length}</em></h3><div class="mg">${L.map((a) => `<div class="mc">${this.medal(a)}<span>${esc(a.name)}</span></div>`).join('')}</div>`;
      }).join('');
    } else {
      const D = this.dados;
      main.innerHTML = `<div class="ach-acts">
          <button data-act="backup"><b>⇩ ${tl('BACKUP')}</b><small>${tl('Exportar o progresso para um arquivo, ou importar um backup salvo.')}</small></button>
          <button data-act="restart" ${D.canRestart ? '' : 'disabled'}><b>↺ ${tl('REINICIAR CAMPANHA')}</b><small>${tl('Zera profundidade, chefes, mortes e a tentativa. Moedas, personagens e melhorias ficam.')}</small></button>
          <button data-act="wipe" class="danger"><b>✕ ${tl('APAGAR TUDO')}</b><small>${tl('Apaga TODO o progresso do Outro Lado. Pede confirmação.')}</small></button>
        </div>`;
      detail.innerHTML = `<small class="dt-k">${tl('A CAMPANHA')}</small><dl>${D.stats.map(([k, v]) => `<div><dt>${esc(tl(k))}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
    }
    // os focáveis desta aba: as medalhas ou as ações dos DADOS
    this.cells = [...main.querySelectorAll(id === 'dados' ? '[data-act]' : '[data-ach]')];
    this.cells.forEach((b, k) => {
      b.addEventListener('mouseenter', () => this.focus(k, true));
      b.addEventListener('click', () => {
        if (b.dataset.act) { if (!b.disabled) this.clicked = b.dataset.act; else this.audio?.play('denied'); } else this.focus(k);
      });
    });
    // abre na primeira NOVA, senão na primeira por fazer, senão na primeira
    let k0 = this.cells.findIndex((b) => b.dataset.ach && this.fresh.has(b.dataset.ach));
    if (k0 < 0) k0 = this.cells.findIndex((b) => b.dataset.ach && !this.byId[b.dataset.ach].done);
    this.k = -1;
    this.focus(Math.max(0, k0), true);
  }

  focus(k, quiet = false) {
    if (!this.cells.length) return;
    if (!quiet && k !== this.k) this.audio?.play('select');
    this.k = k;
    this.cells.forEach((b, j) => b.classList.toggle('on', j === k));
    const b = this.cells[k];
    b.scrollIntoView?.({ block: 'nearest' });
    if (!b.dataset.ach) return; // DADOS: o painel é o resumo da campanha
    const a = this.byId[b.dataset.ach];
    const secret = a.secret && !a.done;
    const p = a.progress && !a.done && !secret && a.progress.max > 0 ? a.progress : null;
    this.el.querySelector('.ach-detail').innerHTML = `
      <div class="dt-ic ${a.done ? 'done' : ''} ${a.tier || ''}">${secret ? '?' : iconHtml(a.icon)}</div>
      <small class="dt-k ${a.done ? 'ok' : secret ? 'sec' : ''}">${a.done ? tl(this.fresh.has(a.id) ? 'NOVA · FEITA' : 'FEITA') : tl(secret ? 'OBJETIVO SECRETO' : 'POR FAZER')}</small>
      <h2>${esc(a.name)}</h2>
      <p>${secret ? tl('O nome é a única pista. Descubra jogando.') : esc(a.desc)}</p>
      ${p ? `<div class="dt-bar"><i style="width:${(p.cur / p.max) * 100}%"></i></div><small class="dt-n">${p.cur} / ${p.max}</small>` : ''}`;
  }

  // anda pela posição na tela: o mais perto na direção (serve para a tabela e para a grade)
  move(dx, dy) {
    const r0 = this.cells[this.k].getBoundingClientRect();
    const cx = r0.left + r0.width / 2;
    const cy = r0.top + r0.height / 2;
    let best = -1;
    let bd = Infinity;
    this.cells.forEach((b, j) => {
      if (j === this.k) return;
      const r = b.getBoundingClientRect();
      const ddx = r.left + r.width / 2 - cx;
      const ddy = r.top + r.height / 2 - cy;
      const along = dx ? ddx * dx : ddy * dy;
      if (along <= 4) return;
      const d = along + (dx ? Math.abs(ddy) : Math.abs(ddx)) * 2.5;
      if (d < bd) { bd = d; best = j; }
    });
    if (best >= 0) this.focus(best);
  }

  update(input) {
    if (this.clicked) { const k = this.clicked; this.clicked = null; this.audio?.play(k === 'back' ? 'select' : 'confirm'); return k; }
    const p = input.players[0];
    const m = p.menu;
    if (m.left) this.move(-1, 0);
    if (m.right) this.move(1, 0);
    if (m.up) this.move(0, -1);
    if (m.down) this.move(0, 1);
    const n = this.tabs.length;
    if (p.pressed.pageL || input.keyPressedOnce('KeyQ')) this.setTab((this.tab + n - 1) % n);
    if (p.pressed.pageR || input.keyPressedOnce('KeyE') || input.keyPressedOnce('Tab')) this.setTab((this.tab + 1) % n);
    if ((p.pressed.jump || input.keyPressedOnce('Enter')) && this.tabIds[this.tab] === 'dados') {
      const b = this.cells[this.k];
      if (b.disabled) { this.audio?.play('denied'); return null; }
      this.audio?.play('confirm');
      return b.dataset.act;
    }
    if (p.pressed.physical || input.keyPressedOnce('Escape')) { this.audio?.play('select'); return 'back'; }
    return null;
  }

  dispose() { this.el.remove(); }
}

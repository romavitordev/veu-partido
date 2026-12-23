// OUTRO LADO — DESCOBERTAS (pedido do dono, 2026-11-16: "essas fusões de poderes encontrados nas partidas que deveria ter
// uma tela separada pra todos descobertos. Assim como no Vampire Survivors"): a coleção das FUSÕES (upgrades.js FUSIONS)
// e, desde 2026-11-20, dos ACHADOS DAS FASES (RELICS: "mais variedade de melhorias que posso descobrir nas fases").
// A descoberta mostra o ícone, o nome, o efeito e a receita (ou a fase); a que falta mostra "???". O achado que falta
// mostra a fase; a FUSÃO que falta não mostra a receita (dono, 2026-11-21: "só deve mostrar das quais você já
// aprendeu") — ela vem do baú como surpresa, e só depois a receita fica à mostra aqui e na fase.
// Devolve 'back'.
import { tl } from '../i18n/index.js';
import { FUSIONS, RELICS, getUpgrade, RARITY } from './upgrades.js';
import { PVE_DIFFICULTIES } from './dungeons.js';
import { DUNGEONS } from './dungeons.js';
import { hoverIndex } from '../ui/hover.js';

const COLS = 6;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function recipeText(f) {
  return f.needs.map(([id, lv]) => `${getUpgrade(id).name}${lv > 1 ? ` ${tl('no nível {n}', { n: lv })}` : ''}`).join(' + ');
}

// a fase ainda VELADA (não liberada) não entrega o nome aqui também
const VEILED = 'uma fase além do Véu';
let phaseOpen = () => true;
const phaseName = (r) => {
  const D = DUNGEONS[r.phase];
  if (!phaseOpen(r.phase)) return tl(VEILED);
  return D ? D.cardName || D.place : r.phase;
};

// as duas seções, uma embaixo da outra; cada item sabe a linha e a coluna (a navegação pelo controle usa isso)
const SECTIONS = [
  { id: 'fus', title: 'FUSÕES', items: FUSIONS },
  { id: 'rel', title: 'ACHADOS DAS FASES', items: RELICS },
];
const ITEMS = [];
{
  let row = 0;
  for (const sec of SECTIONS) {
    sec.items.forEach((u, i) => ITEMS.push({ u, sec: sec.id, row: row + Math.floor(i / COLS), col: i % COLS }));
    row += Math.ceil(sec.items.length / COLS);
  }
}

export class PveFusionScreen {
  // seen: as descobertas que o jogador JÁ VIU nesta tela (v6.1.0, a etiqueta NOVO — pedido da revisão pós-lançamento).
  // As que ainda não viu ganham NOVO; ao abrir, onSeen(lista) guarda todas como vistas (a etiqueta aparece só desta vez)
  constructor(root, { audio, discovered = [], seen = null, onSeen = null, phaseOpen: open = null }) {
    phaseOpen = open || (() => true);
    this.audio = audio;
    this.found = new Set(discovered);
    // save antigo (sem a lista de vistas): nada vira NOVO de uma vez — tudo o que já tinha conta como visto
    const seenSet = new Set(seen || discovered);
    this.fresh = new Set(discovered.filter((id) => !seenSet.has(id)));
    if (onSeen) onSeen([...discovered]);
    this.index = 0;
    const el = document.createElement('div');
    el.className = 'screen pve-found';
    const nf = FUSIONS.filter((f) => this.found.has(f.id)).length;
    const nr = RELICS.filter((r) => this.found.has(r.id)).length;
    let k = 0;
    const grid = (sec) => `<h3>${tl(sec.title)} <span>${sec.items.filter((u) => this.found.has(u.id)).length}/${sec.items.length}</span></h3>
      <div class="pf-grid">${sec.items.map((u) => {
        const ok = this.found.has(u.id);
        // a PISTA em cada quadrado: a receita da fusão JÁ DESCOBERTA (a nunca achada fica em segredo) ou a fase (achado)
        const clue = sec.id === 'fus' ? (ok ? u.needs.map(([id, lv]) => `${esc(getUpgrade(id).name)}${lv > 1 ? ` ${lv}` : ''}`).join(' + ') : tl('receita secreta')) : esc(phaseName(u));
        const nu = ok && this.fresh.has(u.id) ? `<em class="pf-new">${tl('NOVO')}</em>` : '';
        // a RARIDADE (v6.9.0): a cor do filete e o nome dela — aparece mesmo antes de achar (o lendário fica de isca)
        const R = RARITY[u.rarity] || RARITY.comum;
        return `<div class="pf-tile ${sec.id} ${ok ? 'ok' : ''} r-${u.rarity || 'comum'}" style="--rc:${R.color}" data-i="${k++}">${nu}<u class="pf-rar">${R.label}</u><i>${ok ? u.icon : '?'}</i><b>${ok ? esc(u.name) : '???'}</b><small>${clue}</small></div>`;
      }).join('')}</div>`;
    el.innerHTML = `
      <div class="pf-wrap">
        <header><small>${tl('OUTRO LADO')}</small><h2>${tl('DESCOBERTAS')}</h2><span>${tl('{a}/{b} fusões · {c}/{d} achados', { a: nf, b: FUSIONS.length, c: nr, d: RELICS.length })}</span></header>
        <div class="pf-list">${SECTIONS.map(grid).join('')}</div>
        <div class="pf-info"><i></i><div><b></b><p></p><small></small></div></div>
        <p class="pf-tip">${tl('FUSÃO: certas melhorias juntas numa tentativa fazem um baú trazer uma fusão. Descubra cada uma e a receita passa a aparecer aqui e nas cartas de nível. ACHADO: cada fase esconde três nos baús dela (Treb Ciach guarda mais dois nas dificuldades altas). A cor é a RARIDADE: Comum, Incomum, Rara, Épica e Lendária — quanto mais rara, menos sai.')}</p>
        <div class="pf-btns"><button data-i="back">${tl('VOLTAR')}</button></div>
      </div>`;
    root.appendChild(el);
    this.el = el;
    el.querySelectorAll('.pf-tile').forEach((t) => t.addEventListener('click', () => { this.index = Number(t.dataset.i); this.audio?.play('select'); this.render(); }));
    el.querySelectorAll('.pf-tile').forEach((t) => hoverIndex(this, t, Number(t.dataset.i)));
    el.querySelector('[data-i="back"]').addEventListener('click', () => { this.clicked = 'back'; });
    this.render();
  }

  render() {
    this.el.querySelectorAll('.pf-tile').forEach((t, i) => t.classList.toggle('on', i === this.index));
    const it = ITEMS[this.index];
    const u = it.u;
    const ok = this.found.has(u.id);
    const info = this.el.querySelector('.pf-info');
    info.classList.toggle('locked', !ok);
    info.classList.toggle('rel', it.sec === 'rel');
    info.querySelector('i').textContent = ok ? u.icon : '?';
    info.querySelector('b').textContent = ok ? u.name : '???';
    if (it.sec === 'fus') {
      info.querySelector('p').textContent = ok ? u.desc : tl('Ainda não descoberta. Junte as melhorias certas numa tentativa e um baú traz a fusão; descoberta, a receita aparece aqui.');
      info.querySelector('small').textContent = ok ? tl('Épica · Receita: {x} (as duas nas cartas de nível; depois, abra um baú)', { x: recipeText(u) }) : tl('Receita: ???');
    } else {
      info.querySelector('p').textContent = ok ? u.desc : tl('Ainda não achado. Não sai nas cartas de nível: cada baú aberto nesta fase tem uma chance de trazê-lo (um achado por baú).');
      const R = RARITY[u.rarity] || RARITY.comum;
      const min = u.minDiff ? ` · ${tl('só do {x} para cima', { x: PVE_DIFFICULTIES[u.minDiff].label })}` : '';
      info.querySelector('small').textContent = `${R.label} · ${tl('Fase: {x} · sai dos baús dela', { x: phaseName(u) })}${min}${u.max > 1 ? ` · ${tl('sobe até o nível {n}', { n: u.max })}` : ''}`;
    }
    const tile = this.el.querySelectorAll('.pf-tile')[this.index];
    if (tile && tile.scrollIntoView) tile.scrollIntoView({ block: 'nearest' });
  }

  // anda pela linha/coluna visual (as seções começam numa linha nova)
  step(dr, dc) {
    const cur = ITEMS[this.index];
    if (dc) {
      const i = this.index + dc;
      return i >= 0 && i < ITEMS.length ? i : this.index;
    }
    const row = cur.row + dr;
    const inRow = ITEMS.map((x, i) => [x, i]).filter(([x]) => x.row === row);
    if (!inRow.length) return this.index;
    let best = inRow[0];
    for (const c of inRow) if (Math.abs(c[0].col - cur.col) < Math.abs(best[0].col - cur.col)) best = c;
    return best[1];
  }

  update(input) {
    if (this.clicked) { const k = this.clicked; this.clicked = null; this.audio?.play('select'); return k; }
    const p = input.players[0];
    let i = this.index;
    if (p.menu.right) i = this.step(0, 1);
    if (p.menu.left) i = this.step(0, -1);
    if (p.menu.down) i = this.step(1, 0);
    if (p.menu.up) i = this.step(-1, 0);
    if (i !== this.index) { this.index = i; this.audio?.play('select'); this.render(); }
    if (p.pressed.physical || p.pressed.jump || input.keyPressedOnce('Escape') || input.keyPressedOnce('Enter')) { this.audio?.play('select'); return 'back'; }
    return null;
  }

  dispose() { this.el.remove(); }
}

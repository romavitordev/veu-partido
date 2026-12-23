// OUTRO LADO — o MENU do modo (pedido do dono, 2026-11-12: "está confuso, não mostra as moedas nem se já jogou; o
// apagar dados está tão à mostra que eu apago para testar; deixe profissional, intuitivo e bonito").
// Em cima: as MOEDAS e o resumo da campanha. No meio: o cartão da TENTATIVA (quem, profundidade, nível, dificuldade) com
// o botão principal (CONTINUAR ou COMEÇAR). Embaixo: LOJA, MELHORIAS e, pequeno no canto, DADOS (backup, reiniciar e
// apagar ficam lá dentro, atrás de confirmação). Devolve: 'continue' | 'new' | 'unlock' | 'tree' | 'found' | 'ach' | 'back' (os DADOS ficam numa mini aba das CONQUISTAS).
import { tl } from '../i18n/index.js';
import { SPIN_PRICE } from './economy.js';
import { hoverIndex } from '../ui/hover.js';
import { ingrSvg, coinSvg } from '../ui/lootIcons.js';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class PveHubScreen {
  // info: { coins, ingredients, attempt: { name, team, p2, depth, level, diff, portrait } | null, campaign, owned, total, warn, treeRanks, spinReady }
  constructor(root, { audio, info }) {
    this.audio = audio;
    const a = info.attempt;
    const c = info.campaign;
    const played = c.runs > 0 || c.bossKills > 0 || c.deaths > 0;
    this.items = a ? ['continue', 'new', 'unlock', 'tree', 'found', 'ach', 'back'] : ['new', 'unlock', 'tree', 'found', 'ach', 'back'];
    this.index = 0;
    const el = document.createElement('div');
    el.className = 'screen pve-hub';
    el.innerHTML = `
      <div class="ph-wrap">
        <header class="ph-top">
          <div><small>${tl('MODO HISTÓRIA')}</small><h1>${tl('OUTRO LADO')}</h1></div>
          <div class="ph-purse"><div class="ph-coins" title="${esc(tl('Moedas do Outro Lado: gacha e loja'))}"><i>${coinSvg()}</i><b>${info.coins}</b><small>${tl('moedas')}</small></div><div class="ph-coins ph-ingr" title="${esc(tl('Ingredientes Ritualísticos: as melhorias da Aghata'))}"><i>${ingrSvg()}</i><b>${info.ingredients || 0}</b><small>${tl('ingredientes')}</small></div></div>
        </header>
        ${info.warn ? `<p class="ph-warn">${info.warn}</p>` : ''}
        <section class="ph-card ${a ? '' : 'empty'}">
          ${a ? `
            ${a.portrait ? `<img src="${a.portrait}" alt="">` : ''}
            <div class="ph-run">
              <small>${tl('TENTATIVA EM ANDAMENTO')}</small>
              <b>${esc(a.name)}</b>
              ${a.team ? `<span>+ ${esc(a.team)} ${tl('(assistências)')}</span>` : ''}${a.p2 ? `<span>P2: ${esc(a.p2)}</span>` : ''}
              <div class="ph-tags"><em>${tl('Profundidade {n}', { n: a.depth })}</em><em>${tl('Nível {n}', { n: a.level })}</em><em class="d">${esc(a.diff)}</em></div>
            </div>
            <button class="ph-main" data-id="continue">${tl('CONTINUAR ▸')}</button>` : `
            <div class="ph-run">
              <small>${tl(played ? 'NENHUMA TENTATIVA EM ANDAMENTO' : 'PRIMEIRA VEZ AQUI?')}</small>
              <b>${tl(played ? 'Pronto para descer de novo?' : 'Entre, sobreviva, derrote o chefe e desça mais fundo.')}</b>
              <span>${tl(played ? 'As moedas, os personagens e as melhorias ficam. A morte só leva a tentativa.' : 'As moedas dos baús e dos chefes compram personagens e melhorias que valem para sempre.')}</span>
            </div>
            <button class="ph-main" data-id="new">${tl('COMEÇAR ▸')}</button>`}
        </section>
        <nav class="ph-grid">
          ${a ? `<button data-id="new"><b>${tl('NOVA TENTATIVA')}</b><small>${tl('abandona a atual')}</small></button>` : ''}
          <button data-id="unlock"><b>${tl('LOJA · GACHA')}</b><small>${tl('{a}/{b} personagens · giro {c}', { a: info.owned, b: info.total, c: `${coinSvg()} ${SPIN_PRICE}` })}</small></button>
          <button data-id="tree"><b>${tl('MELHORIAS')}</b><small>${tl('{n} grau(s) · balcão da Aghata', { n: info.treeRanks })}</small></button>
          <button data-id="found"><b>${tl('DESCOBERTAS')}${info.foundNew ? ` <em class="ph-new">${tl(info.foundNew > 1 ? '{n} NOVOS' : '{n} NOVO', { n: info.foundNew })}</em>` : ''}</b><small>${tl('{a}/{b} fusões e achados', { a: info.found || 0, b: info.foundTotal || 0 })}</small></button>
        </nav>
        <footer class="ph-foot">
          <span>${played ? tl('Recorde: profundidade {a} · chefes {b} · mortes {c}', { a: c.bestDepth, b: c.bossKills, c: c.deaths }) : tl('Nenhuma descida ainda')}</span>
          <span class="ph-sm"><button data-id="ach" title="${esc(tl('Conquistas ({a}/{b}) e os DADOS do save', { a: info.achDone || 0, b: info.achTotal || 0 }))}">${tl('CONQUISTAS')} ${info.achDone || 0}/${info.achTotal || 0}${info.achNew ? ` <em class="ph-new">${tl(info.achNew > 1 ? '{n} NOVAS' : '{n} NOVA', { n: info.achNew })}</em>` : ''}</button><button data-id="back">${tl('VOLTAR')}</button></span>
        </footer>
      </div>`;
    root.appendChild(el);
    this.el = el;
    this.btns = this.items.map((id) => el.querySelector(`[data-id="${id}"]`));
    el.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => { this.clicked = b.dataset.id; }));
    this.btns.forEach((b, i) => hoverIndex(this, b, i));
    this.render();
  }

  render() { this.btns.forEach((b, i) => b && b.classList.toggle('on', i === this.index)); }

  update(input) {
    if (this.clicked) { const k = this.clicked; this.clicked = null; this.audio?.play('confirm'); return k; }
    const p = input.players[0];
    let i = this.index;
    if (p.menu.down || p.menu.right) i = (i + 1) % this.items.length;
    if (p.menu.up || p.menu.left) i = (i + this.items.length - 1) % this.items.length;
    if (i !== this.index) { this.index = i; this.audio?.play('select'); this.render(); }
    if (p.pressed.jump || input.keyPressedOnce('Enter')) { this.audio?.play('confirm'); return this.items[this.index]; }
    if (p.pressed.physical || input.keyPressedOnce('Escape')) { this.audio?.play('select'); return 'back'; }
    return null;
  }

  dispose() { this.el.remove(); }
}

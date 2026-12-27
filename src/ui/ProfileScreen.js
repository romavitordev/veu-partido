// PERFIL (menu principal → JOGO): o que já se jogou neste aparelho. Os números vêm de game/stats.js.
// À esquerda o recorde de combo, no mesmo letreiro da luta, e o personagem mais usado; à direita as vitórias de cada um.
import { t, getLanguage } from '../i18n/index.js';
import { loadProfile, ranking, mostUsed } from '../game/stats.js';
import { totalDone } from '../game/comboChallenge.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// "3 h 20 min" com as unidades do idioma; menos de um minuto aparece como 1
export function playTime(seconds, lang = getLanguage()) {
  const min = Math.max(1, Math.round(seconds / 60));
  const u = (n, unit) => new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay: 'short' }).format(n);
  const h = Math.floor(min / 60);
  return [h ? u(h, 'hour') : '', min % 60 || !h ? u(min % 60, 'minute') : ''].filter(Boolean).join(' ');
}

export class ProfileScreen {
  // roster: para o nome e a cor de cada id; portraits: { id: endereço }
  constructor(root, { roster, portraits = {}, profile = loadProfile() }) {
    const who = (id) => roster.find((c) => c.id === id) || { id, name: id.toUpperCase().replace(/_/g, ' '), color: '#8a7ab0' };
    const face = (id) => `<img src="${esc(portraits[id] || '')}" alt="" loading="lazy">`;
    const list = ranking(profile);
    const top = mostUsed(profile);
    const max = Math.max(1, ...list.map((c) => c.w + c.l));
    const wl = (c) => `<b>${c.w}</b> ${t('prof.win')} <b>${c.l}</b> ${t('prof.loss')}`;
    const k = profile.combo;
    const combos = totalDone();
    const since = new Date(`${profile.since}T12:00`).toLocaleDateString(getLanguage());
    this.el = document.createElement('div');
    this.el.className = 'screen clear';
    this.el.id = 'profile';
    this.el.innerHTML = `
      <div class="cmdbox prof">
        <div class="pf-head"><h3>${t('menu.profile')}</h3><span>${t('prof.since', { d: since })}</span><button type="button" class="pf-x" aria-label="${t('ui.back')}">✕</button></div>
        ${list.length ? `<div class="pf-body">
          <div class="pf-side">
            <div class="pf-nums"><div><b>${playTime(profile.time)}</b><small>${t('prof.time')}</small></div><div><b>${profile.fights}</b><small>${t('prof.fights')}</small></div><div><b>${combos.done}<i>/${combos.all}</i></b><small>${t('prof.challenges')}</small></div></div>
            <div class="pf-combo"><small>${t('prof.combo')}</small>${k
              ? `<strong>${t('hud.hits', { n: k.hits })}</strong><p>${t('prof.combo_by', { by: esc(who(k.by).name), vs: esc(who(k.vs).name), dmg: k.dmg })}</p>` : '<strong>—</strong>'}</div>
            ${top ? `<div class="pf-top" style="--c:${who(top.id).color}">${face(top.id)}<div><small>${t('prof.most')}</small><b>${esc(who(top.id).name)}</b><p>${playTime(top.t)}</p></div></div>` : ''}
          </div>
          <div class="pf-list"><h4>${t('prof.list')}</h4><ol tabindex="-1">${list.map((c) => `
            <li style="--c:${who(c.id).color}">${face(c.id)}<div><span class="nm">${esc(who(c.id).name)}</span><span class="vd"><i class="w" style="width:${(c.w / max) * 100}%"></i><i class="l" style="width:${(c.l / max) * 100}%"></i></span></div><span class="wl">${wl(c)}</span><span class="tm">${c.t ? playTime(c.t) : ''}</span></li>`).join('')}</ol></div>
        </div>` : `<p class="pf-empty">${t('prof.empty')}</p>`}
        <div class="hint">${t('prof.note')} · ${t('prof.hint', { back: 'B/○' })}</div>
      </div>`;
    root.appendChild(this.el);
    this.ol = this.el.querySelector('ol');
    this.el.addEventListener('click', (e) => { if (e.target === this.el || e.target.closest('.pf-x')) this.clicked = true; });
  }

  update(input) {
    if (this.clicked) return 'back';
    // o botão que abriu a tela não pode já fechar
    if (!this.ready) { this.ready = true; return null; }
    for (const p of input.players) {
      if (this.ol && (p.menu.up || p.menu.down)) this.ol.scrollBy({ top: (p.menu.down ? 1 : -1) * 116, behavior: 'smooth' });
      if (p.pressed.physical || p.pressed.jump || p.pressed.start) return 'back';
    }
    return input.keyPressedOnce('Escape') || input.keyPressedOnce('Enter') ? 'back' : null;
  }

  dispose() { this.el.remove(); }
}

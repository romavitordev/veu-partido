// AVISO DE VERSÃO NOVA nos apps (dono, 2026-12-13: "faça o aviso" — o celular seguia na v6.8.2 com a v6.9.0 já
// publicada). Os apps de PC (Electron) e Android (Capacitor) guardam o jogo dentro deles e NÃO se atualizam sozinhos;
// o site se atualiza pelo service worker e não precisa disto. Ao abrir, pergunta ao GitHub qual é o release mais novo
// (a API pública, sem dado nenhum de quem joga) e, se for maior que a versão instalada, mostra no alto da tela inicial
// "Versão nova vX" com o botão BAIXAR (o APK no Android, o instalador no PC; instala por cima e o progresso fica).
// Fechar lembra só daquela versão: a próxima avisa de novo. Sem internet ou com erro, não mostra nada.
import { t, onLanguageChange } from '../i18n/index.js';
import { VERSION } from '../config/version.js';

const REPO = 'romavitordev/veu-partido';
const DL = `https://github.com/${REPO}/releases/latest/download/`;
const KEY = 'arena_versao_nova_fechada';
const UA = globalThis.navigator?.userAgent || '';
const ELECTRON = /Electron/i.test(UA);
const CAPACITOR = !!globalThis.window?.Capacitor;

// '6.10.0' > '6.9.2'? (compara número a número; ignora o "v" e sufixos)
export function isNewer(latest, current) {
  const p = (s) => String(s).replace(/^v/i, '').split(/[.-]/).slice(0, 3).map((x) => parseInt(x, 10) || 0);
  const a = p(latest);
  const b = p(current);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

export class UpdateHint {
  // force/latest: só para testar fora do app (o navegador do desenvolvimento)
  constructor({ force = false, latest = null } = {}) {
    this.off = !(ELECTRON || CAPACITOR || force);
    if (this.off) return;
    this.android = CAPACITOR ? (window.Capacitor.getPlatform?.() || 'android') === 'android' : !ELECTRON && /Android/i.test(UA);
    if (latest) this.found(latest);
    else this.check();
  }

  async check() {
    try {
      const ctl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = setTimeout(() => ctl?.abort(), 8000);
      const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, signal: ctl?.signal });
      clearTimeout(timer);
      if (!r.ok) return;
      const j = await r.json();
      if (j && j.tag_name && !j.draft && !j.prerelease) this.found(j.tag_name);
    } catch { /* sem internet: fica quieto */ }
  }

  found(tag) {
    const v = String(tag).replace(/^v/i, '');
    if (!isNewer(v, VERSION)) return;
    try { if (localStorage.getItem(KEY) === v) return; } catch { /* sem armazenamento */ }
    this.v = v;
    this.el = document.createElement('div');
    this.el.id = 'update-hint';
    this.el.setAttribute('role', 'status');
    document.body.appendChild(this.el);
    this.render();
    onLanguageChange(() => this.render());
    this.sync(this.state);
  }

  render() {
    if (!this.el) return;
    const url = DL + (this.android ? 'Arena-Paranormal-Android.apk' : 'Arena-Paranormal-Windows.exe');
    this.el.innerHTML = `<span>${t('update.available', { v: `v${this.v}`, cur: `v${VERSION}` })}</span>`
      + `<a class="uh-go" href="${url}" target="_blank" rel="noopener">${t('update.button')}</a>`
      + `<button class="uh-x" type="button" aria-label="${t('install.close')}">×</button>`;
    this.el.querySelector('.uh-x').addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
  }

  close() {
    try { localStorage.setItem(KEY, this.v); } catch { /* sem armazenamento */ }
    this.off = true;
    this.el?.remove();
    this.el = null;
  }

  // só na tela inicial (título / menu principal), como o aviso de instalar
  sync(state) {
    this.state = state;
    if (this.off || !this.el) return;
    this.el.classList.toggle('on', state === 'title' || state === 'mainmenu');
  }
}

// CONTROLES DE TOQUE (celular / tablet). Ficam por cima do jogo e alimentam o jogador local (InputManager.touch).
//  - Luta: joystick FLUTUANTE à esquerda (nasce onde o polegar encosta); à direita, um ATAQUE grande no canto com um
//    anel de botões em volta (× pulo · □ tiro · ESQ · △ carga · DEF) e, num anel de fora, UM BOTÃO POR HABILIDADE do
//    lutador em campo + o ESPECIAL. Cada botão de habilidade aperta sozinho o comando dela (△ + ○, DEF + △, ← + □...) no
//    mesmo quadro — vale igual ao controle, inclusive na partida online — e mostra a recarga e se falta sanidade.
//    PAUSA no alto, no meio. Na batalha em equipe aparecem as assistências e a troca, à esquerda.
//  - OUTRO LADO (câmera livre): arrastar a metade direita gira a câmera (também a partir do ATAQUE e dos outros botões,
//    sem soltar o golpe); no alto, MAPA e MIRA ao lado da pausa; perto de porta, baú ou alguém aparece o botão de
//    INTERAGIR com o verbo da cena. Nas falas os botões somem: tocar avança, e PULAR encerra a cena.
//  - Opções: tamanho, transparência, lado (canhoto) e velocidade da câmera (SETTINGS.touch*).
//  - Menus: opções e cartões clicáveis; a seta no alto volta para a tela anterior.
// As posições são calculadas aqui (layout), na escala da tela. Aparece sozinho em aparelhos com tela de toque (ou com
// ?touch=1 na URL para testar no PC).

import { viewSize } from '../core/viewport.js';
import { fitLabel } from './fitLabel.js';
import { t, onLanguageChange } from '../i18n/index.js';
import { hasPassive } from '../combat/passives.js';
import { SETTINGS } from '../config/settings.js';
import { stickVector } from '../input/stick.js';

export function isTouchDevice() {
  const q = new URLSearchParams(location.search);
  if (q.has('touch')) return q.get('touch') !== '0';
  return 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
}

// botões fixos da direita: [ação, símbolo, legenda (i18n), ângulo no anel de dentro (graus; 180 = esquerda, 90 = cima)]
const RING = [
  ['jump', '×', 'touch.jump', 200, 'c-x'],
  ['ranged', '□', 'touch.shot', 166, 'c-sq'],
  ['dodge', '', 'hud.esq', 132, 'c-esq'],
  ['carga', '△', 'hud.charge', 98, 'c-tri'],
  ['block', '', 'hud.def', 64, 'c-def'],
];

// o comando que cada tipo de habilidade aperta (um quadro, tudo junto) — ver Fighter.handleCommands
const CHORDS = {
  'carga+physical': ['carga', 'physical'],
  'carga+ranged': ['carga', 'ranged'],
  'carga+dodge': ['carga', 'dodge'],
  'carga+jump': ['carga', 'jump'],
  'block+carga': ['block', 'carga'],
  'block+jump': ['block', 'jump'],
  'ranged+forward': ['ranged'],
  'ranged+back': ['ranged'],
  'ranged+side': ['ranged'],
};
const ORDER = Object.keys(CHORDS);

// nome do botão: o que mais IDENTIFICA a habilidade. O apelido do ritual entre aspas vem primeiro (Granada "Supernova"
// → Supernova; Cicatrização "Paradiso" → Paradiso); sem apelido, o maior começo do nome que cabe (até 20 letras, sem
// terminar em "de", "do"...). Se dois botões do mesmo lutador ficarem iguais, os dois mostram o nome inteiro.
const LABEL_MAX = 20;
const FILLER = /^(de|do|da|dos|das|e|com|que|pelo|pela|nos|nas|no|na|em|of|the)$/i;
export function abilityLabel(name) {
  const nick = String(name).match(/["“«]([^"”»]+)["”»]/);
  if (nick && nick[1].trim()) return nick[1].trim();
  const words = String(name).replace(/\([^)]*\)/g, '').trim().split(/\s+/).filter(Boolean);
  let best = words[0] || String(name);
  for (let n = 2; n <= words.length; n++) {
    const s = words.slice(0, n).join(' ');
    if (s.length > LABEL_MAX) break;
    if (!FILLER.test(words[n - 1])) best = s;
  }
  return best;
}
export function abilityLabels(names) {
  const labels = names.map(abilityLabel);
  return labels.map((l, i) => (labels.indexOf(l) !== labels.lastIndexOf(l) ? String(names[i]).replace(/["“”«»]/g, '') : l));
}

const measureCtx = document.createElement('canvas').getContext('2d');
const wordWidth = (w) => { measureCtx.font = '800 10px Inter, sans-serif'; return measureCtx.measureText(w).width / 10; };

// Escala sem piso exagerado: em telas compactas o layout também reduz os raios dos anéis.
// Os botões de ação mantêm área tocável mínima mesmo em aparelhos estreitos.
const scaleFor = () => { const { w, h } = viewSize(); return Math.max(0.68, Math.min(1.18, Math.min(h / 390, w / 844))) * (SETTINGS.touchSize / 100); };

// ONDE FICAM OS BOTÕES DA DIREITA: ATAQUE no canto, anel de comandos em volta e as habilidades em um ou dois arcos por fora.
// w: largura da tela; k: escala; n: quantas habilidades. x e y são o centro, medidos do canto; d é o diâmetro.
// Os raios saem do tamanho dos botões: vizinhos nunca se encostam, em nenhuma tela nem tamanho escolhido (tests/touch-botoes.test.js).
export function arcos(w, k, n) {
  const compact = w < 700, d = Math.max(compact ? 42 : 44, 56 * k);
  const semTocar = (r, graus) => Math.max(r, (d + 1) / (2 * Math.sin((graus * Math.PI) / 360)));
  const passo = compact ? 21.5 : 19.5; // graus entre habilidades
  const dentro = semTocar((compact ? 82 : 98) * k, 34); // 34: o passo do RING
  const fora = semTocar(Math.max((compact ? 145 : 172) * k, dentro + d + 1), passo);
  const cx = Math.max((compact ? 68 : 80) * k, 0.439 * dentro + d / 2 + 2), cy = Math.max((compact ? 72 : 84) * k, 0.343 * dentro + d / 2 + 2, compact ? 0 : 0.31 * fora + d / 2 + 2); // centro do ATAQUE: a DEF (64°), o PULO (200°) e a 6ª habilidade (198°) cabem na tela
  const em = (graus, r, tam = d) => ({ x: cx - Math.cos((graus * Math.PI) / 180) * r, y: cy + Math.sin((graus * Math.PI) / 180) * r, d: tam });
  const cabem = compact ? 4 : 6; // o resto vai para o segundo arco, de baixo para cima: longe das barras de vida
  return {
    atk: em(0, 0, Math.max(compact ? 62 : 68, 88 * k)),
    anel: RING.map((b) => em(b[3], dentro)),
    sp: em(81, fora),
    habs: Array.from({ length: n }, (_, i) => (i < cabem ? em((compact ? 103 : 100.5) + passo * i, fora) : em(compact ? 184 - 16 * (i - cabem) : 164 - 15 * (i - cabem), fora + d + (compact ? 3 : 8)))),
  };
}
const LOOK_GAIN = 2.4; // arrastar o dedo → pixels de mouse da câmera livre (meia tela ≈ 170°)

// CELULAR DE VERDADE (dedo como ponteiro principal): no primeiro toque o jogo pede tela cheia e deita a tela
const phone = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const installed = () => typeof matchMedia === 'function' && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
async function goFullscreen() {
  await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  try { await screen.orientation.lock('landscape'); } catch { /* o navegador não deixa travar: fica o aviso de girar */ }
}

export class TouchControls {
  constructor(input) {
    this.input = input;
    this.T = input.touch;
    this.T.active = true;
    this.T.queue = [];
    this.mode = null;
    this.fighter = null;
    this.boundDef = null;
    this.abilBtns = [];
    this.root = document.createElement('div');
    this.root.id = 'touch';
    this.root.innerHTML = `
      <div class="t-fight">
        <div class="t-zone"><div class="stick"><div class="knob"></div></div></div>
        <div class="t-look"></div>
        <div class="t-right">
          <button class="tb c-atk" data-a="physical"><b>○</b><small data-t="touch.attack">${t('touch.attack')}</small></button>
          ${RING.map(([a, sym, lbl, , c]) => `<button class="tb ring ${c}" data-a="${a}">${sym ? `<b>${sym}</b>` : ''}<small data-t="${lbl}">${t(lbl)}</small><i class="cd"></i><em class="s"></em></button>`).join('')}
          <button class="tb abil c-sp" data-macro="special"><span data-t="hud.special">${t('hud.special')}</span><i class="cd"></i><em class="s"></em></button>
          <div class="t-abils"></div>
        </div>
        <div class="t-team"></div>
        <button class="tb b-pause" data-a="start" aria-label="Pausa">II</button>
        <button class="tb b-pve b-map" data-a="select" aria-label="Mapa e build">▤</button>
        <button class="tb b-pve b-lock" data-a="lock" aria-label="Travar a mira">◎</button>
        <button class="tb b-use" data-a="interact"><span></span></button>
      </div>
      <button class="tb t-skip" type="button" data-a="physical" data-t="dialogue.skip">${t('dialogue.skip')}</button>
      <button class="tb t-back" type="button" aria-label="Voltar" title="Voltar">←</button>
      <button class="tb t-fullscreen" type="button" aria-label="Entrar em tela cheia" title="Tela cheia">⛶</button>
      <div class="t-status" role="status" aria-live="polite"></div>
      <div class="t-rotate" role="alert" aria-live="assertive">
        <strong data-t="touch.rotate">${t('touch.rotate')}</strong>
        <span data-t="touch.rotate_sub">${t('touch.rotate_sub')}</span>
      </div>
    `;
    document.body.appendChild(this.root);
    this.right = this.root.querySelector('.t-right');
    this.abilBox = this.root.querySelector('.t-abils');
    this.teamBox = this.root.querySelector('.t-team');
    this.ringEls = Object.fromEntries(RING.map(([a]) => [a, this.root.querySelector(`.ring[data-a="${a}"]`)]));
    this.spBtn = this.root.querySelector('.c-sp');
    // trocar o idioma nas OPÇÕES atualiza os rótulos na hora (os botões são criados uma vez só)
    onLanguageChange(() => { this.root.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); }); this.layout(); });
    document.body.classList.add('touch-capable');
    document.body.classList.add('touch-ui');
    window.addEventListener('pointerdown', (e) => {
      if (this.scene && !this.hidden && !(e.target && e.target.closest && e.target.closest('.tb'))) this.T.taps.add('jump');
    });
    // notebook com tela de toque: os botões somem quando o jogador usa teclado/controle e voltam ao tocar na tela
    window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.setHidden(false); }, true);
    for (const b of this.root.querySelectorAll('.t-fight .tb, .t-skip')) this.bindButton(b);
    this.useBtn = this.root.querySelector('.b-use');
    this.lockBtn = this.root.querySelector('.b-lock');
    this.bindStick();
    this.bindLook();
    this.bindNavigation();
    this.bindFullscreen();
    this.layout(); // ao girar, o main.js chama layout() de novo (com o tamanho certo de core/viewport.js)
  }

  // botões: segurar = held; um toque rápido também vale (taps) para não perder o aperto entre dois quadros
  bindButton(b) {
    const T = this.T;
    const a = b.dataset.a;
    const down = (e) => {
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* evento sintético sem ponteiro real */ }
      b.classList.add('on');
      if (b.dataset.macro === 'special') {
        // △ △ ○ com um quadro de intervalo entre cada toque; com a Barra de Equipe cheia, △ △ △ ○ (Especial em Equipe)
        const team = this.fighter && this.fighter.teamReady && this.fighter.teamReady();
        T.queue.push(['carga'], [], ['carga'], [], ...(team ? [['carga'], []] : []), ['physical']);
        return;
      }
      if (b.dataset.ab !== undefined) { this.fireAbility(+b.dataset.ab); return; }
      T.held[a] = true;
      T.taps.add(a);
    };
    // câmera livre: o dedo que segura um botão também gira a câmera ao arrastar (mira sem soltar o golpe)
    b.addEventListener('pointerdown', (e) => { b._look = [e.clientX, e.clientY]; });
    b.addEventListener('pointermove', (e) => { if (b._look && b.classList.contains('on')) b._look = this.lookBy(e, b._look); });
    const up = (e) => {
      e.preventDefault();
      b.classList.remove('on');
      if (a) T.held[a] = false;
    };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // habilidade pelo botão: o comando dela num quadro só (□ + direção calcula a direção em relação ao adversário)
  fireAbility(k) {
    const ab = this.abilities[k];
    const f = this.fighter;
    if (!ab || !f) return;
    // Outro Lado: a habilidade sai direto pela posição na ficha (a direção do □ depende do adversário, e lá são vários)
    if (this.input.freeLook) { this.T.queue.push([`quick${f.def.abilities.indexOf(ab) + 1}`]); return; }
    const keys = CHORDS[ab.input];
    const step = [...keys];
    if (ab.input.startsWith('ranged+')) {
      const opp = f.opponent;
      const basis = f.world && f.world.cameraBasis;
      if (opp && basis) {
        let dx = opp.pos.x - f.pos.x;
        let dz = opp.pos.z - f.pos.z;
        const len = Math.hypot(dx, dz) || 1;
        dx /= len; dz /= len;
        const kind = ab.input.slice(7);
        if (kind === 'back') { dx = -dx; dz = -dz; } else if (kind === 'side') { [dx, dz] = [-dz, dx]; }
        step.nudge = [dx * basis.right.x + dz * basis.right.z, dx * basis.forward.x + dz * basis.forward.z];
      }
    }
    if (!keys.includes('block')) step.mute = ['block'];
    this.T.queue.push(step);
  }

  // põe os botões da direita onde `arcos` manda, na escala da tela
  layout() {
    const k = scaleFor();
    this.k = k;
    const mirror = !!SETTINGS.touchMirror; // canhoto: ataque à esquerda, joystick à direita
    const side = mirror ? 'left' : 'right';
    this.root.classList.toggle('mirror', mirror);
    document.body.classList.toggle('touch-mirror', mirror);
    this.root.style.setProperty('--ta', SETTINGS.touchAlpha / 100);
    const put = (el, b) => {
      el.style.width = el.style.height = `${b.d}px`;
      el.style.left = el.style.right = '';
      el.style[side] = `${b.x - b.d / 2}px`;
      el.style.bottom = `${b.y - b.d / 2}px`;
    };
    const G = arcos(viewSize().w, k, this.abilBtns.length), size = G.sp.d;
    put(this.root.querySelector('.c-atk'), G.atk);
    RING.forEach(([a], i) => put(this.ringEls[a], G.anel[i]));
    put(this.spBtn, G.sp);
    this.abilBtns.forEach((b, i) => put(b, G.habs[i]));
    // a faixa livre embaixo, entre o joystick e os botões: é onde as falas da luta aparecem no celular (styles.css, touch-falas)
    const dedos = Math.max(...[G.atk, ...G.anel, G.sp, ...G.habs].map((b) => b.x + b.d / 2)) + 8, joy = 28 + 132 * k; // 28: a margem do joystick + 8
    document.body.style.setProperty('--faixa-e', `${mirror ? dedos : joy}px`);
    document.body.style.setProperty('--faixa-d', `${mirror ? joy : dedos}px`);
    this.root.style.setProperty('--k', k);
    // nomes: o maior tamanho de letra que cabe (a largura útil do círculo é menor que o diâmetro)
    for (const b of [this.spBtn, ...this.abilBtns]) {
      const span = b.querySelector('span');
      const label = b.dataset.label || t(span.dataset.t);
      const { text, px } = fitLabel(label, size * 0.8, 10.5 * k, wordWidth);
      span.textContent = text;
      span.style.fontSize = `${px}px`;
    }
  }

  // monta os botões de habilidade do lutador em campo (muda com a troca da equipe e com as transformações)
  bindFighter(f) {
    this.fighter = f;
    this.boundDef = f ? f.def : null;
    this.abilBox.innerHTML = '';
    this.abilBtns = [];
    this.abilities = f ? (f.def.abilities || []).filter((a) => CHORDS[a.input]).sort((x, y) => ORDER.indexOf(x.input) - ORDER.indexOf(y.input)).slice(0, 9) : [];
    const labels = abilityLabels(this.abilities.map((a) => a.name));
    this.abilities.forEach((a, i) => {
      const b = document.createElement('button');
      b.className = 'tb abil';
      b.dataset.ab = i;
      b.setAttribute('aria-label', a.name);
      b.dataset.label = labels[i];
      b.innerHTML = '<span></span><i class="cd"></i><em class="s"></em>';
      this.abilBox.appendChild(b);
      this.bindButton(b);
      this.abilBtns.push(b);
    });
    if (f) this.root.style.setProperty('--ec', f.def.energyColor != null ? `#${(f.def.energyColor >>> 0).toString(16).padStart(6, '0').slice(-6)}` : '#a46bff');
    // equipe: assistências (chamar) e troca, com o nome de quem vem
    this.teamBox.innerHTML = '';
    this.teamEls = [];
    if (f && f.assists) {
      f.assists.forEach((as, i) => {
        const b = document.createElement('button');
        b.className = 'tb team-as';
        b.dataset.a = i ? 'assist2' : 'assist1';
        b.style.setProperty('--ac', as.def.color);
        b.innerHTML = `<span>${as.def.name.split(/\s+/)[0]}</span><em class="s"></em>`;
        const sw = document.createElement('button');
        sw.className = 'tb team-sw';
        sw.dataset.a = i ? 'switch2' : 'switch1';
        sw.setAttribute('aria-label', `Trocar para ${as.def.name}`);
        sw.textContent = '⇄';
        this.teamBox.append(b, sw);
        this.bindButton(b);
        this.bindButton(sw);
        this.teamEls.push([b, sw]);
      });
    }
    this.layout();
  }

  // recarga, falta de sanidade e estados (transformação pronta, cargas da esquiva...) desenhados nos próprios botões
  paint() {
    const f = this.fighter;
    if (!f) return;
    const cd = (el, key) => {
      const c = f.cooldowns[key] || 0;
      const max = f.cooldownMax[key] || 1;
      el.querySelector('.cd').style.setProperty('--p', `${Math.min(1, c / max) * 100}%`);
      el.querySelector('.s').textContent = c > 0 ? Math.ceil(c) : '';
      el.classList.toggle('cool', c > 0);
      return c;
    };
    const free = hasPassive(f, 'bloodPrice'); // paga com vida: nunca "sem sanidade"
    this.abilities.forEach((a, i) => {
      const el = this.abilBtns[i];
      const c = cd(el, a.id);
      const noCost = !free && f.energy < (a.energyCost || 0);
      el.classList.toggle('nocost', noCost && c <= 0);
      el.classList.toggle('ready', c <= 0 && !noCost);
    });
    // especial: pronto (brilha), gasto no round ou sem sanidade
    const used = f.specialUsedUp && f.specialUsedUp();
    const spC = used ? 0 : cd(this.spBtn, 'special');
    if (used) this.spBtn.querySelector('.s').textContent = t('hud.used');
    const avail = !used && f.specialAvailable();
    this.spBtn.classList.toggle('ready', avail);
    this.spBtn.classList.toggle('nocost', !used && !avail && spC <= 0);
    this.spBtn.classList.toggle('used', !!used);
    this.spBtn.classList.toggle('team', !used && !!(f.teamReady && f.teamReady())); // Barra de Equipe cheia: vira o Especial em Equipe
    cd(this.ringEls.ranged, 'ranged');
    // △: a transformação disponível (segurar)
    const tri = this.ringEls.carga;
    tri.classList.toggle('awaken', !!(f.canTransform && f.canTransform()));
    // ESQ: as cargas da esquiva (bolinhas embaixo)
    const esq = this.ringEls.dodge;
    esq.querySelector('.s').textContent = '•'.repeat(Math.max(0, f.dodges || 0));
    esq.classList.toggle('nocost', (f.dodges || 0) <= 0 || f.dodgeLockout > 0);
    if (this.teamEls && f.assists) {
      f.assists.forEach((as, i) => {
        const pair = this.teamEls[i];
        if (!pair) return;
        pair[0].classList.toggle('ready', !!as.ready);
        pair[0].classList.toggle('active', !!as.active);
        pair[0].querySelector('.s').textContent = as.cooldown > 0 ? Math.ceil(as.cooldown) : '';
        pair[1].classList.toggle('nocost', f.cooldowns.switch > 0 || !!as.active);
      });
    }
  }

  // o botão de INTERAGIR só existe com algo ao alcance (o mesmo aviso que flutua no cenário) e diz o que vai fazer
  syncDungeon(d) {
    const V = d.views && d.views[d.local ?? 0];
    const key = V && V.prompt && V.prompt.sprite ? V.prompt.key : '';
    if (key !== this.useKey) {
      this.useKey = key;
      this.useBtn.querySelector('span').textContent = key.split('|')[1] || '';
      this.useBtn.classList.toggle('show', !!key);
      if (!key) { this.T.held.interact = false; this.useBtn.classList.remove('on'); }
    }
    this.lockBtn.classList.toggle('ready', !!(V && V.lockOn));
  }

  bindNavigation() {
    this.root.querySelector('.t-back').addEventListener('click', (e) => {
      e.preventDefault();
      this.T.taps.add('physical');
    });
  }

  bindFullscreen() {
    const button = this.root.querySelector('.t-fullscreen');
    const status = this.root.querySelector('.t-status');
    let statusTimer;
    const update = () => {
      const active = !!document.fullscreenElement;
      button.textContent = active ? '×' : '⛶';
      button.setAttribute('aria-label', active ? 'Sair da tela cheia' : 'Entrar em tela cheia');
      button.title = active ? 'Sair da tela cheia' : 'Tela cheia';
    };
    button.addEventListener('click', async () => {
      try {
        if (!document.fullscreenEnabled || !document.documentElement.requestFullscreen) {
          status.textContent = 'Tela cheia não é suportada neste navegador.';
          status.classList.add('on');
          clearTimeout(statusTimer);
          statusTimer = setTimeout(() => status.classList.remove('on'), 4000);
          return;
        }
        if (document.fullscreenElement) await document.exitFullscreen();
        else await goFullscreen();
      } catch (error) {
        status.textContent = `Não foi possível alterar a tela cheia: ${error.message || error}`;
        status.classList.add('on');
        clearTimeout(statusTimer);
        statusTimer = setTimeout(() => status.classList.remove('on'), 4000);
      }
    });
    document.addEventListener('fullscreenchange', update);
    update();
    // só no celular e só uma vez: quem sair da tela cheia não é puxado de volta (o botão ⛶ continua nos menus)
    if (phone() && !installed() && document.fullscreenEnabled) {
      window.addEventListener('pointerup', () => { if (!document.fullscreenElement) goFullscreen().catch(() => {}); }, { once: true });
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.mode === 'fight') this.keepAwake(true); });
  }

  // a tela não apaga no meio da luta (o joystick parado conta como "sem uso" para o celular)
  async keepAwake(on) {
    if (!navigator.wakeLock) return;
    try {
      if (on && (!this.wake || this.wake.released)) this.wake = await navigator.wakeLock.request('screen');
      else if (!on && this.wake) { const w = this.wake; this.wake = null; await w.release(); }
    } catch { /* bateria fraca ou navegador sem permissão */ }
  }

  // CÂMERA LIVRE: soma o arrasto (em pixels) ao mouse da câmera; devolve o ponto novo
  lookBy(e, last) {
    if (this.input.freeLook) {
      const g = LOOK_GAIN * (SETTINGS.touchLook / 100);
      this.input.mouseDX += (e.clientX - last[0]) * g;
      this.input.mouseDY += (e.clientY - last[1]) * g * 0.7;
    }
    return [e.clientX, e.clientY];
  }

  bindLook() {
    const zone = this.root.querySelector('.t-look');
    let id = null;
    let last = null;
    zone.addEventListener('pointerdown', (e) => {
      if (id !== null) return;
      e.preventDefault();
      id = e.pointerId;
      last = [e.clientX, e.clientY];
      try { zone.setPointerCapture(id); } catch (err) { /* evento sintético sem ponteiro real */ }
    });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId === id) last = this.lookBy(e, last); });
    const end = (e) => { if (e.pointerId === id) id = null; };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }

  // joystick analógico FLUTUANTE: encostar em qualquer lugar da metade esquerda põe o joystick ali; arrastar move
  // (distância = intensidade: andar devagar / correr); soltar devolve ao lugar de descanso
  bindStick() {
    const zone = this.root.querySelector('.t-zone');
    const stick = zone.querySelector('.stick');
    const knob = stick.querySelector('.knob');
    const T = this.T;
    let id = null;
    let ox = 0;
    let oy = 0;
    const set = (e) => {
      let dx = e.clientX - ox;
      let dy = e.clientY - oy;
      const R = stick.offsetWidth / 2 - knob.offsetWidth / 4;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      [T.moveX, T.moveY] = stickVector(dx / R, -dy / R);
    };
    zone.addEventListener('pointerdown', (e) => {
      if (id !== null) return;
      e.preventDefault();
      id = e.pointerId;
      try { zone.setPointerCapture(id); } catch (err) { /* evento sintético sem ponteiro real */ }
      // o joystick nasce sob o polegar (sem sair da zona)
      const z = zone.getBoundingClientRect();
      const h = stick.offsetWidth / 2;
      ox = Math.max(z.left + h, Math.min(z.right - h, e.clientX));
      oy = Math.max(z.top + h, Math.min(z.bottom - h, e.clientY));
      stick.style.left = `${ox - z.left - h}px`;
      stick.style.top = `${oy - z.top - h}px`;
      stick.style.bottom = 'auto';
      stick.classList.add('on');
      set(e);
    });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      knob.style.transform = '';
      stick.style.left = stick.style.top = stick.style.bottom = '';
      stick.classList.remove('on');
      T.moveX = 0;
      T.moveY = 0;
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }

  setHidden(v) {
    this.hidden = v;
    this.root.classList.toggle('away', v);
    document.body.classList.toggle('touch-ui', !v);
  }

  // chamado a cada quadro, ANTES do InputManager: mostra o conjunto certo de botões e aplica as macros
  // scene: apresentação antes da luta / fim da luta — os botões de combate somem (cobriam as falas) e um toque
  // em qualquer lugar vale como × (pula a apresentação)
  // fighter: o lutador deste aparelho (P1, ou o lado deste computador na partida online)
  // dungeon: a fase do Outro Lado em andamento (Dungeon), para os botões de interagir / mira e as telas por cima
  sync(state, teamMode = false, mainMenuOpen = false, scene = false, fighter = null, dungeon = null) {
    const fight = state === 'fight';
    const talking = fight && !!dungeon && document.body.classList.contains('pve-talking');
    this.root.classList.toggle('talking', talking);
    this.root.classList.toggle('pve', fight && !!dungeon);
    // cartas, baú, taverna, forja e a oferta de voltar são tocadas direto: os botões da luta saem de cima
    // (menos a Ferraria: lá se joga COM eles — ficam só o ATAQUE e o anel)
    const forge = fight && !!(dungeon && dungeon.pveHud && dungeon.pveHud.choice && dungeon.pveHud.choice.forge);
    this.root.classList.toggle('forging', forge);
    this.root.classList.toggle('picking', fight && !!dungeon && !forge && (!!dungeon.choosing || (!!fighter && fighter.state === 'ko')));
    if (talking) scene = true;
    if (fight && dungeon) this.syncDungeon(dungeon);
    this.root.classList.toggle('scene', !!scene);
    this.scene = !!scene;
    const showBack = state === 'mainmenu' ? mainMenuOpen : !fight && state !== 'title' && state !== 'loading';
    const mode = fight ? 'fight' : 'other';
    if (mode !== this.mode) {
      this.mode = mode;
      this.keepAwake(fight);
      this.root.classList.toggle('fighting', fight);
      // trocar de modo solta tudo (nada fica "preso" apertado)
      this.T.held = {};
      this.T.dirHeld = null;
      this.T.moveX = 0;
      this.T.moveY = 0;
      this.T.queue.length = 0;
      for (const b of this.root.querySelectorAll('.tb.on')) b.classList.remove('on');
    }
    const f = fight ? fighter : null;
    if (f !== this.fighter || (f && f.def !== this.boundDef)) this.bindFighter(f);
    if (f && !this.hidden) this.paint();
    this.root.classList.toggle('menu-mode', showBack);
    document.body.classList.toggle('touch-falas', fight && !scene && !this.hidden);
    this.root.classList.toggle('team', !!teamMode);
    const src = this.input.players[0].source;
    if (!this.hidden && (src === 'keyboard' || src === 'gamepad') && this.input.anyPressed) this.setHidden(true);
    // Os cartões e as setas de página da seleção aceitam toque direto.
    this.root.classList.toggle('select', state === 'select');
    // macro em andamento (ESPECIAL / botão de habilidade): um passo por quadro
    if (this.T.queue.length) {
      const step = this.T.queue.shift();
      for (const a of step) this.T.taps.add(a);
      if (step.nudge) this.T.nudge = step.nudge;
      if (step.mute) this.T.mute = step.mute;
    }
  }
}

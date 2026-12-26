import { localRandom } from '../core/localRandom.js';
import { COMBAT } from '../config/combat.js';
import { actionLabel } from './labels.js';
import { t, tHud, tRiddle } from '../i18n/index.js';
import { SETTINGS } from '../config/settings.js';
import { ELEMENTS } from '../config/elements.js';
import { hasPassive } from '../combat/passives.js';

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const DMG_HOLD = 1.2; // segundos que o marcador fica depois do combo acabar
const SUBTITLE_WORD_INTERVAL = 0.12;
const FLASH_GAP_MS = 1000 / 3; // clarões de tela: no máximo 3 por segundo

const COMBO_STATES = new Set(['hitstun', 'stun', 'pulled', 'grabbed', 'downed']);

// HUD em DOM sobre o canvas. Lê o estado dos lutadores a cada frame.
// a barra de vida de cada lutador: a da ficha (Portadores, Relíquias, formas) ou a da equipe
const ORDO_BAR = { style: 'existencia', label: 'EXISTÊNCIA' };
const VAMP_BAR = { style: 'vampRed' };
const VAMP_BLOOD = { style: 'vampire' };
// nome comprido ou com palavra comprida → fonte menor no cartão de habilidade (2 linhas no máximo)
const isLongName = (s) => s.length > 16 || s.split(/\s+/).some((w) => w.length > 9);

export function hpBarOf(f) {
  const d = f.def;
  if (d.hpBar) return d.hpBar;
  const teams = [d.origin, ...(d.teams || [])];
  if (teams.includes('Vampiros') && !d.sacrifice) return f.findBuff && f.findBuff('awakened') ? VAMP_BLOOD : VAMP_BAR;
  if (!d.form && teams.includes('Ordo Calamitas')) return ORDO_BAR;
  return null;
}

export class HUD {
  constructor(root) {
    this.root = root;
    root.innerHTML = `
      <div id="letterbox"></div>
      <div class="panel p1"></div>
      <div class="panel p2"></div>
      <div id="center"><div id="timer">99</div><div class="rounds"></div></div>
      <div id="vignette"></div>
      <div id="npcbar"><b></b><div class="bar"><div class="fill"></div><div class="armor"></div></div></div>
      <div id="riddle"><div class="rq"><small></small><p></p><i class="rt"><u></u></i></div><div class="ropts"></div></div>
      <div class="dmg p1"><small>DANO</small><b></b><i></i></div>
      <div class="dmg p2"><small>DANO</small><b></b><i></i></div>
      <div id="callout"></div>
      <div id="achievementToast" role="status" aria-live="polite"></div>
      <div id="subtitle"><b></b><span></span></div>
      <div id="hostline"><b></b><span></span></div>
      <div id="banner"><div class="stripe"></div><div class="txt"></div></div>
      <div id="teamCut"></div>
      <div id="koFx" aria-hidden="true"></div>
      <div id="flash"></div>`;
    this.panels = [root.querySelector('.panel.p1'), root.querySelector('.panel.p2')];
    this.timerEl = root.querySelector('#timer');
    this.roundsEl = root.querySelector('.rounds');
    this.callEl = root.querySelector('#callout');
    this.achievementEl = root.querySelector('#achievementToast');
    this.achievementQueue = [];
    this.subEl = root.querySelector('#subtitle');
    this.hostEl = root.querySelector('#hostline');
    this.dmgEls = [root.querySelector('.dmg.p1'), root.querySelector('.dmg.p2')];
    this.vignette = root.querySelector('#vignette');
    this.npcBar = root.querySelector('#npcbar');
    this.riddleEl = root.querySelector('#riddle');
    this.dmgState = [{ value: 0, hold: 0 }, { value: 0, hold: 0 }];
    this.bannerEl = root.querySelector('#banner');
    this.koEl = root.querySelector('#koFx');
    this.letterbox = root.querySelector('#letterbox');
    this.flashEl = root.querySelector('#flash');
    this.subtitleState = null;
    this.els = [];
  }

  show(v) {
    this.root.classList.toggle('hidden', !v);
  }

  setIntro(active) {
    this.root.classList.toggle('intro-scene', active);
  }

  // Limpa TUDO que é transitório (chamado ao montar e ao desmontar uma partida):
  // nada da luta anterior pode aparecer na próxima.
  reset() {
    this.setIntro(false);
    for (const el of [this.callEl, this.bannerEl, this.koEl]) { el.classList.remove('show'); }
    this.koEl.innerHTML = '';
    // a tela de equipe do especial também (antes ficava com .show e a animação voltava a tocar ao mostrar o HUD da luta seguinte)
    const tc = this.root.querySelector('#teamCut');
    if (tc) { tc.classList.remove('show', 'quick'); tc.innerHTML = ''; }
    this.callEl.textContent = '';
    this.bannerEl.querySelector('.txt').textContent = '';
    this.subtitle(null);
    this.hostLine(null);
    this.setCinematic(false);
    this.flashEl.style.transition = 'none';
    this.flashEl.style.opacity = '0';
    this.root.querySelectorAll('.popup').forEach((e) => e.remove());
    for (const p of this.panels) p.innerHTML = '';
    for (const d of this.dmgEls) { d.classList.remove('on', 'pop'); d.querySelector('b').textContent = ''; d.querySelector('i').textContent = ''; d.querySelector('small').textContent = t('hud.damage'); }
    this.vignette.classList.remove('on');
    this.npcBar.classList.remove('on');
    this.riddle(null);
    this.dmgState = [{ value: 0, hold: 0 }, { value: 0, hold: 0 }];
    this.timerEl.textContent = '';
    this.roundsEl.innerHTML = '';
    this.fighters = null;
    this.els = [];
    if (this.extraReset) this.extraReset();
  }

  bind(fighters) {
    this.fighters = fighters;
    this.els = fighters.map((f, i) => {
      const p = this.panels[i];
      const def = f.def;
      const abil = [];
      if (def.ranged) abil.push({ key: 'ranged', action: 'ranged', name: def.ranged.name, cost: def.ranged?.energyCost || 0 });
      for (const a of def.abilities || []) abil.push({ key: a.id, action: a.input, name: a.name, cost: a.energyCost || 0 });
      if (def.special) abil.push({ key: 'special', action: 'special', name: def.special.name, cost: f.specialCost() });
      abil.push({ key: 'dodge', action: 'dodge', name: def.dodge?.name || t('remap.a.dodge'), cost: 0 });
      p.style.setProperty('--c', def.color);
      p.innerHTML = `
        <div class="name"><span class="tag">${this.names && this.names[i] ? escapeHtml(this.names[i]) : `P${i + 1}`}</span><span>${def.name}</span>${ELEMENTS[def.element] ? `<span class="el" style="color:${ELEMENTS[def.element].color}">${tHud(ELEMENTS[def.element].name)}</span>` : ''}</div>
        <div class="bar health"><div class="trail"></div><div class="fill"></div><div class="fx"></div></div>
        <div class="bar energy" title="Sanidade (PE): gasta em rituais, habilidades e especial"><div class="fill"></div><div class="mark" style="left:${(f.specialCost() / f.maxEnergy) * 100}%"></div></div>
        <div class="bar guard" title="Resistência da defesa"><div class="fill"></div></div>
        ${def.awakening ? `<div class="bar storm" title="Barra de Transformação: enche apanhando; cheia e com a vida baixa, segure ${actionLabel(i, 'carga', f.input.source)} até passar da sanidade cheia"><div class="fill"></div><div class="over"></div><span>${escapeHtml(def.awakening.name.toUpperCase())}</span></div>` : ''}
        <div class="row">
          <div class="dodges" title="Esquivas (recuperam conforme toma dano)"><span class="lbl">${t('hud.dodge')}</span><i></i><i></i><i></i><i></i></div>
          <div class="state"></div>
        </div>
        <div class="abilities">${abil.map((a) => `
          <div class="ab ${a.none ? 'none' : ''}" data-k="${a.key}" title="${a.name.replace(/"/g, '&quot;')}"><div class="cd"></div><div class="k"></div><div class="n${isLongName(a.name) ? ' long' : ''}">${a.name}</div><div class="s"></div></div>`).join('')}
        </div>
        ${f.assists ? `<div class="bar teamg" title="Barra de Equipe: enche usando as assistências e trocando de personagem"><div class="fill"></div><span>${t('hud.team_gauge')}</span></div>` : ''}
        ${f.assists ? `<div class="assists">${f.assists.map((a, k) => `<div class="as" data-k="${k}" style="--ac:${a.def.color}"><i class="ak"></i><b>${a.def.name}</b><span class="acd"></span><i class="sk" title="Trocar de personagem"></i></div>`).join('')}</div>` : ''}
        <div class="buff"></div>
        <div class="msg"></div>`;
      return {
        p,
        abil,
        hp: p.querySelector('.bar.health'),
        hpFill: p.querySelector('.bar.health .fill'),
        hpTrail: p.querySelector('.bar.health .trail'),
        en: p.querySelector('.bar.energy .fill'),
        guard: p.querySelector('.bar.guard .fill'),
        storm: p.querySelector('.bar.storm'),
        teamg: p.querySelector('.bar.teamg'),
        guardBar: p.querySelector('.bar.guard'),
        state: p.querySelector('.state'),
        dodgePips: [...p.querySelectorAll('.dodges i')],
        abEls: [...p.querySelectorAll('.ab')],
        buff: p.querySelector('.buff'),
        msg: p.querySelector('.msg'),
        asEls: [...p.querySelectorAll('.as')],
        lastSource: null,
      };
    });
  }

  keyText(i, action, source) {
    if (action === 'special') return `${actionLabel(i, 'carga', source)}·${actionLabel(i, 'carga', source)}·${actionLabel(i, 'physical', source)}`;
    if (action === 'carga+physical' || action === 'carga+ranged') return `${actionLabel(i, 'carga', source)}·${actionLabel(i, action.slice(6), source)}`;
    if (action.startsWith('carga+')) return `${actionLabel(i, 'carga', source)}+${actionLabel(i, action.slice(6), source)}`;
    if (action.startsWith('block+')) return `${actionLabel(i, 'block', source)}+${actionLabel(i, action.slice(6), source)}`;
    if (action.startsWith('ranged+')) return `${{ forward: '↑', back: '↓', side: '↔' }[action.slice(7)] || ''}${actionLabel(i, 'ranged', source)}`; // □ + direção (Anfitrião)
    return actionLabel(i, action, source);
  }

  update(match) {
    this.updateSubtitle(match?.lastDt || 0);
    if (!this.fighters) return;
    this.fighters.forEach((f, i) => {
      const e = this.els[i];
      const hp = Math.max(0, f.health / f.maxHealth);
      e.hpFill.style.width = `${hp * 100}%`;
      e.hpTrail.style.width = `${hp * 100}%`;
      e.hp.classList.toggle('low', hp < 0.3);
      e.hp.classList.toggle('jam', !!(match && match.sino && match.sino.wave && f === match.enemy));
      // a vida não mostra número. Os PORTADORES (alguns só transformados: Ferreiro → Deus da Morte, Arnaldo →
      // Anfitrião) têm barra própria, com as cores e o efeito da Relíquia (def.hpBar.style → .hb-*)
      // Equipes com barra própria (pedido do dono, 2026-11-20): a ORDO CALAMITAS em AZUL, como a Existência (todos os
      // membros — a Celestine e o Gaius também, fora das formas de Portador); os VAMPIROS em vermelho, e transformados
      // (Memória/forma) no vermelho de sangue coagulado do Verdadeiro Raziel
      const bar = hpBarOf(f);
      const hb = bar ? `hb-${bar.style}` : '';
      if (e.hpStyle !== hb) {
        if (e.hpStyle) e.hp.classList.remove(e.hpStyle, 'custom');
        if (hb) e.hp.classList.add(hb, 'custom');
        e.hpStyle = hb;
      }
      if (hb && bar.label) {
        let lbl = e.hp.querySelector('.bar-lbl');
        if (!lbl) {
          lbl = document.createElement('span');
          lbl.className = 'bar-lbl';
          e.hp.appendChild(lbl);
        }
        const barText = tHud(bar.label);
        if (lbl.textContent !== barText) lbl.textContent = barText;
      } else {
        const lbl = e.hp.querySelector('.bar-lbl');
        if (lbl) lbl.remove();
      }
      e.en.style.width = `${(f.energy / f.maxEnergy) * 100}%`;
      // o cristal preto encolheu a barra (pve/cristalPreto.js): ela fica menor de verdade até voltar
      const cut = f.sanCut ? f.maxEnergy / f.sanCut.base : 1;
      if (e.sanCut !== cut) {
        e.sanCut = cut;
        const bar = e.en.parentNode;
        bar.style.setProperty('--san', cut);
        bar.classList.toggle('shrunk', cut < 1);
        bar.querySelector('.mark').style.left = `${(f.specialCost() / f.maxEnergy) * 100}%`;
      }
      const noSanity = hasPassive(f, 'noSanity');
      e.en.parentNode.classList.toggle('locked', noSanity); // Erin/Existida sem sanidade: barra travada
      e.en.parentNode.classList.toggle('knowledge', noSanity && (f.def.element === 'conhecimento' || f.def.color === '#f2c230'));
      e.guard.style.width = `${(f.guard / f.maxGuard) * 100}%`;
      e.guardBar.classList.toggle('active', f.state === 'block');
      e.guardBar.classList.toggle('low', f.guard < f.maxGuard * 0.3);
      const stateText = { block: t(f.guardMoving ? 'hud.guard_open' : 'hud.blocking'), stun: t('hud.stunned'), pulled: t('hud.held'), dodge: f.def.dodge?.name ? f.def.dodge.name.toUpperCase() : t('hud.dodge') }[f.state] || '';
      if (e.storm) {
        e.storm.children[0].style.width = `${f.storm}%`;
        e.storm.children[1].style.width = `${(f.overcharge || 0) * 100}%`;
        e.storm.classList.toggle('full', f.storm >= 100);
        e.storm.classList.toggle('ready', f.canTransform());
      }
      // transformação disponível (barra cheia + vida baixa): avisa para segurar △
      // barra cheia mas a vida ainda alta (dono, 2026-11-16: "às vezes a transformação não funciona" — o Dalmo com a barra
      // cheia e 85% de vida; no Outro Lado a cura sobe a vida e a barra continua cheia): diz o que falta
      const calm = f.state === 'idle' || f.state === 'charging';
      const lowNeeded = calm && f.def.awakening && f.storm >= 100 && !f.canTransform() && f.health > 0 && !(f.baseForm && !f.def.awakening.chain) && f.awakeningAvailable && f.awakeningAvailable();
      const awakenHint = f.canTransform && f.canTransform() && calm ? t('hud.transform', { btn: actionLabel(i, 'carga', f.input.source) })
        : lowNeeded ? t('hud.transform_low', { pct: Math.round(COMBAT.storm.healthRatio * 100) }) : '';
      e.state.textContent = stateText || awakenHint;
      e.state.classList.toggle('awaken', !stateText && !!awakenHint);
      this.updateDamageMarker(i, f, match);
      // Barra de Equipe
      if (e.teamg) {
        const k = (f.teamGauge || 0) / COMBAT.teamGauge.max;
        e.teamg.children[0].style.width = `${k * 100}%`;
        e.teamg.classList.toggle('full', k >= 1);
      }
      // assistências: pronta / em campo / recarregando
      if (f.assists) {
        f.assists.forEach((a, k) => {
          const el = e.asEls[k];
          if (!el) return;
          el.classList.toggle('ready', a.ready);
          el.classList.toggle('active', !!a.active);
          el.querySelector('.acd').textContent = a.cooldown > 0 ? Math.ceil(a.cooldown) : '';
          el.style.setProperty('--p', `${(a.cooldown / 18) * 100}%`);
          const ol = f.simpleKeys && f.input.source === 'keyboard' ? 'ol.' : ''; // Outro Lado: as teclas próprias de lá
          el.querySelector('.ak').textContent = actionLabel(i, ol + (k ? 'assist2' : 'assist1'), f.input.source);
          // troca de personagem (analógico direito): mostra a tecla e se está liberada
          const sk = el.querySelector('.sk');
          sk.textContent = f.noSwitch ? '' : `⇄ ${actionLabel(i, k ? 'switch2' : 'switch1', f.input.source)}`; // Outro Lado: só assistência
          sk.hidden = !!f.noSwitch;
          sk.classList.toggle('off', f.cooldowns.switch > 0 || !!a.active);
        });
      }
      e.dodgePips.forEach((pip, k) => pip.classList.toggle('on', f.dodges > k));
      e.dodgePips[0].parentNode.classList.toggle('locked', f.dodgeLockout > 0);

      // (a Carga de Poder não tem mais contador na tela: △ → ○ e △ → △ → ○ são comandos tocados seguidos — Fighter)

      // ícones de habilidade com cooldown
      const source = f.input.source;
      const ranged = f.getRangedAbility();
      const rangedIdx = e.abil.findIndex((x) => x.key === 'ranged');
      const rangedAbil = rangedIdx >= 0 ? e.abil[rangedIdx] : null;
      if (rangedAbil && rangedAbil.name !== (ranged ? ranged.name : '—')) {
        rangedAbil.name = ranged ? ranged.name : '—';
        rangedAbil.none = !ranged;
        rangedAbil.cost = ranged?.energyCost || 0;
        const rangedEl = e.abEls[rangedIdx];
        if (rangedEl) {
          rangedEl.classList.toggle('none', rangedAbil.none);
          rangedEl.title = rangedAbil.name;
          const name = rangedEl.querySelector('.n');
          if (name) {
            name.textContent = rangedAbil.name;
            name.classList.toggle('long', rangedAbil.name.length > 18 || rangedAbil.name.split(/\s+/).some((w) => w.length > 10));
          }
        }
      }
      const simple = !!f.simpleKeys && source === 'keyboard'; // Outro Lado com teclado + mouse: uma tecla por habilidade
      // a tecla da sanidade na própria barra (pedido do dono, 2026-11-06: uma tecla no teclado para carregar)
      const holdC = simple ? t('hud.hold', { key: actionLabel(i, 'ol.carga') }) : '';
      if (e.en && e.en.parentNode.dataset.key !== holdC) e.en.parentNode.dataset.key = holdC;
      const srcKey = simple ? 'simple' : source;
      let qi = 0;
      e.abil.forEach((a, k) => {
        const el = e.abEls[k];
        const quick = simple ? actionLabel(i, a.key === 'ranged' ? 'ol.ranged' : a.key === 'special' ? 'ol.quickSp' : a.key === 'dodge' ? 'dodge' : `ol.quick${++qi}`) : null;
        if (e.lastSource !== srcKey) el.querySelector('.k').textContent = a.none ? '' : quick || this.keyText(i, a.action, source);
        if (a.none) return;
        if (a.key === 'special' && f.specialUsedUp()) {
          el.classList.add('none');
          el.querySelector('.s').textContent = t('hud.used');
          el.classList.add('cool');
          return;
        }
        // nome que muda na luta (a próxima ORDEM do Veríssimo)
        const dyn = f.abilityLabel && f.abilityLabel[a.key];
        if (dyn && el._dyn !== dyn) {
          el._dyn = dyn;
          const n = el.querySelector('.n');
          n.textContent = tHud(dyn);
          n.classList.toggle('long', isLongName(n.textContent));
        }
        const cd = f.cooldowns[a.key] || 0;
        const max = f.cooldownMax[a.key] || 1;
        el.querySelector('.cd').style.setProperty('--p', `${(cd / max) * 100}%`);
        el.querySelector('.s').textContent = cd > 0 ? Math.ceil(cd) : '';
        el.classList.toggle('cool', cd > 0); // a recarga troca de lugar com o comando (não cobre mais o nome)
        // quem paga com vida (Arthur, Erin sem sanidade) não fica "sem sanidade" na HUD
        const noCost = f.energy < a.cost && !hasPassive(f, 'bloodPrice');
        el.classList.toggle('nocost', noCost && cd <= 0);
        el.classList.toggle('ready', cd <= 0 && !noCost);
      });
      e.lastSource = srcKey;

      e.buff.textContent = f.buffs.filter((x) => x.name).map((b) => {
        const extra = b.shots !== undefined ? `${b.shots} tiro(s) amaldiçoado(s)`
          : b.mult ? `${b.mult > 1 ? '+' : '−'}${Math.round(Math.abs(b.mult - 1) * 100)}% dano${b.type === 'mist' ? ' · esquiva melhor' : ''}`
          : b.rangeBonus ? 'mais alcance · sangramento' : b.noRegen ? 'sem regenerar sanidade' : '';
        return [tHud(b.name), tHud(extra), Number.isFinite(b.time) ? b.time.toFixed(1) + 's' : match.isDungeon ? '' : tHud('até o fim do round')].filter(Boolean).join(' — ');
      }).join(' | ');
      e.msg.textContent = f.message ? f.message.text : '';
    });
    // A Marionete: barra de vida preta no topo + vinheta escura nas bordas (lutador não tem mais barra de chefe no
    // centro: os Portadores usam a própria barra, customizada)
    // (também o Carniçal da Esfinge da Nubi: n.bossBar)
    const mar = match && match.world && match.world.npcs.find((n) => (n.isMarionette || n.bossBar) && n.alive);
    this.vignette.classList.toggle('on', !!mar);
    this.npcBar.classList.toggle('on', !!mar);
    // a Torre (Sinais do Outro Lado): as barras são TRANSMISSÃO — chiado, linhas, e o Rastropoda com SINAL PERDIDO
    // (pedido do dono, 2026-11-13: o jogador não sabe quanto de vida ele tem)
    this.npcBar.classList.toggle('sig', !!(mar && mar.barStyle === 'signal'));
    this.npcBar.classList.toggle('lost', !!(mar && mar.barLost));
    this.npcBar.classList.toggle('blood', !!(mar && mar.barStyle === 'blood')); // o Quibungo (Sertão): a barra de sangue
    const lodo = !!(mar && mar.barStyle === 'lodo'); // o Deus da Morte: a vida preta, pingando
    this.npcBar.classList.toggle('lodo', lodo);
    if (lodo && !this.npcBar.querySelector('.pingo')) this.npcBar.querySelector('.fill').innerHTML = Array.from({ length: 11 }, (_, i) => `<i class="pingo" style="left:${(3 + i * 9.3 + (i % 3) * 1.4).toFixed(1)}%;--w:${4 + (i * 5) % 6}px;--h:${10 + (i * 7) % 15}px;--s:${(2.4 + (i * 0.53) % 1.7).toFixed(2)}s;--d:-${((i * 0.77) % 3).toFixed(2)}s"></i>`).join('');
    if (mar) {
      // barOwner '' = só o nome (os chefes de fase, como o Quibungo: não são invocação de ninguém)
      const own = mar.barOwner === '' ? '' : tHud(mar.barOwner) || mar.owner.def.name;
      const lbl = own ? `${tHud(mar.barName || mar.name)} · ${own}` : tHud(mar.barName || mar.name);
      const nb = this.npcBar.querySelector('b');
      if (nb.textContent !== lbl) nb.textContent = lbl;
      let k = Math.max(0, mar.hp / mar.maxHp);
      if (mar.barLost) {
        // a largura é ruído: pula entre valores falsos; só um lampejo raro mostra algo perto do real (±25%)
        const now = performance.now();
        if (!this.lostT || now > this.lostT) {
          this.lostT = now + 90 + localRandom() * 260;
          this.lostK = localRandom() < 0.12 ? Math.min(1, Math.max(0.05, k + (localRandom() - 0.5) * 0.5)) : 0.15 + localRandom() * 0.85;
        }
        k = this.lostK;
      }
      this.npcBar.querySelector('.fill').style.width = `${k * 100}%`;
      // a ARMADURA do chefe (Dungeon.bossLife: o Minerador no Super Difícil e na Aniquilação), cinza por cima da vida
      const arm = this.npcBar.querySelector('.armor');
      const ak = mar.armorMax ? Math.max(0, mar.armor) / mar.armorMax : 0;
      arm.style.width = `${ak * 100}%`;
      arm.style.display = ak > 0 ? '' : 'none';
      // as MARCAS do enigma (Carniçal da Esfinge): um traço em cada uma; apagam depois de usadas
      const marks = mar.cfg && mar.cfg.marks ? mar.cfg.marks : [];
      const key = marks.map((m) => `${m}:${mar.marksLeft && mar.marksLeft.includes(m) ? 1 : 0}`).join(',');
      if (this.npcMarksKey !== key) {
        this.npcMarksKey = key;
        const bar = this.npcBar.querySelector('.bar');
        bar.querySelectorAll('.mk').forEach((e) => e.remove());
        for (const m of marks) {
          const e = document.createElement('i');
          e.className = `mk${mar.marksLeft && mar.marksLeft.includes(m) ? '' : ' used'}`;
          e.style.left = `${m * 100}%`;
          bar.appendChild(e);
        }
      }
    }
    if (match) {
      this.timerEl.textContent = !SETTINGS.timer || match.training ? '∞' : Math.max(0, Math.ceil(match.timer));
      const need = SETTINGS.rounds || COMBAT.roundsToWin;
      let html = '';
      for (let k = 0; k < need; k++) html += `<i class="p1 ${match.wins[0] > k ? 'on' : ''}"></i>`;
      html += '<span style="width:10px"></span>';
      for (let k = need - 1; k >= 0; k--) html += `<i class="p2 ${match.wins[1] > k ? 'on' : ''}"></i>`;
      this.roundsEl.innerHTML = html;
    }
  }

  // Fala do narrador da arena (o Anfitrião no Palco): no CENTRO INFERIOR (no alto tapava a luta e os comandos), com moldura própria — separada das falas
  // dos lutadores (nos cantos de baixo). null esconde.
  hostLine(s) {
    const el = this.hostEl;
    if (!s) { el.classList.remove('on'); return; }
    el.querySelector('b').textContent = s.name;
    el.querySelector('b').style.color = s.color;
    el.querySelector('span').textContent = s.text;
    el.style.setProperty('--c', s.color);
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
  }

  // Fala de personagem (intro). null esconde.
  subtitle(s) {
    const el = this.subEl;
    const text = el.querySelector('span');
    if (!s) {
      this.subtitleState = null;
      text.textContent = '';
      el.classList.remove('on');
      return;
    }
    el.querySelector('b').textContent = s.name;
    el.querySelector('b').style.color = s.color;
    text.textContent = '';
    text.style.borderColor = s.color;
    el.classList.toggle('right', s.side === 1);
    this.subtitleState = {
      words: tHud(s.text).trim().split(/\s+/).filter(Boolean),
      elapsed: 0,
      shown: 0,
      // hold: segundos que a frase fica inteira na tela antes de sumir sozinha (sem hold, quem chamou é que limpa)
      hold: s.hold ?? null,
    };
    this.showNextSubtitleWord();
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
  }

  updateSubtitle(dt) {
    const state = this.subtitleState;
    if (!state) return;
    if (state.shown >= state.words.length) {
      if (state.hold != null && (state.hold -= dt) <= 0) this.subtitle(null);
      return;
    }
    state.elapsed += dt;
    while (state.elapsed >= SUBTITLE_WORD_INTERVAL && state.shown < state.words.length) {
      state.elapsed -= SUBTITLE_WORD_INTERVAL;
      this.showNextSubtitleWord();
    }
  }

  showNextSubtitleWord() {
    const state = this.subtitleState;
    if (!state || state.shown >= state.words.length) return;
    const word = document.createElement('i');
    word.className = 'subtitle-word';
    word.textContent = state.words[state.shown];
    if (state.shown > 0) this.subEl.querySelector('span').append(' ');
    this.subEl.querySelector('span').append(word);
    state.shown++;
  }

  // Marcador de dano do combo (estilo Storm 4): mostra só o dano do combo ATUAL de quem está batendo,
  // no canto dele da tela (styles.css); quando o combo acaba, fica um instante e some.
  updateDamageMarker(i, f, match) {
    const el = this.dmgEls[i];
    const st = this.dmgState[i];
    const opp = this.fighters[1 - i];
    const dt = match && match.lastDt ? match.lastDt : 1 / 60;
    const inCombo = opp && COMBO_STATES.has(opp.state) && (opp.comboDamage || 0) > 0;
    if (inCombo) {
      const v = Math.round(opp.comboDamage);
      if (v !== st.value) {
        st.value = v;
        el.querySelector('b').textContent = v;
        // quantos acertos o combo já tem (a partir de 2, como no Storm 4)
        const n = opp.comboHits || 0;
        el.querySelector('i').textContent = n >= 2 ? t('hud.hits', { n }) : '';
        el.classList.remove('pop');
        void el.offsetWidth;
        el.classList.add('pop');
      }
      st.hold = DMG_HOLD;
    } else if (st.hold > 0) {
      st.hold -= dt;
      if (st.hold <= 0) st.value = 0;
    }
    const visible = st.hold > 0 && st.value > 0;
    el.classList.toggle('on', visible);
    // fica travado no canto de quem bate (P1 à esquerda, P2 à direita), como no Storm — não segue o lutador
  }

  callout(text, color = '#fff') {
    text = tHud(text);
    const el = this.callEl;
    // FRASE no Outro Lado (dono, 2026-12-22: "confira esses huds das cenas"): o aviso grande, de letras espalhadas e 1,2 s,
    // não dava tempo de ler uma frase. A partir de LONG letras ela sai numa faixa menor e fica o tempo da leitura
    const n = String(text).length;
    const wide = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(text) ? 2 : 1; // japonês, chinês e coreano dizem o mesmo com metade das letras
    const line = this.root.classList.contains('pve') && n * wide > 20;
    el.classList.toggle('line', line);
    el.style.setProperty('--call', `${line ? Math.min(5.5, 1.6 + n * wide * 0.06).toFixed(2) : 1.2}s`);
    el.textContent = text;
    el.style.color = color;
    el.classList.remove('show');
    // aviso longo (outra língua ou tela estreita): a letra encolhe até caber, em vez de sair pelas bordas
    el.style.fontSize = '';
    for (let k = 0; k < 5; k++) {
      const w = el.clientWidth / el.scrollWidth, h = (innerHeight * 0.5) / el.offsetHeight;
      if (w > 0.99 && h >= 1) break;
      const px = parseFloat(getComputedStyle(el).fontSize);
      el.style.fontSize = `${Math.max(13, Math.floor(px * Math.min(w * 0.97, Math.sqrt(h), 0.97)))}px`;
    }
    el.classList.add('show');
  }

  achievement(text) {
    if (!text || !this.achievementEl) return;
    this.achievementQueue.push(String(text));
    if (!this.achievementTimer) this.showNextAchievement();
  }

  showNextAchievement() {
    const el = this.achievementEl;
    const text = this.achievementQueue.shift();
    if (!el || !text) { this.achievementTimer = null; return; }
    el.textContent = text;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    this.achievementTimer = setTimeout(() => {
      el.classList.remove('show');
      this.achievementTimer = setTimeout(() => this.showNextAchievement(), 260);
    }, 2600);
  }

  // a TELA DE K.O. (dono, 2026-11-14: "tela de K.O bugada... a faixa está na frente do K.O"): a faixa com o nome do
  // especial (#banner) ficava por cima quando o golpe final era um especial. Agora o K.O. tem camada própria, acima de
  // tudo, e apaga a faixa. A animação: clarão, onda de choque, dois riscos de luz cruzando atrás e as letras carimbando
  // uma a uma, com um tranco no fim
  ko(text = 'K.O.', color = '#ff3b2f') {
    this.bannerEl.classList.remove('show');
    this.callEl.classList.remove('show');
    const el = this.koEl;
    el.style.setProperty('--c', color);
    const letters = [...text].map((ch, i) => `<span style="--i:${i}">${ch === ' ' ? '&nbsp;' : ch.replace(/[<&]/g, '')}</span>`).join('');
    el.innerHTML = `<i class="ko-flash"></i><i class="ko-ring"></i><i class="ko-ring r2"></i><i class="ko-streak a"></i><i class="ko-streak b"></i><div class="ko-word">${letters}</div>`;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  banner(name, color) {
    name = tHud(name);
    const el = this.bannerEl;
    const txt = el.querySelector('.txt');
    txt.textContent = name;
    // o tamanho da letra sai da LARGURA real da tela (Bebas Neue com o espaçamento ocupa ~0,6 em por letra): numa
    // linha se couber grande o bastante; se não, em duas linhas equilibradas (text-wrap: balance) com letra maior
    const W = Math.min(window.innerWidth * 0.86, 1500);
    const n = Math.max(4, name.length);
    const cap = Math.min(120, window.innerHeight * 0.17);
    let px = W / (n * 0.6);
    if (px < 54 && name.includes(' ')) px = W / (Math.ceil(n / 2) * 0.6 + 1);
    txt.style.setProperty('--bfs', `${Math.round(Math.max(30, Math.min(cap, px)))}px`);
    el.style.setProperty('--c', color);
    // tempo na tela pelo tamanho do texto: 1,5 s para um nome curto, até ~4 s para um longo (antes era 1,5 s sempre)
    el.style.setProperty('--bdur', `${Math.min(4.2, Math.max(1.5, 0.9 + name.length * 0.055)).toFixed(2)}s`);
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  // TRANSFORMAÇÃO EM EQUIPE: três painéis inclinados lado a lado (assistência 1, líder, assistência 2), cada um com o
  // retrato aproximado no rosto sobre linhas verticais na cor do elemento, bordas pretas em diagonal e o nome embaixo;
  // entram em sequência e somem juntos (~1,7 s). list = [{ id, name, color }]
  // opts.quick: versão curta (Especial em Equipe com ligação), para não esconder os golpes
  teamCut(list, { quick = false } = {}) {
    const el = this.root.querySelector('#teamCut');
    if (!el) return;
    el.innerHTML = '';
    list.forEach((c, i) => {
      const p = document.createElement('div');
      p.className = 'tc-panel';
      p.style.setProperty('--c', c.color);
      p.style.animationDelay = `${i * 0.09}s`;
      const src = (this.cutPortraits && this.cutPortraits[c.id]) || (this.portraits && this.portraits[c.id]);
      if (src) {
        const img = document.createElement('img');
        img.src = src;
        img.alt = '';
        p.appendChild(img);
      }
      const n = document.createElement('b');
      n.textContent = c.name;
      p.appendChild(n);
      el.appendChild(p);
    });
    el.classList.remove('show');
    el.classList.toggle('quick', quick);
    void el.offsetWidth;
    el.classList.add('show');
    // terminou: tira o .show (mostrar o HUD de novo reinicia animações CSS — a tela reaparecia na luta seguinte)
    clearTimeout(this.teamCutT);
    this.teamCutT = setTimeout(() => { el.classList.remove('show', 'quick'); el.innerHTML = ''; }, quick ? 1000 : 1850);
  }

  // ENIGMA DA ESFINGE (combat/riddle.js): a pergunta e as quatro respostas no losango Y / X / B / A, com o botão de
  // quem responde (controle, teclado ou tela). r = null esconde. No celular, tocar na resposta também responde.
  riddle(r) {
    const el = this.riddleEl;
    if (!el) return;
    el.classList.toggle('on', !!r);
    el.classList.remove('done');
    if (!r) return;
    const inp = r.victim.input || {};
    const src = inp.source === 'cpu' ? 'gamepad' : inp.source;
    el.querySelector('small').textContent = tHud(`${r.sphinx.name} · ${r.victim.def.name} RESPONDE`);
    const said = tRiddle(r.idx); // a partida guarda o texto em português; a troca é só aqui, na tela
    el.querySelector('p').textContent = said(r.q);
    const box = el.querySelector('.ropts');
    box.innerHTML = '';
    for (const o of r.opts) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `ro ro-${o.key}`;
      b.dataset.key = o.key;
      b.innerHTML = `<kbd></kbd><span></span>`;
      b.querySelector('kbd').textContent = actionLabel(inp.index ?? 0, o.key, src);
      b.querySelector('span').textContent = said(o.text);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.onRiddleTap && this.onRiddleTap(o.key, r.victim); });
      box.appendChild(b);
    }
    this.riddleTick(r);
  }

  riddleTick(r) {
    const el = this.riddleEl;
    if (!el || !r) return;
    el.querySelector('.rt u').style.width = `${Math.max(0, r.left / 10) * 100}%`;
    if (r.phase === 'result' && !el.classList.contains('done')) {
      el.classList.add('done');
      el.querySelectorAll('.ro').forEach((b) => {
        const o = r.opts.find((x) => x.key === b.dataset.key);
        b.classList.toggle('right', o.right);
        b.classList.toggle('picked', o.key === r.chosen);
      });
      el.querySelector('small').textContent = tHud(r.right ? 'RESPOSTA CERTA — A ESFINGE PARALISA' : r.chosen ? 'RESPOSTA ERRADA — DEVORADO' : 'SEM RESPOSTA — DEVORADO');
    }
  }

  setCinematic(on) {
    this.letterbox.classList.toggle('on', on);
    this.root.classList.toggle('cine', on);
  }

  flash(color, time) {
    // (2026-11-26, acessibilidade) no máximo 3 clarões de tela por segundo (o seguro para fotossensibilidade):
    // golpes seguidos chamavam um clarão a cada acerto. Um clarão que chega antes de 1/3 s do anterior é ignorado
    const now = performance.now();
    if (now - (this.lastFlash ?? -Infinity) < FLASH_GAP_MS) return;
    this.lastFlash = now;
    const el = this.flashEl;
    el.style.background = color;
    el.style.transition = 'none';
    el.style.opacity = '0.8';
    void el.offsetWidth;
    el.style.transition = `opacity ${time * 3}s ease-out`;
    el.style.opacity = '0';
  }

  popup(i, text, color) {
    if (i > 1) i = 1; // no Outro Lado o 2º jogador é o lutador de número 2 (o 1 é o inimigo): pegar uma vida parava o quadro com erro
    const p = this.panels[i];
    const el = document.createElement('div');
    el.className = 'popup';
    el.textContent = tHud(text);
    el.style.color = color;
    el.style.top = '64px';
    el.style[i === 0 ? 'left' : 'right'] = `${30 + localRandom() * 120}px`;
    p.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }
}

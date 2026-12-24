// OUTRO LADO — a camada de HUD do modo (TODO §10), por cima do HUD de luta:
//  · o painel do jogador vai para o CANTO INFERIOR ESQUERDO e o do inimigo vira a barra do CHEFE no centro do alto
//    (classe .pve no #hud; ver styles.css);
//  · nível e barra de experiência, as melhorias da tentativa (e as sinergias), o objetivo da sala, a dica do momento;
//  · a escolha de melhoria ao subir de nível (3 cartas) — o jogo para enquanto escolhe.
import { tl, tHud } from '../i18n/index.js';
import { actionLabel } from '../ui/labels.js';
import { SYNERGIES, activeSynergies, countOf, xpForLevel, MAX_KIT, MAX_PASSIVE, slotsOf, getUpgrade, fusionHint, fusionProgress, FUSIONS } from './upgrades.js';
import { onHover } from '../ui/hover.js';
import { ForgeRules, FORJA } from './forja.js';
import { ingrSvg, iconHtml, coinSvg } from '../ui/lootIcons.js';

// A RECEITA À MOSTRA NA FASE (dono, 2026-11-21): cada ingrediente com o nível que tem / o que a fusão pede
const partHtml = (p) => `<span class="${p.have >= p.need ? 'ok' : ''}">${p.u.icon} ${esc(p.u.name)} ${p.have}/${p.need}</span>`;
// a carta de nível: as fusões em que ela entra (com o que a carta acrescenta) e se fecha alguma
function fusionCardHint(picks, id, completes, known) {
  const after = [...picks, id];
  const list = FUSIONS.filter((f) => known.includes(f.id)).filter((f) => !picks.includes(f.id) && f.evolve.needs.some(([x]) => x === id)).slice(0, 2);
  const rows = list.map((f) => {
    const parts = f.evolve.needs.map(([pid, need]) => ({ need, have: Math.min(need, countOf(after, pid)), u: getUpgrade(pid) }));
    return `<small class="fus${parts.every((p) => p.have >= p.need) ? ' ready' : ''}">⚗ ${esc(f.name)}: ${parts.map(partHtml).join(' + ')}</small>`;
  });
  return (completes ? `<small class="fus ready">⚗ ${tl('Completa uma FUSÃO: o próximo baú traz!')}</small>` : '') + rows.join('');
}
// embaixo da build: as fusões à vista (as que já têm algum ingrediente), as prontas em destaque
function fusionTrackHtml(picks, known) {
  const list = fusionProgress(picks, known).slice(0, 4);
  if (!list.length) return '';
  return `<div class="pv-fusions"><span>${tl('FUSÕES À VISTA')}</span>${list.map(({ f, parts, ready }) => `<div class="${ready ? 'ready' : ''}"><b>${f.icon} ${esc(f.name)}</b>${ready ? `<em>${tl('PRONTA: o próximo baú traz')}</em>` : parts.map(partHtml).join(' + ')}</div>`).join('')}</div>`;
}

// os graus como pontinhos (cheios até `n`; `was`: os que já tinha, o novo brilha)
const pipsHtml = (n, max, was = n) => Array.from({ length: max }, (_, i) => `<b class="${i < was ? 'on' : i < n ? 'new' : ''}"></b>`).join('');
// a linha do baú no idioma do momento (o nome e a descrição das melhorias já vêm traduzidos: passam como estão)
const trRow = (r) => ({ ...r, name: tHud(r.name), tag: tHud(r.tag), desc: tHud(r.desc) });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function fmtTime(t) {
  const cs = Math.floor((t || 0) * 100);
  const m = Math.floor(cs / 6000);
  const s = Math.floor(cs / 100) % 60;
  return `${m}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
}

// os ids da build sem repetir: os do KIT primeiro, depois as passivas (ids que a ficha ainda não registrou ficam de fora)
function buildIds(picks) {
  const ids = [...new Set(picks)].filter((id) => getUpgrade(id));
  return ids.sort((a, b) => (getUpgrade(b).kind === 'kit') - (getUpgrade(a).kind === 'kit'));
}

export class PveHud {
  constructor(hud) {
    this.hud = hud;
    this.root = hud.root;
    this.root.classList.add('pve');
    const el = document.createElement('div');
    el.id = 'pvehud';
    el.innerHTML = `
      <div class="pv-top"><small class="pv-place"></small><b class="pv-room"></b><span class="pv-obj"></span></div>
      <div class="pv-xp"><span class="pv-lv">NV 1</span><div class="pv-bar"><i></i></div><span class="pv-depth"></span></div>
      <div class="pv-ups"></div>
      <div class="pv-time" title="Cronômetro da dungeon (para speedrun)"><b>0:00</b><small>.00</small></div>
      <div class="pv-coins" title="Moedas: compram os personagens bloqueados">${coinSvg()} <b>0</b></div>
      <div class="pv-ingr" title="Ingredientes Ritualísticos: as melhorias da Aghata no hub">${ingrSvg()} <b>0</b></div>
      <div class="pv-hint"></div>
      <div class="pv-choose" hidden><div class="pv-panel"><h3></h3><p></p><div class="pv-cards"></div><div class="pv-build"></div><small class="pv-choose-hint"></small></div></div>
      <div class="pv-fade"></div>`;
    this.root.appendChild(el);
    this.el = el;
    this.q = (s) => el.querySelector(s);
    this.choice = null;
    this.lastUps = '';
  }

  setPlace(place, room) {
    this.q('.pv-place').textContent = tHud(place) || '';
    this.q('.pv-room').textContent = tHud(room) || '';
  }

  setObjective(text) {
    this.q('.pv-obj').textContent = tHud(text) || '';
  }

  // o recorde da fase (embaixo do cronômetro; null = ainda não tem)
  setRecord(t) {
    this.record = t || null;
    let el = this.q('.pv-rec');
    if (!el) { el = document.createElement('div'); el.className = 'pv-rec'; this.q('.pv-time').after(el); }
    el.textContent = t ? `${tl('RECORDE')} ${fmtTime(t)}` : tl('SEM RECORDE');
  }

  // cronômetro de speedrun (mm:ss.cc); pausa com o jogo (cartas, pausa)
  setTime(t) {
    const [m, c] = fmtTime(t).split('.');
    if (m !== this.lastT) { this.lastT = m; this.q('.pv-time b').textContent = m; }
    this.q('.pv-time small').textContent = `.${c}`;
    // passou do recorde: o cronômetro fica vermelho; abaixo dele, dourado
    if (this.record) this.q('.pv-time').classList.toggle('over', t > this.record);
    if (this.shield) this.ensureShield();
  }

  setCoins(n) {
    this.q('.pv-coins b').textContent = String(n);
  }

  // a SEGUNDA MOEDA (v6.1.0): os ingredientes da tentativa, logo abaixo das moedas
  setIngredients(n) {
    const el = this.q('.pv-ingr b');
    if (!el) return;
    el.textContent = String(n);
    const box = el.parentNode;
    box.classList.remove('pop');
    void box.offsetWidth;
    box.classList.add('pop');
  }

  // as chaves guardadas (portas com cadeado): só aparece com pelo menos uma
  setKeys(n) {
    const el = this.q('.pv-coins');
    let k = el.querySelector('.pv-keys');
    if (!k) { k = document.createElement('span'); k.className = 'pv-keys'; el.appendChild(k); }
    k.textContent = n > 0 ? `  · 🗝 ${n}` : '';
  }

  // as PROVAS do Enigma de Medo (a Escola Nostradamus): "PROVAS n/3"; null = some
  setClues(n, total) {
    const el = this.q('.pv-coins');
    let k = el.querySelector('.pv-clues');
    if (!k) { k = document.createElement('span'); k.className = 'pv-clues'; el.appendChild(k); }
    k.textContent = total ? `  · ${tl('PROVAS')} ${n}/${total}` : '';
  }

  // o ESCUDO DE MEDO da Degolificada: uma segunda vida (azul-acinzentada, em terços) por cima da vida amarela DELA.
  // n = terços que faltam tirar; total 0 = some. Vai na barra do painel ligado à chefe (no solo, a barra de chefe do
  // alto); no COOP os dois painéis são dos jogadores, então vai na barra do inimigo do alto (.pv-enemy) — antes o
  // escudo caía no painel 2, que no coop é a vida do P2. O painel é refeito às vezes (bindHud): ensureShield recoloca.
  setShield(n, total, boss = null) {
    this.shield = total ? { n, total, boss: boss || this.shield?.boss || null } : null;
    this.ensureShield(true);
  }

  shieldBar() {
    const boss = this.shield?.boss;
    const i = boss && this.hud.fighters ? this.hud.fighters.indexOf(boss) : -1;
    if (i >= 0 || !boss) return this.hud.panels?.[i >= 0 ? i : 1]?.querySelector('.bar.health');
    // coop: a barra do inimigo da vez (setEnemy), no alto (a de cima; a de baixo copia em ensureShield)
    return this.q('.pv-enemy:not(.low):not([hidden]) .pv-ebar');
  }

  ensureShield(force = false) {
    if (!this.shield) {
      this.el.querySelectorAll('.pv-ebar .pv-shieldbar').forEach((o) => o.remove());
      for (const p of this.hud.panels || []) p.querySelector('.pv-shieldbar')?.remove();
      return;
    }
    const bar = this.shieldBar();
    if (!bar) return;
    let el = bar.querySelector('.pv-shieldbar');
    if (el && !force) return;
    // a barra mudou de lugar (o painel foi refeito): tira o escudo de onde ele não é dela
    for (const o of [...(this.hud.panels || []).map((p) => p.querySelector('.pv-shieldbar')), this.q('.pv-enemy:not(.low) .pv-ebar .pv-shieldbar')]) if (o && o !== el) o.remove();
    if (!el) { el = document.createElement('div'); el.className = 'pv-shieldbar'; bar.appendChild(el); }
    const { n, total } = this.shield;
    el.innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
    // a metade da direita da tela dividida: a mesma barra azul
    const low = this.q('.pv-enemy.low:not([hidden]) .pv-ebar');
    if (low && bar.closest('.pv-enemy')) {
      let e2 = low.querySelector('.pv-shieldbar');
      if (!e2) { e2 = document.createElement('div'); e2.className = 'pv-shieldbar'; low.appendChild(e2); }
      e2.innerHTML = el.innerHTML;
    }
  }

  flashShield() {
    const el = this.shieldBar()?.querySelector('.pv-shieldbar');
    if (!el) return;
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
  }

  // o que saiu do BAÚ: um cartão discreto (título + linhas ícone · nome · nível), some sozinho
  loot(title, rows, tier = 1) {
    rows = rows.map(trRow);
    let el = this.q('.pv-loot');
    if (!el) { el = document.createElement('div'); el.className = 'pv-loot'; this.el.appendChild(el); }
    el.dataset.tier = String(Math.min(3, tier));
    el.innerHTML = `<small>${esc(tHud(title))}</small>` + rows.map((r) => `<div><i>${iconHtml(r.icon, esc)}</i><b>${esc(r.name)}</b><em>${esc(r.tag)}</em></div>`).join('');
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
  }

  // A PROTEÇÃO de quem se escondeu (a Árvore Anciã do Samhain: os aldeões no arsenal sob a árvore; pedido do dono,
  // 2026-11-19: "uma barra de vida pra mostrar o quão protegidas as pessoas que estão na arvore estão"). k de 0 a 1;
  // null = some. `hit` pisca a barra.
  setWard(k, label = '', hit = false) {
    let el = this.q('.pv-ward');
    if (k == null) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.className = 'pv-ward';
      el.innerHTML = '<small></small><div class="pv-wbar"><i></i></div><b></b>';
      this.el.appendChild(el);
    }
    const pct = Math.max(0, Math.min(1, k));
    el.querySelector('small').textContent = tHud(label);
    el.querySelector('i').style.width = `${(pct * 100).toFixed(1)}%`;
    el.querySelector('b').textContent = `${Math.ceil(pct * 100)}%`;
    el.dataset.lv = pct > 0.5 ? 'ok' : pct > 0.25 ? 'warn' : 'low';
    if (hit) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  }

  // O CRONÔMETRO DO KERBEROS (pve/kerberosInferno.js SURVIVE): quanto tempo você aguenta e o bônus de moedas. null = some
  setSurvive(time, sub = '', rage = 1) {
    let el = this.q('.pv-survive');
    if (time == null) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.className = 'pv-survive';
      el.innerHTML = `<small>${tHud('AGUENTE O KERBEROS')}</small><b></b><span></span>`;
      this.el.appendChild(el);
    }
    el.querySelector('b').textContent = time;
    el.querySelector('span').textContent = tHud(sub);
    el.dataset.rage = rage >= 1.36 ? '3' : rage > 1.1 ? '2' : rage > 1 ? '1' : '0';
  }

  // o nome do golpe de uma criatura: pequeno, no canto (pedido do dono, 2026-11-06)
  moveName(text) {
    let el = this.q('.pv-move');
    if (!el) { el = document.createElement('div'); el.className = 'pv-move'; this.el.appendChild(el); }
    el.textContent = tHud(text);
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
  }

  // AVISO DA TRAVA DE MIRA (pedido do dono, 2026-11-21: "um aviso visual que a trava de mira está ligada ou desligada"):
  // um selo fixo por jogador (no coop, um em cada metade da tela) com o estado e a tecla; pisca ao trocar.
  setLock(i, on, key = 'F', split = false) {
    this.locks = this.locks || [];
    let el = this.locks[i];
    if (!el) {
      el = document.createElement('div');
      el.className = `pv-lock p${i + 1}`;
      el.innerHTML = '<i></i><b></b><kbd></kbd>';
      this.el.appendChild(el);
      this.locks[i] = el;
    }
    const st = `${on}|${key}|${split}`;
    if (el.dataset.st === st) return;
    const changed = el.dataset.st && el.dataset.st.split('|')[0] !== String(on);
    el.dataset.st = st;
    el.classList.toggle('on', on);
    el.classList.toggle('split', split);
    el.title = tl(on ? 'Trava de mira LIGADA: a câmera segue o alvo' : 'Trava de mira DESLIGADA: câmera livre');
    el.querySelector('i').textContent = on ? '◎' : '○';
    el.querySelector('b').textContent = tl(on ? 'MIRA TRAVADA' : 'MIRA LIVRE');
    el.querySelector('kbd').textContent = key;
    if (changed) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  }

  hint(text) {
    const h = this.q('.pv-hint');
    h.textContent = tHud(text) || '';
    h.classList.toggle('on', !!text);
  }

  setRun(run, depth) {
    this.q('.pv-lv').textContent = `${tl('NV')} ${run.level}`;
    this.q('.pv-bar i').style.width = `${Math.min(100, (run.xp / xpForLevel(run.level)) * 100)}%`;
    this.q('.pv-depth').textContent = ''; // fases separadas (2026-11-14): a profundidade é a da fase, não aparece
    const key = run.picks.join(',');
    if (key === this.lastUps) return;
    this.lastUps = key;
    // os golpes do KIT primeiro (com a borda roxa), depois as passivas
    const ids = buildIds(run.picks);
    const syn = activeSynergies(run.picks);
    this.q('.pv-ups').innerHTML = ids.map((id) => {
      const u = getUpgrade(id);
      const n = countOf(run.picks, id);
      // fusão (roxa) e achado da fase (verde) com a borda própria
      const cls = u.kind === 'kit' ? 'act' : u.kind === 'fusion' ? 'fus' : u.kind === 'relic' ? 'rel' : '';
      return `<span class="pv-up ${cls}" title="${esc(u.name)}: ${esc(u.desc)}"><i>${u.icon}</i><s>${pipsHtml(n, u.max)}</s></span>`;
    }).join('') + syn.map((s) => `<span class="pv-syn" title="${esc(s.desc)}">${esc(s.name)}</span>`).join('');
  }

  // a escolha ao subir de nível, no estilo Vampire Survivors: uma lista de linhas (ícone, nome, NOVO! ou o nível que
  // vai ganhar, a descrição) e, embaixo, a build atual. onPick(id). Também pode clicar/tocar
  // who: quem escolhe (coop: P1 e P2 alternam); noClick: online o clique não vale (só o controle/teclado, que viaja
  // na rede); mine: esta tela é de quem escolhe
  openChoice(choices, run, onPick, { who = 0, coop = false, noClick = false, mine = true, title = 'SUBIU DE NÍVEL!', sub = 'Escolha uma melhoria para esta tentativa', what = 'a melhoria' } = {}) {
    const box = this.q('.pv-choose');
    const picks = run.picks || [];
    const known = this.known || []; // as fusões já descobertas (o Dungeon põe): só delas a receita aparece
    this.choice = { choices, index: 0, onPick, who };
    const panel = box.querySelector('.pv-panel') || box;
    const head = panel.querySelector('.pv-who') || panel.insertBefore(Object.assign(document.createElement('div'), { className: 'pv-who' }), panel.firstChild);
    head.hidden = !coop;
    head.textContent = coop ? tl(mine ? 'P{n}: sua vez de escolher {x} do grupo' : 'O P{n} está escolhendo {x} do grupo…', { n: who + 1, x: tl(what) }) : '';
    panel.querySelector('h3').textContent = tHud(title);
    panel.querySelector('h3 + p').textContent = tHud(sub);
    panel.querySelector('.pv-choose-hint').textContent = tHud('▲ ▼ escolhe · A/× ou Enter confirma · clique/toque também');
    this.q('.pv-cards').innerHTML = choices.map((u, i) => {
      if (u.reward) return `<div class="pv-card" data-i="${i}"><i>${iconHtml(u.icon, (s) => s)}</i><div><b>${esc(u.name)}</b><p>${esc(u.desc)}</p></div></div>`;
      const n = countOf(picks, u.id);
      const syn = SYNERGIES.filter((s) => s.needs.includes(u.id));
      const ready = syn.filter((s) => s.needs.every((x) => x === u.id || picks.includes(x)));
      const tag = n ? `${tl('nv')} ${n + 1}` : u.chest ? tl('NOVA DO BAÚ!') : tl('NOVO!');
      const kind = u.kind === 'kit' ? `<u class="act">${coop ? esc(u.who) : tl('SEU KIT')}</u>` : `<u>${tl('PASSIVA')}</u>`;
      // a PISTA DA FUSÃO (2026-11-20): a carta que entra numa receita avisa; a que completa, avisa mais forte
      const fh = u.kind === 'kit' ? null : fusionHint(picks, u.id, known);
      // e desde 2026-11-21 diz QUAL fusão e o que falta nela (dono: "mostre quais melhorias são necessárias")
      const fus = fh && fh.part ? fusionCardHint(picks, u.id, fh.completes, known) : '';
      return `<div class="pv-card ${u.kind === 'kit' ? 'act' : ''}" data-i="${i}"><i>${u.icon}</i><div><b>${kind}${esc(u.name)}<em class="${n ? '' : 'new'}">${tag}</em></b><p>${esc(u.desc)}</p><s>${pipsHtml(n + 1, u.max, n)}</s>${ready.length ? `<small class="ready">★ ${tl('Liga a sinergia')} ${ready.map((s) => esc(s.name)).join(', ')}!</small>` : syn.length ? `<small>${tl('Sinergia:')} ${syn.map((s) => esc(s.name)).join(', ')}</small>` : ''}${fus}</div></div>`;
    }).join('');
    const ids = buildIds(picks);
    const kitChar = choices.find((u) => u.kind === 'kit')?.char;
    this.q('.pv-build').innerHTML = `<span>Build (${tl('nv')} ${run.level}) · ${tl('kit')} ${slotsOf(picks, 'kit', kitChar)}/${MAX_KIT} · ${tl('passivas')} ${slotsOf(picks, 'passive')}/${MAX_PASSIVE}</span>` + (ids.length ? ids.map((id) => {
      const u = getUpgrade(id);
      return `<span class="pv-up ${u.kind === 'kit' ? 'act' : ''}" title="${esc(u.name)}"><i>${u.icon}</i><s>${pipsHtml(countOf(picks, id), u.max)}</s></span>`;
    }).join('') : `<em>${tl('nenhuma melhoria ainda')}</em>`) + fusionTrackHtml(picks, known);
    box.hidden = false;
    if (!noClick) box.querySelectorAll('.pv-card').forEach((c) => c.addEventListener('click', () => { if (!this.choice) return; this.choice.index = Number(c.dataset.i); this.pick(); }));
    if (!noClick) box.querySelectorAll('.pv-card').forEach((c) => onHover(c, () => { const i = Number(c.dataset.i); if (this.choice && this.choice.index !== i) { this.choice.index = i; this.renderChoice(); } }));
    this.renderChoice();
  }

  // A TELA DO BAÚ (pedido do dono, 2026-11-21, com o print de referência em docs/referencias/bau-descricao-habilidade.png):
  // os itens que saíram em ARCO sobre o baú aberto e, embaixo, o painel do item da vez com ícone, nome, o nível (e as
  // bolinhas), o contador "1/5" e a DESCRIÇÃO do que ele faz. ◀ ▶ (ou passar o mouse/tocar) troca o item; OK fecha.
  // Usa o mesmo `this.choice` das cartas (o jogo fica parado enquanto está aberta). rows: { icon, name, tag, desc,
  // level, max, color }
  openChestShow(rows, { title = 'Baú', tier = 1, onDone, who = 0, noClick = false } = {}) {
    rows = rows.map(trRow);
    let box = this.q('.pv-chestshow');
    if (!box) {
      box = document.createElement('div');
      box.className = 'pv-chestshow';
      box.innerHTML = '<div class="pv-cs"><small class="pv-cs-title"></small><div class="pv-cs-items"></div><div class="pv-cs-chest"><i class="lid"></i><i class="body"></i><i class="glow"></i></div><button class="pv-cs-ok" type="button">OK</button><div class="pv-cs-info"><header><span class="pv-cs-lv"></span><b class="pv-cs-name"></b><span class="pv-cs-n"></span></header><div class="pv-cs-row"><i class="pv-cs-icon"></i><div><p class="pv-cs-desc"></p><s class="pv-cs-pips"></s></div></div></div><small class="pv-cs-hint">◀ ▶ vê cada item · A/× ou Enter fecha</small></div>';
      this.el.appendChild(box);
    }
    box.dataset.tier = String(Math.min(3, tier));
    box.querySelector('.pv-cs-title').textContent = tHud(title);
    box.querySelector('.pv-cs-hint').textContent = tHud('◀ ▶ vê cada item · A/× ou Enter fecha');
    const n = rows.length;
    // o arco: do item da esquerda ao da direita, mais alto no meio
    box.querySelector('.pv-cs-items').innerHTML = rows.map((r, i) => {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const x = 50 + (t - 0.5) * Math.min(80, 22 * (n - 1));
      const y = 62 - Math.sin(t * Math.PI) * (n > 1 ? 44 : 30);
      return `<span class="pv-cs-item" data-i="${i}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--c:${r.color || '#ffd84a'};animation-delay:${(0.08 * i).toFixed(2)}s"><i>${iconHtml(r.icon, esc)}</i></span>`;
    }).join('');
    this.choice = { chest: true, rows, index: 0, who, onPick: () => onDone && onDone(), choices: rows };
    box.hidden = false;
    box.classList.remove('on');
    void box.offsetWidth;
    box.classList.add('on');
    if (!noClick) {
      box.querySelectorAll('.pv-cs-item').forEach((el) => {
        const go = () => { const i = Number(el.dataset.i); if (this.choice && this.choice.chest && this.choice.index !== i) { this.choice.index = i; this.renderChest(); } };
        onHover(el, go);
        el.addEventListener('click', go);
      });
      box.querySelector('.pv-cs-ok').onclick = () => { if (this.choice && this.choice.chest) this.pick(); };
    }
    this.renderChest();
  }

  // A TAVERNA DE SANTO BERÇO (dono, 2026-12-21: "tem que ter um taverneiro na taverna explicando as comidas antes de
  // pegar … falaria com ele, abriria um HUD com diálogo dele e seleção de quais comidas você quer"): à esquerda quem
  // fala e a fala dele (muda com o prato em foco: ele explica o que serve), à direita os pratos e, por último, SAIR.
  // Usa o mesmo `this.choice` das cartas (o mundo para). items: { id, icon, name, effect, line, taken, blocked };
  // onTake(id) → a nova fala (ou null: não serviu); onDone() ao sair
  openTavern({ title = 'A Taverna', speaker = 'O Taverneiro', menu = 'Cardápio', portrait = '', intro = '', closed = '', bye = 'Até mais', items = [], onTake, onDone, who = 0, noClick = false } = {}) {
    let box = this.q('.pv-tavern:not(.pv-forge)');
    if (!box) {
      box = document.createElement('div');
      box.className = 'pv-tavern';
      // à esquerda o Taverneiro (o retrato do modelo numa moldura de madeira, com a placa do nome); à direita a fala dele
      // num balão e os pratos num QUADRO-NEGRO de cardápio, a giz
      box.innerHTML = '<div class="pv-tv"><figure class="pv-tv-who"><div class="pv-tv-frame"><img class="pv-tv-img" alt=""><i class="pv-tv-face" aria-hidden="true"></i></div><figcaption><small class="pv-tv-title"></small><b class="pv-tv-name"></b></figcaption></figure><div class="pv-tv-side"><p class="pv-tv-say" aria-live="polite"></p><div class="pv-tv-board"><h3 class="pv-tv-menu"></h3><div class="pv-tv-items" role="listbox"></div></div><small class="pv-tv-hint">▲ ▼ escolhe · A/× ou Enter pede · Esc sai</small></div></div>';
      this.el.appendChild(box);
    }
    box.querySelector('.pv-tv-title').textContent = title;
    box.querySelector('.pv-tv-name').textContent = speaker;
    box.querySelector('.pv-tv-menu').textContent = menu;
    const img = box.querySelector('.pv-tv-img');
    img.hidden = !portrait;
    if (portrait) img.src = portrait;
    box.querySelector('.pv-tv-face').hidden = !!portrait; // sem o retrato (modelo não carregou): o rosto desenhado
    const rows = [...items, { id: '__bye', bye: true, name: bye }];
    this.choice = { tavern: true, rows, choices: rows, index: 0, who, onTake, onDone, intro, closed, t: 0, say: closed || intro, justSaid: true, net: noClick }; // abre com a saudação (ou o aviso da cozinha fechada)
    const first = rows.findIndex((r) => !r.bye && !r.taken && !r.blocked);
    this.choice.index = first < 0 ? rows.length - 1 : first;
    box.querySelector('.pv-tv-hint').textContent = noClick ? tl('▲ ▼ escolhe · A/× pede') : tl('▲ ▼ escolhe · A/× ou Enter pede · Esc sai'); // sem teclado (P2, rede): sai pelo "Até mais"
    box.hidden = false;
    this.renderTavern(true);
    if (!noClick) {
      box.querySelectorAll('.pv-tv-item').forEach((el) => {
        const i = Number(el.dataset.i);
        onHover(el, () => { const c = this.choice; if (c && c.tavern && c.index !== i) { c.index = i; this.renderTavern(); } });
        el.addEventListener('click', () => { const c = this.choice; if (c && c.tavern) { c.index = i; this.tavernConfirm(); } });
      });
    }
  }

  renderTavern(build = false) {
    const c = this.choice;
    const box = this.q('.pv-tavern:not(.pv-forge)');
    if (!c || !c.tavern || !box) return;
    const list = box.querySelector('.pv-tv-items');
    if (build) {
      list.innerHTML = c.rows.map((r, i) => r.bye
        ? `<button type="button" class="pv-tv-item bye" data-i="${i}" role="option"><b>${esc(r.name)}</b></button>`
        : `<button type="button" class="pv-tv-item" data-i="${i}" role="option"><i>${esc(r.icon || '•')}</i><div><span><b>${esc(r.name)}</b><u aria-hidden="true"></u><em></em></span><p>${esc(r.effect)}</p></div></button>`).join('');
    }
    list.querySelectorAll('.pv-tv-item').forEach((el, i) => {
      const r = c.rows[i];
      el.classList.toggle('on', i === c.index);
      el.classList.toggle('taken', !!r.taken);
      el.classList.toggle('off', !!r.blocked);
      el.setAttribute('aria-selected', String(i === c.index));
      const tag = el.querySelector('em');
      if (tag) tag.textContent = tHud(r.taken ? 'SERVIDO' : r.blocked ? (r.need ? 'FAVOR' : 'SEM') : 'PEDIR');
    });
    // a fala: a do prato em foco (ainda não servido); senão a última coisa que ele disse
    const r = c.rows[c.index];
    // num prato que ainda pede favor, ele diz qual (r.need)
    const say = r && !r.bye && !r.taken && (!r.blocked || r.need) && !c.justSaid ? (r.blocked ? r.need : r.line) : c.say;
    box.querySelector('.pv-tv-say').textContent = say ? `“${say}”` : '';
  }

  tavernConfirm() {
    const c = this.choice;
    if (!c || !c.tavern) return;
    const r = c.rows[c.index];
    if (!r || r.bye) { this.closeTavern(); return; }
    if (r.taken || r.blocked) return;
    const said = c.onTake ? c.onTake(r.id) : null;
    if (said == null) return;
    r.taken = true;
    c.say = said;
    c.justSaid = true; // a resposta fica na tela até ele trocar de prato
    // o foco vai para o próximo prato que falta (ou para SAIR)
    const next = c.rows.findIndex((q) => !q.bye && !q.taken && !q.blocked);
    c.index = next < 0 ? c.rows.length - 1 : next;
    this.renderTavern();
  }

  closeTavern() {
    const c = this.choice;
    if (!c || !c.tavern) return;
    this.choice = null;
    const box = this.q('.pv-tavern:not(.pv-forge)');
    if (box) box.hidden = true;
    if (c.onDone) c.onDone();
  }

  // A FORJA (pve/forja.js): o Ferreiro numa moldura à esquerda; à direita o ferro na bigorna esquentando, o botão da vez
  // dentro de um anel que esvazia com o tempo e a fala dele. O mundo fica parado (Dungeon.choosing)
  // players: 2 no coop (cada botão é de um, com a cor e o P1/P2 dele); sources: o aparelho de cada um (a tecla certa);
  // net: no coop em rede o Esc não fecha (a tecla não viaja na sincronia)
  openForge({ title = 'A Ferraria', speaker = 'O Ferreiro', portrait = '', intro = '', win = '', lose = '', again = '', source, sources = null, players = 1, net = false, who = 0, live = false, half = null, away = false, onDone } = {}) {
    let box = this.q('.pv-forge');
    if (!box) {
      box = document.createElement('div');
      box.className = 'pv-tavern pv-forge';
      box.innerHTML = '<div class="pv-tv"><figure class="pv-tv-who"><div class="pv-tv-frame"><img class="pv-tv-img" alt=""><i class="pv-tv-face" aria-hidden="true"></i></div><figcaption><small class="pv-tv-title"></small><b class="pv-tv-name"></b></figcaption></figure><div class="pv-tv-side"><p class="pv-tv-say" aria-live="polite"></p><div class="pv-fg-anvil"><div class="pv-fg-key"><i></i><b></b><em class="pv-fg-who"></em></div><div class="pv-fg-bar"><span></span></div><div class="pv-fg-sparks" aria-hidden="true"></div></div><small class="pv-tv-hint"></small></div></div>';
      this.el.appendChild(box);
    }
    box.querySelector('.pv-tv-title').textContent = title;
    box.querySelector('.pv-tv-name').textContent = speaker;
    const img = box.querySelector('.pv-tv-img');
    img.hidden = !portrait;
    if (portrait) img.src = portrait;
    box.querySelector('.pv-tv-face').hidden = !!portrait;
    this[live ? 'side' : 'choice'] = { forge: true, away, choices: [0], index: 0, who, onDone, rules: new ForgeRules(Math.random, players), count: FORJA.intro, wait: 0, say: intro, texts: { win, lose, again }, source, sources: sources || [source, source], net, end: 0, flash: '' };
    box.classList.toggle('half0', half === 0);
    box.classList.toggle('half1', half === 1);
    box.hidden = away;
    this.renderForge();
  }

  // side: a forja de um jogador só, com o mundo andando (vila.js openForge)
  renderForge() {
    const c = this.side || this.choice;
    const box = this.q('.pv-forge');
    if (!c || !c.forge || !box || c.away) return;
    const R = c.rules;
    const key = box.querySelector('.pv-fg-key');
    const counting = c.count > 0;
    const waiting = counting || c.wait > 0 || R.result;
    key.classList.toggle('wait', !!waiting && !counting);
    key.classList.toggle('count', counting);
    key.classList.toggle('hit', c.flash === 'hit');
    key.classList.toggle('miss', c.flash === 'miss');
    const coop = R.players > 1;
    const mine = coop ? R.who : c.who;
    key.querySelector('b').textContent = counting ? String(Math.ceil(c.count)) : waiting ? '' : actionLabel(mine, R.want, c.sources[mine] || c.source);
    // no coop o anel tem a cor de quem aperta (P1 azul, P2 vermelho) e o nome dele embaixo
    key.classList.toggle('p1', coop && !counting && !waiting && R.who === 0);
    key.classList.toggle('p2', coop && !counting && !waiting && R.who === 1);
    key.querySelector('.pv-fg-who').textContent = coop && !counting && !waiting ? `P${R.who + 1}` : '';
    key.style.setProperty('--left', counting ? c.count % 1 || 1 : waiting ? 1 : Math.max(0, R.left / R.limit));
    const heat = R.hits / FORJA.heat;
    box.querySelector('.pv-fg-bar span').style.width = `${Math.round(heat * 100)}%`;
    box.querySelector('.pv-fg-anvil').style.setProperty('--heat', heat.toFixed(2));
    box.querySelector('.pv-fg-anvil').dataset.cool = String(R.misses);
    box.querySelector('.pv-tv-say').textContent = c.say ? `“${c.say}”` : '';
    box.querySelector('.pv-tv-hint').textContent = R.result ? '' : `${R.hits}/${FORJA.heat} · ${'✕'.repeat(R.misses)}${'·'.repeat(FORJA.cool - R.misses)}`;
  }

  // dt: o passo da simulação (não o relógio da tela: no coop em rede os dois computadores contam igual)
  updateForge(input, audio, dt = 1 / 60) {
    const c = this.side || this.choice;
    if (c.away) audio = { play() {} };
    dt = Math.min(0.1, dt);
    const p = input.players[c.rules.players > 1 ? c.rules.who : c.who || 0] || {};
    if (c.end) { // o resultado na tela um instante, e fecha
      if ((c.end -= dt) <= 0) this.closeForge();
      return !!(this.side || this.choice);
    }
    if (c.count > 0) { // a contagem 3-2-1: os botões apertados agora não contam
      const before = Math.ceil(c.count);
      c.count -= dt;
      if (Math.ceil(c.count) !== before) audio.play(c.count > 0 ? 'select' : 'confirm');
      this.renderForge();
      return true;
    }
    if (c.wait > 0) { c.wait -= dt; this.renderForge(); return true; }
    const r = c.rules.step(dt, p.pressed || {});
    if (r) {
      c.flash = r;
      c.wait = FORJA.gap;
      audio.play(r === 'hit' ? 'hit' : 'select');
      if (c.rules.result) {
        const won = c.rules.result === 'win';
        c.say = won ? c.texts.win : c.texts.lose;
        audio.play(won ? 'confirm' : 'select');
        c.end = 2.6;
      }
    } else if (c.wait <= 0) c.flash = '';
    this.renderForge();
    return true;
  }

  closeForge() {
    const c = this.side || this.choice;
    if (!c || !c.forge) return;
    if (this.side) this.side = null; else this.choice = null;
    const box = this.q('.pv-forge');
    if (box) box.hidden = true;
    if (c.onDone) c.onDone(c.rules.result || 'quit');
  }

  renderChest() {
    const c = this.choice;
    const box = this.q('.pv-chestshow');
    if (!c || !c.chest || !box) return;
    const r = c.rows[c.index] || {};
    box.querySelectorAll('.pv-cs-item').forEach((el, i) => el.classList.toggle('on', i === c.index));
    box.querySelector('.pv-cs-lv').textContent = r.level ? tl('nível {n}', { n: r.level }) : (r.tag || '');
    box.querySelector('.pv-cs-name').textContent = r.name || '';
    box.querySelector('.pv-cs-n').textContent = `${c.index + 1}/${c.rows.length}`;
    const ic = box.querySelector('.pv-cs-icon');
    ic.innerHTML = iconHtml(r.icon || '', esc);
    ic.style.setProperty('--c', r.color || '#ffd84a');
    box.querySelector('.pv-cs-desc').innerHTML = esc(r.desc || '') + (r.tag && r.level ? ` <em>${esc(r.tag)}</em>` : '');
    box.querySelector('.pv-cs-pips').innerHTML = r.max ? pipsHtml(r.level, r.max, r.level - 1) : '';
  }

  renderChoice() {
    if (!this.choice) return;
    if (this.choice.chest) { this.renderChest(); return; }
    if (this.choice.tavern) { this.renderTavern(); return; }
    if (this.choice.forge) { this.renderForge(); return; }
    this.el.querySelectorAll('.pv-card').forEach((c, i) => c.classList.toggle('on', i === this.choice.index));
  }

  // menu das cartas: devolve true enquanto estiver aberto
  updateChoice(input, audio, dt = 1 / 60) {
    if (!this.choice) return false;
    const p = input.players[this.choice.who || 0];
    const n = this.choice.choices.length;
    // a tela do baú: ◀ ▶ troca o item, confirmar fecha (o primeiro instante ignora o botão que abriu o baú)
    if (this.choice.chest) {
      this.choice.t = (this.choice.t || 0) + 1;
      if (p.menu.up || p.menu.left) { this.choice.index = (this.choice.index + n - 1) % n; audio.play('select'); this.renderChest(); }
      if (p.menu.right || p.menu.down) { this.choice.index = (this.choice.index + 1) % n; audio.play('select'); this.renderChest(); }
      if (this.choice.t > 20 && (p.pressed.jump || p.pressed.interact || (!this.choice.who && input.keyPressedOnce('Enter')))) { audio.play('confirm'); this.pick(); }
      return !!this.choice;
    }
    if (this.choice.forge) {
      if (!this.choice.who && !this.choice.net && input.keyPressedOnce('Escape')) { audio.play('select'); this.closeForge(); return false; }
      return this.updateForge(input, audio, dt);
    }
    // a Taverna: ▲ ▼ troca, confirmar pede (ou sai), Esc sai (o primeiro instante ignora o botão que abriu a tela)
    if (this.choice.tavern) {
      const c = this.choice;
      c.t += 1;
      const move = (k) => { c.index = (c.index + n + k) % n; c.justSaid = false; audio.play('select'); this.renderTavern(); };
      if (p.menu.up || p.menu.left) move(-1);
      if (p.menu.down || p.menu.right) move(1);
      if (c.t > 12 && (p.pressed.jump || p.pressed.interact || (!c.who && !c.net && input.keyPressedOnce('Enter')))) { audio.play('confirm'); this.tavernConfirm(); }
      else if (c.t > 12 && !c.who && !c.net && input.keyPressedOnce('Escape')) { audio.play('select'); this.closeTavern(); }
      else if (c.t > 12 && (c.net || c.who) && p.pressed.physical) { audio.play('select'); this.closeTavern(); } // em rede (e o P2, sem teclado) o Esc vira o físico
      return !!this.choice;
    }
    if (p.menu.up || p.menu.left) { this.choice.index = (this.choice.index + n - 1) % n; audio.play('select'); this.renderChoice(); }
    if (p.menu.right || p.menu.down) { this.choice.index = (this.choice.index + 1) % n; audio.play('select'); this.renderChoice(); }
    if (p.pressed.jump || (!this.choice.who && input.keyPressedOnce('Enter'))) { audio.play('confirm'); this.pick(); }
    return !!this.choice;
  }

  pick() {
    const c = this.choice;
    if (!c) return;
    if (c.tavern) { this.closeTavern(); return; }
    if (c.forge) { this.closeForge(); return; }
    this.choice = null;
    if (c.chest) {
      const box = this.q('.pv-chestshow');
      if (box) box.hidden = true;
      c.onPick();
      return;
    }
    this.q('.pv-choose').hidden = true;
    c.onPick(c.choices[c.index].id);
  }

  // só a tela de um (a porta de uma casa da vila): a metade dele na tela dividida, nada na tela do outro em rede
  fadeOne(i, on, time = 0.4) {
    const d = this.dungeon;
    if (d.net && d.local !== i) return;
    if (d.net || !d.coop) { this.fade(on, time); return; }
    const k = `half${i}`;
    let f = this.q(`.pv-fade.${k}`);
    if (!f) { f = document.createElement('div'); f.className = `pv-fade ${k}`; this.el.appendChild(f); f.offsetWidth; } // offsetWidth: sem isto a 1ª transição não anima
    f.style.transition = `opacity ${time}s`;
    f.classList.toggle('on', on);
  }

  fade(on, time = 0.6) {
    const f = this.q('.pv-fade');
    f.style.transition = `opacity ${time}s`;
    f.classList.toggle('on', on);
  }

  // COOP LOCAL: a vida do inimigo da vez (os dois painéis da HUD são dos jogadores) e a linha do meio da tela dividida
  // Na tela dividida (coop local) a barra aparece nas DUAS metades (pedido do dono, 2026-11-06): .pv-enemy na da esquerda e
  // .pv-enemy.low na da direita (lado a lado desde 2026-11-20); o escudo da Degolificada vai nas duas (ensureShield)
  setEnemy(name, frac, sig = false) {
    name = tHud(name);
    const els = [this.enemyBar('pv-enemy', true)];
    if (this.split) els.push(this.enemyBar('pv-enemy low', true));
    else this.q('.pv-enemy.low')?.remove();
    for (const el of els) {
      el.hidden = name == null;
      el.classList.toggle('sig', !!sig);
      if (name == null) continue;
      const b = el.querySelector('b');
      if (b.textContent !== name) b.textContent = name;
      el.querySelector('i').style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`;
    }
  }

  enemyBar(cls, make) {
    let el = this.q('.' + cls.split(' ').join('.') + (cls.includes('low') ? '' : ':not(.low)'));
    if (!el && make) {
      el = document.createElement('div');
      el.className = cls;
      el.innerHTML = '<b></b><div class="pv-ebar"><i></i></div>';
      this.el.appendChild(el);
    }
    return el;
  }

  // EXPEDIÇÃO ONLINE: o nome do parceiro em cima do personagem dele (x, y em pixels da tela; null esconde)
  setMate(name, x, y, color = '#7ec8ff') {
    if (name) name = name.replace(' (caído)', () => ` (${tHud('caído')})`); // o nome é do jogador: só o estado traduz
    let el = this.q('.pv-mate');
    if (!el) { el = document.createElement('div'); el.className = 'pv-mate'; this.el.appendChild(el); }
    if (name === null || x === null) { el.hidden = true; return; }
    el.hidden = false;
    if (el.textContent !== name) el.textContent = name;
    el.style.color = color;
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
  }

  // VOLTAR À VIDA: a oferta (null esconde). o = { price, t, who: [{ name, coins, ok }], coop }
  showRevive(o) {
    // VOLTAR À VIDA (refeito: pedido do dono, 2026-11-14 — "não tem nenhum botão, indicação visual"): dois CARTÕES
    // (pagar / desistir) que se escolhem com a direção, o mouse ou o dedo; a barra do tempo esvazia; as teclas reais
    let el = this.q('.pv-revive');
    if (!o) { if (el) el.hidden = true; this.reviveKey = null; return; }
    if (!el) { el = document.createElement('div'); el.className = 'pv-revive'; this.el.appendChild(el); }
    el.hidden = false;
    const ok = o.who.some((w) => w.ok);
    const key = JSON.stringify([o.price, o.who, o.coop, o.sel]);
    if (this.reviveKey !== key) {
      this.reviveKey = key;
      const a = actionLabel(0, 'jump');
      const b = actionLabel(0, 'physical');
      const rows = o.who.map((w) => `<span class="${w.ok ? 'ok' : 'no'}">${esc(w.name)} <b>${coinSvg()} ${w.coins}</b></span>`).join('');
      el.innerHTML = `<div class="pv-panel">
        <small class="rv-k">${tl('VOCÊ CAIU')}</small>
        <h3>${tl('VOLTAR À VIDA?')}</h3>
        <div class="rv-time"><i></i></div>
        <div class="pv-cards rv-cards">
          <div class="pv-card rv-yes ${o.sel === 0 ? 'on' : ''} ${ok ? '' : 'off'}" data-rv="0"><i>✚</i><div><b>${tl('VOLTAR')} <em class="new">${coinSvg()} ${o.price}</em></b><p>${tl(o.coop ? 'Os dois voltam de pé com metade da vida (paga quem confirmar).' : 'Você volta de pé com metade da vida.')}</p></div><kbd>${esc(a)} / A</kbd></div>
          <div class="pv-card rv-no ${o.sel === 1 ? 'on' : ''}" data-rv="1"><i>✕</i><div><b>${tl('DESISTIR')}</b><p>${tl('A tentativa acaba aqui e você vê o resultado.')}</p></div><kbd>${esc(b)} / B</kbd></div>
        </div>
        <div class="rv-who">${rows}</div>
        <small class="rv-hint">${tl('▲ ▼ escolhe · {a} confirma · {b} desiste', { a: `${esc(a)} / A`, b: `${esc(b)} / B` })}</small>
      </div>`;
      el.querySelectorAll('[data-rv]').forEach((c) => c.addEventListener('click', () => { this.reviveClick = Number(c.dataset.rv); }));
    }
    const bar = el.querySelector('.rv-time i');
    if (bar) bar.style.width = `${Math.max(0, Math.min(1, o.left)) * 100}%`;
    el.classList.toggle('urgent', o.t <= 4);
  }

  setSplit(on) {
    this.split = !!on;
    this.el.classList.toggle('pv-is-split', this.split); // lado a lado: as barras do inimigo em cada metade (styles.css)
    let el = this.q('.pv-split');
    if (!el && on) { el = document.createElement('div'); el.className = 'pv-split'; this.el.appendChild(el); }
    if (el) el.hidden = !on;
  }

  dispose() {
    this.root.classList.remove('pve');
    this.el.remove();
  }
}

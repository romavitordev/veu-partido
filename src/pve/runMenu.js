// OUTRO LADO — O MENU DA TENTATIVA no Select/Back (Tab no teclado). Pedido do dono, 2026-12-06: "Pode ter um menu para
// ver quais habilidades você está na partida, com o botão back/select do controle, assim como no Vampire Survivors,
// mostraria um mapa de quais salas você já passou, sem mostrar o que tem nas próximas e teria como escolher entre a
// opção mapa ou Diário de Deus, onde fica as fusões que podem ser feitas com a receita (apenas as descobertas) e as que
// você está usando no momento".
// v6.3.0 (dono, 2026-12-07: "está confuso, tudo jogado, sem organização e não está sólido visualmente ... e o mapa não
// funciona corretamente, deveria formar um caminho como o do jogo, com as posições da sala como as escolhidas"): refeito
// no molde da pausa do Vampire Survivors — um PAINEL fixo com a coluna do AGENTE à esquerda (nível, sala, tempo e os
// atributos que a build mudou, em blocos), a área das abas no centro e a barra dos botões embaixo.
//   BUILD  as vagas do kit e das passivas (6 + 6, as vazias tracejadas), as fusões e os achados; o cursor (setas ou
//          mouse) mostra o detalhe embaixo.
//   TAREFAS  o objetivo, as tarefas da fase e os bônus que elas renderam (dono, 2026-12-24; pve/bonuses.js).
//   MAPA   a ROTA como foi escolhida (Dungeon.route): cada sala uma linha acima da outra, deslocada para o lado da porta
//          (esquerda / em frente / direita; a escada marca a troca de andar). As portas não abertas ficam como tocos
//          apagados — o que havia atrás delas continua segredo; o almoxarifado é um desvio ao lado.
//   DIÁRIO DE DEUS  as receitas em linhas "A + B = Fusão", como o Grimório do VS: em uso, prontas, a caminho,
//          descobertas e as secretas (???).
// O jogo fica PAUSADO enquanto a tela está aberta (main.js abre como a pausa). Devolve 'back'.
import { getLanguage, tl, tHud, tPhrase } from '../i18n/index.js';
import { FUSIONS, getUpgrade, countOf, fusionProgress, isKit, isFusion, isRelic, MAX_KIT, MAX_PASSIVE, xpForLevel } from './upgrades.js';
import { runBonuses, TASK_BONUS } from './bonuses.js';
import { iconHtml } from '../ui/lootIcons.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = (s) => iconHtml(s || '◆', esc);
export const RUN_TABS = [
  { id: 'build', label: 'BUILD' },
  { id: 'tasks', label: 'TAREFAS' },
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

// ------------------------------------------------------------------ os atributos (a coluna do agente)
// cada linha: o nome, o valor em % (ou sim/—) e se mais é melhor. Só o que a build e a árvore mudaram fica aceso.
const pct = (v) => (Math.abs(v) < 0.1 ? Math.round(v * 1000) / 10 : Math.round(v * 100)); // os pequenos com uma casa: +1,5%
export function statBlocks(m) {
  if (!m) return [];
  const mult = (v, better = 1) => ({ n: pct(v - 1), better }); // multiplicador: 1.12 → +12%
  const add = (v) => ({ n: pct(v), better: 1 }); // aditivo: 0.04 → +4%
  const d = m.dealt || {};
  return [
    { title: 'SOBREVIVÊNCIA', rows: [
      ['Vida máxima', mult(m.hpMult ?? 1)],
      ['Dano recebido', mult(m.taken ?? 1, -1)],
      ['Roubo de vida', add(m.lifesteal || 0)],
      ['Cura ao derrotar', add(m.killHeal || 0)],
      ['Espinhos', add(m.thorns || 0)],
      ['Reviver', { yes: !!m.revive }],
    ] },
    { title: 'ATAQUE', rows: [
      ['Golpes físicos', mult(d.melee ?? 1)],
      ['Tiros', mult(d.ranged ?? 1)],
      ['Habilidades', mult(d.ability ?? 1)],
      ['Especial', mult(d.special ?? 1)],
      ['Crítico', add(m.crit || 0)],
    ] },
    { title: 'RITMO', rows: [
      ['Recarga', mult(m.cdMult ?? 1, -1)],
      ['Custo de Sanidade', mult(m.costMult ?? 1, -1)],
      ['Sanidade volta', mult(m.regenMult ?? 1)],
      ['Velocidade', mult(m.speedMult ?? 1)],
      ['Recarga da esquiva', mult(m.dodgeMult ?? 1, -1)],
    ] },
    { title: 'SORTE', rows: [
      ['Ímã', mult(m.magnet ?? 1)],
      ['Experiência', mult(m.xpMult ?? 1)],
      ['Moedas', mult(m.coinMult ?? 1)],
      ['Cura dos inimigos', mult(m.dropMult ?? 1)],
      ['Ingredientes', add(m.ingrLuck || 0)],
      ['Baús fartos', add(m.chestLuck || 0)],
    ] },
  ];
}

const statCell = (v) => {
  if ('yes' in v) return v.yes ? `<b class="up">${tl('SIM')}</b>` : '<b>—</b>';
  if (!v.n) return '<b>—</b>';
  const good = v.n * v.better > 0;
  return `<b class="${good ? 'up' : 'down'}">${v.n > 0 ? '+' : '−'}${Math.abs(v.n).toLocaleString(getLanguage())}%</b>`;
};

// ------------------------------------------------------------------ o mapa: a rota como foi escolhida
// route: Dungeon.route — [{ id, slot (por qual porta se entrou), kind, title, floor, stairs, doors: [{slot, lock}],
// taken (a porta por onde se saiu), side (a porta do almoxarifado) }]; current: a sala onde o jogador está.
const DX = { left: -1, front: 0, up: 0, right: 1, back: 0 };
const KIND_ICON = { start: '⌂', fight: '⚔', stalk: '◉', stash: '▤', boss: '☠' };
const KIND_NAME = { start: 'início', fight: 'luta', stalk: 'espreita', stash: 'desvio', boss: 'chefe' };
const COLW = 156, ROWH = 80, NW = 138, NH = 40;
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function routeLayout(route = []) {
  const main = [];
  const side = [];
  let x = 0;
  for (const r of route) {
    if (r.kind === 'stash') {
      const owner = main[main.length - 1];
      if (owner) side.push({ r, owner, x: owner.x + (owner.r.side === 'left' ? -1 : 1), row: owner.row });
      continue;
    }
    if (main.length) x += DX[r.slot] ?? 0;
    main.push({ r, x, row: main.length });
  }
  return { main, side };
}

export function mapSvg(route = [], current = null) {
  const { main, side } = routeLayout(route);
  if (!main.length) return '';
  const rows = main.length;
  const all = [...main, ...side];
  // a sala atual: a última com esse id (o almoxarifado em aberto ou a sala da frente da rota)
  const here = [...all].reverse().find((n) => n.r.id === current && (n.r.kind !== 'stash' || !n.r.returned)) || main[main.length - 1];
  const xs = all.map((n) => n.x);
  // os tocos das portas abertas para os lados também precisam caber
  const xmin = Math.min(...xs) - 0.95, xmax = Math.max(...xs) + 0.6; // à esquerda cabe o "${tl('VOCÊ')} ▸"
  const W = (xmax - xmin) * COLW + NW;
  const H = (rows + 0.7) * ROWH;
  const px = (x) => Math.round((x - xmin) * COLW + NW / 2);
  const py = (row) => Math.round(H - ROWH * 0.55 - row * ROWH); // a 1ª sala embaixo, a rota sobe
  let links = '';
  let stubs = '';
  for (let i = 0; i < main.length; i++) {
    const n = main[i];
    const x = px(n.x), y = py(n.row);
    const next = main[i + 1];
    if (next) {
      const nx = px(next.x), ny = py(next.row);
      const stairs = next.r.stairs;
      links += `<path d="M${x} ${y - NH / 2} C${x} ${y - NH / 2 - 22} ${nx} ${ny + NH / 2 + 22} ${nx} ${ny + NH / 2}" class="rm-link${stairs ? ' st' : ''}"/>`;
      if (stairs) links += `<text x="${(x + nx) / 2 + 10}" y="${(y + ny) / 2 + 4}" class="rm-stair">▲ ${tl('ESCADA · {n}º ANDAR', { n: next.r.floor + 1 })}</text>`;
    }
    // as portas que esta sala ofereceu e não foram abertas (só o lado; nada do que havia atrás)
    const live = n === here;
    for (const dr of n.r.doors || []) {
      if (dr.slot === n.r.taken || dr.slot === n.r.side) continue;
      const dx = DX[dr.slot] ?? 0;
      // na sala atual o toco sobe longe (não há nada acima); nas salas de antes ele fica CURTO, colado na sala, para não
      // invadir a de cima (dono, 2026-12-07: os "?" do Corredor apareciam embaixo do Pátio da cantina)
      let sx = x + dx * 18, sy = y - NH / 2, ex, ey;
      if (live) { ex = x + dx * COLW * 0.42; ey = y - NH / 2 - ROWH * 0.36; }
      else if (dx) { sx = x + dx * NW / 2; sy = y - NH / 4; ex = x + dx * (NW / 2 + 22); ey = y - NH / 2 - 6; }
      else { sx = ex = x + (next && next.x === n.x ? 36 : 0); ey = y - NH / 2 - 16; } // em frente/escada: ao lado da ligação
      ex = Math.round(ex); ey = Math.round(ey);
      stubs += `<path d="M${Math.round(sx)} ${Math.round(sy)} L${ex} ${ey}" class="rm-stub${live ? ' live' : ''}"/>`
        + `<g class="rm-door${live ? ' live' : ''}" transform="translate(${ex} ${ey})"><rect x="-9" y="-11" width="18" height="20" rx="3"/><text y="3">${dr.lock ? '🔒' : dr.slot === 'up' ? '▲' : '?'}</text></g>`;
    }
  }
  for (const s of side) {
    const ox = px(s.owner.x), sx = px(s.x), y = py(s.row);
    const dir = Math.sign(sx - ox);
    links += `<path d="M${ox + dir * NW / 2} ${y} L${sx - dir * NW / 2} ${y}" class="rm-link side"/>`;
  }
  const node = (n, i) => {
    const x = px(n.x) - NW / 2, y = py(n.row) - NH / 2;
    const on = n === here;
    const k = n.r.kind || 'fight';
    const num = n.r.kind === 'stash' ? '↺' : String(i);
    return `<g class="rm-node k-${esc(k)}${on ? ' on' : ''}" transform="translate(${x} ${y})">${on ? `<rect class="halo" x="-5" y="-5" width="${NW + 10}" height="${NH + 10}" rx="12"/>` : ''}<rect width="${NW}" height="${NH}" rx="8"/>`
      + `<text x="14" y="${NH / 2 + 5}" class="ic">${KIND_ICON[k] || '◆'}</text>`
      + `<text x="30" y="16" class="tt">${esc(cut(n.r.title || tl('Sala'), 16))}</text>`
      + `<text x="30" y="31" class="sb">${n.r.kind === 'start' ? tl('ENTRADA') : n.r.kind === 'stash' ? tl('DESVIO') : tl('SALA {n}', { n: num })}${n.r.kind === 'start' || n.r.kind === 'stash' ? '' : ` · ${tl(KIND_NAME[k] || '').toUpperCase()}`}</text>`
      + `${on ? `<text x="-10" y="${NH / 2 + 4}" class="you">${tl('VOCÊ')} ▸</text>` : ''}</g>`;
  };
  let n = 0;
  const nodes = main.map((m) => node(m, m.r.kind === 'start' ? 0 : ++n)).join('') + side.map((s) => node(s, 0)).join('');
  return `<svg class="rm-svg" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" width="${W.toFixed(0)}" height="${H.toFixed(0)}">${links}${stubs}${nodes}</svg>`;
}

// os textos dos bônus: os da vila (sb3.) ou os do menu (ol.)
const bt = (s) => { const v = tPhrase('sb3.', s); return v === s ? tl(s) : v; };

// ------------------------------------------------------------------ a tela
export class PveRunMenu {
  // dungeon: o Dungeon (run, route, modId, mods, profile.discovered); owner: quem abriu (só ele navega)
  constructor(root, { audio, dungeon, owner = 0, tab = dungeon?.tasks ? 'tasks' : 'build' }) {
    this.audio = audio;
    this.d = dungeon;
    this.owner = owner;
    this.tab = Math.max(0, RUN_TABS.findIndex((t) => t.id === tab));
    this.sel = 0;
    const el = document.createElement('div');
    el.className = 'screen pve-runmenu';
    el.innerHTML = `
      <div class="rm-panel">
        <aside class="rm-agent"></aside>
        <main class="rm-main">
          <header><nav>${RUN_TABS.map((t, i) => `<button data-t="${i}">${tl(t.label)}</button>`).join('')}</nav><small>${esc(dungeon?.D?.name || '')}</small></header>
          <section class="rm-body"></section>
        </main>
        <footer><span class="rm-keys"><kbd>LB</kbd><kbd>RB</kbd> ${tl('aba')} <i>·</i> <kbd>✛</kbd> ${tl('navegar')} <i>·</i> <kbd>Select</kbd><kbd>B</kbd> ${tl('fechar')} <i>·</i> ${tl('teclado: Q / E, WASD ou setas, Tab')}</span><button class="rm-resume">${tl('VOLTAR À LUTA')} ▸</button></footer>
      </div>`;
    root.appendChild(el);
    this.el = el;
    el.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => this.setTab(Number(b.dataset.t))));
    el.querySelector('.rm-resume').addEventListener('click', () => { this.clicked = 'back'; });
    el.addEventListener('click', (e) => { if (e.target === el) this.clicked = 'back'; });
    el.addEventListener('mouseover', (e) => {
      const f = e.target.closest('[data-f]');
      if (f) { const i = this.focusables().indexOf(f); if (i >= 0 && i !== this.sel) { this.sel = i; this.paintSel(false); } }
    });
    this.renderAgent();
    this.render();
  }

  get picks() { return (this.d && this.d.run && this.d.run.picks) || []; }
  get known() { return (this.d && this.d.profile && this.d.profile.discovered) || []; }
  get who() { return (this.owner === 1 && this.d && this.d.player2) || (this.d && this.d.player) || null; }

  setTab(t) {
    if (t === this.tab) return;
    this.tab = t;
    this.sel = 0;
    this.audio?.play('select');
    this.render();
  }

  // ---------------------------------------------------- a coluna do agente
  renderAgent() {
    const d = this.d || {};
    const r = d.run || {};
    const p = this.who;
    const lv = r.level || 1;
    const need = xpForLevel(lv);
    const xp = Math.max(0, Math.min(1, (r.xp || 0) / need));
    const t = Math.floor((d.stats && d.stats.time) || 0);
    const time = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    const where = d.waves ? `${tl('Onda')} <b>${d.waves.n || 0}/${d.waves.total || 0}</b>` : `${tl('Sala')} <b>${d.step || 0}</b>`;
    const m = this.owner === 1 && d.mods2 ? d.mods2 : d.mods;
    const blocks = statBlocks(m).map((b) => `<div class="rm-sblock"><h4>${tl(b.title)}</h4>${b.rows.map(([k, v]) => `<p><span>${tl(k)}</span>${statCell(v)}</p>`).join('')}</div>`).join('');
    this.el.querySelector('.rm-agent').innerHTML = `
      <div class="rm-who"><small>${tl('AGENTE')}</small><b>${esc((p && p.def && p.def.name) || '—')}</b></div>
      <div class="rm-lv"><span>${tl('NÍVEL')} <b>${lv}</b></span><i><u style="width:${(xp * 100).toFixed(1)}%"></u></i></div>
      <div class="rm-facts"><span>${where}</span><span>⏱ <b>${time}</b></span><span>${esc((d.diff && d.diff.label) || '')}</span></div>
      <div class="rm-stats">${blocks}</div>`;
  }

  // ---------------------------------------------------- BUILD
  tile(x, kind) {
    if (!x) return `<div class="rm-tile empty ${kind}"><i></i></div>`;
    const max = x.u.max || 1;
    const lv = Math.min(x.lv, max);
    const pips = max > 1 ? `<s>${Array.from({ length: max }, (_, i) => `<u class="${i < lv ? 'on' : ''}"></u>`).join('')}</s>` : '';
    return `<div class="rm-tile ${kind}" data-f data-id="${esc(x.u.id)}"><i>${ico(x.u.icon)}</i>${pips}</div>`;
  }

  buildHtml() {
    const b = runBuild(this.picks);
    const p = this.who;
    const char = p ? (p.kitChar || (p.def && p.def.id)) : null;
    const kit = b.kit.filter((x) => !char || x.u.id.split(':')[1] === char);
    const slots = (list, n, kind) => Array.from({ length: Math.max(n, list.length) }, (_, i) => this.tile(list[i], kind)).join('');
    const row = (title, count, html, empty) => `<div class="rm-row"><h3>${tl(title)}${count != null ? ` <span>${count}</span>` : ''}</h3><div class="rm-tiles">${html || `<p class="rm-empty">${empty}</p>`}</div></div>`;
    return `<div class="rm-build">
      ${row('KIT', `${kit.length}/${MAX_KIT}`, slots(kit, MAX_KIT, 'kit'))}
      ${row('PASSIVAS', `${b.passive.length}/${MAX_PASSIVE}`, slots(b.passive, MAX_PASSIVE, 'pas'))}
      ${row('FUSÕES', b.fusion.length || null, b.fusion.map((x) => this.tile(x, 'fus')).join(''), tl('Nenhuma ainda — o Diário de Deus mostra o que falta.'))}
      ${b.relic.length ? row('ACHADOS', b.relic.length, b.relic.map((x) => this.tile(x, 'rel')).join('')) : ''}
    </div><div class="rm-detail"></div>`;
  }

  buildDetail(id) {
    const u = getUpgrade(id);
    if (!u) return `<p class="rm-empty">${tl('Escolha uma melhoria para ver o que ela faz.')}</p>`;
    const lv = Math.min(countOf(this.picks, id), u.max || 1);
    const tag = isFusion(id) ? tl('FUSÃO') : isRelic(id) ? tl('ACHADO DA FASE') : isKit(id) ? `KIT${u.who ? ` · ${esc(u.who).toUpperCase()}` : ''}` : tl('PASSIVA');
    // em que fusões descobertas esta passiva entra
    const inF = FUSIONS.filter((f) => (this.known.includes(f.id) || this.picks.includes(f.id)) && f.evolve.needs.some(([x]) => x === id));
    const links = inF.length ? `<p class="rm-in">${tl('Entra em:')} ${inF.map((f) => `<b>${ico(f.icon)} ${esc(f.name)}</b>`).join(', ')}</p>` : '';
    return `<i class="big">${ico(u.icon)}</i><div><small>${tag}</small><b>${esc(u.name)}${(u.max || 1) > 1 ? ` <em>nível ${lv}/${u.max}</em>` : ''}</b><p>${esc(u.desc || '')}</p>${links}</div>`;
  }

  // ---------------------------------------------------- TAREFAS E BÔNUS
  // à esquerda o objetivo da vez (cartão amarelo), o que falta e o que já foi cumprido na tentativa; à direita o que se ganhou
  tasksHtml() {
    const d = this.d || {};
    const T = d.tasks ? d.tasks.tasks : [];
    const main = T.find((q) => q.kind === 'main' && !q.done);
    const open = T.filter((q) => q.kind === 'optional' && !q.done);
    const log = [...((d.run && d.run.tasksLog) || [])].reverse();
    const bon = runBonuses(d.run);
    const goal = main ? tHud(main.text) : d.pveHud?.q?.('.pv-obj')?.textContent || '';
    this.rows = [];
    const row = (o, html, cls) => { this.rows.push(o); return `<div class="rm-task ${cls}" data-f data-r="${this.rows.length - 1}">${html}</div>`; };
    const gain = (id) => bon.find((b) => b.id === TASK_BONUS[id]);
    const now = goal ? row({ tag: 'OBJETIVO ATUAL', icon: '➤', text: goal }, `<i>➤</i><span>${esc(goal)}</span>`, 'now') : '';
    const todo = open.map((q) => row({ tag: 'OPCIONAL', icon: '○', text: tHud(q.text) }, `<i></i><span>${esc(tHud(q.text))}</span>`, 'todo')).join('');
    const done = log.map((q) => {
      const g = gain(q.id);
      return row({ tag: 'CUMPRIDA', icon: '✓', text: tHud(q.text), gain: g }, `<i>✓</i><span>${esc(tHud(q.text))}</span>${g ? `<em>${g.icon}</em>` : ''}`, 'done');
    }).join('');
    const tag = { on: 'ATIVO', held: 'GUARDADO', used: 'USADO', off: 'SEM EFEITO' };
    const gifts = bon.map((b) => row({ bonus: b, tag: tag[b.state] }, `<i>${b.icon}</i><span><b>${esc(bt(b.name))}</b><small>${esc(bt(b.effect))}</small></span><u>${tl(tag[b.state])}</u>`, `gift ${b.state}`)).join('');
    return `<div class="rm-tasks"><div class="rm-tcol">
        <h3>${tl('OBJETIVO ATUAL')}</h3>${now || `<p class="rm-empty">—</p>`}
        ${d.tasks ? `${todo ? `<h3>${tl('A FAZER')} <span>${open.length}</span></h3>${todo}` : ''}<h3>${tl('CUMPRIDAS')} <span>${log.length}</span></h3>${done || `<p class="rm-empty">${tl('Nenhuma cumprida ainda.')}</p>`}`
    : `<p class="rm-empty">${tl('Esta fase não tem tarefas: siga o objetivo.')}</p>`}
      </div><div class="rm-tcol gifts"><h3>${tl('BÔNUS RECEBIDOS')} <span>${bon.length}</span></h3>${gifts || `<p class="rm-empty">${tl('Nenhum bônus ainda. Quem ajuda os moradores sai com alguma coisa.')}</p>`}</div></div><div class="rm-detail"></div>`;
  }

  taskDetail(i) {
    const r = this.rows && this.rows[i];
    if (!r) return '';
    if (r.bonus) return `<i class="big">${r.bonus.icon}</i><div><small>${tl(r.tag)}</small><b>${esc(bt(r.bonus.name))}</b><p>${esc(bt(r.bonus.effect))}</p><p class="rm-in">${r.bonus.state === 'off' ? tl('A Taverna está de luto pela Jennifer.') : esc(bt(r.bonus.from))}</p></div>`;
    return `<i class="big">${r.icon}</i><div><small>${tl(r.tag)}</small><p>${esc(r.text)}</p>${r.gain ? `<p class="rm-in">${tl('Rendeu:')} <b>${r.gain.icon} ${esc(bt(r.gain.name))}</b></p>` : ''}</div>`;
  }

  // ---------------------------------------------------- MAPA
  mapHtml() {
    const d = this.d || {};
    if (d.waves) {
      const n = d.waves.n || 0, tot = d.waves.total || 0;
      const dots = Array.from({ length: tot }, (_, i) => `<u class="${i < n - 1 ? 'done' : i === n - 1 ? 'on' : ''}${i === tot - 1 ? ' boss' : ''}">${i === tot - 1 ? '☠' : i + 1}</u>`).join('');
      return `<div class="rm-map waves"><h3>${tl('ARENA ABERTA')}</h3><p>${tl('Esta fase não tem salas: as ondas chegam pela borda. A última traz o chefe.')}</p><div class="rm-wv">${dots}</div></div>`;
    }
    const svg = mapSvg(d.route || [], d.modId);
    if (!svg) return `<div class="rm-map"><p class="rm-empty">${tl('Nenhuma sala ainda.')}</p></div>`;
    return `<div class="rm-map" data-f>${svg}</div>
      <p class="rm-legend"><span><i class="lg on"></i>${tl('onde você está')}</span><span><i class="lg st"></i>${tl('escada')}</span><span><i class="lg door">?</i>${tl('porta não aberta (segredo)')}</span><span><i class="lg door">🔒</i>${tl('com cadeado')}</span></p>`;
  }

  // ---------------------------------------------------- DIÁRIO DE DEUS
  diaryList() {
    const picks = this.picks;
    const known = this.known;
    const prog = new Map(fusionProgress(picks, known).map((p) => [p.f.id, p]));
    const state = (f) => (picks.includes(f.id) ? 'on' : prog.get(f.id)?.ready ? 'ready' : prog.has(f.id) ? 'half' : known.includes(f.id) ? 'known' : 'locked');
    const order = { on: 0, ready: 1, half: 2, known: 3, locked: 4 };
    return FUSIONS.map((f) => ({ f, st: state(f), p: prog.get(f.id) })).sort((a, b) => order[a.st] - order[b.st] || (a.p?.missing ?? 0) - (b.p?.missing ?? 0));
  }

  diaryHtml() {
    const list = this.diaryList();
    this.diary = list;
    const picks = this.picks;
    const using = list.filter((x) => x.st === 'on').length;
    const found = list.filter((x) => x.st !== 'locked').length;
    const rowHtml = ({ f, st }) => {
      if (st === 'locked') return '<div class="rm-rcp locked" data-f><span class="pt"><i>?</i></span><em>+</em><span class="pt"><i>?</i></span><em>=</em><span class="res"><i>?</i><b>???</b></span></div>';
      const parts = f.evolve.needs.map(([id, need]) => {
        const u = getUpgrade(id);
        const have = Math.min(need, countOf(picks, id));
        const c = st === 'on' || have >= need ? 'got' : have ? 'half' : '';
        return `<span class="pt ${c}" title="${esc(u ? u.name : id)}"><i>${ico(u && u.icon)}</i><small>${st === 'on' ? need : have}/${need}</small></span>`;
      }).join('<em>+</em>');
      return `<div class="rm-rcp ${st}" data-f>${parts}<em>=</em><span class="res"><i>${ico(f.icon)}</i><b>${esc(f.name)}</b></span></div>`;
    };
    return `<div class="rm-dhead"><span><b>${using}</b> ${tl('em uso')}</span><span><b>${found}/${FUSIONS.length}</b> ${tl('descobertas')}</span><span class="k"><u class="on"></u>${tl('em uso')} <u class="ready"></u>${tl('pronta: o próximo baú traz')} <u class="half"></u>${tl('a caminho')}</span></div>
      <div class="rm-recipes">${list.map(rowHtml).join('')}</div><div class="rm-detail"></div>`;
  }

  diaryDetail(i) {
    const x = this.diary && this.diary[i];
    if (!x) return '';
    if (x.st === 'locked') return `<i class="big">?</i><div><small>${tl('RECEITA SECRETA')}</small><b>???</b><p>${tl('Junte as melhorias certas numa tentativa e um baú revela esta fusão.')}</p></div>`;
    const tag = { on: 'EM USO', ready: 'PRONTA — O PRÓXIMO BAÚ TRAZ', half: 'A CAMINHO', known: 'DESCOBERTA' }[x.st];
    const needs = x.f.evolve.needs.map(([id, need]) => { const u = getUpgrade(id); return `${esc(u ? u.name : id)}${need > 1 ? ` ${tl('nível {n}', { n: need })}` : ''}`; }).join(' + ');
    return `<i class="big">${ico(x.f.icon)}</i><div><small class="st-${x.st}">${tl(tag)}</small><b>${esc(x.f.name)}</b><p>${esc(x.f.desc || '')}</p><p class="rm-in">${tl('Receita:')} ${needs}</p></div>`;
  }

  // ---------------------------------------------------- render + cursor
  focusables() { return [...this.el.querySelectorAll('.rm-body [data-f]')]; }

  paintSel(scroll = true) {
    const fs = this.focusables();
    this.sel = Math.max(0, Math.min(this.sel, fs.length - 1));
    fs.forEach((f, i) => f.classList.toggle('sel', i === this.sel));
    const cur = fs[this.sel];
    if (cur && scroll && cur.scrollIntoView && !cur.classList.contains('rm-map')) cur.scrollIntoView({ block: 'nearest' });
    const det = this.el.querySelector('.rm-detail');
    if (!det) return;
    const id = RUN_TABS[this.tab].id;
    det.innerHTML = id === 'tasks' ? this.taskDetail(this.sel) : id === 'diary' ? this.diaryDetail(this.sel) : this.buildDetail(cur && cur.dataset.id);
  }

  render() {
    this.el.querySelectorAll('nav button').forEach((b, i) => b.classList.toggle('on', i === this.tab));
    const id = RUN_TABS[this.tab].id;
    const body = this.el.querySelector('.rm-body');
    body.className = `rm-body t-${id}`;
    body.innerHTML = id === 'tasks' ? this.tasksHtml() : id === 'map' ? this.mapHtml() : id === 'diary' ? this.diaryHtml() : this.buildHtml();
    body.scrollTop = 0;
    this.paintSel();
    if (id === 'map') {
      // a rota longa encolhe para caber (até 65%); passando disso, rola, com a sala atual no meio
      const m = body.querySelector('.rm-map');
      const svg = m && m.querySelector('svg');
      if (svg) {
        const W = Number(svg.getAttribute('width')), H = Number(svg.getAttribute('height'));
        const k = Math.max(0.65, Math.min(1, (m.clientHeight - 20) / H, (m.clientWidth - 20) / W));
        svg.setAttribute('width', String(Math.round(W * k)));
        svg.setAttribute('height', String(Math.round(H * k)));
        const on = m.querySelector('.rm-node.on');
        if (on && on.scrollIntoView) on.scrollIntoView({ block: 'center', inline: 'center' });
      }
    }
  }

  // o cursor anda para o vizinho mais perto naquela direção (serve para as vagas e para as receitas em 2 colunas)
  move(dx, dy) {
    const fs = this.focusables();
    const cur = fs[this.sel];
    if (!cur) return;
    const c = cur.getBoundingClientRect();
    const cx = c.left + c.width / 2, cy = c.top + c.height / 2;
    let best = -1, bd = Infinity;
    fs.forEach((f, i) => {
      if (i === this.sel) return;
      const r = f.getBoundingClientRect();
      const ox = r.left + r.width / 2 - cx, oy = r.top + r.height / 2 - cy;
      const along = dx ? ox * dx : oy * dy;
      if (along <= 4) return;
      const across = dx ? Math.abs(oy) : Math.abs(ox);
      const score = along + across * 3;
      if (score < bd) { bd = score; best = i; }
    });
    if (best >= 0) { this.sel = best; this.audio?.play('move'); this.paintSel(); }
  }

  update(input) {
    if (this.clicked) { const k = this.clicked; this.clicked = null; this.audio?.play('select'); return k; }
    const p = input.players[this.owner] || input.players[0];
    const h = p.humanPressed || {};
    // navegar vale de qualquer controle humano: no teclado o P1 anda no WASD e as SETAS são do P2 (a tela é pausa)
    const hum = input.players.filter((q) => q && !q.cpu);
    const dir = (d) => hum.some((q) => q.menu && q.menu[d]);
    const btn = (a) => hum.some((q) => q.pressed && q.pressed[a]);
    if (btn('pageR')) this.setTab((this.tab + 1) % RUN_TABS.length);
    else if (btn('pageL')) this.setTab((this.tab + RUN_TABS.length - 1) % RUN_TABS.length);
    const id = RUN_TABS[this.tab].id;
    if (id === 'map') {
      const m = this.el.querySelector('.rm-map');
      if (m) { if (dir('down')) m.scrollTop += 80; if (dir('up')) m.scrollTop -= 80; if (dir('right')) m.scrollLeft += 80; if (dir('left')) m.scrollLeft -= 80; }
    } else if (dir('right')) this.move(1, 0);
    else if (dir('left')) this.move(-1, 0);
    else if (dir('down')) this.move(0, 1);
    else if (dir('up')) this.move(0, -1);
    if (p.pressed.select || h.select || p.pressed.physical || p.pressed.start || input.keyPressedOnce('Escape') || input.keyPressedOnce('Tab')) { this.audio?.play('select'); return 'back'; }
    return null;
  }

  dispose() { this.el.remove(); }
}

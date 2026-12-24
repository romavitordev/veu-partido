// AS TAREFAS DA FASE no canto da tela (dono, 2026-12-13: "vai aparecer umas tasks ao canto da tela, task principal 'fale
// com o minerador em X lugar' e as tasks opcionais 'Explore Santo Berço' se você explorar e falar com o médico vai dar um
// check numa tarefa que não aparecia antes 'Falar com o Médico'. E conta como conquista").
//  - main: o objetivo da vez (amarelo); muda conforme a história anda;
//  - optional: aparece desde o começo, com o check quando cumprida;
//  - hidden: não aparece até ser cumprida — aí entra já marcada (a surpresa de ter achado);
// Cada tarefa cumprida vai para `run.tasksDone` e chama `onDone(id)` (pve/flow.js grava no save da campanha por fase:
// é dali que as CONQUISTAS vão ler).
import { t as tr, tHud } from '../i18n/index.js';

const TOAST = 7; // s que cada mudança fica na tela da luta
const CSS = `
#pvetasks{position:absolute;right:14px;top:140px;width:250px;pointer-events:none;font:600 12px/1.35 system-ui,sans-serif;color:#e8e4dc;text-shadow:0 1px 2px #000}
#pvetasks{transition:opacity .5s}
#pvetasks.quiet{opacity:0}
#pvetasks .tk-h kbd{margin-left:4px;padding:0 5px;border:1px solid #6a6460;border-radius:3px;font:700 9px/14px system-ui;letter-spacing:.04em;background:rgba(10,8,14,.6)}
body.touch-ui #pvetasks .tk-h kbd{display:none}
#pvetasks .tk-h{font-size:10px;letter-spacing:.14em;color:#b8b0a0;margin:0 0 4px}
#pvetasks .tk{display:flex;gap:7px;align-items:flex-start;margin:0 0 5px;padding:5px 8px;background:rgba(10,8,14,.55);border-left:3px solid #6a6460;border-radius:2px;transition:opacity .4s,transform .4s}
#pvetasks .tk.main{border-left-color:#ffd84a;color:#fff3c8}
#pvetasks .tk.done{opacity:.72}
#pvetasks .tk.done .tk-t{text-decoration:line-through;text-decoration-color:rgba(255,255,255,.45)}
#pvetasks .tk.new{transform:translateX(-10px)}
#pvetasks .tk-b{flex:0 0 13px;height:13px;margin-top:1px;border:1.5px solid currentColor;border-radius:2px;font-size:11px;line-height:11px;text-align:center}
#pvetasks .tk.done .tk-b{background:#7dffb0;border-color:#7dffb0;color:#10140e}
`;

export class TaskList {
  constructor(parent, run, { onDone = null, onNotice = null } = {}) {
    this.run = run;
    this.onDone = onDone;
    this.onNotice = onNotice;
    this.tasks = [];
    if (!document.getElementById('pvetasks-css')) {
      const st = document.createElement('style');
      st.id = 'pvetasks-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    this.el = document.createElement('div');
    this.el.id = 'pvetasks';
    parent.appendChild(this.el);
  }

  // { id, text, kind: 'main'|'optional'|'hidden' }
  add(t) {
    if (this.tasks.some((q) => q.id === t.id)) return;
    this.tasks.push({ kind: 'optional', ...t, done: (this.run.tasksDone || []).includes(t.id) });
    this.render(t.id);
  }

  // troca o objetivo principal (o anterior some da lista)
  setMain(id, text) {
    // a principal cumprida fica na lista, riscada (cinza, como as opcionais); a não cumprida é trocada
    this.tasks = this.tasks.filter((q) => q.kind !== 'main' || q.done).map((q) => (q.kind === 'main' ? { ...q, kind: 'past' } : q));
    this.tasks.unshift({ id, text, kind: 'main', done: false });
    this.render(id);
  }

  has(id) { return this.tasks.some((q) => q.id === id); }
  isDone(id) { return (this.run.tasksDone || []).includes(id); }

  complete(id, text = null) {
    let t = this.tasks.find((q) => q.id === id);
    if (!t) {
      if (!text) return false;
      t = { id, text, kind: 'hidden', done: false }; // a escondida aparece agora, já cumprida
      this.tasks.push(t);
    }
    if (t.done) return false;
    t.done = true;
    // o que já foi cumprido na tentativa inteira (a lista da tela recomeça a cada parte da fase)
    if (!(this.run.tasksLog || []).some((q) => q.id === id)) this.run.tasksLog = [...(this.run.tasksLog || []), { id, text: t.text, main: t.kind === 'main' }];
    if (!this.isDone(id)) this.run.tasksDone = [...(this.run.tasksDone || []), id];
    this.render(id);
    if (this.onNotice) this.onNotice(tr('tasks.done', { task: tHud(t.text).toUpperCase() }));
    if (this.onDone) this.onDone(id);
    return true;
  }

  // falhou (a opcional "acima de metade" depois que caiu): sai da lista
  fail(id) {
    const t = this.tasks.find((q) => q.id === id);
    if (!t || t.done) return;
    this.tasks = this.tasks.filter((q) => q !== t);
    this.render();
  }

  // NA LUTA só aparece o que MUDOU, por alguns segundos; a lista inteira mora no menu do Select, com os bônus
  // (dono, 2026-12-24: "Aba de tarefas deve ir para o menu do select"; pve/runMenu.js)
  render() {
    const now = performance.now();
    this.shown ||= new Map();
    for (const q of this.tasks) {
      const sig = `${q.text}|${q.done}|${q.kind}`;
      const was = this.shown.get(q.id);
      if (!was || was.sig !== sig) this.shown.set(q.id, { sig, until: now + TOAST * 1000, fresh: true });
    }
    const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const live = this.tasks.filter((q) => this.shown.get(q.id).until > now && !(q.kind === 'past'));
    const order = [...live.filter((q) => q.kind === 'main'), ...live.filter((q) => q.kind !== 'main')].slice(0, 4);
    clearTimeout(this.timer);
    this.el.classList.toggle('quiet', !order.length);
    if (!order.length) return; // a última lista some esmaecendo
    this.timer = setTimeout(() => this.render(), Math.min(...order.map((q) => this.shown.get(q.id).until)) - now + 30);
    this.el.innerHTML = `<div class="tk-h">${esc(tr('tasks.title'))} <kbd>Select</kbd><kbd>Tab</kbd></div>` + order.map((q) =>
      `<div class="tk ${q.kind === 'main' ? 'main' : ''} ${q.done ? 'done' : ''} ${this.shown.get(q.id).fresh ? 'new' : ''}" data-id="${esc(q.id)}">` +
      `<span class="tk-b">${q.done ? '✓' : ''}</span><span class="tk-t">${esc(tHud(q.text))}</span></div>`).join('');
    for (const q of order) this.shown.get(q.id).fresh = false;
    requestAnimationFrame(() => this.el.querySelectorAll('.tk.new').forEach((n) => n.classList.remove('new')));
  }

  dispose() { clearTimeout(this.timer); this.el.remove(); }
}

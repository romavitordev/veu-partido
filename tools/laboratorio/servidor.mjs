// LABORATÓRIO DE PRODUÇÃO: mostra ao vivo o que cada agente do Claude está fazendo. Nada é encenado: lê os registros que o Claude Code
// já grava nesta máquina (~/.claude/projects/<projeto>). Só lê, só responde a este computador, e nunca mostra comando nem conteúdo de arquivo.
// Uso: node tools/laboratorio/servidor.mjs [porta]
import http from 'node:http';
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PAPEIS = [
  // lado: onde o cartão fica no mapa, em volta do coordenador
  { id: 'pesquisador', nome: 'Pesquisador', lado: 'esq', oque: 'artes oficiais, cânone e referências' },
  { id: 'estudioso-de-skills', nome: 'Estudioso de skills', lado: 'esq', oque: 'escolhe as skills de cada papel' },
  { id: 'modelador', nome: 'Modelador', lado: 'esq', oque: 'personagens e criaturas no Blender' },
  { id: 'analista-de-modelo', nome: 'Analista de modelo', lado: 'esq', oque: 'compara o modelo com as artes' },
  { id: 'planejador', nome: 'Planejador', lado: 'dir', oque: 'lê o TODO e diz a ordem' },
  { id: 'programador', nome: 'Programador', lado: 'dir', oque: 'escreve o código que falta' },
  { id: 'analista-de-codigo', nome: 'Analista de código', lado: 'dir', oque: 'procura defeitos e prova cada um' },
  { id: 'corretor', nome: 'Corretor', lado: 'dir', oque: 'conserta os defeitos confirmados' },
  { id: 'juiz', nome: 'Juiz', lado: 'centro', oque: 'decide se passa, refaz ou repensa' },
];
const liso = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s_]+/g, '-');
const curto = (s, n = 96) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
const arquivo = (p) => basename(String(p || '').replace(/\\/g, '/'));

export function papelDe(tipo, pedido, tarefa) {
  const porTipo = PAPEIS.find((p) => p.id === tipo);
  if (porTipo) return porTipo.id;
  const m = /voc[eê] [eé] [oa] ([^.,\n]{4,40}?) da equipe/i.exec(String(pedido || '').slice(0, 400));
  const dito = m && PAPEIS.find((p) => liso(m[1]).startsWith(p.id));
  return dito ? dito.id : (PAPEIS.find((p) => liso(tarefa).startsWith(p.id)) || { id: 'avulso' }).id;
}

const SKILLS = (() => { try { return new Set(readdirSync(join(homedir(), '.claude', 'skills'))); } catch { return new Set(); } })();
const semMiolo = (c) => String(c || '').replace(/<<-?\s*['"]?(\w+)['"]?[\s\S]*?\n\s*\1\b/g, ''); // o texto que o comando grava não diz qual programa ele usa
const CONSOLE = [
  [/build\.mjs|blender(\.exe)?"? -/i, 'Blender'], [/\bgit (push|commit|tag|worktree)|\bgh /, 'Git e GitHub'], [/node --test|run (-s )?(test|smoke|check)/, 'Testes do jogo'],
  [/vite/, 'Vite'], [/voices|edge-tts|falar_ptbr/, 'Gerador de vozes'], [/python/, 'Python'], [/\bnode\b/, 'Node.js'], [/\bgit /, 'Git e GitHub'],
];
// o que a ferramenta quer dizer para quem olha: { texto, programa, skills }
export function traduz(nome, i = {}) {
  const local = /localhost|127\.0\.0\.1/.test(JSON.stringify(i.url || i.actions || ''));
  const cmd = semMiolo(i.command), onde = `${i.file_path || ''} ${i.path || ''} ${cmd}`;
  const skills = nome === 'Skill' ? [i.skill] : /skills/.test(onde) ? [...new Set(onde.match(/[a-z0-9][a-z0-9-]+/g))].filter((w) => SKILLS.has(w)) : [];
  const r = (texto, programa) => ({ texto: curto(texto), programa, skills });
  if (nome === 'Read') return r(`Lendo ${arquivo(i.file_path)}`, 'Editor de código');
  if (nome === 'Edit' || nome === 'NotebookEdit') return r(`Editando ${arquivo(i.file_path || i.notebook_path)}`, 'Editor de código');
  if (nome === 'Write') return r(`Escrevendo ${arquivo(i.file_path)}`, 'Editor de código');
  if (nome === 'Grep' || nome === 'Glob') return r(`Procurando “${curto(i.pattern, 34)}”`, 'Busca no código');
  if (nome === 'Bash' || nome === 'PowerShell') return r(i.description || 'Rodando um comando', CONSOLE.find(([q]) => q.test(cmd))?.[1] || 'Terminal');
  if (nome === 'WebSearch') return r(`Pesquisando “${curto(i.query, 60)}”`, 'Busca na web');
  if (nome === 'WebFetch') return r(`Lendo uma página de ${/^https?:\/\/([^/?#:]+)/.exec(i.url || '')?.[1] || 'um site'}`, 'Busca na web');
  if (nome === 'Skill') return r(`Estudando a skill ${i.skill}`, 'Claude Code');
  if (nome === 'Agent') return r(`Chamando um agente: ${i.description || 'nova tarefa'}`, 'Claude Code');
  if (nome === 'SendMessage') return r(`Escrevendo para outro agente: ${i.summary || i.message || ''}`, 'Claude Code');
  if (nome === 'SubagentHandback') return r('Entregando o relatório', 'Claude Code');
  if (/blender__look|blender__.*(screenshot|render)/i.test(nome)) return r('Olhando o modelo', 'Blender');
  if (/blender/i.test(nome)) return r('Modelando', 'Blender');
  if (/browser__preview_start/i.test(nome)) return r(`Abrindo ${i.name || curto(i.url, 50)}`, 'Navegador do app');
  if (/browser|chrome/i.test(nome)) return r(local ? 'Testando no navegador' : 'Navegando e lendo a tela', 'Navegador do app');
  if (/update_plan/.test(nome)) return r('Atualizando a lista de tarefas', 'Claude Code');
  if (/wrap_up/.test(nome)) return r('Fechando a entrega', 'Claude Code');
  if (/get_usage/.test(nome)) return r('Conferindo o limite de uso', 'Claude Code');
  if (nome === 'ToolSearch') return r('Buscando a ferramenta certa', 'Claude Code');
  return r(`Usando ${nome.replace(/^mcp__/, '').replace(/__/g, ', ').replace(/_/g, ' ')}`, 'Claude Code');
}

// lê só o que chegou desde a última vez; o registro da conversa passa de 400 MB, então começa pelo fim
class Cauda {
  constructor(file, max) { this.file = file; this.max = max; this.pos = -1; this.resto = Buffer.alloc(0); }
  linhas() {
    const n = statSync(this.file).size, novo = this.pos < 0;
    if (novo) this.pos = Math.max(0, n - this.max);
    if (n < this.pos) { this.pos = 0; this.resto = Buffer.alloc(0); }
    if (n === this.pos) return [];
    const b = Buffer.alloc(n - this.pos), fd = openSync(this.file, 'r'), cortado = novo && this.pos > 0;
    try { readSync(fd, b, 0, b.length, this.pos); } finally { closeSync(fd); }
    this.pos = n;
    const tudo = Buffer.concat([this.resto, b]), fim = tudo.lastIndexOf(10) + 1;
    this.resto = tudo.subarray(fim);
    const L = tudo.subarray(0, fim).toString('utf8').split('\n');
    if (cortado) L.shift();
    return L.flatMap((l) => { try { return l ? [JSON.parse(l)] : []; } catch { return []; } });
  }
}

// a lista de tarefas do coordenador, como ele a mantém: { items } troca tudo, { advance } anda uma, { done, start } marca fora de ordem
export function planeja(P, i = {}) {
  if (i.items) return i.items.map((q) => ({ texto: curto(q.content, 70), s: q.status }));
  const L = P.map((q) => ({ ...q }));
  if (i.advance) { const k = L.findIndex((q) => q.s === 'in_progress'); if (k >= 0) L[k].s = 'completed'; const n = L.findIndex((q) => q.s === 'pending'); if (n >= 0) L[n].s = 'in_progress'; }
  for (const n of i.done || []) if (L[n - 1]) L[n - 1].s = 'completed';
  if (L[i.start - 1]) L[i.start - 1].s = 'in_progress';
  return L;
}
// o relatório do Juiz traz uma linha "VEREDITO papel: PASSA | REFAZER | REPENSAR" para cada tarefa julgada
export const vereditos = (texto) => [...String(texto || '').matchAll(/VEREDITO\s+([^:\n]{3,40}):\W*(PASSA|REFAZER|REPENSAR)/gi)].map((m) => [PAPEIS.find((p) => liso(m[1].replace(/[*_]/g, '').trim()).startsWith(p.id))?.id, m[2].toLowerCase()]).filter((v) => v[0]);

// A ENERGIA de cada caixa. Ninguém sabe ao certo quanto falta para um agente acabar: é uma estimativa pelos passos que o papel costuma
// dar, que chega perto de 95 e só passa disso quando ele entrega. Entregou: a energia foi para quem recebeu, e a caixa esvazia.
const PASSOS = { pesquisador: 25, 'estudioso-de-skills': 20, planejador: 25, modelador: 90, 'analista-de-modelo': 30, programador: 75, 'analista-de-codigo': 30, corretor: 28, juiz: 35 };
export const energia = (papel, passos, estado) => (estado === 'concluiu' ? 0 : Math.round(95 * (1 - Math.exp((-1.6 * passos) / (PASSOS[papel] || 40)))));

const novoAgente = (id, extra) => ({ id, papel: 'avulso', tarefa: '', modelo: '', inicio: 0, ultimo: 0, fim: 0, passos: 0, pend: new Map(), pulsos: [], acao: null, skills: [], usou: new Map(), para: null, parou: false, ...extra });

export class Laboratorio {
  constructor(pasta) { this.pasta = pasta; this.sessao = null; this.n = 0; }
  abre(sessao) {
    this.sessao = sessao; this.fios = []; this.agentes = new Map(); this.caudas = new Map(); this.chamadas = new Map(); this.plano = []; this.juizo = {};
    this.coord = novoAgente('coordenador', { papel: 'coordenador' });
    this.caudas.set('coordenador', new Cauda(join(this.pasta, `${sessao}.jsonl`), 6e6));
  }
  fio(t, de, para, tipo, texto) { this.fios.push({ n: ++this.n, t, de, para, tipo, texto: curto(texto, 120) }); if (this.fios.length > 60) this.fios.shift(); }
  // uma linha do registro do agente A
  linha(A, o) {
    const t = Date.parse(o.timestamp || o.attachment?.timestamp) || 0, m = o.message, C = Array.isArray(m?.content) ? m.content : [];
    const eu = A.id;
    if (o.type === 'assistant' || o.type === 'user') { A.ultimo = Math.max(A.ultimo, t); A.inicio ||= t; }
    const humano = o.type === 'user' && o.origin?.kind === 'human' ? (typeof m.content === 'string' ? m.content : C.find((b) => b.type === 'text')?.text)
      : o.attachment?.type === 'queued_command' && o.attachment.origin?.kind === 'human' ? o.attachment.prompt : null;
    if (humano && eu === 'coordenador') { this.fio(t, 'voce', eu, 'pedido', typeof humano === 'string' ? humano : humano.find?.((b) => b.type === 'text')?.text || 'imagem ou arquivo'); A.parou = false; }
    if (o.type === 'user') { A.parou = false; for (const b of C) if (b.type === 'tool_result') A.pend.delete(b.tool_use_id); }
    if (o.type !== 'assistant') return;
    if (m.model && !m.model.startsWith('<')) A.modelo = m.model;
    for (const b of C) {
      if (b.type !== 'tool_use') continue;
      const a = traduz(b.name, b.input);
      A.pend.set(b.id, t); A.passos++; A.pulsos.push(t); if (A.pulsos.length > 1200) A.pulsos.splice(0, 400); A.parou = false;
      if (!/update_plan|ToolSearch|get_usage/.test(b.name) || !A.acao) A.acao = { ...a, t };
      for (const s of a.skills) A.skills = [...A.skills.filter((q) => q !== s), s];
      if (a.programa !== 'Claude Code') A.usou.set(a.programa, (A.usou.get(a.programa) || 0) + 1);
      if (b.name === 'Agent') this.chamadas.set(b.id, { t, texto: b.input?.description });
      if (/update_plan$/.test(b.name) && eu === 'coordenador') this.plano = planeja(this.plano, b.input);
      if (b.name === 'SendMessage') { A.para = b.input?.to === 'main' ? 'coordenador' : b.input?.to; this.fio(t, eu, A.para, 'mensagem', b.input?.summary || b.input?.message); }
      if (b.name === 'SubagentHandback') { A.fim = t; A.para = 'coordenador'; this.fio(t, eu, 'coordenador', 'relatório', A.tarefa); if (A.papel === 'juiz') for (const [quem, v] of vereditos(b.input?.message)) this.juizo[quem] = { v, t }; }
    }
    if (m.stop_reason === 'end_turn' && C.some((b) => b.type === 'text')) {
      A.parou = true; A.pend.clear();
      if (eu === 'coordenador') this.fio(t, eu, 'voce', 'resposta', C.find((b) => b.type === 'text').text.replace(/[#*`|]/g, ''));
    }
  }
  atualiza() {
    const S = readdirSync(this.pasta).filter((f) => f.endsWith('.jsonl')).map((f) => [f.slice(0, -6), statSync(join(this.pasta, f)).mtimeMs]).sort((a, b) => b[1] - a[1])[0];
    if (!S) return;
    if (S[0] !== this.sessao) this.abre(S[0]);
    for (const o of this.caudas.get('coordenador').linhas()) this.linha(this.coord, o);
    const dir = join(this.pasta, this.sessao, 'subagents');
    if (!existsSync(dir)) return;
    for (const f of readdirSync(dir)) {
      const id = /^agent-(\w+)\.jsonl$/.exec(f)?.[1];
      if (!id) continue;
      let A = this.agentes.get(id);
      if (!A) { A = novoAgente(id); this.agentes.set(id, A); this.caudas.set(id, new Cauda(join(dir, f), 8e6)); }
      let L = [];
      try { L = this.caudas.get(id).linhas(); } catch { continue; } // o registro sumiu no meio da leitura
      if (!A.tarefa || L.length) try { const M = JSON.parse(readFileSync(join(dir, `agent-${id}.meta.json`), 'utf8')); A.tarefa = M.description || ''; A.tipo = M.agentType; A.chamada = M.toolUseId; A.acabou = M.finished; } catch { /* o arquivo ainda está sendo escrito */ }
      for (const o of L) {
        if (o.type === 'user' && !A.lido) { const c = o.message?.content, pedido = typeof c === 'string' ? c : c?.find?.((b) => b.type === 'text')?.text; A.papel = papelDe(A.tipo, pedido, A.tarefa); A.lido = true; }
        this.linha(A, o);
      }
      const c = this.chamadas.get(A.chamada);
      if (c && !A.avisado) { A.avisado = true; A.inicio = c.t; this.fio(c.t, 'coordenador', id, 'tarefa', A.tarefa); this.fios.sort((a, b) => a.t - b.t); }
    }
  }
  ficha(A, agora) {
    const estado = A.fim || (A.id !== 'coordenador' && (A.acabou || A.parou)) ? 'concluiu' : A.parou ? 'espera' : A.pend.size && agora - A.ultimo < 900e3 ? 'trabalha' : agora - A.ultimo < 240e3 ? 'pensa' : 'parado';
    const fim = estado === 'trabalha' || estado === 'pensa' ? agora : (A.fim || A.ultimo), ini = A.id === 'coordenador' ? fim - 600e3 : A.inicio, traco = new Array(60).fill(0);
    for (const p of A.pulsos) if (p >= ini && p <= fim) traco[Math.min(59, Math.floor(((p - ini) / Math.max(1, fim - ini)) * 60))]++;
    return { id: A.id, papel: A.papel, tarefa: A.tarefa, modelo: A.modelo, estado, inicio: A.inicio, fim, passos: A.passos, desde: A.acao?.t || A.ultimo, acao: A.acao?.texto || '', programa: A.acao?.programa || '', usou: [...A.usou].sort((a, b) => b[1] - a[1]).map((u) => u[0]).slice(0, 2), skills: A.skills, para: A.para, traco, energia: energia(A.papel, A.passos, estado) };
  }
  estado() {
    this.atualiza();
    const agora = Date.now(), todos = [...(this.agentes?.values() || [])].map((A) => this.ficha(A, agora)).sort((a, b) => a.inicio - b.inicio);
    const vivos = (l) => { const V = l.filter((a) => a.estado === 'trabalha' || a.estado === 'pensa' || agora - a.fim < 15e3); return V.length ? V : l.slice(-1); };
    const postos = PAPEIS.map((p) => ({ ...p, agentes: vivos(todos.filter((a) => a.papel === p.id)) }));
    const avulsos = todos.filter((a) => a.papel === 'avulso' && (a.estado === 'trabalha' || a.estado === 'pensa' || agora - a.fim < 900e3));
    if (avulsos.length) postos.push({ id: 'avulso', nome: 'Apoio', lado: 'centro', oque: 'tarefa fora dos papéis fixos', agentes: avulsos });
    return { agora, coord: this.coord && this.ficha(this.coord, agora), postos, nomes: Object.fromEntries(todos.map((a) => [a.id, a.papel])), fios: this.fios || [], plano: this.plano || [], juizo: this.juizo || {} };
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const porta = +(process.argv[2] || 3070), projeto = resolve(fileURLToPath(import.meta.url), '../../..');
  const lab = new Laboratorio(join(homedir(), '.claude', 'projects', projeto.replace(/[^a-zA-Z0-9]/g, '-')));
  const tela = fileURLToPath(new URL('./index.html', import.meta.url));
  http.createServer((req, res) => {
    if (![`localhost:${porta}`, `127.0.0.1:${porta}`].includes(req.headers.host)) { res.writeHead(403).end(); return; } // outro site não lê isto
    const rota = req.url.split('?')[0];
    try {
      if (rota === '/estado') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(lab.estado())); return; }
      if (rota === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(readFileSync(tela)); return; }
      res.writeHead(404).end();
    } catch (e) { console.error(e); if (!res.headersSent) res.writeHead(500).end(); }
  }).listen(porta, '127.0.0.1', () => console.log(`LABORATÓRIO DE PRODUÇÃO em http://localhost:${porta}`));
}

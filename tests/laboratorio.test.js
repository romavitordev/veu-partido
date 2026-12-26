import test from 'node:test';
import assert from 'node:assert/strict';
import { Laboratorio, PAPEIS, energia, papelDe, traduz, planeja, vereditos } from '../tools/laboratorio/servidor.mjs';

test('Laboratório: cada papel da equipe é reconhecido pela tarefa ou pelo tipo do agente', () => {
  for (const p of PAPEIS) {
    assert.equal(papelDe(p.id, '', ''), p.id);
    assert.equal(papelDe('general-purpose', `Você é o ${p.nome.toUpperCase()} da equipe do jogo Véu Partido.`, ''), p.id);
  }
  assert.equal(papelDe('Explore', 'Ache os arquivos', 'Procurar arquivos'), 'avulso');
});

test('Laboratório: a tela diz o que se faz e em que programa, sem mostrar o comando', () => {
  const a = traduz('Bash', { command: 'TOKEN=abc123 git push origin main', description: 'Publicar a versão' });
  assert.deepEqual([a.texto, a.programa], ['Publicar a versão', 'Git e GitHub']);
  assert.ok(!JSON.stringify(traduz('Bash', { command: 'TOKEN=abc123 ls' })).includes('abc123'));
  assert.ok(!JSON.stringify(traduz('Write', { file_path: 'C:/x/a.js', content: 'segredo' })).includes('segredo'));
  assert.equal(traduz('Bash', { command: "cat > a.md <<'EOF'\nfala de Blender --\nEOF", description: 'x' }).programa, 'Terminal');
  assert.deepEqual(traduz('Skill', { skill: 'game-feel' }).skills, ['game-feel']);
});

test('Laboratório: agente interrompido não fica preso em "trabalhando", e endereço com senha não aparece', () => {
  const lab = new Laboratorio('.'), t0 = Date.parse('2026-12-25T12:00:00Z');
  const A = { id: 'x', papel: 'corretor', pend: new Map([['a', t0]]), ultimo: t0, inicio: t0, pulsos: [t0], skills: [], usou: new Map(), acao: null };
  assert.equal(lab.ficha(A, t0 + 8 * 60e3).estado, 'trabalha');
  assert.equal(lab.ficha(A, t0 + 16 * 60e3).estado, 'parado');
  assert.equal(traduz('WebFetch', { url: 'https://site.com/a?token=abc' }).texto, 'Lendo uma página de site.com');
});

test('a lista do coordenador anda como na tela dele', () => {
  let P = planeja([], { items: [{ content: 'a', status: 'in_progress' }, { content: 'b', status: 'pending' }, { content: 'c', status: 'pending' }] });
  P = planeja(P, { advance: true });
  assert.deepEqual(P.map((q) => q.s), ['completed', 'in_progress', 'pending']);
  P = planeja(P, { done: [2], start: 3 });
  assert.deepEqual(P.map((q) => q.s), ['completed', 'completed', 'in_progress']);
});

test('o veredito do Juiz chega no cartão de quem foi julgado', () => {
  assert.deepEqual(vereditos('VEREDITO programador: PASSA\n**VEREDITO modelador:** REFAZER\nVEREDITO Corretor: repensar\nVEREDITO ninguém: PASSA'),
    [['programador', 'passa'], ['modelador', 'refazer'], ['corretor', 'repensar']]);
});

test('a energia da caixa cresce com os passos, nunca diz 100% antes da entrega, e esvazia quando entrega', () => {
  const v = [0, 5, 20, 60, 200, 2000].map((n) => energia('programador', n, 'trabalha'));
  assert.equal(v[0], 0);
  assert.ok(v.every((x, i) => !i || x >= v[i - 1]) && v.at(-1) <= 95);
  assert.equal(energia('programador', 200, 'concluiu'), 0);
});

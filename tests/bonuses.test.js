// OS BÔNUS DA VILA (pve/bonuses.js) e a lista de tarefas do menu do Select
import test from 'node:test';
import assert from 'node:assert/strict';
import { dishMods, dishSet, storyBuffs, runBonuses, TASK_BONUS } from '../src/pve/bonuses.js';
import { TAVERNA_FOOD } from '../src/pve/vila.js';
import { ROSTER } from '../src/characters/index.js';
import { priceOf, pveBanned } from '../src/pve/unlocks.js';
import { DISH } from '../src/pve/bonuses.js';

const base = () => ({ hpMult: 1, speedMult: 1, dodgeMult: 1, regenMult: 1, taken: 1, killHeal: 0 });
const full = { santoBercoFood: Object.keys(TAVERNA_FOOD), santoBercoForja: true, santoBercoCesta: true, santoBercoErvasDone: true, santoBercoCurativo: true };

test('cada prato melhora um número; sem prato nada muda', () => {
  assert.deepEqual(dishMods(base(), {}), base());
  assert.deepEqual(dishMods(base(), null), base());
  const m = dishMods(base(), full);
  assert.ok(m.hpMult > 1 && m.speedMult > 1 && m.dodgeMult < 1 && m.regenMult > 1 && m.taken < 1 && m.killHeal > 0);
  assert.deepEqual(Object.keys(DISH).sort(), Object.keys(TAVERNA_FOOD).sort());
});

test('com a Jennifer morta os pratos param de valer e aparecem sem efeito', () => {
  const run = { ...full, santoBercoJenniferAlive: false };
  assert.equal(dishSet(run).size, 0);
  assert.deepEqual(dishMods(base(), run), { ...base(), hpMult: 1.1 }); // a cesta é da Fazendeira: continua
  assert.ok(runBonuses(run).filter((b) => TAVERNA_FOOD[b.id]).every((b) => b.state === 'off'));
});

test('a manteiga e a forja entram uma vez só no corpo, e quem caiu espera levantar', () => {
  const P = (state) => ({ state, buffs: [], findBuff(t) { return this.buffs.find((b) => b.type === t); }, addBuff(b) { this.buffs.push(b); } });
  const a = P('idle'), b = P('ko');
  for (let i = 0; i < 3; i++) storyBuffs([a, b], full);
  assert.equal(a.buffs.length, 2);
  assert.equal(b.buffs.length, 0);
});

test('a lista do menu traz todos os bônus, e cada tarefa aponta para um que existe', () => {
  const ids = runBonuses(full).map((b) => b.id);
  assert.equal(ids.length, 7);
  for (const id of Object.values(TASK_BONUS)) assert.ok(ids.includes(id), id);
  assert.equal(runBonuses({ ...full, santoBercoCurativo: false }).find((b) => b.id === 'cristal').state, 'used');
  assert.deepEqual(runBonuses({}), []);
});

test('a Vigília já fantasiada começa com o kit da forma e não se transforma outra vez', () => {
  for (const [id, of] of [['bran_inquebravel', 'bran'], ['mael_heroi', 'mael'], ['gwayne_morto', 'gwayne'], ['zuri_guerreira', 'zuri'], ['eileen_fantasia', 'eileen'], ['maedb_assombracao', 'maedb'], ['fergus_assombracao', 'fergus'], ['aed_assombracao', 'aed'], ['marban_tuatha', 'marban']]) {
    const c = ROSTER.find((x) => x.id === id), base = ROSTER.find((x) => x.id === of);
    assert.ok(c && c.selectableForm && c.baseId === of && !c.awakening && c.abilities !== base.abilities, id);
    assert.ok(base.awakening, of); // o personagem de sempre continua se transformando
  }
});

test('os Mascarados com a máscara estão na loja do Outro Lado', () => {
  for (const [id, of] of [['colosso', 'dalmo'], ['aguiar_mutilador', 'aguiar'], ['jae_x', 'jae'], ['fantasma', 'kemi'], ['labirinto_elmo', 'labirinto']]) {
    const c = ROSTER.find((x) => x.id === id);
    assert.ok(c && c.selectableForm && c.baseId === of && !c.awakening && !pveBanned(c), id); // já de máscara: não se transforma outra vez
    assert.equal(priceOf(id), 900, id);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { getTeamLink, TEAM_LINKS, recommendNext, guestsOfTeam } from '../src/config/teamLinks.js';
import { ROSTER } from '../src/characters/index.js';
import xande from '../src/characters/xande.js';
import { readFileSync } from 'node:fs';
import { CHOREO } from '../src/combat/teamSpecials.js';
import { ORDEM as TRANSTORNADOS } from '../src/combat/equipeTranstornados.js';
import { ORDEM as KELVIN } from '../src/combat/equipeKelvin.js';
import { ORDEM as VARREDURA } from '../src/combat/equipeVarredura.js';

test('team links identify Mascarados group', () => {
  const team = ['dalmo', 'aguiar', 'juan'];
  const link = getTeamLink(team);
  assert.ok(link);
  assert.equal(link.id, 'mascarados');
  assert.equal(link.banner, 'Execução dos Mascarados!');
});

test('team links identify Força D trio', () => {
  const team = ['arthur', 'kaiser', 'joui'];
  const link = getTeamLink(team);
  assert.ok(link);
  assert.equal(link.id, 'forca_d');
  assert.equal(link.banner, 'Força D!');
  assert.equal(getTeamLink(['erin', 'kaiser', 'dante']).id, 'forca_d');
  assert.equal(getTeamLink(['erin', 'beatrice', 'joui']).id, 'forca_d');
  assert.equal(getTeamLink(['fernando', 'erin', 'beatrice']).id, 'forca_d'); // o casal Carvalho entra na Força D
});

test('team links identify Os Cinco and the available Abutres group', () => {
  const five = getTeamLink(['morato', 'chico', 'xande']);
  assert.equal(five.id, 'os_cinco');
  assert.equal(five.choreo, 'os_cinco');

  const abutres = getTeamLink(['dante', 'arthur', 'joui']);
  assert.equal(abutres.id, 'abutres');
  assert.equal(abutres.choreo, 'abutres');
  assert.deepEqual(abutres.group, ['dante', 'carina', 'arthur', 'joui', 'balu', 'rubens']);
});

test('team links identify Cristopher and Kaiser duo', () => {
  const team = ['cristopher', 'kaiser', 'dante'];
  const link = getTeamLink(team);
  assert.ok(link);
  assert.equal(link.id, 'cristopher_kaiser');
  assert.equal(link.banner, 'A Muralha e o Disparo!');
});

test('team links identify Ordo Calamitas group', () => {
  const link = getTeamLink(['amalia', 'celestine', 'gaius']);
  assert.ok(link);
  assert.equal(link.id, 'ordo_calamitas');
  assert.equal(link.banner, 'Ordo Calamitas!');
  assert.equal(getTeamLink(['amalia', 'celestine', 'dante']), null); // grupo pede 3
});

test('team links identify Arnaldo and Veríssimo duo', () => {
  const link = getTeamLink(['arnaldo', 'verissimo', 'erin']);
  assert.ok(link);
  assert.equal(link.id, 'arnaldo_verissimo');
  assert.deepEqual(link.order, ['verissimo', 'arnaldo']);
});

test('Xande ranged attack uses Skate Caotico with hideProp and returnsProp', () => {
  assert.equal(xande.ranged.name, 'Skate Caótico');
  assert.equal(xande.ranged.visual, 'skate');
  assert.equal(xande.ranged.hideProp, 'skate');
  assert.equal(xande.ranged.returnsProp, 'skate');
  assert.equal(xande.ranged.boomerang, true);
});

test('team select recommends the next member of the linked team (Storm 4)', () => {
  const roster = new Set(['arthur', 'kaiser', 'joui', 'cristopher', 'verissimo', 'arnaldo', 'celestine', 'gaius', 'amalia', 'dalmo', 'aguiar', 'jae']);
  const has = (e) => roster.has(e);
  // Kaiser está na Força D (3) e na dupla com o Cristopher: a equipe de 3 ganha
  assert.equal(recommendNext(['kaiser'], has), 'arthur');
  assert.equal(recommendNext(['kaiser', 'arthur'], has), 'joui');
  // Kaiser + Cristopher fecha a dupla, mas com o Joui vira a Equipe E (v7.9.0)
  assert.equal(recommendNext(['kaiser', 'cristopher'], has), 'joui');
  // dupla com ordem: Arnaldo → Veríssimo
  assert.equal(recommendNext(['arnaldo'], has), 'verissimo');
  assert.equal(recommendNext(['amalia'], has), 'celestine');
  // quem não está em nenhuma ligação e a equipe já cheia
  assert.equal(recommendNext(['xande'], has), null);
  assert.equal(recommendNext(['dalmo', 'aguiar', 'jae'], has), null);
});

test('team links identify Balu and Rubens duo', () => {
  const link = getTeamLink(['balu', 'rubens', 'kemi']);
  assert.ok(link);
  assert.equal(link.id, 'balu_rubens');
  assert.equal(link.choreo, 'balu_rubens');
  assert.deepEqual(link.order, ['balu', 'rubens']);
});

test('a Equipe E pede 3 membros e a Liz, o Thiago ou o Cristopher no meio', () => {
  const ini = { id: 'liz_iniciacao', baseId: 'liz' };
  const des = { id: 'liz_desconjuracao', baseId: 'liz' };
  for (const team of [['liz', 'thiago', 'cristopher'], ['kaiser', 'joui', 'liz'], [ini, 'arthur', 'joui'], ['thiago', des, 'kaiser'], ['cristopher', 'kaiser', 'arthur']]) {
    assert.equal(getTeamLink(team)?.id, 'equipe_e', JSON.stringify(team));
  }
  // sem um dos três, o trio de Desconjuração continua Força D; duas Liz contam como uma pessoa
  assert.equal(getTeamLink(['arthur', 'kaiser', 'joui']).id, 'forca_d');
  assert.equal(getTeamLink(['liz', ini, 'thiago']), null);
  assert.equal(recommendNext(['liz']), 'thiago');
  assert.equal(recommendNext(['liz', 'thiago']), 'cristopher');
});

test('a Equipe E de O Segredo na Floresta: o trio mais novo forma a equipe e entra como convidado', () => {
  const of = (...ids) => ids.map((id) => ROSTER.find((d) => d.id === id));
  const guests = (...ids) => guestsOfTeam(of(...ids), ROSTER).map((d) => d.id).sort();
  assert.equal(getTeamLink(of('arthur_osnf', 'joui_osnf', 'cesar_osnf')).id, 'equipe_e');
  assert.deepEqual(guests('arthur_osnf', 'joui_osnf', 'cesar_osnf'), ['cristopher', 'liz', 'thiago']);
  assert.deepEqual(guests('liz', 'thiago', 'cristopher'), ['arthur_osnf', 'cesar_osnf', 'joui_osnf']);
  // quem foi escolhido não é trocado, e a versão de Desconjuração não se repete
  assert.deepEqual(guests('liz_iniciacao', 'thiago', 'kaiser'), ['arthur_osnf', 'cristopher', 'joui_osnf']);
  assert.equal(recommendNext(of('arthur_osnf')), 'liz');
  assert.equal(recommendNext(of('arthur_osnf', 'liz')), 'thiago');
  assert.deepEqual(guests('balu', 'rubens', 'kemi'), []); // dupla não chama ninguém
});

test('a Equipe Kelvin fecha com o Miguel, e o Ferreiro não conta como ele', () => {
  assert.equal(getTeamLink(['mariana', 'kenan_thomas', 'miguel']).id, 'equipe_kelvin');
  assert.notEqual(getTeamLink(['mariana', 'kenan_thomas', 'ferreiro'])?.id, 'equipe_kelvin');
  assert.equal(recommendNext(['kenan_thomas', 'mariana']), 'miguel');
});

test('Transtornados, Kelvin e Varredura têm cena própria, e todo integrante aparece e age nela', () => {
  const casos = [
    ['transtornados', ['giovanni', 'nando', 'tarrafa'], TRANSTORNADOS, 'equipeTranstornados'],
    ['equipe_kelvin', ['mariana', 'kenan_thomas', 'miguel'], KELVIN, 'equipeKelvin'],
    ['equipe_varredura', ['liz_iniciacao', 'thiago_iniciacao', 'kemi'], VARREDURA, 'equipeVarredura'],
  ];
  const pessoa = (id) => ROSTER.find((d) => d.id === id)?.baseId || id;
  for (const [id, escolhidos, ordem, arquivo] of casos) {
    const time = escolhidos.map((x) => ROSTER.find((d) => d.id === x));
    const link = getTeamLink(time);
    assert.equal(link?.id, id);
    assert.equal(typeof CHOREO[link.choreo], 'function', id + ' voltou à cena padrão');
    assert.deepEqual([...ordem].sort(), [...(link.group || link.members)].map(pessoa).sort(), id + ': falta alguém na cena');
    const cena = readFileSync(new URL(`../src/combat/${arquivo}.js`, import.meta.url), 'utf8');
    for (const quem of ordem) {
      const nome = quem.replace('_thomas', '');
      assert.match(cena, new RegExp(`\\b${nome}\\.play\\(`), `${id}: ${quem} não faz nada na cena`);
    }
  }
});

test('a Equipe de Varredura é só a Liz e o Thiago de Iniciação, e não tira a vez da Equipe E', () => {
  const of = (...ids) => ids.map((id) => ROSTER.find((d) => d.id === id));
  assert.notEqual(getTeamLink(of('liz', 'thiago', 'kemi'))?.id, 'equipe_varredura');
  assert.equal(getTeamLink(of('liz_iniciacao', 'thiago_iniciacao', 'cristopher')).id, 'equipe_e');
  assert.equal(recommendNext(of('liz_iniciacao')), 'thiago'); // a sugestão continua a do grupo: a dupla não passa na frente
});

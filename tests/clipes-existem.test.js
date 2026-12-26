// CLIPE QUE NÃO EXISTE e CENA SEM FIM: a Mariana atirava com `dual_shoot`, que ninguém fez (ela ficava parada na pose), e o especial
// do Calisto de Enigma não tinha `length`: a cena nunca acabava e a luta travava. Os dois passavam no build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ROSTER } from '../src/characters/index.js';
import { FORMS } from '../src/characters/forms/index.js';
import { CLIPS } from '../src/anim/clips.js';

const FICHAS = [...ROSTER, ...Object.values(FORMS)];

test('todo clipe citado nas fichas existe em src/anim', () => {
  const faltam = new Set();
  let vistos = 0;
  for (const d of FICHAS) {
    const ve = (nome, onde) => { vistos++; if (!CLIPS[(d.anims && d.anims[nome]) || nome]) faltam.add(`${d.id} ${onde}: ${nome}`); };
    // campos anim, victimAnim, stanceAnim…; as listas (blowAnims) e o mapa `anims`
    const anda = (o, onde) => {
      for (const [k, v] of Object.entries(o)) {
        if (/anims?$/i.test(k) && typeof v === 'string') ve(v, onde + k);
        else if (/anims$/i.test(k) && v) Object.entries(v).forEach(([q, n]) => typeof n === 'string' && ve(n, `${onde}${k}.${q}`));
        else if (v && typeof v === 'object') anda(v, `${onde}${k}.`);
      }
    };
    anda(d, '');
  }
  assert.ok(vistos > 1500, `só ${vistos} clipes lidos`);
  assert.deepEqual([...faltam], []);
});

test('todo clipe tocado pelo nome em src/combat existe', () => {
  const apelidos = new Set(FICHAS.flatMap((d) => Object.keys(d.anims || {})));
  const faltam = [];
  const dir = new URL('../src/combat/', import.meta.url);
  for (const f of readdirSync(dir, { recursive: true })) {
    if (!f.endsWith('.js')) continue;
    for (const [, n] of readFileSync(new URL(f.replaceAll('\\', '/'), dir), 'utf8').matchAll(/\banim(?:\.play)?\(\s*'(\w+)'/g)) if (!CLIPS[n] && !apelidos.has(n)) faltam.push(`${f}: ${n}`);
  }
  assert.deepEqual(faltam, []);
});

test('todo especial em cena (cinematicCombo) diz quando acaba, depois do último golpe', () => {
  const ruins = FICHAS.filter((d) => d.special?.type === 'cinematicCombo' && !(d.special.length > Math.max(...d.special.hits.map((h) => h.t)))).map((d) => d.id);
  assert.deepEqual(ruins, []);
});

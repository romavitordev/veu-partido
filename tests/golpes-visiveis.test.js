// Dono, 2026-12-25: ninguém pode só pintar o chão e dar dano, nem chefe nem criatura comum. Toda marca diz em `ver` o que se mexe em cima dela.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { CORPOS, ESTOURO, vestir } from '../src/pve/golpesVisiveis.js';
import { Golpes } from '../src/pve/cavernaGolpes.js';

test('golpes: toda marca no chão tem um golpe que se vê', () => {
  const sem = [], n = {};
  for (const pasta of ['pve', 'combat']) {
    const dir = new URL(`../src/${pasta}/`, import.meta.url);
    n[pasta] = 0;
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) {
      const src = readFileSync(new URL(f, dir), 'utf8');
      for (const m of src.matchAll(/shape: '(?:circle|strip)'[^\n]*/g)) {
        n[pasta]++;
        const ver = /\bver: '(\w+)'/.exec(m[0]);
        if (!ver || !CORPOS.includes(ver[1])) sem.push(`${pasta}/${f}:${src.slice(0, m.index).split('\n').length}`);
      }
    }
  }
  assert.ok(n.pve > 15 && n.combat >= 5, `o teste não achou as marcas: ${JSON.stringify(n)}`);
  assert.deepEqual(sem, []);
});

test('golpes: cada corpo se mexe durante o aviso, acaba sozinho e some', () => {
  for (const ver of CORPOS.filter((v) => v !== 'corpo')) {
    const g = new THREE.Group(), o = { ver, shape: 'strip', x: 0, z: 0, yaw: 0.4, len: 9, half: 0.9, r: 2, wind: 0.8, de: { x: 3, y: 2, z: 3 } };
    const c = vestir(o, g), foto = () => { const m = g.children[0].children[0]; m.updateMatrix(); return [...(m.isInstancedMesh ? m.instanceMatrix.array : m.matrix.elements)].join(); };
    const antes = foto();
    let t = 0, vivo = true;
    while (t < 0.7) { vivo = c.passo(1 / 60); t += 1 / 60; }
    assert.ok(vivo, `${ver} sumiu antes do golpe`);
    assert.notEqual(foto(), antes, `${ver} não se mexe`);
    assert.ok(!foto().includes('NaN'), ver);
    for (; t < 4 && vivo; t += 1 / 60) { if (ver === 'onda' && t > o.wind) o.frente = (o.frente || 0) + 15 / 60; vivo = c.passo(1 / 60); }
    assert.ok(!vivo, `${ver} nunca acaba`);
    c.tira();
    assert.equal(g.children.length, 0);
  }
});

// `ver: 'corpo'` tem de ser verdade: quando o dano sai, o corpo já chegou na marca, e chegou andando, não de um quadro para o outro
test('golpes: a adulta e a cega investem e chegam na marca na hora do dano', async () => {
  const { AranhaAdulta, ADULTA } = await import('../src/combat/aranhaAdulta.js'), { Cega, MATA } = await import('../src/combat/aranhasMata.js');
  const mundo = { audio: { at() {} } }, passo = (z, anda, quando) => { let maior = 0; for (let t = 0; t < quando - 1e-6; t += 1 / 60) { const a = z.pos.z; anda(1 / 60); maior = Math.max(maior, Math.abs(z.pos.z - a)); } return maior; };
  let marca = null;
  const act = (p) => ({ preyFor: () => p, nearestPlayer: () => ({ p, d: p.pos.z }), golpes: { add: (o) => (marca = o) } });
  const S = ADULTA.slam, a = Object.assign(Object.create(AranhaAdulta.prototype), { pos: { x: 0, y: 0, z: 0 }, yaw: 0, slamCd: 0, webCd: 9, state: 'chase', world: mundo, act: act({ pos: { x: 0, z: 4 } }) });
  a.escolhe();
  const pulo = passo(a, (dt) => a.golpeia(dt), S.wind);
  assert.ok(Math.abs(a.pos.z + S.mao - marca.z) < 0.05, `as mãos caem a ${(marca.z - a.pos.z - S.mao).toFixed(2)} m do meio da marca`);
  assert.ok(pulo > 0.05 && pulo < 0.3, `a adulta investe, não aparece lá: ${pulo.toFixed(2)} m num quadro`);
  const C = MATA.cega, c = Object.assign(Object.create(Cega.prototype), { pos: { x: 0, y: 0, z: 0 }, yaw: 0, cd: 0, t: 0, world: mundo, act: act({ pos: { x: 0, z: 1.5 } }) });
  c.vive(1 / 60);
  const salto = passo(c, (dt) => c.vive(dt), C.wind);
  assert.ok(Math.abs(c.pos.z - C.avanca) < 0.02 && marca.z - c.pos.z < marca.r, `a cega avançou ${c.pos.z.toFixed(2)} m até o dano`);
  assert.ok(salto < 0.2, `a cega pulou ${salto.toFixed(2)} m num quadro`);
});

test('golpes: a prenhe estoura antes, a gosma cobre a marca na hora do dano, e morta antes ela não estoura', async () => {
  const { Prenhe, MATA } = await import('../src/combat/aranhasMata.js'), C = MATA.prenhe;
  const G = new Golpes({ group: new THREE.Group(), d: { players: [] } }), z = Object.assign(Object.create(Prenhe.prototype), { pos: { x: 0, y: 0, z: 0 }, yaw: 0, som() {}, act: { golpes: G, nearestPlayer: () => ({ p: { pos: { x: 0, z: 1 } }, d: 1 }) } });
  let foi = null, t = 0;
  z.kill = () => { foi ??= t; };
  z.vive(1 / 60);
  const o = G.list[0], m = G.act.group.children.flatMap((q) => q.children).find((q) => q.isInstancedMesh), longe = () => { let r = 0; for (let i = 0; i < m.count; i++) r = Math.max(r, Math.hypot(m.instanceMatrix.array[i * 16 + 12], m.instanceMatrix.array[i * 16 + 14])); return r; };
  while (o.t < o.wind - ESTOURO - 0.05) { t += 1 / 60; z.vive(1 / 60); G.update(1 / 60); }
  assert.ok(longe() < 1.2, 'no aviso a gosma só pinga em volta dela');
  while (o.t < o.wind) { t += 1 / 60; if (foi === null) z.vive(1 / 60); G.update(1 / 60); }
  assert.ok(foi !== null && Math.abs(C.incha - foi - ESTOURO) < 0.05, `estourou em ${foi}`);
  assert.ok(longe() > C.r * 0.95, `a gosma chega a ${longe().toFixed(2)} m de ${C.r}`);
  const H = new Golpes({ group: new THREE.Group(), d: { players: [] } }), q = H.add({ shape: 'circle', ver: 'estouro', x: 0, z: 0, r: 2.5, wind: 1, dmg: 0 });
  H.update(0.3); H.drop(q); H.update(1 / 60);
  assert.equal(H.corpos.length, 0);
});

test('golpes: a onda acerta no contato, uma vez, e quem pula escapa', () => {
  const gente = (z, y = 0) => ({ pos: new THREE.Vector3(0, y, z), state: 'idle', maxHealth: 100, levou: [], takeDamage(n) { this.levou.push(n); } });
  const perto = gente(3), longe = gente(12), pulou = gente(6, 1), G = new Golpes({ group: new THREE.Group(), d: { players: [perto, longe, pulou] } });
  G.add({ shape: 'strip', ver: 'onda', corre: 15, jump: true, x: 0, z: 0, yaw: 0, len: 17, half: 1, wind: 0.5, dmg: 0.2 });
  const passa = (s) => { for (let t = 0; t < s; t += 1 / 60) G.update(1 / 60); };
  passa(0.5);
  assert.deepEqual([perto.levou.length, longe.levou.length], [0, 0], 'o aviso não machuca');
  passa(0.3);
  assert.deepEqual([perto.levou.length, longe.levou.length], [1, 0], 'a frente ainda não chegou no de longe');
  passa(1.5);
  assert.deepEqual([perto.levou, longe.levou, pulou.levou], [[20], [20], []]);
  assert.equal(G.list.length + G.corpos.length + G.act.group.children.length, 0, 'sobrou coisa na cena');
});

// a Repulsão é de todos os chefes de luta (bossRules.js): a parede sai do corpo e só acerta quando encosta
test('repulsão: quem está longe leva depois de quem está perto, e fora do alcance não leva', async () => {
  const { BossPressure, BOSS_RULES: R } = await import('../src/pve/bossRules.js');
  const cena = new THREE.Scene(), boss = { health: 900, state: 'idle', yaw: 0, radius: 0.5, pos: new THREE.Vector3(), chestPos: (v) => v.set(0, 1, 0), setState() {} };
  const alvo = (z) => ({ state: 'ko', radius: 0.5, pos: new THREE.Vector3(0, 0, z) }); // 'ko' até a hora: o teste mede a parede, não o applyHit
  const players = [alvo(1.2), alvo(3.8), alvo(6)];
  const w = { scene: cena, audio: { play() {} }, cameraRig: { shake() {} }, fx: { ring() {}, burst() {} } };
  const P = new BossPressure({ world: w, players, pveHud: { moveName() {} } }, boss, 3);
  P.startWarn();
  const chega = [];
  let raio = 0;
  for (let i = 0; i < 90; i++) {
    P.update(1 / 60);
    if (!P.wave) continue;
    assert.ok(P.wave.r >= raio); raio = P.wave.r;
    players.forEach((q, k) => { if (chega[k] === undefined && q.pos.z <= P.wave.r + q.radius) chega[k] = i; });
  }
  assert.ok(chega[0] < chega[1], 'a parede tem de levar tempo para chegar');
  assert.equal(chega[2], undefined);
  assert.equal(P.wave, null);
  assert.equal(cena.children.length, 0, 'nada da parede fica na cena');
  assert.ok(raio <= R.radius);
});

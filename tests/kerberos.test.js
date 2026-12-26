// O KERBEROS (dono, 2026-12-26: "é impossivel tirar 10% da vida dele, ele recupera muito rapido … nao está agressivo o suficiente")
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Kerberos, KERBEROS, KB_HEAL } from '../src/combat/sertaoBeasts.js';

const noop = () => {};
const DT = 1 / 60;
function luta({ at = [0, 5], rage = 1 } = {}) {
  const world = {
    scene: new THREE.Scene(), npcs: [], fighters: [], time: 0, cinematic: null, tickers: [], hitstop: noop, slowMo: noop,
    arena: { colliders: [], boxes: [], radius: 18, bounds: { radius: 18 } }, audio: { play: noop }, addTicker(t) { this.tickers.push(t); },
    fx: new Proxy({}, { get: () => noop }),
  };
  const alvo = {
    pos: new THREE.Vector3(at[0], 0, at[1]), vel: new THREE.Vector3(), radius: 0.4, health: 1e6, maxHealth: 1e6, state: 'idle', levou: [], desvia: false, onGround: true,
    chestPos() { return this.pos.clone().setY(1.2); }, isInvulnerable() { return this.desvia; }, notify: noop, findBuff: () => null, addBuff: noop,
  };
  const owner = { yaw: 0, pos: new THREE.Vector3(0, 0, -20), state: 'idle', notify: noop, opponent: alvo };
  world.fighters = [owner, alvo];
  const kb = new Kerberos(owner, world, new THREE.Vector3(0, 0, 0), { duration: Infinity });
  kb.rage = rage;
  kb.setState('chase');
  return { world, alvo, owner, kb };
}
const golpe = (kb, name) => { kb.atk = { name, ...kb.cfg.attacks[name], done: [], swung: [] }; kb.setState('attack'); };

test('a cura devolve só uma parte do dano fresco, com teto por mordida', () => {
  const { kb } = luta();
  kb.hitBy(null, 100);
  assert.equal(Math.round(kb.devour(0.25)), 25);
  const hp = kb.hp;
  kb.hitBy(null, kb.maxHp * 0.05);
  const n = kb.devour(1);
  assert.ok(n <= kb.maxHp * KB_HEAL.cap + 1e-6, `uma mordida curou ${n}`);
  assert.ok(kb.hp < hp);
  kb.t += KB_HEAL.fresh + 0.1; // o dano velho não volta mais
  assert.equal(kb.devour(1), 0);
});

test('cada 10% perdido é definitivo', () => {
  const { kb } = luta();
  kb.hitBy(null, kb.maxHp * 0.1002);
  for (let i = 0; i < 200; i++) kb.devour(1);
  assert.ok(kb.hp <= kb.maxHp * 0.9 + 1e-6, `voltou a ${kb.hp / kb.maxHp}`);
  kb.hitBy(null, kb.maxHp * 0.35);
  for (let i = 0; i < 200; i++) kb.devour(1);
  assert.ok(kb.hp <= kb.maxHp * 0.6 + 1e-6);
  kb.wounds = [];
  assert.equal(kb.devour(1), 0);
});

test('a mordida que pega cura; a desviada e a defendida, não', () => {
  for (const [jeito, cura] of [['pega', true], ['desvia', false], ['defende', false]]) {
    const { kb, alvo } = luta({ at: [0, 3] });
    // o alvo recebe o dano direto (o caminho da PRESA em Marionette.strike): aqui só interessa quem cura
    alvo.isPrey = true;
    alvo.hurt = (n) => { alvo.health -= jeito === 'desvia' ? 0 : jeito === 'defende' ? n * 0.2 : n; };
    if (jeito === 'defende') alvo.state = 'block';
    kb.hitBy(null, 500);
    const hp = kb.hp;
    golpe(kb, 'bite');
    assert.equal(kb.strike(kb.atk, alvo, 3), true);
    assert.equal(kb.hp > hp, cura, jeito);
  }
});

test('a chuva e o uivo: cada marca tem algo que se move, e o dano só sai no contato', () => {
  for (const name of ['rain', 'howl']) {
    const { kb, alvo } = luta({ rage: 2 });
    let bateu = null;
    alvo.isInvulnerable = () => { bateu = bateu ?? kb.falls.filter((h) => h.hit).length; return true; };
    golpe(kb, name);
    const visto = new Map();
    for (let i = 0; i < 240 && kb.state === 'attack'; i++) {
      kb.update(DT);
      for (const h of kb.falls) {
        if (h.t >= h.time) continue;
        assert.ok(h.body.visible && h.g.parent, 'a marca sem o corpo');
        const v = visto.get(h) || new Set();
        v.add(`${h.body.position.y.toFixed(2)}/${h.body.scale.y.toFixed(2)}`);
        visto.set(h, v);
        assert.equal(h.hit, false);
      }
      if (![...visto.keys()].some((h) => h.t >= h.time)) assert.equal(bateu, null, 'bateu antes de cair');
    }
    assert.ok(visto.size >= KERBEROS.attacks[name].drops, `${name}: ${visto.size} marcas`);
    for (const v of visto.values()) assert.ok(v.size > 15, `${name}: parado (${v.size} posições)`);
    assert.ok(bateu > 0, `${name} nunca chegou ao alvo parado`);
    kb.dispose();
    assert.equal(kb.falls.length, 0);
  }
});

test('a investida: a faixa aparece, o corpo corre por ela até a borda e a faixa some', () => {
  const { kb, alvo } = luta({ at: [0, 8], rage: 2 });
  alvo.desvia = true;
  golpe(kb, 'charge');
  const a = kb.atk;
  let faixa = 0;
  for (let i = 0; i < 400 && kb.atk === a; i++) { kb.update(DT); if (kb.chargeMark) faixa++; }
  assert.ok(faixa > 50, 'sem a faixa no chão');
  assert.ok(kb.pos.z > 12, `parou em ${kb.pos.z}`);
  assert.equal(kb.atk, null, 'não terminou');
  assert.equal(kb.chargeMark, null);
});

test('todo golpe avisa antes, e os pesados deixam abertura de 0,6 s ou mais', () => {
  for (const [n, a] of Object.entries(KERBEROS.attacks)) assert.ok(a.windup >= 0.3, `${n} sai em ${a.windup} s`);
  for (const n of ['pounce', 'trio', 'charge', 'rain', 'howl']) {
    assert.ok(KERBEROS.attacks[n].recovery >= 0.6, n);
    assert.ok(!KERBEROS.attacks[n].then, `${n} encadeia e tira a abertura`);
  }
});

test('a fúria libera os golpes por etapa', () => {
  const vistos = (rage) => {
    const { kb } = luta({ rage });
    const s = new Set();
    for (let i = 0; i < 600; i++) { for (const k in kb.cds) kb.cds[k] = Math.random() < 0.5 ? 0 : 1; const p = kb.pickAttack(Math.random() * 14); if (p) s.add(p); }
    return s;
  };
  const calmo = vistos(1), louco = vistos(2);
  for (const n of ['charge', 'rain', 'howl']) { assert.ok(!calmo.has(n), n); assert.ok(louco.has(n), n); }
  assert.ok(calmo.has('trio'));
});

test('Caça aos Chefes e Olho da Fresta valem contra o chefe que é criatura, e só contra chefe', () => {
  const quem = { pos: new THREE.Vector3(), notify: noop, pveMods: { bossDealt: 0.27 } };
  const tira = (bossBar, by) => { const { kb } = luta(); kb.bossBar = bossBar; const hp = kb.hp; kb.hitBy(by, 100); return Math.round(hp - kb.hp); };
  assert.equal(tira(true, quem), 127);
  assert.equal(tira(false, quem), 100);
  assert.equal(tira(true, { pos: new THREE.Vector3(), notify: noop }), 100, 'fora do Outro Lado não há bônus');
});

// v7.7.0 — os poderes da wiki que faltavam: Desejo Diabólico (Henri), Regeneração Acelerada e Dilacerar (Quibungo)
import test from 'node:test';
import assert from 'node:assert/strict';
import { PASSIVES } from '../src/combat/passives.js';

test('Desejo Diabólico: um crítico por round, só em habilidade/especial que acerta', () => {
  const P = PASSIVES.devilWish;
  const attacker = { wishUsed: false, notify() {} };
  const victim = { state: 'idle', isGuarding: () => false };
  const hit = (kind, v = victim) => P.damageMod({ attacker, victim: v, kind, passive: { mult: 1.5 }, o: { damage: 30 } });
  assert.equal(hit('melee'), 1);
  assert.equal(hit('ability', { state: 'block', isGuarding: () => true }), 1);
  assert.equal(hit('ability'), 1.5);
  assert.equal(hit('special'), 1);
});

test('Regeneração Acelerada: espera sem apanhar, e o golpe de Morte segura mais', () => {
  const P = PASSIVES.fastRegen;
  const world = { time: 10, fx: { burst() {} } };
  const passive = { delay: 4, deathDelay: 9, perSecond: 5 };
  const f = { state: 'idle', health: 500, maxHealth: 1000, world, findBuff: () => null, chestPos: () => ({}) };
  P.onHitTaken({ victim: f, attacker: { def: { element: 'morte' } }, dealt: 20, passive, world, o: { kind: 'melee' } });
  world.time = 13; P.tick(f, passive, 1); assert.equal(f.health, 500);
  world.time = 14.1; P.tick(f, passive, 1); assert.equal(f.health, 505);
  P.onHitTaken({ victim: f, attacker: { def: { element: 'morte' } }, dealt: 20, passive, world, o: { kind: 'ability' } });
  world.time = 20; P.tick(f, passive, 1); assert.equal(f.health, 505);
  world.time = 23.2; P.tick(f, passive, 1); assert.equal(f.health, 510);
});

test('Dilacerar: a 2ª garrada seguida abre o corte, com recarga', () => {
  const P = PASSIVES.lacerate;
  let bleeds = 0;
  const attacker = {};
  const victim = { state: 'hitstun', applyBleed: () => { bleeds++; }, notify() {}, chestPos: () => ({}) };
  const world = { time: 1, fx: { cutMark() {} } };
  const passive = { window: 1.6, cooldown: 5, bleed: { dps: 5, duration: 3 } };
  const claw = (t) => { world.time = t; P.onMeleeHit({ attacker, victim, dealt: 20, passive, world }); };
  claw(1); assert.equal(bleeds, 0);
  claw(1.5); assert.equal(bleeds, 1);
  claw(2); claw(2.5); assert.equal(bleeds, 1);
  claw(7); claw(7.5); assert.equal(bleeds, 2);
});

// v7.9.0 — o segundo lote: Apagar Memória (Estrangeiro), Analítica (Kemi), Ataque Destruidor (Joui)
test('Apagar Memória: só habilidade que acerta, sobe a recarga da última do alvo e tem recarga', () => {
  const P = PASSIVES.eraseMemory;
  const attacker = { eraseReady: 0 };
  const victim = { lastAbilityId: 'a', cooldowns: { a: 2 }, def: { abilities: [{ id: 'a', name: 'Golpe' }] }, notify() {} };
  const go = (kind, time, dealt = 10) => P.onHitDealt({ attacker, victim, kind, dealt, passive: { add: 3, cooldown: 10 }, world: { time } });
  go('melee', 1); assert.equal(victim.cooldowns.a, 2);
  go('ability', 1, 0); assert.equal(victim.cooldowns.a, 2);
  go('ability', 1); assert.equal(victim.cooldowns.a, 5);
  go('ability', 5); assert.equal(victim.cooldowns.a, 5);
  go('ability', 11.5); assert.equal(victim.cooldowns.a, 8);
});

test('Analítica: o tiro que acerta gasta sanidade e bate mais; sem sanidade é o de sempre', () => {
  const P = PASSIVES.analytic;
  const attacker = { energy: 5 };
  const passive = { cost: 4, mult: 1.12 };
  assert.equal(P.damageMod({ attacker, kind: 'ranged', passive }), 1.12);
  assert.equal(P.damageMod({ attacker, kind: 'melee', passive }), 1);
  P.onHitDealt({ attacker, kind: 'ranged', dealt: 20, passive });
  assert.equal(attacker.energy, 1);
  assert.equal(P.damageMod({ attacker, kind: 'ranged', passive }), 1);
});

test('Ataque Destruidor: só o golpe final do combo', () => {
  const P = PASSIVES.destroyerBlow;
  const attacker = { energy: 20, notify() {} };
  const passive = { cost: 14, mult: 1.2 };
  const mod = (finisher) => P.damageMod({ attacker, kind: 'melee', passive, o: { strike: { finisher } } });
  assert.equal(mod(false), 1);
  assert.equal(mod(true), 1.2);
  P.onMeleeHit({ attacker, strike: { finisher: true }, dealt: 10, passive });
  assert.equal(attacker.energy, 6);
  assert.equal(mod(true), 1);
});

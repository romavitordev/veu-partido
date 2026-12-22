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

// Dono, 2026-12: "Labirinto tem poucos ataques", e os três rituais sem o capacete não davam dano. Aqui: os comandos, o dano e o
// tempo de cada golpe da Antena (combat/labirintoAbilities.js), num mundo sem desenho.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import base from '../src/characters/labirinto.js';
import elmo from '../src/characters/forms/labirinto_elmo.js';
import { ABILITY_TYPES } from '../src/combat/abilities.js';
import { Fighter } from '../src/combat/Fighter.js';
import { antenaSolta } from '../src/combat/labirintoAbilities.js';
import { CLIPS } from '../src/anim/clips.js';

const noop = () => {};
const DT = 1 / 60;
const golpe = (def, id) => def.abilities.find((a) => a.id === id);

// dois lutadores de mentira com o que os golpes e o applyHit leem; f olha para +Z, o alvo está `dist` m à frente
function luta(def, dist, { stand = false } = {}) {
  const world = {
    scene: new THREE.Scene(), npcs: [], tickers: [], timers: [], zones: [], time: 0, inputTime: 0,
    arena: { colliders: [], boxes: [], radius: 40, bounds: { radius: 40 } },
    audio: { play: noop }, cameraRig: { shake: noop }, hitstop: noop,
    fx: new Proxy({}, { get: (_, k) => (k === 'wounds' ? null : () => ({ stop: noop })) }),
    projectiles: { list: [], clearLine: () => true },
    addTicker(t) { this.tickers.push(t); }, after(t, fn) { this.timers.push({ t, fn }); },
    opponentOf: (x) => (x === f ? o : f),
  };
  const gente = (d, z) => {
    const antena = new THREE.Group();
    antena.add(new THREE.Group());
    const g = {
      def: d, world, pos: new THREE.Vector3(0, 0, z), vel: new THREE.Vector3(), yaw: z > 0 ? Math.PI : 0, radius: 0.45, onGround: true, visible: true, state: 'idle', stateTime: 0,
      health: 1500, maxHealth: 1500, energy: 100, dodges: 0, buffs: [], cooldowns: {}, combo: {}, levou: [], sangra: 0, puxado: null, avisos: [], clipes: [],
      rig: { props: { antenna: antena }, sockets: { handL: new THREE.Group(), handR: antena } },
      anim: { play: (n) => { assert.ok(CLIPS[n], `clipe ${n}`); g.clipes.push(n); } },
      chestPos: (v = new THREE.Vector3()) => v.copy(g.pos).setY(g.pos.y + 1.2),
      isInvulnerable: () => !!g.esquiva, isGuarding: () => !!g.guarda, damageMultiplier: () => 1, buffMultiplierActive: () => false,
      takeDamage(n) { g.levou.push(n); g.health -= n; return n; }, react: noop, onBlockedHit: noop,
      notify: (s) => g.avisos.push(s), findBuff: (t) => g.buffs.find((b) => b.type === t), addBuff: (b) => g.buffs.push(b),
      stun: (t) => { g.preso = t; }, pullTo: (p) => { g.puxado = p.clone(); g.pos.copy(p); }, applyBleed: () => { g.sangra++; },
    };
    return g;
  };
  const f = gente(def, 0), o = gente({ id: 'boneco', element: 'medo' }, dist);
  f.opponent = o;
  o.opponent = f;
  if (stand) o.standIn = {};
  const passa = (s, seq) => {
    for (let t = 0; t < s; t += DT) {
      world.time += DT;
      if (seq && !seq.fim && seq.update(DT)) seq.fim = true;
      for (const p of [f, o]) if (!p.onGround) { p.vel.y -= 32 * DT; p.pos.y += p.vel.y * DT; if (p.pos.y <= 0) { p.pos.y = 0; p.onGround = true; } }
      for (const x of world.timers.splice(0)) if ((x.t -= DT) <= 0) x.fn(); else world.timers.push(x);
      world.tickers = world.tickers.filter((x) => { if (!x.update(DT)) return true; if (x.dispose) x.dispose(); return false; });
    }
    return seq;
  };
  const usa = (id) => ABILITY_TYPES[golpe(def, id).type].start(f, golpe(def, id), world);
  return { world, f, o, passa, usa };
}

test('kit: comandos sem repetir, tipos e clipes que existem, e o elmo não perde nenhuma das quatro', () => {
  for (const def of [base, elmo]) {
    const cmd = def.abilities.map((a) => a.input);
    assert.equal(new Set(cmd).size, cmd.length, `${def.id}: comando repetido`);
    for (const a of def.abilities) {
      assert.ok(ABILITY_TYPES[a.type], a.type);
      assert.ok(a.description && a.cooldown > 0, a.id);
      if (a.contra) assert.ok(ABILITY_TYPES[a.contra], a.contra);
      if (a.stanceAnim) assert.ok(CLIPS[a.stanceAnim], a.stanceAnim);
    }
    // sequência + direções + □ + habilidades + especial: perto dos kits cheios (Joui 20)
    const m = def.melee, total = m.strikes.length + ['up', 'down', 'forward', 'back', 'side', 'air'].filter((k) => m[k]).length + 1 + (def.ranged.hold ? 1 : 0) + def.abilities.length + 1;
    assert.ok(total >= 19, `${def.id}: ${total} golpes`);
  }
  assert.deepEqual(elmo.abilities.slice(0, 4).map((a) => a.id), ['labirintoAbissal', 'consumirMomento', 'tempestadeCaotica', 'revelacaoSanguinea']);
  assert.ok(!elmo.ranged.hold, 'a Tempestade é raio contínuo, não carrega');
  for (const id of ['apararParabolica', 'fincadaCabo']) assert.ok(JSON.stringify(golpe(elmo, id)) !== JSON.stringify(golpe(base, id)), `${id} do elmo é mais forte`);
});

test('Ritual Guardado: o toque é a Rajada de sempre; segurado vai até 100, com o raio próprio e o coice', () => {
  const H = base.ranged.hold;
  assert.equal(base.ranged.name, 'Rajada Caótica');
  assert.equal(base.ranged.damage, 56);
  assert.equal(Math.round(base.ranged.damage * H.damage), 100);
  assert.ok(CLIPS[H.anim] && CLIPS[H.release]);
  assert.equal(antenaSolta(0.1), null, 'toque rápido não muda nada');
  const r = antenaSolta(1);
  assert.ok(r.motion[0].back > 0 && r.speed > base.ranged.speed && r.afterFire);
  // o zigue-zague acompanha o tiro e some da cena quando ele acaba
  const { world, f } = luta(base, 8);
  const tiro = { owner: f, pos: new THREE.Vector3(0, 1.2, 1), dir: new THREE.Vector3(0, 0, 1) };
  world.projectiles.list.push(tiro);
  r.afterFire(f, base.ranged, new THREE.Vector3(0, 1.2, 0.6));
  assert.equal(world.scene.children.length, 1);
  const raio = world.tickers[0];
  for (let i = 0; i < 6; i++) { tiro.pos.z += 1; assert.ok(!raio.update(DT)); }
  world.projectiles.list.length = 0;
  let t = 0;
  while (!raio.update(DT)) assert.ok((t += DT) < 0.5, 'o raio não acaba');
  raio.dispose();
  assert.equal(world.scene.children.length, 0);
});

test('Mapa Sanguíneo: laça, arrasta, sangra e só então marca; longe, na defesa ou esquivando não marca', () => {
  for (const [def, id, dano, alcance] of [[base, 'mapaSanguineo', 40, 6], [elmo, 'revelacaoSanguinea', 55, 8]]) {
    const L = luta(def, alcance - 0.5);
    const s = L.usa(id);
    L.passa(0.3, s);
    assert.equal(L.o.levou.length, 0, 'ainda esticando o arame');
    assert.ok(!L.f.findBuff('scent'));
    L.passa(1.2, s);
    assert.ok(s.fim);
    assert.equal(L.o.levou.length, 1);
    assert.ok(Math.abs(L.o.levou[0] / dano - 1.12) < 0.03, `${id}: ${L.o.levou[0]}`); // 1,12 é o ajuste geral dele (config/balance.js)
    assert.ok(L.o.puxado && L.o.pos.z < 1.7, 'arrasta até ele');
    assert.equal(L.o.sangra, 1);
    assert.equal(L.f.findBuff('scent').mult, golpe(def, id).damageMult);
    assert.equal(L.world.scene.children.length, 0, 'sobrou arame na cena');
    for (const erra of [{ z: alcance + 1.5 }, { esquiva: true }, { guarda: true }]) {
      const M = luta(def, erra.z ?? 4);
      Object.assign(M.o, { esquiva: erra.esquiva, guarda: erra.guarda, guard: 100 });
      M.passa(1.5, M.usa(id));
      assert.ok(!M.f.findBuff('scent') && !M.o.puxado, JSON.stringify(erra));
    }
  }
});

test('Capturar Momento: dá as 2 esquivas, o olho abre em quem pisa e estoura uma vez; uma espiral por vez', () => {
  const a = golpe(base, 'capturarMomento');
  const L = luta(base, 6);
  const s = L.usa('capturarMomento');
  L.passa(a.momento.time + 0.1, s);
  assert.ok(s.fim);
  assert.equal(L.f.dodges, 2);
  assert.ok(L.f.findBuff('blessing'));
  L.passa(1);
  assert.equal(L.o.levou.length, 0, 'longe da espiral');
  assert.ok(L.f.momento);
  L.passa(0.4, L.usa('capturarMomento'));
  assert.equal(L.world.tickers.length, 1, 'só uma no chão');
  L.passa(1);
  L.o.pos.z = 1.9;
  L.passa(a.momento.open - 0.08);
  assert.equal(L.o.levou.length, 0, 'o olho ainda está abrindo');
  L.passa(0.3);
  assert.equal(L.o.levou.length, 1);
  assert.ok(Math.abs(L.o.levou[0] / 55 - 1.12) < 0.03, String(L.o.levou[0]));
  assert.ok(!L.f.momento);
  assert.equal(L.world.scene.children.length, 0);
  // saiu de cima enquanto o olho abria
  const M = luta(base, 6);
  M.passa(1.4, M.usa('capturarMomento'));
  M.o.pos.z = 1.9;
  M.passa(0.1);
  M.o.pos.z = 6;
  M.passa(1);
  assert.equal(M.o.levou.length, 0);
});

test('Aparar com a Parabólica: só na janela, e a haste devolve em quem bateu', () => {
  for (const [def, dano] of [[base, 50], [elmo, 68]]) {
    const a = golpe(def, 'apararParabolica');
    const L = luta(def, 1.6);
    const s = L.usa('apararParabolica');
    const h = L.f.rig.props.antenna.children[0];
    L.passa(0.03, s);
    assert.ok(!L.f.counterStance.active);
    L.passa(0.3, s);
    assert.ok(L.f.counterStance.active);
    assert.ok(Math.abs(h.rotation.z) > 3, 'o prato gira');
    s.cancel();
    assert.equal(h.children.length + Math.abs(h.rotation.z), 0, 'o prato voltou');
    const r = ABILITY_TYPES[a.contra].start(L.f, a, L.world, L.o);
    L.passa(a.devolve.hit - 0.05, r);
    assert.equal(L.o.levou.length, 0);
    L.passa(0.6, r);
    assert.ok(r.fim);
    assert.ok(Math.abs(L.o.levou[0] / dano - 1.12) < 0.03, String(L.o.levou[0]));
  }
});

test('Fincada do Cabo: salta, crava, e o labirinto alcança quem está no chão uma vez; quem pula escapa', () => {
  for (const [def, dano, R] of [[base, 65, 2.5], [elmo, 82, 3.2]]) {
    const L = luta(def, 2.2);
    const s = L.usa('fincadaCabo');
    L.passa(0.2, s);
    assert.ok(L.f.pos.y > 0.4, 'saltou');
    assert.equal(L.o.levou.length, 0);
    L.passa(1.6, s);
    assert.ok(s.fim && L.f.onGround);
    assert.equal(L.o.levou.length, 1, 'uma vez só');
    assert.ok(Math.abs(L.o.levou[0] / dano - 1.12) < 0.03, String(L.o.levou[0]));
    assert.equal(L.world.scene.children.length, 0);
    const longe = luta(def, 0);
    longe.o.pos.set(R + 1.6, 0, 0);
    longe.f.yaw = Math.PI;
    longe.f.opponent = longe.o;
    longe.o.visible = false; // sem alvo para seguir: crava onde está
    const sl = longe.usa('fincadaCabo');
    longe.o.visible = true;
    longe.o.pos.z = 40;
    longe.passa(1.6, sl);
    assert.equal(longe.o.levou.length, 0);
    const pulou = luta(def, 2.2);
    pulou.o.pos.y = 1.4;
    pulou.passa(1.6, pulou.usa('fincadaCabo'));
    assert.equal(pulou.o.levou.length, 0, 'no ar escapa');
  }
});

test('Fincada: trás + □ de longe e no chão continua sendo a Rajada', () => {
  const chama = (dist, onGround) => {
    let saiu = null;
    const me = {
      def: base, onGround, aimYaw: null, pos: new THREE.Vector3(), opponent: { pos: new THREE.Vector3(0, 0, dist) }, cooldowns: { ranged: 0 }, cooldownMax: {}, input: { moveY: 0 },
      meleeLocked: () => false, getRangedAbility: () => base.ranged, dirIntent: () => ({ kind: 'back' }), spendEnergy: () => true, notify: noop,
      useAbility: (a) => { saiu = a.id; }, startHoldThrow: () => { saiu = 'rajada'; },
    };
    Fighter.prototype.tryRanged.call(me);
    return saiu;
  };
  assert.equal(chama(9, true), 'rajada');
  assert.equal(chama(3, true), 'fincadaCabo');
  assert.equal(chama(9, false), 'fincadaCabo');
});

test('inimigos comuns: a área pega todos, e o dublê não conta duas vezes', () => {
  const bicho = (x, z) => ({ alive: true, owner: null, pos: new THREE.Vector3(x, 0, z), radius: 0.4, levou: 0, hitBy(_, n) { this.levou += n; } });
  const L = luta(base, 30);
  L.o.lurking = true;
  L.world.npcs.push(bicho(1, 0.5), bicho(-1.2, 1), bicho(8, 0));
  L.passa(1.6, L.usa('fincadaCabo'));
  assert.deepEqual(L.world.npcs.map((n) => n.levou), [65, 65, 0]);
  const D = luta(base, 1, { stand: true });
  D.world.npcs.push(bicho(0, 1));
  D.passa(1.6, D.usa('fincadaCabo'));
  assert.equal(D.o.levou.length, 1);
  assert.equal(D.world.npcs[0].levou, 0, 'quem reparte é o dublê (pve/duble.js)');
});

test('coop e chão claro: o desenho usa localRandom, a espera usa world.after e nada aqui é aditivo', () => {
  const src = readFileSync(new URL('../src/combat/labirintoAbilities.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  assert.ok(!/Math\.random|setTimeout|Promise|await|AdditiveBlending/.test(src));
});

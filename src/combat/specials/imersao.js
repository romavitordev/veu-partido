import * as THREE from 'three';
import { yawTo } from '../../core/util.js';
import { buildLapide, asMemory } from '../../fx/lapide.js';
import { buildLupi } from '../../models/lupi.js';
import { twoShot, faceClose, impactClose, pullBack } from '../../camera/shots.js';
import { cena, zone, allyIn, jointPos } from './cenaPropria.js';

// MIA — RITUAL DE IMERSÃO (dono, 2026-12-13: "o especial dela precisa ser melhorado"). Cânone: o ritual mostra a memória
// guardada por uma Marca de lápide do Perímetro. A cena é PROPOSTA: a Marca sobe do chão atrás do adversário e ele fica
// PRESO na memória, onde as Mias de antes (e o Lupi) repetem o que já fizeram; a de agora entra por último e termina.
// sp.blade (O Outro Final): as lembranças cortam com o Interventus.
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function echo(c, a, r, prop) {
  const props = ['crowbar', 'pistol', 'shadowSword'];
  const e = allyIn(c, c.f.def.model, { a, r });
  for (const p of props) if (e.rig.props[p]) e.rig.showProp(p, p === prop);
  const mem = asMemory(e.root, c.color);
  // a lembrança se desfaz quando já fez a parte dela (e sai da frente da câmera)
  const upd = e.update;
  let going = 0;
  e.fade = () => { going = going || 1e-3; };
  e.update = (dt) => {
    upd(dt);
    if (going) { going += dt; mem.set(Math.max(0, 1 - going / 0.3)); e.root.visible = going < 0.3; }
  };
  e.stop = () => { e.root.removeFromParent(); mem.dispose(); };
  c.world.fx.ring(e.root.position.clone().setY(0.06), { color: c.color, radius: 1, life: 0.45 });
  return e;
}

// o Lupi da lembrança salta de `a` e morde
function lupiLeap(c, a) {
  const lupi = buildLupi();
  const mem = asMemory(lupi.root, c.color, 0.75);
  const y = yawTo(c.opp.pos, c.f.pos) + a;
  const from = V(c.opp.pos.x + Math.sin(y) * 3.4, c.opp.pos.y, c.opp.pos.z + Math.cos(y) * 3.4);
  const to = V(c.opp.pos.x + Math.sin(y) * 0.75, c.opp.pos.y, c.opp.pos.z + Math.cos(y) * 0.75);
  lupi.root.position.copy(from);
  lupi.root.rotation.y = yawTo(from, c.opp.pos);
  c.world.scene.add(lupi.root);
  let t = 0;
  return c.keep({
    update(dt) {
      t += dt;
      const k = Math.min(1, t / 0.4);
      lupi.root.position.lerpVectors(from, to, k);
      lupi.root.position.y = c.opp.pos.y + Math.sin(k * Math.PI) * 0.55 + (k >= 1 ? 0 : 0.05);
      lupi.update(dt, { gait: k < 1 ? 1 : 0, crouch: 0, open: 1 });
    },
    stop() { lupi.root.removeFromParent(); lupi.dispose && lupi.dispose(); mem.dispose(); },
  });
}

const weapon = (c) => (c.sp.blade ? 'shadowSword' : 'crowbar');
const swing = (c) => (c.sp.blade ? { sound: 'bladeHit', fx: { kind: 'slash' } } : { sound: 'metalPunch', fx: { kind: 'smash' } });

export const imersao = cena({
  range: 10,
  shares: [0.12, 0.12, 0.08, 0.08, 0.14, 0.46],
  length: 4.0,
  miss: 'A MEMÓRIA SE FECHOU',
  before: ({ f }) => { if (f.rig.props.lanternHand) f.rig.showProp('lanternHand', true); },
  open: zone({
    time: 0.95, radius: 2.3, anim: 'concentrate',
    mark(c, at) {
      // a Marca de lápide sobe do lado de lá do alvo, virada para a Mia
      const back = yawTo(c.f.pos, at);
      const L = buildLapide(c.color);
      L.root.position.set(at.x + Math.sin(back) * 1.7, 0, at.z + Math.cos(back) * 1.7);
      L.root.rotation.y = back + Math.PI;
      c.world.scene.add(L.root);
      c.stoneAt = L.root.position.clone();
      let k = 0;
      c.lapide = c.keep({
        update(dt) { k = Math.min(1, k + dt / 0.85); L.rise(1 - (1 - k) * (1 - k)); L.glow(0.35 + 0.65 * k); },
        stop() { L.dispose(); if (c.f.rig.props.lanternHand) c.f.rig.showProp('lanternHand', false); },
      });
      c.keep(c.world.fx.emitter({ rate: 26, follow: () => V(at.x + (Math.random() - 0.5) * 4, 0.1, at.z + (Math.random() - 0.5) * 4), particle: { color: c.color, speed: 0.2, up: 0.9, spread: 0.2, life: 1, size: 0.09 } }));
    },
  }),
  steps: [
    [0, (c) => {
      c.pose('stagger');
      c.call('PRESO NA MEMÓRIA');
      c.say('Essa lápide se lembra.');
      c.play('radioRewind', 0.7, 0.8);
      c.world.fx.distort(c.opp.chestPos(), { color: c.color, radius: 2.6, life: 0.5 });
      if (c.world.screenFlash) c.world.screenFlash('#bff0d2', 0.12);
      c.anim('concentrate', 2.4);
      // de perto: o preso e a Marca atrás dele (as lembranças entram sempre do lado de lá da câmera: ângulo negativo)
      c.shots(twoShot(c.opp, { pos: c.stoneAt }, { dur: 1.3, dist: 4.1, push: 0.5, height: 1.6, fov: 46 }));
    }],
    [0.5, (c) => { c.e1 = echo(c, -1.35, 1.35, weapon(c)); }],
    [0.72, (c) => { c.e1.act('slash_h', 0.34); }],
    [0.86, (c) => { c.hit(0, { ...swing(c), push: 0 }); }],
    [1.12, (c) => { c.e1.act('slash_h_back', 0.34); }],
    [1.26, (c) => { c.hit(1, { ...swing(c), push: 0, pose: 'stagger' }); }],
    [1.3, (c) => { c.e2 = echo(c, -0.75, 3.2, 'pistol'); c.e2.act('point', 0.9); c.shots(pullBack(c.f, c.opp, { dur: 1.1, from: 4.4, to: 5.4, height: 1.9, side: 1 })); }],
    ...[1.6, 1.82].map((t, i) => [t, (c) => {
      const muzzle = c.e2.rig.muzzle ? c.e2.rig.muzzle.getWorldPosition(V(0, 0, 0)) : c.e2.root.position.clone().setY(1.3);
      c.world.fx.tracer(muzzle, c.opp.chestPos(), { color: c.color, life: 0.14, width: 0.04 });
      c.play('rifleShot', 0.6, 1.3);
      c.hit(2 + i, { sound: 'impact', fx: { kind: 'punch' }, push: 0 });
    }]),
    [2.0, (c) => { c.e2.fade(); lupiLeap(c, 2.2); c.play('bark', 0.9); c.say('LUPI!'); }],
    [2.4, (c) => { c.hit(4, { sound: 'clawHit', fx: { kind: 'claw' }, pose: 'forced_kneel', push: 0 }); }],
    [2.75, (c) => { c.e1.fade(); // a de AGORA: guarda a lanterna, puxa a arma e entra na lembrança
      if (c.f.rig.props.lanternHand) c.f.rig.showProp('lanternHand', false);
      if (c.f.rig.props[weapon(c)]) c.f.rig.showProp(weapon(c), true);
      const from = c.f.chestPos();
      c.around(0, 1.45);
      c.face();
      c.world.fx.tracer(from, c.f.chestPos(), { color: c.color, life: 0.3, width: 0.14 });
      c.play('dash', 0.7);
      c.shots(faceClose(c.f, { dur: 0.5, from: 2.1, to: 1.7 }), impactClose(c.f, c.opp, { dur: 1.2, side: -4.1 }));
      c.anim('charge', 0.4);
      c.say(c.sp.blade ? 'EU AINDA LEMBRO.' : 'A GENTE NÃO DESISTE!');
    }],
    [3.2, (c) => { c.anim('slash_finisher', 0.5); }],
    [3.42, (c) => {
      c.hit(5, { sound: 'slashFinal', fx: { kind: c.sp.blade ? 'slash' : 'smash', big: true }, pose: 'launched', scale: 2.2, push: 0.5, shake: 0.65 });
      c.world.fx.burst(jointPos(c.opp, 'sp'), { count: 26, color: c.color, speed: 3.4, life: 0.6, size: 0.12 });
      c.world.fx.distort(c.opp.chestPos(), { color: c.color, radius: 2, life: 0.35 });
    }],
  ],
  after: (c) => c.debuff({ type: 'imerso', name: 'PERDIDO NA MEMÓRIA', duration: 3, speedMult: 0.85 }),
});

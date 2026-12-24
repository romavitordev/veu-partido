import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw } from '../core/util.js';
import { applyHit, npcDamage } from './damage.js';
import { inBounds } from './positioning.js';
import { kenanCharge } from '../models/kenanProps.js';

// KENAN THOMAS (v7.16.0; characters/kenan_thomas.js). Cânone (O Segredo na Floresta, ep. 15 e 16): técnico em detonação, a
// mochila de explosivos e o detonador. A mecânica e os números são PROPOSTA:
//  - CARGA: ele planta até 3; NÃO estoura sozinha (é o que separa ele das granadas da Erin e da mina do Chico);
//  - DETONADOR: estoura todas em cascata, da mais perto para a mais longe; o mesmo alvo sente menos cada carga seguinte;
//  - RECUO MINADO: pula para trás e deixa uma carga de pavio curto onde estava;
//  - CABEÇA FRIA: a próxima detonação sai maior e mais forte.
const FIRE = 0xff8a30;
const FALLOFF = [1, 0.65, 0.45];
const foeOf = (world, f) => (world.opponentOf ? world.opponentOf(f) : f.opponent);
export const chargesOf = (world, f) => (world.kenanCharges || []).filter((c) => c.owner === f && !c.dead && !c.fuse);

const label = (world, f) => {
  const n = chargesOf(world, f).length;
  const text = n ? `DETONAR (${n})` : null;
  for (const a of f.def.abilities || []) if (a.type === 'demoDetonate' && (f.abilityLabel || {})[a.id] !== text) f.abilityLabel = { ...(f.abilityLabel || {}), [a.id]: text };
};

function blast(world, C, a, { mult = 1, last = true, grow = 0 } = {}) {
  if (C.dead) return false;
  C.dead = true;
  let hit = false;
  const f = C.owner;
  const R = a.radius + grow;
  const c = C.mesh.position.clone().setY(C.mesh.position.y + 0.35);
  world.fx.play('FX_EXPLOSION', c, { color: FIRE, scale: R });
  world.fx.burst(c, { count: 22, color: 0x4a423a, speed: 7, up: 4, life: 0.8, size: 0.13, gravity: 13 });
  world.audio.play('explosion', { volume: 0.95, pitch: 0.94 + 0.06 * C.n });
  world.cameraRig.shake(0.3, 0.22);
  const foe = foeOf(world, f);
  if (foe && foe.state !== 'ko' && !foe.isInvulnerable() && distXZ(foe.pos, c) <= R + foe.radius && Math.abs(foe.pos.y - C.mesh.position.y) < 2.4) {
    hit = true;
    applyHit(world, f, foe, {
      damage: Math.round(a.damage * mult), kind: 'ability', knockback: a.knockback ?? 3, hitstun: a.hitstun ?? 0.5, launch: last && !!a.launch, lowLaunch: last && !!a.launch, fire: true, guardCrush: a.guardCrush,
      dir: new THREE.Vector3(foe.pos.x - c.x, 0, foe.pos.z - c.z).normalize(), color: FIRE, sound: 'heavyPunch', scale: 1.4,
    });
  }
  for (const n of world.npcs || []) if (n.alive && n.owner !== f && n.hitTest(c, R)) n.hitBy(f, npcDamage(f, a.damage, 'ability', a.id), { kind: 'ability', fire: true });
  return hit;
}

// uma carga no mundo: cai em arco (`flight` s) de `from` até `to`; com `fuse`, estoura sozinha
function placeCharge(world, f, a, from, to, { flight = 0, fuse = 0 } = {}) {
  if (!world.kenanCharges) world.kenanCharges = [];
  const mine = chargesOf(world, f);
  if (!fuse && mine.length >= (a.max ?? 3)) mine[0].dead = true; // a mais velha desarma
  const mesh = kenanCharge();
  mesh.scale.setScalar(1.35);
  mesh.position.copy(from);
  world.scene.add(mesh);
  const C = { owner: f, mesh, t: 0, dead: false, fuse, n: mine.length };
  world.kenanCharges.push(C);
  const y1 = to.y + 0.1;
  world.addTicker({
    update(dt) {
      if (C.dead) return true;
      C.t += dt;
      const u = flight ? Math.min(1, C.t / flight) : 1;
      mesh.position.set(from.x + (to.x - from.x) * u, from.y + (y1 - from.y) * u + Math.sin(u * Math.PI) * (flight ? 1.3 : 0), from.z + (to.z - from.z) * u);
      mesh.rotation.set(u < 1 ? C.t * 11 : -Math.PI / 2, 0, 0); // deitada no chão, com a luz para cima
      if (u >= 1 && !C.down) { C.down = true; world.audio.play('grenadePin', { volume: 0.5, pitch: 0.8 }); }
      const left = fuse ? fuse - C.t : 9;
      mesh.userData.led.visible = Math.sin(C.t * (left < 0.6 ? 40 : 7)) > -0.2;
      // o anel no chão mostra aos dois onde ela está (as cenas escuras escondem a banana de dinamite)
      if (u >= 1 && C.t >= (C.beep ?? 0)) { C.beep = C.t + (fuse ? 0.16 : 1.1); world.fx.ring(new THREE.Vector3(to.x, y1, to.z), { color: 0xff4a2a, radius: fuse ? a.radius : 0.7, life: fuse ? 0.15 : 0.6, inner: 0.85 }); }
      if (fuse && C.t >= fuse) { blast(world, C, a); return true; }
      if (C.t > (a.life ?? 25)) { C.dead = true; return true; }
      return false;
    },
    dispose() {
      C.dead = true;
      world.scene.remove(mesh);
      const i = world.kenanCharges.indexOf(C);
      if (i >= 0) world.kenanCharges.splice(i, 1);
      label(world, f);
    },
  });
  label(world, f);
  return C;
}

const floorY = (world, f, x, z) => (world.arena && world.arena.terrain ? world.arena.terrain.groundAt(x, z, f.pos.y + 0.6) : f.groundY || 0);
// o ponto pedido, encurtado até caber no cenário
function spot(world, f, dist) {
  const F = forwardFromYaw(f.yaw);
  for (let d = dist; d > 0.2; d -= 0.6) {
    const x = f.pos.x + F.x * d, z = f.pos.z + F.z * d;
    if (!inBounds(world.arena, x, z, 0.3) || (world.arena.blocksPoint && world.arena.blocksPoint(new THREE.Vector3(x, f.pos.y + 0.5, z), 0.3))) continue;
    return new THREE.Vector3(x, floorY(world, f, x, z), z);
  }
  return new THREE.Vector3(f.pos.x, f.groundY || 0, f.pos.z);
}

export const KENAN_TYPES = {
  // △ + □ — parado: planta na frente dele; com o analógico PARA FRENTE: arremessa aos pés do adversário
  demoCharge: {
    start(f, a, world) {
      const opp = f.opponent;
      const d = opp ? distXZ(f.pos, opp.pos) : 0;
      const cpu = f.input ? !!f.input.cpu : f.cpuEdge !== undefined;
      const toss = cpu ? d > 3 : !!f.input && f.input.moveY > 0.5;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp && opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
      const time = toss ? 0.5 : 0.42;
      f.anim.play(toss ? 'throw_r' : 'sniper_kneel', { restart: true, duration: time });
      f.rig.showProp('charge', true);
      const hide = () => f.rig.showProp('charge', false);
      tl.add(toss ? 0.26 : 0.24, () => {
        hide();
        const hand = f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
        const to = spot(world, f, toss ? Math.min(a.range, opp && opp.state !== 'ko' ? d : a.range * 0.6) : 1.2);
        placeCharge(world, f, a, hand, to, { flight: toss ? 0.42 : 0.1 });
        f.notify(`CARGA ${chargesOf(world, f).length}/${a.max ?? 3}`);
      });
      tl.end(time);
      return { update: (dt) => tl.update(dt), cancel: hide };
    },
  },

  // R2 + × — o botão: todas as cargas dele em cascata
  demoDetonate: {
    start(f, a, world) {
      const list = chargesOf(world, f).sort((p, q) => distXZ(f.pos, p.mesh.position) - distXZ(f.pos, q.mesh.position));
      if (!list.length) {
        f.notify('NENHUMA CARGA ARMADA');
        f.energy = Math.min(f.maxEnergy, f.energy + (a.energyCost || 0));
        f.cooldowns[a.id] = 0.3;
        return null;
      }
      const src = f.def.abilities.find((x) => x.type === 'demoCharge');
      const buff = f.findBuff('cabecaFria');
      const cold = buff ? a.cold : { mult: 1, grow: 0 };
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('cast_up', { restart: true, duration: 0.45 });
      f.rig.showProp('detonator', true);
      const hide = () => f.rig.showProp('detonator', false);
      world.audio.play('grenadePin', { volume: 0.8, pitch: 1.5 });
      tl.add(a.windup, () => {
        f.notify(a.shout, true);
        if (buff) buff.time = Math.min(buff.time, 0.01); // a conta serviu para esta
        let t = 0;
        let i = 0;
        let hits = 0; // só a carga que pega o alvo gasta a escada do dano
        // depois do clique, a cascata é das cargas: ela não para se o Kenan for atingido
        world.addTicker({
          update(dt) {
            t += dt;
            while (i < list.length && t >= i * a.gap) {
              if (blast(world, list[i], src, { mult: (FALLOFF[hits] ?? 0.45) * cold.mult, last: i === list.length - 1, grow: cold.grow })) hits++;
              i++;
            }
            return i >= list.length;
          },
        });
      });
      tl.add(0.44, hide);
      tl.end(0.45);
      return { update: (dt) => tl.update(dt), cancel: hide };
    },
  },

  // △ + L2 — pula para trás (a esquiva protege o começo) e a carga de pavio curto fica no lugar dele
  demoRetreat: {
    start(f, a, world) {
      const opp = f.opponent;
      if (opp && opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
      const F = forwardFromYaw(f.yaw);
      const src = f.def.abilities.find((x) => x.type === 'demoCharge');
      const at = new THREE.Vector3(f.pos.x, f.groundY || 0, f.pos.z);
      placeCharge(world, f, { ...src, damage: a.damage, radius: a.radius }, at.clone().setY(at.y + 0.5), at, { flight: 0.12, fuse: a.fuse });
      f.invuln = Math.max(f.invuln, a.iframes);
      f.anim.play('dodge', { restart: true, duration: a.time });
      world.audio.play('dash', { volume: 0.7 });
      f.notify(a.shout);
      let t = 0;
      return {
        update(dt) {
          t += dt;
          const v = t < a.time * 0.7 ? a.distance / (a.time * 0.7) : 0;
          f.vel.x = -F.x * v;
          f.vel.z = -F.z * v;
          return t >= a.time;
        },
        cancel() { f.vel.x = 0; f.vel.z = 0; },
      };
    },
  },
};

// CpuController: planta até ter duas, aperta quando o adversário está em cima, recua quando apertam ele
export function kenanCpuPrior(a, f, { distance, threat }) {
  const list = chargesOf(f.world, f);
  if (a.type === 'demoRetreat') return threat || distance < 1.8 ? 1.5 : 0;
  if (a.type === 'demoCharge') return list.length >= (a.max ?? 3) ? 0 : distance < 10 ? 1.1 - list.length * 0.3 : 0.2;
  const src = f.def.abilities.find((x) => x.type === 'demoCharge');
  const near = list.filter((c) => c.down && distXZ(c.mesh.position, f.opponent.pos) < src.radius + 0.2).length;
  return near ? 1.2 + near : 0;
}

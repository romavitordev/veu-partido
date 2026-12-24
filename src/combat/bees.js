// O ENXAME (Eileen, a apicultora de Treb Ciach; cânone: "Arremessar Abelhas"): o pote de abelhas estoura e o enxame
// fica em volta da cabeça de quem levou — ferroadas de pouco em pouco, mais LENTO enquanto dura e TONTO no começo
// (dono, 2026-11-28: "deixa o inimigo lento e tonto por um tempo além do dano das picadas e queimadura").
// EM ÁREA (dono, 2026-12-24: "permanece no ar mesmo após acabar e só pega em um mob"): o bando é um ticker do mundo, não
// um efeito preso ao lutador — some quando o tempo acaba OU quando quem ele persegue cai, morre ou sai da sala. E o pote
// deixa uma nuvem onde estourou (beeCloud): cada monstro que estiver nela, ou passar por ela, ganha o seu enxame.
import * as THREE from 'three';
import { localRandom } from '../core/localRandom.js';

const BEE = 0xf2c230;
const DARK = 0x1a140a;
export const CLOUD = { radius: 3.4, tick: 0.5, max: 8 }; // raio da nuvem (m), intervalo das picadas nos monstros (s), bandos ao mesmo tempo

// o bando de abelhas de verdade: segue `at()` com um atraso, roda e mergulha uma de cada vez. `on()` falso = vai embora
function swarmFx(world, at, on, n = 14) {
  const swarm = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.035, 6, 4);
  const mats = [BEE, DARK].map((color) => new THREE.MeshBasicMaterial({ color, transparent: true }));
  const bees = Array.from({ length: n }, () => {
    const m = new THREE.Group();
    const body = new THREE.Mesh(geo, mats[0]);
    body.scale.set(1, 0.8, 1.5);
    const stripe = new THREE.Mesh(geo, mats[1]);
    stripe.scale.set(1.05, 0.85, 0.5);
    m.add(body, stripe);
    swarm.add(m);
    return { m, a: localRandom() * Math.PI * 2, r: 0.35 + localRandom() * 0.35, h: localRandom() * 0.8 - 0.2, sp: 5 + localRandom() * 4, dive: 0 };
  });
  world.scene.add(swarm);
  swarm.position.copy(at());
  let t = 0;
  let out = 0; // indo embora: o bando sobe, se abre e apaga
  return world.addTicker({
    update(dt) {
      t += dt;
      if (out || !on()) {
        out += dt;
        swarm.position.y += dt * 2.2;
        for (const m of mats) m.opacity = Math.max(0, 1 - out / 0.5);
      } else swarm.position.lerp(at(), Math.min(1, dt * 6));
      for (const b of bees) {
        b.a += b.sp * dt;
        if (b.dive <= 0 && localRandom() < dt * 0.6) b.dive = 0.35;
        const r = (b.dive > 0 ? b.r * (0.25 + Math.abs(b.dive - 0.175) * 4) : b.r) * (1 + out * 2);
        if (b.dive > 0) b.dive -= dt;
        b.m.position.set(Math.cos(b.a) * r, b.h + Math.sin(t * 7 + b.a) * 0.08, Math.sin(b.a) * r);
        b.m.rotation.y = -b.a;
      }
      return out >= 0.5;
    },
    dispose() { world.scene.remove(swarm); geo.dispose(); mats.forEach((m) => m.dispose()); },
  });
}

export function stingSwarm(world, owner, foe, { dps = 8, duration = 3, slow = 0.8, dizzy = 0 } = {}) {
  if (!foe || foe.state === 'ko') return;
  // TONTO: cambaleia um instante, sem defesa, com as abelhas no rosto
  if (dizzy > 0) {
    foe.stun(dizzy, 'stagger');
    foe.notify('TONTO!', true);
    const h = foe.chestPos().add({ x: 0, y: 0.75, z: 0 });
    world.fx.ring(h, { color: BEE, radius: 0.45, life: Math.min(1, dizzy), opacity: 0.8 });
  }
  let b = foe.findBuff('bees');
  if (!b) {
    let acc = 0;
    b = {
      type: 'bees', name: 'PICADAS', // (dono, 2026-11-28: o debuff das abelhas perseguindo aparece como "picadas")
      time: duration, duration, speedMult: slow,
      onTick(dt) {
        if (foe.state === 'ko' || !this.dps) return;
        acc += this.dps * dt;
        if (acc < 1) return;
        const n = Math.floor(acc);
        acc -= n;
        foe.takeDamage(n);
        foe.flash = 0;
        world.onHit && world.onHit(owner, foe, n, { kind: 'bees' });
      },
    };
    foe.addBuff(b);
    foe.notify('PICADAS!', true);
    // `buffs.includes`: o efeito acabou, o round recomeçou ou o lutador foi trocado
    swarmFx(world, () => { const p = foe.chestPos(); p.y += 0.3; return p; }, () => foe.state !== 'ko' && b.time > 0 && foe.buffs.includes(b) && !!foe.rig?.root?.parent);
  }
  b.time = Math.max(b.time || 0, duration);
  b.duration = Math.max(b.duration || 0, duration);
  b.dps = Math.max(b.dps || 0, dps);
}

const fightable = (n, owner) => n.alive && n.owner !== owner && n.pos && !['die', 'leave'].includes(n.state);

// a NUVEM do pote: `duration` s no lugar do estouro; cada monstro que ela pega sai picado, com o próprio bando atrás dele.
// `scale(dano)` = as melhorias do Outro Lado (npcDamage). O adversário da luta só é pego pelo estouro (stingSwarm)
export function beeCloud(world, owner, pos, { dps = 8, duration = 3 } = {}, scale = (n) => n) {
  const stung = new Map(); // monstro → segundos de picada que faltam
  const c = pos.clone().setY(0);
  let t = 0;
  let acc = 0;
  swarmFx(world, () => new THREE.Vector3(c.x, 1.1, c.z), () => t < duration, 10);
  world.fx.ring(c.clone().setY(0.06), { color: BEE, radius: CLOUD.radius, life: 0.7, opacity: 0.6 });
  return world.addTicker({
    update(dt) {
      t += dt;
      acc += dt;
      const tick = acc >= CLOUD.tick;
      if (tick) acc -= CLOUD.tick;
      if (t < duration) {
        for (const n of world.npcs) {
          if (stung.has(n) || !fightable(n, owner) || Math.hypot(n.pos.x - c.x, n.pos.z - c.z) > CLOUD.radius + (n.radius || 0.45)) continue;
          stung.set(n, duration);
          if (stung.size <= CLOUD.max) swarmFx(world, () => new THREE.Vector3(n.pos.x, n.pos.y + (n.height || 1.7) * 0.8, n.pos.z), () => stung.get(n) > 0 && fightable(n, owner), 8);
        }
        if (localRandom() < dt * 30) {
          const a = localRandom() * Math.PI * 2;
          const r = Math.sqrt(localRandom()) * CLOUD.radius;
          world.fx.burst(new THREE.Vector3(c.x + Math.cos(a) * r, 0.5 + localRandom() * 1.4, c.z + Math.sin(a) * r), { count: 1, color: localRandom() < 0.7 ? BEE : DARK, speed: 1.6, up: 0.3, life: 0.35, size: 0.07 });
        }
      }
      let left = 0;
      for (const [n, s] of stung) {
        if (s <= 0) continue;
        stung.set(n, s - dt);
        if (!fightable(n, owner)) { stung.set(n, 0); continue; }
        left++;
        n.beesT = Math.max(n.beesT || 0, 0.2); // a Assombração anda pela metade enquanto isto dura (assombracao.js)
        if (tick) n.hitBy(owner, scale(dps * CLOUD.tick), { kind: 'ability', status: true });
      }
      return t >= duration && !left;
    },
    dispose() { for (const n of stung.keys()) stung.set(n, 0); },
  });
}

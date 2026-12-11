import * as THREE from 'three';
import { woodBarrel } from '../models/weapons.js';

// OBJETOS DO MAPA PARA ARREMESSAR (Santo Berço — Campo; pedido do dono, 2026-12-11: "quando se aproximar do adversário
// ou usar um objeto do mapa pra arremessar a mira fixa no adversário"). Barris, caixotes e pedras soltos pelo campo:
//  - PEGAR: DEFESA + ○ (o mesmo comando do agarrão) perto de um objeto, com o adversário fora do alcance do agarrão;
//  - CARREGAR: o objeto vai acima da cabeça, anda mais devagar e a MIRA TRAVA no adversário (camera/fieldCam.js);
//  - ARREMESSAR: ○ ou □ — sai em arco até o adversário (o sistema de projéteis, como o barril do Bran);
//  - apanhou, caiu ou foi agarrado carregando: o objeto cai e quebra;
//  - cada objeto volta ao lugar `respawn` s depois.
// Determinístico (online em lockstep): nada de sorteio; a ordem é a da lista.
export const THROWABLE = {
  pickRange: 1.7, // m do centro do objeto até o lutador
  carrySpeed: 0.78, // anda mais devagar carregando
  respawn: 10, // s até o objeto voltar ao lugar
  carryHeight: 2.35, // m acima dos pés
};

// os tipos: o modelo e o arremesso (campos do projétil: ver combat/projectiles.js)
const WOOD = new THREE.MeshStandardMaterial({ color: 0x8a6038, roughness: 0.9 });
const WOOD_DARK = new THREE.MeshStandardMaterial({ color: 0x5a3c22, roughness: 0.9 });
const STONE = new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.95, flatShading: true });
WOOD.userData.sharedMap = true;
WOOD_DARK.userData.sharedMap = true;
STONE.userData.sharedMap = true;

function crate() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.72), WOOD);
  g.add(body);
  // as ripas e o X das faces
  for (const s of [-1, 1]) {
    for (const ax of ['x', 'z']) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(ax === 'x' ? 0.05 : 0.76, 0.66, ax === 'x' ? 0.76 : 0.05), WOOD_DARK);
      slat.position[ax] = s * 0.36;
      g.add(slat);
    }
  }
  for (const ry of [0, Math.PI / 2]) {
    const x = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.04), WOOD_DARK);
    x.rotation.set(0, ry, Math.atan2(0.62, 0.72));
    x.position.set(ry ? 0.37 : 0, 0, ry ? 0 : 0.37);
    g.add(x);
  }
  return g;
}

function stone(seed) {
  const geo = new THREE.IcosahedronGeometry(0.36, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    // amassa a pedra de um jeito fixo por objeto (sem sorteio)
    const k = 0.82 + 0.22 * Math.abs(Math.sin(i * 12.9898 + seed * 78.233));
    pos.setXYZ(i, pos.getX(i) * k * 1.15, pos.getY(i) * k * 0.8, pos.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, STONE);
}

export const PROP_KINDS = {
  barril: {
    name: 'Barril', model: () => woodBarrel(), lift: 0.35,
    proj: { visual: 'barrel', color: 0x7a5232, speed: 15, range: 18, radius: 0.5, gravity: 18, damage: 0, lobTo: 'feet',
      explode: { radius: 2.2, damage: 48, knockback: 5, launch: true, guardCrush: 14, fire: false, splinters: 0x8a5a32, sound: 'heavyPunch' } },
  },
  caixote: {
    name: 'Caixote', model: crate, lift: 0.31,
    proj: { visual: 'mapProp', color: 0x8a6038, speed: 14, range: 16, radius: 0.55, gravity: 18, damage: 0, lobTo: 'feet',
      explode: { radius: 2.0, damage: 54, knockback: 6, launch: true, guardCrush: 18, fire: false, splinters: 0x9a7040, sound: 'heavyPunch' } },
  },
  pedra: {
    name: 'Pedra', model: (i) => stone(i), lift: 0.3,
    // a pedra não quebra no ar: acerta em cheio (ou rola e para no chão)
    proj: { visual: 'mapProp', color: 0x8a8478, speed: 16, range: 17, radius: 0.45, gravity: 16, damage: 62, knockback: 6.5, launch: true, hitstun: 0.6, hitSound: 'heavyPunch', impactScale: 1.5 },
  },
};

export class FieldProps {
  // list: [{ kind, x, z }]
  constructor(world, list) {
    this.world = world;
    const T = world.arena.terrain;
    this.group = new THREE.Group();
    this.group.name = 'field_props';
    world.scene.add(this.group);
    this.items = list.map((it, i) => {
      const K = PROP_KINDS[it.kind];
      const y = T ? T.groundAt(it.x, it.z, 50) : 0;
      const mesh = K.model(i);
      mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      const home = new THREE.Vector3(it.x, y + K.lift, it.z);
      mesh.position.copy(home);
      mesh.rotation.y = i * 1.7;
      this.group.add(mesh);
      return { i, kind: it.kind, K, mesh, home, state: 'rest', carrier: null, t: 0 };
    });
  }

  reset() {
    for (const it of this.items) this.restore(it, false);
    for (const f of this.world.fighters || []) f.carryingProp = null;
  }

  restore(it, fx = true) {
    it.state = 'rest';
    it.carrier = null;
    it.mesh.visible = true;
    it.mesh.position.copy(it.home);
    it.mesh.rotation.set(0, it.i * 1.7, 0);
    if (fx) this.world.fx.burst(it.home.clone().setY(it.home.y + 0.3), { count: 10, color: 0xd8d0c0, kind: 'smoke', speed: 0.8, up: 0.6, life: 0.5, size: 0.3 });
  }

  // o objeto livre mais perto do lutador (dentro do alcance), ou null
  nearest(f, range = THROWABLE.pickRange) {
    let best = null;
    let bd = range;
    for (const it of this.items) {
      if (it.state !== 'rest') continue;
      const d = Math.hypot(it.home.x - f.pos.x, it.home.z - f.pos.z);
      if (d < bd && Math.abs(it.home.y - f.pos.y) < 1.4) { bd = d; best = it; }
    }
    return best;
  }

  // chamado no começo de Fighter.handleCommands: true = o comando foi usado aqui
  command(f) {
    const inp = f.input;
    const pr = inp.pressed || {};
    const it = f.carryingProp;
    if (it) {
      if (pr.physical || pr.ranged) { this.throw(f, it); return true; }
      return false; // pular, esquivar e defender continuam valendo (defender não solta)
    }
    if (pr.physical && inp.held && inp.held.block && f.onGround) {
      const opp = this.world.opponentOf(f);
      // perto do adversário, DEFESA + ○ continua sendo o agarrão
      if (opp && opp.state !== 'ko' && Math.hypot(opp.pos.x - f.pos.x, opp.pos.z - f.pos.z) < 2.6) return false;
      const near = this.nearest(f);
      if (!near) return false;
      this.pick(f, near);
      return true;
    }
    return false;
  }

  pick(f, it) {
    it.state = 'carried';
    it.carrier = f;
    f.carryingProp = it;
    this.world.audio.play('swing', { volume: 0.5, pitch: 0.7 });
    f.notify && f.notify(`${it.K.name.toUpperCase()} — ○ ARREMESSA`);
  }

  throw(f, it) {
    const w = this.world;
    const opp = w.opponentOf(f);
    if (opp) f.yaw = Math.atan2(opp.pos.x - f.pos.x, opp.pos.z - f.pos.z);
    const origin = new THREE.Vector3(f.pos.x, f.pos.y + THROWABLE.carryHeight, f.pos.z);
    const dir = opp ? new THREE.Vector3(opp.pos.x - f.pos.x, 0, opp.pos.z - f.pos.z).normalize() : new THREE.Vector3(Math.sin(f.yaw), 0, Math.cos(f.yaw));
    const idx = it.i;
    w.projectiles.spawn(f, { ...it.K.proj, kind: 'ranged', model: () => it.K.model(idx) }, origin, dir);
    f.anim.play('throw_r', { restart: true, duration: 0.45 });
    w.audio.play('swing', { volume: 0.9, pitch: 0.8 });
    this.gone(it);
    f.carryingProp = null;
  }

  // largou (apanhou, caiu, agarrado): cai e quebra no chão
  drop(f, it) {
    const w = this.world;
    const p = it.mesh.position.clone();
    w.fx.burst(p, { count: 16, color: it.K.proj.color, speed: 4, up: 3, life: 0.6, size: 0.16, gravity: 14 });
    w.audio.play('heavyPunch', { volume: 0.4, pitch: 0.7 });
    this.gone(it);
    f.carryingProp = null;
  }

  gone(it) {
    it.state = 'gone';
    it.carrier = null;
    it.mesh.visible = false;
    it.t = THROWABLE.respawn;
  }

  update(dt) {
    for (const it of this.items) {
      if (it.state === 'gone') {
        it.t -= dt;
        // volta só se ninguém estiver em cima do lugar
        if (it.t <= 0 && !(this.world.fighters || []).some((f) => Math.hypot(f.pos.x - it.home.x, f.pos.z - it.home.z) < 1)) this.restore(it);
        continue;
      }
      if (it.state !== 'carried') continue;
      const f = it.carrier;
      if (!f || f.carryingProp !== it || ['hitstun', 'stun', 'ko', 'grabbed', 'downed', 'pulled', 'launched', 'special', 'specialStart'].includes(f.state) || f.launched) {
        if (f) this.drop(f, it);
        else this.gone(it);
        continue;
      }
      it.mesh.position.set(f.pos.x, f.pos.y + THROWABLE.carryHeight, f.pos.z);
      it.mesh.rotation.set(0, f.yaw + it.i * 0.3, 0);
    }
  }

  dispose() {
    this.world.scene.remove(this.group);
  }
}

// os braços erguidos segurando o objeto acima da cabeça (Animator.poseFilter)
export function liftPose(p) {
  p.sR = [-2.75, 0.32, -0.12];
  p.eR = [-0.55, 0, 0];
  p.sL = [-2.75, -0.32, 0.12];
  p.eL = [-0.55, 0, 0];
  return p;
}

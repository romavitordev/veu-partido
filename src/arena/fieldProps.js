import * as THREE from 'three';
import { woodBarrel } from '../models/weapons.js';
import { actionLabel } from '../ui/labels.js';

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
    // A INDICAÇÃO (dono, 2026-12-13: "falta indicação visual para pegar objetos"): perto de um objeto livre, um anel
    // no chão em volta dele e a placa "DEFESA + ○ · Pegar" em cima; carregando, a placa vira "○ · Arremessar" em cima
    // da cabeça. Uma por jogador humano (a CPU não precisa). Só visual: não muda nada da simulação.
    this.marks = [0, 1].map(() => this.makeMark());
  }

  makeMark() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sprite.scale.set(3.0, 0.56, 1);
    sprite.renderOrder = 12;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 40), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 11;
    sprite.visible = ring.visible = false;
    this.group.add(sprite, ring);
    return { c, tex, sprite, ring, text: '' };
  }

  setMarkText(m, text) {
    if (m.text === text) return;
    m.text = text;
    const g = m.c.getContext('2d');
    g.clearRect(0, 0, 512, 96);
    g.font = '700 40px system-ui, sans-serif';
    const w = Math.min(500, g.measureText(text).width + 44);
    g.fillStyle = 'rgba(12,10,16,0.78)';
    g.beginPath();
    g.roundRect((512 - w) / 2, 14, w, 68, 14);
    g.fill();
    g.strokeStyle = '#ffe08a';
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = '#fff6da';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 256, 50);
    m.tex.needsUpdate = true;
  }

  // as placas e anéis de cada jogador humano (chamado a cada quadro em update)
  // esconde as placas agora (o diálogo do Outro Lado para o mundo e o update não roda até ele fechar)
  hideMarks() { for (const m of this.marks) m.sprite.visible = m.ring.visible = false; }

  updateMarks(time) {
    const fs = (this.world.fighters || []).map((f, i) => ({ f, i })).filter(({ f }) => f && f.input && !f.input.cpu && f.visible !== false && f.state !== 'ko');
    this.marks.forEach((m, k) => {
      const e = fs[k];
      m.sprite.visible = m.ring.visible = false;
      if (!e || this.world.cinematic) return;
      const { f, i } = e;
      const src = f.input.source === 'gamepad' ? 'gamepad' : 'keyboard';
      const it = f.carryingProp;
      if (it) {
        this.setMarkText(m, `${actionLabel(i, 'physical', src)} · Arremessar`);
        m.sprite.visible = true;
        m.sprite.position.set(f.pos.x, f.pos.y + THROWABLE.carryHeight + 0.95, f.pos.z);
        return;
      }
      const near = this.nearest(f, THROWABLE.pickRange + 0.9);
      if (!near) return;
      const inReach = Math.hypot(near.home.x - f.pos.x, near.home.z - f.pos.z) < THROWABLE.pickRange;
      this.setMarkText(m, `${actionLabel(i, 'block', src)} + ${actionLabel(i, 'physical', src)} · Pegar`);
      m.sprite.visible = true;
      m.sprite.position.set(near.home.x, near.home.y + 1.45 + Math.sin(time * 3) * 0.05, near.home.z);
      m.sprite.material.opacity = inReach ? 1 : 0.55;
      m.ring.visible = true;
      m.ring.position.set(near.home.x, near.home.y - near.K.lift + 0.04, near.home.z);
      const pulse = 1 + Math.sin(time * 5) * 0.06;
      m.ring.scale.setScalar(pulse);
      m.ring.material.opacity = inReach ? 0.9 : 0.45;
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
      // perto do adversário, DEFESA + ○ continua sendo o agarrão (o dono escondido do Outro Lado não conta)
      if (opp && opp.state !== 'ko' && opp.visible !== false && Math.hypot(opp.pos.x - f.pos.x, opp.pos.z - f.pos.z) < 2.6) return false;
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

  // o alvo do arremesso: o inimigo VISÍVEL mais perto (o adversário ou um mob do Outro Lado), até 16 m. No Outro Lado o
  // "adversário" é o dono escondido das criaturas, fora do mapa — mirar nele jogava o barril no nada
  aimAt(f) {
    const w = this.world;
    let best = null;
    let bd = 16;
    const consider = (t) => {
      if (!t || t === f || t.state === 'ko' || t.visible === false) return;
      const d = Math.hypot(t.pos.x - f.pos.x, t.pos.z - f.pos.z);
      if (d < bd) { bd = d; best = t; }
    };
    const opp = w.opponentOf(f);
    if (opp && opp.visible !== false) consider(opp);
    for (const n of w.npcs || []) if (n.alive && n.owner !== f && n.state !== 'die' && n.state !== 'leave') consider(n);
    return best;
  }

  throw(f, it) {
    const w = this.world;
    // com a câmera livre (Outro Lado), vai em QUEM ESTÁ NA MIRA (o cone da câmera); ninguém na mira → reto para onde a
    // câmera aponta. Sem mira pela câmera (arena), o inimigo visível mais perto
    const free = f.aimYaw != null;
    const opp = free ? f.aimTarget(it.K.proj.range) : this.aimAt(f);
    const yaw = opp ? Math.atan2(opp.pos.x - f.pos.x, opp.pos.z - f.pos.z) : free ? f.aimYaw : f.yaw;
    f.yaw = yaw;
    const origin = new THREE.Vector3(f.pos.x, f.pos.y + THROWABLE.carryHeight, f.pos.z);
    const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const idx = it.i;
    // solta ANTES de disparar: se o disparo falhar, o objeto não fica preso na mão nem se repete a cada clique
    this.gone(it);
    f.carryingProp = null;
    w.projectiles.spawn(f, { ...it.K.proj, kind: 'ranged', lobTarget: opp || null, model: () => it.K.model(idx) }, origin, dir);
    f.anim.play('throw_r', { restart: true, duration: 0.45 });
    w.audio.play('swing', { volume: 0.9, pitch: 0.8 });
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
    this.time = (this.time || 0) + dt;
    this.updateMarks(this.time);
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

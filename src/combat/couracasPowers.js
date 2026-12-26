import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw } from '../core/util.js';
import { applyHit } from './damage.js';
import { inBounds, isSpotFree } from './positioning.js';
import { cabo } from '../fx/cabo.js';

// OS COURAÇAS (Hexatombe): os donos do Ferro Velho. Por enquanto só a ESCARLATA; a Ana e o Argano entram aqui depois.
//  - TRANSFUSÃO VITAL (cânone: ela se cura com a dor de outro, o Torvo; PROPOSTA: a dor é a do adversário): um fio de sangue
//    liga os dois, e enquanto ele aguenta, parte do dano que ela causa volta como vida. Longe demais, o fio rompe.
//  - OBEDIÊNCIA (cânone: ela faz os outros obedecerem; PROPOSTA: as três ordens): a coroa desce na cabeça do alvo e, se fechar, ele cumpre.
//  - SAIA-GAIOLA e CAMINHO DE ESPINHOS (a saia e a coroa são do cânone; os golpes são PROPOSTA).
export const SANGUE = 0xa01018;
const FERRO = 0x35292d;
const OURO = 0xc79a3c;
const COROA = { pontas: 14, altura: 1.35, folga: 0.22 }; // de onde a coroa da Obediência desce, acima da cabeça (m)
const PASSO_ESPINHO = 0.5; // m entre as moitas do Caminho de Espinhos
const FICA_ESPINHO = 0.45; // s que cada moita fica de pé

const rnd = (i, s = 0) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); }; // só enfeite: não gasta o sorteio da luta
const UP = new THREE.Vector3(0, 1, 0);
const CONE = new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0); // a base em 0, a ponta em +Y
const MAT = { ferro: new THREE.MeshStandardMaterial({ color: FERRO, metalness: 0.45, roughness: 0.5 }), ouro: new THREE.MeshStandardMaterial({ color: OURO, metalness: 0.5, roughness: 0.4 }) };

export function espinho(len, r = 0.05, mat = 'ferro') {
  const m = new THREE.Mesh(CONE, MAT[mat]);
  m.scale.set(r, len, r);
  return m;
}

// a COROA DE ESPINHOS: dois aros de ferro trançados e as hastes. `dentro` = a do especial: mais fina, com uma ponta para o meio e outra para fora
export function coroaDeEspinhos(r = 0.42, { dentro = false, n = COROA.pontas } = {}) {
  const g = new THREE.Group();
  for (const s of [1, -1]) {
    const aro = new THREE.Mesh(new THREE.TorusGeometry(r, r * (dentro ? 0.035 : 0.07), 6, 30), MAT.ferro);
    aro.rotation.set(Math.PI / 2 + s * 0.12, s * 0.1, 0);
    g.add(aro);
  }
  const d = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    for (const s of dentro ? [-1, 1] : [1]) {
      const e = espinho(r * (dentro ? 0.55 : 0.75 + 0.5 * rnd(i, 1)), r * (dentro ? 0.05 : 0.075), i % 2 ? 'ferro' : 'ouro');
      e.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      const k = dentro ? s : 0.35;
      e.quaternion.setFromUnitVectors(UP, d.set(Math.cos(a) * k, dentro ? s * 0.45 + (rnd(i, 2) - 0.5) * 0.7 : 1, Math.sin(a) * k).normalize());
      g.add(e);
    }
  }
  g.userData.solta = () => { g.removeFromParent(); for (const o of g.children) if (o.geometry !== CONE) o.geometry.dispose(); };
  return g;
}

const mao = (f, k = 'handL') => () => { const n = (f.rig.sockets && f.rig.sockets[k]) || f.rig.joints[k]; return n ? n.getWorldPosition(new THREE.Vector3()) : f.chestPos(); };
export const fioDeSangue = (world, de, ate, r = 0.016) => cabo(world, de, ate, { garra: false, r, color: SANGUE });
export const maoDe = mao;

const topo = (o) => { const h = o.rig.joints.hd; return h ? h.getWorldPosition(new THREE.Vector3()) : o.chestPos().add(new THREE.Vector3(0, 0.6, 0)); };
const vivo = (o) => o && o.state !== 'ko';
const sangra = (world, p, n = 12) => world.fx.burst(p, { count: n, color: 0x8a0f14, speed: 2.6, up: 0.8, life: 0.5, size: 0.13, gravity: 7 });

// a ordem que ele cumpre: na guarda, baixa a guarda; de longe, vem andando; de perto, ajoelha
export const ordemPara = (opp, dist, a) => (opp.isGuarding && opp.isGuarding() ? 'guarda' : dist > a.longe ? 'vem' : 'joelhos');

function obedece(f, opp, a, world) {
  const o = ordemPara(opp, distXZ(f.pos, opp.pos), a);
  world.audio.play('fearGaze', { volume: 0.6, pitch: 0.7 });
  if (o === 'guarda') {
    f.notify('BAIXA A GUARDA.', true);
    opp.guard = Math.max(0, (opp.guard || 0) - a.guardCrush);
    opp.stun(a.stun, 'stagger');
    return o;
  }
  if (a.damage) applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'sangue', knockback: 0, hitstun: 0.1, reaction: false, sound: 'clawHit', color: SANGUE, scale: 0.8 });
  if (!vivo(opp)) return o;
  if (o === 'joelhos') { f.notify('DE JOELHOS.', true); opp.stun(a.stun, 'forced_kneel'); return o; }
  f.notify('VEM CÁ.', true);
  const anda = opp.stun(a.anda, 'walk');
  let t = 0;
  world.addTicker({
    update(dt) {
      t += dt;
      if (t >= anda || opp.state !== 'stun' || !vivo(f)) return true;
      opp.yaw = yawTo(opp.pos, f.pos);
      const F = forwardFromYaw(opp.yaw), v = distXZ(opp.pos, f.pos) > a.perto ? a.passo : 0;
      opp.vel.x = F.x * v;
      opp.vel.z = F.z * v;
      return false;
    },
    dispose() {},
  });
  return o;
}

export const COURACAS_TYPES = {
  transfusaoVital: {
    start(f, a, world) {
      const opp = f.opponent, tl = new Timeline();
      let fio = null, preso = false;
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('grab', { restart: true, duration: a.windup + a.voo + 0.25 });
      world.audio.play('ritual', { volume: 0.6, pitch: 0.75 });
      tl.add(a.windup, () => {
        if (!vivo(opp)) return;
        fio = fioDeSangue(world, mao(f), () => opp.chestPos());
        world.audio.play('whip', { volume: 0.6, pitch: 0.8 });
      });
      tl.each((t) => { if (fio && !preso) { fio.sai(Math.min(1, (t - a.windup) / a.voo)); fio.update(); } });
      tl.add(a.windup + a.voo, () => {
        const perto = vivo(opp) && distXZ(f.pos, opp.pos) - opp.radius <= a.range && !opp.isInvulnerable();
        const res = perto ? applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'sangue', knockback: 0, hitstun: 0.2, sound: 'clawHit', color: SANGUE, scale: 0.8 }) : 0;
        if (!fio) return;
        if (!(typeof res === 'number' && res > 0) || !vivo(opp)) { fio.stop(); fio = null; f.notify('O FIO NÃO PEGOU', true); return; }
        preso = true;
        sangra(world, opp.chestPos());
        opp.buffs = opp.buffs.filter((b) => b.type !== 'vampirismo');
        // damage.js lê este efeito na vítima: parte de todo dano que o dono causa volta como vida
        const b = { type: 'vampirismo', name: a.name.toUpperCase(), time: a.duration, duration: a.duration, owner: f, ratio: a.ratio, color: SANGUE };
        opp.addBuff(b);
        f.notify('A SUA DOR É MINHA.', true);
        let vida = f.health, brilho = 0;
        world.addTicker({
          update(dt) {
            if (!vivo(opp) || !vivo(f) || !opp.buffs.includes(b)) return true;
            if (distXZ(f.pos, opp.pos) > a.rompe) { b.time = 0; f.notify('O FIO ROMPEU', true); return true; }
            if (f.health > vida) brilho = 0.18; // a dor passando pelo fio: ele engrossa
            vida = f.health;
            brilho = Math.max(0, brilho - dt);
            fio.obj.visible = !world.cinematic && opp.visible;
            fio.obj.children[0].scale.x = fio.obj.children[0].scale.z = brilho > 0 ? 2.4 : 1;
            fio.update();
            return false;
          },
          dispose() { fio.stop(); },
        });
      });
      tl.end(a.windup + a.voo + 0.25);
      return { update: (dt) => tl.update(dt), cancel() { if (fio && !preso) fio.stop(); } };
    },
  },

  obediencia: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!vivo(opp) || distXZ(f.pos, opp.pos) > a.range) { f.notify('ALVO LONGE DEMAIS'); return null; }
      const tl = new Timeline(), g = coroaDeEspinhos();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('point', { restart: true, duration: a.windup + 0.3 });
      f.notify('OLHA PARA MIM.', true);
      world.audio.play('chainPull', { volume: 0.5, pitch: 1.3 });
      world.scene.add(g);
      tl.each((t) => {
        const k = Math.min(1, t / a.windup), p = topo(opp);
        f.yaw = yawTo(f.pos, opp.pos);
        g.position.set(p.x, p.y + COROA.folga + (1 - k * k) * COROA.altura, p.z);
        g.scale.setScalar(1.7 - 0.95 * k);
        g.rotation.y = t * 5;
      });
      tl.add(a.windup, () => {
        const p = g.position.clone();
        if (!vivo(opp) || opp.isInvulnerable() || distXZ(f.pos, opp.pos) > a.range) {
          g.visible = false;
          world.fx.burst(p, { count: 14, color: FERRO, kind: 'smoke', speed: 2.4, life: 0.4, size: 0.25 });
          f.notify('NINGUÉM OBEDECEU', true);
          return;
        }
        sangra(world, p);
        obedece(f, opp, a, world);
      });
      tl.end(a.windup + 0.3);
      return { update: (dt) => { const fim = tl.update(dt); if (fim) g.userData.solta(); return fim; }, cancel() { g.userData.solta(); } };
    },
  },

  saiaGaiola: {
    start(f, a, world) {
      const opp = f.opponent, tl = new Timeline(), g = new THREE.Group();
      const cresce = 0.12, cx = 0.3; // s até a saia abrir; o raio em que as hastes nascem
      let hit = false;
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('stomp', { restart: true, duration: a.windup + 0.35 });
      f.addBuff({ type: 'saiaGaiola', name: a.name.toUpperCase(), time: a.windup + a.hold, duration: a.windup + a.hold, takenMult: a.takenMult });
      world.audio.play('chainPull', { volume: 0.6, pitch: 0.75 });
      const d = new THREE.Vector3();
      for (let i = 0; i < 30; i++) { // três andares de hastes, em volta do quadril
        const andar = i % 3, w = (Math.floor(i / 3) + andar / 3) / 10 * Math.PI * 2, y = [0.55, 0.95, 1.25][andar];
        const e = espinho(a.radius - cx, 0.045, i % 5 ? 'ferro' : 'ouro');
        e.position.set(Math.sin(w) * cx, y, Math.cos(w) * cx);
        e.quaternion.setFromUnitVectors(UP, d.set(Math.sin(w), [-0.12, 0.03, 0.28][andar], Math.cos(w)).normalize());
        g.add(e);
      }
      g.visible = false;
      world.scene.add(g);
      const aberta = (t) => (t < a.windup ? 0 : t < a.windup + a.hold ? Math.min(1, (t - a.windup) / cresce) : Math.max(0, 1 - (t - a.windup - a.hold) / 0.16));
      tl.add(a.windup, () => {
        world.audio.play('slashFinal', { volume: 0.7, pitch: 0.8 });
        world.fx.burst(f.pos.clone().setY(f.pos.y + 0.15), { count: 18, color: 0x8a7a66, kind: 'smoke', speed: 3.4, up: 0.4, life: 0.45, size: 0.5, grow: 1 });
        world.cameraRig.shake(0.18, 0.18);
      });
      tl.each((t) => {
        const k = aberta(t);
        g.visible = k > 0.01;
        g.position.copy(f.pos);
        g.rotation.y = f.yaw;
        for (const e of g.children) e.scale.y = Math.max(0.01, k * (a.radius - cx));
        // o dano sai quando a ponta encosta: quem está mais longe leva um instante depois
        if (hit || k < 0.3 || t > a.windup + a.hold || !vivo(opp) || opp.isInvulnerable()) return;
        if (distXZ(f.pos, opp.pos) - opp.radius > cx + k * (a.radius - cx) || Math.abs(opp.pos.y - f.pos.y) > 1.5) return;
        hit = true;
        const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'sangue', knockback: a.knockback, hitstun: 0.5, guardCrush: a.guardCrush, sound: 'bladeHit', color: SANGUE, scale: 1.4 });
        if (typeof res === 'number' && res > 0 && vivo(opp)) { sangra(world, opp.chestPos(), 16); opp.applyBleed(a.bleed, f); }
      });
      tl.end(a.windup + a.hold + 0.2);
      const some = () => g.removeFromParent();
      return { update: (dt) => { const fim = tl.update(dt); if (fim) some(); return fim; }, cancel: some };
    },
  },

  caminhoEspinhos: {
    start(f, a, world) {
      const opp = f.opponent, tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('db_down', { restart: true, duration: a.windup + 0.35 });
      world.audio.play('swing', { volume: 0.7, pitch: 0.7 });
      tl.add(a.windup, () => {
        const F = forwardFromYaw(f.yaw), de = f.pos.clone(), y = f.groundY ?? 0, g = new THREE.Group(), moitas = [];
        let s = 0, t = 0, hit = false, parou = false;
        world.scene.add(g);
        world.audio.play('bloodClaw', { volume: 0.7, pitch: 0.7 });
        world.cameraRig.shake(0.15, 0.15);
        const brota = (m) => {
          const x = de.x + F.x * m, z = de.z + F.z * m;
          if (!inBounds(world.arena, x, z, 0.1) || !isSpotFree(world.arena, x, z, 0.05)) { parou = true; return; }
          const o = new THREE.Group(), n = moitas.length;
          o.position.set(x, y, z);
          for (let i = 0; i < 4; i++) {
            const e = espinho(0.55 + 0.6 * rnd(n * 4 + i, 3), 0.055, i ? 'ferro' : 'ouro');
            e.position.set((rnd(n * 4 + i, 4) - 0.5) * 0.7, -0.05, (rnd(n * 4 + i, 5) - 0.5) * 0.45);
            e.rotation.set(F.z * 0.35 + (rnd(n * 4 + i, 6) - 0.5) * 0.5, 0, -F.x * 0.35 + (rnd(n * 4 + i, 7) - 0.5) * 0.5); // inclinados para a frente
            o.add(e);
          }
          o.scale.y = 0.01;
          g.add(o);
          moitas.push({ o, t });
          world.fx.burst(new THREE.Vector3(x, y + 0.1, z), { count: 5, color: 0x8a7a66, kind: 'smoke', speed: 1.6, up: 0.8, life: 0.35, size: 0.35, grow: 1 });
        };
        world.addTicker({
          update(dt) {
            t += dt;
            const antes = s;
            s = Math.min(a.range, s + a.speed * dt);
            for (let m = (Math.floor(antes / PASSO_ESPINHO) + 1) * PASSO_ESPINHO; m <= s && !parou; m += PASSO_ESPINHO) if (m > 0.6) brota(m);
            for (const m of moitas) { const v = t - m.t; m.o.scale.y = Math.max(0.01, v < 0.07 ? v / 0.07 : 1 - Math.max(0, v - FICA_ESPINHO) / 0.2); m.o.visible = v < FICA_ESPINHO + 0.2; }
            if (!hit && !parou && s < a.range && vivo(opp) && !opp.isInvulnerable() && opp.pos.y - y < 0.7) {
              const dx = opp.pos.x - de.x, dz = opp.pos.z - de.z, ao = dx * F.x + dz * F.z;
              if (Math.abs(ao - s) < 0.4 + opp.radius && Math.abs(dx * F.z - dz * F.x) < a.largura + opp.radius) {
                hit = true;
                const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'sangue', knockback: 1.4, hitstun: 0.6, launch: true, lowLaunch: true, sound: 'bladeHit', color: SANGUE, scale: 1.3, dir: F });
                if (typeof res === 'number' && res > 0 && vivo(opp)) { sangra(world, opp.chestPos(), 16); opp.applyBleed(a.bleed, f); }
              }
            }
            return (parou || s >= a.range) && moitas.every((m) => !m.o.visible);
          },
          dispose() { g.removeFromParent(); },
        });
      });
      tl.end(a.windup + 0.35);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};

// a CPU: o fio antes de bater, a ordem na guarda ou de meia distância, a saia só com alguém em cima, os espinhos de média distância
export const COURACAS_CPU = new Set(Object.keys(COURACAS_TYPES));
export function couracasCpuPrior(a, f, opp, { distance, threat } = {}) {
  if (a.type === 'transfusaoVital') return threat || opp.findBuff?.('vampirismo') || distance > a.range - 0.5 ? 0 : f.health < f.maxHealth * 0.85 ? 1.6 : 0.8;
  if (a.type === 'obediencia') return threat || distance > a.range - 1.5 ? 0 : opp.state === 'block' ? 2.2 : 1;
  if (a.type === 'saiaGaiola') return distance > a.radius ? 0 : threat || opp.state === 'attack' ? 2.2 : 0.7;
  return !threat && distance > 2 && distance < a.range - 0.8 && opp.onGround !== false ? 1.1 : 0; // o Caminho de Espinhos
}

export const COURACAS_VISUALS = {
  espinho() { // a haste da coroa em voo: a ponta para a frente (+z)
    const g = new THREE.Group(), e = espinho(0.62, 0.045, 'ferro'), aro = espinho(0.16, 0.06, 'ouro');
    for (const m of [e, aro]) { m.rotation.x = Math.PI / 2; m.position.z = -0.31; g.add(m); }
    return g;
  },
};

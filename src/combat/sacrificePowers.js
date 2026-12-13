// Habilidades dos SACRIFÍCIOS do Hexatombe (a classe nova de 2026-12-12): o Globo da Morte do Caíto e a Dama da Culpa do
// Damir. As duas são "abrigos" do sacrifício — o que a equipe usava para guardar (ou prender) o estigmado — e viram
// defesas que machucam quem chega perto (PROPOSTA de jogo em cima do cânone).
import * as THREE from 'three';
import { Timeline, yawTo, distXZ } from '../core/util.js';
import { applyHit } from './damage.js';

function seqFrom(tl, { cancel } = {}) {
  return { update: (dt) => tl.update(dt), cancel: () => cancel && cancel() };
}

const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, ...o });

// o GLOBO DA MORTE do circo: a esfera de grades com espinhos voltados para fora (o trono do Caíto ficava dentro)
function buildGlobe(radius, color) {
  const g = new THREE.Group();
  const bar = toon(color);
  const spikeMat = toon(0xd8dce2);
  const geo = new THREE.TorusGeometry(radius, 0.025, 5, 40);
  for (let i = 0; i < 6; i++) { // os meridianos
    const m = new THREE.Mesh(geo, bar);
    m.rotation.y = (i / 6) * Math.PI;
    g.add(m);
  }
  for (const y of [-0.55, 0, 0.55]) { // os paralelos
    const r = radius * Math.sqrt(1 - y * y);
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 5, 36), bar);
    m.rotation.x = Math.PI / 2;
    m.position.y = y * radius;
    g.add(m);
  }
  const cone = new THREE.ConeGeometry(0.05, 0.28, 5);
  for (let i = 0; i < 34; i++) { // os espinhos, espalhados pela esfera (espiral de Fibonacci)
    const y = 1 - (i + 0.5) / 34 * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    const n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    const s = new THREE.Mesh(cone, spikeMat);
    s.position.copy(n).multiplyScalar(radius + 0.12);
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    g.add(s);
  }
  return g;
}

// a DAMA DA CULPA: a dama de ferro (o sarcófago de rosto de mulher) em duas metades que fecham e abrem, com os pregos de
// dentro
function buildMaiden(color) {
  const g = new THREE.Group();
  const iron = toon(color);
  const nail = toon(0xb8bcc4);
  const halves = [];
  for (const s of [1, -1]) {
    const h = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.52, 2.3, 14, 1, true, s > 0 ? 0 : Math.PI, Math.PI), iron);
    shell.material.side = THREE.DoubleSide;
    shell.position.y = 1.15;
    h.add(shell);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 6, s > 0 ? 0 : Math.PI, Math.PI, 0, Math.PI / 2), iron);
    cap.material.side = THREE.DoubleSide;
    cap.position.y = 2.3;
    cap.scale.y = 0.45;
    h.add(cap);
    const cone = new THREE.ConeGeometry(0.035, 0.22, 4);
    for (let i = 0; i < 14; i++) { // os pregos apontando para dentro
      const a = (s > 0 ? 0 : Math.PI) + ((i % 7) + 0.5) / 7 * Math.PI;
      const y = 0.55 + Math.floor(i / 7) * 0.9;
      const n = new THREE.Mesh(cone, nail);
      n.position.set(Math.sin(a) * 0.5, y, Math.cos(a) * 0.5);
      n.lookAt(0, y, 0);
      n.rotateX(Math.PI / 2);
      h.add(n);
    }
    g.add(h);
    halves.push(h);
  }
  return { g, halves };
}

export const SACRIFICE_TYPES = {
  // GLOBO DA MORTE (Caíto): o globo fecha em volta dele (a.duration intocável e parado); quem golpeia ou encosta no globo
  // se corta nos espinhos (a.thornDamage, uma vez) e sangra
  deathGlobe: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('cower', { restart: true, duration: a.duration + 0.3 });
      const globe = buildGlobe(a.radius, a.color ?? 0x9aa0a8);
      globe.position.set(f.pos.x, f.pos.y + 1.0, f.pos.z);
      globe.scale.setScalar(0.01);
      world.scene.add(globe);
      world.audio.play('trapSnap', { volume: 0.8, pitch: 0.7 });
      world.audio.play('chainPull', { volume: 0.6 });
      let t = 0;
      let pricked = false;
      f.invuln = Math.max(f.invuln, a.duration + 0.1);
      const tick = () => {
        if (pricked || !opp || opp.state === 'ko') return;
        const near = distXZ(f.pos, opp.pos) <= a.radius + opp.radius + 0.35;
        if (near && (opp.state === 'attack' || opp.state === 'dashing' || opp.state === 'ability')) {
          pricked = true;
          applyHit(world, f, opp, { damage: a.thornDamage, kind: 'ability', knockback: 3, hitstun: 0.4, sound: 'bladeHit', color: 0xd8dce2, scale: 0.7, ignoreInvuln: true });
          if (a.bleed && opp.state !== 'ko') opp.applyBleed(a.bleed, f);
          opp.notify('ESPINHOS DO GLOBO', true);
        }
      };
      const end = () => { world.scene.remove(globe); };
      tl.add(a.duration, () => {
        world.fx.burst(globe.position, { count: 18, color: 0x9aa0a8, kind: 'debris', speed: 3, life: 0.5, size: 0.1, gravity: 9 });
        world.audio.play('chainThrow', { volume: 0.5 });
        end();
      });
      tl.end(a.duration + 0.15);
      return {
        update(dt) {
          t += dt;
          if (globe.parent) {
            globe.scale.setScalar(Math.min(1, t / 0.18));
            globe.rotation.y += dt * 1.6; // o globo gira, como no circo
            globe.position.set(f.pos.x, f.pos.y + 1.0, f.pos.z);
          }
          tick();
          return tl.update(dt);
        },
        cancel: end,
      };
    },
  },

  // A DAMA DA CULPA (Damir): a dama de ferro fecha em volta dele (a.duration intocável); ao abrir, os pregos furam quem
  // estiver a até a.radius (a.damage, sangra) e ele mesmo perde a.selfCost de vida (nunca abaixo de 1)
  ironMaiden: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('cross_arms', { restart: true, duration: a.duration + 0.5 });
      const { g, halves } = buildMaiden(a.color ?? 0x6a6460);
      g.position.set(f.pos.x, f.pos.y, f.pos.z);
      g.rotation.y = f.yaw;
      world.scene.add(g);
      const OPEN = 1.25;
      let open = OPEN; // ângulo de cada porta (0 = fechada)
      let target = 0;
      halves[0].rotation.y = open;
      halves[1].rotation.y = -open;
      f.invuln = Math.max(f.invuln, a.duration + 0.15);
      world.audio.play('trapSnap', { volume: 1, pitch: 0.5 });
      tl.add(0.18, () => { world.cameraRig.shake(0.2, 0.15); world.audio.play('heavyPunch', { volume: 0.7, pitch: 0.5 }); });
      tl.add(a.duration, () => {
        target = OPEN;
        world.audio.play('trapSnap', { volume: 0.8, pitch: 0.8 });
        world.fx.burst(f.chestPos(), { count: 24, color: 0x9a0e18, speed: 3, life: 0.6, size: 0.16, gravity: 6 });
        // os pregos: quem está perto é furado; ele também (a culpa cobra)
        if (opp && opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(f.pos, opp.pos) <= a.radius + opp.radius) {
          applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'sangue', knockback: 4, hitstun: 0.5, sound: 'bladeHit', color: 0xb8bcc4, scale: 1 });
          if (a.bleed && opp.state !== 'ko') opp.applyBleed(a.bleed, f);
          opp.notify('A DAMA DA CULPA', true);
        }
        if (a.selfCost) f.health = Math.max(1, f.health - a.selfCost);
      });
      const end = () => world.scene.remove(g);
      tl.add(a.duration + 0.45, end);
      tl.end(a.duration + 0.5);
      return {
        update(dt) {
          open += (target - open) * Math.min(1, dt * (target ? 10 : 16));
          halves[0].rotation.y = open;
          halves[1].rotation.y = -open;
          return tl.update(dt);
        },
        cancel: end,
      };
    },
  },
};

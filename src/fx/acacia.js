import { localRandom } from '../core/localRandom.js';
import * as THREE from 'three';

// DISSIPAR ESPÍRITOS "ACÁCIA" (Kaiser). Cânone (Ordem Paranormal Wiki, "Rituais e Habilidades"): com o Símbolo
// desenhado no verso de uma das polaroides, Kaiser ergue a mão de olhos fechados, ABRE OS OLHOS ROXOS, abaixa a mão e
// sussurra "Acácia." — "uma chuva de pequenas FLORES ROXAS começa a ENVOLVER O ALVO, que se contorce ao contato".
// Os nomes dos rituais dele são de flores, em homenagem à mãe (que lhe dava violetas).
//
// Antes eram partículas quadradas caindo numa área (pedido do dono, 2026-12-07: "hoje é feio"). Agora são FLORES de
// verdade (cinco pétalas, centro claro), num InstancedMesh: caem rodopiando e balançando como pétala, entram num
// REDEMOINHO em volta do corpo do alvo (envolvem), e as que saem do giro assentam no chão e murcham.
//
// acaciaStorm(world, { center, wrap, radius, duration, rate, color }) → { stop() }
//   center(): o centro da área no chão (THREE.Vector3)
//   wrap(): o lutador que as flores envolvem (ou null: elas só caem na área)

const MAX = 260;
let flowerGeo = null;

function buildFlowerGeometry() {
  if (flowerGeo) return flowerGeo;
  // 5 pétalas arredondadas: r(θ) = base + pétala·|cos(2,5θ)|^0,6, um leque em volta do centro (com cor por vértice)
  const seg = 60;
  const pos = [0, 0, 0];
  const col = [];
  const inner = new THREE.Color(0xe2c6ff); // centro claro, quase branco-lilás
  const outer = new THREE.Color(0x5314b0); // ponta da pétala, violeta forte
  col.push(inner.r, inner.g, inner.b);
  for (let i = 0; i <= seg; i++) {
    const t = (i / seg) * Math.PI * 2;
    const r = 0.35 + 0.65 * Math.pow(Math.abs(Math.cos(2.5 * t)), 0.6);
    pos.push(Math.cos(t) * r, Math.sin(t) * r, 0);
    const c = inner.clone().lerp(outer, 0.45 + 0.55 * r);
    col.push(c.r, c.g, c.b);
  }
  const idx = [];
  for (let i = 1; i <= seg; i++) idx.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  // as pétalas ficam um pouco em concha (o centro afundado): lê como flor também de lado
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, (x * x + y * y) * 0.35);
  }
  g.computeVertexNormals();
  flowerGeo = g;
  return g;
}

export function acaciaStorm(world, o) {
  const { center, wrap = () => null, radius = 2.4, duration = 1.4, rate = 110, size = 0.075, color = 0xb36bff } = o;
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0,
    emissive: new THREE.Color(color).multiplyScalar(0.35), // brilho de Energia: aparece nas arenas escuras
    transparent: true, opacity: 1, depthWrite: true,
  });
  const mesh = new THREE.InstancedMesh(buildFlowerGeometry(), mat, MAX);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  world.scene.add(mesh);
  // uma luz roxa fraca no meio do redemoinho
  const light = new THREE.PointLight(color, 0, 5, 2);
  world.scene.add(light);

  const flowers = [];
  const dummy = new THREE.Object3D();
  let t = 0, acc = 0, emitting = true, done = false;

  const spawn = (c) => {
    if (flowers.length >= MAX) return;
    const a = localRandom() * Math.PI * 2;
    const r = Math.sqrt(localRandom()) * radius;
    flowers.push({
      p: new THREE.Vector3(c.x + Math.sin(a) * r, c.y + 3.6 + localRandom() * 1.8, c.z + Math.cos(a) * r),
      v: new THREE.Vector3(0, -(1.6 + localRandom() * 1.2), 0),
      rot: new THREE.Euler(localRandom() * 6, localRandom() * 6, localRandom() * 6),
      spin: new THREE.Vector3((localRandom() - 0.5) * 7, (localRandom() - 0.5) * 7, (localRandom() - 0.5) * 7),
      sway: localRandom() * 6, s: size * (0.75 + localRandom() * 0.6),
      phase: 'fall', ang: 0, rad: 0, h: 0, life: 0, swirlFor: 0.5 + localRandom() * 0.6, fade: 1,
    });
  };

  world.addTicker({
    update(dt) {
      t += dt;
      const c = center();
      const w = wrap();
      if (emitting) {
        acc += rate * dt;
        while (acc >= 1) { acc -= 1; spawn(c); }
        if (t >= duration) emitting = false;
      }
      light.position.set(w ? w.pos.x : c.x, (w ? w.pos.y : c.y) + 1.1, w ? w.pos.z : c.z);
      light.intensity = emitting ? Math.min(3, t * 8) : Math.max(0, light.intensity - dt * 6);
      let n = 0;
      for (let i = flowers.length - 1; i >= 0; i--) {
        const fl = flowers[i];
        fl.life += dt;
        if (fl.phase === 'fall') {
          // cai balançando de um lado para o outro, girando como pétala
          if (!fl.done) {
            fl.sway += dt * 3.2;
            fl.p.x += Math.cos(fl.sway) * 0.9 * dt;
            fl.p.z += Math.sin(fl.sway * 0.8) * 0.9 * dt;
          } else {
            // saiu do redemoinho pela tangente: perde a força e cai
            fl.v.y -= dt * 3;
            fl.v.x *= 1 - dt * 1.5;
            fl.v.z *= 1 - dt * 1.5;
          }
          fl.p.addScaledVector(fl.v, dt);
          fl.rot.x += fl.spin.x * dt; fl.rot.y += fl.spin.y * dt; fl.rot.z += fl.spin.z * dt;
          // chegou na altura do corpo: o alvo dentro da área é ENVOLVIDO (entra no redemoinho)
          if (w && !fl.done && fl.p.y < w.pos.y + 2.1) {
            const dx = fl.p.x - w.pos.x, dz = fl.p.z - w.pos.z;
            fl.phase = 'swirl';
            fl.ang = Math.atan2(dx, dz);
            fl.rad = Math.min(1.4, Math.hypot(dx, dz));
            fl.h = fl.p.y - w.pos.y;
            fl.life = 0;
          } else if (fl.p.y <= c.y + 0.03) { fl.phase = 'ground'; fl.p.y = c.y + 0.02 + localRandom() * 0.01; fl.life = 0; fl.rot.set(-Math.PI / 2 + (localRandom() - 0.5) * 0.4, 0, localRandom() * 6); }
        } else if (fl.phase === 'swirl') {
          // o redemoinho aperta em volta do corpo e desce em espiral
          const tgt = w || { pos: c };
          fl.ang += dt * (5.5 + 2 / Math.max(0.35, fl.rad));
          fl.rad += (0.55 - fl.rad) * Math.min(1, dt * 3);
          fl.h = Math.max(0.15, fl.h - dt * 0.9);
          fl.p.set(tgt.pos.x + Math.sin(fl.ang) * fl.rad, tgt.pos.y + fl.h + Math.sin(fl.ang * 2) * 0.08, tgt.pos.z + Math.cos(fl.ang) * fl.rad);
          fl.rot.set(0.4, fl.ang + Math.PI / 2, fl.ang * 0.5);
          if (fl.life > fl.swirlFor || !w) {
            // sai do giro pela tangente e cai no chão
            fl.phase = 'fall';
            fl.v.set(Math.cos(fl.ang) * 2.2, -1.2, -Math.sin(fl.ang) * 2.2);
            fl.life = 0;
            fl.done = true;
          }
        } else {
          // assentada no chão: fica um pouco e murcha
          if (fl.life > 0.8) fl.fade -= dt * 1.6;
          if (fl.fade <= 0) { flowers.splice(i, 1); continue; }
        }
        dummy.position.copy(fl.p);
        dummy.rotation.copy(fl.rot);
        dummy.scale.setScalar(fl.s * Math.max(0, fl.fade));
        dummy.updateMatrix();
        if (n < MAX) mesh.setMatrixAt(n++, dummy.matrix);
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (!emitting && flowers.length === 0 && light.intensity <= 0) done = true;
      return done;
    },
    dispose() {
      world.scene.remove(mesh);
      world.scene.remove(light);
      mesh.dispose();
      mat.dispose();
    },
  });

  return { stop() { emitting = false; } };
}

// a polaroide com o Símbolo desenhado no verso (cânone) — aparece na mão erguida durante a conjuração
let polaroidTex = null;
function symbolTexture() {
  if (polaroidTex) return polaroidTex;
  const cv = document.createElement('canvas');
  cv.width = 96; cv.height = 116;
  const g = cv.getContext('2d');
  g.fillStyle = '#efe9df';
  g.fillRect(0, 0, 96, 116);
  g.fillStyle = '#d9d0c2';
  g.fillRect(8, 8, 80, 80);
  g.strokeStyle = '#7a2fd0';
  g.lineWidth = 4;
  g.beginPath(); g.arc(48, 48, 28, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(48, 20); g.lineTo(48, 76); g.moveTo(24, 62); g.lineTo(72, 34); g.moveTo(24, 34); g.lineTo(72, 62); g.stroke();
  g.beginPath(); g.arc(48, 48, 9, 0, Math.PI * 2); g.stroke();
  polaroidTex = new THREE.CanvasTexture(cv);
  polaroidTex.colorSpace = THREE.SRGBColorSpace;
  return polaroidTex;
}

export function showPolaroid(world, f, time = 0.8, color = 0xb36bff) {
  const hand = f.rig.sockets && f.rig.sockets.handR;
  if (!hand) return;
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.103), new THREE.MeshBasicMaterial({ map: symbolTexture(), side: THREE.DoubleSide, transparent: true }));
  card.position.set(0, -0.09, 0.04);
  card.rotation.set(-1.2, 0, 0);
  hand.add(card);
  let t = 0;
  world.addTicker({
    update(dt) {
      t += dt;
      // o Símbolo acende em roxo no fim
      card.material.color.set(t > time * 0.6 ? color : 0xffffff).lerp(new THREE.Color(0xffffff), t > time * 0.6 ? 0.5 : 0);
      card.material.opacity = Math.min(1, (time - t) / 0.15);
      return t >= time;
    },
    dispose() { hand.remove(card); card.geometry.dispose(); card.material.dispose(); },
  });
}

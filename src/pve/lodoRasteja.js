// OS LODOS QUE SE ARRASTAM até o corpo do Ferreiro (dono, 2026-12-23: "ao ele surgir deve vir vários lodos se arrastando pro
// corpo morto do ferreiro"): cada um puxa o corpo com dois braços, deixa um rastro molhado e se junta ao monte que cobre
// o morto. Do monte cheio sai o Deus da Morte (pve/cavernaFights.js). Só desenho; sem sorteio, igual nos dois computadores.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lodoBump } from './caverna.js';

export const RASTEJA = { n: 16, from: [6.5, 12], time: [3.4, 6.2] };
const ease = (k) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

// o corpo: uma lesma larga na frente, com calombos
function slug() {
  const g = mergeVertices(new THREE.SphereGeometry(0.5, 28, 18).deleteAttribute('uv').deleteAttribute('normal')), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const f = z + 0.5, bump = 0.085 * Math.sin(x * 11 + z * 7) * Math.sin(y * 9 + z * 12) + 0.035 * Math.sin(x * 23 - z * 19);
    const w = 0.32 + 0.68 * ease(f * 1.25);
    x *= w * 1.05 + bump; y = Math.max(-0.02, y) * w * (0.75 + 0.35 * ease((f - 0.45) * 2)) + bump * 0.5 * (y > 0); z *= 1.75;
    P.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  const uv = new Float32Array(P.count * 2); // o relevo do lodo, visto de cima
  for (let i = 0; i < P.count; i++) { uv[i * 2] = P.getX(i) * 0.8; uv[i * 2 + 1] = P.getZ(i) * 0.8 + P.getY(i) * 0.5; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
// o braço: sai do ombro para a frente e acaba em três dedos no chão
function arm() {
  const c = new THREE.CatmullRomCurve3([[0, -0.02, -0.2], [0.09, 0.09, 0.18], [0.1, 0.04, 0.5], [0.02, -0.09, 0.8]].map((p) => new THREE.Vector3(...p)));
  const tube = new THREE.TubeGeometry(c, 16, 1, 9), P = tube.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { // grosso no ombro, fino no pulso, com caroços
    const u = Math.floor(i / 10) / 16;
    c.getPointAt(u, q);
    v.fromBufferAttribute(P, i).sub(q).multiplyScalar(0.13 * (1 - u * 0.68) + 0.018 * Math.sin(u * 19 + i));
    P.setXYZ(i, q.x + v.x, q.y + v.y, q.z + v.z);
  }
  tube.computeVertexNormals();
  const parts = [tube];
  for (const s of [-1, 0, 1]) { const f = new THREE.ConeGeometry(0.03, 0.24, 6); f.rotateX(Math.PI / 2 + 0.25); f.rotateY(s * 0.55); f.translate(s * 0.07 + 0.02, -0.1, 0.88); parts.push(f); }
  return mergeGeometries(parts.map((p) => p.toNonIndexed()));
}

export class Rastejantes {
  constructor(act, center) {
    this.act = act;
    this.c = { x: center.x, z: center.z };
    this.t = 0;
    this.k = 0; // o monte: 0..1
    this.G = new THREE.Group();
    this.mat = new THREE.MeshStandardMaterial({ color: 0x101218, roughness: 0.34, metalness: 0.1 });
    const relief = (u, k) => { const x = lodoBump(); x.repeat.set(u, u); this.mat.bumpMap = x; this.mat.bumpScale = k; };
    relief(1.5, 0.9);
    this.wet = new THREE.MeshStandardMaterial({ color: 0x0c0d12, roughness: 0.42, metalness: 0.05, transparent: true, opacity: 0.82, depthWrite: false });
    this.geo = { slug: slug(), arm: arm(), trail: new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2), mound: new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2) };
    const P = this.geo.mound.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(x, z), r = 1 + 0.13 * Math.sin(a * 5 + y * 4) + 0.08 * Math.sin(a * 9 - y * 7); P.setXYZ(i, x * r, y * (1 + 0.12 * Math.sin(a * 4)), z * r); }
    this.geo.mound.computeVertexNormals();
    this.mound = new THREE.Mesh(this.geo.mound, this.mat);
    this.mound.position.set(center.x, 0.02, center.z);
    this.mound.scale.setScalar(0.001);
    this.G.add(this.mound);
    this.list = Array.from({ length: RASTEJA.n }, (_, i) => {
      const a = i * 2.39996 + 0.5 * Math.sin(i * 12.9), r = RASTEJA.from[0] + (RASTEJA.from[1] - RASTEJA.from[0]) * ((i * 0.618) % 1), s = 0.7 + ((i * 0.37) % 1) * 0.75;
      const o = new THREE.Group(), body = new THREE.Mesh(this.geo.slug, this.mat), arms = [-1, 1].map((q) => { const m = new THREE.Mesh(this.geo.arm, this.mat); m.position.set(q * 0.3, 0.16, 0.5); m.scale.x = q; o.add(m); return m; });
      body.castShadow = true;
      o.add(body);
      const trail = new THREE.Mesh(this.geo.trail, this.wet);
      trail.position.y = 0.035 + i * 0.0008;
      this.G.add(o, trail);
      const from = { x: this.c.x + Math.sin(a) * r, z: this.c.z + Math.cos(a) * r };
      o.position.set(from.x, 0, from.z);
      o.rotation.y = a + Math.PI;
      trail.rotation.y = a + Math.PI;
      return { o, body, arms, trail, from, a, s, r, wait: (i % 5) * 0.28, time: RASTEJA.time[0] + (RASTEJA.time[1] - RASTEJA.time[0]) * ((i * 0.618) % 1), f: i * 1.3 };
    });
    act.w.scene.add(this.G);
    this.update(0);
  }

  update(dt) {
    this.t += dt;
    let done = 0;
    for (const [i, L] of this.list.entries()) {
      const u = Math.max(0, Math.min(1, (this.t - L.wait) / L.time)), pull = this.t * 4.2 + L.f;
      // anda aos arrancos: estica, finca as mãos, puxa
      const k = Math.min(1, u + 0.018 * Math.sin(pull) * (u > 0 && u < 1)), rise = ease(this.t / 0.7), gone = ease((u - 0.88) / 0.12);
      done += gone;
      L.o.visible = gone < 1;
      const d = L.r * (1 - k * 0.94), side = Math.sin(this.t * 1.1 + L.f) * 0.25 * (1 - u);
      const x = this.c.x + Math.sin(L.a) * d + Math.cos(L.a) * side, z = this.c.z + Math.cos(L.a) * d - Math.sin(L.a) * side;
      L.o.position.set(x, 0, z);
      L.o.scale.setScalar(L.s * rise * (1 - gone * 0.9));
      const st = 1 + 0.16 * Math.sin(pull);
      L.body.scale.set(1 / Math.sqrt(st), (1 / Math.sqrt(st)) * (1 + 0.08 * Math.sin(pull * 1.9)), st);
      L.arms.forEach((m, i) => { const q = pull + i * Math.PI; m.rotation.x = -0.35 * Math.max(0, Math.sin(q)); m.position.z = 0.42 + 0.2 * Math.cos(q); });
      const len = Math.max(0.01, L.r - d);
      L.trail.position.x = this.c.x + Math.sin(L.a) * (L.r - len / 2);
      L.trail.position.z = this.c.z + Math.cos(L.a) * (L.r - len / 2);
      L.trail.scale.set((0.42 + 0.3 * ((i * 0.53) % 1)) * L.s, 1, len + 0.6);
    }
    this.k = done / this.list.length;
    if (this.full) this.k = 1;
    if (this.burst !== undefined) return;
    const m = ease(this.k), b = 1 + 0.05 * Math.sin(this.t * 5) * m;
    this.mound.scale.set(1.75 * m * b + 0.001, 1.15 * m * (2 - b) + 0.001, 1.75 * m * b + 0.001);
  }

  // todos chegaram (a fala foi pulada)
  finish() { this.t = 60; this.full = true; this.update(0); }
  // o monte se abre quando ele sai: k 0..1
  open(k) { this.burst = k; const e = ease(k); this.mat.roughness = 0.34 + 0.6 * e; this.mound.scale.set(1.75 + 1.7 * e, 1.15 * (1 - e) + 0.001, 1.75 + 1.7 * e); this.wet.opacity = 0.82 * (1 - ease((k - 0.6) / 0.4)); this.mound.visible = k < 0.98; }

  dispose() {
    this.act.w.scene.remove(this.G);
    for (const g of Object.values(this.geo)) g.dispose();
    this.mat.bumpMap?.dispose();
    this.mat.dispose();
    this.wet.dispose();
  }
}

import { localRandom } from '../core/localRandom.js';
import * as THREE from 'three';
import { FX_LIBRARY } from './library.js';
import { WoundBlood } from './woundBlood.js';

// Sistema de efeitos leve: dois pools de partículas (brilho aditivo e fumaça)
// + efeitos de malha descartáveis (cortes, anéis, traçantes, clarões).
// Tudo é reaproveitado para não pesar no desempenho.

const VERT = `
attribute float aSize;
attribute float aAlpha;
attribute float aRot;
attribute vec3 aColor;
varying float vAlpha;
varying float vRot;
varying vec3 vColor;
void main() {
  vAlpha = aAlpha;
  vRot = aRot;
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (300.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
// com textura (uHasMap): a imagem branca do pacote de partículas (Kenney, CC0) girada por partícula e pintada com a
// cor do efeito; sem textura: o círculo suave de sempre
const FRAG = `
uniform float uAlpha;
uniform float uSoft;
uniform float uHasMap;
uniform sampler2D uMap;
varying float vAlpha;
varying float vRot;
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  if (uHasMap > 0.5) {
    float cs = cos(vRot), sn = sin(vRot);
    vec2 uv = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs) + 0.5;
    vec4 tx = texture2D(uMap, uv);
    float a = tx.a * max(tx.r, 0.0) * vAlpha * uAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor, a);
    return;
  }
  float d = length(c);
  if (d > 0.5) discard;
  float a = pow(smoothstep(0.5, 0.0, d), uSoft) * vAlpha * uAlpha;
  gl_FragColor = vec4(vColor, a);
}`;

// texturas de efeito em public/fx/ (geradas por tools/import-fx.py); carregam uma vez e são reaproveitadas
const FX_TEX = {};
export function fxTexture(name) {
  if (!FX_TEX[name]) {
    const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
    FX_TEX[name] = new THREE.TextureLoader().load(`${base}fx/${name}.png`);
  }
  return FX_TEX[name];
}

class ParticlePool {
  constructor(scene, max, blending, { alpha = 1, soft = 1, map = null } = {}) {
    this.max = max;
    this.rot = new Float32Array(max);
    this.spin = new Float32Array(max);
    this.pos = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max);
    this.size0 = new Float32Array(max);
    this.grow = new Float32Array(max);
    this.alpha = new Float32Array(max);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.cursor = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    g.setAttribute('aRot', new THREE.BufferAttribute(this.rot, 1));
    this.textured = !!map;
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { uAlpha: { value: alpha }, uSoft: { value: soft }, uHasMap: { value: map ? 1 : 0 }, uMap: { value: map } },
      transparent: true,
      depthWrite: false,
      blending,
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
    scene.add(this.points);
  }

  spawn(x, y, z, vx, vy, vz, color, size, life, grav = 0, drag = 0, grow = 0) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.max;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.col[i * 3] = color.r; this.col[i * 3 + 1] = color.g; this.col[i * 3 + 2] = color.b;
    this.size[i] = size; this.size0[i] = size; this.grow[i] = grow;
    this.life[i] = life; this.maxLife[i] = life;
    this.grav[i] = grav; this.drag[i] = drag;
    this.alpha[i] = 1;
    // textura: começa num ângulo qualquer e gira devagar (a fumaça não fica repetida)
    this.rot[i] = localRandom() * Math.PI * 2;
    this.spin[i] = (localRandom() - 0.5) * 1.6;
  }

  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.alpha[i] = 0; continue; }
      this.life[i] -= dt;
      const k = Math.max(0, this.life[i] / this.maxLife[i]);
      const dr = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i * 3] *= dr; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * dr - this.grav[i] * dt; this.vel[i * 3 + 2] *= dr;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.alpha[i] = Math.min(1, k * 1.6);
      this.size[i] = this.size0[i] * (1 + this.grow[i] * (1 - k));
      if (this.textured) this.rot[i] += this.spin[i] * dt;
    }
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.aColor.needsUpdate = true;
    g.attributes.aSize.needsUpdate = true;
    g.attributes.aAlpha.needsUpdate = true;
    if (this.textured) g.attributes.aRot.needsUpdate = true;
  }

  clear() {
    this.life.fill(0);
    this.alpha.fill(0);
  }
}

const tmpColor = new THREE.Color();

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.glow = new ParticlePool(scene, 2500, THREE.AdditiveBlending);
    // fumaça: mais translúcida e com borda bem suave, para parecer névoa
    this.smoke = new ParticlePool(scene, 2000, THREE.NormalBlending, { alpha: 0.5, soft: 1.8, map: fxTexture('smoke') });
    // pedrinhas e terra (golpe pesado no chão, explosão)
    this.debris = new ParticlePool(scene, 400, THREE.NormalBlending, { alpha: 0.95, map: fxTexture('debris') });
    // faíscas elétricas (energia paranormal)
    this.spark = new ParticlePool(scene, 400, THREE.AdditiveBlending, { map: fxTexture('spark') });
    this.meshes = []; // {obj, life, maxLife, update}
    this.emitters = new Set();
    this.paused = false;
    this.wounds = new WoundBlood(scene); // SANGUE NOS FERIMENTOS (fx/woundBlood.js; Opções → SANGUE)
  }

  pool(kind) {
    return kind === 'smoke' ? this.smoke : kind === 'debris' ? this.debris : kind === 'spark' ? this.spark : this.glow;
  }

  burst(pos, o = {}) {
    const {
      count = 16, color = 0xffffff, speed = 5, life = 0.5, size = 0.3,
      gravity = 0, spread = 1, up = 0, kind = 'glow', drag = 1.5, grow = 0, dir = null, jitter = 0,
    } = o;
    const c = tmpColor.set(color);
    const pool = this.pool(kind);
    for (let i = 0; i < count; i++) {
      let vx = (localRandom() * 2 - 1) * spread;
      let vy = (localRandom() * 2 - 1) * spread + up;
      let vz = (localRandom() * 2 - 1) * spread;
      if (dir) { vx += dir.x; vy += dir.y; vz += dir.z; }
      const s = speed * (0.4 + localRandom() * 0.6);
      pool.spawn(
        pos.x + (localRandom() - 0.5) * jitter, pos.y + (localRandom() - 0.5) * jitter, pos.z + (localRandom() - 0.5) * jitter,
        vx * s, vy * s, vz * s, c, size * (0.6 + localRandom() * 0.8), life * (0.6 + localRandom() * 0.6), gravity, drag, grow,
      );
    }
  }

  // Emissor contínuo preso a uma posição dinâmica. Retorna handle.stop().
  emitter(o) {
    const e = { acc: 0, alive: true, ...o };
    e.stop = () => { e.alive = false; };
    this.emitters.add(e);
    return e;
  }

  _addMesh(obj, life, update) {
    this.scene.add(obj);
    this.meshes.push({ obj, life, maxLife: life, update });
    return obj;
  }

  // Arco de corte (katana, faca, lâminas, garra).
  // Arco de corte: faixa com degradê ao longo do arco (cauda transparente → ponta forte) e borda externa branca
  // quente; aparece varrendo (a ponta percorre o arco) e some alargando. Por trás, um brilho largo e fraco da cor.
  slash(pos, yaw, o = {}) {
    const { color = 0xffffff, radius = 1.6, arc = 2.4, tilt = 0, life = 0.22, width = 0.35, flip = false, roll = 0 } = o;
    const g = new THREE.Group();
    g.position.copy(pos);
    g.rotation.y = yaw;
    const layer = (w, r, opacity, tint) => {
      const geo = new THREE.RingGeometry(r - w, r, 32, 1, -arc / 2, arc);
      polarUV(geo, r - w, w, -arc / 2, arc);
      const map = slashTexture().clone(); // mesma imagem, deslocamento próprio (a varredura)
      map.needsUpdate = true;
      const mat = new THREE.MeshBasicMaterial({
        color: tint, map, transparent: true, opacity, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2 + tilt;
      m.rotation.z = Math.PI / 2 + roll;
      if (flip) m.scale.x = -1;
      g.add(m);
      return { m, mat, map, opacity };
    };
    const glowL = layer(width * 2.2, radius + width * 0.5, 0.35, color);
    const core = layer(width, radius, 1, color);
    const layers = [glowL, core];
    return this._addMesh(g, life, (k) => {
      const t = 1 - k;
      const sweep = Math.min(1, t / 0.35); // a ponta chega ao fim do arco no 1º terço da vida
      for (const L of layers) {
        L.map.offset.x = 1 - sweep;
        L.mat.opacity = L.opacity * (t < 0.35 ? 1 : k / 0.65);
        L.m.scale.setScalar(1 + t * 0.18);
        if (flip) L.m.scale.x *= -1;
      }
    });
  }

  ring(pos, o = {}) {
    const { color = 0xffffff, radius = 1.5, life = 0.4, vertical = false, yaw = 0, inner = 0.7, opacity = 0.9 } = o;
    const geo = new THREE.RingGeometry(inner, 1, 40);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(pos);
    if (vertical) m.rotation.set(0, yaw, 0);
    else m.rotation.x = -Math.PI / 2;
    return this._addMesh(m, life, (k) => {
      const s = radius * (0.2 + (1 - k) * 0.8);
      m.scale.set(s, s, s);
      mat.opacity = opacity * k;
    });
  }

  tracer(from, to, o = {}) {
    const { color = 0xffee99, life = 0.08, width = 0.05 } = o;
    const len = from.distanceTo(to);
    const geo = new THREE.CylinderGeometry(width, width, len, 5, 1, true);
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 0, len / 2);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(from);
    m.lookAt(to);
    return this._addMesh(m, life, (k) => { mat.opacity = k; });
  }

  // clarão; tex: textura de public/fx/ ('star', 'burst', 'fire', 'flare'…) no lugar do brilho redondo; grow: cresce
  // enquanto some (estouros de explosão)
  flash(pos, o = {}) {
    const { color = 0xffffff, size = 1, life = 0.08, tex = null, grow = 0, blending = THREE.AdditiveBlending } = o;
    const mat = new THREE.SpriteMaterial({ color, transparent: true, blending, depthWrite: false, map: tex ? fxTexture(tex) : glowTexture() });
    if (tex) mat.rotation = localRandom() * Math.PI * 2;
    const s = new THREE.Sprite(mat);
    s.position.copy(pos);
    s.scale.setScalar(size);
    return this._addMesh(s, life, (k) => {
      mat.opacity = k;
      s.scale.setScalar(grow ? size * (1 + grow * (1 - k)) : size * (0.6 + k * 0.4));
    });
  }

  // ---------------------------------------------------------------- V2
  // Corrente física entre dois pontos dinâmicos (Injustiça). handle.stop() remove.
  chain(fromFn, toFn, o = {}) {
    // corrente de metal comum (aço cinza)
    // o.rope: corda de fibra (segmentos cilíndricos marrons) em vez de elos de aço
    // o.thick: espessura da corda; o.twist/o.turns/o.phase: o fio gira em hélice em volta do eixo (cordas trançadas)
    const { links = 22, color = o.rope ? 0x8a6a44 : 0x9a9ea6, glow = o.rope ? 0x1a1208 : 0x2a2c30 } = o;
    const geo = o.rope ? new THREE.CylinderGeometry(o.thick ?? 0.016, o.thick ?? 0.016, 1, 6).rotateX(Math.PI / 2) : new THREE.TorusGeometry(0.045, 0.014, 5, 8);
    const mat = new THREE.MeshToonMaterial({ color, emissive: glow, emissiveIntensity: 0.3 });
    const mesh = new THREE.InstancedMesh(geo, mat, links);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    const h = { mesh, fromFn, toFn, links, alive: true, sag: o.sag ?? 0.25, rope: !!o.rope, twist: o.twist || 0, turns: o.turns ?? 5, phase: o.phase || 0 };
    h.stop = () => {
      h.alive = false;
      this.scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    };
    this.chains = this.chains || new Set();
    this.chains.add(h);
    this._updateChain(h);
    return h;
  }

  // A LÍNGUA DE CARNE que estica (o Quibungo; dono, 2026-11-21: "era pra lingua do modelo dele esticar e atacar e nao
  // aparecer uma nova"): um tubo redondo com o MESMO material da língua do modelo, que nasce da raiz dela (rootFn →
  // { pos, dir }: o ponto e a direção em que a língua sai do corpo), sobe um pouco nessa direção, faz o arco e afina
  // até a ponta em toFn. O chamador esconde a língua enrolada enquanto este tubo existe. Mesmo contrato da chain():
  // devolve { stop, fromFn, toFn } (fromFn/toFn podem ser trocados no meio, como no puxão).
  fleshTongue(rootFn, toFn, o = {}) {
    const SEG = 28;
    const RAD = 8;
    const r0 = o.radius ?? 0.09;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array((SEG + 1) * RAD * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const idx = [];
    for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) {
      const a = i * RAD + j, b = i * RAD + ((j + 1) % RAD), c = a + RAD, d = b + RAD;
      idx.push(a, c, b, b, c, d);
    }
    geo.setIndex(idx);
    const own = !o.material;
    const mat = o.material || new THREE.MeshToonMaterial({ color: o.color ?? 0xb01828 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
    const h = { mesh, alive: true, toFn };
    h.fromFn = () => rootFn().pos;
    const P = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    h.update = () => {
      const R = rootFn();
      const b = h.toFn();
      if (!R || !b) return;
      const a = R.pos;
      const len = a.distanceTo(b);
      // sai da raiz na direção da língua (para cima/trás), faz o arco e chega na ponta
      curve.v0.copy(a);
      curve.v1.copy(a).addScaledVector(R.dir, Math.min(1.1, 0.25 + len * 0.22));
      curve.v2.lerpVectors(a, b, 0.7).add(new THREE.Vector3(0, Math.min(0.6, len * 0.08), 0));
      curve.v3.copy(b);
      for (let i = 0; i <= SEG; i++) {
        const t = i / SEG;
        curve.getPoint(t, P);
        curve.getTangent(t, T);
        N.crossVectors(T, UP);
        if (N.lengthSq() < 1e-6) N.set(1, 0, 0);
        N.normalize();
        B.crossVectors(N, T).normalize();
        const r = Math.max(0.012, r0 * (1 - 0.8 * Math.pow(t, 1.3))); // afina como a do modelo
        for (let j = 0; j < RAD; j++) {
          const ang = (j / RAD) * Math.PI * 2;
          const k = (i * RAD + j) * 3;
          pos[k] = P.x + (N.x * Math.cos(ang) + B.x * Math.sin(ang)) * r;
          pos[k + 1] = P.y + (N.y * Math.cos(ang) + B.y * Math.sin(ang)) * r;
          pos[k + 2] = P.z + (N.z * Math.cos(ang) + B.z * Math.sin(ang)) * r;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    };
    h.stop = () => {
      if (!h.alive) return;
      h.alive = false;
      this.scene.remove(mesh);
      geo.dispose();
      if (own) mat.dispose();
    };
    this.chains = this.chains || new Set();
    this.chains.add(h);
    h.update();
    return h;
  }

  _updateChain(h) {
    const a = h.fromFn();
    const b = h.toFn();
    if (!a || !b) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const up = new THREE.Vector3(0, 0, 1);
    const fwd = dir.clone().normalize();
    // hélice: base perpendicular ao eixo
    const sideV = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0));
    if (sideV.lengthSq() < 1e-6) sideV.set(1, 0, 0);
    sideV.normalize();
    const upV = new THREE.Vector3().crossVectors(sideV, fwd);
    const at = (t) => {
      const p = new THREE.Vector3().lerpVectors(a, b, t);
      p.y -= Math.sin(t * Math.PI) * h.sag * Math.min(1, len / 6);
      if (h.twist) {
        const ang = h.phase + t * h.turns * Math.PI * 2;
        p.addScaledVector(sideV, Math.cos(ang) * h.twist).addScaledVector(upV, Math.sin(ang) * h.twist);
      }
      return p;
    };
    for (let i = 0; i < h.links; i++) {
      const t = (i + 0.5) / h.links;
      const p = at(t);
      q.setFromUnitVectors(up, fwd);
      if (h.rope) {
        // cada pedaço da corda acompanha a curva (de um ponto da barriga ao próximo)
        const t2 = Math.min(1, (i + 1.5) / h.links);
        const p2 = at(t2);
        const seg = p2.clone().sub(p);
        const sl = seg.length();
        q.setFromUnitVectors(up, sl > 1e-4 ? seg.normalize() : fwd);
        m.compose(p, q, new THREE.Vector3(1, 1, Math.max(len / h.links, sl) * 1.2));
      } else {
        if (i % 2) q.multiply(new THREE.Quaternion().setFromAxisAngle(up, Math.PI / 2));
        m.compose(p, q, new THREE.Vector3(1, 1, 1));
      }
      h.mesh.setMatrixAt(i, m);
    }
    h.mesh.instanceMatrix.needsUpdate = true;
  }

  // Marca de corte presa a uma parte do corpo (some aos poucos)
  cutMark(parent, o = {}) {
    const { color = 0xff1030, size = 0.28, life = 1.6, offset = new THREE.Vector3(0, -0.1, 0.12), rot = localRandom() * Math.PI } = o;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, 0.035), mat);
    m.position.copy(offset);
    m.rotation.set(0, 0, rot);
    parent.add(m);
    const fx = { obj: m, life, maxLife: life, update: (k) => { mat.opacity = Math.min(1, k * 2); m.scale.x = Math.min(1, (1 - k) * 12 + 0.2); }, parent };
    this.meshes.push(fx);
    return m;
  }

  // Poço de sombra no chão (Joui; o.rim muda a cor da borda — dourada na Magistrada, verde no Estrangeiro)
  shadowDisc(pos, o = {}) {
    const { radius = 1.1, life = 0.6, grow = true, rim: rimColor = 0xd01830 } = o;
    const mat = new THREE.MeshBasicMaterial({ color: 0x050307, transparent: true, opacity: 0.85, depthWrite: false });
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 32), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, 0.03, pos.z);
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), new THREE.MeshBasicMaterial({ color: rimColor, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.add(rim);
    return this._addMesh(m, life, (k) => {
      const s = radius * (grow ? Math.min(1, (1 - k) * 4) : 1) * (k < 0.25 ? k * 4 : 1);
      m.scale.setScalar(Math.max(0.01, s));
      mat.opacity = 0.85 * Math.min(1, k * 3);
      rim.material.opacity = 0.7 * Math.min(1, k * 3);
    });
  }

  // Distorção paranormal: anéis verticais + núcleo escuro
  distort(pos, o = {}) {
    const { color = 0xeae6ff, radius = 1.8, life = 0.4 } = o;
    for (let i = 0; i < 3; i++) {
      this.ring(pos, { color, radius: radius * (0.6 + i * 0.3), life: life * (0.7 + i * 0.2), vertical: true, yaw: (i * Math.PI) / 3, inner: 0.9 });
    }
    const mat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false });
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), mat);
    s.position.copy(pos);
    this._addMesh(s, life * 0.6, (k) => { s.scale.setScalar(0.4 + (1 - k) * radius); mat.opacity = 0.55 * k; });
  }

  // Raio irregular (eletricidade paranormal)
  lightning(a, b, o = {}) {
    const { color = 0xff3040, life = 0.12, segments = 7, jitter = 0.18 } = o;
    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const p = new THREE.Vector3().lerpVectors(a, b, i / segments);
      if (i > 0 && i < segments) p.add(new THREE.Vector3((localRandom() - 0.5) * jitter * 2, (localRandom() - 0.5) * jitter * 2, (localRandom() - 0.5) * jitter * 2));
      pts.push(p);
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const line = new THREE.Line(g, mat);
    return this._addMesh(line, life, (k) => { mat.opacity = k; });
  }

  // Runas orbitando um ponto (Rebirth). handle.stop() remove.
  runes(followFn, o = {}) {
    const { color = 0xff2a3d, count = 5, radius = 0.45, size = 0.2, shape = 'rune' } = o;
    const group = new THREE.Group();
    const tex = shape === 'skull' ? skullTexture() : runeTexture();
    for (let i = 0; i < count; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      s.scale.setScalar(size);
      s.userData.a = (i / count) * Math.PI * 2;
      group.add(s);
    }
    this.scene.add(group);
    const h = { group, followFn, radius, alive: true, t: 0 };
    h.stop = () => { h.alive = false; this.scene.remove(group); };
    this.runeSets = this.runeSets || new Set();
    this.runeSets.add(h);
    return h;
  }

  // Efeito da biblioteca pelo nome (FX_HIT_SMALL, FX_BLOCK, ... — ver fx/library.js)
  play(name, pos, o = {}) {
    const f = FX_LIBRARY[name];
    if (!f) { console.warn('efeito desconhecido:', name); return; }
    f(this, pos, o);
  }

  // Impacto padrão: faíscas + clarão + anel.
  impact(pos, color = 0xffffff, strength = 1) {
    this.play('FX_HIT_SMALL', pos, { color, scale: strength });
  }

  update(dt) {
    for (const e of this.emitters) {
      if (!e.alive) { this.emitters.delete(e); continue; }
      if (e.until && e.until()) { this.emitters.delete(e); continue; }
      e.acc += dt * e.rate;
      const p = e.follow();
      while (e.acc >= 1) {
        e.acc -= 1;
        if (p && e.visible !== false) {
          this.burst(p, { count: 1, ...e.particle });
        }
      }
    }
    this.glow.update(dt);
    this.smoke.update(dt);
    this.debris.update(dt);
    this.spark.update(dt);
    this.wounds.update(dt);
    if (this.chains) for (const h of this.chains) { if (!h.alive) this.chains.delete(h); else if (h.update) h.update(); else this._updateChain(h); }
    if (this.runeSets) {
      for (const h of this.runeSets) {
        if (!h.alive) { this.runeSets.delete(h); continue; }
        h.t += dt;
        const c = h.followFn();
        if (!c) continue;
        h.group.children.forEach((s, i) => {
          const a = s.userData.a + h.t * 2.2;
          s.position.set(c.x + Math.cos(a) * h.radius, c.y + Math.sin(h.t * 3 + i) * 0.12, c.z + Math.sin(a) * h.radius);
          s.material.rotation = h.t * 2 + i;
        });
      }
    }
    for (let i = this.meshes.length - 1; i >= 0; i--) {
      const fx = this.meshes[i];
      fx.life -= dt;
      const k = Math.max(0, fx.life / fx.maxLife);
      fx.update && fx.update(k, dt);
      if (fx.life <= 0) {
        (fx.parent || this.scene).remove(fx.obj);
        fx.obj.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
        this.meshes.splice(i, 1);
      }
    }
  }

  clear() {
    this.glow.clear();
    this.smoke.clear();
    this.debris.clear();
    this.spark.clear();
    this.wounds.clear();
    for (const fx of this.meshes) (fx.parent || this.scene).remove(fx.obj);
    this.meshes.length = 0;
    this.emitters.clear();
    if (this.chains) for (const h of [...this.chains]) h.stop();
    if (this.runeSets) for (const h of [...this.runeSets]) h.stop();
  }
}

let _skullTex = null;
// caveirinha de energia (Rebirth)
export function skullTexture() {
  if (_skullTex) return _skullTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.shadowColor = '#fff';
  g.shadowBlur = 8;
  g.beginPath(); g.ellipse(32, 26, 18, 17, 0, 0, Math.PI * 2); g.fill();
  g.fillRect(22, 36, 20, 12);
  g.globalCompositeOperation = 'destination-out';
  g.shadowBlur = 0;
  g.beginPath(); g.ellipse(25, 27, 5, 6, 0, 0, Math.PI * 2); g.ellipse(39, 27, 5, 6, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(32, 33); g.lineTo(29, 39); g.lineTo(35, 39); g.fill();
  for (let i = 0; i < 4; i++) g.fillRect(24 + i * 5, 43, 2, 6);
  _skullTex = new THREE.CanvasTexture(c);
  return _skullTex;
}

let _runeTex = null;
function runeTexture() {
  if (_runeTex) return _runeTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.strokeStyle = '#fff';
  g.lineWidth = 4;
  g.shadowColor = '#fff';
  g.shadowBlur = 6;
  g.beginPath();
  g.moveTo(32, 8); g.lineTo(32, 56); g.moveTo(32, 20); g.lineTo(50, 34); g.moveTo(32, 30); g.lineTo(14, 44);
  g.arc(32, 32, 24, 0, Math.PI * 2);
  g.stroke();
  _runeTex = new THREE.CanvasTexture(c);
  return _runeTex;
}

// UV polar num RingGeometry: u = ao longo do arco (0 cauda → 1 ponta), v = de dentro (0) para fora (1)
function polarUV(geo, inner, width, start, length) {
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    let a = Math.atan2(y, x) - start;
    while (a < 0) a += Math.PI * 2;
    uv.setXY(i, Math.min(1, a / length), (Math.hypot(x, y) - inner) / width);
  }
  uv.needsUpdate = true;
}

// textura do corte: transparente na cauda, forte na ponta; borda externa quase branca, interna some
let _slashTex = null;
function slashTexture() {
  if (_slashTex) return _slashTex;
  const W = 128;
  const H = 32;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const v = 1 - y / (H - 1); // canvas: y=0 em cima = v 1 (borda externa)
    const edge = Math.pow(v, 2.2); // forte na borda externa
    const core = Math.pow(Math.max(0, (v - 0.72) / 0.28), 3); // filete branco na borda
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1);
      const along = u < 0.92 ? Math.pow(u / 0.92, 1.6) : 1 - (u - 0.92) / 0.08 * 0.6; // cauda → ponta (arredondada)
      const a = Math.min(1, along * (edge * 0.9 + core * 0.6));
      const w = Math.min(1, core * along * 1.4); // branco quente
      const i = (y * W + x) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 255;
      img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(a * 255);
      // o branco quente vira cor clara quando misturado com a cor do material (aditivo)
      if (w > 0) img.data[i + 3] = Math.round(Math.min(1, a + w * 0.4) * 255);
      // colunas das pontas transparentes: na varredura o trecho "depois da ponta" (clamp) fica invisível
      if (x === 0 || x === W - 1) img.data[i + 3] = 0;
    }
  }
  g.putImageData(img, 0, 0);
  _slashTex = new THREE.CanvasTexture(c);
  _slashTex.wrapS = THREE.ClampToEdgeWrapping;
  return _slashTex;
}

let _glowTex = null;
export function glowTexture() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.3, 'rgba(255,255,255,0.6)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  _glowTex = new THREE.CanvasTexture(c);
  return _glowTex;
}

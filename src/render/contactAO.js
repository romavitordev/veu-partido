// SOMBRA DE CONTATO PRÓPRIA (2026-12-22, atualização de desempenho). O GTAOPass do Three redesenhava a cena para ter as
// normais e fazia ~100 leituras por ponto: 4 a 5 ms numa GTX 1660 Super, mais que todo o resto do quadro. Esta lê a
// profundidade que a cena já escreveu, em meia resolução: 8 amostras num espiral girado por ponto (obscurância escalável)
// e um borrão que não atravessa as bordas. Quem multiplica a imagem é o passe da TELA (render/postfx.js), sem cópia extra.
// Efeitos transparentes não escrevem profundidade: não ganham halo. O contorno preto fica junto do corpo dele.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

export const AO = { radius: 0.62, bias: 0.02, intensity: 1.15, samples: 8, resolution: 0.5 };

const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const COMMON = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec2 px;`;

const aoShader = () => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, vertexShader,
  defines: { N: AO.samples },
  uniforms: {
    tDepth: { value: null }, px: { value: new THREE.Vector2() }, inv: { value: new THREE.Vector4() },
    nf: { value: new THREE.Vector2() }, scale: { value: 1 }, radius: { value: AO.radius }, bias: { value: AO.bias }, intensity: { value: AO.intensity },
  },
  fragmentShader: `${COMMON}
  uniform highp sampler2D tDepth;
  uniform vec4 inv;      // (x, y do alto da tela) / z, e o centro (câmera com deslocamento)
  uniform vec2 nf;       // perto, longe
  uniform float scale;   // pontos por metro a 1 m
  uniform float radius;
  uniform float bias;
  uniform float intensity;
  float viewZ(vec2 uv) { float d = textureLod(tDepth, uv, 0.0).x; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }
  vec3 pos(vec2 uv) { float z = viewZ(uv); return vec3(((uv * 2.0 - 1.0) + inv.zw) * inv.xy * z, -z); }
  void main() {
    vec3 P = pos(vUv);
    float z = -P.z;
    if (z > nf.y * 0.9 || z > 45.0) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; } // céu e fundo: nada
    // a normal pelo vizinho mais perto em cada eixo (não dobra a quina)
    vec3 r = pos(vUv + vec2(px.x, 0.0)) - P, l = P - pos(vUv - vec2(px.x, 0.0));
    vec3 u = pos(vUv + vec2(0.0, px.y)) - P, d = P - pos(vUv - vec2(0.0, px.y));
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
    float rad = min(scale * radius / z, 90.0);
    if (rad < 1.5) { gl_FragColor = vec4(1.0, z / 45.0, 0.0, 1.0); return; }
    float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
    float r2 = radius * radius, sum = 0.0;
    for (int i = 0; i < N; i++) {
      float k = (float(i) + 0.5) / float(N);
      float a = k * 6.2831853 * 3.0 + spin;
      vec3 v = pos(vUv + vec2(cos(a), sin(a)) * k * rad * px) - P;
      float vv = dot(v, v);
      float f = max(r2 - vv, 0.0);
      sum += f * f * f * max((dot(v, n) - bias) / (vv + 0.01), 0.0);
    }
    float ao = max(0.0, 1.0 - sum * intensity * 5.0 / (r2 * r2 * radius * float(N)));
    ao = mix(ao, 1.0, smoothstep(30.0, 45.0, z)); // some devagar ao longe
    gl_FragColor = vec4(ao, min(z / 45.0, 1.0), 0.0, 1.0);
  }`,
});

const blurShader = () => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, vertexShader,
  uniforms: { tAO: { value: null }, px: { value: new THREE.Vector2() } },
  fragmentShader: `${COMMON}
  uniform sampler2D tAO;
  void main() {
    vec2 c = textureLod(tAO, vUv, 0.0).rg;
    float s = c.r, w = 1.0;
    for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) {
      vec2 q = textureLod(tAO, vUv + (vec2(float(x), float(y)) - 0.5) * 1.5 * px, 0.0).rg;
      float k = max(0.0, 1.0 - abs(q.g - c.g) * 90.0);
      s += q.r * k; w += k;
    }
    gl_FragColor = vec4(vec3(s / w), 1.0);
  }`,
});

export class ContactAO {
  constructor() {
    const o = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.raw = new THREE.WebGLRenderTarget(4, 4, o);
    this.out = new THREE.WebGLRenderTarget(4, 4, o);
    this.ao = aoShader();
    this.blur = blurShader();
    this.quad = new FullScreenQuad(this.ao);
  }

  get texture() { return this.out.texture; }

  setSize(w, h) { // em pontos de verdade da tela
    w = Math.max(2, Math.round(w * AO.resolution));
    h = Math.max(2, Math.round(h * AO.resolution));
    this.raw.setSize(w, h);
    this.out.setSize(w, h);
    this.ao.uniforms.px.value.set(1 / w, 1 / h);
    this.blur.uniforms.px.value.set(1 / w, 1 / h);
  }

  render(renderer, camera, depth) {
    const u = this.ao.uniforms;
    const p = camera.projectionMatrix.elements;
    u.tDepth.value = depth;
    u.inv.value.set(1 / p[0], 1 / p[5], p[8], p[9]);
    u.nf.value.set(camera.near, camera.far);
    u.scale.value = p[5] * this.raw.height * 0.5;
    this.quad.material = this.ao;
    renderer.setRenderTarget(this.raw);
    this.quad.render(renderer);
    this.blur.uniforms.tAO.value = this.raw.texture;
    this.quad.material = this.blur;
    renderer.setRenderTarget(this.out);
    this.quad.render(renderer);
  }

  dispose() { this.raw.dispose(); this.out.dispose(); this.ao.dispose(); this.blur.dispose(); this.quad.dispose(); }
}

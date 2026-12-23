// A VISTA DE QUEM LEVA O SÍMBOLO (dono, 2026-12-23: "o player que está com o símbolo deve ficar com a tela diferente toda
// esbranquiçada, como se estivesse cego, mas baús, itens e mobs têm um contorno"). Vale do Labirinto ao fim da Caverna.
// A névoa do cenário vira branca e fecha perto só enquanto a vista do portador é desenhada; por cima, um contorno por tipo:
// criaturas em vermelho, baús em ocre, itens em verde e o grupo em azul. Quem não leva a marca enxerga normalmente, na tela
// dividida e em rede. Só desenho: nada aqui entra na simulação. PROPOSTA: os números e as cores.
import * as THREE from 'three';

export const SIGHT = { density: 0.135, color: 0xe4e6e1, reach: 30, ease: 1.6, scale: 0.75 };
// cada tipo tem a sua camada e a sua cor pura na máscara; o tom final está no shader
const KINDS = { mob: [21, 0xff0000], chest: [22, 0x00ff00], item: [23, 0x0000ff], friend: [24, 0xffff00] };

const QUAD = {
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D mask; uniform vec2 px; uniform float k; uniform float t; varying vec2 vUv;
    vec3 ink(vec3 c) {
      if (c.r > 0.5 && c.g > 0.5) return vec3(0.10, 0.30, 0.62);
      if (c.r > 0.5) return vec3(0.62, 0.04, 0.07);
      if (c.g > 0.5) return vec3(0.62, 0.36, 0.0);
      return vec3(0.0, 0.42, 0.24);
    }
    void main() {
      vec4 mid = texture2D(mask, vUv);
      vec3 near = vec3(0.0); float hit = 0.0;
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 0.5236;
        vec4 s = texture2D(mask, vUv + vec2(cos(a), sin(a)) * px * (i % 2 == 0 ? 1.7 : 1.0));
        near = max(near, s.rgb); hit = max(hit, s.a);
      }
      float line = hit * (1.0 - step(0.5, mid.a));
      // o branco come as bordas da vista, respirando devagar
      float r = length((vUv - 0.5) * vec2(1.05, 1.2));
      float veil = smoothstep(0.2, 0.68, r + 0.02 * sin(t * 1.3)) * 0.86 + 0.07;
      vec3 white = vec3(0.90, 0.91, 0.89);
      float a = max(veil, line);
      gl_FragColor = vec4(mix(white, ink(near), line), a * k);
    }`,
};

export class CarrierSight {
  constructor(world) {
    this.w = world;
    this.k = 0;
    this.last = 0;
    this.white = new THREE.Color(SIGHT.color);
    this.fog = new THREE.Color();
    this.bg = new THREE.Color();
    this.seen = new WeakSet();
    this.flat = Object.fromEntries(Object.entries(KINDS).map(([id, [, c]]) => [id, new THREE.MeshBasicMaterial({ color: c, fog: false, toneMapped: false })]));
    this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true });
    this.cam = new THREE.PerspectiveCamera();
    this.mat = new THREE.ShaderMaterial({ ...QUAD, uniforms: { mask: { value: this.rt.texture }, px: { value: new THREE.Vector2() }, k: { value: 0 }, t: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.quad.frustumCulled = false;
    this.overlay = new THREE.Scene();
    this.overlay.add(this.quad);
    this.flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.size = new THREE.Vector2();
  }

  // põe os corpos na camada do contorno (uma vez por peça; halos e brilhos transparentes ficam de fora)
  tag(root, kind) {
    if (!root || this.seen.has(root)) return;
    this.seen.add(root);
    root.traverse((o) => {
      const m = [].concat(o.material || [])[0];
      if (o.isMesh && !o.userData.isOutline && !(m?.transparent && m.opacity < 0.45)) o.layers.enable(KINDS[kind][0]);
    });
  }

  // on: esta vista é a do portador agora; bodies(): { mob, chest, item, friend } → listas de raízes; draw(): o desenho normal
  around(on, cam, wd, hg, bodies, draw) {
    const now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000), w = this.w, S = w.scene, F = S.fog;
    this.last = now;
    this.k = Math.max(0, Math.min(1, this.k + (on ? dt : -dt * 2) * SIGHT.ease));
    const k = this.k * this.k * (3 - 2 * this.k);
    if (k < 0.01 || !F?.isFogExp2) { draw(); return; }
    const dens = F.density, bg = S.background, blind = w.blind;
    this.fog.copy(F.color);
    F.color.lerp(this.white, k);
    F.density = dens + (Math.max(dens, SIGHT.density) - dens) * k;
    if (bg?.isColor) S.background = this.bg.copy(bg).lerp(this.white, k);
    w.blind = k > 0.4;
    try { draw(); } finally { F.color.copy(this.fog); F.density = dens; S.background = bg; w.blind = blind; }
    this.outline(cam, wd, hg, bodies(), k, now / 1000);
  }

  outline(cam, wd, hg, bodies, k, t) {
    const r = this.w.renderer, S = this.w.scene, pr = r.getPixelRatio() * SIGHT.scale;
    for (const kind of Object.keys(KINDS)) for (const o of bodies[kind] || []) this.tag(o, kind);
    const W = Math.max(2, Math.round(wd * pr)), H = Math.max(2, Math.round(hg * pr));
    if (this.rt.width !== W || this.rt.height !== H) this.rt.setSize(W, H);
    this.cam.copy(cam, false);
    this.cam.far = SIGHT.reach;
    this.cam.updateProjectionMatrix();
    const old = { auto: r.autoClear, bg: S.background, over: S.overrideMaterial, sh: r.shadowMap.autoUpdate, mw: S.matrixWorldAutoUpdate, a: r.getClearAlpha() };
    r.getClearColor(this.bg);
    r.shadowMap.autoUpdate = false;
    S.matrixWorldAutoUpdate = false;
    S.background = null;
    r.autoClear = false;
    r.setClearColor(0x000000, 0);
    r.setRenderTarget(this.rt);
    r.clear();
    for (const [kind, [layer]] of Object.entries(KINDS)) {
      if (!bodies[kind]?.length) continue;
      this.cam.layers.set(layer);
      S.overrideMaterial = this.flat[kind];
      r.render(S, this.cam);
    }
    S.overrideMaterial = old.over;
    S.background = old.bg;
    S.matrixWorldAutoUpdate = old.mw;
    r.setRenderTarget(null);
    r.setClearColor(this.bg, old.a);
    const U = this.mat.uniforms, thick = Math.max(1, hg * pr / 460);
    U.px.value.set(thick / W, thick / H);
    U.k.value = k;
    U.t.value = t;
    r.render(this.overlay, this.flatCam);
    r.autoClear = old.auto;
    r.shadowMap.autoUpdate = old.sh;
  }

  dispose() {
    this.rt.dispose();
    this.mat.dispose();
    this.quad.geometry.dispose();
    for (const m of Object.values(this.flat)) m.dispose();
  }
}

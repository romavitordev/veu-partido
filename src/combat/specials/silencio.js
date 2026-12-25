import * as THREE from 'three';
import { cena, cast, jointPos } from './cenaPropria.js';
import { cabo } from '../../fx/cabo.js';
import { faceClose, orbit } from '../../camera/shots.js';
import { yawTo } from '../../core/util.js';

// AARON — SILÊNCIO (a cena é PROPOSTA; o gancho, o rifle silenciado e o tiro no braço são do cânone):
//   0,00 o dedo na frente da máscara: a música abaixa e o mundo escurece;
//   0,95 o gancho sobe e ele some no cabo;
//   1,60 o alvo sozinho, procurando; as lentes acendem de um lado: um tiro mudo no braço;
//   2,65 acendem do outro lado: outro tiro mudo, na perna;
//   3,45 por cima do ombro do alvo: as lentes na frente dele, longe, piscam TRÊS vezes, cada vez mais rápido;
//   4,72 a bala chega. Nenhum som. 0,3 s depois, o estrondo;
//   5,35 ele desce do cabo, o rifle nas costas, e faz o sinal com a mão.
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const musica = (world, k) => { const a = world.audio; if (a && a.ctx && a.buses && a._duck) a._duck(k); }; // a música some e volta
const tira = (o) => { o.removeFromParent(); o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); };

// o ESCURO: um quadro por cima da imagem, mais fechado nas bordas (as lentes são desenhadas depois dele)
export function escuro(world, { fundo = 0.5 } = {}) { // fundo: o quanto escurece no meio da tela
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
    uniforms: { uK: { value: 0 }, uFecha: { value: 0 }, uFundo: { value: fundo } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0); gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'varying vec2 vP; uniform float uK; uniform float uFecha; uniform float uFundo; void main(){ float r = length(vP * vec2(0.8, 1.0)); float a = mix(uFundo, 0.97, smoothstep(mix(0.35, 0.05, uFecha), mix(1.25, 0.75, uFecha), r)); gl_FragColor = vec4(0.006, 0.008, 0.014, a * uK); }',
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  m.frustumCulled = false;
  m.renderOrder = 9990;
  world.scene.add(m);
  let k = 0, alvo = 0, fecha = 0;
  return {
    vai(v, f = 0) { alvo = v; fecha = f; },
    corta(v) { alvo = k = v; mat.uniforms.uK.value = v; },
    update(dt) { k += (alvo - k) * Math.min(1, dt * 7); mat.uniforms.uK.value = k; mat.uniforms.uFecha.value += (fecha - mat.uniforms.uFecha.value) * Math.min(1, dt * 4); },
    stop() { tira(m); },
  };
}

// as DUAS LENTES acesas no escuro: o disco com a borda viva e o halo em volta. at(pos) põe, on(k) acende de 0 a 1
function lentesNoEscuro(world) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g2 = cv.getContext('2d');
  const halo = g2.createRadialGradient(64, 64, 18, 64, 64, 64);
  halo.addColorStop(0, 'rgba(255,60,40,.75)'); halo.addColorStop(0.35, 'rgba(200,24,18,.34)'); halo.addColorStop(1, 'rgba(120,0,0,0)');
  g2.fillStyle = halo; g2.fillRect(0, 0, 128, 128);
  const disco = g2.createRadialGradient(56, 54, 2, 64, 64, 26);
  disco.addColorStop(0, '#ffd2b8'); disco.addColorStop(0.35, '#ff5a3c'); disco.addColorStop(0.85, '#d81f18'); disco.addColorStop(1, '#6a0806');
  g2.fillStyle = disco; g2.beginPath(); g2.arc(64, 64, 25, 0, 7); g2.fill();
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const mats = [-1, 1].map((s) => {
    const m = new THREE.SpriteMaterial({ map: s < 0 ? map : map.clone(), transparent: true, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0 });
    const sp = new THREE.Sprite(m);
    sp.position.x = s * 0.13;
    sp.scale.setScalar(0.42);
    sp.renderOrder = 9995;
    g.add(sp);
    return m;
  });
  world.scene.add(g);
  let k = 0, alvo = 0;
  return {
    at(p, olha) { g.position.copy(p); g.rotation.y = yawTo(p, olha); },
    on(v) { alvo = v; if (v) k = Math.max(k, 0.5); },
    get pos() { return g.position; },
    update(dt) { k += (alvo - k) * Math.min(1, dt * 16); for (const m of mats) m.opacity = k; },
    stop() { for (const s of [...g.children]) { s.removeFromParent(); s.material.map.dispose(); s.material.dispose(); } g.removeFromParent(); },
  };
}

const costas = (c, on) => { c.f.rig.showProp('rifleBack', on); c.f.rig.showProp('rifle', !on); };
// um ponto em volta do alvo, no ângulo `a` (0 = a frente dele no começo da cena)
const volta = (c, a, r, y) => V(c.opp.pos.x + Math.sin(c.y0 + a) * r, c.opp.pos.y + y, c.opp.pos.z + Math.cos(c.y0 + a) * r);
const plano = (de, para, fov, dur) => ({ dur, fov, pos: () => de.clone(), look: () => para.clone() });

function mudo(c, i, extra) { // o tiro silenciado: só o estalo seco e o risco da bala
  const from = c.olhos.pos.clone();
  c.world.fx.tracer(from, c.opp.chestPos().add(V(0, extra.y ?? 0, 0)), { color: 0xffe2c8, life: 0.09, width: 0.02 });
  c.play('silenciador', 0.8);
  c.hit(i, { sound: 'impact', fx: null, push: 0, ...extra });
  c.world.fx.burst(c.opp.chestPos().add(V(0, extra.y ?? 0, 0)), { count: 16, color: 0x9a1a16, speed: 3.4, life: 0.45, size: 0.13, gravity: 7 });
  c.olhos.on(0);
}

export const silencio = cena({
  range: 26,
  shares: [0.13, 0.13, 0.74],
  length: 6.7,
  knockback: 9,
  before(c) { const L = c.f.rig.props.lentes, era = L && L.visible; c.keep({ stop() { costas(c, true); c.f.rig.showProp('dedo', false); c.f.rig.showProp('hook', true); c.f.rig.showProp('lentes', !!era); musica(c.world, 1); if (c.chao !== undefined && !c.f.onGround) { c.f.pos.y = c.chao; c.f.onGround = true; } } }); },
  open: cast({
    time: 0.62, anim: 'aaron_shh',
    fire(c, to) { // a cápsula de fumaça estoura no pé do alvo: quem saiu a tempo escapa
      c.play('silenciador', 0.7);
      c.world.fx.tracer(jointPos(c.f, 'handL'), to, { color: 0x9aa2aa, life: 0.14, width: 0.03 });
      c.puff(to.clone().setY(c.opp.pos.y + 0.4), 0x5a6068, 26);
    },
  }),
  during(c, dt) {
    const { f, opp } = c;
    if (c.sobe) { f.pos.y += 9 * dt; f.onGround = false; }
    f.vel.set(0, 0, 0);
    if (c.sozinho) opp.yaw = c.y0 + Math.sin(c.t * 2.6) * 1.15; // procura, sem achar
    if (c.desce) { f.pos.y = Math.max(c.chao, f.pos.y - 7 * dt); if (f.pos.y === c.chao) { c.desce = false; f.onGround = true; c.play('land', 0.6); if (c.fio) { c.fio.stop(); c.fio = null; } c.anim('aaron_sinal', 1.0); } }
    if (c.fio) c.fio.update();
  },
  steps: [
    [0.02, (c) => {
      const { f, opp, world } = c;
      c.chao = f.pos.y;
      c.y0 = opp.yaw;
      if (world.cinematic) world.cinematic.mood = { vignette: 0.55, aberration: 0, tint: 0x000000, bloom: 0.12 };
      musica(world, 0.08);
      c.noite = c.keep(escuro(world));
      c.noite.vai(0.72);
      c.olhos = c.keep(lentesNoEscuro(world));
      c.anim('aaron_shh', 0.5);
      f.rig.showProp('dedo', true);
      f.rig.showProp('lentes', true);
      c.pose('stagger');
      c.shots(faceClose(f, { dur: 1.0, from: 2.35, to: 1.7, side: 0.3, height: 1.8, fov: 36 }));
      c.play('smoke', 0.4, 0.7);
    }],
    [0.92, (c) => {
      const { f, world } = c;
      const topo = f.pos.clone().add(V(0, 13, 0));
      c.anim('aaron_gancho', 0.25);
      f.rig.showProp('dedo', false);
      f.rig.showProp('hook', false);
      c.fio = cabo(world, () => jointPos(f, 'handL'), () => topo);
      c.keep({ stop() { if (c.fio) { c.fio.stop(); c.fio = null; } } });
      c.fio.sai(1);
      c.play('chainThrow', 0.5, 1.4);
      const lado = V(Math.cos(f.yaw), 0, -Math.sin(f.yaw)), F = V(Math.sin(f.yaw), 0, Math.cos(f.yaw));
      const cam = f.pos.clone().addScaledVector(F, 2.9).addScaledVector(lado, 1.1).add(V(0, 0.5, 0));
      c.shots({ dur: 0.75, fov: 52, pos: () => cam.clone(), look: () => V(f.pos.x, Math.min(f.pos.y, c.chao + 3.4) + 1.2, f.pos.z) });
    }],
    [1.14, (c) => { c.sobe = true; c.anim('aaron_voa', 0.5); c.play('chainPull', 0.5, 1.7); }],
    [1.62, (c) => {
      c.sobe = false;
      c.f.setVisible(false);
      if (c.fio) c.fio.obj.visible = false;
      c.sozinho = true;
      c.pose('idle');
      c.noite.vai(0.84, 0.5);
      c.play('heartbeat', 0.8);
      c.shots(orbit(c.opp, { dur: 2.0, radius: 5.2, a0: 0.75, a1: 0.1, height: 3.4, lookH: 0.9, fov: 46 }));
      c.olhos.at(volta(c, 1.75, 4.6, 2.5), c.opp.pos);
    }],
    [2.02, (c) => c.olhos.on(1)],
    [2.3, (c) => mudo(c, 0, { pose: 'hit', y: 0.12 })],
    [2.42, (c) => c.olhos.at(volta(c, -2.0, 4.8, 3.1), c.opp.pos)],
    [2.66, (c) => { c.play('heartbeat', 0.9, 1.05); c.olhos.on(1); c.shots(orbit(c.opp, { dur: 1.1, radius: 4.8, a0: -0.9, a1: -0.35, height: 1.1, lookH: 1.0, fov: 46 })); }],
    [2.98, (c) => { c.sozinho = false; mudo(c, 1, { pose: 'forced_kneel', y: -0.75, shake: 0.12 }); }],
    [3.5, (c) => { // por cima do ombro do alvo ajoelhado
      const { opp } = c;
      opp.yaw = c.y0;
      const olho = volta(c, 0, 7.2, 1.62);
      c.olhos.at(olho, opp.pos);
      c.noite.vai(0.93, 1);
      c.shots(plano(volta(c, Math.PI - 0.42, 2.3, 1.55), olho.clone().add(V(0, -0.35, 0)), 40, 1.25));
    }],
    ...[[3.62, 0.17], [3.98, 0.15], [4.28, 0.12]].flatMap(([t, d], i) => [
      [t, (c) => { c.olhos.on(1); c.play('heartbeat', 1, 1 + i * 0.12); }],
      [t + d, (c) => c.olhos.on(0)],
    ]),
    [4.52, (c) => c.olhos.on(1)],
    [4.72, (c) => { // a bala chega antes do som
      const { opp, world } = c;
      const de = c.olhos.pos.clone();
      c.olhos.on(0);
      c.noite.corta(0.35);
      world.fx.tracer(de, opp.chestPos(), { color: 0xffffff, life: 0.16, width: 0.05 });
      world.fx.flash(opp.chestPos(), { color: 0xfff0e0, size: 2.6, life: 0.12 });
      c.hit(2, { sound: null, fx: { kind: 'smash', big: true }, pose: 'launched', scale: 2.4, push: 0, shake: 0.5 });
      c.shots(orbit(opp, { dur: 0.75, radius: 4.4, a0: 1.5, a1: 1.25, height: 1.3, lookH: 1.1, fov: 48 }));
    }],
    [5.02, (c) => { c.play('sniper', 1, 0.72); c.play('explosion', 0.35, 0.6); c.world.cameraRig.shake(0.7, 0.45); c.noite.vai(0); musica(c.world, 1); }],
    [5.4, (c) => {
      const { f, opp } = c;
      f.yaw = yawTo(f.pos, opp.pos);
      f.pos.y = c.chao + 2.4;
      f.setVisible(true);
      if (c.fio) c.fio.obj.visible = true;
      c.desce = true;
      c.anim('aaron_pendura');
      c.shots(faceClose(f, { dur: 1.3, from: 3.6, to: 2.7, side: 0.5, height: 1.62, fov: 42 }));
    }],
  ],
});

import * as THREE from 'three';
import { cena, cast, rush, zone, jointPos, floorAt } from './cenaPropria.js';
import { escuro } from './silencio.js';
import { cabo } from '../../fx/cabo.js';
import { facaSam } from '../../models/espiasProps.js';
import { buildModel } from '../../models/index.js';
import { Animator } from '../../anim/Animator.js';
import { faceClose, orbit, twoShot } from '../../camera/shots.js';
import { yawTo, smooth } from '../../core/util.js';
import alexiaDef from '../../characters/alexia.js';
import samanthaDef from '../../characters/samantha.js';

// OS ESPECIAIS DAS TRÊS ESPIÃS e da CLARISSA DE CALAMIDADE (as cenas são PROPOSTA; pistolas, Uzis, a faca da Sam e o casaco do Tristan são do cânone).
//   ENTRADA SEM CONVITE (Clarissa): desce do teto de cabeça para baixo, atira girando, pousa nos ombros dele e põe os óculos antes da explosão
//   TUDO NO PAPEL (Alexia): a arena vira a planta; ela risca o caminho e ele anda por cima do risco até o X
//   TRÊS RISCOS (Samantha): sem luz, só o verde do colete, em três lugares; a faca volta para a mão pelo cabo
//   VOCÊ TIROU TUDO DE MIM (Calamidade): larga o casaco; as duas amigas batem com ela, só que são luz
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const VERMELHO = 0xff4a3c, AMARELO = 0xffb02e, VERDE = 0x3dffa8;
const frente = (yaw) => V(Math.sin(yaw), 0, Math.cos(yaw));
const direita = (yaw) => V(Math.cos(yaw), 0, -Math.sin(yaw));
const entre = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const volta = (c, a, r, y = 0) => V(c.opp.pos.x + Math.sin(c.y0 + a) * r, c.opp.pos.y + y, c.opp.pos.z + Math.cos(c.y0 + a) * r); // 0 = a frente dele
const corta = (c, s) => c.shots({ ...s, cut: true }); // troca de plano seca, sem deslizar do anterior
const plano = (de, para, fov, dur) => ({ dur, fov, pos: () => de.clone(), look: () => para.clone() });
const limpa = (o) => { o.removeFromParent(); o.traverse((m) => { if (m.geometry) m.geometry.dispose(); for (const x of [].concat(m.material || [])) { if (x.map) x.map.dispose(); x.dispose(); } }); };

// as peças do modelo mudam na cena e voltam como estavam no fim (o despertar também mexe nos óculos)
function guarda(c, pecas) {
  const era = pecas.map((n) => [n, !!(c.f.rig.props[n] && c.f.rig.props[n].visible)]);
  c.keep({ stop() { for (const [n, v] of era) c.f.rig.showProp(n, v); } });
}
const mostra = (c, liga, ...some) => { for (const n of [].concat(liga || [])) c.f.rig.showProp(n, true); for (const n of some) c.f.rig.showProp(n, false); };

// o disparo só da cena: o clarão no cano e o risco da bala até o ponto
function tiro(c, peca, ate, { som = 'pistolaSilenciada', vol = 0.6, cor = 0xffe2c0 } = {}) {
  const g = c.f.rig.props[peca], de = (g && g.userData.muzzle ? g.userData.muzzle : c.f.rig.sockets.handR).getWorldPosition(V());
  c.world.fx.tracer(de, ate, { color: cor, life: 0.08, width: 0.018 });
  c.world.fx.flash(de, { color: 0xffd9a0, size: 0.55, life: 0.05 });
  c.play(som, vol, 0.95 + (c.n = (c.n || 0) + 1) % 3 * 0.05);
}

// ================================================================ CLARISSA — ENTRADA SEM CONVITE
const pe = (f) => (f.rig.root.getObjectByName('footL') || f.rig.joints.kL).getWorldPosition(V());
export const entradaSemConvite = cena({
  range: 11,
  shares: [...Array(8).fill(0.045), 0.1, 0.54],
  length: 6.5,
  knockback: 8,
  before(c) {
    guarda(c, ['pistolaR', 'pistolaL', 'oculos', 'oculosRosto', 'chamador']);
    c.keep({ stop() { if (c.fio) { c.fio.stop(); c.fio = null; } if (c.chao !== undefined) { c.f.pos.y = c.chao; c.f.onGround = true; } } });
  },
  open: (c) => { // sobe na fumaça e a sombra dela marca o chão: quem sair do círculo escapa
    const passo = zone({ time: 0.9, radius: 2.3, anim: 'espia_chama', mark: (x) => { x.puff(x.f.chestPos(), 0x24222a, 22); x.play('chainThrow', 0.5, 1.5); } })(c);
    let t = 0;
    return (dt) => { t += dt; if (t > 0.22 && c.f.visible) { c.f.setVisible(false); c.puff(c.f.chestPos(), 0x24222a, 26); c.play('chainPull', 0.5, 1.8); } const r = passo(dt); if (r) c.f.setVisible(true); return r; };
  },
  during(c, dt) {
    const { f, opp, t } = c;
    f.vel.set(0, 0, 0);
    if (c.fase === 'desce') { f.pos.y = c.chao + THREE.MathUtils.lerp(9, 1.02, 1 - (1 - entre(t, 0.02, 0.75)) ** 3); f.onGround = false; f.yaw = c.y0 + Math.PI + Math.sin(t * 2.2) * 0.1; }
    if (c.fase === 'gira') {
      const k = smooth(entre(t, 1.55, 1.85));
      f.pos.x = THREE.MathUtils.lerp(c.de.x, opp.pos.x, k); f.pos.z = THREE.MathUtils.lerp(c.de.z, opp.pos.z, k);
      f.pos.y = c.chao + THREE.MathUtils.lerp(1.02, 2.35, k) + Math.sin(t * 9) * 0.03;
      f.yaw += dt * 15 * k; f.onGround = false;
      f.anim.lookPitch = 0;
    }
    if (c.fase === 'cai') { const k = entre(t, 2.85, 3.05); f.pos.y = c.chao + THREE.MathUtils.lerp(2.35, 1.5, k * k); f.onGround = false; }
    if (c.fase === 'ombros') f.pos.set(opp.pos.x, c.chao + 1.5, opp.pos.z);
    if (c.fase === 'salta') { // o mortal para trás: pousa de costas para ele
      const k = entre(t, 3.72, 4.18);
      f.pos.lerpVectors(c.de, c.para, k); f.pos.y = c.chao + 1.5 * (1 - k) + Math.sin(k * Math.PI) * 1.1;
      f.onGround = k >= 1; f.yaw = c.y0;
      if (k >= 1) { c.fase = 'costas'; mostra(c, null, 'pistolaR'); c.play('land', 0.6); c.anim('espia_oculos', 1.3); }
    }
    if (c.fase === 'costas') f.yaw = c.y0;
    if (c.fio) c.fio.update();
    if (c.led) { const liga = Math.sin(t * t * 5.2) > 0; if (liga && !c.led.visible) c.play('tick', 0.7, 1.5); c.led.visible = liga; }
  },
  steps: [
    [0.02, (c) => {
      const { f, opp, world } = c;
      c.chao = opp.pos.y; c.y0 = opp.yaw; c.fase = 'desce';
      if (world.cinematic) world.cinematic.mood = { vignette: 0.42, aberration: 0, tint: 0x120608, bloom: 0.2 };
      const F = frente(c.y0);
      f.pos.copy(opp.pos).addScaledVector(F, 1.0); f.pos.y = c.chao + 9; f.yaw = c.y0 + Math.PI;
      c.anim('espia_cabo');
      const topo = f.pos.clone().add(V(0, 9, 0));
      c.topo = topo;
      c.fio = cabo(world, () => pe(f), () => topo, { garra: false });
      c.fio.sai(1);
      c.pose('idle');
      c.play('chainThrow', 0.45, 1.6);
      const L = direita(c.y0);
      const cam = opp.pos.clone().addScaledVector(L, 2.5).addScaledVector(F, 0.9).add(V(0, 0.75, 0));
      corta(c, { dur: 0.85, fov: 50, pos: () => cam.clone(), look: () => V(opp.pos.x + F.x * 0.4, c.chao + 1.75, opp.pos.z + F.z * 0.4) });
    }],
    [0.86, (c) => { // cara a cara, ela de ponta-cabeça
      const F = frente(c.y0), L = direita(c.y0), m = c.opp.pos.clone().addScaledVector(F, 0.62).add(V(0, 1.55, 0));
      corta(c, { dur: 0.75, fov: 40, pos: () => m.clone().addScaledVector(F, -1.7).addScaledVector(L, 1.05).add(V(0, -0.05, 0)), look: () => m.clone().addScaledVector(F, 0.1) }); // por cima do ombro dele: o rosto dela de cabeça para baixo
      c.pose('stagger');
    }],
    [1.55, (c) => {
      c.fase = 'gira'; c.de = c.f.pos.clone(); c.topo.set(c.opp.pos.x, c.topo.y, c.opp.pos.z);
      corta(c, { dur: 1.6, fov: 54, pos: (k) => volta(c, 0.9 + k * 0.7, 5.0, 0.9), look: () => V(c.opp.pos.x, c.chao + 2.0, c.opp.pos.z) });
      c.anim('espia_cabo_tiro');
      c.mira = c.keep({ update() { c.f.anim.aimAlvo = c.opp.chestPos(c.f.anim.aimAlvo || V()); }, stop() { c.f.anim.aimAlvo = null; c.mira = null; } }); // os dois canos no alvo, embaixo dela
      c.play('chainPull', 0.4, 2);
    }],
    ...Array.from({ length: 8 }, (_, i) => [1.8 + i * 0.125, (c) => {
      const alvo = c.opp.chestPos().add(V((i % 3 - 1) * 0.12, i % 2 ? 0.1 : -0.15, 0));
      tiro(c, i % 2 ? 'pistolaL' : 'pistolaR', alvo);
      c.hit(i, { sound: 'impact', fx: null, push: 0, scale: 0.28, pose: i % 2 ? 'hit' : 'stagger' });
      c.world.fx.burst(alvo, { count: 6, color: 0xffc890, speed: 4, life: 0.2, size: 0.08 });
    }]),
    [2.85, (c) => { c.mira.update = () => {}; c.f.anim.aimAlvo = null; c.fase = 'cai'; if (c.fio) { c.fio.stop(); c.fio = null; } c.f.yaw = c.y0; c.anim('espia_ombros', 0.8); c.f.pos.x = c.opp.pos.x; c.f.pos.z = c.opp.pos.z; c.play('swing', 0.6, 0.8); }],
    [3.05, (c) => {
      c.fase = 'ombros';
      c.hit(8, { sound: 'heavyPunch', fx: { kind: 'punch' }, push: 0, pose: 'forced_kneel' });
      c.pose('stagger');
      corta(c, { dur: 0.9, fov: 48, pos: () => volta(c, 0.55, 4.0, 1.2), look: () => V(c.opp.pos.x, c.chao + 1.95, c.opp.pos.z) });
      // a carga: uma caixinha com a luz vermelha presa nas costas dele
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1c, toneMapped: false }));
      c.world.scene.add(led);
      c.led = led;
      c.keep({ update() { const p = c.opp.chestPos(), F = frente(c.opp.yaw); led.position.copy(p).addScaledVector(F, 0.2).add(V(0, 0.12, 0)); }, stop() { limpa(led); c.led = null; } });
      c.play('armed', 0.6);
    }],
    [3.72, (c) => {
      c.fase = 'salta'; c.de = c.f.pos.clone(); c.para = volta(c, 0, 3.4); c.para.y = c.chao;
      c.anim('espia_mortal', 0.46);
      c.play('swing', 0.6, 1.2);
      c.pose('stagger');
      const cam = volta(c, 0.1, 6.0, 1.42), olha = volta(c, 0.03, 2.6, 1.42);
      corta(c, plano(cam, olha, 40, 2.1));
    }],
    [4.72, (c) => { mostra(c, 'oculosRosto', 'oculos'); c.play('tick', 0.5, 2); }],
    [5.3, (c) => {
      const { opp, world } = c, p = opp.chestPos();
      if (c.led) c.led.scale.setScalar(0.001);
      world.fx.play('FX_EXPLOSION', p, { color: 0xff7a34, scale: 3.4 });
      world.fx.flash(p, { color: 0xffd9a0, size: 7, life: 0.3, grow: 0.6 });
      world.fx.burst(p, { count: 40, color: 0x3a2e2a, kind: 'smoke', speed: 4.5, up: 0.7, life: 1.3, size: 1.1, grow: 1.6 });
      world.fx.burst(p, { count: 34, color: 0xffa04a, speed: 11, up: 0.6, life: 0.7, size: 0.16, gravity: 9 });
      c.play('explosion', 1);
      c.hit(9, { sound: 'heavyPunch', fx: { kind: 'smash', big: true }, pose: 'launched', scale: 2.2, push: 0, shake: 0.7 });
      c.f.poseHold = 0; // ela nem pisca
    }],
  ],
});

// ================================================================ ALEXIA — TUDO NO PAPEL
const AZUL = '#1b4f93';
function folhaAzul(px, desenha) { // a planta: papel azul, a quadrícula e as salas a traço branco
  const cv = document.createElement('canvas');
  cv.width = cv.height = px;
  const g = cv.getContext('2d');
  g.fillStyle = AZUL; g.fillRect(0, 0, px, px);
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '4,18,48'},${0.012 + (i % 5) * 0.004})`; g.fillRect((i * 7919) % px, (i * 104729) % px, 30 + (i * 31) % 90, 2 + i % 3); }
  const passo = px / 48;
  for (let i = 0; i <= 48; i++) { g.strokeStyle = i % 4 ? 'rgba(190,220,255,.13)' : 'rgba(205,230,255,.32)'; g.lineWidth = i % 4 ? 1 : 2; g.beginPath(); g.moveTo(i * passo, 0); g.lineTo(i * passo, px); g.moveTo(0, i * passo); g.lineTo(px, i * passo); g.stroke(); }
  if (desenha) desenha(g, px, passo);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// o caminho no papel, em metros, no referencial dele olhando para ela (x = lado, z = frente dela para longe); fecha onde começou: no X
const ROTA = [[0, 0], [2.6, 0], [2.6, 3.2], [-2.9, 3.2], [-2.9, 0.1], [-0.05, 0.05]];
const PAREDES = [[1.3, -1.3, 3.9, -1.3], [3.9, -1.3, 3.9, 4.5], [3.9, 4.5, -4.2, 4.5], [-4.2, 4.5, -4.2, -1.3], [-4.2, -1.3, -1.4, -1.3], [1.35, 1.35, 1.35, 1.95], [-1.6, 1.5, 1.35, 1.95]];
export const tudoNoPapel = cena({
  range: 14,
  shares: [0.16, 0.2, 0.64],
  length: 6.9,
  knockback: 8,
  before(c) {
    guarda(c, ['planta', 'botao', 'oculos', 'oculosRosto', 'pistola', 'coldre']);
    // o cenário some enquanto a cena é papel (as luzes dele ficam)
    const g = c.world.arena && c.world.arena.group, luz = (o) => { let v = false; o.traverse((x) => { v ||= !!x.isLight; }); return v; };
    const pecas = g ? g.children.filter((o) => o.visible && !luz(o)) : [];
    c.cenario = (on) => { for (const o of pecas) o.visible = on; };
    c.keep({ stop() { if (c.papel) { limpa(c.papel.g); c.papel = null; } c.cenario(true); } });
  },
  open: cast({
    time: 0.62, anim: 'espia_planta',
    fire(c, to) { // a folha se desenrola pelo chão até o pé dele
      const y = c.opp.pos.y + 0.05, a = floorAt(c.f.pos, y), b = V(to.x, y, to.z);
      for (let i = 1; i <= 7; i++) c.world.fx.ring(a.clone().lerp(b, i / 7), { color: 0x8fc4ff, radius: 0.9, life: 0.25 + i * 0.05, inner: 0.86 });
      c.play('swing', 0.6, 1.5);
    },
  }),
  during(c, dt) {
    const { f, opp, t, papel } = c;
    f.vel.set(0, 0, 0);
    if (!papel) return;
    const abre = entre(t, 0.55, 1.05);
    papel.chao.scale.setScalar(Math.max(0.001, abre * abre * (3 - 2 * abre)));
    papel.ceu.material.opacity = entre(t, 0.8, 1.05);
    c.cenario(t < 1.05);
    const risca = entre(t, 1.15, 2.15);
    papel.risco.geometry.setDrawRange(0, Math.floor(risca * papel.quads) * 6);
    papel.muros.forEach((m, i) => { const k = entre(t, 1.25 + i * 0.13, 1.6 + i * 0.13); m.scale.y = Math.max(0.001, 1 - (1 - k) ** 3); });
    if (t > 2.25 && t < 4.3) { // ele corre por onde ela desenhou, sem saber
      const k = entre(t, 2.25, 4.1), d = k * papel.total;
      const p = papel.em(d);
      opp.pos.set(p.x, c.chao, p.z);
      if (k < 1) opp.yaw = yawTo(p, papel.em(Math.min(papel.total, d + 0.25)));
    }
    if (papel.sobe) { const s = papel.sobe; s.t += dt; const k = Math.min(1, s.t / 0.12), q = Math.max(0, 1 - Math.max(0, s.t - 0.5) / 0.3); s.m.scale.y = Math.max(0.001, k * q); }
  },
  steps: [
    [0.02, (c) => {
      const { f, opp, world } = c;
      c.chao = opp.pos.y; c.y0 = opp.yaw;
      if (world.cinematic) world.cinematic.mood = { vignette: 0.3, aberration: 0, tint: 0x02060f, bloom: 0.15 };
      mostra(c, 'planta', 'pistola');
      c.anim('espia_planta', 1.3);
      c.pose('idle');
      corta(c, faceClose(f, { dur: 0.75, from: 2.6, to: 1.9, side: 0.45, height: 1.5, fov: 36 }));
      c.play('rustle', 0.7, 1.2);
    }],
    [0.55, (c) => {
      const { f, opp, world } = c;
      const F = frente(yawTo(f.pos, opp.pos)), R = direita(yawTo(f.pos, opp.pos));
      const O = opp.pos.clone(); // ele vai andar: a planta fica onde nasceu
      const lugar = ([x, z], y = 0) => O.clone().addScaledVector(R, x).addScaledVector(F, z).setY(c.chao + y);
      const g = new THREE.Group();
      const raio = 17;
      const mapa = folhaAzul(1536, (k, px, passo) => { // as salas: paredes duplas, portas com o arco, a escada, as cotas
        const m = px / (raio * 2), u = (x) => px / 2 + x * m;
        k.strokeStyle = 'rgba(235,245,255,.92)'; k.lineWidth = 3;
        for (const [x, y, w, h] of [[-15, -14, 9, 8], [-4.5, -14, 8, 6], [6, -13, 9, 9], [7, 1, 8, 6], [6, 9, 8, 5], [-15, -3, 8, 9], [-14, 8, 10, 7], [-2, 8, 6, 6]]) { k.strokeRect(u(x), u(y), w * m, h * m); k.strokeRect(u(x) + 7, u(y) + 7, w * m - 14, h * m - 14); k.beginPath(); k.arc(u(x) + w * m * 0.35, u(y), m * 1.1, 0, Math.PI / 2); k.lineTo(u(x) + w * m * 0.35, u(y)); k.stroke(); }
        for (let i = 0; i < 9; i++) { k.beginPath(); k.moveTo(u(-2 + i * 0.55), u(-10)); k.lineTo(u(-2 + i * 0.55), u(-8.4)); k.stroke(); }
        k.fillStyle = 'rgba(235,245,255,.85)'; k.font = `600 ${Math.round(passo * 0.9)}px ui-monospace, Consolas, monospace`;
        [['4,20', -11.5, -14.3], ['2,75', -1.6, -14.3], ['3,10', 9.4, -13.3], ['1 : 50', 9.6, 14.6], ['A', -10.8, 2], ['B', 10.8, 4.3], ['C', -9.4, 11.8]].forEach(([s, x, y]) => k.fillText(s, u(x), u(y)));
      });
      const chao = new THREE.Mesh(new THREE.CircleGeometry(raio, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: mapa, fog: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      chao.position.copy(opp.pos).setY(c.chao + 0.03);
      chao.rotation.y = yawTo(f.pos, opp.pos);
      const grade = folhaAzul(512);
      grade.wrapS = grade.wrapT = THREE.RepeatWrapping; grade.repeat.set(5, 2.5);
      const ceu = new THREE.Mesh(new THREE.SphereGeometry(raio, 40, 20), new THREE.MeshBasicMaterial({ map: grade, side: THREE.BackSide, fog: false, transparent: true, opacity: 0, depthWrite: false }));
      ceu.position.copy(chao.position);
      ceu.renderOrder = -5;
      g.add(ceu, chao);
      // o risco: uma fita de giz pelo chão
      const pts = ROTA.map((p) => lugar(p, 0.05)), larg = 0.055, pos = [], idx = [];
      let total = 0;
      const trechos = pts.slice(1).map((b, i) => { const a = pts[i], len = a.distanceTo(b), r = { a, b, len, d0: total }; total += len; return r; });
      const quads = [];
      for (const s of trechos) {
        const d = s.b.clone().sub(s.a).normalize(), n = V(d.z, 0, -d.x), q = Math.ceil(s.len / 0.16);
        for (let i = 0; i < q; i++) { // traço de giz: a largura treme
          const p0 = s.a.clone().lerp(s.b, i / q).addScaledVector(d, -larg * (i ? 0 : 1)), p1 = s.a.clone().lerp(s.b, (i + 1) / q).addScaledVector(d, larg * (i === q - 1 ? 1 : 0));
          const w0 = larg * (0.8 + 0.4 * Math.abs(Math.sin(i * 2.3))), w1 = larg * (0.8 + 0.4 * Math.abs(Math.sin((i + 1) * 2.3))), o = pos.length / 3;
          for (const [p, w] of [[p0, -w0], [p0, w0], [p1, -w1], [p1, w1]]) pos.push(p.x + n.x * w, p.y, p.z + n.z * w);
          idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
          quads.push(1);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      const branco = () => new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false, toneMapped: false });
      const risco = new THREE.Mesh(geo, branco());
      risco.frustumCulled = false;
      g.add(risco);
      // o X, com o círculo em volta, onde ele está agora (e para onde o risco volta)
      const amarelo = new THREE.MeshBasicMaterial({ color: AMARELO, side: THREE.DoubleSide, fog: false, toneMapped: false });
      const xis = new THREE.Group();
      for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 1.15).rotateX(-Math.PI / 2), amarelo); b.rotation.y = s * Math.PI / 4; xis.add(b); }
      xis.add(new THREE.Mesh(new THREE.RingGeometry(0.86, 0.95, 48).rotateX(-Math.PI / 2), amarelo));
      xis.position.copy(lugar([0, 0], 0.055));
      g.add(xis);
      // as paredes sobem do papel: vidro azul de aresta branca
      const vidro = new THREE.MeshBasicMaterial({ color: 0x8ec2ff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, fog: false });
      const fio = new THREE.LineBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false });
      const muro = (a, b, h = 1.5, e = 0.14) => {
        const m = new THREE.Group(), box = new THREE.BoxGeometry(a.distanceTo(b) + e, h, e).translate(0, h / 2, 0);
        m.add(new THREE.Mesh(box, vidro), new THREE.LineSegments(new THREE.EdgesGeometry(box), fio));
        m.position.copy(a).lerp(b, 0.5); m.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); m.scale.y = 0.001;
        g.add(m);
        return m;
      };
      const muros = PAREDES.map(([x0, z0, x1, z1]) => muro(lugar([x0, z0], 0.04), lugar([x1, z1], 0.04)));
      world.scene.add(g);
      c.papel = {
        g, chao, ceu, risco, muros, muro, lugar, total, quads: quads.length,
        em(d) { const s = trechos.find((x) => d <= x.d0 + x.len) || trechos[trechos.length - 1]; return s.a.clone().lerp(s.b, (d - s.d0) / s.len); },
      };
      const alto = opp.pos.clone().addScaledVector(F, 1.5).setY(c.chao + 11.5), centro = opp.pos.clone().addScaledVector(F, 1.55).setY(c.chao), atras = opp.pos.clone().addScaledVector(F, -5.2).setY(c.chao + 5.4);
      corta(c, { dur: 3.4, fov: 46, pos: (k) => atras.clone().lerp(alto.clone().addScaledVector(F, -1.0), smooth(Math.min(1, k * 3.2))), look: () => centro.clone() });
      c.play('rustle', 1, 0.8);
    }],
    [1.15, (c) => c.play('blade', 0.3, 2.2)],
    [2.25, (c) => { c.opp.anim.play('run', { restart: true, blend: 0.05 }); c.play('heartbeat', 0.7); }],
    [2.86, (c) => { // 1: o piso eletrificado
      const { opp, world } = c;
      for (let i = 0; i < 6; i++) world.fx.lightning(floorAt(opp.pos, c.chao + 0.1).add(V(Math.cos(i) * 0.8, 0, Math.sin(i) * 0.8)), opp.chestPos(), { color: AMARELO, life: 0.3, jitter: 0.3 });
      c.hit(0, { sound: 'shock', fx: null, push: 0, pose: null });
      world.fx.ring(floorAt(opp.pos, c.chao + 0.08), { color: AMARELO, radius: 1.7, life: 0.4 });
    }],
    [3.5, (c) => { // 2: a parede que não estava ali
      const { opp, papel } = c, F = frente(opp.yaw), L = direita(opp.yaw), p = opp.pos.clone().addScaledVector(F, 0.55).setY(c.chao + 0.04);
      papel.sobe = { m: papel.muro(p.clone().addScaledVector(L, -0.9), p.clone().addScaledVector(L, 0.9), 2.1, 0.2), t: 0 };
      c.hit(1, { sound: 'heavyPunch', fx: { kind: 'punch' }, push: 0, pose: null, shake: 0.25 });
      c.play('land', 0.9, 0.7);
    }],
    [3.92, (c) => { // chega de volta ao X
      corta(c, plano(c.papel.lugar([0.75, -3.5], 0.8), c.papel.lugar([0, 0], 0.85), 42, 1.3)); // pela porta: ele no meio do X
    }],
    [4.1, (c) => { c.opp.yaw = c.y0; c.pose('stagger'); c.play('land', 0.5, 1.2); }],
    [4.58, (c) => {
      const { f } = c;
      f.yaw = yawTo(f.pos, c.opp.pos);
      mostra(c, 'botao', 'planta');
      c.anim('espia_botao', 1.0);
      corta(c, faceClose(f, { dur: 0.8, from: 1.95, to: 1.6, side: -0.3, height: 1.56, fov: 36 }));
    }],
    [5.13, (c) => c.play('button', 1, 1.1)],
    [5.28, (c) => { // corta antes: a pausa do golpe seguraria o plano velho
      corta(c, orbit(c.opp, { dur: 1.7, radius: 6.4, a0: 0.7, a1: 1.05, height: 2.3, lookH: 1.4, fov: 50 }));
    }],
    [5.32, (c) => {
      const { opp, world, papel } = c, p = opp.chestPos();
      c.cenario(true);
      limpa(papel.g); c.papel = null;
      world.screenFlash && world.screenFlash('#d8ecff', 0.1);
      world.fx.play('FX_EXPLOSION', p, { color: 0xffb04a, scale: 3.6 });
      world.fx.flash(p, { color: 0xffe2b0, size: 7, life: 0.28, grow: 0.7 });
      world.fx.burst(p, { count: 42, color: 0x2c5fa6, speed: 9, up: 0.9, life: 1.4, size: 0.2, gravity: 5, kind: 'debris' }); // o papel em pedaços
      world.fx.burst(p, { count: 34, color: 0x453a34, kind: 'smoke', speed: 4, up: 0.8, life: 1.2, size: 1, grow: 1.6 });
      c.play('explosion', 1, 0.95);
      c.hit(2, { sound: 'heavyPunch', fx: { kind: 'smash', big: true }, pose: 'launched', scale: 2.2, push: 0, shake: 0.7 });
    }],
  ],
});

// ================================================================ SAMANTHA — TRÊS RISCOS
const FRISO = [ // os frisos de luz do colete, em metros: as alças, a cintura e o V do quadril
  [[-0.1, 1.42, 0.05], [-0.075, 1.3, 0.12], [-0.06, 1.16, 0.11], [-0.085, 1.02, 0.09]], [[0.1, 1.42, 0.05], [0.075, 1.3, 0.12], [0.06, 1.16, 0.11], [0.085, 1.02, 0.09]],
  [[-0.13, 0.76, 0.09], [-0.15, 0.66, 0.1], [-0.13, 0.58, 0.09]], [[0.13, 0.76, 0.09], [0.15, 0.66, 0.1], [0.13, 0.58, 0.09]],
  [[-0.02, 0.97, 0.12], [-0.09, 0.9, 0.12], [-0.17, 0.82, 0.05]], [[0.02, 0.97, 0.12], [0.09, 0.9, 0.12], [0.17, 0.82, 0.05]],
];
export function coleteAceso(c, cor = VERDE) { // só a luz do uniforme, desenhada por cima do escuro
  const g = new THREE.Group();
  const nucleo = new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).lerp(new THREE.Color(0xffffff), 0.45), transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  const halo = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  for (const f of FRISO) {
    const curva = new THREE.CatmullRomCurve3(f.map((p) => V(...p)));
    const a = new THREE.Mesh(new THREE.TubeGeometry(curva, 14, 0.036, 6), halo), b = new THREE.Mesh(new THREE.TubeGeometry(curva, 14, 0.0145, 6), nucleo);
    a.renderOrder = 9995; b.renderOrder = 9996;
    g.add(a, b);
  }
  g.scale.setScalar(1.12);
  c.world.scene.add(g);
  let k = 0, alvo = 0;
  return c.keep({
    g,
    em(p, olha) { g.position.copy(p); g.rotation.y = yawTo(p, olha); g.rotation.x = 0; },
    liga(v, ja) { alvo = v; if (ja) k = v; },
    update(dt) { k += (alvo - k) * Math.min(1, dt * 18); nucleo.opacity = k; halo.opacity = k * 0.32; g.visible = k > 0.01; },
    stop() { limpa(g); },
  });
}
export function risco(c, de, para, { cor = VERDE, larg = 0.05, vida = 0.35 } = {}) { // o rastro no escuro: fino nas pontas, grosso no meio
  const d = para.clone().sub(de), n = V(-d.z, 0, d.x).normalize(), up = V(0, 1, 0).multiplyScalar(larg).addScaledVector(n, larg * 0.4), m = de.clone().lerp(para, 0.5);
  const geo = new THREE.BufferGeometry().setFromPoints([de, m.clone().add(up), para, m.clone().sub(up)]);
  geo.setIndex([0, 1, 3, 1, 2, 3]);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).lerp(new THREE.Color(0xffffff), 0.4), transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  const o = new THREE.Mesh(geo, mat);
  o.frustumCulled = false; o.renderOrder = 9997;
  c.world.scene.add(o);
  let t = 0;
  c.keep({ update(dt) { t += dt; mat.opacity = Math.max(0, 1 - t / vida); o.visible = mat.opacity > 0; }, stop() { limpa(o); } });
}
// uma passada: a luz acende em `a`, cruza o alvo e apaga do outro lado
const passada = (t, a, i, lado) => [
  [t, (c) => { c.vulto[0].em(volta(c, a, 3.4), c.opp.pos); c.vulto[0].liga(1); c.play('heartbeat', 0.9, 1 + i * 0.1); }],
  [t + 0.34, (c) => { c.corre = { t: 0, de: volta(c, a, 3.4), para: volta(c, a + Math.PI, 2.8) }; c.play('swing', 0.7, 1.3); }],
  [t + 0.42, (c) => {
    const y = 1.0 + i * 0.22;
    risco(c, volta(c, a, 1.3, y + lado), volta(c, a + Math.PI, 1.3, y - lado), { vida: 0.5 });
    c.hit(i, { sound: 'bladeHit', fx: null, push: 0, pose: i === 1 ? 'stagger' : 'hit' });
    c.noite.corta(0.5); c.noite.vai(1, 1);
  }],
  [t + 0.55, (c) => c.vulto[0].liga(0)],
];
export const tresRiscos = cena({
  range: 9,
  shares: [0.14, 0.14, 0.16, 0.56],
  length: 5.9,
  knockback: 7,
  before(c) { guarda(c, ['faca', 'pistola', 'coldre']); },
  open: rush({ wind: 0.42, windAnim: 'espia_sinal', anim: 'dash', speed: 20, maxTime: 0.5, contact: 2.0, trail: 0x1c3a2c }),
  during(c, dt) {
    c.f.vel.set(0, 0, 0);
    if (c.corre) { c.corre.t += dt; const k = Math.min(1, c.corre.t / 0.16); c.vulto[0].em(c.corre.de.clone().lerp(c.corre.para, k), c.corre.para.clone().addScaledVector(c.corre.para.clone().sub(c.corre.de), 1)); if (k >= 1) c.corre = null; }
    if (c.fecha) { c.fecha.t += dt; const k = Math.min(1, c.fecha.t / 0.14); c.vulto.forEach((v, i) => v.em(c.fecha.de[i].clone().lerp(c.opp.pos, k * 0.86), c.opp.pos)); if (k >= 1) { c.fecha = null; c.vulto.forEach((v) => v.liga(0, true)); } }
    if (c.voa) { // a faca solta do alvo e volta pelo cabo
      c.voa.t += dt;
      const k = Math.min(1, Math.max(0, c.voa.t) / 0.24), m = jointPos(c.f, 'handR');
      c.voa.o.position.lerpVectors(c.voa.de, m, k * k);
      if (k > 0) c.voa.o.rotation.x += dt * 34;
      if (k >= 1) { c.voa.o.removeFromParent(); if (c.fio) { c.fio.stop(); c.fio = null; } mostra(c, 'faca'); c.voa = null; c.play('blade', 0.8, 1.2); }
    }
    if (c.fio) c.fio.update();
  },
  steps: [
    [0.02, (c) => {
      const { f, opp, world } = c;
      c.y0 = opp.yaw;
      f.pos.copy(volta(c, 0, 4.2)); f.yaw = c.y0 + Math.PI;
      if (world.cinematic) world.cinematic.mood = { vignette: 0.5, aberration: 0, tint: 0x000603, bloom: 0.25 };
      c.noite = c.keep(escuro(world, { fundo: 0.93 }));
      c.vulto = [0, 1, 2].map(() => coleteAceso(c));
      c.anim('espia_sinal', 0.8);
      c.pose('stagger');
      corta(c, faceClose(f, { dur: 0.75, from: 2.5, to: 1.9, side: 0.35, height: 1.62, fov: 36 }));
    }],
    [0.68, (c) => {
      c.noite.corta(1); c.noite.vai(1, 1);
      c.f.setVisible(false);
      c.play('tick', 1, 0.6);
      c.pose('idle');
      corta(c, { dur: 3.0, fov: 50, pos: (k) => volta(c, 0.35 - k * 0.5, 5.6, 1.5), look: () => c.opp.pos.clone().add(V(0, 1.1, 0)) });
    }],
    ...passada(1.02, 1.5, 0, 0.35), ...passada(1.72, -1.9, 1, -0.3), ...passada(2.34, 1.15, 2, 0.1),
    [3.05, (c) => { c.vulto.forEach((v, i) => { v.em(volta(c, [0.95, 2.75, -1.25][i], 2.9), c.opp.pos); v.liga(1, true); }); c.play('heartbeat', 1, 1.4); }],
    [3.25, (c) => c.vulto.forEach((v) => v.liga(0, true))], [3.36, (c) => { c.vulto.forEach((v) => v.liga(1, true)); c.play('heartbeat', 1, 1.6); }],
    [3.62, (c) => { c.fecha = { t: 0, de: c.vulto.map((v) => v.g.position.clone()) }; c.play('swing', 0.9, 1.5); }],
    [3.76, (c) => { // os três riscos, um de cada lado, no mesmo instante
      const { opp, world } = c, L = direita(yawTo(c.opp.pos, volta(c, -0.1, 5)));
      for (const i of [-1, 0, 1]) { const m = opp.pos.clone().add(V(0, 1.15 + i * 0.22, 0)); risco(c, m.clone().addScaledVector(L, -1.5).add(V(0, 0.45, 0)), m.clone().addScaledVector(L, 1.5).add(V(0, -0.45, 0)), { larg: 0.075, vida: 0.75 }); }
      c.noite.corta(0.3); c.noite.vai(0.85, 0.6);
      world.fx.flash(opp.chestPos(), { color: 0xd8ffe8, size: 2.6, life: 0.14 });
      c.hit(3, { sound: 'bladeHit', fx: { kind: 'slash' }, pose: 'forced_kneel', scale: 2.2, push: 0, shake: 0.5 });
    }],
    [4.2, (c) => { // a luz volta: ela já está nas costas dele, sem a faca
      const { f, opp, world } = c;
      f.pos.copy(volta(c, Math.PI, 2.9));
      f.yaw = c.y0 + Math.PI;
      f.setVisible(true);
      mostra(c, null, 'faca');
      c.anim('espia_sinal', 1.5);
      const o = facaSam(), F = frente(c.y0);
      o.position.copy(opp.chestPos()).addScaledVector(F, -0.26); o.rotation.set(Math.PI / 2, 0, 0);
      world.scene.add(o);
      c.keep({ stop() { o.removeFromParent(); if (c.fio) { c.fio.stop(); c.fio = null; } } });
      c.voa = { o, de: o.position.clone(), t: -0.55 };
      c.fio = cabo(world, () => jointPos(f, 'handR'), () => o.position, { garra: false, r: 0.007 });
      c.fio.sai(1);
      c.noite.vai(0);
      corta(c, { dur: 1.7, fov: 42, pos: () => volta(c, Math.PI - 0.72, 6.0, 1.35), look: () => volta(c, Math.PI - 0.06, 1.75, 1.08) });
    }],
    [4.75, (c) => c.play('chainPull', 0.6, 1.9)],
    [5.05, (c) => c.anim('vic_samantha', 0.9)],
  ],
});

// ================================================================ CLARISSA DE CALAMIDADE — VOCÊ TIROU TUDO DE MIM
let bola = null; // a esfera de luz que veste o corpo inteiro: beirada clara, miolo fundo
const luzMap = () => {
  if (bola) return bola;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'), r = g.createRadialGradient(64, 64, 6, 64, 64, 64);
  r.addColorStop(0, '#8e8e8e'); r.addColorStop(0.55, '#b4b4b4'); r.addColorStop(0.86, '#ffffff'); r.addColorStop(1, '#ffffff');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  bola = new THREE.CanvasTexture(cv); bola.colorSpace = THREE.SRGBColorSpace;
  return bola;
};
export function corpoDeLuz(c, def, cor) { // uma amiga feita só da luz do uniforme dela
  const { world } = c, rig = buildModel(def.model), anim = new Animator(rig, def.anims), root = rig.root;
  const mat = new THREE.MeshMatcapMaterial({ matcap: luzMap(), color: cor, transparent: true, opacity: 0, fog: false, toneMapped: false });
  root.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = false; if (o.userData.isOutline) o.visible = false; else { o.material = mat; o.renderOrder = 9995; } }); // depois do escuro: a luz delas não apaga
  world.scene.add(root);
  anim.play('idle', { blend: 0 });
  let k = 0, alvo = 0, solta = 0;
  return c.keep({
    root, rig,
    em(p, yaw) { root.position.copy(p); root.rotation.y = yaw; },
    liga(v) { alvo = v; },
    act: (n, d) => anim.play(n, { restart: true, duration: d, blend: 0.05 }),
    some() { alvo = 0; solta = 1.1; },
    update(dt) {
      k += (alvo - k) * Math.min(1, dt * (solta ? 3 : 8)); mat.opacity = k * 0.82; root.visible = k > 0.02;
      anim.update(dt);
      if (solta > 0) { solta -= dt; world.fx.burst(root.position.clone().add(V((Math.random() - 0.5) * 0.4, 0.5 + Math.random() * 1.1, (Math.random() - 0.5) * 0.4)), { count: 3, color: cor, speed: 0.5, up: 1.6, life: 0.9, size: 0.09 }); }
    },
    stop() { root.removeFromParent(); mat.dispose(); },
  });
}
// o casaco sai do modelo: a malha na pose de agora vira uma peça solta que escorrega dos ombros e se amontoa no chão
function casacoCai(c) {
  const { f, world } = c, g = new THREE.Group(), escondidas = [];
  f.rig.root.updateMatrixWorld(true);
  f.rig.root.traverse((o) => {
    if (!o.isMesh || !/coat_clarissa/.test([].concat((o.userData.source || o).material)[0].name)) return;
    escondidas.push(o);
    if (o.userData.isOutline) return;
    const geo = o.geometry.clone(), p = geo.attributes.position, xyz = new Float32Array(p.count * 3), v = V();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      if (o.isSkinnedMesh) o.applyBoneTransform(i, v);
      v.applyMatrix4(o.matrixWorld).sub(f.pos);
      xyz[i * 3] = v.x; xyz[i * 3 + 1] = v.y; xyz[i * 3 + 2] = v.z;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(xyz, 3));
    for (const n of ['skinIndex', 'skinWeight']) geo.deleteAttribute(n);
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, o.material));
  });
  for (const o of escondidas) o.visible = false;
  const tras = frente(f.yaw).multiplyScalar(-1), topo = f.pos.clone();
  g.position.copy(topo);
  world.scene.add(g);
  const base = g.children.map((m) => m.geometry.attributes.position.array.slice());
  let t = 0;
  c.keep({
    update(dt) {
      if (t >= 1) return;
      t = Math.min(1, t + dt / 0.85);
      const k = t * t;
      g.children.forEach((m, j) => { // desce inteiro e amassa: o que chega ao chão espalha
        const a = m.geometry.attributes.position, b = base[j];
        for (let i = 0; i < a.count; i++) {
          const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], q = y * (1 - k) + k * (0.03 + 0.075 * Math.abs(Math.sin(x * 19 + z * 11 + y * 7)) + y * 0.05), e = 1 + k * 0.35;
          a.setXYZ(i, x * e + tras.x * k * (0.35 + y * 0.22), q, z * e + tras.z * k * (0.35 + y * 0.22));
        }
        a.needsUpdate = true;
        if (t >= 1) m.geometry.computeVertexNormals();
      });
    },
    stop() { g.removeFromParent(); for (const m of g.children) m.geometry.dispose(); for (const o of escondidas) o.visible = true; },
  });
}
export const tirouTudo = cena({
  range: 12,
  shares: [...Array(10).fill(0.02), 0.16, 0.22, 0.42],
  length: 7.0,
  knockback: 8,
  before(c) { guarda(c, ['uziR', 'uziL', 'faca', 'granada', 'granadaLuz']); },
  open: rush({ wind: 0.4, windAnim: 'charge', anim: 'run', speed: 19, maxTime: 0.75, contact: 3.0, trail: 0x5a4438 }),
  during(c, dt) {
    const { f, opp } = c;
    f.vel.set(0, 0, 0);
    if (c.anda) f.pos.addScaledVector(frente(f.yaw), c.anda * dt);
    if (c.segue) f.yaw = yawTo(f.pos, opp.pos);
  },
  steps: [
    [0.02, (c) => {
      const { f, opp, world } = c;
      c.y0 = opp.yaw;
      if (world.cinematic) world.cinematic.mood = { vignette: 0.5, aberration: 0, tint: 0x0c0404, bloom: 0.2 };
      f.pos.copy(volta(c, 0, 4.4)); f.yaw = c.y0 + Math.PI; c.segue = true; c.anda = 1.15;
      c.noite = c.keep(escuro(world)); c.noite.vai(0.25);
      f.anim.play('walk', { restart: true, blend: 0.1 });
      c.pose('idle');
      const chao = volta(c, 0.1, 6.6, 0.34), olha = volta(c, 0, 2.6, 0.95); // rente ao chão, atrás dela: o casaco cai na frente da câmera
      corta(c, plano(chao, olha, 44, 1.25));
      c.play('heartbeat', 0.8, 0.8);
    }],
    [0.22, (c) => { casacoCai(c); c.play('swing', 0.4, 0.6); }],
    [1.02, (c) => c.play('land', 0.4, 0.8)],
    [1.25, (c) => {
      c.anda = 0;
      c.anim('espia_pernas', 0.95);
      const m = c.opp.pos.clone().lerp(c.f.pos, 0.5), L = direita(c.y0), F = frente(c.y0);
      corta(c, { dur: 1.4, fov: 46, pos: (k) => m.clone().addScaledVector(L, 4.7 - k * 0.5).addScaledVector(F, 0.7 - k * 0.7).add(V(0, 0.7, 0)), look: () => m.clone().add(V(0, 0.95, 0)) });
    }],
    ...Array.from({ length: 10 }, (_, i) => [1.42 + i * 0.062, (c) => {
      const alvo = c.opp.pos.clone().add(V((i % 3 - 1) * 0.16, 0.35 + (i % 4) * 0.12, 0));
      tiro(c, i % 2 ? 'uziL' : 'uziR', alvo, { som: 'uzi', vol: 0.55, cor: 0xffc070 });
      c.hit(i, { sound: 'impact', fx: null, push: 0, scale: 0.6, pose: i === 4 ? 'forced_kneel' : null });
      if (i % 2) c.world.fx.burst(alvo, { count: 7, color: 0x9a1a16, speed: 3, life: 0.35, size: 0.1, gravity: 7 });
    }]),
    [2.3, (c) => { // chega em cima: a faca da Sam
      const { f } = c;
      f.pos.copy(volta(c, 0.12, 1.25)); f.yaw = yawTo(f.pos, c.opp.pos);
      mostra(c, 'faca', 'uziR', 'uziL');
      c.anim('knife_final', 0.5);
      c.play('blade', 0.9);
      corta(c, { dur: 0.95, fov: 46, pos: () => volta(c, 1.35, 3.3, 1.25), look: () => volta(c, 0, 0.6, 1.15) });
    }],
    [2.52, (c) => { c.hit(10, { sound: 'bladeHit', fx: { kind: 'slash' }, push: 0, pose: 'forced_kneel', scale: 1.5, shake: 0.2 }); c.world.fx.burst(c.opp.chestPos(), { count: 18, color: 0x9a1a16, speed: 4, life: 0.5, size: 0.12, gravity: 8 }); }],
    [3.1, (c) => { // para. Sozinha. E elas aparecem.
      const { f, opp } = c;
      f.pos.copy(volta(c, 0, 3.1)); f.yaw = yawTo(f.pos, opp.pos);
      mostra(c, ['uziR', 'uziL'], 'faca');
      c.anim('calam_ergue', 1.4);
      c.noite.vai(0.85, 0.3);
      c.elas = [[alexiaDef, AMARELO, -1], [samanthaDef, VERDE, 1]].map(([d, cor, q]) => { const l = corpoDeLuz(c, d, cor); const p = volta(c, q * 0.3, 3.75); l.em(p, yawTo(p, opp.pos)); l.q = q; return l; });
      corta(c, plano(volta(c, 0.25, 0.85, 1.35), volta(c, 0, 3.4, 1.22), 50, 1.5));
      c.play('heartbeat', 1, 0.75);
    }],
    [3.5, (c) => { c.elas[0].liga(1); c.play('blink', 0.4, 1.3); }],
    [3.72, (c) => { c.elas[1].liga(1); c.play('blink', 0.4, 1.5); }],
    [4.45, (c) => { // o mesmo golpe, no mesmo instante
      c.f.pos.copy(volta(c, 0, 1.35));
      c.elas.forEach((l) => { const p = volta(c, l.q * 1.25, 1.35); l.em(p, yawTo(p, c.opp.pos)); l.act('kick_front', 0.5); });
      c.anim('kick_front', 0.5);
      c.noite.vai(0.45);
      c.pose('stagger');
      corta(c, { dur: 1.0, fov: 46, pos: (k) => volta(c, 2.1 - k * 0.2, 4.2, 1.35), look: () => volta(c, 0, 0.5, 1.05) });
    }],
    [4.64, (c) => {
      const p = c.opp.chestPos();
      c.hit(11, { sound: 'heavyPunch', fx: { kind: 'punch' }, push: 0, pose: 'stagger', scale: 1.8, shake: 0.35 });
      for (const cor of [VERMELHO, AMARELO, VERDE]) c.world.fx.burst(p, { count: 14, color: cor, speed: 7, life: 0.4, size: 0.14 });
    }],
    [5.05, (c) => { // três miras
      c.anim('calam_rajada', 1.2);
      c.elas.forEach((l) => { const p = volta(c, l.q * 0.75, 2.3); l.em(p, yawTo(p, c.opp.pos)); l.rig.showProp('pistola', true); if (l.rig.props.faca) l.rig.showProp('faca', false); l.act('point', 0.9); });
      c.f.pos.copy(volta(c, 0, 2.0));
      corta(c, plano(volta(c, Math.PI + 0.85, 3.2, 1.5), volta(c, 0, 1.35, 1.12), 50, 1.1)); // de trás dele: as três miram
    }],
    [5.42, (c) => {
      const { opp, world } = c, p = opp.chestPos();
      c.elas.forEach((l) => { world.fx.tracer(l.rig.sockets.handR.getWorldPosition(V()), p, { color: l.q < 0 ? AMARELO : VERDE, life: 0.2, width: 0.04 }); l.some(); });
      tiro(c, 'uziR', p, { som: 'uzi', vol: 0.9, cor: VERMELHO }); tiro(c, 'uziL', p, { som: 'uzi', vol: 0.9, cor: VERMELHO });
      c.play('sniper', 0.7, 1.1);
      world.fx.flash(p, { color: 0xfff0e0, size: 3.6, life: 0.16 });
      c.hit(12, { sound: 'heavyPunch', fx: { kind: 'smash', big: true }, pose: 'launched', scale: 2.4, push: 0, shake: 0.6 });
    }],
    [5.85, (c) => { // a luz sobe. Ela fica.
      c.segue = false;
      c.f.pos.copy(volta(c, 0, 4.4));
      c.anim('calam_so', 1.3);
      c.noite.vai(0.55, 0.4);
      corta(c, { dur: 1.2, fov: 40, pos: (k) => c.f.pos.clone().addScaledVector(frente(c.f.yaw), 2.7 + k * 0.5).add(V(0, 1.35, 0)).addScaledVector(direita(c.f.yaw), 0.4), look: () => c.f.pos.clone().add(V(0, 1.3, 0)) });
    }],
    [6.5, (c) => c.noite.vai(0)],
  ],
});

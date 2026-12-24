// DUAS CENAS DA CAVERNA CENTRAL (dono, 2026-12-24):
//  · A LEMBRANÇA DO KENAN: "deve ter uma cutscene quando Kenan contar sobre Miguel e Mariana". Passa na própria sala do Santo,
//    décadas antes, com os modelos que já existem (Kenan jovem, Mariana e o Ferreiro). CÂNONE (wiki, ep. 15): os três entraram
//    para explodir o lugar; o Miguel olhou para o Santo e atirou na Mariana; o Kenan foi preso. PROPOSTA: os planos e as falas.
//  · O FIM DA VILA: "ele libertou as pessoas de Santo Berço"; elas morrem, a vila fica em chamas e o parasita cai… com um
//    último detalhe em dúvida. PROPOSTA: o detalhe é o SINO da Torre, que toca sem ninguém para tocar (pve/torreSino.js).
// O tempo das duas anda só pelos quadros e pelos botões (o coop online é lockstep); se um modelo ou o mapa não carregou, a cena
// roda igual, sem ele: nada aqui muda a luta.
import * as THREE from 'three';
import { Animator } from '../anim/Animator.js';
import { createGLBArena, isArenaLoaded, preloadArena } from '../arena/glbArena.js';
import { SANTO_BERCO_NOITE } from '../arena/configs.js';
import { buildModel, ensureModels, isModelLoaded } from '../models/index.js';
import { tPhrase } from '../i18n/index.js';
import { gradeFor } from '../render/grade.js';
import { MinasCutscene } from './minasFights.js';
import { localRandom } from '../core/localRandom.js';
import { at, HEART } from './caverna.js';

const tb = (text) => tPhrase('sb3.', text);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// um corpo só de cena
function actor(w, model, pos, yaw, clip) {
  if (!isModelLoaded(model)) return null;
  try {
    const rig = buildModel(model), anim = new Animator(rig, {});
    anim.play(clip, { blend: 0 });
    anim.update(0.05 + localRandom() * 0.4);
    rig.root.position.copy(pos);
    rig.root.rotation.y = yaw;
    w.scene.add(rig.root);
    return { rig, anim, pos: rig.root.position, play: (c, o) => anim.play(c, { blend: 0.15, restart: true, ...o }), off: () => w.scene.remove(rig.root) };
  } catch (e) { console.warn('Cena: o modelo', model, e); return null; }
}

// ================================================================================================== A LEMBRANÇA DO KENAN
// os três como eram ao entrar na caverna; na última fala o Miguel já é o Ferreiro
const TRIO = ['kenan_jovem', 'mariana', 'miguel', 'ferreiro'];
export const preloadMemory = () => ensureModels(TRIO).catch(() => {});

export function kenanMemory(act, done) {
  const { d, w } = act;
  const veil = document.createElement('div');
  veil.className = 'sb-cena sb-lembranca';
  d.hud.root.appendChild(veil);
  const Z = HEART.z, back = Math.PI; // eles entram de costas para a porta, olhando o coração
  const K = actor(w, 'kenan_jovem', at(1.9, Z + 17), back, 'walk');
  const M = actor(w, 'mariana', at(-0.2, Z + 15.4), back, 'walk');
  const G = actor(w, 'miguel', at(-2.2, Z + 16.4), back, 'walk');
  const F = actor(w, 'ferreiro', at(-1.5, Z + 17.4), back + 0.45, 'idle');
  if (F) F.rig.root.visible = false;
  const all = [K, M, G, F].filter(Boolean);
  const fog = w.scene.fog, was = fog && { c: fog.color.getHex(), d: fog.density };
  const arm = () => G?.rig.showProp('magnum', true);
  const shown = [...d.players.map((p) => p.rig), d.thiago?.rig].filter(Boolean).map((r) => [r.root, r.root.visible]);
  const guide = act.guide;
  act.guide = { pos: at(0, Z + 12), yaw: 0, rig: null, anim: null };
  let shot = false, taken = false;
  const cut = new MinasCutscene(act, {
    lines: [
      { who: 'kenan', text: 'A Mariana ia na frente, o Miguel do lado, e eu atrás com a mochila. Trinta quilos de dinamite e uma piada para cada degrau.' },
      { who: 'kenan', text: 'Aí o coração bateu uma vez, e o Miguel parou de andar. Ficou olhando. E o Santo olhou de volta.' },
      { who: 'kenan', text: 'A Mariana chamou ele pelo nome. Ele virou, bem devagar. E virou a arma junto.' },
      { who: 'kenan', text: 'Ela não teve nem tempo de achar ruim.' },
      { who: 'kenan', text: 'De mim o Santo só quis os dias. Do Miguel ele quis o resto. Hoje o pessoal chama ele de Ferreiro.' },
    ],
    shots: [
      { pos: at(3.2, Z + 20.5, 1.9), look: at(-0.4, Z + 6, 2.2) },      // os três de costas, pequenos diante do coração
      { pos: at(-3.4, Z + 8.2, 1.35), look: at(-2.1, Z + 13.4, 1.6) },  // o Miguel de frente, os outros passando
      { pos: at(-5.2, Z + 8.4, 1.6), look: at(-0.9, Z + 11.4, 1.25) },   // os dois frente a frente
      { pos: at(-4, Z + 15, 1.85), look: at(0, Z + 9.4, 0.7) },    // por cima do ombro dele: ela no chão
      { pos: at(3, Z + 10.6, 0.75), look: at(1.1, Z + 15.4, 1.25) },     // o Kenan, e o lodo subindo
    ],
    hush: { 0: 1.6, 3: 1.5 },
    beats: {
      1: () => { act.A.pulse = 1; w.audio.play('heartbeat', { volume: 1, pitch: 0.5 }); G?.play('idle'); },
      2: () => { if (G) G.rig.root.rotation.y = 2.56; if (M) M.rig.root.rotation.y = 2.56 - Math.PI; arm(); G?.play('point'); M?.play('idle'); K?.play('idle'); },
      3: () => {
        shot = true;
        veil.classList.add('tiro');
        w.audio.play('rifleShot', { volume: 1, pitch: 0.85 });
        M?.play('ko');
        K?.play('stagger');
      },
      4: () => { taken = true; w.audio.play('drain', { volume: 0.9, pitch: 0.5 }); K?.play('fear'); if (G) G.rig.root.visible = false; if (F) F.rig.root.visible = true; if (M) M.rig.root.visible = false; veil.classList.add('fim'); },
    },
    onEnd: () => {
      for (const a of all) a.off();
      for (const [o, on] of shown) o.visible = on;
      veil.remove();
      act.guide = guide;
      if (was) { fog.color.setHex(was.c); fog.density = was.d; }
      act.relight(d.player.pos);
      done();
    },
  });
  // cada um anda até o seu lugar; a Mariana e o Kenan passam do Miguel, que parou
  const walk = [[M, V(0.3, 0, Z + 9.4), 1.1], [G, V(-2.2, 0, Z + 13.2), 0.9], [K, V(1.8, 0, Z + 14.2), 0.75]].map(([a, p, v]) => ({ a, to: at(p.x, p.z), v }));
  if (w.scene) for (const [o] of shown) o.visible = false;
  cut.tick = (dt) => {
    act.relight(V(at(0, 0).x - 0.5, 0, at(0, Z + 11).z));
    if (fog) { fog.color.setHex(0x2c1709); fog.density = 0.03; }
    act.A.anim?.(dt);
    for (const W of walk) {
      if (!W.a || W.stop) continue;
      const dx = W.to.x - W.a.pos.x, dz = W.to.z - W.a.pos.z, L = Math.hypot(dx, dz), s = Math.min(L, W.v * dt);
      if (L < 0.05 || cut.i >= 2) { W.a.pos.set(W.to.x, 0, W.to.z); W.stop = true; if (cut.i < 2) W.a.play('idle'); continue; }
      W.a.pos.x += (dx / L) * s;
      W.a.pos.z += (dz / L) * s;
    }
    for (const a of all) a.anim.update(dt);
    if (shot && !taken && localRandom() < 0.25 && G) w.fx.burst(V(G.pos.x + 0.4, 1.4, G.pos.z - 0.5), { count: 1, color: 0x8a857c, kind: 'smoke', speed: 0.3, up: 0.5, life: 0.9, size: 0.18 });
    if (taken && K && localRandom() < 0.7) w.fx.burst(V(K.pos.x + (localRandom() - 0.5) * 0.9, 0.1 + localRandom() * 1.2, K.pos.z + (localRandom() - 0.5) * 0.9), { count: 3, color: 0x08080a, speed: 0.6, up: 1.3, life: 0.7, size: 0.16 });
  };
  d.dialogue = cut;
  d.waveObjective();
}

// ================================================================================================== O FIM DA VILA
const FOLK = [ // [modelo, x, z]: parados em volta da espiral da praça
  ['taverneiro', -1.7, 1.9], ['fazendeira', 1.4, 2.4], ['doutor', 2.9, 0.2], ['manancial', -3.2, -0.4],
];
// as casas de tools/blender/arena_santo_berco.py [ângulo, distância da praça, andares], a Ferraria, a Taverna e a Torre
const HOUSES = [[0.98, 29, 1], [1.4, 28, 1], [2.1, 28, 2], [2.5, 29, 1], [3.75, 28, 1], [4.15, 29, 2], [4.95, 28, 1], [5.35, 29, 2]];
const ROOFS = [...HOUSES.map(([a, r, n]) => [Math.sin(a) * r, n * 3 + 0.6, Math.cos(a) * r]), [-18, 3.6, -21], [18.5, 6.6, -21]];
const FIRES = [ // [x, y, z, escala]: o telhado de cada casa, a parede da frente, a feira e a carroça
  ...ROOFS.map(([x, y, z], i) => [x, y, z, 3.2 + (i % 3) * 0.5]),
  ...ROOFS.filter((_, i) => i % 2).map(([x, , z]) => [x * 0.88 + 1.5, 0.2, z * 0.88, 2.1]),
  [12.5, 1.4, -17.5, 1.9], [10.5, 0.4, 7, 1.4],
];
const BURNT = {
  ...SANTO_BERCO_NOITE,
  id: 'santo_berco_chamas',
  sky: 0x2a0e08,
  skyGradient: [[0, '#0a0405'], [0.5, '#2a0d0a'], [0.8, '#7a2a10'], [1, '#d8641c']],
  fog: { color: 0x4a1a0c, density: 0.017 },
  lights: [
    { type: 'hemi', sky: 0xff9a58, ground: 0x2a1008, intensity: 0.75 },
    { type: 'ambient', color: 0x5a2a1a, intensity: 0.5 },
    { type: 'dir', color: 0xff8a40, intensity: 1.1, pos: [-18, 14, 22] },
    { type: 'point', color: 0xff6a20, intensity: 90, distance: 30, pos: [-17, 5, 4], flicker: true },
    { type: 'point', color: 0xff6a20, intensity: 90, distance: 30, pos: [17, 5, 2], flicker: true },
    { type: 'point', color: 0xff7a28, intensity: 60, distance: 26, pos: [0, 5, -18], flicker: true },
  ],
  stars: null,
  mist: null,
  particles: [{ color: 0xff9a40, count: 200, area: 46, height: 11, rise: 1.1, drift: 1.2, size: 0.07, opacity: 0.9 }], // fagulhas
  fires: FIRES.map(([x, y, z, scale]) => ({ pos: [x, y, z], scale })),
};
export const preloadVillageEnd = () => Promise.all([preloadArena(BURNT), ensureModels(FOLK.map((f) => f[0]))]).catch(() => {});

const STEPS = (name) => [
  { t: 5, text: 'O coração parou. Em Santo Berço, todo mundo parou junto com ele.', pos: [1.2, 2.3, 13.5], look: [-0.4, 2.7, 0] },
  { t: 6, text: 'Ninguém gritou. Eles esperavam por isso há mais dias do que sabiam contar.', pos: [2.6, 1.5, 6.4], look: [-0.5, 1.2, 0], ash: 1.6 },
  { t: 5, text: 'O parasita queimou até a raiz.', pos: [-15, 13, 22], look: [2, 1, -8] },
  { t: 6, text: tb('{x} libertou as pessoas de Santo Berço.').replace('{x}', name), big: true, pos: [-12, 11, 20], look: [2, 1, -8] },
  { t: 4.5, text: '', pos: [0, 1.1, 4.6], look: [0, 0.1, 0], hush: true },
  { t: 7, text: 'De manhã, o sino da Torre tocou.', pos: [-3, 6.5, 17], look: [9, 8, 32], toll: [0.9, 3.9], morning: true },
];

class VillageEnd {
  constructor(act, name, done) {
    this.act = act;
    this.d = act.d;
    this.w = act.w;
    this.done = done;
    this.steps = STEPS(name);
    this.i = -1;
    this.t = 0;
    this.all = 0;
    this.cur = V(0, 0, 0);
    this.eye = V(0, 0, 0);
    this.el = document.createElement('div');
    this.el.className = 'sb-cena sb-fim';
    this.el.innerHTML = '<p></p>';
    this.d.hud.root.appendChild(this.el);
    document.body.classList.add('pve-talking');
    act.hideMarks?.();
    const S = this.w.scene;
    this.sky = { bg: S.background, fog: S.fog, grade: this.w.grade };
    this.hidden = [act.A.group, act.group].filter(Boolean);
    try {
      if (isArenaLoaded(BURNT)) {
        this.A = createGLBArena(BURNT);
        this.A.build(S);
        for (const o of this.hidden) o.visible = false;
        this.w.grade = gradeFor('santo_berco');
        this.folk = FOLK.map(([m, x, z]) => actor(this.w, m, V(x, 0.06, z), Math.atan2(-x, -z), 'idle')).filter(Boolean);
      }
    } catch (e) { console.warn('O fim da vila: o cenário', e); this.A = null; }
    if (!this.A) this.el.classList.add('escuro'); // sem o mapa: só os textos
    this.next();
  }

  next() {
    this.i++;
    this.t = 0;
    const S = this.steps[this.i];
    if (!S) return false;
    this.tolls = [...(S.toll || [])];
    if (S.morning && this.A) this.morning();
    this.el.classList.remove('corta');
    void this.el.offsetWidth;
    this.el.classList.add('corta'); // um piscar preto entre os planos
    const p = this.el.firstChild;
    p.textContent = S.text ? (S.big ? S.text : tb(S.text)) : '';
    p.className = S.big ? 'grande' : '';
    void p.offsetWidth;
    if (S.text) p.classList.add('on');
    return true;
  }

  update(dt, inputs = []) {
    this.all += dt;
    this.t += dt;
    const S = this.steps[this.i];
    if (!S) return true;
    const pr = (k) => inputs.some((q) => q?.pressed?.[k]);
    if (this.all > 1 && pr('physical')) return this.finish();
    if (this.tolls.length && this.t >= this.tolls[0]) { this.tolls.shift(); this.w.audio.play('bellToll', { volume: 1, pitch: 0.7 }); }
    if (S.ash && this.t >= S.ash && !this.gone) this.turnToAsh();
    // a câmera avança devagar em cada plano
    const k = Math.min(1, this.t / S.t);
    this.eye.set(S.look[0], S.look[1], S.look[2]);
    this.cur.set(S.pos[0], S.pos[1], S.pos[2]).lerp(this.eye, 0.06 * k);
    this.d.talkShot = { pos: this.cur, look: this.eye };
    this.A?.update(dt);
    for (const a of this.folk || []) a.anim.update(dt);
    this.w.fx.update(dt);
    if (this.gone) this.ashTick(dt);
    if (S.hush && this.A) this.lodo();
    if (this.A && !this.dawn && localRandom() < dt * 9) { // a fumaça preta dos telhados
      const [x, y, z] = ROOFS[Math.floor(localRandom() * ROOFS.length)];
      this.w.fx.burst(V(x, y + 3, z), { count: 2, color: 0x1a1210, kind: 'smoke', speed: 0.7, up: 2.2, life: 3.4, size: 2.6, grow: 1.6 });
    }
    if (this.t >= S.t || (this.t > 0.8 && pr('jump'))) { if (!this.next()) return this.finish(); }
    return false;
  }

  // a manhã seguinte: o fogo acabou, sobrou a luz cinzenta
  morning() {
    const G = this.A.group, S = this.w.scene, out = new Set(FIRES.map((f) => f.slice(0, 3).join()));
    for (const o of G.children) if (o.isGroup && out.has(o.position.toArray().join())) o.visible = false;
    const soot = new Map(); // casas e árvores viram carvão (cópias: o .glb fica no cache)
    const burnt = (m) => {
      if (!soot.has(m)) { const c = m.clone(); c.color.multiplyScalar(0.2).lerp(new THREE.Color(0x2a2624), 0.5); soot.set(m, c); }
      return soot.get(m);
    };
    G.traverse((o) => {
      if (o.isMesh && [].concat(o.material).some((m) => /colormap_town|grass|wood|leaf|roof/i.test(m.name))) o.material = Array.isArray(o.material) ? o.material.map(burnt) : burnt(o.material);
      if (o.isPointLight || o.isPoints) o.visible = false;
      else if (o.isHemisphereLight) { o.color.setHex(0xc9d2dc); o.groundColor.setHex(0x4a4642); o.intensity = 1.1; }
      else if (o.isDirectionalLight) { o.color.setHex(0xe6e2d8); o.intensity = 0.9; }
      else if (o.isAmbientLight) o.color.setHex(0x6a6e78);
    });
    S.background = new THREE.Color(0xaeb0b2);
    if (S.fog) { S.fog.color.setHex(0xaeb0b2); S.fog.density = 0.026; }
    this.dawn = true;
  }

  // viram cinza no lugar, um depois do outro
  turnToAsh() {
    this.gone = true;
    (this.folk || []).forEach((a, i) => { a.ash = i * 0.45; });
  }
  ashTick(dt) {
    for (const [i, a] of (this.folk || []).entries()) {
      if (a.ash === undefined || !a.rig.root.visible) continue;
      a.ash -= dt;
      if (a.ash > 0) continue;
      a.rig.root.visible = false;
      for (let h = 0.2; h < 1.8; h += 0.3) this.w.fx.burst(V(a.pos.x, h, a.pos.z), { count: 9, color: i % 2 ? 0x5a504a : 0x3a3430, kind: 'smoke', speed: 0.5, up: 0.7, life: 2.2, size: 0.34, grow: 1 });
    }
  }
  // na espiral vazia, uma gota de lodo ainda procura a outra
  lodo() {
    if (!this.drops) {
      const m = new THREE.MeshStandardMaterial({ color: 0x060608, roughness: 0.2, metalness: 0.1 });
      this.drops = [0, 1, 2].map((i) => {
        const o = new THREE.Mesh(new THREE.SphereGeometry(0.09 + i * 0.03, 14, 9), m);
        o.scale.y = 0.45;
        this.A.group.add(o);
        return o;
      });
    }
    const k = Math.max(0, 1 - this.t / 3.6);
    this.drops.forEach((o, i) => { const a = i * 2.1 + k * 2.4, r = 0.12 + k * 1.1; o.position.set(Math.cos(a) * r, 0.14, 0.7 + Math.sin(a) * r); });
  }

  finish() {
    this.i = this.steps.length;
    this.el.firstChild.classList.remove('on');
    this.el.classList.add('sai'); // o preto some devagar por cima da caverna
    setTimeout(() => this.el.remove(), 1600);
    if (this.A) {
      this.A.dispose(this.w.scene);
      this.A = null;
      for (const o of this.hidden) o.visible = true;
    }
    for (const a of this.folk || []) a.off();
    this.folk = null;
    this.w.scene.background = this.sky.bg;
    this.w.scene.fog = this.sky.fog;
    this.w.grade = this.sky.grade;
    if (this.done) { const f = this.done; this.done = null; this.d.afterScene = f; }
    return true;
  }
  close() { this.t = 99; if (this.i >= this.steps.length - 1) this.i = this.steps.length; }
}

export function villageEnd(act, name, done) {
  const X = new VillageEnd(act, name, done);
  act.fimVila = X; // sair no meio (act.dispose) tira a tela
  return X;
}

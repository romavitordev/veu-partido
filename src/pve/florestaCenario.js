// O CENÁRIO da Floresta das Aranhas (pve/florestaMapa.js diz onde; as peças: tools/blender/npc_mata.py). Os troncos, as samambaias e o
// chão são iguais em todo computador; o que se mexe (névoa, luz, a cor do céu) é só de cada tela. PROPOSTA: tudo o que é número.
import { nearFade } from '../render/nearFade.js';
import * as THREE from 'three';
import { localRandom } from '../core/localRandom.js';
import { gfxProfile } from '../config/settings.js';
import { blocksPointGeneric } from '../combat/positioning.js';
import { npcPiece } from '../models/npcRig.js';
import { BAR, BUSCAS, CASULOS, QUEDAS, TOTAL, TRECHOS, noCaminho, ponto, sorteio, teias, troncos } from './florestaMapa.js';

const LOTE = 42, LONGE = 66; // a mata é desenhada em lotes de tantos metros; o lote mais longe que isso fica escondido na névoa
const NOITE = { fog: 0x0a1016, sky: 0x5c7492, ground: 0x1c1812, hemi: 3, dens: 0.05 };
// a manhã, do fogo atrás até a névoa clara: [quanto do caminho, cor, luz do céu, densidade]
const MANHA = [[0, 0x4a2412, 1.7, 0.046], [0.3, 0x3c3a40, 2.0, 0.05], [0.7, 0x707a84, 2.6, 0.062], [1, 0x8d979f, 3.0, 0.03]];

export function createFloresta() {
  const T = troncos(), W = teias();
  const arena = {
    id: 'floresta_aranhas', name: 'A Floresta das Aranhas', radius: 700, bounds: null, terrain: null, movement: null, throwables: null, dressing: null,
    colliders: T.filter((t) => { const n = noCaminho(t.x, t.z); return n.d < n.hw + 1.4; }).map((t) => ({ x: t.x, z: t.z, r: t.r, h: 8 })),
    boxes: [{ minX: BAR.x - 7.5, maxX: BAR.x + 7.5, minZ: BAR.z - 5, maxZ: BAR.z, h: 4.4 }],
    occluders: [], solids: [], fireZones: [], spawns: [{ x: 0, z: 1 }, { x: 1.2, z: 1 }],
    webs: W, webMesh: null, mata: null,
    build(scene) {
      const g = arena.group = new THREE.Group();
      g.name = arena.id;
      scene.add(g);
      scene.background = new THREE.Color(NOITE.fog);
      scene.fog = new THREE.FogExp2(NOITE.fog, NOITE.dens);
      arena.mata = new Mata(g, T, W, arena, scene);
    },
    update() {}, cheer() {}, crowdPoint() { return null; },
    blocksPoint(p, r = 0) { return blocksPointGeneric(arena, p, r); },
    clampCamera(p) { p.y = Math.max(0.5, p.y); },
    dispose(sc) {
      if (!arena.group) return;
      sc.remove(arena.group);
      arena.group.traverse((o) => { if (!o.userData.sharedGeometry) o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
    },
  };
  return arena;
}

// a teia vista de cima: raios e voltas tortas
function teiaTex() {
  const c = document.createElement('canvas'), x = c.getContext('2d'), N = 13;
  c.width = c.height = 256;
  x.strokeStyle = '#e8eef0'; x.lineWidth = 1.6;
  const R = Array.from({ length: N }, () => 104 + localRandom() * 22), a = (i) => (i / N) * Math.PI * 2;
  for (let i = 0; i < N; i++) { x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a(i)) * R[i], 128 + Math.sin(a(i)) * R[i]); x.stroke(); }
  for (let q = 0.12; q < 0.98; q += 0.11) { x.beginPath(); for (let i = 0; i <= N; i++) { const r = R[i % N] * q, m = r * 0.86; if (!i) x.moveTo(128 + r, 128); else x.quadraticCurveTo(128 + Math.cos(a(i - 0.5)) * m, 128 + Math.sin(a(i - 0.5)) * m, 128 + Math.cos(a(i)) * r, 128 + Math.sin(a(i)) * r); } x.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// o chão da mata: terra, folha seca e gravetos, sem emenda (o que sai por uma borda entra pela outra)
function chaoTex() {
  const S = 512, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = S;
  x.fillStyle = '#7c7060'; x.fillRect(0, 0, S, S);
  const wrap = (px, py, f) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (px + ox > -60 && px + ox < S + 60 && py + oy > -60 && py + oy < S + 60) { x.save(); x.translate(px + ox, py + oy); f(); x.restore(); } };
  for (let i = 0; i < 260; i++) { const r = 14 + localRandom() * 34, d = localRandom() < 0.5; wrap(localRandom() * S, localRandom() * S, () => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, d ? 'rgba(46,38,30,.32)' : 'rgba(150,138,118,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); }); }
  const tons = ['#8f7a56', '#6a5338', '#a08a62', '#544430', '#7a6a44', '#403428'];
  for (let i = 0; i < 900; i++) { const a = localRandom() * 6.28, l = 5 + localRandom() * 9, k = tons[Math.floor(localRandom() * tons.length)]; wrap(localRandom() * S, localRandom() * S, () => { x.rotate(a); x.fillStyle = 'rgba(20,16,12,.35)'; x.beginPath(); x.ellipse(1.5, 1.5, l, l * 0.4, 0, 0, 6.3); x.fill(); x.fillStyle = k; x.beginPath(); x.ellipse(0, 0, l, l * 0.38, 0, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(40,30,20,.5)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke(); }); }
  for (let i = 0; i < 70; i++) { const a = localRandom() * 6.28, l = 16 + localRandom() * 34; wrap(localRandom() * S, localRandom() * S, () => { x.rotate(a); x.strokeStyle = '#3a2f24'; x.lineWidth = 1.5 + localRandom() * 2; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, l * 0.2, l, 0); x.stroke(); }); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
const at = (x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => m4.compose(p3.set(x, y, z), q4.setFromEuler(e3.set(rx, ry, rz, 'YXZ')), s3.set(sx, sy, sz));

export class Mata {
  constructor(g, T, W, arena, scene) {
    this.g = g; this.scene = scene; this.arena = arena; this.lotes = []; this.dawn = 0; this.t = 0;
    this.cor = new THREE.Color(); this.c2 = new THREE.Color();
    const lite = gfxProfile().lite, R = sorteio(907);
    const mat = this.mat = nearFade(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
    const bloco = new THREE.CylinderGeometry(0.2, 0.42, 10, 7).translate(0, 5, 0); // (sem o .glb: um tronco liso)
    bloco.setAttribute('color', new THREE.Float32BufferAttribute(new Array(bloco.attributes.position.count * 3).fill(0.14), 3));
    const peca = (n) => { const G = npcPiece('mata', n); return { G: G || bloco, shared: !!G }; };
    const inst = (n, list, par, shadow) => {
      const { G, shared } = peca(n);
      if (!list.length) return null;
      const M = new THREE.InstancedMesh(G, mat, list.length);
      M.userData.sharedGeometry = shared;
      list.forEach((m, i) => M.setMatrixAt(i, m));
      M.castShadow = shadow; M.receiveShadow = true;
      M.computeBoundingSphere();
      par.add(M);
      return M;
    };
    this.solta = (n, m, par = g, glow = null) => {
      const { G, shared } = peca(n);
      const M = new THREE.Mesh(G, glow ? new THREE.MeshBasicMaterial({ color: glow, fog: n !== 'vila_luz' }) : mat);
      M.userData.sharedGeometry = shared;
      m.decompose(M.position, M.quaternion, M.scale);
      M.castShadow = !glow; M.receiveShadow = true;
      par.add(M);
      return M;
    };

    // ---- o chão: plano no caminho, sobe e ondula dentro da mata; acaba no barranco depois do arco
    const zFim = ponto(TOTAL).z - 3, nx = 48, nz = 200, w = 96, z0 = 16, len = z0 - zFim;
    const fg = new THREE.PlaneGeometry(w, len, nx, nz).rotateX(-Math.PI / 2);
    const P = fg.attributes.position, C = [], claro = new THREE.Color(0x9a8d78), mata = new THREE.Color(0x4c4e38), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i) - 4, z = P.getZ(i) + (z0 + zFim) / 2, n = noCaminho(x, z), k = Math.min(1, Math.max(0, (n.d - n.hw * 0.55) / (n.hw * 0.45 + 1.2))), fora = Math.max(0, n.d - n.hw - 0.8);
      P.setXYZ(i, x, Math.min(1.1, fora * 0.07) * (0.6 + 0.6 * Math.sin(x * 0.7 + z * 0.31) * Math.sin(z * 0.53 - x * 0.2)), z);
      c.copy(claro).lerp(mata, k).multiplyScalar(0.85 + 0.2 * Math.sin(x * 1.3) * Math.sin(z * 0.9));
      C.push(c.r, c.g, c.b);
    }
    fg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    fg.computeVertexNormals();
    const tex = chaoTex();
    tex.repeat.set(w / 4.5, len / 4.5);
    const floor = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 1 }));
    floor.receiveShadow = true;
    g.add(floor);

    // ---- a mata, em lotes
    const N = Math.ceil(TOTAL / LOTE), L = Array.from({ length: N }, () => ({ t: [[], [], []], f: [], e: [] }));
    const lote = (s) => L[Math.min(N - 1, Math.floor(s / LOTE))];
    for (const t of T) {
      const n = noCaminho(t.x, t.z), manha = n.s > TRECHOS.manha - 4 && !t.inside;
      if (manha && n.d < n.hw + 2.4 && t.a < 3.6) { // perto de Santo Berço os troncos se curvam em espiral sobre o caminho
        lote(n.s).e.push(at(t.x, 0, t.z, 0, Math.atan2(-(n.z - t.z), n.x - t.x), 0, 0.9 + (t.a % 1) * 0.35).clone());
      } else lote(n.s).t[Math.floor(t.a * 10) % 3].push(at(t.x, -0.05, t.z, t.lean, t.a, t.lean * 0.6, t.r * 2.7, t.h / 10.5, t.r * 2.7).clone());
    }
    const samb = lite ? 0.5 : 1;
    for (let s = 0; s < TOTAL - 2; s += 0.8 / samb) for (const lado of [-1, 1]) {
      const q = ponto(s + R()), v = ponto(s + R(), lado * (q.hw + 0.35 + R() * 3.4)), n = noCaminho(v.x, v.z);
      if (n.d < n.hw + 0.2 || R() < 0.3) continue;
      lote(n.s).f.push(at(v.x, Math.min(1.1, Math.max(0, n.d - n.hw - 0.8) * 0.07) * 0.6 - 0.02, v.z, (R() - 0.5) * 0.3, R() * 6.28, 0, 0.7 + R() * 0.75).clone());
    }
    L.forEach((l, i) => {
      const h = new THREE.Group();
      g.add(h);
      l.t.forEach((list, k) => inst(`arvore${k}`, list, h, true));
      inst('espiral', l.e, h, true);
      inst('samambaia', l.f, h, false);
      this.lotes.push({ h, s: (i + 0.5) * LOTE });
    });

    // ---- as teias no chão, uma malha só: a que foi pisada some (webMesh.setMatrixAt)
    const webs = arena.webMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: teiaTex(), transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, emissive: 0x2a3034 }), W.length);
    W.forEach((v, i) => webs.setMatrixAt(i, at(v.x, 0.03, v.z, 0, i * 1.7, 0, v.r * 1.12, 1, v.r * 1.12)));
    webs.frustumCulled = false;
    g.add(webs);

    // ---- o rastro de lodo: do posto até onde a trilha fecha
    const L0 = [];
    for (let i = 0; i < 150; i++) { // poças grandes esticadas no rumo da trilha, com respingos em volta
      const g0 = i % 5 === 0, s = 2 + Math.floor(i / 5) * 1.45 + R() * 0.9, q = ponto(s, Math.sin(s * 0.5) * 0.45 + (R() - 0.5) * (g0 ? 0.3 : 1.5)), r = g0 ? 0.16 + R() * 0.24 : 0.02 + R() * R() * 0.13;
      L0.push(at(q.x, 0.02 + (i % 7) * 0.001, q.z, 0, q.yaw + (R() - 0.5) * 0.7, 0, r * (0.6 + R() * 0.5), 1, r * (g0 ? 1.6 + R() * 1.4 : 1 + R())).clone());
    }
    const lodo = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0b0a0f, roughness: 0.16, metalness: 0.35, polygonOffset: true, polygonOffsetFactor: -1 }), L0.length);
    L0.forEach((m, i) => lodo.setMatrixAt(i, m));
    lodo.computeBoundingSphere();
    lodo.receiveShadow = true;
    g.add(lodo);

    // ---- as peças únicas
    this.quedas = QUEDAS.map((s, i) => { const q = ponto(s); return this.solta('tronco_caido', at(q.x, 0, q.z, 0, q.yaw + (i % 2 ? 0.12 : -0.14), 0, 1 + q.hw * 0.1, 1, 1)); });
    this.casulos = CASULOS.map(([s, off]) => { const q = ponto(s, off); return this.solta('casulo', at(q.x, 0, q.z, 0, s, 0, 1)); });
    this.solta('bar', at(BAR.x, 0, BAR.z, 0, 0, 0, 1));
    this.solta('bar_lampada', at(BAR.x, 0, BAR.z, 0, 0, 0, 1), g, 0xffc070);
    this.buscas = BUSCAS.map((b) => this.solta(b.id, at(b.x, 0, b.z, 0, b.yaw, 0, 1)));
    for (const b of BUSCAS) arena.colliders.push({ x: b.x, z: b.z, r: 0.75, h: 1.1 });
    const A = ponto(TRECHOS.arco);
    this.arco = this.solta('arco', at(A.x, 0, A.z, 0, A.yaw + Math.PI, 0, 1));
    this.solta('arco_luz', at(A.x, 0, A.z, 0, A.yaw + Math.PI, 0, 1), g, 0xffb050);
    this.vila = [this.solta('vila', at(A.x, 0, A.z - 4, 0, 0, 0, 1)), this.solta('vila_luz', at(A.x, 0, A.z - 4, 0, 0, 0, 1), g, 0xffa850)];
    this.vila.forEach((o) => { o.castShadow = false; o.visible = false; });
    // o que fecha o caminho: troncos arrancados na boca do pátio (a fuga acaba ali) e na saída dele (abre quando ela morre)
    this.portas = TRECHOS.patio.map((s, k) => {
      const h = new THREE.Group(), q = ponto(s + (k ? 0.9 : -0.9));
      for (let i = 0; i < 6; i++) this.solta('tronco_caido', at(q.x + Math.cos(q.yaw) * (i - 2.5) * 2.1, 0.25 + (i % 3) * 0.65, q.z - Math.sin(q.yaw) * (i - 2.5) * 2.1, (i % 2 ? 0.5 : -0.4), q.yaw + (i - 2.5) * 0.35, (i % 3 - 1) * 0.35, 1.2, 1.5, 1.5), h);
      h.visible = false;
      g.add(h);
      return h;
    });

    // o vale atrás do arco: o barranco desce até onde a vila está
    const vg = new THREE.PlaneGeometry(170, 90, 24, 18).rotateX(-Math.PI / 2), V = vg.attributes.position;
    for (let i = 0; i < V.count; i++) { const d = 45 - V.getZ(i), x = V.getX(i); V.setY(i, -8.3 * Math.min(1, Math.max(0, d - 1) / 15) ** 0.8 - 0.05 + (d > 3 ? Math.sin(x * 0.31 + d * 0.4) * 0.35 : 0)); }
    vg.computeVertexNormals();
    const vale = new THREE.Mesh(vg, new THREE.MeshStandardMaterial({ color: 0x3c4030, roughness: 1 }));
    vale.position.set(A.x, 0, zFim - 45);
    vale.visible = false;
    g.add(vale);
    this.vila.push(vale);

    // ---- as luzes (todas já aqui: uma luz nova no meio do jogo recompila tudo)
    this.hemi = new THREE.HemisphereLight(NOITE.sky, NOITE.ground, NOITE.hemi);
    this.moon = new THREE.DirectionalLight(0x86a2cc, 0.75);
    this.moon.position.set(-20, 40, 10);
    this.lamp = new THREE.PointLight(0xffb060, 26, 20, 1.5); // a lâmpada dos fundos do bar; de manhã, as lamparinas do arco
    this.lamp.position.set(BAR.x - 3.2, 2.7, BAR.z + 1.2);
    this.red = new THREE.PointLight(0xff2a20, 0, 20, 1.4);   // a espiral da Aracnasita
    this.fire = new THREE.PointLight(0xff7a28, 0, 60, 1.1);  // a mata pegando fogo
    g.add(this.hemi, this.moon, this.lamp, this.red, this.fire);
  }

  // durante uma cena os rostos precisam aparecer
  cena() { this.hemi.intensity = Math.max(this.hemi.intensity, NOITE.hemi * 1.7); }
  fecha(k, on) { this.portas[k].visible = on; }

  // s: onde está cada pessoa (m de caminho); clareia: 0 (noite) ou 1 (a manhã, conforme anda)
  update(dt, ss, clareia, olho, patio = 0) {
    this.t += dt;
    this.aberto = (this.aberto || 0) + (patio - (this.aberto || 0)) * Math.min(1, dt * 1.5); // nos fundos do bar a névoa abre: dá para ver a luta
    const dens = NOITE.dens - 0.017 * this.aberto;
    for (const l of this.lotes) l.h.visible = ss.some((s) => Math.abs(l.s - s) < LONGE);
    this.dawn += Math.max(-dt * 0.5, Math.min(dt * 0.25, clareia - this.dawn));
    const F = this.scene.fog, k = this.dawn;
    if (k <= 0) { this.hemi.intensity = NOITE.hemi * (1 + 0.25 * this.aberto); F.density = dens; return; }
    const u = Math.max(0, Math.min(1, (olho - TRECHOS.manha + 8) / (TRECHOS.arco - TRECHOS.manha + 4)));
    let i = MANHA.findIndex((m) => m[0] >= u);
    i = Math.max(1, i);
    const a = MANHA[i - 1], b = MANHA[i], f = (u - a[0]) / (b[0] - a[0]);
    this.cor.set(a[1]).lerp(this.c2.set(b[1]), f);
    F.color.set(NOITE.fog).lerp(this.cor, k);
    this.scene.background.copy(F.color);
    F.density = dens + (a[3] + (b[3] - a[3]) * f - dens) * k;
    this.hemi.intensity = NOITE.hemi + (a[2] + (b[2] - a[2]) * f - NOITE.hemi) * k;
    this.hemi.color.set(NOITE.sky).lerp(this.c2.set(0xc8d0d6), k * u);
    this.fire.intensity = k * (1 - u) * (70 + Math.sin(this.t * 5.3) * 9 + Math.sin(this.t * 8.1) * 6);
    if (u > 0.5 && !this.noArco) { this.noArco = true; const A = ponto(TRECHOS.arco); this.lamp.position.set(A.x, 3.1, A.z + 0.8); this.lamp.intensity = 22; }
    this.vila.forEach((o) => { o.visible = u > 0.72; });
  }
}

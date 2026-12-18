// AS PAREDES DE PEDRA DAS MINAS (dono, 2026-12-18: "deviam ter paredes de pedras para impedir de ir de uma sala pra outra
// antes da hora. Dai chegaria o minerador depois de acabar a sala e ele quebraria a parede com a picareta") e o PONTO DE
// RETOMADA da caverna (dono, no mesmo dia: "quando fui pro meu save, ele voltou pro inicio da caverna").
// Cinco desmoronamentos, um antes de cada trecho. Quem segura o jogador é a área andável (arena.bounds.rects): a sala
// seguinte só entra nela quando a parede cai, então esquiva e teleporte também não passam. As pedras são só o desenho.
// Tudo em coordenadas locais da caverna (x = leste, z = sul), como em pve/minas.js.
import * as THREE from 'three';

// o trecho de cada sala: 0 = aberto desde o começo; n = abre quando a parede n (GATES[n - 1]) cai
export const ZONE_STAGE = { boca: 0, escada: 0, trilho: 0, verde: 1, vermelha: 2, azul: 3, porta: 4, subida: 5, pretos: 5 };

// to: o ponto do caminho do Minerador (ROUTE) que fica do outro lado; stand: onde ele para e bate; a parede vai de a até b
export const GATES = [
  { zone: 'verde', to: 5, stand: [26.9, 38], a: [29, 32.5], b: [29, 42] },
  { zone: 'vermelha', to: 8, stand: [45, 41.9], a: [40, 44], b: [50, 44] },
  { zone: 'azul', to: 11, stand: [30.2, 63.9], a: [24, 66], b: [34, 66] },
  { zone: 'porta', to: 15, stand: [54.8, 72], a: [57, 66], b: [57, 76] },
  { zone: 'pretos', to: 17, stand: [66, 67.1], a: [62, 65], b: [70, 65] },
];
const HALF = 0.9; // meia grossura da parede: até onde o corpo chega
export const BREAK = { hits: 3, every: 0.95, at: 0.28, fall: 1.5 }; // as picaretadas e a queda das pedras (s)

// a área andável com `open` paredes derrubadas: as salas já abertas, cortadas na parede que ainda está de pé
export function openRects(rooms, open) {
  const g = GATES[open];
  return rooms.filter((r) => ZONE_STAGE[r.zone] <= open).map((r) => {
    if (!g) return r;
    if (g.a[0] === g.b[0]) return r.x0 < g.a[0] && r.x1 > g.a[0] - HALF ? { ...r, x1: g.a[0] - HALF } : r;
    // paredes deitadas: o lado de lá é +z nas minas e −z na subida para os pretos
    const south = g.stand[1] < g.a[1];
    if (r.x1 <= g.a[0] || r.x0 >= g.b[0]) return r;
    if (south) return r.z0 < g.a[1] && r.z1 > g.a[1] - HALF ? { ...r, z1: g.a[1] - HALF } : r;
    return r.z1 > g.a[1] && r.z0 < g.a[1] + HALF ? { ...r, z0: g.a[1] + HALF } : r;
  });
}

// O PONTO DE RETOMADA de um save de ANTES dele existir: as cenas já vistas na tentativa dizem até onde a pessoa foi
export function minasFromScenes(scenes = []) {
  const seen = (id) => scenes.includes(`santo_berco_${id}`);
  if (seen('simbolo') || seen('minas_verdade')) return { open: 5, wi: 19, rooms: { verde: true, vermelha: true, azul: true }, doorSeen: true, boss: true, truth: true };
  if (seen('minas_pretos')) return { open: 5, wi: 19, rooms: { verde: true, vermelha: true, azul: true }, doorSeen: true };
  if (seen('minas_azul')) return { open: 3, wi: 12, rooms: { verde: true, vermelha: true } };
  if (seen('minas_vermelha')) return { open: 2, wi: 8, rooms: { verde: true } };
  if (seen('minas_verde')) return { open: 1, wi: 5, rooms: {} };
  return null;
}

const rnd = (i) => { const s = Math.sin(i * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); };
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const P = new THREE.Vector3();
const S = new THREE.Vector3();

// uma parede: pedras encaixadas (uma malha instanciada) do chão ao teto. hit() a faz tremer; fall() a derruba
export class RockWall {
  constructor(gate, { origin, map, color, group }) {
    this.g = gate;
    this.k = 0; // tremor da última picaretada
    this.t = -1; // ≥ 0: caindo
    const along = new THREE.Vector3(gate.b[0] - gate.a[0], 0, gate.b[1] - gate.a[1]);
    const len = along.length();
    along.normalize();
    const out = new THREE.Vector3(gate.stand[0] - gate.a[0], 0, gate.stand[1] - gate.a[1]);
    out.addScaledVector(along, -out.dot(along)).normalize(); // para o lado de quem vem
    this.out = out;
    this.center = new THREE.Vector3(origin.x + (gate.a[0] + gate.b[0]) / 2, 0, origin.z + (gate.a[1] + gate.b[1]) / 2);
    this.hitAt = new THREE.Vector3(origin.x + gate.stand[0], 1.5, origin.z + gate.stand[1]).addScaledVector(out, -1.3);
    this.rocks = [];
    const cols = Math.ceil((len + 1.6) / 1.25);
    const rows = 5;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * 37 + c * 5 + gate.to * 101;
      const u = -0.8 + ((c + 0.5 + (r % 2 ? 0.45 : 0)) / cols) * (len + 1.6);
      const size = 0.82 + rnd(i) * 0.42 - r * 0.035;
      this.rocks.push({
        p: new THREE.Vector3(origin.x + gate.a[0], 0.35 + r * 1.02 + (rnd(i + 1) - 0.5) * 0.3, origin.z + gate.a[1]).addScaledVector(along, u).addScaledVector(out, (rnd(i + 2) - 0.5) * 0.6 - r * 0.06),
        e: [rnd(i + 3) * 6.3, rnd(i + 4) * 6.3, rnd(i + 5) * 6.3],
        s: [size * (0.95 + rnd(i + 6) * 0.35), size * (0.8 + rnd(i + 7) * 0.25), size * (0.9 + rnd(i + 8) * 0.3)],
        // a queda: para os dois lados da passagem, um pouco para quem vê; o que sobraria no meio do caminho some
        v: along.clone().multiplyScalar((u < len / 2 ? -1 : 1) * (0.6 + rnd(i + 9) * 1.8)).addScaledVector(out, (rnd(i + 10) - 0.6) * 1.8).setY(0.6 + rnd(i + 11) * 1.8),
        w: (rnd(i + 12) - 0.5) * 7,
        delay: (1 - r / rows) * 0.06 + rnd(i + 13) * 0.14,
        edge: Math.min(u, len - u) < 1.3 && r < 2,
      });
    }
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const at = geo.attributes.position;
    // os vértices repetidos (faces soltas) andam juntos: o desvio sai da posição
    for (let v = 0; v < at.count; v++) {
      const x = at.getX(v), y = at.getY(v), z = at.getZ(v);
      const n = 0.82 + rnd(Math.round(x * 50) * 3 + Math.round(y * 50) * 7 + Math.round(z * 50) * 13) * 0.34;
      at.setXYZ(v, x * n, y * n, z * n);
    }
    geo.computeVertexNormals();
    this.map = map;
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, map, bumpMap: map, bumpScale: 2, roughness: 0.94 }), this.rocks.length);
    this.mesh.name = `minas_parede_${gate.zone}`;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    const C = new THREE.Color();
    this.rocks.forEach((_, i) => this.mesh.setColorAt(i, C.setHex(color).multiplyScalar(1.25 + rnd(i * 3 + gate.to) * 0.55)));
    group.add(this.mesh);
    this.draw();
  }

  draw() {
    const fall = this.t;
    this.rocks.forEach((R, i) => {
      P.copy(R.p);
      E.set(R.e[0], R.e[1], R.e[2]);
      let k = 1;
      if (fall >= 0) {
        const t = Math.max(0, fall - R.delay);
        P.addScaledVector(R.v, t);
        P.y = Math.max(0.16, R.p.y + R.v.y * t - 9 * t * t);
        E.x += R.w * Math.min(t, 0.7);
        k = R.edge ? 1 - Math.min(1, t) * 0.45 : Math.max(0, 1 - Math.max(0, fall - 0.55) / (BREAK.fall - 0.55));
      } else if (this.k > 0) {
        P.x += (rnd(i + Math.floor(this.k * 60)) - 0.5) * 0.12 * this.k;
        P.z += (rnd(i + 9 + Math.floor(this.k * 60)) - 0.5) * 0.12 * this.k;
      }
      M.compose(P, Q.setFromEuler(E), S.set(R.s[0] * k, R.s[1] * k, R.s[2] * k));
      this.mesh.setMatrixAt(i, M);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  hit() { this.k = 1; }
  fall() { this.t = 0; }

  // devolve true quando as pedras pararam (fica só o entulho dos cantos)
  update(dt) {
    if (this.t >= 0) { this.t += dt; this.draw(); return this.t >= BREAK.fall; }
    if (this.k > 0) { this.k = Math.max(0, this.k - dt * 4); this.draw(); }
    return false;
  }

  // só o entulho (retomando a fase, as paredes já derrubadas)
  settle() { this.t = BREAK.fall; this.draw(); }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}

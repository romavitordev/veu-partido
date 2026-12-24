// O CARENTE (tools/blender/char_carente.py): os braços a mais, os tentáculos, a cauda com o menino pendurado e o ferrão têm
// osso próprio, fora do esqueleto dos lutadores. Aqui eles se mexem: respiram sozinhos e obedecem aos golpes por uma `mood`
// { foice, garra, louva, cauda, ferrao, tenta } de 0 a 1 (pve/hotelCarente.js e combat/carentePowers.js). Só visual.
// PROPOSTA: o balanço e as poses de ataque.
import * as THREE from 'three';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const Q = new THREE.Quaternion(), E = new THREE.Quaternion();
export const MOODS = ['foice', 'garra', 'louva', 'cauda', 'ferrao', 'tenta'];

export class CarenteLimbs {
  constructor(rig) {
    this.rig = rig;
    this.t = 0;
    this.want = Object.fromEntries(MOODS.map((k) => [k, 0]));
    this.now = { ...this.want };
    this.b = {};
    rig.root.updateMatrixWorld(true);
    const rq = rig.root.getWorldQuaternion(new THREE.Quaternion()).invert();
    rig.body.traverse((o) => {
      if (!o.isBone || !/^(fo|ma|ga|an|te|ca)[A-D][LR]?$|^(menino|ferrao)$/.test(o.name)) return;
      const pq = rq.clone().multiply(o.parent.getWorldQuaternion(new THREE.Quaternion())).invert(); // eixos do personagem no espaço do pai
      this.b[o.name] = { o, rest: o.quaternion.clone(), x: X.clone().applyQuaternion(pq), y: Y.clone().applyQuaternion(pq), z: Z.clone().applyQuaternion(pq), size: o.scale.clone() };
    });
  }
  set(name, v) { this.want[name] = v; }
  calm() { for (const k of MOODS) this.want[k] = 0; }
  turn(name, x = 0, y = 0, z = 0) {
    const B = this.b[name];
    if (!B) return;
    B.o.quaternion.copy(B.rest);
    Q.identity();
    if (x) Q.premultiply(E.setFromAxisAngle(B.x, x));
    if (y) Q.premultiply(E.setFromAxisAngle(B.y, y));
    if (z) Q.premultiply(E.setFromAxisAngle(B.z, z));
    B.o.quaternion.premultiply(Q);
  }
  update(dt) {
    this.t += dt;
    const t = this.t, w = this.now, k = Math.min(1, dt * 13), s = Math.sin;
    for (const m of MOODS) w[m] += (this.want[m] - w[m]) * k;
    for (const side of ['L', 'R']) {
      const q = side === 'L' ? 1 : -1, f = q * 0.9;
      // as foices de cima: dobradas, abrem e descem juntas
      this.turn('foA' + side, -0.75 * w.foice + 0.05 * s(t * 1.5 + f), 0, q * (0.35 * w.foice + 0.03 * s(t * 1.1 + f)));
      this.turn('foB' + side, 0.5 * w.foice + 0.06 * s(t * 1.7 + f));
      this.turn('foC' + side, 0.9 * w.foice + 0.05 * s(t * 2.1 + f));
      this.turn('gaA' + side, -0.85 * w.garra + 0.05 * s(t * 1.2 - f), 0, q * 0.25 * w.garra);
      this.turn('gaB' + side, -0.3 * w.garra + 0.06 * s(t * 1.45 - f));
      this.turn('gaC' + side, 0.5 * w.garra + 0.05 * s(t * 1.9 - f));
      this.turn('maA' + side, -0.7 * w.louva + 0.05 * s(t * 2.0 + f), q * -0.2 * w.louva);
      this.turn('maB' + side, -0.5 * w.louva + 0.09 * s(t * 2.6 + f));
      this.turn('maC' + side, 0.12 * s(t * 3.4 + f));
      this.turn('anA' + side, 0.1 * s(t * 2.3 + f), 0, q * 0.07 * s(t * 1.7));
      this.turn('anB' + side, 0.16 * s(t * 2.9 + f));
      for (const [i, n] of ['teA', 'teB', 'teC'].entries()) this.turn(n + side, 0.1 * (i + 1) * s(t * 2.2 - i * 0.7 + f) - 0.5 * w.tenta, 0, q * 0.08 * (i + 1) * s(t * 1.6 - i * 0.6));
    }
    // a cauda ondula e, no golpe, chicoteia por cima
    for (const [i, n] of ['caA', 'caB', 'caC', 'caD'].entries()) this.turn(n, 0.07 * (i + 1) * s(t * 1.3 - i * 0.8) + 0.42 * w.cauda, 0.08 * (i + 1) * s(t * 0.9 - i * 0.6), 0.05 * s(t * 1.1 - i));
    this.turn('menino', 0.12 * s(t * 1.3 - 3), 0.3 * s(t * 0.7), 0.1 * s(t * 1.1));
    const F = this.b.ferrao;
    if (F) { this.turn('ferrao', 0.05 * s(t * 2.4)); F.o.scale.copy(F.size).multiplyScalar(1 + 0.75 * w.ferrao); }
  }
}

// no modo de luta os membros acompanham o lutador (Fighter.updateVisuals chama rig.tickers): cada golpe da ficha diz a sua
// `mood`, e os poderes usam f.carenteMood (combat/carentePowers.js)
const ACT = new Set(['ability', 'special', 'specialStart']);
const CARGA = { foice: 0.5, louva: 0.8, tenta: 0.6 };
export function addCarenteProps(rig) {
  if (!rig.body) return;
  const L = rig.carente = new CarenteLimbs(rig);
  (rig.tickers || (rig.tickers = [])).push((dt, f) => {
    const act = ACT.has(f.state);
    if (!act) { if (f.carenteMood) f.carenteMood = null; if (f.menino) f.menino.stop(); } // segurança: fora do golpe, o corpo é o grande
    const M = f.state === 'attack' ? f.combo?.strike?.mood : f.state === 'ranged' ? f.def.ranged?.mood : act ? f.carenteMood || CARGA : f.state === 'charging' ? CARGA : null;
    for (const k of MOODS) L.set(k, M?.[k] || 0);
    L.update(dt);
  });
}

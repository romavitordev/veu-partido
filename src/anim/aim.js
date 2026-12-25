import * as THREE from 'three';

// A MIRA (dono, 2026-12-25: "uma pistola que está com defeito é a do Arthur OSNF", "melhorar a animação e o ângulo do especial do
// Arthur Cervero"). Nos clipes de tiro a arma visível na mão direita deixa de seguir o antebraço: o cano (−Y da peça) aponta para a
// frente do lutador, com o topo (+Z) para cima. No RIFLE a coronha encosta no ombro direito e a mão esquerda segura a frente da arma
// (IK de dois ossos). recoil: o coice, de 1 a 0 (Fighter.fireProjectile e as cenas). Conferir com dev/gunCheck.js.
// DUAS ARMAS (Clarissa: as pistolas e as Uzis): os clipes do modo 'duas' miram as duas mãos, cada uma com o próprio coice (recoil e
// recoilL). anim.aimAlvo (Vector3) faz as duas apontarem para um ponto (de cabeça para baixo no cabo, no mergulho); senão, em frente.
// Na peça: userData.muzzle (obrigatório), userData.butt = da mão até a soleira (m), userData.fore = da mão até a mão esquerda (m).
const MODE = { point: 'pistola', shoot_rifle: 'rifle', shoot_sniper: 'rifle', sniper_kneel: 'rifle', sniper_fire: 'rifle', abutre_deita: 'bipe', abutre_tiro: 'bipe', aaron_pendura: 'alto', gun_head: 'cabeca',
  espia_duas: 'duas', espia_duas_anda: 'duas', espia_mergulho: 'duas', espia_mergulho_e: 'duas', espia_joelho: 'duas', espia_despede: 'duas', espia_cabo: 'duas', espia_cabo_tiro: 'duas', espia_pernas: 'duas', espia_queima: 'duas', calam_rajada: 'duas' };
const UP = new THREE.Vector3(0, 1, 0);
const F = new THREE.Vector3(), R = new THREE.Vector3(), Uv = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Vector3(), H = new THREE.Vector3(), T = new THREE.Vector3();
const N = new THREE.Vector3(), P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
const Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), QI = new THREE.Quaternion(), M = new THREE.Matrix4();

function gunsOf(rig, side = 'R') {
  const key = 'aimGuns' + side;
  if (rig[key]) return rig[key];
  const list = [];
  for (const o of Object.values(rig.props || {})) {
    if (!o || !o.isObject3D || o.parent !== rig.sockets['hand' + side]) continue;
    let mz = o.userData.muzzle;
    if (!mz && rig.muzzle) for (let q = rig.muzzle; q; q = q.parent) if (q === o) mz = rig.muzzle;
    if (mz) list.push({ o, base: o.quaternion.clone(), len: -mz.position.y });
  }
  return (rig[key] = list);
}

// o cano de `x` na direção D (mundo), com o topo para cima e o coice levantando o cano
function point(x, D, up, w) {
  D.addScaledVector(UP, up).normalize();
  Uv.copy(UP).addScaledVector(D, -UP.dot(D));
  if (Uv.lengthSq() < 1e-4) Uv.copy(R).cross(D);
  Uv.normalize();
  N.copy(D).negate(); // −Y da peça = frente
  M.makeBasis(A.crossVectors(N, Uv), N, Uv);
  Q.setFromRotationMatrix(M);
  x.o.parent.getWorldQuaternion(Q1).invert();
  x.o.quaternion.copy(x.base).slerp(Q.premultiply(Q1), w);
}

// gira um osso no mundo: leva a direção `from` até `to` (com o peso w)
function turn(node, from, to, w) {
  Q.setFromUnitVectors(from.normalize(), to.normalize());
  if (w < 1) Q.slerp(QI, 1 - w);
  node.parent.getWorldQuaternion(Q1);
  node.quaternion.premultiply(Q1).premultiply(Q).premultiply(Q1.invert());
  node.updateWorldMatrix(false, true);
}

// IK de dois ossos: ombro + cotovelo levam a mão até T; pole = para onde o cotovelo dobra
function reach(rig, side, pole, w) {
  const s = rig.joints['s' + side], e = rig.joints['e' + side], h = rig.sockets['hand' + side];
  if (!s || !e || !h) return;
  s.getWorldPosition(S); e.getWorldPosition(E); h.getWorldPosition(H);
  const a = E.distanceTo(S), b = H.distanceTo(E);
  N.subVectors(T, S);
  const d = Math.min(a + b - 0.004, Math.max(Math.abs(a - b) + 0.01, N.length()));
  N.normalize();
  P.copy(pole).addScaledVector(N, -pole.dot(N)).normalize();
  const c = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d)));
  A.copy(N).multiplyScalar(c).addScaledVector(P, Math.sqrt(1 - c * c));
  turn(s, B.subVectors(E, S), A, w);
  e.getWorldPosition(E); h.getWorldPosition(H);
  A.copy(S).addScaledVector(N, d).sub(E);
  turn(e, B.subVectors(H, E), A, w);
}

export function aimGun(anim, dt) {
  const rig = anim.rig;
  if (!rig.sockets || !rig.sockets.handR || !rig.props) return;
  const mode = MODE[anim.currentName];
  if (!mode && !anim.aimW) return;
  const g = gunsOf(rig).find((x) => x.o.visible);
  const duas = mode === 'duas';
  if (duas) anim.aimDuas = true;
  const gl = anim.aimDuas ? gunsOf(rig, 'L').find((x) => x.o.visible) : null;
  const want = mode && g ? 1 : 0;
  const k = dt <= 0 || dt >= 0.1 ? 1 : Math.min(1, dt * 20);
  anim.aimW = (anim.aimW || 0) + (want - (anim.aimW || 0)) * k;
  if (anim.recoil) anim.recoil = anim.recoil < 0.02 ? 0 : anim.recoil * Math.exp(-dt * 8);
  if (anim.recoilL) anim.recoilL = anim.recoilL < 0.02 ? 0 : anim.recoilL * Math.exp(-dt * 8);
  if (!g || anim.aimW < 0.01) {
    anim.aimW = want ? anim.aimW : 0;
    for (const x of anim.aimDuas ? [...gunsOf(rig), ...gunsOf(rig, 'L')] : gunsOf(rig)) x.o.quaternion.copy(x.base);
    anim.aimDuas = false;
    return;
  }
  const w = anim.aimW;
  const root = rig.root || rig.group;
  root.getWorldQuaternion(Q);
  F.set(0, 0, 1).applyQuaternion(Q).setY(0).normalize(); // a frente do lutador, na horizontal
  R.crossVectors(F, UP).normalize(); // a direita dele
  const kick = anim.recoil || 0;
  const rifle = mode === 'rifle' || mode === 'bipe' || mode === 'alto' || (!mode && g.len > 0.45);
  if (mode === 'cabeca') { // o cano na própria têmpora (Caíto): a mão ao lado da cabeça, o cano para dentro
    rig.joints.hd.getWorldPosition(T);
    T.addScaledVector(UP, 0.12).addScaledVector(F, 0.03).addScaledVector(R, 0.13 + g.len * g.o.scale.x);
    reach(rig, 'R', A.copy(UP).multiplyScalar(-0.6).addScaledVector(R, 1).clone(), w);
    F.copy(R).negate();
  }
  if (rifle && mode && mode !== 'alto') { // a coronha no ombro: a mão da pegada fica à frente do ombro direito, um pouco para dentro
    rig.joints.sR.getWorldPosition(T);
    T.addScaledVector(F, (g.o.userData.butt ?? 0.3) - 0.05 * kick).addScaledVector(UP, g.o.userData.altura ? 0.02 : -0.05).addScaledVector(R, -0.045);
    if (mode === 'bipe') T.y = root.getWorldPosition(H).y + 0.21; // deitado: o bipé no chão manda na altura
    reach(rig, 'R', A.copy(UP).multiplyScalar(-1).addScaledVector(R, 0.75).clone(), w);
  }
  if (mode === 'alto') F.addScaledVector(UP, -Math.tan(Math.min(1.2, anim.aimPitch || 0))).normalize(); // pendurado no cabo (Aaron): aponta para baixo, no alvo
  if (duas || (!mode && gl)) {
    if (duas && anim.aimPitch) F.addScaledVector(UP, -Math.tan(Math.min(1.2, anim.aimPitch))).normalize();
    for (const [x, k2] of [[g, kick], [gl, anim.recoilL || 0]]) {
      if (!x) continue;
      if (anim.aimAlvo) B.copy(anim.aimAlvo).sub(x.o.getWorldPosition(H)).normalize(); else B.copy(F);
      point(x, B, 0.2 * k2, w);
    }
    return;
  }
  point(g, F, (rifle ? 0.05 : 0.24) * kick, w); // o coice levanta o cano
  if (rifle && mode && mode !== 'alto') { // a mão esquerda por baixo da frente da arma
    g.o.updateWorldMatrix(true, false);
    T.set(0, -(g.o.userData.fore ?? Math.min(0.34, g.len * 0.5)), -0.035).applyMatrix4(g.o.matrixWorld);
    reach(rig, 'L', A.copy(UP).multiplyScalar(-1).addScaledVector(R, -0.5).clone(), w);
  }
}

// O CORPO DAS ARANHAS da Floresta (tools/blender/npc_aranha_lib.py): a Aracnasita, a adulta e a Desovada usam as mesmas juntas, então
// a pose é uma só. As juntas estão alinhadas com os eixos do mundo: cada pata gira no rumo dela (`k`, o eixo que a levanta).
import * as THREE from 'three';
import { buildNpcModel } from './npcRig.js';
import { SETTINGS } from '../config/settings.js';

const AZ = [0.42, 1.12, 1.98, 2.68]; // o rumo de cada par, a partir da frente (o da Desovada, que não tem cotovelo)
const Y = new THREE.Vector3(0, 1, 0), q1 = new THREE.Quaternion();

// { root, scene, scale, J: { body, head, jaw, belly, sac, legs: [{ hip, knee, s, i, k }] } } ou null (o .glb não carregou)
export function aranhaRig(id, scale = 1, outline = 0.012) {
  const M = buildNpcModel(id, { outline });
  if (!M) return null;
  M.scene.scale.setScalar(scale);
  M.root.traverse((o) => { if (o.isMesh) o.userData.sharedGeometry = true; }); // a geometria é de todas
  const legs = [];
  for (const L of ['L', 'R']) for (let i = 0; i < 4; i++) {
    const hip = M.joint(`leg${L}${i}`), knee = M.joint(`knee${L}${i}`) || null;
    if (!hip) continue;
    const s = Math.sign(hip.position.x) || 1;
    const o = knee ? new THREE.Vector3(knee.position.x, 0, knee.position.z).normalize() : new THREE.Vector3(s * Math.sin(AZ[i]), 0, Math.cos(AZ[i]));
    legs.push({ hip, knee, s, i, k: new THREE.Vector3(-o.z, 0, o.x), out: Math.atan2(o.x, o.z), lift: 0, bend: 0, swing: 0 });
  }
  const J = { body: M.joint('body'), head: M.joint('head'), jaw: M.joint('jaw'), belly: M.joint('belly'), sac: M.joint('sac'), legs };
  J.y0 = J.body.position.y;
  J.head?.scale.setScalar(1.25); // na arte a cabeça é grande e a boca nunca fecha
  // MEDO DE ARANHA (Opções): sem patas nem cara, só uma bola de lodo que anda
  if (SETTINGS.noSpiders && id !== 'aracnasita') {
    for (const l of legs) l.hip.visible = false;
    if (J.head) J.head.visible = false;
    J.body.scale.set(1.5, 1.5, 1.2);
    J.ball = true;
  }
  return { root: M.root, scene: M.scene, meshes: M.meshes, scale, J };
}

// a pose do quadro. o: { t, ph: a passada, walk: 0..1, low: 0..1 (o corpo desce), jaw, hx, hy (a cabeça), belly, roll,
//   legs: (l) => ({ lift, bend, swing, k }) o que cada pata faz além de andar (k: quanto manda; 1 = só isso) }, dt: suaviza
export function posar(R, o) {
  const { J } = R, w = o.walk ?? 0, low = o.low || 0, f = o.dt ? Math.min(1, o.dt * (o.fast || 11)) : 1;
  J.body.position.y = J.y0 * (J.ball ? 0.55 : 1) - low * 0.62 * J.y0 + Math.sin(o.t * 2.1) * 0.012 + Math.abs(Math.sin(o.ph || 0)) * 0.03 * w;
  J.body.rotation.set(o.tilt || 0, 0, o.roll || 0);
  if (J.head) J.head.rotation.set((o.hx || 0) + Math.sin(o.t * 1.7) * 0.05, (o.hy || 0) + Math.sin(o.t * 0.9) * 0.08, 0);
  if (J.jaw) J.jaw.rotation.x = o.jaw ?? 0.35 + Math.sin(o.t * 2.6) * 0.06;
  if (J.belly) J.belly.rotation.x = (o.belly || 0) + Math.sin(o.t * 1.4) * 0.03;
  for (const l of J.legs) {
    const ph = (o.ph || 0) + ((l.i + (l.s > 0 ? 1 : 0)) % 2) * Math.PI, up = Math.max(0, Math.cos(ph));
    let lift = up * 0.34 * w + low * 0.42, bend = -up * 0.4 * w - low * 0.2, swing = Math.sin(ph) * 0.26 * w;
    const m = o.legs?.(l);
    if (m) { const k = m.k ?? 1; lift = lift * (1 - k) + (m.lift || 0) * k; bend = bend * (1 - k) + (m.bend || 0) * k; swing = swing * (1 - k) + (m.swing || 0) * k; }
    l.lift += (lift - l.lift) * f; l.bend += (bend - l.bend) * f; l.swing += (swing - l.swing) * f;
    l.hip.quaternion.setFromAxisAngle(Y, -l.s * l.swing).multiply(q1.setFromAxisAngle(l.k, l.lift));
    l.knee?.quaternion.setFromAxisAngle(l.k, l.bend);
  }
}

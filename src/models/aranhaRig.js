// O CORPO DAS ARANHAS da Floresta (tools/blender/npc_aranha_lib.py): a Aracnasita, a adulta e a Desovada usam as mesmas juntas, então
// a pose é uma só. As juntas estão alinhadas com os eixos do mundo: cada pata gira no rumo dela (`k`, o eixo que a levanta).
import * as THREE from 'three';
import { buildNpcModel } from './npcRig.js';
import { SETTINGS } from '../config/settings.js';

const AZ = [0.42, 1.12, 1.98, 2.68]; // o rumo de cada par, a partir da frente (o da Desovada, que não tem cotovelo)
const Y = new THREE.Vector3(0, 1, 0), q1 = new THREE.Quaternion(), v1 = new THREE.Vector3(), m1 = new THREE.Matrix4(), q2 = new THREE.Quaternion(), RETO = new THREE.Quaternion();
const LONGE = [0.85, 0.79, 0.79, 0.9]; // do cotovelo à palma, para os modelos sem a junta da mão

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
    legs.push({ hip, knee, s, i, o, foot: M.joint(`foot${L}${i}`) || null, k: new THREE.Vector3(-o.z, 0, o.x), out: Math.atan2(o.x, o.z), lift: 0, bend: 0, swing: 0 });
  }
  const J = { body: M.joint('body'), head: M.joint('head'), jaw: M.joint('jaw'), belly: M.joint('belly'), sac: M.joint('sac'), legs };
  J.y0 = J.body.position.y;
  if (!legs[0]?.foot) J.head?.scale.setScalar(1.25); // os modelos antigos: na arte a cabeça é grande e a boca nunca fecha
  // MEDO DE ARANHA (Opções): sem patas nem cara, só uma bola de lodo que anda
  if (SETTINGS.noSpiders && id !== 'aracnasita') {
    for (const l of legs) l.hip.visible = false;
    if (J.head) J.head.visible = false;
    J.body.scale.set(1.5, 1.5, 1.2);
    J.ball = true;
  }
  return { root: M.root, scene: M.scene, meshes: M.meshes, scale, J };
}

// O ANDAR DE VERDADE (dono, 2026-12-25: "movimentação natural da aranha boss"): cada mão pousa e fica parada no chão enquanto o corpo passa
// por cima; só então levanta, quatro de cada vez, e o braço se dobra para alcançar onde ela está. O corpo cede quando as mãos batem.
export class Passada {
  // folga: quanto a mão fica para trás antes de levantar; alto: quanto ela sobe (os dois em tamanho 1)
  constructor(R, { folga = 0.34, alto = 0.3, onPe = null } = {}) {
    Object.assign(this, { R, folga, alto, onPe, cai: 0, vy: 0, tilt: 0, vel: new THREE.Vector3(), antes: null });
    this.L = R.J.legs.filter((l) => l.knee).map((l) => {
      const kn = l.knee.position, f = l.foot ? l.foot.position.clone() : l.o.clone().multiplyScalar(LONGE[l.i]).setY(-(R.J.y0 + l.hip.position.y + kn.y));
      const r1 = Math.hypot(kn.x, kn.z), r2 = f.x * l.o.x + f.z * l.o.z;
      Object.assign(l, { U: Math.hypot(r1, kn.y), W: Math.hypot(r2, f.y), a0: Math.atan2(kn.y, r1), b0: Math.atan2(f.y, r2), casa: l.hip.position.clone().add(kn).add(f).setY(0), hy: l.foot ? R.J.y0 + l.hip.position.y + kn.y + f.y : 0, pe: null, anda: 0, solta: 1 });
      return l;
    });
  }
  casa(l, pos, yaw, out) { const s = Math.sin(yaw), c = Math.cos(yaw), k = this.R.scale; return out.set(pos.x + (c * l.casa.x + s * l.casa.z) * k, pos.y || 0, pos.z + (-s * l.casa.x + c * l.casa.z) * k); }
  update(dt, pos, yaw) {
    if (!dt) return;
    const k = this.R.scale, a = this.antes || pos.clone(), v = v1.set((pos.x - a.x) / dt, 0, (pos.z - a.z) / dt);
    this.antes = (this.antes || new THREE.Vector3()).copy(pos);
    if (v.length() > 30) { for (const l of this.L) l.pe = null; v.set(0, 0, 0); } // pulou de lugar: pousa de novo
    const f = Math.min(1, dt * 9), px = this.vel.x, pz = this.vel.z;
    this.vel.x += (v.x - this.vel.x) * f; this.vel.z += (v.z - this.vel.z) * f;
    // arrancar deita o corpo para trás; frear, para a frente
    const ac = ((this.vel.x - px) * Math.sin(yaw) + (this.vel.z - pz) * Math.cos(yaw)) / dt;
    this.tilt += (Math.max(-0.12, Math.min(0.12, -ac * 0.012)) - this.tilt) * Math.min(1, dt * 7);
    this.vy += (-this.cai * 160 - this.vy * 15) * dt; this.cai += this.vy * dt;
    const sp = Math.hypot(this.vel.x, this.vel.z), T = Math.max(0.13, Math.min(0.4, (this.folga * k * 1.3) / Math.max(sp, 1))), lead = Math.min(sp * T * 0.55 + (sp > 0.4 ? this.folga * k * 0.5 : 0), this.folga * k * 1.4);
    const q = new THREE.Vector3(), grupo = (l) => (l.i + (l.s > 0 ? 1 : 0)) % 2, noAr = [0, 0];
    for (const l of this.L) if (l.anda > 0 && l.anda < 0.72) noAr[grupo(l)]++;
    for (const l of this.L) {
      if (l.livre) continue;
      this.casa(l, pos, yaw, q);
      if (sp > 0.1) { q.x += (this.vel.x / sp) * lead; q.z += (this.vel.z / sp) * lead; }
      if (!l.pe) { l.pe = l.foot && l.volta ? l.foot.getWorldPosition(new THREE.Vector3()) : q.clone(); if (l.volta) l.pe.y -= l.hy * k; if (l.volta) { l.de = l.pe.clone(); l.para = q.clone(); l.anda = 0.001; l.T = 0.26; } l.volta = false; continue; }
      if (l.anda > 0) {
        l.anda = Math.min(1, l.anda + dt / l.T);
        if (l.anda < 0.7) l.para.lerp(q, Math.min(1, dt * 12));
        const e = l.anda * l.anda * (3 - 2 * l.anda);
        l.pe.lerpVectors(l.de, l.para, e); l.pe.y += Math.sin(Math.PI * Math.min(1, l.anda * 1.08)) * this.alto * k;
        if (l.anda >= 1) { l.anda = 0; l.pe.copy(l.para); this.vy -= 0.09; this.onPe?.(l, sp); }
        continue;
      }
      const longe = Math.hypot(l.pe.x - q.x, l.pe.z - q.z), lim = this.folga * k * (sp > 0.3 ? 1 : 0.35);
      if (longe > lim * (noAr[1 - grupo(l)] ? 2.6 : 1)) { l.anda = 0.001; l.T = T * (1 + (l.i % 2) * 0.12); l.de = l.pe.clone(); l.para = q.clone(); noAr[grupo(l)]++; }
    }
  }
  // quanto levantar, dobrar e girar para a mão chegar em `pe` (dois ossos no plano da pata); inv: do mundo para o corpo
  alcanca(l, inv) {
    v1.copy(l.pe).setY(l.pe.y + l.hy * this.R.scale).applyMatrix4(inv).sub(l.hip.position); // o punho fica acima da palma
    let th = Math.atan2(v1.x, v1.z) - l.out;
    while (th > Math.PI) th -= Math.PI * 2; while (th < -Math.PI) th += Math.PI * 2;
    const r = Math.hypot(v1.x, v1.z), D = Math.max(Math.abs(l.U - l.W) * 1.05, Math.min((l.U + l.W) * 0.985, Math.hypot(r, v1.y))), base = Math.atan2(v1.y, r);
    const a = base + Math.acos(Math.max(-1, Math.min(1, (l.U * l.U + D * D - l.W * l.W) / (2 * l.U * D))));
    const b = Math.atan2(D * Math.sin(base) - l.U * Math.sin(a), D * Math.cos(base) - l.U * Math.cos(a));
    return { lift: a - l.a0, bend: b - l.b0 - (a - l.a0), swing: -l.s * Math.max(-1.1, Math.min(1.1, th)) };
  }
}

// a pose do quadro. o: { t, ph: a passada, walk: 0..1, low: 0..1 (o corpo desce), jaw, hx, hy (a cabeça), belly, roll,
//   legs: (l) => ({ lift, bend, swing, k }) o que cada pata faz além de andar (k: quanto manda; 1 = só isso) }, dt: suaviza
export function posar(R, o) {
  const { J } = R, w = o.walk ?? 0, low = o.low || 0, f = o.dt ? Math.min(1, o.dt * (o.fast || 11)) : 1;
  J.body.position.y = J.y0 * (J.ball ? 0.55 : 1) - low * 0.62 * J.y0 + Math.sin(o.t * 2.1) * 0.012 + Math.abs(Math.sin(o.ph || 0)) * 0.03 * w;
  const W = o.passada;
  if (W) { J.body.position.y = J.y0 - low * 0.62 * J.y0 + Math.sin(o.t * 1.6) * 0.014 + W.cai; }
  J.body.rotation.set((o.tilt || 0) + (W?.tilt || 0), 0, o.roll || 0);
  if (W) { J.body.updateWorldMatrix(true, false); m1.copy(J.body.matrixWorld).invert(); }
  if (J.head) J.head.rotation.set((o.hx || 0) + Math.sin(o.t * 1.7) * 0.05, (o.hy || 0) + Math.sin(o.t * 0.9) * 0.08, 0);
  if (J.jaw) J.jaw.rotation.x = o.jaw ?? 0.35 + Math.sin(o.t * 2.6) * 0.06;
  if (J.belly) J.belly.rotation.x = (o.belly || 0) + Math.sin(o.t * 1.4) * 0.03;
  for (const l of J.legs) {
    const ph = (o.ph || 0) + ((l.i + (l.s > 0 ? 1 : 0)) % 2) * Math.PI, up = Math.max(0, Math.cos(ph));
    let lift = up * 0.34 * w + low * 0.42, bend = -up * 0.4 * w - low * 0.2, swing = Math.sin(ph) * 0.26 * w;
    const m = o.legs?.(l);
    if (W && l.casa) {
      const livre = !!m && (m.k ?? 1) > 0.9;
      if (livre) { l.pe = null; l.volta = true; l.solta = 0; } // a pata que está golpeando não pisa
      l.livre = livre;
      if (!livre && l.pe) { const p = W.alcanca(l, m1); lift = p.lift; bend = p.bend; swing = p.swing; l.solta = Math.min(1, l.solta + (o.dt || 0) * 4); }
    }
    if (m) { const k = m.k ?? 1; lift = lift * (1 - k) + (m.lift || 0) * k; bend = bend * (1 - k) + (m.bend || 0) * k; swing = swing * (1 - k) + (m.swing || 0) * k; }
    const g = W && l.pe && !l.livre ? Math.max(f, l.solta) : f;
    l.lift += (lift - l.lift) * g; l.bend += (bend - l.bend) * g; l.swing += (swing - l.swing) * g;
    l.hip.quaternion.setFromAxisAngle(Y, -l.s * l.swing).multiply(q1.setFromAxisAngle(l.k, l.lift));
    l.knee?.quaternion.setFromAxisAngle(l.k, l.bend);
    if (l.foot) { // a MÃO fica chapada no chão; a que está no golpe pende do punho
      l.chapa = (l.chapa ?? 1) + ((m && (m.k ?? 1) > 0.9 ? 0.25 : 1) - (l.chapa ?? 1)) * f;
      q2.copy(J.body.quaternion).multiply(l.hip.quaternion).multiply(l.knee.quaternion).invert().multiply(q1.setFromAxisAngle(Y, -l.s * l.swing));
      l.foot.quaternion.slerpQuaternions(RETO, q2, l.chapa);
    }
  }
}

// AS ARANHAS DA FLORESTA, cada uma com um jeito (docs/FLORESTA-DAS-ARANHAS.md; dono, 2026-12-25: "Pouca variedade de aranhas e
// mecanicas, algumas deviam ser diferentes"). A pequena e a adulta: desovada.js e aranhaAdulta.js.
//  · A DO ROSTO (cânone: saltam no rosto): se agarra na cara e cobre parte da tela até ser arrancada.
//  · TECELÃ: espera pendurada por um fio sobre a trilha. A lanterna mostra o fio; acertada, cai zonza. Quem passa por baixo é preso.
//  · CUSPIDEIRA: no tronco, lança uma bola de teia de longe. Quem é pego vira casulo e aperta os botões para sair. Desvia-se ou bloqueia-se.
//  · PRENHE: devagar, chega perto e estoura em filhotes. Morta de longe, só faz lodo.
//  · CEGA (cânone: sentem o que toca a teia): branca, sem olhos, não liga para a lanterna; vai aonde ouviu a teia ou o barulho.
// PROPOSTA: os nomes, os jeitos e os números. Os modelos: tools/blender/npc_aranha_<jeito>.py (as juntas de models/aranhaRig.js).
import * as THREE from 'three';
import { angleDiff } from '../core/util.js';
import { BloodZombie } from './npcs.js';
import { Desovada, DESOVADA, buildDesovada } from './desovada.js';
import { bote } from './aranhaAdulta.js';
import { ESTOURO } from '../pve/golpesVisiveis.js';
import { Passada, aranhaRig, posar } from '../models/aranhaRig.js';

const base = { duration: 12, restY: 0, element: 'morte', fxColor: 0x8a8f86, poolColor: 0x0a080c, noPool: true, attacks: {} };
export const MATA = {
  rosto: { ...base, name: 'A DO ROSTO', hp: 55, speed: 4, radius: 0.42, height: 0.6 },
  tecela: { ...base, name: 'TECELÃ', hp: 120, speed: 2, radius: 0.6, height: 1, alto: 2.85, baixo: 1.2, ve: 7, desce: [2, 4.5], fica: 2.4, passa: 1.25, wind: 0.6, r: 1.25, dmg: 0.05, prende: 1.5, volta: 1.3, cd: 3.4, zonza: 2.8 },
  cuspideira: { ...base, name: 'CUSPIDEIRA', hp: 110, speed: 0, radius: 0.6, height: 1, alto: 1.45, ate: 13, wind: 0.85, vel: 11, dmg: 0.04, cd: 4.6, bola: 0.62 },
  prenhe: { ...base, name: 'PRENHE', hp: 190, speed: 1.55, radius: 0.85, height: 1.3, perto: 2.1, incha: 1, r: 2.5, dmg: 0.07, filhas: 5, longe: 5.5 },
  cega: { ...base, name: 'CEGA', hp: 260, speed: 5.4, radius: 0.75, height: 1.4, ouve: 14, acha: 2.3, wind: 0.5, bote: 0.14, avanca: 0.8, dmg: 0.2, cd: 1.8, fareja: 2.4 },
};
export const TAMANHO = { tecela: 0.62, cuspideira: 0.6, prenhe: 0.8, cega: 0.88 }; // os .glb têm o corpo a 1 m do chão
export const ROSTO = [0, 1.6, 0.17]; // onde a do rosto se agarra: [lado, altura, frente]

// ------------------------------------------------------------------------------------------------ A DO ROSTO: a pequena com outro alvo
export class AranhaRosto extends Desovada {
  configFor() { return { ...DESOVADA, ...MATA.rosto }; }
  buildModel() { this.isMarionette = false; this.strong = false; this.side = Math.random() < 0.5 ? 1 : -1; this.cd = 1 + Math.random(); this.face = true; const R = aranhaRig('aranha_rosto', 0.46, 0); return R ? { root: R.root, spider: R, joints: { body: R.J.body, legs: null } } : buildDesovada(); }
}

// o que as outras quatro dividem: o corpo com as juntas, a morte em lodo, sem poça de sangue
class DaMata extends BloodZombie {
  configFor() { return MATA[this.kind()]; }
  buildModel() {
    this.isMarionette = false; this.strong = true; this.cd = 1;
    const R = aranhaRig(`aranha_${this.kind()}`, TAMANHO[this.kind()], 0.008) || aranhaRig('aranha_adulta', this.reserva());
    if (R) return { root: R.root, spider: R, joints: { body: R.J.body } };
    const D = buildDesovada(); D.root.children[0]?.scale.setScalar(1.8);
    return { root: D.root, joints: { body: D.joints.body } };
  }
  reserva() { return 0.7; }
  restY() { return 0; }
  bob() { return 0; }
  riseTime() { return 0.5; }
  risePose() { this.model.root.position.copy(this.pos); }
  pickAttack() { return null; }
  get awake() { return this.alive && !['rise', 'leave', 'die'].includes(this.state); }
  vanishPose(k) {
    const r = this.model.root;
    if (this.state !== 'die') { r.position.y = this.pos.y - 0.6 * k; return; }
    r.position.y = this.pos.y * (1 - k); r.scale.set(1 + k * 0.4, Math.max(0.05, 1 - k * 0.95), 1 + k * 0.4);
    if (this.melted) return;
    this.melted = true;
    this.world.fx.burst(new THREE.Vector3(this.pos.x, this.pos.y + 0.3, this.pos.z), { count: 22, color: 0x15121a, speed: 2.8, up: 2, life: 0.7, size: 0.18, gravity: 8 });
  }
  som(n, volume = 1, pitch = 1) { this.world.audio.at(this.pos, () => this.world.audio.play(n, { volume, pitch })); }
  vira(p, k = 1) { this.yaw += angleDiff(this.yaw, Math.atan2(p.x - this.pos.x, p.z - this.pos.z)) * k; }
  dist(p) { return Math.hypot(p.x - this.pos.x, p.z - this.pos.z); }
  larga() { if (this.aviso) this.act?.golpes.drop(this.aviso); this.aviso = null; }
  kill() { this.larga(); super.kill(); }
  update(dt) {
    if (!this.alive) return;
    if (!this.awake) this.larga();
    if (!this.awake || this.frozen || !this.act) { super.update(dt); return; }
    const px = this.pos.x, pz = this.pos.z;
    this.t += dt; this.stateT += dt;
    if (this.flash > 0) this.flash -= dt;
    this.cd = Math.max(0, this.cd - dt);
    this.vive(dt);
    if (!this.alive || !this.awake) return;
    this.finishTick(px, pz);
    this.model.root.position.y = this.pos.y;
  }
  // a pose: o que cada uma muda vem em `jeito()`
  pose() {
    const S = this.model.spider, r = this.model.root;
    r.rotation.set(0, this.yaw, 0, 'YXZ');
    const W = S && this.pisa && this.state !== 'rise' ? (this.passada ||= new Passada(S, { alto: 0.24 })) : null;
    W?.update(1 / 60, this.pos, this.yaw);
    if (S) posar(S, { passada: W, t: this.t + this.seed, ph: this.gait * 3.4, walk: this.anda ? 1 : 0, dt: 1 / 60, fast: 11, ...this.jeito(r) });
    this.updateFlash();
  }
  jeito() { return {}; }
}

// ------------------------------------------------------------------------------------------------ TECELÃ
const FIO = new THREE.CylinderGeometry(0.012, 0.012, 1, 4).translate(0, 0.5, 0);
export class Tecela extends DaMata {
  kind() { return 'tecela'; }
  get semFoco() { return this.modo !== 'zonza' && this.modo !== 'desce'; } // pendurada no alto, não puxa a mira
  // pendurada, o fio e as patas que descem também contam: o tiro dado no pulo acerta (o do chão passa por baixo)
  hitTest(p, r = 0) {
    const dy = p.y - this.pos.y, abaixo = this.modo === 'zonza' ? 0.2 : 1;
    return this.alive && dy >= -abaixo - r && dy <= this.height + r && Math.hypot(p.x - this.pos.x, p.z - this.pos.z) <= this.radius + r;
  }
  casa(x, z, y = MATA.tecela.alto) { this.lar = { x, y, z }; this.pos.set(x, y, z); this.modo = 'espera'; }
  buildModel() { const M = super.buildModel(); this.fio = new THREE.Mesh(FIO, new THREE.MeshBasicMaterial({ color: 0xe8eef0, transparent: true, opacity: 0, depthWrite: false })); this.fio.userData.sharedGeometry = true; this.brilho = 0; return M; }
  hitBy(a, dmg, info) {
    super.hitBy(a, dmg, info);
    if (this.awake && this.modo !== 'zonza') this.despenca();
  }
  despenca() { this.larga(); this.modo = 'zonza'; this.zz = MATA.tecela.zonza; this.som('skitter', 1, 1.3); this.act.callout('CAIU DO FIO', '#7dffb0'); }
  vive(dt) {
    const C = MATA.tecela, A = this.act, L = this.lar;
    if (!L) { this.casa(this.pos.x, this.pos.z); return; }
    if (!this.fio.parent) this.world.scene.add(this.fio);
    const claro = A.lit(this.pos) || A.achados?.claro(this.pos);
    this.brilho += ((claro ? 0.85 : 0.05) - this.brilho) * Math.min(1, dt * 6);
    if (this.modo === 'espera') {
      this.pos.x = L.x; this.pos.z = L.z; this.pos.y = L.y + Math.sin(this.t * 0.9) * 0.08;
      const p = this.target = A.nearestPlayer(this.pos).p;
      if (!p) return;
      this.vira(p.pos, Math.min(1, dt * 2));
      const d = this.dist(p.pos);
      // A ABERTURA: com alguém por perto ela desce no fio até a altura do peito e fica um tempo, antes de voltar
      if (d < C.ve && d >= C.passa && (this.espia = (this.espia ?? C.desce[0]) - dt) <= 0) {
        this.modo = 'desce'; this.zz = C.fica; this.espia = C.desce[1]; this.som('creak', 1, 1.2);
        if (!A.disseDesce) { A.disseDesce = true; A.hint('A tecelã desceu no fio. Acerte agora', 4); }
      }
      if (this.modo === 'espera' && this.cd <= 0 && d < C.passa && p.onGround) {
        this.modo = 'arma'; this.bote = true; this.som('creak', 0.8, 1.5);
        this.aviso = A.golpes.add({ shape: 'circle', ver: 'corpo', x: L.x, z: L.z, r: C.r, wind: C.wind, dmg: C.dmg, stun: 0, color: 0xdfe6e8, onHit: (q) => A.prende(q, C.prende), onFire: () => { this.aviso = null; this.modo = 'baque'; this.zz = 0.7; this.pos.y = 0.12; A.poeira(this.pos, 8); this.som('impact', 0.6, 1.2); } });
        this.zz = 0;
      }
    } else if (this.modo === 'arma') { // solta o fio e cai na hora do golpe
      this.zz += dt; const k = Math.max(0, (this.zz - C.wind * 0.55) / (C.wind * 0.45));
      this.pos.y = Math.max(0.12, L.y - (L.y - 0.12) * k * k);
    } else if (this.modo === 'desce') {
      this.pos.y = Math.max(C.baixo, this.pos.y - 5 * dt);
      if ((this.zz -= dt) <= 0) this.modo = 'sobe';
    } else if (this.modo === 'baque') { if ((this.zz -= dt) <= 0) this.modo = 'sobe'; } else if (this.modo === 'zonza') {
      this.pos.y = Math.max(0, this.pos.y - 8 * dt);
      if ((this.zz -= dt) <= 0) this.modo = 'sobe';
    } else { // sobe de volta pelo fio
      this.pos.x += (L.x - this.pos.x) * Math.min(1, dt * 3); this.pos.z += (L.z - this.pos.z) * Math.min(1, dt * 3);
      this.pos.y += (L.y / C.volta) * dt;
      if (this.pos.y >= L.y) { this.modo = 'espera'; this.cd = this.bote ? C.cd : 0.6; this.bote = false; }
    }
    this.fio.visible = this.modo !== 'zonza';
    this.fio.position.set(this.pos.x, this.pos.y + 0.25, this.pos.z);
    this.fio.scale.y = Math.max(0.1, 8 - this.pos.y);
    this.fio.material.opacity = this.brilho;
  }
  jeito(r) {
    const z = this.modo === 'zonza', p = !z && this.modo !== 'baque';
    if (p) r.rotation.x = 1.35; // de cabeça para baixo, olhando quem passa
    if (z) r.rotation.z = Math.PI;
    const S = this.model.spider;
    S.scene.position.y = z ? -(S.J.y0 * S.scale + 0.2) : 0; // de costas no chão, com as patas para cima
    return { jaw: this.modo === 'arma' ? 0.95 : 0.3, legs: (l) => (z ? { lift: -0.5 + Math.sin(this.t * 17 + l.i * 2) * 0.4, k: 1 } : p ? { lift: l.i < 2 ? (this.modo === 'arma' ? 0.9 : 0.35) + Math.sin(this.t * 1.6 + l.i + l.s) * 0.08 : -0.55, bend: l.i < 2 ? 0.2 : 0.4, k: 1 } : null) };
  }
  onDestroyed() { super.onDestroyed?.(); this.fio?.removeFromParent(); }
  kill() { this.fio?.removeFromParent(); super.kill(); }
  dispose() { this.fio?.removeFromParent(); super.dispose?.(); }
}

// ------------------------------------------------------------------------------------------------ CUSPIDEIRA
export class Cuspideira extends DaMata {
  kind() { return 'cuspideira'; }
  get semFoco() { return this.act?.nearestPlayer(this.pos).d > 6; }
  casa(x, z, yaw) { this.lar = { x, z, yaw }; this.pos.set(x, MATA.cuspideira.alto, z); this.yaw = yaw; }
  vive(dt) {
    const C = MATA.cuspideira, A = this.act, L = this.lar;
    if (!L) { this.casa(this.pos.x, this.pos.z, this.yaw); return; }
    this.pos.set(L.x, C.alto + Math.sin(this.t * 1.3) * 0.03, L.z); this.yaw = L.yaw;
    const { p, d } = A.nearestPlayer(this.pos);
    this.target = p;
    if (this.bola) this.voa(dt);
    if (this.arma) {
      this.arma += dt;
      if (this.arma >= C.wind) { this.arma = 0; if (p) this.cospe(p); }
    } else if (p && this.cd <= 0 && !this.bola && d < C.ate && d > 2.2) { this.arma = 0.001; this.som('whip', 0.6, 0.7); }
  }
  cospe(p) {
    const C = MATA.cuspideira, d = this.dist(p.pos), t = d / C.vel, x = p.pos.x + (p.vel?.x || 0) * t * 0.75, z = p.pos.z + (p.vel?.z || 0) * t * 0.75;
    this.cd = C.cd;
    this.som('whip', 0.9, 1.3);
    this.bola = this.act.bolaDeTeia(this.boca(), { x, y: 1, z }, C.vel, C.bola, (q) => this.act.enrola(q, C.dmg));
  }
  boca() { return new THREE.Vector3(this.pos.x + Math.sin(this.yaw) * 0.6, this.pos.y + 0.7, this.pos.z + Math.cos(this.yaw) * 0.6); } // a teia sai da cauda
  voa() { if (this.bola.fim) this.bola = null; }
  jeito(r) {
    r.rotation.x = 1.32; // agarrada no tronco, de cabeça para baixo e de costas para quem passa: a bola de teia fica em cima, à vista
    const k = this.arma ? Math.min(1, this.arma / MATA.cuspideira.wind) : 0;
    return { belly: 1.1 * k, tilt: -0.3 * k, jaw: 0.3 + 0.6 * k, low: 0.25 * (1 - k), legs: (l) => ({ lift: -0.12 + Math.sin(this.t * 2 + l.i) * 0.03 + (l.i === 0 ? 0.6 * k : 0), k: 0.8 }) };
  }
}

// ------------------------------------------------------------------------------------------------ PRENHE
export class Prenhe extends DaMata {
  kind() { return 'prenhe'; }
  get pisa() { return true; }
  reserva() { return 0.9; }
  vive(dt) {
    const C = MATA.prenhe, A = this.act, { p, d } = A.nearestPlayer(this.pos);
    this.target = p; this.anda = false;
    if (this.incha) { if ((this.incha += dt) >= C.incha - ESTOURO) this.estoura(true); return; } // estoura, e a gosma chega à beira da marca na hora do dano
    if (!p) return;
    this.vira(p.pos, Math.min(1, dt * 3));
    if (d < C.perto) {
      this.incha = 0.001; this.som('scream', 0.5, 0.8);
      this.aviso = A.golpes.add({ shape: 'circle', ver: 'estouro', x: this.pos.x, z: this.pos.z, r: C.r, wind: C.incha, dmg: C.dmg, stun: 0.4, color: 0xff5a3a, onFire: () => { this.aviso = null; } });
      return;
    }
    this.anda = true;
    this.pos.x += Math.sin(this.yaw) * C.speed * dt; this.pos.z += Math.cos(this.yaw) * C.speed * dt;
  }
  estoura() { this.estourou = true; this.kill(); }
  kill() {
    if (this.pariu) return;
    this.pariu = true;
    const A = this.act, C = MATA.prenhe, perto = A && !A.off && A.nearestPlayer(this.pos).d < C.longe;
    if (this.estourou) this.aviso = null; // o golpe já vai sair
    super.kill();
    if (!A || A.off || A.fechando) return;
    A.lodo(this.pos, 30);
    this.som('impact', 0.9, 0.6);
    if (perto) { A.callout('ELA ESTAVA CHEIA', '#ff6a4a'); A.chama(C.filhas, { r: 1.2, at: this.pos, bold: this.estourou }); }
  }
  jeito() {
    const k = this.incha ? this.incha / MATA.prenhe.incha : 0, b = this.model.spider.J.belly;
    if (b) b.scale.setScalar(1 + k * 0.45 + Math.sin(this.t * (3 + k * 22)) * (0.02 + k * 0.05));
    return { low: 0.25 + 0.3 * k, jaw: 0.4 + 0.5 * k, belly: 0.25 * k };
  }
}

// ------------------------------------------------------------------------------------------------ CEGA
export class Cega extends DaMata {
  kind() { return 'cega'; }
  get pisa() { return true; }
  reserva() { return 0.92; }
  // o ato avisa onde a teia mexeu ou de onde veio o barulho
  escuta(pos) { if (!this.awake || this.arma || this.dist(pos) > MATA.cega.ouve) return; if (!this.vai) this.som('skitter', 1.1, 0.6); this.vai = { x: pos.x, z: pos.z }; this.fareja = 0; }
  hitBy(a, dmg, info) { super.hitBy(a, dmg, info); if (a?.pos) this.escuta(a.pos); }
  vive(dt) {
    const C = MATA.cega, A = this.act, { p, d } = A.nearestPlayer(this.pos);
    this.lar ||= { x: this.pos.x, z: this.pos.z };
    this.target = p; this.anda = false;
    if (this.arma) {
      const v = (bote(this.arma + dt, C) - bote(this.arma, C)) * C.avanca; // a investida acaba na hora do dano
      this.arma += dt;
      if (!v && !this.mordeu) return;
      this.pos.x += Math.sin(this.yaw) * v; this.pos.z += Math.cos(this.yaw) * v;
      if (!this.mordeu) { this.mordeu = true; this.som('bloodClaw', 0.9, 0.7); }
      if (this.arma > C.wind + 0.55) { this.arma = 0; this.mordeu = false; this.cd = C.cd; }
      return;
    }
    // encostou em alguém: morde, no claro ou no escuro
    if (p && d < C.acha && this.cd <= 0 && (this.vai || d < 1.6)) {
      this.vira(p.pos); this.arma = 0.001; this.vai = null; this.fareja = C.fareja;
      const x = this.pos.x + Math.sin(this.yaw) * 1.6, z = this.pos.z + Math.cos(this.yaw) * 1.6;
      this.aviso = A.golpes.add({ shape: 'circle', ver: 'corpo', x, z, r: 1.35, wind: C.wind, dmg: C.dmg, stun: 0.5, color: 0xff5a3a, onFire: () => { this.aviso = null; } });
      return;
    }
    const alvo = this.vai || (this.fareja > 0 ? null : this.lar);
    if (this.fareja > 0) { this.fareja -= dt; this.yaw += Math.sin(this.t * 3) * dt * 1.6; }
    if (!alvo) return;
    const l = this.dist(alvo);
    if (l < 0.7) { if (this.vai) { this.vai = null; this.fareja = C.fareja; } return; }
    this.vira(alvo, Math.min(1, dt * 7)); this.anda = true;
    const v = this.vai ? C.speed : C.speed * 0.3;
    this.pos.x += Math.sin(this.yaw) * v * dt; this.pos.z += Math.cos(this.yaw) * v * dt;
  }
  jeito() {
    const C = MATA.cega, k = this.arma ? Math.min(1, this.arma / C.wind) : 0, bate = this.mordeu;
    return { low: this.vai ? 0.1 : 0.3, tilt: bate ? 0.2 : -0.28 * k, hx: bate ? 0.4 : -0.35 * k, hy: this.fareja > 0 ? Math.sin(this.t * 4) * 0.5 : 0, jaw: k ? 0.95 : 0.3, fast: bate ? 30 : 11,
      legs: (l) => (bate && l.i === 0 && this.arma < C.wind + 0.12 ? { lift: 0.4, bend: -0.1, swing: 0.4, k: 1 } : k && !bate && l.i === 0 ? { lift: 0.95 * k, swing: 0.4, k: 1 } : !this.anda && !k && l.i === 0 ? { lift: 0.32 + Math.sin(this.t * 5 + l.s) * 0.14, swing: 0.3, k: 0.9 } : null) }; // parada, tateia o ar com as da frente
  }
}

export const DA_MATA = { rosto: AranhaRosto, tecela: Tecela, cuspideira: Cuspideira, prenhe: Prenhe, cega: Cega };
export const PEQUENAS = new Set(['desovada', 'rosto']);

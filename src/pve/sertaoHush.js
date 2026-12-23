// O SILÊNCIO ANTES DO QUIBUNGO (TODO "Suspense e sensações por fase", item 5; PROPOSTA). Vencida a penúltima onda do
// Sertão, a música CORTA (o nível "hush" de audio/music.js): sobra o vento da caatinga e, na trilha por onde ele vai
// subir, umas MOITAS secas que balançam cada vez mais forte até ele sair. Quando a onda final começa, as moitas estouram
// em folhas e somem. Só desenho e som: não mexe na simulação (as moitas não colidem).
import { localRandom } from '../core/localRandom.js';
import * as THREE from 'three';
import { SETTINGS } from '../config/settings.js';

export const HUSH = { time: 9, wind: [2.2, 3.4], bushes: 5 }; // o silêncio dura 9 s; vento a cada 2,2–3,4 s

const BUSH = [0x6f6a2c, 0x7d6a34, 0x5c5a26]; // a caatinga seca: verde-oliva e palha

export class SertaoHush {
  constructor(world, audio, at) {
    this.world = world;
    this.audio = audio;
    this.at = at;
    this.t = 0;
    this.windT = 0.4;
    this.g = new THREE.Group();
    const geo = new THREE.IcosahedronGeometry(0.75, 0);
    this.bushes = [];
    for (let i = 0; i < HUSH.bushes; i++) {
      const a = (i / HUSH.bushes) * Math.PI * 2 + localRandom() * 0.5;
      const r = 0.6 + localRandom() * 1.4;
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: BUSH[i % BUSH.length], flatShading: true }));
      m.position.set(at.x + Math.cos(a) * r, 0.45, at.z + Math.sin(a) * r);
      m.scale.set(1 + localRandom() * 0.5, 0.75 + localRandom() * 0.35, 1 + localRandom() * 0.5);
      m.userData.base = m.position.clone();
      m.userData.ph = localRandom() * 6;
      this.g.add(m);
      this.bushes.push(m);
    }
    world.scene.add(this.g);
  }

  // left: segundos até a onda final (o balanço cresce conforme chega a hora)
  update(dt, left) {
    this.t += dt;
    const k = 1 - Math.max(0, Math.min(1, left / HUSH.time)); // 0 no começo do silêncio, 1 quando ele sai
    const calm = SETTINGS.reduceFx;
    for (const m of this.bushes) {
      const b = m.userData.base;
      // o farfalhar: de leve no começo; no fim, sacode forte (a frequência fica abaixo de 3 Hz)
      const amp = (0.03 + 0.16 * k * k) * (calm ? 0.5 : 1);
      const f = 1.2 + 1.5 * k;
      m.rotation.z = Math.sin(this.t * f * Math.PI * 2 + m.userData.ph) * amp * 1.6;
      m.rotation.x = Math.cos(this.t * f * Math.PI * 1.7 + m.userData.ph) * amp;
      m.position.x = b.x + Math.sin(this.t * f * 6 + m.userData.ph) * amp * 0.3;
    }
    if (!this.audio) return;
    this.windT -= dt;
    if (this.windT <= 0) {
      this.windT = HUSH.wind[0] + localRandom() * (HUSH.wind[1] - HUSH.wind[0]);
      this.audio.play('wind', { volume: 0.7 + 0.3 * k, pitch: 0.85 + localRandom() * 0.3 });
    }
  }

  // a onda final começou: as moitas estouram em folhas
  burst() {
    for (const m of this.bushes) {
      this.world.fx.burst(m.position.clone(), { count: 10, color: 0x7d6a34, speed: 3, up: 2, life: 0.7, size: 0.14 });
    }
    this.dispose();
  }

  dispose() {
    if (!this.g) return;
    this.world.scene.remove(this.g);
    for (const m of this.bushes) m.material.dispose();
    if (this.bushes[0]) this.bushes[0].geometry.dispose();
    this.g = null;
  }
}

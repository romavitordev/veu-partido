// O LUZIDIO sem nome, o mob do LABIRINTO quando o prazo acaba (pve/labirinto.js; dono, 2026-12-24: "se nao chegar a tempo
// tem que enfrentar muito luzidios no labirinto"). Modelo pelas artes oficiais: tools/blender/npc_luzidio.py.
// Gente, não bicho: anda ereto, corta com a machadinha e avança com ela erguida. Anda só pelos corredores (`route`) e não
// bate através da sebe. PROPOSTA: os golpes, os números e virar névoa ao cair (a Morte não larga os seus).
import * as THREE from 'three';
import { Vulto } from './lodoBeasts.js';
import { buildExistido } from '../models/beasts.js';
import { localRandom } from '../core/localRandom.js';

export const LUZIDIO = {
  name: 'LUZIDIO', hp: 130, duration: 12, speed: 4.6, radius: 0.45, height: 1.85,
  element: 'morte', fxColor: 0xc9d2d4, poolColor: 0x0a080c, noPool: true,
  leg: [0.45, 0.45], crouch: { hip: -0.12, knee: 0.2, chest: 0.12, neck: -0.08 },
  armFwd: 0.2, armOut: 0.12, armSwing: 0.55, elbow: -0.35,
  attacks: {
    claw: { windup: 0.34, active: 0.13, recovery: 0.45, range: 2.0, arc: 120, damage: 13, cd: 1.4, knockback: 1.4 },
    bite: { windup: 0.45, active: 0.24, recovery: 0.65, range: 1.8, arc: 100, damage: 19, cd: 4.5, knockback: 2.6, dash: 10 }, // a investida
  },
  firstCd: { claw: 0.4, bite: 1.6 },
};
const HAIR = [0xffffff, 0xb8b8bc, 0x55585e, 0xd8e6ff]; // sobre o azul-acinzentado: como está, cinza, quase preto, mais azul

export class Luzidio extends Vulto {
  configFor() { return { ...LUZIDIO, attacks: Object.fromEntries(Object.entries(LUZIDIO.attacks).map(([k, v]) => [k, { ...v }])) }; }
  buildModel(o) {
    this.strong = false;
    this.isMarionette = false;
    const m = buildExistido('luzidio');
    // cada um com a sua roupa: o colete com camisa ou o avental com o lenço
    const vest = (o.outfit ?? Math.floor(localRandom() * 2)) === 0;
    const hair = HAIR[Math.floor(localRandom() * HAIR.length)];
    m.root.traverse((n) => {
      if (/^J_(roupaColete|mangaColete|dobra)/.test(n.name)) n.visible = vest;
      else if (/^J_(roupaAvental|mangaAvental)/.test(n.name)) n.visible = !vest;
      if (n.isMesh && !n.userData.isOutline && /cabelo_luzidio/.test(n.material?.name || '')) n.material.color.setHex(hair);
    });
    return m;
  }
  bob() { return Math.abs(Math.sin(this.gait * 3.4)) * 0.03; }
  // há sebe entre ele e o alvo: anda em vez de bater
  pickAttack(d) {
    const A = this.world.arena;
    const p = this.target?.pos;
    if (d < 7 && p && A.blocksPoint) {
      for (const k of [0.25, 0.5, 0.75]) if (A.blocksPoint(new THREE.Vector3(this.pos.x + (p.x - this.pos.x) * k, 1, this.pos.z + (p.z - this.pos.z) * k), 0)) return null;
    }
    return super.pickAttack(d);
  }
  // o golpe é da MÃO DIREITA, com a machadinha: sobe por cima do ombro e desce
  pose(dt) {
    super.pose(dt);
    const J = this.model.joints;
    if (!J.zombie) return;
    J.jaw.rotation.x = 0.04;
    const a = this.state === 'attack' ? this.atk : null;
    if (!a) return;
    const k = Math.min(1, this.stateT / a.windup);
    const down = Math.max(0, Math.min(1, (this.stateT - a.windup) / 0.1));
    J.armR.sh.rotation.set(-0.3 - 2.2 * k + 1.75 * down, 0, -0.18);
    J.armR.el.rotation.set(-1.1 * k + 0.95 * down, 0, 0);
    J.armL.sh.rotation.set(-0.5 * k + 0.7 * down, 0, 0.25);
    J.armL.el.rotation.set(-0.6, 0, 0);
    J.chest.rotation.set(0.1 - 0.18 * k + 0.42 * down, -0.35 * k + 0.6 * down, 0);
  }
  attackSound(name) { return name === 'claw' ? 'swing' : 'fearGaze'; }
}

import * as THREE from 'three';
import { Timeline, yawTo, distXZ } from '../core/util.js';
import { applyHit } from './damage.js';

// OS PODERES DO BALU (v6.5.x — separar o kit do Lírio; characters/balu.js; docs/reanalise-kits-defasados.md).
// Cânone: Fala Imponente (o ex-vendedor que sabe fazer um discurso firme). Números e mecânica de jogo: PROPOSTA.
//  - FALA IMPONENTE vira ZONA: o Balu planta os pés e começa o discurso; um círculo marca o chão em volta dele. Lá
//    dentro ele recebe menos dano; quem estiver fora do círculo (fugindo do discurso) leva dano a cada meio segundo.

export const BALU_TYPES = {
  imposingSpeech: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('NINGUÉM PARA OUVIR O DISCURSO'); return null; }
      if (f.findBuff('falaImponente')) { f.notify('O DISCURSO JÁ COMEÇOU'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'taunt_roar', { restart: true, duration: 0.6 });
      world.audio.play('fearGaze', { volume: 0.7, pitch: 0.8 });
      tl.add(0.3, () => {
        const c = new THREE.Vector3(f.pos.x, 0, f.pos.z);
        f.addBuff({ type: 'falaImponente', name: 'FALA IMPONENTE', time: a.duration, duration: a.duration, takenMult: a.takenMult ?? 0.85, color: a.color });
        f.notify('FALA IMPONENTE!', true);
        opp.notify('NÃO SAI DO DISCURSO', true);
        world.cameraRig && world.cameraRig.shake(0.15, 0.2);
        zone(world, f, opp, c, a);
      });
      tl.end(0.6);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};

function zone(world, f, opp, c, a) {
  const R = a.radius ?? 4.5;
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.16, R, 72), new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 72), new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: 0.08, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  g.add(ring, disc);
  g.position.copy(c);
  world.scene.add(g);
  let t = 0;
  let tick = 0;
  world.addTicker({
    update(dt) {
      t += dt;
      ring.material.opacity = 0.55 + 0.25 * Math.sin(t * 5);
      if (!f.findBuff('falaImponente') || f.state === 'ko' || opp.state === 'ko') return true;
      const out = distXZ(opp.pos, c) > R;
      ring.material.color.setHex(out ? 0xffffff : a.color);
      if (!out) { tick = 0; return false; }
      tick += dt;
      if (tick >= (a.every ?? 0.5)) {
        tick = 0;
        if (opp.isInvulnerable()) return false;
        applyHit(world, f, opp, { damage: a.outDamage ?? 8, kind: 'status', unblockable: true, reaction: false, knockback: 0, hitstun: 0, color: a.color, sound: 'blockHit', scale: 0.6 });
        if (Math.random() < 0.4) opp.notify('FUGINDO DO DISCURSO');
      }
      return false;
    },
    dispose() { world.scene.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); },
  });
}

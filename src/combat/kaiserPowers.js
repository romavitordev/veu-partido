import * as THREE from 'three';
import { Timeline, yawTo, distXZ } from '../core/util.js';

// KAISER — SENTIR ATRAVÉS "DENDROBIUM" (v6.5.0, pedido do dono: "a habilidade de kaiser sentir através deve ser
// reformulada"). Cânone: o ritual COMPARTILHA A VISÃO — o Símbolo da Absorção em quem conjura, o da Emissão no alvo;
// raízes roxas sobem pelo alvo e uma FLOR DE MUITOS OLHOS brota nele, e o Kaiser enxerga o que ele enxerga.
// Antes era só uma armadilha de raízes (rootTrap). PROPOSTA de jogo:
//  - as raízes sobem pelo alvo e a flor de olhos abre no ombro dele (dá para esquivar enquanto as raízes vêm);
//  - por alguns segundos o Kaiser VÊ PELOS OLHOS DELE: cada ataque que o alvo começa acende o olho roxo no Kaiser (o
//    aviso), a janela do Bloqueio Perfeito alarga e quem for bloqueado assim fica aberto por mais tempo;
//  - os tiros do Kaiser (M4 e Balas Amaldiçoadas) procuram o alvo, que ele está vendo "por dentro".

const ATTACK_STATES = new Set(['attack', 'ability', 'ranged', 'special']);

function eyeFlower(color) {
  const g = new THREE.Group();
  const petal = new THREE.SphereGeometry(0.09, 8, 6);
  petal.scale(1, 0.35, 0.55);
  const petalMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5, roughness: 0.6 });
  const white = new THREE.MeshBasicMaterial({ color: 0xf4eefa });
  const dark = new THREE.MeshBasicMaterial({ color: 0x140a20 });
  const eyeGeo = new THREE.SphereGeometry(0.035, 10, 8);
  const pupGeo = new THREE.SphereGeometry(0.016, 8, 6);
  const eyes = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const p = new THREE.Mesh(petal, petalMat);
    p.position.set(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09);
    p.rotation.y = -a;
    g.add(p);
    // um olho em cada pétala e um no miolo
    const e = new THREE.Group();
    e.position.set(Math.cos(a) * 0.11, 0.03, Math.sin(a) * 0.11);
    e.add(new THREE.Mesh(eyeGeo, white));
    const pu = new THREE.Mesh(pupGeo, dark);
    pu.position.z = 0.026;
    e.add(pu);
    g.add(e);
    eyes.push(e);
  }
  const mid = new THREE.Group();
  mid.position.y = 0.05;
  mid.add(new THREE.Mesh(eyeGeo, white));
  const pm = new THREE.Mesh(pupGeo, dark);
  pm.position.z = 0.026;
  mid.add(pm);
  mid.scale.setScalar(1.4);
  g.add(mid);
  eyes.push(mid);
  g.userData.eyes = eyes;
  g.userData.dispose = () => { petal.dispose(); petalMat.dispose(); white.dispose(); dark.dispose(); eyeGeo.dispose(); pupGeo.dispose(); };
  return g;
}

export const KAISER_TYPES = {
  sharedSight: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('concentrate', { restart: true, duration: a.windup + 0.25 });
      world.audio.play('ritual', { volume: 0.6, pitch: 1.2 });
      const head = (x) => x.rig.joints.hd.getWorldPosition(new THREE.Vector3());
      // o Símbolo da Absorção acende no olho dele
      tl.add(0.1, () => world.fx.ring(head(f), { color: a.color, radius: 0.22, life: a.windup, vertical: true, yaw: f.yaw }));
      // as raízes correm pelo chão até o alvo
      tl.add(0.15, () => {
        if (!opp || opp.state === 'ko') return;
        for (let i = 0; i < 4; i++) {
          const s = new THREE.Vector3(opp.pos.x + Math.sin(i * 1.6) * 1.1, 0.05, opp.pos.z + Math.cos(i * 1.6) * 1.1);
          world.fx.tracer(s, opp.chestPos(), { color: 0x6a2aa8, life: a.windup, width: 0.05 });
        }
        world.fx.ring(new THREE.Vector3(opp.pos.x, 0.06, opp.pos.z), { color: a.color, radius: 1.2, life: a.windup });
      });
      tl.add(a.windup, () => {
        if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('LONGE DEMAIS', true); return; }
        if (opp.isInvulnerable()) { f.notify('AS RAÍZES NÃO PEGARAM', true); return; }
        for (const b of f.buffs) if (b.type === 'sharedSight') b.time = 0;
        // a flor de muitos olhos acima da cabeça do alvo, os olhos virados para o Kaiser
        const flower = eyeFlower(a.color);
        world.scene.add(flower);
        let ended = false;
        let last = opp.state;
        let warn = 0;
        const eye = new THREE.Vector3();
        world.addTicker({
          update(dt) {
            if (ended || opp.state === 'ko') return true;
            // acima da cabeça do alvo (pedido do dono), flutuando de leve
            const hd = head(opp);
            flower.position.set(hd.x, hd.y + 0.42 + Math.sin(world.time * 2.4) * 0.04, hd.z);
            flower.visible = opp.visible;
            flower.rotation.y += dt * 0.6;
            for (const e of flower.userData.eyes) e.lookAt(eye.copy(f.chestPos()));
            // o aviso: o alvo começou um ataque
            if (ATTACK_STATES.has(opp.state) && !ATTACK_STATES.has(last)) {
              warn = 0.35;
              f.notify('EU VEJO', false);
              world.fx.flash(head(f), { color: a.color, size: 0.9, life: 0.2 });
              world.audio.play('ready', { volume: 0.35, pitch: 1.8 });
            }
            last = opp.state;
            if (warn > 0) warn -= dt;
            return false;
          },
          dispose() { world.scene.remove(flower); flower.userData.dispose(); },
        });
        f.addBuff({
          type: 'sharedSight', name: a.label || 'SENTIR ATRAVÉS', time: a.duration, duration: a.duration,
          perfectBlockWindow: a.perfectBlock, perfectCounterStun: a.counterStun,
          rangedPatch: { homing: a.homing }, sightOf: opp, color: a.color,
          onEnd() { ended = true; },
        });
        opp.notify('A FLOR TE OLHA', true);
        f.notify('SENTIR ATRAVÉS', true);
        world.fx.burst(opp.chestPos(), { count: 18, color: a.color, speed: 2, life: 0.5, size: 0.12 });
      });
      tl.end(a.windup + 0.25);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};

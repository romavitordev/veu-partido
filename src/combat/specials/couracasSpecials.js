import { cena, cast, jointPos } from './cenaPropria.js';
import { yawTo, distXZ, forwardFromYaw } from '../../core/util.js';
import { coroaDeEspinhos, fioDeSangue, maoDe, SANGUE } from '../couracasPowers.js';
import { faceClose, twoShot } from '../../camera/shots.js';

// OS ESPECIAIS DOS COURAÇAS. Do cânone: a Escarlata faz os outros obedecerem, as garras e a coroa de espinhos. A cena e as falas são PROPOSTA.
const PERTO = 1.05; // m além do corpo dele: onde ele para, na ponta das garras
const PASSO = 2.6; // m/s de quem vem obedecendo
const FECHA = 0.5; // s da coroa se fechando
const ALTO = 1.6; // m acima do peito: de onde a coroa desce
const ESTOURA = 0.24; // s da coroa se abrindo no golpe final

// ESCARLATA — TODO MUNDO ME AMA: os fios de sangue pegam o alvo pelas mãos, pelos joelhos e pelo pescoço. Ele ajoelha, levanta, vem
// andando até as garras, e a coroa de espinhos se fecha nele.
export const todoMundoMeAma = cena({
  range: 10,
  shares: [0.06, 0.1, 0.12, 0.12, 0.14, 0.46],
  length: 5.3,
  knockback: 8,
  miss: 'NINGUÉM OBEDECEU',
  open: cast({
    time: 0.62, anim: 'point',
    fire(c, to) { c.play('whip', 0.8, 0.8); c.world.fx.tracer(jointPos(c.f, 'handR'), to, { color: SANGUE, life: 0.22, width: 0.05 }); },
  }),
  during(c, dt) {
    if (c.vem) { // as pernas dele obedecem
      c.opp.yaw = yawTo(c.opp.pos, c.f.pos);
      c.f.yaw = yawTo(c.f.pos, c.opp.pos);
      const falta = distXZ(c.f.pos, c.opp.pos) - c.opp.radius - PERTO;
      if (falta > 0) c.opp.pos.addScaledVector(forwardFromYaw(c.opp.yaw), Math.min(PASSO * dt, falta));
    }
    if (c.coroa) {
      const k = Math.min(1, (c.fecha += dt) / FECHA), p = c.opp.chestPos();
      c.coroa.position.set(p.x, p.y + (1 - k * k) * ALTO, p.z);
      if (c.solta !== undefined) c.solta += dt; // no golpe final ela se arrebenta para fora
      c.coroa.scale.setScalar(c.cabe * (1 + 1.3 * (1 - k * k) + 2.4 * (c.solta || 0) / ESTOURA));
      c.coroa.visible = !(c.solta > ESTOURA);
      c.coroa.rotation.y += dt * (k < 1 ? 6 : 0.8);
    }
  },
  steps: [
    [0.02, (c) => {
      c.around(0, 3.7);
      c.anim('point', 0.7);
      c.fios = ['handL', 'handR', 'hd', 'kL', 'kR'].map((j, i) => {
        const fio = fioDeSangue(c.world, maoDe(c.f, i % 2 ? 'handL' : 'handR'), () => jointPos(c.opp, j), 0.009);
        let k = 0;
        return c.keep({ obj: fio.obj, update(dt) { k = Math.min(1, k + dt / 0.18); fio.sai(k); fio.update(); }, stop: () => fio.stop() });
      });
      c.say('OLHA PARA MIM.');
      c.shots(twoShot(c.f, c.opp, { dur: 0.95, dist: 5.6, height: 1.8, side: 1, fov: 46 }));
    }],
    [0.22, (c) => c.hit(0, { sound: 'whip', fx: null, pose: 'stagger', push: 0 })],
    [0.85, (c) => { c.anim('chain_pull', 0.5); c.shots(faceClose(c.f, { dur: 1.0, from: 2.5, to: 1.7, side: 0.45 })); }],
    [1.05, (c) => { c.say('DE JOELHOS.'); c.hit(1, { sound: 'chainPull', fx: null, pose: 'forced_kneel', push: 0, shake: 0.2 }); }],
    [1.85, (c) => { c.say('AGORA VEM.'); c.vem = true; c.pose('walk'); c.anim('grab', 1.0); c.play('fearGaze', 0.6, 0.7); c.shots(twoShot(c.f, c.opp, { dur: 1.0, dist: 4.8, height: 1.45, side: 1, fov: 44 })); }],
    [2.8, (c) => { c.vem = false; c.face(); c.anim('dual_r', 0.32); }],
    [2.92, (c) => { c.hit(2, { sound: 'clawHit', fx: { kind: 'slash', color: 0xd6a344 }, pose: 'hit', push: 0 }); }],
    [3.12, (c) => c.anim('dual_l', 0.32)],
    [3.24, (c) => { c.hit(3, { sound: 'clawHit', fx: { kind: 'slash', color: 0xd6a344, flip: true }, pose: 'stagger', push: 0, shake: 0.15 }); for (const x of c.fios) x.obj.visible = false; }],
    [3.55, (c) => {
      c.coroa = coroaDeEspinhos(1, { dentro: true, n: 18 });
      c.cabe = Math.max(0.55, c.opp.radius * 1.3); // gente grande leva coroa maior
      c.fecha = 0;
      c.world.scene.add(c.coroa);
      c.keep({ stop: () => c.coroa.userData.solta() });
      c.around(0, 2.5);
      c.anim('cast_up', 0.7);
      c.say('SERVE EM QUALQUER UM.');
      c.play('chainPull', 0.8, 0.8);
      c.shots(twoShot(c.f, c.opp, { dur: 1.0, dist: 6, height: 2.3, side: 1, fov: 48 }));
    }],
    [4.05, (c) => c.hit(4, { sound: 'bladeHit', fx: null, pose: 'forced_kneel', push: 0, scale: 1.4, shake: 0.35 })],
    [4.4, (c) => { c.around(0, 1.7); c.anim('dual_cross', 0.5); c.play('dash', 0.7); c.shots(twoShot(c.f, c.opp, { dur: 1.2, dist: 4.4, height: 1.5, side: 1, fov: 45 })); }],
    [4.62, (c) => {
      c.hit(5, { sound: 'slashFinal', fx: { kind: 'cross', color: 0x8a1a10, color2: 0xb0141a }, pose: 'launched', scale: 1.9, shake: 0.65 });
      c.solta = 0;
      const p = c.opp.chestPos();
      c.world.fx.burst(p, { count: 26, color: 0x35292d, kind: 'smoke', speed: 5, up: 1.5, life: 0.5, size: 0.3 });
      c.world.fx.burst(p, { count: 26, color: 0x8a0f14, speed: 6, up: 1.8, life: 0.6, size: 0.14, gravity: 8 });
    }],
  ],
});

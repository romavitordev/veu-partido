import * as THREE from 'three';
import { forwardFromYaw, yawTo } from '../../core/util.js';
import { rootSnap, emberBurst } from '../../fx/vigiliaFx.js';
import { faceClose, orbit, overShoulder, pullBack, impactClose, twoShot } from '../../camera/shots.js';
import { cena, rush, cast, zone, stance, allyIn, jointPos, floorAt } from './cenaPropria.js';

// ESPECIAIS PRÓPRIOS DA VIGÍLIA (dono, 2026-12-22). Cenas = PROPOSTA em cima do cânone (lore/A-VIGILIA.md):
//   ateAmanhecer (BRAN) · cuidadoBran (FERGUS) · circuloForaDaOrdem (MARBAN) · tresSoldados (AED) · costeleta (CATHAL)
//   poucasPalavras (TADG)

const DAWN = 0xffd890;

// BRAN — ATÉ O AMANHECER (o vigia noturno, a linha de frente): as três AZAGAIAS cravam o alvo no lugar; ele o segura no
// broquel a noite inteira — golpe após golpe sem recuar — e com o primeiro sol vem a lança JUSTIÇA.
const javelin = (i, side) => (c) => {
  const from = jointPos(c.f, 'handR');
  const to = c.opp.chestPos().add(new THREE.Vector3(side * 0.25, i * 0.12 - 0.2, 0));
  c.anim('throw_r', 0.26);
  c.play('knifeThrow', 0.9, 0.8);
  c.world.fx.tracer(from, to, { color: 0xc8c4c0, life: 0.18, width: 0.05 });
  c.hit(i, { fx: { kind: 'stab' }, push: 0, pose: i === 2 ? 'forced_kneel' : 'stagger' });
  // a azagaia fica fincada nele até o fim da cena
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.05, 6), new THREE.MeshToonMaterial({ color: 0x6a4a30 }));
  shaft.position.y = -0.42;
  g.add(shaft);
  const F = forwardFromYaw(yawTo(c.f.pos, c.opp.pos));
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(F.x, -0.25, F.z).normalize());
  c.world.scene.add(g);
  const off = to.clone().sub(c.opp.chestPos());
  c.keep({ update: () => g.position.copy(c.opp.chestPos()).add(off), stop: () => g.removeFromParent() });
};
export const ateAmanhecer = cena({
  range: 10,
  shares: [0.08, 0.08, 0.1, 0.1, 0.1, 0.54],
  length: 3.7,
  miss: 'A AZAGAIA PASSOU',
  open: cast({ time: 0.55, anim: 'spear_over', shoot: 'throw_r', fire(c, to) { c.world.fx.tracer(jointPos(c.f, 'handR'), to, { color: 0xc8c4c0, life: 0.2, width: 0.05 }); c.play('knifeThrow', 0.9, 0.8); } }),
  steps: [
    [0.02, javelin(0, -1)], [0.3, javelin(1, 1)], [0.58, javelin(2, 0)],
    [0.85, (c) => { c.anim('shoulder_charge'); c.say('NINGUÉM PASSA.'); }],
    [1.1, (c) => { c.around(0, 1.2); c.anim('shoulder_bash', 0.32); c.hit(3, { sound: 'heavyPunch', fx: { kind: 'punch' }, pose: 'stagger' }); c.shots(orbit(c.f, { dur: 1.5, radius: 4, a0: 0.9, a1: -0.5, height: 1.5 })); }],
    [1.5, (c) => { c.anim('spear_thrust', 0.3); c.hit(4, { fx: { kind: 'stab' } }); }],
    [1.9, (c) => { // amanhece
      c.say('EU PRECISO VOLTAR, MAIS UMA VEZ.');
      c.anim('block_spear');
      c.play('bellToll', 0.5, 1.4);
      for (let i = 0; i < 3; i++) c.world.fx.ring(floorAt(c.f.pos, 0.07 + i * 0.01), { color: DAWN, radius: 2.5 + i * 1.8, life: 0.8 + i * 0.25, inner: 0.92 });
      c.keep(c.world.fx.emitter({ rate: 36, follow: () => c.f.chestPos(), particle: { color: DAWN, speed: 0.6, up: 1.2, spread: 1.2, life: 0.8, size: 0.1 } }));
    }],
    [2.7, (c) => { c.shots(impactClose(c.f, c.opp, { dur: 1 })); c.anim('spear_lunge', 0.6); }],
    [2.9, (c) => { c.hit(5, { sound: 'slashFinal', fx: { kind: 'stab', big: true, color: DAWN }, pose: 'launched', scale: 2.3, push: 0.6, shake: 0.7 }); c.call('ATÉ O AMANHECER'); }],
  ],
  // aguentou a noite: por alguns segundos leva menos dano
  after: (c) => { c.f.addBuff({ type: 'dawnGuard', name: 'DE PÉ', time: 4, duration: 4, takenMult: 0.85 }); c.f.notify('DE PÉ', true); },
});

// FERGUS — "CUIDADO, BRAN!" (morreu protegendo o irmão): levanta o escudo e ESPERA o golpe; se vier, a guarda dele o
// devolve. O BRAN entra por trás e os dois irmãos fecham juntos. A Assombração (sp.sozinho) chama o irmão e ele não vem:
// quem termina é ela mesma.
export const cuidadoBran = cena({
  shares: [0.14, 0.12, 0.14, 0.16, 0.44],
  length: 3.6,
  miss: 'O ESCUDO NÃO PEGOU',
  open: stance({ time: 0.6, anim: 'block', reach: 3.2, then: rush({ wind: 0.05, windAnim: 'block', anim: 'shoulder_charge', speed: 24, maxTime: 0.5, contact: 1.8 }) }),
  steps: [
    [0.02, (c) => { c.around(0, 1.3); c.anim('shoulder_bash', 0.36); c.play('perfectBlock', 0.8); c.hit(0, { sound: 'heavyPunch', fx: { kind: 'punch' }, pose: 'stagger' }); c.call(c.countered ? 'GOLPE DEVOLVIDO' : 'NO ESCUDO'); }],
    [0.5, (c) => { c.anim('slash_h', 0.3); c.hit(1); }],
    [0.95, (c) => {
      c.say('CUIDADO, BRAN!');
      c.anim('block');
      if (c.sp.sozinho) c.play('whisper', 1, 0.7);
      else c.bran = allyIn(c, 'bran', { a: Math.PI, r: 2.6 });
      c.shots(overShoulder(c.f, c.opp, { dur: 1, back: 2.3, side: 1.2, height: 1.6, fov: 52 }));
    }],
    [1.45, (c) => { if (c.bran) c.bran.act('spear_thrust', 0.4); else c.anim('slash_h_back', 0.32); }],
    [1.6, (c) => { c.hit(2, { fx: { kind: 'stab' }, pose: 'stagger', push: 0 }); if (!c.bran) c.say('...BRAN?'); }],
    [2.0, (c) => { if (c.bran) c.bran.act('spear_sweep', 0.45); else c.anim('slash_up', 0.32); }],
    [2.15, (c) => c.hit(3, { fx: { kind: 'slash', wide: true, color: 0xc8c4c0 }, pose: 'forced_kneel', push: 0 })],
    [2.55, (c) => { c.shots(twoShot(c.f, c.opp, { dur: 1.1, dist: 4.6, push: 1, height: 1.4, fov: 46 })); c.anim('thrust', 0.45); if (c.bran) c.bran.act('spear_lunge', 0.55); c.say(c.sp.sozinho ? 'EU AINDA TE PROTEJO.' : 'EU SEGURO, IRMÃO!'); }],
    [2.75, (c) => c.hit(4, { sound: 'slashFinal', fx: { kind: 'cross', big: true }, pose: 'launched', scale: 2.2, push: 0.3, shake: 0.7 })],
  ],
});

// MARBAN — O CÍRCULO FORA DA ORDEM ("sonhos são momentos fora da ordem natural"): as RAÍZES fecham um círculo no chão
// (dá para sair dele a tempo); quem ficou é erguido, a ametista gira em volta e acerta três vezes, e o cajado o devolve
// à terra. O TUATHA DÉ DANANN usa a mesma cena com as cinzas no lugar das folhas (a cor do especial).
const shard = (i) => (c) => {
  const s = c.shards[i];
  if (!s) return;
  c.world.fx.tracer(s.position.clone(), c.opp.chestPos().setY(c.opp.chestPos().y + c.lift), { color: c.color, life: 0.25, width: 0.08 });
  s.visible = false;
  c.play('teleport', 0.7, 1.4 + i * 0.15);
  c.hit(i, { sound: 'impact', fx: { kind: 'punch' }, pose: 'fear', push: 0 });
};
export const circuloForaDaOrdem = cena({
  range: 11,
  shares: [0.14, 0.14, 0.16, 0.56],
  length: 3.6,
  knockback: 3,
  miss: 'SAIU DO CÍRCULO',
  open: zone({
    time: 1.0, radius: 2.3, anim: 'cast_up',
    mark(c, at, r) {
      c.play('ritual', 0.8, 0.9);
      // as pontas de raiz brotando na borda: o limite do círculo fica claro no chão
      const mat = new THREE.MeshToonMaterial({ color: 0x5a4028 });
      const g = new THREE.Group();
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.6, 5), mat);
        const a = (i / 14) * Math.PI * 2;
        m.position.set(Math.sin(a) * r, 0.2, Math.cos(a) * r);
        m.rotation.set(Math.cos(a) * -0.5, 0, Math.sin(a) * 0.5);
        g.add(m);
      }
      g.position.copy(at);
      g.scale.y = 0.05;
      c.world.scene.add(g);
      let k = 0.05;
      c.keep({ update: (dt) => { k = Math.min(1, k + dt * 1.1); g.scale.y = k; }, stop: () => g.removeFromParent() });
    },
  }),
  before: (c) => { c.lift = 0; },
  steps: [
    [0.02, (c) => {
      rootSnap(c.world, c.opp);
      c.play('creak', 1, 0.7);
      c.pose('fear');
      c.anim('cast_up', 1.8);
      c.up = true;
      c.call('FORA DA ORDEM');
      c.shots(orbit(c.opp, { dur: 2.1, radius: 5, a0: -0.7, a1: 0.8, height: 1.9, lookH: 1.7, fov: 50 }));
      const mat = new THREE.MeshPhongMaterial({ color: c.color, emissive: c.color, emissiveIntensity: 0.35, flatShading: true, shininess: 70 });
      c.shards = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), mat); m.scale.y = 2; c.world.scene.add(m); return c.keep(m); });
    }],
    [0.85, shard(0)], [1.25, shard(1)], [1.65, shard(2)],
    [2.1, (c) => { c.around(0, 1.8); c.anim('hammer_ground', 0.6); c.say('VOCÊ É UM MORTO QUE CAMINHA.'); c.shots(impactClose(c.f, c.opp, { dur: 1.4, side: 5, height: 1.3 })); }],
    [2.4, (c) => {
      c.up = false;
      c.lift = 0;
      c.world.fx.play('FX_GROUND_SMASH', c.opp.pos, { scale: 1.6 });
      rootSnap(c.world, c.opp);
      c.hit(3, { sound: 'slashFinal', fx: { kind: 'smash', big: true }, pose: 'downed', scale: 2.3, push: 0, shake: 0.9 });
    }],
  ],
  during(c, dt) {
    if (c.up) c.lift = Math.min(1.1, c.lift + dt * 1.8);
    if (c.opp.rig.body) c.opp.rig.body.position.y = c.lift + (c.up ? Math.sin(c.t * 5) * 0.05 : 0);
    if (c.shards) c.shards.forEach((s, i) => {
      const a = c.t * 2.4 + (i / 3) * Math.PI * 2;
      s.position.set(c.opp.pos.x + Math.sin(a) * 1.3, c.opp.pos.y + 1.2 + c.lift, c.opp.pos.z + Math.cos(a) * 1.3);
      s.rotation.y += dt * 4;
    });
  },
  after: (c) => c.debuff({ type: 'outOfOrder', name: 'FORA DA ORDEM', duration: 3, speedMult: 0.75 }),
});

// AED — OS TRÊS SOLDADOS: o Aed prende o alvo com a flecha e o CATHAL e o TADG entram de verdade, um de cada lado, cada
// um com o golpe dele; os três fecham juntos.
export const tresSoldados = cena({
  range: 11,
  shares: [0.12, 0.2, 0.2, 0.48],
  length: 3.4,
  miss: 'A FLECHA PASSOU',
  open: cast({ time: 0.55, anim: 'bow_aim', shoot: 'bow_shot', fire(c, to) { c.world.fx.tracer(jointPos(c.f, 'handL'), to, { color: 0xe8dcc0, life: 0.2, width: 0.04 }); c.play('whip', 0.9, 1.3); } }),
  steps: [
    [0.02, (c) => { c.hit(0, { fx: { kind: 'stab' }, pose: 'stagger', push: 0 }); c.say('CATHAL! TADG!'); }],
    [0.35, (c) => {
      c.cathal = allyIn(c, 'cathal', { a: 1.75, r: 1.7 });
      c.tadg = allyIn(c, 'tadg', { a: -1.75, r: 1.8 });
      c.shots(pullBack(c.f, c.opp, { dur: 2, from: 5.4, to: 6.4, height: 2.1 }));
    }],
    [0.8, (c) => c.cathal.act('slash_v', 0.5)],
    [1.0, (c) => { c.hit(1, { sound: 'heavyPunch', fx: { kind: 'smash' }, pose: 'forced_kneel', push: 0 }); c.call('CATHAL!'); }],
    [1.35, (c) => c.tadg.act('slash_h', 0.36)],
    [1.5, (c) => { c.hit(2, { pose: 'stagger', push: 0 }); c.call('TADG.'); }],
    [2.0, (c) => { c.anim('bow_aim', 0.4); c.say('PELO REI E POR TREB CIACH!'); c.cathal.act('slash_d', 0.7); c.tadg.act('thrust', 0.7); }],
    [2.35, (c) => {
      c.anim('bow_shot', 0.4);
      c.world.fx.tracer(jointPos(c.f, 'handL'), c.opp.chestPos(), { color: c.color, life: 0.25, width: 0.08 });
      c.hit(3, { sound: 'slashFinal', fx: { kind: 'cross', big: true }, pose: 'launched', scale: 2.2, push: 0, shake: 0.7 });
    }],
  ],
});

// CATHAL — A COSTELETA DO SAMHAIN: joga o alvo na "tábua" (de joelhos), bate o cutelo contando os cortes e, no fim, COME
// a costeleta que ninguém escolheu: recupera um pouco de vida.
export const costeleta = cena({
  shares: [0.14, 0.1, 0.1, 0.1, 0.56],
  length: 3.4,
  miss: 'A COSTELETA CAIU',
  open: rush({ wind: 0.35, windAnim: 'breath', anim: 'shoulder_charge', speed: 20, maxTime: 0.6, contact: 1.8 }),
  steps: [
    [0.05, (c) => { c.anim('shoulder_bash', 0.36); c.hit(0, { sound: 'heavyPunch', fx: { kind: 'punch' }, pose: 'forced_kneel' }); c.say('PASSEI A NOITE INTEIRA NISSO!'); }],
    ...[0.6, 0.9, 1.2].map((t, i) => [t, (c) => { c.anim(['slash_v', 'slash_d', 'slash_v'][i], 0.28); c.hit(i + 1, { fx: { kind: 'slash', flip: i === 1 }, pose: 'forced_kneel', push: 0 }); c.play('drumKick', 0.6, 1.2); }]),
    [1.65, (c) => { c.shots(impactClose(c.f, c.opp, { dur: 1.1, height: 1.3 })); c.anim('slash_finisher', 0.65); }],
    [1.95, (c) => { c.hit(4, { sound: 'slashFinal', fx: { kind: 'slash', big: true }, pose: 'downed', scale: 2.3, push: 0.2, shake: 0.8 }); }],
    [2.45, (c) => {
      c.shots(faceClose(c.f, { dur: 0.9, from: 2.2, to: 1.6 }));
      c.anim('mask_hold', 0.8); // a mão à boca
      c.say('E NINGUÉM ESCOLHEU A MINHA!');
      c.play('trapSnap', 0.5, 1.5);
      c.f.heal(Math.round(c.f.maxHealth * (c.sp.selfHeal ?? 0.05)));
      emberBurst(c.world, jointPos(c.f, 'hd'), { color: 0xd88a4a });
    }],
  ],
});

// TADG — POUCAS PALAVRAS: não corre. Espera, a espada baixa. Atacou, leva o corte antes; não atacou, ele cruza a
// distância num passo só. Um silêncio... e o corte aparece depois.
export const poucasPalavras = cena({
  range: 9,
  shares: [0.18, 0.82],
  length: 2.9,
  miss: '...HM.',
  open: stance({ time: 0.6, anim: 'block_weapon', reach: 3.4, then: rush({ wind: 0.05, windAnim: 'iai_ready', speed: 30, maxTime: 0.36, contact: 2.0 }) }),
  steps: [
    [0.05, (c) => { c.anim('slash_h', 0.3); c.hit(0, { pose: 'stagger' }); if (c.countered) c.call('LIDO'); }],
    [0.55, (c) => { c.anim('iai_ready'); c.shots(faceClose(c.f, { dur: 0.6, from: 2.2, to: 1.7 })); }],
    [1.1, (c) => {
      const from = c.f.chestPos();
      c.anim('iai_slash', 0.4);
      c.around(Math.PI, 2.2); // passa pelo alvo
      c.f.yaw += Math.PI;
      c.world.fx.tracer(from, c.f.chestPos(), { color: 0xe8ecf0, life: 0.35, width: 0.05 });
      c.play('swing', 1, 1.4);
      c.shots(twoShot(c.f, c.opp, { dur: 1.7, dist: 4.4, push: 0.4, height: 1.3, fov: 44 }));
      c.pose('idle');
    }],
    [1.85, (c) => { c.hit(1, { sound: 'slashFinal', fx: { kind: 'slash', big: true, wide: true }, pose: 'launched', scale: 2.3, push: 0, shake: 0.7 }); }],
    [2.15, (c) => c.say('Saia da frente.')],
  ],
});

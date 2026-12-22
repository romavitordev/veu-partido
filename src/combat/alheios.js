// OS ALHEIOS DA TORRE DA TV VARMINHO (3ª dungeon do Outro Lado; docs/TORRE-TRANSMISSAO.md §2). Modelos feitos no
// Blender MCP em peças rígidas (tools/blender/npc_rastropoda.py e npc_bilu.py → public/npcs), animados aqui em código.
//  - RASTROPODA (wiki "Rastropoda"; ep. 7 de Sinais do Outro Lado): a lesma de ~3 m, muitas patinhas e duas garras
//    longas. Alheio CAMUFLADO: INVISÍVEL — só se vê um tremor no ar e o rastro de gosma; fica visível coberto de PÓ
//    (os sacos de FARINHA da sala, pve/Dungeon.js) e por um instante quando apanha. Pula do teto em cima da vítima e
//    solta gás ácido (cânone). Miniboss sorteado da Torre. PROPOSTA: os números e o tremor ao preparar o golpe.
//  - BILU (wiki "Bilu"): alto, magro, braços até o chão, cabeça de cogumelo e olhos verdes. RÁPIDO, mas FRACO: morre
//    fácil e VOLTA em outro lugar (o quarto escuro dos Becos; quem cuida da volta é o Dungeon). PROPOSTA: os números.
import * as THREE from 'three';
import { Marionette } from './npcs.js';
import { buildNpcModel } from '../models/npcRig.js';
import { toon } from '../models/rig.js';
import { applyHit } from './damage.js';

const GREEN = 0x7aff4a;

// juntas vazias (sem o .glb): um bloco cinza com as mesmas juntas, para o jogo não travar
function stubModel(names, size) {
  const root = new THREE.Group();
  const J = {};
  for (const n of names) { const o = new THREE.Object3D(); (n === 'body' ? root : J.body).add(o); J[n] = o; }
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), toon(0x5e6a58));
  m.position.y = size[1] / 2;
  J.body.add(m);
  return { root, J };
}

// ================================================================== A BRECHA DOS MINIBOSSES
// (dono, 2026-11-16: "todos os bosses têm que [...] ter suas fraquezas também, momentos na batalha onde o player pode
// atacar, o player tem que aprender quando é esse momento sozinho"). O golpe GRANDE de cada um (o pulo do Rastropoda, a
// corrida do Bilu) que ERRA deixa o bicho tonto: parado, balançando, sem atacar e levando mais dano. Sem texto na tela.
// PROPOSTA: os tempos e o dano extra.
function startDaze(m, time) {
  m.atk = null;
  m.dazeT = time;
  m.setState('dazed');
  m.world.audio.play('drain', { volume: 0.5, pitch: 0.7 });
  m.world.fx.burst(new THREE.Vector3(m.pos.x, 0.3, m.pos.z), { count: 22, color: 0x6a6a5a, kind: 'smoke', speed: 1.8, up: 0.4, life: 0.7, size: 0.7 });
}

// devolve true enquanto está tonto (o update do filho não faz mais nada)
function tickDaze(m, dt) {
  if (m.state !== 'dazed') return false;
  m.dazeT -= dt;
  for (const k in m.cds) m.cds[k] = Math.max(0, m.cds[k] - dt);
  m.t += dt;
  m.stateT += dt;
  if (Math.random() < dt * 6) m.world.fx.burst(new THREE.Vector3(m.pos.x + (Math.random() - 0.5) * 0.6, m.height * 0.9, m.pos.z + (Math.random() - 0.5) * 0.6), { count: 1, color: 0xf0f0c0, speed: 0.3, up: 0.6, life: 0.5, size: 0.08 });
  if (m.dazeT <= 0) { m.model.root.rotation.x = 0; m.model.root.rotation.z = 0; m.setState('chase'); return false; }
  m.model.root.position.set(m.pos.x, m.restY(), m.pos.z);
  m.pose();
  // balança tonto, o corpo caído para a frente
  m.model.root.rotation.x = 0.22;
  m.model.root.rotation.z = Math.sin(m.t * 5) * 0.14;
  return true;
}

// ================================================================== RASTROPODA
export const RASTROPODA = {
  name: 'RASTROPODA', hp: 900, duration: Infinity, speed: 3.6, radius: 0.9, height: 1.4, restY: 0,
  // INVISÍVEL ESQUIVA (dono, 2026-11-21: "rastropoda está fácil, na versão invisível poderia ficar invulnerável a 50% dos
  // ataques, pois é como se o player errasse"): sem farinha, sem estar tonto, metade dos golpes passa pelo vazio
  ghostDodge: 0.5,
  element: 'transmissao', fxColor: 0x7aff4a, poolColor: 0x1e3a12, noPool: true,
  attacks: {
    claw: { windup: 0.42, active: 0.14, recovery: 0.45, range: 2.9, arc: 140, damage: 24, cd: 1.3, knockback: 2.5, sound: 'heavyPunch' },
    leap: { windup: 0.7, active: 0.2, recovery: 0.7, range: 2.8, arc: 360, damage: 36, cd: 8, knockback: 4, knockdown: true, hits: [1.15], sound: 'heavyPunch' },
    gas: { windup: 0.6, active: 0.1, recovery: 0.55, range: 3.6, arc: 360, damage: 16, cd: 7, knockback: 0.5, sound: 'bladeHit' },
    // TELECINESE (cânone: move objetos à distância): ergue um entulho e o arremessa onde a vítima ESTAVA (dá para sair)
    throw: { windup: 0.95, active: 0.1, recovery: 0.8, range: 0, arc: 0, damage: 0, cd: 6.5, knockback: 0, flight: 0.5, hit: 22, splash: 1.4 },
  },
  firstCd: { claw: 0.6, leap: 2.5, gas: 4, throw: 3.5 },
  ghost: 0, // INVISÍVEL de verdade (dono, 2026-11-14: "deveria ser realmente difícil de vê-lo"); antes 0,06
  tremor: 0.12, // preparando um golpe: só um tremor no ar (antes 0,32)
  // BATE E FOGE (dono, 2026-11-14: "traiçoeiro, bater e fugir"): depois da garra ou do gás ele recua invisível
  flee: [2.2, 3.4], fleeSpeed: 5.2,
  // ENFARINHADO (a farinha pegou): aparece inteiro, a barra mostra a vida de verdade e ele fica meio tonto — anda
  // devagar, demora mais para atacar e não consegue fugir (não é um atordoamento: ainda bate)
  floured: { speed: 0.45, cd: 1.8 },
  // A BRECHA: o PULO que erra crava as garras no chão — aparece inteiro, tonto, e leva mais dano
  daze: { leap: 1.7, taken: 1.5 },
};

export class Rastropoda extends Marionette {
  configFor() { return RASTROPODA; }
  buildModel() {
    this.isMarionette = false;
    this.isRastropoda = true;
    this.reveal = 0; // segundos ainda visível (farinha, golpe)
    this.trail = 0;
    const legNames = [];
    for (let i = 0; i < 3; i++) for (const s of ['L', 'R']) for (let k = 0; k < 3; k++) legNames.push(`leg${i}${s}${k}`);
    const names = ['body', 'seg0', 'seg1', 'seg2', 'head', 'armL', 'armR', 'foreL', 'foreR', ...legNames];
    const m = buildNpcModel('rastropoda', { outline: 0.014, noOutline: ['glow', 'goo'] });
    let root, J;
    if (m) { root = m.root; J = {}; for (const n of names) J[n] = m.joint(n) || new THREE.Object3D(); }
    else ({ root, J } = stubModel(names, [1.0, 0.9, 3.0]));
    J.legs = legNames.map((n) => J[n]);
    // tudo transparente: a opacidade muda a cada quadro (invisível ↔ revelado)
    this.mats = [];
    root.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      o.material.transparent = true;
      o.material.depthWrite = false;
      this.mats.push({ m: o.material, outline: !!o.userData.isOutline });
    });
    return { root, joints: J };
  }

  chooseTarget() { this.target = this.owner.opponent; }

  // a farinha (ou o pó) gruda nele: visível por `t` segundos
  dust(t) {
    if (this.reveal < t) this.reveal = t;
  }

  // invisível de verdade: sem farinha nem lampejo, e não está tonto (tonto ele fica à mostra)
  get unseen() { return this.reveal <= 0 && this.state !== 'dazed' && this.state !== 'die'; }

  hitBy(attacker, dmg, info) {
    if (this.unseen && Math.random() < (this.cfg.ghostDodge || 0)) {
      // o golpe passou pelo vazio: só um sopro de poeira, sem dano e sem revelar
      this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.8, this.pos.z), { count: 4, color: 0xc8c4b8, kind: 'smoke', speed: 0.8, up: 0.4, life: 0.4, size: 0.35, grow: 1 });
      this.world.audio && this.world.audio.play('swing', { volume: 0.35, pitch: 1.4 });
      this.dodged = (this.dodged || 0) + 1;
      return;
    }
    this.dust(0.5); // apanhar mostra só um lampejo (antes 1,2 s)
    super.hitBy(attacker, this.state === 'dazed' ? dmg * this.cfg.daze.taken : dmg, info);
  }

  // o canto (1 m para dentro) da sala atual mais longe de quem ele caça
  fleeSpot() {
    const tg = this.target;
    const rects = this.world.arena && this.world.arena.bounds && this.world.arena.bounds.rects;
    if (!tg || !rects || !rects.length) return null;
    let best = null;
    let bd = -1;
    for (const r of rects) {
      for (const [x, z] of [[r.minX + 1, r.minZ + 1], [r.maxX - 1, r.minZ + 1], [r.minX + 1, r.maxZ - 1], [r.maxX - 1, r.maxZ - 1]]) {
        const d = Math.hypot(x - tg.pos.x, z - tg.pos.z);
        if (d > bd) { bd = d; best = { x, z }; }
      }
    }
    return best;
  }

  // enfarinhado = a farinha ainda está nele (reveal longo)
  get floured() { return this.reveal > 1.5; }

  // BATE E FOGE: depois da garra/do gás, recua para longe (não quando enfarinhado)
  endAttack() {
    const name = this.atk && this.atk.name;
    const missed = this.atk && !this.atk.done.some(Boolean);
    super.endAttack();
    if (name === 'leap' && missed) { startDaze(this, this.cfg.daze.leap); this.dust(this.cfg.daze.leap + 0.4); return; }
    if (this.floured) { for (const k in this.cds) this.cds[k] = Math.max(this.cds[k], 0); return; }
    if (name === 'claw' || name === 'gas') {
      const [a, b] = this.cfg.flee;
      this.fleeT = a + Math.random() * (b - a);
      this.fleeTo = this.fleeSpot();
      this.setState('flee');
    }
  }

  pickAttack(d) {
    const c = this.cds;
    if (d > 3.5 && d < 11 && c.leap <= 0) return 'leap';
    if (d > 4 && d < 13 && c.throw <= 0) return 'throw';
    if (d < 3.0 && c.gas <= 0 && Math.random() < 0.35) return 'gas';
    if (d < 2.7 && c.claw <= 0) return 'claw';
    return null;
  }

  attackSound(name) { return name === 'leap' ? 'fearGaze' : name === 'gas' ? 'drain' : name === 'throw' ? 'teleport' : 'swing'; }

  // o entulho da telecinese: sobe tremendo ao lado dele e voa até o chão onde a vítima estava
  updateThrow(dt) {
    const a = this.atk;
    if (a && a.name === 'throw' && this.state === 'attack' && !a.rock) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.6), toon(0x4a4038));
      m.position.set(this.pos.x + Math.sin(this.yaw + 1.2) * 1.2, 0.3, this.pos.z + Math.cos(this.yaw + 1.2) * 1.2);
      this.world.scene.add(m);
      a.rock = { m, from: m.position.clone(), t: 0 };
    }
    const R = this.rock || (a && a.rock);
    if (!R) return;
    R.t += dt;
    const W = RASTROPODA.attacks.throw;
    if (!R.to && R.t < W.windup) {
      R.m.position.y = 0.3 + (R.t / W.windup) * 2.2 + Math.sin(R.t * 40) * 0.04;
      R.m.rotation.y += dt * 3;
      return;
    }
    if (!R.to) {
      const tg = this.target;
      R.to = new THREE.Vector3(tg ? tg.pos.x : this.pos.x, 0.3, tg ? tg.pos.z : this.pos.z);
      R.start = R.m.position.clone();
      R.ft = 0;
      this.rock = R; // segue voando mesmo se o ataque acabar
      this.world.fx.ring(new THREE.Vector3(R.to.x, 0.06, R.to.z), { color: GREEN, radius: W.splash, life: W.flight, inner: 0.85 });
    }
    R.ft += dt;
    const k = Math.min(1, R.ft / W.flight);
    R.m.position.lerpVectors(R.start, R.to, k);
    R.m.position.y += Math.sin(k * Math.PI) * 1.2;
    R.m.rotation.x += dt * 9;
    if (k < 1) return;
    // caiu: quem estiver perto leva
    this.world.fx.burst(R.to.clone().setY(0.4), { count: 20, color: 0x4a4038, speed: 4, life: 0.6, size: 0.12, up: 2 });
    this.world.audio.play('heavyPunch', { volume: 0.7, pitch: 0.7 });
    for (const q of this.world.fighters.filter((f) => f !== this.owner && f.visible !== false)) {
      if (q.state === 'ko' || Math.hypot(q.pos.x - R.to.x, q.pos.z - R.to.z) > W.splash + (q.radius || 0.4)) continue;
      applyHit(this.world, this.owner, q, { damage: W.hit, kind: 'ability', element: 'transmissao', knockback: 2.4, sound: 'heavyPunch', color: GREEN, scale: 1.3 });
    }
    this.world.scene.remove(R.m);
    R.m.geometry.dispose();
    R.m.material.dispose();
    this.rock = null;
    if (a && a.rock === R) a.rock = null;
  }
  stepSpeed(d) { return this.cfg.speed * (d > 6 ? 1.4 : 1) * (this.floured ? this.cfg.floured.speed : 1); }
  riseTime() { return 0.6; }
  risePose(k) { this.model.root.position.set(this.pos.x, 0, this.pos.z); this.model.root.scale.setScalar(Math.max(0.05, k)); }

  // PULO DO TETO (o ep. 7): some para cima, cai em cima de onde a vítima está
  restY() {
    const a = this.atk;
    if (!a || a.name !== 'leap' || this.state !== 'attack') return 0;
    const t = this.stateT;
    if (t < a.windup) return (t / a.windup) * 6;
    if (t < a.hits[0]) return 6 * (1 - (t - a.windup) / (a.hits[0] - a.windup));
    return 0;
  }
  bob() { return 0; }

  update(dt) {
    if (tickDaze(this, dt)) { this.reveal = Math.max(this.reveal - dt, 0.6); this.updateThrow(dt); return; }
    const a = this.atk;
    // no alto do pulo: escolhe onde cair (em cima do alvo)
    if (a && a.name === 'leap' && this.state === 'attack' && !a.landSet && this.stateT >= a.windup && this.target) {
      a.landSet = true;
      this.pos.x = this.target.pos.x;
      this.pos.z = this.target.pos.z;
      this.world.fx.ring(new THREE.Vector3(this.pos.x, 0.06, this.pos.z), { color: GREEN, radius: 2.6, life: a.hits[0] - a.windup, inner: 0.85 });
    }
    if (a && a.name === 'gas' && this.state === 'attack' && !a.puffed && this.stateT >= a.windup) {
      a.puffed = true;
      this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.8, this.pos.z), { count: 40, color: 0x8ad83a, kind: 'smoke', speed: 2.6, up: 0.6, life: 1.4, size: 1.1, grow: 1.5 });
    }
    this.reveal = Math.max(0, this.reveal - dt);
    this.updateThrow(dt);
    // FUGINDO (bate e foge): corre para longe do alvo, contornando; depois volta a caçar
    if (this.state === 'flee') {
      this.fleeT -= dt;
      const tg = this.target;
      if (tg && this.fleeT > 0 && !this.floured) {
        // para o canto da sala mais longe do alvo (testado 2026-11-14: fugindo reto "para longe", ele empacava na parede
        // a 3 m do jogador); sem sala conhecida, reto para longe
        const F = this.fleeTo;
        const away = F && Math.hypot(F.x - this.pos.x, F.z - this.pos.z) > 0.6
          ? Math.atan2(F.x - this.pos.x, F.z - this.pos.z) + Math.sin(this.t * 1.3) * 0.25
          : Math.atan2(this.pos.x - tg.pos.x, this.pos.z - tg.pos.z) + Math.sin(this.t * 1.3) * 0.6;
        this.pos.x += Math.sin(away) * this.cfg.fleeSpeed * dt;
        this.pos.z += Math.cos(away) * this.cfg.fleeSpeed * dt;
        this.yaw = away;
      } else this.setState('chase');
    }
    // ENFARINHADO: os ataques recarregam mais devagar (meio tonto)
    if (this.floured) for (const k in this.cds) this.cds[k] += dt * (1 - 1 / this.cfg.floured.cd);
    super.update(dt);
    if (!this.alive) return;
    // a barra: SINAL PERDIDO (ruído) enquanto invisível; enfarinhado, a vida de verdade
    this.barLost = !this.floured;
    this.barOwner = this.floured ? 'ENFARINHADO' : 'SINAL PERDIDO';
    // a opacidade: revelado (farinha/golpe) → inteiro; preparando um golpe → um tremor; no resto, nada
    const winding = this.state === 'attack' && this.atk && this.stateT < this.atk.windup;
    const op = this.state === 'die' ? 1 : this.reveal > 0 ? Math.min(1, 0.4 + this.reveal) : winding ? this.cfg.tremor : this.cfg.ghost;
    this.model.root.visible = op > 0.005; // sem nem o contorno
    for (const x of this.mats) x.m.opacity = x.outline ? op * 0.6 : op;
    if (this.reveal > 0 && Math.random() < 0.3) this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.9, this.pos.z), { count: 1, color: 0xf0ece0, speed: 0.4, life: 0.6, size: 0.12 });
  }

  dispose() {
    const R = this.rock || (this.atk && this.atk.rock);
    if (R && R.m.parent) { this.world.scene.remove(R.m); R.m.geometry.dispose(); R.m.material.dispose(); }
    this.rock = null;
    super.dispose();
  }

  // o rastro de gosma verde: o jeito de seguir o invisível
  scytheTrail(px, pz) {
    this.trail += Math.hypot(this.pos.x - px, this.pos.z - pz);
    if (this.trail < 1.3) return; // mais espaçado (2026-11-14): é a única pista, e não pode entregar demais
    this.trail = 0;
    this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.05, this.pos.z), { count: 3, color: 0x4aaa20, speed: 0.2, up: 0, life: 2.5, size: 0.22, gravity: 0 });
  }

  swingFx(a) {
    if (a.name !== 'claw') return;
    this.world.fx.slash(new THREE.Vector3(this.pos.x, 1.0, this.pos.z), this.yaw, { color: 0xb8ffa0, radius: a.range, arc: 2.4, life: 0.22, width: 0.3, roll: 0.3 });
  }

  onDestroyed() {}

  // a lesma ondula, as patinhas em onda, as garras sobem e cortam
  pose() {
    const J = this.model.joints;
    this.model.root.rotation.y = this.yaw;
    const t = this.t;
    const walk = this.state === 'chase' ? 1 : 0.3;
    J.seg0.rotation.y = Math.sin(t * 3) * 0.08;
    J.seg1.rotation.y = Math.sin(t * 3 - 1) * 0.16;
    J.seg2.rotation.y = Math.sin(t * 3 - 2) * 0.22;
    J.head.rotation.x = Math.sin(t * 2.2) * 0.08;
    J.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.gait * 7 + i * 0.9) * 0.5 * walk; });
    let arm = -0.2 + Math.sin(t * 1.7) * 0.06;
    let fore = 0;
    const a = this.atk;
    if (a && this.state === 'attack') {
      const st = this.stateT;
      const k = Math.min(1, st / a.windup);
      if (a.name === 'claw') { arm = st < a.windup ? -0.2 - 0.7 * k : 0.5; fore = st < a.windup ? -0.5 * k : 0.6; }
      else if (a.name === 'leap') { arm = -0.9; fore = -0.4; }
      else if (a.name === 'gas') { J.head.rotation.x = -0.4 * k; }
    }
    J.armL.rotation.x = arm;
    J.armR.rotation.x = arm;
    J.foreL.rotation.x = fore;
    J.foreR.rotation.x = fore;
    this.updateFlash();
  }
}

// ================================================================== BILU
// A MECÂNICA DO BILU (dono, 2026-11-14: "o Bilu não tem nenhuma mecânica diferente"; PROPOSTA): ele não vem de frente.
// (feedback do dono, 2026-11-14: "está fraco demais e não tem poderes do cânone") + a CORRIDA de longe, o "QUEM
// TOSSIU?" (o barulho de um lado, ele volta pelo outro) e mais dano; o corpo continua fraco (cânone) e ele continua voltando.
// RODEIA o jogador fora do alcance, os olhos verdes piscando, e ATACA PELAS COSTAS — um bote rápido por trás (o golpe
// pelas costas dói mais). Depois do bote ele FOGE para o escuro. Quem se vira para ele a tempo (ele fica na frente) o
// faz hesitar: ele recua de novo. Fraco e rápido; volta depois de cair (o Dungeon cuida).
export const BILU = {
  name: 'BILU', hp: 90, duration: Infinity, speed: 7.4, radius: 0.45, height: 2.7, restY: 0,
  // VOLTA MAIS FORTE (dono, 2026-11-21: "a cada ressurreição ele poderia vir com mais vida"): × isto a cada volta
  // (90 → 162 → 292 antes da escala da dificuldade). PROPOSTA
  comebackHp: 1.8,
  element: 'transmissao', fxColor: 0x5aff6a, poolColor: 0x0a120a, noPool: true,
  attacks: {
    swipe: { windup: 0.3, active: 0.12, recovery: 0.32, range: 2.4, arc: 130, damage: 18, cd: 0.9, knockback: 2 },
    // o bote pelas costas: avança rasgando (dash) e dói mais
    backstab: { windup: 0.34, active: 0.16, recovery: 0.3, range: 2.6, arc: 120, damage: 32, cd: 3.0, knockback: 3.2, dash: 9 },
    // A CORRIDA (wiki: "bastante rápido, ele corre atrás das vítimas para atacá-las"): de longe, guincha e dispara
    // reto em cima do alvo com os braços compridos na frente — derruba
    sprint: { windup: 0.45, active: 0.34, recovery: 0.5, range: 2.6, arc: 110, damage: 24, cd: 5.5, knockback: 3.8, dash: 15, knockdown: true },
  },
  firstCd: { swipe: 0.5, backstab: 1.2, sprint: 1.5 },
  circle: 4.6, // o raio em que ele rodeia
  flee: [1.4, 2.2], fleeSpeed: 9,
  // "QUEM TOSSIU?" (wiki: no quarto escuro ele faz barulhos de bicho): o barulho e os olhos verdes acendem NA FRENTE do
  // alvo — e o Bilu de verdade some no escuro e volta pelas COSTAS dando o bote. PROPOSTA: os tempos
  lure: { every: [7, 10], hide: 1.3 },
  // A BRECHA: a CORRIDA que erra o faz tropeçar nas pernas compridas — tonto, sem fugir, leva mais dano
  daze: { sprint: 1.4, taken: 1.5 },
};

export class Bilu extends Marionette {
  configFor() { return BILU; }
  buildModel() {
    this.isMarionette = false;
    this.isBilu = true;
    const names = ['body', 'hips', 'chest', 'head', 'armL', 'armR', 'elbowL', 'elbowR', 'legL', 'legR', 'kneeL', 'kneeR'];
    const m = buildNpcModel('bilu', { outline: 0.012, noOutline: ['glow'] });
    if (m) { const J = {}; for (const n of names) J[n] = m.joint(n) || new THREE.Object3D(); return { root: m.root, joints: J }; }
    const { root, J } = stubModel(names, [0.4, 2.6, 0.3]);
    return { root, joints: J };
  }

  chooseTarget() { this.target = this.owner.opponent; }

  // está nas costas do alvo? (o ângulo entre para onde ele olha e onde o Bilu está)
  behind(tg) {
    const a = Math.atan2(this.pos.x - tg.pos.x, this.pos.z - tg.pos.z);
    const d = Math.atan2(Math.sin(a - tg.yaw), Math.cos(a - tg.yaw));
    return Math.abs(d) > 1.9;
  }

  pickAttack(d) {
    const tg = this.target;
    if (!tg) return null;
    // pelas costas; ou, se ele rodeou e não conseguiu (o alvo de costas para a parede), de lado mesmo (impaciente)
    if (d < 3.2 && this.cds.backstab <= 0 && (this.behind(tg) || this.circleT > 3)) return 'backstab';
    // longe: CORRE em cima do alvo
    if (d > 4.8 && d < 9.5 && this.cds.sprint <= 0) return 'sprint';
    // de frente só quando encurralado (muito perto) — senão ele rodeia
    return d < 1.6 && this.cds.swipe <= 0 ? 'swipe' : null;
  }
  attackSound(n) { return n === 'backstab' ? 'teleport' : n === 'sprint' ? 'fearGaze' : 'swing'; }

  // "QUEM TOSSIU?": o barulho de bicho e o par de olhos verdes acendem na FRENTE do alvo; o Bilu some no escuro
  lure(tg) {
    const w = this.world;
    const fx = Math.sin(tg.yaw), fz = Math.cos(tg.yaw);
    const p = new THREE.Vector3(tg.pos.x + fx * 4.5, 2.45, tg.pos.z + fz * 4.5);
    w.audio.play('fearGaze', { volume: 0.55, pitch: 1.9 });
    w.after(0.25, () => w.audio.play('fearGaze', { volume: 0.45, pitch: 2.2 }));
    for (const sd of [-1, 1]) {
      const e = p.clone().add(new THREE.Vector3(Math.cos(tg.yaw) * sd * 0.12, 0, -Math.sin(tg.yaw) * sd * 0.12));
      w.fx.flash(e, { color: GREEN, size: 0.35, life: 0.6 });
      w.fx.burst(e, { count: 3, color: GREEN, speed: 0.05, life: 0.6, size: 0.1 });
    }
    w.fx.burst(new THREE.Vector3(this.pos.x, 1.2, this.pos.z), { count: 14, color: 0x050805, kind: 'smoke', speed: 0.8, up: 0.5, life: 0.6, size: 0.6 });
    this.model.root.visible = false;
    this.lurkT = this.cfg.lure.hide;
    this.setState('lurk');
  }

  // volta das sombras pelas COSTAS, já dando o bote
  unlurk(tg) {
    const fx = Math.sin(tg.yaw), fz = Math.cos(tg.yaw);
    this.pos.x = tg.pos.x - fx * 1.9;
    this.pos.z = tg.pos.z - fz * 1.9;
    this.yaw = Math.atan2(tg.pos.x - this.pos.x, tg.pos.z - this.pos.z);
    this.model.root.visible = true;
    this.world.fx.burst(new THREE.Vector3(this.pos.x, 1.2, this.pos.z), { count: 12, color: 0x050805, kind: 'smoke', speed: 0.8, up: 0.5, life: 0.5, size: 0.6 });
    this.cds.backstab = 0;
    this.circleT = 4;
    this.setState('chase');
  }
  // a andada normal fica parada: quem move o Bilu é o rodeio (update)
  stepSpeed() { return 0; }

  endAttack() {
    const missed = this.atk && this.atk.name === 'sprint' && !this.atk.done.some(Boolean);
    super.endAttack();
    this.circleT = 0;
    if (missed) { startDaze(this, this.cfg.daze.sprint); return; }
    const [a, b] = this.cfg.flee;
    this.fleeT = a + Math.random() * (b - a);
    this.setState('flee');
  }

  hitBy(attacker, dmg, info) {
    super.hitBy(attacker, this.state === 'dazed' ? dmg * this.cfg.daze.taken : dmg, info);
  }

  update(dt) {
    if (this.alive && tickDaze(this, dt)) return;
    const tg = this.target;
    if (tg && this.alive && !this.held && !this.frozen) {
      const d = Math.hypot(this.pos.x - tg.pos.x, this.pos.z - tg.pos.z);
      if (this.state === 'lurk') {
        this.lurkT -= dt;
        if (this.lurkT <= 0 || tg.state === 'ko') this.unlurk(tg);
      } else if (this.state === 'chase' && (this.lureT = (this.lureT ?? 4 + Math.random() * 3) - dt) <= 0 && d > 2.4 && !this.world.cinematic) {
        const [a, b] = this.cfg.lure.every;
        this.lureT = a + Math.random() * (b - a);
        this.lure(tg);
      } else if (this.state === 'flee') {
        this.fleeT -= dt;
        const away = Math.atan2(this.pos.x - tg.pos.x, this.pos.z - tg.pos.z);
        if (this.fleeT > 0) {
          this.pos.x += Math.sin(away) * this.cfg.fleeSpeed * dt;
          this.pos.z += Math.cos(away) * this.cfg.fleeSpeed * dt;
          this.yaw = away;
        } else this.setState('chase');
      } else if (this.state === 'chase') {
        // RODEIA: anda em volta do alvo no raio `circle`, indo para as costas dele
        this.orbit = this.orbit ?? (Math.random() < 0.5 ? 1 : -1);
        const back = tg.yaw + Math.PI; // o ângulo das costas
        const cur = Math.atan2(this.pos.x - tg.pos.x, this.pos.z - tg.pos.z);
        let diff = Math.atan2(Math.sin(back - cur), Math.cos(back - cur));
        const step = Math.sign(diff || this.orbit) * Math.min(Math.abs(diff), 2.4 * dt);
        // impaciente (2026-11-14, testado: com o jogador de costas para a parede ele rodeava para sempre): depois de 3 s
        // rodeando sem chegar às costas, fecha e dá o bote de onde estiver
        this.circleT = (this.circleT || 0) + dt;
        const R = this.cds.backstab <= 0 && (this.behind(tg) || this.circleT > 3) ? 1.8 : this.cfg.circle; // nas costas (ou impaciente): fecha
        const na = cur + step;
        const tx = tg.pos.x + Math.sin(na) * R;
        const tz = tg.pos.z + Math.cos(na) * R;
        const dx = tx - this.pos.x;
        const dz = tz - this.pos.z;
        const dl = Math.hypot(dx, dz);
        if (dl > 0.05) {
          const sp = Math.min(dl / dt, this.cfg.speed);
          this.pos.x += (dx / dl) * sp * dt;
          this.pos.z += (dz / dl) * sp * dt;
        }
        // o alvo se virou para ele bem de perto: hesita e recua
        if (d < 2.6 && !this.behind(tg) && this.cds.backstab > 0.5 && Math.random() < dt * 1.5) { this.fleeT = 0.8; this.setState('flee'); }
        // os olhos piscam enquanto ele rodeia (a única pista no escuro)
        if (Math.random() < dt * 2.5) this.world.fx.burst(new THREE.Vector3(this.pos.x, 2.45, this.pos.z), { count: 2, color: 0x7aff4a, speed: 0.05, life: 0.35, size: 0.1 });
      }
    }
    super.update(dt);
  }
  riseTime() { return 0.5; }
  risePose(k) { this.model.root.position.set(this.pos.x, 0, this.pos.z); this.model.root.scale.set(1, Math.max(0.05, k), 1); }
  bob() { return Math.abs(Math.sin(this.gait * 2.6)) * 0.05; }
  scytheTrail() {}
  swingFx(a) {
    this.world.fx.slash(new THREE.Vector3(this.pos.x, 1.0, this.pos.z), this.yaw, { color: 0x9aff9a, radius: a.range, arc: 2.6, life: 0.2, width: 0.25, roll: -0.4 });
  }
  onDestroyed() {}

  // anda com as pernas compridas, os braços balançando quase no chão; o golpe é um arrastão do braço
  pose() {
    const J = this.model.joints;
    this.model.root.rotation.y = this.yaw;
    const ph = this.gait * 2.6;
    const walk = this.state === 'chase' ? 1 : 0;
    const s = Math.sin(ph);
    J.legL.rotation.x = s * 0.55 * walk;
    J.legR.rotation.x = -s * 0.55 * walk;
    J.kneeL.rotation.x = Math.max(0, -s) * 0.8 * walk;
    J.kneeR.rotation.x = Math.max(0, s) * 0.8 * walk;
    J.chest.rotation.x = 0.18 + Math.sin(this.t * 1.3) * 0.03;
    J.head.rotation.x = -0.15;
    let aL = -s * 0.35 * walk;
    let aR = s * 0.35 * walk;
    const a = this.atk;
    if (a && this.state === 'attack') {
      const k = Math.min(1, this.stateT / a.windup);
      aR = this.stateT < a.windup ? 0.8 * k : -1.4;
      J.chest.rotation.y = this.stateT < a.windup ? 0.3 * k : -0.3;
    } else J.chest.rotation.y = 0;
    J.armL.rotation.x = aL;
    J.armR.rotation.x = aR;
    J.elbowL.rotation.x = -0.1;
    J.elbowR.rotation.x = -0.1;
    this.updateFlash();
  }
}

// AS DUAS LUTAS GRANDES DAS MINAS (pve/minas.js chama daqui): o SUCC, mini chefe da mina azul, e o MINERADOR, o chefe
// da sala dos cristais pretos. Dono, 2026-12-17: "melhore as mecânicas do Succ, a dificuldade dele e o Minerador, as
// mecânicas e tempos dele, os diálogos e as cutscenes dele ficando em fúria".
//
// O SUCC pela wiki (página "Succ"): "ágil e pouco resistente", escolhe UM alvo, projeta o pescoço de serpente no rosto
// da vítima (Mordida), puxa o ar em volta como um aspirador, criando vácuo (Sucção), e quem foi pego só sai com a
// ajuda dos outros. No jogo:
//  - menos vida que a Labra e mais rápido; esquiva de lado quando apanha seguido (ágil);
//  - a PRESA: escolhe um jogador e vai só nele (aviso na tela); troca só se a presa cair;
//  - o BOTE DO PESCOÇO: uma faixa no chão mostra a linha; a mira trava um instante antes — sair da faixa (ou esquivar)
//    escapa; quem estiver na linha é agarrado;
//  - a SUCÇÃO: o anel no chão avisa e ele puxa todo mundo perto; quem chega na boca é agarrado;
//  - AGARRADO: sem ar (vida e sanidade escorrem, lento); o parceiro batendo solta (cânone: só a ajuda dos outros);
//    sozinho, apertar pulo/golpe se debate e encurta; se o ar acabar, desmaia um pouco;
//  - a PEDRA VERMELHA do Minerador abaixo de 35% (D10, o fim dele no cânone) continua igual.
// O MINERADOR pela wiki ("O Minerador"): brincalhão e amigável até a equipe ameaçar o segredo; aí "suas piadas dão lugar
// a um homem tomado pela fúria", arranca o braço de Arthur com a picareta e tenta arrastar Cesar até o cristal preto.
// Últimas palavras: "Não... Não... Meu santo...". No jogo:
//  - FASE 1 (debochado): o golpe de cima, a investida e o ARRASTO até o cristal preto (D17);
//  - a CENA DA FÚRIA em 55% da vida: o mundo para, a câmera fecha nele, o cristal do capacete fica vermelho-sangue, ele
//    para de rir; ao fim, o URRO empurra todo mundo para longe;
//  - FASE 2 (fúria): mais rápido e mais bruto, arrasta mais vezes e mais depressa, e ganha o GOLPE DE FÚRIA (o do braço):
//    um círculo no chão avisa, a picareta desce com tudo; quem ficar dentro leva um golpe enorme e sai com o BRAÇO
//    FERIDO (bate menos por um tempo; o cristal verde do Porteiro cura junto);
//  - a CENA DA MORTE: de joelhos, as últimas palavras, e o Porteiro chega.
// A DIFICULDADE: os avisos (bote, sucção, golpe de fúria) duram mais no Fácil e menos no Difícil em diante (warnMult de
// pve/dungeons.js PVE_DIFFICULTIES). Tudo roda dentro da simulação (lockstep: o mesmo nos dois computadores online).
// PROPOSTA: todos os números e as falas (paráfrases do ep. 13, não citações).
import { warnK } from './bossBase.js';
import { deviceOf } from '../ui/labels.js';
import { vestir } from './golpesVisiveis.js';
import * as THREE from 'three';
import { DialogueBox } from '../ui/DialogueBox.js';
import { tPhrase } from '../i18n/index.js';
import { succDeath } from './minasCenas.js';

// as frases da fase estão em dois grupos de tradução (minas.* e, da v7.3 em diante, sb3.*)
const tm = (text) => { const a = tPhrase('minas.', text); return a === text ? tPhrase('sb3.', text) : a; };

export { warnK };

// a vida dos dois triplicou (Dungeon.js FOE_HP): as frações da vida deles abaixo (soltar, pular de lado) caíram na mesma medida
const CALM = { pct: 1, every: 1 };
export const SUCC = {
  lunge: { every: 5.5, first: 2.5, min: 2, max: 5.4, windup: 0.75, lock: 0.28, width: 1.1, recover: 1.0 },
  vacuum: { every: 13, first: 7.5, windup: 1.3, time: 2.6, radius: 8.5, pull: 2.8, sanity: 0.035 },
  grab: { time: 3.4, sandwich: 0.55, dps: 0.045, sanity: 0.06, freeDmg: 0.018, struggle: 0.15, faint: 1.3, stunOnFree: 1.1 },
  skitter: { cd: 4.5, window: 1.4, hurt: 0.03, dist: 2.8, time: 0.22 },
  stone: { below: 0.35, burn: 0.18, time: 2.5, stun: 2.2 },
};

export const MINER = {
  drag: { every: 9, first: 5.4, reach: 2.2, time: 2.4, speed: 2.8, breakDmg: 0.018 },
  fury: { at: 0.55, speed: 1.25, cd: 0.7, dmg: 1.15, dragEvery: 6.5, dragSpeed: 3.6, shove: { radius: 6.5, push: 9, dmg: 0.05 } },
  strike: { every: 8, first: 2.5, near: 6, windup: 1.15, ahead: 1.9, radius: 2.3, dmg: 0.26, arm: { time: 9, mult: 0.7 }, recover: 0.9 },
  barkEvery: 10,
};

// as falas soltas da luta (o Minerador): debochado antes da fúria, frio depois
const CALM_BARKS = ['Nada pessoal! O Santo pediu, eu só obedeço.', 'Ha! Achei que vocês eram mais rápidos.', 'Encosta no cristal que a dor passa, prometo.'];
const FURY_BARKS = ['Fica parado que dói menos.', 'Cadê as piadas agora, hein?', 'O Santo vê tudo. Até vocês correndo.', 'Vem cá. Só um toquinho no cristal.'];

// ------------------------------------------------------------------------------------------------ marcas no chão
function stripe(group, color) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  m.geometry.rotateX(-Math.PI / 2);
  m.geometry.translate(0, 0, 0.5); // começa na origem e cresce para +z
  m.renderOrder = 3;
  group.add(m);
  return m;
}
function ring(group, color, inner = 0.82) {
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  m.geometry.rotateX(-Math.PI / 2);
  m.renderOrder = 3;
  group.add(m);
  return m;
}
function disk(group, color) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  m.geometry.rotateX(-Math.PI / 2);
  m.renderOrder = 3;
  group.add(m);
  return m;
}
function freeMesh(group, m) {
  if (!m) return;
  group.remove(m);
  m.geometry.dispose();
  m.material.dispose();
}

const alive = (p) => p && p.state !== 'ko';
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ================================================================================================== O SUCC
export class SuccFight {
  constructor(m, z) {
    this.m = m;
    this.d = m.d;
    this.w = m.w;
    this.z = z;
    this.k = warnK(this.d);
    this.R = z.rage || CALM; // a agressividade da dificuldade (pve/minas.js CAVE_RAGE)
    this.mode = 'hunt'; // hunt | lunge | vacuum | grab | recover | stone
    this.t = 0;
    this.lungeT = SUCC.lunge.first;
    this.vacuumT = SUCC.vacuum.first;
    this.skitT = 0;
    this.hurtLog = [];
    this.lastHp = z.hp;
    this.prey = null;
    this.pickPrey();
    // a IA das criaturas vai sempre atrás da PRESA
    const base = z.chooseTarget.bind(z);
    z.chooseTarget = () => { if (alive(this.prey)) z.target = this.prey; else base(); };
  }

  pickPrey() {
    const n = this.m.nearestPlayer(this.z.pos);
    if (!n.p || n.p === this.prey) return;
    this.prey = n.p;
    this.z.target = n.p;
    n.p.notify(tm('O SUCC ESCOLHEU VOCÊ'));
  }

  get busy() { return this.mode !== 'hunt'; }

  update(dt) {
    const z = this.z;
    if (!z.alive || z.state === 'die') {
      this.dispose();
      // a CENA DA MORTE (pve/minasCenas.js): só com alguém de pé e sem outra cena aberta
      if (!z.sceneDone && !this.d.dialogue && this.d.phase !== 'dead' && this.d.players.some(alive)) { z.sceneDone = true; succDeath(this.m, z, () => this.d.waveObjective()); }
      return false;
    }
    this.t += dt;
    if (!alive(this.prey)) this.pickPrey();
    this.trackHurt(dt);
    if (this.updateStone(dt)) return true;
    switch (this.mode) {
      case 'lunge': this.stepLunge(dt); break;
      case 'vacuum': this.stepVacuum(dt); break;
      case 'grab': this.stepGrab(dt); break;
      case 'recover': if ((this.modeT -= dt) <= 0) this.release(); break;
      case 'skitter': this.stepSkitter(dt); break;
      default: this.hunt(dt);
    }
    return true;
  }

  hold(on) {
    const z = this.z;
    z.frozen = on;
    if (!on && z.setState && z.state !== 'die') z.setState('chase');
  }

  release() {
    this.mode = 'hunt';
    this.clearMarks();
    this.hold(false);
  }

  // quem bate nele seguido o faz pular de lado (ágil); conta o dano numa janela curta
  trackHurt(dt) {
    const z = this.z;
    const lost = Math.max(0, (this.lastHp ?? z.hp) - z.hp);
    this.lastHp = z.hp;
    if (lost > 0) this.hurtLog.push({ t: this.t, n: lost });
    const X = SUCC.skitter;
    while (this.hurtLog.length && this.hurtLog[0].t < this.t - X.window) this.hurtLog.shift();
    this.skitT -= dt;
    if (this.mode !== 'hunt' || this.skitT > 0) return;
    const sum = this.hurtLog.reduce((a, h) => a + h.n, 0);
    if (sum < (z.maxHp || 1) * X.hurt) return;
    // o lado: perpendicular a quem bate, o que ficar dentro da caverna e longe dos cristais
    const from = alive(this.prey) ? this.prey.pos : z.pos;
    const a = Math.atan2(z.pos.x - from.x, z.pos.z - from.z);
    for (const side of [Math.PI / 2, -Math.PI / 2, Math.PI * 0.75, -Math.PI * 0.75]) {
      const x = z.pos.x + Math.sin(a + side) * X.dist, zz = z.pos.z + Math.cos(a + side) * X.dist;
      if (!this.m.inside(x, zz)) continue;
      this.hurtLog = [];
      this.skitT = X.cd;
      this.mode = 'skitter';
      this.modeT = X.time;
      this.skit = { x0: z.pos.x, z0: z.pos.z, x1: x, z1: zz };
      this.hold(true);
      this.w.fx.burst(new THREE.Vector3(z.pos.x, (z.pos.y || 0) + 0.2, z.pos.z), { count: 10, color: 0x8fb3c8, kind: 'smoke', speed: 1.6, up: 0.6, life: 0.4, size: 0.4 });
      this.w.audio?.play?.('swing', { volume: 0.5, pitch: 1.4 });
      return;
    }
  }

  stepSkitter(dt) {
    const S = this.skit;
    const z = this.z;
    this.modeT -= dt;
    const k = 1 - Math.max(0, this.modeT) / SUCC.skitter.time;
    z.pos.x = S.x0 + (S.x1 - S.x0) * k;
    z.pos.z = S.z0 + (S.z1 - S.z0) * k;
    if (this.modeT <= 0) { this.release(); this.lungeT = Math.min(this.lungeT, 0.6); } // e já prepara o bote
  }

  hunt(dt) {
    const z = this.z;
    this.lungeT -= dt;
    this.vacuumT -= dt;
    if (z.state !== 'chase' || !alive(this.prey)) return;
    const d = dist2(z.pos, this.prey.pos);
    // a SUCÇÃO: com mais de um por perto ou com a presa fugindo longe
    if (this.vacuumT <= 0) {
      const near = this.d.players.filter((p) => alive(p) && dist2(p.pos, z.pos) < SUCC.vacuum.radius).length;
      if (near >= 2 || d > SUCC.lunge.max) { this.startVacuum(); return; }
    }
    if (this.lungeT <= 0 && d >= SUCC.lunge.min && d <= SUCC.lunge.max) this.startLunge();
    else if (this.lungeT <= 0 && d < SUCC.lunge.min) this.lungeT = 0.4; // perto demais: anda um pouco para trás no chase e tenta de novo
  }

  // ------------------------------------------------------------------ o BOTE DO PESCOÇO
  startLunge() {
    const X = SUCC.lunge;
    this.mode = 'lunge';
    this.modeT = X.windup * this.k;
    this.locked = false;
    this.hold(true);
    this.mark = stripe(this.m.group, 0x9fffd0);
    this.aim();
    this.w.audio?.play?.('drain', { volume: 0.55, pitch: 1.3 });
    this.m.warn('succLunge', 'Minerador: a faixa no chão é o pescoço dele! Saiam da linha!');
  }

  aim() {
    const z = this.z;
    const p = this.prey;
    const a = alive(p) ? Math.atan2(p.pos.x - z.pos.x, p.pos.z - z.pos.z) : z.yaw;
    this.dir = a;
    z.yaw = a;
  }

  stepLunge(dt) {
    const X = SUCC.lunge;
    const z = this.z;
    this.modeT -= dt;
    if (!this.locked) this.aim();
    if (!this.locked && this.modeT <= X.lock * this.k) { this.locked = true; this.w.audio?.play?.('fearGaze', { volume: 0.5 }); }
    const L = X.max + 0.6;
    const M = this.mark;
    const total = X.windup * this.k;
    const k = 1 - Math.max(0, this.modeT) / total;
    M.position.set(z.pos.x, (z.pos.y || 0) + 0.06, z.pos.z);
    M.rotation.y = this.dir;
    M.scale.set(X.width, 1, L * Math.min(1, 0.35 + k));
    M.material.opacity = this.locked ? 0.55 + 0.35 * Math.sin(this.t * 40) ** 2 : 0.18 + 0.3 * k;
    M.material.color.setHex(this.locked ? 0xff5a4a : 0x9fffd0);
    if (this.modeT > 0) return;
    // o BOTE: o primeiro jogador dentro da faixa é agarrado
    freeMesh(this.m.group, M);
    this.mark = null;
    const sx = Math.sin(this.dir), sz = Math.cos(this.dir);
    let hit = null, best = Infinity;
    for (const p of this.d.players) {
      if (!alive(p) || p.isInvulnerable?.()) continue;
      const vx = p.pos.x - z.pos.x, vz = p.pos.z - z.pos.z;
      const along = vx * sx + vz * sz;
      const side = Math.abs(vx * sz - vz * sx);
      if (along < -0.3 || along > L || side > X.width * 0.5 + 0.35) continue;
      if (along < best) { best = along; hit = p; }
    }
    this.w.fx.burst(new THREE.Vector3(z.pos.x + sx * 2.4, (z.pos.y || 0) + 1.1, z.pos.z + sz * 2.4), { count: 14, color: 0x77a994, speed: 2.6, life: 0.35, size: 0.18 });
    this.w.audio?.play?.('whip', { volume: 0.7 });
    if (hit) { this.grab(hit); return; }
    // errou: fica exposto um instante (a janela para bater)
    this.mode = 'recover';
    this.modeT = X.recover;
    this.lungeT = X.every * this.R.every;
  }

  // ------------------------------------------------------------------ a SUCÇÃO
  startVacuum() {
    const X = SUCC.vacuum;
    this.mode = 'vacuum';
    this.modeT = X.windup * this.k + X.time;
    this.hold(true);
    this.ringMark = ring(this.m.group, 0x9fd7ff, 0.9);
    this.ar = { ver: 'redemoinho', vento: true, x: this.z.pos.x, z: this.z.pos.z, r: X.radius / 1.5, wind: this.modeT }; // o ar da sala correndo para a boca
    this.arCorpo = vestir(this.ar, this.m.group);
    this.w.audio?.play?.('wind', { volume: 0.8, pitch: 0.7 });
    this.m.callout('O SUCC PUXA O AR DA SALA', '#9fd7ff');
    this.m.warn('succVacuum', 'Minerador: ele vai puxar o ar! Corram para longe dele, contra o vento!');
  }

  stepVacuum(dt) {
    const X = SUCC.vacuum;
    const z = this.z;
    this.modeT -= dt;
    const R = this.ringMark;
    const pulling = this.modeT <= X.time;
    R.position.set(z.pos.x, (z.pos.y || 0) + 0.05, z.pos.z);
    this.ar.x = z.pos.x; this.ar.z = z.pos.z;
    if (this.arCorpo && !this.arCorpo.passo(dt)) { this.arCorpo.tira(); this.arCorpo = null; }
    // o anel encolhe até a boca enquanto puxa; antes, pulsa no tamanho do alcance
    const s = pulling ? X.radius * (0.35 + 0.65 * (this.modeT / X.time)) : X.radius;
    R.scale.set(s, 1, s);
    R.material.opacity = pulling ? 0.5 : 0.25 + 0.25 * Math.sin(this.t * 14) ** 2;
    if (pulling) {
      if (!this.pullSound) { this.pullSound = true; this.w.audio?.play?.('drain', { volume: 0.9, pitch: 0.6 }); }
      for (const p of this.d.players) {
        if (!alive(p)) continue;
        const dx = z.pos.x - p.pos.x, dz = z.pos.z - p.pos.z, dd = Math.hypot(dx, dz) || 1;
        if (dd > X.radius) continue;
        const f = X.pull * (1 - 0.45 * (dd / X.radius)) * dt;
        p.pos.x += (dx / dd) * Math.min(f, dd);
        p.pos.z += (dz / dd) * Math.min(f, dd);
        p.addEnergy(-p.maxEnergy * X.sanity * dt);
        if (Math.random() < dt * 10) this.w.fx.burst(new THREE.Vector3(p.pos.x + (dx / dd) * 0.6, (p.pos.y || 0) + 1.2, p.pos.z + (dz / dd) * 0.6), { count: 2, color: 0xcfe8ff, kind: 'smoke', speed: 0.6, up: 0.1, life: 0.35, size: 0.22 });
        if (dd < SUCC.lunge.min * 0.8 && !p.isInvulnerable?.()) { this.vacuumT = X.every * this.R.every; this.pullSound = false; this.grab(p); return; }
      }
    }
    if (this.modeT > 0) return;
    this.pullSound = false;
    this.vacuumT = X.every * this.R.every;
    this.release();
  }

  // ------------------------------------------------------------------ AGARRADO (a ventosa no rosto)
  grab(p) {
    const X = SUCC.grab;
    this.clearMarks();
    const time = X.time * (this.m.food.has('sandwich') ? X.sandwich : 1);
    const buff = { type: 'minasSucc', name: tm('SEM AR'), time: time + 0.1, duration: time + 0.1, speedMult: 0.3 };
    p.addBuff(buff);
    this.mode = 'grab';
    this.g = { p, t: time, hp0: this.z.hp, buff };
    this.hold(true);
    p.notify(tm('O SUCC SUGA O SEU AR'));
    this.w.audio?.play?.('drain', { volume: 0.9 });
    const coop = this.d.players.filter(alive).length > 1;
    this.m.warn('succ', this.m.food.has('sandwich') ? 'O Succ gruda no rosto, mas o sanduíche da Taverna te solta rápido.'
      : coop ? 'O Succ grudou no rosto! Quem estiver livre: bata nele para soltar!' : 'O Succ grudou no seu rosto: aperte pulo e golpe sem parar para se debater!');
  }

  stepGrab(dt) {
    const X = SUCC.grab;
    const g = this.g;
    const z = this.z;
    const p = g.p;
    g.t -= dt;
    // SE DEBATER: cada aperto de pulo/golpe encurta o aperto (sozinho é a única saída)
    const pr = p.input?.pressed || {};
    if (pr.jump || pr.physical || pr.dodge) { g.t -= X.struggle; this.w.fx.burst(p.chestPos(), { count: 2, color: 0xffffff, speed: 1, life: 0.2, size: 0.1 }); }
    const freed = (g.hp0 - z.hp) >= (z.maxHp || 1) * X.freeDmg;
    if (freed || g.t <= 0 || !alive(p)) {
      g.buff.time = 0;
      this.g = null;
      if (freed) {
        p.notify(tm('SE SOLTOU'));
        this.w.audio?.play?.('punch', { volume: 0.8 });
        this.mode = 'recover'; // tonto: a janela para bater
        this.modeT = X.stunOnFree;
      } else {
        // o ar acabou: desmaia um pouco
        if (alive(p) && g.t <= 0 && p.stun) { p.stun(X.faint, 'stagger'); p.notify(tm('DESMAIOU SEM AR')); }
        this.mode = 'recover';
        this.modeT = 0.6;
      }
      this.lungeT = SUCC.lunge.every * this.R.every;
      return;
    }
    z.pos.x = p.pos.x + Math.sin(p.yaw || 0) * 0.5;
    z.pos.z = p.pos.z + Math.cos(p.yaw || 0) * 0.5;
    z.yaw = (p.yaw || 0) + Math.PI;
    p.takeDamage(Math.max(0, p.maxHealth * X.dps * this.R.pct * dt));
    p.addEnergy(-p.maxEnergy * X.sanity * dt);
    if (Math.random() < dt * 8) this.w.fx.burst(p.chestPos(), { count: 2, color: 0xcfe8ff, kind: 'smoke', speed: 0.5, up: 0.8, life: 0.4, size: 0.16 });
  }

  // ------------------------------------------------------------------ a PEDRA VERMELHA (D10): o Minerador joga na boca
  updateStone(dt) {
    const X = SUCC.stone;
    const z = this.z;
    if (z.stone) {
      const S = z.stone;
      if (S.t <= 0) return false;
      const k = Math.min(dt, S.t);
      S.t -= dt;
      S.acc = (S.acc || 0) + k;
      if (S.acc >= 0.5 || S.t <= 0) { z.hitBy(null, z.maxHp * X.burn * (S.acc / X.time)); S.acc = 0; } // em pulsos
      if (Math.random() < 0.3) this.w.fx.burst(new THREE.Vector3(z.pos.x, z.pos.y + 1.6, z.pos.z), { count: 3, color: 0xff4a2a, speed: 1.2, up: 1.2, life: 0.4, size: 0.14, kind: 'smoke' });
      if (S.t <= X.time - X.stun) { if (this.mode === 'stone') this.release(); return false; }
      return true; // engasgado: nada de bote nem sucção
    }
    if (!z.maxHp || z.hp > z.maxHp * X.below) return false;
    z.stone = { t: X.time };
    if (this.g) { this.g.buff.time = 0; this.g = null; } // engasga e solta quem estava preso
    this.clearMarks();
    this.mode = 'stone';
    this.hold(true);
    this.w.fx.burst(new THREE.Vector3(z.pos.x, z.pos.y + 1.6, z.pos.z), { count: 26, color: 0xff3a1a, speed: 3, up: 1.5, life: 0.6, size: 0.24 });
    this.w.audio?.play?.('bladeHit');
    this.m.say('Minerador: engole essa, Sugada Mortal! Pedra vermelha queima por dentro. Agora, batam!', 5);
    return true;
  }

  clearMarks() {
    freeMesh(this.m.group, this.mark);
    freeMesh(this.m.group, this.ringMark);
    this.mark = null;
    this.ringMark = null;
    this.arCorpo?.tira();
    this.arCorpo = null;
  }

  dispose() {
    this.clearMarks();
    if (this.g) { this.g.buff.time = 0; this.g = null; }
  }
}

// ================================================================================================== CENAS
// Uma cena curta COM a luta parada: a caixa de fala (avança com o pulo de qualquer um, pula com o golpe — os controles
// sincronizados) e, por fala, um plano de câmera e o que acontece no corpo dele (beats). O Dungeon a trata como uma
// conversa (dialogue): o mundo para, e daqui animamos o corpo, as partículas e a câmera.
export class MinasCutscene {
  // hush: { fala: segundos } de plano em SILÊNCIO antes daquela fala (a caixa some; avançar encurta, pular pula a cena toda)
  constructor(m, { lines, shots, beats = {}, anim = null, hush = {}, onEnd = null }) {
    this.m = m;
    this.hush = hush;
    this.mute = 0;
    this.d = m.d;
    this.shots = shots;
    this.beats = beats;
    this.onEnd = onEnd;
    this.t = 0;
    this.i = -1;
    const said = lines.map((l) => ({ ...this.d.speakerOf(l.who), text: tm(l.text) }));
    this.d.audio.preloadVoices(said);
    this.box = new DialogueBox(this.d.hud.root, said, {
      source: deviceOf(this.d.player.input?.source),
      onLine: (l) => { this.d.audio.play('select', { volume: 0.5 }); this.d.audio.sayLine(l); },
      noClick: !!this.d.net,
    });
    document.body.classList.add('pve-talking');
    for (const V of this.d.views || []) V.prompt?.hide();
    this.m.hideMarks?.();
    if (anim) this.m.playGuide(anim);
    this.cam = null;
    this.beat(0);
  }

  beat(i) {
    if (i === this.i) return;
    this.i = i;
    const S = this.shots[Math.min(i, this.shots.length - 1)];
    if (S) this.cam = { from: this.cam ? this.cam.cur.clone() : null, to: S.pos.clone(), look: S.look.clone(), t: 0, cur: this.cam ? this.cam.cur.clone() : S.pos.clone() };
    const f = this.beats[i];
    if (f) f();
    this.mute = this.hush[i] || 0;
    if (this.mute) this.box.el.style.visibility = 'hidden';
  }

  update(dt, inputs) {
    this.t += dt;
    let done = false;
    const skip = (inputs || []).some((q) => q?.pressed?.physical);
    if (skip && this.mute > 0) { this.mute = 0; this.box.el.style.visibility = ''; }
    if (this.mute > 0) {
      this.mute -= dt;
      if (this.t > 0.6 && (inputs || []).some((q) => q?.pressed?.jump)) this.mute = 0;
      if (this.mute <= 0) this.box.el.style.visibility = '';
    } else {
      done = this.box.update(dt, inputs);
      if (!done) this.beat(this.box.i);
    }
    // o corpo, a luz e as partículas andam mesmo com o mundo parado
    const G = this.m.guide;
    if (G.anim) { G.anim.speed = 1; G.anim.update(dt); }
    this.m.w.fx.update(dt);
    if (this.tick) this.tick(dt, this.t);
    // a câmera desliza de um plano para o outro
    const C = this.cam;
    if (C) {
      C.t = Math.min(1, C.t + dt * 1.6);
      const e = C.t * C.t * (3 - 2 * C.t);
      if (C.from) C.cur.copy(C.from).lerp(C.to, e);
      else C.cur.copy(C.to);
      this.d.talkShot = { pos: C.cur, look: C.look };
    }
    if (done && this.onEnd) { const f = this.onEnd; this.onEnd = null; this.d.afterScene = f; }
    return done;
  }

  close() { this.box.close(); }
}

// um plano em volta de um ponto (sem entrar na rocha): ângulo a partir de `yaw`, distância e alturas. `avoid`: corpos
// (posições) que não podem estar no lugar da câmera nem na frente dela (o Minerador tapando quem joga)
export function orbitShot(m, c, yaw, dist, h, lookH, avoid = []) {
  const probe = new THREE.Vector3();
  const covers = (x, z) => avoid.some((a) => {
    if (Math.hypot(a.x - x, a.z - z) < 1.4) return true;
    const vx = c.x - x, vz = c.z - z, L2 = vx * vx + vz * vz || 1;
    const k = Math.max(0, Math.min(1, ((a.x - x) * vx + (a.z - z) * vz) / L2));
    return k < 0.92 && Math.hypot(x + vx * k - a.x, z + vz * k - a.z) < 0.9;
  });
  // o CENÁRIO na frente (estalagmite, viga, cristal): raios do alvo até a câmera
  const solid = (m.A?.group?.children || []).filter((o) => o.isMesh && !/^GROUND|teto$/.test(o.name));
  const eye = new THREE.Vector3(c.x, (c.y || 0) + Math.max(0.9, Math.min(lookH, 1.8)), c.z);
  const ray = new THREE.Raycaster();
  const hidden = () => [-0.8, 0, 0.8].some((side) => { // o corpo tem largura: o meio e os dois lados
    const dx = probe.x - eye.x, dz = probe.z - eye.z, L = Math.hypot(dx, dz) || 1;
    const from = new THREE.Vector3(eye.x + (dz / L) * side, eye.y, eye.z - (dx / L) * side);
    const v = probe.clone().sub(from);
    ray.far = v.length();
    ray.set(from, v.normalize());
    return ray.intersectObjects(solid, false).length > 0;
  });
  for (const strict of [true, false]) for (const da of [0, 0.35, -0.35, 0.8, -0.8, 1.3, -1.3, 2, -2]) {
    for (const k of [1, 0.75, 0.55]) {
      const x = c.x + Math.sin(yaw + da) * dist * k, z = c.z + Math.cos(yaw + da) * dist * k;
      probe.set(x, m.floorAt(x, z) + h, z);
      if (!m.inside(x, z) || (m.A.blocksPoint && m.A.blocksPoint(probe, 0.45)) || covers(x, z)) continue;
      if (strict && hidden()) continue;
      return { pos: probe.clone(), look: new THREE.Vector3(c.x, (c.y || 0) + lookH, c.z) };
    }
  }
  return { pos: new THREE.Vector3(c.x + Math.sin(yaw) * 2, (c.y || 0) + h + 1, c.z + Math.cos(yaw) * 2), look: new THREE.Vector3(c.x, (c.y || 0) + lookH, c.z) };
}

// ================================================================================================== O MINERADOR
export class MineradorFight {
  constructor(m, B) {
    this.m = m;
    this.d = m.d;
    this.w = m.w;
    this.B = B;
    this.k = warnK(this.d);
    this.R = B.rage || CALM;
    this.fury = false;
    this.furyStarted = false;
    this.strikeT = MINER.strike.first;
    this.barkT = 4;
    this.barkI = 0;
    this.strike = null;
    m.dragT = MINER.drag.first;
  }

  get dragEvery() { return (this.fury ? MINER.fury.dragEvery : MINER.drag.every) * this.R.every; }
  get dragSpeed() { return this.fury ? MINER.fury.dragSpeed : MINER.drag.speed; }
  get busy() { return !!this.strike; }

  update(dt) {
    const B = this.B;
    if (!B.alive) return;
    // a FÚRIA: em 55% da vida, fora do arrasto e do golpe
    if (!this.furyStarted && B.hp <= (this.m.bossMaxHp || 1) * MINER.fury.at && !this.m.drag && !this.strike && !this.d.dialogue) { this.startFury(); return; }
    if (this.fury) this.furyAura(dt);
    if (this.shoveT > 0) this.stepShove(dt);
    if (this.strike) { this.stepStrike(dt); return; }
    if (this.fury && !this.m.drag) {
      this.strikeT -= dt;
      if (this.strikeT <= 0 && B.state === 'chase') {
        const n = this.m.nearestPlayer(B.pos);
        if (n.p && n.d < MINER.strike.near) this.startStrike(n.p);
      }
    }
    // as falas soltas
    this.barkT -= dt;
    if (this.barkT <= 0 && !this.m.drag) {
      const L = this.fury ? FURY_BARKS : CALM_BARKS;
      this.m.say('Minerador: ' + L[this.barkI++ % L.length], 4);
      this.barkT = MINER.barkEvery;
    }
  }

  // ------------------------------------------------------------------ a CENA DA FÚRIA
  startFury() {
    this.furyStarted = true;
    const m = this.m;
    const G = m.guide;
    const B = this.B;
    m.endDrag();
    B.frozen = true;
    const p = m.nearestPlayer(G.pos).p || this.d.player;
    const yaw = Math.atan2(p.pos.x - G.pos.x, p.pos.z - G.pos.z);
    G.yaw = yaw;
    G.rig.root.rotation.y = yaw;
    // todo mundo se vira para ele (o mundo para: o corpo do lutador recebe o giro aqui)
    for (const q of this.d.players) {
      if (!alive(q)) continue;
      // a marcação da cena: quem está colado nele dá uns passos para trás (o urro do fim empurra de qualquer jeito)
      const dx = q.pos.x - G.pos.x, dz = q.pos.z - G.pos.z, dd = Math.hypot(dx, dz) || 1;
      if (dd < 3.2) {
        const nx = G.pos.x + (dx / dd) * 3.2, nz = G.pos.z + (dz / dd) * 3.2;
        if (m.inside(nx, nz)) { q.pos.x = nx; q.pos.z = nz; q.pos.y = m.floorAt(nx, nz); if (q.rig) q.rig.root.position.copy(q.pos); }
      }
      q.yaw = Math.atan2(G.pos.x - q.pos.x, G.pos.z - q.pos.z);
      if (q.rig) q.rig.root.rotation.y = q.yaw;
    }
    const shots = [
      orbitShot(m, G.pos, yaw + 0.25, 2.6, 2.0, 2.1, [p.pos]), // o rosto, de perto
      orbitShot(m, G.pos, yaw - 0.6, 3.4, 0.7, 1.8, [p.pos]), // de baixo: ele cresce
      orbitShot(m, p.pos, Math.atan2(G.pos.x - p.pos.x, G.pos.z - p.pos.z) + 1.0, 2.5, 1.45, 1.3, [G.pos]), // o rosto de quem joga, de lado
      orbitShot(m, G.pos, yaw + 1.15, 4, 1.3, 1.7, [p.pos]), // de lado, para quem joga não tapar: a picareta erguida
    ];
    const helmet = m.helmet;
    const flare = () => {
      this.w.audio?.play?.('powerUp', { volume: 0.9, pitch: 0.7 });
      this.w.fx.burst(new THREE.Vector3(G.pos.x, G.pos.y + 2.5, G.pos.z), { count: 30, color: 0xff2a10, speed: 2.4, up: 1.2, life: 0.8, size: 0.3 });
    };
    const roar = () => {
      m.playGuide('charge');
      this.w.audio?.play?.('scream', { volume: 0.8, pitch: 0.55 });
      this.w.fx.burst(new THREE.Vector3(G.pos.x, G.pos.y + 0.2, G.pos.z), { count: 40, color: 0x5a4636, kind: 'smoke', speed: 4, up: 0.6, life: 0.9, size: 0.7 });
    };
    const cut = new MinasCutscene(m, {
      anim: 'idle',
      lines: [
        { who: 'minerador', text: 'Chega. Acabou a brincadeira.' },
        { who: 'minerador', text: 'Trinta anos guardando esta caverna para o Santo. Não vai ser um bando de forasteiros que vai estragar tudo numa noite.' },
        { who: 'player', text: 'Ele... parou de sorrir.' },
        { who: 'minerador', text: 'Podem correr. Eu arranco um braço de cada vez.' },
      ],
      shots,
      beats: { 0: () => { this.w.audio?.play?.('heartbeat', { volume: 0.9 }); }, 1: () => { m.furyForm(); m.playGuide('powerup'); flare(); }, 3: roar }, // a forma de fúria (minas.js furyForm) entra no clarão
      onEnd: () => this.endFuryCut(),
    });
    // o cristal do capacete vai do laranja ao vermelho-sangue, pulsando
    cut.tick = (dt, t) => {
      const k = Math.min(1, t / 2.5);
      helmet.color.setHex(0xff6a48).lerp(new THREE.Color(0xff1408), k);
      helmet.intensity = 8 + 3 * k + Math.sin(t * 9) * 2 * k; // de perto: mais fraca, senão estoura o corpo de branco
      G.rig.root.scale.setScalar(1 + 0.08 * k);
      if (Math.random() < 0.35) this.w.fx.burst(new THREE.Vector3(G.pos.x + (Math.random() - 0.5) * 1.2, G.pos.y + 0.3, G.pos.z + (Math.random() - 0.5) * 1.2), { count: 1, color: 0x2a0c08, kind: 'smoke', speed: 0.6, up: 1.4, life: 0.9, size: 0.5 });
    };
    this.d.dialogue = cut;
    this.d.waveObjective();
  }

  endFuryCut() {
    const m = this.m;
    const B = this.B;
    const G = m.guide;
    const X = MINER.fury;
    this.fury = true;
    // o URRO: empurra todo mundo para longe
    this.w.audio?.play?.('shockwave', { volume: 1 });
    this.w.cameraRig?.shake?.(0.45, 0.6);
    this.w.fx.burst(new THREE.Vector3(G.pos.x, G.pos.y + 0.3, G.pos.z), { count: 50, color: 0xff3a1a, speed: 6, up: 0.4, life: 0.6, size: 0.3 });
    for (const p of this.d.players) {
      if (!alive(p) || dist2(p.pos, G.pos) > X.shove.radius) continue;
      p.takeDamage(Math.round(p.maxHealth * X.shove.dmg * this.R.pct));
      if (p.stun) p.stun(0.45, 'stagger');
    }
    this.shoveT = 0.32; // o empurrão anda pela posição (a velocidade do lutador é zerada pelo atordoamento)
    // mais rápido e mais bruto (a IA é só dele: os números são desta criatura)
    const C = B.cfg;
    C.speed *= X.speed;
    for (const a of Object.values(C.attacks)) { a.cd *= X.cd; a.damage = Math.round(a.damage * X.dmg); }
    B.barName = tm('O MINERADOR · FÚRIA');
    B.frozen = false;
    if (B.setState) B.setState('chase');
    m.dragT = Math.min(m.dragT || 0, 3);
    this.strikeT = MINER.strike.first;
    this.barkT = 6;
    this.barkI = 0;
    m.callout('O MINERADOR ENTRA EM FÚRIA', '#ff2a10');
    m.hint('Na fúria ele arrasta mais e ergue a picareta: saia do círculo vermelho no chão!', 7);
    this.d.waveObjective();
  }

  stepShove(dt) {
    const X = MINER.fury.shove;
    const G = this.m.guide;
    this.shoveT -= dt;
    for (const p of this.d.players) {
      if (!alive(p)) continue;
      const dx = p.pos.x - G.pos.x, dz = p.pos.z - G.pos.z, dd = Math.hypot(dx, dz) || 1;
      if (dd > X.radius + 2) continue;
      const nx = p.pos.x + (dx / dd) * X.push * dt, nz = p.pos.z + (dz / dd) * X.push * dt;
      if (this.m.inside(nx, nz)) { p.pos.x = nx; p.pos.z = nz; }
    }
  }

  furyAura(dt) {
    const G = this.m.guide;
    const h = this.m.helmet;
    h.intensity = 15 + Math.sin(this.m.t * 7) * 4;
    if (Math.random() < dt * 9) this.w.fx.burst(new THREE.Vector3(G.pos.x + (Math.random() - 0.5) * 0.9, G.pos.y + 0.4 + Math.random() * 1.4, G.pos.z + (Math.random() - 0.5) * 0.9), { count: 1, color: 0x3a0e08, kind: 'smoke', speed: 0.4, up: 1.2, life: 0.8, size: 0.35 });
  }

  // ------------------------------------------------------------------ o GOLPE DE FÚRIA (o do braço, cânone ep. 13)
  startStrike(p) {
    const X = MINER.strike;
    const B = this.B;
    const a = Math.atan2(p.pos.x - B.pos.x, p.pos.z - B.pos.z);
    B.frozen = true;
    B.yaw = a;
    const c = new THREE.Vector3(B.pos.x + Math.sin(a) * X.ahead, 0, B.pos.z + Math.cos(a) * X.ahead);
    c.y = this.m.floorAt(c.x, c.z) + 0.07;
    const D = disk(this.m.group, 0xff2a10);
    const R = ring(this.m.group, 0xff6a48, 0.93);
    D.position.copy(c);
    R.position.copy(c);
    R.scale.setScalar(X.radius);
    this.strike = { c, t: X.windup * this.k, total: X.windup * this.k, D, R, hit: false };
    this.m.playGuide('charge');
    this.w.audio?.play?.('carga', { volume: 0.8, pitch: 0.6 });
    this.m.say('Minerador: esse braço é meu!', 2.5);
  }

  stepStrike(dt) {
    const X = MINER.strike;
    const S = this.strike;
    const B = this.B;
    S.t -= dt;
    const k = 1 - Math.max(0, S.t) / S.total;
    S.D.scale.setScalar(X.radius * Math.max(0.05, k));
    S.D.material.opacity = 0.25 + 0.2 * k;
    S.R.material.opacity = 0.6 + 0.3 * Math.sin(this.m.t * 30) ** 2;
    if (S.t > 0) return;
    if (!S.hit) {
      S.hit = true;
      this.m.playGuide('slash_finisher');
      this.w.audio?.play?.('axeHit', { volume: 1 });
      this.w.cameraRig?.shake?.(0.3, 0.45);
      this.w.fx.burst(S.c.clone().setY(S.c.y + 0.2), { count: 36, color: 0x5a4636, kind: 'smoke', speed: 3.5, up: 1, life: 0.7, size: 0.55 });
      for (const p of this.d.players) {
        if (!alive(p) || p.isInvulnerable?.() || dist2(p.pos, S.c) > X.radius + 0.3) continue;
        p.takeDamage(Math.round(p.maxHealth * X.dmg * this.R.pct));
        if (p.stun) p.stun(0.7, 'stagger');
        const old = p.findBuff && p.findBuff('minasArm');
        if (old) old.time = 0;
        p.addBuff({ type: 'minasArm', name: tm('BRAÇO FERIDO'), time: X.arm.time, duration: X.arm.time, mult: X.arm.mult, affects: ['physical', 'ranged', 'ability'] });
        p.notify(tm('BRAÇO FERIDO: SEUS GOLPES ENFRAQUECEM'));
        this.w.fx.burst(p.chestPos(), { count: 22, color: 0x9a0a0a, speed: 2.6, up: 1, life: 0.6, size: 0.22 });
      }
      S.t = -0.001;
      S.rec = X.recover; // a picareta presa no chão: a janela para bater
      return;
    }
    S.rec -= dt;
    if (S.rec > 0) return;
    freeMesh(this.m.group, S.D);
    freeMesh(this.m.group, S.R);
    this.strike = null;
    this.strikeT = MINER.strike.every * this.R.every;
    B.frozen = false;
    if (B.setState) B.setState('chase');
  }

  // ------------------------------------------------------------------ a CENA DA MORTE
  deathScene(onEnd) {
    const m = this.m;
    const G = m.guide;
    this.cleanup();
    const p = m.nearestPlayer(G.pos).p || this.d.player;
    const yaw = Math.atan2(p.pos.x - G.pos.x, p.pos.z - G.pos.z);
    m.helmet.color.setHex(0xff6a48);
    const cut = new MinasCutscene(m, {
      anim: 'defeat',
      lines: [
        { who: 'minerador', text: 'Não... não...' },
        { who: 'minerador', text: 'Meu Santo...' },
      ],
      shots: [orbitShot(m, G.pos, yaw + 0.3, 3.8, 1.5, 1.1, [p.pos]), orbitShot(m, G.pos, yaw - 0.6, 5, 2.8, 0.6, [p.pos])], // o corpo é grande: de longe
      beats: { 1: () => { m.playGuide('ko'); this.w.audio?.play?.('heartbeat', { volume: 0.6, pitch: 0.7 }); } },
      onEnd,
    });
    // a luz do capacete se apaga com ele
    cut.tick = (dt, t) => { m.helmet.intensity = Math.max(2, 16 - t * 4); G.rig.root.scale.setScalar(1 + Math.max(0, 0.08 - t * 0.04)); };
    this.d.dialogue = cut;
  }

  cleanup() {
    if (this.strike) { freeMesh(this.m.group, this.strike.D); freeMesh(this.m.group, this.strike.R); this.strike = null; }
  }
}

// OUTRO LADO — os efeitos de MECÂNICA das fusões e dos achados (v6.2.0; pedido do dono na revisão pós-lançamento:
// "mais fusões, achados e habilidades nos baús que MUDAM o jeito de jogar", não só números). Os números ficam em
// pve/upgrades.js (computeMods → `mods`); aqui mora o que acontece na sala: explodir cadáver, ricochetear tiro,
// contra-golpe depois da esquiva, Sanidade como escudo, onda das habilidades, rastro da esquiva, a chama do crítico,
// o retalho que amortece, a onda da concha, o sino dos abates, a pena da arara e o pulso do rádio.
// Um RelicFx por Dungeon; cada jogador tem o seu estado em `st(p)`. PROPOSTA: todos os efeitos e números.
import * as THREE from 'three';
import { distXZ } from '../core/util.js';
import { applyHit } from '../combat/damage.js';
import { Breakable } from './breakables.js';

const v = new THREE.Vector3();
const GOLD = 0xffd84a;

export class RelicFx {
  constructor(dungeon) {
    this.d = dungeon;
    this.state = new Map();
    this.chain = 0; // explosões em cadeia neste quadro (o Cadáver Explosivo para em 8)
  }

  get world() { return this.d.world; }
  st(p) {
    let s = this.state.get(p);
    if (!s) this.state.set(p, (s = { lastState: null, lastAction: null, empowerT: 0, critT: 0, critReady: false, kills: 0, patch: false, shellCd: 0, bellKills: 0, featherT: 0, pulseT: 0, stepHit: new Set() }));
    return s;
  }

  // dano em escala com a profundidade da tentativa (as fases mais fundas têm monstros com mais vida)
  scaled(n) { return Math.round(n * (1 + 0.25 * Math.max(0, (this.d.run?.depth || 1) - 1))); }

  // os MONSTROS da sala que dá para acertar (sem armários do Espreitador, barris, nem os ajudantes dos jogadores)
  foes(pos, r, except = null) {
    const players = this.d.players;
    return (this.world.npcs || []).filter((n) => n !== except && n.alive && n.hitBy && n.pos && n.state !== 'die' && n.state !== 'leave' && !n.isCloset && !(n instanceof Breakable)
      && !players.includes(n.owner) && !players.some((p) => (p.assists || []).some((a) => a === n.owner)) && distXZ(n.pos, pos) <= r);
  }

  // o chefe/dono da sala também entra nos efeitos de área (se está na luta e à vista)
  bossIn(pos, r) {
    const e = this.d.enemy;
    const enc = this.d.encounter;
    if (!e || !enc || enc.done || e.state === 'ko' || e.lurking || e.standIn || e.visible === false) return null;
    return distXZ(e.pos, pos) <= r + (e.radius || 0.5) ? e : null;
  }

  hitArea(p, pos, r, dmg, { color = GOLD, except = null, label = null } = {}) {
    let n = 0;
    for (const f of this.foes(pos, r, except)) { f.hitBy(p, dmg, { kind: 'ability', relicFx: true }); n++; }
    const b = this.bossIn(pos, r);
    if (b && b !== except) { applyHit(this.world, p, b, { damage: dmg, kind: 'ability', relicFx: true, knockback: 0.6, hitstun: 0.15, sound: 'impact', color, scale: 0.8 }); n++; }
    if (n && label) p.notify && p.notify(label, true);
    return n;
  }

  // ------------------------------------------------ a cada quadro (Dungeon.updateRooms)
  update(dt) {
    this.chain = 0;
    for (const p of this.d.players) {
      const m = p.pveMods;
      if (!m || p.state === 'ko') continue;
      const s = this.st(p);
      // a ESQUIVA começou: Contra-Golpe arma; Passo Fantasma zera quem já levou o rastro
      if (p.state === 'dodge' && s.lastState !== 'dodge') {
        if (m.dodgeEmpower) { s.empowerT = 2; this.world.fx.burst(p.chestPos(v).clone(), { count: 12, color: GOLD, speed: 2, life: 0.35, size: 0.1 }); }
        s.stepHit.clear();
      }
      // PASSO FANTASMA: durante a esquiva, quem você atravessa leva o rastro (uma vez por esquiva)
      if (m.ghostStep && p.state === 'dodge') {
        for (const f of this.foes(p.pos, 1.4)) {
          if (s.stepHit.has(f)) continue;
          s.stepHit.add(f);
          f.hitBy(p, this.scaled(m.ghostStep), { kind: 'ability', relicFx: true });
          this.world.fx.burst(v.set(f.pos.x, 0.9, f.pos.z).clone(), { count: 10, color: 0xb8c8ff, kind: 'smoke', speed: 1.6, life: 0.45, size: 0.35 });
        }
        if (Math.random() < 0.6) this.world.fx.burst(v.set(p.pos.x, 0.6, p.pos.z).clone(), { count: 2, color: 0xb8c8ff, kind: 'smoke', speed: 0.4, life: 0.5, size: 0.4 });
      }
      // ECO DO RITUAL: cada habilidade NOVA (outra ação) solta uma onda em volta
      if (m.ritualEcho && p.state === 'ability' && (s.lastState !== 'ability' || p.actionNo !== s.lastAction)) {
        const at = v.set(p.pos.x, 0.08, p.pos.z).clone();
        this.world.fx.ring(at, { color: 0xc8a0ff, radius: 3, life: 0.45 });
        this.hitArea(p, p.pos, 3, this.scaled(m.ritualEcho), { color: 0xc8a0ff });
      }
      s.lastState = p.state;
      s.lastAction = p.actionNo;
      if (s.empowerT > 0) s.empowerT -= dt;
      // VELA APAGADA: a chama na mão reacende a cada m.sureCrit segundos (o próximo golpe é crítico)
      if (m.sureCrit && !s.critReady) {
        s.critT += dt;
        if (s.critT >= m.sureCrit) { s.critReady = true; s.critT = 0; this.world.fx.flash(p.chestPos(v).clone(), { color: 0xffb040, size: 1, life: 0.2 }); }
      }
      if (s.critReady && Math.random() < 0.25 && p.rig?.sockets?.handR) {
        p.rig.sockets.handR.getWorldPosition(v);
        this.world.fx.burst(v.clone(), { count: 1, color: 0xffb040, speed: 0.4, up: 1, life: 0.35, size: 0.09 });
      }
      if (s.shellCd > 0) s.shellCd -= dt;
      if (s.featherT > 0) {
        s.featherT -= dt;
        if (s.featherT <= 0 && s.featherBase) { p.moveSpeed = s.featherBase; s.featherBase = 0; }
      }
      // RÁDIO CHIADO: um pulso de estática nos 3 monstros mais perto a cada m.staticPulse segundos (só com luta na sala)
      if (m.staticPulse) {
        s.pulseT += dt;
        if (s.pulseT >= m.staticPulse) {
          const near = this.foes(p.pos, 6).sort((a, b) => distXZ(a.pos, p.pos) - distXZ(b.pos, p.pos)).slice(0, 3);
          const boss = this.bossIn(p.pos, 6);
          if (near.length || boss) {
            s.pulseT = 0;
            this.world.audio.play('signalStatic', { volume: 0.45, pitch: 1.4 });
            for (const f of near) { this.bolt(p.chestPos(v).clone(), v.set(f.pos.x, 1, f.pos.z).clone(), 0x9ad8ff); f.hitBy(p, this.scaled(15), { kind: 'ability', relicFx: true }); }
            if (boss) { this.bolt(p.chestPos(v).clone(), boss.chestPos(new THREE.Vector3()), 0x9ad8ff); applyHit(this.world, p, boss, { damage: this.scaled(15), kind: 'ability', relicFx: true, knockback: 0, hitstun: 0.1, reaction: false, sound: 'impact', color: 0x9ad8ff, scale: 0.6 }); }
          } else s.pulseT = m.staticPulse; // espera ter alguém por perto
        }
      }
    }
  }

  // um raio rápido entre dois pontos (Ricochete, Rádio Chiado)
  bolt(a, b, color) {
    const w = this.world;
    const geo = new THREE.BufferGeometry().setFromPoints([a, a.clone().lerp(b, 0.5).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.3, (Math.random() - 0.5) * 0.4)), b]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1, toneMapped: false });
    const line = new THREE.Line(geo, mat);
    w.scene.add(line);
    let t = 0;
    w.addTicker({
      update(dt) { t += dt; mat.opacity = Math.max(0, 1 - t / 0.18); return t > 0.18; },
      dispose() { w.scene.remove(line); geo.dispose(); mat.dispose(); },
    });
    w.fx.flash(b, { color, size: 0.6, life: 0.12 });
  }

  // ------------------------------------------------ o golpe do jogador vai sair agora: multiplicador extra
  // (damage.js applyHit e npcDamage chamam m.dealtHook)
  dealtMult(p, kind) {
    const m = p.pveMods;
    const s = this.st(p);
    let k = 1;
    if (kind === 'status') return k;
    if (m.dodgeEmpower && s.empowerT > 0 && kind !== 'ability') {
      s.empowerT = 0;
      k *= 1 + m.dodgeEmpower;
      p.notify && p.notify('CONTRA-GOLPE!', true);
      this.world.fx.burst(p.chestPos(v).clone(), { count: 16, color: GOLD, speed: 3.4, life: 0.35, size: 0.14 });
    }
    if (m.sureCrit && s.critReady) {
      s.critReady = false;
      s.critT = 0;
      k *= 2;
      this.world.fx.burst(p.chestPos(v).clone(), { count: 14, color: 0xffb040, speed: 3, life: 0.35, size: 0.12 });
    }
    return k;
  }

  // ------------------------------------------------ o jogador vai levar um golpe: multiplicador (damage.js m.takenHook)
  takenMult(p, o, amount) {
    const m = p.pveMods;
    const s = this.st(p);
    let k = 1;
    if (o.kind === 'status' || !(amount > 0)) return k;
    // RETALHO: o próximo golpe sai 90% mais fraco (ganho a cada m.patchShield abates)
    if (s.patch) {
      s.patch = false;
      k *= 0.1;
      p.notify && p.notify('RETALHO!', true);
      this.world.fx.burst(p.chestPos(v).clone(), { count: 18, color: 0xe8d8c8, speed: 2.6, life: 0.4, size: 0.12 });
      return k;
    }
    // ESCUDO DE SANIDADE: com Sanidade acima de 40%, parte do golpe sai da Sanidade (10% da vida custam 25% da Sanidade)
    if (m.sanityShield && p.energy > p.maxEnergy * 0.4) {
      const absorbed = amount * m.sanityShield;
      p.energy = Math.max(0, p.energy - (absorbed / p.maxHealth) * p.maxEnergy * 2.5);
      k *= 1 - m.sanityShield;
      this.world.fx.burst(p.chestPos(v).clone(), { count: 6, color: 0x9a7aff, speed: 1.6, life: 0.3, size: 0.1 });
    }
    return k;
  }

  // ------------------------------------------------ o jogador levou dano (CONCHA DO MAR com a vida baixa)
  onTaken(p) {
    const m = p.pveMods;
    const s = this.st(p);
    if (!m.shellBurst || s.shellCd > 0 || p.state === 'ko' || p.health > p.maxHealth * 0.3) return;
    s.shellCd = 20;
    const at = v.set(p.pos.x, 0.1, p.pos.z).clone();
    this.world.fx.ring(at, { color: 0x6ad1ff, radius: 4, life: 0.6 });
    this.world.fx.burst(at.clone().setY(0.6), { count: 40, color: 0x9ae8ff, speed: 5, up: 1.5, life: 0.6, size: 0.16 });
    this.world.audio.play('shockwave', { volume: 0.8 });
    p.notify && p.notify('A CONCHA!', true);
    for (const f of this.foes(p.pos, 4)) {
      f.hitBy(p, this.scaled(20), { kind: 'ability', relicFx: true });
      const dx = f.pos.x - p.pos.x;
      const dz = f.pos.z - p.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      f.pos.x += (dx / d) * 2.2;
      f.pos.z += (dz / d) * 2.2;
    }
    const b = this.bossIn(p.pos, 4);
    if (b) applyHit(this.world, p, b, { damage: this.scaled(20), kind: 'ability', relicFx: true, knockback: 9, hitstun: 0.5, unblockable: true, sound: 'impact', color: 0x6ad1ff });
  }

  // ------------------------------------------------ o jogador acertou um MONSTRO (Fighter / projéteis chamam m.onNpcHit)
  onNpcHit(p, n, dmg, kind) {
    const m = p.pveMods;
    // RICOCHETE: o tiro salta para o monstro mais perto (até 5 m) com parte do dano
    if (m.ricochet && kind === 'ranged' && n.pos) {
      const next = this.foes(n.pos, 5, n).sort((a, b) => distXZ(a.pos, n.pos) - distXZ(b.pos, n.pos))[0];
      if (next) {
        this.bolt(v.set(n.pos.x, 1, n.pos.z).clone(), new THREE.Vector3(next.pos.x, 1, next.pos.z), GOLD);
        next.hitBy(p, Math.max(1, dmg * m.ricochet), { kind: 'ranged', relicFx: true });
      }
    }
  }

  // ------------------------------------------------ um monstro da sala caiu (Dungeon.onZombieSlain / onCopiaSlain)
  onKill(pos) {
    for (const p of this.d.players) {
      const m = p.pveMods;
      if (!m || p.state === 'ko') continue;
      const s = this.st(p);
      // CADÁVER EXPLOSIVO: o corpo estoura e acerta quem está perto (em cadeia, até 8 por quadro)
      if (m.corpseBlast && this.chain < 8) {
        this.chain++;
        const at = new THREE.Vector3(pos.x, 0.6, pos.z);
        this.world.fx.burst(at, { count: 30, color: 0xff7a2a, speed: 5, up: 1.2, life: 0.5, size: 0.2 });
        this.world.fx.ring(at.clone().setY(0.08), { color: 0xff7a2a, radius: 2.5, life: 0.4 });
        this.world.audio.play('explosion', { volume: 0.45, pitch: 1.3 });
        this.world.after(0.08, () => this.hitArea(p, at, 2.5, this.scaled(m.corpseBlast), { color: 0xff7a2a }));
      }
      // RETALHO: a cada m.patchShield abates, o próximo golpe que você levar sai bem mais fraco
      if (m.patchShield && !s.patch) {
        s.kills++;
        if (s.kills >= m.patchShield) { s.kills = 0; s.patch = true; p.notify && p.notify('RETALHO PRONTO', true); }
      }
      // SINO DE FERRO: a cada 5 abates, o sino toca: Sanidade +20% e vida +4%
      if (m.ironBell) {
        s.bellKills++;
        if (s.bellKills >= 5) {
          s.bellKills = 0;
          p.energy = Math.min(p.maxEnergy, p.energy + p.maxEnergy * 0.2);
          p.health = Math.min(p.maxHealth, p.health + p.maxHealth * 0.04);
          this.world.audio.play('bellToll', { volume: 0.5, pitch: 1.4 });
          this.world.fx.ring(v.set(p.pos.x, 0.1, p.pos.z).clone(), { color: 0xd8c8a0, radius: 1.6, life: 0.5 });
        }
      }
    }
  }

  // ------------------------------------------------ o jogador pegou um item do chão (PENA DE ARARA com a cura)
  onPickup(p, kind) {
    const m = p.pveMods;
    if (!m || !m.macawFeather || kind !== 'heal') return;
    const s = this.st(p);
    if (!s.featherBase) s.featherBase = p.moveSpeed;
    p.moveSpeed = s.featherBase * 1.25;
    s.featherT = 3;
    p.invuln = Math.max(p.invuln || 0, 0.6);
    this.world.fx.burst(p.chestPos(v).clone(), { count: 16, color: 0x3a8aff, speed: 2.4, life: 0.5, size: 0.12 });
    this.world.fx.burst(p.chestPos(v).clone(), { count: 10, color: 0xff3a2a, speed: 2.4, life: 0.5, size: 0.12 });
  }
}

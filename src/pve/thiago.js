// THIAGO FRITZ, o companheiro de Santo Berço (dono, 2026-12-14: "Falta o Thiago para ajudar e acompanhar os players").
// Cânone (O Segredo na Floresta, depois do ep. 10): a armadura de couro amarelo do Tecelão, o escudo de ferro nas costas e
// a espada longa, "servindo de modo para ir na frente e proteger a equipe de qualquer perigo" (wiki).
// No jogo: anda junto do grupo (atrás e ao lado de quem joga); numa luta, vai no bicho mais perto do grupo — primeiro o
// que está em cima de alguém — e bate com a espada. Ele não cai (NPC da história, como o Minerador guia).
// PROPOSTA: os números de THIAGO (dano, ritmo, distâncias).
import * as THREE from 'three';
import { buildModel, isModelLoaded } from '../models/index.js';
import { Animator } from '../anim/Animator.js';
import { t } from '../i18n/index.js';

export const THIAGO = {
  follow: 2.6,      // a distância que ele fica de quem joga
  walk: 4.2,        // m/s andando
  run: 7.2,         // m/s quando ficou para trás ou vai para a luta
  teleport: 26,     // longe assim (troca de sala, porta, interior): aparece atrás de quem joga
  guard: 12,        // luta: bichos até esta distância do grupo
  reach: 1.9,       // alcance da espada
  every: 1.15,      // um golpe a cada (s)
  damage: 13,       // por golpe (antes da escala da dificuldade)
  knock: 0.6,
  low: 0.3,         // alguém do grupo abaixo desta vida, numa luta: ele chama para trás dele…
  lowEvery: 60,     // …no máximo uma vez a cada (s)
};

const SLASHES = ['slash_h', 'slash_d', 'slash_h_back'];
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

export class ThiagoAlly {
  constructor(d) {
    this.d = d;
    this.w = d.world;
    const p = d.player;
    this.pos = new THREE.Vector3(p.pos.x - 1.5, p.pos.y, p.pos.z - 1.5);
    this.yaw = p.yaw || 0;
    this.cd = 0;
    this.slash = 0;
    this.moving = null;
    this.lowCd = 0;
    // quem a criatura "vê" bater: um alvo mínimo (hitBy usa só notify/pos)
    this.who = { id: 'thiago', name: 'Thiago', pos: this.pos, notify: () => {} };
    this.rig = null;
    try {
      if (isModelLoaded('thiago')) {
        this.rig = buildModel('thiago');
        this.anim = new Animator(this.rig);
        this.anim.play('idle', { blend: 0 });
      }
    } catch (e) {
      console.warn('Thiago: o modelo', e);
      this.rig = null;
    }
    if (this.rig) this.w.scene.add(this.rig.root);
    this.ground();
  }

  ground() {
    const g = this.w.groundAt ? this.w.groundAt({ pos: this.pos }) : 0;
    this.pos.y = Number.isFinite(g) ? g : 0;
  }

  // quem ele acompanha: o jogador vivo mais perto dele
  leader() {
    let best = null;
    let bd = Infinity;
    for (const p of this.d.players) {
      if (!p || p.state === 'ko') continue;
      const dd = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
      if (dd < bd) { bd = dd; best = p; }
    }
    return best || this.d.player;
  }

  // o alvo: o bicho mais perto do GRUPO (proteger vem antes de caçar), até THIAGO.guard
  target(lead) {
    let best = null;
    let bs = Infinity;
    for (const foe of this.d.copias || []) {
      if (!foe || !foe.alive || foe.state === 'die' || foe.state === 'leave' || foe.flying || foe.airborne) continue;
      let dp = Infinity;
      for (const p of this.d.players) if (p && p.state !== 'ko') dp = Math.min(dp, Math.hypot(foe.pos.x - p.pos.x, foe.pos.z - p.pos.z));
      if (Math.hypot(foe.pos.x - lead.pos.x, foe.pos.z - lead.pos.z) > THIAGO.guard) continue;
      const s = dp + Math.hypot(foe.pos.x - this.pos.x, foe.pos.z - this.pos.z) * 0.35;
      if (s < bs) { bs = s; best = foe; }
    }
    return best;
  }

  update(dt) {
    if (!this.rig) return;
    const d = this.d;
    if (d.dialogue || d.partSwap) { this.rig.root.visible = !d.partSwap; return; }
    this.rig.root.visible = true;
    const lead = this.leader();
    if (!lead) return;
    // ficou longe (porta, troca de parte, interior): aparece atrás de quem joga
    if (Math.hypot(lead.pos.x - this.pos.x, lead.pos.z - this.pos.z) > THIAGO.teleport || Math.abs(lead.pos.y - this.pos.y) > 4) {
      const back = (lead.yaw || 0) + Math.PI;
      this.pos.set(lead.pos.x + Math.sin(back) * 1.6, lead.pos.y, lead.pos.z + Math.cos(back) * 1.6);
    }
    this.cd = Math.max(0, this.cd - dt);
    this.slash = Math.max(0, this.slash - dt);
    const foe = this.target(lead);
    this.lowCd -= dt;
    if (foe && this.lowCd <= 0 && d.players.some((p) => p && p.state !== 'ko' && p.health < p.maxHealth * THIAGO.low)) {
      this.lowCd = THIAGO.lowEvery;
      d.bark('thiago', t('thiago.low'), 3.5);
    }
    let goal;
    let stopAt;
    let speed = THIAGO.walk;
    if (foe) {
      goal = foe.pos;
      stopAt = THIAGO.reach * 0.8 + (foe.radius || 0.5);
      speed = THIAGO.run;
    } else {
      // atrás e um pouco ao lado de quem joga
      const side = (lead.yaw || 0) + Math.PI * 0.8;
      goal = new THREE.Vector3(lead.pos.x + Math.sin(side) * THIAGO.follow, lead.pos.y, lead.pos.z + Math.cos(side) * THIAGO.follow);
      stopAt = 0.6;
      if (Math.hypot(goal.x - this.pos.x, goal.z - this.pos.z) > THIAGO.follow * 2.5) speed = THIAGO.run;
    }
    const dx = goal.x - this.pos.x;
    const dz = goal.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    const moving = dist > stopAt && this.slash <= 0;
    if (moving) {
      const step = Math.min(dist - stopAt, speed * dt);
      this.pos.x += (dx / dist) * step;
      this.pos.z += (dz / dist) * step;
      this.yaw = turn(this.yaw, Math.atan2(dx, dz), dt * 10);
    } else if (foe) this.yaw = turn(this.yaw, Math.atan2(dx, dz), dt * 12);
    else this.yaw = turn(this.yaw, lead.yaw || 0, dt * 3);
    this.ground();
    // o GOLPE de espada
    if (foe && dist <= THIAGO.reach + (foe.radius || 0.5) && this.cd <= 0) {
      this.cd = THIAGO.every;
      this.slash = 0.32;
      this.anim.play(SLASHES[Math.floor(Math.random() * SLASHES.length)], { restart: true, blend: 0.05 });
      const hit = foe;
      this.w.after(0.14, () => {
        if (!hit.alive || hit.state === 'die') return;
        const dmg = THIAGO.damage * ((d.scale && d.scale.dealt) || 1);
        hit.hitBy(this.who, dmg, { kind: 'assist', element: 'fisico', knockback: THIAGO.knock });
        this.w.fx.burst(new THREE.Vector3(hit.pos.x, hit.pos.y + (hit.height || 1.4) * 0.55, hit.pos.z), { count: 6, color: 0xd8ae4a, speed: 2, life: 0.25, size: 0.14 });
        this.w.audio.play('bladeHit', { volume: 0.45 });
      });
    }
    const loco = moving ? (speed > THIAGO.walk ? 'run' : 'walk') : 'idle';
    if (this.slash <= 0 && loco !== this.moving) { this.anim.play(loco, { blend: 0.2 }); this.moving = loco; }
    if (this.slash > 0) this.moving = null;
    this.anim.update(dt);
    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
  }

  dispose() {
    if (this.rig) this.w.scene.remove(this.rig.root);
    this.rig = null;
  }
}

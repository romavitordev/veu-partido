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
import { resolveBody } from '../combat/positioning.js';
import { AllyAid } from './allyAid.js';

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
    this.aid = new AllyAid(this); // levantar quem caiu, jogar e guardar frascos (pve/allyAid.js)
    // quem a criatura "vê" bater: um alvo mínimo (hitBy usa só notify/pos)
    this.who = { id: 'thiago', name: 'Thiago', pos: this.pos, notify: () => {} };
    this.rig = null;
    this.body(d.run?.simbolo === 'thiago' ? 'thiago_luzidio' : 'thiago');
    this.ground();
  }

  // veste o modelo (se ele não carregou, fica o que já estava)
  body(model) {
    if (!isModelLoaded(model)) return false;
    try {
      const rig = buildModel(model);
      const anim = new Animator(rig);
      anim.play('idle', { blend: 0 });
      if (this.rig) this.w.scene.remove(this.rig.root);
      this.rig = rig;
      this.anim = anim;
      this.moving = null;
      rig.root.position.copy(this.pos);
      rig.root.rotation.y = this.yaw;
      this.w.scene.add(rig.root);
      return true;
    } catch (e) {
      console.warn('Thiago: o modelo', e);
      return false;
    }
  }

  // O LUZIDIO: com o Símbolo nas costas ele se liga ao Santo (cânone, ep. 16; dono, 2026-12-18) — pele cinza, cabelo
  // branco, orelhas pontudas; o retrato das falas muda junto
  becomeLuzidio() {
    if (!this.body('thiago_luzidio')) return;
    const at = new THREE.Vector3(this.pos.x, this.pos.y + 1.1, this.pos.z);
    this.w.fx.burst(at, { count: 40, color: 0x14121a, kind: 'smoke', speed: 1.5, life: 1.1, size: 0.6, grow: 1 });
    this.w.fx.ring(at, { color: 0x2fd862, radius: 1.8, life: 0.7, vertical: true, yaw: this.yaw });
    const face = this.d.portraits?.thiago_luzidio;
    if (face) this.d.portraits = { ...this.d.portraits, thiago: face };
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
      // no Labirinto ele não larga o caminho: só briga com quem chegou perto dele (e do mesmo lado da sebe)
      if (this.d.labirinto && (Math.hypot(foe.pos.x - this.pos.x, foe.pos.z - this.pos.z) > 4.5 || this.d.labirinto.steer(this.pos, foe.pos))) continue;
      const s = dp + Math.hypot(foe.pos.x - this.pos.x, foe.pos.z - this.pos.z) * 0.35;
      if (s < bs) { bs = s; best = foe; }
    }
    return best;
  }

  // na conversa o mundo para: ele só respira, parado (antes congelava no meio do passo)
  talkTick(dt) {
    if (!this.rig || this.posed) return;
    if (this.moving !== 'idle') { this.anim.play('idle', { blend: 0.2 }); this.moving = 'idle'; }
    this.anim.update(dt);
  }

  update(dt) {
    if (!this.rig) return;
    const d = this.d;
    if (d.dialogue || d.partSwap) { this.rig.root.visible = !d.partSwap && !d.vila?.hotel.semThiago(this.leader()); return; }
    const lead = this.leader();
    this.rig.root.visible = !d.vila?.hotel.semThiago(lead); // os quartos do Hotel são estreitos: ele espera embaixo
    if (!lead || !this.rig.root.visible) return;
    // ficou longe (porta, troca de parte, interior): aparece atrás de quem joga
    if (!this.errand && (Math.hypot(lead.pos.x - this.pos.x, lead.pos.z - this.pos.z) > THIAGO.teleport || Math.abs(lead.pos.y - this.pos.y) > 4)) {
      const back = (lead.yaw || 0) + Math.PI;
      this.pos.set(lead.pos.x + Math.sin(back) * 1.6, lead.pos.y, lead.pos.z + Math.cos(back) * 1.6);
    }
    this.cd = Math.max(0, this.cd - dt);
    this.slash = Math.max(0, this.slash - dt);
    const help = this.aid.update(dt);
    const foe = this.errand || help ? null : this.target(lead); // errand: leva o detonador (pve/cavernaFights.js)
    const to = help ? help.pos : foe?.pos;
    const round = to && d.caverna ? d.caverna.steer(this.pos, to) : null; // há rocha no meio: dá a volta
    this.lowCd -= dt;
    if (foe && this.lowCd <= 0 && d.players.some((p) => p && p.state !== 'ko' && p.health < p.maxHealth * THIAGO.low)) {
      this.lowCd = THIAGO.lowEvery;
      d.bark('thiago', t('thiago.low'), 3.5);
    }
    let goal;
    let stopAt;
    let speed = THIAGO.walk;
    if (help) {
      goal = round || help.pos;
      stopAt = round ? 0.2 : help.kneel ? 9 : help.stop;
      speed = THIAGO.run;
    } else if (foe) {
      goal = round || foe.pos;
      stopAt = round ? 0.2 : THIAGO.reach * 0.8 + (foe.radius || 0.5);
      speed = THIAGO.run;
    } else if (d.thiagoGuide && (goal = d.thiagoGuide(this))) {
      // o LABIRINTO com ele de portador do Símbolo (pve/labirinto.js): vai na frente, pelo caminho que só ele sente
      stopAt = 0.25;
    } else {
      // atrás e um pouco ao lado de quem joga
      const side = (lead.yaw || 0) + Math.PI * (this.side ?? 0.8); // o Kenan (caverna.js) anda do outro lado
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
    } else if (foe || help) this.yaw = turn(this.yaw, Math.atan2(dx, dz), dt * 12);
    else this.yaw = turn(this.yaw, lead.yaw || 0, dt * 3);
    if (d.caverna) resolveBody(this.w.arena, this.pos, 0.35);
    this.ground();
    // o GOLPE de espada
    if (foe && !round && dist <= THIAGO.reach + (foe.radius || 0.5) && this.cd <= 0) {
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
    if (help?.kneel) this.moving = null;
    else if (this.slash <= 0 && loco !== this.moving) { this.anim.play(loco, { blend: 0.2 }); this.moving = loco; }
    if (this.slash > 0) this.moving = null;
    this.anim.update(dt);
    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.yaw;
  }

  dispose() {
    this.aid.dispose();
    if (this.rig) this.w.scene.remove(this.rig.root);
    this.rig = null;
  }
}

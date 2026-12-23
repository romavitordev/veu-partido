// A AJUDA DE QUEM ANDA COM O GRUPO (dono, 2026-12-23: "o thiago e o kenan às vezes ajudar revivendo o player que está caído
// no coop. E às vezes jogar uma poção de cura que eles podem coletar durante a fase"). Vale para o Thiago e o Kenan
// (pve/thiago.js): um levanta quem caiu, quem achou frasco joga para quem está mal. Tudo no passo da simulação, igual nas
// duas cópias do coop em rede. PROPOSTA: os números.
import * as THREE from 'three';
import { tPhrase } from '../i18n/index.js';
import { Pickup } from './pickups.js';
import { pickupModel } from './lootModels.js';

export const AID = {
  wait: 2.5,  // s: o parceiro tem a vez primeiro
  reach: 1.3,
  hold: 3.2,  // s segurando a mão (o parceiro leva 2)
  far: 22,    // só vai até quem caiu a esta distância do grupo
  revive: { easy: 20, normal: 30, hard: 40, superhard: 45, annihilation: 60 }, // s até alguém poder levantar de novo
  start: 1, max: 2, // frascos: com quantos cada um começa a fase e quantos carrega
  low: 0.45,  // vida de quem recebe
  heal: 0.35,
  every: 18,  // s entre dois frascos da mesma pessoa
  range: 18,
  fly: 0.7,
  leave: 8,   // s no chão, com o grupo inteiro: aí eles guardam
  grab: 12,   // m do grupo até o frasco
};
const say = (d, id, text) => d.bark(id, tPhrase('sb3.', text), 3.5);
export const LINES = {
  thiago: { up: 'Levanta! Eu te seguro!', toss: 'Segura essa! Bebe!', got: 'Achei um frasco. Guardo para a hora certa.' },
  kenan: { up: 'De pé, de pé! Ninguém fica nesse chão!', toss: 'Pega! Guardei esse para você!', got: 'Achei um frasco. Guardo para a hora certa.' },
};
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class AllyAid {
  constructor(ally) {
    this.a = ally;
    this.cd = 4;
    this.pl = null; // quem ele está levantando
    this.t = 0;
    this.fly = null;
  }
  get d() { return this.a.d; }
  get id() { return this.a.who.id; }
  get bag() { return this.d.run ? (this.d.run.allyFlasks ||= {}) : (this.own ||= {}); }
  get flasks() { return this.bag[this.id] ?? AID.start; }
  set flasks(n) { this.bag[this.id] = n; }

  // devolve para onde ele deve ir (null: segue a vida); `kneel`: parado, levantando alguém
  update(dt) {
    this.cd -= dt;
    this.step(dt);
    if (this.a.errand) { this.drop(); return null; } // leva o detonador: não para por nada
    return this.rescue(dt) || (this.toss() ? null : this.collect());
  }

  // ------------------------------------------------ levantar quem caiu
  drop() {
    const p = this.pl;
    if (!p) return;
    this.pl = null;
    this.t = 0;
    if (p.allyHelp === this.a) p.allyHelp = null;
    if (p.downed && !p.beingSaved) p.downed.saving = false;
    if (this.kneel) { this.kneel = false; this.a.moving = null; }
  }
  rescue(dt) {
    const { d, a } = this;
    if (!d.coop || !d.rescue) return null;
    const lead = a.leader();
    const ok = (p) => p.downed && p.state === 'ko' && !p.beingSaved && lead.state !== 'ko' && gap(p.pos, lead.pos) < AID.far;
    if (this.pl && !ok(this.pl)) this.drop(); // levantou, virou caixão ou o parceiro assumiu
    if (!this.pl) {
      if (a.w.time < (d.allyReviveAt || 0)) return null;
      const p = d.players.find((q) => ok(q) && q.downed.since > AID.wait && (!q.allyHelp || q.allyHelp === a));
      if (!p) return null;
      p.allyHelp = a;
      this.pl = p;
      this.t = 0;
      say(d, this.id, LINES[this.id].up);
    }
    const p = this.pl;
    if (gap(p.pos, a.pos) > AID.reach + 0.25) return { pos: p.pos, stop: AID.reach };
    if (!this.kneel) { this.kneel = true; a.anim.play('help_hand', { restart: true, blend: 0.15 }); }
    p.downed.saving = true;
    this.t += dt;
    if (Math.random() < dt * 5) a.w.fx.burst(new THREE.Vector3(p.pos.x, 0.5, p.pos.z), { count: 2, color: 0x7dffb0, speed: 0.6, up: 1.3, life: 0.5, size: 0.09 });
    if (this.t < AID.hold) return { pos: p.pos, kneel: true };
    this.drop();
    d.allyReviveAt = a.w.time + (AID.revive[d.run?.difficulty] ?? AID.revive.normal);
    a.anim.play('help_pull', { restart: true });
    a.slash = 0.6;
    d.rescue.standUp(p, a);
    return null;
  }

  // ------------------------------------------------ jogar o frasco
  toss() {
    const { d, a } = this;
    if (this.cd > 0 || this.fly || this.flasks <= 0) return false;
    const p = d.players.filter((q) => q.state !== 'ko' && q.state !== 'grabbed' && !q.findBuff?.('noHeal') && q.health < q.maxHealth * AID.low && gap(q.pos, a.pos) < AID.range)
      .sort((x, y) => x.health / x.maxHealth - y.health / y.maxHealth)[0];
    if (!p) return false;
    this.flasks -= 1;
    this.cd = AID.every;
    a.yaw = Math.atan2(p.pos.x - a.pos.x, p.pos.z - a.pos.z);
    a.anim.play('throw_r', { restart: true, blend: 0.08 });
    a.slash = 0.5;
    a.w.audio.play('swing', { volume: 0.6 });
    say(d, this.id, LINES[this.id].toss);
    const m = pickupModel('heal', d.lootSkin);
    a.w.scene.add(m);
    this.fly = { m, p, t: 0, x: a.pos.x, y: a.pos.y + 1.4, z: a.pos.z };
    m.position.set(this.fly.x, this.fly.y, this.fly.z);
    return true;
  }
  step(dt) {
    const F = this.fly;
    if (!F) return;
    F.t += dt;
    const k = Math.min(1, F.t / AID.fly);
    F.m.position.set(F.x + (F.p.pos.x - F.x) * k, F.y + (F.p.pos.y + 0.6 - F.y) * k + Math.sin(k * Math.PI) * 1.6, F.z + (F.p.pos.z - F.z) * k);
    F.m.rotation.x += dt * 9;
    if (k < 1) return;
    this.a.w.scene.remove(F.m);
    this.fly = null;
    const P = new Pickup(this.a.w, { kind: 'heal', skin: this.d.lootSkin, pos: { x: F.p.pos.x, z: F.p.pos.z }, amount: AID.heal });
    P.t = 0.5; // já dá para pegar: caiu na mão
    this.d.pickups.push(P);
  }

  // ------------------------------------------------ guardar os que ficaram no chão com todo mundo inteiro
  collect() {
    const { d, a } = this;
    if (this.flasks >= AID.max) return null;
    const lead = a.leader();
    if (a.target(lead) || d.players.some((p) => p.state !== 'ko' && p.health < p.maxHealth * 0.85)) return null;
    const k = (d.pickups || []).find((q) => q.alive && q.kind === 'heal' && q.t > AID.leave && gap(q.pos, lead.pos) < AID.grab);
    if (!k) return null;
    if (gap(k.pos, a.pos) > 0.9) return { pos: k.pos, stop: 0.5 };
    this.flasks += 1;
    a.w.audio.play('select', { volume: 0.5, pitch: 1.3 });
    a.w.fx.burst(new THREE.Vector3(k.pos.x, 0.8, k.pos.z), { count: 12, color: 0x7dffb0, speed: 1.6, up: 1, life: 0.4, size: 0.12 });
    k.dispose();
    say(d, this.id, LINES[this.id].got);
    return null;
  }

  dispose() {
    this.drop();
    if (this.fly) { this.a.w.scene.remove(this.fly.m); this.fly = null; }
  }
}

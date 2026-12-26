import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw, smooth } from '../core/util.js';
import { applyHit, npcDamage } from './damage.js';
import { findFreeSpotNear } from './positioning.js';
import { HoloCopy } from './holo.js';
import { cabo } from '../fx/cabo.js';
import { buildModel } from '../models/index.js';
import { Animator } from '../anim/Animator.js';
import { facaSam, granadaLuz, granadaRedonda, escuta } from '../models/espiasProps.js';
import alexia from '../characters/alexia.js';
import samantha from '../characters/samantha.js';

// AS TRÊS ESPIÃS (Ordo Realitas) e a CLARISSA EM CALAMIDADE. Do cânone: as duas pistolas silenciadas, o aparelho que chama as amigas, a
// Alexia do plano, a Samantha da faca; em Calamidade o par de Uzis, a faca da Sam, as duas granadas e o casaco que era do Tristan.
// PROPOSTA: Em Sincronia, Piscadinha, Escuta, Choque, Planta Baixa, Holograma, Faca no Cabo, Chave de Perna, O Plano e todos os números.
let cegar = null; // blindFighter (abilities.js entrega em linkEspias: importar de lá fecharia um ciclo)
export const linkEspias = (blindFighter) => { cegar = blindFighter; };

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const chao = (world, x, z, y) => (world.arena && world.arena.terrain ? world.arena.terrain.groundAt(x, z, y + 0.6) : 0);
const vivo = (o) => !!o && o.state !== 'ko';
const mao = (f, l) => () => f.rig.sockets[l].getWorldPosition(V());
const AGINDO = new Set(['ability', 'ranged', 'special', 'grab']);
const VERMELHO = 0xff4a3c, AMARELO = 0xffb02e, VERDE = 0x3dffa8;

// o disparo de UMA das mãos: sai do cano dela e só ela dá o coice
export function atira(f, peca, r) {
  const g = f.rig.props[peca];
  const antes = f.rig.muzzle, coice = f.anim.recoil;
  if (g && g.userData.muzzle) f.rig.muzzle = g.userData.muzzle;
  f.fireProjectile(r);
  f.rig.muzzle = antes;
  if (g && g.parent === f.rig.sockets.handL) { f.anim.recoil = coice; f.anim.recoilL = 1; }
}
const parDe = (f) => (f.rig.props.uziR ? ['uziR', 'uziL'] : ['pistolaR', 'pistolaL']);
const clarao = (f, world, n = 2) => { // as duas armas disparam encostadas: só o clarão e o som (o dano é do golpe)
  f.rig.root.updateMatrixWorld(true);
  for (const p of parDe(f).slice(0, n)) {
    const g = f.rig.props[p];
    if (!g || !g.visible) continue;
    const m = g.userData.muzzle.getWorldPosition(V());
    world.fx.flash(m, { color: 0xffd27a, size: 1.1, life: 0.07 });
    world.fx.burst(m, { count: 7, color: 0xffc060, speed: 5, life: 0.16, size: 0.08, dir: forwardFromYaw(f.yaw) });
  }
  f.anim.recoil = 1; f.anim.recoilL = 1;
  world.audio.play(f.rig.props.uziR ? 'uzi' : 'pistolaSilenciada', { volume: 0.9 });
};
const habil = (a, extra) => ({ kind: 'ability', element: a.element, color: a.color, ...extra });

// explosão ou onda num ponto: pega o adversário e os bichos do Outro Lado
function area(world, f, a, c, R, o) {
  const opp = f.opponent;
  let pegou = false;
  if (vivo(opp) && !opp.isInvulnerable() && distXZ(opp.pos, c) <= R + opp.radius && Math.abs(opp.pos.y - (c.y || 0)) < 2.6) {
    pegou = true;
    applyHit(world, f, opp, habil(a, { dir: V(opp.pos.x - c.x, 0, opp.pos.z - c.z).normalize(), ...o }));
  }
  const m = V(c.x, (c.y || 0) + 0.8, c.z);
  for (const n of world.npcs || []) if (n.alive && n.owner !== f && n.hitTest && n.hitTest(m, R)) { pegou = true; n.hitBy(f, npcDamage(f, o.damage, 'ability', a.id), { kind: 'ability', fire: !!o.fire }); n.stunT = Math.max(n.stunT || 0, 0.7); }
  return pegou;
}

// ---------------------------------------------------------------- a AMIGA em campo (Aparelho de Chamada, Em Sincronia)
// o modelo de verdade, com o gesto dela; não apanha e não é alvo. Uma por vez.
const FICHA = { alexia, samantha };
const COR = { alexia: AMARELO, samantha: VERDE, clarissa: VERMELHO };
export class Amiga {
  constructor(world, id) {
    this.world = world; this.id = id; this.def = FICHA[id];
    this.rig = buildModel(this.def.model);
    this.anim = new Animator(this.rig, this.def.anims);
    this.anim.play('idle', { blend: 0 });
    this.pos = V(); this.yaw = 0; this.resta = 0; this.corre = null;
  }
  entra(p, alvo, tempo) {
    this.pos.copy(p); this.resta = tempo; this.corre = null;
    if (alvo) this.yaw = yawTo(p, alvo);
    this.fumaca();
    this.world.scene.add(this.rig.root);
    this.anim.play('idle', { blend: 0, restart: true });
    this.poe();
  }
  fumaca() {
    const c = V(this.pos.x, this.pos.y + 1.1, this.pos.z);
    this.world.fx.burst(c, { count: 14, color: 0x24222a, kind: 'smoke', speed: 1.8, life: 0.5, size: 0.6, grow: 1 });
    this.world.fx.burst(c, { count: 10, color: COR[this.id], speed: 3, life: 0.3, size: 0.12 });
  }
  play(n, d) { this.anim.play(n, { restart: true, duration: d }); }
  poe() { this.rig.root.position.copy(this.pos); this.rig.root.rotation.y = this.yaw; }
  update(dt) {
    this.resta -= dt;
    this.anim.update(dt);
    this.poe();
    if (this.resta <= 0) { this.sai(true); return true; }
    return false;
  }
  sai(fuma) { if (!this.rig.root.parent) return; if (fuma) this.fumaca(); this.rig.root.removeFromParent(); this.resta = 0; }
  get emCampo() { return this.resta > 0 && !!this.rig.root.parent; }
}
const amigas = (f, world) => (f.espias ||= Object.fromEntries(Object.keys(FICHA).filter((id) => id !== f.def.id).map((id) => [id, new Amiga(world, id)])));
export const amigaEmCampo = (f) => Object.values(f.espias || {}).find((x) => x.emCampo) || null;
function chama(f, world, id, p, alvo, tempo) {
  for (const x of Object.values(amigas(f, world))) x.sai(x.emCampo);
  const m = f.espias[id];
  m.entra(p, alvo, tempo);
  world.addTicker({ update: (dt) => (f.state === 'ko' ? (m.sai(true), true) : m.update(dt)), dispose: () => m.sai(false) });
  return m;
}
// um ponto livre em volta do alvo, no ângulo (rad) contado a partir de quem ataca
function emVolta(world, f, opp, ang, r) {
  const y = yawTo(opp.pos, f.pos) + ang;
  const p = opp.pos.clone().addScaledVector(forwardFromYaw(y), r);
  if (world.arena && world.arena.clampPos) world.arena.clampPos(p, 0.5);
  p.y = chao(world, p.x, p.z, opp.pos.y);
  return p;
}

export const ESPIAS_TYPES = {
  // ================================================================ □ das DUAS MÃOS (Clarissa e Calamidade): uma arma de cada vez,
  // andando devagar enquanto atira
  duasMaos: {
    start(f, a, world) {
      const par = parDe(f);
      let t = 0, n = 0, andando = false;
      const total = a.windup + a.count * a.interval + a.recovery;
      f.vel.set(0, 0, 0);
      if (vivo(f.opponent)) f.yaw = yawTo(f.pos, f.opponent.pos);
      f.anim.play(a.anim, { restart: true, duration: total, blend: 0.05 });
      const volley = (f.volleySeq = (f.volleySeq || 0) + 1);
      return {
        update(dt) {
          t += dt;
          const alvo = f.aimYaw != null && f.aimTarget ? f.aimTarget() : f.opponent;
          if (alvo && vivo(alvo)) f.yaw = yawTo(f.pos, alvo.pos);
          const d = f.moveInputWorld(V()).setY(0);
          const anda = a.walk && d.lengthSq() > 0.09 && t < total - a.recovery;
          if (anda) d.normalize().multiplyScalar(a.walk);
          f.vel.x = anda ? d.x : 0; f.vel.z = anda ? d.z : 0;
          if (a.walk && anda !== andando) { andando = anda; f.anim.play(anda ? 'espia_duas_anda' : a.anim, anda ? { blend: 0.08 } : { restart: true, duration: Math.max(0.3, total - t), blend: 0.08 }); }
          while (n < a.count && t >= a.windup + n * a.interval) {
            atira(f, par[n % 2], { ...a, type: undefined, volley, spread: (a.spread ?? 0.02) * (1 + (a.bloom ?? 0) * n / a.count) });
            n++;
          }
          return t >= total;
        },
        cancel() { f.vel.x = 0; f.vel.z = 0; },
      };
    },
  },

  // ================================================================ CLARISSA
  // O APARELHO DE CHAMADA (cânone: a caixinha das três luzes): vem a Alexia (rasteira) ou a Samantha (corte nas costas), uma de cada vez
  aparelhoChamada: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!vivo(opp)) return null;
      const tl = new Timeline();
      const id = opp.def && opp.def.id === 'alexia' ? 'samantha' : opp.def && opp.def.id === 'samantha' ? 'alexia' : f.ultimaAmiga === 'alexia' ? 'samantha' : 'alexia';
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('espia_chama', { restart: true, duration: 0.55 });
      f.rig.showProp('pistolaL', false); f.rig.showProp('chamador', true);
      const guarda = () => { f.rig.showProp('chamador', false); f.rig.showProp('pistolaL', true); };
      tl.add(0.16, () => { world.audio.play('button', { volume: 0.8, pitch: 1.4 }); world.fx.flash(mao(f, 'handL')(), { color: COR[id], size: 0.7, life: 0.2 }); });
      tl.add(a.windup, () => {
        if (!vivo(opp)) return;
        f.ultimaAmiga = id;
        const tras = id === 'samantha';
        const m = chama(f, world, id, emVolta(world, f, opp, tras ? Math.PI : (f.index ? -1 : 1) * 1.9, 1.35), opp.pos, a.stay);
        f.notify(`${m.def.name}!`, true);
        world.audio.play('dash', { volume: 0.6 });
        m.play(tras ? 'knife_final' : 'kick_low', 0.42);
        world.after(0.18, () => {
          if (!m.emCampo || !vivo(opp) || opp.isInvulnerable() || distXZ(m.pos, opp.pos) > 2.6) return;
          const dir = V(opp.pos.x - m.pos.x, 0, opp.pos.z - m.pos.z).normalize();
          applyHit(world, f, opp, habil(a, { damage: a.damage, dir, color: COR[id], knockback: tras ? 2.2 : 0.6, hitstun: 0.6, launch: !tras, lowLaunch: !tras, sound: tras ? 'bladeHit' : 'kick', scale: 1.3 }));
          if (tras) opp.applyBleed(a.bleed, f);
        });
        world.after(0.62, () => { if (m.emCampo) m.play('idle'); });
      });
      tl.add(0.5, guarda);
      tl.end(0.55);
      return { update: (dt) => tl.update(dt), cancel: guarda };
    },
  },

  // EM SINCRONIA: a sequência de chutes; com uma amiga em campo (ou na equipe) as duas batem no mesmo instante
  emSincronia: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!vivo(opp)) return null;
      const tl = new Timeline();
      let m = amigaEmCampo(f);
      const daEquipe = !m && (f.assists || []).find((x) => FICHA[x.def.id]);
      if (daEquipe) m = chama(f, world, daEquipe.def.id, emVolta(world, f, opp, Math.PI, 1.5), opp.pos, 1.6);
      if (m) { m.resta = Math.max(m.resta, 1.5); f.notify('EM SINCRONIA', true); }
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('dash', { restart: true });
      world.audio.play('dash', { volume: 0.7 });
      let acertou = 0;
      const golpes = [['kick_low', 0.26, a.damage[0], {}], ['side_kick', 0.52, a.damage[1], {}], ['spin_kick', 0.84, a.damage[2], { launch: true, knockback: 6, lowLaunch: true }]];
      tl.each((t, dt) => {
        if (!vivo(opp)) { f.vel.x = f.vel.z = 0; return; }
        f.yaw = yawTo(f.pos, opp.pos);
        const d = distXZ(f.pos, opp.pos), F = forwardFromYaw(f.yaw);
        const v = t < 0.24 ? a.rush : acertou ? 7 : 0;
        const vai = d > 1.45 && t < 0.86;
        f.vel.x = vai ? F.x * v : 0; f.vel.z = vai ? F.z * v : 0;
        if (m && m.emCampo) { // ela espelha a Clarissa do outro lado do alvo
          const p = opp.pos.clone().addScaledVector(F, 1.4);
          m.pos.lerp(p.setY(chao(world, p.x, p.z, opp.pos.y)), Math.min(1, dt * 16));
          m.yaw = yawTo(m.pos, opp.pos);
        }
      });
      golpes.forEach(([clip, at, dano, extra], i) => {
        tl.add(at - 0.16, () => { f.anim.play(clip, { restart: true, duration: 0.34 }); if (m && m.emCampo) m.play(clip, 0.34); });
        tl.add(at, () => {
          if (!vivo(opp) || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > a.range) return;
          if (i && !acertou) return;
          const dupla = m && m.emCampo;
          const r = applyHit(world, f, opp, habil(a, { damage: Math.round(dano * (dupla ? a.sync : 1)), knockback: 0.7, hitstun: 0.5, sound: 'kick', scale: dupla ? 1.7 : 1.2, guardCrush: 6, ...extra }));
          if (typeof r === 'number') acertou++;
          if (dupla) world.fx.burst(opp.chestPos(), { count: 10, color: COR[m.id], speed: 4, life: 0.3, size: 0.12 });
        });
      });
      tl.end(1.12);
      return { update: (dt) => tl.update(dt), cancel() { f.vel.x = f.vel.z = 0; } };
    },
  },

  // CAMBALHOTA: o mergulho de lado atirando com as duas, sem ninguém pegar; termina de joelho com o último tiro
  cambalhota: {
    start(f, a, world) {
      const opp = f.opponent, par = parDe(f);
      const F0 = forwardFromYaw(vivo(opp) ? yawTo(f.pos, opp.pos) : f.yaw);
      let d = f.moveInputWorld(V()).setY(0);
      if (d.lengthSq() < 0.09) d = V(-F0.z, 0, F0.x).multiplyScalar(Math.random() < 0.5 ? 1 : -1);
      d.normalize();
      const direita = d.x * -F0.z + d.z * F0.x > 0;
      let t = 0, n = 0, fase = 0;
      f.anim.play(direita ? 'espia_mergulho' : 'espia_mergulho_e', { restart: true, duration: a.dive, blend: 0.05 });
      world.audio.play('jump', { volume: 0.7 });
      const volley = (f.volleySeq = (f.volleySeq || 0) + 1);
      const limpa = () => { f.anim.aimAlvo = null; f.vel.x = f.vel.z = 0; };
      return {
        update(dt) {
          t += dt;
          if (vivo(opp)) { f.yaw = yawTo(f.pos, opp.pos); f.anim.aimAlvo = opp.chestPos(f.anim.aimAlvo || V()); }
          const v = t < a.dive ? a.speed : t < a.dive + a.roll ? a.speed * 0.62 : 0;
          f.vel.x = d.x * v; f.vel.z = d.z * v;
          if (t < a.dive + a.roll * 0.5) f.invuln = Math.max(f.invuln || 0, 0.05);
          while (n < a.count - 1 && t >= 0.1 + n * 0.09) atira(f, par[n++ % 2], { ...a, type: undefined, kind: 'ability', volley });
          if (fase === 0 && t >= a.dive) { fase = 1; f.anim.aimAlvo = null; f.anim.play('tech_roll', { restart: true, duration: a.roll }); world.fx.play('FX_DUST', f.pos, { scale: 0.7 }); }
          if (fase === 1 && t >= a.dive + a.roll) { fase = 2; f.anim.play('espia_joelho', { restart: true, duration: 0.5 }); }
          if (fase === 2 && t >= a.dive + a.roll + 0.12) { fase = 3; atira(f, par[0], { ...a, type: undefined, kind: 'ability', volley, damage: a.last, knockback: 3.4, hitstun: 0.45, impactScale: 1.4 }); }
          if (t < a.dive + a.roll + 0.36) return false;
          limpa();
          return true;
        },
        cancel: limpa,
      };
    },
  },

  // PISCADINHA: a guarda aberta de propósito (abilities.js arenaCounterStance); quem cai nela recebe as duas pistolas no peito
  piscadaQueima: {
    start(f, r, world, quem) {
      const tl = new Timeline();
      const lado = Math.random() < 0.5 ? 1 : -1;
      const p = emVolta(world, f, quem, lado * 1.35, 1.15);
      const s = findFreeSpotNear(world.arena, p.x, p.z, { radius: 0.45, others: [{ x: quem.pos.x, z: quem.pos.z, r: 0.7 }] });
      const de = f.pos.clone(), para = s ? V(s.x, chao(world, s.x, s.z, f.pos.y), s.z) : de.clone();
      quem.stun(0.75, 'turn_look');
      f.invuln = Math.max(f.invuln, 0.5);
      f.anim.play('espia_queima', { restart: true, duration: 0.62, blend: 0.04 });
      world.audio.play('dodge', { volume: 0.7 });
      tl.each((t) => { f.vel.set(0, 0, 0); if (t < 0.16) f.pos.lerpVectors(de, para, smooth(t / 0.16)); if (vivo(quem)) f.yaw = yawTo(f.pos, quem.pos); });
      const dispara = (dano, extra) => {
        clarao(f, world);
        if (vivo(quem)) applyHit(world, f, quem, habil(r, { damage: dano, ignoreInvuln: true, unblockable: true, sound: 'impact', scale: 1.6, reaction: true, ...extra }));
      };
      tl.add(0.24, () => dispara(r.riposte[0], { knockback: 0.2, hitstun: 0.5 }));
      tl.add(0.38, () => { dispara(r.riposte[1], { knockback: 7, hitstun: 0.8, launch: true, lowLaunch: true }); world.cameraRig.shake(0.3, 0.2); });
      tl.end(0.66);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },

  // ================================================================ CLARISSA EM CALAMIDADE
  // TIRO NAS PERNAS: a rajada baixa. Quem leva anda mancando, não dispara para longe e sangra
  tiroPernas: {
    start(f, a, world) {
      const opp = f.opponent, par = parDe(f);
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('espia_pernas', { restart: true, duration: a.windup + a.count * 0.06 + 0.32 });
      f.anim.aimPitch = 0.2;
      const volley = (f.volleySeq = (f.volleySeq || 0) + 1);
      for (let i = 0; i < a.count; i++) tl.add(a.windup + i * 0.06, () => {
        const alvo = vivo(opp) ? V(opp.pos.x, opp.pos.y + 0.55, opp.pos.z) : undefined;
        atira(f, par[i % 2], {
          ...a, type: undefined, kind: 'ability', volley, aimAt: alvo, visual: 'bullet', sound: 'uzi', hitSound: 'impact', speed: 85, radius: 0.28, spread: 0.05,
          hitFn(w, dono, o) {
            const b = o.findBuff && o.findBuff('pernaFerida');
            if (b) b.time = a.slow.time;
            else if (o.addBuff) { o.addBuff({ type: 'pernaFerida', name: 'PERNA FERIDA', time: a.slow.time, duration: a.slow.time, speedMult: a.slow.mult, noDash: true, lockMsg: 'PERNA FERIDA' }); o.notify('PERNA FERIDA', true); }
            if (o.applyBleed) o.applyBleed(a.bleed, dono);
          },
        });
      });
      const fim = () => { f.anim.aimPitch = 0; };
      tl.end(a.windup + a.count * 0.06 + 0.3);
      return { update(dt) { const d = tl.update(dt); if (d) fim(); return d; }, cancel: fim };
    },
  },

  // A FACA DA SAM (cânone: a faca que era da Samantha): avança, crava e puxa de volta
  facaDaSam: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      let cravou = false;
      if (vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
      f.rig.showProp('uziR', false); f.rig.showProp('faca', true);
      const guarda = () => { f.vel.x = f.vel.z = 0; f.rig.showProp('faca', false); f.rig.showProp('uziR', true); };
      f.anim.play('knife_final', { restart: true, duration: 0.42 });
      world.audio.play('blade', { volume: 0.8 });
      tl.each((t) => {
        const F = forwardFromYaw(f.yaw);
        const vai = t < 0.24 && vivo(opp) && distXZ(f.pos, opp.pos) > 1.25;
        if (vai) f.yaw = yawTo(f.pos, opp.pos);
        f.vel.x = vai ? F.x * a.rush : 0; f.vel.z = vai ? F.z * a.rush : 0;
        if (cravou && t < 0.62 && vivo(opp)) { opp.pos.x = f.pos.x + F.x * 1.05; opp.pos.z = f.pos.z + F.z * 1.05; opp.vel.set(0, 0, 0); }
      });
      tl.add(0.25, () => {
        if (!vivo(opp) || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > a.range) return;
        const r = applyHit(world, f, opp, habil(a, { damage: a.damage[0], knockback: 0.1, hitstun: 0.7, sound: 'bladeHit', scale: 1.4, guardCrush: 10 }));
        if (typeof r !== 'number' || r <= 0) return;
        cravou = true;
        opp.stun(0.7, 'stagger');
        opp.applyBleed(a.bleed, f);
        world.cameraRig.shake(0.2, 0.15);
      });
      tl.add(0.5, () => { if (cravou) f.anim.play('kick_front', { restart: true, duration: 0.36 }); });
      tl.add(0.64, () => {
        if (!cravou || !vivo(opp)) return;
        world.fx.burst(opp.chestPos(), { count: 22, color: 0xa81a1a, speed: 4.5, up: 2, life: 0.5, size: 0.15, gravity: 8 });
        applyHit(world, f, opp, habil(a, { damage: a.damage[1], ignoreInvuln: true, knockback: 6.5, hitstun: 0.7, launch: true, lowLaunch: true, sound: 'bladeHit', scale: 1.6 }));
      });
      tl.end(0.82);
      return { update(dt) { const d = tl.update(dt); if (d || (!cravou && tl.time > 0.46)) { guarda(); return true; } return false; }, cancel: guarda };
    },
  },

  // DUAS GRANADAS (a arte: a cilíndrica de furos e a redonda): a primeira cega quem olha, a segunda vem logo atrás
  duasGranadas: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
      const alcance = vivo(opp) ? Math.min(a.range, distXZ(f.pos, opp.pos)) : a.range * 0.6;
      const guarda = () => { for (const p of ['granada', 'granadaLuz']) f.rig.showProp(p, false); f.rig.showProp('uziR', true); f.rig.showProp('uziL', true); };
      f.rig.showProp('uziR', false); f.rig.showProp('uziL', false); f.rig.showProp('granada', true); f.rig.showProp('granadaLuz', true);
      f.anim.play('throw_l', { restart: true, duration: 0.36 });
      world.audio.play('grenadePin', { volume: 0.8 });
      const joga = (obj, soquete, dist, lado, voo, estoura) => {
        const F = forwardFromYaw(f.yaw), de = mao(f, soquete)();
        const para = f.pos.clone().addScaledVector(F, dist).addScaledVector(V(-F.z, 0, F.x), lado);
        if (world.arena && world.arena.clampPos) world.arena.clampPos(para, 0.3);
        para.y = chao(world, para.x, para.z, f.pos.y) + 0.08;
        obj.scale.setScalar(1.35);
        world.scene.add(obj);
        world.audio.play('swing', { volume: 0.5, pitch: 1.2 });
        let t = 0;
        world.addTicker({
          update(dt) {
            t += dt;
            const u = Math.min(1, t / voo);
            obj.position.lerpVectors(de, para, u).setY(de.y + (para.y - de.y) * u + Math.sin(u * Math.PI) * 1.3);
            obj.rotation.x += dt * 13; obj.rotation.z += dt * 5;
            if (u < 1) return false;
            estoura(para);
            return true;
          },
          dispose() { obj.removeFromParent(); },
        });
      };
      tl.add(0.17, () => {
        f.rig.showProp('granadaLuz', false);
        joga(granadaLuz(), 'handL', Math.max(1.5, alcance - 0.9), 0.5, a.flight, (p) => {
          world.fx.flash(p.clone().setY(p.y + 0.6), { color: 0xffffff, size: 7, life: 0.28 });
          world.fx.ring(p, { color: 0xffffff, radius: 3.4, life: 0.3 });
          world.audio.play('impact', { volume: 1, pitch: 1.7 });
          const o = f.opponent;
          // só cega quem está de olho nela
          if (vivo(o) && !o.isInvulnerable() && distXZ(o.pos, p) < a.sight && Math.cos(o.yaw - yawTo(o.pos, p)) > -0.1) cegar(world, o, a.blind);
          for (const n of world.npcs || []) if (n.alive && n.owner !== f && n.pos && distXZ(n.pos, p) < a.sight * 0.6) n.stunT = Math.max(n.stunT || 0, a.blind);
        });
        f.anim.play('throw_r', { restart: true, duration: 0.36 });
      });
      tl.add(0.36, () => {
        f.rig.showProp('granada', false);
        joga(granadaRedonda(), 'handR', alcance, -0.2, a.flight + 0.12, (p) => {
          world.fx.play('FX_EXPLOSION', p.clone().setY(p.y + 0.4), { color: 0xff8a3a, scale: a.radius });
          world.fx.burst(p, { count: 20, color: 0x4a423a, speed: 6, up: 4, life: 0.7, size: 0.13, gravity: 13 });
          world.audio.play('explosion', { volume: 0.9, pitch: 1.05 });
          world.cameraRig.shake(0.35, 0.25);
          area(world, f, a, p, a.radius, { damage: a.damage, knockback: 5, hitstun: 0.7, launch: true, lowLaunch: true, fire: true, sound: 'heavyPunch', scale: 1.6, guardCrush: 14 });
        });
      });
      tl.end(0.62);
      return { update(dt) { const d = tl.update(dt); if (d) guarda(); return d; }, cancel: guarda };
    },
  },

  // ================================================================ ALEXIA
  // A ESCUTA: gruda no adversário. Cada habilidade, tiro ou especial dele ela ouve: energia e recarga
  grampo: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!vivo(opp)) return null;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.rig.showProp('escuta', true);
      f.anim.play('throw_l', { restart: true, duration: 0.42 });
      const guarda = () => f.rig.showProp('escuta', false);
      tl.add(0.19, () => {
        guarda();
        const obj = escuta(); obj.scale.setScalar(1.5);
        const de = mao(f, 'handL')();
        world.scene.add(obj);
        world.audio.play('knifeThrow', { volume: 0.5, pitch: 1.5 });
        const voo = Math.max(0.16, Math.min(0.5, distXZ(f.pos, opp.pos) / a.speed));
        let t = 0, preso = null, estado = '', luz = 0, usos = -1;
        world.addTicker({
          update(dt) {
            t += dt;
            if (!vivo(opp) || f.state === 'ko') return true;
            if (!preso) {
              const u = Math.min(1, t / voo);
              obj.position.lerpVectors(de, opp.chestPos(), u).y += Math.sin(u * Math.PI) * 0.35;
              obj.rotation.z += dt * 18;
              if (u < 1) return false;
              if (opp.isInvulnerable() || opp.state === 'dodge' || opp.def === undefined) { world.fx.burst(obj.position, { count: 6, color: AMARELO, speed: 2, life: 0.25, size: 0.07 }); return true; }
              const velho = opp.findBuff('grampeado');
              if (velho) velho.time = 0;
              preso = { type: 'grampeado', name: 'GRAMPEADO', time: a.duration, duration: a.duration, owner: f };
              opp.addBuff(preso);
              opp.rig.sockets.back.add(obj);
              obj.position.set(0.04, 0.12, -0.03); obj.rotation.set(0, Math.PI, 0);
              f.notify('NA ESCUTA', true);
              world.audio.play('signalStatic', { volume: 0.35 });
              estado = opp.state; usos = opp.actionNo;
              return false;
            }
            if (preso.time <= 0 || !opp.buffs.includes(preso)) return true;
            luz -= dt;
            if (luz <= 0) { luz = 0.55; obj.userData.luz.visible = !obj.userData.luz.visible; }
            const s = opp.state;
            const novo = AGINDO.has(s) && (s !== estado || opp.actionNo !== usos);
            usos = opp.actionNo;
            if (novo) {
              f.addEnergy(a.gain);
              for (const k in f.cooldowns) if (f.cooldowns[k] > 0 && k !== a.id) f.cooldowns[k] = Math.max(0, f.cooldowns[k] - a.hurry);
              f.notify('OUVI TUDO', true);
              world.fx.ring(opp.chestPos(), { color: AMARELO, radius: 0.7, life: 0.35, vertical: true, yaw: opp.yaw, inner: 0.85 });
              world.audio.play('tick', { volume: 0.5, pitch: 1.6 });
            }
            estado = s;
            return false;
          },
          dispose() { obj.removeFromParent(); },
        });
      });
      tl.end(0.42);
      return { update: (dt) => tl.update(dt), cancel: guarda };
    },
  },

  // O APARELHO DE CHOQUE: entra por baixo da guarda; em quem está grampeado a escuta dá curto e ele trava por mais tempo
  choque: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      if (vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
      f.rig.showProp('choque', true);
      f.anim.play('espia_choque', { restart: true, duration: 0.62 });
      world.audio.play('shock', { volume: 0.4, pitch: 1.5 });
      const guarda = () => { f.rig.showProp('choque', false); f.vel.x = f.vel.z = 0; };
      const ponta = () => f.rig.props.choque.userData.ponta.getWorldPosition(V());
      tl.each((t) => {
        const F = forwardFromYaw(f.yaw);
        const vai = t < 0.24 && (!vivo(opp) || distXZ(f.pos, opp.pos) > 1.2);
        if (vai && vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
        f.vel.x = vai ? F.x * a.rush : 0; f.vel.z = vai ? F.z * a.rush : 0;
        if (Math.random() < 0.5) { const p = ponta(); world.fx.lightning(p, p.clone().add(V((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3)), { color: 0xffe08a, life: 0.06 }); }
      });
      tl.add(0.26, () => {
        if (!vivo(opp) || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > a.range) return;
        const b = opp.findBuff('grampeado');
        const curto = b && b.owner === f;
        const r = applyHit(world, f, opp, habil(a, { damage: Math.round(a.damage * (curto ? a.short : 1)), knockback: 0.3, hitstun: 0.4, unblockable: !!curto, guardCrush: 18, sound: 'shock', scale: 1.5 }));
        if (typeof r !== 'number') return;
        if (curto) { b.time = 0; f.notify('CURTO-CIRCUITO', true); }
        opp.stun(curto ? a.stunShort : a.stun, 'stagger');
        for (let i = 0; i < 5; i++) world.fx.lightning(ponta(), opp.chestPos().add(V((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 0.7)), { color: 0xffd060, life: 0.2 });
        world.cameraRig.shake(0.2, 0.15);
      });
      tl.end(0.62);
      return { update(dt) { const d = tl.update(dt); if (d) guarda(); return d; }, cancel: guarda };
    },
  },

  // A PLANTA BAIXA: ela já sabia onde ele ia pisar. Três marcas no chão, uma depois da outra; a última joga para cima
  plantaBaixa: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
      f.rig.showProp('planta', true);
      f.anim.play('espia_planta', { restart: true, duration: 0.85 });
      world.audio.play('ready', { volume: 0.5, pitch: 1.2 });
      const guarda = () => f.rig.showProp('planta', false);
      tl.add(a.windup, () => {
        const F = forwardFromYaw(f.yaw), L = V(-F.z, 0, F.x);
        const c = vivo(opp) ? V(opp.pos.x, 0, opp.pos.z) : f.pos.clone().addScaledVector(F, 6);
        const v = vivo(opp) ? V(opp.vel.x, 0, opp.vel.z) : V();
        const foge = v.length() > 1.5 ? v.normalize() : L.clone().multiplyScalar(Math.random() < 0.5 ? 1 : -1);
        // onde ele está, para onde ele está indo, e a volta
        const pts = [c.clone(), c.clone().addScaledVector(foge, 2.5), c.clone().addScaledVector(foge, 0.6).addScaledVector(F, -1.4)];
        for (const p of pts) { if (world.arena && world.arena.clampPos) world.arena.clampPos(p, 0.4); p.y = chao(world, p.x, p.z, f.pos.y) + 0.04; }
        const g = new THREE.Group();
        const mat = new THREE.MeshBasicMaterial({ color: AMARELO, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
        const azul = new THREE.MeshBasicMaterial({ color: 0x2f74c8, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
        const marcas = pts.map((p, i) => {
          const m = new THREE.Group();
          m.position.copy(p);
          const deita = (geo, mt) => { const o = new THREE.Mesh(geo, mt); o.rotation.x = -Math.PI / 2; m.add(o); return o; };
          deita(new THREE.CircleGeometry(a.radius, 32), azul);
          deita(new THREE.RingGeometry(a.radius - 0.07, a.radius, 40), mat).position.y = 0.01;
          for (let k = 0; k < 2; k++) deita(new THREE.PlaneGeometry(0.05, a.radius * 0.9), mat).rotation.z = k * Math.PI / 2 + Math.PI / 4;
          for (let k = 0; k <= i; k++) deita(new THREE.PlaneGeometry(0.06, 0.24), mat).position.set((k - i / 2) * 0.14, 0.012, a.radius * 0.72); // 1, 2, 3 riscos
          m.scale.setScalar(0.01);
          g.add(m);
          return m;
        });
        // o caminho tracejado entre elas
        for (let i = 0; i < 2; i++) {
          const A = pts[i], B = pts[i + 1], n = Math.max(2, Math.round(A.distanceTo(B) / 0.42));
          for (let k = 0; k < n; k++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.24), mat); o.position.lerpVectors(A, B, (k + 0.5) / n).y += 0.015; o.rotation.set(-Math.PI / 2, 0, yawTo(A, B)); g.add(o); }
        }
        world.scene.add(g);
        let t = 0, n = 0;
        world.addTicker({
          update(dt) {
            t += dt;
            marcas.forEach((m, i) => m.scale.setScalar(Math.min(1, Math.max(0.01, (t - i * 0.09) * 7))));
            mat.opacity = 0.65 + 0.3 * Math.sin(t * 22);
            while (n < 3 && t >= a.delay + n * a.step) {
              const p = pts[n], ultima = n === 2;
              marcas[n].visible = false;
              world.fx.play('FX_EXPLOSION', p.clone().setY(p.y + 0.35), { color: AMARELO, scale: a.radius * 0.85 });
              world.fx.ring(p, { color: AMARELO, radius: a.radius + 0.4, life: 0.35 });
              world.audio.play('explosion', { volume: 0.55, pitch: 1.35 + n * 0.08 });
              world.cameraRig.shake(0.16, 0.14);
              area(world, f, a, p, a.radius, { damage: a.damage[n], knockback: ultima ? 3 : 1, hitstun: 0.5, launch: ultima, sound: 'heavyPunch', scale: 1.2 });
              n++;
            }
            return n >= 3;
          },
          dispose() { g.removeFromParent(); g.traverse((o) => o.geometry && o.geometry.dispose()); mat.dispose(); azul.dispose(); },
        });
      });
      tl.end(0.85);
      return { update(dt) { const d = tl.update(dt); if (d) guarda(); return d; }, cancel: guarda };
    },
  },

  // O HOLOGRAMA: fica uma Alexia de luz no lugar; quem bater perto dela toma o choque
  holograma: {
    start(f, a, world) {
      const opp = f.opponent;
      const de = f.pos.clone(), yaw = f.yaw;
      const F = forwardFromYaw(vivo(opp) ? yawTo(f.pos, opp.pos) : f.yaw);
      const d = f.moveInputWorld(V()).setY(0);
      if (d.lengthSq() < 0.09) d.set(-F.z, 0, F.x).multiplyScalar(Math.random() < 0.5 ? 1 : -1).addScaledVector(F, -0.4);
      d.normalize();
      const p = de.clone().addScaledVector(d, a.distance);
      if (world.arena && world.arena.clampPos) world.arena.clampPos(p, f.radius ?? 0.5);
      const s = findFreeSpotNear(world.arena, p.x, p.z, { radius: f.radius ?? 0.5, others: opp ? [{ x: opp.pos.x, z: opp.pos.z, r: 1.2 }] : [] });
      if (!s) { f.notify('SEM ESPAÇO'); return null; }
      const para = V(s.x, chao(world, s.x, s.z, de.y), s.z);
      const copia = new HoloCopy(f, world, { mode: 'ghost', pos: de, yaw, life: a.duration, color: AMARELO, opacity: 0.62, fadeIn: 0.05 });
      for (const o of f.espiaCopias || []) o.kill();
      f.espiaCopias = [copia];
      world.fx.burst(f.chestPos(), { count: 18, color: AMARELO, speed: 2.4, life: 0.35, size: 0.1 });
      world.audio.play('blink', { volume: 0.7, pitch: 1.3 });
      if (vivo(opp)) opp.surprised = Math.max(opp.surprised || 0, 0.4);
      let vida = 0, no = opp ? opp.actionNo : 0;
      world.addTicker({
        update(dt) {
          copia.update(dt);
          vida += dt;
          if (!copia.alive) return true;
          const o = f.opponent;
          const bateu = vivo(o) && vida > 0.25 && (o.state === 'attack' || o.state === 'ability' || o.state === 'grab') && o.actionNo !== no && distXZ(o.pos, copia.pos) < a.radius + o.radius;
          if (!bateu) { if (vivo(o) && o.state === 'idle') no = null; return false; }
          for (let i = 0; i < 6; i++) world.fx.lightning(copia.pos.clone().setY(copia.pos.y + 0.4 + Math.random() * 1.3), o.chestPos(), { color: 0xffd060, life: 0.22 });
          area(world, f, a, copia.pos, a.radius, { damage: a.damage, knockback: 0.6, hitstun: 0.5, sound: 'shock', scale: 1.4 });
          if (vivo(o)) { o.stun(a.stun, 'stagger'); o.notify('ERA HOLOGRAMA', true); }
          copia.shatter(AMARELO);
          return true;
        },
        dispose() { copia.kill(); },
      });
      f.anim.play('dodge', { restart: true, duration: a.time });
      let t = 0;
      return {
        update(dt) {
          t += dt;
          const u = Math.min(1, t / a.time);
          f.pos.lerpVectors(de, para, smooth(u));
          f.vel.set(0, 0, 0);
          f.invuln = Math.max(f.invuln || 0, 0.05);
          if (vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
          return u >= 1;
        },
        cancel() {},
      };
    },
  },

  // ================================================================ SAMANTHA
  // FACA NO CABO: a faca presa num cabo de aço. Acertou, crava; o mesmo comando de novo puxa a Sam até o alvo, de pé na frente
  facaNoCabo: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('throw_l', { restart: true, duration: 0.44 });
      tl.add(0.2, () => {
        const ponta = mao(f, 'handL')();
        const fio = cabo(world, mao(f, 'handL'), () => ponta, { garra: false, r: 0.008, color: 0x9fb0a8 });
        fio.sai(1);
        let presa = null, morta = false, t = 0;
        f.fireProjectile({ ...a, type: undefined, origin: 'handL', visual: 'facaSam', sound: 'knifeThrow', hitSound: 'bladeHit', kind: 'ability', count: 1, onHit: { bleed: a.bleed },
          hitFn(w, dono, o) {
            presa = facaSam();
            presa.rotation.x = -Math.PI / 2;
            presa.position.set(0, 0.02, 0.2);
            o.rig.sockets.chest.add(presa);
            f.facaPresa = { alvo: o, ate: w.time + a.window };
            o.notify('A FACA PEGOU', true);
          } });
        const p = world.projectiles.list[world.projectiles.list.length - 1];
        world.addTicker({
          update(dt) {
            t += dt;
            if (!presa) { if (world.projectiles.list.includes(p)) ponta.copy(p.pos); else if (t > 0.05) morta = true; }
            else ponta.copy(f.facaPresa && f.facaPresa.alvo.chestPos ? f.facaPresa.alvo.chestPos() : ponta);
            fio.update();
            return morta || f.state === 'ko' || t > 6 || (presa && (!f.facaPresa || world.time > f.facaPresa.ate || !vivo(f.facaPresa.alvo)));
          },
          dispose() { fio.stop(); if (presa) presa.removeFromParent(); f.facaPresa = null; },
        });
      });
      tl.end(0.44);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
    recast(f, a, world) {
      const q = f.facaPresa;
      if (!q || !vivo(q.alvo) || world.time > q.ate) return null;
      const o = q.alvo, de = f.pos.clone();
      q.ate = world.time + 1;
      const tempo = Math.max(0.16, Math.min(0.42, distXZ(de, o.pos) / 26));
      let t = 0, chutou = false;
      f.yaw = yawTo(f.pos, o.pos);
      f.anim.play('espia_puxada', { restart: true, duration: tempo });
      world.audio.play('chainPull', { volume: 0.7, pitch: 1.6 });
      return {
        update(dt) {
          t += dt;
          const u = Math.min(1, t / tempo);
          if (!chutou) {
            const F = forwardFromYaw(yawTo(de, o.pos));
            f.pos.set(de.x + (o.pos.x - F.x * 1.15 - de.x) * u, de.y + (o.pos.y - de.y) * u + Math.sin(u * Math.PI) * 0.7, de.z + (o.pos.z - F.z * 1.15 - de.z) * u);
            f.vel.set(0, 0, 0);
            f.invuln = Math.max(f.invuln || 0, 0.05);
            if (u >= 1) {
              chutou = true;
              f.anim.play('kick_front', { restart: true, duration: 0.4, blend: 0.03 }); f.anim.time = 0.16;
              if (vivo(o) && !o.isInvulnerable()) applyHit(world, f, o, habil(a, { damage: a.kick, knockback: 6.5, hitstun: 0.7, launch: true, lowLaunch: true, sound: 'kick', scale: 1.7, guardCrush: 16 }));
              world.cameraRig.shake(0.25, 0.16);
              f.facaPresa = null;
            }
          }
          return t >= tempo + 0.3;
        },
        cancel() { f.facaPresa = null; },
      };
    },
  },

  // CHAVE DE PERNA: não dá para defender. Sobe, fecha as pernas no pescoço, gira e leva os dois ao chão
  chaveDePerna: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      let pegou = false;
      if (vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('tech_roll', { restart: true, duration: a.windup });
      world.audio.play('dash', { volume: 0.6 });
      const T = a.windup;
      tl.each((t) => {
        const F = forwardFromYaw(f.yaw);
        const vai = t < T && vivo(opp) && distXZ(f.pos, opp.pos) > 0.9;
        if (vai) f.yaw = yawTo(f.pos, opp.pos);
        f.vel.x = vai ? F.x * a.rush : 0; f.vel.z = vai ? F.z * a.rush : 0;
        if (pegou && t < T + 0.72 && vivo(opp)) {
          opp.pos.set(f.pos.x + F.x * 0.5, f.pos.y, f.pos.z + F.z * 0.5);
          opp.vel.set(0, 0, 0);
          opp.yaw = yawTo(opp.pos, f.pos);
          f.invuln = Math.max(f.invuln || 0, 0.05);
        }
      });
      tl.add(T, () => {
        if (!vivo(opp) || opp.isInvulnerable() || opp.state === 'dodge' || !opp.onGround || distXZ(f.pos, opp.pos) - opp.radius > a.range) { f.notify('ERROU', true); return; }
        pegou = true;
        opp.stun(0.95, 'stagger');
        f.anim.play('espia_tesoura', { restart: true, duration: 1.05, blend: 0.05 });
        world.audio.play('swing', { volume: 0.8, pitch: 0.8 });
      });
      for (const [i, at] of [0.3, 0.46].entries()) tl.add(T + at, () => {
        if (!pegou || !vivo(opp)) return;
        applyHit(world, f, opp, habil(a, { damage: a.squeeze, reaction: false, ignoreInvuln: true, unblockable: true, sound: i ? 'heavyPunch' : 'punch', scale: 0.9 }));
        if (opp.drainEnergy) opp.drainEnergy(a.drain);
      });
      tl.add(T + 0.74, () => {
        if (!pegou || !vivo(opp)) return;
        const F = forwardFromYaw(f.yaw);
        applyHit(world, f, opp, habil(a, { damage: a.damage, ignoreInvuln: true, unblockable: true, knockback: 1.6, hitstun: 0.8, launch: true, spike: true, sound: 'heavyPunch', scale: 1.9, dir: F.clone() }));
        world.fx.play('FX_GROUND_SMASH', opp.pos, { scale: 1 });
        world.cameraRig.shake(0.45, 0.28);
      });
      tl.end(T + 1.05);
      return { update(dt) { const d = tl.update(dt); return d || (!pegou && tl.time > T + 0.3); }, cancel() {} };
    },
  },

  // O PLANO: três passos na ordem (golpe, tiro, habilidade). Cumprido, devolve a energia e fecha com dano
  oPlano: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('espia_sinal', { restart: true, duration: 0.6 });
      tl.add(0.24, () => {
        const old = f.findBuff('oPlano');
        if (old) old.time = 0;
        f.addBuff({ type: 'oPlano', name: PASSOS[0][1], time: a.duration, duration: a.duration, passo: 0, ficha: a });
        f.notify('1. GOLPE  2. TIRO  3. HABILIDADE', true);
        world.audio.play('ready', { volume: 0.5 });
        world.fx.ring(V(f.pos.x, f.pos.y + 0.06, f.pos.z), { color: VERDE, radius: 1.3, life: 0.45 });
      });
      tl.end(0.6);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};
const PASSOS = [['melee', 'PLANO: 1. GOLPE'], ['ranged', 'PLANO: 2. TIRO'], ['ability', 'PLANO: 3. HABILIDADE']];

// a faca voando e as granadas (projectiles.js)
export const ESPIAS_VISUALS = {
  facaSam() { const g = new THREE.Group(), o = facaSam(); o.rotation.x = -Math.PI / 2; o.scale.setScalar(1.25); g.add(o); return g; },
};

export const ESPIAS_PASSIVES = {
  // À QUEIMA-ROUPA: as armas curtas rendem de perto; e nos finalizadores com `queima` as duas disparam encostadas
  queimaRoupa: {
    damageMod: ({ attacker, victim, kind, passive }) => (kind === 'ranged' && victim.pos && distXZ(attacker.pos, victim.pos) <= passive.near ? passive.mult : 1),
    onMeleeHit({ attacker, strike, world }) { if (strike && strike.queima) clarao(attacker, world); },
  },
  // NUNCA SOZINHA (Clarissa): com uma amiga em campo, o que ela leva dói menos
  nuncaSozinha: { damageTakenMod: ({ victim, kind, passive }) => (kind !== 'status' && amigaEmCampo(victim) ? passive.mult : 1) },
  // POR ELAS (Calamidade): quanto menos vida, mais ela bate
  porElas: { damageMod: ({ attacker, passive }) => 1 + passive.max * Math.min(1, Math.max(0, (passive.from - attacker.health / attacker.maxHealth) / passive.from)) },
  // NA ESCUTA (Alexia): quem está grampeado leva mais das habilidades dela
  naEscuta: {
    damageMod: ({ attacker, victim, kind, passive }) => { const b = kind === 'ability' && victim.findBuff && victim.findBuff('grampeado'); return b && b.owner === attacker ? passive.mult : 1; },
    // o fim do combo é com o aparelho de choque: ele aparece na mão só nesse golpe
    tick(f) { const on = f.state === 'attack' && !!(f.combo && f.combo.strike && f.combo.strike.faisca); if (on !== !!f.faiscando) { f.faiscando = on; f.rig.showProp('choque', on); } },
    onMeleeHit({ attacker, victim, strike, world }) {
      if (!strike || !strike.faisca || !attacker.rig.props.choque) return;
      const p = attacker.rig.props.choque.userData.ponta.getWorldPosition(V());
      for (let i = 0; i < 4; i++) world.fx.lightning(p, victim.chestPos().add(V((Math.random() - 0.5) * 0.6, (Math.random() - 0.5), (Math.random() - 0.5) * 0.6)), { color: 0xffd060, life: 0.18 });
    },
  },
  // O PLANO (Samantha): conta os passos
  planoAndando: {
    onHitDealt({ attacker, victim, kind, world, o }) {
      const b = attacker.findBuff && attacker.findBuff('oPlano');
      if (!b || o.doPlano || PASSOS[b.passo][0] !== kind) return;
      b.passo++;
      if (b.passo < 3) { b.name = PASSOS[b.passo][1]; world.audio.play('tick', { volume: 0.6, pitch: 1 + b.passo * 0.3 }); attacker.notify(b.name, true); return; }
      const a = b.ficha;
      b.passo = 0; b.time = 0;
      attacker.addEnergy(a.refund);
      attacker.notify('COMO PLANEJADO', true);
      world.after(0.12, () => {
        if (!vivo(victim)) return;
        applyHit(world, attacker, victim, habil(a, { damage: a.damage, ignoreInvuln: true, unblockable: true, knockback: 2, hitstun: 0.6, sound: 'slashFinal', scale: 1.8, doPlano: true }));
        world.fx.burst(victim.chestPos(), { count: 24, color: VERDE, speed: 5, life: 0.45, size: 0.14 });
      });
    },
  },
};

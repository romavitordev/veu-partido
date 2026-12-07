import * as THREE from 'three';
import { buildGamba } from '../models/gamba.js';
import { buildDin } from '../models/din.js';
import { buildLupi } from '../models/lupi.js';
import { applyHit } from './damage.js';

// O COMPANHEIRO QUE LUTA JUNTO (pedido do dono, 2026-11-12: "o pet não atacará em todos os ataques, mas irá
// acompanhá-la, às vezes subindo no seu ombro, às vezes andando ao seu lado, e combaterão juntos").
// Gambá (Artemis), Din (Maedb), Lupi (Mia): def.companion = { kind, ground?, scared?, ... }.
//
// 2026-12-07 (pedido do dono: "eles devem andar diferente do dono e não imitando o movimento, parecem estar presos ao
// personagem"): o bicho NÃO fica mais pendurado no rig do lutador. Ele vive no MUNDO, com posição, rumo e velocidade
// próprios, e SEGUE a dona como um animal: corre até um lugar ao lado dela com atraso, faz curva (vira com velocidade
// limitada), freia ao chegar, o passo vem da velocidade DELE. Com a dona parada, faz coisas de bicho sozinho (fareja em
// volta, encara o inimigo, troca de lado). Só no OMBRO (o Gambá) ele acompanha o corpo dela.
//   ombro  — encolhido no ombro esquerdo
//   chão   — segue a dona no chão (vagando quando ela está parada)
//   pulo   — salto em arco entre o ombro e o chão
//   bote   — salta no alvo, morde (dano pequeno + sangramento) e volta para o chão
//   bolso  — escondido no bolso do macacão (cânone: o Gambá se esconde quando há perigo)
// def.ground: um CÃO (o Din, o Lupi) — fica sempre no chão (não sobe no ombro nem some no bolso); no perigo, o Din
// encara o inimigo na frente dela e o Lupi (def.scared, medroso) corre para TRÁS da dona e se encolhe.
const KINDS = { gamba: buildGamba, din: buildDin, lupi: buildLupi };
const SIDE_SPOT = new THREE.Vector3(0.8, 0, 0.1); // ao lado esquerdo da dona (local: frente +Z, esquerda +X)
const DANGER = new Set(['ko', 'downed', 'grabbed', 'pulled', 'stun']);
const UP = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();

// ponto no espaço local da dona → mundo
function toWorld(f, x, z, out = new THREE.Vector3()) {
  return out.set(x, 0, z).applyAxisAngle(UP, f.yaw).add(f.pos).setY(f.pos.y);
}

export function updateCompanion(f, dt) {
  let c = f.companion;
  const def = f.def.companion;
  // a forma nova não tem o bicho (a Maedb Assombração) ou trocou de bicho: tira o atual do mundo
  if (c && (!def || def.kind !== c.def.kind)) { removeCompanion(f); c = null; }
  if (!def || !f.rig || !f.rig.root) return;
  if (!c) {
    const build = KINDS[def.kind];
    if (!build) return;
    const m = build();
    const holder = new THREE.Group(); // fica no mundo; esconde junto com a dona (furtiva, fora de cena)
    holder.add(m.root);
    f.world.scene.add(holder);
    c = f.companion = {
      def, m, holder, mode: def.ground ? 'chão' : 'ombro', t: 0, next: 4 + Math.random() * 4, cd: 0,
      hop: null, bite: null,
      // movimento próprio (só no chão)
      speed: 0, heading: f.yaw, side: 1, wander: null, wanderT: 2 + Math.random() * 3, idleLook: 0,
      leap: (victim, o) => startBite(f, c, victim, o),
    };
    if (def.ground) m.root.position.copy(toWorld(f, SIDE_SPOT.x, SIDE_SPOT.z));
    else m.root.position.copy(shoulderWorld(f));
    m.root.rotation.set(0, f.yaw, 0);
  }
  c.holder.visible = !!(f.rig.root.visible && f.visible !== false);
  c.m.root.scale.copy(f.rig.root.scale);
  tick(f, c, dt);
}

export function removeCompanion(f) {
  const c = f.companion;
  if (!c) return;
  if (c.holder.parent) c.holder.parent.remove(c.holder);
  if (c.m.dispose) c.m.dispose();
  f.companion = null;
}

// o ombro esquerdo no mundo (um pouco acima, para ele sentar em cima)
function shoulderWorld(f) {
  const j = f.rig.joints && (f.rig.joints.sL || f.rig.joints.chest);
  if (!j) return toWorld(f, 0.2, 0).setY(f.pos.y + 1.5);
  j.getWorldPosition(_w);
  _w.y += 0.06;
  return _w.clone();
}

function hopTo(c, to, time = 0.38, height = 0.45, then = null) {
  c.hop = { from: c.m.root.position.clone(), to, t: 0, time, height, then };
}

function startBite(f, c, victim, o = {}) {
  if (!victim || victim.state === 'ko' || c.bite || c.mode === 'bolso') return false;
  c.bite = { victim, t: 0, from: c.m.root.position.clone(), damage: o.damage ?? c.def.damage ?? 14, bleed: o.bleed ?? c.def.bleed, stun: o.stun || 0, label: o.label, herd: o.herd || 0, element: o.element || c.def.element || 'sangue' };
  c.hop = null;
  c.wander = null;
  c.mode = 'bote';
  f.world.audio.play('swing', { pitch: 2.2, volume: 0.45 });
  return true;
}

// vira o rumo devagar (o bicho faz curva; não gira no lugar como a dona)
function turnTo(c, yaw, rate, dt) {
  let d = yaw - c.heading;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  const step = rate * dt;
  c.heading += Math.abs(d) <= step ? d : Math.sign(d) * step;
  c.heading = Math.atan2(Math.sin(c.heading), Math.cos(c.heading));
  return Math.abs(d);
}

// para onde o bicho quer ir agora (mundo) e a que velocidade máxima
function groundGoal(f, c, danger, dt) {
  const opp = f.opponent;
  const moving = Math.hypot(f.vel.x, f.vel.z) > 0.6;
  // Lupi com medo: atrás da dona, do lado oposto ao inimigo
  if (c.def.scared && (danger || (opp && opp.state !== 'ko' && distXZ(opp.pos, f.pos) < 2.6 && opp.state === 'attack'))) {
    const away = opp ? _v.set(f.pos.x - opp.pos.x, 0, f.pos.z - opp.pos.z) : _v.set(-Math.sin(f.yaw), 0, -Math.cos(f.yaw));
    if (away.lengthSq() < 1e-4) away.set(-Math.sin(f.yaw), 0, -Math.cos(f.yaw));
    away.normalize();
    c.wander = null;
    return { goal: new THREE.Vector3(f.pos.x + away.x * 1.0 + away.z * 0.3 * c.side, f.pos.y, f.pos.z + away.z * 1.0 - away.x * 0.3 * c.side), max: 9, look: null };
  }
  // dona andando: segue ao lado dela, um pouco atrás (atraso natural de quem vem correndo)
  if (moving) {
    c.wander = null;
    c.wanderT = 1.5 + Math.random() * 2.5;
    return { goal: toWorld(f, SIDE_SPOT.x * c.side, -0.25), max: Math.max(6, (f.moveSpeed || 6) * 1.25), look: null };
  }
  // dona parada: o bicho vive a vida dele
  c.wanderT -= dt;
  if (!c.wander && c.wanderT <= 0) {
    const r = Math.random();
    if (r < 0.3) c.side = -c.side; // troca de lado
    if (r < 0.7) {
      // fareja um ponto perto dela (nunca entre ela e o inimigo)
      const ang = f.yaw + Math.PI * (0.35 + Math.random() * 0.9) * (Math.random() < 0.5 ? 1 : -1);
      const dist = 1.0 + Math.random() * 1.2;
      c.wander = { pos: new THREE.Vector3(f.pos.x + Math.sin(ang) * dist, f.pos.y, f.pos.z + Math.cos(ang) * dist), sniff: 0.8 + Math.random() * 1.2 };
    } else c.wander = null;
    c.idleLook = 1.2 + Math.random() * 1.5; // e depois encara o inimigo por um tempo
    c.wanderT = 2.5 + Math.random() * 3.5;
  }
  if (c.wander) {
    if (distXZ(c.m.root.position, c.wander.pos) < 0.2) {
      c.wander.sniff -= dt;
      if (c.wander.sniff <= 0) c.wander = null;
      return { goal: null, max: 0, look: null, sniff: true };
    }
    return { goal: c.wander.pos, max: 2.6, look: null };
  }
  // o cão de pastoreio (Din) e o Gambá ficam de olho no inimigo
  const look = opp && opp.state !== 'ko' && c.idleLook > 0 ? Math.atan2(opp.pos.x - c.m.root.position.x, opp.pos.z - c.m.root.position.z) : null;
  c.idleLook -= dt;
  return { goal: toWorld(f, SIDE_SPOT.x * c.side, SIDE_SPOT.z), max: 3.5, look };
}

function distXZ(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }

// anda no chão por conta própria: acelera, freia ao chegar, faz curva e o passo segue a velocidade dele
function walkGround(f, c, danger, dt) {
  const root = c.m.root;
  const g = groundGoal(f, c, danger, dt);
  const far = distXZ(root.position, f.pos);
  // ficou muito para trás (teleporte, Déjà Vu, troca de sala): reaparece ao lado dela num pulo
  if (far > 14 || Math.abs(root.position.y - f.pos.y) > 2.5) {
    root.position.copy(toWorld(f, SIDE_SPOT.x * c.side, SIDE_SPOT.z));
    c.heading = f.yaw;
    c.speed = 0;
    f.world.fx.burst(root.position.clone().setY(f.pos.y + 0.3), { count: 8, color: 0x8c8a88, speed: 1.2, life: 0.4, size: 0.12, kind: 'smoke' });
    return { gait: 0 };
  }
  let want = 0;
  if (g.goal) {
    _v.set(g.goal.x - root.position.x, 0, g.goal.z - root.position.z);
    const d = _v.length();
    if (d > 0.18) {
      // corre mais quando ficou longe; freia ao chegar (arrive)
      const max = g.max * (far > 4 ? 1.5 : 1);
      want = Math.min(max, d * 3.2);
      const err = turnTo(c, Math.atan2(_v.x, _v.z), 7.5, dt);
      if (err > 1.4) want *= 0.35; // muito torto: vira primeiro
    }
  }
  if (want === 0 && g.look != null) turnTo(c, g.look, 4, dt);
  // acelera/freia com inércia
  const acc = want > c.speed ? 18 : 22;
  c.speed += Math.sign(want - c.speed) * Math.min(Math.abs(want - c.speed), acc * dt);
  root.position.x += Math.sin(c.heading) * c.speed * dt;
  root.position.z += Math.cos(c.heading) * c.speed * dt;
  // não entra no corpo da dona
  _v.set(root.position.x - f.pos.x, 0, root.position.z - f.pos.z);
  const dd = _v.length();
  const minD = 0.55 * (f.size || 1);
  if (dd < minD && dd > 1e-4) root.position.addScaledVector(_v.multiplyScalar(1 / dd), minD - dd);
  // altura: segue o chão em que a dona pisa (no pulo dela ele fica no chão)
  if (f.onGround) root.position.y += (f.pos.y - root.position.y) * Math.min(1, dt * 12);
  root.rotation.set(0, c.heading, 0);
  return { gait: Math.min(1, c.speed / 7), sniff: g.sniff };
}

function tick(f, c, dt) {
  const { m } = c;
  const root = m.root;
  c.t += dt;
  c.cd = Math.max(0, c.cd - dt);
  const danger = DANGER.has(f.state);
  if (c.def.ground) {
    if (danger && c.hop) c.hop = null;
  } else if (danger && c.mode !== 'bolso') {
    c.mode = 'bolso';
    c.hop = null;
    c.bite = null;
    root.visible = false;
    if (f.state !== 'ko') f.world.fx.burst(f.chestPos(), { count: 5, color: 0x8c8a88, speed: 1, life: 0.3, size: 0.06 });
  }
  if (c.mode === 'bolso') {
    if (danger) return;
    c.next = Math.min(c.next, 0.6);
    c.next -= dt;
    if (c.next > 0) return;
    root.visible = true;
    root.position.copy(shoulderWorld(f));
    c.mode = 'ombro';
    c.next = 5 + Math.random() * 5;
  }

  let gait = 0, crouch = 0, open = 0;
  if (c.bite) {
    // BOTE: arco até o peito do alvo, morde, volta para o chão ao lado dela
    const b = c.bite;
    b.t += dt;
    const v = b.victim;
    const go = 0.32;
    if (!b.done) {
      const target = v.chestPos();
      const k = Math.min(1, b.t / go);
      root.position.lerpVectors(b.from, target, k);
      root.position.y += Math.sin(k * Math.PI) * 0.5;
      c.heading = Math.atan2(target.x - b.from.x, target.z - b.from.z);
      root.rotation.set(0, c.heading, 0);
      open = k;
      gait = 1;
      if (k >= 1) {
        b.done = true;
        b.t = 0;
        b.at = root.position.clone();
        if (v.state !== 'ko' && !v.isInvulnerable()) {
          // damage 0: só a mordida de cena (o especial já reparte o dano dele)
          const res = b.damage <= 0 ? 1 : applyHit(f.world, f, v, { damage: b.damage, kind: 'ability', element: b.element, knockback: 0.2, hitstun: 0.25 + b.stun, sound: 'bladeHit', color: 0xc01828, scale: 0.7, dir: _v.subVectors(v.pos, f.pos).setY(0).normalize().clone() });
          if (typeof res === 'number' && res > 0) {
            if (b.bleed && v.state !== 'ko') v.applyBleed(b.bleed, f);
            if (b.stun && v.state !== 'ko') v.stun(b.stun, 'stagger');
            v.notify(b.label || 'MORDIDA DO GAMBÁ', true);
            // PASTOREIO (o Din): arrasta o alvo até a frente da dona
            if (b.herd && v.state !== 'ko' && v.pullTo) {
              const dir = _v.subVectors(v.pos, f.pos).setY(0);
              const d = dir.length();
              if (d > b.herd + 0.4) {
                dir.multiplyScalar(1 / d);
                v.pullTo(new THREE.Vector3(f.pos.x + dir.x * b.herd, v.pos.y, f.pos.z + dir.z * b.herd), { time: 0.35, after: 0.45 });
              }
            }
            f.world.fx.burst(v.chestPos(), { count: 8, color: 0xc01828, speed: 1.8, life: 0.4, size: 0.08, gravity: 4 });
          }
        }
      }
    } else {
      // fica pendurado um instante e cai no chão perto do alvo; depois volta andando sozinho
      const back = 0.36;
      if (b.t < 0.12) { open = 1; root.position.copy(b.at); }
      else {
        const k = Math.min(1, (b.t - 0.12) / back);
        // cai do lado do alvo que dá para a dona
        if (!b.landAt) b.landAt = new THREE.Vector3(v.pos.x, f.pos.y, v.pos.z).addScaledVector(_w.subVectors(f.pos, v.pos).setY(0).normalize(), 0.9);
        const landAt = b.landAt;
        root.position.lerpVectors(b.at, landAt, k);
        root.position.y += Math.sin(k * Math.PI) * 0.4;
        gait = 1;
        if (k >= 1) {
          c.bite = null;
          c.mode = 'chão';
          c.next = 3 + Math.random() * 4;
          c.speed = 3;
          root.position.y = f.pos.y;
        }
      }
    }
  } else if (c.hop) {
    const h = c.hop;
    h.t += dt;
    const k = Math.min(1, h.t / h.time);
    const to = typeof h.to === 'function' ? h.to() : h.to;
    root.position.lerpVectors(h.from, to, k);
    root.position.y += Math.sin(k * Math.PI) * h.height;
    c.heading = Math.atan2(to.x - h.from.x, to.z - h.from.z);
    root.rotation.set(0, c.heading, 0);
    gait = 0.6;
    if (k >= 1) { c.hop = null; if (h.then) h.then(); }
  } else if (c.mode === 'ombro') {
    root.position.copy(shoulderWorld(f));
    c.heading = f.yaw;
    root.rotation.set(0, f.yaw, 0);
    c.speed = 0;
    crouch = 1;
  } else if (c.mode === 'chão') {
    const w = walkGround(f, c, danger, dt);
    gait = w.gait;
    if (w.sniff) crouch = 0.5; // focinho no chão
  }

  // troca de lugar sozinho (ombro ↔ chão), só com ela calma
  if (!c.def.ground && !c.bite && !c.hop && (c.mode === 'ombro' || c.mode === 'chão')) {
    c.next -= dt;
    const calm = f.state === 'idle';
    if (c.next <= 0 && calm && f.onGround) {
      if (c.mode === 'ombro') { c.mode = 'pulo'; hopTo(c, toWorld(f, SIDE_SPOT.x * c.side, SIDE_SPOT.z), 0.4, 0.3, () => { c.mode = 'chão'; c.speed = 0; }); }
      else if (distXZ(root.position, f.pos) < 2) { c.mode = 'pulo'; hopTo(c, () => shoulderWorld(f), 0.38, 0.35, () => { c.mode = 'ombro'; }); }
      c.next = 6 + Math.random() * 7;
    }
  }
  // o LATIDO (o Lupi, a habilidade "Lupi, Late!"): corre para a frente dela, de boca aberta e sem medo nenhum
  if (c.barkT > 0) {
    c.barkT -= dt;
    open = 1;
    crouch = 0;
    const spot = toWorld(f, 0.2, 0.9);
    root.position.lerp(spot, Math.min(1, dt * 10));
    c.heading = f.yaw;
    root.rotation.set(0, f.yaw, 0);
    c.wander = null;
  }
  // def.scared (o Lupi, medroso com o paranormal): com a dona em perigo, ele se encolhe e deita as orelhas
  if (c.def.scared && danger && !c.bite && !(c.barkT > 0)) crouch = 1;
  m.update(dt, { gait, crouch, open });
}

// a passiva do companheiro (passives.js → companionAttack): nem todo golpe — uma chance por golpe físico que acerta,
// com um intervalo mínimo entre os botes
export function companionStrike(f, victim, passive) {
  const c = f.companion;
  if (!c || c.cd > 0 || c.bite || c.mode === 'bolso') return;
  if (Math.random() > (passive.chance ?? 0.3)) return;
  if (startBite(f, c, victim)) c.cd = passive.interval ?? 6;
}

// novo round / volta da tela de pausa: de volta ao lugar dele
export function resetCompanion(f) {
  const c = f.companion;
  if (!c) return;
  c.mode = c.def.ground ? 'chão' : 'ombro';
  c.hop = null;
  c.bite = null;
  c.wander = null;
  c.cd = 2;
  c.speed = 0;
  c.heading = f.yaw;
  c.m.root.position.copy(c.def.ground ? toWorld(f, SIDE_SPOT.x * c.side, SIDE_SPOT.z) : shoulderWorld(f));
  c.next = 4 + Math.random() * 4;
  c.m.root.visible = true;
}

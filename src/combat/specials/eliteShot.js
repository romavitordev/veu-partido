import * as THREE from 'three';
import { yawTo, distXZ, clamp, lerp, smooth } from '../../core/util.js';
import { COMBAT } from '../../config/combat.js';
import { applyHit, npcDamage } from '../damage.js';
import { isSpotFree } from '../positioning.js';
import { trySpecialBlock } from './common.js';

// SOLO DO ABUTRE (Arthur, Calamidade). Refeito em 2026-12-25 (dono: "outra animação e modelo que deveriam melhorar é a do especial
// do Arthur Cervero. Tanto a animação, ângulo, cena, quanto o modelo da sniper"). O guitarrista de um braço só:
//   0,00 SACA o rifle da capa da guitarra e some na fumaça (Treinado em Furtividade);
//   0,72 do ALTO, o alvo sozinho procurando: a sombra de um abutre passa por cima dele;
//   1,60 RENTE AO CHÃO, longe: o bipé abre na terra, ele deitado, os olhos abrem e o Rebirth corre pelo cano (raios e caveiras);
//   2,70 PELA LUNETA: a respiração assenta em três notas de guitarra;
//   3,85 O TIRO é a última nota: a câmera voa atrás da bala (Mira de Elite) e o Golpe de Sorte atravessa o alvo;
//   5,20 ele sai da fumaça de onde sumiu, o rifle no ombro. A posição na luta não muda.
// sp.damage (padrão COMBAT.specialDamage), sp.color (o verde do Rebirth), sp.critMult (o crítico), sp.showProp/hideProp.
// OUTRO LADO: nas salas de bichos o adversário fica escondido (lurking) — o Solo do Abutre vai no BICHO da mira (ou o
// mais perto), com a cena inteira (dono, 2026-11-19: "A sniper de arthur agora nao está funcionando nem o especial")
function mobTarget(f, range) {
  const ok = (n) => n && n.alive !== false && !n.isCloset && n.pos && n.state !== 'die' && distXZ(f.pos, n.pos) <= range;
  const aim = f.aimYaw != null ? f.aimTarget(range) : null;
  if (aim && !aim.def && ok(aim)) return aim;
  return f.world.hostileNpcs(f).filter(ok).sort((a, b) => distXZ(f.pos, a.pos) - distXZ(f.pos, b.pos))[0] || null;
}
function targetOf(f, sp) {
  const opp = f.opponent;
  if (opp && opp.state !== 'ko' && opp.visible && !opp.lurking && distXZ(f.pos, opp.pos) <= (sp.range ?? 40)) return opp;
  return mobTarget(f, sp.range ?? 40);
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const chestOf = (o) => (o.chestPos ? o.chestPos() : V(o.pos.x, (o.pos.y || 0) + (o.height || 1.8) * 0.6, o.pos.z));

// de onde ele atira: longe, no mesmo nível do alvo e com a linha de tiro limpa; sem lugar assim, atira de onde está
function nest(world, f, opp) {
  const arena = world.arena;
  const now = distXZ(f.pos, opp.pos);
  const base = yawTo(opp.pos, f.pos);
  const level = (x, z) => !arena.terrain || Math.abs(arena.terrain.heightAt(x, z) - (opp.pos.y || 0)) < 0.35;
  for (const r of [14, 12, 10, 8.5, 7]) {
    if (r <= now + 0.5) break;
    for (const a of [0, 0.3, -0.3, 0.65, -0.65, 1.05, -1.05, 1.5, -1.5]) {
      const sx = Math.sin(base + a), sz = Math.cos(base + a);
      let ok = isSpotFree(arena, opp.pos.x + sx * r, opp.pos.z + sz * r, 0.7);
      for (let d = 1.4; ok && d <= r; d += 0.7) ok = level(opp.pos.x + sx * d, opp.pos.z + sz * d) && isSpotFree(arena, opp.pos.x + sx * d, opp.pos.z + sz * d, 0.12);
      if (ok) return V(opp.pos.x + sx * r, opp.pos.y || 0, opp.pos.z + sz * r);
    }
  }
  return f.pos.clone();
}

// a LUNETA: um quadro inteiro por cima da imagem (serve para qualquer tela, inclusive a dividida)
function scopeOverlay(color) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uHold: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0); gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform vec3 uColor; uniform float uHold;
      float ln(float d, float w){ return 1.0 - smoothstep(w, w + 0.0035, abs(d)); }
      void main(){
        float r = length(vP);
        float fora = smoothstep(0.86, 0.872, r);
        float borda = smoothstep(0.5, 0.86, r) * 0.8;
        float a = max(fora, borda); vec3 c = vec3(0.004, 0.012, 0.009);
        float gap = mix(0.16, 0.035, uHold);
        float cruz = max(ln(vP.x, 0.0012) * step(gap, abs(vP.y)), ln(vP.y, 0.0012) * step(gap, abs(vP.x)));
        float grossa = max(ln(vP.x, 0.006) * step(0.42, abs(vP.y)), ln(vP.y, 0.006) * step(0.42, abs(vP.x)));
        vec2 q = abs(fract(vP * 12.5 + 0.5) - 0.5) / 12.5;
        float tique = max(ln(q.y, 0.001) * step(abs(vP.x), 0.013) * step(0.05, abs(vP.y)), ln(q.x, 0.001) * step(abs(vP.y), 0.013) * step(0.05, abs(vP.x))) * step(max(abs(vP.x), abs(vP.y)), 0.41);
        float tinta = max(max(cruz, grossa), tique) * (1.0 - fora);
        c = mix(c, vec3(0.0), tinta); a = max(a, tinta * 0.92);
        float ponto = 1.0 - smoothstep(0.007, 0.011, r);
        float aro = ln(r - gap * 1.35, 0.0022) * uHold;
        float luz = max(ponto, aro);
        c = mix(c, uColor, luz); a = max(a, luz);
        gl_FragColor = vec4(c, a);
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  m.frustumCulled = false;
  m.renderOrder = 9999;
  return m;
}

// a SOMBRA do abutre no chão: as asas abertas com as penas da ponta separadas, a cauda curta
function vultureShadow() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.62); // bico
  s.quadraticCurveTo(0.13, 0.5, 0.12, 0.34);
  s.quadraticCurveTo(0.6, 0.52, 1.25, 0.42);
  for (const [x, y, bx, by] of [[2.05, 0.5, 1.5, 0.3], [2.2, 0.26, 1.5, 0.18], [2.2, 0.02, 1.45, 0.06], [2.08, -0.2, 1.36, -0.04], [1.86, -0.38, 1.2, -0.12]]) { s.lineTo(x, y); s.lineTo(bx, by); }
  s.quadraticCurveTo(0.6, -0.3, 0.2, -0.22);
  s.lineTo(0.3, -0.72);
  s.lineTo(0, -0.62);
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0x0b0a0c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  for (const l of [1, -1]) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 5), mat);
    m.rotation.x = -Math.PI / 2;
    const asa = new THREE.Group();
    asa.add(m);
    asa.scale.x = l;
    g.add(asa);
  }
  g.userData.mat = mat;
  return g;
}

const CUT = { sombra: 0.72, chao: 1.6, luneta: 2.7, tiro: 3.85, bala: 4.02, acerto: 4.4, volta: 5.2, fim: 6.15 };
const NOTAS = [[2.85, 196], [3.18, 233], [3.51, 294]]; // sol, si bemol, ré: a última é o tiro

export const eliteShot = {
  telegraph: () => ({ time: 0.8, anim: 'sniper_kneel', animDuration: 0.5, mark: 'laser' }),
  canStart(f, sp) {
    return !!targetOf(f, sp);
  },

  start(f, sp, world) {
    const opp = targetOf(f, sp);
    if (!opp) return { update: () => true, cancel() {} };
    const mob = !opp.def; // um bicho (npcs.js), não um lutador
    if (!mob && trySpecialBlock(world, f, opp, sp)) return { update: () => true, cancel() {} };
    const color = sp.color ?? 0x3aff6a;
    const { rig } = f;
    const gun = rig.props[sp.showProp];
    const show = (v) => {
      if (gun) rig.showProp(sp.showProp, v);
      if (sp.hideProp && rig.props[sp.hideProp]) rig.showProp(sp.hideProp, !v);
    };
    const eyes = rig.props.eyes ? rig.props.eyes.visible : null;
    const ud = (gun && gun.userData) || {};
    const local = (n) => (n && n.parent ? n.getWorldPosition(V()) : f.chestPos());
    const muzzle = () => local(ud.muzzle || rig.muzzle);
    const head = () => (rig.joints.hd ? rig.joints.hd.getWorldPosition(V()) : f.chestPos()).add(V(0, 0.08, 0));

    world.beginCinematic(f, mob ? null : opp);
    // menos brilho que o cinema comum: nos closes, a camisa branca dele estourava no sol do Sertão
    if (world.cinematic) world.cinematic.mood = { vignette: 0.5, aberration: 0.003, tint: 0x000000, bloom: 0.14 };
    f.vel.set(0, 0, 0);
    f.yaw = yawTo(f.pos, opp.pos);
    if (!mob) opp.anim.play('idle', { restart: true });
    const home = f.pos.clone();
    const homeYaw = f.yaw;
    const spot = nest(world, f, opp);
    const yaw = yawTo(spot, opp.pos);
    const oppYaw = opp.yaw;
    const axes = (y) => [V(Math.sin(y), 0, Math.cos(y)), V(Math.cos(y), 0, -Math.sin(y))]; // frente e direita da tela
    const [F0, R0] = axes(homeYaw);
    const [F, R] = axes(yaw);
    const aim = chestOf(opp); // o ponto do tiro não acompanha a queda
    const foe = V(opp.pos.x, opp.pos.y || 0, opp.pos.z);
    const dist = distXZ(spot, opp.pos);
    const at = (o, y0, f1, r1, y) => { const [a, b] = axes(y0); return o.clone().addScaledVector(a, f1).addScaledVector(b, r1).add(V(0, y, 0)); };
    const near = clamp(distXZ(home, foe) - 1.1, 0.75, 1.75); // a câmera de frente não entra no alvo colado
    const from = V(); // de onde a bala saiu
    const bullet = V();

    const shadow = vultureShadow();
    shadow.visible = false;
    world.scene.add(shadow);
    const scope = scopeOverlay(color);
    scope.visible = false;
    world.scene.add(scope);
    // a bala: o miolo claro, o corpo e a cauda no verde do Rebirth (cor cheia: luz somada some no chão claro)
    const ball = new THREE.Group();
    const verde = (o) => new THREE.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, depthWrite: o === 1 });
    const miolo = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshBasicMaterial({ color: 0xd8ffe2 }));
    miolo.scale.z = 3;
    miolo.position.z = 0.05;
    for (const [r, l, o] of [[0.03, 0.5, 0.75], [0.055, 0.32, 0.35]]) {
      const cauda = new THREE.Mesh(new THREE.ConeGeometry(r, l, 10, 1, true), verde(o));
      cauda.rotation.x = -Math.PI / 2;
      cauda.position.z = -l / 2 + 0.03;
      ball.add(cauda);
    }
    ball.add(miolo);
    ball.rotation.y = yaw;
    ball.visible = false;
    world.scene.add(ball);

    // o balanço da mira: larga no começo, parada na terceira nota
    const sway = (t) => { const a = 0.34 * (1 - smooth(clamp((t - CUT.luneta) / 0.85, 0, 1))); return R.clone().multiplyScalar(Math.sin(t * 5.1) * a).add(V(0, Math.sin(t * 7.3 + 1) * a * 0.6, 0)); };
    const eye = () => (ud.olho ? local(ud.olho) : f.chestPos()).addScaledVector(F, 0.05);
    let t = 0;
    // cada plano entra no passo dele (e não numa lista): a pausa do impacto para a cena, e uma lista correria na frente
    const cam = (dur, fov, pos, look, o = {}) => world.cameraRig.playShots([{ dur, fov, pos, look, cut: true, low: o.low ? 0.1 : undefined, ...o }]);

    const smoke = (o, n = 40) => world.fx.burst(V(o.x, o.y + 0.9, o.z), { count: n, color: 0x2a2632, kind: 'smoke', speed: 2.2, life: 0.9, size: 0.95, grow: 1 });
    const put = (p, y) => { f.pos.copy(p); f.yaw = y; };
    const note = (freq, volume = 0.75, dur = 0.9) => world.audio.play('guitarNote', { volume, freq, dur });
    const steps = [
      [0, () => {
        cam(CUT.sombra, 40, (k) => at(home, homeYaw, near - 0.2 * smooth(k), 0.62, 1.02), () => at(home, homeYaw, 0, 0.04, 1.42), { cut: false, blend: 0.18 });
        f.anim.play('abutre_saca', { restart: true, duration: 0.55, blend: 0.05 }); world.audio.play('trapSnap', { volume: 0.35, pitch: 1.5 });
      }],
      [0.26, () => { show(true); world.audio.play('reload', { volume: 0.8 }); world.specialBanner(f, sp, sp.name); }],
      [0.5, () => { smoke(home, 60); world.audio.play('smoke', { volume: 0.8 }); }],
      [0.62, () => { rig.root.visible = false; world.audio.play('blink', { volume: 0.6 }); }],
      [CUT.sombra, () => {
        cam(CUT.chao - CUT.sombra, 44, (k) => at(foe, yaw, -2.9 + 0.5 * k, -1.6 + 1.5 * k, 6.2 - 0.6 * k), () => at(foe, yaw, 0.2, 0, 0.3));
        shadow.visible = true; world.audio.play('wind', { volume: 0.7 }); note(98, 0.5, 1.3);
      }],
      [CUT.chao, () => {
        shadow.visible = false;
        put(spot, yaw);
        rig.root.visible = true;
        f.anim.play('abutre_deita', { restart: true, blend: 0 });
        cam(CUT.luneta - CUT.chao, 36,
          (k) => at(spot, yaw, lerp(2.35, 1.62, smooth(k)), lerp(-0.95, -0.52, smooth(k)), lerp(0.2, 0.36, smooth(k))),
          (k) => at(spot, yaw, lerp(1.35, 0.72, smooth(clamp(k * 1.5, 0, 1))), 0, lerp(0.2, 0.37, smooth(k))), { low: true });
      }],
      [CUT.chao + 0.24, () => {
        world.audio.play('grenadePin', { volume: 0.7, pitch: 0.8 });
        for (const s of [-1, 1]) world.fx.burst(at(spot, yaw, 0.95, s * 0.1, 0.05), { count: 7, color: 0x9a8a72, kind: 'smoke', speed: 0.8, up: 0.4, life: 0.4, size: 0.18, grow: 1 });
      }],
      [CUT.chao + 0.5, () => {
        if (eyes !== null) rig.showProp('eyes', true);
        if (ud.rebirth) ud.rebirth(true);
        world.audio.play('rebirth', { volume: 0.7 });
      }],
      [CUT.luneta, () => {
        scope.visible = true;
        rig.root.visible = false;
        world.audio.play('ready', { volume: 0.4 });
        const p = eye();
        cam(9, 2 * Math.atan(1.25 / Math.max(3, dist)) * 180 / Math.PI, () => p, () => aim.clone().add(sway(t)), { low: true });
      }],
      ...NOTAS.map(([when, freq]) => [when, () => { note(freq, 0.7, 0.7); world.audio.play('heartbeat', { volume: 0.55 }); }]),
      [CUT.tiro, () => {
        scope.visible = false;
        rig.root.visible = true;
        cam(9, 42, () => at(spot, yaw, 1.5, -2.1, 0.42), () => at(spot, yaw, 1.05, 0, 0.42), { low: true });
      }],
      [CUT.tiro + 0.05, () => {
        from.copy(muzzle());
        bullet.copy(from);
        f.anim.play('abutre_tiro', { restart: true, duration: 0.7, blend: 0 });
        f.anim.recoil = 1;
        world.audio.play('sniper', { volume: 1.3 });
        note(98, 0.9, 1.9);
        note(147, 0.6, 1.7);
        world.fx.flash(from, { color, size: 0.8, life: 0.08 });
        world.fx.flash(from, { color: 0xfff3c8, size: 0.7, life: 0.09, tex: 'star' });
        world.fx.burst(at(spot, yaw, 1.1, 0, 0.06), { count: 26, color: 0x9a8a72, kind: 'smoke', speed: 2.6, up: 0.3, life: 0.6, size: 0.35, grow: 1 });
        world.cameraRig.shake(0.5, 0.18);
      }],
      [CUT.bala, () => {
        ball.visible = true;
        cam(9, 54, () => bullet.clone().addScaledVector(F, -0.85).addScaledVector(R, 0.1).add(V(0, 0.11, 0)), () => bullet.clone().addScaledVector(F, 2.5), { low: true });
      }],
      [CUT.acerto, () => {
        ball.visible = false;
        cam(CUT.volta - CUT.acerto, 40, (k) => at(foe, yaw, 0.9 + 0.7 * smooth(k), 3.4, 1.15), (k) => at(foe, yaw, 0.35 + 0.9 * smooth(k), 0, 1.0));
        impact();
      }],
      [CUT.volta, () => {
        if (ud.rebirth) ud.rebirth(false);
        if (ud.bipe) ud.bipe(0);
        put(home, homeYaw);
        cam(CUT.fim - CUT.volta, 38, (k) => at(home, homeYaw, near + 0.15 - 0.25 * smooth(k), -0.75, 0.8), () => at(home, homeYaw, 0, 0, 1.32));
        f.anim.play('vic_arthur', { restart: true, blend: 0 });
        smoke(home, 46);
      }],
    ];

    const later = (dt, fn) => { steps.push([t + dt, fn]); steps.sort((a, b) => a[0] - b[0]); };
    function impact() {
      const base = sp.damage ?? COMBAT.specialDamage;
      const dmg = Math.round(base * (sp.critMult ?? 1));
      if (mob) {
        opp.hitBy && opp.hitBy(f, npcDamage(f, dmg, 'special'), { kind: 'special' });
        f.notify && f.notify('GOLPE DE SORTE — CRÍTICO!', true);
      } else {
        applyHit(world, f, opp, { damage: dmg, kind: 'special', element: 'energia', reaction: false, ignoreInvuln: true, sound: 'heavyPunch', color, scale: 0.4 });
        opp.notify('GOLPE DE SORTE — CRÍTICO!', true);
        if (opp.state !== 'ko') opp.anim.play('hit', { restart: true, blend: 0.02 });
      }
      const out = aim.clone().addScaledVector(F, 5);
      world.fx.tracer(aim.clone().addScaledVector(F, -5), out, { color, life: 0.4, width: 0.05 });
      world.fx.tracer(aim.clone().addScaledVector(F, -5), out, { color: 0xffffff, life: 0.22, width: 0.016 });
      for (let i = 0; i < 3; i++) later(0.02 + i * 0.07, () => world.fx.ring(aim.clone().addScaledVector(F, 0.3 + i * 0.75), { color, radius: 0.35 + i * 0.3, life: 0.4, vertical: true, yaw }));
      later(0.12, () => { if (!mob && opp.state !== 'ko') opp.anim.play('launched', { restart: true, blend: 0.08 }); });
      world.fx.burst(aim.clone().addScaledVector(F, 0.3), { count: 30, color, speed: 5, life: 0.55, size: 0.13 });
      world.cameraRig.shake(0.7, 0.3);
      f.poseHold = 0.09;
    }
    const clean = () => {
      for (const o of [shadow, scope, ball]) { o.removeFromParent(); o.traverse((n) => { if (n.geometry) { n.geometry.dispose(); n.material.dispose(); } }); }
      rig.root.visible = true;
      if (ud.rebirth) ud.rebirth(f.buffs.some((b) => b.type === 'weaponState' && !b.done)); // o ritual pode já estar ligado
      if (ud.bipe) ud.bipe(0);
      if (eyes !== null) rig.showProp('eyes', eyes);
      show(false);
      put(home, homeYaw);
    };
    let bolt = 0;
    let next = 0;
    steps.shift()[1](); // o primeiro plano já na largada
    return {
      update(dt) {
        t += dt;
        while (next < steps.length && t >= steps[next][0]) steps[next++][1]();
        if (t >= CUT.sombra && t < CUT.chao) {
          const k = (t - CUT.sombra) / (CUT.chao - CUT.sombra);
          shadow.position.copy(at(foe, yaw, lerp(-3.4, 3, k), lerp(-4.6, 4.2, k), 0.05));
          shadow.rotation.y = yaw + Math.PI + 0.94 + Math.sin(t * 3) * 0.06;
          shadow.scale.set(1.15 + Math.sin(t * 9) * 0.06, 1, 1.15);
          shadow.userData.mat.opacity = 0.62 * Math.sin(Math.PI * clamp(k, 0, 1)) ** 0.5;
          if (!mob) opp.yaw = oppYaw + Math.sin((t - CUT.sombra) * 5.2) * 0.75; // procurando
        } else if (!mob && t < CUT.acerto) opp.yaw = yaw + Math.PI;
        if (ud.bipe && t >= CUT.chao && t < CUT.volta) ud.bipe(smooth(clamp((t - CUT.chao - 0.06) / 0.2, 0, 1)));
        // o Rebirth: os raios sobem do chão pelo braço e correm até a boca do cano
        if (t > CUT.chao + 0.5 && t < CUT.luneta && (bolt -= dt) <= 0) {
          bolt = 0.05;
          const g = at(spot, yaw, 0.2 + Math.random() * 0.9, (Math.random() - 0.5) * 0.9, 0.03);
          world.fx.lightning(g, muzzle().addScaledVector(F, -Math.random() * 1.1), { color, life: 0.12 });
        }
        if (scope.visible) scope.material.uniforms.uHold.value = smooth(clamp((t - CUT.luneta) / 0.85, 0, 1));
        if (ball.visible) {
          const k = clamp((t - CUT.bala) / (CUT.acerto - CUT.bala), 0, 1);
          bullet.lerpVectors(from, aim, k * k * 0.35 + k * 0.65);
          ball.position.copy(bullet);
          world.fx.burst(bullet, { count: 2, color, speed: 0.5, life: 0.3, size: 0.09 });
        }
        if (!mob && t > CUT.acerto + 0.12 && t < CUT.volta) opp.pos.addScaledVector(F, dt * 1.6); // carregado pelo tiro
        if (t < CUT.fim) return false;
        clean();
        world.endCinematic();
        if (!mob && opp.state !== 'ko') opp.react({ dir: V().subVectors(opp.pos, f.pos).setY(0).normalize(), knockback: 7, hitstun: COMBAT.launchHitstun, launch: true, lowLaunch: true });
        f.anim.play('idle', { blend: 0.15 });
        return true;
      },
      cancel() {
        clean();
        world.endCinematic();
      },
    };
  },
};

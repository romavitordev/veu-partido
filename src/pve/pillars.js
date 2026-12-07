// A SALA DAS PILASTRAS — a Torre da TV Varminho, 5º andar (Os Becos). Pedido do dono (2026-11-13): "uma sala onde terá
// que fazer um parkour [...] pular numas pilastras pra não cair num precipício e quando caem eles caem do céu voltando
// pro início e tomam dano. E quando voltarem depois de cair as pilastras mudam sua posição. No multiplayer os dois teriam
// que cair." Base canônica: a sala dos buracos do ep. 7 de Sinais do Outro Lado (o Lírio pulou num buraco e caiu do alto
// no caminho, machucado). Leitura do coop (PROPOSTA): quando um cai, os DOIS voltam e o caminho muda para os dois.
// Medidas (skill level-design): o pulo do jogo (COMBAT.jumpVelocity 11,5, gravidade 32, corrida 7,5) alcança ~5,4 m
// correndo; os vãos do caminho ficam em 1,5–2,3 m (folgados). A arena (tools/blender/arena_torre.py) só tem as bordas,
// o fosso e as paredes: as pilastras são estas, para poderem mudar de lugar.
import * as THREE from 'three';

const DEPTH = 14; // o quanto a pilastra desce no fosso
const VOID = -40; // o "chão" fora das pilastras: cai sem parar
const SKY = 9; // de onde se cai de volta na entrada
// O POÇO (feedback do dono, 2026-11-14: "depois do hall o teto é bem alto, como se fosse infinito para cima, e a queda
// também é muito profunda — resolveria a câmera bugar ao chegar ao teto"): as paredes da sala continuam subindo até
// sumir no escuro e descem bem fundo; a câmera fica livre para subir nesta sala (world.camCeiling)
const SHAFT_UP = 46;
const SHAFT_DOWN = -70;
const WALL_TOP = 3.2; // a altura das paredes do .glb (tools/blender/arena_torre.py HH)
const PIT_FLOOR = -14; // onde o .glb para (o fundo escuro, pil_pit)
// v6.5.0 (dono, 2026-12-07: "o teto da parte do parkour na TV Varminho tem que ser mais alto, porque a câmera fica
// batendo nele"): o poço não tem laje, mas as luminárias do .glb (FLICKER_pil_lamp*, e as luzes delas) ficavam a 2,9 m
// bem em cima do caminho das pilastras — a câmera subia no pulo e atravessava os tubos. Nesta sala elas sobem
// LAMP_RAISE e ficam penduradas por cabos que somem no escuro; voltam ao lugar na saída
const LAMP_RAISE = 6;

export class PillarRoom {
  constructor(dg, M) {
    this.dg = dg;
    this.world = dg.world;
    this.M = M;
    this.P = M.pillars;
    this.group = new THREE.Group();
    this.world.scene.add(this.group);
    const s = this.P.size;
    this.geo = new THREE.BoxGeometry(s, DEPTH, s);
    this.geo.translate(0, -DEPTH / 2, 0);
    this.capGeo = new THREE.BoxGeometry(s + 0.06, 0.08, s + 0.06);
    this.mat = new THREE.MeshToonMaterial({ color: 0x8a8048, emissive: 0x15140a });
    this.capMat = new THREE.MeshToonMaterial({ color: 0xc8c08a, emissive: 0x2a2818 });
    this.meshes = [];
    this.spots = [];
    this.rise = 1; // 0 = as pilastras no fundo do fosso (trocando de lugar), 1 = em cima
    this.move = null;
    this.fall = null;
    this.falls = 0;
    this.layout();
    this.place();
    this.buildShaft();
    this.raiseLamps();
    this.world.camCeiling = SHAFT_UP - 6;
  }

  raiseLamps() {
    const wp = new THREE.Vector3();
    this.raised = [];
    this.world.scene.traverse((o) => { if (o.isMesh && /pil_lamp/.test(o.name)) this.raised.push({ o, y: o.position.y }); });
    // as luminárias também vêm fundidas nas malhas estáticas da Torre (static_MAT_EFFECT_lamp_torre...): sobem só os
    // vértices de teto DENTRO do poço (as paredes e os batentes ficam nas bordas e não entram)
    this.lifted = [];
    this.world.scene.traverse((o) => {
      if (!o.isMesh || !/^static_/.test(o.name) || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.userData.pilLifted) return; // (geometria do cache do .glb: nunca sobe duas vezes)
      o.updateWorldMatrix(true, false);
      const pos = o.geometry.attributes.position;
      const inv = o.matrixWorld.clone().invert();
      const v = new THREE.Vector3();
      const idx = [];
      const old = [];
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        if (v.x > 80.5 && v.x < 103.5 && v.z > 28.5 && v.z < 39.5 && v.y > 2.35 && v.y < 3.16) {
          idx.push(i);
          old.push(pos.getX(i), pos.getY(i), pos.getZ(i));
          v.y += LAMP_RAISE;
          v.applyMatrix4(inv);
          pos.setXYZ(i, v.x, v.y, v.z);
        }
      }
      if (!idx.length) return;
      o.geometry.userData.pilLifted = true;
      pos.needsUpdate = true;
      o.geometry.computeBoundingSphere();
      this.lifted.push({ o, idx, old });
    });
    // as luzes de verdade vêm do pool do mapa (arena/glbArena.js): ele as posiciona com o deslocamento
    const ar = this.world.arena;
    if (ar) ar.lightLift = { minX: 79, maxX: 105, minZ: 27, maxZ: 41, dy: LAMP_RAISE };
    const cableGeo = new THREE.CylinderGeometry(0.015, 0.015, 1, 5);
    cableGeo.translate(0, 0.5, 0);
    const cableMat = new THREE.MeshBasicMaterial({ color: 0x14130c });
    this.cableGeo = cableGeo;
    this.cableMat = cableMat;
    for (const r of this.raised) {
      r.o.position.y += LAMP_RAISE; // (o pai é a cena: o y local é o do mundo)
      r.o.getWorldPosition(wp);
      for (const dx of [-0.5, 0.5]) {
        const c = new THREE.Mesh(cableGeo, cableMat);
        c.position.set(wp.x + dx, wp.y, wp.z);
        c.scale.y = SHAFT_UP - wp.y;
        this.group.add(c);
      }
    }
  }

  // as quatro paredes continuando para cima (até sumir no escuro) e para baixo (o fundo some lá embaixo)
  buildShaft() {
    const x0 = 80, x1 = 104, z0 = 28, z1 = 40; // as faces de dentro das paredes do .glb (arena_torre.py PX0..PZ1)
    const wallCol = new THREE.Color(0x6e6a3a);
    const dark = new THREE.Color(0x020202);
    const strip = (y0, y1, fade) => {
      const g = new THREE.BufferGeometry();
      const pos = [];
      const col = [];
      const quads = [
        [[x0, z0], [x1, z0]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]], [[x1, z0], [x1, z1]],
      ];
      for (const [[ax, az], [bx, bz]] of quads) {
        const v = [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]];
        for (const i of [0, 1, 2, 0, 2, 3]) {
          pos.push(...v[i]);
          const top = v[i][1] === y1;
          const c = (fade === 'up' ? (top ? dark : wallCol) : (top ? wallCol : dark));
          col.push(c.r, c.g, c.b);
        }
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      return g;
    };
    this.shaftMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true });
    this.shaftGeos = [strip(WALL_TOP - 0.02, SHAFT_UP, 'up'), strip(SHAFT_DOWN, PIT_FLOOR + 0.5, 'down')];
    for (const g of this.shaftGeos) this.group.add(new THREE.Mesh(g, this.shaftMat));
    // o fundo do .glb (a -14 m) desce para o fim do poço: a queda parece não acabar
    this.pit = null;
    const arena = this.world.arena && this.world.arena.group;
    if (arena) arena.traverse((o) => { if (!this.pit && o.isMesh && /pil_pit/.test(o.name || (o.parent && o.parent.name) || '')) this.pit = o; });
    if (this.pit) { this.pitY = this.pit.position.y; this.pit.position.y += SHAFT_DOWN - PIT_FLOOR; }
  }

  // um caminho novo, sempre possível: da borda da entrada até a da saída, vãos folgados; e as pilastras falsas (sem saída)
  layout(rng = Math.random) {
    const P = this.P;
    const s = P.size;
    const half = s / 2;
    const midZ = (P.minZ + P.maxZ) / 2;
    const spots = [];
    // quantas pilastras cabem com o vão médio, e o vão que sobra repartido por igual (±0,3 m de variação)
    const total = P.ledgeOut - P.ledgeIn;
    const avg = (P.gap[0] + P.gap[1]) / 2;
    const n = Math.max(1, Math.round((total - avg) / (s + avg)));
    const g = (total - n * s) / (n + 1);
    let z = this.M.entry.z + (rng() - 0.5) * 2;
    for (let i = 0; i < n; i++) {
      const x = P.ledgeIn + g * (i + 1) + s * i + half + (rng() - 0.5) * 0.6;
      // de lado: a nova pilastra pode sair até ~1,4 m para os lados (o vão real continua folgado)
      z = THREE.MathUtils.clamp(z + (rng() - 0.5) * 2.8, P.minZ + half, P.maxZ - half);
      if (Math.abs(z - midZ) > 3.5 && rng() < 0.5) z += Math.sign(midZ - z) * 1.2;
      spots.push({ x, z, path: true });
    }
    for (let k = 0, tries = 0; k < (P.decoys || 0) && tries < 60; tries++) {
      const x = P.ledgeIn + 1.2 + rng() * (P.ledgeOut - P.ledgeIn - 2.4);
      const zz = P.minZ + half + rng() * (P.maxZ - P.minZ - s);
      if (spots.some((o) => Math.abs(o.x - x) < s + 0.8 && Math.abs(o.z - zz) < s + 0.8)) continue;
      spots.push({ x, z: zz, path: false });
      k++;
    }
    this.spots = spots;
  }

  place() {
    while (this.meshes.length < this.spots.length) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(this.geo, this.mat));
      const cap = new THREE.Mesh(this.capGeo, this.capMat);
      cap.position.y = -0.04;
      g.add(cap);
      this.group.add(g);
      this.meshes.push(g);
    }
    this.meshes.forEach((g, i) => {
      const o = this.spots[i];
      g.visible = !!o;
      if (o) g.position.set(o.x, 0, o.z);
    });
  }

  // o chão debaixo de `f`: as bordas e as pilastras em pé valem 0; o resto é o vazio
  ground(f) {
    const P = this.P;
    const x = f.pos.x;
    const z = f.pos.z;
    if (x <= P.ledgeIn + 0.05 || x >= P.ledgeOut - 0.05) return 0;
    if (this.rise < 0.98) return VOID;
    const h = P.size / 2 + 0.22; // um pouco de folga: o pé na quina ainda segura
    for (const o of this.spots) if (Math.abs(x - o.x) <= h && Math.abs(z - o.z) <= h) return 0;
    return VOID;
  }

  update(dt) {
    const dg = this.dg;
    // as pilastras descem, trocam de lugar e sobem (depois de uma queda)
    if (this.move) {
      const m = this.move;
      m.t += dt;
      if (m.t < 0.5) this.rise = 1 - m.t / 0.5;
      else {
        if (!m.swapped) { m.swapped = true; this.layout(); this.place(); this.world.audio.play('creak', { volume: 0.6, pitch: 0.5 }); }
        this.rise = Math.min(1, (m.t - 0.5) / 0.7);
        if (this.rise >= 1) this.move = null;
      }
      for (const g of this.meshes) g.position.y = -DEPTH * (1 - this.rise);
    }
    // a queda: alguém passou do fundo das pilastras
    const live = dg.players.filter((q) => q.state !== 'ko');
    if (!this.fall && live.some((q) => q.pos.y < -3)) {
      this.fall = { t: 0 };
      this.falls++;
      dg.pveHud.fade(true, 0.35);
      this.world.audio.play('fearGaze', { volume: 0.5, pitch: 0.5 });
    }
    if (this.fall) {
      this.fall.t += dt;
      if (this.fall.t > 0.45 && !this.fall.moved) {
        this.fall.moved = true;
        // OS DOIS voltam (coop): do alto, em cima da borda da entrada, com dano (nunca mata)
        const M = this.M;
        live.forEach((q, i) => {
          q.cancelAction && q.cancelAction();
          q.pos.set(M.entry.x + 0.3 + i * 0.4, SKY, M.entry.z + (i ? 1.1 : 0));
          q.vel.set(0, 0, 0);
          q.onGround = false;
          q.yaw = M.entry.yaw;
          const dmg = Math.round(q.maxHealth * (this.P.fallDamage || 0.12));
          q.health = Math.max(1, q.health - dmg);
          dg.popup(i, `-${dmg}`, '#ff6a5a');
        });
        this.move = { t: 0, swapped: false };
        dg.pveHud.fade(false, 0.5);
        dg.pveHud.hint(this.falls === 1 ? 'Você caiu… e voltou do alto, machucado. As PILASTRAS MUDARAM DE LUGAR' : 'As pilastras mudaram de lugar');
        dg.hintT = 4;
      }
      if (this.fall.t > 1.2) this.fall = null;
    }
  }

  dispose() {
    this.world.scene.remove(this.group);
    this.world.camCeiling = null;
    for (const r of this.raised || []) r.o.position.y = r.y;
    for (const L of this.lifted || []) {
      const pos = L.o.geometry.attributes.position;
      L.idx.forEach((i, k) => pos.setXYZ(i, L.old[k * 3], L.old[k * 3 + 1], L.old[k * 3 + 2]));
      pos.needsUpdate = true;
      L.o.geometry.computeBoundingSphere();
      L.o.geometry.userData.pilLifted = false;
    }
    if (this.world.arena) this.world.arena.lightLift = null;
    if (this.cableGeo) { this.cableGeo.dispose(); this.cableMat.dispose(); }
    if (this.pit) this.pit.position.y = this.pitY;
    for (const g of this.shaftGeos || []) g.dispose();
    if (this.shaftMat) this.shaftMat.dispose();
    this.geo.dispose();
    this.capGeo.dispose();
    this.mat.dispose();
    this.capMat.dispose();
  }
}

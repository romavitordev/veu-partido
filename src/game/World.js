import { FieldProps } from '../arena/fieldProps.js';
import { FieldCamera } from '../camera/fieldCam.js';
import { viewSize } from '../core/viewport.js';
import * as THREE from 'three';
import { Effects } from '../fx/Effects.js';
import { CameraRig } from '../camera/CameraRig.js';
import { Projectiles } from '../combat/projectiles.js';
import { Fighter } from '../combat/Fighter.js';
import { buildModel } from '../models/index.js';
import { disposeSkeletons, swapPaintedTexture } from '../models/glbRig.js';
import { dressFightRoom } from '../arena/fightDressing.js';
import { Animator } from '../anim/Animator.js';
import { ARENAS } from '../arena/index.js';
import { yawTo } from '../core/util.js';
import { SETTINGS } from '../config/settings.js';
import { updateRiddle, cancelRiddle } from '../combat/riddle.js';
import { postFX, MOOD } from '../render/postfx.js';
import { accelerate } from '../render/bvh.js';
import { acousticsFor } from '../audio/acoustics.js';
import { preloadRagdoll } from '../physics/ragdoll.js';
import { gradeFor } from '../render/grade.js';
import { addGroundDecals } from '../arena/groundDecals.js';

const RAY = new THREE.Raycaster();

// erros isolados no quadro (ver World.update): aparecem no console uma vez por mensagem, com onde aconteceram
const worldErrors = new Set();
function reportWorldError(where, e) {
  const key = `${where}: ${(e && e.message) || e}`;
  if (worldErrors.has(key)) return;
  worldErrors.add(key);
  console.error(`Erro isolado (${where}) — a peça saiu do jogo para a partida não travar:`, e);
}

// o lutador cujo update quebrou: larga o golpe em andamento e volta ao normal (sem isso, o mesmo golpe quebrado
// rodaria de novo no quadro seguinte)
function recoverFighter(f) {
  try { f.cancelAction(); } catch { f.seq = null; }
  const w = f.world;
  if (w && w.cinematic && (w.cinematic.actor === f || w.cinematic.target === f)) {
    try { w.endCinematic(); } catch { w.cinematic = null; }
  }
  try { if (f.state !== 'ko') f.setState('idle'); } catch { /* estado fica como está */ }
}

// Tudo que existe dentro de uma luta: cena, arena, lutadores, projéteis,
// efeitos, câmera, cinematics e congelamento de impacto (hitstop).
// SOM 3D: o que quem está agindo tocar sai da posição dele (AudioManager.play lê audio.emitter)
function emitAt(audio, pos, fn) {
  const prev = audio.emitter;
  audio.emitter = pos || null;
  try { return fn(); } finally { audio.emitter = prev; }
}

export class World {
  constructor({ renderer, audio, input, ui, fieldCamera = true }) {
    this.renderer = renderer;
    this.audio = audio;
    this.input = input;
    this.ui = ui;
    this.fieldCameraEnabled = fieldCamera;
    this.scene = new THREE.Scene();
    // near maior: objetos colados na câmera (mesas, cadeiras) não tapam a luta
    this.camera = new THREE.PerspectiveCamera(50, viewSize().w / viewSize().h, 0.7, 300);
    this.fx = new Effects(this.scene);
    this.cameraRig = new CameraRig(this.camera, this);
    this.cameraBasis = this.cameraRig.basis;
    this.projectiles = new Projectiles(this);
    this.fighters = [];
    this.zones = []; // áreas paranormais (ex.: névoa da Kaiser)
    this.timers = []; // ações agendadas em tempo de jogo
    this.tickers = []; // { update(dt)→done, dispose() } — efeitos com lógica própria (ex.: tentáculos)
    this.npcs = []; // clones do Trinitá, a Marionete (ver combat/npcs.js)
    this.cinematic = null;
    this.victoryActors = null;
    this.hitstopTime = 0;
    this.slowMoTime = 0; // CÂMERA LENTA (segundos de tempo real que faltam) e a escala do tempo enquanto dura
    this.slowMoScale = 1;
    this.inputTime = 0;
    this.time = 0;
  }

  setup(defs, arenaId) {
    const A = ARENAS[arenaId];
    this.arena = A.create();
    this.grade = gradeFor(arenaId); // a gradação de cor do mapa (render/grade.js)
    this.arena.build(this.scene);
    // o TROVÃO depois de cada raio do céu (arena/nightLife.js makeLightning): atrasado como a luz chega antes do som
    if (this.arena.group) this.arena.group.userData.onThunder = (delay, vol) => this.after(delay, () => this.audio && this.audio.play('thunder', { volume: vol, pitch: 0.8 + Math.random() * 0.4 }));
    accelerate(this.arena.group); // raios rápidos no cenário (render/bvh.js): câmera, paredes, linha de visão
    // os decalques no chão (sangue, rachaduras, óleo, folhas, poças): fora do grupo do cenário, sem entrar nos raios
    addGroundDecals(this.arena, arenaId, this.scene);
    // SOM 3D + ECO DO CENÁRIO (audio/acoustics.js): a câmera ouve; a sala dá o eco
    this.audio.listener = this.camera;
    preloadRagdoll(); // o Rapier do nocaute (physics/ragdoll.js) chega enquanto a luta começa
    if (this.audio.setAcoustics) this.audio.setAcoustics(acousticsFor(arenaId));
    // as salas do Outro Lado como arena de luta: portas, armários, gavetas e caixas (arena/fightDressing.js)
    this.dressing = this.arena.dressing ? dressFightRoom(this, this.arena.dressing) : null;
    // CAMPO COM ALTURA (arena/terrain.js, Santo Berço — Campo de Batalha): o chão de cada lutador vem do terreno e das
    // superfícies pisáveis (telhados, muros, pedestais). Nos outros mapas o chão continua y = 0
    const T = this.arena.terrain;
    this.groundAt = T ? (f) => T.groundAt(f.pos.x, f.pos.z, f.pos.y) : null;
    this.fighters = defs.map((def, i) => new Fighter(def, i, this, this.input.players[i]));
    this.placeFighters();
    // CAMPO ABERTO (Santo Berço — Campo): 3ª pessoa longe, câmera de luta perto, tela dividida (camera/fieldCam.js)
    this.field = this.fieldCameraEnabled && T && this.arena.movement ? new FieldCamera(this) : null;
    // os barris, caixotes e pedras que se pegam e arremessam (arena/fieldProps.js)
    this.fieldProps = this.arena.throwables ? new FieldProps(this, this.arena.throwables) : null;
    this.cameraRig.snap(this.fighters);
  }

  placeFighters() {
    const [a, b] = this.fighters;
    const s = this.arena.spawns;
    const T = this.arena.terrain;
    a.pos.set(s[0].x, T ? T.heightAt(s[0].x, s[0].z) : 0, s[0].z);
    b.pos.set(s[1].x, T ? T.heightAt(s[1].x, s[1].z) : 0, s[1].z);
    a.yaw = yawTo(a.pos, b.pos);
    b.yaw = yawTo(b.pos, a.pos);
    for (const f of this.fighters) {
      f.updateVisuals(0);
    }
    // câmera do lado em que o P1 fica à esquerda da tela (como na HUD)
    const ax = b.pos.x - a.pos.x;
    const az = b.pos.z - a.pos.z;
    const len = Math.hypot(ax, az) || 1;
    this.cameraRig.pos.set((a.pos.x + b.pos.x) / 2 - (az / len) * 10, 5, (a.pos.z + b.pos.z) / 2 + (ax / len) * 10);
  }

  // ------------------------------------------------ zonas
  // z: { owner, center()→Vector3, radius, slow, enemyRegen, projectileSlow, eatsProjectiles, alive }
  addZone(z) {
    z.alive = true;
    this.zones.push(z);
    return z;
  }

  inZone(z, p) {
    const c = z.center();
    return Math.hypot(p.x - c.x, p.z - c.z) <= z.radius;
  }

  addTicker(t) {
    this.tickers.push(t);
    return t;
  }

  addNpc(n) {
    this.npcs.push(n);
    return n;
  }

  clearNpcs() {
    for (const n of this.npcs) n.dispose();
    this.npcs.length = 0;
  }

  // altFace: [de, para] troca a textura do rosto de quem venceu (o Fernando com os olhos amarelos quando o Luciano fala)
  showVictoryLineup(defs, { altFace = null } = {}) {
    this.clearTickers();
    this.clearNpcs();
    this.projectiles.clear();
    this.fx.clear();
    for (const fighter of this.fighters) {
      if (fighter.riding) fighter.mount(false);
      fighter.rig.root.visible = false;
      for (const assist of fighter.assists || []) assist.reset();
    }

    this.victoryActors = defs.map((def, index) => {
      const rig = buildModel(def.model);
      const anim = new Animator(rig, def.anims);
      const actor = { def, rig, anim, index };
      // arma que só aparece em uso (ex.: a sniper do Arthur) pode ficar à mostra na pose de vitória
      if (def.victoryProp && rig.props) rig.showProp(def.victoryProp, true); // 'a+b' mostra as duas peças
      if (def.victoryHide && rig.props) rig.showProp(def.victoryHide, false); // a cópia da arma nas costas some
      if (index === 0 && altFace) swapPaintedTexture(rig.root, altFace[0], altFace[1]);
      this.scene.add(rig.root);
      anim.play('victory', { blend: 0 });
      return actor;
    });
    this.layoutVictoryLineup();
  }

  // Vencedores em fila, de frente para a câmera, onde a luta terminou. A câmera procura uma direção com visão livre
  // (sem parede no caminho, dentro do cenário), de preferência olhando para o meio da arena — antes ficava fixa no
  // ponto (0, 0) e, no Bar Suvaco Seco, mostrava a fachada por fora em vez dos vencedores.
  layoutVictoryLineup() {
    if (!this.victoryActors) return;
    const count = this.victoryActors.length;
    const narrow = viewSize().w / viewSize().h < 0.85;
    const winner = this.fighters.find((f) => f.def.id === this.victoryActors[0].def.id || (f.baseForm && f.baseForm.def.id === this.victoryActors[0].def.id)) || this.fighters[0];
    const center = new THREE.Vector3(winner.pos.x, 0, winner.pos.z);
    const spots = this.arena.spawns || [];
    const mid = spots.length ? spots.reduce((v, p) => v.add(new THREE.Vector3(p.x, 0, p.z)), new THREE.Vector3()).multiplyScalar(1 / spots.length) : new THREE.Vector3();
    const inward = mid.clone().sub(center);
    const baseYaw = inward.lengthSq() > 0.25 ? Math.atan2(inward.x, inward.z) : 0;
    const q = new THREE.Vector3();
    const clear = (from, to) => {
      for (let k = 1; k <= 24; k++) {
        q.lerpVectors(from, to, k / 24);
        if (this.arena.blocksPoint(q, 0.25)) return false;
      }
      return true;
    };
    const want = narrow ? 10 : 7.5;
    // espaço entre os vencedores: cabe na largura visível (o vencedor no meio, a equipe dos lados)
    const halfW = (dist) => Math.tan(((40 / 2) * Math.PI) / 180) * dist * (viewSize().w / viewSize().h);
    const spacingFor = (dist) => (count < 2 ? 0 : Math.min(2.35, (halfW(dist) - 0.8) / Math.floor(count / 2)));
    const slot = (i) => (i === 0 ? 0 : i % 2 ? -Math.ceil(i / 2) : Math.ceil(i / 2)); // 0, -1, +1, -2...
    let best = null;
    for (const dist of [want, want * 0.8, 5.5, 4.2]) {
      for (let i = 0; i < 16 && !best; i++) {
        // alterna para os dois lados a partir da direção que olha para o meio da arena
        const yaw = baseYaw + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 8);
        const cam = new THREE.Vector3(center.x + Math.sin(yaw) * dist, 3.1, center.z + Math.cos(yaw) * dist);
        if (!clear(new THREE.Vector3(center.x, 1.4, center.z), cam)) continue;
        const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        const spacing = spacingFor(dist);
        const ends = [-1, 1].map((sgn) => center.clone().addScaledVector(right, sgn * Math.floor(count / 2) * spacing).setY(1));
        if (ends.some((e) => this.arena.blocksPoint(e, 0.3))) continue;
        // blocos grandes do cenário (cemitério, cidade) entre a câmera e algum vencedor: tenta outra direção
        const solids = this.arena.solids || [];
        if (solids.length && [0, ...[-1, 1].map((x) => x * Math.floor(count / 2))].some((k) => {
          const target = center.clone().addScaledVector(right, k * spacing);
          return [0.4, 1.2, 1.9].some((h) => {
            const to = target.clone().setY(h).sub(cam);
            const len = to.length();
            RAY.set(cam, to.divideScalar(len));
            RAY.far = len - 0.3;
            return RAY.intersectObjects(solids, false).length > 0;
          });
        })) continue;
        best = { yaw, dist, cam, right, spacing };
      }
      if (best) break;
    }
    if (!best) {
      const yaw = baseYaw + Math.PI;
      best = { yaw, dist: 4.2, spacing: spacingFor(4.2), cam: new THREE.Vector3(center.x + Math.sin(yaw) * 4.2, 3.1, center.z + Math.cos(yaw) * 4.2), right: new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)) };
    }
    for (const actor of this.victoryActors) {
      const { rig, index } = actor;
      rig.root.position.copy(center).addScaledVector(best.right, slot(index) * best.spacing);
      rig.root.rotation.y = best.yaw; // de frente para a câmera
      rig.groundLock = true;
    }
    const look = center.clone().setY(1);
    this.camera.fov = 40;
    this.camera.position.copy(best.cam);
    this.camera.lookAt(look);
    this.camera.updateProjectionMatrix();
    this.cameraRig.pos.copy(this.camera.position);
    this.cameraRig.look.copy(look);
    // movimento cinematográfico (updateVictoryCam): começa mais longe e alto, aproxima até este enquadramento e fica
    // balançando de leve em volta dos vencedores (pouco, para não perder a visão livre que foi escolhida)
    const off = best.cam.clone().sub(center);
    this.victoryCam = { center: center.clone(), look: look.clone(), yaw: Math.atan2(off.x, off.z), dist: Math.hypot(off.x, off.z), h: best.cam.y, t: 0 };
    // o que ainda ficar entre a câmera e os vencedores fica transparente
    this.cameraRig.updateOcclusion(this.victoryActors.map((x) => ({ visible: true, def: x.def, chestPos: (v) => (v || new THREE.Vector3()).copy(x.rig.root.position).setY(1.2) })), 1 / 60, true);
  }

  updateVictoryCam(dt) {
    const v = this.victoryCam;
    if (!v) return;
    v.t += dt;
    const k = Math.min(1, v.t / 1.6);
    const e = 1 - (1 - k) * (1 - k) * (1 - k); // desacelera no fim
    const dist = v.dist * (1.35 - 0.35 * e);
    const yaw = v.yaw + Math.sin(v.t * 0.25) * 0.07 * e;
    this.camera.position.set(v.center.x + Math.sin(yaw) * dist, v.h + 0.9 * (1 - e) + Math.sin(v.t * 0.4) * 0.05, v.center.z + Math.cos(yaw) * dist);
    this.camera.lookAt(v.look);
    this.cameraRig.pos.copy(this.camera.position);
    this.cameraRig.look.copy(v.look);
  }

  // NPCs inimigos de um lutador (os que não são dele)
  hostileNpcs(f) {
    return this.npcs.filter((n) => n.alive && n.owner !== f);
  }

  clearTickers() {
    for (const t of this.tickers) t.dispose && t.dispose();
    this.tickers.length = 0;
  }

  // Executa fn depois de t segundos de jogo (respeita pausa)
  after(t, fn) {
    this.timers.push({ t, fn });
  }

  tickTimers(dt) {
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const tm = this.timers[i];
      tm.t -= dt;
      if (tm.t <= 0) {
        this.timers.splice(i, 1);
        tm.fn();
      }
    }
  }

  speedFactor(f) {
    let k = 1;
    for (const z of this.zones) if (z.owner !== f && z.slow && this.inZone(z, f.pos)) k *= 1 - z.slow;
    return k;
  }

  energyRegenFactor(f) {
    let k = 1;
    for (const z of this.zones) if (z.owner !== f && z.enemyRegen !== undefined && this.inZone(z, f.pos)) k *= z.enemyRegen;
    return k;
  }

  resetRound() {
    this.roundNo = (this.roundNo || 0) + 1; // a IA que aprende fecha o round quando muda
    this.clearTickers();
    this.clearNpcs();
    for (const f of this.fighters || []) { if (f.assists) for (const a of f.assists) a.reset(); if (f.teamGuests) { for (const a of f.teamGuests) a.reset(); f.teamGuests = null; } }
    this.zones.length = 0;
    this.timers.length = 0;
    this.endCinematic();
    cancelRiddle(this);
    this.riddlesUsed = null;
    this.projectiles.clear();
    this.fx.clear();
    for (const f of this.fighters) { if (f.rig && f.rig.restoreLimb) f.rig.restoreLimb(); f.reset(); }
    this.placeFighters();
    if (this.field) this.field.reset();
    if (this.fieldProps) this.fieldProps.reset();
    this.cameraRig.snap(this.fighters);
  }

  opponentOf(f) {
    return this.fighters[0] === f ? this.fighters[1] : this.fighters[0];
  }

  // ------------------------------------------------ cinematics
  beginCinematic(actor, target) {
    this.cinematic = { actor, target };
    if (target) {
      target.cancelAction();
      target.prevState = target.state;
      target.setState('grabbed');
      target.vel.set(0, 0, 0);
    }
    this.ui && this.ui.setCinematic(true);
  }

  endCinematic() {
    // CÂMERA PRESA (dono, 2026-11-21, coop da TV Varminho: "bugou a câmera após um especial"): com dois especiais
    // seguidos, o 1º a acabar já zerava o cinematic e o último plano do outro (o close do Cristino) ficava na tela para
    // sempre — sem cinematic, ainda solta os planos
    if (!this.cinematic) { if (this.cameraRig.shots) this.cameraRig.stopShots(); return; }
    const { target } = this.cinematic;
    if (target && target.state === 'grabbed') target.setState('idle');
    this.cinematic = null;
    this.cameraRig.stopShots();
    this.ui && this.ui.setCinematic(false);
  }

  showBanner(name, color) {
    this.audio.play('banner');
    this.ui && this.ui.banner(name, color);
  }

  // nome do ESPECIAL (pedido do dono, 2026-11-09): a faixa grande mostra o NOME do golpe (o que está na ficha, ex.:
  // "Ninguém Mexe com os Meus Meninos"); a frase do personagem (sp.banner), quando é outra, sai como legenda embaixo,
  // com tempo para ler. Antes a faixa mostrava a frase longa por 1,5 s e o nome do golpe nem aparecia.
  specialBanner(f, sp, fallback, color = f.def.color) {
    const title = (sp && sp.name) || fallback || f.def.name;
    this.showBanner(title, color);
    const quote = sp && sp.banner;
    const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
    if (!quote || norm(quote) === norm(title) || !this.ui || !this.ui.subtitle) return;
    const words = quote.trim().split(/\s+/).length;
    this.ui.subtitle({
      name: f.def.name,
      color: typeof color === 'number' ? `#${color.toString(16).padStart(6, '0')}` : color,
      text: quote,
      side: f.index === 1 ? 1 : 0,
      hold: 1.6 + words * 0.22,
    });
  }

  screenFlash(color, time) {
    // EFEITOS DE TELA REDUZIDOS (OPÇÕES): sem o clarão de tela cheia — conforto e fotossensibilidade
    if (SETTINGS.reduceFx) return;
    this.ui && this.ui.flash(color, time);
  }

  hitstop(t) {
    this.hitstopTime = Math.max(this.hitstopTime, t);
  }

  // CÂMERA LENTA: por `t` segundos de tempo real o jogo anda a `scale` da velocidade (o golpe que derruba um chefe do
  // Outro Lado; TODO "Suspense e sensações", item 8). Dois pedidos juntos ficam com o mais longo e o mais lento.
  slowMo(t, scale = 0.3) {
    this.slowMoScale = this.slowMoTime > 0 ? Math.min(this.slowMoScale, scale) : scale;
    this.slowMoTime = Math.max(this.slowMoTime, t);
  }

  // ------------------------------------------------ loop
  update(dt, { simulate = true } = {}) {
    this.time += dt;
    this.inputTime = this.input.time;
    this.arena.update(dt);
    if (this.dressing) this.dressing.update(dt);

    if (this.victoryActors) {
      for (const actor of this.victoryActors) actor.anim.update(dt);
      this.updateVictoryCam(dt);
      this.fx.update(dt);
      return;
    }

    if (this.hitstopTime > 0) {
      this.hitstopTime -= dt;
      // botões apertados durante a pausa de impacto não se perdem
      for (const f of this.fighters) f.captureInputs();
      this.fx.update(dt * 0.15);
      this.updateCamera(dt);
      return;
    }

    if (this.slowMoTime > 0) {
      // conta em tempo real (a câmera lenta dura o mesmo em qualquer quadro) e o resto do quadro anda devagar
      this.slowMoTime -= dt;
      dt *= this.slowMoTime > 0 ? this.slowMoScale : 1;
      if (this.slowMoTime <= 0) this.slowMoScale = 1;
    }

    if (this.riddle) {
      // ENIGMA DA ESFINGE: tudo parado esperando a resposta (combat/riddle.js)
      updateRiddle(this, dt);
      for (const f of this.fighters) f.updatePresentation(dt);
    } else if (this.cinematic) {
      // mundo congelado: só quem está no especial se mexe
      const { actor, target } = this.cinematic;
      emitAt(this.audio, actor.pos, () => actor.update(dt));
      for (const f of this.fighters) if (f !== actor) f.updatePresentation(dt);
      // o Especial em Equipe é uma cena da equipe inteira: a equipe de quem está na cena (assistências e convidados) se mexe
      if (actor.assists) for (const a of actor.assists) if (a && a.active) emitAt(this.audio, a.pos, () => a.update(dt));
      if (actor.teamGuests) for (const a of actor.teamGuests) emitAt(this.audio, a.pos, () => a.update(dt));
      void target;
    } else if (simulate) {
      this.tickTimers(dt);
      if (this.victoryActors) {
        for (const actor of this.victoryActors) actor.anim.update(dt);
        this.fx.update(dt);
        return;
      }
      // ISOLAMENTO DE ERROS (P0 travamentos, 2026-11-07): um efeito, NPC ou golpe que quebra sai do jogo em vez de
      // derrubar o quadro inteiro — antes a mesma exceção se repetia a cada quadro, o resto do mundo nunca andava e a
      // imagem ficava parada no meio da partida (o laço continuava, mas sem desenhar)
      for (let i = this.tickers.length - 1; i >= 0; i--) {
        const tk = this.tickers[i];
        let done;
        try { done = tk.update(dt); } catch (e) { reportWorldError('efeito', e); done = true; }
        if (done) { try { tk.dispose && tk.dispose(); } catch (e) { reportWorldError('efeito (descarte)', e); } this.tickers.splice(i, 1); }
      }
      for (let i = this.zones.length - 1; i >= 0; i--) if (!this.zones[i].alive) this.zones.splice(i, 1);
      for (const f of this.fighters) {
        try { emitAt(this.audio, f.pos, () => f.update(dt)); } catch (e) { reportWorldError('lutador', e); recoverFighter(f); }
      }
      for (const f of this.fighters) if (f.assists) for (const a of f.assists) emitAt(this.audio, a.pos, () => a.update(dt)); for (const f of this.fighters) if (f.teamGuests) for (const a of f.teamGuests) emitAt(this.audio, a.pos, () => a.update(dt)); // convidados do Especial em Equipe (teamSpecials.js)
      for (const n of this.npcs) {
        // PUXADO por corrente/corda (projectiles.applyOnHitNpc): vai até a frente de quem puxou e fica parado um instante
        if (n.pull && n.alive) {
          const P = n.pull;
          P.t += dt;
          const k = Math.min(1, P.t / P.time);
          const e = 1 - (1 - k) * (1 - k);
          n.pos.x = P.from.x + (P.to.x - P.from.x) * e;
          n.pos.z = P.from.z + (P.to.z - P.from.z) * e;
          const root = (n.model && n.model.root) || (n.rig && n.rig.root);
          if (root) { root.position.x = n.pos.x; root.position.z = n.pos.z; }
          if (k >= 1) { n.pull = null; n.stunT = Math.max(n.stunT || 0, P.after); }
          continue;
        }
        // OFUSCADO (luz na cara: abilities.js stunNpc): parado, sem agir, até passar
        if (n.stunT > 0) {
          n.stunT -= dt;
          if (n.alive && Math.random() < dt * 6) this.fx.burst(new THREE.Vector3(n.pos.x + (Math.random() - 0.5) * 0.5, (n.pos.y || 0) + 1.9, n.pos.z + (Math.random() - 0.5) * 0.5), { count: 1, color: 0xfff2b0, speed: 0.6, life: 0.4, size: 0.07 });
          continue;
        }
        try { emitAt(this.audio, n.pos, () => n.update(dt)); } catch (e) {
          reportWorldError('NPC', e);
          n.alive = false;
          try { n.dispose && n.dispose(); } catch { /* já saiu do jogo */ }
        }
      }
      for (let i = this.npcs.length - 1; i >= 0; i--) if (!this.npcs[i].alive) this.npcs.splice(i, 1);
      this.separate();
      try { this.projectiles.update(dt); } catch (e) { reportWorldError('projétil', e); try { this.projectiles.clear(); } catch { /* idem */ } }
      if (this.fieldProps) this.fieldProps.update(dt);
    } else {
      for (const f of this.fighters) f.updatePresentation(dt);
    }
    this.fx.update(dt);
    // OUTRO LADO: a dungeon escolhe o que a câmera enquadra (o jogador e um ponto à frente na exploração)
    this.updateCamera(dt);
    if (this.arena.focus !== undefined) this.arena.focus = this.fighters[0].pos;
  }

  updateCamera(dt) {
    if (this.field) this.field.pre(dt);
    this.cameraRig.update(dt, this.cameraFocus ? this.cameraFocus() : this.fighters);
    if (this.field) this.field.post(dt);
  }

  // corpos não se sobrepõem
  separate() {
    if (this.hostButtonGame?.phase === 'running') return;
    const [a, b] = this.fighters;
    if (!a.visible || !b.visible || a.lurking || b.lurking) return;
    const dx = b.pos.x - a.pos.x;
    const dz = b.pos.z - a.pos.z;
    const d = Math.hypot(dx, dz);
    const min = a.radius + b.radius;
    if (d < min && d > 1e-4 && Math.abs(a.pos.y - b.pos.y) < 1.5) {
      const push = (min - d) / 2;
      a.pos.x -= (dx / d) * push;
      a.pos.z -= (dz / d) * push;
      b.pos.x += (dx / d) * push;
      b.pos.z += (dz / d) * push;
    }
  }

  dispose() {
    this.clearTickers();
    this.clearNpcs();
    if (this.dressing) { this.dressing.dispose(); this.dressing = null; }
    for (const f of this.fighters || []) { if (f.assists) for (const a of f.assists) a.reset(); if (f.teamGuests) { for (const a of f.teamGuests) a.reset(); f.teamGuests = null; } }
    for (const f of this.fighters || []) if (f.ragdoll) { f.ragdoll.dispose(); f.ragdoll = null; }
    this.endCinematic();
    this.audio.stopAllLoops();
    if (this.audio.setAcoustics) this.audio.setAcoustics(null); // menus: sem eco
    this.audio.emitter = null;
    this.projectiles.clear();
    this.fx.clear();
    disposeSkeletons(this.scene);
    this.scene.traverse((o) => {
      // geometria/textura compartilhada dos modelos .glb: liberar aqui deixava os corpos INVISÍVEIS na seleção de
      // personagem depois de uma partida (só as armas, que são criadas por cópia, apareciam)
      if (o.geometry && !o.userData.sharedGeometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => { if (m.map && !m.userData.sharedMap) m.map.dispose(); m.dispose(); });
      }
    });
  }

  render() {
    const now = performance.now();
    const dt = this.lastRender ? Math.min(0.1, (now - this.lastRender) / 1000) : 0.016;
    this.lastRender = now;
    const kick = this.cameraRig && this.cameraRig.shakeTime > 0 ? this.cameraRig.shakeAmt * 1.5 : 0;
    this.post = postFX(this.renderer);
    const full = () => this.post.render(this.scene, this.camera, dt, this.screenMood(), kick, this.grade);
    if (this.field) this.field.render(this.renderer, full);
    else full();
  }

  // o clima da tela (render/postfx.js): especial > despertar > Outro Lado > pouca vida > normal
  screenMood() {
    if (this.cinematic) return this.cinematic.mood || MOOD.cinematic; // a cena pode trazer o clima dela (specials/eliteShot.js)
    const fs = this.fighters || [];
    if (fs.some((f) => f.findBuff && f.findBuff('awakened'))) return MOOD.awakened;
    if (this.blind) return MOOD.blind;
    if (this.cameraFocus) return MOOD.outroLado;
    const me = fs[this.viewSlot ?? 0];
    if (me && me.maxHealth && me.health > 0 && me.health / me.maxHealth < 0.25) return MOOD.lowHealth;
    return MOOD.base;
  }
}

import * as THREE from 'three';
import { SETTINGS } from '../config/settings.js';
import { clamp, angleDiff } from '../core/util.js';

// Câmera de luta em arena, no estilo dos jogos de arena 3D (ref.: Naruto Storm 4):
//  - mira o ponto médio entre os dois e fica de LADO para a linha que os une
//  - essa linha não "vira" 180° quando os dois trocam de lugar (sem flip)
//  - quando estão colados, congela a direção (evita giro à toa)
//  - gira com velocidade angular limitada (teleporte/puxão não chicoteiam a câmera)
//  - distância e altura amortecidas separadamente; pulo quase não mexe na altura
//  - objetos do cenário entre a câmera e os lutadores ficam transparentes
//    (em vez de empurrar a câmera para frente aos trancos)
//  - toca planos cinematográficos nos especiais
const v1 = new THREE.Vector3();
const ray = new THREE.Raycaster();

export const CAMERA_CFG = {
  fov: 46,
  minDistance: 6.2,
  maxDistance: 24,
  margin: 2.2, // espaço extra nas laterais da tela
  baseHeight: 1.7,
  heightPerDistance: 0.17,
  lookHeight: 1.05,
  yawBias: 0.16, // leve rotação em 3/4 (rad) para dar profundidade
  maxYawSpeed: 2.2, // rad/s
  yawDamping: 5,
  distanceDamping: 3.2,
  targetDamping: 7,
  freezeAxisBelow: 1.6, // metros: abaixo disso a direção não muda
  occluderOpacity: 0.28,
};

// câmera em 3ª pessoa do OUTRO LADO (updateChase)
// VISTA DE CIMA (dono, 2026-11-21: "a câmera do labirinto poderia ser top-down, visão aérea como DOTA, LoL"): alta,
// inclinada, sem girar (alinhada à grade do labirinto); o personagem vira para onde anda
// mais perto (dono, 2026-11-21: "não pode revelar muito do labirinto, tem que ter um close maior"): ~1 célula em volta
export const TOPDOWN_CFG = { height: 7.5, back: 3.2, fov: 46, follow: 7, yawRate: 5 };
export const CHASE_CFG = {
  fov: 58,
  distance: 4.4,
  fightDistance: 5.2,
  height: 2.3,
  lookHeight: 1.25,
  shoulder: 0.55,
  ahead: 2.2, // explorando: olha este tanto à frente
  focusBias: 0.3, // lutando: o olhar vai 30% do jogador até o inimigo
  yawDamping: 4,
  followDamping: 1.6,
  maxYawSpeed: 2.6,
  distanceDamping: 3,
  targetDamping: 8,
  // CÂMERA LIVRE (pedido do dono, 2026-11-05): o jogador gira a câmera e o personagem gira junto
  stickYaw: 3.2, // rad/s com o analógico no fim
  stickPitch: 1.6,
  mouseYaw: 0.0032, // rad por pixel
  mousePitch: 0.0024,
  pitchMin: -0.45, // olhando para cima (a câmera desce)
  pitchMax: 0.7, // olhando para baixo (a câmera sobe)
  wallMargin: 0.35, // a câmera nunca chega mais perto que isto de uma parede (nunca atravessa)
  near: 0.12, // corte de perto na 3ª pessoa: menor que a folga da parede, senão ela some
  ceiling: 2.95, // abaixo do teto da casa
  lockRate: 7, // TRAVA NO INIMIGO: quão rápido a câmera vira para o alvo
  lockYawSpeed: 6, // rad/s no máximo
};

// transições da câmera de cutscenes (segundos): entrar na cinemática, de um plano para o outro, voltar à luta
export const CUTSCENE = { enter: 0.3, between: 0.16, exit: 0.4, maxSpeed: 30 };
const smoothstep = (t) => t * t * (3 - 2 * t);
// leva `to` no máximo a CUTSCENE.maxSpeed (m/s) de `from` (altera `to`)
function follow(from, to, dt) {
  const d = from.distanceTo(to);
  const max = CUTSCENE.maxSpeed * dt;
  if (d > max) to.lerpVectors(from, to, Math.max(max / d, Math.min(1, dt * 12)));
}

const THUMB_SHIFT = { duel: 0.09, chase: 0.05, margin: 0.9 }; // fração da largura que a cena desliza; margem em metros

export class CameraRig {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;
    this.pos = new THREE.Vector3(0, 6, 14);
    this.look = new THREE.Vector3(0, 1, 0);
    this.target = new THREE.Vector3(0, 1, 0);
    this.axis = new THREE.Vector3(1, 0, 0); // direção P1 → P2 sem sinal "pulando"
    this.yaw = 0; // ângulo atual da câmera em volta do ponto médio
    this.distance = 12;
    this.height = 3.5;
    this.shots = null;
    this.shakeAmt = 0;
    this.shakeTime = 0;
    this.basis = { forward: new THREE.Vector3(0, 0, -1), right: new THREE.Vector3(1, 0, 0) };
    this.faded = new Map(); // objeto → tempo restante transparente
    camera.fov = CAMERA_CFG.fov;
  }

  // 2.4 — CÂMERA DE CUTSCENES: sem cortes bruscos. A cinemática começa saindo de onde a câmera de luta estava, cada
  // plano novo chega num movimento curto e suave a partir de onde o anterior parou (um plano pode pedir o corte seco do
  // cinema com `cut: true`, ou mudar a duração da transição com `blend`), e no fim a câmera volta à luta sem pular.
  playShots(shots) {
    this.shots = { list: shots, i: 0, t: 0, from: this.blendFrom(), blendT: 0, blendDur: shots[0] && shots[0].cut ? 0 : CUTSCENE.enter };
    this.lookBack = null;
  }

  blendFrom() {
    return { pos: this.pos.clone(), look: this.look.clone() };
  }

  stopShots() {
    if (this.shots && this.chase) { this.lookBack = null; this.shots = null; return; } // 3ª pessoa: o updateChase volta sozinho
    if (this.shots) {
      // volta para o enquadramento de luta a partir de onde a cinematic parou: mesma posição (direção, distância e
      // ALTURA tiradas dela) e o olhar desliza do ponto da cena até o meio dos lutadores
      const mid = this.midpoint(this.world.fighters);
      const d = v1.subVectors(this.pos, mid).setY(0);
      if (d.lengthSq() > 0.01) this.yaw = Math.atan2(d.x, d.z);
      // sem limitar ao mínimo da luta aqui: o amortecimento leva até a distância certa (limitar fazia a câmera pular)
      this.distance = Math.max(0.5, d.length());
      this.height = this.pos.y - mid.y;
      this.target.copy(mid);
      this.lookBack = { from: this.look.clone(), t: 0 };
    }
    this.shots = null;
  }

  shake(amount, time) {
    if (SETTINGS.reduceFx) amount *= 0.25; // EFEITOS DE TELA REDUZIDOS: o tremor quase some
    this.shakeAmt = Math.max(this.shakeAmt, amount);
    this.shakeTime = Math.max(this.shakeTime, time);
  }

  // Posiciona na hora (início de rodada)
  snap(fighters) {
    if (fighters.length === 2) {
      const [a, b] = fighters;
      this.axis.subVectors(b.pos, a.pos).setY(0).normalize();
      // P1 à esquerda da tela
      this.yaw = this.desiredYaw();
      this.distance = this.desiredDistance(fighters);
      this.height = CAMERA_CFG.baseHeight + this.distance * CAMERA_CFG.heightPerDistance;
      this.target.copy(this.midpoint(fighters));
    }
    this.update(0, fighters, true);
  }

  midpoint(fighters) {
    const [a, b] = fighters;
    const m = new THREE.Vector3().addVectors(a.pos, b.pos).multiplyScalar(0.5);
    // pulo mexe pouco na altura do alvo
    // combo aéreo: a câmera sobe junto (mantém os dois no quadro)
    m.y = Math.max(a.pos.y, b.pos.y) * 0.6 + CAMERA_CFG.lookHeight;
    // forma gigante (Deus da Morte, size 2): mira mais alto para caber o corpo inteiro
    const big = Math.max(a.size || 1, b.size || 1);
    if (big > 1) m.y += (big - 1) * 0.9;
    return m;
  }

  // Ângulo em que a câmera fica de lado para a linha P1→P2, com P1 à esquerda
  desiredYaw() {
    // perpendicular "à direita" da linha (vista de cima): câmera olhando para o meio
    const px = -this.axis.z;
    const pz = this.axis.x;
    return Math.atan2(px, pz) - CAMERA_CFG.yawBias;
  }

  desiredDistance(fighters) {
    const [a, b] = fighters;
    const sep = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
    const vfov = (this.camera.fov * Math.PI) / 180;
    // janela minimizada / tela de tamanho zero: aspect vira NaN (0/0) e a distância, a câmera e a direção do controle
    // viravam NaN — os lutadores sumiam da arena (posição NaN) para sempre. Usa 16:9 enquanto não houver tamanho.
    const asp = Number.isFinite(this.camera.aspect) && this.camera.aspect > 0 ? this.camera.aspect : 16 / 9;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * asp);
    // no celular os dedos cobrem a borda: um pouco mais de folga dos lados (não na partida online, onde a distância
    // entra na conta da câmera dos dois aparelhos)
    const thumbs = !this.world.netplay && typeof document !== 'undefined' && document.body.classList.contains('touch-ui') ? THUMB_SHIFT.margin : 0;
    const fitW = (sep / 2 + CAMERA_CFG.margin + thumbs) / Math.tan(hfov / 2);
    const vert = Math.abs(a.pos.y - b.pos.y);
    const big = Math.max(a.size || 1, b.size || 1);
    const fitH = (vert / 2 + 1.6 * big) / Math.tan(vfov / 2);
    return clamp(Math.max(fitW, fitH), CAMERA_CFG.minDistance, CAMERA_CFG.maxDistance);
  }

  // CELULAR: os botões cobrem um lado da tela, então a imagem desliza para o lado do joystick e os dois lutadores ficam
  // no pedaço livre. É só a janela da projeção (setViewOffset): posição, giro e a direção do controle não mudam, e a
  // partida online continua igual nos dois aparelhos. Em cinemática e menu volta ao centro.
  frameForThumbs(dt, snap) {
    const cam = this.camera;
    const cls = typeof document !== 'undefined' ? document.body.classList : null;
    const on = cls && cls.contains('touch-ui') && !this.shots && !cls.contains('pve-talking');
    const want = on ? (this.chase ? THUMB_SHIFT.chase : THUMB_SHIFT.duel) * (cls.contains('touch-mirror') ? -1 : 1) : 0;
    const cur = this.thumb || 0;
    this.thumb = snap ? want : cur + (want - cur) * Math.min(1, dt * 4);
    if (Math.abs(this.thumb) < 0.001) { if (cam.view && cam.view.enabled) cam.clearViewOffset(); return; }
    const a = Number.isFinite(cam.aspect) && cam.aspect > 0 ? cam.aspect : 16 / 9;
    cam.setViewOffset(a, 1, this.thumb * a, 0, a, 1);
  }

  // o chão de referência da câmera (v6.5.0, dono: "a câmera bate no teto e fica tudo preto quando pula de uma plataforma
  // pra outra"): no ar, o groundY é o que está EMBAIXO — sobre o precipício das pilastras da Torre ele vira o fundo do
  // fosso (−40) e a câmera despencava junto, no meio do pulo. Agora vale o último chão pisado; só desce se o lutador
  // cair de verdade abaixo dele
  camGround(p) {
    const gy = p.groundY || 0;
    if (p.onGround || this._gp !== p) { this._gp = p; this._lastGround = gy; return gy; }
    if (gy > this._lastGround) this._lastGround = gy; // pulou para um degrau mais alto
    return Math.min(this._lastGround, Math.max(gy, p.pos.y));
  }

  update(dt, fighters, snap = false) {
    // lutador escondido da tela (Jae da CPU no "Shhh..."): a câmera enquadra onde ele foi visto por último, senão o
    // enquadramento entregava a posição dele (Fighter.camPos)
    fighters = fighters.map((f) => (f.camPos ? { pos: f.camPos, size: f.size } : f));
    const cam = this.camera;
    const C = CAMERA_CFG;
    if (this.shots) {
      const s = this.shots;
      let shot = s.list[s.i];
      s.t += dt;
      while (shot && s.t > shot.dur && s.i < s.list.length - 1) {
        s.t -= shot.dur;
        s.i++;
        shot = s.list[s.i];
        // plano novo: parte de onde o anterior parou
        s.from = this.blendFrom();
        s.blendT = 0;
        s.blendDur = shot.cut ? 0 : shot.blend ?? CUTSCENE.between;
      }
      // rede de segurança: o último plano acabou há 1 s e não há cena em andamento — ninguém vai soltar; volta à luta
      if (shot && s.i === s.list.length - 1 && s.t > shot.dur + 1 && !(this.world && this.world.cinematic)) { this.stopShots(); return this.update(dt, fighters, snap); }
      if (shot) {
        const k = clamp(s.t / shot.dur, 0, 1);
        // cópias: um plano pode devolver sempre o mesmo vetor (a mistura e o recuo mexem neles)
        const p = shot.pos(k).clone();
        const l = shot.look(k).clone();
        // plano com conta inválida (personagem sumido): fica onde está em vez de ir para NaN
        if (Number.isFinite(p.x + p.y + p.z) && Number.isFinite(l.x + l.y + l.z)) {
          this.clampToArena(p, shot.low); // low: a câmera rente ao chão
          this.avoidSolids(dt, l, p);
          s.blendT += dt;
          if (s.blendDur > 0 && s.blendT < s.blendDur) {
            const e = smoothstep(s.blendT / s.blendDur);
            p.lerpVectors(s.from.pos, p, e);
            l.lerpVectors(s.from.look, l, e);
          } else if (!shot.cut && dt > 0) {
            // o personagem do plano TELEPORTOU/atravessou (Ato Final do Arnaldo): em vez de a câmera pular junto, ela
            // corre até lá numa varrida rápida (velocidade máxima CUTSCENE.maxSpeed)
            follow(this.pos, p, dt);
            follow(this.look, l, dt);
          }
          this.pos.copy(p);
          this.look.copy(l);
        }
        if (shot.cut && s.lensOf !== shot) { s.lensOf = shot; cam.fov = shot.fov || 45; } // no corte seco a lente troca junto
        cam.fov += ((shot.fov || 45) - cam.fov) * Math.min(1, dt * 10);
      }
    } else if (this.chase) {
      this.updateChase(dt, this.chase(), snap);
    } else if (fighters.length === 2) {
      const [a, b] = fighters;
      const sep = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
      // linha entre os dois: sem flip e congelada quando estão colados
      if (sep > C.freezeAxisBelow) {
        const nx = (b.pos.x - a.pos.x) / sep;
        const nz = (b.pos.z - a.pos.z) / sep;
        if (nx * this.axis.x + nz * this.axis.z < 0) this.axis.set(-nx, 0, -nz);
        else this.axis.set(nx, 0, nz);
      }
      // giro suave com velocidade máxima
      const want = this.desiredYaw();
      const diff = angleDiff(this.yaw, want);
      const step = snap ? diff : clamp(diff * Math.min(1, dt * C.yawDamping), -C.maxYawSpeed * dt, C.maxYawSpeed * dt);
      this.yaw += step;

      const wantDist = this.desiredDistance(fighters);
      this.distance += (wantDist - this.distance) * (snap ? 1 : Math.min(1, dt * C.distanceDamping));
      const wantH = C.baseHeight + this.distance * C.heightPerDistance;
      this.height += (wantH - this.height) * (snap ? 1 : Math.min(1, dt * C.distanceDamping));

      const mid = this.midpoint(fighters);
      this.target.lerp(mid, snap ? 1 : Math.min(1, dt * C.targetDamping));
      this.pos.set(
        this.target.x + Math.sin(this.yaw) * this.distance,
        this.target.y + this.height,
        this.target.z + Math.cos(this.yaw) * this.distance,
      );
      this.clampToArena(this.pos);
      this.avoidSolids(dt);
      this.look.copy(this.target);
      // saindo de uma cinemática: o olhar desliza do ponto da cena até os lutadores
      if (this.lookBack && !snap) {
        this.lookBack.t += dt / CUTSCENE.exit;
        if (this.lookBack.t >= 1) this.lookBack = null;
        else this.look.lerpVectors(this.lookBack.from, this.target, smoothstep(this.lookBack.t));
      }
      // se a parede não deixa recuar, abre a lente para continuar enquadrando os dois
      const real = this.pos.distanceTo(this.target);
      const full = Math.hypot(this.distance, this.height);
      let wantFov = C.fov;
      if (real < full - 0.05) {
        const t = Math.tan((C.fov * Math.PI) / 360) * (full / Math.max(1, real));
        wantFov = Math.min(84, (Math.atan(t) * 360) / Math.PI);
      }
      cam.fov += (wantFov - cam.fov) * (snap ? 1 : Math.min(1, dt * 5));
    }

    cam.position.copy(this.pos);
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      // tremor SUAVE (ondas que decaem), não um sorteio por quadro — o sorteio "chia" como estática
      const k = Math.max(0, Math.min(1, this.shakeTime / 0.3));
      const s = this.shakeAmt * k * k;
      this.shakeT = (this.shakeT || 0) + dt * 38;
      cam.position.x += Math.sin(this.shakeT * 1.7) * s * 0.5;
      cam.position.y += Math.sin(this.shakeT * 2.3 + 1.1) * s * 0.5;
      if (this.shakeTime <= 0) this.shakeAmt = 0;
    }
    cam.lookAt(this.look);
    // o corte de perto (near): na 3ª pessoa a câmera anda colada nas paredes; com o corte em 0,7 m a parede do lado era
    // cortada e dava para ver através dela (pedido do dono, 2026-11-06). Fora dela, 0,7 (os móveis colados não tapam a luta)
    const wantNear = this.chase ? CHASE_CFG.near : 0.7;
    if (cam.near !== wantNear) cam.near = wantNear;
    this.frameForThumbs(dt, snap);
    cam.updateProjectionMatrix();
    if (!this.noOcclusion) this.updateOcclusion(fighters, dt); // a 2ª câmera do coop não mexe nas paredes (a 1ª cuida)

    // base para movimentação relativa à câmera. Na LAN vem só do ângulo da câmera (igual nos dois computadores; a
    // posição real muda com o tamanho da janela e com paredes)
    if (this.world.netplay) this.basis.forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    else cam.getWorldDirection(this.basis.forward);
    this.basis.forward.y = 0;
    this.basis.forward.normalize();
    // nunca deixa o controle com direção inválida (o lutador iria para NaN)
    if (!Number.isFinite(this.basis.forward.x) || this.basis.forward.lengthSq() < 0.5) this.basis.forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.basis.right.set(-this.basis.forward.z, 0, this.basis.forward.x);
  }

  // OUTRO LADO: câmera FIXA EM 3ª PESSOA, atrás do personagem (feedback do dono, 2026-11-05). Sem analógico livre:
  //  - com inimigo (`focus`): fica atrás do jogador olhando para o inimigo (frente do controle = na direção dele)
  //  - sem inimigo: volta devagar para as costas de quem anda; andando PARA a câmera ela não gira (senão o controle,
  //    que é relativo à câmera, rodava o personagem sem parar)
  updateChase(dt, c, snap = false) {
    const K = CHASE_CFG;
    this._dt = dt;
    if (snap) this.chaseFree = 1;
    const p = c.player;
    if (c.topDown) {
      const T = TOPDOWN_CFG;
      // gira até o múltiplo de 90° mais perto (a grade do labirinto fica reta na tela) e para
      const want = Math.round(this.yaw / (Math.PI / 2)) * (Math.PI / 2);
      this.yaw += snap ? angleDiff(this.yaw, want) : angleDiff(this.yaw, want) * Math.min(1, dt * T.yawRate);
      this.pitch = 0;
      const gy = this.camGround(p);
      this.target.lerp(v1.set(p.pos.x, gy + 0.6, p.pos.z), snap ? 1 : Math.min(1, dt * T.follow));
      const sy = Math.sin(this.yaw);
      const cy = Math.cos(this.yaw);
      this.distance = T.back;
      this.height = T.height;
      this.pos.set(this.target.x + sy * T.back, this.target.y + T.height, this.target.z + cy * T.back);
      this.look.copy(this.target);
      this.camera.fov += (T.fov - this.camera.fov) * (snap ? 1 : Math.min(1, dt * 5));
      return;
    }
    let want = null;
    let rate = K.yawDamping;
    if (c.focus) {
      const dx = p.pos.x - c.focus.x;
      const dz = p.pos.z - c.focus.z;
      if (dx * dx + dz * dz > 0.6) want = Math.atan2(dx, dz);
    } else {
      const sp = Math.hypot(p.vel.x, p.vel.z);
      if (sp > 0.8) {
        const vx = p.vel.x / sp;
        const vz = p.vel.z / sp;
        // frente da câmera = -(sin yaw, cos yaw); andando para longe dela: alinha nas costas
        const away = -(vx * Math.sin(this.yaw) + vz * Math.cos(this.yaw));
        if (away > -0.25) { want = Math.atan2(-vx, -vz); rate = K.followDamping * Math.min(1, sp / 4); }
      }
    }
    if (c.yaw !== undefined) { want = c.yaw; if (c.lockRate) rate = c.lockRate; }
    if (c.free) {
      // o jogador manda: nada de girar sozinho
      const L = c.look || {};
      want = null;
      this.yaw -= (L.x || 0) * K.stickYaw * dt + (L.mx || 0) * K.mouseYaw;
      this.pitch = clamp((this.pitch || 0) + (L.y || 0) * K.stickPitch * dt + (L.my || 0) * K.mousePitch, K.pitchMin, K.pitchMax);
    }
    if (want !== null) {
      const diff = angleDiff(this.yaw, want);
      const maxSpd = c.lockRate ? K.lockYawSpeed : K.maxYawSpeed;
      this.yaw += snap ? diff : clamp(diff * Math.min(1, dt * rate), -maxSpd * dt, maxSpd * dt);
      if (c.lockRate) this.pitch = (this.pitch || 0) * Math.max(0, 1 - dt * 3); // travado: a inclinação volta ao normal
    }
    const k = snap ? 1 : Math.min(1, dt * K.distanceDamping);
    const wantDist = c.dist ?? (c.focus ? K.fightDistance : K.distance);
    this.distance += (wantDist - this.distance) * k;
    const pitch = c.free ? this.pitch || 0 : 0;
    this.height += ((c.height ?? K.height) + pitch * 1.6 - this.height) * k;
    const sy = Math.sin(this.yaw);
    const cy = Math.cos(this.yaw);
    // o alvo: o peito do jogador, puxado um pouco para o inimigo (ou para a frente, explorando)
    const gy = this.camGround(p); // em cima da escada a câmera sobe junto (o pulo continua amortecido)
    const want3 = v1.set(p.pos.x, gy + (p.pos.y - gy) * 0.6 + K.lookHeight, p.pos.z);
    if (c.focus) want3.lerp(new THREE.Vector3(c.focus.x, (c.focus.y || 0) + K.lookHeight, c.focus.z), K.focusBias);
    else want3.addScaledVector(new THREE.Vector3(-sy, 0, -cy), K.ahead);
    if (c.free) want3.y -= pitch * 1.4;
    this.target.lerp(want3, snap ? 1 : Math.min(1, dt * K.targetDamping));
    // ombro: a câmera fica um pouco à direita (o personagem não tapa o que está na frente)
    this.pos.set(
      p.pos.x + sy * this.distance + cy * K.shoulder,
      gy + (p.pos.y - gy) * 0.5 + this.height,
      p.pos.z + cy * this.distance - sy * K.shoulder,
    );
    if (this.arena && this.arena.bounds) this.keepInside(p, K);
    else { this.clampToArena(this.pos); this.avoidSolids(dt); }
    // CAMPO COM ALTURA (fieldCam.js): a câmera não entra no morro atrás de quem anda nem dentro das casas
    const T = this.arena && this.arena.terrain;
    if (T) {
      this.avoidSolids(dt);
      const floor = T.heightAt(this.pos.x, this.pos.z) + 0.7;
      if (this.pos.y < floor) this.pos.y = floor;
    }
    this.look.copy(this.target);
    // sem espaço para recuar, a lente abre: o corpo inteiro continua no quadro
    const tight = this.arena?.camMargin !== undefined ? 20 * clamp(1 - (this.chaseFree ?? 1) / 0.75, 0, 1) : 0;
    this.camera.fov += (K.fov + tight - this.camera.fov) * (snap ? 1 : Math.min(1, dt * 5));
  }

  // a câmera da 3ª pessoa NUNCA sai da dungeon (pedido do dono). Paredes e cantos (pedido do dono, 2026-11-06):
  //  - ela DESLIZA pela parede (fica presa dentro da sala, mantendo a distância no eixo livre) em vez de mergulhar em
  //    cima do jogador pelo raio — no canto ela fica no canto, sem saltos;
  //  - móveis altos (armários, estantes) entre ela e o jogador a trazem para a frente deles;
  //  - a distância entra na hora (nunca atravessa) e volta devagar (sem trancos);
  //  - bem perto, o personagem fica translúcido (Fighter.camFade) para não tampar a vista.
  keepInside(p, K) {
    const arena = this.arena;
    const rects = arena.bounds.rects;
    const m = arena.camMargin ?? K.wallMargin; // (a rocha da Caverna recua para fora do retângulo: dá para encostar mais)
    const ox = p.pos.x;
    const oz = p.pos.z;
    const inRect = (r, x, z, mm) => x > r.minX + mm && x < r.maxX - mm && z > r.minZ + mm && z < r.maxZ - mm;
    const insideAll = (x, z) => rects.some((r) => inRect(r, x, z, m));
    // o retângulo de quem joga (ou o mais perto dele)
    let R = rects.find((r) => inRect(r, ox, oz, 0));
    if (!R) {
      let bd = Infinity;
      for (const r of rects) {
        const d = Math.hypot(ox - clamp(ox, r.minX, r.maxX), oz - clamp(oz, r.minZ, r.maxZ));
        if (d < bd) { bd = d; R = r; }
      }
    }
    let x = this.pos.x;
    let z = this.pos.z;
    // o ponto desejado vale se ele e o caminho até ele estão dentro (salas em L); senão desliza pela parede da sala
    const segOk = (tx, tz) => {
      const len = Math.hypot(tx - ox, tz - oz);
      const steps = Math.max(1, Math.ceil(len / 0.1));
      for (let i = 1; i <= steps; i++) if (!insideAll(ox + ((tx - ox) * i) / steps, oz + ((tz - oz) * i) / steps)) return false;
      return true;
    };
    // CAVERNA (dono, 2026-12-23: "nos túneis menores a câmera mostra a parede"): na emenda de dois corredores vale o que
    // deixa a câmera mais longe, não o primeiro da lista
    if (arena.camMargin !== undefined && R) {
      let far = -1;
      for (const r of rects) {
        if (!inRect(r, ox, oz, m)) continue;
        const dd = Math.hypot(clamp(x, r.minX + m, r.maxX - m) - ox, clamp(z, r.minZ + m, r.maxZ - m) - oz);
        if (dd > far + 0.05) { far = dd; R = r; }
      }
    }
    if (!segOk(x, z) && R) {
      x = clamp(x, R.minX + m, R.maxX - m);
      z = clamp(z, R.minZ + m, R.maxZ - m);
    }
    // móveis altos no caminho: a câmera para antes deles
    const tall = (arena.boxes || []).filter((bx) => (bx.h ?? 3) > 1.6);
    if (tall.length) {
      const len = Math.hypot(x - ox, z - oz);
      const steps = Math.max(1, Math.ceil(len / 0.06));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const px = ox + (x - ox) * t;
        const pz = oz + (z - oz) * t;
        if (tall.some((bx) => px > bx.minX - 0.15 && px < bx.maxX + 0.15 && pz > bx.minZ - 0.15 && pz < bx.maxZ + 0.15)) {
          const k = Math.max(0, (i - 1.5) / steps);
          x = ox + (x - ox) * k;
          z = oz + (z - oz) * k;
          break;
        }
      }
    }
    // a distância: entra na hora, volta devagar; a direção acompanha o deslize (sem salto)
    let dx = x - ox;
    let dz = z - oz;
    const want = Math.hypot(dx, dz);
    const prev = this.camReach ?? want;
    this.camReach = want < prev ? want : prev + (want - prev) * Math.min(1, (this._dt || 1 / 60) * 3);
    const reach = Math.max(0.45, this.camReach);
    if (want > 1e-3) { dx /= want; dz /= want; } else { dx = Math.sin(this.yaw); dz = Math.cos(this.yaw); }
    this.pos.x = ox + dx * reach;
    this.pos.z = oz + dz * reach;
    const f = reach / Math.max(0.5, this.distance);
    this.chaseFree = f;
    // perto da parede: desce um pouco para o ombro (de cima, perto, ela só via o chão e o topo da cabeça)
    if (f < 0.7) { const k = 1 - f / 0.7; this.pos.y += (p.pos.y + 1.75 - this.pos.y) * k; this.target.y += (p.pos.y + 1.35 - this.target.y) * k * 0.6; }
    const gy2 = this.camGround(p);
    // world.camCeiling: a sala sem teto (o poço das pilastras da Torre) solta a câmera para cima
    this.pos.y = Math.min((this.world.camCeiling ?? K.ceiling) + gy2, Math.max(0.5 + gy2 * 0.8, this.pos.y));
    // bem perto: o personagem fica translúcido para não tampar a vista
    const near = Math.hypot(this.pos.x - ox, this.pos.y - (p.pos.y + 1.4), this.pos.z - oz);
    p.camFade = clamp((near - 0.55) / 0.75, 0.3, 1);
  }

  // Bloco grande do cenário (cidade/cemitério juntados numa peça só) entre os lutadores e a câmera: em vez de ficar
  // atrás dele, a câmera chega para a frente do obstáculo (a lente abre sozinha para continuar enquadrando)
  // O raio contra os blocos é caro (milhares de triângulos): é refeito 10x por segundo e a distância livre fica guardada
  // para os quadros do meio.
  // Na CINEMÁTICA (look/pos do plano): o mesmo, a partir do ponto que o plano olha — a câmera de um especial não entra
  // mais dentro de casa/muralha; para na frente do bloco (raio refeito a cada quadro: o plano se move rápido).
  avoidSolids(dt = 1 / 60, look = null, pos = this.pos) {
    const solids = this.arena && this.arena.solids;
    if (!solids || !solids.length) return;
    const from = v1.copy(look || this.target);
    if (!look) from.y += 0.6;
    const dir = new THREE.Vector3().subVectors(pos, from);
    const len = dir.length();
    if (len < (look ? 0.6 : 1)) return;
    dir.divideScalar(len);
    if (look) {
      ray.set(from, dir);
      ray.far = len;
      ray.firstHitOnly = true; // só o primeiro bloco importa (three-mesh-bvh)
      const hit = ray.intersectObjects(solids, false)[0];
      ray.firstHitOnly = false;
      if (hit && hit.distance > 0.5) pos.copy(from).addScaledVector(dir, hit.distance - 0.3);
      return;
    }
    this.solidTimer = (this.solidTimer || 0) - dt;
    if (this.solidTimer <= 0) {
      this.solidTimer = 0.1;
      ray.set(from, dir);
      ray.far = len;
      ray.firstHitOnly = true;
      const hit = ray.intersectObjects(solids, false)[0];
      ray.firstHitOnly = false;
      this.solidFree = hit && hit.distance > 1.5 ? hit.distance - 0.4 : null;
    }
    if (this.solidFree != null && this.solidFree < len) this.pos.copy(from).addScaledVector(dir, this.solidFree);
  }

  // a arena em volta do que a câmera olha: dentro de uma casa da vila (pve/casas.js) é a casa
  get arena() { const A = this.world.arena; return (A && A.annexAt && A.annexAt(this.target.x, this.target.z)) || A; }

  // Mantém a câmera dentro dos limites que a arena permitir (sem pulos bruscos)
  clampToArena(p, minY = 0.4) {
    const arena = this.arena;
    if (!arena) return;
    if (arena.clampCamera) {
      arena.clampCamera(p, this.world.fighters);
    } else {
      const maxR = arena.radius + 4;
      const r = Math.hypot(p.x, p.z);
      if (r > maxR) {
        p.x *= maxR / r;
        p.z *= maxR / r;
      }
    }
    if (p.y < minY) p.y = minY;
  }

  // Objetos entre a câmera e os lutadores ficam transparentes: raios até a cabeça, o peito e o quadril de cada um, e
  // também o objeto em que a câmera "entrou". Some na hora e volta 0,35 s depois de parar de tampar (sem piscar).
  updateOcclusion(fighters, dt = 1 / 60, force = false) {
    const occ = this.arena && this.arena.occluders;
    if (!occ || !occ.length) return;
    // 10x por segundo basta para sumir/voltar (os raios contra ~150 objetos custavam mais que a luta inteira)
    this.occTimer = (this.occTimer || 0) - dt;
    if (!force && this.occTimer > 0) return;
    dt = Math.max(dt, 0.1 - Math.max(0, this.occTimer));
    this.occTimer = 0.1;
    const cam = this.camera.position;
    const hits = new Set();
    for (const f of fighters) {
      if (!f.visible) continue;
      const chest = f.chestPos(v1);
      const s = f.def && f.def.stats && f.def.stats.size ? f.def.stats.size : 1;
      for (const dy of [0.55 * s, 0, -0.55 * s]) {
        const target = new THREE.Vector3(chest.x, chest.y + dy, chest.z);
        const dir = target.sub(cam);
        const len = dir.length();
        if (len < 0.5) continue;
        ray.set(cam, dir.divideScalar(len));
        ray.far = len - 0.4;
        for (const hit of ray.intersectObjects(occ, false)) hits.add(hit.object);
      }
    }
    // e o meio entre os dois: a estátua bem no centro da tela, entre eles, também some (Campo de Santo Berço)
    const vis = fighters.filter((f) => f.visible);
    if (vis.length >= 2) {
      const mid = vis[0].chestPos(new THREE.Vector3()).add(vis[1].chestPos(new THREE.Vector3())).multiplyScalar(0.5);
      const dir = mid.sub(cam);
      const len = dir.length();
      if (len > 0.5) {
        ray.set(cam, dir.divideScalar(len));
        ray.far = len - 0.4;
        for (const hit of ray.intersectObjects(occ, false)) hits.add(hit.object);
      }
    }
    for (const o of occ) {
      if (!o.userData.occBox) o.userData.occBox = new THREE.Box3().setFromObject(o).expandByScalar(0.3);
      if (o.userData.occBox.containsPoint(cam)) hits.add(o);
    }
    for (const o of hits) {
      if (!this.faded.has(o)) setFade(o, CAMERA_CFG.occluderOpacity);
      this.faded.set(o, 0.35);
    }
    for (const [o, t] of this.faded) {
      if (hits.has(o)) continue;
      if (t - dt > 0) this.faded.set(o, t - dt);
      else {
        setFade(o, 1);
        this.faded.delete(o);
      }
    }
  }
}

function setFade(obj, opacity) {
  // objetos do kit dividem o material: copia antes de deixar transparente (senão some toda casa igual)
  if (opacity < 1 && obj.userData.autoOcc && !obj.userData.ownMat) {
    obj.material = Array.isArray(obj.material) ? obj.material.map((m) => m.clone()) : obj.material.clone();
    obj.userData.ownMat = true;
  }
  const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
  for (const m of mats) {
    if (!m) continue;
    if (m.userData.fadeBase === undefined) m.userData.fadeBase = { t: m.transparent, o: m.opacity, d: m.depthWrite };
    const b = m.userData.fadeBase;
    m.transparent = opacity < 1 ? true : b.t;
    m.opacity = opacity < 1 ? opacity : b.o;
    m.depthWrite = opacity < 1 ? false : b.d;
    m.needsUpdate = true;
  }
}

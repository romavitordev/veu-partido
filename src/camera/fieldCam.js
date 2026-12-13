import * as THREE from 'three';
import { CameraRig } from './CameraRig.js';

// CÂMERA DO CAMPO DE BATALHA (Santo Berço — Campo; pedido do dono, 2026-12-11: "como o mapa é meio aberto a visão vai
// ter que ser 3ª pessoa como a do Outro Lado, e quando se aproximar do adversário ou usar um objeto do mapa pra
// arremessar a mira fixa no adversário. Pra poder explorar o mapa, por isso a tela ficaria dividida ao afastar e a
// câmera mudaria"):
//  - PERTO (menos de `near` m): a câmera de luta de sempre, uma só, enquadrando os dois; a mira fica travada no
//    adversário (Fighter.lockOn) e os dois andam pela mesma câmera;
//  - LONGE (mais de `far` m): cada um com a sua câmera em 3ª pessoa nas costas (CameraRig.updateChase, a do Outro
//    Lado), o corpo vira para onde anda e o analógico é relativo à câmera dele. Dois jogadores na mesma tela: TELA
//    DIVIDIDA lado a lado (P1 à esquerda); contra a CPU ou online, a tela inteira é de quem joga;
//  - ARREMESSO/GOLPE de longe: enquanto dura o ataque (e um pouco depois) a mira trava no adversário e a câmera olha
//    para ele;
//  - especial (cinemática) ou planos de câmera: tela inteira, câmera principal.
// Determinístico (online em lockstep): o modo e as duas câmeras andam só com a posição dos lutadores e o dt da
// simulação; a base do controle de cada lutador vem do ângulo da câmera dele (CameraRig com world.netplay).
export const FIELD_CAM = {
  near: 10, // m: abaixo disso, volta a câmera de luta (trava no adversário)
  far: 14, // m: acima disso, 3ª pessoa (e tela dividida com 2 na mesma tela); entre os dois, fica como está
  aimHold: 0.9, // s: depois do arremesso/golpe de longe, a mira segue travada mais este tanto
  ceiling: 40, // a 3ª pessoa do Outro Lado prende a câmera abaixo do teto da casa; no campo é céu aberto
  zoomSplit: 0.84, // a metade em pé abre um pouco a lente (como no coop do Outro Lado)
};

// estados em que o lutador está atacando/arremessando (a mira trava no adversário)
const AIMING = new Set(['attack', 'ranged', 'ability', 'specialStart', 'charging']);

export class FieldCamera {
  constructor(world) {
    this.world = world;
    this.mode = 'near';
    this.aimT = [0, 0];
    const main = world.cameraRig;
    const cam2 = new THREE.PerspectiveCamera(world.camera.fov, world.camera.aspect, 0.12, 600);
    this.rigs = [main, new CameraRig(cam2, world)];
    this.rigs[1].noOcclusion = true; // só uma câmera mexe na transparência das casas (a da tela de quem olha)
    world.camCeiling = FIELD_CAM.ceiling;
    if (world.camera.far < 600) { world.camera.far = 600; world.camera.updateProjectionMatrix(); }
  }

  // começo de cada round: volta à câmera de luta
  reset() {
    this.mode = 'near';
    this.aimT = [0, 0];
    this.rigs[0].chase = null;
    for (const f of this.world.fighters || []) { f.camBasis = null; f.lockOn = true; f.fieldLock = false; }
  }

  // os lutadores que um humano controla nesta tela (online: só o deste computador)
  viewers() {
    const fs = this.world.fighters || [];
    const v = this.world.viewSlot;
    if (v !== undefined && v !== null) return fs[v] ? [v] : [0];
    const h = fs.map((f, i) => (f.input && f.input.cpu ? -1 : i)).filter((i) => i >= 0);
    return h.length ? h : [0];
  }

  get split() {
    const w = this.world;
    return this.mode === 'far' && this.viewers().length > 1 && !w.cinematic && !w.cameraRig.shots;
  }

  // antes de world.cameraRig.update: escolhe o modo e prepara as câmeras
  pre(dt) {
    const w = this.world;
    const fs = w.fighters;
    if (!fs || fs.length < 2) return;
    const [a, b] = fs;
    const d = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
    const prev = this.mode;
    if (this.mode === 'near' && d > FIELD_CAM.far) this.mode = 'far';
    else if (this.mode === 'far' && d < FIELD_CAM.near) this.mode = 'near';
    if (prev !== this.mode && this.mode === 'far') {
      // a 2ª câmera nasce de onde a principal está (as metades abrem a partir da vista de luta)
      const [r0, r1] = this.rigs;
      r1.yaw = r0.yaw; r1.distance = r0.distance; r1.height = r0.height;
      r1.pos.copy(r0.pos); r1.target.copy(r0.target); r1.look.copy(r0.look);
    }
    fs.forEach((f, i) => {
      // R3 / F / Num5 (pedido do dono, 2026-12-11: "um botão para mira travar no adversário, como o R3 ... mesmo numa
      // distância que o golpe talvez não acerte"): liga/desliga a trava; com ela, a câmera longe olha para o adversário
      // (pela borda do botão segurado: um quadro com dois passos de simulação não liga e desliga de uma vez)
      const held = !!(f.input && f.input.held && f.input.held.lock);
      const edge = held && !f.lockHeld;
      f.lockHeld = held;
      if (edge) {
        f.fieldLock = !f.fieldLock;
        if (f.notify) f.notify(f.fieldLock ? 'MIRA TRAVADA' : 'MIRA LIVRE');
        this.world.audio.play('select', { volume: 0.5, pitch: f.fieldLock ? 1.2 : 0.8 });
      }
      this.aimT[i] = AIMING.has(f.state) || f.carryingProp || f.fieldLock ? FIELD_CAM.aimHold : Math.max(0, this.aimT[i] - dt);
      f.lockOn = this.mode === 'near' || this.aimT[i] > 0;
    });
    if (this.mode === 'near') {
      this.rigs[0].chase = null;
      for (const f of fs) f.camBasis = null;
      return;
    }
    // LONGE: cada um com a sua câmera nas costas; a principal é a de quem olha a tela (P1, ou o lado deste computador)
    const order = this.viewOrder();
    order.forEach((fi, ri) => {
      const f = fs[fi];
      const opp = fs[1 - fi];
      const rig = this.rigs[ri];
      rig.chase = () => ({ player: f, focus: this.aimT[fi] > 0 && opp ? opp.pos : null, lockRate: this.aimT[fi] > 0 ? 7 : undefined });
      f.camBasis = rig.basis;
    });
  }

  // a câmera principal (rigs[0] = world.camera) segue quem olha esta tela; a 2ª, o outro
  viewOrder() {
    const v = this.viewers();
    const first = v[0] ?? 0;
    return [first, 1 - first];
  }

  // depois de world.cameraRig.update: anda a 2ª câmera (só existe longe)
  post(dt) {
    if (this.mode !== 'far') return;
    const fs = this.world.fighters;
    const fi = this.viewOrder()[1];
    this.rigs[1].update(dt, [fs[fi]]);
  }

  // desenha: tela inteira (perto, especial, um jogador só) ou dividida lado a lado
  render(r, renderFull) {
    if (!this.split) return renderFull();
    const w = this.world;
    const size = r.getSize(new THREE.Vector2());
    const half = Math.floor(size.x / 2);
    // P1 sempre à esquerda (como na HUD)
    const order = this.viewOrder();
    const byFighter = [];
    order.forEach((fi, ri) => { byFighter[fi] = this.rigs[ri]; });
    r.setScissorTest(true);
    [0, 1].forEach((fi) => {
      const cam = byFighter[fi].camera;
      const wd = fi === 0 ? half : size.x - half;
      cam.aspect = wd / Math.max(1, size.y);
      cam.zoom = FIELD_CAM.zoomSplit;
      cam.updateProjectionMatrix();
      const x = fi === 0 ? 0 : half;
      r.setViewport(x, 0, wd, size.y);
      r.setScissor(x, 0, wd, size.y);
      r.render(w.scene, cam);
    });
    r.setScissorTest(false);
    r.setViewport(0, 0, size.x, size.y);
    // a câmera principal volta ao formato da tela inteira (a próxima tela inteira não sai esticada)
    const main = w.camera;
    main.aspect = size.x / Math.max(1, size.y);
    main.zoom = 1;
    main.updateProjectionMatrix();
  }
}

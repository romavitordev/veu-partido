// VIRAR LUZIDIO (Santo Berço; dono, 2026-12-18: "o personagem que ele esta ficar acizentado e ficar com um fade na tela,
// com ele ficando cego, por conta do simbolo. Que nem na série"). Cânone (O Segredo na Floresta, ep. 14): o Porteiro pede
// um cristal vermelho e desenha o Símbolo nas costas; quando termina, quem foi marcado se vê no espaço branco do Labirinto
// e só enxerga os companheiros, que continuam com cor.
// 1) a espiral vai sendo riscada nas costas; 2) de frente, a pele perde a cor; 3) a tela clareia até sumir tudo e volta
// pelos olhos de quem foi marcado: o mundo branco, só os amigos coloridos.
// Ocupa o lugar da caixa de fala, como a escolha e o duelo (pve/simbolo.js): o mundo fica parado e só esta cena anda.
// PROPOSTA: os tempos de MARK.
import * as THREE from 'three';

export const MARK = {
  draw: 2.6,     // a espiral riscada nas costas (s)
  gray: 3.2,     // a pele perdendo a cor, de frente
  white: 0.9,    // a tela toda branca, no corte para os olhos dele
  open: 2.2,     // a vista volta: só os companheiros aparecem
  fog: 2.4,      // a névoa branca que apaga o mundo (densidade) …
  fogAfter: 0.32, // … e a que fica depois, quando o jogo volta
  color: 0xe4e6e1,
};

const ease = (k) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

// em que ponto da cena está o instante t: a parte e quanto dela já passou (testada em tests/simbolo.test.js)
export function markStage(t) {
  const parts = [['draw', MARK.draw], ['gray', MARK.gray], ['white', MARK.white], ['open', MARK.open]];
  for (const [id, len] of parts) {
    if (t < len) return { id, k: Math.max(0, t) / len };
    t -= len;
  }
  return { id: 'done', k: 1 };
}

// o mundo branco: a névoa do cenário engole tudo, menos os `friends` (os materiais deles deixam de receber névoa)
export class WhiteWorld {
  constructor(world, friends) {
    const scene = world.scene;
    this.world = world;
    this.scene = scene;
    world.blind = true; // o clima da tela sem vinheta nem brilho (render/postfx.js MOOD.blind)
    this.old = { fog: scene.fog, bg: scene.background };
    this.mats = new Set();
    for (const r of friends) r.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.fog) this.mats.add(m); });
    for (const m of this.mats) { m.fog = false; m.needsUpdate = true; }
    scene.fog = new THREE.FogExp2(MARK.color, MARK.fog);
    scene.background = new THREE.Color(MARK.color);
  }

  // depois da cena o jogador volta a andar: o chão e as paredes perto dele aparecem um pouco
  thin() { if (this.scene.fog) this.scene.fog.density = MARK.fogAfter; }

  restore() {
    for (const m of this.mats) { m.fog = true; m.needsUpdate = true; }
    this.scene.fog = this.old.fog;
    this.scene.background = this.old.bg;
    this.world.blind = false;
    document.body.classList.remove('pve-blind');
  }
}

// a espiral riscada até `k` (0..1), em vermelho de cristal
function drawSpiral(x, k) {
  x.clearRect(0, 0, 256, 256);
  x.lineCap = 'round';
  x.strokeStyle = '#d3202a';
  x.shadowColor = '#ff3a3a';
  x.shadowBlur = 12;
  x.lineWidth = 11;
  x.beginPath();
  const end = Math.PI * 6.4 * k;
  for (let a = 0; a <= end; a += 0.08) {
    const r = 6 + a * 5.2;
    const px = 128 + Math.cos(a) * r;
    const py = 128 + Math.sin(a) * r;
    if (a === 0) x.moveTo(px, py); else x.lineTo(px, py);
  }
  x.stroke();
}

export class MarkScene {
  // fighter: quem leva; friends: os corpos que continuam com cor; shot: o plano que o Dungeon aplica a cada quadro
  // light: a luz emprestada do cenário, que segue junto da câmera; anims: os companheiros respiram durante a cena
  constructor(d, { fighter, friends, anims = [], shot, light }) {
    this.d = d;
    this.w = d.world;
    this.p = fighter;
    this.friends = friends;
    this.anims = anims;
    this.shot = shot;
    this.light = light;
    this.t = 0;
    this.beat = 0;
    const el = document.createElement('div');
    el.className = 'luz-white';
    document.body.appendChild(el);
    this.el = el;
    const yaw = fighter.yaw || 0;
    this.f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    this.side = new THREE.Vector3(this.f.z, 0, -this.f.x);
    fighter.anim.play('idle', { blend: 0.2 });
    fighter.rig.root.updateMatrixWorld(true);
    this.head = this.joint('hd', 1.6);
    this.back = this.joint('sp', 1.15);
    this.back.y += (this.head.y - this.back.y) * 0.45; // entre as escápulas
    this.addMark(yaw);
    this.w.audio.play('ritual', { volume: 0.7 });
    this.frame();
  }

  joint(name, up) {
    const j = this.p.rig.joints && this.p.rig.joints[name];
    return j ? j.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(this.p.pos.x, this.p.pos.y + up, this.p.pos.z);
  }

  // o Símbolo fica por cima do que ele veste (capa, mochila): o ponto das costas é achado com um raio
  addMark(yaw) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    this.ctx = c.getContext('2d');
    this.tex = new THREE.CanvasTexture(c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.34),
      new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, fog: false, depthWrite: false }),
    );
    const from = this.back.clone().addScaledVector(this.f, -2);
    const skins = [];
    this.p.rig.root.traverse((o) => { if (o.isMesh && o.visible && !o.userData.isOutline) skins.push(o); });
    const hit = new THREE.Raycaster(from, this.f, 0, 2.2).intersectObjects(skins, false)[0];
    m.position.copy(hit ? hit.point : this.back).addScaledVector(this.f, hit ? -0.05 : -0.3);
    m.rotation.y = yaw + Math.PI;
    m.renderOrder = 5;
    this.w.scene.add(m);
    this.mark = m;
  }

  // a câmera de cada parte
  frame() {
    const S = this.shot;
    if (this.stage === 'open' || this.stage === 'done') { // pelos olhos dele, nos companheiros
      const c = new THREE.Vector3();
      for (const r of this.friends) c.add(r.position);
      if (this.friends.length) c.divideScalar(this.friends.length); else c.copy(this.p.pos).addScaledVector(this.f, 3);
      S.pos.copy(this.head).addScaledVector(this.f, -0.25);
      S.look.set(c.x, this.head.y - 0.22, c.z);
      S.fov = 50;
    } else if (this.stage === 'gray' || this.stage === 'white') { // de frente para ele, chegando devagar
      const k = this.stage === 'white' ? 1 : this.k;
      S.pos.copy(this.head).addScaledVector(this.f, 1.5 - 0.35 * k).addScaledVector(this.side, 0.35);
      S.pos.y -= 0.02;
      S.look.copy(this.head);
      S.look.y -= 0.06;
      S.fov = 38;
    } else {
      S.pos.copy(this.back).addScaledVector(this.f, -1.75).addScaledVector(this.side, 0.4);
      S.pos.y += 0.2;
      S.look.copy(this.back);
      S.fov = 42;
    }
    const cam = this.w.camera;
    if (cam.fov !== S.fov) { cam.fov = S.fov; cam.updateProjectionMatrix(); }
    cam.position.copy(S.pos);
    cam.lookAt(S.look);
    const L = this.light;
    if (!L) return;
    L.position.copy(S.pos).addScaledVector(this.side, 0.5);
    L.position.y += 0.55;
    if (L.parent) { L.parent.updateWorldMatrix(true, false); L.parent.worldToLocal(L.position); }
    L.color.setHex(0xffe9d0);
    L.intensity = this.stage === 'gray' || this.stage === 'white' ? 1.5 : 3.2;
  }

  update(dt) {
    this.t += dt;
    const { id, k } = markStage(this.t);
    this.k = k;
    this.p.anim.update(dt);
    for (const a of this.anims) a.update(dt);
    this.w.fx.update(dt);
    if (id !== this.stage) this.enter(id);
    if (id === 'draw') {
      drawSpiral(this.ctx, ease(k));
      this.tex.needsUpdate = true;
    } else if (id === 'gray') {
      this.p.rig.setLuzidio?.(ease(k / 0.75));
      this.white(ease((k - 0.7) / 0.3), 0); // a vista começa a falhar
      if ((this.beat -= dt) <= 0) { this.beat = 0.85 - 0.35 * k; this.w.audio.play('heartbeat', { volume: 0.5 + 0.4 * k }); }
    } else if (id === 'open') this.white(1 - ease(k), 9 * (1 - ease(k)));
    this.frame();
    if (id !== 'done') return false;
    this.white(0, 0);
    this.close();
    return true;
  }

  enter(id) {
    this.stage = id;
    if (id === 'gray') {
      const at = this.back.clone().addScaledVector(this.f, -0.2);
      this.w.fx.burst(at, { count: 26, color: 0xff3a3a, speed: 1.6, up: 1, life: 0.9, size: 0.14 });
      this.w.audio.play('drain', { volume: 0.7 });
    }
    if (id === 'white') { this.white(1, 0); this.w.audio.play('whisper', { volume: 0.8 }); }
    if (id === 'open' || id === 'done') {
      if (this.world) return;
      this.mark.visible = false;
      this.p.rig.root.visible = false; // a câmera está nos olhos dele
      this.world = new WhiteWorld(this.w, [...this.friends, this.p.rig.root]);
      document.body.classList.add('pve-blind'); // sem a borda escura da tela
    }
  }

  white(a, blur) {
    this.el.style.opacity = a.toFixed(3);
    this.w.renderer.domElement.style.filter = blur > 0.05 ? `blur(${blur.toFixed(1)}px)` : '';
  }

  // terminada a cena (ou o modo fechado no meio dela): nada fica na tela
  close() {
    if (this.closed) return;
    this.closed = true;
    this.w.renderer.domElement.style.filter = '';
    this.el.remove();
    this.w.scene.remove(this.mark);
    this.mark.geometry.dispose();
    this.mark.material.dispose();
    this.tex.dispose();
  }
}

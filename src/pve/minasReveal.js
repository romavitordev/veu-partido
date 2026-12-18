// A REVELAÇÃO nas Minas (dono, 2026-12-18: "está muito rápida, não dá pra entender nada, não tem nenhuma cena mostrando o
// porteiro no meio dos cristais, olhe na wiki"). Cânone (wiki "O Porteiro" e "O Minerador", ep. 13): o Minerador ouve
// alguém RISCANDO a pedra preta; é o Porteiro, gravando o Símbolo Espiral nela com uma faca suja de sangue, para ninguém
// encostar. Surpreso, o Minerador se volta contra quem ele guiava. As falas são paráfrase.
import * as THREE from 'three';
import { MinasCutscene, orbitShot } from './minasFights.js';

const CARVE = 11; // segundos até o Símbolo ficar inteiro na pedra

// o Símbolo Espiral riscado aos poucos (k de 0 a 1): a espiral de dentro para fora e os sigilos em volta
function drawCarving(x, k) {
  x.clearRect(0, 0, 256, 256);
  x.lineCap = 'round';
  const turns = Math.PI * 7;
  const pass = (color, width) => {
    x.strokeStyle = color;
    x.lineWidth = width;
    x.beginPath();
    for (let a = 0; a < turns * Math.min(1, k / 0.75); a += 0.1) {
      const r = 5 + a * 3.5 + Math.sin(a * 9) * 1.3; // a mão treme: risco de faca, não de compasso
      x[a ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    }
    x.stroke();
    const n = Math.floor(Math.max(0, (k - 0.75) / 0.25) * 12);
    for (let i = 0; i < n; i++) {
      const a = (i / 12) * Math.PI * 2;
      const cx = 128 + Math.cos(a) * 108, cy = 128 + Math.sin(a) * 108, s = 8 + (i % 3) * 2;
      x.beginPath();
      x.moveTo(cx - s, cy - s * 0.6); x.lineTo(cx + s * 0.4, cy + s); x.lineTo(cx + s, cy - s * (i % 2 ? 1 : 0.2));
      x.stroke();
    }
  };
  pass('rgba(120,14,12,0.9)', 11); // o sangue da faca
  pass('#948a99', 4.5); // a pedra aberta
}

export class PorteiroReveal {
  constructor(m, onEnd) {
    this.m = m;
    this.d = m.d;
    this.onEnd = onEnd;
    this.scratchAt = 0.2;
    this.carving = true;
    this.stage();
    this.play();
  }

  // quem fica onde: o Porteiro no cristal grande do fundo, o grupo virado para ele e o Minerador atrás do grupo
  stage() {
    const m = this.m;
    const G = m.guide;
    const blacks = m.A.crystals.filter((c) => c.zone === 'pretos');
    // o maior cristal do meio da sala
    const C = blacks.reduce((a, b) => (b.r > a.r ? b : a));
    const dir = new THREE.Vector3(G.pos.x - C.x, 0, G.pos.z - C.z).normalize();
    const floor = m.floorAt(C.x, C.z);
    // a face do cristal na altura das mãos, vista do lado do grupo
    const im = this.d.world.arena.group?.getObjectByName('minas_cristais_pretos') || this.d.world.scene.getObjectByName('minas_cristais_pretos');
    const ray = new THREE.Raycaster(new THREE.Vector3(C.x + dir.x * 4, floor + 1.4, C.z + dir.z * 4), dir.clone().negate(), 0, 6);
    const hit = im && ray.intersectObject(im, false)[0];
    this.at = hit ? hit.point.clone() : new THREE.Vector3(C.x + dir.x * C.r * 0.7, floor + 1.4, C.z + dir.z * C.r * 0.7);
    const n = dir.clone();
    if (hit && hit.face) {
      const M = new THREE.Matrix4();
      im.getMatrixAt(hit.instanceId, M);
      n.copy(hit.face.normal).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(M.premultiply(im.matrixWorld))).normalize();
    }
    // a pedra riscada: fica lá depois da cena
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    this.ctx = c.getContext('2d');
    this.tex = new THREE.CanvasTexture(c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mark = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.mark.position.copy(this.at).addScaledVector(n, 0.04);
    this.mark.lookAt(this.mark.position.clone().add(n));
    this.mark.renderOrder = 3;
    m.group.add(this.mark);
    drawCarving(this.ctx, 0.2);
    const flat = new THREE.Vector3(n.x, 0, n.z).normalize();
    this.flat = flat;
    this.side = new THREE.Vector3(flat.z, 0, -flat.x);
    const spot = this.at.clone().addScaledVector(flat, 0.62).addScaledVector(this.side, 0.5);
    spot.y = m.floorAt(spot.x, spot.z);
    m.showPorteiro(spot, this.at);
    m.porteiroHideT = 0;
    this.P = m.porteiro;
    this.pos = spot;
    // a pose de riscar por cima da parada: o braço da faca na pedra, o corpo inclinado para ela
    this.swing = 0;
    if (this.P.anim) this.P.anim.poseFilter = (o) => {
      const w = this.swing;
      o.sp = [0.16, 0.12 + w * 0.05, 0]; o.hd = [0.05, -0.1, 0];
      o.sR = [-1.3 + w * 0.13, 0.12 + w * 0.2, 0]; o.eR = [-0.35 - w * 0.2, 0, 0];
      o.sL = [-0.35, 0, 0.2]; o.eL = [-0.5, 0, 0];
      return o;
    };
    this.addKnife();
    // o grupo se vira para o barulho
    for (const q of this.d.players) {
      if (q.state === 'ko') continue;
      q.yaw = Math.atan2(spot.x - q.pos.x, spot.z - q.pos.z);
      if (q.rig) q.rig.root.rotation.y = q.yaw;
    }
    G.yaw = Math.atan2(spot.x - G.pos.x, spot.z - G.pos.z);
    G.rig.root.rotation.y = G.yaw;
  }

  addKnife() {
    const hand = this.P.rig?.sockets?.handR;
    if (!hand) return;
    const K = new THREE.Group();
    const part = (geo, color, y, metal = 0) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: metal })); o.position.y = y; K.add(o); };
    part(new THREE.CylinderGeometry(0.018, 0.02, 0.13, 8), 0x3a2417, 0);
    part(new THREE.BoxGeometry(0.075, 0.016, 0.026), 0x6f6a62, -0.07, 0.6);
    const blade = new THREE.ConeGeometry(0.03, 0.27, 4);
    blade.rotateX(Math.PI);
    blade.scale(1, 1, 0.3);
    part(blade, 0x8e1612, -0.21, 0.3); // suja de sangue até o cabo
    K.rotation.x = -0.35;
    hand.add(K);
    this.knife = K;
  }

  // a lanterna do Minerador emprestada (uma luz nova recompilaria todos os materiais)
  aim(to, from, intensity, k = 0.6) {
    const L = this.m.helmet;
    if (!L) return;
    if (!this.lit) this.lit = { pos: L.position.clone(), color: L.color.getHex() };
    L.position.copy(to).lerp(from, k).addScaledVector(this.side, -0.9); // do lado do Símbolo, não da manga branca
    L.position.y = to.y + 1.3;
    if (L.parent) { L.parent.updateWorldMatrix(true, false); L.parent.worldToLocal(L.position); }
    L.color.setHex(0xffd9ae);
    L.intensity = intensity;
  }

  lightBack() {
    const L = this.m.helmet;
    if (!this.lit || !L) return;
    L.position.copy(this.lit.pos);
    L.color.setHex(this.lit.color);
    L.intensity = 16;
    this.lit = null;
  }

  play() {
    const m = this.m;
    const G = m.guide;
    const p = m.nearestPlayer(G.pos).p || this.d.player;
    const toP = Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
    this.toP = toP;
    const out = Math.atan2(this.flat.x, this.flat.z); // da pedra para a sala
    const at = this.mark.position;
    const look = (s, y) => ({ pos: s.pos, look: new THREE.Vector3(at.x, y, at.z) });
    // o Minerador vai para trás de quem está na frente, do lado de fora do olhar do grupo
    const back = new THREE.Vector3(p.pos.x + Math.sin(toP) * 1.9, 0, p.pos.z + Math.cos(toP) * 1.9);
    const canBack = m.inside(back.x, back.z) && !(m.A.blocksPoint && m.A.blocksPoint(back.clone().setY(m.floorAt(back.x, back.z) + 1), 0.6));
    const end = canBack ? back : G.pos.clone();
    const faceP = Math.atan2(p.pos.x - end.x, p.pos.z - end.z);
    const ally = this.d.thiago && !this.d.net ? 'thiago' : 'player';
    const shots = [
      orbitShot(m, G.pos, G.yaw + 0.45, 3, 1.9, 1.75, [p.pos]), // o Minerador para e escuta
      look(orbitShot(m, this.pos, out - 0.5, 4.4, 1.7, 1.3), at.y - 0.45), // o Porteiro de costas, entre os cristais
      look(orbitShot(m, at, out - 0.6, 2.3, 1.85, 1.3), at.y - 0.3), // a faca e o Símbolo, de perto
      orbitShot(m, this.pos, toP + 0.3, 2.6, 1.6, 1.2), // ele se vira para o grupo
      orbitShot(m, end, faceP + 0.5, 3.6, 0.9, 1.75, [p.pos]), // o Minerador, atrás do grupo, de baixo
      orbitShot(m, end, faceP - 0.45, 4.2, 1.3, 1.7, [p.pos]), // a picareta sobe
    ];
    const audio = (n, o) => this.d.world.audio?.play?.(n, o);
    const cut = new MinasCutscene(m, {
      anim: 'idle',
      lines: [
        { who: 'minerador', text: 'Esperem. Estão ouvindo isso? Tem alguém riscando a pedra.' },
        { who: 'player', text: 'Ali, no meio dos cristais. É o Porteiro!' },
        { who: ally, text: 'A faca está suja de sangue. Ele está gravando o Símbolo na pedra.' },
        { who: 'porteiro', text: 'Não deixem ele levar vocês até o cristal preto! Foi para isso que ele trouxe vocês!' },
        { who: 'minerador', text: 'Foi um erro feio vir até aqui, Porteiro.' },
        { who: 'minerador', text: 'Era só encostar. Não ia doer. Agora eu resolvo todo mundo de uma vez!' },
      ],
      shots,
      hush: { 0: 1.8, 1: 2.2, 2: 1.4, 4: 0.8 },
      beats: {
        1: () => { m.hideMarks?.(); this.aim(at, shots[1].pos, 15, 0.75); },
        2: () => this.aim(at, shots[2].pos, 3.5, 0.9),
        3: () => { // para de riscar e se vira
          this.carving = false;
          if (this.P.anim) { this.P.anim.poseFilter = null; this.P.anim.play('idle', { blend: 0.15 }); }
          if (this.P.rig) this.P.rig.root.rotation.y = toP;
          this.aim(this.pos.clone().setY(this.pos.y + 1.3), shots[3].pos, 5);
          audio('fearGaze', { volume: 0.5, pitch: 0.8 });
        },
        4: () => {
          this.lightBack();
          G.pos.set(end.x, m.floorAt(end.x, end.z), end.z);
          G.rig.root.position.copy(G.pos);
          G.yaw = faceP;
          G.rig.root.rotation.y = faceP;
          this.aim(G.pos.clone().setY(G.pos.y + 1.7), shots[4].pos, 6, 0.35);
          m.playGuide('idle');
          audio('heartbeat', { volume: 0.9 });
        },
        5: () => { m.playGuide('charge'); audio('scream', { volume: 0.6, pitch: 0.55 }); },
      },
      onEnd: () => this.finish(),
    });
    cut.tick = (dt) => this.tick(dt, cut);
    this.d.dialogue = cut;
  }

  // o braço vai e volta na pedra, com faísca e o ruído da faca; o Símbolo cresce junto
  tick(dt, cut) {
    const A = this.P.anim;
    if (A) A.update(dt);
    if (!this.carving) return;
    this.swing = Math.sin(cut.t * 8.5);
    drawCarving(this.ctx, Math.min(1, 0.2 + (cut.t / CARVE) * 0.8));
    this.tex.needsUpdate = true;
    if ((this.scratchAt -= dt) > 0) return;
    this.scratchAt = 0.36;
    const near = cut.i >= 1;
    this.d.world.audio?.play?.('clawHit', { volume: near ? 0.35 : 0.2, pitch: 1.9 + (Math.round(cut.t * 3) % 3) * 0.15 });
    if (near) this.d.world.fx.burst(this.mark.position.clone(), { count: 4, color: 0xffd2a0, speed: 1.1, life: 0.25, size: 0.05 });
  }

  finish() {
    if (this.P.anim) this.P.anim.poseFilter = null; // pulou a cena no meio
    if (this.P.rig) this.P.rig.root.rotation.y = this.toP;
    this.lightBack();
    drawCarving(this.ctx, 1);
    this.tex.needsUpdate = true;
    this.knife?.removeFromParent();
    this.m.porteiroHideT = 2.6; // recua para trás dos cristais; volta para curar e depois da luta
    this.onEnd();
  }
}

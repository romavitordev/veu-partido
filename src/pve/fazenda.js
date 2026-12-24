// A NOITE NA FAZENDA — o ATO 1 de Santo Berço (docs/SANTO-BERCO-FASE.md, D2/D13/D30). O que é só deste ato:
//  - a VACA JENNIFER, presa do lado de fora do celeiro (no cânone, a isca da noite): é a PRESA das criaturas do Lodo
//    (combat/npcs.js Marionette.pickPrey/strike, `isPrey`). Anel de vida no chão, como as lamparinas de Treb Ciach.
//    A morte não encerra a tentativa: bloqueia os bônus da Taverna; fardos de feno dos baús podem curá-la.
//  - a FAZENDEIRA, a dona dela (o modelo do elenco `fazendeira`, parada no mapa: não luta, não leva dano); fala nas
//    cenas (pve/scenes.js) e resmunga quando a vaca apanha;
//  - de onde as criaturas saem: da névoa da mata, atrás da Fazenda (o arco ao norte da vaca).
// PROPOSTA: a vida, a cura por feno, as posições e as falas curtas.
import * as THREE from 'three';
import { buildNpcModel } from '../models/npcRig.js';
import { buildModel, isModelLoaded } from '../models/index.js';
import { disposeClonedRig } from '../models/glbRig.js';
import { Animator } from '../anim/Animator.js';
import { resolveBody } from '../combat/positioning.js';
import { distXZ, yawTo } from '../core/util.js';
import { FARM } from './santoBercoFarmLayout.js';
import { HollowTree, ManancialChase } from './manancial.js';
import { t, tPhrase } from '../i18n/index.js';

const tb = (text) => tPhrase('sb3.', text);

export { FARM } from './santoBercoFarmLayout.js';


class Jennifer {
  constructor(act, hp) {
    this.act = act;
    this.isPrey = true;
    const C = FARM.cow;
    this.pos = new THREE.Vector3(C.x, 0, C.z);
    this.radius = C.radius;
    this.height = 2.3;
    this.maxHp = hp;
    this.hp = hp;
    this.state = 'idle';
    this.hitAt = -99;
  }
  get alive() { return this.state !== 'ko'; }
  chestPos(out = new THREE.Vector3()) { return out.set(this.pos.x, 1.4, this.pos.z); }
  hurt(dmg) {
    if (this.state === 'ko' || this.act.d.phase === 'dead') return;
    this.hp = Math.max(0, this.hp - dmg);
    this.hitAt = this.act.t;
    this.act.onCowHit();
    if (this.hp <= 0) { this.state = 'ko'; this.act.onCowLost(); }
  }
}

// A PORTA DO CELEIRO (FARM.barn): a presa das criaturas enquanto a Jennifer está lá dentro; quem joga conserta segurando o
// interagir (Dungeon: `isHold`, como o baú e o altar)
class BarnDoor {
  constructor(act, hp) {
    const B = FARM.barn;
    this.act = act;
    this.isPrey = true;
    this.isHold = true;
    this.isBarnDoor = true;
    this.holdTime = B.door.holdTime;
    this.pos = new THREE.Vector3(B.x - B.hw - 0.15, 0, B.z);
    this.radius = 0.8;
    this.height = 2.2;
    this.maxHp = hp;
    this.hp = hp;
    this.state = 'idle';
    this.hitAt = -99;
    this.k = 0;
  }
  get alive() { return this.state !== 'ko'; }
  chestPos(out = new THREE.Vector3()) { return out.set(this.pos.x, 1.2, this.pos.z); }
  charge(k) { this.k = k; }
  hurt(dmg) {
    if (this.state === 'ko' || this.act.d.phase === 'dead') return;
    this.hp = Math.max(0, this.hp - dmg);
    this.hitAt = this.act.t;
    this.act.onDoorHit();
    if (this.hp <= 0) { this.state = 'ko'; this.act.release(false); }
  }
}

export class FarmAct {
  constructor(d, W) {
    this.d = d;
    this.w = d.world;
    this.t = 0;
    this.cow = new Jennifer(this, FARM.hp[d.run.difficulty] || FARM.hp.normal);
    this.group = new THREE.Group();
    this.w.scene.add(this.group);
    this.buildCow();
    this.buildRing();
    this.buildFazendeira();
    // RETOMANDO depois que ela morreu: continua morta (antes a fase retomada trazia a vaca de volta)
    if (d.run.santoBercoJenniferAlive === false) {
      this.cow.hp = 0;
      this.cow.state = 'ko';
      this.dying = 1;
      d.farmLost = true;
    }
    this.warnAt = -99;
    this.calming = false;
    this.hayDropped = 0;
    this.hayQuota = 1 + Math.floor(Math.random() * 3);
    this.hayBales = [];
    // A CONVERSA (dono, 2026-12-13: "os diálogos não devem ser automáticos, apenas o inicial, você tem que ir e clicar um
    // botão para interagir com os npcs"): o que ela tem a dizer agora (null = só a fala de sempre) e se é a principal
    this.say = null; // { scene, main }
    this.buildMarker();
    this.buildBarn();
    this.tree = new HollowTree(this.w, (x, z) => this.groundAt(x, z));
    this.chase = null; // a perseguição do Manancial, antes da onda final (pve/manancial.js)
    this.talker = { isTalker: true, id: 'fazendeira', name: 'a Fazendeira', pos: new THREE.Vector3(FARM.fazendeira.x, 0, FARM.fazendeira.z) };
  }

  // as TAREFAS do ato (pve/tasks.js), montadas quando a lista existe
  setupTasks(T) {
    this.tasks = T;
    T.setMain('sb_jennifer', 'Proteja a Jennifer até a névoa recuar');
    T.add({ id: 'sb_metade', text: 'Não deixe a Jennifer cair abaixo da metade da vida', kind: 'optional' });
  }

  // o "!" em cima do chapéu: amarelo = a conversa da história; branco = um conselho opcional
  buildMarker() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const g = c.getContext('2d');
    g.font = 'bold 110px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 10;
    g.strokeStyle = '#120e08';
    g.strokeText('!', 32, 66);
    g.fillStyle = '#ffffff';
    g.fillText('!', 32, 66);
    const tex = new THREE.CanvasTexture(c);
    this.markMat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
    this.mark = new THREE.Sprite(this.markMat);
    this.mark.scale.set(0.42, 0.84, 1);
    this.mark.renderOrder = 10;
    this.mark.visible = false;
    this.group.add(this.mark);
  }

  // o plano da conversa (o "plano americano" de lado): os dois de perfil, ela à direita, a câmera a ~3,4 m do meio
  talkShot(p) {
    const F = FARM.fazendeira;
    const camera = FARM.camera.talk;
    const y = this.groundAt(F.x, F.z);
    const px = p ? p.pos.x : F.x;
    const pz = p ? p.pos.z : F.z + camera.defaultPlayerOffset;
    const dx = F.x - px;
    const dz = F.z - pz;
    const L = Math.hypot(dx, dz) || 1;
    const mx = (F.x + px) / 2;
    const mz = (F.z + pz) / 2;
    // a perpendicular para o lado do pasto aberto (o sul, onde não há celeiro atrás da câmera)
    let nx = -dz / L;
    let nz = dx / L;
    if (nz < 0) { nx = -nx; nz = -nz; }
    return { pos: new THREE.Vector3(mx + nx * camera.distance, y + camera.height, mz + nz * camera.distance), look: new THREE.Vector3(mx, y + camera.lookHeight, mz), fov: camera.fov };
  }

  // o que ela diz quando o jogador fala com ela (a cena de pve/scenes.js)
  // (com a Jennifer morta, as falas de sempre viram as do LUTO: antes ela dizia "a Pequenina tá viva" com a vaca no chão)
  talkScene() {
    if (this.say) return this.say.scene;
    if (this.day && this.remind) return this.remind; // as plantas que faltam (pve/hortas.js)
    return (this.day ? 'santo_berco_vila_fazendeira' : 'santo_berco_fazendeira') + (this.cow.alive ? '' : '_luto');
  }

  // a MANHÃ (pve/vila.js): a defesa acabou — o anel some (a vaca não é mais alvo) e ela ganha a fala de dia
  toDay() {
    this.day = true;
    this.say = null;
    this.group.children.forEach((o) => { if (o.geometry && o.geometry.type === 'RingGeometry') o.visible = false; });
  }

  // a conversa acabou
  onTalked(scene, _who) {
    if (this.day && this.d.vila) this.d.vila.explore('fazendeira'); // Explorar Santo Berço (pve/vila.js EXPLORE)
    if (/_fazendeira_(pede|plantas)$/.test(scene) && this.d.vila) { this.say = null; this.d.vila.hortas.onTalked(scene); return; }
    if (!this.say || this.say.scene !== scene) return;
    const main = this.say.main;
    this.say = null;
    if (scene.startsWith('santo_berco_fim') && this.tasks) this.tasks.complete('sb_fazendeira');
    if (scene === 'santo_berco_cobras' && this.tasks) this.tasks.complete('sb_conselho', 'Ouvir o conselho da Fazendeira');
    if (main && this.onEndTalk) { const f = this.onEndTalk; this.onEndTalk = null; f(); }
  }

  // uma onda vencida: depois da 2ª ela tem o conselho das cobras (opcional: quem não for falar não perde nada)
  onWaveDone(n) {
    if (n === 2 && !this.saidCobras) {
      this.saidCobras = true;
      this.say = { scene: 'santo_berco_cobras', main: false };
      this.d.pveHud.hint('A Fazendeira quer dizer alguma coisa: vá até ela (o " ! ") e aperte o botão de interagir');
      this.d.hintT = 6;
    } else if (this.say && !this.say.main) {
      this.say = null; // a onda seguinte começou e ninguém foi ouvir: o conselho passou
    }
    if (this.d.waves && n === this.d.waves.total - 1 && !this.chase) this.chase = new ManancialChase(this);
  }

  // o MANANCIAL feriu a Jennifer: perde um pouco de vida (sem passar da metade: a tarefa "sb_metade" é de quem joga) e fica
  // com a cicatriz da wiki
  wound(k) {
    const c = this.cow;
    c.hp = Math.min(c.hp, Math.max(c.hp - c.maxHp * k, c.maxHp * 0.5 + 1));
    this.scar();
  }
  scar() { if (this.scarMesh) this.scarMesh.visible = true; }

  // a NÉVOA GROSSA vencida: a história só anda falando com ela
  awaitEnd(onDone) {
    this.say = { scene: this.cow.alive ? 'santo_berco_fim' : 'santo_berco_fim_luto', main: true };
    this.onEndTalk = onDone;
    if (this.tasks) {
      // a Jennifer morreu (a fase segue, Dungeon.onFarmLost): a tarefa e a conquista de protegê-la não valem
      if (this.cow.alive) this.tasks.complete('sb_jennifer');
      else this.tasks.fail('sb_jennifer');
      if (this.cow.alive && this.tasks.has('sb_metade')) this.tasks.complete('sb_metade');
      this.tasks.setMain('sb_fazendeira', 'Fale com a Fazendeira');
    }
  }

  // o chão do Campo tem altura (arena/terrain.js); as criaturas andam em y 0, então o pasto escolhido é plano
  groundAt(x, z) {
    const T = this.w.arena && this.w.arena.terrain;
    return T ? Math.max(0, T.heightAt(x, z)) : 0;
  }

  // ---------------------------------------------------------------- a vaca, a estaca e a corrente
  buildCow() {
    const C = FARM.cow;
    const m = buildNpcModel('jennifer', { outline: 0.012, noOutline: ['glow'] });
    this.model = m;
    if (m) {
      m.root.position.set(C.x, this.groundAt(C.x, C.z), C.z);
      m.root.rotation.y = C.yaw;
      const scar = m.joint('cicatriz');
      if (scar) scar.visible = false; // a cicatriz é de depois do ataque do Manancial (scar(), abaixo)
      this.scarMesh = scar;
      this.group.add(m.root);
      this.J = { torso: m.joint('torso'), head: m.joint('head'), tail: m.joint('tail'), jaw: m.joint('jaw') };
      this.rest0 = Object.fromEntries(Object.entries(this.J).filter(([, o]) => o).map(([k, o]) => [k, o.rotation.clone()]));
    }
    // a ESTACA e a CORRENTE no pescoço (a isca da noite, cânone ep. 11)
    const stakeConfig = FARM.stake;
    const chainConfig = FARM.chain;
    const wood = new THREE.MeshLambertMaterial({ color: 0x4a3524 });
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(stakeConfig.radiusTop, stakeConfig.radiusBottom, stakeConfig.length, 7), wood);
    const fx = C.x + Math.sin(C.yaw) * stakeConfig.forward, fz = C.z + Math.cos(C.yaw) * stakeConfig.forward;
    stake.position.set(fx, stakeConfig.height, fz);
    const iron = new THREE.MeshLambertMaterial({ color: 0x2a2a2e });
    const neck = new THREE.Vector3(C.x + Math.sin(C.yaw) * chainConfig.neckForward, chainConfig.neckHeight, C.z + Math.cos(C.yaw) * chainConfig.neckForward);
    const top = new THREE.Vector3(fx, chainConfig.stakeTop, fz);
    const n = chainConfig.segments;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const p = neck.clone().lerp(top, k);
      p.y -= Math.sin(k * Math.PI) * chainConfig.sag; // a corrente cede no meio
      const link = new THREE.Mesh(new THREE.TorusGeometry(chainConfig.linkRadius, chainConfig.tubeRadius, 5, 8), iron);
      link.position.copy(p);
      link.rotation.set(i % 2 ? Math.PI / 2 : 0, C.yaw, 0);
      this.group.add(link);
    }
    this.group.add(stake);
  }

  // o ANEL no chão: o tamanho do arco é a vida da vaca (o mesmo jeito das lamparinas de Treb Ciach)
  buildRing() {
    const C = FARM.cow;
    const ring = FARM.healthRing;
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(ring.inner, ring.outer, ring.segments), this.ringMat);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.set(C.x, ring.y, C.z);
    const back = new THREE.Mesh(new THREE.RingGeometry(ring.inner, ring.outer, ring.segments), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
    back.rotation.x = -Math.PI / 2;
    back.position.set(C.x, ring.backY, C.z);
    this.shown = 1;
    this.group.add(back, this.ring);
  }

  // a FAZENDEIRA parada perto do celeiro, olhando a vaca (sem luta; o forcado vem no modelo)
  buildFazendeira() {
    if (!isModelLoaded('fazendeira')) return;
    try {
      const rig = buildModel('fazendeira');
      const F = FARM.fazendeira;
      rig.root.position.set(F.x, this.groundAt(F.x, F.z), F.z);
      rig.root.rotation.y = yawTo({ x: F.x, z: F.z }, { x: F.x - 1.2, z: F.z + 6 }); // de frente para o grupo que chega pelo sul
      this.fazRig = rig;
      this.fazAnim = new Animator(rig);
      this.fazAnim.play('idle', { blend: 0 });
      this.group.add(rig.root);
    } catch (e) {
      console.warn('Fazenda: a Fazendeira', e);
    }
  }

  // ---------------------------------------------------------------- o celeiro do pasto (FARM.barn)
  // o galpão: paredes de tábua vermelha, o telhado de duas águas, a porta de frente para a vaca (com o X branco) e a
  // caixa de colisão no mapa (quem joga e as criaturas contornam)
  buildBarn() {
    const B = FARM.barn;
    const g = new THREE.Group();
    const y0 = this.groundAt(B.x, B.z);
    g.position.set(B.x, y0, B.z);
    const red = new THREE.MeshLambertMaterial({ color: 0x7c2b22 });
    const white = new THREE.MeshLambertMaterial({ color: 0xd9d2c0 });
    const roofM = new THREE.MeshLambertMaterial({ color: 0x3b2c24 });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(B.hw * 2, B.wall, B.hd * 2), red);
    walls.position.y = B.wall / 2;
    g.add(walls);
    // as tábuas: faixas escuras na vertical (só nas duas faces compridas, que aparecem do pasto)
    const dark = new THREE.MeshLambertMaterial({ color: 0x5a1d17 });
    for (let i = -3; i <= 3; i++) for (const sz of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, B.wall, 0.02), dark);
      b.position.set(i * (B.hw / 3.5), B.wall / 2, sz * (B.hd + 0.01));
      g.add(b);
    }
    // o telhado: um prisma de duas águas ao longo de x, com beiral
    const tri = new THREE.Shape();
    tri.moveTo(-B.hd - 0.35, 0); tri.lineTo(B.hd + 0.35, 0); tri.lineTo(0, B.roof); tri.closePath();
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: B.hw * 2 + 0.4, bevelEnabled: false }), roofM);
    roof.rotation.y = Math.PI / 2;
    roof.position.set(-B.hw - 0.2, B.wall, 0);
    g.add(roof);
    // as quinas brancas
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.12, B.wall, 0.12), white);
      c.position.set(x * B.hw, B.wall / 2, z * B.hd);
      g.add(c);
    }
    // a PORTA (oeste): tábuas + o X branco; pivô na dobradiça para tombar quando cai
    const hinge = new THREE.Group();
    hinge.position.set(-B.hw - 0.04, 0, -0.85);
    const doorM = new THREE.MeshLambertMaterial({ color: 0x6a2219 });
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.05, 1.7), doorM);
    leaf.position.set(0, 1.03, 0.85);
    hinge.add(leaf);
    for (const a of [0.86, -0.86]) {
      const x = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 2.5), white);
      x.position.set(-0.05, 1.03, 0.85);
      x.rotation.x = a;
      hinge.add(x);
    }
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.9), white);
    frame.position.set(-B.hw - 0.05, 2.12, 0);
    g.add(frame, hinge);
    // o escuro de dentro, que só aparece com a porta escancarada ou caída
    const inside = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.0, 1.66), new THREE.MeshBasicMaterial({ color: 0x050304 }));
    inside.position.set(-B.hw - 0.012, 1.0, 0);
    g.add(inside);
    this.barnGroup = g;
    this.doorHinge = hinge;
    this.doorMat = doorM;
    this.group.add(g);
    // a colisão (caixa alinhada aos eixos)
    const A = this.w.arena;
    if (A) {
      this.barnBox = { minX: B.x - B.hw, maxX: B.x + B.hw, minZ: B.z - B.hd, maxZ: B.z + B.hd, name: 'celeiro_pasto' };
      (A.boxes || (A.boxes = [])).push(this.barnBox);
    }
    // o anel da porta (a vida dela), escondido até a Jennifer entrar
    const [ri, ro] = B.door.ring;
    this.doorRingMat = new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    this.doorRing = new THREE.Mesh(new THREE.RingGeometry(ri, ro, 40), this.doorRingMat);
    this.doorRing.rotation.x = -Math.PI / 2;
    this.doorRing.visible = false;
    this.group.add(this.doorRing);
    this.doorShown = 1;
    this.barn = 'open'; // 'open' (a vaca na estaca) | 'in' (no celeiro, a porta é a presa) | 'out' (saiu de novo: arrombado)
  }

  // a onda n começa: na metade da noite ela entra; na final, a névoa grossa arromba e ela sai (no "continuar" o estado
  // vem das ondas: quem retoma depois da metade já começa com ela lá dentro)
  onWaveStart(n, kind, total) {
    if (this.chase && kind === 'lodoFinal') this.chase.back = false; // a seta do pasto já cumpriu o papel
    if (this.day || !this.cow.alive) return;
    if (kind === 'lodoFinal') this.scar(); // quem retoma na onda final também a vê ferida
    if (kind === 'lodoFinal') { if (this.barn === 'in') this.release(true); return; }
    const at = Math.max(1, Math.floor((total - 1) * FARM.barn.shelterAt));
    if (this.barn === 'open' && n > at && !this.d.run?.santoBercoDoorBroken) this.shelter(n > at + 1);
  }

  // a Jennifer entra no celeiro
  shelter(quiet = false) {
    const B = FARM.barn;
    const d = this.d;
    this.barn = 'in';
    this.door = new BarnDoor(this, Math.round(this.cow.maxHp * B.door.hp));
    if (this.model) {
      this.w.fx.burst(this.cow.chestPos(), { count: 14, color: 0xd6dcc6, kind: 'smoke', speed: 1.2, up: 1, life: 0.8, size: 0.7, grow: 1 });
      this.model.root.visible = false;
    }
    this.ring.visible = false;
    this.doorRing.visible = true;
    this.doorRing.position.set(this.door.pos.x, 0.05 + this.groundAt(this.door.pos.x, this.door.pos.z), this.door.pos.z);
    if (this.tasks) this.tasks.setMain('sb_jennifer', tb('Não deixem a porta do celeiro cair'));
    if (quiet) return;
    d.hud.callout(tb('A JENNIFER ENTROU NO CELEIRO'), '#ffd84a');
    d.bark('fazendeira', tb('Pra dentro, Pequenina! E vocês: essa porta não cai, ouviram?'), 5.5);
    d.pveHud.hint(tb('As criaturas vão atrás da porta do celeiro: segure o interagir perto dela para consertar'));
    d.hintT = 7;
    d.audio.play('creak', { volume: 0.6, pitch: 0.7 });
  }

  // ela sai: a porta caiu (forced = false) ou a névoa grossa arrombou na onda final (forced = true)
  release(forced) {
    const d = this.d;
    this.barn = 'out';
    if (this.door) this.door.state = 'ko';
    if (!forced && d.run) d.run.santoBercoDoorBroken = true;
    this.doorRing.visible = false;
    if (this.model) this.model.root.visible = true;
    this.ring.visible = true;
    this.doorFall = 0;
    this.w.fx.burst(new THREE.Vector3(this.door.pos.x, 1, this.door.pos.z), { count: 22, color: 0x5a1d17, speed: 3, up: 1.5, life: 0.9, size: 0.18 });
    d.audio.play('creak', { volume: 0.9, pitch: 0.45 });
    if (this.tasks) this.tasks.setMain('sb_jennifer', 'Proteja a Jennifer até a névoa recuar');
    d.hud.callout(forced ? tb('A NÉVOA GROSSA ARROMBOU O CELEIRO') : tb('A PORTA DO CELEIRO CAIU'), '#ff9a3a');
    d.bark('fazendeira', forced ? tb('Arrombaram o celeiro! Ela saiu correndo pra estaca, cuidem dela!') : tb('A porta caiu! A Pequenina fugiu lá pra fora!'), 5);
  }

  onDoorHit() {
    if (this.t - (this.doorWarnAt ?? -99) > 7) {
      this.doorWarnAt = this.t;
      this.d.hud.callout(tb('ESTÃO ARROMBANDO A PORTA DO CELEIRO'), '#ff9a3a');
      this.d.audio.play('creak', { volume: 0.5, pitch: 0.6 });
    }
  }

  // o alvo do interagir: a porta ferida enquanto ela está lá dentro
  barnDoor() { return this.barn === 'in' && this.door && this.door.alive && this.door.hp < this.door.maxHp - 0.5 ? this.door : null; }

  repairDoor() {
    const D = this.door;
    if (!D || !D.alive) return;
    D.hp = Math.min(D.maxHp, D.hp + D.maxHp * FARM.barn.door.repair);
    D.k = 0;
    this.w.fx.burst(D.chestPos(), { count: 8, color: 0xc3a052, speed: 1.4, up: 1, life: 0.5, size: 0.1 });
    this.d.audio.play('creak', { volume: 0.45, pitch: 1.5 });
  }

  updateBarn(dt) {
    const D = this.door;
    if (this.barn === 'in' && D) {
      const k = D.hp / D.maxHp;
      if (Math.abs(k - this.doorShown) > 0.005) {
        this.doorShown = k;
        const [ri, ro] = FARM.barn.door.ring;
        this.doorRing.geometry.dispose();
        this.doorRing.geometry = new THREE.RingGeometry(ri, ro, 40, 1, Math.PI / 2, Math.max(0.001, Math.PI * 2 * k));
      }
      const hit = this.t - D.hitAt < 0.25;
      this.doorRingMat.color.setHex(hit ? 0xff4a3a : D.k > 0 ? 0x7dffb0 : 0xffb04a);
      // a porta apanhando treme e escurece; consertando, a luz verde
      this.doorHinge.rotation.y = this.ajar ? -1.75 : hit ? Math.sin(this.t * 50) * 0.05 : (1 - k) * 0.12;
      this.doorMat.color.setHex(0x6a2219).lerp(new THREE.Color(0x24100c), (1 - k) * 0.7);
    } else if (this.barn === 'out' && this.doorFall != null && this.doorFall < 1) {
      this.doorFall = Math.min(1, this.doorFall + dt * 2.2);
      this.doorHinge.rotation.z = this.doorFall * 1.5; // tomba para fora
    }
  }

  // ---------------------------------------------------------------- as criaturas
  prey() {
    if (this.barn === 'in') return this.door && this.door.alive ? this.door : null;
    return this.cow.alive ? this.cow : null;
  }

  spawnPoint(i) {
    const ps = this.d.players.filter((p) => p && p.state !== 'ko');
    const far = FARM.spawns.filter(([x, z]) => ps.every((p) => Math.hypot(p.pos.x - x, p.pos.z - z) > FARM.spawnAway));
    const list = far.length ? far : FARM.spawns;
    // a onda se espalha pelas bordas: cada criatura num ponto, a partir de um sorteado
    this.spawnAt = i === 0 ? Math.floor(Math.random() * list.length) : this.spawnAt ?? 0;
    const [x, z] = list[(this.spawnAt + i) % list.length];
    const pos = new THREE.Vector3(x + (Math.random() - 0.5) * 2, 0, z + (Math.random() - 0.5) * 1.2);
    resolveBody(this.w.arena, pos, 1.0);
    // a névoa abre por onde ela sai
    this.w.fx.burst(new THREE.Vector3(pos.x, 0.6, pos.z), { count: 10, color: 0xd6dcc6, kind: 'smoke', speed: 1.2, up: 1, life: 0.9, size: 0.7, grow: 1 });
    return pos;
  }

  // ---------------------------------------------------------------- a cada quadro
  update(dt) {
    this.t += dt;
    const cow = this.cow;
    this.calming = false;
    // o anel
    const k = cow.hp / cow.maxHp;
    if (Math.abs(k - this.shown) > 0.005) {
      this.shown = k;
      this.ring.geometry.dispose();
      this.ring.geometry = new THREE.RingGeometry(2.0, 2.2, 48, 1, Math.PI / 2, Math.max(0.001, Math.PI * 2 * k));
    }
    const hit = this.t - cow.hitAt < 0.25;
    this.ringMat.color.setHex(hit ? 0xff4a3a : this.calming ? 0x7dffb0 : 0xffd84a);
    this.ringMat.opacity = this.calming ? 0.6 + Math.sin(this.t * 6) * 0.2 : 0.6;
    this.animateCow(dt, hit);
    this.updateBarn(dt);
    this.chase?.update(dt);
    if (this.fazAnim) this.fazAnim.update(dt);
    if (this.tasks && k < 0.5) this.tasks.fail('sb_metade');
    // o "!" flutuando em cima dela
    const F = FARM.fazendeira;
    this.mark.visible = !!this.say && !this.d.dialogue;
    if (this.say) {
      this.markMat.color.setHex(this.say.main ? 0xffd84a : 0xffffff);
      this.mark.position.set(F.x, this.groundAt(F.x, F.z) + 2.75 + Math.sin(this.t * 3) * 0.08, F.z);
    }
  }

  // a vaca viva: respira, balança o rabo, mexe a cabeça; apanhando, sacode e abaixa a cabeça
  animateCow(dt, hit) {
    const J = this.J;
    if (!J || !this.rest0) return;
    const t = this.t;
    if (!this.cow.alive) {
      // caída de lado
      this.dying = Math.min(1, (this.dying || 0) + dt * 1.5);
      this.model.root.rotation.z = this.dying * 1.35;
      this.model.root.position.y = -this.dying * 0.2;
      return;
    }
    const scared = hit || this.t - this.cow.hitAt < 1.2;
    if (J.torso) J.torso.rotation.x = this.rest0.torso.x + Math.sin(t * 1.6) * 0.015 + (hit ? Math.sin(t * 40) * 0.03 : 0);
    if (J.head) {
      J.head.rotation.x = this.rest0.head.x + (scared ? 0.25 : Math.sin(t * 0.5) * 0.08);
      J.head.rotation.y = this.rest0.head.y + (scared ? Math.sin(t * 9) * 0.25 : Math.sin(t * 0.33) * 0.3);
    }
    if (J.tail) J.tail.rotation.z = this.rest0.tail.z + Math.sin(t * (scared ? 9 : 2.2)) * (scared ? 0.6 : 0.3);
    if (J.jaw) J.jaw.rotation.x = this.rest0.jaw.x + (scared ? 0.25 + Math.sin(t * 12) * 0.08 : Math.max(0, Math.sin(t * 2)) * 0.06); // mugindo / ruminando
  }

  onCowHit() {
    const d = this.d;
    if (this.t - this.warnAt > 7) {
      this.warnAt = this.t;
      d.hud.callout(this.t - (this.grumbleAt ?? -99) > 20 ? FARM.grumble[Math.floor(Math.random() * FARM.grumble.length)] : 'A JENNIFER ESTÁ SENDO ATACADA', '#ff9a3a');
      this.grumbleAt = this.t;
      d.audio.play('fearGaze', { volume: 0.35, pitch: 1.6 }); // o mugido assustado
    }
  }

  onCowLost() {
    const c = this.cow.chestPos();
    this.w.fx.burst(c, { count: 30, color: 0x1a1a1c, kind: 'smoke', speed: 2, up: 1.5, life: 1.2, size: 0.9, grow: 1 });
    this.d.onFarmLost();
    this.mourn();
  }

  // O LAMENTO (dono, 2026-12-18: "deveria ter uma fala da fazendeira quando isso acontece, lamentando"): ela se vira para a
  // vaca e fala por cima da luta, sem parar o jogo (Dungeon.bark); a última fala avisa que as ondas vêm piores
  mourn() {
    const d = this.d;
    if (this.fazRig) {
      const F = FARM.fazendeira;
      this.fazRig.root.rotation.y = yawTo({ x: F.x, z: F.z }, this.cow.pos);
    }
    if (this.tasks) { this.tasks.fail('sb_metade'); this.tasks.setMain('sb_jennifer', t('farm.survive')); }
    FARM.mourn.barks.forEach(([at, time, who = 'fazendeira'], i) => this.w.after(at, () => {
      if (d.disposed || d.phase === 'dead' || d.dialogue || this.day) return;
      if (who === 'thiago' && !(d.thiago && d.thiago.rig)) return; // coop em rede: ele não está
      d.bark(who, t(`farm.mourn.${i + 1}`), time);
    }));
  }

  dropHay(pos) {
    if (this.hayDropped >= this.hayQuota || !this.cow.alive) return;
    this.hayDropped++;
    const root = new THREE.Group();
    root.position.set(pos.x + (Math.random() - 0.5) * 1.6, 0, pos.z + (Math.random() - 0.5) * 1.6);
    const bale = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.52), new THREE.MeshStandardMaterial({ color: 0xc3a052, roughness: 0.95 }));
    bale.position.y = 0.28; root.add(bale);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.55), new THREE.MeshStandardMaterial({ color: 0x78623a }));
    tie.position.set(-0.18, 0.28, 0); root.add(tie);
    this.group.add(root);
    this.hayBales.push({ isHayBale: true, name: 'fardo de feno', pos: root.position, root, host: this, reach: 1.45 });
  }

  useHay(bale) {
    if (!bale || !this.hayBales.includes(bale) || !this.cow.alive) return false;
    this.cow.hp = Math.min(this.cow.maxHp, this.cow.hp + this.cow.maxHp * 0.28);
    this.group.remove(bale.root);
    bale.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    this.hayBales.splice(this.hayBales.indexOf(bale), 1);
    this.d.hud.callout('JENNIFER RECUPEROU A VIDA', '#7dffb0');
    return true;
  }

  label() {
    const C = this.cow;
    if (this.chase?.on || this.chase?.back) return this.chase.text();
    if (!C.alive) return t('farm.survive');
    if (this.barn === 'in' && this.door) return `${tb('Porta do celeiro')} (${Math.ceil((this.door.hp / this.door.maxHp) * 100)}%)`;
    return `Proteja a Jennifer (${Math.ceil((C.hp / C.maxHp) * 100)}%)`;
  }

  // o plano de abertura: a câmera passa pela Fazendeira e pela vaca antes da conversa
  introShots() {
    const C = this.cow.pos;
    const F = FARM.fazendeira;
    const shots = FARM.camera.intro;
    const cow = shots.cow;
    const fazendeira = shots.fazendeira;
    return [
      { dur: cow.duration, fov: cow.fov, pos: (k) => new THREE.Vector3(C.x + cow.start[0] + k * cow.travel[0], cow.start[1] + k * cow.travel[1], C.z + cow.start[2] + k * cow.travel[2]), look: () => new THREE.Vector3(C.x + cow.look[0], cow.look[1], C.z + cow.look[2]) },
      { dur: fazendeira.duration, fov: fazendeira.fov, pos: (k) => new THREE.Vector3(F.x + fazendeira.start[0] + k * fazendeira.travel[0], fazendeira.start[1] + k * fazendeira.travel[1], F.z + fazendeira.start[2] + k * fazendeira.travel[2]), look: () => new THREE.Vector3(F.x + fazendeira.look[0], fazendeira.look[1], F.z + fazendeira.look[2]) },
    ];
  }

  dispose() {
    const A = this.w.arena;
    this.chase?.dispose();
    this.tree?.dispose();
    if (A?.boxes && this.barnBox) { const i = A.boxes.indexOf(this.barnBox); if (i >= 0) A.boxes.splice(i, 1); }
    if (this.fazRig) { try { disposeClonedRig(this.fazRig.root); } catch { /* já liberado */ } }
    this.w.scene.remove(this.group);
    this.group.traverse((o) => { if (o.isMesh && o.geometry && !o.userData.isOutline) o.geometry.dispose(); });
  }
}

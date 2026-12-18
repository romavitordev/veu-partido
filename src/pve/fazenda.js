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
import { t } from '../i18n/index.js';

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
  }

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
      if (scar) scar.visible = false; // a cicatriz é de depois do ataque do Manancial (ainda não neste ato)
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

  // ---------------------------------------------------------------- as criaturas
  prey() { return this.cow.alive ? this.cow : null; }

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
    if (!C.alive) return t('farm.survive');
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
    if (this.fazRig) { try { disposeClonedRig(this.fazRig.root); } catch { /* já liberado */ } }
    this.w.scene.remove(this.group);
    this.group.traverse((o) => { if (o.isMesh && o.geometry && !o.userData.isOutline) o.geometry.dispose(); });
  }
}

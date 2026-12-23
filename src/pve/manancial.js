// A PERSEGUIÇÃO DO MANANCIAL (Santo Berço, Ato 1; docs/SANTO-BERCO-FASE.md D12, confirmado pelo dono). Antes da onda final,
// um MANANCIAL sai do celeiro, com a vaca ferida para trás, e foge pela vila até a ÁRVORE OCA do Bosque, riscada por dentro
// com o Símbolo. Lá ele luta: fraco e confuso. A morte dele faz tocar a SIRENE de Santo Berço (cânone) e chama a onda final.
//  - o corpo que se vê é o modelo do elenco `manancial`, animado aqui; na luta, a IA é a de combat/lodoBeasts.js, escondida;
//  - tudo anda pelo relógio do mundo e pelos controles sincronizados (vale no coop em rede).
// PROPOSTA: o caminho, os números e as falas.
import * as THREE from 'three';
import { buildNpcModel } from '../models/npcRig.js';
import { buildModel, isModelLoaded } from '../models/index.js';
import { disposeClonedRig } from '../models/glbRig.js';
import { Animator } from '../anim/Animator.js';
import { inBounds, resolveBody } from '../combat/positioning.js';
import { MinasCutscene, orbitShot } from './minasFights.js';
import { bossRage, caveRage, enrage } from './minas.js';
import { FARM } from './santoBercoFarmLayout.js';
import { tPhrase } from '../i18n/index.js';

const tb = (text) => tPhrase('sb3.', text);
const alive = (p) => p && p.state !== 'ko';
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

// a ÁRVORE OCA fica no mapa a noite inteira (quem passear pelo Bosque antes já encontra o esconderijo)
export class HollowTree {
  constructor(w, groundAt) {
    this.w = w;
    this.marks = [];
    const T = FARM.chase.tree;
    this.model = buildNpcModel('arvore_oca', { outline: 0, noOutline: [] });
    if (this.model) {
      this.model.root.position.set(T.x, groundAt(T.x, T.z) - 0.12, T.z);
      this.model.root.rotation.y = T.yaw;
      // os riscos do Símbolo ainda queimam um pouco: é o que se vê de longe no escuro da mata
      this.model.root.traverse((o) => { for (const m of [].concat(o.material || [])) if (/risco_oca$/.test(m.name) && m.emissive) { m.emissive.setHex(0xb02a14); this.marks.push(m); } });
      this.glow(0.7);
      w.scene.add(this.model.root);
    }
    this.col = { x: T.x, z: T.z, r: T.r, name: 'arvore_oca' };
    const A = w.arena;
    if (A) (A.colliders || (A.colliders = [])).push(this.col);
  }
  glow(k) { for (const m of this.marks) m.emissiveIntensity = k; }
  dispose() {
    const L = this.w.arena?.colliders;
    const i = L ? L.indexOf(this.col) : -1;
    if (i >= 0) L.splice(i, 1);
    if (this.model) this.w.scene.remove(this.model.root);
  }
}

export class ManancialChase {
  constructor(farm) {
    this.farm = farm;
    this.d = farm.d;
    this.w = farm.w;
    this.on = true; // a onda final espera (Dungeon.updateWaves)
    this.back = false; // a sirene tocou: a seta leva de volta ao pasto
    this.state = 'wait'; // wait → run → hide → fight → over
    this.t = 0;
    this.leg = 1;
    this.sprung = new Set();
    this.drip = 0;
    this.lookT = 0;
    this.guide = this.body();
    const T = this.d.tasks;
    this.before = T?.tasks.find((q) => q.kind === 'main' && !q.done); // a da Jennifer volta depois da sirene
    T?.setMain('sb_manancial', tb('Siga o homem que fugiu do celeiro'));
    this.w.after(1.8, () => this.opening());
  }

  // ------------------------------------------------------------------ o que as cenas (MinasCutscene, orbitShot) pedem
  get A() { return this.w.arena; }
  floorAt(x, z) { return this.farm.groundAt(x, z); }
  inside(x, z) { return inBounds(this.A, x, z, 0.35); }
  playGuide(name) { const G = this.guide; if (G.anim) { G.clip = name; G.anim.play(name, { blend: 0.12, restart: true }); } }
  play(name) { if (this.guide.clip !== name) this.playGuide(name); }
  callout(text, color = '#ffd84a') { this.d.hud.callout(tb(text), color); }
  hint(text, t = 7) { this.d.pveHud?.hint(tb(text)); this.d.hintT = t; }
  nearest(pos) {
    let p = null, d = Infinity;
    for (const q of this.d.players) { if (!alive(q)) continue; const k = Math.hypot(q.pos.x - pos.x, q.pos.z - pos.z); if (k < d) { d = k; p = q; } }
    return { p, d };
  }
  get gone() { return this.disposed || this.d.disposed || this.d.phase === 'dead'; }

  body() {
    const [x, z] = FARM.chase.route[0];
    const G = { pos: new THREE.Vector3(x, 0, z), yaw: -Math.PI / 2, rig: null, anim: null, clip: '' };
    if (isModelLoaded('manancial')) {
      G.rig = buildModel('manancial');
      G.anim = new Animator(G.rig, { idle: 'man_idle', run: 'man_run', walk: 'man_run' });
      G.rig.root.visible = false;
      this.w.scene.add(G.rig.root);
    }
    return G;
  }
  place() {
    const G = this.guide;
    G.pos.y = this.floorAt(G.pos.x, G.pos.z);
    if (!G.rig) return;
    G.rig.root.position.copy(G.pos);
    G.rig.root.rotation.y = G.yaw;
  }

  // abre uma cena assim que a conversa da vez (subir de nível, outra fala) terminar
  scene(make) {
    if (this.gone) return;
    if (this.d.dialogue || this.d.choosing) { this.w.after(0.25, () => this.scene(make)); return; }
    this.d.dialogue = make();
    this.d.waveObjective();
  }
  thiago() { return this.d.thiago?.rig ? this.d.thiago : null; }
  // os planos desviam de quem está em cena (menos de quem é o assunto)
  shot(pos, yaw, dist, h, look) {
    const all = [...this.d.players.filter(alive), this.thiago(), this.guide, ...this.d.copias.filter((z) => z.alive)].filter(Boolean).map((q) => q.pos);
    return orbitShot(this, pos, yaw, dist, h, look, all.filter((q) => Math.hypot(q.x - pos.x, q.z - pos.z) > 0.5));
  }
  // abre espaço em volta de um ponto antes da cena: ninguém em cima do corpo nem dentro da árvore
  clear(pos, away) {
    for (const q of [...this.d.players.filter(alive), this.thiago()].filter(Boolean)) {
      const dx = q.pos.x - pos.x, dz = q.pos.z - pos.z, L = Math.hypot(dx, dz);
      if (L < away) { const a = L > 0.05 ? Math.atan2(dx, dz) : Math.PI; q.pos.x = pos.x + Math.sin(a) * away; q.pos.z = pos.z + Math.cos(a) * away; resolveBody(this.A, q.pos, 0.45); }
      q.yaw = Math.atan2(pos.x - q.pos.x, pos.z - q.pos.z);
      if (q.rig) { q.rig.root.position.copy(q.pos); q.rig.root.rotation.y = q.yaw; }
    }
  }
  // a emboscada se desfaz em fumaça (a cena e a onda final não esperam Vulto perdido na mata)
  sweep() { for (const z of [...this.d.copias]) if (z.alive && z.foe === 'vulto') z.hitBy(null, 1e6); }

  // ------------------------------------------------------------------ ele sai do celeiro
  opening() {
    if (this.gone) return;
    const F = this.farm, G = this.guide, cow = F.cow;
    if (G.rig) G.rig.root.visible = true;
    this.place();
    this.playGuide('man_scratch');
    this.w.audio.play('creak', { volume: 0.9, pitch: 0.5 });
    F.ajar = true; // a porta escancarada
    F.doorHinge.rotation.y = -1.75;
    if (F.fazRig) F.fazRig.root.rotation.y = Math.atan2(G.pos.x - FARM.fazendeira.x, G.pos.z - FARM.fazendeira.z); // ela se vira para o celeiro
    this.w.fx.burst(new THREE.Vector3(G.pos.x + 0.6, 1, G.pos.z), { count: 20, color: 0x5a1d17, speed: 3, up: 1.4, life: 0.8, size: 0.16 });
    if (cow.alive) F.wound(FARM.chase.wound);
    this.scene(() => {
      const S = FARM.fazendeira, faz = new THREE.Vector3(S.x, this.floorAt(S.x, S.z), S.z);
      const lines = [
        { who: 'fazendeira', text: 'Tem alguém no meu celeiro! E isso aí não é bicho, não. É gente!' },
        { who: 'manancial', text: 'Fecha a porta. Fecha! O escuro tá contando os meus dias.' },
        cow.alive ? { who: 'player', text: 'Ele feriu a Jennifer. Está fugindo para a mata!' } : { who: 'player', text: 'Ele está fugindo para a mata!' },
      ];
      if (this.thiago()) lines.push({ who: 'thiago', text: 'Eu já vi esse olhar em gente que passou tempo demais com o Símbolo. Não percam ele de vista.' });
      return new MinasCutscene(this, {
        lines,
        anim: 'man_idle',
        shots: [
          this.shot(faz, Math.atan2(G.pos.x - faz.x, G.pos.z - faz.z) + 0.5, 2.7, 1.6, 1.45),
          this.shot(G.pos, G.yaw + 0.35, 2.6, 1.35, 1.25),
          this.shot(G.pos, G.yaw - 0.7, 4.4, 1.2, 1.1),
          this.shot(G.pos, G.yaw - 0.2, 2.1, 1.5, 1.4),
        ],
        beats: { 1: () => this.w.audio.play('fearGaze', { volume: 0.6, pitch: 0.8 }), 2: () => this.playGuide('man_lunge') },
        onEnd: () => this.flee(),
      });
    });
  }

  flee() {
    if (this.gone) return;
    this.state = 'run';
    this.w.after(2.5, () => { this.farm.ajar = false; this.farm.doorHinge.rotation.y = 0; }); // a Fazendeira tranca de novo
    this.play('man_run');
    this.callout('ATRÁS DELE', '#ff9a3a');
    this.hint('A Fazendeira cuida do pasto. Siga a seta amarela: ele espera quem fica para trás, mas não para');
    this.d.waveObjective();
  }

  stepRun(dt) {
    const X = FARM.chase, G = this.guide, n = this.nearest(G.pos);
    const goal = X.route[this.leg];
    if (!goal) { this.hide(); return; }
    // longe demais: ele para, encolhido, e olha para trás; perto, dispara
    if (n.d > X.wait || (this.lookT > 0 && n.d > X.resume)) {
      this.lookT = 0.4;
      this.play('man_idle');
      if (n.p) G.yaw = turn(G.yaw, Math.atan2(n.p.pos.x - G.pos.x, n.p.pos.z - G.pos.z), dt * 5);
      return;
    }
    this.lookT = 0;
    this.play('man_run');
    const v = n.d < X.close ? X.speed.close : n.d > X.far ? X.speed.far : X.speed.run;
    const dx = goal[0] - G.pos.x, dz = goal[1] - G.pos.z, L = Math.hypot(dx, dz), s = v * dt;
    G.yaw = turn(G.yaw, Math.atan2(dx, dz), dt * 9);
    if (L <= s) { G.pos.x = goal[0]; G.pos.z = goal[1]; this.ambush(this.leg); this.leg++; } else { G.pos.x += (dx / L) * s; G.pos.z += (dz / L) * s; }
    this.drip -= dt;
    if (this.drip <= 0) {
      this.drip = 0.35;
      this.w.fx.burst(new THREE.Vector3(G.pos.x, G.pos.y + 0.7, G.pos.z), { count: 2, color: 0x08080a, speed: 0.5, up: 0.2, life: 0.6, size: 0.12, gravity: 8 });
    }
  }

  // a névoa continua atacando: Vultos saem no caminho, entre ele e quem corre atrás
  ambush(leg) {
    const X = FARM.chase, A = X.ambush.find((a) => a.leg === leg);
    if (!A || this.sprung.has(leg)) return;
    this.sprung.add(leg);
    const n = (X.pack[this.d.run?.difficulty] ?? X.pack.normal) + (this.d.players.length > 1 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const z = this.d.spawnFoe('vulto', new THREE.Vector3(A.at[0] + (i - (n - 1) / 2) * 1.6, 0, A.at[1] + (i % 2) * 0.8));
      z.prey = null; // estes vêm atrás do grupo, não da vaca
      this.w.fx.burst(new THREE.Vector3(z.pos.x, 0.6, z.pos.z), { count: 10, color: 0xd6dcc6, kind: 'smoke', speed: 1.2, up: 1, life: 0.9, size: 0.7, grow: 1 });
    }
    if (this.sprung.size === 1) this.callout('A NÉVOA FECHA O CAMINHO', '#cfd6c0');
  }

  // ------------------------------------------------------------------ a árvore oca
  hide() {
    const X = FARM.chase, G = this.guide;
    this.state = 'hide';
    G.pos.set(X.den[0], 0, X.den[1]);
    G.yaw = X.tree.yaw;
    this.play('man_idle');
    this.d.waveObjective();
  }

  found() {
    this.state = 'scene';
    const G = this.guide, p = this.nearest(G.pos).p || this.d.player;
    this.scene(() => {
      this.clear(G.pos, 3);
      const yaw = G.yaw, T = this.thiago();
      const lines = [
        { who: 'manancial', text: 'Risquei tudo. Até o fundo. Aqui dentro ele não me conta.' },
        { who: 'player', text: 'Calma. Quem fez isso com você?' },
        { who: 'manancial', text: 'Vocês têm cheiro de dia novo. Eu quero um. Só um. Me dá!' },
      ];
      if (T) lines.push({ who: 'thiago', text: 'Ele não está mais ouvindo. Cuidado!' });
      return new MinasCutscene(this, {
        lines,
        anim: 'man_idle',
        shots: [
          this.shot(G.pos, yaw + 0.25, 4.6, 1.7, 1.7),
          this.shot(p.pos, p.yaw + 0.5, 2.6, 1.5, 1.35),
          this.shot(G.pos, yaw - 0.3, 2.1, 1.3, 1.2),
          T ? this.shot(T.pos, (T.yaw || 0) + 0.4, 2.5, 1.5, 1.4) : this.shot(G.pos, yaw, 3, 1.4, 1.3),
        ],
        beats: { 2: () => this.playGuide('man_grab') },
        onEnd: () => this.fight(),
      });
    });
  }

  fight() {
    if (this.gone) return;
    const X = FARM.chase, G = this.guide;
    this.state = 'fight';
    const B = this.d.spawnFoe('manancial', new THREE.Vector3(X.stand[0], 0, X.stand[1]));
    enrage(B, bossRage(caveRage(this.d)));
    B.prey = null;
    B.name = B.barName = tb('O MANANCIAL');
    B.bossBar = true;
    B.barOwner = '';
    B.barStyle = 'blood';
    B.yaw = G.yaw;
    if (G.rig) B.model.root.traverse((o) => { if (o.isMesh || o.isSprite || o.isLight) o.visible = false; });
    if (B.pool) B.pool.visible = false;
    if (B.state === 'rise') B.setState('chase');
    this.boss = B;
    this.max = B.maxHp || B.hp || 1;
    const destroyed = B.onDestroyed;
    B.onDestroyed = () => { destroyed(); this.boss = null; if (!this.gone) this.death(); };
    this.callout('O MANANCIAL', '#cfd2d8');
    this.d.waveObjective();
  }

  stepFight(dt) {
    const B = this.boss, G = this.guide, X = FARM.chase;
    if (!B) return;
    if (!B.alive || B.state === 'die') { this.play('ko'); return; }
    // a CONFUSÃO: na metade da vida ele esquece da luta por uns segundos (a janela para bater)
    if (!this.lost && B.hp <= this.max * X.daze.at) {
      this.lost = X.daze.time;
      B.frozen = true;
      this.d.bark('manancial', tb('Que ano é? Me diz que ano é!'), 4);
    }
    if (this.lost > 0) { this.lost -= dt; if (this.lost <= 0) { this.lost = -1; B.frozen = false; } }
    const moved = Math.hypot(B.pos.x - G.pos.x, B.pos.z - G.pos.z) > 0.01;
    G.pos.set(B.pos.x, 0, B.pos.z);
    G.yaw = B.yaw;
    this.play(B.state === 'attack' && B.atk ? (B.atk.name === 'pounce' ? 'man_lunge' : 'man_scratch') : B.flash > 0 ? 'stagger' : moved ? 'man_run' : 'man_idle');
  }

  // ------------------------------------------------------------------ a morte e a SIRENE
  death() {
    this.state = 'over';
    const G = this.guide;
    this.sweep();
    this.w.after(1.1, () => this.scene(() => {
      this.clear(G.pos, 2.4);
      const yaw = G.yaw, p = this.nearest(G.pos).p || this.d.player, tree = new THREE.Vector3(FARM.chase.tree.x, G.pos.y, FARM.chase.tree.z);
      const up = this.shot(tree, FARM.chase.tree.yaw + 0.5, 9, 1.0, 5.2);
      return new MinasCutscene(this, {
        lines: [
          { who: 'manancial', text: 'Olha. O céu tem fundo. Eu tinha esquecido.' },
          { who: 'player', text: 'Esse som... é uma sirene? Vem da vila inteira.' },
          this.farm.cow.alive
            ? (this.thiago() ? { who: 'thiago', text: 'A névoa está engrossando. O celeiro! Corram!' } : { who: 'player', text: 'A névoa está engrossando. O celeiro! Corram!' })
            : (this.thiago() ? { who: 'thiago', text: 'A névoa está engrossando. Voltem para a Fazenda!' } : { who: 'player', text: 'A névoa está engrossando. Voltem para a Fazenda!' }),
        ],
        anim: 'ko',
        hush: { 1: 2.6 },
        shots: [this.shot(G.pos, yaw + 0.9, 2.6, 1.5, 0.35), up, this.shot((this.thiago() || p).pos, ((this.thiago() || p).yaw || 0) + 0.4, 2.8, 1.5, 1.35)],
        beats: { 1: () => this.siren() },
        onEnd: () => this.finish(),
      });
    }));
  }

  siren() {
    this.w.audio.play('siren', { volume: 1 });
    this.farm.tree?.glow(2.6); // o Símbolo acende com a sirene
    this.w.cameraRig?.shake?.(0.15, 0.6);
  }

  finish() {
    if (this.gone) return;
    this.on = false;
    this.back = true;
    const w = this.w;
    this.d.tasks?.complete('sb_manancial');
    if (this.before) this.d.tasks.setMain(this.before.id, this.before.text);
    this.siren();
    w.after(2.2, () => { if (!this.gone) this.siren(); });
    if (w.screenFlash) w.screenFlash('#3a0404', 0.5);
    this.callout('A SIRENE CHAMOU A NÉVOA GROSSA', '#ff4a3a');
    this.hint('Volte para o pasto: a última onda da noite está chegando', 9);
    this.sweep();
    this.d.waves.wait = FARM.chase.returnTime;
    this.d.waveObjective();
    // o corpo derrete em Lodo
    const G = this.guide;
    this.w.fx.burst(new THREE.Vector3(G.pos.x, G.pos.y + 0.3, G.pos.z), { count: 26, color: 0x08080a, kind: 'smoke', speed: 1.2, up: 0.8, life: 1.3, size: 0.7, grow: 1 });
    if (G.rig) G.rig.root.visible = false;
  }

  // ------------------------------------------------------------------ a cada quadro
  update(dt) {
    this.t += dt;
    const G = this.guide;
    if (this.state === 'run') this.stepRun(dt);
    else if (this.state === 'hide') { if (this.nearest(G.pos).d < FARM.chase.meet) this.found(); } else if (this.state === 'fight') this.stepFight(dt);
    if (G.anim && this.state !== 'over') { G.anim.speed = 1; G.anim.update(dt); }
    this.place();
  }

  // para onde a seta amarela aponta
  target() {
    if (this.back) return this.farm.cow.pos;
    if (this.state === 'wait') return null;
    return this.boss ? this.boss.pos : this.guide.pos;
  }

  text() {
    return tb(this.back ? 'Volte para o pasto' : this.state === 'wait' ? 'Tem alguém no celeiro' : this.state === 'run' ? 'Siga o homem que fugiu do celeiro' : this.state === 'hide' ? 'Ele se escondeu na árvore oca' : 'Pare o Manancial');
  }

  dispose() {
    this.disposed = true;
    this.on = this.back = false;
    if (this.guide.rig) { this.w.scene.remove(this.guide.rig.root); try { disposeClonedRig(this.guide.rig.root); } catch { /* já liberado */ } }
  }
}

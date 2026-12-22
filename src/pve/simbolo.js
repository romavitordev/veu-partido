// QUEM LEVA O SÍMBOLO (Santo Berço, depois que a Porta abre — docs/SANTO-BERCO-FASE.md, D31; dono, 2026-12-18: "Thiago
// serve para quando for decidir quem vai usar o simbolo, você escolher entre ele, você ou seu parceiro do coop, você pode
// dizer que é você mas ele irá insistir, então você deve enfrenta-lo … se você perder, ele te convence que ele usará o
// simbolo para se sacrificar. Caso você escolha ele, ele que insiste pra usar como sacrificio").
// 1) o Porteiro explica o preço (cena); 2) a ESCOLHA (cartões); 3) escolheu o Thiago: ele aceita na hora; escolheu um
// jogador: ele não deixa, e os dois se enfrentam no DUELO; 4) quem leva fica em `run.simbolo` ('thiago' | 'p1' | 'p2'),
// para o Labirinto e o final (Atos 3 e 4, ainda por fazer).
// Sem o Thiago (coop em rede, onde ele não anda junto): a escolha é entre os dois jogadores e não tem duelo.
// A escolha e o duelo ocupam o lugar da caixa de fala (o Dungeon chama update(dt, inputs) com o mundo parado).
// PROPOSTA: as falas e os números de DUEL.
import * as THREE from 'three';
import { t } from '../i18n/index.js';
import { actionLabel } from '../ui/labels.js';
import { sceneById } from './scenes.js';
import { MarkScene } from './luzidio.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const DUEL = {
  intro: 2.4,        // a regra na tela antes do primeiro botão (s)
  time: 0.9,         // segundos para apertar o 1º botão (antes 1,35; dono, 2026-12-21: "está muito fácil o tempo… deve ser mais rápido")
  faster: 0.95,      // cada botão dá um pouco menos de tempo…
  min: 0.45,         // …até aqui (antes 0,72)
  gap: 0.18,         // entre um botão e o próximo (antes 0,28)
  hit: 1,            // acertou: a balança vem para você
  miss: 2,           // errou ou demorou: vai para ele, o dobro
  win: 9,            // chegou aqui: o Thiago cede
  lose: 6,           // chegou aqui do outro lado: ele te derruba
  end: 1.7,
  gapMeters: 1.75,   // a distância entre os dois
  push: 0.05,        // quanto cada ponto da balança empurra os dois (m)
};
// os botões do duelo: os mesmos da luta, que existem no teclado, no controle e no toque
export const DUEL_ACTIONS = ['jump', 'physical', 'ranged', 'carga', 'block', 'dodge'];

// A BALANÇA do duelo, sem tela (testada em tests/simbolo.test.js): qual botão, quanto tempo falta e quem está ganhando
export class DuelRules {
  constructor(rand = Math.random) {
    this.rand = rand;
    this.score = 0;
    this.limit = DUEL.time;
    this.next();
  }

  next() {
    const pool = DUEL_ACTIONS.filter((a) => a !== this.want); // nunca o mesmo duas vezes seguidas
    this.want = pool[Math.floor(this.rand() * pool.length)];
    this.left = this.limit;
  }

  // pressed: os botões apertados neste quadro. Devolve 'hit', 'miss' ou null (ainda esperando)
  step(dt, pressed = {}) {
    if (this.result) return null;
    const any = DUEL_ACTIONS.filter((a) => pressed[a]);
    this.left -= dt;
    let r = null;
    if (any.length) r = any.length === 1 && any[0] === this.want ? 'hit' : 'miss';
    else if (this.left <= 0) r = 'miss';
    if (!r) return null;
    this.score += r === 'hit' ? DUEL.hit : -DUEL.miss;
    this.limit = Math.max(DUEL.min, this.limit * DUEL.faster);
    if (this.score >= DUEL.win) this.result = 'win';
    else if (this.score <= -DUEL.lose) this.result = 'lose';
    else this.next();
    return r;
  }
}

// OS CARTÕES da escolha: ◀ ▶ troca, Pular confirma (ou o clique, fora do coop em rede)
class ChoicePanel {
  constructor(options, { source, noClick, onSound }) {
    this.options = options;
    this.index = 0;
    this.lock = 0.35; // o botão que fechou a fala não escolhe
    this.onSound = onSound;
    if (!noClick && document.pointerLockElement) document.exitPointerLock();
    const el = document.createElement('div');
    el.className = 'simbolo';
    el.innerHTML = `<div class="sb-panel">
      <h2>${esc(t('simb.title'))}</h2>
      <p class="sb-sub">${esc(t('simb.sub'))}</p>
      <div class="sb-cards">${options.map((o, i) => `<button class="sb-card" data-i="${i}" style="--c:${esc(o.color)}">
        ${o.portrait ? `<img src="${esc(o.portrait)}" alt="">` : '<span class="sb-noface"></span>'}
        <b>${esc(o.name)}</b><em>${esc(o.tag)}</em></button>`).join('')}</div>
      <small class="sb-keys">◀ ▶ · ${esc(actionLabel(0, 'jump', source))} ${esc(t('simb.confirm'))}</small>
    </div>`;
    document.body.appendChild(el);
    this.el = el;
    this.cards = [...el.querySelectorAll('.sb-card')];
    if (!noClick) this.cards.forEach((b, i) => {
      b.addEventListener('pointerenter', () => { this.index = i; this.paint(); });
      b.addEventListener('click', () => { this.index = i; this.clicked = true; });
    });
    this.paint();
  }

  paint() { this.cards.forEach((b, i) => b.classList.toggle('on', i === this.index)); }
  close() { this.el.remove(); }

  update(dt, inputs) {
    if ((this.lock -= dt) > 0) { this.clicked = false; return false; }
    const n = this.options.length;
    for (const p of inputs) {
      if (!p) continue;
      const d = (p.menu?.right || p.menu?.down ? 1 : 0) - (p.menu?.left || p.menu?.up ? 1 : 0);
      if (d) { this.index = (this.index + d + n) % n; this.paint(); this.onSound('select'); }
      if (p.pressed?.jump) this.clicked = true;
    }
    if (!this.clicked) return false;
    this.onSound('confirm');
    this.picked = this.options[this.index];
    this.close();
    return true;
  }
}

// O DUELO: um botão por vez aparece na tela; certo, você bate e ele recua; errado ou tarde, ele bate e você recua
class ThiagoDuel {
  constructor(d, { who, fighter, thiago, axis, mid }) {
    this.d = d;
    this.w = d.world;
    this.who = who; // o jogador que disputa: só os botões DELE valem
    this.p = fighter;
    this.T = thiago;
    this.axis = axis; // do jogador para o Thiago (no chão)
    this.mid = mid;
    this.R = new DuelRules();
    this.t = -DUEL.intro;
    this.wait = 0;
    this.slide = 0;
    this.strikes = (fighter.def?.melee?.strikes || []).map((s) => s.anim).filter(Boolean);
    this.k = 0;
    const el = document.createElement('div');
    el.className = 'simbolo duel';
    el.innerHTML = `<div class="sd-bar"><span class="me">${esc(fighter.def?.name || fighter.name || '')}</span><i><u></u></i><span class="him">THIAGO</span></div>
      <div class="sd-key" hidden><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/><circle class="run" cx="60" cy="60" r="54" pathLength="100"/></svg><b></b></div>
      <p class="sd-hint">${esc(t('duel.intro'))}</p>`;
    document.body.appendChild(el);
    this.el = el;
    this.keyEl = el.querySelector('.sd-key');
    this.keyTxt = this.keyEl.querySelector('b');
    this.ring = this.keyEl.querySelector('.run');
    this.fill = el.querySelector('.sd-bar u');
    this.hint = el.querySelector('.sd-hint');
    this.pose(this.p.anim, 'block');
    this.pose(this.T.anim, 'block_weapon');
    this.paint();
  }

  pose(anim, name, o = {}) { if (anim) anim.play(name, { blend: 0.08, ...o }); }
  close() { this.el.remove(); }

  paint() {
    const s = this.R.score;
    const k = s >= 0 ? s / DUEL.win : s / DUEL.lose; // −1 (ele) … 1 (você)
    this.fill.style.width = `${50 + k * 50}%`;
  }

  showKey() {
    const src = this.p.input?.source || 'keyboard';
    this.keyTxt.textContent = actionLabel(this.who, this.R.want, src);
    this.keyEl.className = 'sd-key';
    this.keyEl.hidden = false;
  }

  clash(hit) {
    const A = hit ? this.p : this.T;
    const B = hit ? this.T : this.p;
    const list = hit && this.strikes.length ? this.strikes : ['slash_h', 'slash_d', 'slash_h_back'];
    this.pose(A.anim, list[this.k++ % list.length], { restart: true, blend: 0.04 });
    this.pose(B.anim, 'block_hit', { restart: true, blend: 0.04 });
    this.back = 0.34;
    const at = this.mid.clone().addScaledVector(this.axis, hit ? 0.3 : -0.3);
    at.y += 1.25;
    this.w.fx.burst(at, { count: hit ? 12 : 18, color: hit ? 0xffd890 : 0xff6a3a, speed: 3.4, life: 0.3, size: 0.13 });
    this.w.audio.play(hit ? 'bladeHit' : 'blockHit', { volume: hit ? 0.6 : 0.8 });
    this.keyEl.classList.add(hit ? 'ok' : 'bad');
  }

  // os dois de frente, empurrados pela balança
  place(dt) {
    this.slide += (this.R.score * DUEL.push - this.slide) * Math.min(1, dt * 10);
    const half = DUEL.gapMeters / 2;
    const set = (pos, k) => { pos.x = this.mid.x + this.axis.x * (k + this.slide); pos.z = this.mid.z + this.axis.z * (k + this.slide); };
    set(this.p.pos, -half);
    set(this.T.pos, half);
    this.p.rig.root.position.copy(this.p.pos);
    this.T.rig.root.position.copy(this.T.pos);
  }

  update(dt, inputs) {
    this.t += dt;
    this.p.anim.update(dt);
    this.T.anim.update(dt);
    this.w.fx.update(dt);
    this.place(dt);
    if (this.back > 0 && (this.back -= dt) <= 0 && !this.endT) { this.pose(this.p.anim, 'block', { blend: 0.15 }); this.pose(this.T.anim, 'block_weapon', { blend: 0.15 }); }
    if (this.endT) {
      if ((this.endT -= dt) > 0) return false;
      this.result = this.R.result;
      this.close();
      return true;
    }
    if (this.t < 0) return false;
    if (!this.started) { this.started = true; this.hint.textContent = ''; this.showKey(); }
    if (this.wait > 0) { // entre um botão e outro: apertar aqui não conta como erro
      if ((this.wait -= dt) <= 0) this.showKey();
      return false;
    }
    const r = this.R.step(dt, inputs[this.who]?.pressed);
    this.ring.style.strokeDashoffset = String(100 - Math.max(0, this.R.left / this.R.limit) * 100);
    if (!r) return false;
    this.clash(r === 'hit');
    this.paint();
    this.wait = DUEL.gap;
    if (this.R.result) {
      const won = this.R.result === 'win';
      this.endT = DUEL.end;
      this.keyEl.hidden = true;
      this.hint.textContent = t(won ? 'duel.win' : 'duel.lose');
      this.el.classList.add(won ? 'won' : 'lost');
      this.pose((won ? this.T : this.p).anim, 'forced_kneel', { blend: 0.2 });
      this.w.audio.play(won ? 'confirm' : 'ko', { volume: 0.7 });
    }
    return false;
  }
}

export class SimboloAct {
  // at: onde a conversa acontece (a Porta aberta); floorAt(x, z): a altura do chão; blocked(p, r): a câmera bateria na rocha?
  // light: uma luz que já existe no cenário, emprestada para a cena (uma nova recompilaria todos os materiais)
  constructor(d, { at, dir, floorAt, blocked, light, onDone }) {
    this.d = d;
    this.at = at;
    this.dir = dir; // para onde o túnel segue (a Porta fica atrás do Thiago)
    this.floorAt = floorAt;
    this.blocked = blocked;
    this.light = light;
    this.onDone = onDone;
  }

  get thiago() { return this.d.thiago && this.d.thiago.rig ? this.d.thiago : null; }

  start() {
    const d = this.d;
    if (d.disposed || d.phase === 'dead') return;
    d.revivePlayers?.();
    // todo mundo em frente à Porta: os jogadores de um lado, o Thiago do outro
    const half = DUEL.gapMeters / 2;
    this.mid = this.at.clone();
    const put = (pos, k, side) => this.put(pos, k, side);
    const yaw = Math.atan2(this.dir.x, this.dir.z);
    d.players.forEach((p, i) => {
      put(p.pos, -half - i * 0.5, i ? -1.1 : 0);
      p.yaw = yaw;
      p.vel.set(0, 0, 0);
      p.setState('idle');
      p.rig.root.position.copy(p.pos);
      p.rig.root.rotation.y = yaw;
    });
    const T = this.thiago;
    if (T) {
      put(T.pos, half, 0);
      T.yaw = yaw + Math.PI;
      T.rig.root.position.copy(T.pos);
      T.rig.root.rotation.y = T.yaw;
      T.anim.play('idle', { blend: 0 });
      T.moving = null;
    }
    this.mid.y = this.floorAt(this.mid.x, this.mid.z);
    this.shot = this.sideShot();
    this.lightUp();
    this.scene('santo_berco_simbolo', () => this.choose());
  }

  // k metros ao longo do túnel (negativo: antes da Porta) e `side` para o lado, a partir do meio da cena
  put(pos, k, side) {
    pos.x = this.mid.x + this.dir.x * k + this.dir.z * side;
    pos.z = this.mid.z + this.dir.z * k - this.dir.x * side;
    pos.y = this.floorAt(pos.x, pos.z);
  }

  // os dois de perfil: a câmera sai para o lado do túnel que tiver espaço
  sideShot() {
    const pos = new THREE.Vector3();
    for (const dist of [4.4, 3.8, 3.2, 2.6]) for (const s of [1, -1]) {
      const x = this.mid.x + this.dir.z * s * dist - this.dir.x * 0.9;
      const z = this.mid.z - this.dir.x * s * dist - this.dir.z * 0.9;
      pos.set(x, this.floorAt(x, z) + 1.65, z);
      if (!this.blocked(pos, 0.45)) return this.shotFrom(pos);
    }
    pos.copy(this.mid).addScaledVector(this.dir, -4);
    pos.y += 2.2;
    return this.shotFrom(pos);
  }

  // do lado da câmera e acima dos dois: os rostos claros, o fundo do túnel no escuro
  lightUp() {
    const L = this.light;
    if (!L) return;
    this.lit = { pos: L.position.clone(), color: L.color.getHex(), intensity: L.intensity };
    L.position.copy(this.mid).lerp(this.shot.pos, 0.55);
    L.position.y = this.mid.y + 2.5;
    if (L.parent) { L.parent.updateWorldMatrix(true, false); L.parent.worldToLocal(L.position); } // presa no capacete dele
    L.color.setHex(0xffe2bc);
    L.intensity = 7;
  }

  lightBack() {
    if (!this.lit) return;
    this.light.position.copy(this.lit.pos);
    this.light.color.setHex(this.lit.color);
    this.light.intensity = this.lit.intensity;
    this.lit = null;
  }

  shotFrom(pos) { return { pos: pos.clone(), look: new THREE.Vector3(this.mid.x, this.mid.y + 1.15, this.mid.z), fov: 46 }; }

  // ocupa o lugar da caixa de fala: o mundo para, a câmera fica no plano, e `next` roda quando acabar
  hold(box, next) {
    const d = this.d;
    d.dialogue = box;
    this.frame();
    document.body.classList.add('pve-talking');
    d.minas?.hideMarks?.();
    d.afterScene = next;
  }

  frame() {
    const d = this.d;
    const cam = d.world.camera;
    d.talkShot = this.shot;
    d.talkWide = true; // coop: a cena é uma só, sem tela dividida
    for (const V of d.views || []) { V.prompt?.hide(); for (const m of [V.arrowChest, ...(V.arrowDoors || [])]) if (m) m.visible = false; }
    if (!d.talkFov) d.talkFov = cam.fov;
    cam.fov = this.shot.fov;
    cam.updateProjectionMatrix();
  }

  scene(id, next) {
    const d = this.d;
    d.startScene(sceneById(id, !!(d.teamDefs.length || d.coop)));
    this.frame();
    d.afterScene = next;
  }

  options() {
    const d = this.d;
    // `who` depois do speakerOf: lá ele é o nome da voz; aqui é o NÚMERO do jogador que vai ao duelo
    const person = (i) => ({ ...d.speakerOf(i ? 'bearer2' : 'player'), id: i ? 'p2' : 'p1', who: i, tag: t(this.thiago ? 'simb.stubborn' : 'simb.carry') });
    const out = [];
    if (this.thiago) out.push({ ...d.speakerOf('thiago'), id: 'thiago', who: 0, tag: t('simb.thiago') });
    out.push(person(0));
    if (d.coop) out.push(person(1));
    return out;
  }

  choose() {
    const d = this.d;
    const P = new ChoicePanel(this.options(), {
      source: d.player.input?.source === 'gamepad' ? 'gamepad' : d.player.input?.source === 'touch' ? 'touch' : 'keyboard',
      noClick: !!d.net,
      onSound: (n) => d.audio.play(n, { volume: 0.6 }),
    });
    this.hold(P, () => this.chosen(P.picked));
  }

  chosen(o) {
    this.d.bearer = o.who || 0; // quem responde nas falas com who 'bearer'
    if (o.id === 'thiago') { this.scene('santo_berco_simbolo_thiago', () => this.finish('thiago')); return; }
    if (!this.thiago) { this.scene('santo_berco_simbolo_dupla', () => this.finish(o.id)); return; }
    this.scene('santo_berco_simbolo_insiste', () => this.duel(o));
  }

  duel(o) {
    const D = new ThiagoDuel(this.d, { who: o.who, fighter: this.stage(o.who), thiago: this.thiago, axis: this.dir, mid: this.mid });
    this.hold(D, () => {
      const won = D.result === 'win';
      this.scene(won ? 'santo_berco_simbolo_venceu' : 'santo_berco_simbolo_perdeu', () => this.finish(won ? o.id : 'thiago'));
    });
  }

  // quem disputa fica na frente do Thiago; no coop, o outro dá um passo para trás
  stage(who) {
    const P = this.d.players;
    if (P.length > 1 && who === 1) {
      const a = P[0].pos.clone();
      P[0].pos.copy(P[1].pos);
      P[1].pos.copy(a);
      for (const p of P) p.rig.root.position.copy(p.pos);
    }
    return P[who];
  }

  // O JOGADOR levou a marca: ele vira Luzidio e perde a vista (pve/luzidio.js); as falas seguintes são pelos olhos dele
  blind(id, next) {
    const d = this.d;
    const p = d.players[id === 'p2' ? 1 : 0];
    const T = this.thiago;
    // os companheiros na frente dele, lado a lado: são eles que continuam com cor
    const friends = [...d.players.filter((q) => q !== p), ...(T ? [T] : [])];
    const yaw = Math.atan2(this.dir.x, this.dir.z);
    this.put(p.pos, -DUEL.gapMeters / 2, 0);
    friends.forEach((q, i) => {
      this.put(q.pos, DUEL.gapMeters / 2 + 0.35, (i - (friends.length - 1) / 2) * 1.1);
      q.yaw = yaw + Math.PI;
      q.rig.root.position.copy(q.pos);
      q.rig.root.rotation.y = q.yaw;
      q.anim.play('idle', { blend: 0 });
      q.anim.update(0.4);
    });
    p.yaw = yaw;
    p.rig.root.position.copy(p.pos);
    p.rig.root.rotation.y = yaw;
    const M = new MarkScene(d, { fighter: p, friends: friends.map((q) => q.rig.root), anims: friends.map((q) => q.anim), shot: this.shot, light: this.light });
    this.hold(M, () => {
      const lines = sceneById('santo_berco_simbolo_cego', true);
      d.startScene(T ? lines : { ...lines, lines: lines.lines.filter((l, i) => l.who !== 'thiago' && (friends.length || !i)) }); // sozinho: sem o "vocês ainda têm cor"
      this.frame();
      d.afterScene = () => {
        p.rig.root.visible = true;
        // o jogo volta: a vista dele continua branca; no coop, quem não levou a marca enxerga normalmente
        const mine = !d.coop || (d.net && d.players[d.local === 1 ? 1 : 0] === p);
        if (mine) { M.world.thin(); d.blind = true; } else M.world.restore();
        next();
      };
    });
  }

  finish(id) {
    if (id !== 'thiago' && !this.marked) {
      this.marked = true;
      this.blind(id, () => this.finish(id));
      return;
    }
    const d = this.d;
    this.lightBack();
    if (d.run) d.run.simbolo = id;
    for (const p of d.players) if (p.state !== 'ko') { p.setState('idle'); p.anim.play('idle', { blend: 0.2 }); }
    const T = this.thiago;
    if (T) { T.anim.play('idle', { blend: 0.2 }); T.moving = 'idle'; }
    const who = id === 'thiago' ? T : d.players[id === 'p2' ? 1 : 0];
    const name = id === 'thiago' ? 'THIAGO' : who.def?.name || who.name;
    d.simboloName = name;
    // o Símbolo acende nas costas de quem leva
    const yaw = who.yaw || 0;
    const back = new THREE.Vector3(who.pos.x - Math.sin(yaw) * 0.3, who.pos.y + 1.2, who.pos.z - Math.cos(yaw) * 0.3);
    d.world.fx.burst(back, { count: 34, color: 0x2fd862, speed: 1.6, up: 1.2, life: 1.1, size: 0.2 });
    d.audio.play('confirm', { volume: 0.7 });
    d.hud.callout(t('simb.done', { name }), '#6dff9a');
    if (id === 'thiago' && T) d.world.after(0.9, () => T.becomeLuzidio()); // o Símbolo o transforma
    d.world.after(id === 'thiago' ? 4.4 : 2.6, () => this.onDone());
  }
}

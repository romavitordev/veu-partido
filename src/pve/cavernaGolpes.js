// AS PEÇAS DAS LUTAS DA CAVERNA CENTRAL (pve/cavernaFights.js): os avisos no chão que viram golpe, a onda de choque que se
// pula e o ESCAPAR (o QTE de quem o Deus da Morte agarra). Tudo no passo da simulação: vale igual no coop em rede.
// PROPOSTA: os números.
import * as THREE from 'three';
import { actionLabel, deviceOf } from '../ui/labels.js';
import { parede, vestir } from './golpesVisiveis.js';

export const alive = (p) => p && p.state !== 'ko';
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function floorMark(group, geo, color, opacity = 0.4) {
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = 3;
  group.add(m);
  return m;
}
export function freeMark(m) {
  if (!m) return;
  m.parent?.remove(m);
  m.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
}

// acerta quem está na forma do golpe. circle: { x, z, r }; strip: { x, z, yaw, len, half } (sai de x, z para a frente)
export function inShape(o, p, pad = 0.2) {
  const dx = p.x - o.x, dz = p.z - o.z;
  if (o.shape === 'circle') return Math.hypot(dx, dz) <= o.r + pad;
  const s = Math.sin(o.yaw), c = Math.cos(o.yaw), f = dx * s + dz * c;
  return f >= -0.4 && f <= o.len + pad && Math.abs(dx * c - dz * s) <= o.half + pad;
}

// OS GOLPES COM AVISO: a forma aparece no chão, enche até a hora do golpe e acerta quem ficou dentro
export class Golpes {
  constructor(act, pct = 1) {
    this.act = act;
    this.pct = pct; // o dano na dificuldade (pve/minas.js CAVE_RAGE)
    this.list = [];
    this.rings = [];
    this.corpos = []; // o que se mexe em cima das marcas (golpesVisiveis.js)
  }

  // { shape, wind, dmg, stun, color, ver: o que se vê bater (golpesVisiveis.js), jump: dá para pular, ghost: só avisa, onHit(p),
  // onFire(o) }; quem chama pode mexer em x/z/yaw. Com `corre` (m/s) a faixa bate no contato: a frente anda e acerta por onde passa
  add(o) {
    const geo = () => (o.shape === 'circle' ? new THREE.CircleGeometry(o.r, 40) : new THREE.PlaneGeometry(o.half * 2, o.len));
    o.t = 0;
    o.m = floorMark(this.act.group, geo(), o.color ?? 0xffc23a, 0.26);
    o.fill = floorMark(o.m, geo(), o.color ?? 0xffc23a, 0.45);
    if (o.shape === 'strip') { o.m.geometry.translate(0, 0, o.len / 2); o.fill.geometry.translate(0, 0, o.len / 2); }
    o.fill.position.y = 0.01;
    // o contorno: o chão do Santo já é vermelho e aceso
    const c = o.shape === 'circle', edge = floorMark(o.m, c ? new THREE.RingGeometry(o.r - 0.1, o.r, 48) : new THREE.PlaneGeometry(o.half * 2, 0.12), o.color ?? 0xffc23a, 0.95);
    edge.position.y = 0.02;
    if (!c) {
      edge.position.z = o.len;
      for (const k of [-1, 1]) floorMark(o.m, new THREE.PlaneGeometry(0.1, o.len), o.color ?? 0xffc23a, 0.95).position.set(k * o.half, 0.02, o.len / 2);
    }
    this.list.push(o);
    this.draw(o);
    const corpo = vestir(o, this.act.group);
    if (corpo) this.corpos.push(corpo);
    return o;
  }
  draw(o) {
    const k = Math.max(0.02, Math.min(1, o.t / o.wind));
    o.m.position.set(o.x, 0.07, o.z);
    if (o.shape === 'strip') { o.m.rotation.y = o.yaw; o.fill.scale.set(1, 1, k); } else o.fill.scale.set(k, 1, k);
  }

  hurt(p, dmg, { stun = 0.5, jump = false, sure = false } = {}) {
    if (!alive(p) || p.state === 'grabbed' || (jump && p.pos.y > 0.3) || (!sure && p.isInvulnerable?.())) return false;
    if (dmg) p.takeDamage(Math.round(p.maxHealth * dmg * this.pct));
    if (stun && p.stun && alive(p)) p.stun(stun, 'stagger');
    return true;
  }

  // a ONDA DE CHOQUE: um anel que cresce pelo chão; no ar, passa por baixo
  ring(o) {
    const m = floorMark(this.act.group, new THREE.RingGeometry(0.92, 1, 72), o.color ?? 0xff8a30, 0.85);
    m.userData.parede = parede(o.color ?? 0xff8a30);
    this.act.group.add(m.userData.parede);
    this.rings.push({ from: 0.6, speed: 10, dmg: 0.1, stun: 0.35, ...o, r: o.from ?? 0.6, m, hit: new Set() });
  }

  update(dt) {
    for (const c of [...this.corpos]) if (!c.passo(dt)) { c.tira(); this.corpos.splice(this.corpos.indexOf(c), 1); }
    for (const o of [...this.list]) {
      o.t += dt;
      this.draw(o);
      if (o.t < o.wind) continue;
      if (o.corre) { // a frente anda pela faixa e acerta no contato, uma vez cada um
        if (o.frente === undefined) { o.frente = 0; o.once ??= new Set(); o.onFire?.(o); }
        o.frente += o.corre * dt;
        const s = Math.sin(o.yaw), c = Math.cos(o.yaw);
        for (const p of this.act.d.players) {
          const f = (p.pos.x - o.x) * s + (p.pos.z - o.z) * c;
          if (!o.once.has(p) && Math.abs(f - 0.9 - o.frente) < 0.55 + o.corre * dt && inShape(o, p.pos) && this.hurt(p, o.dmg, o)) { o.once.add(p); o.onHit?.(p); }
        }
        if (o.frente >= o.len) this.drop(o);
        continue;
      }
      this.drop(o);
      o.onFire?.(o);
      if (!o.ghost) for (const p of this.act.d.players) if (!o.once?.has(p) && inShape(o, p.pos) && this.hurt(p, o.dmg, o)) { o.once?.add(p); o.onHit?.(p); } // once: as faixas de um leque se cruzam perto do chefe e contam um golpe só
    }
    for (const R of [...this.rings]) {
      R.r += R.speed * dt;
      R.m.position.set(R.x, 0.09, R.z);
      R.m.scale.setScalar(R.r);
      R.m.material.opacity = 0.85 * (1 - (R.r / R.to) * 0.6);
      const W = R.m.userData.parede;
      W.position.set(R.x, 0.02, R.z); W.scale.set(R.r, 1.15 - (R.r / R.to) * 0.6, R.r); W.material.opacity = R.m.material.opacity;
      for (const p of this.act.d.players) {
        if (R.hit.has(p) || Math.abs(dist2(p.pos, R) - R.r) > 0.45) continue;
        R.hit.add(p);
        this.hurt(p, R.dmg, { stun: R.stun, jump: true });
      }
      if (R.r > R.to) { this.dropRing(R); this.rings.splice(this.rings.indexOf(R), 1); }
    }
  }

  drop(o) { freeMark(o.m); const i = this.list.indexOf(o); if (i >= 0) this.list.splice(i, 1); }
  dropRing(R) { const W = R.m.userData.parede; W.parent?.remove(W); W.material.dispose(); freeMark(R.m); }
  clear() { for (const o of [...this.list]) this.drop(o); for (const R of this.rings) this.dropRing(R); for (const c of this.corpos) c.tira(); this.rings = []; this.corpos = []; }
}

// ESCAPAR DO AGARRÃO, sem tela (tests/caverna.test.js): um botão por vez, cada vez mais rápido. Errar ou demorar conta falha
export const ESCAPE_ACTIONS = ['jump', 'physical', 'ranged', 'block', 'dodge'];
export class EscapeRules {
  constructor({ need = 4, miss = 2, time = 1.1, min = 0.5, rand = Math.random } = {}) {
    Object.assign(this, { need, max: miss, limit: time, min, rand, hits: 0, misses: 0, wait: 0.35, want: null, result: null });
    this.next();
  }
  next() {
    const pool = ESCAPE_ACTIONS.filter((a) => a !== this.want);
    this.want = pool[Math.floor(this.rand() * pool.length)];
    this.left = this.limit;
  }
  // 'hit' | 'miss' | null; o fim fica em result: 'free' | 'lost'
  step(dt, pressed = {}) {
    if (this.result) return null;
    if (this.wait > 0) { this.wait -= dt; return null; } // o aperto de antes não conta
    this.left -= dt;
    const any = ESCAPE_ACTIONS.filter((a) => pressed[a]);
    const r = any.length ? (any.length === 1 && any[0] === this.want ? 'hit' : 'miss') : this.left <= 0 ? 'miss' : null;
    if (!r) return null;
    if (r === 'hit') { this.hits++; this.limit = Math.max(this.min, this.limit * 0.93); } else this.misses++;
    this.wait = 0.16;
    if (this.hits >= this.need) this.result = 'free';
    else if (this.misses > this.max) this.result = 'lost';
    else this.next();
    return r;
  }
}

// o ESCAPAR na tela: o botão grande com o anel do tempo, na metade de quem está preso
export class Escape {
  constructor(act, p, o) {
    this.act = act;
    this.p = p;
    this.R = new EscapeRules(o);
    const d = act.d, i = d.players.indexOf(p);
    if (d.net && d.eye().p !== p) return; // em rede, só a tela de quem foi agarrado
    const el = document.createElement('div');
    el.className = 'simbolo sb-cav-escape';
    const split = d.players.length > 1 && !d.net;
    el.style.setProperty('--at', split ? (i ? '75%' : '25%') : '50%');
    el.innerHTML = '<div class="sd-key"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/><circle class="run" cx="60" cy="60" r="54" pathLength="100"/></svg><b></b></div><p class="sb-cav-pips"></p>';
    document.body.appendChild(el);
    this.el = el;
    this.key = el.querySelector('.sd-key');
    this.run = el.querySelector('.run');
    this.i = i;
    this.paint();
  }
  paint() {
    if (!this.el) return;
    const R = this.R;
    this.key.querySelector('b').textContent = actionLabel(this.i, R.want, deviceOf(this.p.input?.source));
    this.el.querySelector('.sb-cav-pips').innerHTML = Array.from({ length: R.need }, (_, k) => `<i class="${k < R.hits ? 'on' : ''}"></i>`).join('') + Array.from({ length: R.misses }, () => '<i class="bad"></i>').join('');
  }
  step(dt) {
    const r = this.R.step(dt, this.p.input?.pressed || {});
    if (r) {
      this.act.w.audio.play(r === 'hit' ? 'confirm' : 'guardBreak', { volume: 0.5, pitch: r === 'hit' ? 1 + this.R.hits * 0.08 : 0.7 });
      this.key?.classList.remove('ok', 'bad');
      this.key?.classList.add(r === 'hit' ? 'ok' : 'bad');
      this.paint();
    } else if (this.R.wait <= 0) this.key?.classList.remove('ok', 'bad');
    if (this.run) this.run.style.strokeDashoffset = `${100 * (1 - Math.max(0, this.R.left / this.R.limit))}`;
    return this.R.result;
  }
  close() { this.el?.remove(); this.el = null; }
}

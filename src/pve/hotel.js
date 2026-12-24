// O HOTEL DE SANTO BERÇO (dono, 2026-12-24: "uma missão simples ligada a torre … e ao hotel"; secundária). Ajudar o HOTELEIRO a
// arrumar três quartos rende um baú e uma noite de graça. No meio dela alguém bate na porta chamando pela mãe: O CARENTE
// (cânone: a criança que bate perguntando se você é a mamãe, e as quatro regras da casa). Voltar para a cama acaba a noite;
// abrir é escolha de quem joga e acorda um chefe opcional, muito forte (pve/hotelCarente.js). A lista de tarefas não avisa.
// Perder para ele não acaba a fase: o Hoteleiro tira o grupo de lá.
// PROPOSTA: a bagunça de cada quarto, o prêmio e as falas.
import * as THREE from 'three';
import { INTERIORS } from './vilaInteriors.js';
import { ARRUMAR } from './hotelSalas.js';
import { placeAt } from './casas.js';
import { CarenteFight } from './hotelCarente.js';
import { tPhrase } from '../i18n/index.js';

const tv = (s) => tPhrase('sb3.', s);
const COR = '#ffc890';
const DORMIR = ['104', '105']; // um hóspede por quarto (regra da casa)
const ULTIMO = 6;              // quantas vezes ele chama antes de só arranhar a porta
export const CHAMADOS = ['Mamãe?', 'Mamãe, tá escuro aqui.', 'Eu ouvi você respirando, mamãe.', 'Por que você não abre?', 'Abre. Abre. Abre. Abre.', 'Eu sei que é você, mamãe.'];

export class Hotel {
  constructor(vila) {
    this.v = vila;
    this.d = vila.d;
    this.w = vila.w;
    this.s = { asked: false, rooms: [], paid: false, bau: false, slept: false, door: null, told: false, ...(this.d.run?.santoBercoHotel || {}) };
    this.night = false;
    this.fight = null;
    this.t = 0;
    const A = this.salas = { baixo: this.d.casas?.rooms.hotel, alto: this.d.casas?.rooms.hotel_alto };
    for (const id of this.s.rooms) A.alto?.quartos?.[id]?.arruma();
    if (this.s.door) { A.baixo?.desaba?.(true); A.alto?.remendo?.(true); }
    if (this.s.paid && !this.s.bau) this.chest();
    this.act = this.stage();
  }

  save() {
    if (!this.d.run) return;
    this.d.run.santoBercoHotel = { ...this.s, rooms: [...this.s.rooms] };
    this.d.onCheckpoint?.();
  }

  people(door) {
    const S = INTERIORS.hotel, Q = INTERIORS.hotel_alto;
    const flat = (p) => new THREE.Vector3(p.x, 0, p.z);
    const cama = (id) => ({ id: `cama_${id}`, quarto: id, place: 'hotel_alto', name: 'a cama', pos: flat(Q.spots[`cama_${id}`]), station: true, reach: 1.6 });
    return [
      { id: 'hotel_porta', place: 'vila', name: 'o Hotel', pos: door, passage: 'enter', to: 'hotel', text: 'Entrar no Hotel' },
      { id: 'hotel_saida', place: 'hotel', name: 'a porta', pos: flat(S.door), passage: 'exit', text: 'Sair do Hotel' },
      { id: 'hoteleiro', place: 'hotel', name: 'o Hoteleiro', pos: flat(S.spots.hoteleiro), model: 'hoteleiro', face: S.spots.balcao, reach: 3.1 },
      { id: 'hotel_sobe', place: 'hotel', name: 'a escada', pos: flat(S.spots.sobe), passage: 'stair', to: 'hotel_alto', text: 'Subir a escada', reach: 1.7 },
      { id: 'hotel_desce', place: 'hotel_alto', name: 'a escada', pos: flat(Q.spots.desce), passage: 'stair', to: 'hotel', spot: S.spots.volta, text: 'Descer a escada', reach: 1.5 },
      ...[...ARRUMAR, ...DORMIR].map(cama),
      ...DORMIR.map((id) => ({ id: `porta_${id}`, quarto: id, place: 'hotel_alto', name: 'a porta', pos: flat(Q.spots[`porta_${id}`]), station: true, reach: 1.35 })),
    ];
  }

  open() { return this.v.explored.has('hotel'); }
  all() { return ARRUMAR.every((id) => this.s.rooms.includes(id)); }
  dentro(p) { const k = placeAt(p.pos.x, p.pos.z); return k === 'hotel' || k === 'hotel_alto'; }
  // o Thiago não cabe nos quartos: espera no saguão, e na noite dorme até o assoalho cair
  semThiago(p) { return !!p && !this.fight?.boss && (this.night || placeAt(p.pos.x, p.pos.z) === 'hotel_alto'); }

  mine(n) { return n.id === 'hotel' || n.id === 'hoteleiro' || n.id.startsWith('hotel_') || !!n.quarto; }
  available(n) {
    if (n.id === 'hotel') return !this.open();
    if (this.fight || this.busy) return false;
    if (n.quarto) {
      if (n.id.startsWith('porta_')) return this.night && this.bate > 0 && (n.quarto === '104' || this.d.players.length > 1);
      if (DORMIR.includes(n.quarto)) return this.night ? this.bate > 0 && (n.quarto === '104' || this.d.players.length > 1) : this.s.paid && !this.s.slept && n.quarto === '104';
      return this.s.asked && !this.s.rooms.includes(n.quarto);
    }
    if (this.night) return false; // trancado até amanhecer
    return n.id !== 'hotel_porta' || this.open();
  }
  // o "!" em cima dele
  wants() { return !this.s.asked || (this.all() && !this.s.paid) || (this.s.slept && !this.s.told); }

  verb(n) {
    if (n.id === 'hoteleiro') return tv('Falar com o Hoteleiro');
    if (n.id.startsWith('porta_')) return tv('Abrir a porta');
    if (DORMIR.includes(n.quarto)) return tv(this.night ? 'Voltar a dormir' : 'Dormir');
    return tv('Arrumar a cama');
  }

  action(n) {
    if (!n.quarto) return null;
    if (n.id.startsWith('porta_')) return (who) => this.abre(n.quarto, who);
    if (DORMIR.includes(n.quarto)) return this.night ? (who) => this.deita(who) : () => this.dorme();
    return (who) => this.arruma(n.quarto, who);
  }

  fala(text) { return tv(text); }

  // ------------------------------------------------------------------ A ARRUMAÇÃO
  task() {
    const T = this.v.tasks;
    if (!T || !this.s.asked) return;
    const s = this.s, base = tv('Dê uma mão ao Hoteleiro');
    const text = s.slept ? base : s.paid ? tv('Passe a noite no Hotel') : this.all() ? tv('Fale com o Hoteleiro') : `${base} (${s.rooms.length}/${ARRUMAR.length})`;
    const q = T.tasks.find((x) => x.id === 'sb_vila_hotel');
    if (q) q.text = text; else T.add({ id: 'sb_vila_hotel', text, kind: 'optional' });
    if (s.slept) T.complete('sb_vila_hotel');
    if (T.render) T.render();
  }

  // a bagunça do chão: passar por cima recolhe
  junta() {
    if (!this.s.asked || this.night) return;
    const O = INTERIORS.hotel_alto.origin;
    for (const id of ARRUMAR) {
      const Q = this.salas.alto?.quartos?.[id];
      if (!Q || this.s.rooms.includes(id)) continue;
      for (const o of Q.itens) {
        if (o.taken) continue;
        const i = this.d.players.findIndex((p) => p.state !== 'ko' && Math.hypot(p.pos.x - O.x - o.x, p.pos.z - O.z - o.z) < 0.95);
        if (i < 0) continue;
        o.taken = true; o.g.visible = false;
        this.d.audio?.play('pickup', { volume: 0.7, pitch: 0.9 });
        this.w.fx.burst(new THREE.Vector3(O.x + o.x, 0.25, O.z + o.z), { count: 9, color: 0xa89c86, kind: 'smoke', speed: 0.8, up: 0.8, life: 0.8, size: 0.34, grow: 1 });
        this.d.popup(i, `${Q.itens.filter((q) => q.taken).length}/${Q.itens.length}`, COR);
      }
    }
  }

  arruma(id, who) {
    const Q = this.salas.alto?.quartos?.[id], V = this.d.views[who], p = V?.p;
    if (!Q || !p || V.busy) return;
    if (Q.itens.some((o) => !o.taken)) { this.d.popup(who, tv('AINDA TEM COISA NO CHÃO'), COR); return; }
    p.cancelAction?.();
    p.setState('intro');
    p.anim.play('planta_puxa', { restart: true, blend: 0.18 });
    this.d.audio?.play('swing', { volume: 0.5, pitch: 0.55 });
    const O = INTERIORS.hotel_alto.origin, c = INTERIORS.hotel_alto.spots[`cama_${id}`];
    let t = 0;
    V.busy = (dt) => {
      if (p.state !== 'intro') { V.busy = null; return; }
      p.vel.set(0, 0, 0);
      p.yaw = Math.atan2(c.x - 1.1 - p.pos.x, O.z - 3.65 - p.pos.z);
      t += dt;
      if (t < 1.25) return;
      V.busy = null;
      p.setState('idle'); p.anim.play('idle', { restart: true });
      if (this.s.rooms.includes(id)) return; // o parceiro acabou antes
      Q.arruma();
      this.s.rooms.push(id);
      this.d.audio?.play('confirm');
      this.w.fx.burst(new THREE.Vector3(c.x - 1.1, 0.8, O.z - 3.65), { count: 16, color: 0xe0d8c6, kind: 'smoke', speed: 1, up: 0.7, life: 0.9, size: 0.4, grow: 1 });
      this.d.hud.callout(`${tv('QUARTO')} ${id} ${tv('ARRUMADO')}`, COR);
      this.save();
      this.task();
    };
  }

  // ------------------------------------------------------------------ AS CONVERSAS
  talkScene() {
    const s = this.s, k = 'santo_berco_vila_hoteleiro';
    if (!s.asked) return k;
    if (!this.all()) return `${k}_lembra`;
    if (!s.paid) return `${k}_paga`;
    if (!s.slept) return `${k}_cama`;
    if (s.told) return `${k}_de_novo`;
    return s.door === 'venceu' ? `${k}_venceu` : s.door ? `${k}_perdeu` : `${k}_manha`;
  }
  onTalked(id) {
    const s = this.s;
    if (!s.asked) s.asked = true;
    else if (id.endsWith('_paga')) { s.paid = true; this.chest(true); }
    else if (s.slept) s.told = true;
    this.save();
    this.task();
  }
  chest(now = false) {
    const c = this.d.spawnChest(INTERIORS.hotel.spots.bau, 0.6, { fixed: true, fadeAfter: 1e6 });
    this.bau = c;
    this.lembra(c);
    if (now) { this.d.audio?.play('confirm'); this.w.fx.burst(new THREE.Vector3(c.pos.x, 0.7, c.pos.z), { count: 20, color: 0xd8c090, kind: 'smoke', speed: 1.4, life: 0.8, size: 0.4, grow: 1 }); }
  }
  // o baú que ninguém abriu sai da sala durante a luta e volta depois
  guarda(on) {
    const d = this.d, c = this.bau;
    if (!c?.group || c.opened) return;
    const i = d.pickups.indexOf(c);
    c.group.visible = !on;
    if (on && i >= 0) d.pickups.splice(i, 1);
    if (!on && i < 0) d.pickups.push(c);
  }
  lembra(c) { const f = c.onOpen; c.onOpen = (...a) => { this.s.bau = true; this.save(); return f(...a); }; }

  // ------------------------------------------------------------------ A NOITE
  // a tela escurece, `go` muda o lugar e ela clareia
  escurece(go, { t = 0.8, then = null } = {}) {
    const d = this.d;
    this.busy = true;
    d.partSwap = true;
    d.pveHud.fade(true, t);
    this.w.after(t + 0.15, () => {
      if (d.disposed || !d.vila) return;
      go();
      for (const V of d.views) { if (V.busy) V.busy = null; V.rig?.update(0, [V.p], true); }
      d.waveObjective();
      d.pveHud.fade(false, 1);
      this.busy = false;
      this.w.after(0.7, () => { d.partSwap = false; then?.(); });
    });
  }
  poe(sala, k) { const E = INTERIORS[sala].spots[k]; return (i) => this.d.placeOne(i, E.x, 0, E.z, E.yaw); }
  noite(on) { this.night = on; if (!on) this.guarda(false); this.salas.baixo?.setNight?.(on); this.salas.alto?.setNight?.(on); const h = this.v.people.find((n) => n.id === 'hoteleiro'); if (h?.rig) h.rig.root.visible = !on; }

  dorme() {
    if (this.busy) return;
    this.d.audio?.play('select');
    this.escurece(() => {
      this.noite(true);
      this.d.healAll();
      this.d.players.forEach((_, i) => this.poe('hotel_alto', `acorda_${DORMIR[i] || DORMIR[0]}`)(i));
      this.bate = 0; this.nBate = 0; this.tBate = 3.2;
      this.abed = new Set();
      this.d.pveHud.hint(null);
      this.d.hud.callout(tv('NO MEIO DA NOITE'), '#9ab8ff');
      this.d.audio?.play('wind', { volume: 0.4 });
    }, { t: 1.4 });
  }

  // BATEM NA PORTA: duas batidas, a voz de criança e, embaixo da porta, dois pés parados
  bateu() {
    const n = this.nBate++, P = this.salas.alto?.portas || {}, a = this.d.audio;
    this.bate = n + 1;
    this.tBate = n >= ULTIMO ? 8 + this.w.time % 3 : 6.4 - Math.min(n, 4) * 0.4;
    this.treme = 0.5;
    const forte = n >= 4;
    a?.play('knock', { volume: forte ? 1 : 0.7, pitch: forte ? 0.75 : 1.1 });
    if (n) this.w.after(0.32, () => this.night && a?.play('knock', { volume: forte ? 1 : 0.6, pitch: forte ? 0.7 : 1.15 }));
    for (const id of DORMIR) if (P[id] && (id === '104' || this.d.players.length > 1)) this.w.after(0.5, () => { if (this.night) P[id].sob.visible = true; });
    this.w.after(0.9, () => {
      if (!this.night || this.fight || this.busy) return;
      if (n < ULTIMO) this.d.bark('crianca', tv(CHAMADOS[n]), 3.6);
      else a?.play(n % 2 ? 'creak' : 'whisper', { volume: 0.6 });
      if (n >= 3) a?.play('heartbeat', { volume: 0.35 + n * 0.05 });
    });
  }

  // na cama de novo: a noite acaba quando todos se deitam
  deita(who) {
    if (this.busy) return;
    this.abed.add(who);
    const up = this.d.players.filter((p, i) => p.state !== 'ko' && !this.abed.has(i));
    if (up.length) { this.d.popup(who, tv('DE OLHOS FECHADOS'), COR); return; }
    this.s.slept = true;
    this.s.door = null;
    this.escurece(() => this.amanhece(false), { t: 1.2 });
  }

  amanhece(mover) {
    this.noite(false);
    if (mover) this.d.players.forEach((_, i) => this.poe('hotel_alto', `acorda_${DORMIR[i] || DORMIR[0]}`)(i));
    this.d.healAll();
    this.d.hud.callout(tv('AMANHECEU'), '#ffd84a');
    this.save();
    this.task();
  }

  // ------------------------------------------------------------------ ABRIR A PORTA
  abre(id, who) {
    if (this.busy || this.fight) return;
    this.d.hud.root.querySelector('#npcbark')?.classList.remove('on');
    for (const P of Object.values(this.salas.alto.portas)) P.sob.visible = false;
    this.d.healAll();
    this.emCima = true;
    this.fight = new CarenteFight(this.act, { id, who });
  }
  won(at) {
    const d = this.d;
    this.s.slept = true; this.s.door = 'venceu';
    d.revivePlayers();
    d.hud.callout(tv('O CARENTE CAIU'), '#ffd84a');
    d.audio?.play('confirm');
    const c = d.spawnChest({ x: at.x, z: at.z, yaw: 0 }, 1.6, { fadeAfter: 1e6 });
    this.w.fx.burst(new THREE.Vector3(c.pos.x, 0.7, c.pos.z), { count: 30, color: 0xd8c090, kind: 'smoke', speed: 2, life: 0.9, size: 0.5, grow: 1 });
    const T = this.v.tasks;
    if (T) { T.add({ id: 'sb_vila_carente', text: tv('Abra a porta e sobreviva'), kind: 'hidden' }); T.complete('sb_vila_carente', tv('Abra a porta e sobreviva')); }
    this.save();
    this.w.after(3.4, () => {
      this.fight?.dispose(); this.fight = null;
      if (d.disposed || !d.vila) return;
      this.escurece(() => { this.salas.alto?.remendo?.(true); this.amanhece(false); }, { t: 1 });
    });
  }
  // caíram todos: ninguém morre aqui (Dungeon.onKO)
  lost() {
    if (this.busy) return;
    const d = this.d;
    this.s.slept = true; this.s.door = 'perdeu';
    d.hud.callout(tv('VOCÊ NÃO É A MINHA MAMÃE'), '#ff4a3a');
    d.audio?.play('ko', { volume: 1 });
    this.w.after(1.2, () => this.escurece(() => {
      this.fight?.dispose(); this.fight = null;
      for (const p of d.players) {
        d.rescue?.clear?.(p);
        p.setVisible?.(true);
        p.health = Math.max(p.health, p.maxHealth * 0.5);
        p.vel.set(0, 0, 0); p.setState('idle'); p.anim.play('idle', { restart: true }); p.invuln = 2.5;
      }
      this.salas.alto?.remendo?.(true);
      this.noite(false);
      d.players.forEach((_, i) => this.poe('hotel', 'volta')(i));
      d.hud.callout(tv('O HOTELEIRO TIROU VOCÊS DE LÁ'), COR);
      this.save();
      this.task();
    }, { t: 1 }));
  }

  // o palco da luta e da cena (a mesma interface dos atos: pve/cavernaFights.js)
  stage() {
    const H = this, d = this.d, sala = () => (H.emCima ? H.salas.alto : H.salas.baixo);
    return {
      d, w: this.w, group: this.v.group, guide: null, kenan: null,
      get fight() { return H.fight; },
      get A() { return sala(); },
      floorAt: () => 0,
      inside: (x, z) => { const R = sala()?.bounds.rects[0]; return !!R && x > R.minX && x < R.maxX && z > R.minZ && z < R.maxZ; },
      nearestPlayer(pos) { let p = null, dist = Infinity; for (const q of d.players) if (q.state !== 'ko') { const k = Math.hypot(q.pos.x - pos.x, q.pos.z - pos.z); if (k < dist) { dist = k; p = q; } } return { p, d: dist }; },
      callout: (text, color) => d.hud.callout(tv(text), color),
      hint: (text, t) => { d.pveHud.hint(tv(text)); d.hintT = t; },
      playGuide(name) { const G = this.guide; if (G?.anim) { G.clip = name; G.anim.play(name, { blend: 0.15, restart: true }); } },
      steer: () => null, splat() {}, hideMarks: () => H.v.hideMarks(),
    };
  }

  update(dt) {
    this.t += dt;
    if (this.fight) { this.fight.update(dt); return; }
    this.junta();
    if (!this.night || this.busy) return;
    this.tBate -= dt;
    if (this.tBate <= 0) this.bateu();
    // a porta treme na batida; os pés trocam de apoio
    this.treme = Math.max(0, (this.treme || 0) - dt);
    for (const id of DORMIR) {
      const P = this.salas.alto?.portas?.[id];
      if (!P) continue;
      P.g.rotation.y = this.treme > 0 ? Math.sin(this.t * 55) * 0.012 * this.treme * 2 : 0;
      P.pes.forEach((o, i) => { o.position.x += ((o.userData.x0 ??= o.position.x) + (i ? 1 : -1) * 0.012 * Math.sin(this.t * 0.9) - o.position.x) * 0.2; });
    }
  }

  dispose() { this.fight?.dispose(); this.fight = null; }
}

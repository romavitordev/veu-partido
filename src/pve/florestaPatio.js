// OS FUNDOS DO SUVACO SECO (docs/FLORESTA-DAS-ARANHAS.md, trecho 7). Pedido do dono (2026-12-25): explicar onde se está, dar função ao bar e
// "algum jeito de se proteger de ataques ou atacar algo" enquanto se procura. PROPOSTA: as peças da defesa e os números.
//  · O BAR está trancado. A chave está numa das cinco coisas jogadas no pátio; lá dentro, munição, um baú e o rádio dos Abutres.
//  · O GERADOR acende o refletor: as pequenas não entram na luz, mas tentam apagar.
//  · AS TÁBUAS fecham as duas falhas da cerca. A GASOLINA vira uma linha de fogo no meio do pátio.
//  · AS ONDAS são anunciadas (o som e a falha por onde vêm) e têm respiro entre elas.
//  · A PATA: com a munição na mão, a perna da Aracnasita entra pela porta e tateia o quartinho. Presa no chão, dá para bater.
import * as THREE from 'three';
import { DESOVADA } from '../combat/desovada.js';
import { aranhaRig } from '../models/aranhaRig.js';
import { BAR, BUSCAS, FRESTAS, GERADOR, MURO, PORTA, SALA, TRANCA, TRECHOS, ponto } from './florestaMapa.js';

export const PATIO = {
  onda: { primeira: 9, cada: [15, 11], aviso: 2.6, n: { easy: 2, normal: 3, hard: 4, superhard: 5, annihilation: 5 } },
  luz: { dura: 26, r: 8.5, segura: 1.4, espera: 9, morde: 3 }, // s acesa, m que afasta, s segurando, s até religar, s para uma delas apagar
  fogo: { dura: 15, half: 4.2, usos: 2, segura: 1 },
  tabua: 1.3, procura: 1.1, porta: 0.9, municao: 1,
  pata: { espera: 3, wind: 1.05, presa: 0.85, entre: 0.7, vezes: 3, r: 0.85, dmg: 0.1, stun: 0.5, alcance: 2 },
};
const LUZ = { x: BAR.x - 1.2, z: BAR.z + 4.5 }; // o meio do clarão no chão

// a perna de verdade do chefe (a canela e a mão, do joelho para baixo; a coxa sobe para o telhado, de onde ela procura)
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion();
export class Pata {
  constructor(act, escala = 2.5) {
    this.act = act; this.n = 0; this.t = -PATIO.pata.espera; this.passo = 'espera'; this.k = 0;
    this.alvo = new THREE.Vector3(PORTA.x, 0, PORTA.z - 1.5);
    const R = this.R = aranhaRig('aracnasita', escala, 0.01), l = R?.J.legs[0];
    if (!l?.foot) { this.R = null; return; }
    this.g = new THREE.Group(); this.g.visible = false;
    this.canela = l.foot.position.clone().multiplyScalar(escala); this.L = this.canela.length(); this.canela.normalize();
    const coxa = l.knee.position.clone().multiplyScalar(escala);
    l.knee.removeFromParent(); l.hip.removeFromParent();
    l.knee.position.set(0, 0, 0); l.hip.position.set(0, 0, 0); l.knee.scale.setScalar(escala); l.hip.scale.setScalar(escala);
    this.joelho = l.knee; this.quadril = l.hip; this.coxa = coxa;
    this.g.add(l.knee, l.hip);
    act.group.add(this.g);
  }
  // k: 0 = lá fora, 1 = a mão no chão, no alvo. A canela é rígida: quem anda é o joelho, e a perna passa pelo vão da porta
  pose(k, ergue = 0) {
    if (!this.R) return;
    const T = this.alvo, dx = T.x - PORTA.x, dz = T.z - PORTA.z, d = Math.hypot(dx, dz) || 1, y = 1.55, h = Math.sqrt(this.L ** 2 - y ** 2), fora = (1 - k) * (d + 1.4);
    A.set(T.x - (dx / d) * (h + fora), y + ergue + 0.15, T.z - (dz / d) * (h + fora));
    B.set(T.x - (dx / d) * fora, 0.15 + ergue * 1.6, T.z - (dz / d) * fora).sub(A).normalize();
    this.joelho.position.copy(A); this.joelho.quaternion.setFromUnitVectors(this.canela, B);
    B.set(0, -1, -0.35).normalize();
    this.quadril.position.copy(A).addScaledVector(B, -this.coxa.length()); this.quadril.quaternion.copy(Q.setFromUnitVectors(A.copy(this.coxa).normalize(), B));
  }
  update(dt, dentro) {
    const act = this.act, C = PATIO.pata, w = act.w;
    if (this.passo === 'fora') { this.k = Math.max(0, this.k - dt * 3); this.pose(this.k, 0.25); if (this.g) this.g.visible = this.k > 0; return; }
    this.t += dt;
    if (this.passo === 'espera') {
      this.k = Math.max(0, this.k - dt * 3); this.pose(this.k, 0.25); if (this.g) this.g.visible = this.k > 0;
      if (this.t < 0 || !dentro.length) return;
      if (this.n >= C.vezes) { this.passo = 'fora'; return; }
      const p = dentro[this.n % dentro.length].pos;
      this.alvo.set(Math.max(SALA.minX + 0.9, Math.min(SALA.maxX - 0.6, p.x)), 0, Math.max(SALA.minZ + 0.7, Math.min(PORTA.z - 1.1, p.z)));
      this.n++; this.passo = 'mira'; this.t = 0;
      if (!this.disse) { this.disse = true; act.hint('A pata dela entrou pela porta. Desvie, e bata quando ela ficar presa no chão', 6); }
      w.audio.at(PORTA, () => w.audio.play('skitter', { volume: 1.2, pitch: 0.4 }));
      act.golpes.add({ shape: 'circle', ver: 'corpo', x: this.alvo.x, z: this.alvo.z, r: C.r, wind: C.wind, dmg: C.dmg, stun: C.stun, color: 0xff5a4a, onFire: () => {
        w.audio.at(this.alvo, () => w.audio.play('impact', { volume: 1, pitch: 0.6 }));
        w.fx.burst(new THREE.Vector3(this.alvo.x, 0.1, this.alvo.z), { count: 16, color: 0x6a5a48, kind: 'smoke', speed: 2, up: 1.4, life: 0.6, size: 0.4 });
        for (const V of act.d.views) V.rig?.shake?.(0.22, 0.25);
      } });
      return;
    }
    if (this.passo === 'mira') { // entra tateando, para no alto e desce de uma vez
      if (this.n === 1 && this.t < 0.8) this.olha(dt);
      const q = Math.min(1, this.t / C.wind), entra = Math.min(1, q / 0.55), desce = Math.max(0, (q - 0.86) / 0.14);
      this.k = entra * entra * (3 - 2 * entra);
      this.pose(this.k, (0.62 + Math.sin(this.t * 11) * 0.05) * (1 - desce * desce));
      if (this.g) this.g.visible = true;
      if (this.t >= C.wind) { this.passo = 'presa'; this.t = 0; }
      return;
    }
    // presa no chão: quem bate de perto a manda embora de vez
    this.pose(1, 0);
    const quem = this.t > 0.08 && dentro.find((p) => ['attack', 'special', 'ability', 'ranged'].includes(p.state) && Math.hypot(p.pos.x - this.alvo.x, p.pos.z - this.alvo.z) < C.alcance);
    if (quem) {
      this.passo = 'fora'; this.ferida = true;
      w.fx.burst(new THREE.Vector3(this.alvo.x, 0.8, this.alvo.z), { count: 26, color: 0x2a1c30, speed: 4, up: 2, life: 0.6, size: 0.16 });
      w.audio.at(this.alvo, () => w.audio.play('heavyPunch', { volume: 1, pitch: 0.8 }));
      act.callout('ELA RECOLHEU A PATA', '#7dffb0'); act.d.giveXp(25);
    } else if (this.t > C.presa) { this.passo = 'espera'; this.t = -C.entre; }
  }
  // no primeiro golpe a câmera se vira para a porta: por trás do jogador ela ficava no vão, com a perna na frente da lente
  olha(dt) {
    for (const V of this.act.d.views) {
      const p = V.p; if (!V.rig || !p || p.pos.z > PORTA.z || p.pos.x < SALA.minX) continue;
      const t = Math.PI + 0.3 - V.rig.yaw; V.rig.yaw += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, dt * 7);
    }
  }
  dispose() { this.g?.removeFromParent(); for (const m of this.R?.meshes || []) m.material.dispose(); this.R = null; this.g = null; }
}

export class Patio {
  constructor(act) {
    this.act = act; this.d = act.d; this.w = act.w;
    this.t = 0; this.onda = PATIO.onda.primeira; this.n = 0; this.aviso = 0;
    this.luz = 0; this.religa = 0; this.mordendo = 0; this.fogo = 0;
    this.gasolina = 0; this.tabuas = 0; this.chave = false; this.aberta = false; this.pegou = false;
    this.fechadas = new Set();
    // o que há em cada busca: a chave nunca é a primeira; quem leu o bilhete do Abutre sabe onde ela está
    const saco = ['gasolina', 'tabuas', 'trocado', 'ninho'];
    for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [saco[i], saco[j]] = [saco[j], saco[i]]; }
    if (act.bilhete) { this.fixa = new Map(BUSCAS.map((b) => [b.id, b.id === 'cacamba' ? 'chave' : saco.pop()])); } else { saco.splice(2 + Math.floor(Math.random() * 3), 0, 'chave'); this.fila = saco; }
    // a isca das que vão apagar a luz: o gerador, do jeito que elas perguntam (combat/desovada.js)
    this.isca = { pos: new THREE.Vector3(GERADOR.x, 0, GERADOR.z), yaw: 0, vel: null, state: 'idle', gerador: true };
    this.gal = act.mata.solta('galao', new THREE.Matrix4().makeTranslation(MURO.x, 0, MURO.z)); this.gal.visible = false;
  }
  buscas() { return BUSCAS.filter((b) => this.act.aberto.has(b.id)).length; }
  naSala(p) { return p.pos.x > SALA.minX && p.pos.x < SALA.maxX && p.pos.z < PORTA.z - 0.1 && p.pos.z > SALA.minZ - 0.5; }
  texto() {
    if (this.mordendo > 0) return 'Tire a aranha do gerador';
    if (this.pegou) return 'Saia do bar';
    if (this.aberta) return 'Entre no bar';
    if (this.chave) return 'Abra a porta do bar';
    return `Ache a chave do bar (${this.buscas()}/5)`;
  }

  // ------------------------------------------------ o que dá para segurar
  talkers(p, out) {
    const act = this.act, it = (id, o) => out.push(act.item(id, o));
    if (!this.chave) for (const b of BUSCAS) if (!act.aberto.has(b.id)) it(b.id, { pos: { x: b.x, y: 0, z: b.z }, reach: 2.2, holdTime: PATIO.procura, verb: 'Segure: procurar', guia: true, fire: () => this.busca(b) });
    if (!this.aberta) it('porta', { pos: { x: PORTA.x, y: 0, z: PORTA.z + 0.3 }, reach: 1.9, holdTime: this.chave ? PATIO.porta : 0.35, verb: this.chave ? 'Segure: destrancar o bar' : 'Segure: forçar a porta', guia: this.chave, fire: () => this.destranca() });
    if (this.luz <= 0 && this.religa <= 0) it('gerador', { pos: { x: GERADOR.x, y: 0, z: GERADOR.z }, reach: 1.9, holdTime: PATIO.luz.segura, verb: 'Segure: ligar o gerador', guia: false, fire: () => this.liga() });
    if (this.tabuas) FRESTAS.forEach((f, i) => { if (!this.fechadas.has(i)) it(f.id, { pos: { x: f.x, y: 0, z: f.z }, reach: 2.2, holdTime: PATIO.tabua, verb: 'Segure: pregar as tábuas', guia: false, fire: () => this.prega(i) }); });
    if (this.gasolina && this.fogo <= 0) it('gasolina', { pos: { x: MURO.x, y: 0, z: MURO.z }, reach: 2, holdTime: PATIO.fogo.segura, verb: 'Segure: acender a gasolina', guia: false, fire: () => this.acende() });
    if (this.aberta) {
      if (!this.pegou) it('municao', { pos: { x: SALA.minX + 1.1, y: 0, z: BAR.z - 1.9 }, reach: 1.6, holdTime: PATIO.municao, verb: 'Segure: pegar os cartuchos', guia: true, fire: () => this.municao() });
      if (!act.aberto.has('radio')) it('radio', { pos: { x: SALA.minX + 1.1, y: 0, z: BAR.z - 3 }, reach: 1.5, holdTime: 0.6, verb: 'Segure: ouvir o rádio', guia: false, fire: () => this.radio() });
    }
  }
  busca(b) {
    const act = this.act;
    if (act.aberto.has(b.id)) return;
    act.aberto.add(b.id);
    this.w.audio.play('creak', { volume: 0.7, pitch: 0.8 });
    this.w.fx.burst(new THREE.Vector3(b.x, 1, b.z), { count: 14, color: 0x7a6a52, kind: 'smoke', speed: 1.4, up: 1, life: 0.7, size: 0.5 });
    const que = this.fixa ? this.fixa.get(b.id) : this.fila.shift();
    if (que === 'chave') { this.chave = true; act.callout('A CHAVE DO BAR', '#ffd84a'); this.w.audio.play('confirm', { volume: 0.8 }); act.hint('A porta fica ao lado da caixa de som', 5); }
    else if (que === 'gasolina') { this.gasolina = PATIO.fogo.usos; this.gal.visible = true; act.callout('UM GALÃO DE GASOLINA', '#ff9a4a'); act.hint('Acenda a gasolina no meio do pátio quando elas vierem. Nenhuma atravessa o fogo', 7); }
    else if (que === 'tabuas') { this.tabuas = 2; act.callout('TÁBUAS E PREGOS', '#7dffb0'); act.hint('Pregue as tábuas nas duas falhas da cerca. É por ali que elas entram', 7); }
    else if (que === 'ninho') { act.callout('UM NINHO', '#ff6a4a'); act.chama(3, { r: 2.2, at: b, bold: true }); }
    else { this.d.giveCoins(6); this.d.giveXp(20); act.callout('SÓ UNS TROCADOS', '#c9c6b8'); }
  }
  destranca() {
    const act = this.act;
    if (!this.chave) { this.w.audio.play('creak', { volume: 0.7, pitch: 0.5 }); act.callout('TRANCADA', '#c8b8a0'); act.hint('Está trancada por fora. Alguém jogou a chave no meio dessas tralhas', 5); act.ruido(0.1); return; }
    this.aberta = true; this.aviso = 0;
    act.mata.abrePorta(true);
    act.achados.bau('sala', 0.8);
    this.pata ||= new Pata(act);
    this.w.audio.play('creak', { volume: 1, pitch: 0.7 });
    act.callout('A PORTA ABRIU', '#7dffb0');
  }
  municao() {
    if (this.pegou) return;
    const act = this.act;
    this.pegou = true; this.saida = 16;
    act.mata.municao.visible = false;
    act.achados.cargas = Math.min(4, act.achados.cargas + 1);
    act.callout('MAIS UM CARTUCHO', '#ff9a4a');
    this.w.audio.play('reload', { volume: 0.9 });
    this.w.after(1.6, () => { if (act.off || act.stage !== 'patio') return; this.w.audio.play('impact', { volume: 1, pitch: 0.45 }); for (const V of this.d.views) V.rig?.shake?.(0.35, 0.5); act.hint('Alguma coisa pesada pousou no telhado', 5); });
  }
  radio() {
    this.act.aberto.add('radio');
    this.d.giveXp(20);
    this.w.audio.play('select', { volume: 0.4, pitch: 0.4 });
    this.act.hint('No rádio, entre chiados: “…a luz não mata. Atira quando ela abrir a boca. Só quando ela abrir…”', 9);
  }
  // ------------------------------------------------ a defesa
  liga() {
    this.luz = PATIO.luz.dura; this.mordendo = 0;
    this.act.mata.ligado = true;
    this.w.audio.at(this.isca.pos, () => this.w.audio.play('chargeHum', { volume: 0.8, pitch: 0.55 }));
    this.act.callout('LUZ', '#ffe6a0');
    if (!this.disse) { this.disse = true; this.act.hint('Elas não entram na luz. Alguma vai tentar apagar o gerador', 6); }
  }
  alerta() {
    this.act.callout('ESTÃO NO GERADOR', '#ff6a4a');
    this.act.hint('Uma aranha está roendo o gerador. Bata nela antes que a luz apague', PATIO.luz.morde);
    this.w.audio.at(this.isca.pos, () => this.w.audio.play('skitter', { volume: 1.6, pitch: 1.5 }));
  }
  apaga(porElas) {
    this.luz = 0; this.religa = PATIO.luz.espera; this.act.mata.ligado = false; this.mordendo = 0;
    this.w.audio.play('select', { volume: 0.5, pitch: 0.35 });
    if (porElas) this.act.callout('ELAS APAGARAM A LUZ', '#ff6a4a');
  }
  prega(i) {
    this.tabuas--; this.fechadas.add(i);
    this.act.mata.tabuas[i].visible = true;
    this.w.audio.at(FRESTAS[i], () => this.w.audio.play('impact', { volume: 0.9, pitch: 1.4 }));
    this.act.callout(this.fechadas.size > 1 ? 'A CERCA ESTÁ FECHADA' : 'UMA FALHA FECHADA', '#7dffb0');
  }
  acende() {
    this.gasolina--; this.fogo = PATIO.fogo.dura;
    if (!this.gasolina) this.gal.visible = false;
    this.w.audio.play('explosion', { volume: 0.6, pitch: 0.8 });
    this.act.callout('FOGO', '#ff9a4a');
  }
  // a luz do refletor cobre este ponto?
  claro(pos) { return this.luz > 0 && Math.hypot(pos.x - LUZ.x, pos.z - LUZ.z) < PATIO.luz.r; }
  // a pequena que vai mexer no gerador: uma de cada vez
  presa(z) { if (this.luz <= 0) return null; if (!this.sabota?.awake) this.sabota = z.id0 % 3 === 0 || z.bold ? null : this.manda(z); return this.sabota === z ? this.isca : null; }
  // A QUE VAI ROER não ronda nem salta como nas pessoas: anda reto até o gerador e gruda. Um golpe de alguém a joga para longe
  manda(z) {
    if (z.roedora) return z;
    z.roedora = true;
    const ronda = z.ronda, hitBy = z.hitBy;
    z.ronda = (dt, tg) => (tg === this.isca ? this.roi(z, dt) : ronda.call(z, dt, tg));
    z.hitBy = (a, dmg, info) => {
      hitBy.call(z, a, dmg, info);
      const dx = z.pos.x - GERADOR.x, dz = z.pos.z - GERADOR.z, d = Math.hypot(dx, dz) || 1;
      if (this.sabota !== z || !z.awake || z.state === 'cling' || d > 2 || !this.d.players.includes(a)) return;
      this.mordendo = 0;
      z.push = { x: (dx / d) * 7, z: (dz / d) * 7, t: 0.3 };
      z.fall(DESOVADA.dazed);
    };
    return z;
  }
  roi(z, dt) {
    const dx = GERADOR.x - z.pos.x, dz = GERADOR.z - z.pos.z, d = Math.hypot(dx, dz);
    z.yaw = Math.atan2(dx, dz);
    if (d < 1) return;
    const v = Math.min(d - 0.9, z.cfg.speed * 1.4 * dt);
    z.pos.x += (dx / d) * v; z.pos.z += (dz / d) * v;
  }
  // a linha de fogo: quem encosta queima, e nenhuma atravessa
  barra(z) {
    if (this.fogo <= 0 || Math.abs(z.pos.x - MURO.x) > PATIO.fogo.half || Math.abs(z.pos.z - MURO.z) > 0.7) return;
    z.pos.z = MURO.z + Math.sign(z.pos.z - MURO.z || 1) * 0.72;
    if (!(z.queimou > 0)) { z.queimou = 0.5; z.hitBy(null, z.maxHp * 0.6, { kind: 'ability', fire: true }); }
  }

  // ------------------------------------------------ as ondas
  bocas() { const L = FRESTAS.map((f, i) => ({ ...f, i })).filter((f) => !this.fechadas.has(f.i)); return L.length ? L : [{ x: 0, z: TRECHOS_Z0 + 2, yaw: Math.PI, alto: true }]; }
  anuncia() {
    const L = this.bocas(), b = this.boca = L[this.n % L.length];
    this.aviso = PATIO.onda.aviso;
    this.act.callout(b.alto ? 'ELAS VÊM POR CIMA DAS PILHAS' : 'ELAS ESTÃO NA CERCA', '#ff6a4a');
    this.w.audio.at({ x: b.x, y: 0.4, z: b.z }, () => this.w.audio.play('skitter', { volume: 1.5, pitch: 0.6 }));
  }
  solta() {
    const act = this.act, k = this.d.run?.difficulty, b = this.boca;
    let n = (PATIO.onda.n[k] || 3) + Math.floor(this.n / 2) - (b.alto ? 1 : 0);
    this.n++;
    act.chama(n, { r: 1.6, at: b, bold: this.n % 3 === 0 });
    if (this.n === 2) act.solta('rosto', b.x, b.z);
    if (this.n === 3 && !['easy'].includes(k)) act.solta('prenhe', b.x, b.z);
  }

  update(dt) {
    const act = this.act, group = act.vivos();
    this.t += dt;
    if (this.luz > 0) {
      const z = this.sabota;
      if (z?.awake && z.state === 'chase' && Math.hypot(z.pos.x - GERADOR.x, z.pos.z - GERADOR.z) < 1.3) { if (!this.mordendo) this.alerta(); if ((this.mordendo += dt) > PATIO.luz.morde) { this.apaga(true); z.bold = true; } else if (Math.random() < dt * 9) this.w.fx.burst(new THREE.Vector3(GERADOR.x, 0.8, GERADOR.z), { count: 3, color: 0xffd84a, speed: 3, up: 2, life: 0.3, size: 0.07 }); } else this.mordendo = Math.max(0, this.mordendo - dt);
      if (this.luz > 0 && (this.luz -= dt) <= 0) this.apaga(false);
    } else this.religa = Math.max(0, this.religa - dt);
    if (this.fogo > 0) {
      this.fogo -= dt;
      const k = Math.min(1, this.fogo / 2);
      act.mata.brasa({ x: MURO.x, y: 1.1, z: MURO.z }, 62 * k);
      for (let i = 0; i < 2; i++) this.w.fx.burst(new THREE.Vector3(MURO.x + (Math.random() * 2 - 1) * PATIO.fogo.half, 0.1, MURO.z + (Math.random() - 0.5) * 0.4), { count: 2, color: Math.random() < 0.7 ? 0xff7a20 : 0xffc23a, kind: 'smoke', speed: 0.5, up: 2.2, life: 0.55, size: 0.5, grow: 0.6 });
      for (const z of act.d.copias) if (z.alive && z.act === act) { z.queimou = Math.max(0, (z.queimou || 0) - dt); this.barra(z); }
      for (const p of group) if (p.onGround && Math.abs(p.pos.x - MURO.x) < PATIO.fogo.half && Math.abs(p.pos.z - MURO.z) < 0.5 && !(act.st(p).fogo > 0)) { act.st(p).fogo = 0.8; act.golpes.hurt(p, 0.04, { stun: 0 }); }
    }
    for (const p of group) act.st(p).fogo = Math.max(0, (act.st(p).fogo || 0) - dt);
    if (this.aberta) { // com a porta aberta as ondas param: quem entra respira
      if (this.pegou) { this.saida -= dt; this.pata?.update(dt, group.filter((p) => this.naSala(p))); if (this.saida <= 0 || !group.some((p) => p.pos.z < PORTA.z + 1.1 && Math.abs(p.pos.x - PORTA.x) < 2.6)) this.fim(); }
      return;
    }
    if (this.aviso > 0) { if ((this.aviso -= dt) <= 0) this.solta(); return; }
    if ((this.onda -= dt) > 0) return;
    const O = PATIO.onda;
    this.onda = O.cada[0] + (O.cada[1] - O.cada[0]) * Math.min(1, this.buscas() / 4);
    if (act.vivas().length < act.max - 2) this.anuncia();
  }
  limpa() { this.pata?.dispose(); this.pata = null; }
  fim() {
    if (this.acabou) return;
    this.acabou = true;
    this.limpa();
    this.act.mata.dentro = false; this.act.mata.abrePorta(false); TRANCA.off = false;
    for (const V of this.d?.views || []) if (V.rig?.camera) V.rig.camera.userData.dentro = false; // a cena do duelo não herda a parede sumida
    if (this.luz > 0) this.apaga(false);
    this.fogo = 0; this.gal.visible = false;
    this.act.duelo();
  }
}
const TRECHOS_Z0 = ponto(TRECHOS.patio[0] + 3).z;

import * as THREE from 'three';
import { applyHit } from './damage.js';
import { yawTo } from '../core/util.js';
import { escuro } from './specials/silencio.js';
import { coleteAceso, risco, VERMELHO, AMARELO, VERDE } from './specials/espiasSpecials.js';

// EQUIPE ESPIÃS — o especial em equipe (cânone: a Clarissa, a Alexia e a Samantha atacam em sincronia). PROPOSTA da cena: a luz apaga; as
// três linhas do uniforme acendem uma por vez (vermelho, amarelo, verde); as três entram e o MESMO chute pega no MESMO instante; no escuro
// de novo elas trocam de lugar e repetem; a luz volta com as três lado a lado, os óculos no rosto, e o tiro é um som só.
// Vale com qualquer Clarissa: com a de Calamidade ela não sorri.
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const COR = { clarissa: VERMELHO, alexia: AMARELO, samantha: VERDE };
const ARMA = { clarissa: ['pistolaR'], alexia: ['pistola'], samantha: ['pistola'], clarissa_calamidade: ['uziR'] };

export function equipeEspias({ tl, S, f, opp, world, crew, guests, crewTotal, live }, { choreographyTools, sayer, propSwapper, splitDamage }) {
  const F = S + 5.55, END = F + 0.72; // antes do fim da cena (F + 0,75), senão as luzes ficam no cenário
  const tools = choreographyTools({ f, opp, world, crew, guests, live, end: END });
  const trio = ['clarissa', 'alexia', 'samantha'].map((id) => ({ id, cor: COR[id], a: tools.get(id) })).filter((x) => x.a);
  const say = sayer(world), prop = propSwapper();
  const hits = splitDamage(crewTotal, trio.length * 2);
  const calam = trio.some((x) => x.a.def.id === 'clarissa_calamidade');
  const vivos = [];
  const c = { world, opp, keep: (o) => { vivos.push(o); return o; } };
  const limpa = () => { for (const o of vivos.splice(0)) o.stop && o.stop(); prop.undo(); };
  let noite = null, y0 = 0;
  // ponto em volta do alvo: 0 = o lado de onde a equipe veio
  const volta = (ang, r, y = 0) => V(opp.pos.x + Math.sin(y0 + ang) * r, y, opp.pos.z + Math.cos(y0 + ang) * r);
  const plano = (dur, fov, pos, look) => live() && world.cameraRig.playShots([{ dur, fov, pos: typeof pos === 'function' ? pos : () => pos.clone(), look: () => look.clone(), cut: true }]);
  const poe = (x, ang, r) => { const p = volta(ang, r); x.ang = ang; x.a.pos.set(p.x, 0, p.z); x.a.face(opp); };
  const no = (t, fn) => tl.add(t, () => { if (live()) fn(); });
  tl.each((_t, dt) => {
    for (const o of vivos) o.update && o.update(dt || 1 / 60);
    for (const x of trio) {
      if (!x.luz) continue;
      if (x.corre) { // da borda do escuro até o alvo
        x.corre.t += dt || 1 / 60;
        const k = Math.min(1, x.corre.t / 0.24), p = volta(x.ang, THREE.MathUtils.lerp(x.corre.de, x.corre.para, k * k));
        x.a.pos.set(p.x, 0, p.z);
        x.a.face(opp);
        if (k >= 1) x.corre = null;
      }
      x.luz.em(V(x.a.pos.x, 0, x.a.pos.z), opp.pos);
    }
  });

  // 1. a luz apaga; vermelho, amarelo, verde
  const LEQUE = trio.length === 3 ? [0, 0.4, -0.4] : trio.length === 2 ? [-0.35, 0.35] : [0];
  no(S, () => {
    y0 = yawTo(opp.pos, f.pos);
    noite = c.keep(escuro(world, { fundo: 0.93 }));
    noite.corta(1); noite.vai(1, 1);
    world.audio.play('tick', { volume: 1, pitch: 0.6 });
    trio.forEach((x, i) => {
      tools.enter(x.a, LEQUE[i], 4.3);
      x.luz = c.keep(coleteAceso(c, x.cor));
      poe(x, LEQUE[i], 4.3);
      x.a.play('charge', 1.2);
    });
    opp.anim.play('idle', { blend: 0.1 });
    plano(1.5, 50, (k) => volta(Math.PI + 0.3, 3.0 - k * 0.3, 1.7), volta(0, 2.4, 1.1));
  });
  const CONTA = [{ fala: calam ? '...Um.' : 'Um!' }, { fala: 'Dois.' }, { fala: 'Três.' }];
  trio.forEach((x, i) => no(S + 0.28 + i * 0.36, () => {
    x.luz.liga(1);
    world.audio.play('button', { volume: 0.8, pitch: 1 + i * 0.18 });
    say(x.a, CONTA[i].fala, i % 2);
  }));

  // 2. o mesmo golpe no mesmo instante (duas vezes; na segunda, de três lados)
  const juntas = (t, clip, r0, primeira) => {
    no(t - 0.26, () => {
      for (const x of trio) { x.corre = { t: 0, de: r0, para: 1.42 }; x.a.play(clip, 0.52); }
      world.audio.play('swing', { volume: 0.9, pitch: 1.4 });
      const m = opp.pos.clone().setY(1.1);
      plano(1.0, 46, (k) => volta(primeira ? 1.75 : 2.6 + k * 0.3, 4.4, primeira ? 1.0 : 2.5), m);
    });
    no(t, () => {
      noite.corta(0.12); noite.vai(primeira ? 0.35 : 0.12, 0.2);
      trio.forEach((x, i) => {
        const p = opp.pos.clone().setY(1.12 + (i - 1) * 0.2), d = volta(x.ang, 1).sub(V(opp.pos.x, 0, opp.pos.z)), n = V(d.z, 0, -d.x);
        risco(c, p.clone().addScaledVector(n, -1.3).add(V(0, 0.3, 0)), p.clone().addScaledVector(n, 1.3).add(V(0, -0.3, 0)), { cor: x.cor, larg: 0.07, vida: 0.5 });
        world.fx.burst(p, { count: 9, color: x.cor, speed: 3.6, life: 0.4, size: 0.13 });
        applyHit(world, f, opp, { damage: hits[(primeira ? 0 : trio.length) + i], kind: 'special', reaction: false, ignoreInvuln: true, sound: i ? null : 'heavyPunch', color: x.cor, scale: 0.6 });
      });
      for (const x of trio) x.luz.liga(0);
      opp.anim.play(primeira ? 'stagger' : 'forced_kneel', { restart: true, blend: 0.03 });
      world.cameraRig.shake(0.3, 0.2);
      world.hitstop(0.09);
    });
  };
  juntas(S + 1.72, 'side_kick', 4.3, true);
  // no escuro de novo: só as luzes trocam de lugar
  no(S + 2.18, () => { noite.vai(1, 1); for (const x of trio) x.luz.liga(1); world.audio.play('heartbeat', { volume: 1, pitch: 1.3 }); });
  no(S + 2.36, () => {
    noite.corta(1);
    trio.forEach((x, i) => { poe(x, [0.5, 2.6, -1.6][i], 3.3); x.a.play('charge', 0.6); });
    opp.anim.play('stagger', { blend: 0.1 });
    plano(0.6, 50, (k) => volta(0.9 - k * 0.2, 5.4, 2.1), opp.pos.clone().setY(1.0));
  });
  juntas(S + 3.06, 'kick_round', 3.3, false);

  // 3. a luz volta com as três lado a lado: óculos no rosto, um tiro só
  no(S + 3.75, () => {
    noite.vai(0, 0);
    const frente = volta(0, 1).sub(V(opp.pos.x, 0, opp.pos.z)), lado = V(frente.z, 0, -frente.x);
    trio.forEach((x, i) => {
      const p = V(opp.pos.x, 0, opp.pos.z).addScaledVector(frente, 3.9).addScaledVector(lado, [0, 0.85, -0.85][i]);
      x.a.pos.set(p.x, 0, p.z); x.a.face(opp);
      x.luz.liga(0);
      if (x.a.def.id === 'clarissa_calamidade') { x.a.play('calam_ergue', 1.2); return; }
      x.a.play('espia_oculos', 1.15);
    });
    const alvo = V(opp.pos.x, 0, opp.pos.z).addScaledVector(frente, 3.9).setY(1.42);
    plano(1.25, 44, (k) => alvo.clone().addScaledVector(frente, -(3.15 - k * 0.3)).add(V(0, 0.05, 0)), alvo);
  });
  no(S + 4.2, () => {
    for (const x of trio) if (x.a.def.id !== 'clarissa_calamidade') { prop(x.a, 'oculos', false); prop(x.a, 'oculosRosto', true); }
    world.audio.play('tick', { volume: 0.9, pitch: 1.5 });
    say(trio[0].a, calam ? 'Por elas.' : 'Sorriso, meninas!', 0);
  });
  no(S + 5.0, () => {
    for (const x of trio) {
      if (x.id === 'samantha') prop(x.a, 'faca', false);
      for (const n of ARMA[x.a.def.id] || []) prop(x.a, n, true);
      x.a.play('point', 1.7);
    }
    opp.anim.play('stagger', { blend: 0.1 });
    plano(1.6, 50, (k) => volta(Math.PI + 0.6, 2.7 + k * 0.4, 1.5), volta(0, 1.6, 1.15));
  });
  no(F - 0.02, () => {
    for (const x of trio) {
      const n = (ARMA[x.a.def.id] || [])[0], p = x.a.rig.props && x.a.rig.props[n];
      const boca = p ? p.getWorldPosition(V()).add(volta(x.ang || 0, 0).sub(x.a.pos).setY(0).normalize().multiplyScalar(0.3)) : x.a.chest();
      world.fx.flash(boca, { color: x.cor, size: 0.5, life: 0.09 });
      world.fx.tracer(boca, opp.chestPos(), { color: x.cor, life: 0.16, width: 0.05 });
      world.fx.ring(opp.chestPos(), { color: x.cor, radius: x.id === 'clarissa' ? 1.1 : x.id === 'alexia' ? 1.7 : 2.3, life: 0.5, vertical: true, yaw: y0 });
    }
    world.audio.play('sniper', { volume: 0.7, pitch: 1.15 });
  });
  tl.add(END, () => { limpa(); world.ui && world.ui.subtitle && world.ui.subtitle(null); });
  return F;
}

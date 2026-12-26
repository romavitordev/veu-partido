import * as THREE from 'three';
import { smooth, yawTo } from '../core/util.js';
import { isSpotFree, resolveBody } from './positioning.js';
import { localRandom } from '../core/localRandom.js';
import { fxTexture } from '../fx/Effects.js';

// O PALCO dos Especiais em Equipe com cena própria (Transtornados, Kelvin e Varredura): o lugar da cena, quem anda por ela, os planos
// medidos a partir do centro e a limpeza. Durante a cinemática o relógio do mundo está parado, então quem se move anda na linha do tempo.
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const reta = (q) => q; // o passo de quem corre (sem frear no fim)

// o centro da cena: o ponto mais perto do alvo, sem parede no caminho, com mais espaço livre no círculo de raio `r`
const LONGE = 5; // até onde a cena pode sair do lugar do alvo
function lugar(arena, p, r) {
  const livre = (x, z, raio) => isSpotFree(arena, x, z, raio);
  let melhor = p, nota = -1;
  for (let d = 0; d <= LONGE; d += 0.5) {
    for (let i = 0; i < (d ? 12 : 1); i++) {
      const dx = Math.sin(i * 0.5236) * d, dz = Math.cos(i * 0.5236) * d;
      if (![0.25, 0.5, 0.75].every((q) => livre(p.x + dx * q, p.z + dz * q, 0.1)) || !livre(p.x + dx, p.z + dz, 0.5)) continue;
      let n = 0;
      for (let k = 0; k < 10; k++) if (livre(p.x + dx + Math.sin(k * 0.628) * r, p.z + dz + Math.cos(k * 0.628) * r, 0.4)) n++;
      if (n > nota) { nota = n; melhor = { x: p.x + dx, z: p.z + dz }; }
      if (n === 10) return melhor;
    }
  }
  return melhor;
}

const CLARAO = 0.25; // o brilho somado de cada acerto: com a câmera perto, o tamanho comum (1,3) apaga o corpo de quem apanha
const CLARAO_FIM = 0.5; // o do golpe final (o comum é 2,2)
const PISCA = 0.05; // segundos do corpo branco depois do acerto (o comum é 0,12)
const BALA = 0xffd27a;

// ids: quem é da equipe; F: o golpe final; raio: o espaço que a cena pede; golpes: em quantos o dano se divide (sem isso, um por pessoa)
// helpers = as ferramentas de teamSpecials.js (recebidas, para não importar em círculo)
export function palco(ctx, { choreographyTools, sayer, propSwapper, splitDamage }, { ids, F, raio, golpes = 0 }) {
  const { tl, f, opp, world, crew, guests, crewTotal, live, aoFim } = ctx;
  ctx.clarao = CLARAO_FIM;
  for (const n of ['fire', 'star', 'burst']) fxTexture(n); // baixam durante a abertura: sem isso, a primeira labareda da partida sai vazia
  const tools = choreographyTools({ f, opp, world, crew, guests, live, end: F + 0.7 });
  const cast = Object.fromEntries(ids.map((id) => [id, tools.get(id)]));
  const here = ids.filter((id) => cast[id]);
  const pool = splitDamage(crewTotal, golpes || here.length || 1);
  const prop = propSwapper();
  const no = (t, fn) => tl.add(t, () => { if (live()) fn(); });
  // poupa: quem está com pouca vida só cai no golpe final, senão a cena ficaria vazia do meio em diante
  const bate = (actor, o = {}) => {
    tools.impact(actor, pool.pop() || 0, { cam: false, poupa: true, clarao: CLARAO, ...o });
    if (!actor || !live()) return;
    opp.flash = Math.min(opp.flash, PISCA);
    const p = opp.chestPos(), color = o.color ?? actor.color; // a marca do acerto em mistura NORMAL: no chão claro o brilho somado vira um clarão
    world.fx.flash(p, { tex: 'burst', color, size: 1, life: 0.16, grow: 0.8, blending: THREE.NormalBlending });
    world.fx.flash(p, { tex: 'star', color: 0xfff6e4, size: 0.8, life: 0.08, blending: THREE.NormalBlending });
  };
  const bateResto = (actor, o) => { const d = pool.splice(0).reduce((a, b) => a + b, 0); if (d) { pool.push(d); bate(actor, o); } }; // o que faltar do dano, no último golpe

  const T = world.arena.terrain; // o campo com relevo: toda altura da cena é contada do chão daquele ponto
  const chao = (x, y, z) => V(x, y + (T ? T.heightAt(x, z) : 0), z);
  const centro = lugar(world.arena, opp.pos, raio), C = chao(centro.x, 0, centro.z);
  const y0 = yawTo(opp.pos, f.pos); // o lado de onde a equipe veio é o ângulo 0
  const alto = Math.max(1, opp.size || 1); // alvo gigante: os planos colados nele recuam na mesma medida
  const volta = (a, r, y = 0) => chao(C.x + Math.sin(y0 + a) * r, y, C.z + Math.cos(y0 + a) * r);
  const em = (x, z, y = 0) => chao(C.x + Math.sin(y0) * z + Math.cos(y0) * x, y, C.z + Math.cos(y0) * z - Math.sin(y0) * x); // z: para o lado da equipe; x: de lado
  const plano = (dur, fov, pos, look) => world.cameraRig.playShots([{ dur, fov, pos, look: typeof look === 'function' ? look : () => look.clone(), cut: true }]);
  const poe = (actor, a, r, olha = opp) => { if (!actor) return; actor.pos.copy(volta(a, r)); actor.face(olha); };
  const fica = (actor, x, z, olha = opp) => { if (!actor) return; actor.pos.copy(em(x, z)); actor.face(olha.isVector3 ? { pos: olha } : olha); };
  const boca = (actor) => (actor.rig && actor.rig.muzzle ? actor.rig.muzzle.getWorldPosition(V()) : actor.chest());

  // o que a cena põe no cenário: vivos = { step(dt) → acabou?, stop() }; poeNaCena = objetos que saem na limpeza
  const vivos = [];
  const objetos = new Set();
  const poeNaCena = (o) => { world.scene.add(o); objetos.add(o); return o; };
  const tira = (o) => { if (!o) return; objetos.delete(o); o.removeFromParent(); o.traverse((m) => { if (m.isMesh || m.isLine) { m.geometry.dispose(); m.material.dispose(); } if (m.isInstancedMesh) m.dispose(); }); };
  const papel = { scene: world.scene, addTicker: (t) => { vivos.push({ step: (dt) => t.update(dt), stop: () => t.dispose() }); return t; } }; // um mundo só com relógio

  // a poeira de quem cai (o FX_DUST tem um anel de brilho somado)
  const poeira = (p, n = 1) => {
    world.fx.burst(chao(p.x, 0.2, p.z), { count: Math.round(16 * n), color: 0x8a7a66, kind: 'smoke', speed: 2.8 * n, up: 0.5, life: 0.7, size: 0.6 * n, grow: 1 });
    world.fx.burst(chao(p.x, 0.2, p.z), { count: Math.round(10 * n), color: 0x5a4a3a, kind: 'debris', speed: 4 * n, up: 3, life: 0.5, size: 0.1, gravity: 14 });
  };
  const bala = (de, alvo) => {
    world.fx.flash(de, { tex: 'burst', color: BALA, size: 0.5, life: 0.07, blending: THREE.NormalBlending });
    world.fx.tracer(de, alvo, { color: BALA, life: 0.12, width: 0.035 });
  };
  // a explosão de raio r em mistura NORMAL (o FX_EXPLOSION soma luz e, no chão claro, apaga a cena num clarão branco)
  const explode = (p, r) => {
    for (let i = 0; i < 18; i++) {
      const a = localRandom() * Math.PI * 2, d = Math.sqrt(localRandom()) * r * 0.7;
      const at = V(p.x + Math.cos(a) * d, p.y + (localRandom() - 0.25) * r * 0.9, p.z + Math.sin(a) * d);
      world.fx.flash(at, { tex: 'fire', color: [0xffc24a, 0xff8a2a, 0xe0481a][i % 3], size: r * (1 + localRandom() * 0.8), life: 0.4 + localRandom() * 0.4, grow: 0.8, blending: THREE.NormalBlending });
    }
    world.fx.burst(p, { count: Math.round(10 * r), color: 0x3a3634, kind: 'smoke', speed: 2.2 * r, up: 1.6, life: 1.1, size: 0.8 * r, grow: 1 });
    world.fx.burst(p, { count: Math.round(12 * r), color: 0x6a5a48, kind: 'debris', speed: 4 * r, up: 2.5, life: 0.8, size: 0.12, gravity: 12 });
  };

  const idas = [];
  // leva alguém até `para` (alto: pulo; vira: olha para onde vai)
  const vai = (quem, para, dur, { alto = 0, vira = true, k = smooth, y = 0 } = {}) => {
    for (let i = idas.length - 1; i >= 0; i--) if (idas[i].quem === quem) idas.splice(i, 1);
    const p = para.clone();
    resolveBody(world.arena, p, 0.5);
    p.y = chao(p.x, y, p.z).y;
    idas.push({ quem, de: quem.pos.clone(), para: p, t: 0, dur, alto, k });
    if (!vira) return;
    if (quem === opp) opp.yaw = yawTo(opp.pos, p); else quem.face({ pos: p });
  };
  tl.each((_t, dt) => {
    for (let i = idas.length - 1; i >= 0; i--) {
      const m = idas[i];
      m.t += dt;
      const q = Math.min(1, m.t / m.dur), e = m.k(q);
      m.quem.pos.set(m.de.x + (m.para.x - m.de.x) * e, m.de.y + (m.para.y - m.de.y) * e + Math.sin(Math.PI * q) * m.alto, m.de.z + (m.para.z - m.de.z) * e);
      if (q >= 1) idas.splice(i, 1);
    }
    for (let i = vivos.length - 1; i >= 0; i--) if (vivos[i].step(dt)) { vivos[i].stop(); vivos.splice(i, 1); }
  });
  // roda no fim e também se a cena for cortada (a rodada acaba no golpe final quando o alvo cai)
  aoFim(() => {
    if (idas.some((m) => m.quem === opp)) opp.pos.copy(chao(opp.pos.x, 0, opp.pos.z));
    idas.length = 0;
    for (const o of vivos.splice(0)) o.stop();
    for (const o of [...objetos]) tira(o);
    prop.undo();
  });
  return { tools, cast, here, pool, say: sayer(world), prop, no, bate, bateResto, C, y0, alto, volta, em, plano, poe, fica, boca, vivos, papel, poeNaCena, tira, explode, poeira, bala, vai, chao };
}

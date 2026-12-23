// AS CENAS DAS MINAS (dono, 2026-12-22: "faça cutscenes, como a aparição do Succ, a morte do Succ, eles descendo até a
// caverna… porta da caverna abrindo"). Todas usam a MinasCutscene (pve/minasFights.js): o mundo para, a fala avança pelos
// controles sincronizados (serve para o coop em rede) e, por fala, um plano de câmera; o que se mexe anda em `cut.tick`.
//  - descida: o grupo desce a escada de pedra atrás da luz do Minerador (cânone, ep. 13: a névoa e o "já perdi dois");
//  - cartão: o cartão preto do Velho Louco entra no painel e o Símbolo Espiral acende (antes era só um aviso escrito);
//  - Succ: o ronco de aspirador, a luz que falha e ele caindo do teto com o pescoço esticado;
//  - a morte do Succ: o Minerador joga a pedra vermelha, ele suga, incha, brilha por dentro e murcha (cânone, ep. 13);
//  - a Porta: a voz robótica, as travas girando e o metal correndo de lado, com a escada do bunker atrás.
// Quem PULA a cena cai no mesmo estado de quem viu tudo (o `end` de cada uma põe tudo no lugar).
// PROPOSTA: as falas (não são citações da série) e os tempos.
import * as THREE from 'three';
import { MinasCutscene, orbitShot } from './minasFights.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const shot = (pos, look) => ({ pos, look });
const alive = (p) => p && p.state !== 'ko';

// põe um lutador (ou o Thiago) num ponto, virado para `yaw`; com o mundo parado o corpo só obedece por aqui
function put(q, x, y, z, yaw) {
  q.pos.set(x, y, z);
  if (q.vel) q.vel.set(0, 0, 0);
  q.yaw = yaw;
  if (q.rig) { q.rig.root.position.copy(q.pos); q.rig.root.rotation.y = yaw; }
}
const ally = (d) => (d.thiago && d.thiago.rig && !d.net ? d.thiago : null);
const audio = (m, n, o) => m.w.audio?.play?.(n, o);

function start(m, opt, tick) {
  const cut = new MinasCutscene(m, opt);
  cut.tick = tick;
  if (m.door) m.door.glow.visible = false; // o brilho verde no chão da Porta é aviso de jogo, não da cena
  m.d.talkWide = true; // na tela dividida, a cena ocupa a tela inteira
  m.d.dialogue = cut;
  return cut;
}

// ------------------------------------------------------------------ A DESCIDA
// S: a escada em coordenadas do mundo { x, z0, z1 } (pve/minas.js); done(): devolve o jogo ao pé dela
export function descentScene(m, S, done) {
  const d = m.d;
  const G = m.guide;
  const sc = m.w.scene;
  const cast = [];
  const T = ally(d);
  // a fila: o Minerador na frente com a luz, quem joga atrás, o Thiago fechando
  cast.push({ q: G, dx: 0, back: 0 });
  d.players.filter(alive).forEach((p, i) => cast.push({ q: p, dx: i ? 0.75 : -0.6, back: 2.5 + i * 0.5 }));
  if (T) cast.push({ q: T, dx: 0.35, back: 4.4 });
  const speed = 1.75;
  const len = S.z1 - S.z0;
  const place = (t) => {
    for (const c of cast) {
      const z = Math.min(S.z1 - 0.2 - c.back * 0.55, S.z0 + 1.2 - c.back + t * speed);
      put(c.q, S.x + c.dx, m.floorAt(S.x + c.dx, z), z, 0);
    }
  };
  if (T) T.posed = true; // ele anda nesta cena (thiago.js talkTick o deixaria parado)
  for (const c of cast) if (c.q.anim) c.q.anim.play('walk', { blend: 0.15 });
  G.clip = null;
  const yTop = m.floorAt(S.x, S.z0 - 0.5), yBot = m.floorAt(S.x, S.z1);
  const zm = S.z0 + len * 0.42;
  const cut = start(m, {
    lines: [
      { who: 'minerador', text: 'Cuidado nos degraus! Já perdi dois ajudantes nesta escada. Brincadeira. Foi um só.' },
      { who: T ? 'thiago' : 'player', text: 'Está ficando frio. E não dá para ver o fim desta escada.' },
      { who: 'minerador', text: 'E ninguém nunca viu, turista. Fiquem perto da luz que ela sabe o caminho.' },
    ],
    shots: [
      shot(V(S.x + 1.5, yTop + 2.5, S.z0 - 3.0), V(S.x, yTop - 0.4, S.z0 + 6)), // de cima, por trás do grupo
      shot(V(S.x - 1.9, m.floorAt(S.x, zm + 4.6) + 0.9, zm + 4.6), V(S.x, m.floorAt(S.x, zm) + 1.5, zm)), // de baixo: a luz vindo
      shot(V(S.x + 2.2, yBot + 1.5, S.z1 + 2.4), V(S.x, yBot + 1.7, S.z1 - 2.5)), // o pé da escada
    ],
    hush: { 0: 2.0, 2: 0.6 },
    onEnd: () => {
      place(999);
      for (const p of d.players) if (alive(p)) { p.anim?.play('idle', { blend: 0.1 }); if (p.setState) p.setState('idle'); }
      if (T) { T.posed = false; T.anim.play('idle', { blend: 0.1 }); T.moving = null; }
      G.anim?.play('idle', { blend: 0.1 });
      G.moving = false;
      done();
    },
  }, (dt) => {
    walk += dt;
    place(walk);
    const still = S.z0 + 1.2 + walk * speed > S.z1 + 1.5;
    if (still && !stopped) { stopped = true; for (const c of cast) c.q.anim?.play('idle', { blend: 0.25 }); }
    for (const c of cast) if (c.q !== G) c.q.anim?.update(dt); // o do guia a própria cena já anda
    if ((stepAt -= dt) <= 0 && !stopped) { stepAt = 0.42; audio(m, 'land', { volume: 0.16, pitch: 0.8 + (Math.round(walk * 5) % 3) * 0.08 }); }
    if (sc.fog?.isFogExp2) sc.fog.density = 0.075; // a névoa da escada (0,17) esconderia o grupo da câmera
    // o plano 2 acompanha a luz; os outros ficam parados
    if (cut.i === 1 && cut.cam) { const z = Math.min(S.z1 - 1, S.z0 + 1.2 + walk * speed); cut.cam.look.set(S.x, m.floorAt(S.x, z) + 1.4, z); const cz = Math.min(S.z1 + 1.5, z + 4.6); cut.cam.to.set(S.x - 1.9, m.floorAt(S.x, cz) + 1.0, cz); }
  });
  let walk = 0;
  let stepAt = 0;
  let stopped = false;
  place(0);
  return cut;
}

// ------------------------------------------------------------------ O CARTÃO NO PAINEL
export function cardScene(m, done) {
  const d = m.d;
  const P = m.A.panel;
  if (!P) { done(); return null; }
  const at = P.screen.getWorldPosition(V(0, 0, 0)); // a tela olha para −x
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.012, 0.25), new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.25, metalness: 0.4 }));
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.2), new THREE.MeshBasicMaterial({ color: 0x2f7a4a }));
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(-0.03, 0.007, 0);
  card.add(mark);
  const slotY = at.y - 0.4;
  card.position.set(at.x - 0.62, slotY, at.z);
  m.group.add(card);
  const lit = () => { if (P.lit) return; m.A.lightPanel(); audio(m, 'ritual', { volume: 0.6, pitch: 1.3 }); };
  let t = 0;
  let clicked = false;
  return start(m, {
    lines: [
      { who: 'player', text: 'O cartão preto do Velho Louco. Vamos ver se ainda serve.' },
      { who: ally(d) ? 'thiago' : 'player', text: 'Acendeu! É o Símbolo Espiral. Mas está pedindo uma combinação.' },
      { who: 'minerador', text: 'Combinação eu não tenho. Venham, quero mostrar uma coisa antes. Os cristais pretos ficam logo ali.' },
    ],
    shots: [
      shot(V(at.x - 1.25, at.y + 0.12, at.z + 0.75), V(at.x, at.y - 0.2, at.z)),
      shot(V(at.x - 1.0, at.y + 0.05, at.z - 0.18), V(at.x, at.y - 0.03, at.z)),
      orbitShot(m, m.guide.pos, m.guide.yaw + 0.4, 2.8, 1.7, 1.6, [d.player.pos]),
    ],
    hush: { 1: 1.1 },
    beats: { 1: lit },
    onEnd: () => {
      lit();
      m.group.remove(card);
      card.geometry.dispose(); card.material.dispose(); mark.geometry.dispose(); mark.material.dispose();
      done();
    },
  }, (dt) => {
    t += dt;
    const k = ease((t - 0.7) / 1.3);
    card.position.x = at.x - 0.62 + 0.6 * k;
    if (k >= 1 && !clicked) { clicked = true; audio(m, 'trapSnap', { volume: 0.6, pitch: 1.4 }); }
  });
}

// ------------------------------------------------------------------ O SUCC CAI DO TETO
// z: o Succ já criado (pve/minas.js spawnPack), parado no lugar dele; a cena mexe só no corpo que se vê
export function succArrival(m, z, done) {
  const d = m.d;
  const G = m.guide;
  const J = z.model.joints;
  const root = z.model.root;
  const floor = m.floorAt(z.pos.x, z.pos.z);
  const p = m.nearestPlayer(z.pos).p || d.player;
  const yaw = Math.atan2(p.pos.x - z.pos.x, p.pos.z - z.pos.z);
  z.yaw = yaw;
  z.frozen = true;
  const TOP = floor + 4.3; // agarrado no teto, de cabeça para baixo
  const L = m.helmet;
  const lit = L.intensity;
  const mid = V(z.pos.x, floor, z.pos.z);
  for (const q of [...d.players.filter(alive), ally(d), G].filter(Boolean)) {
    q.yaw = Math.atan2(z.pos.x - q.pos.x, z.pos.z - q.pos.z);
    if (q.rig) q.rig.root.rotation.y = q.yaw;
  }
  const up = orbitShot(m, mid, yaw + 0.5, 4.2, 0.8, 3.6, [p.pos]);
  const land = orbitShot(m, mid, yaw - 0.45, 4.6, 0.9, 1.5, [p.pos]);
  const face = orbitShot(m, mid, yaw + 0.12, 3.1, 1.7, 1.9, [p.pos]);
  let t = 0;
  let fell = -1; // o instante em que ele larga o teto
  let landed = false;
  let breath = 0;
  const base = { h: J.head.rotation.x, j: J.jaw.rotation.x };
  const drop = () => { if (fell < 0) { fell = t; audio(m, 'swing', { volume: 0.7, pitch: 0.5 }); } };
  root.visible = false;
  const cut = start(m, {
    anim: 'idle',
    lines: [
      { who: 'player', text: 'O vento está indo para o lado errado. Alguma coisa está puxando o ar.' },
      { who: ally(d) ? 'thiago' : 'minerador', text: 'No teto. Olhem para o teto.' },
      { who: 'minerador', text: 'É a Sugada Mortal! Não deixem o pescoço dele chegar no rosto de vocês!' },
    ],
    shots: [
      orbitShot(m, p.pos, Math.atan2(z.pos.x - p.pos.x, z.pos.z - p.pos.z) - 0.7, 2.6, 1.5, 1.5, [G.pos]),
      up,
      land,
      face,
    ],
    hush: { 0: 1.6, 1: 1.8, 2: 2.6 },
    beats: {
      1: () => { root.visible = true; },
      2: drop,
    },
    onEnd: () => {
      root.visible = true;
      root.rotation.set(0, yaw, 0);
      root.position.set(z.pos.x, floor, z.pos.z);
      J.head.rotation.x = base.h;
      J.jaw.rotation.x = base.j;
      L.intensity = lit;
      z.frozen = false;
      if (z.setState) z.setState('chase');
      done();
    },
  }, (dt) => {
    t += dt;
    // a luz do capacete falha enquanto ele não aparece
    L.intensity = fell < 0 ? lit * (Math.sin(t * 23) * Math.sin(t * 7.3) > 0.25 ? 0.15 : 0.7) : lit;
    if ((breath -= dt) <= 0 && !landed) { breath = 1.5; audio(m, 'drain', { volume: 0.35 + Math.min(0.4, t * 0.06), pitch: 0.55 }); }
    // a poeira indo para a boca dele
    if (!landed && Math.random() < 0.7) {
      const a = Math.random() * 6.28, r = 2 + Math.random() * 3;
      const from = V(z.pos.x + Math.sin(a) * r, floor + 0.4 + Math.random() * 1.6, z.pos.z + Math.cos(a) * r);
      m.w.fx.burst(from, { count: 1, color: 0xbfd6e2, kind: 'smoke', speed: 0.5, up: 1.6, life: 0.7, size: 0.22 });
    }
    if (fell < 0) {
      root.position.set(z.pos.x, TOP, z.pos.z);
      root.rotation.set(0, yaw + Math.sin(t * 1.1) * 0.25, Math.PI);
      J.head.rotation.x = base.h + Math.sin(t * 2.1) * 0.22; // o pescoço farejando
      J.jaw.rotation.x = base.j + Math.max(0, Math.sin(t * 3.2)) * 0.35;
      return;
    }
    const k = Math.min(1, (t - fell) / 0.42);
    root.position.set(z.pos.x, TOP + (floor - TOP) * k * k, z.pos.z);
    root.rotation.set(0, yaw, Math.PI * (1 - ease(k)));
    if (k >= 1 && !landed) {
      landed = true;
      audio(m, 'heavyPunch', { volume: 1, pitch: 0.6 });
      audio(m, 'scream', { volume: 0.7, pitch: 1.5 });
      m.w.cameraRig?.shake?.(0.4, 0.5);
      m.w.fx.burst(mid.clone().setY(floor + 0.2), { count: 34, color: 0x55606a, kind: 'smoke', speed: 3.6, up: 0.6, life: 0.9, size: 0.6 });
    }
    if (landed) {
      // agacha no baque, depois ergue o pescoço e escancara a boca
      const q = t - fell - 0.42;
      const s = Math.max(0, 1 - q * 4);
      root.scale.set(1 + s * 0.12, 1 - s * 0.22, 1 + s * 0.12);
      J.head.rotation.x = base.h - 0.35 * ease((q - 0.25) / 0.5) + Math.sin(q * 30) * 0.03;
      J.jaw.rotation.x = base.j + 0.6 * ease((q - 0.3) / 0.35);
      if (q > 1.3 && cut.cam && !closed) { closed = true; cut.cam.from = cut.cam.cur.clone(); cut.cam.to.copy(face.pos); cut.cam.look.copy(face.look); cut.cam.t = 0; }
    }
  });
  let closed = false;
  return cut;
}

// ------------------------------------------------------------------ A MORTE DO SUCC
export function succDeath(m, z, done) {
  const d = m.d;
  const G = m.guide;
  const J = z.model.joints;
  const root = z.model.root;
  const floor = m.floorAt(z.pos.x, z.pos.z);
  const c = V(z.pos.x, floor, z.pos.z);
  // o Minerador dá uns passos até enxergar a boca dele
  const from0 = Math.atan2(G.pos.x - c.x, G.pos.z - c.z);
  let spot = null;
  for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 3]) {
    const x = c.x + Math.sin(from0 + da) * 4.2, zz = c.z + Math.cos(from0 + da) * 4.2;
    if (!m.inside(x, zz) || (m.A.blocksPoint && m.A.blocksPoint(V(x, floor + 1, zz), 0.6))) continue;
    if (d.players.some((p) => alive(p) && Math.hypot(p.pos.x - x, p.pos.z - zz) < 1.2)) continue;
    spot = V(x, m.floorAt(x, zz), zz);
    break;
  }
  spot = spot || G.pos.clone();
  const yaw = Math.atan2(spot.x - c.x, spot.z - c.z); // do Succ para o Minerador
  const back = { x: G.pos.x, y: G.pos.y, z: G.pos.z, yaw: G.yaw };
  put(G, spot.x, spot.y, spot.z, yaw + Math.PI);
  root.visible = true;
  root.position.copy(c);
  root.rotation.set(0, yaw, 0);
  root.scale.setScalar(1);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshStandardMaterial({ color: 0xe8281c, emissive: 0xc0140a, emissiveIntensity: 1.4, roughness: 0.25 }));
  gem.visible = false;
  m.group.add(gem);
  // o brilho por dentro: a cor própria de cada material dele, devolvida no fim (o .glb é dividido com o próximo Succ)
  const mats = new Map();
  root.traverse((o) => { for (const q of o.material ? [].concat(o.material) : []) if (q.emissive && !mats.has(q)) mats.set(q, { hex: q.emissive.getHex(), i: q.emissiveIntensity }); });
  const heat = (k) => { for (const [q, s] of mats) { q.emissive.setHex(s.hex).lerp(RED, k * 0.75); q.emissiveIntensity = s.i + (1 - s.i) * k; } };
  const base = { h: J.head.rotation.x, j: J.jaw.rotation.x };
  let t = 0;
  let thrown = -1;
  let ate = -1;
  let popped = false;
  let rasp = 0;
  const mouth = () => J.jaw.getWorldPosition(V(0, 0, 0));
  const throwGem = () => { thrown = t; gem.visible = true; m.playGuide('chain_throw'); audio(m, 'swing', { volume: 0.9 }); };
  const side = yaw + Math.PI / 2;
  const cut = start(m, {
    anim: 'idle',
    lines: [
      { who: 'minerador', text: 'Ainda está com fome? Então engole a maior que eu tenho!' },
      { who: 'player', text: 'Ele sugou a pedra inteira. Está queimando por dentro!' },
      { who: 'minerador', text: 'Vermelha não se mastiga, Sugada. Esse aí não rouba mais o ar de ninguém.' },
    ],
    shots: [
      orbitShot(m, spot, yaw + Math.PI + 0.45, 2.7, 1.5, 1.6, []), // o Minerador com a pedra na mão
      orbitShot(m, c, yaw + 0.55, 3.6, 1.4, 1.6, [spot]), // o Succ de perto, sugando
      orbitShot(m, c, side, 4.6, 1.2, 0.9, [spot]), // o que sobrou dele
    ],
    hush: { 1: 3.0, 2: 2.4 },
    beats: { 1: throwGem, 2: () => { if (ate < 0) ate = t - 3; } },
    onEnd: () => {
      heat(0);
      for (const [q, s] of mats) { q.emissive.setHex(s.hex); q.emissiveIntensity = s.i; }
      m.group.remove(gem);
      gem.geometry.dispose();
      gem.material.dispose();
      root.visible = false;
      put(G, back.x, back.y, back.z, back.yaw);
      G.clip = null;
      G.anim?.play('idle', { blend: 0.1 });
      done();
    },
  }, (dt) => {
    t += dt;
    if (thrown < 0) { // cambaleia, sem força para o bote
      root.rotation.z = Math.sin(t * 5) * 0.06;
      J.head.rotation.x = base.h + 0.25 + Math.sin(t * 6) * 0.08;
      return;
    }
    const M = mouth();
    if (ate < 0) {
      const k = Math.min(1, (t - thrown - 0.35) / 0.75);
      const hand = V(spot.x, spot.y + 1.7, spot.z);
      if (k > 0) { gem.position.lerpVectors(hand, M, k * k); gem.position.y += Math.sin(Math.PI * Math.max(0, k)) * 0.7; } else gem.position.copy(hand);
      gem.rotation.x += dt * 10;
      gem.rotation.y += dt * 7;
      J.head.rotation.x = base.h - 0.2;
      J.jaw.rotation.x = base.j + 0.65 * ease(k * 1.6);
      if ((rasp -= dt) <= 0) { rasp = 0.7; audio(m, 'drain', { volume: 0.9, pitch: 0.8 + k * 0.5 }); }
      if (k >= 1) { ate = t; gem.visible = false; audio(m, 'impact', { volume: 0.7, pitch: 1.4 }); }
      return;
    }
    const q = t - ate;
    if (q < 2.3) { // o aspirador engasga: incha e acende, cada vez mais rápido
      const g = ease(q / 2.1);
      heat(g * (0.75 + 0.25 * Math.sin(t * (10 + g * 26))));
      const s = 1 + g * 0.22 + Math.sin(t * (14 + g * 20)) * 0.03 * g;
      root.scale.set(s, 1 + g * 0.06, s);
      root.rotation.z = Math.sin(t * 31) * 0.05 * g;
      J.jaw.rotation.x = base.j + 0.2 + Math.abs(Math.sin(t * 17)) * 0.5 * g;
      J.head.rotation.x = base.h - 0.35 * g + Math.sin(t * 23) * 0.1 * g;
      if ((rasp -= dt) <= 0) { rasp = 0.55 - g * 0.3; audio(m, 'drain', { volume: 0.9, pitch: 0.7 + g * 1.1 }); }
      if (Math.random() < 0.5) m.w.fx.burst(M, { count: 2, color: 0xff5a2a, kind: 'smoke', speed: 1, up: 1.6, life: 0.5, size: 0.22 });
      return;
    }
    if (!popped) {
      popped = true;
      audio(m, 'explosion', { volume: 0.8, pitch: 1.2 });
      m.w.cameraRig?.shake?.(0.4, 0.5);
      const at = c.clone().setY(floor + 1.1);
      m.w.fx.burst(at, { count: 46, color: 0xff4a1e, speed: 5, up: 1.4, life: 0.6, size: 0.22 });
      m.w.fx.burst(at, { count: 30, color: 0x2a2622, kind: 'smoke', speed: 2.6, up: 1.2, life: 1.3, size: 0.8 });
    }
    const w = ease((q - 2.3) / 0.9); // murcha como um saco vazio
    heat(1 - w);
    root.scale.set(1.2 + w * 0.15, Math.max(0.12, 1 - w * 0.88), 1.2 + w * 0.15);
    root.rotation.z = 0;
    J.head.rotation.x = base.h + w * 0.7;
    if (Math.random() < 0.25) m.w.fx.burst(c.clone().setY(floor + 0.3), { count: 1, color: 0x3a342e, kind: 'smoke', speed: 0.4, up: 1.2, life: 1, size: 0.4 });
  });
  return cut;
}
const RED = new THREE.Color(0xff2408);

// ------------------------------------------------------------------ A PORTA ABRE
// as peças vêm de pve/minas.js buildCave (arena.gate): leaf (a folha), locks (as travas), open(k) põe tudo no ponto k
export function doorScene(m, { skipped }, done) {
  const d = m.d;
  const D = m.A.gate;
  const P = m.porteiro?.rig ? m.porteiro : null;
  const c = D.at; // o meio do vão, no chão
  let t = 0;
  let k0 = -1;
  let boom = false;
  return start(m, {
    lines: [
      skipped ? { who: 'porteiro', text: 'Pronto. Lá dentro está tudo o que o Santo esconde de vocês.' } : { who: 'porta', text: '"Bem-vindo, Ferreiro."' },
      { who: skipped ? 'player' : 'porteiro', text: skipped ? 'Uma escada. E um cheiro de coisa podre subindo.' : 'Pronto. Lá dentro está tudo o que o Santo esconde de vocês.' },
      ...(skipped ? [] : [{ who: 'player', text: 'Uma escada. E um cheiro de coisa podre subindo.' }]),
    ],
    shots: [
      shot(V(c.x - 2.1, c.y + 1.5, c.z - 1.5), V(c.x, c.y + 1.45, c.z - 1.9)), // o painel
      shot(V(c.x - 5.2, c.y + 1.5, c.z + 0.6), V(c.x, c.y + 1.6, c.z)), // a porta inteira, de baixo
      shot(V(c.x - 0.5, c.y + 2.5, c.z + 0.35), V(c.x + 4.6, c.y - 1.5, c.z)), // o vão e a escada
    ],
    hush: { 0: 0.8, 1: 3.4 },
    beats: { 1: () => { if (k0 < 0) k0 = t; } },
    onEnd: () => { D.open(1); done(); },
  }, (dt) => {
    t += dt;
    if (P?.anim) P.anim.update(dt);
    if (k0 < 0) return;
    const q = t - k0;
    D.open(ease((q - 0.9) / 2.2), Math.min(1, q / 0.8));
    if (!boom && q > 0.05) { boom = true; audio(m, 'metalPunch', { volume: 0.9, pitch: 0.6 }); }
    if (q > 0.9 && q < 3.1) {
      if ((grind -= dt) <= 0) { grind = 0.55; audio(m, 'creak', { volume: 0.8, pitch: 0.5 }); }
      m.w.cameraRig?.shake?.(0.05, 0.1);
      if (Math.random() < 0.6) m.w.fx.burst(V(c.x - 0.2, c.y + 0.1 + Math.random() * 3.2, c.z + (Math.random() - 0.5) * 3), { count: 1, color: 0x8a857c, kind: 'smoke', speed: 0.7, up: 0.2, life: 0.9, size: 0.35 });
    }
  });
}
let grind = 0;

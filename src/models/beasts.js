import * as THREE from 'three';
import { buildNpcModel } from './npcRig.js';
import { buildBloodZombie } from './bloodZombie.js';
import { toon } from './rig.js';

// kind 'existido': o Existido de CONHECIMENTO (humano mumificado, sem o Lodo; o Orfanato à noite) — mesmo esqueleto.
// O EXISTIDO DE MORTE (invocação do Deus da Morte, tools/blender/npc_existido_morte.py): mesmo esqueleto dos Zumbis de
// Sangue, então a pose (combat/npcs.js BloodZombie.pose) serve igual. Sem o .glb, usa o zumbi provisório.
export function buildExistido(kind = 'existido_morte') {
  const m = buildNpcModel(kind, { outline: 0.012, noOutline: ['lodo_existido', 'dente', 'fumaca', 'lodo_fio', 'garganta', 'brilho'] });
  if (!m) return buildBloodZombie(true);
  const J = m.joint;
  return {
    root: m.root,
    joints: {
      body: J('body'), chest: J('chest'), neck: J('neck'), jaw: J('jaw'),
      armL: { sh: J('shL'), el: J('elL'), hand: J('handL') },
      armR: { sh: J('shR'), el: J('elR'), hand: J('handR') },
      legs: [{ hip: J('hipL'), knee: J('kneeL') }, { hip: J('hipR'), knee: J('kneeR') }],
      zombie: true,
    },
  };
}

// O CARNIÇAL DA ESFINGE (especial da Nubi, tools/blender/npc_esfinge.py): quadrúpede com pescoço de Menés e asas.
// Juntas: body, torso, neck, head, jaw, legs[FL, FR, BL, BR] (+ joelho), tail, wingL, wingR. Sem o .glb, usa o bloco do
// javali com juntas extras vazias.
export function buildSphinx() {
  const m = buildNpcModel('esfinge', { outline: 0.014, noOutline: ['asa', 'lodo', 'dente', 'roxo'] });
  if (m) {
    const J = m.joint;
    return {
      root: m.root,
      joints: {
        body: J('body'), torso: J('torso'), neck: J('neck'), head: J('head'), jaw: J('jaw'), tail: J('tail'), wingL: J('wingL'), wingR: J('wingR'),
        legs: ['FL', 'FR', 'BL', 'BR'].map((n) => ({ hip: J('leg' + n), knee: J('knee' + n) })),
      },
    };
  }
  const b = buildInkBeast('javali');
  b.root.scale.setScalar(1.6);
  const e = () => { const o = new THREE.Object3D(); b.joints.torso.add(o); return o; };
  Object.assign(b.joints, { neck: e(), wingL: e(), wingR: e() });
  return b;
}

// ANIMAIS INFECTADOS PELA TINTA (invocação do Amigo Imaginário, tools/blender/npc_javali_tinta.py e npc_cao_tinta.py — escultura de
// npc_sculpt_lib.py pelas miniaturas de O Segredo na Ilha: pelo eriçado, veias saltadas, flanco aberto com as costelas):
// javali e cão selvagem de quatro patas. Juntas: body, torso, head, jaw, legs[FL, FR, BL, BR] (+ joelho) e tail.
// a COBRA INFECTADA (tools/blender/npc_cobra_tinta.py): J_body, os 10 segmentos em cadeia (seg0 = o pescoço), a cabeça
// e a mandíbula. Sem o .glb: uma corrente de cápsulas marrons com as mesmas juntas.
// model: 'cobra_tinta' (a Ilha) ou 'cobra_lodo' (Santo Berço, combat/lodoBeasts.js) — as mesmas juntas
export function buildInkSnake(model = 'cobra_tinta') {
  const m = buildNpcModel(model, { outline: 0.01, noOutline: ['tooth', 'maw', 'glow', 'goo', 'lingua', 'claw', 'socket'] });
  if (m) {
    const J = m.joint;
    return { root: m.root, joints: { body: J('body'), segs: Array.from({ length: 10 }, (_, i) => J('seg' + i)), head: J('head'), jaw: J('jaw') } };
  }
  const root = new THREE.Group();
  const mk = (parent, pos) => { const o = new THREE.Object3D(); o.position.set(...pos); parent.add(o); return o; };
  const body = mk(root, [0, 0.12, 0]);
  const segs = [];
  let prev = body;
  for (let i = 0; i < 10; i++) {
    const s = mk(prev, [0, 0, i ? -0.33 : 0]);
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.1 - i * 0.008, 0.1 - i * 0.009, 0.36, 8), toon(0x5a4020));
    g.rotation.x = Math.PI / 2;
    g.position.z = -0.16;
    s.add(g);
    segs.push(s);
    prev = s;
  }
  const head = mk(segs[0], [0, 0, 0.05]);
  head.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.26), toon(0x4a3418)));
  const jaw = mk(head, [0, -0.04, 0.02]);
  return { root, joints: { body, segs, head, jaw } };
}

// kind: javali / cao (a Tinta da Ilha) ou nidere / cavalo (o Lodo de Santo Berço, combat/lodoBeasts.js) — as mesmas juntas
const BEAST_MODEL = { javali: 'javali_tinta', cao: 'cao_tinta', nidere: 'nidere', cavalo: 'cavalo_lodo', toupeira: 'toupeira_lodo', morcegosa: 'morcegosa', succ: 'succ' };
// as criaturas das Minas (Ato 2) têm um provisório em código para quando o .glb não carregou
const BEAST_FALLBACK = { toupeira: () => buildLodoMole(), morcegosa: () => buildMorcegosa(), succ: () => buildSucc() };
export function buildInkBeast(kind) {
  const m = buildNpcModel(BEAST_MODEL[kind] || 'cao_tinta', { outline: 0.012, noOutline: ['vein', 'tooth', 'ink', 'goo', 'glow', 'claw', 'bone', 'maw', 'lingua', 'tentacle', 'membrane', 'estrela'] });
  if (!m && BEAST_FALLBACK[kind]) return BEAST_FALLBACK[kind]();
  if (m) {
    const J = m.joint;
    const wings = kind === 'morcegosa'; // a Morcegosa: só os braços (FL/FR) apoiam, e as asas de mariposa batem
    return {
      root: m.root,
      joints: {
        body: J('body'), torso: J('torso'), head: J('head'), jaw: J('jaw'), tail: wings ? null : J('tail'),
        legs: (wings ? ['FL', 'FR'] : kind === 'toupeira' ? ['FL', 'FR', 'BL', 'BR', 'ML', 'MR'] : ['FL', 'FR', 'BL', 'BR']).map((n) => ({ hip: J('leg' + n), knee: J('knee' + n) })),
        ...(wings ? { wingL: J('wingL'), wingR: J('wingR') } : {}),
      },
    };
  }
  // provisório (sem o .glb): um bloco marrom com as mesmas juntas
  const root = new THREE.Group();
  const mk = (parent, pos) => { const o = new THREE.Object3D(); o.position.set(...pos); parent.add(o); return o; };
  const body = mk(root, [0, 0, 0]);
  const torso = mk(body, [0, 0.5, 0]);
  const s = kind === 'javali' ? 1.3 : 0.8;
  torso.add(new THREE.Mesh(new THREE.BoxGeometry(0.4 * s, 0.4 * s, 1.0 * s), toon(0x3a2418)));
  const head = mk(torso, [0, 0.1, 0.55 * s]);
  head.add(new THREE.Mesh(new THREE.BoxGeometry(0.25 * s, 0.25 * s, 0.35 * s), toon(0x2a1a10)));
  const jaw = mk(head, [0, -0.1, 0.1]);
  const tail = mk(torso, [0, 0.1, -0.5 * s]);
  const legs = [[0.15, 0.35], [-0.15, 0.35], [0.15, -0.35], [-0.15, -0.35]].map(([x, z]) => {
    const hip = mk(torso, [x * s, 0, z * s]);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), toon(0x1a100a));
    leg.position.y = -0.25;
    hip.add(leg);
    return { hip, knee: mk(hip, [0, -0.25, 0]) };
  });
  return { root, joints: { body, torso, head, jaw, tail, legs } };
}

// Toupeira de Lodo (Santo Berço, Ato 2): corpo baixo e robusto, focinho rosado e garras largas para escavar.
// Modelo procedural próprio enquanto não há GLB; mantém a mesma interface de juntas dos quadrúpedes da Marionette.
function buildLodoMole() {
  const root = new THREE.Group();
  const mat = (color) => toon(color);
  const body = new THREE.Group(); root.add(body);
  const torso = new THREE.Group(); torso.position.y = 0.28; body.add(torso);
  const ellipsoid = (parent, color, scale, pos) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), mat(color));
    mesh.scale.set(...scale); mesh.position.set(...pos); parent.add(mesh); return mesh;
  };
  ellipsoid(torso, 0x29262b, [0.42, 0.31, 0.57], [0, 0, -0.06]);
  const head = new THREE.Group(); head.position.set(0, 0.02, 0.43); torso.add(head);
  ellipsoid(head, 0x373139, [0.32, 0.26, 0.36], [0, 0, 0.1]);
  ellipsoid(head, 0x9d5360, [0.16, 0.12, 0.19], [0, -0.035, 0.39]);
  for (const side of [-1, 1]) {
    ellipsoid(head, 0x140f13, [0.035, 0.035, 0.035], [side * 0.2, 0.08, 0.16]);
    ellipsoid(head, 0x9d5360, [0.09, 0.1, 0.045], [side * 0.26, 0.14, -0.03]);
  }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.12, 0.27); head.add(jaw);
  ellipsoid(jaw, 0x171216, [0.18, 0.055, 0.16], [0, 0, 0.09]);
  const tail = new THREE.Group(); tail.position.set(0, 0.01, -0.57); torso.add(tail);
  ellipsoid(tail, 0x713f49, [0.085, 0.08, 0.12], [0, 0, -0.04]);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([side, front], i) => {
    const hip = new THREE.Group(); hip.position.set(side * 0.27, -0.08, front > 0 ? 0.3 : -0.34); torso.add(hip);
    ellipsoid(hip, 0x302b31, [i < 2 ? 0.13 : 0.11, 0.14, 0.18], [0, -0.03, 0.04]);
    if (i < 2) for (let claw = -1; claw <= 1; claw++) {
      const talon = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 6), mat(0xc7bdac));
      talon.position.set(claw * 0.075, -0.12, 0.2); talon.rotation.x = Math.PI / 2; hip.add(talon);
    }
    const knee = new THREE.Group(); knee.position.y = -0.12; hip.add(knee);
    return { hip, knee };
  });
  return { root, joints: { body, torso, head, jaw, tail, legs } };
}

// Provisórios do Ato 2: deixam as mecânicas jogáveis até chegarem os modelos finais.
function buildMorcegosa() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const torso = new THREE.Group(); torso.position.y = 1.05; body.add(torso);
  const ellipsoid = (parent, color, scale, pos) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), toon(color));
    mesh.scale.set(...scale); mesh.position.set(...pos); parent.add(mesh); return mesh;
  };
  ellipsoid(torso, 0x29232e, [0.3, 0.48, 0.23], [0, 0, 0]);
  const head = new THREE.Group(); head.position.set(0, 0.46, 0.05); torso.add(head);
  ellipsoid(head, 0x332838, [0.28, 0.22, 0.26], [0, 0, 0.04]);
  ellipsoid(head, 0xff5b58, [0.045, 0.045, 0.025], [-0.12, 0.025, 0.24]);
  ellipsoid(head, 0xff5b58, [0.045, 0.045, 0.025], [0.12, 0.025, 0.24]);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.12, 0.16); head.add(jaw);
  ellipsoid(jaw, 0x100d14, [0.15, 0.07, 0.1], [0, 0, 0.05]);
  const wingMat = new THREE.MeshToonMaterial({ color: 0x57405f, side: THREE.DoubleSide });
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Group(); wing.position.set(side * 0.2, 0.27, 0); torso.add(wing);
    const geo = new THREE.BufferGeometry();
    const s = side;
    geo.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, 0, s * 0.72, 0.36, -0.02, s * 0.94, -0.02, 0,
      0, 0, 0, s * 0.94, -0.02, 0, s * 0.62, -0.48, 0.02,
      0, 0, 0, s * 0.62, -0.48, 0.02, s * 0.28, -0.3, 0.03,
    ], 3));
    geo.computeVertexNormals();
    wing.add(new THREE.Mesh(geo, wingMat));
    wings.push(wing);
  }
  const legs = [-1, 1].map((side) => {
    const hip = new THREE.Group(); hip.position.set(side * 0.15, -0.35, 0); torso.add(hip);
    ellipsoid(hip, 0x211b26, [0.08, 0.22, 0.09], [0, -0.12, 0]);
    const knee = new THREE.Group(); knee.position.y = -0.23; hip.add(knee);
    return { hip, knee };
  });
  return { root, joints: { body, torso, head, jaw, legs, wingL: wings[0], wingR: wings[1] } };
}

function buildSucc() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const torso = new THREE.Group(); torso.position.y = 0.65; body.add(torso);
  const ellipsoid = (parent, color, scale, pos) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), toon(color));
    mesh.scale.set(...scale); mesh.position.set(...pos); parent.add(mesh); return mesh;
  };
  ellipsoid(torso, 0x25292a, [0.48, 0.42, 0.62], [0, 0, -0.02]);
  const head = new THREE.Group(); head.position.set(0, 0.12, 0.48); torso.add(head);
  ellipsoid(head, 0x343a38, [0.36, 0.32, 0.38], [0, 0, 0.1]);
  ellipsoid(head, 0x0b0d0d, [0.25, 0.15, 0.16], [0, -0.13, 0.37]);
  for (const side of [-1, 1]) ellipsoid(head, 0x82c8ab, [0.045, 0.045, 0.03], [side * 0.17, 0.06, 0.42]);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.15, 0.32); head.add(jaw);
  ellipsoid(jaw, 0x0b0d0d, [0.2, 0.06, 0.12], [0, 0, 0.08]);
  const tail = new THREE.Group(); tail.position.set(0, 0, -0.48); torso.add(tail);
  const legs = [-1, 1].map((side) => {
    const hip = new THREE.Group(); hip.position.set(side * 0.28, -0.2, -0.1); torso.add(hip);
    ellipsoid(hip, 0x202525, [0.13, 0.2, 0.16], [0, -0.1, 0]);
    return { hip, knee: new THREE.Group() };
  });
  return { root, joints: { body, torso, head, jaw, tail, legs } };
}

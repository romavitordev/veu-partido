import { localRandom } from '../core/localRandom.js';
import * as THREE from 'three';
import { part, toon, glowMat } from './rig.js';
import { buildNpcModel } from './npcRig.js';
import { skullTexture } from '../fx/Effects.js';

// Armas PROVISÓRIAS. Convenção: empunhadura na origem, lâmina/cano apontando
// para -Y local (continuação do braço) e "topo" da arma em +Z local.

function bladeShape(len, width, curve, tipBack = 0.3) {
  const s = new THREE.Shape();
  s.moveTo(-width / 2, 0);
  s.quadraticCurveTo(-width / 2 + curve, -len * 0.55, curve * 1.6, -len);
  s.quadraticCurveTo(width / 2 + curve * (1 - tipBack), -len * 0.5, width / 2, 0);
  s.lineTo(-width / 2, 0);
  return s;
}

function extrude(shape, depth = 0.012) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 12 });
  g.translate(0, 0, -depth / 2);
  return g;
}

// CORRENTE QUE BALANÇA DE VERDADE (pedido do dono, 2026-11-03: "a bola do mangual pendendo e girando de verdade na
// corrente em vez de seguir rígida; o nunchaku com os dois bastões soltos"): uma corda de partículas (Verlet) no espaço do
// mundo, presa na primeira junta. A mão puxa, a inércia e a gravidade fazem o resto; cada junta gira para apontar para a
// próxima partícula. joints: as juntas encadeadas (cada uma filha da anterior); tail: o ponto, local à última junta, que
// ela deve apontar (o centro da bola / a ponta do bastão). Devolve tick(dt) — o lutador chama a cada quadro.
const _ra = new THREE.Vector3(), _rb = new THREE.Vector3(), _rq = new THREE.Quaternion(), _rd = new THREE.Vector3();
// whip: no golpe (fighter.state === 'attack') cada partícula é puxada para o prolongamento do cabo — a bola acompanha o
// arco do braço e chicoteia para a frente em vez de ficar para trás pendurada
export function ropeChain(joints, tail, { gravity = 9.8, damping = 0.985, floor = 0.04, iterations = 6, whip = 0.35 } = {}) {
  const offs = joints.map((j, i) => (i < joints.length - 1 ? joints[i + 1].position.clone() : tail.clone()));
  const lens = offs.map((o) => o.length());
  const dirs = offs.map((o) => o.clone().normalize());
  const rest = joints.map((j) => j.quaternion.clone());
  const n = joints.length + 1;
  const P = Array.from({ length: n }, () => new THREE.Vector3());
  const Q = Array.from({ length: n }, () => new THREE.Vector3());
  let live = false;
  const seed = () => {
    joints.forEach((j, i) => j.quaternion.copy(rest[i]));
    joints[0].updateWorldMatrix(true, true);
    joints.forEach((j, i) => j.getWorldPosition(P[i]));
    P[n - 1].copy(tail).applyMatrix4(joints[joints.length - 1].matrixWorld);
    P.forEach((p, i) => Q[i].copy(p));
    live = true;
  };
  return function tick(dt, fighter) {
    if (!joints[0].parent) return;
    joints[0].parent.updateWorldMatrix(true, false);
    const anchor = _ra.copy(joints[0].position).applyMatrix4(joints[0].parent.matrixWorld);
    // na primeira vez, ou se o lutador foi teleportado (a âncora pulou longe), a corrente recomeça pendurada
    if (!live || anchor.distanceTo(P[0]) > 2) seed();
    const h = Math.min(Math.max(dt, 1 / 240), 1 / 30);
    P[0].copy(anchor);
    Q[0].copy(anchor);
    for (let i = 1; i < n; i++) {
      _rb.copy(P[i]).sub(Q[i]).multiplyScalar(damping);
      Q[i].copy(P[i]);
      P[i].add(_rb);
      P[i].y -= gravity * h * h;
    }
    const pull = fighter && fighter.state === 'attack' ? whip : 0;
    if (pull > 0) {
      // o eixo do cabo no mundo: a direção de repouso do 1º elo girada com o cabo
      joints[0].parent.getWorldQuaternion(_rq);
      _rd.copy(dirs[0]).applyQuaternion(rest[0]).applyQuaternion(_rq);
      let reach = 0;
      for (let i = 1; i < n; i++) {
        reach += lens[i - 1];
        _rb.copy(anchor).addScaledVector(_rd, reach);
        P[i].lerp(_rb, pull);
      }
    }
    for (let k = 0; k < iterations; k++) {
      for (let i = 0; i < n - 1; i++) {
        _rd.copy(P[i + 1]).sub(P[i]);
        const d = _rd.length() || 1e-6;
        const diff = (d - lens[i]) / d;
        if (i === 0) P[1].addScaledVector(_rd, -diff);
        else { P[i].addScaledVector(_rd, diff * 0.5); P[i + 1].addScaledVector(_rd, -diff * 0.5); }
      }
      for (let i = 1; i < n; i++) if (P[i].y < floor) P[i].y = floor; // não atravessa o chão
    }
    // cada junta aponta para a próxima partícula (de cima para baixo: a junta de baixo usa a rotação já atualizada)
    for (let i = 0; i < joints.length; i++) {
      const j = joints[i];
      j.parent.updateWorldMatrix(false, false);
      j.parent.getWorldQuaternion(_rq).invert();
      _rd.copy(P[i + 1]).sub(P[i]).normalize().applyQuaternion(_rq);
      j.quaternion.setFromUnitVectors(dirs[i], _rd);
      j.updateWorldMatrix(false, false);
    }
  };
}

// Perfil de uma lâmina CURVA de katana no plano XY (empunhadura em y=0, ponta em y=-len, curvatura para +X).
// side: 'ji' = corpo (do dorso até a linha do hamon), 'ha' = fio (do hamon até o gume), 'all' = inteira.
function katanaShape(len, width, sori, side = 'all') {
  const N = 28;
  const spine = (t) => sori * t * t; // dorso (mune)
  const w = (t) => width * (1 - 0.22 * t); // estreita um pouco até a ponta
  const kis = 0.9; // começo do kissaki
  const edgeAt = (t) => {
    if (t <= kis) return spine(t) - w(t);
    const u = (t - kis) / (1 - kis); // o gume sobe em curva até encontrar o dorso na ponta
    return spine(t) - w(t) * Math.cos((u * Math.PI) / 2) ** 0.8;
  };
  // linha do hamon: ondulada, a ~40% da largura a partir do gume
  const hamonAt = (t) => {
    const e = edgeAt(t);
    const span = spine(t) - e;
    return e + span * (0.42 + 0.1 * Math.sin(t * 46) * Math.min(1, t * 8));
  };
  const top = side === 'ha' ? hamonAt : spine;
  const bot = side === 'ji' ? hamonAt : edgeAt;
  const sh = new THREE.Shape();
  sh.moveTo(top(0), 0);
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    sh.lineTo(top(t), -len * t);
  }
  for (let i = N; i >= 0; i--) {
    const t = i / N;
    sh.lineTo(bot(t), -len * t);
  }
  return sh;
}

// KATANA do Joui (arte "mascarado especial"/"corpo inteiro"): lâmina CURVA de aço com o HAMON claro e ondulado no
// fio e a ponta kissaki; habaki dourado; TSUBA vermelha octogonal com aro escuro; cabo de pele de raia branca com o
// trançado VERMELHO em losangos (ito), menuki dourado, fuchi e kashira pretos e a borla de corda vermelha.
export function katana() {
  const g = new THREE.Group();
  const LEN = 0.84;
  const W = 0.036;
  const SORI = 0.05;
  // cabo: núcleo branco (samegawa) + losangos vermelhos do trançado nos dois lados
  const tsukaLen = 0.25;
  const core = part(new THREE.CylinderGeometry(0.0185, 0.0175, tsukaLen, 10), 0xe6e0d2);
  core.scale.z = 0.82;
  core.position.y = -0.078 + tsukaLen / 2 + 0.006;
  g.add(core);
  const ito = toon(0xa0141c);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const y = -0.06 + (i + 0.5) * (tsukaLen / n);
    // fitas cruzadas em X na frente e atrás do cabo: os vãos mostram o branco em losango
    for (const d of [1, -1]) {
      for (const zs of [1, -1]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.011, 0.004), ito);
        band.position.set(0, y, zs * 0.0152);
        band.rotation.z = d * 0.62;
        g.add(band);
      }
    }
  }
  // menuki dourado (enfeite sob o trançado, um de cada lado)
  for (const zs of [1, -1]) {
    const menuki = part(new THREE.SphereGeometry(0.009, 6, 4), 0xd2a84a, { outline: false });
    menuki.scale.set(0.8, 2.2, 0.5);
    menuki.position.set(0, 0.06, zs * 0.016);
    g.add(menuki);
  }
  const black = 0x161416;
  const fuchi = part(new THREE.CylinderGeometry(0.021, 0.021, 0.018, 10), black);
  fuchi.scale.z = 0.85;
  fuchi.position.y = -0.066;
  g.add(fuchi);
  const kashira = part(new THREE.CylinderGeometry(0.017, 0.021, 0.022, 10), black);
  kashira.scale.z = 0.85;
  kashira.position.y = 0.19;
  g.add(kashira);
  // borla de corda vermelha pendurada no pomo
  const tassel = part(new THREE.CylinderGeometry(0.004, 0.006, 0.09, 5), 0xa0141c, { outline: false });
  tassel.position.set(0.012, 0.225, 0);
  tassel.rotation.z = -0.5;
  g.add(tassel);
  // tsuba vermelha OCTOGONAL com aro escuro + seppa
  const tsuba = part(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 8), 0x9a1018, { mat: toon(0x9a1018, { emissive: 0x200204 }) });
  tsuba.rotation.y = Math.PI / 8;
  tsuba.scale.z = 0.86;
  tsuba.position.y = -0.081;
  g.add(tsuba);
  const rim = part(new THREE.TorusGeometry(0.047, 0.004, 4, 8), 0x2a0a0c, { outline: false });
  rim.rotation.set(Math.PI / 2, 0, Math.PI / 8);
  rim.scale.y = 0.86;
  rim.position.y = -0.081;
  g.add(rim);
  for (const dy of [-0.0075, 0.0075]) {
    const seppa = part(new THREE.CylinderGeometry(0.026, 0.026, 0.003, 10), 0xc9a24a, { outline: false });
    seppa.scale.z = 0.7;
    seppa.position.y = -0.081 + dy;
    g.add(seppa);
  }
  // habaki dourado
  const habaki = part(new THREE.BoxGeometry(0.008, 0.03, 0.04), 0xd2a84a, { mat: toon(0xd2a84a, { emissive: 0x2a1e06 }) });
  habaki.position.set(0, -0.103, -0.002);
  g.add(habaki);
  // lâmina: corpo de aço + fio claro (hamon), curvando para o dorso (+Z = "topo" da arma)
  const blade = new THREE.Group();
  const ji = part(extrude(katanaShape(LEN, W, SORI, 'ji'), 0.007), 0, { mat: toon(0x76808e, { emissive: 0x0c1016 }) });
  const ha = part(extrude(katanaShape(LEN, W, SORI, 'ha'), 0.005), 0, { mat: toon(0xf6f9ff, { emissive: 0x3a4250 }), outline: false });
  blade.add(ji, ha);
  blade.position.set(0, -0.09, 0);
  blade.rotation.y = -Math.PI / 2; // X da forma → +Z do grupo: o dorso fica para cima
  // centraliza: o dorso começa em x=0, então desloca meia largura para o gume ficar embaixo
  ji.position.x = W / 2;
  ha.position.x = W / 2;
  g.add(blade);
  g.userData.tipLength = 0.93;
  return g;
}

// BAINHA (saya) do Joui: laca preta levemente curva, boca de chifre, ponteira de metal escuro e o SAGEO (cordão
// vermelho) enrolado perto da boca com a laçada pendurada.
// SHI NO KAGE ("Sombra da Morte") — a katana que a Magistrada dá ao Joui depois do ep. 9 de Calamidade (wiki "Joui
// Jouki", Arsenal): lâmina PRETA, amaldiçoada com Conhecimento, com SIGILOS DE CONHECIMENTO DOURADOS que brilham na
// lâmina. Mesma forma e empunhadura da katana dele (o Joui segura do mesmo jeito); cabo e tsuba escuros.
export function shiNoKage() {
  const g = katana();
  const black = toon(0x121014, { emissive: 0x050405 });
  const edge = toon(0x3a3640, { emissive: 0x0c0a10 });
  g.traverse((o) => {
    if (!o.isMesh || o.userData.isOutline) return;
    const c = o.material && o.material.color && o.material.color.getHex();
    if (c === 0x76808e) o.material = black; // corpo da lâmina
    else if (c === 0xf6f9ff) o.material = edge; // o fio: cinza escuro, sem o brilho de aço
    else if (c === 0xa0141c || c === 0x9a1018 || c === 0xe6e0d2) o.material = toon(0x1c1a1e); // trançado, tsuba e cabo
  });
  // os sigilos dourados ao longo da lâmina, nas duas faces (traços curtos como escrita cuneiforme)
  const gold = glowMat(0xffd27a, 1);
  const LEN = 0.84;
  for (let i = 0; i < 9; i++) {
    const y = -0.15 - i * (LEN - 0.12) / 9;
    const curve = 0.05 * ((-y - 0.09) / LEN) ** 2; // acompanha a curvatura (sori) da lâmina
    for (const side of [1, -1]) {
      const strokes = i % 2 ? [[0, 0.0], [0.6, 0.012]] : [[-0.5, 0.0], [0.5, 0.0], [0, 0.014]];
      for (const [rot, dy] of strokes) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.0015, 0.026, 0.008), gold);
        s.position.set(side * 0.0045, y + dy, 0.018 + curve);
        s.rotation.x = rot;
        g.add(s);
      }
    }
  }
  // o brilho fraco que acompanha a lâmina (o Conhecimento)
  const halo = new THREE.Mesh(new THREE.BoxGeometry(0.004, LEN, 0.05), glowMat(0xffd27a, 0.12));
  halo.position.set(0, -0.09 - LEN / 2, 0.02);
  g.add(halo);
  return g;
}

// A RELÍQUIA DE ENERGIA sacada (a katana antiga do Joui depois que a Relíquia se assimilou a ela — wiki: "uma forma
// brilhante similar a um sabre de luz"): cabo escuro e a lâmina de luz roxa com o halo. Só aparece no especial da forma.
export function relicBlade() {
  const g = new THREE.Group();
  const grip = part(new THREE.CylinderGeometry(0.019, 0.018, 0.24, 10), 0x1c1a1e);
  grip.position.y = 0.04;
  g.add(grip);
  const guard = part(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 8), 0x2a2030);
  guard.position.y = -0.085;
  g.add(guard);
  const LEN = 0.84;
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.012, LEN, 0.03), glowMat(0xf4e8ff, 1));
  core.position.y = -0.09 - LEN / 2;
  g.add(core);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.03, LEN + 0.02, 0.06), glowMat(0xb070ff, 0.55));
  glow.position.copy(core.position);
  g.add(glow);
  const halo = new THREE.Mesh(new THREE.BoxGeometry(0.07, LEN + 0.06, 0.11), glowMat(0x8a40ff, 0.18));
  halo.position.copy(core.position);
  g.add(halo);
  g.userData.tipLength = 0.93;
  return g;
}

// A bainha que a Magistrada fez para conter a RELÍQUIA DE ENERGIA (a katana antiga do Joui): os Sigilos de Conhecimento
// ROXOS brilhando ao longo dela (wiki "Joui Jouki", Arsenal de Calamidade)
export function relicScabbard() {
  const g = scabbard();
  const purple = glowMat(0xb070ff, 1);
  for (let i = 0; i < 7; i++) {
    const t = (i + 1) / 8;
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.03, 0.012), purple);
    s.position.set(0.015, -0.86 * t, 0.05 * t * t + 0.004);
    s.rotation.z = i % 2 ? 0.5 : -0.5;
    g.add(s);
    const s2 = s.clone();
    s2.position.x = -0.015;
    g.add(s2);
  }
  return g;
}

export function scabbard() {
  const g = new THREE.Group();
  const LEN = 0.86;
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -LEN * 0.5, 0.012), new THREE.Vector3(0, -LEN, 0.05));
  const body = part(new THREE.TubeGeometry(curve, 20, 0.024, 8, false), 0x141012, { mat: toon(0x141012, { emissive: 0x060406 }) });
  body.scale.x = 0.62;
  g.add(body);
  const mouth = part(new THREE.CylinderGeometry(0.027, 0.027, 0.03, 10), 0x2a2224);
  mouth.scale.x = 0.66;
  mouth.position.y = -0.012;
  g.add(mouth);
  const tip = part(new THREE.CylinderGeometry(0.026, 0.02, 0.05, 10), 0x5a5a60);
  tip.scale.x = 0.66;
  tip.position.set(0, -LEN + 0.022, 0.048);
  tip.rotation.x = -0.1;
  g.add(tip);
  const cap = part(new THREE.SphereGeometry(0.02, 10, 6), 0x5a5a60);
  cap.scale.set(0.66, 0.5, 1);
  cap.position.set(0, -LEN - 0.002, 0.05);
  g.add(cap);
  // kurigata (argola lateral) + sageo enrolado
  const red = 0xa0141c;
  const kuri = part(new THREE.TorusGeometry(0.012, 0.004, 4, 8), 0x2a2224, { outline: false });
  kuri.position.set(0, -0.09, -0.026);
  kuri.rotation.y = Math.PI / 2;
  g.add(kuri);
  for (let i = 0; i < 4; i++) {
    const w = part(new THREE.TorusGeometry(0.025, 0.0045, 4, 12), red, { outline: false });
    w.scale.set(0.66, 1, 1);
    w.rotation.x = Math.PI / 2 + (i % 2 ? 0.25 : -0.25);
    w.position.y = -0.07 - i * 0.016;
    g.add(w);
  }
  const loopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.1, -0.03),
    new THREE.Vector3(0.01, -0.2, -0.05),
    new THREE.Vector3(0.0, -0.28, -0.035),
    new THREE.Vector3(-0.01, -0.2, -0.028),
    new THREE.Vector3(0, -0.12, -0.026),
  ]);
  g.add(part(new THREE.TubeGeometry(loopCurve, 18, 0.004, 4, false), red, { outline: false }));
  return g;
}

// BENGALA da Magistrada (a arte do Livro de Regras): haste escura e fina até o chão, cabo dourado em L e a corrente
// dourada pendurada do cabo. Empunhada como espada de esgrima (a ponta vai para -Y).
export function bengala() {
  const g = new THREE.Group();
  const goldM = toon(0xc8a048, { emissive: 0x2a1e06 });
  const shaft = part(new THREE.CylinderGeometry(0.014, 0.011, 0.92, 8), 0x1e1612);
  shaft.position.y = -0.44;
  g.add(shaft);
  const tip = part(new THREE.CylinderGeometry(0.013, 0.016, 0.04, 8), 0, { mat: goldM });
  tip.position.y = -0.9;
  g.add(tip);
  const collar = part(new THREE.CylinderGeometry(0.02, 0.018, 0.04, 10), 0, { mat: goldM });
  collar.position.y = 0.02;
  g.add(collar);
  // cabo em L para a frente (+Z)
  const handle = part(new THREE.BoxGeometry(0.028, 0.03, 0.13), 0, { mat: goldM });
  handle.position.set(0, 0.05, 0.05);
  g.add(handle);
  const knob = part(new THREE.SphereGeometry(0.02, 8, 6), 0, { mat: goldM });
  knob.position.set(0, 0.05, 0.12);
  g.add(knob);
  // corrente fina caindo do cabo em laço
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push(new THREE.Vector3(0.01, 0.04 - Math.sin(t * Math.PI) * 0.32, 0.11 - t * 0.1));
  }
  g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.004, 4, false), 0, { mat: goldM, outline: false }));
  g.userData.tipLength = 0.9;
  return g;
}

// Karambit vermelha do Kaiser: lâmina curva em garra e anel no cabo
export function karambit() {
  const g = new THREE.Group();
  const handle = part(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 8), 0x1a1a1c);
  handle.position.y = 0.02;
  g.add(handle);
  const ring = part(new THREE.TorusGeometry(0.026, 0.007, 6, 14), 0x8a8a90);
  ring.position.y = 0.09;
  ring.rotation.y = Math.PI / 2;
  g.add(ring);
  const blade = part(extrude(bladeShape(0.18, 0.035, 0.09, 0.15), 0.008), 0xb0141e, { mat: toon(0xb0141e, { emissive: 0x2a0004 }) });
  blade.position.y = -0.03;
  blade.rotation.y = Math.PI / 2;
  g.add(blade);
  return g;
}

export function knife() {
  const g = new THREE.Group();
  const handle = part(new THREE.CylinderGeometry(0.018, 0.016, 0.12, 8), 0x2a1a14);
  handle.position.y = 0.02;
  g.add(handle);
  for (let i = 0; i < 3; i++) {
    const bead = part(new THREE.SphereGeometry(0.012, 6, 5), 0xa01020, { outline: false });
    bead.position.set(0.02, 0.05 - i * 0.03, 0);
    g.add(bead);
  }
  const blade = part(extrude(bladeShape(0.24, 0.04, 0.07, 0.2), 0.008), 0xd8d8d8, { mat: toon(0xd8d8d8, { emissive: 0x221111 }) });
  blade.position.y = -0.04;
  blade.rotation.y = Math.PI / 2;
  g.add(blade);
  return g;
}

// FACA DE ARREMESSO DA CARINA (wiki: "algumas decoradas com o símbolo dos Leone"; tools/blender/npc_carina_knife.py):
// a lâmina em folha, o cabo enrolado, a argola e o medalhão com a cabeça de leão. Sem o .glb, a faca comum.
export function leoneKnife() {
  const m = buildNpcModel('carina_knife', { outline: 0.003, noOutline: ['lion', 'wrap'] });
  return m ? m.root : knife();
}

// Lâmina longa curva do Injustiça (arco dos dois lados, empunhadura com aro dourado)
export function sickleBlade() {
  // o modelo do Blender (tools/blender/npc_gal_blade.py, a partir da arte oficial): a lâmina longa em meia-lua de aço
  // escuro com as pontas para a frente, a escrita cuneiforme dourada, a empunhadura enrolada e a guarda em anel
  const m = buildNpcModel('gal_blade', { outline: 0.005, noOutline: ['gold', 'edge'] });
  if (m) return m.root;
  const g = new THREE.Group();
  const ring = part(new THREE.TorusGeometry(0.06, 0.012, 6, 16), 0xc9a24a, { mat: toon(0xc9a24a, { emissive: 0x3a2a08 }) });
  ring.rotation.y = Math.PI / 2;
  ring.position.set(0, 0, 0.04);
  g.add(ring);
  const grip = part(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8), 0xb08a3a);
  g.add(grip);
  const bladeMat = toon(0x5b544a, { emissive: 0x15120c });
  const lower = part(extrude(bladeShape(0.62, 0.05, 0.12, 0.4), 0.01), 0, { mat: bladeMat });
  lower.position.y = -0.07;
  lower.rotation.y = Math.PI / 2;
  g.add(lower);
  const upper = part(extrude(bladeShape(0.45, 0.045, 0.1, 0.4), 0.01), 0, { mat: bladeMat });
  upper.position.y = 0.07;
  upper.rotation.set(Math.PI, Math.PI / 2, 0);
  g.add(upper);
  return g;
}

export function m4() {
  const g = new THREE.Group();
  const dark = 0x1d1f22;
  const recv = part(new THREE.BoxGeometry(0.06, 0.32, 0.09), dark);
  recv.position.y = -0.08;
  g.add(recv);
  const guard = part(new THREE.BoxGeometry(0.055, 0.24, 0.065), 0x2b2e33);
  guard.position.set(0, -0.36, 0.005);
  g.add(guard);
  const barrel = part(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), dark);
  barrel.position.y = -0.58;
  g.add(barrel);
  const stock = part(new THREE.BoxGeometry(0.05, 0.22, 0.07), dark);
  stock.position.set(0, 0.17, -0.01);
  g.add(stock);
  const mag = part(new THREE.BoxGeometry(0.04, 0.06, 0.14), dark);
  mag.position.set(0, -0.15, -0.1);
  mag.rotation.x = 0.25;
  g.add(mag);
  const sight = part(new THREE.BoxGeometry(0.03, 0.08, 0.04), 0x111111);
  sight.position.set(0, -0.12, 0.065);
  g.add(sight);
  const muzzle = new THREE.Object3D();
  muzzle.position.y = -0.7;
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// O RIFLE DE PRECISÃO DO ARTHUR (arte "Rifle de precisão do Arthur", Calamidade): grafite inteiro, cano grosso com freio de boca,
// bipé dobrado embaixo, luneta curta e quadrada, carregador com nervuras, coronha vazada e a alça verde. Mão na origem, cano em −Y
export function sniper() {
  // Medidas tiradas da arte (px → m, a mão no punho vazado): P(x, y) = [para a frente, para cima]
  const K = 0.00138;
  const P = (x, y, cx, cy) => (cx == null ? [(740 - x) * K, (275 - y) * K] : [(740 - x) * K, (275 - y) * K, (740 - cx) * K, (275 - cy) * K]);
  const g = new THREE.Group();
  const graf = toon(0x3a464b, { emissive: 0x080b0c });
  const claro = toon(0x5d6f76, { emissive: 0x0a0d0e });
  const preto = toon(0x1a2023);
  const alca = toon(0x2f6664);
  const at = (geo, mat, [f, u], x = 0, outline = true) => { const m = part(geo, 0, { mat, outline }); m.position.set(x, -f, u); g.add(m); return m; };
  const tubo = (x0, x1, y, r0, r1 = r0, mat = graf, seg = 14, dx = 0) => at(new THREE.CylinderGeometry(r1, r0, Math.abs(x1 - x0) * K, seg), mat, P((x0 + x1) / 2, y), dx); // r1 = o lado da coronha
  // a caixa e o guarda-mão, numa peça só, com o friso claro de cada lado
  perfil(g, [P(337, 190), P(352, 186), P(600, 188), P(645, 198), P(674, 213), P(700, 214), P(706, 262), P(668, 268), P(592, 262), P(572, 240), P(554, 238), P(557, 262), P(364, 268), P(350, 236)], 0.036, graf);
  for (const l of [-1, 1]) {
    const f = perfil(g, [P(398, 208), P(404, 214), P(560, 214), P(618, 205), P(600, 201), P(540, 206)], 0.003, claro, false);
    f.position.x = l * 0.0225;
  }
  // o carregador com as nervuras inclinadas
  perfil(g, [P(574, 256), P(668, 262), P(674, 308), P(592, 312), P(580, 288)], 0.027, preto);
  for (let i = 0; i < 4; i++) for (const l of [-1, 1]) {
    const n = at(new THREE.BoxGeometry(0.003, 0.011, 0.045), claro, P(596 + i * 21, 285), l * 0.0185, false);
    n.rotation.x = 0.45;
  }
  // o punho vazado da coronha (o furo do polegar) e a soleira inclinada
  perfil(g, [P(684, 224), P(700, 206), P(765, 200, 728, 202), P(806, 206), P(838, 232), P(830, 268), P(806, 306, 822, 296), P(736, 328, 776, 326), P(706, 310, 716, 328), P(688, 266)], 0.028, graf, true,
    [P(724, 262), P(744, 244, 728, 244), P(784, 262, 780, 240), P(764, 286, 786, 286), P(730, 276, 742, 284)]);
  const sol = perfil(g, [P(812, 206), P(852, 208), P(884, 238), P(894, 278), P(880, 304), P(834, 298), P(840, 286), P(850, 262), P(838, 230)], 0.034, graf);
  sol.position.x = 0;
  for (const l of [-1, 1]) perfil(g, [P(822, 210), P(832, 209), P(866, 262), P(858, 270)], 0.002, claro, false).position.x = l * 0.0215;
  // o cano grosso, os anéis e o freio de boca
  tubo(66, 346, 193, 0.0215, 0.0225);
  tubo(38, 70, 193, 0.0245, 0.0245, preto);
  tubo(28, 40, 192, 0.017, 0.017, claro);
  tubo(2, 30, 191, 0.0235, 0.021, preto);
  tubo(-1, 3, 191, 0.0125, 0.0125, toon(0x050607), 10);
  // a luneta curta e quadrada, com a lente verde e a alça lateral
  perfil(g, [P(502, 153), P(538, 153), P(547, 158), P(640, 158), P(651, 166), P(650, 182), P(640, 188), P(546, 187), P(538, 186), P(508, 186)], 0.03, preto);
  tubo(538, 652, 171, 0.019, 0.019, graf);
  for (const l of [-1, 1]) perfil(g, [P(553, 168), P(566, 161), P(600, 163), P(606, 187), P(553, 187)], 0.003, claro, false).position.x = l * 0.0205;
  const lente = at(new THREE.CircleGeometry(0.0155, 18), glowMat(0x1f6a52), P(499.5, 169.5), 0, false);
  lente.rotation.x = Math.PI / 2;
  at(new THREE.BoxGeometry(0.02, 0.09, 0.012), preto, P(592, 190), 0, false);
  // o BIPÉ: dobrado embaixo do cano; userData.bipe(k) abre (1 = no chão) — a cena do especial (specials/eliteShot.js)
  const pes = [-1, 1].map((l) => {
    const eixo = new THREE.Group();
    const [f, u] = P(362, 250);
    eixo.position.set(l * 0.012, -f, u);
    const len = 180 * K;
    const h = part(new THREE.CylinderGeometry(0.0062, 0.0062, len, 8), 0, { mat: claro });
    h.position.y = -len / 2;
    const pe = part(new THREE.CylinderGeometry(0.0085, 0.015, 0.026, 9), 0, { mat: preto });
    pe.position.y = -len; pe.rotation.x = Math.PI;
    eixo.add(h, pe);
    g.add(eixo);
    return { eixo, l };
  });
  const dir = new THREE.Vector3(), menosY = new THREE.Vector3(0, -1, 0);
  g.userData.bipe = (k) => { for (const { eixo, l } of pes) eixo.quaternion.setFromUnitVectors(menosY, dir.set(l * (0.03 + 0.36 * k), -Math.cos(k * 1.45), -Math.sin(k * 1.45)).normalize()); };
  g.userData.bipe(0);
  // a alça verde: o laço atrás da soleira e a volta por baixo do guarda-mão
  const fita = (pts, r = 0.0055) => {
    const t = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => { const [f, u] = P(x, y); return new THREE.Vector3(0, -f, u); })), 22, r, 5, false), 0, { mat: alca });
    t.scale.x = 2.1;
    g.add(t);
  };
  fita([[848, 214], [905, 212], [962, 228], [986, 246], [978, 280], [940, 288], [888, 284]]);
  fita([[462, 264], [512, 272], [556, 288], [586, 302]], 0.0045);
  at(new THREE.BoxGeometry(0.03, 0.03, 0.04), claro, P(979, 258));
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -P(-4, 0)[0], P(0, 191)[1]);
  g.add(muzzle);
  const olho = new THREE.Object3D(); // a ocular da luneta
  olho.position.set(0, -P(500, 0)[0], P(0, 170)[1]);
  g.add(olho);
  // o REBIRTH na arma: os raios verdes agarrados no cano (três desenhos que se alternam) e as caveirinhas ao longo dele
  const raio = new THREE.MeshBasicMaterial({ color: 0x3aff6a });
  const energia = new THREE.Group();
  const formas = [0, 1, 2].map((n) => {
    const pts = [];
    for (let i = 0; i <= 26; i++) {
      const y = -0.12 - i * 0.034, a = i * 1.15 + n * 2.1, r = (i < 10 ? 0.044 : 0.03) + ((i * 7 + n * 3) % 5) * 0.004;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, 0.1 + Math.sin(a) * r * (i < 10 ? 1.25 : 1)));
    }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 78, 0.0036, 4, false), raio);
    energia.add(m);
    return m;
  });
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: skullTexture(), color: 0x3aff6a, transparent: true, depthWrite: false }));
    c.scale.setScalar(0.075 + (i % 3) * 0.014);
    c.position.set((i % 2 ? 1 : -1) * 0.05, -0.16 - i * 0.125, 0.12 + (i % 3) * 0.022);
    energia.add(c);
  }
  energia.visible = false;
  formas[0].onBeforeRender = () => { const k = Math.floor(performance.now() / 70) % 3; formas.forEach((m, i) => { m.scale.setScalar(i === k || i === 0 ? 1 : 0.0001); }); formas[0].rotation.y = k * 1.7; };
  g.add(energia);
  Object.assign(g.userData, { muzzle, olho, rebirth: (v) => { energia.visible = v; }, butt: 0.2, fore: 0.3, altura: P(0, 193)[1] });
  return g;
}

// SNIPER FANTASMA (Kemi): rifle preto de cano longo com silenciador, luneta, todo enrolado em faixas claras com
// pontas soltas penduradas. drip: na forma Fantasma o cano pinga lodo preto. Mesma orientação do sniper(): cano em -Y.
export function sniperFantasma({ drip = false } = {}) {
  const g = new THREE.Group();
  const black = 0x161618;
  const band = 0xd8ccb0;
  const body = part(new THREE.BoxGeometry(0.06, 0.55, 0.085), black);
  body.position.y = -0.1;
  g.add(body);
  const stock = part(new THREE.BoxGeometry(0.05, 0.28, 0.12), black);
  stock.position.set(0, 0.28, -0.02);
  g.add(stock);
  const grip = part(new THREE.BoxGeometry(0.035, 0.1, 0.05), black);
  grip.position.set(0, 0.06, -0.07);
  grip.rotation.x = 0.4;
  g.add(grip);
  const barrel = part(new THREE.CylinderGeometry(0.014, 0.016, 0.8, 8), black);
  barrel.position.y = -0.75;
  g.add(barrel);
  const silencer = part(new THREE.CylinderGeometry(0.026, 0.026, 0.2, 10), 0x0c0c0e);
  silencer.position.y = -1.2;
  g.add(silencer);
  const scope = part(new THREE.CylinderGeometry(0.026, 0.03, 0.32, 10), black);
  scope.position.set(0, -0.16, 0.085);
  g.add(scope);
  // faixas enroladas: no corpo, na luneta e no cano (com duas pontas soltas penduradas)
  for (const [y, r, z] of [[0.2, 0.072, -0.02], [-0.02, 0.066, 0], [-0.2, 0.066, 0], [-0.1, 0.034, 0.085], [-0.25, 0.034, 0.085], [-0.55, 0.022, 0], [-0.85, 0.022, 0]]) {
    const w = part(new THREE.CylinderGeometry(r, r, 0.045, 10, 1, true), band, { mat: toon(band, { side: THREE.DoubleSide }) });
    w.position.set(0, y, z);
    w.rotation.x = 0.12;
    g.add(w);
  }
  for (const [y, len] of [[-0.55, 0.32], [-0.02, 0.24]]) {
    const strip = part(new THREE.PlaneGeometry(0.035, len), band, { mat: toon(band, { side: THREE.DoubleSide }) });
    strip.position.set(0.01, y - 0.02, -0.04 - len / 2);
    strip.rotation.x = Math.PI / 2 - 0.25;
    g.add(strip);
  }
  if (drip) {
    // lodo preto escorrendo do cano
    const lodo = toon(0x050406, { emissive: 0x0a0508 });
    for (const [y, l] of [[-1.28, 0.14], [-1.12, 0.09], [-0.9, 0.11]]) {
      const d = part(new THREE.CylinderGeometry(0.008, 0.016, l, 6), 0x050406, { mat: lodo });
      d.position.set(0, y, -0.03 - l / 2);
      d.rotation.x = Math.PI / 2;
      g.add(d);
      const drop = part(new THREE.SphereGeometry(0.016, 6, 4), 0x050406, { mat: lodo });
      drop.position.set(0, y, -0.035 - l);
      g.add(drop);
    }
  }
  const muzzle = new THREE.Object3D();
  muzzle.position.y = -1.32;
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// Suporte nas costas semelhante a um case de violão
export function guitarCase() {
  const g = new THREE.Group();
  const c = 0x17171a;
  const lower = part(new THREE.SphereGeometry(0.2, 14, 10), c);
  lower.scale.set(1, 1.15, 0.45);
  lower.position.y = -0.32;
  g.add(lower);
  const upper = part(new THREE.SphereGeometry(0.16, 14, 10), c);
  upper.scale.set(1, 1.1, 0.45);
  upper.position.y = 0.0;
  g.add(upper);
  const neck = part(new THREE.BoxGeometry(0.12, 0.55, 0.1), c);
  neck.position.y = 0.38;
  g.add(neck);
  const head = part(new THREE.BoxGeometry(0.15, 0.16, 0.11), c);
  head.position.y = 0.72;
  g.add(head);
  const strap = part(new THREE.BoxGeometry(0.03, 0.75, 0.02), 0x2a2018, { outline: false });
  strap.position.set(0.0, 0.05, 0.11);
  strap.rotation.z = 0.7;
  g.add(strap);
  return g;
}

// textura de sangue: vermelho escuro com feixes claros escorrendo no comprimento e veias quase pretas
let bloodTex = null;
function bloodTexture() {
  if (bloodTex) return bloodTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 128, 0);
  grd.addColorStop(0, '#4a0008'); grd.addColorStop(0.5, '#8a0418'); grd.addColorStop(1, '#4a0008');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 256);
  const streak = (color, w, n) => {
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      let x = localRandom() * 128;
      g.beginPath(); g.moveTo(x, -10);
      for (let y = 0; y <= 266; y += 22) { x += (localRandom() - 0.5) * 14; g.lineTo(x, y); }
      g.stroke();
    }
  };
  streak('rgba(30,0,4,0.8)', 5, 7); // veias escuras
  streak('rgba(200,16,48,0.85)', 3, 9); // feixes claros
  streak('rgba(255,90,110,0.7)', 1.2, 6); // brilho molhado
  bloodTex = new THREE.CanvasTexture(c);
  bloodTex.colorSpace = THREE.SRGBColorSpace;
  bloodTex.wrapS = bloodTex.wrapT = THREE.RepeatWrapping;
  return bloodTex;
}
function bloodMaterial() {
  // sangue molhado: brilho especular + um pouco de luz própria
  const m = new THREE.MeshStandardMaterial({ map: bloodTexture(), color: 0xffffff, roughness: 0.22, metalness: 0.15, emissive: 0x3a0008, emissiveIntensity: 0.9 });
  m.userData.keepEmissive = true;
  return m;
}

// Reveste uma arma com SANGUE: troca o material de cada peça pelo mesmo sangue molhado da Arma de Sangue do Arthur
// (textura de sangue, reflexo úmido, luz própria fraca). Retorna a função que devolve os materiais originais.
export function bloodCoat(root) {
  const mat = bloodMaterial();
  const saved = [];
  root.traverse((o) => {
    if (!o.isMesh || o.userData.isOutline || o.material === mat) return;
    if (o.material && o.material.side === THREE.BackSide) return; // contorno preto fica
    if (!o.visible || (o.material && o.material.transparent)) return; // brilhos/halos transparentes ficam (viravam bolas vermelhas)
    saved.push([o, o.material]);
    o.material = mat;
  });
  return () => {
    for (const [o, m] of saved) o.material = m;
    mat.map && mat.map.dispose();
    mat.dispose();
  };
}

// ARMA AMALDIÇOADA POR ELEMENTO: uma textura para cada elemento do Outro Lado (pintada uma vez e reaproveitada).
//  - SANGUE: sangue molhado escuro com escorridos, coágulos e o reflexo úmido;
//  - MORTE: o Lodo preto com as ESPIRAIS cinza (o símbolo da Morte) e o brilho molhado;
//  - CONHECIMENTO: madeira/metal escurecido coberto de SIGILOS dourados que brilham;
//  - ENERGIA: roxo profundo rachado por RAIOS violeta que piscam.
// Cada uma traz o mapa de cor e o de brilho (as partes que acendem); a cobertura troca o material de cada peça e
// devolve a função que desfaz.
const ELEMENT_TEX = {};
function paintCoat(el) {
  if (ELEMENT_TEX[el]) return ELEMENT_TEX[el];
  const mk = () => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; return c; };
  const col = mk(); const glo = mk();
  const g = col.getContext('2d'); const e = glo.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, 256, 256);
  const R_ = localRandom;
  const wander = (ctx, x0, step, jit) => { let x = x0; ctx.beginPath(); ctx.moveTo(x, -10); for (let y = 0; y <= 266; y += step) { x += (R_() - 0.5) * jit; ctx.lineTo(x, y); } ctx.stroke(); };
  if (el === 'sangue') {
    const grd = g.createLinearGradient(0, 0, 256, 0);
    grd.addColorStop(0, '#3a0006'); grd.addColorStop(0.5, '#7a0414'); grd.addColorStop(1, '#3a0006');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(20,0,2,0.75)'; g.lineWidth = 7; for (let i = 0; i < 9; i++) wander(g, R_() * 256, 20, 16); // veias escuras
    g.strokeStyle = 'rgba(190,14,40,0.9)'; g.lineWidth = 4; for (let i = 0; i < 12; i++) wander(g, R_() * 256, 18, 14); // escorridos
    for (let i = 0; i < 22; i++) { // gotas penduradas e coágulos
      const x = R_() * 256, y = R_() * 256, r = 3 + R_() * 6;
      g.fillStyle = 'rgba(110,0,12,0.95)'; g.beginPath(); g.ellipse(x, y, r * 0.8, r * 1.4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,120,130,0.6)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.5, r * 0.25, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(255,110,125,0.55)'; g.lineWidth = 1.4; for (let i = 0; i < 8; i++) wander(g, R_() * 256, 24, 10); // reflexo molhado
    e.strokeStyle = 'rgba(120,0,16,1)'; e.lineWidth = 4; for (let i = 0; i < 6; i++) wander(e, R_() * 256, 18, 14);
  } else if (el === 'morte') {
    g.fillStyle = '#0e0c10'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(60,56,66,${R_() * 0.2})`; g.fillRect(R_() * 256, R_() * 256, 3, 2); }
    // as espirais da Morte
    for (let k = 0; k < 7; k++) {
      const cx = R_() * 256, cy = R_() * 256, rr = 10 + R_() * 18;
      for (const [ctx, c, w] of [[g, 'rgba(150,146,158,0.85)', 2.2], [e, 'rgba(120,116,128,1)', 2.2]]) {
        ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
        for (let a = 0; a < Math.PI * 5; a += 0.15) { const r = rr * (1 - a / (Math.PI * 5)); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
        ctx.stroke();
      }
    }
    g.strokeStyle = 'rgba(120,118,130,0.35)'; g.lineWidth = 1.4; for (let i = 0; i < 10; i++) wander(g, R_() * 256, 22, 8); // brilho do Lodo escorrendo
  } else if (el === 'conhecimento') {
    const grd = g.createLinearGradient(0, 0, 256, 0);
    grd.addColorStop(0, '#2a1c08'); grd.addColorStop(0.5, '#4a3412'); grd.addColorStop(1, '#2a1c08');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    // fileiras de SIGILOS (traços retos, círculos e cruzes, como as escritas do Conhecimento)
    for (let row = 0; row < 8; row++) {
      for (let k = 0; k < 7; k++) {
        const x = 12 + k * 36 + (row % 2) * 16, y = 18 + row * 32;
        for (const [ctx, c] of [[g, '#f2c230'], [e, '#d8a020']]) {
          ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.beginPath();
          const t = (row * 7 + k) % 4;
          if (t === 0) { ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); }
          else if (t === 1) { ctx.moveTo(x - 7, y - 8); ctx.lineTo(x + 7, y + 8); ctx.moveTo(x + 7, y - 8); ctx.lineTo(x - 7, y + 8); ctx.moveTo(x, y - 10); ctx.lineTo(x, y + 10); }
          else if (t === 2) { ctx.moveTo(x - 8, y + 7); ctx.lineTo(x, y - 8); ctx.lineTo(x + 8, y + 7); ctx.closePath(); }
          else { ctx.moveTo(x - 8, y - 6); ctx.lineTo(x + 8, y - 6); ctx.moveTo(x - 4, y - 6); ctx.lineTo(x - 4, y + 8); ctx.moveTo(x + 4, y + 2); ctx.lineTo(x + 8, y + 8); }
          ctx.stroke();
        }
      }
    }
  } else { // energia
    g.fillStyle = '#180826'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(150,90,255,${R_() * 0.18})`; g.fillRect(R_() * 256, R_() * 256, 2, 2); }
    // RAIOS ramificados
    const bolt = (ctx, c, w) => {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'miter';
      for (let i = 0; i < 7; i++) {
        let x = R_() * 256, y = -10;
        ctx.beginPath(); ctx.moveTo(x, y);
        while (y < 266) { x += (R_() - 0.5) * 34; y += 10 + R_() * 18; ctx.lineTo(x, y); if (R_() < 0.2) { ctx.moveTo(x, y); ctx.lineTo(x + (R_() - 0.5) * 40, y + 20); ctx.moveTo(x, y); } }
        ctx.stroke();
      }
    };
    bolt(g, 'rgba(200,150,255,0.95)', 2.4);
    bolt(e, 'rgba(190,120,255,1)', 3);
  }
  const mkTex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2); return t; };
  ELEMENT_TEX[el] = { map: mkTex(col), emissiveMap: mkTex(glo) };
  return ELEMENT_TEX[el];
}

const COAT_LOOK = {
  sangue: { roughness: 0.22, metalness: 0.15, emissive: 0xc0102a, emissiveIntensity: 0.55 },
  morte: { roughness: 0.18, metalness: 0.1, emissive: 0x8a8494, emissiveIntensity: 0.6 },
  conhecimento: { roughness: 0.5, metalness: 0.3, emissive: 0xffc830, emissiveIntensity: 1.6 },
  energia: { roughness: 0.35, metalness: 0.2, emissive: 0xb070ff, emissiveIntensity: 1.8 },
};

// Reveste a arma com o ELEMENTO (sangue, morte, conhecimento, energia). Retorna { undo, mat } — mat para animar o
// brilho (a Energia pisca). Elementos fora do ciclo (Medo, Tinta, Transmissão) usam o Sangue.
export function elementCoat(root, el) {
  const key = COAT_LOOK[el] ? el : 'sangue';
  const tx = paintCoat(key);
  const L = COAT_LOOK[key];
  const mat = new THREE.MeshStandardMaterial({ map: tx.map, emissiveMap: tx.emissiveMap, color: 0xffffff, roughness: L.roughness, metalness: L.metalness, emissive: L.emissive, emissiveIntensity: L.emissiveIntensity });
  mat.userData.keepEmissive = true;
  mat.userData.baseGlow = L.emissiveIntensity;
  const saved = [];
  root.traverse((o) => {
    if (!o.isMesh || o.userData.isOutline || o.material === mat) return;
    if (o.material && o.material.side === THREE.BackSide) return;
    if (!o.visible || (o.material && o.material.transparent)) return;
    saved.push([o, o.material]);
    o.material = mat;
  });
  return { mat, undo: () => { for (const [o, m] of saved) o.material = m; mat.dispose(); } };
}

// tubo ao longo de uma curva que vai afinando (r(t) = raio no ponto t de 0 a 1)
export function taperedTube(curve, len, r, mat, seg = 24, radial = 7) {
  const geo = new THREE.TubeGeometry(curve, seg, 1, radial, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const t = Math.floor(i / (radial + 1)) / seg;
    const p = curve.getPointAt(Math.min(1, t));
    v.sub(p).multiplyScalar(r(t)).add(p);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.userData.outline = true;
  return m;
}

// feixe retorcido de sangue girando em volta do eixo -Y
function bloodStrand(len, r0, r1, turns, offset, phase, mat, wobble = 0.35) {
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const a = phase + t * turns * Math.PI * 2;
    const rr = offset * (1 + Math.sin(t * Math.PI * 3 + phase) * wobble);
    pts.push(new THREE.Vector3(Math.cos(a) * rr, -t * len, Math.sin(a) * rr));
  }
  return taperedTube(new THREE.CatmullRomCurve3(pts), len, (t) => r0 + (r1 - r0) * t, mat);
}

// Arma de Sangue do ARTHUR (cânone: "gastando 2 PV, projeta uma lâmina a partir do próprio sangue"), v2 (pedido de 2026-10-27: "tem que cobrir seu antebraço como uma lâmina saindo dele e não
// ser segurada como uma espada"): o sangue cobre o ANTEBRAÇO DIREITO numa crosta, e a lâmina NASCE dela — corre pelas
// costas do antebraço e passa direto do punho fechado, na linha do braço (sem cabo, sem "segurar"). Espaço do soquete
// da mão: +Y = para o cotovelo, −Y = para além dos dedos; −Z = costas do antebraço.
export function bloodForearmBlade(fore = 0.26, reach = 0.5) {
  const mat = bloodMaterial();
  const g = new THREE.Group();
  // a CROSTA que cobre o antebraço (do pulso até perto do cotovelo), mais grossa nas costas
  const sleeve = taperedTube(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.02, -0.006), new THREE.Vector3(0, fore * 0.5, -0.01), new THREE.Vector3(0, fore, -0.006)]), fore, (t) => 0.05 + Math.sin(t * Math.PI) * 0.008, mat, 16, 10);
  g.add(sleeve);
  // feixes enrolando a crosta (o sangue ainda correndo)
  for (let i = 0; i < 3; i++) {
    const s = bloodStrand(fore * 0.9, 0.012, 0.005, 0.8, 0.054, (i / 3) * Math.PI * 2, mat, 0.15);
    s.rotation.x = Math.PI;
    s.position.y = -0.01;
    g.add(s);
  }
  // a LÂMINA: o dorso preso nas costas do antebraço, a ponta passando do punho na linha do braço
  const len = fore * 0.85 + reach;
  const blade = new THREE.Mesh(extrude(bladeShape(len, 0.075, 0.09, 0.2), 0.016), mat);
  blade.rotation.y = Math.PI / 2;
  blade.position.set(0, fore * 0.85, -0.06);
  blade.userData.outline = true;
  g.add(blade);
  // a "costura" da lâmina na crosta (um cordão de sangue ao longo da base)
  const seam = taperedTube(new THREE.CatmullRomCurve3([new THREE.Vector3(0, fore * 0.85, -0.05), new THREE.Vector3(0, fore * 0.3, -0.055), new THREE.Vector3(0, -0.05, -0.058)]), fore, () => 0.016, mat, 10, 6);
  g.add(seam);
  // espinhos nas costas da lâmina, para trás (para o cotovelo)
  for (let i = 0; i < 4; i++) {
    const sp = bloodSpike(0.06 + i * 0.015, 0.011, 0.025, mat);
    sp.position.set(0, fore * 0.7 - i * 0.16, -0.1);
    sp.rotation.x = -2.4;
    g.add(sp);
  }
  return g;
}

// espinho/garra de sangue curvado
export function bloodSpike(len, r, bend, mat) {
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    pts.push(new THREE.Vector3(Math.sin(t * 1.2) * bend, -t * len, 0));
  }
  return taperedTube(new THREE.CatmullRomCurve3(pts), len, (t) => r * (1 - t) ** 1.3 + 0.002, mat, 12, 6);
}

/**
 * Arma de Sangue (especial do Arthur): um BRAÇO inteiro de sangue que nasce do toco do ombro esquerdo.
 * Feixes retorcidos formam o braço; a mão termina em garras longas e espinhos que se abrem.
 * Retorna { upper, fore }: upper vai na junta do ombro (sL), fore na do cotovelo (eL).
 * Espaço local: braço para baixo = -Y, frente do personagem = +Z.
 */
export function bloodArm(upperLen = 0.32, foreLen = 0.3) {
  const mat = bloodMaterial();
  const upper = new THREE.Group();
  const fore = new THREE.Group();
  // ombro: massa de sangue que cobre o toco
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), mat);
  cap.scale.set(1.1, 0.9, 1.05);
  cap.userData.outline = true;
  upper.add(cap);
  // braço: núcleo + feixes retorcidos
  // braço musculoso: núcleo grosso (bíceps mais largo no meio) + feixes retorcidos por fora
  const bicep = (t) => 0.08 + Math.sin(t * Math.PI) * 0.025 - t * 0.012;
  const core = (len, fn) => {
    const pts = [];
    for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(0, -(i / 8) * len, 0));
    return taperedTube(new THREE.CatmullRomCurve3(pts), len, fn, mat, 16, 10);
  };
  upper.add(core(upperLen + 0.04, bicep));
  for (let i = 0; i < 8; i++) upper.add(bloodStrand(upperLen + 0.05, 0.034, 0.026, 0.3 + (i % 3) * 0.12, 0.07, (i / 8) * Math.PI * 2, mat, 0.25));
  // antebraço: largo perto do cotovelo, afina no punho
  fore.add(core(foreLen + 0.02, (t) => 0.078 + Math.sin(t * Math.PI * 0.8) * 0.018 - t * 0.03));
  for (let i = 0; i < 9; i++) fore.add(bloodStrand(foreLen + 0.03, 0.032, 0.022, -0.35 - (i % 2) * 0.15, 0.064, (i / 9) * Math.PI * 2 + 0.3, mat, 0.25));
  // mão: massa no punho
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), mat);
  hand.scale.set(1.05, 1.3, 0.85);
  hand.position.y = -foreLen - 0.04;
  hand.userData.outline = true;
  fore.add(hand);
  // garras: 5 dedos longos e curvos, abertos para frente
  for (let i = 0; i < 5; i++) {
    const s = bloodSpike(0.32 + (i === 2 ? 0.08 : 0), 0.028, 0.08, mat);
    s.position.set((i - 2) * 0.034, -foreLen - 0.1, 0.02);
    s.rotation.set(-0.25 - Math.abs(i - 2) * 0.05, -Math.PI / 2, (i - 2) * 0.16);
    fore.add(s);
  }
  // espinhos longos que se abrem do antebraço e da mão (como chamas de sangue)
  const spikes = [
    [0.55, 0.62, 0.5, 0.25], [0.7, 0.7, 0.15, -0.1], [0.5, 0.7, -0.35, 0.3], [0.45, 0.58, 0.9, -0.2],
    [0.6, 0.78, -0.7, 0.15], [0.38, 0.55, -1.2, 0.35], [0.42, 0.74, 1.4, -0.3],
  ];
  for (const [len, at, yaw, tilt] of spikes) {
    const s = bloodSpike(len * 1.15, 0.04, 0.14, mat);
    s.position.set(Math.sin(yaw) * 0.05, -foreLen * at, Math.cos(yaw) * 0.05);
    s.rotation.set(0.6 + tilt, yaw, 0.3);
    fore.add(s);
  }
  // fios soltos saindo do braço (sangue vivo)
  for (let i = 0; i < 5; i++) {
    const s = bloodSpike(0.18, 0.015, 0.06, mat);
    s.position.set(0, -upperLen * (0.3 + i * 0.15), 0);
    s.rotation.set(0.9 + (i % 3) * 0.2, (i / 5) * Math.PI * 2, 0.4);
    upper.add(s);
  }
  // aura de brilho tênue
  const glowU = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, upperLen, 10, 1, true), glowMat(0xff1030, 0.14));
  glowU.position.y = -upperLen / 2;
  upper.add(glowU);
  const glowF = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, foreLen + 0.15, 10, 1, true), glowMat(0xff1030, 0.14));
  glowF.position.y = -(foreLen + 0.15) / 2;
  fore.add(glowF);
  return { upper, fore };
}

// Arma de Sangue antiga (garra no antebraço) — usada só no modelo procedural de reserva
export function bloodClaw() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.32, 10), glowMat(0xff1030, 0.55));
  core.position.y = -0.15;
  g.add(core);
  const clawMat = toon(0x9b0010, { emissive: 0xff1020, emissiveIntensity: 0.9 });
  for (let i = -1; i <= 1; i++) {
    const shape = bladeShape(0.55, 0.05, 0.12, 0.5);
    const talon = new THREE.Mesh(extrude(shape, 0.02), clawMat);
    talon.position.set(i * 0.045, -0.3, 0.02);
    talon.rotation.set(0.2, Math.PI / 2, i * 0.18);
    talon.userData.outline = true;
    g.add(talon);
  }
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), glowMat(0xff2244, 0.35));
  shell.scale.set(1, 1.8, 1);
  shell.position.y = -0.2;
  g.add(shell);
  return g;
}

// Machado do Mutilador: cabo de madeira marrom e lâmina vermelha levemente triangular
export function mutilatorAxe() {
  // o modelo do Blender (tools/blender/npc_aguiar_axe.py, a partir da arte oficial): lâmina vermelha curva com o fio
  // gasto, olho e contrapeso de ferro, cabo com a empunhadura de couro, a corda amarrada e o sangue escorrendo
  const m = buildNpcModel('aguiar_axe', { outline: 0.006, noOutline: ['blood', 'rope', 'grip', 'edge'] });
  if (m) return m.root;
  const g = new THREE.Group();
  const handle = part(new THREE.CylinderGeometry(0.022, 0.028, 0.72, 8), 0x6a4428);
  handle.position.y = -0.22;
  g.add(handle);
  const grip = part(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), 0x2a1a10, { outline: false });
  grip.position.y = 0.06;
  g.add(grip);
  // cabeça: lâmina vermelha (cânone) desenhada no plano XY e girada para que o FIO aponte para a frente do golpe
  // (o machado pende da mão para -Y; com -π/2 o fio ficava virado para as costas do Aguiar)
  const head = new THREE.Group();
  head.rotation.y = Math.PI / 2;
  head.position.y = -0.5;
  g.add(head);
  const shape = new THREE.Shape();
  shape.moveTo(0.02, 0.06);
  shape.lineTo(0.17, 0.12);
  shape.quadraticCurveTo(0.215, 0, 0.17, -0.12);
  shape.lineTo(0.02, -0.06);
  shape.lineTo(0.02, 0.06);
  const blade = part(extrude(shape, 0.016), 0xb01818, { mat: toon(0xb01818, { emissive: 0x200000 }) });
  head.add(blade);
  // fio de aço: faixa curva que segue o gume e encosta na lâmina (antes era uma caixa solta do outro lado)
  const bit = new THREE.Shape();
  bit.moveTo(0.17, 0.12);
  bit.quadraticCurveTo(0.215, 0, 0.17, -0.12);
  bit.lineTo(0.205, -0.135);
  bit.quadraticCurveTo(0.255, 0, 0.205, 0.135);
  bit.lineTo(0.17, 0.12);
  const edge = part(extrude(bit, 0.01), 0xc8c4c0, { mat: toon(0xc8c4c0) });
  head.add(edge);
  // olho de ferro que prende a lâmina no cabo + contrapeso atrás
  const eye = part(new THREE.BoxGeometry(0.07, 0.15, 0.06), 0x2e2a2a);
  head.add(eye);
  const poll = part(new THREE.BoxGeometry(0.05, 0.08, 0.05), 0x2e2a2a);
  poll.position.x = -0.05;
  head.add(poll);
  // manchas de sangue escuro na lâmina
  for (const [x, y, r] of [[0.1, 0.03, 0.022], [0.14, -0.06, 0.016], [0.07, -0.03, 0.012]]) {
    for (const sz of [1, -1]) {
      const spot = part(new THREE.CircleGeometry(r, 8), 0x4a0408, { outline: false });
      spot.position.set(x, y, sz * 0.0125);
      if (sz < 0) spot.rotation.y = Math.PI;
      head.add(spot);
    }
  }
  return g;
}

// A Antena (Labirinto): cabo de ferro enrolado em arame, parabólica no topo e varetas espetadas.
// Empunhada no meio do cabo: a parabólica fica para cima/frente (-Y é a ponta de baixo, a "lança").
export function antenna() {
  const g = new THREE.Group();
  const iron = 0x4a4a4e;
  const pole = part(new THREE.CylinderGeometry(0.022, 0.026, 2.0, 8), iron);
  pole.position.y = -0.1;
  g.add(pole);
  // arame enrolado no cabo
  for (let i = 0; i < 14; i++) {
    const r = part(new THREE.TorusGeometry(0.028, 0.006, 4, 10), 0x6a6a70, { outline: false });
    r.rotation.x = Math.PI / 2 + 0.3;
    r.position.y = -0.7 + i * 0.09;
    g.add(r);
  }
  const head = new THREE.Group();
  head.position.y = -1.0; // na pose de luta o -Y do soquete aponta para cima: a parabólica fica no alto
  const dish = part(new THREE.SphereGeometry(0.21, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), 0x9a9a98, { mat: toon(0x9a9a98, { side: THREE.DoubleSide }) });
  dish.rotation.x = Math.PI * 1.4;
  dish.position.z = 0.08;
  head.add(dish);
  const feed = part(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 5), iron);
  feed.rotation.x = Math.PI / 2;
  feed.position.z = 0.24;
  head.add(feed);
  // varetas espetadas em volta (como raios)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const rod = part(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 4), 0x5a5a60, { outline: false });
    rod.position.set(Math.cos(a) * 0.12, 0.12, Math.sin(a) * 0.12);
    rod.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
    head.add(rod);
  }
  g.add(head);
  // ponta de baixo (lança)
  const tip = part(new THREE.ConeGeometry(0.035, 0.22, 6), 0x6a6a70);
  tip.position.y = 0.9; // ponta de lança na outra extremidade
  g.add(tip);
  return g;
}

// Taco de baseball do Xande: madeira, fita na empunhadura, arame farpado e corrente até o braço
export function barbedBat() {
  // o modelo do Blender (tools/blender/npc_xande_bat.py): madeira, fita, arame farpado com as farpas, pregos e a corrente
  const m = buildNpcModel('xande_bat', { outline: 0.006, noOutline: ['tape', 'wire', 'nail'] });
  if (m) return m.root;
  const g = new THREE.Group();
  const wood = part(new THREE.CylinderGeometry(0.052, 0.024, 0.86, 10), 0x7a4a26);
  wood.position.y = -0.38;
  g.add(wood);
  const tape = part(new THREE.CylinderGeometry(0.027, 0.027, 0.22, 8), 0xd8d4c8);
  tape.position.y = 0.06;
  g.add(tape);
  for (let i = 0; i < 9; i++) {
    const w = part(new THREE.TorusGeometry(0.045 - i * 0.002, 0.005, 4, 10), 0x9a9aa0, { outline: false });
    w.rotation.x = Math.PI / 2 + (i % 2 ? 0.4 : -0.4);
    w.position.y = -0.7 + i * 0.065;
    g.add(w);
    // farpas
    const sp = part(new THREE.ConeGeometry(0.008, 0.035, 3), 0x9a9aa0, { outline: false });
    sp.position.set(Math.cos(i * 2.1) * 0.05, -0.7 + i * 0.065, Math.sin(i * 2.1) * 0.05);
    sp.rotation.z = Math.cos(i * 2.1) * -1.4;
    g.add(sp);
  }
  return g;
}

// LEONORA (Lírio): marreta de madeira enorme. Cabeça em forma de tambor (eixo em Z: as faces batem para a
// frente/trás do golpe) feita de tábuas, cintas de ferro com espinhos curtos de METAL cravados, a PATA dourada nas
// duas faces e um tufo de pelo branco no encaixe (a arte da wiki). Cabo comprido com faixa preta enrolada,
// empunhadura de couro e colar de ferro. Feita para parecer pesada.
export function leonora() {
  // o modelo do Blender (tools/blender/npc_leonora.py, pela arte oficial): o tambor com a pata dourada, as cintas de ferro
  // com os cravos, o tufo de pelo e o cabo com as faixas pretas. O de baixo (em código) fica de reserva.
  const m = buildNpcModel('leonora', { outline: 0.006, noOutline: ['fur', 'paw', 'wrap'] });
  if (m) return m.root;
  const g = new THREE.Group();
  const woodDark = 0x6a4224;
  const woodHead = 0x8a5a32;
  const iron = 0x3a3a40;
  // cabo: da ponta de baixo (pomo, +Y) até a cabeça (-Y)
  const handle = part(new THREE.CylinderGeometry(0.03, 0.036, 1.06, 10), woodDark);
  handle.position.y = -0.33;
  g.add(handle);
  const grip = part(new THREE.CylinderGeometry(0.038, 0.038, 0.3, 10), 0x3e2614);
  grip.position.y = 0.02;
  g.add(grip);
  for (let i = 0; i < 6; i++) {
    const wrapRing = part(new THREE.TorusGeometry(0.039, 0.005, 4, 10), 0x2a180a, { outline: false });
    wrapRing.rotation.x = Math.PI / 2 + 0.35;
    wrapRing.position.y = -0.1 + i * 0.05;
    g.add(wrapRing);
  }
  // faixa preta enrolada no meio do cabo (a arte)
  for (let i = 0; i < 8; i++) {
    const w2 = part(new THREE.TorusGeometry(0.035, 0.007, 4, 10), 0x141214, { outline: false });
    w2.rotation.x = Math.PI / 2 + (i % 2 ? 0.3 : -0.3);
    w2.position.y = -0.42 + i * 0.035;
    g.add(w2);
  }
  const pommel = part(new THREE.CylinderGeometry(0.045, 0.04, 0.05, 10), iron);
  pommel.position.y = 0.2;
  g.add(pommel);
  const collar = part(new THREE.CylinderGeometry(0.046, 0.04, 0.12, 10), iron);
  collar.position.y = -0.72;
  g.add(collar);
  // cabeça (tambor)
  const head = new THREE.Group();
  head.position.y = -0.88;
  g.add(head);
  const R = 0.17;
  const L = 0.46;
  const drum = part(new THREE.CylinderGeometry(R, R, L, 18), woodHead);
  drum.rotation.x = Math.PI / 2; // eixo do tambor em Z
  head.add(drum);
  // anéis da madeira nas faces (discos um pouco mais escuros)
  for (const z of [L / 2 + 0.002, -L / 2 - 0.002]) {
    const face = part(new THREE.CircleGeometry(R * 0.96, 18), 0x7a4c28, { outline: false });
    face.position.z = z;
    if (z < 0) face.rotation.y = Math.PI;
    head.add(face);
    for (const rr of [0.11, 0.06]) {
      const ring = part(new THREE.RingGeometry(rr, rr + 0.006, 18), 0x5a361a, { outline: false });
      ring.position.z = z + Math.sign(z) * 0.001;
      if (z < 0) ring.rotation.y = Math.PI;
      head.add(ring);
    }
  }
  // cintas de ferro nas bordas
  for (const z of [L / 2 - 0.03, -L / 2 + 0.03]) {
    const band = part(new THREE.TorusGeometry(R + 0.004, 0.014, 6, 22), iron);
    band.position.z = z;
    head.add(band);
  }
  // tábuas do barril (frisos escuros ao longo do comprimento)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const plank = part(new THREE.BoxGeometry(0.006, 0.006, L - 0.07), 0x4a2c14, { outline: false });
    plank.position.set(Math.cos(a) * (R + 0.001), Math.sin(a) * (R + 0.001), 0);
    head.add(plank);
  }
  // espinhos CURTOS de metal cravados nas duas cintas (a arte da wiki)
  for (const z of [L / 2 - 0.03, -L / 2 + 0.03]) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const len = 0.055;
      const spike = part(new THREE.ConeGeometry(0.013, len, 5), 0xc8c8cc, { mat: toon(0xc8c8cc, { emissive: 0x18181c }) });
      spike.position.set(Math.cos(a) * (R + 0.012 + len / 2), Math.sin(a) * (R + 0.012 + len / 2), z);
      spike.rotation.z = a - Math.PI / 2;
      head.add(spike);
    }
  }
  // tufo de pelo branco no encaixe do cabo
  const tuft = part(new THREE.SphereGeometry(0.055, 10, 8), 0xe8e4dc);
  tuft.scale.set(1.1, 0.7, 1.1);
  tuft.position.y = R + 0.02;
  head.add(tuft);
  // PATA dourada nas duas faces: almofada + 4 dedos
  for (const sz of [1, -1]) {
    const paw = new THREE.Group();
    paw.position.z = sz * (L / 2 + 0.012);
    if (sz < 0) paw.rotation.y = Math.PI;
    const pad = part(new THREE.SphereGeometry(0.055, 12, 8), 0xd0a640, { mat: toon(0xd0a640, { emissive: 0x2a1a00 }) });
    pad.scale.set(1.15, 0.9, 0.25);
    pad.position.y = -0.025;
    paw.add(pad);
    for (const [x, y] of [[-0.062, 0.035], [-0.024, 0.07], [0.024, 0.07], [0.062, 0.035]]) {
      const toe = part(new THREE.SphereGeometry(0.024, 10, 6), 0xd0a640, { mat: toon(0xd0a640, { emissive: 0x2a1a00 }) });
      toe.scale.set(0.9, 1.15, 0.3);
      toe.position.set(x, y, 0);
      paw.add(toe);
    }
    head.add(paw);
  }
  g.userData.head = head; // ponto de impacto (poeira/faíscas) e onde a maldição de Sangue se enrosca
  return g;
}

// METRALHADORA DO MORATO (arte "Metralhadora de Morato em Sinais do Outro Lado"): cano longo com o tubo de gás por
// baixo, a alça de transporte, o BIPÉ dobrado e a FITA DE MUNIÇÃO dourada pendurada. Mesma orientação do m4 (cano
// para -Y a partir da mão)
export function machineGun() {
  const g = new THREE.Group();
  const dark = 0x2a2c30, steel = 0x4a4d54;
  const recv = part(new THREE.BoxGeometry(0.075, 0.36, 0.11), dark);
  recv.position.y = -0.06;
  g.add(recv);
  const stock = part(new THREE.BoxGeometry(0.06, 0.24, 0.09), dark);
  stock.position.set(0, 0.22, -0.01);
  g.add(stock);
  const barrel = part(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 8), steel);
  barrel.position.y = -0.52;
  g.add(barrel);
  for (let i = 0; i < 4; i++) {
    const ring = part(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 8), dark);
    ring.position.y = -0.3 - i * 0.1;
    g.add(ring);
  }
  const gas = part(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), steel);
  gas.position.set(0, -0.42, -0.04);
  g.add(gas);
  const handle = part(new THREE.BoxGeometry(0.02, 0.12, 0.05), dark);
  handle.position.set(0, -0.12, 0.085);
  g.add(handle);
  for (const s of [1, -1]) {
    const leg = part(new THREE.CylinderGeometry(0.007, 0.007, 0.26, 5), steel);
    leg.position.set(0.03 * s, -0.68, -0.06);
    leg.rotation.x = -0.15;
    g.add(leg);
  }
  const brass = 0xc8a040;
  for (let i = 0; i < 7; i++) {
    const round = part(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 5), brass);
    round.rotation.z = Math.PI / 2;
    round.position.set(0.05, -0.04 + i * 0.012, -0.08 - i * 0.022);
    g.add(round);
  }
  const muzzle = new THREE.Object3D();
  muzzle.position.y = -0.86;
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// SUBMETRALHADORA DA DARA (wiki "Dara Alice Venturini", Arsenal: "submetralhadora personalizada de cor vermelha e azul,
// com um chaveiro de um emoji sorrindo"): compacta, corpo vermelho com guarda-mão e coronha azuis, o carregador na
// frente do cabo e o CHAVEIRO de carinha amarela pendurado atrás. Mesma orientação do m4 (cano para -Y a partir da mão;
// +Z é o alto da arma)
export function daraSmg() {
  const g = new THREE.Group();
  const red = 0xc8282e, blue = 0x2a5ad0, dark = 0x1c1c20;
  const recv = part(new THREE.BoxGeometry(0.05, 0.26, 0.065), red);
  recv.position.set(0, -0.07, 0.045);
  g.add(recv);
  const guard = part(new THREE.BoxGeometry(0.056, 0.12, 0.045), blue);
  guard.position.set(0, -0.16, 0.035);
  g.add(guard);
  const stock = part(new THREE.BoxGeometry(0.03, 0.13, 0.05), blue);
  stock.position.set(0, 0.12, 0.04);
  g.add(stock);
  const barrel = part(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), dark);
  barrel.position.set(0, -0.26, 0.05);
  g.add(barrel);
  const grip = part(new THREE.BoxGeometry(0.034, 0.045, 0.085), dark);
  grip.position.set(0, 0.01, -0.02);
  grip.rotation.x = -0.25;
  g.add(grip);
  const mag = part(new THREE.BoxGeometry(0.028, 0.035, 0.13), dark);
  mag.position.set(0, -0.1, -0.04);
  mag.rotation.x = 0.2;
  g.add(mag);
  // o chaveiro: argola, corrente curta e a carinha sorrindo (olhos e sorriso pretos virados para fora)
  const ring = part(new THREE.TorusGeometry(0.012, 0.003, 5, 10), 0xb8b8c0, { outline: false });
  ring.position.set(0.03, 0.04, 0.05);
  ring.rotation.y = Math.PI / 2;
  g.add(ring);
  const face = part(new THREE.SphereGeometry(0.02, 12, 8), 0xffd21a);
  face.position.set(0.036, 0.05, 0.012);
  g.add(face);
  const ink = toon(0x111111);
  for (const s of [1, -1]) {
    const eye = part(new THREE.SphereGeometry(0.0035, 6, 4), 0x111111, { outline: false, mat: ink });
    eye.position.set(0.019, 0.006 * s, 0.006);
    face.add(eye);
  }
  const smile = part(new THREE.TorusGeometry(0.009, 0.0022, 4, 10, Math.PI), 0x111111, { outline: false, mat: ink });
  smile.position.set(0.0185, 0, -0.002);
  smile.rotation.set(Math.PI, Math.PI / 2, 0);
  face.add(smile);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.32, 0.05);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// MAC-10 DO CHICO (wiki "Francisco Albuquerque", Arsenal: "submetralhadora do modelo Mac 10 com um detalhe vermelho na
// parte superior e dois fios coloridos ligando ela ao Chico"): a caixa preta curta, o carregador dentro do cabo, a alça
// na frente e a faixa VERMELHA em cima. Os fios saem de userData.wire (props.js liga ao corpo). Orientação do m4
export function mac10() {
  const g = new THREE.Group();
  const dark = 0x1c1c20, steel = 0x3a3d44;
  const recv = part(new THREE.BoxGeometry(0.05, 0.2, 0.075), dark);
  recv.position.set(0, -0.06, 0.04);
  g.add(recv);
  const top = part(new THREE.BoxGeometry(0.052, 0.13, 0.012), 0xd02828);
  top.position.set(0, -0.06, 0.082);
  g.add(top);
  const barrel = part(new THREE.CylinderGeometry(0.011, 0.011, 0.07, 8), steel);
  barrel.position.set(0, -0.19, 0.05);
  g.add(barrel);
  const grip = part(new THREE.BoxGeometry(0.032, 0.04, 0.15), dark);
  grip.position.set(0, 0.0, -0.06);
  g.add(grip);
  const strap = part(new THREE.TorusGeometry(0.018, 0.004, 4, 8), steel, { outline: false });
  strap.position.set(0, -0.15, 0.0);
  strap.rotation.y = Math.PI / 2;
  g.add(strap);
  const stock = part(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 5), steel);
  stock.position.set(0, 0.1, 0.06);
  g.add(stock);
  const wire = new THREE.Object3D();
  wire.position.set(0, 0.04, 0.04);
  g.add(wire);
  g.userData.wire = wire;
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.23, 0.05);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// PEÇA DE ARMA recortada de lado: pts = [frente, cima] ou [frente, cima, controle, controle] (curva); depth no eixo X. Com chanfro
export function perfil(g, pts, depth, mat, outline = true, furo = null) {
  const risca = (s, l) => { l.forEach(([f, u, cf, cu], k) => (k ? (cf == null ? s.lineTo(f, u) : s.quadraticCurveTo(cf, cu, f, u)) : s.moveTo(f, u))); return s; };
  const s = risca(new THREE.Shape(), pts);
  if (furo) s.holes.push(risca(new THREE.Path(), furo));
  const geo = extrude(s, depth);
  geo.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
  const m = part(geo, 0, { mat, outline });
  g.add(m);
  return m;
}

// MAGNUM: revólver grande (o .38 da Kemi) de cano longo, preto com cabo de madeira
export function magnum({ steel = 0x33353c, wood = 0x5a3a22, engraved = false, scale = 1.15 } = {}) {
  const g = new THREE.Group();
  const metal = toon(steel, { emissive: 0x08080a });
  const dark = toon(0x17171b);
  const at = (m, x, f, u) => { m.position.set(x, -f, u); g.add(m); return m; }; // f = para a frente do cano, u = para cima
  const lado = (pts, depth, mat, outline) => perfil(g, pts, depth, mat, outline);
  const tubo = (r0, r1, len, f, u, mat, seg = 12) => at(part(new THREE.CylinderGeometry(r0, r1, len, seg), 0, { mat }), 0, f, u);
  // o cabo de madeira: desce para trás, com a barriga e o pé largo
  lado([[0.012, 0.03], [-0.03, 0.036, -0.012, 0.05], [-0.058, -0.066, -0.026, -0.012], [-0.022, -0.08, -0.05, -0.086], [0.004, -0.02, -0.02, -0.036], [0.012, 0.03, 0.004, 0.004]], 0.022, toon(wood));
  // a armação: escudo do recuo, a ponte por cima do tambor e a parte de baixo
  lado([[-0.028, 0.034], [-0.012, 0.074, -0.026, 0.066], [0.09, 0.078], [0.094, 0.018], [0.02, 0.004], [0, 0.014]], 0.016, metal);
  tubo(0.0245, 0.0245, 0.052, 0.055, 0.044, metal, 14); // o tambor
  for (let i = 0; i < 6; i++) { // as seis caneluras e as seis câmaras
    const a = (i + 0.5) / 6 * Math.PI * 2;
    at(part(new THREE.CylinderGeometry(0.0062, 0.0062, 0.036, 6), 0, { mat: dark, outline: false }), Math.cos(a) * 0.0225, 0.064, 0.044 + Math.sin(a) * 0.0225);
  }
  tubo(0.0125, 0.0135, 0.165, 0.172, 0.058, metal); // o cano, a vareta por baixo e a fita ventilada por cima
  tubo(0.0085, 0.0095, 0.14, 0.158, 0.037, metal, 9);
  at(part(new THREE.BoxGeometry(0.009, 0.162, 0.008), 0, { mat: metal, outline: false }), 0, 0.17, 0.074);
  for (let i = 0; i < 4; i++) at(part(new THREE.BoxGeometry(0.0098, 0.02, 0.0036), 0, { mat: dark, outline: false }), 0, 0.118 + i * 0.034, 0.0725);
  lado([[0.226, 0.076], [0.248, 0.092, 0.244, 0.09], [0.252, 0.076]], 0.004, dark, false); // a massa de mira
  tubo(0.0082, 0.0082, 0.004, 0.2555, 0.058, dark, 10);
  const guarda = part(new THREE.TorusGeometry(0.0245, 0.0036, 6, 22), 0, { mat: metal });
  guarda.rotation.y = Math.PI / 2;
  at(guarda, 0, 0.034, -0.01);
  lado([[0.03, 0.008], [0.036, -0.02, 0.026, -0.008], [0.031, -0.021], [0.023, 0.008, 0.021, -0.008]], 0.005, metal, false); // o gatilho
  lado([[-0.014, 0.05], [-0.034, 0.088, -0.02, 0.078], [-0.04, 0.082], [-0.03, 0.052, -0.03, 0.066]], 0.008, dark); // o cão
  if (engraved) for (const x of [-0.0125, 0.0125]) for (const [f, u, r, a] of [[0.004, 0.036, 0.011, 4.6], [0.022, 0.022, 0.008, 5], [0.108, 0.052, 0.0075, 4.2], [0.13, 0.05, 0.006, 4.8], [0.15, 0.052, 0.0055, 4.4]]) { // os arabescos gravados
    const v = part(new THREE.TorusGeometry(r, 0.0011, 4, 16, a), 0x3c4149, { outline: false });
    v.rotation.set(f * 40, Math.PI / 2, 0, 'YXZ');
    at(v, x * (f > 0.1 ? 1.06 : 1.06), f, u);
  }
  const muzzle = new THREE.Object3D();
  at(muzzle, 0, 0.262, 0.058);
  g.userData.muzzle = muzzle;
  g.scale.setScalar(scale);
  return g;
}

// ESPADA CONSUMIDORA (Ferreiro): lâmina enorme e larga, cabo vermelho com pedras pretas; arma amaldiçoada.
// Empunhada no cabo (origem); a lâmina segue para -Y, o fio virado para +Z.
export function espadaConsumidora() {
  const g = new THREE.Group();
  const handle = part(new THREE.CylinderGeometry(0.03, 0.032, 0.38, 10), 0x8a1418);
  handle.position.y = 0.06;
  g.add(handle);
  for (const y of [0.18, 0.1, 0.02, -0.06]) {
    const stone = part(new THREE.OctahedronGeometry(0.022), 0x0a0a0c, { mat: toon(0x0a0a0c, { emissive: 0x150818 }) });
    stone.position.set(0, y, 0.03);
    g.add(stone);
  }
  const pommel = part(new THREE.SphereGeometry(0.04, 10, 8), 0x2a2a2e);
  pommel.position.y = 0.27;
  g.add(pommel);
  const guard = part(new THREE.BoxGeometry(0.06, 0.05, 0.32), 0x3a3a40);
  guard.position.y = -0.14;
  g.add(guard);
  const shape = new THREE.Shape();
  shape.moveTo(-0.09, 0);
  shape.lineTo(-0.1, -1.05);
  shape.lineTo(0, -1.3);
  shape.lineTo(0.1, -1.05);
  shape.lineTo(0.09, 0);
  shape.lineTo(-0.09, 0);
  const blade = part(extrude(shape, 0.022), 0x8a8c94, { mat: toon(0x8a8c94) });
  blade.rotation.y = -Math.PI / 2; // fio para a frente (+Z)
  blade.position.y = -0.16;
  g.add(blade);
  // sulco escuro no meio da lâmina
  const fuller = part(new THREE.BoxGeometry(0.03, 0.85, 0.03), 0x3a3a42, { outline: false });
  fuller.position.set(0, -0.62, 0);
  g.add(fuller);
  return g;
}

// FACA PREDADORA (Juan): faca bonita com a lâmina toda em ondas (como um kris), cabo escuro com anel de metal.
export function facaPredadora() {
  const g = new THREE.Group();
  const grip = part(new THREE.CylinderGeometry(0.02, 0.022, 0.12, 8), 0x2a1a1a);
  grip.position.y = 0.04;
  g.add(grip);
  const ring = part(new THREE.TorusGeometry(0.024, 0.006, 5, 10), 0xb8b8c0, { outline: false });
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.02;
  g.add(ring);
  // lâmina ondulada: contorno senoidal
  const s = new THREE.Shape();
  const len = 0.3;
  const N = 24; // o teclado comprido, com muitas teclas (a arte)
  s.moveTo(-0.022, 0);
  for (let i = 1; i <= N; i++) { const t = i / N; s.lineTo(-0.022 * (1 - t * 0.85) + Math.sin(t * Math.PI * 5) * 0.01, -len * t); }
  for (let i = N; i >= 0; i--) { const t = i / N; s.lineTo(0.022 * (1 - t * 0.85) + Math.sin(t * Math.PI * 5) * 0.01, -len * t); }
  const blade = part(extrude(s, 0.006), 0xc8c8d0, { mat: toon(0xc8c8d0) });
  blade.rotation.y = -Math.PI / 2;
  blade.position.y = -0.03;
  g.add(blade);
  return g;
}

// Skate Caótico (na mão esquerda do Xande)
export function chaosSkate() {
  // o modelo do Blender (tools/blender/npc_xande_skate.py, a partir da arte oficial): guardas de metal, lâminas, rodas
  // vermelhas com espinhos dourados, a alça do escudo, "OCULTO" no shape e as runas verdes
  const m = buildNpcModel('xande_skate', { outline: 0.006, noOutline: ['rune', 'ink', 'rivet', 'spike'] });
  if (m) { m.root.userData.fromGlb = true; return m.root; }
  const g = new THREE.Group();
  const deck = part(new THREE.BoxGeometry(0.03, 0.78, 0.22), 0xe8bc22);
  deck.position.y = -0.3;
  g.add(deck);
  for (const y of [-0.04, -0.56]) for (const z of [-0.08, 0.08]) {
    const wh = part(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 8), 0x3a3a3a);
    wh.rotation.z = Math.PI / 2;
    wh.position.set(-0.045, y, z);
    g.add(wh);
    const spike = part(new THREE.ConeGeometry(0.012, 0.05, 4), 0xb8b8c0, { outline: false });
    spike.rotation.z = Math.PI / 2;
    spike.position.set(-0.085, y, z);
    g.add(spike);
  }
  const sig = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.62), glowMat(0x5aff6a, 0.4));
  sig.rotation.y = -Math.PI / 2;
  sig.position.set(-0.017, -0.3, 0);
  g.add(sig);
  return g;
}

// Escopeta calibre 12 da Erin (com um desenho na lateral)
export function shotgun() {
  const g = new THREE.Group();
  const stock = part(new THREE.BoxGeometry(0.05, 0.3, 0.1), 0x5a3a24);
  stock.position.set(0, 0.22, -0.02);
  g.add(stock);
  const body = part(new THREE.BoxGeometry(0.055, 0.22, 0.08), 0x232326);
  body.position.y = -0.04;
  g.add(body);
  const sticker = part(new THREE.PlaneGeometry(0.12, 0.05), 0xff3050, { outline: false });
  sticker.position.set(0.029, -0.04, 0);
  sticker.rotation.y = Math.PI / 2;
  g.add(sticker);
  const barrel = part(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 8), 0x1c1c1e);
  barrel.position.set(0, -0.42, 0.015);
  g.add(barrel);
  const pump = part(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), 0x5a3a24);
  pump.position.set(0, -0.3, -0.02);
  g.add(pump);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.72, 0.015);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// Granada de mão (a que aparece na mão antes de arremessar)
export function handGrenade(color = 0xff3050) {
  const g = new THREE.Group();
  const body = part(new THREE.SphereGeometry(0.07, 10, 8), 0x3a4a2a);
  body.scale.set(1, 1.2, 1);
  body.position.y = -0.08;
  g.add(body);
  const band = part(new THREE.TorusGeometry(0.07, 0.014, 6, 12), color, { outline: false });
  band.rotation.x = Math.PI / 2;
  band.position.y = -0.08;
  g.add(band);
  const cap = part(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8), 0x8a8a90);
  cap.position.y = 0.0;
  g.add(cap);
  return g;
}

// Faixas (bandagens) enroladas em um membro: anéis claros + pontas soltas
export function wraps(len, radius, color = 0xd9d4c8, loose = true) {
  const g = new THREE.Group();
  const mat = toon(color);
  const n = Math.round(len / 0.035);
  for (let i = 0; i < n; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.012, 4, 12), mat);
    r.rotation.x = Math.PI / 2 + (i % 2 ? 0.18 : -0.18);
    r.position.y = -i * 0.035;
    g.add(r);
  }
  if (loose) {
    for (const dx of [-0.02, 0.025]) {
      const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.025, 0.22), new THREE.MeshToonMaterial({ color, side: THREE.DoubleSide }));
      tail.position.set(dx, -len - 0.08, -radius);
      tail.rotation.x = 0.15;
      g.add(tail);
    }
  }
  return g;
}

// MACHADO LANCINANTE (Balu): cabo longo de metal escuro com tiras de couro bege, pomo em CABEÇA DE PANTERA e uma
// lâmina larga de um lado só, ornamentada com saliências feitas à mão, com um esporão atrás. Duas mãos, mesma pegada
// da Leonora (pomo em +Y, cabeça em −Y; o fio aponta para a frente do golpe).
export function baluAxe() {
  const g = new THREE.Group();
  const iron = toon(0x2a2a30);
  const steel = toon(0xc4c4ca);
  const handle = part(new THREE.CylinderGeometry(0.026, 0.032, 1.08, 10), 0x4a3424); // cabo de madeira escura
  handle.position.y = -0.33;
  g.add(handle);
  // faixas de pano enroladas em espiral no cabo (empunhadura de cima e perto da cabeça), como na referência
  for (const [y0, len] of [[0.16, 0.5], [-0.58, 0.16]]) {
    const pts = [];
    const turns = len / 0.026; // faixa larga e apertada: as voltas quase se encostam
    for (let i = 0; i <= 120; i++) { const t = i / 120; const a = t * turns * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * 0.03, y0 - t * len, Math.sin(a) * 0.03)); }
    g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.012, 5, false), 0xb8ae98, { outline: false }));
  }
  // pomo: cabeça de pantera (focinho, orelhas, olhos) em metal escuro
  const panther = new THREE.Group();
  panther.position.y = 0.25;
  g.add(panther);
  const skull = part(new THREE.SphereGeometry(0.05, 12, 10), 0x1e1e24, { mat: iron });
  skull.scale.set(1, 0.9, 1.15);
  panther.add(skull);
  const snout = part(new THREE.SphereGeometry(0.03, 10, 8), 0x1e1e24, { mat: iron });
  snout.position.set(0, -0.012, 0.045);
  panther.add(snout);
  for (const s of [-1, 1]) {
    const ear = part(new THREE.ConeGeometry(0.016, 0.035, 5), 0x1e1e24, { mat: iron });
    ear.position.set(s * 0.03, 0.045, -0.005);
    panther.add(ear);
    const eyeL = part(new THREE.SphereGeometry(0.007, 6, 4), 0xd8b040, { outline: false, mat: glowMat(0xd8b040, 0.9) });
    eyeL.position.set(s * 0.02, 0.012, 0.045);
    panther.add(eyeL);
  }
  // cabeça do machado (referência do usuário): lâmina GRANDE de um lado só, em barba (desce mais do que sobe), fio
  // largo e curvo em aço claro, miolo mais escuro com uma fileira de furos e gravações, ponta-lança no alto e um
  // gancho curvo atrás
  const head = new THREE.Group();
  head.rotation.y = Math.PI / 2;
  head.position.y = -0.8;
  g.add(head);
  const dark = toon(0x6e6e78);
  const outer = new THREE.Shape(); // contorno inteiro (aço claro do fio)
  outer.moveTo(0.03, 0.08);
  outer.lineTo(0.12, 0.12);
  outer.quadraticCurveTo(0.2, 0.2, 0.31, 0.22);
  outer.quadraticCurveTo(0.39, 0.02, 0.33, -0.26);
  outer.quadraticCurveTo(0.22, -0.3, 0.13, -0.17);
  outer.lineTo(0.03, -0.09);
  outer.lineTo(0.03, 0.08);
  head.add(part(extrude(outer, 0.018), 0xc8ccd2, { mat: steel }));
  const inner = new THREE.Shape(); // miolo escuro (por cima, nos dois lados)
  inner.moveTo(0.03, 0.07);
  inner.lineTo(0.12, 0.1);
  inner.quadraticCurveTo(0.18, 0.15, 0.25, 0.15);
  inner.quadraticCurveTo(0.3, 0.0, 0.26, -0.19);
  inner.quadraticCurveTo(0.19, -0.22, 0.12, -0.14);
  inner.lineTo(0.03, -0.08);
  inner.lineTo(0.03, 0.07);
  const innerM = part(extrude(inner, 0.024), 0x6e6e78, { mat: dark, outline: false });
  head.add(innerM);
  // fileira de furos e as gravações
  for (const [x, y] of [[0.09, 0.05], [0.13, 0.02], [0.17, -0.02], [0.21, -0.07], [0.13, -0.09]]) {
    for (const sz of [1, -1]) {
      const hole = part(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 10), 0x16161a, { outline: false });
      hole.rotation.x = Math.PI / 2;
      hole.position.set(x, y, sz * 0.0135);
      head.add(hole);
    }
  }
  for (const sz of [1, -1]) {
    const eng = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.06, 0.09, sz * 0.0135), new THREE.Vector3(0.18, 0.12, sz * 0.0135), new THREE.Vector3(0.26, 0.0, sz * 0.0135), new THREE.Vector3(0.22, -0.18, sz * 0.0135),
    ]), 16, 0.003, 4, false), toon(0x2a2a30));
    head.add(eng);
  }
  // olho de ferro (onde o cabo passa), ponta-lança no alto e gancho curvo atrás
  head.add(part(new THREE.BoxGeometry(0.08, 0.2, 0.07), 0x2a2a30, { mat: iron }));
  const spike = part(new THREE.ConeGeometry(0.022, 0.16, 6), 0xc8ccd2, { mat: steel });
  spike.position.y = 0.17;
  head.add(spike);
  const hook = new THREE.Shape();
  hook.moveTo(-0.03, 0.05);
  hook.quadraticCurveTo(-0.12, 0.06, -0.17, -0.02);
  hook.quadraticCurveTo(-0.11, 0.0, -0.03, -0.03);
  hook.lineTo(-0.03, 0.05);
  head.add(part(extrude(hook, 0.016), 0xc8ccd2, { mat: steel }));
  // veias vermelhas na lâmina (o Diabo amaldiçoou o machado): finas, coladas nos dois lados
  const veinMat = toon(0x8a0a14, { emissive: 0x3a0004 });
  for (const sz of [1, -1]) {
    for (let k = 0; k < 4; k++) {
      const pts = [];
      for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push(new THREE.Vector3(0.05 + t * 0.22, (k - 1.5) * 0.06 * (1 - t * 0.4) + Math.sin(t * 6 + k) * 0.012, sz * 0.0145)); }
      const vein = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.004, 4, false), veinMat);
      head.add(vein);
    }
  }
  return g;
}

// MACHADO DEMÔNIO (Balu): o pomo de pantera cravado no peito faz o sangue escorrer e, no lugar da lâmina, nasce uma
// MAÇA-ESTRELA de sangue (bola espinhosa vermelho-escura). Mesmo cabo; trocado com o machado pela habilidade.
export function demonMace() {
  const g = new THREE.Group();
  const mat = bloodMaterial();
  const handle = part(new THREE.CylinderGeometry(0.026, 0.032, 1.08, 10), 0x26262c, { mat: toon(0x2a2a30) });
  handle.position.y = -0.33;
  g.add(handle);
  const ball = new THREE.Group();
  ball.position.y = -0.96;
  g.add(ball);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), mat);
  core.userData.outline = true;
  ball.add(core);
  // espinhos em todas as direções (distribuição de Fibonacci na esfera)
  const n = 26;
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.399963;
    const dir = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    const len = 0.12 + (i % 3) * 0.04;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.03, len, 6), mat);
    spike.position.copy(dir).multiplyScalar(0.15 + len / 2);
    spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    ball.add(spike);
  }
  // sangue escorrendo pelo cabo
  for (let k = 0; k < 3; k++) {
    const drip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.004, 0.22 + k * 0.08, 6), mat);
    drip.position.set(Math.cos(k * 2.1) * 0.03, -0.72 + k * 0.05, Math.sin(k * 2.1) * 0.03);
    g.add(drip);
  }
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), glowMat(0xff1030, 0.16));
  glow.position.y = -0.96;
  g.add(glow);
  return g;
}

// Máscara de gás tecnológica (a da Produção do Anfitrião que a Erin adaptou e passou a usar no lugar dos óculos),
// no estilo da referência do usuário: borracha preta cobrindo dos olhos ao queixo, duas lentes redondas com aro que
// BRILHAM em verde, o filtro redondo na frente da boca, um cartucho grande na bochecha direita e tubos verdes
// brilhantes descendo do rosto até o peito. Presa no socket `mouth` (frente do rosto, eixo +z para fora, y para cima).
// CELESTINE — as MACHADINHAS (wiki "Celestine" → Arsenal: "duas pequenas machadinhas com detalhes talhados em azul...
// conectados por uma corrente"; a arte "Machados de Celestine em Calamidade"): o cabo escuro com o anel turquesa perto
// da lâmina, a LÂMINA turquesa em crescente com as pontas em espinho e os talhos azuis, e o elo onde a corrente prende no
// pomo. Convenção de arma: empunhadura na origem, a cabeça para −Y. userData.ring: de onde sai a corrente.
export function chainHatchet() {
  const g = new THREE.Group();
  // metal escuro (a wiki: "com detalhes talhados em azul" — o azul é dos talhos, não da lâmina)
  const teal = toon(0x5c666e, { emissive: 0x0a1418 });
  const carve = glowMat(0x5ad8ff, 0.9);
  const wood = 0x2a1e18;
  const handle = part(new THREE.CylinderGeometry(0.015, 0.018, 0.34, 8), wood);
  handle.position.y = -0.1;
  g.add(handle);
  // a faixa de couro na empunhadura
  for (let k = 0; k < 4; k++) {
    const w = part(new THREE.TorusGeometry(0.019, 0.004, 4, 10), 0x15100c);
    w.rotation.x = Math.PI / 2;
    w.position.y = 0.02 - k * 0.025;
    g.add(w);
  }
  // o anel turquesa perto da cabeça e o pomo com o elo da corrente
  const ring = part(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 10), 0, { mat: teal });
  ring.position.y = -0.24;
  g.add(ring);
  const pommel = part(new THREE.SphereGeometry(0.02, 8, 6), 0, { mat: teal });
  pommel.position.y = 0.075;
  g.add(pommel);
  const link = part(new THREE.TorusGeometry(0.016, 0.004, 4, 10), 0x3a3c40);
  link.position.y = 0.1;
  g.add(link);
  g.userData.ring = link;
  // a LÂMINA em crescente com as pontas (para a frente, +X), presa no topo do cabo
  const s = new THREE.Shape();
  s.moveTo(0, -0.22);
  s.quadraticCurveTo(0.07, -0.19, 0.12, -0.12); // ponta de cima
  s.lineTo(0.1, -0.2);
  s.quadraticCurveTo(0.15, -0.26, 0.13, -0.33); // o gume em arco
  s.lineTo(0.16, -0.4); // ponta de baixo
  s.quadraticCurveTo(0.07, -0.33, 0.0, -0.3);
  s.lineTo(-0.035, -0.32); // o espinho de trás
  s.lineTo(-0.01, -0.27);
  s.lineTo(-0.04, -0.22);
  s.lineTo(0, -0.22);
  const blade = part(extrude(s, 0.012), 0, { mat: teal });
  g.add(blade);
  // os talhos azuis acesos na lâmina
  const groove = new THREE.Shape();
  groove.moveTo(0.02, -0.25);
  groove.quadraticCurveTo(0.07, -0.24, 0.1, -0.27);
  groove.lineTo(0.1, -0.29);
  groove.quadraticCurveTo(0.07, -0.265, 0.02, -0.27);
  for (const z of [0.0085, -0.0085]) {
    const gr = new THREE.Mesh(new THREE.ShapeGeometry(groove), carve);
    gr.position.z = z;
    if (z < 0) gr.rotation.y = Math.PI, gr.position.x = 0.12;
    g.add(gr);
  }
  return g;
}

// A MÁSCARA DO DESESPERO (a Relíquia de Conhecimento — wiki "Relíquias da Calamidade"): branca, com TRÊS GRANDES SULCOS
// descendo dos olhos e da boca até a borda, a fenda em CORAÇÃO INVERTIDO no nariz (como uma caveira) e o Símbolo da
// Relíquia de Conhecimento cravado na testa. A Celestine a coloca na Transformação (a forma Celestine, a Magistrada).
let despairTex = null;
function despairTexture() {
  if (despairTex) return despairTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#f2efe8';
  x.fillRect(0, 0, 256, 256);
  // o mapa da meia-esfera: u = de um lado ao outro (centro = 128), v = de cima (0) para baixo
  x.fillStyle = '#0a0808';
  for (const s of [-1, 1]) {
    // os olhos: fendas fundas e o SULCO que desce dela até a borda
    x.beginPath(); x.ellipse(128 + s * 34, 112, 16, 9, s * 0.15, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.moveTo(128 + s * 26, 116); x.quadraticCurveTo(128 + s * 36, 180, 128 + s * 30, 256); x.lineTo(128 + s * 44, 256); x.quadraticCurveTo(128 + s * 46, 180, 128 + s * 42, 116); x.fill();
  }
  // a boca e o sulco do meio até a borda
  x.beginPath(); x.ellipse(128, 176, 18, 7, 0, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.moveTo(122, 178); x.lineTo(118, 256); x.lineTo(138, 256); x.lineTo(134, 178); x.fill();
  // a fenda de CORAÇÃO INVERTIDO no nariz
  x.beginPath(); x.moveTo(128, 128); x.bezierCurveTo(110, 136, 116, 156, 128, 150); x.bezierCurveTo(140, 156, 146, 136, 128, 128); x.fill();
  // o Símbolo da Relíquia de Conhecimento na testa (círculo duplo com o triângulo e os traços)
  x.strokeStyle = '#7a6a30';
  x.lineWidth = 3;
  x.beginPath(); x.arc(128, 62, 20, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(128, 62, 13, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.moveTo(128, 46); x.lineTo(142, 72); x.lineTo(114, 72); x.closePath(); x.stroke();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; x.beginPath(); x.moveTo(128 + Math.cos(a) * 20, 62 + Math.sin(a) * 20); x.lineTo(128 + Math.cos(a) * 27, 62 + Math.sin(a) * 27); x.stroke(); }
  despairTex = new THREE.CanvasTexture(c);
  despairTex.colorSpace = THREE.SRGBColorSpace;
  return despairTex;
}
export function despairMask() {
  const g = new THREE.Group();
  const mat = new THREE.MeshToonMaterial({ map: despairTexture(), color: 0xffffff });
  // a metade da frente (+z): com phi de 0 a π, o meio da textura (u = 0,5) cai bem na frente
  // ESCULPIDA pelo próprio desenho (2026-10-31): onde a textura é escura (os olhos, os três SULCOS, a boca e o coração
  // do nariz) a casca AFUNDA — o relevo nunca sai do lugar do desenho; a testa e as maçãs um pouco para fora
  const geo = new THREE.SphereGeometry(0.118, 64, 48, 0, Math.PI, 0, Math.PI);
  const img = despairTexture().image.getContext('2d').getImageData(0, 0, 256, 256).data;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const px = Math.min(255, Math.floor(uv.getX(i) * 256));
    const py = Math.min(255, Math.floor((1 - uv.getY(i)) * 256));
    const dark = 1 - img[(py * 256 + px) * 4] / 255;
    v.fromBufferAttribute(pos, i);
    const front = Math.max(0, v.z / 0.118);
    const k = 1 - 0.09 * dark * front + 0.03 * front * Math.exp(-((v.y - 0.06) ** 2) / 0.002);
    pos.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  geo.computeVertexNormals();
  const shell = new THREE.Mesh(geo, mat);
  shell.scale.set(1, 1.24, 0.82);
  shell.position.set(0, 0.03, -0.03);
  shell.userData.outline = true;
  g.add(shell);
  return g;
}

// GAIUS: a MAÇA de ferro de uma mão (wiki "Gaius" — Arsenal; a arte "Maça de Gaius em Calamidade"): uma maça de ABAS —
// cabo longo e escuro com o couro enrolado em DIAGONAL, um anel no colarinho, a cabeça prateada com 6 abas pontudas em
// forma de lâmina (o filete escuro no meio de cada uma), a ponta no topo e uma pontinha no pomo. Montada com a cabeça
// em +Y e virada no fim (holder), para seguir a convenção das armas de uma mão
export function ironMace() {
  const g = new THREE.Group();
  const steel = toon(0xb8bcc4);
  const dark = toon(0x2a2c34);
  const handle = part(new THREE.CylinderGeometry(0.015, 0.017, 0.46, 8), 0x1c1e26);
  handle.position.y = -0.03;
  g.add(handle);
  for (let k = 0; k < 11; k++) { // o couro enrolado em diagonal
    const w = part(new THREE.TorusGeometry(0.018, 0.0045, 4, 10), 0x34363e);
    w.rotation.set(Math.PI / 2, 0.38, 0);
    w.position.y = -0.24 + k * 0.034;
    g.add(w);
  }
  const pommel = part(new THREE.ConeGeometry(0.014, 0.04, 6), 0, { mat: steel });
  pommel.rotation.x = Math.PI;
  pommel.position.y = -0.28;
  g.add(pommel);
  const collar = part(new THREE.CylinderGeometry(0.022, 0.02, 0.02, 10), 0, { mat: steel });
  collar.position.y = 0.2;
  g.add(collar);
  const core = part(new THREE.CylinderGeometry(0.02, 0.022, 0.15, 6), 0, { mat: dark });
  core.position.y = 0.28;
  g.add(core);
  // a aba: losango alongado (mais larga embaixo do meio), fina, de pé ao longo do cabo
  const s = new THREE.Shape();
  s.moveTo(0, -0.07);
  s.lineTo(0.05, -0.01);
  s.lineTo(0.042, 0.05);
  s.lineTo(0, 0.08);
  s.lineTo(0, -0.07);
  const flangeGeo = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false });
  flangeGeo.translate(0, 0, -0.004);
  const ridgeGeo = new THREE.BoxGeometry(0.03, 0.003, 0.0095);
  for (let k = 0; k < 6; k++) {
    const arm = new THREE.Group();
    arm.position.y = 0.28;
    arm.rotation.y = (k / 6) * Math.PI * 2;
    const fl = part(flangeGeo, 0, { mat: steel });
    fl.position.x = 0.012;
    arm.add(fl);
    const ridge = part(ridgeGeo, 0, { mat: dark, outline: false }); // o filete escuro que corre na aba
    ridge.position.set(0.035, 0.0, 0);
    ridge.rotation.z = 0.5;
    arm.add(ridge);
    g.add(arm);
  }
  const tip = part(new THREE.ConeGeometry(0.016, 0.07, 6), 0, { mat: steel });
  tip.position.y = 0.39;
  g.add(tip);
  // na mão, a CABEÇA segue para −Y como a lâmina das espadas (swordArnaldo): o conjunto é virado e a mão segura perto
  // do POMO (como na arte), não no meio do cabo
  const holder = new THREE.Group();
  g.rotation.x = Math.PI;
  g.position.y = -0.21;
  holder.add(g);
  return holder;
}

// AMPHITRUO: a MÁSCARA da Relíquia de Energia no rosto do Gaius (wiki "Amphitruo" e a "Máscara de Amphitruo"): metal
// cinza-prateado "em constante transformação", SORRISO LARGO de dentes à mostra, olhos pequenos apertados de riso, a
// superfície toda em SULCOS ondulados (como metal derretido) e TRÊS MÃOS de metal que saem das bordas e seguram o rosto,
// fundidas a ele — uma na testa, uma no queixo e a de cima com os dedos subindo como coroa
// a máscara ESCULPIDA: uma meia-esfera deformada vértice a vértice — maçãs do rosto saltadas pelo sorriso, a boca
// afundada em meia-lua de canto a canto, os olhos apertados afundados, a testa alta e as ONDULAÇÕES concêntricas em
// relevo. As cores vêm da própria forma (cor por vértice): o fundo da boca e dos olhos escuro, os sulcos mais escuros,
// o metal mais claro nas cristas — assim o desenho nunca sai do lugar do relevo
const AMPH_R = 0.13;
const smileY = (x) => -0.4 + 0.85 * x * x; // a curva da boca (os cantos sobem)
function amphitruoFace() {
  const geo = new THREE.SphereGeometry(AMPH_R, 72, 56, 0, Math.PI, 0, Math.PI);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const g2 = (x, y, cx, cy, s) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / s);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const { x, y, z } = v;
    const front = Math.max(0, z);
    let r = 1;
    // maçãs do rosto empurradas para cima pelo sorriso
    r += 0.09 * front * (g2(x, y, 0.5, -0.18, 0.025) + g2(x, y, -0.5, -0.18, 0.025));
    // o queixo para a frente
    r += 0.06 * front * g2(x, y, 0, -0.78, 0.05);
    // a BOCA: uma meia-lua afundada de canto a canto (aberta no meio, fechando nos cantos)
    const open = Math.max(0, 1 - (x / 0.62) ** 2); // altura da boca: máxima no meio
    const dy = y - smileY(x);
    const inMouth = Math.abs(x) < 0.62 && dy < 0.03 && dy > -0.08 - 0.26 * open;
    if (inMouth) r -= 0.2 * front * Math.min(1, open * 2.5);
    // os OLHOS apertados de riso: duas meias-luas finas, os cantos de fora caindo
    let inEye = false;
    for (const s of [-1, 1]) {
      const ex = x - s * 0.34;
      const top = 0.16 - 2.6 * ex * ex;
      if (Math.abs(ex) < 0.17 && y < top && y > top - 0.05) { r -= 0.07 * front; inEye = true; }
    }
    // o sulco do nariz e as rugas de riso nos cantos da boca
    r -= 0.025 * front * g2(x, y, 0, -0.05, 0.002);
    for (const s of [-1, 1]) r -= 0.02 * front * Math.exp(-(((x - s * 0.66) ** 2) / 0.002 + ((y + 0.22) ** 2) / 0.03));
    // as ONDULAÇÕES concêntricas (centro na testa), mais fortes longe da boca
    const ring = Math.sin(Math.hypot(x * 1.1, (y - 0.42) * 0.9) * 46 + Math.sin(Math.atan2(y - 0.42, x) * 5) * 0.8);
    const wave = 0.016 * ring * (inMouth || inEye ? 0 : 1);
    r += wave;
    v.multiplyScalar(r * AMPH_R);
    pos.setXYZ(i, v.x, v.y * 1.18, v.z * 0.92); // comprida e um pouco achatada
    // cor: o metal (mais claro nas cristas), os sulcos escuros, a boca e os olhos quase pretos
    let c = 0.36 + 0.09 * ring; // cinza-prateado (o claro demais estourava na luz roxa)
    if (inMouth) c = 0.07;
    if (inEye) c = 0.06;
    if (z < 0.05) c *= 0.75; // a borda de trás
    col[i * 3] = c * 0.98;
    col[i * 3 + 1] = c;
    col[i * 3 + 2] = c * 1.06;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const face = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true }));
  face.userData.outline = true;
  // os DENTES: uma fileira em cima, seguindo o sorriso, um pouco para dentro da boca
  const tooth = new THREE.MeshBasicMaterial({ color: 0xf2efe6 }); // sem sombra: sempre claros contra o fundo da boca
  const teeth = new THREE.Group();
  for (let k = 0; k < 12; k++) {
    const x = -0.47 + (k / 11) * 0.94;
    const y = smileY(x) - 0.03;
    const z = Math.sqrt(Math.max(0.01, 1 - x * x - y * y)) * 0.97; // logo atrás do lábio, à frente do fundo da boca
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.02, 0.008), tooth);
    t.position.set(x * AMPH_R, y * AMPH_R * 1.18, z * AMPH_R * 0.92);
    t.lookAt(t.position.clone().multiplyScalar(2));
    teeth.add(t);
  }
  const g = new THREE.Group();
  g.add(face, teeth);
  return g;
}

// uma mão de metal: palma, quatro dedos de duas falanges curvados (agarrando) e o polegar; dedos para +y, palma +z
function metalHand(mat, { spread = 0.16, curl = 0.5, len = 1 } = {}) {
  const g = new THREE.Group();
  const palm = part(new THREE.BoxGeometry(0.07, 0.075, 0.022), 0, { mat });
  g.add(palm);
  for (let k = 0; k < 4; k++) {
    const L = (k === 1 || k === 2 ? 0.05 : 0.042) * len;
    const base = new THREE.Group();
    base.position.set(-0.026 + k * 0.0175, 0.036, 0);
    base.rotation.z = (k - 1.5) * -spread;
    base.rotation.x = curl * 0.6;
    const p1 = part(new THREE.CylinderGeometry(0.0072, 0.0082, L, 6), 0, { mat });
    p1.position.y = L / 2;
    base.add(p1);
    const mid = new THREE.Group();
    mid.position.y = L;
    mid.rotation.x = curl;
    const p2 = part(new THREE.CylinderGeometry(0.0058, 0.007, L * 0.8, 6), 0, { mat });
    p2.position.y = (L * 0.8) / 2;
    mid.add(p2);
    const nail = part(new THREE.ConeGeometry(0.0058, 0.012, 5), 0, { mat });
    nail.position.y = L * 0.8 + 0.005;
    mid.add(nail);
    base.add(mid);
    g.add(base);
  }
  const th = new THREE.Group();
  th.position.set(0.036, -0.012, 0.004);
  th.rotation.z = -0.95;
  th.rotation.x = curl * 0.5;
  const tp = part(new THREE.CylinderGeometry(0.0075, 0.0085, 0.05, 6), 0, { mat });
  tp.position.y = 0.025;
  th.add(tp);
  g.add(th);
  return g;
}

export function amphitruoMask() {
  const g = new THREE.Group();
  const metal = toon(0x8e9098);
  const face = amphitruoFace();
  face.position.set(0, 0.04, -0.03);
  g.add(face);
  // as TRÊS MÃOS fundidas ao rosto (a arte dos Anfitriões): nascem nas BORDAS da máscara, a palma virada para o rosto e
  // os dedos curvados POR CIMA dele — a da esquerda agarra a testa e a têmpora, a da direita o queixo e a bochecha; a
  // de cima sobe atrás da cabeça com os dedos abertos como uma coroa
  const hL = metalHand(metal, { curl: 0.75, spread: 0.12 });
  hL.position.set(0.125, 0.09, 0.0);
  hL.rotation.set(0, -Math.PI / 2, 0.55); // palma para o rosto (−x), dedos subindo e entrando na testa
  hL.scale.setScalar(1.3);
  g.add(hL);
  const hR = metalHand(metal, { curl: 0.8, spread: 0.12 });
  hR.position.set(-0.125, -0.06, 0.02);
  hR.rotation.set(0, Math.PI / 2, Math.PI + 0.45); // palma para o rosto (+x), dedos descendo e segurando o queixo
  hR.scale.setScalar(1.3);
  g.add(hR);
  const hT = metalHand(metal, { spread: 0.36, curl: 0.1, len: 1.3 });
  hT.position.set(0.0, 0.2, -0.06);
  hT.rotation.set(-0.25, 0, 0);
  hT.scale.setScalar(1.25);
  g.add(hT);  return g;
}

// CHAMAS DE ENERGIA (Celestine nas miniaturas de Calamidade): línguas de fogo azul-turquesa saindo do corpo e do cabelo.
// Cada língua é uma gota (torno) em duas camadas somadas (fora turquesa, dentro quase branca) que tremula sozinha no
// onBeforeRender — anda na luta, na seleção e nos retratos sem precisar de atualização de fora.
const FLAME_GEO = (() => {
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10; // 0 = base, 1 = ponta
    pts.push(new THREE.Vector2(Math.sin(Math.min(1, t * 1.6) * Math.PI) * 0.5 * (1 - t) ** 0.8 + (t < 0.05 ? 0.2 : 0), t));
  }
  return new THREE.LatheGeometry(pts, 8);
})();
const _flameQ = new THREE.Quaternion();
export function energyFlames(color = 0x3ae8ff, { count = 5, radius = 0.08, height = 0.24, width = 0.07, lean = 0, inner = 0x5ae0f0 } = {}) {
  const g = new THREE.Group();
  // somadas umas às outras estouram para o branco: o turquesa vai mais escuro e a de dentro mais fraca
  const outer = glowMat(new THREE.Color(color).multiplyScalar(0.62), 0.5);
  const innerMat = glowMat(inner, 0.32); // o miolo (turquesa por padrão; a Ordo passa o tom da aura de cada um)
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + localRandom() * 0.6;
    const r = radius * (0.6 + localRandom() * 0.4);
    const h = height * (0.65 + localRandom() * 0.55);
    const tongue = new THREE.Group();
    tongue.position.set(Math.cos(a) * r, -h * 0.25, Math.sin(a) * r);
    const tilt = [Math.sin(a) * 0.3 + lean, -Math.cos(a) * 0.3]; // abre para fora do corpo
    tongue.rotation.set(tilt[0], 0, tilt[1]);
    const o = new THREE.Mesh(FLAME_GEO, outer);
    o.scale.set(width, h, width);
    const n = new THREE.Mesh(FLAME_GEO, innerMat);
    n.scale.set(width * 0.45, h * 0.6, width * 0.45);
    tongue.add(o, n);
    const phase = localRandom() * 10;
    const speed = 7 + localRandom() * 5;
    o.onBeforeRender = () => {
      // o fogo sobe sempre para cima, qualquer que seja a pose do osso (vale no quadro seguinte)
      if (i === 0 && g.parent) g.quaternion.copy(g.parent.getWorldQuaternion(_flameQ).invert());
      const t = performance.now() / 1000 * speed + phase;
      tongue.scale.set(1 + Math.sin(t * 1.3) * 0.12, 1 + Math.sin(t) * 0.22 + Math.sin(t * 2.7) * 0.08, 1);
      tongue.rotation.y = Math.sin(t * 0.4) * 0.5;
      // a ponta balança (a chama ondula em vez de ficar parada como vela)
      tongue.rotation.x = tilt[0] + Math.sin(t * 0.9) * 0.22;
      tongue.rotation.z = tilt[1] + Math.cos(t * 0.7) * 0.22;
    };
    g.add(tongue);
  }
  g.userData.noShadow = true;
  return g;
}

// MÁSCARAS DA SEITA (wiki "Seita das Máscaras"): cada membro tem a sua — branca, preta ou riscada de vermelho. A do
// NATHANIEL: branca, o coração dourado invertido no alto, estrelas de quatro pontas em volta dos olhos e lágrimas pretas.
// Mesmo mapa da Máscara do Desespero (meia-esfera: u = de um lado ao outro, centro 128; v = de cima para baixo).
export const SEITA_MASKS = ['nathaniel', 'riscos', 'negra', 'sorriso'];
const seitaTex = {};
function seitaTexture(kind) {
  if (seitaTex[kind]) return seitaTex[kind];
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const x = c.getContext('2d');
  const dark = kind === 'negra';
  const ink = dark ? '#d8d4cc' : '#121014';
  x.fillStyle = dark ? '#1c1a1e' : '#eeebe4';
  x.fillRect(0, 0, 256, 256);
  // os olhos: fendas vazadas
  x.fillStyle = dark ? '#000' : '#0a0808';
  for (const s of [-1, 1]) { x.beginPath(); x.ellipse(128 + s * 34, 112, 15, 8, s * 0.12, 0, Math.PI * 2); x.fill(); }
  if (kind === 'nathaniel') {
    x.fillStyle = '#d0a040'; // o coração dourado invertido
    x.beginPath(); x.moveTo(128, 30); x.bezierCurveTo(100, 46, 106, 74, 120, 72); x.lineTo(128, 64); x.lineTo(136, 72); x.bezierCurveTo(150, 74, 156, 46, 128, 30); x.fill();
    x.strokeStyle = ink; x.lineWidth = 2.5;
    for (const s of [-1, 1]) {
      const ex = 128 + s * 34;
      x.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const r = i % 2 ? 9 : 24; x[i ? 'lineTo' : 'moveTo'](ex + Math.cos(a) * r, 112 + Math.sin(a) * r); }
      x.closePath(); x.stroke();
      x.fillStyle = ink; x.beginPath(); x.moveTo(ex - 4, 134); x.quadraticCurveTo(ex, 176, ex + 4, 134); x.fill(); // a lágrima preta
    }
  } else if (kind === 'riscos') {
    x.strokeStyle = '#a01820'; x.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const px = 70 + i * 24; x.lineWidth = 3 + (i % 2) * 2; x.beginPath(); x.moveTo(px, 30 + (i % 3) * 18); x.lineTo(px + 14 - (i % 2) * 20, 240 - (i % 3) * 22); x.stroke(); }
    x.fillStyle = ink; x.fillRect(110, 172, 36, 4); // a boca: um corte reto
  } else if (kind === 'negra') {
    x.strokeStyle = ink; x.lineWidth = 2;
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(128 + s * 18, 100); x.lineTo(128 + s * 60, 86); x.stroke(); } // sobrancelhas riscadas
    x.beginPath(); x.moveTo(128, 30); x.lineTo(128, 82); x.stroke();
  } else {
    // o SORRISO: branca, sem nariz, o sorriso largo e fino de orelha a orelha
    x.strokeStyle = ink; x.lineWidth = 4; x.lineCap = 'round';
    x.beginPath(); x.moveTo(78, 160); x.quadraticCurveTo(128, 206, 178, 160); x.stroke();
    for (let i = 0; i < 7; i++) { const px = 92 + i * 12; const py = 160 + Math.sin(((i + 1) / 8) * Math.PI) * 22; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py - 7); x.lineTo(px, py + 7); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  seitaTex[kind] = t;
  return t;
}

export function seitaMask(kind = 'nathaniel') {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.118, 22, 14, 0, Math.PI, 0, Math.PI), new THREE.MeshToonMaterial({ map: seitaTexture(kind), color: 0xffffff }));
  shell.scale.set(1, 1.24, 0.82);
  shell.position.set(0, 0.03, -0.03);
  shell.userData.outline = true;
  g.add(shell);
  return g;
}

// FUZIL ALHEIO (wiki "Doppelganger" — Arsenal): a arma tecnológica dos Alheios, de disparos de pura Energia esverdeada
// e sem munição. Aqui a pistola: corpo liso cinza-escuro, as aletas, o cano curto e as faixas verdes acesas
export function alienPistol() {
  const g = new THREE.Group();
  const dark = 0x2a2e30;
  const grip = part(new THREE.BoxGeometry(0.028, 0.1, 0.04), dark);
  grip.position.set(0, 0.03, -0.01);
  grip.rotation.x = 0.3;
  g.add(grip);
  const body = part(new THREE.CapsuleGeometry(0.026, 0.12, 4, 10), 0x3a4044);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, -0.045, 0.06);
  g.add(body);
  for (const z of [0.02, 0.06]) {
    const fin = part(new THREE.BoxGeometry(0.06, 0.008, 0.02), dark);
    fin.position.set(0, -0.045, z);
    g.add(fin);
  }
  const glow = glowMat(0x7aff4a, 1);
  for (const z of [0.04, 0.1]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.004, 4, 14), glow);
    band.position.set(0, -0.045, z);
    g.add(band);
  }
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), glow);
  tip.position.set(0, -0.045, 0.14);
  g.add(tip);
  return g;
}

// AMALIA: o ARCO (wiki "Amalia" — Arsenal: "um grande arco verde com detalhes em branco"; a arte do arco): os braços
// verde-escuros com as PONTAS BRANCAS em leque (como penas), a empunhadura enrolada em couro e a corda.
// Empunhadura na origem; os braços do arco seguem o eixo Z local
export function amaliaBow() {
  const g = new THREE.Group();
  const green = 0x2a5a3c;
  const grip = part(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), 0x2a2018);
  grip.rotation.x = Math.PI / 2;
  g.add(grip);
  const tips = [];
  for (const s of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const k = i / 8;
      pts.push(new THREE.Vector3(0, 0.1 * k * k + 0.02, s * (0.06 + 0.5 * k)));
    }
    const limb = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.016, 6), green);
    limb.scale.x = 0.7;
    g.add(limb);
    const end = pts[8];
    for (let f = 0; f < 3; f++) {
      const blade = part(new THREE.ConeGeometry(0.012, 0.16 - f * 0.03, 4), 0xe8ece6);
      blade.position.set(0, end.y + 0.03 + f * 0.015, end.z + s * (0.04 - f * 0.02));
      blade.rotation.x = s * (1.1 + f * 0.35);
      g.add(blade);
    }
    tips.push(end);
  }
  // a corda: de ponta a ponta
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, Math.abs(tips[0].z - tips[1].z), 4), new THREE.MeshBasicMaterial({ color: 0xd8dcd4 }));
  str.rotation.x = Math.PI / 2;
  str.position.set(0, tips[0].y, 0);
  g.add(str);
  return g;
}

// a FLECHA FLAMEJANTE (wiki: "flechas flamejantes da mesma cor que sua aura"): a haste, a ponta, as penas e a chama ciano
export function flameArrow(color = 0x3affd0) {
  const g = new THREE.Group();
  const shaft = part(new THREE.CylinderGeometry(0.008, 0.008, 0.7, 5), 0x3a2a1e);
  shaft.rotation.x = Math.PI / 2;
  g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.08, 4), glowMat(color, 1));
  head.rotation.x = Math.PI / 2;
  head.position.z = 0.39;
  g.add(head);
  for (let i = 0; i < 3; i++) {
    const fl = part(new THREE.BoxGeometry(0.004, 0.04, 0.09), 0xe8ece6);
    fl.position.z = -0.31;
    fl.rotation.z = (i / 3) * Math.PI;
    g.add(fl);
  }
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.5, 6, 1, true), glowMat(color, 0.55));
  fire.rotation.x = -Math.PI / 2;
  fire.position.z = 0.12;
  g.add(fire);
  return g;
}

// o BARRIL do Bran (pedido do dono, 2026-11-28: "Bran poderia ter um ataque onde lança um barril, e na transformação o
// barril está pegando fogo"; PROPOSTA de forma): tábuas de carvalho com o bojo no meio, dois aros de ferro e as tampas.
// O eixo em Y, o centro na origem
export function woodBarrel() {
  const g = new THREE.Group();
  const body = part(new THREE.CylinderGeometry(0.26, 0.26, 0.7, 14, 3), 0x7a5232);
  const pos = body.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const k = 1 + 0.16 * (1 - (y / 0.35) ** 2); // o bojo
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
  }
  body.geometry.computeVertexNormals();
  g.add(body);
  for (const y of [-0.22, 0.22]) {
    const hoop = part(new THREE.TorusGeometry(0.285, 0.016, 5, 18), 0x3a3a3e);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = y;
    g.add(hoop);
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const seam = part(new THREE.BoxGeometry(0.008, 0.66, 0.01), 0x4a3020);
    seam.position.set(Math.cos(a) * 0.29, 0, Math.sin(a) * 0.29);
    seam.rotation.y = -a;
    g.add(seam);
  }
  return g;
}

// a FLECHA comum do Gwayne (dono, 2026-11-28: "gwayne deve usar flechas normais"): haste de madeira, ponta de ferro e
// as PENAS VERMELHAS da aljava (cânone, o visual dele). Aponta para +Z
export function huntArrow() {
  const g = new THREE.Group();
  const shaft = part(new THREE.CylinderGeometry(0.008, 0.008, 0.7, 5), 0x6a4a2e);
  shaft.rotation.x = Math.PI / 2;
  g.add(shaft);
  const head = part(new THREE.ConeGeometry(0.024, 0.08, 4), 0x8a8e94);
  head.rotation.x = Math.PI / 2;
  head.position.z = 0.39;
  g.add(head);
  for (let i = 0; i < 3; i++) {
    const fl = part(new THREE.BoxGeometry(0.004, 0.045, 0.1), 0xa82020);
    fl.position.z = -0.31;
    fl.rotation.z = (i / 3) * Math.PI;
    g.add(fl);
  }
  return g;
}

// a FLECHA DA VIGÍLIA (O Morto que Caminha; pedido do dono, 2026-11-28; PROPOSTA de forma): a haste escura, a ponta
// larga de aço claro, as penas brancas e vermelhas e um rastro frio da névoa do Samhain (aponta para +Z)
export function vigiliaArrow(color = 0x9ac8ff) {
  const g = new THREE.Group();
  const shaft = part(new THREE.CylinderGeometry(0.009, 0.009, 0.74, 5), 0x2a1e16);
  shaft.rotation.x = Math.PI / 2;
  g.add(shaft);
  const head = part(new THREE.ConeGeometry(0.03, 0.11, 4), 0xd8dce0);
  head.rotation.x = Math.PI / 2;
  head.position.z = 0.42;
  g.add(head);
  const band = part(new THREE.CylinderGeometry(0.013, 0.013, 0.03, 6), 0xb08a3a);
  band.rotation.x = Math.PI / 2;
  band.position.z = 0.35;
  g.add(band);
  for (let i = 0; i < 3; i++) {
    const fl = part(new THREE.BoxGeometry(0.004, 0.05, 0.11), i ? 0xe8ece6 : 0x9a1a1a);
    fl.position.z = -0.32;
    fl.rotation.z = (i / 3) * Math.PI;
    g.add(fl);
  }
  const mist = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.45, 6, 1, true), glowMat(color, 0.35));
  mist.rotation.x = -Math.PI / 2;
  mist.position.z = 0.05;
  g.add(mist);
  return g;
}

export function gasMask(glow = 0x7aff9a) {
  const g = new THREE.Group();
  const RUBBER = 0x15171a;
  // concha de borracha (metade da frente de uma esfera achatada) cobrindo olhos, nariz e boca
  const shell = part(new THREE.SphereGeometry(0.115, 18, 12, 0, Math.PI, 0, Math.PI), RUBBER); // metade da frente (+z)
  shell.scale.set(1, 1.18, 0.85);
  shell.position.set(0, 0.015, -0.035);
  g.add(shell);
  // lentes: aro grosso + vidro verde brilhando + halo
  for (const s of [-1, 1]) {
    const rim = part(new THREE.CylinderGeometry(0.036, 0.04, 0.03, 18), 0x2a2d30);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0.045 * s, 0.06, 0.06);
    g.add(rim);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 18), glowMat(glow, 0.95));
    lens.position.set(0.045 * s, 0.06, 0.077);
    g.add(lens);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(0.05, 18), glowMat(glow, 0.25));
    halo.position.set(0.045 * s, 0.06, 0.08);
    g.add(halo);
  }
  // filtro redondo na frente da boca (bocal + tampa com grade)
  const snout = part(new THREE.CylinderGeometry(0.034, 0.042, 0.05, 16), 0x24272b);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.035, 0.085);
  g.add(snout);
  const cap = part(new THREE.CylinderGeometry(0.044, 0.044, 0.018, 16), 0x3a3f44);
  cap.rotation.x = Math.PI / 2;
  cap.position.set(0, -0.035, 0.115);
  g.add(cap);
  // cartucho grande na bochecha direita, apontando para a frente e para fora
  const can = part(new THREE.CylinderGeometry(0.04, 0.04, 0.09, 16), 0x1e2124);
  can.rotation.set(Math.PI / 2, 0, 0);
  can.rotation.y = -0.6;
  can.position.set(-0.085, -0.04, 0.06);
  g.add(can);
  const canCap = part(new THREE.CylinderGeometry(0.043, 0.043, 0.015, 16), 0x4a4f54);
  canCap.rotation.set(Math.PI / 2, 0, 0);
  canCap.rotation.y = -0.6;
  canCap.position.set(-0.11, -0.04, 0.1);
  g.add(canCap);
  // tubos verdes brilhantes: do queixo descendo pelo pescoço até o peito (um de cada lado)
  for (const s of [-1, 1]) {
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.025 * s, -0.07, 0.07),
      new THREE.Vector3(0.07 * s, -0.16, 0.05),
      new THREE.Vector3(0.1 * s, -0.27, 0.03),
      new THREE.Vector3(0.08 * s, -0.4, 0.05),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 16, 0.009, 6, false), glowMat(glow, 0.9));
    g.add(tube);
  }
  // alças pretas em volta da cabeça
  for (const y of [0.075, -0.02]) {
    const strap = part(new THREE.TorusGeometry(0.105, 0.01, 5, 20), RUBBER);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, y, -0.06);
    g.add(strap);
  }
  return g;
}

// ESPADA DO ARNALDO (Arnaldo Fritz e, depois da morte dele, o Senhor Veríssimo), como na referência do usuário:
// espada comum, sem nada paranormal — lâmina reta e longa, cinza-escura com o fio claro e ponta em bico; guarda
// pequena preta e retangular; cabo enrolado em fita bege (losangos) e as duas FITAS VINHO longas presas na guarda,
// caindo soltas. Empunhada no cabo (origem); a lâmina segue para -Y, o fio virado para +Z.
export function swordArnaldo() {
  const g = new THREE.Group();
  // cabo: fita bege enrolada (faixas inclinadas mais escuras por cima)
  const grip = part(new THREE.CylinderGeometry(0.02, 0.021, 0.24, 10), 0xd8ccae);
  grip.position.y = 0.07;
  g.add(grip);
  for (let k = 0; k < 5; k++) {
    const band = part(new THREE.TorusGeometry(0.021, 0.0035, 4, 12), 0x8a7a5a, { outline: false });
    band.rotation.set(Math.PI / 2 + 0.45, 0, 0);
    band.position.y = -0.03 + k * 0.045;
    g.add(band);
  }
  const cap = part(new THREE.CylinderGeometry(0.022, 0.018, 0.02, 10), 0x1a1a1c);
  cap.position.y = 0.2;
  g.add(cap);
  // guarda: placa preta retangular
  const guard = part(new THREE.BoxGeometry(0.045, 0.028, 0.13), 0x141416);
  guard.position.y = -0.065;
  g.add(guard);
  // lâmina: corpo cinza-escuro + fio claro na frente
  const body = new THREE.Shape();
  body.moveTo(-0.026, 0);
  body.lineTo(-0.024, -0.86);
  body.lineTo(0.004, -0.97);
  body.lineTo(0.026, -0.84);
  body.lineTo(0.026, 0);
  body.lineTo(-0.026, 0);
  const blade = part(extrude(body, 0.009), 0x5c6068, { mat: toon(0x5c6068, { emissive: 0x101418 }) });
  blade.rotation.y = -Math.PI / 2;
  blade.position.y = -0.08;
  g.add(blade);
  const edge = new THREE.Shape();
  edge.moveTo(0.012, 0);
  edge.lineTo(0.012, -0.84);
  edge.lineTo(0.004, -0.95);
  edge.lineTo(0.028, -0.84);
  edge.lineTo(0.028, 0);
  edge.lineTo(0.012, 0);
  const edgeM = part(extrude(edge, 0.011), 0xd8dde4, { outline: false, mat: toon(0xd8dde4, { emissive: 0x202830 }) });
  edgeM.rotation.y = -Math.PI / 2;
  edgeM.position.y = -0.08;
  g.add(edgeM);
  // as duas fitas VERMELHAS presas na guarda: tiras com FÍSICA própria (balançam no idle, na corrida, nos golpes e no dash)
  const RIBBON = 0xd01c30;
  const knot = part(new THREE.TorusGeometry(0.02, 0.008, 6, 12), RIBBON, { outline: false, mat: toon(RIBBON, { emissive: RIBBON }) });
  knot.material.emissiveIntensity = 0.7;
  knot.material.userData.baseEmissive = { color: new THREE.Color(RIBBON), intensity: 0.7 };
  knot.position.y = -0.04;
  knot.rotation.x = Math.PI / 2;
  g.add(knot);
  g.add(physicsRibbon(new THREE.Vector3(0, -0.04, -0.012), 0.46, 0.05, RIBBON, 0.6));
  g.add(physicsRibbon(new THREE.Vector3(0, -0.04, 0.012), 0.38, 0.044, RIBBON, -0.5));
  g.userData.tipLength = 1.05;
  return g;
}

// RELÓGIO DE BOLSO de ouro do Arnaldo (com a foto do Thiago). `relic`: dentro da tampa está a Relíquia de Energia
// (brilho roxo/rosa/azul). A tampa (userData.lid) abre girando no eixo da dobradiça.
export function pocketWatch({ relic = false } = {}) {
  const g = new THREE.Group();
  const GOLD = 0xd4a640;
  const caseM = part(new THREE.CylinderGeometry(0.045, 0.045, 0.018, 20), GOLD);
  caseM.rotation.x = Math.PI / 2;
  g.add(caseM);
  const crown = part(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 8), GOLD);
  crown.position.y = 0.052;
  g.add(crown);
  const bow = part(new THREE.TorusGeometry(0.014, 0.003, 5, 10), GOLD, { outline: false });
  bow.position.y = 0.068;
  g.add(bow);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.039, 20), relic ? glowMat(0xb04aff, 0.95) : toon(0xf4ecd8));
  face.position.z = 0.0095;
  g.add(face);
  if (relic) {
    // a Relíquia: núcleo brilhante e ponteiros girando sem parar
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.018), glowMat(0xff6ad0, 1));
    core.position.z = 0.016;
    g.add(core);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(0.075, 20), glowMat(0x7a5aff, 0.3));
    halo.position.z = 0.012;
    g.add(halo);
    g.userData.core = core;
  }
  const hands = new THREE.Group();
  for (const [len, w] of [[0.032, 0.004], [0.022, 0.006]]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.002), relic ? glowMat(0x7ad0ff, 1) : toon(0x1a1a1a));
    h.position.y = len / 2;
    const pivot = new THREE.Group();
    pivot.add(h);
    hands.add(pivot);
  }
  hands.position.z = 0.012;
  g.add(hands);
  g.userData.hands = hands.children;
  // tampa articulada na dobradiça de cima-esquerda
  const lidPivot = new THREE.Group();
  lidPivot.position.set(-0.045, 0, 0.01);
  const lid = part(new THREE.CylinderGeometry(0.046, 0.046, 0.006, 20), GOLD);
  lid.rotation.x = Math.PI / 2;
  lid.position.set(0.045, 0, 0.003);
  lidPivot.add(lid);
  g.add(lidPivot);
  g.userData.lid = lidPivot;
  return g;
}

// MÁSCARA DO ANFITRIÃO (referências do usuário): máscara de gás com duas lentes redondas GRANDES brilhando em
// branco-rosa, o filtro redondo na frente da boca com a grade em cruz e FIOS NEON (rosa, azul, amarelo, verde)
// enrolados em volta da cabeça e da máscara. Fixa no rosto (socket `mouth`).
export const NEON = [0xff4ad0, 0x4ab8ff, 0xffe04a, 0x5aff8a, 0xff4a4a];
export function hostMask() {
  const g = gasMask(0xffc8f0);
  // lentes maiores com halo forte
  for (const sx of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.042, 20), glowMat(0xfff0fa, 1));
    lens.position.set(0.048 * sx, 0.06, 0.082);
    g.add(lens);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(0.075, 20), glowMat(0xff6ad0, 0.35));
    halo.position.set(0.048 * sx, 0.06, 0.084);
    g.add(halo);
  }
  // filtro: disco claro com a grade em cruz
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), glowMat(0xffd8f0, 0.85));
  disc.position.set(0, -0.035, 0.126);
  g.add(disc);
  for (const r of [0, Math.PI / 2]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.006, 0.004), toon(0x6a2a6a));
    bar.rotation.z = r;
    bar.position.set(0, -0.035, 0.128);
    g.add(bar);
  }
  // fios neon em volta da cabeça (anéis inclinados)
  NEON.forEach((c, i) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.13 + i * 0.008, 0.0045, 4, 28), glowMat(c, 0.95));
    w.rotation.set(Math.PI / 2 + (i - 2) * 0.35, (i % 2 ? 1 : -1) * 0.3, 0);
    w.position.set(0, 0.05 - i * 0.02, -0.04);
    g.add(w);
  });
  return g;
}

// FIOS NEON enrolados num pedaço do corpo (tronco, braço, perna do Anfitrião): anéis finos e coloridos, um pouco
// tortos, em volta do eixo Y local
export function neonWraps(radius, length, count = 4) {
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const c = NEON[i % NEON.length];
    const w = new THREE.Mesh(new THREE.TorusGeometry(radius * (0.95 + localRandom() * 0.15), 0.006, 4, 24), glowMat(c, 0.95));
    w.rotation.set(Math.PI / 2 + (localRandom() - 0.5) * 0.7, 0, (localRandom() - 0.5) * 0.5);
    w.position.y = -length * (i + 0.5) / count;
    g.add(w);
  }
  return g;
}

// óculos redondos de lente rosa-avermelhada (Arnaldo, como nas referências do usuário)
export function roundGlasses({ tint = 0xff5a7a, opacity = 0.6 } = {}) {
  const g = new THREE.Group();
  const mat = toon(0x2a2a2a);
  for (const s of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0035, 6, 16), mat);
    rim.position.set(0.04 * s, 0, 0);
    g.add(rim);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 14), new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity })); // lente rosa/vermelha (referências)
    lens.position.set(0.04 * s, 0, 0.001);
    g.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.003, 0.003), mat);
  g.add(bridge);
  return g;
}

// bigode cheio + cavanhaque grisalhos (Veríssimo)
export function mustache(color = 0xb8b4ac) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const m = part(new THREE.CapsuleGeometry(0.012, 0.04, 4, 8), color, { outline: false });
    m.rotation.z = (Math.PI / 2) * s - 0.35 * s;
    m.position.set(0.024 * s, 0, 0);
    g.add(m);
  }
  const goatee = part(new THREE.ConeGeometry(0.018, 0.04, 8), color, { outline: false });
  goatee.rotation.x = Math.PI;
  goatee.position.set(0, -0.06, -0.005);
  g.add(goatee);
  return g;
}

// FITA COM FÍSICA: uma tira presa num ponto do objeto (local) que cai e balança com a gravidade e a inércia do movimento
// (corrente de pontos com Verlet, em coordenadas do mundo; a malha é refeita no espaço local a cada quadro).
export function physicsRibbon(anchor, len, width, color, sway = 0.5, n = 10) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array((n + 1) * 2 * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const idx = [];
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setIndex(idx);
  const mat = new THREE.MeshToonMaterial({ color, emissive: color, emissiveIntensity: 0.7, side: THREE.DoubleSide });
  // brilho próprio que o "flash" de dano do rig (setTint) devolve ao terminar — sem isso o setTint zerava o emissive a
  // cada quadro e a fita vermelha ficava quase preta na luz do cenário
  mat.userData.baseEmissive = { color: new THREE.Color(color), intensity: 0.7 };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.userData.outline = false;
  const seg = len / n;
  const P = [];
  const O = [];
  let ready = false;
  let last = 0;
  const inv = new THREE.Matrix4();
  const tmp = new THREE.Vector3();
  const side = new THREE.Vector3();
  const faceAxis = new THREE.Vector3();
  const grav = new THREE.Vector3(0, -9.8, 0);
  mesh.onBeforeRender = () => {
    const now = performance.now();
    const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000 || 1 / 60));
    last = now;
    const parent = mesh.parent;
    if (!parent) return;
    parent.updateWorldMatrix(true, false);
    const root = tmp.copy(anchor).applyMatrix4(parent.matrixWorld);
    if (ready && P[0].distanceToSquared(root) > 1.44) { P.length = 0; O.length = 0; ready = false; } // quem usa mudou de lugar de uma vez (início da luta, cena): a fita recomeça pendurada em vez de atravessar o cenário esticada
    if (!ready) {
      for (let i = 0; i <= n; i++) { P.push(root.clone().add(new THREE.Vector3(0, -i * seg, 0))); O.push(P[i].clone()); }
      ready = true;
    }
    const t = now / 1000;
    const wind = new THREE.Vector3(Math.sin(t * 1.7) * sway, 0, Math.cos(t * 1.3) * sway * 0.6);
    P[0].copy(root);
    O[0].copy(root);
    for (let i = 1; i <= n; i++) { // Verlet: inércia + gravidade + um vento leve (a fita nunca fica parada)
      const p = P[i];
      const v = p.clone().sub(O[i]).multiplyScalar(0.96);
      O[i].copy(p);
      p.add(v).addScaledVector(grav, dt * dt).addScaledVector(wind, dt * dt);
    }
    for (let it = 0; it < 4; it++) { // comprimento fixo de cada pedaço
      for (let i = 1; i <= n; i++) {
        const a = P[i - 1];
        const b = P[i];
        const d = b.clone().sub(a);
        const l = d.length() || 1e-6;
        const k = (l - seg) / l;
        if (i === 1) b.addScaledVector(d, -k);
        else { a.addScaledVector(d, k * 0.5); b.addScaledVector(d, -k * 0.5); }
      }
      P[0].copy(root);
    }
    inv.copy(parent.matrixWorld).invert();
    for (let i = 0; i <= n; i++) {
      const dir = i < n ? P[i + 1].clone().sub(P[i]) : P[i].clone().sub(P[i - 1]);
      // largura da fita: perpendicular ao trecho, no plano da lâmina (eixo Z da espada no mundo). A conta antiga
      // (dir.z, 0, −dir.x) dava ZERO com a fita pendurada reta para baixo: largura zero → normais NaN → a luz do
      // MeshToon ficava NaN e a fita vermelha aparecia PRETA (inclusive o brilho)
      side.crossVectors(dir, faceAxis.set(0, 0, 1).transformDirection(parent.matrixWorld));
      if (side.lengthSq() < 1e-8) side.crossVectors(dir, faceAxis.set(1, 0, 0));
      if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
      side.normalize().multiplyScalar(width * (1 - i / n * 0.4) / 2);
      const l = P[i].clone().add(side).applyMatrix4(inv);
      const r = P[i].clone().sub(side).applyMatrix4(inv);
      pos.set([l.x, l.y, l.z, r.x, r.y, r.z], i * 6);
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  };
  // primeira pose (antes do 1º quadro): pendurada
  for (let i = 0; i <= n; i++) pos.set([anchor.x - width / 2, anchor.y - i * seg, anchor.z, anchor.x + width / 2, anchor.y - i * seg, anchor.z], i * 6);
  // as normais já existem desde a construção: criadas só no 1º onBeforeRender (já dentro do desenho), o atributo
  // não ia para a GPU e o shader lia normal zero → NaN na luz → a fita vermelha saía PRETA
  geo.computeVertexNormals();
  return mesh;
}

// EMISSOR DE PULSOS PARANORMAIS (Arnaldo — wiki): CAIXA coberta de Sigilos de Conhecimento, detalhes DOURADOS, cabos e
// fios saindo de um buraco. userData.glow: o brilho que acende na ativação.
export function pulseEmitter() {
  const g = new THREE.Group();
  const tex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#2a2016'; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = '#f2c230'; x.lineWidth = 3; x.lineCap = 'round';
    for (let k = 0; k < 6; k++) { // sigilos de Conhecimento (traços angulosos)
      x.beginPath();
      let px = 20 + localRandom() * 88;
      let py = 20 + localRandom() * 88;
      x.moveTo(px, py);
      for (let j = 0; j < 4; j++) { px += (localRandom() - 0.5) * 40; py += (localRandom() - 0.5) * 40; x.lineTo(px, py); }
      x.stroke();
    }
    x.strokeRect(6, 6, 116, 116);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const box = part(new THREE.BoxGeometry(0.16, 0.11, 0.12), 0xffffff, { mat: new THREE.MeshToonMaterial({ map: tex }) });
  g.add(box);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // cantos dourados
    const c = part(new THREE.BoxGeometry(0.022, 0.12, 0.022), 0xd4a640, { outline: false });
    c.position.set(sx * 0.08, 0, sz * 0.06);
    g.add(c);
  }
  const hole = part(new THREE.CylinderGeometry(0.025, 0.025, 0.01, 12), 0x050505, { outline: false });
  hole.position.y = 0.056;
  g.add(hole);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), glowMat(0xf2c230, 0));
  glow.position.y = 0.06;
  g.add(glow);
  g.userData.glow = glow;
  // cabos e fios saindo do buraco
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6;
    const pts = [new THREE.Vector3(0, 0.055, 0), new THREE.Vector3(Math.cos(a) * 0.04, 0.1, Math.sin(a) * 0.04), new THREE.Vector3(Math.cos(a) * 0.09, 0.08, Math.sin(a) * 0.09), new THREE.Vector3(Math.cos(a) * 0.1, 0.02, Math.sin(a) * 0.1)];
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.005, 4, false), toon([0xb02020, 0x2050b0, 0xd0a020, 0x202020][i])));
  }
  return g;
}

// BANDOLEIRA com cartuchos (Veríssimo): faixa de couro atravessando o peito com os cartuchos vermelhos
export function bandolier() {
  const g = new THREE.Group();
  const strap = part(new THREE.BoxGeometry(0.06, 0.62, 0.012), 0x4a2e1a);
  strap.rotation.z = 0.75;
  g.add(strap);
  for (let i = 0; i < 9; i++) {
    const shell = part(new THREE.CylinderGeometry(0.009, 0.009, 0.045, 8), 0xb02a20, { outline: false });
    const t = (i - 4) * 0.055;
    shell.position.set(Math.sin(0.75) * -t, Math.cos(0.75) * t, 0.012);
    shell.rotation.z = 0.75;
    g.add(shell);
    const cap = part(new THREE.CylinderGeometry(0.0095, 0.0095, 0.012, 8), 0xd4a640, { outline: false });
    cap.position.copy(shell.position).add(new THREE.Vector3(Math.sin(0.75) * 0.02, -Math.cos(0.75) * 0.02, 0));
    cap.rotation.z = 0.75;
    g.add(cap);
  }
  return g;
}

// ---------------- CRISTINO (Transtornados, Hexatombe) — wiki "Cristino", Arsenal
// A ESPINGARDA SOCADEIRA: espingarda de carregar pela boca, cano longo, coronha de madeira enfaixada com a RODA DE
// ESPINHOS (dá para usar como bastão quando não dá tempo de carregar). Mesmo encaixe da escopeta: cano para baixo (-y).
export function socadeira({ rifle = false } = {}) {
  const g = new THREE.Group();
  const wood = 0x6a3a22;
  const stock = part(new THREE.BoxGeometry(0.05, 0.3, 0.1), wood);
  stock.position.set(0, 0.2, -0.025);
  stock.rotation.x = -0.12;
  g.add(stock);
  const wrap = part(new THREE.CylinderGeometry(0.058, 0.058, 0.12, 10), 0xd8ccbc);
  wrap.position.set(0, 0.24, -0.03);
  g.add(wrap);
  const lock = part(new THREE.BoxGeometry(0.045, 0.1, 0.07), 0x3a3634);
  lock.position.y = 0.02;
  g.add(lock);
  const hammer = part(new THREE.BoxGeometry(0.014, 0.04, 0.03), 0xc8a048);
  hammer.position.set(0.026, 0.05, 0.03);
  hammer.rotation.x = 0.5;
  g.add(hammer);
  const fore = part(new THREE.BoxGeometry(0.04, 0.42, 0.05), wood);
  fore.position.set(0, -0.24, -0.006);
  g.add(fore);
  const len = rifle ? 0.78 : 0.92;
  const barrel = part(new THREE.CylinderGeometry(0.017, 0.019, len, 8), 0x2a2828);
  barrel.position.set(0, -len / 2 + 0.02, 0.022);
  g.add(barrel);
  for (const y of [-0.12, -0.42]) { // as braçadeiras de latão
    const band = part(new THREE.TorusGeometry(0.026, 0.006, 4, 10), 0xc8a048, { outline: false });
    band.rotation.x = Math.PI / 2;
    band.position.set(0, y, 0.01);
    g.add(band);
  }
  if (rifle) {
    // o rifle do Desertor: ferrolho e alça de mira, sem a roda de espinhos
    const bolt = part(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), 0x9a9692);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(0.04, 0.0, 0.03);
    g.add(bolt);
  } else {
    // a RODA DE ESPINHOS na coronha
    const steel = toon(0xc8c4bc, { emissive: 0x141210 });
    const hub = part(new THREE.TorusGeometry(0.075, 0.008, 4, 16), 0, { mat: steel });
    hub.rotation.y = Math.PI / 2;
    hub.position.set(0, 0.34, -0.05);
    g.add(hub);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      const sp = part(new THREE.ConeGeometry(0.012, 0.12, 5), 0, { mat: steel });
      sp.position.set(0, 0.34 + Math.cos(a) * 0.12, -0.05 + Math.sin(a) * 0.12);
      sp.rotation.x = a;
      g.add(sp);
    }
  }
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -len + 0.02, 0.022);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// a PEIXEIRA: a faca longa do sertão (quase um facão) — lâmina de ~50 cm, estreita, dorso reto e a ponta afilada, a
// guarda de latão e o cabo de chifre com anéis de metal; manchada de sangue
export function peixeira() {
  const g = new THREE.Group();
  const handle = part(new THREE.CylinderGeometry(0.02, 0.017, 0.17, 10), 0x2a1c16);
  handle.position.y = 0.05;
  g.add(handle);
  for (const y of [0.0, 0.05, 0.1]) {
    const ring = part(new THREE.CylinderGeometry(0.021, 0.021, 0.008, 10), 0xc8c4bc, { outline: false });
    ring.position.y = y;
    g.add(ring);
  }
  const pommel = part(new THREE.SphereGeometry(0.022, 10, 8), 0xc8a048);
  pommel.position.y = 0.14;
  pommel.scale.set(1, 0.8, 1);
  g.add(pommel);
  const bolster = part(new THREE.BoxGeometry(0.07, 0.025, 0.03), 0xc8a048);
  bolster.position.y = -0.04;
  g.add(bolster);
  // dorso reto e gume reto que só cai na ponta (o perfil da peixeira)
  const sh = new THREE.Shape();
  const L = 0.5;
  sh.moveTo(-0.022, 0);
  sh.lineTo(-0.022, -L * 0.86);
  sh.quadraticCurveTo(-0.02, -L * 0.96, 0.004, -L);
  sh.quadraticCurveTo(0.03, -L * 0.85, 0.028, -L * 0.7);
  sh.lineTo(0.026, 0);
  sh.lineTo(-0.022, 0);
  const blade = part(extrude(sh, 0.006), 0xd4d0cc, { mat: toon(0xd4d0cc, { emissive: 0x1a0c0c }) });
  blade.position.y = -0.05;
  blade.rotation.y = Math.PI / 2;
  g.add(blade);
  const groove = part(new THREE.BoxGeometry(0.008, L * 0.7, 0.004), 0x9a9692, { outline: false }); // o vinco do dorso
  groove.position.set(0.0045, -0.05 - L * 0.38, -0.012); // na face da lâmina, perto do dorso
  g.add(groove);
  const blood = part(extrude(bladeShape(0.2, 0.034, 0.004, 0.6), 0.0075), 0x8a1010, { outline: false });
  blood.position.y = -0.3;
  blood.rotation.y = Math.PI / 2;
  g.add(blood);
  return g;
}

// o LAMPIÃO de espinhos: corpo vermelho, vidro com a chama acesa, espinhos em volta e a alça
export function spikedLantern() {
  const g = new THREE.Group();
  const red = 0xa0141c;
  const base = part(new THREE.CylinderGeometry(0.06, 0.07, 0.04, 10), red);
  base.position.y = -0.12;
  g.add(base);
  const cap = part(new THREE.ConeGeometry(0.065, 0.07, 10), red);
  cap.position.y = 0.06;
  g.add(cap);
  const glass = part(new THREE.CylinderGeometry(0.05, 0.05, 0.13, 10), 0xffb050, { mat: toon(0xffb050, { emissive: 0xff7a1a, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 }), outline: false });
  glass.position.y = -0.035;
  g.add(glass);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), glowMat(0xffd070, 0.95));
  flame.scale.y = 1.6;
  flame.position.y = -0.04;
  g.add(flame);
  for (const s of [-1, 1]) { // as barras de proteção e os espinhos
    const bar = part(new THREE.BoxGeometry(0.012, 0.16, 0.012), red);
    bar.position.set(s * 0.058, -0.035, 0);
    g.add(bar);
    for (const y of [-0.1, 0.02]) {
      const sp = part(new THREE.ConeGeometry(0.008, 0.05, 4), 0xc8c4bc, { outline: false });
      sp.position.set(s * 0.085, y, 0);
      sp.rotation.z = -s * Math.PI / 2;
      g.add(sp);
    }
  }
  const handle = part(new THREE.TorusGeometry(0.04, 0.005, 4, 10, Math.PI), 0x2a2420, { outline: false });
  handle.position.y = 0.1;
  g.add(handle);
  g.userData.flame = flame;
  return g;
}

// o PINGENTE de Tenebris: o círculo com os triângulos (o medalhão que o Quibungo roubou)
export function tenebrisPendant() {
  const g = new THREE.Group();
  const bronze = toon(0xb07848, { emissive: 0x1a0c06 });
  const ring = part(new THREE.TorusGeometry(0.035, 0.005, 4, 16), 0, { mat: bronze });
  g.add(ring);
  for (let k = 0; k < 3; k++) {
    const bar = part(new THREE.BoxGeometry(0.06, 0.006, 0.006), 0, { mat: bronze });
    bar.rotation.z = (k / 3) * Math.PI;
    g.add(bar);
  }
  return g;
}

// NUNCHAKU DA CARINA (wiki "Carina Leone", Arsenal: o nunchaku AZUL; no 4º episódio de Calamidade ela o deixa DOURADO,
// bastões e corrente, com o brasão dos Leone nas pontas): o bastão da mão na origem seguindo para -Y, a corrente curta e
// o segundo bastão solto, um pouco aberto (o giro). `gold`: a versão aprimorada (a forma Todos os Leone)
export function nunchaku({ gold = false } = {}) {
  // o DOURADO da forma Todos os Leone vem do Blender (tools/blender/npc_carina_nunchaku.py, pela arte oficial): o
  // "LEONE" gravado, as faixas escuras, a cabeça de leão nas pontas; o bastão B pende solto na corrente (ropeChain)
  if (gold) {
    const m = buildNpcModel('carina_nunchaku', { outline: 0.004, noOutline: ['text', 'lion', 'band'] });
    if (m) {
      const joints = ['n0', 'n1', 'n2', 'n3', 'stickB'].map(m.joint);
      if (joints.every(Boolean)) m.root.userData.tick = ropeChain(joints, new THREE.Vector3(0, -0.33, 0), { damping: 0.975 });
      return m.root;
    }
  }
  const g = new THREE.Group();
  const goldMat = toon(0xe0b030, { emissive: 0x3a2604 });
  const blue = gold ? 0 : 0x2a5ad0, ring = gold ? 0 : 0xb8b8c0;
  const opt = (o = {}) => (gold ? { ...o, mat: goldMat } : o);
  const L = 0.3;
  const stick = (len) => {
    const s = new THREE.Group();
    const body = part(new THREE.CylinderGeometry(0.017, 0.015, len, 8), blue, opt());
    body.position.y = -len / 2;
    s.add(body);
    for (const y of [-0.01, -len + 0.01]) {
      const cap = part(new THREE.CylinderGeometry(0.0185, 0.0185, 0.014, 8), ring, opt({ outline: false }));
      cap.position.y = y;
      s.add(cap);
    }
    return s;
  };
  const a = stick(L);
  a.position.y = 0.08; // o punho segura perto da ponta de cima
  g.add(a);
  const links = 4;
  for (let i = 0; i < links; i++) {
    const l = part(new THREE.TorusGeometry(0.008, 0.0022, 4, 8), ring, opt({ outline: false }));
    l.position.y = 0.08 - L - 0.008 - i * 0.013;
    l.rotation.y = i % 2 ? Math.PI / 2 : 0;
    g.add(l);
  }
  const b = stick(L);
  b.position.y = 0.08 - L - links * 0.013 - 0.004;
  b.rotation.z = 0.35;
  g.add(b);
  return g;
}

// GLOCK SILENCIADA DA CARINA (cânone: dourada, com a CABEÇA DE LEÃO no cabo): cano para -Y, topo em +Z, o silenciador na
// ponta; userData.muzzle na boca do silenciador
export function glockLeone() {
  // o modelo do Blender (tools/blender/npc_carina_glock.py): o ferrolho com as ranhuras, o cabo com a cabeça de leão e o
  // silenciador comprido da arte oficial; a junta J_muzzle é a boca do silenciador
  const m = buildNpcModel('carina_glock', { outline: 0.003, noOutline: ['lion'] });
  if (m) {
    m.root.userData.muzzle = m.joint('muzzle') || m.root;
    return m.root;
  }
  const g = new THREE.Group();
  const gold = toon(0xd4a838, { emissive: 0x2a1a04 });
  const dark = 0x1c1c20;
  const slide = part(new THREE.BoxGeometry(0.03, 0.19, 0.036), 0, { mat: gold });
  slide.position.set(0, -0.06, 0.03);
  g.add(slide);
  const frame = part(new THREE.BoxGeometry(0.028, 0.15, 0.022), 0, { mat: gold });
  frame.position.set(0, -0.05, 0.004);
  g.add(frame);
  const grip = part(new THREE.BoxGeometry(0.028, 0.048, 0.1), 0, { mat: gold });
  grip.position.set(0, 0.004, -0.04);
  grip.rotation.x = -0.22;
  g.add(grip);
  const guard = part(new THREE.TorusGeometry(0.016, 0.003, 4, 10, Math.PI), dark, { outline: false });
  guard.position.set(0, -0.04, -0.008);
  guard.rotation.set(0, Math.PI / 2, Math.PI);
  g.add(guard);
  // a cabeça de leão no pé do cabo: o rosto e a juba
  const lion = part(new THREE.SphereGeometry(0.016, 10, 8), 0, { mat: gold, outline: false });
  lion.position.set(0, 0.022, -0.09);
  g.add(lion);
  const mane = part(new THREE.TorusGeometry(0.017, 0.006, 5, 12), 0xa07818, { outline: false });
  mane.position.copy(lion.position);
  mane.rotation.y = Math.PI / 2;
  g.add(mane);
  const sil = part(new THREE.CylinderGeometry(0.015, 0.015, 0.13, 10), dark);
  sil.position.set(0, -0.215, 0.03);
  g.add(sil);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.285, 0.03);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// MANGUAL DE MARCO LEONE (wiki "Carina Leone", Arsenal: "um mangual decorado, utilizado por Marco Leone em sua juventude";
// depois de "Olhos" a Carina passa a usá-lo): o cabo de madeira com as faixas douradas para -Y, a corrente e a bola de
// espinhos pendendo, com o brasão dos Leone
export function mangual() {
  // o modelo do Blender (tools/blender/npc_carina_flail.py, pela arte oficial "Mangual de Marco Leone em Calamidade"): o
  // cabo de metal com os colares de bronze, a corrente longa e a CABEÇA DE LEÃO com a juba em pontas; a corrente é uma
  // corda de verdade (ropeChain): a bola fica para trás no golpe, gira e pende quando ela para
  const m = buildNpcModel('carina_flail', { outline: 0.004, noOutline: ['chain', 'lion'] });
  if (m) {
    const joints = [...Array.from({ length: 12 }, (_, i) => m.joint('c' + i)), m.joint('ball')];
    if (joints.every(Boolean)) m.root.userData.tick = ropeChain(joints, new THREE.Vector3(0, -0.09, 0));
    return m.root;
  }
  const g = new THREE.Group();
  const gold = toon(0xd4a838, { emissive: 0x2a1a04 });
  const handle = part(new THREE.CylinderGeometry(0.019, 0.017, 0.34, 8), 0x4a2c18);
  handle.position.y = -0.09;
  g.add(handle);
  for (const y of [0.07, -0.25]) {
    const band = part(new THREE.CylinderGeometry(0.023, 0.023, 0.03, 8), 0, { mat: gold, outline: false });
    band.position.y = y;
    g.add(band);
  }
  const links = 6;
  for (let i = 0; i < links; i++) {
    const l = part(new THREE.TorusGeometry(0.011, 0.003, 4, 8), 0x9a9aa2, { outline: false });
    l.position.set(0.006 * i, -0.28 - i * 0.018, 0);
    l.rotation.y = i % 2 ? Math.PI / 2 : 0;
    g.add(l);
  }
  const bc = new THREE.Vector3(0.045, -0.4, 0);
  const ball = part(new THREE.SphereGeometry(0.055, 12, 10), 0x2a2a30);
  ball.position.copy(bc);
  g.add(ball);
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, -0.7, 0], [0.7, 0, 0.7], [-0.7, 0, -0.7], [0, 0.7, -0.7], [0, -0.7, 0.7]];
  for (const d of dirs) {
    const v = new THREE.Vector3(...d).normalize();
    const sp = part(new THREE.ConeGeometry(0.014, 0.04, 5), 0xc8c4bc, { outline: false });
    sp.position.copy(bc).addScaledVector(v, 0.064);
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    g.add(sp);
  }
  const crest = part(new THREE.TorusGeometry(0.03, 0.006, 5, 14), 0, { mat: gold, outline: false });
  crest.position.copy(bc);
  crest.rotation.y = Math.PI / 2;
  g.add(crest);
  return g;
}

// MARTELO DO RUBENS (wiki "Rubens Naluti", Arsenal: martelo de guerra longo): cabo de madeira escura com anéis de prata
// e ornamentos dourados, cabeça de aço com a face de impacto para -Z, o espigão para +Z e a ponta no alto. Cabeça
// em -Y, como o machado do Balu
export function martelo() {
  const g = new THREE.Group();
  const steel = toon(0xb8bcc4);
  const silver = toon(0xd8dce2, { emissive: 0x101014 });
  const gold = toon(0xd4a838, { emissive: 0x2a1a04 });
  const handle = part(new THREE.CylinderGeometry(0.022, 0.027, 1.0, 10), 0x3a2618);
  handle.position.y = -0.3;
  g.add(handle);
  for (const y of [0.17, 0.02, -0.2, -0.62]) {
    const band = part(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 10), 0, { mat: silver, outline: false });
    band.position.y = y;
    g.add(band);
  }
  // espiral dourada entre os anéis e o pomo dourado
  const pts = [];
  for (let i = 0; i <= 80; i++) { const t = i / 80; const a = t * 7 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * 0.026, -0.2 - t * 0.42, Math.sin(a) * 0.026)); }
  g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.004, 4, false), 0, { mat: gold, outline: false }));
  const pommel = part(new THREE.SphereGeometry(0.034, 10, 8), 0, { mat: gold });
  pommel.position.y = 0.21;
  g.add(pommel);
  const head = new THREE.Group();
  head.position.y = -0.84;
  g.add(head);
  head.add(part(new THREE.BoxGeometry(0.075, 0.13, 0.12), 0x2a2a30)); // o olho onde o cabo entra
  const face = part(new THREE.CylinderGeometry(0.068, 0.06, 0.14, 8), 0, { mat: steel });
  face.rotation.x = Math.PI / 2;
  face.position.z = -0.12;
  head.add(face);
  const rim = part(new THREE.CylinderGeometry(0.071, 0.071, 0.02, 8), 0, { mat: gold, outline: false });
  rim.rotation.x = Math.PI / 2;
  rim.position.z = -0.07;
  head.add(rim);
  const spike = part(new THREE.ConeGeometry(0.035, 0.17, 6), 0, { mat: steel });
  spike.rotation.x = Math.PI / 2;
  spike.position.z = 0.14;
  head.add(spike);
  const top = part(new THREE.ConeGeometry(0.022, 0.12, 6), 0, { mat: steel });
  top.rotation.x = Math.PI;
  top.position.y = -0.12;
  head.add(top);
  for (const s of [-1, 1]) { // os pequenos espinhos laterais da cabeça
    const sp = part(new THREE.ConeGeometry(0.012, 0.05, 5), 0, { mat: steel, outline: false });
    sp.rotation.z = s * Math.PI / 2;
    sp.position.set(-s * 0.06, 0, -0.12);
    head.add(sp);
  }
  return g;
}

// GLOCK SILENCIADA (Rubens): a pistola preta comum, com o silenciador
export function glockSilenciada() {
  const g = new THREE.Group();
  const black = toon(0x1a1a1e);
  const slide = part(new THREE.BoxGeometry(0.03, 0.19, 0.036), 0, { mat: black });
  slide.position.set(0, -0.06, 0.03);
  g.add(slide);
  const frame = part(new THREE.BoxGeometry(0.028, 0.15, 0.022), 0x2a2a2e);
  frame.position.set(0, -0.05, 0.004);
  g.add(frame);
  const grip = part(new THREE.BoxGeometry(0.028, 0.048, 0.1), 0, { mat: black });
  grip.position.set(0, 0.004, -0.04);
  grip.rotation.x = -0.22;
  g.add(grip);
  const sil = part(new THREE.CylinderGeometry(0.015, 0.015, 0.13, 10), 0x101012);
  sil.position.set(0, -0.215, 0.03);
  g.add(sil);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.285, 0.03);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// BALESTRA DA BEATRICE (wiki "Beatrice Portinari", Arsenal: "carregada com virotes e com dois LEDs para iluminação nas
// extremidades"; a miniatura: preta e compacta, a mira de ponto vermelho em cima). Corpo para -Y, topo em +Z, os
// braços do arco abertos em X na frente, a corda e o virote armado
export function balestra() {
  const g = new THREE.Group();
  const black = toon(0x1a1a1e);
  const dark = 0x2a2a30;
  const stock = part(new THREE.BoxGeometry(0.04, 0.36, 0.05), 0, { mat: black });
  stock.position.y = -0.12;
  g.add(stock);
  const grip = part(new THREE.BoxGeometry(0.034, 0.05, 0.11), dark);
  grip.position.set(0, 0.0, -0.06);
  grip.rotation.x = -0.25;
  g.add(grip);
  const butt = part(new THREE.BoxGeometry(0.036, 0.12, 0.07), 0, { mat: black });
  butt.position.set(0, 0.11, -0.01);
  g.add(butt);
  // os braços do arco: curvos, para trás nas pontas
  const pts = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12 * 2 - 1; pts.push(new THREE.Vector3(t * 0.26, -0.29 + Math.abs(t) ** 1.6 * 0.07, 0.01)); }
  const limbs = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 5, false), 0, { mat: black });
  g.add(limbs);
  const string = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pts[0], new THREE.Vector3(0, -0.16, 0.01), pts[12]]), 8, 0.0025, 3, false), toon(0xb8b4ac));
  g.add(string);
  const led = glowMat(0xf4f0d8, 0.95);
  for (const s of [-1, 1]) { // os dois LEDs nas extremidades
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), led);
    l.position.set(s * 0.26, -0.22, 0.01);
    g.add(l);
  }
  const bolt = part(new THREE.CylinderGeometry(0.005, 0.005, 0.26, 6), 0x6a5a48, { outline: false });
  bolt.position.set(0, -0.26, 0.032);
  g.add(bolt);
  const tip = part(new THREE.ConeGeometry(0.012, 0.035, 6), 0xc8ccd2, { outline: false });
  tip.rotation.x = Math.PI;
  tip.position.set(0, -0.405, 0.032);
  g.add(tip);
  const sight = part(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 10), 0, { mat: black });
  sight.position.set(0, -0.08, 0.05);
  g.add(sight);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), glowMat(0xff2a20, 0.95));
  dot.position.set(0, -0.112, 0.05);
  g.add(dot);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.42, 0.032);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// GLOCK 17 DO CASAL CARVALHO (wiki "Fernando Carvalho" / "Luciano Carvalho", Arsenal: "pistola semiautomática com
// capacidade do carregador de 17 cartuchos 9mm"): a Glock preta comum, sem silenciador. Cano para -Y, como as outras
export function glock17({ steel = 0x232329, frame = 0x17171a, muzzleAt = 0.16 } = {}) {
  return semiauto({ steel, frame, L: 0.158, h: 0.03, w: 0.02, scale: 1 }, muzzleAt);
}

// A PISTOLA SEMIAUTOMÁTICA de lado: ferrolho com as estrias de armar e a janela de ejeção, armação, guarda-mato, gatilho, punho
// inclinado e as miras. L = do punho à boca do cano; h/w = altura e largura do ferrolho
export function semiauto({ steel, frame, L, h, w, scale }, muzzleAt = L) {
  const g = new THREE.Group();
  const st = toon(steel, { emissive: 0x060608 }), fr = toon(frame), dk = toon(0x0c0c0e);
  const at = (geo, mat, x, f, u, outline = false) => { const m = part(geo, 0, { mat, outline }); m.position.set(x, -f, u); g.add(m); return m; };
  const u0 = 0.018, u1 = u0 + h;
  perfil(g, [[-0.034, u0], [-0.036, u1 - 0.004], [-0.03, u1], [L - 0.006, u1], [L, u1 - 0.007], [L, u0 + 0.004], [L - 0.012, u0]], w, st);
  // a armação com o rabo de castor, o punho inclinado para trás e a base do carregador
  perfil(g, [[-0.038, 0.016], [L - 0.02, 0.016], [L - 0.022, 0.002], [0.05, 0], [0.026, -0.004], [0.006, -0.082, 0.02, -0.04], [-0.036, -0.084], [-0.026, -0.02, -0.036, -0.046], [-0.044, 0.008, -0.03, -0.002]], w * 0.86, fr);
  perfil(g, [[0.01, -0.082], [0.008, -0.091], [-0.04, -0.093], [-0.038, -0.084]], w * 0.95, dk);
  // o guarda-mato (a frente reta e o gatilho dentro)
  for (const seg of [[[0.026, -0.026], [0.066, -0.028], [0.066, -0.0225], [0.026, -0.0205]], [[0.062, -0.027], [0.0675, -0.025], [0.0665, 0.004], [0.061, 0.004]]]) perfil(g, seg, w * 0.3, fr);
  perfil(g, [[0.04, 0.002], [0.045, -0.018, 0.037, -0.008], [0.04, -0.019], [0.034, 0.002, 0.032, -0.008]], w * 0.25, dk, false);
  for (let i = 0; i < 5; i++) at(new THREE.BoxGeometry(w + 0.011, 0.0028, h * 0.68), dk, 0, -0.027 + i * 0.0065, u0 + h * 0.52); // estrias
  at(new THREE.BoxGeometry(w * 0.55, 0.034, 0.003), dk, -w * 0.32, 0.052, u1 + 0.0035); // janela de ejeção
  at(new THREE.BoxGeometry(0.0035, 0.034, h * 0.42), dk, -w / 2 - 0.0035, 0.052, u1 - h * 0.18);
  at(new THREE.BoxGeometry(w * 0.8, 0.007, 0.008), dk, 0, -0.028, u1 + 0.006); // alça e massa de mira
  at(new THREE.BoxGeometry(0.0045, 0.006, 0.008), dk, 0, L - 0.012, u1 + 0.006);
  at(new THREE.CylinderGeometry(h * 0.24, h * 0.24, 0.006, 10), dk, 0, L + 0.003, u0 + h * 0.52);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -muzzleAt, u0 + h * 0.52);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  g.scale.setScalar(scale);
  return g;
}

// COQUETEL MOLOTOV DO TRISTAN (wiki "Tristan Monteiro", Arsenal; a arte promocional de Desconjuração: a garrafa VERDE
// com o pano claro enfiado no gargalo e pendurado). Gargalo para -Y, como as outras armas na mão
export function molotov() {
  const g = new THREE.Group();
  const glass = new THREE.MeshToonMaterial({ color: 0x4a7a2a, transparent: true, opacity: 0.85 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, 0.16, 12), glass);
  body.position.y = 0.04;
  g.add(body);
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.04, 0.05, 12), glass);
  shoulder.position.y = -0.065;
  g.add(shoulder);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.06, 10), glass);
  neck.position.y = -0.12;
  g.add(neck);
  const fuel = part(new THREE.CylinderGeometry(0.034, 0.036, 0.1, 12), 0xc8a040, { outline: false });
  fuel.position.y = 0.07;
  g.add(fuel);
  const rag = part(new THREE.BoxGeometry(0.03, 0.12, 0.012), 0xe8dcc0);
  rag.position.set(0.012, -0.19, 0);
  rag.rotation.z = 0.25;
  g.add(rag);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 8), glowMat(0xffa030, 0.95));
  flame.position.set(0.026, -0.27, 0);
  flame.rotation.z = Math.PI;
  g.add(flame);
  g.userData.flame = flame;
  return g;
}

// LANÇA-CHAMAS DO TRISTAN (a arte promocional de Desconjuração; HQ6, o marcador "Cano Dispersante"): os DOIS TANQUES
// bege lado a lado numa armação preta com as alças e o aviso DANGER, a mangueira saindo de baixo. Montado nas costas
export function flameTanks() {
  const g = new THREE.Group();
  const tan = 0xc8a676;
  const black = toon(0x1a1a1e);
  for (const s of [-1, 1]) {
    const t = part(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 16), tan);
    t.position.set(s * 0.08, 0, 0);
    g.add(t);
    for (const y of [-0.23, 0.23]) {
      const cap = part(new THREE.SphereGeometry(0.075, 14, 8, 0, Math.PI * 2, y > 0 ? 0 : Math.PI / 2, Math.PI / 2), tan);
      cap.position.set(s * 0.08, y, 0);
      g.add(cap);
    }
    const valve = part(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 8), 0x2a2a2e);
    valve.position.set(s * 0.08, 0.32, 0);
    g.add(valve);
  }
  for (const y of [-0.2, 0.0, 0.2]) { // a armação e as cintas
    const bar = part(new THREE.BoxGeometry(0.34, 0.025, 0.17), 0, { mat: black });
    bar.position.y = y;
    g.add(bar);
  }
  for (const s of [-1, 1]) {
    const rail = part(new THREE.BoxGeometry(0.02, 0.6, 0.02), 0, { mat: black });
    rail.position.set(s * 0.17, 0, 0.07);
    g.add(rail);
  }
  const sign = part(new THREE.BoxGeometry(0.06, 0.14, 0.006), 0xd8c8a0, { outline: false });
  sign.position.set(0.08, -0.06, -0.077);
  g.add(sign);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.3, 0), new THREE.Vector3(-0.08, -0.4, -0.05), new THREE.Vector3(-0.22, -0.36, -0.12), new THREE.Vector3(-0.3, -0.2, -0.16),
  ]), 16, 0.018, 6, false), toon(0xc8a676));
  g.add(hose);
  return g;
}

// a LANÇA do lança-chamas (preta, o gatilho e o bico largo com o piloto aceso). Cano para -Y
export function flameLance() {
  const g = new THREE.Group();
  const black = toon(0x1c1c20);
  const pipe = part(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 10), 0, { mat: black });
  pipe.position.y = -0.18;
  g.add(pipe);
  const grip = part(new THREE.BoxGeometry(0.03, 0.04, 0.1), 0, { mat: black });
  grip.position.set(0, 0.0, -0.045);
  grip.rotation.x = -0.25;
  g.add(grip);
  const fore = part(new THREE.BoxGeometry(0.03, 0.035, 0.08), 0, { mat: black });
  fore.position.set(0, -0.24, -0.035);
  g.add(fore);
  const nozzle = part(new THREE.CylinderGeometry(0.04, 0.028, 0.1, 12), 0x2a2a2e);
  nozzle.position.y = -0.47;
  g.add(nozzle);
  const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), glowMat(0x4ab0ff, 0.9));
  pilot.position.set(0, -0.5, 0.03);
  g.add(pilot);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.53, 0);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// a lanterna presa embaixo do cano da Glock com silenciador do Tristan (wiki: "Glock com silenciador e lanterna")
export function glockTatica() {
  const g = glockSilenciada();
  const light = part(new THREE.BoxGeometry(0.026, 0.07, 0.03), 0x1a1a1e);
  light.position.set(0, -0.11, -0.01);
  g.add(light);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.012, 10), glowMat(0xfff4d0, 0.9));
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, -0.146, -0.01);
  g.add(lens);
  return g;
}

// ESPINGARDA DA IVETE (wiki "Ivete Beicur", Arsenal: "Um modelo padrão de espingarda equipado com um cinto de munições
// em sua coronha"; a arte promocional de Desconjuração): espingarda de bomba de madeira, o cinto de cartuchos vermelhos
// na coronha e a bandoleira de couro
export function ivetePump() {
  const g = new THREE.Group();
  const wood = 0x6a3e22;
  const stock = part(new THREE.BoxGeometry(0.05, 0.3, 0.1), wood);
  stock.position.set(0, 0.24, -0.03);
  stock.rotation.x = 0.12;
  g.add(stock);
  const butt = part(new THREE.BoxGeometry(0.055, 0.04, 0.12), 0x241812);
  butt.position.set(0, 0.39, -0.05);
  g.add(butt);
  // o cinto de munição na coronha: a faixa de couro e os cartuchos vermelhos de ponta dourada
  const belt = part(new THREE.BoxGeometry(0.062, 0.12, 0.08), 0x3a2416);
  belt.position.set(0, 0.22, -0.03);
  belt.rotation.x = 0.12;
  g.add(belt);
  for (let i = 0; i < 4; i++) {
    for (const s of [1, -1]) {
      const shell = part(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 6), 0xb81c1c, { outline: false });
      shell.position.set(s * 0.034, 0.18 + i * 0.026, -0.03);
      shell.rotation.x = Math.PI / 2;
      g.add(shell);
      const cap = part(new THREE.CylinderGeometry(0.0095, 0.0095, 0.012, 6), 0xd8b040, { outline: false });
      cap.position.set(s * 0.034, 0.18 + i * 0.026, 0.0);
      cap.rotation.x = Math.PI / 2;
      g.add(cap);
    }
  }
  const grip = part(new THREE.BoxGeometry(0.045, 0.08, 0.05), wood);
  grip.position.set(0, 0.06, -0.04);
  g.add(grip);
  const body = part(new THREE.BoxGeometry(0.055, 0.2, 0.08), 0x26262a);
  body.position.y = -0.06;
  g.add(body);
  const trigger = part(new THREE.TorusGeometry(0.022, 0.005, 4, 8, Math.PI), 0x1c1c1e, { outline: false });
  trigger.position.set(0, 0.0, -0.05);
  trigger.rotation.y = Math.PI / 2;
  g.add(trigger);
  const barrel = part(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 10), 0x1c1c1e);
  barrel.position.set(0, -0.45, 0.018);
  g.add(barrel);
  const tube = part(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 8), 0x2a2a2e);
  tube.position.set(0, -0.38, -0.018);
  g.add(tube);
  const pump = part(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10), wood);
  pump.position.set(0, -0.32, -0.018);
  g.add(pump);
  for (let i = 0; i < 4; i++) {
    const ridge = part(new THREE.TorusGeometry(0.031, 0.004, 4, 10), 0x4a2a16, { outline: false });
    ridge.position.set(0, -0.27 - i * 0.032, -0.018);
    ridge.rotation.x = Math.PI / 2;
    g.add(ridge);
  }
  const bead = part(new THREE.SphereGeometry(0.008, 6, 4), 0xd8d0c0, { outline: false });
  bead.position.set(0, -0.74, 0.04);
  g.add(bead);
  // a bandoleira: do cano à coronha, pendurada
  const pts = [new THREE.Vector3(0, -0.5, -0.03), new THREE.Vector3(0, -0.2, -0.12), new THREE.Vector3(0, 0.15, -0.13), new THREE.Vector3(0, 0.36, -0.1)];
  const sling = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.008, 4, false), 0x2a1a10, { outline: false });
  g.add(sling);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.76, 0.018);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// GARRAFA DO SUVACO SECO (a Ivete é BARWOMAN; PROPOSTA de arma): long neck de vidro âmbar com o rótulo
export function barBottle() {
  const g = new THREE.Group();
  const glass = new THREE.MeshToonMaterial({ color: 0x7a4a14, transparent: true, opacity: 0.9 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.037, 0.15, 12), glass);
  body.position.y = 0.05;
  g.add(body);
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.035, 0.05, 12), glass);
  shoulder.position.y = -0.05;
  g.add(shoulder);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.08, 10), glass);
  neck.position.y = -0.115;
  g.add(neck);
  const label = part(new THREE.CylinderGeometry(0.0375, 0.0385, 0.06, 12, 1, true), 0xe8d8a8, { outline: false });
  label.position.y = 0.05;
  g.add(label);
  const cap = part(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), 0xc8a030, { outline: false });
  cap.position.y = -0.16;
  g.add(cap);
  return g;
}

// TACO DE SINUCA da Ivete (o Suvaco Seco tinha mesa de sinuca — cânone: a partida do Rubens com o Balu): madeira clara
// afinando até a ponteira, a coronha escura com o anel de metal, a virola branca e o giz azul na ponta. Pega pela
// coronha: o taco desce em -Y como o martelo do Rubens
export function poolCue() {
  const g = new THREE.Group();
  const butt = part(new THREE.CylinderGeometry(0.016, 0.019, 0.5, 10), 0x2a160c);
  butt.position.y = 0.07;
  g.add(butt);
  const ring = part(new THREE.CylinderGeometry(0.0165, 0.0165, 0.02, 10), 0xc8c8cc, { outline: false });
  ring.position.y = -0.19;
  g.add(ring);
  const shaft = part(new THREE.CylinderGeometry(0.008, 0.0155, 0.92, 10), 0xe0c08a);
  shaft.position.y = -0.66;
  g.add(shaft);
  const ferrule = part(new THREE.CylinderGeometry(0.0082, 0.0082, 0.025, 8), 0xf2efe6, { outline: false });
  ferrule.position.y = -1.13;
  g.add(ferrule);
  const tip = part(new THREE.CylinderGeometry(0.0078, 0.0082, 0.01, 8), 0x3a7ad8, { outline: false });
  tip.position.y = -1.147;
  g.add(tip);
  g.userData.tip = tip;
  return g;
}

// ---------------------------------------------------------------- OS LUKIC E A ARTEMIS (Escriptas, 2026-11-12)
// A FOICE DO BORIS (referência do dono, 2026-11-12: "ele usa assim a foice, na maioria das lutas"): o cabo longo e
// escuro com a ponteira dourada, o CABO DA BENGALA do Damir saindo para trás perto do alto (a guarda), o CÍRCULO DOS
// LUKIC com a coroa de espinhos no topo e a LÂMINA DOURADA larga que desce do topo, quase paralela ao cabo, com a
// escrita gravada. Pegada de duas mãos: a mão direita na origem, o cabo sobe para trás (+Y, ~0,45 m) e desce para a
// frente (−Y, ~1,1 m) até a cabeça.
// cursed: a mesma foice ACESA (o Damir esfregou a bengala: o ouro e a escrita brilham) — Pela Família Lukic e a dupla
export function gadanha({ cursed = false } = {}) {
  // polimento 2026-11-13 contra as artes da wiki ("Gadanha de Boris" e "Foice de Boris em Calamidade"):
  // a GADANHA comum é toda de aço escuro, cabo fino com uma luva mais grossa perto da mão e a lâmina estreita em gancho;
  // o círculo dos Lukic, os espinhos, a escrita e o cabo da bengala são só da FOICE AMALDIÇOADA (cursed)
  const g = new THREE.Group();
  const steel = toon(0x2c2c32, { emissive: 0x08080a });
  const edgeM = toon(0x8a8c94, { emissive: 0x141418 });
  const shaft = part(new THREE.CylinderGeometry(0.018, 0.022, 1.56, 10), 0x1a1a1e);
  shaft.position.y = -0.32;
  g.add(shaft);
  // a luva do cabo (a parte mais grossa onde a mão de trás segura)
  const sleeve = part(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 10), 0, { mat: steel });
  sleeve.position.y = 0.12;
  g.add(sleeve);
  const ferrule = part(new THREE.CylinderGeometry(0.024, 0.02, 0.07, 10), cursed ? 0xc89a3a : 0x3a3a40);
  ferrule.position.y = 0.43;
  g.add(ferrule);
  const gold = cursed ? glowMat(0xf2c230, 0.95) : steel;
  // a cabeça: no desenho x = para a FRENTE do Boris, y = de volta para a pegada, z = espessura
  const hd = new THREE.Group();
  hd.rotation.y = Math.PI / 2;
  hd.position.y = -1.1;
  g.add(hd);
  const collar = part(new THREE.CylinderGeometry(0.03, 0.026, 0.06, 10), 0, { mat: steel });
  collar.position.y = -1.08;
  g.add(collar);
  const sh = new THREE.Shape();
  if (cursed) {
    // a lâmina LONGA da foice, descendo paralela ao cabo: escura, com a escrita acesa
    sh.moveTo(0.0, -0.04);
    sh.quadraticCurveTo(0.12, -0.1, 0.2, 0.02);
    sh.quadraticCurveTo(0.27, 0.4, 0.22, 0.9);
    sh.quadraticCurveTo(0.15, 0.44, 0.06, 0.12);
    sh.lineTo(0.0, -0.04);
  } else {
    // a gadanha: lâmina estreita em gancho
    sh.moveTo(0.0, -0.02);
    sh.quadraticCurveTo(0.1, -0.06, 0.16, 0.04);
    sh.quadraticCurveTo(0.2, 0.3, 0.17, 0.56);
    sh.quadraticCurveTo(0.12, 0.28, 0.04, 0.08);
    sh.lineTo(0.0, -0.02);
  }
  hd.add(part(extrude(sh, 0.01), 0, { mat: cursed ? toon(0x2a2418, { emissive: 0x140c04 }) : steel }));
  // o fio claro da lâmina
  const edge = new THREE.Shape();
  if (cursed) { edge.moveTo(0.06, 0.12); edge.quadraticCurveTo(0.15, 0.44, 0.22, 0.9); edge.quadraticCurveTo(0.165, 0.46, 0.085, 0.16); }
  else { edge.moveTo(0.04, 0.08); edge.quadraticCurveTo(0.12, 0.28, 0.17, 0.56); edge.quadraticCurveTo(0.135, 0.3, 0.06, 0.1); }
  const e1 = part(extrude(edge, 0.012), 0, { mat: cursed ? glowMat(0xffe9a8, 0.9) : edgeM, outline: false });
  e1.position.z = -0.001;
  hd.add(e1);
  if (cursed) {
    // "Nostis omnia perdet omnia" em sigilos de Conhecimento, ao longo da lâmina, dos dois lados
    const ink = glowMat(0xfff4d0, 0.95);
    for (let k = 0; k < 16; k++) {
      const t = 0.08 + k * 0.048;
      const x = 0.15 + 0.06 * Math.sin(t * 2.6);
      for (const z of [-0.008, 0.018]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.012 + (k % 3) * 0.006, 0.022, 0.002), ink);
        m.position.set(x + ((k * 7) % 3) * 0.006, t, z);
        hd.add(m);
      }
    }
    // o CÍRCULO DOS LUKIC no topo e a coroa de espinhos abrindo para cima
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 8, 24), gold);
    ring.position.set(0.1, -0.06, 0.006);
    hd.add(ring);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 20), gold);
    inner.position.set(0.1, -0.06, 0.008);
    hd.add(inner);
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.064, 20), glowMat(0xffb830, 0.55));
    core.position.set(0.1, -0.06, 0.004);
    hd.add(core);
    for (let k = 0; k < 5; k++) {
      const a = -0.55 + k * 0.28;
      const sp = new THREE.Shape();
      sp.moveTo(-0.016, 0);
      sp.lineTo(0, -0.14 - (k % 2) * 0.04);
      sp.lineTo(0.016, 0);
      const m = part(extrude(sp, 0.01), 0, { mat: toon(0x2a2418, { emissive: 0x2a1c06 }) });
      m.position.set(0.1 + Math.sin(a) * 0.075, -0.06 - Math.cos(a) * 0.075, 0.001);
      m.rotation.z = -a;
      hd.add(m);
    }
    // o CABO DA BENGALA do Damir encaixado no cabo: a curva (o castão) saindo para trás, como uma guarda
    const crook = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.26, 0), new THREE.Vector3(-0.05, 0.2, 0), new THREE.Vector3(-0.08, 0.13, 0), new THREE.Vector3(-0.07, 0.08, 0),
    ]);
    hd.add(part(new THREE.TubeGeometry(crook, 10, 0.014, 6, false), 0x141216));
    const cap = part(new THREE.SphereGeometry(0.016, 8, 6), 0, { mat: toon(0xc8ccd4, { emissive: 0x16181c }) });
    cap.position.set(-0.07, 0.08, 0);
    hd.add(cap);
    for (let k = 0; k < 9; k++) { // os sigilos de Conhecimento correndo pelo cabo
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.03, 0.012), gold);
      s2.position.set(0.022, -0.2 - k * 0.09, 0);
      s2.rotation.y = Math.PI / 2;
      g.add(s2);
    }
  }
  g.userData.tipLength = 1.3;
  return g;
}

// ELMO SANGRENTO (wiki, Itens Amaldiçoados): o capacete romano marrom-avermelhado com crista, as veias vermelhas
// acesas e a borda de dentes pingando sobre o rosto. Preso no soquete da cabeça (o centro do crânio)
export function elmoSangrento() {
  const g = new THREE.Group();
  const shell = toon(0x4a1e16, { emissive: 0x120403 });
  const dome = part(new THREE.SphereGeometry(0.135, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), 0, { mat: shell });
  dome.scale.set(1, 1.05, 1.12);
  g.add(dome);
  // as abas das bochechas e a nuca
  for (const s of [-1, 1]) {
    const cheek = part(new THREE.BoxGeometry(0.02, 0.12, 0.09), 0, { mat: shell });
    cheek.position.set(s * 0.12, -0.08, 0.04);
    cheek.rotation.z = s * 0.12;
    g.add(cheek);
  }
  const neck = part(new THREE.BoxGeometry(0.22, 0.05, 0.03), 0, { mat: shell });
  neck.position.set(0, -0.06, -0.14);
  neck.rotation.x = 0.5;
  g.add(neck);
  const crest = part(new THREE.BoxGeometry(0.03, 0.09, 0.26), 0x2a0a08);
  crest.position.set(0, 0.16, -0.01);
  g.add(crest);
  // os dentes da borda
  const tooth = toon(0xd8c8b0);
  for (let k = 0; k < 9; k++) {
    const a = -0.9 + (k / 8) * 1.8;
    const t = part(new THREE.ConeGeometry(0.01, 0.04, 4), 0, { mat: tooth, outline: false });
    t.rotation.x = Math.PI;
    t.position.set(Math.sin(a) * 0.13, -0.02, Math.cos(a) * 0.145);
    g.add(t);
  }
  // as veias vermelhas acesas
  const vein = glowMat(0xff2a1a, 0.9);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const pts = [];
    for (let i = 0; i <= 6; i++) { const u = i / 6; const r = Math.sin(0.3 + u * 1.1); pts.push(new THREE.Vector3(Math.sin(a + u * 0.5) * 0.14 * r, 0.02 + u * 0.11, Math.cos(a + u * 0.5) * 0.15 * r)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.004, 4, false), vein));
  }
  return g;
}

// A BENGALA DO DAMIR (wiki "Damir Lukic", Arsenal; arte "Bengala de Damir em Combate"): preta, fina e levemente
// curvada, com a ponteira de PRATA comprida e o castão de prata ANGULADO (tipo derby, saindo para o lado), não uma bola.
// Esfregada, acende sigilos dourados
export function bengalaDamir() {
  const g = new THREE.Group();
  const silver = toon(0xd0d4dc, { emissive: 0x16181c });
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0), new THREE.Vector3(0, -0.3, 0.012), new THREE.Vector3(0, -0.6, 0.016), new THREE.Vector3(0, -0.84, 0.006),
  ]);
  g.add(part(new THREE.TubeGeometry(curve, 16, 0.012, 8, false), 0x121014));
  const tip = part(new THREE.CylinderGeometry(0.012, 0.011, 0.07, 8), 0, { mat: silver });
  tip.position.set(0, -0.87, 0.004);
  g.add(tip);
  const collar = part(new THREE.CylinderGeometry(0.017, 0.015, 0.04, 10), 0, { mat: silver });
  collar.position.y = 0.0;
  g.add(collar);
  // o castão: uma cunha de prata que sobe e dobra para a frente (+z), afinando na ponta
  const sh = new THREE.Shape();
  sh.moveTo(-0.016, 0.0);
  sh.lineTo(0.016, 0.0);
  sh.quadraticCurveTo(0.02, 0.05, 0.03, 0.062);
  sh.lineTo(0.1, 0.05);
  sh.quadraticCurveTo(0.11, 0.06, 0.1, 0.07);
  sh.quadraticCurveTo(0.03, 0.1, -0.012, 0.074);
  sh.quadraticCurveTo(-0.022, 0.04, -0.016, 0.0);
  const head = part(extrude(sh, 0.022), 0, { mat: silver });
  head.rotation.y = -Math.PI / 2;
  head.position.set(-0.011, 0.012, 0);
  g.add(head);
  // os sigilos dourados (acendem quando ele amaldiçoa a bengala)
  const sig = new THREE.Group();
  const gold = glowMat(0xf2c230, 0.95);
  for (let k = 0; k < 8; k++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.026, 0.01), gold);
    const pt = curve.getPoint(0.12 + k * 0.1);
    s.position.set(pt.x + Math.cos(k * 1.3) * 0.013, pt.y, pt.z + Math.sin(k * 1.3) * 0.013);
    sig.add(s);
  }
  sig.visible = false;
  g.add(sig);
  g.userData.sigils = sig;
  g.userData.tipLength = 0.9;
  return g;
}

// A ESPADA MICROFONE DO CAIO (wiki "Caio Teles", Arsenal; artes "Arte Espada de Caio em Hexatombe" e "Arte Caio com
// Microfone"): uma espadona estilizada vermelho-escura, ENROLADA EM ARAME FARPADO, com um MICROFONE adaptado na outra
// ponta (a cabeça de grade presa por uma braçadeira). Empunhadura na origem, a lâmina para −Y, o microfone para +Y.
// userData.mic: o ponto da grade do microfone (o Berrão sai dali).
export function espadaMicrofone() {
  const g = new THREE.Group();
  const RED = 0x5a1a1c, WIRE = 0x8a8a90;
  const grip = part(new THREE.CylinderGeometry(0.02, 0.022, 0.24, 10), 0x1a1214);
  grip.position.y = 0.04;
  g.add(grip);
  for (let k = 0; k < 6; k++) { // a fita enrolada no cabo
    const band = part(new THREE.TorusGeometry(0.022, 0.004, 4, 12), 0x6e2a24, { outline: false });
    band.rotation.set(Math.PI / 2 + 0.35, 0, 0);
    band.position.y = -0.06 + k * 0.04;
    g.add(band);
  }
  // o MICROFONE na ponta de cima: a braçadeira, o corpo preto e a grade prateada
  const clamp = part(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 10), 0x3a3a3e, { mat: toon(0x3a3a3e, { emissive: 0x0a0a0c }) });
  clamp.position.y = 0.18;
  g.add(clamp);
  const body = part(new THREE.CylinderGeometry(0.026, 0.018, 0.13, 12), 0x121214);
  body.position.y = 0.26;
  g.add(body);
  const grille = part(new THREE.SphereGeometry(0.042, 14, 10), 0xb8b8c0, { mat: toon(0xb8b8c0, { emissive: 0x18181c }) });
  grille.position.y = 0.355;
  g.add(grille);
  const ring = part(new THREE.TorusGeometry(0.04, 0.005, 6, 16), 0x2a2a2e, { outline: false });
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.335;
  g.add(ring);
  const mic = new THREE.Object3D();
  mic.position.y = 0.36;
  g.add(mic);
  // a guarda: uma barra curta e torta
  const guard = part(new THREE.BoxGeometry(0.03, 0.04, 0.2), RED, { mat: toon(RED, { emissive: 0x1a0406 }) });
  guard.position.y = -0.1;
  guard.rotation.x = 0.08;
  g.add(guard);
  // a LÂMINA longa e estreita, com os dentes tortos nas bordas
  const L = 1.05;
  const sh = new THREE.Shape();
  sh.moveTo(-0.03, 0);
  const teeth = 9;
  for (let i = 1; i <= teeth; i++) {
    const y = -L * 0.92 * i / teeth;
    sh.lineTo(-0.03 + 0.006 * (i % 2), y + 0.03);
    sh.lineTo(-0.048 + 0.004 * (i % 3), y + 0.012);
    sh.lineTo(-0.028, y);
  }
  sh.lineTo(0, -L);
  for (let i = teeth; i >= 1; i--) {
    const y = -L * 0.92 * i / teeth;
    sh.lineTo(0.028, y);
    sh.lineTo(0.048 - 0.004 * ((i + 1) % 3), y + 0.016);
    sh.lineTo(0.03 - 0.006 * (i % 2), y + 0.03);
  }
  sh.lineTo(0.03, 0);
  sh.lineTo(-0.03, 0);
  const blade = part(extrude(sh, 0.014), RED, { mat: toon(RED, { emissive: 0x1a0406 }) });
  blade.rotation.y = Math.PI / 2;
  blade.position.y = -0.12;
  g.add(blade);
  // o ARAME FARPADO enrolado em espiral na lâmina, com as farpas
  const pts = [];
  const turns = 11;
  for (let i = 0; i <= turns * 12; i++) {
    const t = i / (turns * 12);
    const a = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * 0.03, -0.14 - t * L * 0.86, Math.sin(a) * 0.045));
  }
  g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 24, 0.0035, 4, false), WIRE, { outline: false, mat: toon(WIRE, { emissive: 0x101012 }) }));
  for (let i = 0; i < pts.length; i += 6) {
    const p = pts[i];
    const barb = part(new THREE.ConeGeometry(0.004, 0.024, 4), WIRE, { outline: false });
    barb.position.copy(p);
    barb.rotation.set(localRandom() * 3, localRandom() * 3, localRandom() * 3);
    g.add(barb);
  }
  g.userData.mic = mic;
  g.userData.tipLength = L + 0.12;
  return g;
}

// O CADERNINHO DO DAMIR: capa preta com o círculo dos Lukic em dourado; aberto, as páginas com os sigilos
export function caderninho() {
  const g = new THREE.Group();
  const cover = toon(0x141216);
  const page = toon(0xe6dcc4);
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.008, 0.12), cover);
    c.position.set(s * 0.041, 0, 0);
    c.rotation.z = s * -0.15;
    g.add(c);
    const pg = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.014, 0.112), page);
    pg.position.set(s * 0.039, 0.008, 0);
    pg.rotation.z = s * -0.15;
    g.add(pg);
  }
  const gold = glowMat(0xf2c230, 0.95);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.003, 6, 18), gold);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0.04, 0.017, 0);
  g.add(ring);
  return g;
}

// O REVÓLVER APACHE DA ARTEMIS (wiki "Artemis", Arsenal; arte "Pistola Apache da Artemis"): todo de aço escuro, a
// empunhadura virou SOCO INGLÊS (anéis para os dedos), SEM cano (foi removido) e uma LÂMINA ondulada saindo para a
// frente por baixo do tambor. Soca, corta e atira. Frente para −Y, como as outras armas de fogo
export function apache() {
  const g = new THREE.Group();
  const gun = toon(0x34363c, { emissive: 0x0a0a0c });
  const dark = toon(0x1c1c20);
  const blade = toon(0xb8bcc4, { emissive: 0x101214 });
  for (let k = 0; k < 4; k++) {
    const r = part(new THREE.TorusGeometry(0.016, 0.0055, 6, 14), 0, { mat: gun });
    r.rotation.y = Math.PI / 2;
    r.position.set(0, 0.03, -0.035 + k * 0.026);
    g.add(r);
  }
  const bar = part(new THREE.BoxGeometry(0.012, 0.016, 0.112), 0, { mat: gun });
  bar.position.set(0, 0.008, 0.004);
  g.add(bar);
  // a armação e o tambor, sem cano
  const frame = part(new THREE.BoxGeometry(0.016, 0.07, 0.04), 0, { mat: gun });
  frame.position.set(0, -0.02, 0.05);
  g.add(frame);
  const drum = part(new THREE.CylinderGeometry(0.024, 0.024, 0.05, 6), 0, { mat: dark });
  drum.position.set(0, -0.035, 0.056);
  g.add(drum);
  const hammer = part(new THREE.BoxGeometry(0.008, 0.02, 0.012), 0, { mat: dark });
  hammer.position.set(0, 0.014, 0.075);
  hammer.rotation.x = -0.5;
  g.add(hammer);
  // a lâmina ondulada (kris), da frente do tambor para a frente
  const sh = new THREE.Shape();
  const N = 10;
  sh.moveTo(0, 0);
  for (let k = 1; k <= N; k++) { const t = k / N; sh.lineTo(-0.012 * (1 - t) + 0.006 * Math.sin(t * 9), -t * 0.15); }
  for (let k = N - 1; k >= 0; k--) { const t = k / N; sh.lineTo(0.012 * (1 - t) + 0.006 * Math.sin(t * 9), -t * 0.15); }
  const bl = part(extrude(sh, 0.004), 0, { mat: blade });
  bl.rotation.y = -Math.PI / 2;
  bl.position.set(0.002, -0.06, 0.036);
  g.add(bl);
  // as veias roxas da arma amaldiçoada com Energia (cânone; acendem no ritual: userData.veins)
  const veins = new THREE.Group();
  const purple = glowMat(0xb06aff, 0.95);
  for (let k = 0; k < 4; k++) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.05, 0.003), purple);
    v.position.set(0.012, -0.03 - k * 0.018, 0.03 + (k % 2) * 0.012);
    v.rotation.x = 0.4 * (k % 2 ? 1 : -1);
    veins.add(v);
  }
  veins.visible = false;
  g.add(veins);
  g.userData.veins = veins;
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.065, 0.056); // sai da frente do tambor
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// O RIFLE DE PRECISÃO DA ARTEMIS (arte "Rifle de precisão da Artemis"): todo preto e moderno — coronha vazada, punho de
// pistola, CARREGADOR DE TAMBOR, empunhadura frontal, luneta, guarda-mão, alça de mira e cano fino com freio de boca.
// Mesma orientação do sniper(): cano em −Y, +Z para cima
export function rifleArtemis() {
  const g = new THREE.Group();
  const blk = toon(0x1e1e22, { emissive: 0x060608 });
  const mid = toon(0x34363c, { emissive: 0x0a0a0c });
  const box = (w, h, d, x, y, z, m = blk, rx = 0) => { const b = part(new THREE.BoxGeometry(w, h, d), 0, { mat: m }); b.position.set(x, y, z); b.rotation.x = rx; g.add(b); return b; };
  // a coronha vazada
  box(0.04, 0.24, 0.03, 0, 0.3, 0.035);
  box(0.04, 0.24, 0.03, 0, 0.3, -0.045);
  box(0.044, 0.03, 0.11, 0, 0.415, -0.005);
  box(0.036, 0.1, 0.05, 0, 0.17, 0.0);
  // a caixa da culatra e o trilho
  box(0.05, 0.42, 0.07, 0, -0.04, 0.0, mid);
  box(0.03, 0.4, 0.012, 0, -0.06, 0.042);
  // o punho de pistola
  box(0.032, 0.05, 0.1, 0, 0.1, -0.075, blk, 0.35);
  // o carregador de TAMBOR (eixo x), com as nervuras
  const drum = part(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 16), 0, { mat: blk });
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, -0.04, -0.1);
  g.add(drum);
  for (let k = 0; k < 6; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.003, 4, 20, Math.PI * 0.9), mid); r.rotation.y = Math.PI / 2; r.rotation.x = Math.PI * 0.55; r.position.set(-0.02 + k * 0.008, -0.04, -0.1); g.add(r); }
  // a empunhadura frontal
  box(0.028, 0.034, 0.08, 0, -0.2, -0.07, blk, -0.15);
  // o guarda-mão
  box(0.044, 0.22, 0.05, 0, -0.34, 0.0, mid);
  // a luneta com os dois anéis
  const scope = part(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 12), 0, { mat: blk });
  scope.position.set(0, -0.04, 0.085);
  g.add(scope);
  for (const [y, r] of [[0.1, 0.03], [-0.18, 0.032]]) { const c = part(new THREE.CylinderGeometry(r, r * 0.9, 0.05, 12), 0, { mat: blk }); c.position.set(0, y, 0.085); g.add(c); }
  for (const y of [0.02, -0.1]) box(0.012, 0.012, 0.04, 0, y, 0.06);
  // a alça de mira dobrada na frente do guarda-mão
  box(0.008, 0.012, 0.05, 0, -0.47, 0.04, blk, 0.4);
  // o cano fino e o freio de boca com as fendas
  const barrel = part(new THREE.CylinderGeometry(0.01, 0.012, 0.5, 8), 0, { mat: blk });
  barrel.position.y = -0.7;
  g.add(barrel);
  const brake = part(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 10), 0, { mat: mid });
  brake.position.y = -0.98;
  g.add(brake);
  for (let k = 0; k < 3; k++) box(0.04, 0.008, 0.012, 0, -0.95 - k * 0.025, 0, toon(0x0a0a0c));
  const muzzle = new THREE.Object3D();
  muzzle.position.y = -1.04;
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// BAQUETA DO ELOY (wiki, arte do Arsenal "Baquetas de Eloy"): a baqueta de madeira clara, grossa no cabo e afinando na
// ponta oval, MANCHADA DE SANGUE vermelho-escuro da metade para a ponta (ele estoca com elas). Empunhadura na origem,
// ponta para −Y. (PROPOSTA: a fita preta no cabo)
export function baqueta() {
  const g = new THREE.Group();
  const WOOD = 0xc89a64, BLOOD = 0x6a0c10;
  const L = 0.42;
  const shaft = part(new THREE.CylinderGeometry(0.0085, 0.0125, L, 10), WOOD);
  shaft.position.y = -L / 2 + 0.1;
  g.add(shaft);
  const tip = part(new THREE.SphereGeometry(0.012, 10, 8), WOOD);
  tip.scale.set(1, 1.6, 1);
  tip.position.y = -L + 0.09;
  g.add(tip);
  // o sangue: uma luva mais escura cobrindo a ponta e respingos subindo pela madeira
  const stain = part(new THREE.CylinderGeometry(0.0095, 0.0112, L * 0.42, 10), BLOOD, { outline: false, mat: toon(BLOOD, { emissive: 0x1a0204 }) });
  stain.position.y = -L + 0.09 + L * 0.21;
  g.add(stain);
  const tipBlood = part(new THREE.SphereGeometry(0.0135, 10, 8), BLOOD, { outline: false, mat: toon(BLOOD, { emissive: 0x1a0204 }) });
  tipBlood.scale.set(1, 1.55, 1);
  tipBlood.position.y = -L + 0.09;
  g.add(tipBlood);
  for (let i = 0; i < 5; i++) {
    const d = part(new THREE.SphereGeometry(0.006, 6, 5), BLOOD, { outline: false });
    const a = i * 2.3;
    d.scale.set(1, 2.2, 0.6);
    d.position.set(Math.cos(a) * 0.0105, -L * 0.42 + 0.09 + i * 0.03, Math.sin(a) * 0.0105);
    g.add(d);
  }
  const tape = part(new THREE.CylinderGeometry(0.0135, 0.0135, 0.07, 10), 0x141416, { outline: false });
  tape.position.y = 0.06;
  g.add(tape);
  g.userData.tipLength = L - 0.08;
  return g;
}

// ESPADA DA SABARA (wiki, arte do Arsenal "Espada de Sabara"): a lâmina longa e reta MANCHADA DE SANGUE, a GUARDA
// CURVA cor de cobre/dourado, o cabo marrom e o POMO REDONDO. "Mais letal contra quem está sangrando" (o jogo lê isso
// no def). Empunhadura na origem, lâmina para −Y.
export function espadaSabara() {
  const g = new THREE.Group();
  const COPPER = 0xc88a40, BLOOD = 0x7a0a10;
  const grip = part(new THREE.CylinderGeometry(0.018, 0.02, 0.17, 10), 0x5a3420);
  grip.position.y = 0.05;
  g.add(grip);
  for (let k = 0; k < 4; k++) {
    const band = part(new THREE.TorusGeometry(0.02, 0.003, 4, 12), 0x3a2014, { outline: false });
    band.rotation.set(Math.PI / 2 + 0.4, 0, 0);
    band.position.y = 0.0 + k * 0.035;
    g.add(band);
  }
  const pommel = part(new THREE.SphereGeometry(0.03, 12, 10), COPPER, { mat: toon(COPPER, { emissive: 0x2a1404 }) });
  pommel.position.y = 0.155;
  g.add(pommel);
  // a guarda curva: um arco de tubo com as pontas viradas para a lâmina
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.06, -0.12), new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0, -0.06, 0.12));
  const guard = part(new THREE.TubeGeometry(curve, 16, 0.011, 6), COPPER, { mat: toon(COPPER, { emissive: 0x2a1404 }) });
  guard.position.y = -0.04;
  g.add(guard);
  for (const z of [-0.12, 0.12]) {
    const end = part(new THREE.SphereGeometry(0.016, 8, 6), COPPER);
    end.position.set(0, -0.1, z);
    g.add(end);
  }
  const L = 0.86;
  const sh = new THREE.Shape();
  sh.moveTo(-0.024, 0);
  sh.lineTo(-0.02, -L * 0.88);
  sh.lineTo(0, -L);
  sh.lineTo(0.02, -L * 0.88);
  sh.lineTo(0.024, 0);
  sh.lineTo(-0.024, 0);
  const blade = part(extrude(sh, 0.008), 0xc8ccd2, { mat: toon(0xc8ccd2, { emissive: 0x141820 }) });
  blade.rotation.y = Math.PI / 2;
  blade.position.y = -0.04;
  g.add(blade);
  const fuller = part(new THREE.BoxGeometry(0.004, L * 0.6, 0.008), 0x8a9098, { outline: false });
  fuller.position.y = -0.04 - L * 0.34;
  g.add(fuller);
  // o sangue espalhado pela lâmina (manchas dos dois lados, mais na metade de baixo)
  for (let i = 0; i < 7; i++) {
    const s = part(extrude(bladeShape(0.08 + (i % 3) * 0.04, 0.03, 0.004, 0.5), 0.0095), BLOOD, { outline: false, mat: toon(BLOOD, { emissive: 0x1a0204 }) });
    s.rotation.y = Math.PI / 2;
    s.position.y = -0.2 - i * 0.09;
    s.position.x = (i % 2 ? 1 : -1) * 0.0005;
    g.add(s);
  }
  g.userData.tipLength = L + 0.04;
  return g;
}

// ADAGA CERIMONIAL DA SABARA (wiki, arte do Arsenal "Adaga de Sabara"): grande, de lâmina CURVA escura de sangue, com o
// ANEL DOURADO no cabo. Empunhadura na origem, lâmina para −Y, curvando para +Z.
export function adagaSabara() {
  const g = new THREE.Group();
  const GOLD = 0xd8a840;
  const grip = part(new THREE.CylinderGeometry(0.017, 0.015, 0.12, 10), 0x2a1814);
  grip.position.y = 0.03;
  g.add(grip);
  const ring = part(new THREE.TorusGeometry(0.03, 0.0065, 6, 16), GOLD, { mat: toon(GOLD, { emissive: 0x2a1c04 }) });
  ring.position.y = 0.115;
  ring.rotation.y = Math.PI / 2;
  g.add(ring);
  const guard = part(new THREE.BoxGeometry(0.03, 0.02, 0.08), GOLD);
  guard.position.y = -0.035;
  g.add(guard);
  const blade = part(extrude(bladeShape(0.3, 0.05, 0.1, 0.1), 0.008), 0x5a1014, { mat: toon(0x5a1014, { emissive: 0x200204 }) });
  blade.position.y = -0.04;
  blade.rotation.y = Math.PI / 2;
  g.add(blade);
  const edge = part(extrude(bladeShape(0.28, 0.012, 0.1, 0.1), 0.0095), 0xb8bcc4, { outline: false });
  edge.position.set(0, -0.05, -0.016);
  edge.rotation.y = Math.PI / 2;
  g.add(edge);
  g.userData.tipLength = 0.34;
  return g;
}

// A BATERIA DO ELOY (Solo de Bateria — PROPOSTA; cânone: o baterista da PSIKOLERA, o show no The Monica Club). Kit
// simples de rock: bumbo com a pele da frente da banda, caixa, dois tons no bumbo, surdo, chimbal e o prato de ataque.
// O baterista fica na origem olhando para +Z; as peças ficam à frente dele. userData.hit[nome] = o ponto de cada peça
// (onde a baqueta bate), userData.pieces = as peças soltas (voam quando ele chuta a bateria).
export function bateriaEloy() {
  const g = new THREE.Group();
  const SHELL = 0x7a0e14, HEAD = 0xece6d6, CHROME = 0xb8bcc4, BRASS = 0xd8b04a, LIME = 0xc6f03a, DARK = 0x18181a;
  const hit = {};
  const pieces = [];
  const drum = (name, r, h, x, y, z, tilt = 0) => {
    const d = new THREE.Group();
    const shell = part(new THREE.CylinderGeometry(r, r, h, 20), SHELL);
    d.add(shell);
    const head = part(new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.012, 20), HEAD, { outline: false });
    head.position.y = h / 2;
    d.add(head);
    for (const s of [1, -1]) {
      const rim = part(new THREE.TorusGeometry(r * 1.02, 0.008, 6, 24), CHROME, { outline: false });
      rim.rotation.x = Math.PI / 2;
      rim.position.y = (s * h) / 2;
      d.add(rim);
    }
    d.position.set(x, y, z);
    d.rotation.x = tilt;
    g.add(d);
    pieces.push(d);
    const p = new THREE.Object3D();
    p.position.y = h / 2 + 0.02;
    d.add(p);
    hit[name] = p;
    return d;
  };
  const stand = (x, z, top) => {
    const s = part(new THREE.CylinderGeometry(0.012, 0.012, top, 8), CHROME, { outline: false });
    s.position.set(x, top / 2, z);
    g.add(s);
    pieces.push(s);
    const feet = part(new THREE.ConeGeometry(0.16, 0.12, 3, 1, true), CHROME, { outline: false });
    feet.position.set(x, 0.06, z);
    g.add(feet);
    pieces.push(feet);
  };
  // o bumbo deitado, a pele da frente virada para o adversário: anel verde-limão da PSIKOLERA
  const kick = drum('kick', 0.29, 0.4, 0, 0.3, 0.78, Math.PI / 2);
  const logo = part(new THREE.RingGeometry(0.12, 0.2, 24), LIME, { outline: false, mat: new THREE.MeshBasicMaterial({ color: LIME, side: THREE.DoubleSide }) });
  logo.position.y = 0.207;
  logo.rotation.x = Math.PI / 2;
  kick.add(logo);
  const bar = part(new THREE.BoxGeometry(0.3, 0.06, 0.012), DARK, { outline: false, mat: new THREE.MeshBasicMaterial({ color: DARK, side: THREE.DoubleSide }) });
  bar.position.y = 0.209;
  bar.rotation.x = Math.PI / 2;
  kick.add(bar);
  drum('snare', 0.18, 0.13, 0.17, 0.66, 0.38, -0.12);
  drum('tomL', 0.13, 0.17, 0.14, 0.86, 0.66, -0.35);
  drum('tomR', 0.14, 0.18, -0.15, 0.86, 0.66, -0.35);
  drum('floor', 0.2, 0.36, -0.45, 0.42, 0.46);
  stand(0.17, 0.38, 0.6);
  // o chimbal (dois pratos fechados) e o prato de ataque alto à esquerda
  stand(0.46, 0.34, 0.86);
  for (const dy of [0.86, 0.885]) {
    const c = part(new THREE.CylinderGeometry(0.17, 0.17, 0.008, 22), BRASS, { outline: false });
    c.position.set(0.46, dy, 0.34);
    g.add(c);
    pieces.push(c);
  }
  hit.hihat = new THREE.Object3D();
  hit.hihat.position.set(0.46, 0.9, 0.34);
  g.add(hit.hihat);
  stand(0.42, 0.86, 1.22);
  const crash = part(new THREE.ConeGeometry(0.24, 0.05, 24, 1, true), BRASS, { outline: false, mat: toon(BRASS, { side: THREE.DoubleSide }) });
  crash.position.set(0.42, 1.24, 0.86);
  crash.rotation.x = -0.35;
  g.add(crash);
  pieces.push(crash);
  hit.crash = new THREE.Object3D();
  hit.crash.position.set(0.42, 1.27, 0.84);
  g.add(hit.crash);
  g.userData.hit = hit;
  g.userData.pieces = pieces;
  return g;
}

// FUZIL BAIXO DA CINDY (wiki "Cindy Lopes": "Arte Fuzil de Cindy em Hexatombe", "Arte Cindy com Baixo" de frente e de
// costas e a arte conceitual): um BAIXO acoplado a um FUZIL. O corpo BRANCO assimétrico (o chifre longo e pontudo de um
// lado, o curto do outro, um ESPINHO na ponta do chifre e outro no fim do corpo) coberto de RESPINGOS DE SANGUE; o braço
// vermelho com a escala preta e as marcações vermelhas acesas; a cabeça do braço é o SALTO ALTO BRANCO amarrado com a
// corda vermelha; o CANO preto com o freio de boca passa da cabeça; o CARREGADOR curvo vermelho-escuro sai da lateral
// do corpo. Empunhadura na origem (o punho de pistola), o braço e o cano apontando para −Y, as cordas em +Z.
// userData.muzzle: a boca do cano.
export function fuzilBaixo() {
  const g = new THREE.Group();
  const WHITE = toon(0xf4f1ea, { emissive: 0x1a1816 });
  const RED = toon(0x9a1218, { emissive: 0x200204 });
  const BLOOD = toon(0x8a0c12, { emissive: 0x1c0204 });
  const BLOOD_DK = toon(0x5e070c, { emissive: 0x120002 });
  const BLK = toon(0x1c1c20, { emissive: 0x050506 });
  const FRET = toon(0x141216, { emissive: 0x030304 });
  const GLOW = toon(0xff2a2a, { emissive: 0xc0101a });
  const MET = toon(0xb8b8be, { emissive: 0x18181c });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = part(geo, 0, { mat }); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  // o CORPO: o chifre LONGO de +X corre ao lado do braço até a ponta com o espinho; o curto de −X; o bojo grande embaixo
  const s = new THREE.Shape();
  s.moveTo(0.028, 0.05);
  s.bezierCurveTo(0.04, -0.02, 0.05, -0.1, 0.062, -0.17); // a borda de dentro do chifre longo
  s.bezierCurveTo(0.09, -0.12, 0.13, -0.05, 0.13, 0.04); // a ponta e a borda de fora
  s.bezierCurveTo(0.13, 0.1, 0.1, 0.14, 0.12, 0.2); // a cintura
  s.bezierCurveTo(0.17, 0.27, 0.15, 0.38, 0.07, 0.42); // o bojo de baixo
  s.bezierCurveTo(0.0, 0.45, -0.1, 0.43, -0.14, 0.36);
  s.bezierCurveTo(-0.17, 0.29, -0.12, 0.22, -0.11, 0.17); // a cintura do outro lado
  s.bezierCurveTo(-0.1, 0.12, -0.15, 0.08, -0.12, 0.0); // o chifre curto
  s.bezierCurveTo(-0.1, -0.04, -0.07, -0.03, -0.06, 0.01); // a ponta do chifre curto
  s.bezierCurveTo(-0.05, 0.05, -0.04, 0.06, -0.028, 0.05); // o recorte fundo até o braço
  const bodyGeo = new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 16 });
  bodyGeo.translate(0, 0, -0.0225);
  add(bodyGeo, WHITE, 0, 0.06, 0.02);
  // os ESPINHOS: na ponta do chifre longo e no fim do corpo
  add(new THREE.ConeGeometry(0.012, 0.07, 8), BLK, 0.092, -0.15, 0.02, 0, 0, 0.55);
  add(new THREE.ConeGeometry(0.012, 0.07, 8), BLK, 0.0, 0.54, 0.02, 0, 0, Math.PI);
  // os RESPINGOS DE SANGUE: manchas grandes (aglomerados) e gotas pequenas nas duas faces, só dentro do corpo
  const rnd = (() => { let x = 7; return () => ((x = (x * 16807) % 2147483647) / 2147483647); })();
  const inside = (x, y) => (y > 0.1 && y < 0.47 && Math.abs(x) < 0.12 - Math.max(0, 0.2 - y) * 0.15) || (y > -0.1 && y <= 0.1 && x > 0.05 && x < 0.12);
  const blot = (x, y, r, mat) => { for (const side of [1, -1]) add(new THREE.CircleGeometry(r, 12), mat, x, y, 0.02 + side * 0.032, side > 0 ? 0 : Math.PI); };
  for (let i = 0; i < 9; i++) { // as manchas grandes: um borrão e respingos em volta
    let x, y;
    do { x = (rnd() - 0.5) * 0.24; y = -0.08 + rnd() * 0.54; } while (!inside(x, y));
    const R = 0.018 + rnd() * 0.022;
    blot(x, y, R, i % 3 ? BLOOD : BLOOD_DK);
    for (let k = 0; k < 5; k++) {
      const a = rnd() * Math.PI * 2, d = R * (0.8 + rnd() * 0.9);
      if (inside(x + Math.cos(a) * d, y + Math.sin(a) * d)) blot(x + Math.cos(a) * d, y + Math.sin(a) * d, R * (0.25 + rnd() * 0.35), BLOOD);
    }
  }
  for (let i = 0; i < 46; i++) { // as gotas soltas
    const x = (rnd() - 0.5) * 0.26, y = -0.1 + rnd() * 0.58;
    if (inside(x, y)) blot(x, y, 0.003 + rnd() * rnd() * 0.012, BLOOD);
  }
  // os captadores, a ponte e os controles
  add(new THREE.BoxGeometry(0.075, 0.03, 0.012), BLK, 0, 0.16, 0.058);
  add(new THREE.BoxGeometry(0.075, 0.03, 0.012), BLK, 0, 0.24, 0.058);
  add(new THREE.BoxGeometry(0.07, 0.035, 0.014), MET, 0, 0.34, 0.058);
  for (const [x, y] of [[0.075, 0.3], [0.08, 0.34], [0.06, 0.38]]) add(new THREE.CylinderGeometry(0.01, 0.01, 0.014, 10), MET, x, y, 0.058, Math.PI / 2);
  // o BRAÇO vermelho com a ESCALA PRETA, os trastes, as marcações vermelhas acesas e as quatro cordas
  const NECK = 0.72;
  add(new THREE.BoxGeometry(0.05, NECK, 0.026), RED, 0, 0.08 - NECK / 2, 0.036);
  add(new THREE.BoxGeometry(0.046, NECK, 0.006), FRET, 0, 0.08 - NECK / 2, 0.051);
  for (let k = 0; k < 16; k++) {
    const y = 0.04 - k * 0.048 * (1 - k * 0.016);
    add(new THREE.BoxGeometry(0.048, 0.003, 0.004), MET, 0, y, 0.055);
    if ([2, 4, 6, 8, 11, 14].includes(k)) add(new THREE.BoxGeometry(0.03, 0.018, 0.003), GLOW, 0, y - 0.022, 0.0545);
  }
  for (const x of [-0.016, -0.0055, 0.0055, 0.016]) add(new THREE.CylinderGeometry(0.0015, 0.0015, NECK + 0.28, 4), MET, x, 0.34 - (NECK + 0.28) / 2, 0.06);
  // respingos subindo pelo braço
  for (let i = 0; i < 10; i++) add(new THREE.CircleGeometry(0.004 + rnd() * 0.008, 8), BLOOD, (rnd() - 0.5) * 0.04, 0.05 - rnd() * 0.5, 0.0495 - 0.025 * (i % 2), i % 2 ? Math.PI : 0);
  // a cabeça do braço com as tarraxas
  const HY = 0.08 - NECK;
  add(new THREE.BoxGeometry(0.06, 0.14, 0.024), RED, 0.008, HY - 0.07, 0.036, 0, 0, 0.12);
  for (let k = 0; k < 4; k++) add(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 6), MET, 0.045, HY - 0.025 - k * 0.03, 0.036, 0, 0, Math.PI / 2);
  // o SALTO ALTO BRANCO amarrado na ponta (a sola, o salto agulha e a corda vermelha dando voltas)
  const heel = new THREE.Group();
  const sole = part(new THREE.BoxGeometry(0.05, 0.16, 0.014), 0, { mat: WHITE });
  sole.rotation.x = -0.35;
  heel.add(sole);
  const spike = part(new THREE.CylinderGeometry(0.004, 0.009, 0.11, 8), 0, { mat: WHITE });
  spike.position.set(0, 0.07, -0.05);
  spike.rotation.x = 0.25;
  heel.add(spike);
  const cup = part(new THREE.BoxGeometry(0.05, 0.05, 0.04), 0, { mat: WHITE });
  cup.position.set(0, 0.065, -0.012);
  heel.add(cup);
  for (let i = 0; i < 4; i++) { const d = part(new THREE.CircleGeometry(0.006 + i * 0.002, 8), 0, { mat: BLOOD }); d.position.set((i - 1.5) * 0.01, -0.02 + i * 0.025, 0.01); heel.add(d); }
  heel.position.set(0.0, HY - 0.18, 0.02);
  heel.rotation.z = 0.2;
  g.add(heel);
  for (let k = 0; k < 5; k++) add(new THREE.TorusGeometry(0.036, 0.0035, 5, 16), RED, 0, HY - 0.08 - k * 0.012, 0.03, Math.PI / 2 + (k - 2) * 0.25);
  // o FUZIL: o cano preto por baixo do braço, passando da cabeça, com o FREIO DE BOCA (o cilindro com os furos)
  add(new THREE.CylinderGeometry(0.013, 0.015, 1.02, 10), BLK, 0, -0.4, 0.0);
  add(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 10), BLK, 0, -0.93, 0.0);
  for (let k = 0; k < 3; k++) for (const sx of [1, -1]) add(new THREE.BoxGeometry(0.006, 0.012, 0.03), MET, sx * 0.02, -0.905 - k * 0.022, 0.0);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 8), BLK, 0, -0.66, 0.026); // a massa de mira
  // o punho de pistola e o gatilho
  add(new THREE.BoxGeometry(0.034, 0.06, 0.1), BLK, 0, 0.0, -0.05, 0.35);
  add(new THREE.BoxGeometry(0.046, 0.14, 0.05), BLK, 0, 0.04, -0.005);
  // o CARREGADOR curvo (AK), vermelho-escuro, saindo da lateral do corpo do lado do chifre curto
  // (curva para trás, rente ao corpo: não atravessa a coxa dela na empunhadura de baixo)
  for (let k = 0; k < 5; k++) {
    const x = -0.14 - k * 0.026, y = 0.13 + k * 0.03 + k * k * 0.006, a = -0.5 - k * 0.14;
    add(new THREE.BoxGeometry(0.06, 0.034, 0.03), BLOOD_DK, x, y, 0.0, 0, 0, a);
    add(new THREE.BoxGeometry(0.06, 0.004, 0.032), BLK, x + 0.012, y + 0.014, 0.0, 0, 0, a);
  }
  const muzzle = new THREE.Object3D();
  muzzle.position.y = -0.98;
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// GUITARRA LANÇA-CHAMAS do FRANCO (PSIKOLERA; cânone, wiki "Franco": a guitarra com PINTURA DE CHAMAS e um LANÇA-CHAMAS
// saindo de baixo). Refeita em 2026-11-18 pelas artes da wiki: o corpo em V é LARANJA com as chamas pintadas, o cano
// do lança-chamas é de METAL e a cabeça tem ESPINHOS. Mesma orientação do fuzilBaixo (o braço para −Y, o corpo em +Y, as cordas para +Z): o cano do
// lança-chamas sai de BAIXO do corpo e corre por baixo do braço até passar da cabeça (PROPOSTA de forma), com o bico em
// userData.muzzle — o jato do Solo Incendiário sai dali (tristanAbilities.flameStream, `nozzle: 'guitar'`).
export function guitarraLancaChamas() {
  const g = new THREE.Group();
  const BLK = toon(0x16161a, { emissive: 0x040405 });
  const RED = toon(0xc8301a, { emissive: 0x3a0804 });
  const ORG = toon(0xff8a20, { emissive: 0x5a2004 });
  const YEL = toon(0xffd040, { emissive: 0x5a4008 });
  const MET = toon(0xb8b8be, { emissive: 0x18181c });
  const DK = toon(0x2a2a2e, { emissive: 0x060608 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = part(geo, 0, { mat }); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  // o CORPO em V pontudo (guitarra de metal), laranja como na arte
  const s = new THREE.Shape();
  s.moveTo(0.03, 0.04);
  s.lineTo(0.16, 0.5);
  s.lineTo(0.1, 0.5);
  s.lineTo(0.02, 0.3);
  s.lineTo(-0.02, 0.3);
  s.lineTo(-0.1, 0.5);
  s.lineTo(-0.16, 0.5);
  s.lineTo(-0.03, 0.04);
  s.lineTo(0.03, 0.04);
  const bodyGeo = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 });
  bodyGeo.translate(0, 0, -0.02);
  add(bodyGeo, ORG, 0, 0.06, 0.02);
  // a PINTURA DE CHAMAS nas duas faces: línguas de fogo subindo das pontas do V para o braço
  const flame = (h, w) => {
    const f = new THREE.Shape();
    f.moveTo(-w, 0);
    f.bezierCurveTo(-w, h * 0.4, -w * 0.2, h * 0.5, -w * 0.4, h);
    f.bezierCurveTo(0, h * 0.7, w * 0.3, h * 0.55, w * 0.1, h * 0.85);
    f.bezierCurveTo(w * 0.8, h * 0.5, w, h * 0.3, w, 0);
    f.lineTo(-w, 0);
    return new THREE.ShapeGeometry(f, 8);
  };
  for (const side of [1, -1]) {
    const z = 0.02 + side * 0.027;
    for (const sx of [-1, 1]) {
      // na linha do meio de cada perna do V, da ponta (embaixo) subindo para o braço
      const base = [0.122 * sx, 0.545];
      for (const [h, w, mat, dz] of [[0.36, 0.034, BLK, 0], [0.3, 0.026, RED, 0.001], [0.2, 0.016, YEL, 0.002]]) {
        if (side > 0) add(flame(h, w), mat, base[0], base[1], z + dz, 0, 0, Math.PI - sx * 0.27);
        else add(flame(h, w), mat, base[0], base[1], z - dz, 0, Math.PI, Math.PI + sx * 0.27);
      }
    }
  }
  // captadores, ponte e o seletor
  add(new THREE.BoxGeometry(0.07, 0.028, 0.012), MET, 0, 0.17, 0.052);
  add(new THREE.BoxGeometry(0.07, 0.028, 0.012), MET, 0, 0.25, 0.052);
  add(new THREE.BoxGeometry(0.06, 0.03, 0.014), MET, 0, 0.31, 0.052);
  // o BRAÇO preto, a escala, os trastes e as seis cordas
  const NECK = 0.66;
  add(new THREE.BoxGeometry(0.046, NECK, 0.024), BLK, 0, 0.08 - NECK / 2, 0.034);
  add(new THREE.BoxGeometry(0.042, NECK, 0.006), DK, 0, 0.08 - NECK / 2, 0.048);
  for (let k = 0; k < 18; k++) add(new THREE.BoxGeometry(0.044, 0.003, 0.004), MET, 0, 0.04 - k * 0.036 * (1 - k * 0.012), 0.052);
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.0012, 0.0012, NECK + 0.26, 4), MET, -0.016 + i * 0.0064, 0.34 - (NECK + 0.26) / 2, 0.056);
  // a cabeça pontuda com as tarraxas
  const HY = 0.08 - NECK;
  add(new THREE.BoxGeometry(0.05, 0.14, 0.022), BLK, 0.012, HY - 0.07, 0.034, 0, 0, -0.25);
  for (let k = 0; k < 6; k++) add(new THREE.CylinderGeometry(0.005, 0.005, 0.026, 6), MET, 0.05 - k * 0.002, HY - 0.02 - k * 0.022, 0.034, 0, 0, Math.PI / 2);
  // os ESPINHOS na cabeça (a arte): três na borda de fora e um na ponta
  for (let k = 0; k < 3; k++) add(new THREE.ConeGeometry(0.008, 0.04, 6), MET, -0.03, HY - 0.03 - k * 0.04, 0.034, 0, 0, Math.PI / 2);
  add(new THREE.ConeGeometry(0.009, 0.05, 6), MET, 0.03, HY - 0.155, 0.034, 0, 0, Math.PI - 0.25);
  // o LANÇA-CHAMAS: o cano sai de baixo do corpo (o tanque fica nas costas, ligado pela mangueira) e corre por baixo do
  // braço até passar da cabeça; o bico chamuscado e a luzinha azul da chama-piloto
  const L = NECK + 0.42;
  add(new THREE.CylinderGeometry(0.02, 0.02, L, 12), MET, 0, 0.3 - L / 2, -0.01); // o cano de metal (a arte)
  for (const y of [0.1, -0.2, -0.45]) add(new THREE.BoxGeometry(0.03, 0.02, 0.05), DK, 0, y, 0.008); // as braçadeiras
  add(new THREE.CylinderGeometry(0.03, 0.022, 0.08, 12), MET, 0, 0.3 - L - 0.03, -0.01);
  add(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12), BLK, 0, 0.3 - L - 0.075, -0.01);
  const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), glowMat(0x4ab0ff, 0.9));
  pilot.position.set(0, 0.3 - L - 0.09, -0.01);
  g.add(pilot);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.3 - L - 0.1, -0.01);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// a MÁSCARA DE GÁS do FRANCO (cânone: preta, com ESPINHOS e LENTES VERMELHAS, o tubo ligado a um tanque nas costas):
// a máscara de gás do jogo (gasMask) com as lentes vermelhas, a coroa de espinhos e o TUBO VERMELHO sanfonado que sai do
// filtro e desce para o tanque (as artes da wiki)
export function mascaraFranco() {
  const g = gasMask(0xff3020);
  const tubeCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.035, 0.12), new THREE.Vector3(0.02, -0.12, 0.13), new THREE.Vector3(0.07, -0.22, 0.06), new THREE.Vector3(0.12, -0.28, -0.08)]);
  g.add(part(new THREE.TubeGeometry(tubeCurve, 24, 0.016, 8), 0xb81c14));
  for (let i = 1; i < 12; i++) {
    const r = part(new THREE.TorusGeometry(0.017, 0.004, 4, 10), 0x7a100c);
    r.position.copy(tubeCurve.getPoint(i / 12));
    r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tubeCurve.getTangent(i / 12));
    g.add(r);
  }
  const SP = toon(0xc8c8cc, { emissive: 0x202024 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 2.4;
    const c = part(new THREE.ConeGeometry(0.011, 0.05, 6), 0, { mat: SP });
    c.position.set(Math.sin(a) * 0.11, 0.08 + Math.cos(a) * 0.02, Math.cos(a) * 0.03 - 0.02);
    c.rotation.set(0.3, 0, -a * 0.8);
    g.add(c);
  }
  return g;
}

// o TANQUE do FRANCO nas costas (cânone: o tubo da máscara liga a um tanque). Refeito em 2026-11-18 pelas artes da wiki:
// GRANDE e CINZA, com as faixas escuras e o selo de CHAMA laranja
export function tanqueFranco() {
  const g = new THREE.Group();
  const R = 0.11, GRY = 0x6c6e72;
  const t = part(new THREE.CylinderGeometry(R, R, 0.46, 18), GRY);
  g.add(t);
  for (const y of [-0.23, 0.23]) {
    const cap = part(new THREE.SphereGeometry(R, 16, 8, 0, Math.PI * 2, y > 0 ? 0 : Math.PI / 2, Math.PI / 2), GRY);
    cap.position.y = y;
    g.add(cap);
  }
  for (const y of [-0.15, 0.15]) {
    const band = part(new THREE.TorusGeometry(R + 0.003, 0.012, 5, 20), 0x2a2a2e);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    g.add(band);
  }
  const valve = part(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 8), 0x9a9aa0);
  valve.position.y = 0.35;
  g.add(valve);
  // o SELO DE CHAMA: a língua de fogo laranja com o miolo amarelo, colada na face de trás (−Z: para fora das costas)
  const fl = (h, w) => {
    const f = new THREE.Shape();
    f.moveTo(-w, 0);
    f.bezierCurveTo(-w, h * 0.45, -w * 0.2, h * 0.55, -w * 0.35, h);
    f.bezierCurveTo(0, h * 0.7, w * 0.3, h * 0.6, w * 0.15, h * 0.88);
    f.bezierCurveTo(w * 0.85, h * 0.5, w, h * 0.3, w, 0);
    f.lineTo(-w, 0);
    return new THREE.ShapeGeometry(f, 8);
  };
  for (const [h, w, c, z] of [[0.16, 0.06, 0xff7a1a, 0], [0.1, 0.035, 0xffd040, 0.002]]) {
    const m = part(fl(h, w), c, { outline: false });
    m.position.set(0, -0.08, -(R + 0.003 + z));
    m.rotation.y = Math.PI;
    g.add(m);
  }
  return g;
}

// a LÂMINA KEYTAR do ALÊ (cânone, lore/EQUIPES-HEXATOMBE.md: "uma lâmina grande presa na lateral de um keytar"):
// empunhada como espada — o cabo é o braço do keytar (na mão), o TECLADO desce pela "lâmina" com as teclas para fora
// (+Z) e a LÂMINA grande de metal corre presa na lateral do teclado e passa da ponta. A telinha acende na cor da pedra
export function laminaKeytar() {
  const g = new THREE.Group();
  const BODY = toon(0x1a1a20, { emissive: 0x040406 });
  const WHT = toon(0xf2f0ea, { emissive: 0x24221e });
  const KEY = toon(0x0c0c0e, { emissive: 0x020202 });
  const STEEL = toon(0xc4c8d0, { emissive: 0x20242a });
  const EDGE = toon(0xeef2f8, { emissive: 0x3a3e46 });
  const RED = toon(0xc8102a, { emissive: 0x4a0408 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = part(geo, 0, { mat }); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  // o CABO: o braço do keytar, com a fita e o botão de modulação; a cabeça (com as tarraxas falsas) em cima
  add(new THREE.BoxGeometry(0.05, 0.3, 0.036), BODY, 0, 0.06, 0);
  add(new THREE.BoxGeometry(0.03, 0.12, 0.006), RED, 0, 0.1, 0.021);
  add(new THREE.BoxGeometry(0.08, 0.1, 0.04), BODY, 0, 0.25, 0, 0, 0, 0.2);
  // o TECLADO: o corpo comprido e chato, levemente torto para fora, as teclas brancas e pretas na face de fora
  const L = 0.78, W = 0.16, Y0 = -0.1;
  add(new THREE.BoxGeometry(W, L, 0.05), BODY, -0.03, Y0 - L / 2, 0);
  const N = 14;
  for (let i = 0; i < N; i++) add(new THREE.BoxGeometry(W * 0.8, L / N - 0.006, 0.012), WHT, -0.03, Y0 - 0.02 - (i + 0.5) * ((L - 0.06) / N), 0.028);
  for (let i = 0; i < N - 1; i++) if (![2, 6].includes(i % 7)) add(new THREE.BoxGeometry(W * 0.45, L / N * 0.5, 0.014), KEY, -0.03 + W * 0.17, Y0 - 0.02 - (i + 1) * ((L - 0.06) / N), 0.034);
  // a telinha e os botões perto do cabo
  const scr = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.004), glowMat(0xff3048, 0.85));
  scr.position.set(-0.03, Y0 + 0.0, 0.027);
  g.add(scr);
  for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 8), STEEL, -0.08 + i * 0.03, Y0 - 0.02, 0.03, Math.PI / 2);
  // a LÂMINA ENORME (as artes da wiki): corre por TODA a lateral (+X) do teclado e PASSA DAS DUAS PONTAS, com o fio
  // SERRILHADO em dentes irregulares; presa por quatro braçadeiras
  const BL = L + 0.34, TOP = 0.14; // começa 0,14 acima do teclado e termina 0,2 depois dele
  const bl = new THREE.Shape();
  bl.moveTo(0, TOP);
  bl.lineTo(0.06, TOP - 0.06);
  const teeth = 16;
  for (let i = 0; i <= teeth; i++) {
    const y = TOP - 0.08 - (BL - 0.2) * (i / teeth);
    bl.lineTo(0.1 + 0.02 * Math.sin(i * 2.3), y);
    if (i < teeth) bl.lineTo(0.068, y - ((BL - 0.2) / teeth) * 0.55);
  }
  bl.lineTo(0.03, TOP - BL);
  bl.lineTo(0, TOP - BL + 0.08);
  bl.lineTo(0, TOP);
  const blade = add(extrude(bl, 0.012), STEEL, W / 2 - 0.03, Y0, 0);
  blade.castShadow = true;
  // o brilho do fio: uma tira clara na base dos dentes
  add(new THREE.BoxGeometry(0.006, BL - 0.2, 0.014), EDGE, W / 2 - 0.03 + 0.07, Y0 + TOP - 0.08 - (BL - 0.2) / 2, 0);
  for (const t of [0.1, 0.3, 0.5, 0.7]) add(new THREE.BoxGeometry(0.05, 0.03, 0.066), STEEL, W / 2 - 0.03, Y0 - t, 0);
  // a ponta da lâmina (para a trilha e o fogo de cor)
  const tip = new THREE.Object3D();
  tip.position.set(W / 2, Y0 + TOP - BL + 0.05, 0);
  g.add(tip);
  g.userData.tip = tip;
  const muzzle = new THREE.Object3D();
  muzzle.position.set(-0.03, Y0 - L, 0.04);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// CAJADO DA CRUZ DE SANGUE (Alvira; arte "Cajado da Cruz de Sangue" em Arquivos Secretos): a haste longa e fina de metal
// vermelho-escuro; numa ponta a LANÇA, na outra DUAS TRAVESSAS (a de cima mais longa, com as pontas anguladas e
// afiadas) com espinhos nos cruzamentos. Mesmo eixo da gadanha: a mão direita na origem, +Y sobe para trás (a lança) e
// −Y desce para a frente (as cruzes, a cabeça que bate)
export function cajadoCruzSangue() {
  const g = new THREE.Group();
  const iron = toon(0x5a0a12, { emissive: 0x140204 });
  const dark = toon(0x2a0408, { emissive: 0x0a0102 });
  const edge = toon(0x9a2a32, { emissive: 0x200406 });
  const shaft = part(new THREE.CylinderGeometry(0.013, 0.015, 1.86, 8), 0, { mat: iron });
  shaft.position.y = -0.33;
  g.add(shaft);
  // a lança (atrás, +Y)
  const collar = part(new THREE.CylinderGeometry(0.022, 0.018, 0.05, 8), 0, { mat: dark });
  collar.position.y = 0.6;
  g.add(collar);
  const blade = part(new THREE.ConeGeometry(0.034, 0.26, 4), 0, { mat: edge });
  blade.position.y = 0.75;
  blade.scale.z = 0.35;
  g.add(blade);
  // as cruzes (à frente, −Y): a travessa longa perto da ponta e a curta logo depois
  const bar = (y, half, tipLen) => {
    const b = part(new THREE.BoxGeometry(half * 2, 0.024, 0.024), 0, { mat: iron });
    b.position.y = y;
    g.add(b);
    for (const s of [1, -1]) {
      // a ponta angulada e afiada, dobrada na direção da cabeça do cajado
      const t = part(new THREE.ConeGeometry(0.016, tipLen, 4), 0, { mat: edge });
      t.position.set(s * (half + tipLen * 0.35), y - tipLen * 0.3, 0);
      t.rotation.z = s * (Math.PI / 2 + 0.6);
      g.add(t);
    }
    // os espinhos no cruzamento
    for (let i = 0; i < 4; i++) {
      const sp = part(new THREE.ConeGeometry(0.01, 0.07, 4), 0, { mat: dark });
      const a = Math.PI / 4 + i * Math.PI / 2;
      sp.position.set(Math.cos(a) * 0.03, y, Math.sin(a) * 0.03);
      sp.rotation.set(Math.sin(a) * Math.PI / 2, 0, -Math.cos(a) * Math.PI / 2);
      g.add(sp);
    }
  };
  bar(-1.1, 0.2, 0.09);
  bar(-0.88, 0.12, 0.07);
  const head = part(new THREE.ConeGeometry(0.022, 0.12, 4), 0, { mat: edge });
  head.position.y = -1.32;
  head.rotation.x = Math.PI;
  g.add(head);
  g.userData.tip = head;
  return g;
}

// MAEDB (A Vigília), a lenhadora de Treb Ciach — PROPOSTA de arma: o MACHADO DE LENHADORA de cabo longo (ela racha
// lenha; a arte da wiki mostra só a machadinha do cinto). Cabo de freixo claro, a cabeça de ferro escuro com o gume
// polido e a tira de couro na empunhadura. Empunhadura na origem, a cabeça para -Y, o FIO para a frente do golpe.
export function woodAxe() {
  const g = new THREE.Group();
  const wood = toon(0x9a7448);
  const iron = toon(0x3a3632);
  const steel = toon(0xc8c4bc);
  const leather = toon(0x3a2416);
  const handle = part(new THREE.CylinderGeometry(0.02, 0.026, 0.86, 8), 0, { mat: wood });
  handle.position.y = -0.3;
  g.add(handle);
  const grip = part(new THREE.CylinderGeometry(0.029, 0.029, 0.16, 8), 0, { mat: leather, outline: false });
  grip.position.y = 0.04;
  g.add(grip);
  const knob = part(new THREE.SphereGeometry(0.03, 8, 6), 0, { mat: wood });
  knob.position.y = 0.13;
  g.add(knob);
  const head = new THREE.Group();
  head.rotation.y = Math.PI / 2;
  head.position.y = -0.66;
  g.add(head);
  // a lâmina larga de lenhador: o fio curvo e comprido, a "barba" descendo pelo cabo
  const shape = new THREE.Shape();
  shape.moveTo(0.03, 0.05);
  shape.lineTo(0.15, 0.1);
  shape.quadraticCurveTo(0.21, 0.0, 0.17, -0.15);
  shape.lineTo(0.03, -0.07);
  shape.lineTo(0.03, 0.05);
  head.add(part(extrude(shape, 0.018), 0, { mat: iron }));
  const bit = new THREE.Shape();
  bit.moveTo(0.15, 0.1);
  bit.quadraticCurveTo(0.21, 0.0, 0.17, -0.15);
  bit.lineTo(0.2, -0.165);
  bit.quadraticCurveTo(0.245, 0.0, 0.18, 0.115);
  bit.lineTo(0.15, 0.1);
  head.add(part(extrude(bit, 0.012), 0, { mat: steel, outline: false }));
  const eye = part(new THREE.BoxGeometry(0.075, 0.13, 0.06), 0, { mat: iron });
  head.add(eye);
  const poll = part(new THREE.BoxGeometry(0.055, 0.09, 0.055), 0, { mat: iron });
  poll.position.x = -0.055;
  head.add(poll);
  return g;
}

// A MACHADINHA do cinto da Maedb (cânone: a arte da wiki, presa na frente do lado esquerdo): cabo curto e a cabeça
// pequena de ferro. Também é o □ (arremessada girando).
export function maedbHatchet() {
  const g = new THREE.Group();
  const handle = part(new THREE.CylinderGeometry(0.016, 0.02, 0.36, 8), 0, { mat: toon(0x7a5634) });
  handle.position.y = -0.12;
  g.add(handle);
  const head = new THREE.Group();
  head.rotation.y = Math.PI / 2;
  head.position.y = -0.27;
  g.add(head);
  const shape = new THREE.Shape();
  shape.moveTo(0.02, 0.03);
  shape.lineTo(0.1, 0.06);
  shape.quadraticCurveTo(0.13, 0, 0.1, -0.07);
  shape.lineTo(0.02, -0.04);
  shape.lineTo(0.02, 0.03);
  head.add(part(extrude(shape, 0.012), 0, { mat: toon(0x4a4642) }));
  const edge = part(new THREE.BoxGeometry(0.012, 0.12, 0.013), 0, { mat: toon(0xd0ccc4), outline: false });
  edge.position.x = 0.115;
  head.add(edge);
  const eye = part(new THREE.BoxGeometry(0.05, 0.08, 0.045), 0, { mat: toon(0x3a3632) });
  head.add(eye);
  return g;
}

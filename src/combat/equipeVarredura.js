import * as THREE from 'three';
import { yawTo } from '../core/util.js';
import { resolveBody } from './positioning.js';
import { palco, reta, V } from './cenaEquipe.js';
import { evidenceTent } from './lizPowers.js';
import { cantilDoDaniel, oculosDoAlex } from '../models/lizVersoesProps.js';

// A RECONSTITUIÇÃO — o Especial em Equipe da EQUIPE DE VARREDURA (a Liz e o Thiago de Iniciação). Do cânone: ela é a perita que numera cada
// vestígio, com o M16 da varredura e a faca de cozinha; ele é o jornalista que pergunta, com a espada do Arnaldo e a pistola; o Daniel e o
// Alex, os outros dois da equipe, morreram no caso, e a Liz guardou o cantil de um e os óculos do outro.
// PROPOSTA (a cena e as falas): a perícia vem ANTES do crime. Vista de cima, ela põe as placas 1, 2 e 3 e o contorno de giz e diz onde o alvo
// vai recuar, virar e cair. Depois acontece exatamente isso, número por número. No fim, o cantil e os óculos ficam no lugar de quem falta,
// os dois atiram juntos e o corpo cai dentro do contorno, que continua no chão por alguns segundos.
export const ORDEM = ['liz', 'thiago'];
const PLACAS = [[-1.45, -1.55], [1.5, -1.35], [0, 0.8]]; // onde cada placa fica (de lado, para o lado da equipe)
const QUEDA = 3.05; // o quanto o golpe final joga o alvo (medido): é onde o contorno espera
const GIZ_FICA = 4; // segundos que o contorno e as placas ficam depois da cena
const PLACA_ESCALA = 1.7;
const VINHO = 0x8c3a3e;
const VERDE = 0x2f9a78;
const JOELHO_Z = PLACAS[2][1] - 0.4; // onde ele cai de joelhos, atrás da placa 3
const VAGA = 0.85; // de cada lado do cantil e dos óculos, onde os dois ajoelham para atirar
const TIRO_Z = 3.7;
const DE_FORA = 4.2; // quem lidera sem ser da dupla espera atrás da câmera

// o contorno de giz de um corpo caído de costas (a cabeça para cima no desenho)
let gizTex = null;
function texturaDeGiz() {
  if (gizTex) return gizTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  const corpo = [[128, 62], [148, 66], [176, 58], [208, 30], [220, 42], [190, 82], [160, 100], [156, 140], [172, 188], [190, 232], [170, 240], [146, 196], [128, 160],
    [112, 198], [100, 244], [80, 240], [90, 188], [100, 140], [96, 102], [66, 112], [40, 142], [28, 132], [54, 92], [84, 72], [110, 66]];
  g.lineJoin = 'round';
  for (const [w, cor] of [[9, 'rgba(255,255,255,0.35)'], [5, '#f4f1e6']]) { // o farelo em volta e o risco
    g.lineWidth = w;
    g.strokeStyle = cor;
    g.beginPath();
    corpo.forEach(([x, y], i) => { const [nx, ny] = corpo[(i + 1) % corpo.length]; if (!i) g.moveTo((x + nx) / 2, (y + ny) / 2); else g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); });
    g.closePath();
    g.stroke();
    g.beginPath();
    g.arc(128, 38, 25, 0, Math.PI * 2);
    g.stroke();
  }
  gizTex = new THREE.CanvasTexture(cv);
  gizTex.colorSpace = THREE.SRGBColorSpace;
  return gizTex;
}

export function equipeVarredura(ctx, helpers) {
  const { S, f, opp, world } = ctx;
  const F = S + 6.4;
  const { tools, cast, here, say, prop, no, bate, bateResto, C, y0, alto, em, plano, fica, boca, poeNaCena, bala, vai, chao } = palco(ctx, helpers, { ids: ORDEM, F, raio: 3.6, golpes: 4 });
  const { liz, thiago } = cast;
  const placa = (i, y = 0) => em(PLACAS[i][0], PLACAS[i][1], y);

  // ---- as placas e o contorno: ficam no chão depois da cena (o relógio do mundo só volta a andar quando ela acaba)
  const marca = (obj, fecha) => {
    world.scene.add(obj);
    let t = 0;
    world.addTicker({
      update(dt) { t += dt; if (t > GIZ_FICA - 0.5) fecha(Math.max(0.001, (GIZ_FICA - t) / 0.5)); return t >= GIZ_FICA; },
      dispose() { obj.removeFromParent(); if (obj.userData.dispose) obj.userData.dispose(); },
    });
    return obj;
  };
  const poePlaca = (i) => {
    const g = marca(evidenceTent(i + 1), (k) => g.scale.setScalar(PLACA_ESCALA * k));
    g.scale.setScalar(PLACA_ESCALA);
    g.position.copy(placa(i));
    g.rotation.y = y0;
    world.audio.play('tick', { volume: 0.9, pitch: 0.9 + i * 0.12 });
    world.fx.burst(placa(i, 0.05), { count: 5, color: 0x8a7a66, kind: 'smoke', speed: 0.8, up: 0.3, life: 0.4, size: 0.35, grow: 1 });
  };
  const poeGiz = () => {
    // cai na linha de quem lidera, a QUEDA metros de onde ele ajoelha
    const de = lugarDoTiro(), joelho = em(0, JOELHO_Z), dir = joelho.clone().sub(de).setY(0).normalize();
    const p = joelho.addScaledVector(dir, QUEDA);
    resolveBody(world.arena, p, 0.5);
    const mat = new THREE.MeshBasicMaterial({ map: texturaDeGiz(), color: 0xbdb8aa, transparent: true, depthWrite: false });
    const geo = new THREE.PlaneGeometry(2.3, 2.3);
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 3; // por cima das manchas do chão da arena
    const g = new THREE.Group();
    g.add(m);
    g.rotation.y = Math.atan2(-dir.x, -dir.z); // a cabeça para longe de quem atira
    g.position.set(p.x, chao(p.x, 0.05, p.z).y, p.z);
    mat.userData.sharedMap = true;
    g.userData.dispose = () => { geo.dispose(); mat.dispose(); };
    marca(g, (k) => { mat.opacity = k; });
    world.audio.play('rustle', { volume: 0.8, pitch: 1.4 });
  };
  // quem lidera a equipe pode ser o terceiro, de fora da dupla: ele fica atrás dos dois, na mesma linha
  const ladoDe = (actor) => (actor === liz ? -VAGA : VAGA);
  const lider = here.map((id) => cast[id]).find((a) => a.rig === f.rig);
  const lugarDoTiro = () => (lider ? em(ladoDe(lider), TIRO_Z) : em(0, TIRO_Z + DE_FORA));
  const tiro = (actor, prop_, som, alvo) => {
    const m = prop_ && actor.rig.props[prop_] && actor.rig.props[prop_].userData.muzzle;
    const de = m ? m.getWorldPosition(V()) : boca(actor);
    bala(de, alvo);
    world.audio.play(som, { volume: 0.6 });
  };

  // só a câmera depende disto: onde a arena não a deixa subir (teto), a vista de cima não cabe e ela olha por trás dos dois
  const DE_CIMA = 10.6;
  const baixa = () => {
    const p = em(0.25, 0.9, DE_CIMA);
    if (world.arena.clampCamera) world.arena.clampCamera(p, world.fighters);
    return p.y - C.y < DE_CIMA * 0.75;
  };

  // 1. vista de cima: a perícia de um crime que ainda não aconteceu
  no(S, () => {
    opp.pos.copy(C);
    opp.yaw = y0;
    opp.anim.play('stagger', { restart: true, blend: 0.05 });
    for (const id of here) tools.enter(cast[id], 0, 3.5);
    if (!lider) { f.pos.copy(lugarDoTiro()); f.yaw = yawTo(f.pos, opp.pos); }
    for (const o of world.scene.children) if (o.userData.placa) o.visible = false; // as da passiva da Liz confundiriam a conta
    fica(liz, -0.75, 2.2);
    fica(thiago, 0.95, 2.4);
    prop(liz, 'knife', false);
    prop(liz, 'photoCamera', true);
    if (liz) liz.play('film_cam', 1.9);
    if (thiago) thiago.play('idle');
    say(liz, 'Um: recua. Dois: vira.', 0);
    if (baixa()) plano(1.95, 52, (k) => em(0.2, 5.6 - k * 0.3, 2.9), em(0, -1.1, 0.1));
    else plano(1.95, 40, (k) => em(0.25, 0.9 - k * 0.3, DE_CIMA), em(0, -0.55, 0));
  });
  no(S + 0.3, () => poePlaca(0));
  no(S + 0.68, () => poePlaca(1));
  no(S + 1.05, () => { poePlaca(2); say(liz, 'Três: ajoelha. E cai ali.', 0); });
  no(S + 1.45, poeGiz);

  // 2. a pergunta do jornalista
  no(S + 1.95, () => {
    fica(liz, -0.55, 3.3);
    fica(thiago, 0.6, 3.45, em(-0.9, 0));
    prop(thiago, 'sword', false); // na mão, ela passava na frente do rosto dele
    if (thiago) thiago.play('mig_talk', 1.0);
    prop(liz, 'photoCamera', false);
    prop(liz, 'rifle', true);
    if (liz) liz.play('shoot_rifle', 1.6);
    say(thiago, 'E a gente faz o quê?', 1);
    plano(1.05, 32, (k) => em(0.35 - k * 0.1, 0.6, 1.65), em(0, 3.4, 1.45));
  });
  no(S + 2.45, () => { if (thiago) thiago.face(opp); say(liz, 'Segue os números.', 0); });

  // 3. UM: a rajada faz ele recuar até a placa 1
  no(S + 3.0, () => {
    say(liz, 'Um.', 0);
    vai(opp, em(PLACAS[0][0] + 0.45, PLACAS[0][1] + 0.35), 0.62, { vira: false });
    opp.anim.play('stagger', { restart: true, duration: 0.7, blend: 0.05 });
    plano(0.85, 40, (k) => em(PLACAS[0][0] - 0.75, PLACAS[0][1] - 2.3 * alto + k * 0.15, 0.55), em(-0.45, 0.6, alto));
  });
  for (let i = 0; i < 5; i++) no(S + 3.06 + i * 0.09, () => { if (liz) tiro(liz, 'rifle', 'm4', opp.chestPos().add(V(0, (i % 3) * 0.16 - 0.16, 0))); });
  no(S + 3.46, () => { if (liz) bate(liz, { sound: 'impact', color: 0xa8721c, pose: 'stagger' }); });

  // 4. DOIS: o Thiago passa cortando e ele gira até a placa 2
  let gira = 0;
  no(S + 3.85, () => {
    say(thiago, 'Dois.', 1);
    prop(thiago, 'sword', true);
    fica(thiago, PLACAS[0][0] - 1.6, PLACAS[0][1] + 1.5);
    if (thiago) { vai(thiago, em(PLACAS[0][0] + 0.55, PLACAS[0][1] + 1.45), 0.22, { k: reta }); thiago.face(opp); thiago.play('arn_open', 0.42); }
    world.audio.play('blade', { volume: 0.8 });
    plano(0.9, 40, (k) => em(PLACAS[1][0] + 1.5, PLACAS[1][1] - 1.9 * alto + k * 0.15, 0.6), em(0.15, -0.9, alto));
  });
  no(S + 4.05, () => {
    if (!thiago) return;
    bate(thiago, { sound: 'bladeHit', color: VINHO, slash: true, pose: 'stagger' });
    vai(opp, em(PLACAS[1][0] - 0.45, PLACAS[1][1] + 0.35), 0.5, { vira: false });
    gira = Math.PI * 3;
  });
  ctx.tl.each((_t, dt) => {
    if (gira <= 0) return;
    const d = Math.min(gira, dt * Math.PI * 6);
    opp.yaw += d;
    gira -= d;
  });

  // 5. TRÊS: a faca e a espada se cruzam e ele cai de joelhos na placa 3
  no(S + 4.7, () => {
    say(liz, 'Três.', 0);
    prop(liz, 'rifle', false);
    prop(liz, 'knife', true);
    opp.yaw = yawTo(opp.pos, em(0, 4));
    fica(liz, 2.4, 1.3);
    fica(thiago, 1.9, -2.5);
    if (liz) { vai(liz, em(0.8, 1.05), 0.26, { k: reta }); liz.face(opp); liz.play('slash_h', 0.4); }
    if (thiago) { vai(thiago, em(0.4, -0.85), 0.26, { k: reta }); thiago.face(opp); thiago.play('slash_h_back', 0.4); }
    world.audio.play('dash', { volume: 0.7 });
    plano(0.8, 40, (k) => em(-1.5 * alto, 3.1 * alto - k * 0.1, 0.6), em(0.35, 0.15, 0.95 * alto));
  });
  no(S + 4.92, () => {
    vai(opp, em(0, JOELHO_Z), 0.22, { vira: false });
    bate(liz || thiago, { sound: 'bladeHit', color: VERDE, slash: true, pose: 'forced_kneel' });
  });
  no(S + 5.04, () => { if (thiago && liz) { world.fx.slash(opp.chestPos(), y0, { color: VINHO, radius: 1.8, arc: 2.6, life: 0.32, width: 0.4, roll: -0.7 }); world.audio.play('bladeHit', { volume: 0.7 }); } });

  // 6. os quatro lugares da equipe: o cantil e os óculos entre os dois
  no(S + 5.5, () => {
    opp.yaw = y0;
    fica(liz, -VAGA, TIRO_Z);
    fica(thiago, VAGA, TIRO_Z);
    prop(liz, 'knife', false);
    prop(liz, 'pistol', true);
    prop(thiago, 'sword', false);
    prop(thiago, 'pistol', true);
    for (const id of here) cast[id].play('sniper_kneel', 0.4);
    const cantil = poeNaCena(cantilDoDaniel()), oculos = poeNaCena(oculosDoAlex());
    cantil.position.copy(em(-0.2, TIRO_Z + 0.75));
    oculos.position.copy(em(0.2, TIRO_Z + 0.8));
    cantil.rotation.y = y0 + 0.35;
    oculos.rotation.y = y0 - 0.3;
    cantil.scale.setScalar(1.35);
    oculos.scale.setScalar(1.35);
    say(thiago, 'Pelo Daniel.', 1);
    plano(1.4, 40, (k) => em(0.02, TIRO_Z + 3.4 - k * 0.8, 0.62), em(0, 0, 0.8)); // longe no começo: eles ainda estão em pé
  });
  no(S + 5.95, () => say(liz, 'E pelo Alex.', 0));
  no(F - 0.02, () => {
    for (const id of here) tiro(cast[id], 'pistol', 'rifleShot', opp.chestPos());
    bate(liz || thiago, { sound: 'impact', color: 0xa8721c, pose: 'launched' });
    bateResto(thiago || liz, { color: VINHO, pose: 'launched' });
    world.cameraRig.shake(0.4, 0.25);
  });
  return F;
}

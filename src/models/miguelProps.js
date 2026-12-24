import * as THREE from 'three';
import { part, toon } from './rig.js';
import { magnum } from './weapons.js';

// MIGUEL CARIAD (Equipe Kelvin): a MAGNUM (O Segredo na Floresta, ep. 15) e o MACHADO japonês que a mestra dele deu (HQ,
// parte 2). O desenho do machado é PROPOSTA: um ono de guerra — cabo comprido laqueado, lâmina em meia-lua, a borla.
const GRIP = -1.35;

export function machadoMestra() {
  const g = new THREE.Group();
  const laca = toon(0x3a1a18);
  const aco = toon(0x8b9198);
  const cabo = part(new THREE.CylinderGeometry(0.0165, 0.0195, 0.9, 9), 0, { mat: laca });
  cabo.position.y = -0.2;
  g.add(cabo);
  for (let i = 0; i < 7; i++) { // o cordão trançado da pegada
    const r = part(new THREE.TorusGeometry(0.0195, 0.0048, 5, 12), i % 2 ? 0x1b1b1e : 0x2c2c31, { outline: false });
    r.rotation.x = Math.PI / 2;
    r.position.y = 0.1 - i * 0.034;
    g.add(r);
  }
  const s = new THREE.Shape(); // a lâmina, de lado: o olho estreito abrindo no fio curvo
  s.moveTo(-0.045, 0.02);
  s.quadraticCurveTo(-0.055, 0.12, -0.125, 0.215);
  s.quadraticCurveTo(0.0, 0.262, 0.135, 0.2);
  s.quadraticCurveTo(0.06, 0.12, 0.045, 0.02);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.008, bevelSegments: 2, curveSegments: 10 });
  geo.translate(0, 0, -0.007);
  const blade = part(geo, 0, { mat: aco });
  const gume = part(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.128, 0.218, 0), new THREE.Vector3(0, 0.272, 0), new THREE.Vector3(0.138, 0.203, 0)), 18, 0.0085, 5, false), 0xd6dade, { outline: false });
  const cabeca = new THREE.Group();
  cabeca.add(blade, gume);
  cabeca.rotation.set(Math.PI / 2, 0, Math.PI / 2, 'YXZ'); // o fio para +Z, a lâmina no plano do cabo
  cabeca.position.y = -0.57;
  g.add(cabeca);
  const olho = part(new THREE.BoxGeometry(0.056, 0.1, 0.07), 0x4a4e54);
  olho.position.y = -0.57;
  g.add(olho);
  const pino = part(new THREE.ConeGeometry(0.018, 0.075, 8), 0, { mat: aco });
  pino.rotation.x = Math.PI;
  pino.position.y = -0.685;
  g.add(pino);
  const borla = part(new THREE.CylinderGeometry(0.013, 0.006, 0.07, 7), 0x6a2622, { outline: false });
  borla.position.y = 0.28;
  g.add(borla);
  return g;
}

export function addMiguelProps(rig) {
  const ax = machadoMestra();
  ax.position.set(0, -0.06, 0);
  ax.rotation.x = GRIP;
  ax.visible = false;
  rig.sockets.handR.add(ax);
  rig.props.axe = ax;
  const back = machadoMestra(); // atravessado nas costas enquanto ele luta no soco
  back.rotation.set(0, Math.PI / 2, 0, 'ZYX');
  back.rotation.z = 2.5;
  back.position.set(0.04, 0.05, -0.17);
  rig.sockets.back.add(back);
  rig.props.axeBack = back;
  const m = magnum();
  m.position.set(0, -0.02, 0);
  m.rotation.x = GRIP + Math.PI / 2 - 0.1; // o cano dela sai em +Z
  m.visible = false;
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.045, 0.28);
  m.add(muzzle);
  m.userData.muzzle = muzzle;
  rig.sockets.handR.add(m);
  rig.props.magnum = m;
  rig.muzzle = muzzle;
}

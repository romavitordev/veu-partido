import * as THREE from 'three';
import { part, glowMat } from './rig.js';
import { glock17, molotov } from './weapons.js';

// KENAN THOMAS (Equipe Kelvin; O Segredo na Floresta, ep. 15 e 16) — o que ele tira da mochila. Eixo na mão: −Y = para onde
// aponta. As cargas da mochila, o detonador e os molotovs são cânone; a pistola é PROPOSTA (arma padrão de agente da Ordem).
const RED = 0x9c2f22;
const TAPE = 0x1d1a18;

// a CARGA: três bananas de dinamite com a fita, o receptor e a luz (userData.led pisca enquanto está armada)
export function kenanCharge() {
  const g = new THREE.Group();
  for (const [x, z] of [[-0.036, 0], [0.036, 0], [0, 0.056]]) {
    const s = part(new THREE.CylinderGeometry(0.033, 0.033, 0.27, 10), RED);
    s.position.set(x, 0, z);
    g.add(s);
    for (const y of [-1, 1]) {
      const cap = part(new THREE.CylinderGeometry(0.0335, 0.0335, 0.012, 10), 0xc8b48c, { outline: false });
      cap.position.set(x, y * 0.136, z);
      g.add(cap);
    }
  }
  for (const y of [-0.07, 0.07]) {
    const t = part(new THREE.BoxGeometry(0.146, 0.03, 0.118), TAPE);
    t.position.set(0, y, 0.02);
    g.add(t);
  }
  const box = part(new THREE.BoxGeometry(0.075, 0.08, 0.03), 0x3a3e40);
  box.position.set(0, 0, 0.1);
  g.add(box);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), glowMat(0xff3a1c));
  led.position.set(0.018, 0.02, 0.118);
  g.add(led);
  const wire = part(new THREE.TorusGeometry(0.04, 0.004, 5, 14, Math.PI), 0xd8b84a, { outline: false });
  wire.position.set(0, 0.04, 0.09);
  g.add(wire);
  g.userData.led = led;
  return g;
}

// o DETONADOR: o cabo com o botão protegido em cima e a antena
export function detonator() {
  const g = new THREE.Group();
  const body = part(new THREE.CylinderGeometry(0.022, 0.025, 0.15, 10), 0x2a2c2e);
  g.add(body);
  for (let i = 0; i < 3; i++) {
    const r = part(new THREE.TorusGeometry(0.025, 0.004, 5, 12), 0x141516, { outline: false });
    r.rotation.x = Math.PI / 2;
    r.position.y = 0.03 - i * 0.03;
    g.add(r);
  }
  const collar = part(new THREE.CylinderGeometry(0.027, 0.024, 0.024, 10), 0xc8a030);
  collar.position.y = 0.082;
  g.add(collar);
  const btn = part(new THREE.CylinderGeometry(0.014, 0.014, 0.026, 10), 0xc4281c);
  btn.position.y = 0.104;
  g.add(btn);
  const ant = part(new THREE.CylinderGeometry(0.003, 0.004, 0.13, 6), 0x9a9ea2, { outline: false });
  ant.position.set(0, 0.14, -0.022);
  g.add(ant);
  return g;
}

const add = (rig, socket, name, obj, { y = -0.04, x = -1.35, z = 0, visible = false } = {}) => {
  obj.position.set(0, y, z);
  obj.rotation.x = x;
  obj.visible = visible;
  rig.sockets[socket].add(obj);
  rig.props[name] = obj;
  return obj;
};

export function addKenanProps(rig) {
  const gun = add(rig, 'handR', 'glock', glock17(), { y: -0.02, x: -0.1 });
  rig.muzzle = gun.userData.muzzle;
  add(rig, 'handR', 'charge', kenanCharge(), { y: -0.09, x: 0.2 });
  add(rig, 'handL', 'detonator', detonator(), { x: 0.25 });
  const m = add(rig, 'handR', 'molotov', molotov(), { y: -0.05 });
  m.scale.setScalar(1.15);
}

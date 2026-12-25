// OS SACRIFÍCIOS do Hexatombe (2026-12-12): as peças em código do Caíto e do Damir de Hexatombe. O corpo, a roupa, o
// cabelo e a coleira estão nos modelos (tools/blender/char_caito.py e char_damir_hexatombe.py).
import * as THREE from 'three';
import { part } from './rig.js';
import { MATERIAL_TEXTURES } from './textures.js';
import { cloneMat } from './glbRig.js';
import { magnum, bengalaDamir, caderninho } from './weapons.js';

const FIST = -0.06;

// os ÓCULOS RETANGULARES de armação preta grossa (a arte "Arte Caito em Hexatombe")
function rectGlasses() {
  const g = new THREE.Group();
  const FRAME = 0x0c0c0e;
  for (const s of [-1, 1]) {
    const x = s * 0.034;
    for (const [w, h, px, py] of [[0.05, 0.006, 0, 0.012], [0.05, 0.006, 0, -0.012], [0.006, 0.03, -0.025, 0], [0.006, 0.03, 0.025, 0]]) {
      const bar = part(new THREE.BoxGeometry(w, h, 0.006), FRAME, { outline: false });
      bar.position.set(x + px, py, 0);
      g.add(bar);
    }
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.046, 0.022), new THREE.MeshBasicMaterial({ color: 0xc8d4dc, transparent: true, opacity: 0.12, depthWrite: false }));
    lens.position.set(x, 0, 0.001);
    g.add(lens);
    const arm = part(new THREE.BoxGeometry(0.005, 0.005, 0.09), FRAME, { outline: false }); // a haste até a orelha
    arm.position.set(s * 0.06, 0.008, -0.045);
    g.add(arm);
  }
  const bridge = part(new THREE.BoxGeometry(0.02, 0.005, 0.006), FRAME, { outline: false });
  bridge.position.set(0, 0.008, 0);
  g.add(bridge);
  return g;
}

// CAÍTO: o REVÓLVER .38 na mão direita (a arte de frente) e os óculos finos
export function addCaitoProps(rig) {
  const { sockets, props } = rig;
  const gun = magnum({ scale: 0.95 }); // o .38 é menor que o Magnum da Kemi
  gun.position.y = -0.02;
  gun.rotation.x = -0.1;
  sockets.handR.add(gun);
  props.revolver = gun;
  rig.muzzle = gun.userData.muzzle || rig.muzzle;
  const glasses = rectGlasses();
  glasses.position.set(0, 0.07, 0.012);
  sockets.mouth.add(glasses);
  props.glasses = glasses;
  if (rig.props.ears) rig.showProp('ears', false); // as orelhas pontudas são só do Ódio Suprimido
}

// troca a textura dos materiais cujo nome termina numa chave de `map` (o padrão do Dante Aberto, props.js)
const swapCache = {};
function swapTextures(rig, map) {
  const swapped = new Map();
  rig.root.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.name || o.userData.isOutline) return;
    const key = Object.keys(map).find((k) => o.material.name.endsWith(k));
    if (!key) return;
    if (!swapped.has(o.material)) {
      const m = cloneMat(o.material);
      const id = map[key];
      if (!swapCache[id]) {
        const t = MATERIAL_TEXTURES[id]();
        t.flipY = false;
        t.needsUpdate = true;
        swapCache[id] = t;
      }
      m.map = swapCache[id];
      m.userData.sharedMap = true;
      swapped.set(o.material, m);
    }
    o.material = swapped.get(o.material);
  });
}

// CAÍTO — ÓDIO SUPRIMIDO: o revólver e os óculos caem; o rosto demoníaco (esclera preta, íris vermelha, dentes) e os
// braços abertos em cortes de sangue cristalizado
export function addCaitoOdioProps(rig) {
  swapTextures(rig, { face_caito: 'face_caito_odio', arm_caito: 'arm_caito_odio' });
}

// DAMIR (HEXATOMBE): a mesma bengala de castão de prata e o caderninho (aparece no especial)
export function addDamirHexProps(rig) {
  const { sockets, props } = rig;
  const cane = bengalaDamir();
  cane.rotation.x = 0; // segurada para baixo, a ponta no chão
  cane.position.y += FIST;
  sockets.handR.add(cane);
  props.cane = cane;
  props.caneSigils = cane.userData.sigils;
  const book = caderninho();
  book.position.set(0, -0.08, 0.05);
  book.rotation.set(-0.9, 0, 0);
  book.visible = false;
  sockets.handL.add(book);
  props.notebook = book;
}

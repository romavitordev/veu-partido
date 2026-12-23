// O ATO 4 de Santo Berço (só no `npm run dev`): ver o cenário e as peças sem jogar a fase inteira.
// Console de npcs.html: await (await import('/src/dev/caverna.js')).look([x, y, z], [olha x, y, z], { heart: true })
import * as THREE from 'three';
import { preloadNpcModels, buildNpcModel } from '../models/npcRig.js';
import { createCaverna, preloadCaverna, CAVERNA } from '../pve/caverna.js';

let V = null;
export async function look(eye, at, { w = 960, h = 600, fov = 60, ceil = true } = {}) {
  if (!V) {
    await Promise.all([preloadNpcModels(), preloadCaverna()]);
    const scene = new THREE.Scene();
    const arena = createCaverna();
    arena.build(scene);
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.domElement.style.cssText = 'position:fixed;left:0;top:0;z-index:99999';
    document.body.appendChild(r.domElement);
    V = { scene, arena, r };
  }
  V.r.setSize(w, h);
  V.arena.update(0.016);
  const O = CAVERNA.origin;
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.05, 200);
  cam.position.set(O.x + eye[0], eye[1], O.z + eye[2]);
  cam.lookAt(O.x + at[0], at[1], O.z + at[2]);
  const fog = V.scene.fog;
  if (!ceil) V.scene.fog = null;
  V.r.render(V.scene, cam);
  V.scene.fog = fog;
  return V.r.info.render;
}

// uma peça sozinha, em três ângulos
export async function piece(id, { size = 340, near = 1, y = null } = {}) { // near < 1: chega perto; y: a altura do olhar
  await preloadNpcModels();
  const m = buildNpcModel(id);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x77737c);
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(3, 6, 5);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x404048, 1.8), sun);
  scene.add(m.root);
  const b = new THREE.Box3().setFromObject(m.root), c = b.getCenter(new THREE.Vector3()), R = (b.getSize(new THREE.Vector3()).length() / 2) * near;
  if (y !== null) c.y = y;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(size * 3, size);
  r.setScissorTest(true);
  r.domElement.style.cssText = 'position:fixed;left:0;bottom:0;z-index:99999';
  document.body.appendChild(r.domElement);
  [0.4, 1.6, 3.4].forEach((a, i) => {
    const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 200), d = R / Math.sin(0.26);
    cam.position.set(c.x + Math.sin(a) * d, c.y + d * 0.2, c.z + Math.cos(a) * d);
    cam.lookAt(c);
    r.setViewport(i * size, 0, size, size); r.setScissor(i * size, 0, size, size);
    r.render(scene, cam);
  });
  return R;
}

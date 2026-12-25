// FOTOS DA MARIONETE no palco do jogo (dev), para comparar com a arte: parada em volta e os quadros de cada golpe.
//   const { invocacao } = await import('/src/dev/invocacao.js'); await invocacao({ salva: 'marionete' })
//   quadros: [golpe ou '', instante (s), ângulo da câmera, altura do olhar, distância]
import * as THREE from 'three';
import { T } from './testkit.js';
import { Marionette } from '../combat/npcs.js';

export const VOLTA = [['', 0, 0.35, 1.55, 6.2], ['', 0, -0.9, 1.55, 6.2], ['', 0, 1.5, 1.55, 6.2], ['', 0, 3.0, 1.55, 6.2], ['', 0, 0.3, 1.75, 2.6], ['', 0, -0.75, 1.75, 2.6]];
export const GOLPES = [['quick', 0.28, 0.6], ['quick', 0.42, 0.6], ['heavy', 0.58, 0.6], ['heavy', 0.75, 0.6], ['lunge', 0.3, 0.6], ['lunge', 0.45, 0.6], ['irony', 0.4, 0.6], ['irony', 0.85, 0.6], ['drag', 0.5, 0.6], ['strings', 0.5, 0.6], ['strings', 0.7, 0.6], ['reflex', 0.16, 0.6]].map(([g, t, a]) => [g, t, a, 1.5, 6.6]);

export async function invocacao({ quadros = VOLTA, cols = 3, w = 460, h = 460, arena = 'santo_berco', salva = '' } = {}) {
  if (!window.__noSave) { window.__noSave = true; Storage.prototype.setItem = ((f) => function (k, v) { if (/^(veu_|arena_|arena-)/.test(k)) return; return f.call(this, k, v); })(Storage.prototype.setItem); }
  for (let i = 0; i < 80 && !window.__game?.renderer; i++) await new Promise((r) => setTimeout(r, 200));
  const g = window.__game;
  await g.load(['dante', 'liz'], arena);
  document.getElementById('sh')?.remove();
  const c = Object.assign(document.createElement('canvas'), { id: 'sh', width: cols * w, height: Math.ceil(quadros.length / cols) * h });
  c.style = 'position:fixed;left:0;top:0;z-index:99999;background:#777;max-width:100vw';
  document.body.append(c);
  const x = c.getContext('2d'), [, a, b] = T.setup('dante', 'liz', 9, arena), W = a.world, R = g.renderer;
  T.sec(0.3);
  a.rig.root.visible = false;
  if (b) b.rig.root.visible = false;
  const n = new Marionette(a, W, new THREE.Vector3((a.pos.x + b.pos.x) / 2, 0, (a.pos.z + b.pos.z) / 2), {});
  n.yaw = 0;
  n.t = 0.37;
  const cam = W.camera.clone();
  cam.aspect = w / h;
  cam.fov = 30;
  quadros.forEach(([golpe, at, ang, hy, d], i) => {
    n.t += 0.6;
    n.state = golpe === 'drag' ? 'drag' : golpe ? 'attack' : 'chase';
    n.atk = golpe ? { name: golpe === 'drag' ? 'irony' : golpe, ...n.cfg.attacks[golpe === 'drag' ? 'irony' : golpe] } : null;
    n.stateT = at;
    n.model.joints.body.rotation.x = 0;
    n.model.root.position.set(n.pos.x, n.restY() + n.bob(), n.pos.z);
    n.pose();
    n.model.root.updateMatrixWorld(true);
    cam.position.set(n.pos.x + Math.sin(ang) * d, hy + 0.35, n.pos.z + Math.cos(ang) * d);
    cam.lookAt(n.pos.x, hy, n.pos.z);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    R.setRenderTarget(null);
    R.render(W.scene, cam);
    const e = R.domElement;
    x.drawImage(e, 0, 0, e.width, e.height, (i % cols) * w, Math.floor(i / cols) * h, w, h);
    x.fillStyle = '#fff';
    x.fillText(`${golpe} ${golpe ? at : ''}`, (i % cols) * w + 6, Math.floor(i / cols) * h + 14);
  });
  n.dispose();
  if (salva) await fetch(`http://localhost:3098/${salva}`, { method: 'POST', body: await (await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92))).arrayBuffer() });
  return quadros.length;
}

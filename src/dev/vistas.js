// VISTAS DE UM MODELO para comparar com a arte (dev): 4 lados de corpo inteiro e 4 da cabeça, no palco do jogo.
//   const { vistas } = await import('/src/dev/vistas.js'); await vistas('dalmo', { hy: 1.62 })
import { T } from './testkit.js';
export async function vistas(who, { d = 4.6, y = 1, fov = 26, hy = 1.6, hf = 8, angs = [0, 0.7, 1.57, 3.14], arena = 'santo_berco', prep = null, salva = '' } = {}) {
  if (!window.__noSave) { window.__noSave = true; Storage.prototype.setItem = ((f) => function (k, v) { if (/^(veu_|arena_|arena-)/.test(k)) return; return f.call(this, k, v); })(Storage.prototype.setItem); }
  for (let i = 0; i < 80 && !window.__game?.renderer; i++) await new Promise((r) => setTimeout(r, 200));
  const g = window.__game;
  await g.load([who, 'liz'], arena);
  document.getElementById('sh')?.remove();
  const c = Object.assign(document.createElement('canvas'), { id: 'sh', width: 1000, height: 760 });
  c.style = 'position:fixed;left:0;top:0;z-index:99999;background:#777';
  document.body.append(c);
  const x = c.getContext('2d'), [, a] = T.setup(who, 'liz', 6, arena), R = g.renderer, sc = a.world.scene;
  T.sec(0.4);
  prep?.(a);
  sc.updateMatrixWorld(true);
  angs.forEach((ang, n) => {
    const t = a.yaw + ang, cam = a.world.camera.clone();
    const foto = (f, h, asp, X, Y, w, hh) => {
      cam.fov = f; cam.aspect = asp;
      cam.position.set(a.pos.x + Math.sin(t) * d, h + 0.1, a.pos.z + Math.cos(t) * d);
      cam.lookAt(a.pos.x, h, a.pos.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      R.setRenderTarget(null); R.render(sc, cam);
      x.drawImage(R.domElement, X, Y, w, hh);
    };
    foto(fov, y, 0.5, n * 250, 0, 250, 500);
    foto(hf, hy, 1, n * 250, 505, 250, 250);
  });
  if (salva) await fetch(`http://localhost:3098/${salva}`, { method: 'POST', body: await (await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92))).arrayBuffer() }); // <scratchpad>/shots.mjs
  return who;
}

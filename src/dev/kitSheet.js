// O KIT DE UM LUTADOR EM FOTOS (dev): cada habilidade, o tiro e a pose de vitória, na câmera do jogo ou de lado, e o que cada uma
// fez. const K = await import('/src/dev/kitSheet.js'); await K.kit('miguel')
import { T } from './testkit.js';
export async function kit(id, { foe = 'arthur', arena = 'sertao_dia', n = 5, every = 8, w = 226, h = 160, dist = 2.2, only = null, longe = 3.8 } = {}) {
  const g = window.__game;
  await g.load([id, foe], arena);
  const box = document.getElementById('spx') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'spx' }));
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;overflow:auto;display:flex;flex-wrap:wrap;gap:2px;align-content:flex-start;font:11px sans-serif;color:#fff';
  box.innerHTML = '';
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const out = {};
  const def = T.setup(id, foe, dist, arena)[1].def;
  for (const what of only || [...def.abilities.map((a) => a.id), 'ranged', 'victory']) {
    const [m, a, b] = T.setup(id, foe, dist, arena);
    a.energy = a.maxEnergy;
    const hp = b.health;
    const ab = def.abilities.find((x) => x.id === what);
    if (ab) a.useAbility(ab);
    else if (what === 'ranged') T.set(0, { ranged: true });
    else a.anim.play(def.anims.victory, { restart: true });
    for (let i = 0; i < n; i++) {
      g.step(every); T.set(0, {});
      m.render();
      const cam = m.world.camera, mx = (a.pos.x + b.pos.x) / 2, mz = (a.pos.z + b.pos.z) / 2, dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, l = Math.hypot(dx, dz) || 1;
      const back = what === 'victory' ? 0 : longe;
      if (back) { cam.position.set(mx - (dz / l) * back, 1.5, mz + (dx / l) * back); cam.lookAt(mx, 1.05, mz); }
      else { cam.position.set(a.pos.x + Math.sin(a.yaw + 0.3) * 3, 1.4, a.pos.z + Math.cos(a.yaw + 0.3) * 3); cam.lookAt(a.pos.x, 1.05, a.pos.z); }
      cam.fov = 45; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      m.world.renderer.render(m.world.scene, cam);
      c.getContext('2d').drawImage(m.world.renderer.domElement, 0, 0, w, h);
      const im = new Image(); im.src = c.toDataURL('image/jpeg', 0.85); box.appendChild(im);
    }
    T.sec(1);
    out[what] = { dano: Math.round(hp - b.health), alvo: b.buffs.map((x) => x.name || x.type), eu: a.buffs.map((x) => x.name || x.type), estado: a.state };
  }
  return out;
}

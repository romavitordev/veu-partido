// AS ARMAS DE FOGO NO INSTANTE DO TIRO (dev): para onde o cano aponta quando a bala sai, em número e em foto de lado.
// const G = await import('/src/dev/gunCheck.js'); await G.tiros() ou G.tiros(['arthur_osnf']); await G.perto('arthur_osnf', 'magnum')
// Bom: frente ≥ 0.9 (1 = reto no alvo), cima e lado perto de 0. Convenção: cano em −Y, topo em +Z, inclinação −0,1 na mão.
import * as THREE from 'three';
import { T } from './testkit.js';
import { ROSTER } from '../characters/index.js';
import { getForm } from '../characters/forms/index.js';
import { transform } from '../combat/forms.js';
import { ensureModels } from '../models/index.js';

const box = (limpa) => {
  const b = document.getElementById('spx') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'spx' }));
  b.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;overflow:auto;display:flex;flex-wrap:wrap;gap:2px;align-content:flex-start;font:11px sans-serif;color:#fff';
  if (limpa) b.innerHTML = '';
  return b;
};
function foto(m, pos, look, w, h, crop = 1, label = '', fov = 45) {
  const cam = m.world.camera, r = m.world.renderer;
  cam.position.copy(pos); cam.fov = fov; cam.near = 0.02; cam.updateProjectionMatrix(); cam.lookAt(look); cam.updateMatrixWorld(true);
  r.render(m.world.scene, cam);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'), e = r.domElement;
  const sw = Math.min(e.width, e.height * w / h) * crop, sh = sw * h / w;
  g.drawImage(e, (e.width - sw) / 2, (e.height - sh) / 2, sw, sh, 0, 0, w, h);
  if (label) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, 14); g.fillStyle = '#000'; g.fillText(label, 3, 11); }
  document.getElementById('spx').appendChild(c);
}
const eixo = (o, x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));

export async function tiros(ids = ROSTER.filter((c) => c.ranged && ['point', 'shoot_rifle', 'shoot_sniper'].includes(c.ranged.anim) && c.ranged.showProp).map((c) => c.id), { limpa = true, w = 205, h = 190, arena = 'sertao_dia' } = {}) {
  const b = box(limpa), out = {};
  b.dataset.st = 'indo';
  for (const id of ids) {
    await window.__game.load([id, 'dante'], arena);
    const r = ROSTER.find((c) => c.id === id).ranged;
    const [m, a] = T.setup(id, 'dante', 6, arena);
    T.set(0, { ranged: true });
    T.step(Math.max(2, Math.round((r.windup || 0.2) * 60)) + 1);
    T.set(0, {});
    const p = a.rig.props[r.showProp];
    const d = p && p.isObject3D ? eixo(p, 0, -1, 0) : null;
    const f = d && { frente: +(d.x * Math.sin(a.yaw) + d.z * Math.cos(a.yaw)).toFixed(2), cima: +d.y.toFixed(2), lado: +(d.x * Math.cos(a.yaw) - d.z * Math.sin(a.yaw)).toFixed(2) };
    out[id] = f ? `${f.frente} / ${f.cima} / ${f.lado}` : '-';
    m.render();
    foto(m, new THREE.Vector3(a.pos.x + 2.6, 1.35, a.pos.z + 0.4), new THREE.Vector3(a.pos.x, 1.15, a.pos.z + 0.4), w, h, 1, `${id} ${out[id]}`);
    await new Promise((z) => setTimeout(z, 0));
  }
  b.dataset.st = 'ok';
  return (window.__tiros = out);
}

// a arma de perto, no braço esticado (ou no clipe pedido): os dois lados, de cima e de frente
export async function perto(id, prop, { clip = 'point', dur = 0.6, frames = 24, limpa = true, w = 340, h = 240, d = 0.55, mid = 0.12, antes } = {}) {
  box(limpa);
  await window.__game.load([id, 'dante'], 'sertao_dia');
  const [m, a] = T.setup(id, 'dante', 4, 'sertao_dia');
  T.step(2);
  if (prop) a.rig.showProp(prop, true);
  a.anim.play(clip, { duration: dur, restart: true });
  for (let i = 0; i < frames; i++) a.anim.update(1 / 60); // só o corpo: a luta trocaria o clipe pelo de andar
  if (antes) antes(a, m);
  m.render();
  const o = (prop ? a.rig.props[prop] : a.rig.sockets.handR).getWorldPosition(new THREE.Vector3());
  const c = prop ? o.clone().add(eixo(a.rig.props[prop], 0, -mid, 0)) : o;
  foto(m, new THREE.Vector3(a.pos.x + 2.2, 1.35, a.pos.z + 0.3), new THREE.Vector3(a.pos.x, 1.1, a.pos.z + 0.3), w, h, 1, id);
  for (const v of [[-1, 0.15, 0], [1, 0.15, 0], [0.1, 1, 0.05], [-0.6, 0.35, 0.9]]) foto(m, c.clone().add(new THREE.Vector3(...v).multiplyScalar(d)), c, w, h);
  return 'ok';
}

// O CORPO parado, em volta: await G.corpo('nando', { clip: 'idle_nando' }) — frente, 3/4, lado, costas e o rosto; { forma: 'erin_caos' } = já transformado
export async function corpo(id, { clip = 'idle', dur = 3, frames = 20, w = 250, h = 420, arena = 'sertao_dia', prop = null, limpa = true, forma = null, antes = null } = {}) {
  box(limpa);
  await window.__game.load([id, 'dante'], arena);
  if (forma) { await ensureModels([getForm(forma).model]); }
  const [m, a] = T.setup(id, 'dante', 4, arena);
  T.step(2);
  if (forma) { transform(a, forma); T.step(2); }
  if (antes) antes(a, m);
  if (prop) a.rig.showProp(prop, true);
  a.anim.play(clip, { duration: dur, restart: true });
  for (let i = 0; i < frames; i++) a.anim.update(1 / 60);
  m.render();
  const at = (ang, d, y0, y1) => [new THREE.Vector3(a.pos.x + Math.sin(a.yaw + ang) * d, y1, a.pos.z + Math.cos(a.yaw + ang) * d), new THREE.Vector3(a.pos.x, y0, a.pos.z)];
  for (const g of [0, 0.7, 1.57, 3.14]) foto(m, ...at(g, 3.1, 0.98, 1.15), w, h);
  for (const g of [0, 0.8, 3.6]) foto(m, ...at(g, 1.35, 1.6, 1.68), w * 1.25, w * 1.25);
  return 'ok';
}

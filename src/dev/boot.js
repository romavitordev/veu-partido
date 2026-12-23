// liga o jogo para uma foto da Caverna Central (save bloqueado): window.K = await boot('cargas')
export async function boot(what, o) {
  if (!window.__noSave) { window.__noSave = true; Storage.prototype.setItem = ((f) => function (k, v) { if (/^(veu_|arena_|arena-)/.test(k)) return; return f.call(this, k, v); })(Storage.prototype.setItem); }
  for (let i = 0; i < 60 && !window.__game?.renderer; i++) await new Promise((r) => setTimeout(r, 200));
  await new Promise((r) => setTimeout(r, 2800));
  window.K = await (await import('./santoBerco.js')).photo(what, o);
  await new Promise((r) => setTimeout(r, 2600)); // o clarear da tela é em tempo real
  const st = document.createElement('style');
  st.textContent = '#hud [class*="callout"], #hud [class*="banner"], .pve-banner, .pve-title { display: none !important; }';
  document.head.appendChild(st);
  for (const V of window.K.m.views) V.arrowChest.scale.setScalar(0.001);
  window.K.m.updateLevel = () => {};
  return window.K;
}

// folha de contato: snap(legenda) guarda o quadro atual; sheet() mostra todos na tela
export function snap(label = '') {
  const g = window.__game, c = window.K.m.world.camera, R = g.renderer;
  R.setRenderTarget(null);
  R.render(window.K.m.world.scene, c);
  let box = document.getElementById('zz');
  if (!box) box = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'zz', style: 'position:fixed;inset:0;z-index:99999;display:flex;flex-wrap:wrap;align-content:flex-start;background:#000;color:#fff;font:12px sans-serif' }));
  const f = document.createElement('div'), m = new Image();
  f.style.cssText = 'width:33.3%;position:relative';
  m.style.width = '100%';
  m.src = R.domElement.toDataURL('image/webp', 0.9);
  const l = document.createElement('b');
  l.textContent = `${label} ${document.querySelector('.dialogue-text, .dlg-text, [class*="dialog"] p')?.textContent || ''}`.slice(0, 80);
  l.style.cssText = 'position:absolute;left:4px;top:2px;text-shadow:0 0 3px #000';
  f.append(m, l);
  box.append(f);
}

// anda pelas falas de uma cena com a luta parada (MinasCutscene) e fotografa cada plano
export function shoot(label) {
  const K = window.K, c = K.m.dialogue;
  if (!c?.beat) { snap(`${label}: sem cena`); return; }
  const n = c.box.lines?.length || c.shots.length;
  for (let i = 0; i < n; i++) { c.box.i = i; c.beat(i); K.step(45); snap(`${label} ${i + 1}/${n}`); }
}

// a perseguição do Manancial (Ato 1) até `stop`, com o save bloqueado
export async function farm(o) {
  if (!window.__noSave) { window.__noSave = true; Storage.prototype.setItem = ((f) => function (k, v) { if (/^(veu_|arena_|arena-)/.test(k)) return; return f.call(this, k, v); })(Storage.prototype.setItem); }
  for (let i = 0; i < 60 && !window.__game?.renderer; i++) await new Promise((r) => setTimeout(r, 200));
  await new Promise((r) => setTimeout(r, 2500));
  return (window.__r = await (await import('./santoBerco.js')).manancial(o));
}

// acaba com as falas abertas (a luta segue depois delas)
export function hush() {
  const K = window.K;
  for (let i = 0; i < 12 && K.m.dialogue; i++) { K.m.dialogue.mute = 0; (K.m.dialogue.box || K.m.dialogue).close(); K.step(12); }
  return !K.m.dialogue;
}

// um golpe próprio dos chefes da Caverna, no lugar pedido (locais): force('talho', [px, pz, bx, bz], [[quadros, legenda], …])
export function force(name, [px, pz, bx, bz], plan) {
  const K = window.K, f = K.m.caverna.fight, P = K.m.players[0], B = f.boss;
  f.stopMove();
  f.moveT = 9;
  B.setState?.('chase');
  P.pos.set(640 + px, 0, -700 + pz);
  P.setState('idle');
  P.buffs.filter((b) => b.type === 'aged').forEach((b) => { b.time = 0; });
  B.pos.set(640 + bx, 0, -700 + bz);
  f.guide.pos.copy(B.pos);
  K.m.views[0].rig.yaw = Math.atan2(px - bx, pz - bz);
  K.step(2);
  P.health = P.maxHealth; P.energy = P.maxEnergy;
  f.begin(f[name](P));
  for (const [n, l] of plan) { K.step(n); snap(`${l}${f.move ? '' : ' (fim)'} vida${Math.round((P.health / P.maxHealth) * 100)} san${Math.round((P.energy / P.maxEnergy) * 100)} ${P.state}`); P.health = P.maxHealth; }
}

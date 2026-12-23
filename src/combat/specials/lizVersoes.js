import * as THREE from 'three';
import { yawTo } from '../../core/util.js';
import { cena, cast, jointPos, floorAt } from './cenaPropria.js';
import { evidenceTent } from '../lizPowers.js';
import { igniteFighter } from '../burn.js';
import { faceClose, impactClose, orbit, overShoulder, pullBack } from '../../camera/shots.js';

// OS ESPECIAIS DAS OUTRAS DUAS LIZ. Os objetos e os fatos são do cânone; as cenas de luta são PROPOSTA.
const props = (c, map) => { for (const [k, on] of Object.entries(map)) if (c.f.rig.props[k]) c.f.rig.showProp(k, on); };
// guarda como as armas estavam e devolve no fim (também se a cena for interrompida)
const keepProps = (c, names) => {
  const was = names.filter((n) => c.f.rig.props[n]).map((n) => [n, c.f.rig.props[n].visible]);
  c.keep({ stop() { for (const [n, on] of was) c.f.rig.showProp(n, on); } });
};
const muzzleOf = (c, name) => {
  const p = c.f.rig.props[name];
  const m = p && p.userData.muzzle;
  return m ? m.getWorldPosition(new THREE.Vector3()) : jointPos(c.f, 'handR');
};
function shot(c, name, sound = 'm4') {
  const from = muzzleOf(c, name);
  const to = c.opp.chestPos();
  to.x += (Math.random() - 0.5) * 0.3; to.y += (Math.random() - 0.5) * 0.4;
  c.world.fx.flash(from, { color: 0xffe08a, size: 0.6, life: 0.05 });
  c.world.fx.tracer(from, to, { color: 0xffd27a, life: 0.08, width: 0.035 });
  c.play(sound, 0.5, 0.95 + Math.random() * 0.1);
}

// INICIAÇÃO — VARREDURA NO BUNKER (A Ordem Paranormal, ep. 3: a varredura no bunker da Escola Nostradamus com o M16A1):
// ela fotografa o alvo de três lados, numera cada vestígio, e só então abre fogo e encerra com a faca de cozinha.
function photo(c, i, angle) {
  c.around(angle, 2.3);
  c.anim('film_cam', 0.4);
  const cam = c.f.rig.props.photoCamera;
  const at = cam ? cam.userData.flash.getWorldPosition(new THREE.Vector3()) : c.f.chestPos();
  c.world.fx.flash(at, { color: 0xfffbe8, size: 4, life: 0.16 });
  if (c.world.screenFlash) c.world.screenFlash('#fffbe8', 0.05);
  c.play('blink', 0.8, 1.8);
  c.hit(i, { sound: 'impact', fx: null, pose: 'stagger', scale: 0.7, push: 0 });
  const t = c.keep(evidenceTent(i + 1));
  c.world.scene.add(t);
  t.scale.setScalar(1.7);
  const y = yawTo(c.opp.pos, c.f.pos) + 0.5;
  t.position.copy(floorAt(c.opp.pos, c.opp.pos.y)).add(new THREE.Vector3(Math.sin(y) * 0.95, 0, Math.cos(y) * 0.95));
  t.rotation.y = y;
}
export const varreduraBunker = cena({
  range: 9,
  shares: [0.05, 0.05, 0.05, 0.14, 0.14, 0.14, 0.43],
  length: 3.75,
  miss: 'A FOTO SAIU TREMIDA',
  before: (c) => { keepProps(c, ['knife', 'photoCamera', 'rifle', 'pistol']); props(c, { knife: false, photoCamera: true }); },
  open: cast({
    time: 0.55, anim: 'film_cam',
    fire(c, to) {
      c.world.fx.flash(c.f.chestPos().add(new THREE.Vector3(0, 0.4, 0)), { color: 0xfffbe8, size: 6, life: 0.2 });
      c.world.fx.burst(to, { count: 18, color: 0xfff8e0, speed: 4, life: 0.25, size: 0.1 });
      c.play('blink', 1, 1.6);
    },
  }),
  steps: [
    [0.05, (c) => { photo(c, 0, 0); c.call('OFUSCADO'); }],
    [0.42, (c) => photo(c, 1, 1.9)],
    [0.78, (c) => photo(c, 2, 2.1)],
    [1.12, (c) => { c.shots(faceClose(c.f, { dur: 0.6, from: 2.1, to: 1.5 })); c.say('TRÊS VESTÍGIOS. É O BASTANTE.'); }],
    [1.62, (c) => {
      c.around(0, 4.4);
      props(c, { photoCamera: false, rifle: true });
      c.anim('shoot_rifle', 1.0);
      c.shots(overShoulder(c.f, c.opp, { dur: 1.1, back: 2, side: 0.7, height: 1.7, fov: 46 }));
      c.burst = true;
    }],
    [1.9, (c) => c.hit(3, { sound: 'impact', fx: { kind: 'punch', color: 0xffd27a }, pose: 'stagger' })],
    [2.18, (c) => c.hit(4, { sound: 'impact', fx: { kind: 'punch', color: 0xffd27a }, pose: 'stagger' })],
    [2.46, (c) => { c.hit(5, { sound: 'impact', fx: { kind: 'punch', color: 0xffd27a }, pose: 'forced_kneel' }); c.burst = false; }],
    [2.66, (c) => {
      c.around(0, 1.3);
      props(c, { rifle: false, knife: true });
      c.anim('slash_finisher', 0.55);
      c.play('dash', 0.6);
      c.shots(impactClose(c.f, c.opp, { dur: 1.0 }));
      c.say('CASO ENCERRADO.');
    }],
    [2.92, (c) => c.hit(6, { sound: 'slashFinal', fx: { kind: 'slash', big: true }, pose: 'launched', scale: 2.2, push: 0.5, shake: 0.6 })],
  ],
  during(c, dt) {
    if (!c.burst) return;
    c.next = (c.next ?? 0) - dt;
    if (c.next > 0) return;
    c.next = 0.075;
    shot(c, 'rifle');
  },
  after: (c) => c.debuff({ type: 'casoResolvido', name: 'CASO RESOLVIDO', duration: 4, takenMult: 1.15, debuff: true }),
});

// DESCONJURAÇÃO — QUEIME TUDO (a carta que ela deixou no apartamento: o aprendiz devia queimar as anotações e correr
// porque "eles" estavam chegando): as páginas da investigação cercam o alvo, o fio vermelho liga uma à outra, e o último
// cartucho do sinalizador acende tudo com ele no meio.
const PAGES = 14;
const PAPER_K = 0.42; // papel claro sem luz passava do limiar do brilho e virava lâmpada
const PAPER = new THREE.Color(PAPER_K, PAPER_K, PAPER_K);
let pageTex = null;
function pageTextures() {
  if (pageTex) return pageTex;
  pageTex = [0, 1, 2].map((k) => {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 176;
    const g = cv.getContext('2d');
    g.fillStyle = ['#e8dfc6', '#ddd0b0', '#efe8d6'][k]; g.fillRect(0, 0, 128, 176);
    g.strokeStyle = 'rgba(40,34,30,0.75)'; g.lineWidth = 2;
    for (let y = 18; y < 166; y += 11) {
      if (y > 52 && y < 122 && k !== 2) continue; // o espaço do desenho
      g.beginPath(); g.moveTo(12, y);
      for (let x = 12; x < 92 + ((y * 7 + k * 13) % 24); x += 6) g.lineTo(x, y + Math.sin(x * 0.9 + y) * 1.6);
      g.stroke();
    }
    if (k !== 2) { // um símbolo riscado à mão, com a volta em vermelho
      g.strokeStyle = '#1c1816'; g.lineWidth = 3;
      g.beginPath(); g.arc(64, 87, 22, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 3 + k; i++) { const a = (i / (3 + k)) * Math.PI * 2 - 1.2; g.beginPath(); g.moveTo(64, 87); g.lineTo(64 + Math.cos(a) * 30, 87 + Math.sin(a) * 30); g.stroke(); }
      g.strokeStyle = '#b8242a'; g.beginPath(); g.ellipse(64, 87, 36, 32, 0.2, 0, Math.PI * 1.9); g.stroke();
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  return pageTex;
}
function caseBoard(c) {
  const root = new THREE.Group();
  root.position.copy(c.opp.pos);
  c.world.scene.add(root);
  const geo = new THREE.PlaneGeometry(0.34, 0.47);
  const tex = pageTextures();
  const pages = Array.from({ length: PAGES }, (_, i) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex[i % 3], side: THREE.DoubleSide, transparent: true, color: PAPER }));
    root.add(m);
    return { m, a: (i / PAGES) * Math.PI * 2, y: 0.55 + ((i * 7) % 5) * 0.36, r: 1.9 + ((i * 3) % 4) * 0.12, burn: -1 };
  });
  const line = new THREE.BufferGeometry();
  line.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PAGES * 3), 3));
  const thread = new THREE.Line(line, new THREE.LineBasicMaterial({ color: 0xc8242c }));
  thread.frustumCulled = false;
  root.add(thread);
  let t = 0;
  let lit = false;
  return c.keep({
    ignite() { lit = true; pages.forEach((p, i) => { p.burn = -0.045 * ((i * 5) % PAGES); }); },
    update(dt) {
      t += dt;
      const k = 1 - (1 - Math.min(1, t / 0.7)) ** 3;
      const pos = line.attributes.position;
      pages.forEach((p, i) => {
        const a = p.a + t * 0.35 + (1 - k) * 2.5;
        p.m.position.set(Math.sin(a) * p.r * k, p.y * k + Math.sin(t * 2 + i) * 0.04 + 0.3 * (1 - k), Math.cos(a) * p.r * k);
        p.m.rotation.set(Math.sin(t * 1.7 + i) * 0.12, a + Math.PI, Math.sin(i * 2.3) * 0.18);
        if (lit) {
          const before = p.burn;
          p.burn += dt;
          const b = Math.max(0, Math.min(1, p.burn / 0.55));
          p.m.material.color.setRGB(PAPER_K * (1 - b * 0.9), PAPER_K * (1 - b * 0.95), PAPER_K * (1 - b * 0.97));
          p.m.material.opacity = 1 - Math.max(0, (p.burn - 0.4) / 0.4);
          if (before < 0 && p.burn >= 0) {
            const w = root.position.clone().add(p.m.position);
            c.world.fx.burst(w, { count: 7, color: 0xff7a2a, speed: 0.9, up: 2, life: 0.6, size: 0.24 });
            c.world.fx.burst(w, { count: 3, color: 0x2a2624, kind: 'smoke', speed: 0.5, up: 1.4, life: 0.9, size: 0.4, grow: 1 });
          }
        }
        pos.setXYZ(i, p.m.position.x, p.m.position.y + 0.2, p.m.position.z);
      });
      pos.needsUpdate = true;
      thread.visible = !lit;
      thread.geometry.setDrawRange(0, Math.floor(PAGES * Math.min(1, Math.max(0, (t - 0.5) / 0.7))));
    },
    stop() { root.removeFromParent(); geo.dispose(); line.dispose(); thread.material.dispose(); for (const p of pages) p.m.material.dispose(); },
  });
}
export const queimeTudo = cena({
  range: 9,
  shares: [0.08, 0.08, 0.1, 0.12, 0.1, 0.1, 0.42],
  length: 4.5,
  miss: 'AS PÁGINAS SE ESPALHARAM',
  before: (c) => keepProps(c, ['knife', 'glock', 'flareGun', 'sanguinaria']),
  open: cast({
    time: 0.5, anim: 'throw_r',
    fire(c, to) {
      const from = jointPos(c.f, 'handR');
      for (let i = 0; i < 4; i++) c.world.fx.burst(from.clone().lerp(to, i / 4), { count: 6, color: 0xe8dfc6, speed: 1.4, life: 0.5, size: 0.14 });
      c.play('knifeThrow', 0.7, 0.7);
    },
  }),
  steps: [
    [0, (c) => { c.board = caseBoard(c); c.pose('stagger'); c.call('AS PÁGINAS FECHAM O CERCO'); c.shots(orbit(c.opp, { dur: 1.3, radius: 4.6, height: 1.9, a0: -0.9, a1: 0.5, lookH: 1.1, fov: 50 })); }],
    [0.55, (c) => { c.say('CADA CASO. CADA SÍMBOLO.'); }],
    [0.95, (c) => { props(c, { knife: true, glock: false, flareGun: false, sanguinaria: false }); c.around(0, 1.35); c.anim('slash_h', 0.26); c.play('dash', 0.5); c.hit(0); }],
    [1.25, (c) => { c.around(1.4, 1.35); c.anim('slash_h_back', 0.26); c.hit(1, { fx: { kind: 'slash', flip: true } }); }],
    [1.55, (c) => { c.around(-1.4, 1.3); c.anim('thrust', 0.3); c.hit(2, { fx: { kind: 'stab' }, pose: 'forced_kneel' }); }],
    [1.95, (c) => {
      c.around(0, 4.6);
      props(c, { knife: false, flareGun: true });
      c.anim('point', 1.1);
      c.shots(faceClose(c.f, { dur: 0.75, from: 2.2, to: 1.5 }));
      c.say('QUEIMA TUDO. E CORRE.');
    }],
    [2.75, (c) => {
      const from = muzzleOf(c, 'flareGun');
      c.world.fx.tracer(from, c.opp.chestPos(), { color: 0xff6a3a, life: 0.25, width: 0.07 });
      c.world.fx.flash(from, { color: 0xff6a3a, size: 1.2, life: 0.12 });
      c.play('rifleShot', 0.8, 0.8);
      c.board.ignite();
      c.keep(c.world.fx.emitter({ rate: 70, follow: () => { const a = Math.random() * 6.283, r = 0.5 + Math.random() * 1.6; return new THREE.Vector3(c.opp.pos.x + Math.sin(a) * r, c.opp.pos.y + 0.1, c.opp.pos.z + Math.cos(a) * r); }, particle: { color: 0xff7a2a, speed: 0.5, up: 2.2, spread: 0.2, life: 0.6, size: 0.28 } }));
      c.hit(3, { sound: 'impact', fx: { kind: 'punch', color: 0xff6a3a }, pose: 'stagger' });
      c.shots(pullBack(c.f, c.opp, { dur: 1.7, from: 6, to: 8, fov: 50 }));
    }],
    [3.05, (c) => c.hit(4, { sound: 'impact', fx: null, pose: 'stagger', push: 0 })],
    [3.35, (c) => c.hit(5, { sound: 'impact', fx: null, pose: 'stagger', push: 0 })],
    [3.7, (c) => {
      const p = c.opp.chestPos();
      c.world.fx.play('FX_EXPLOSION', p, { color: 0xff8a3a, scale: 2 });
      c.play('explosion', 0.9);
      c.hit(6, { sound: 'heavyPunch', fx: { kind: 'smash', big: true, color: 0xff6a3a }, pose: 'launched', scale: 2.2, push: 0.5, shake: 0.7 });
      c.call('QUEIMADO');
    }],
  ],
  after: (c) => igniteFighter(c.world, c.f, c.opp, { dps: 8, duration: 2.5 }),
});

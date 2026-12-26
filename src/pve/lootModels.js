// OUTRO LADO — OS MODELOS DOS ITENS NO CHÃO E DOS BAÚS (pedido do dono, 2026-12-07: "os ícones e modelos podem ser
// melhorados, como as poções customizadas, baús customizados etc."). Antes: esferas e cilindros de cor chapada (sem luz).
// Agora: material TOON (o mesmo dos lutadores e dos baús) com brilho próprio, silhuetas de verdade (frasco torneado,
// moeda cunhada com o olho do Outro Lado, cristais, bolsinha de couro) e um BAÚ POR FASE. PROPOSTA: desenhos e cores.
// Itens no chão: as geometrias e os materiais são COMPARTILHADOS (userData.shared: o Pickup.dispose não os apaga) —
// moedas e cristais caem às dezenas, e material novo a cada um seria compilação e memória à toa.
import * as THREE from 'three';
import { drawLoot } from '../ui/lootIcons.js';
import { woodGrainMap } from './marcenaria.js';

const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const toon = (key, o) => once(`m:${key}`, () => new THREE.MeshToonMaterial(o));
const basic = (key, o) => once(`m:${key}`, () => new THREE.MeshBasicMaterial(o));
const sharedMesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.userData.shared = true; return m; };
const lathe = (key, pts, seg = 18) => once(`g:${key}`, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg));
const halo = (col, r) => sharedMesh(once(`g:halo${r}`, () => new THREE.SphereGeometry(r, 12, 8)), basic(`halo${col}`, { color: col, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }));

// a face cunhada da moeda (o mesmo desenho do ícone, num canvas)
function coinFace() {
  return once('t:coin', () => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    drawLoot(c.getContext('2d'), 'coin', 64, 64, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

// os itens pequenos: centrados na origem (o Pickup faz flutuar e girar)
const POTIONS = {
  padrao: {
    glass: [[0, 0], [0.09, 0.005], [0.15, 0.05], [0.172, 0.13], [0.15, 0.21], [0.095, 0.255], [0.052, 0.28], [0.048, 0.37], [0.064, 0.385], [0.064, 0.4], [0.0, 0.4]],
    liquid: [[0, 0.012], [0.085, 0.016], [0.14, 0.055], [0.158, 0.12], [0.148, 0.17], [0, 0.17]],
  },
  // o licor da cristaleira da Mansão: garrafa facetada de cristal
  mansao: {
    seg: 6, tint: 0xf0e2ff, opacity: 0.4,
    glass: [[0, 0], [0.13, 0], [0.14, 0.03], [0.14, 0.19], [0.1, 0.25], [0.05, 0.28], [0.05, 0.36], [0.08, 0.38], [0.08, 0.4], [0, 0.4]],
    liquid: [[0, 0.02], [0.12, 0.02], [0.125, 0.17], [0, 0.17]],
  },
  // o erlenmeyer do laboratório da Escola
  escola: {
    glass: [[0, 0], [0.17, 0], [0.18, 0.015], [0.17, 0.04], [0.055, 0.28], [0.05, 0.38], [0.065, 0.39], [0.065, 0.4], [0, 0.4]],
    liquid: [[0, 0.01], [0.16, 0.012], [0.158, 0.035], [0.105, 0.15], [0, 0.15]],
  },
  // a garrafada de feira do interior (Tipora e o sertão): garrafa comprida
  tipora: {
    tint: 0xe8d0a0, opacity: 0.36,
    glass: [[0, 0], [0.1, 0], [0.11, 0.02], [0.11, 0.22], [0.09, 0.27], [0.045, 0.31], [0.042, 0.38], [0.055, 0.385], [0.055, 0.4], [0, 0.4]],
    liquid: [[0, 0.015], [0.095, 0.018], [0.098, 0.2], [0, 0.2]],
  },
  // a moringa de barro do sertão: a barriga aberta deixa ver o verde
  sertao: {
    tint: 0xb8623a, opacity: 0.55,
    glass: [[0, 0], [0.1, 0.005], [0.165, 0.07], [0.175, 0.13], [0.14, 0.21], [0.06, 0.26], [0.055, 0.35], [0.085, 0.39], [0.08, 0.4], [0, 0.4]],
    liquid: [[0, 0.012], [0.09, 0.016], [0.15, 0.075], [0.158, 0.13], [0.145, 0.17], [0, 0.17]],
  },
  // o cantil de vidro de campanha da Vigília: baixo e reto
  vigilia: {
    seg: 10, tint: 0xc8e0c0,
    glass: [[0, 0], [0.14, 0], [0.155, 0.02], [0.155, 0.24], [0.13, 0.28], [0.06, 0.3], [0.055, 0.37], [0.07, 0.38], [0.07, 0.4], [0, 0.4]],
    liquid: [[0, 0.015], [0.135, 0.018], [0.14, 0.18], [0, 0.18]],
  },
  // a ampola da Torre: um losango de vidro escuro
  torre: {
    seg: 4, tint: 0xc0d0ff, opacity: 0.42,
    glass: [[0, 0], [0.06, 0.02], [0.19, 0.16], [0.06, 0.3], [0.045, 0.37], [0.065, 0.385], [0.065, 0.4], [0, 0.4]],
    liquid: [[0, 0.02], [0.05, 0.035], [0.16, 0.155], [0.12, 0.2], [0, 0.2]],
  },
  // SANTO BERÇO, um por parte (dono, 2026-12-23). A garrafa de leite da Fazenda: boca larga, tampa de papel
  fazenda: {
    tint: 0xf4f8f0, opacity: 0.38, cap: [0.062, 0xf0ead8],
    glass: [[0, 0], [0.12, 0], [0.13, 0.02], [0.13, 0.2], [0.075, 0.28], [0.065, 0.36], [0.08, 0.375], [0.08, 0.4], [0, 0.4]],
    liquid: [[0, 0.015], [0.115, 0.018], [0.118, 0.19], [0, 0.19]],
  },
  // o cantil de lata do Minerador, amassado e com a alça
  minas: {
    seg: 8, tint: 0xa89878, opacity: 0.6, ring: 0x6a5a48,
    glass: [[0, 0], [0.1, 0], [0.17, 0.05], [0.18, 0.14], [0.15, 0.23], [0.06, 0.27], [0.06, 0.36], [0.075, 0.37], [0.075, 0.4], [0, 0.4]],
    liquid: [[0, 0.015], [0.09, 0.018], [0.155, 0.06], [0.165, 0.14], [0.14, 0.2], [0, 0.2]],
  },
  // o frasco de remédio do Bunker: vidro âmbar, rótulo branco com a cruz
  bunker: {
    tint: 0xd89a4a, opacity: 0.42, label: true, cap: [0.075, 0xe8e6e0],
    glass: [[0, 0], [0.13, 0], [0.14, 0.015], [0.14, 0.26], [0.12, 0.3], [0.075, 0.32], [0.07, 0.39], [0.07, 0.4], [0, 0.4]],
    liquid: [[0, 0.015], [0.125, 0.018], [0.128, 0.22], [0, 0.22]],
  },
  // o vidro leitoso do Labirinto, torcido: tudo lá dentro é branco
  labirinto: {
    seg: 5, tint: 0xffffff, opacity: 0.5, cap: [0.055, 0xdfe4ea],
    glass: [[0, 0], [0.09, 0], [0.15, 0.08], [0.1, 0.16], [0.15, 0.24], [0.06, 0.31], [0.045, 0.37], [0.065, 0.385], [0.065, 0.4], [0, 0.4]],
    liquid: [[0, 0.015], [0.08, 0.02], [0.135, 0.08], [0.09, 0.16], [0.12, 0.21], [0, 0.21]],
  },
  // a Caverna Central: uma gota de vidro escuro presa por garras de lodo com veias acesas
  caverna: {
    tint: 0x4a4458, opacity: 0.5, claws: true, cap: [0.05, 0x15161c],
    glass: [[0, 0], [0.05, 0.005], [0.14, 0.06], [0.18, 0.14], [0.15, 0.22], [0.08, 0.29], [0.04, 0.34], [0.05, 0.385], [0.05, 0.4], [0, 0.4]],
    liquid: [[0, 0.012], [0.045, 0.016], [0.125, 0.065], [0.163, 0.14], [0.14, 0.2], [0, 0.2]],
  },
  // a Floresta das Aranhas: a garrafinha de estrada dos Abutres, enrolada em seda e deixada para depois
  floresta: {
    tint: 0xa8b0a0, opacity: 0.4, silk: true, cap: [0.05, 0x7a4a34],
    glass: [[0, 0], [0.12, 0], [0.145, 0.03], [0.15, 0.16], [0.13, 0.24], [0.06, 0.29], [0.042, 0.37], [0.055, 0.385], [0.055, 0.4], [0, 0.4]],
    liquid: [[0, 0.015], [0.11, 0.018], [0.132, 0.04], [0.136, 0.17], [0, 0.17]],
  },
};
export function pickupModel(kind, skin = null) {
  const g = new THREE.Group();
  if (kind === 'heal') {
    // a POÇÃO: o frasco, o líquido da cura brilhando por dentro, gargalo, cordão e rolha. Cada fase tem o SEU frasco
    // (v7.7.0, PROPOSTA; `skin` = o mesmo chestSkin da dungeon); a luz verde em volta é igual em todas: cura se lê pela cor
    const P = POTIONS[skin] || POTIONS.padrao;
    const k = POTIONS[skin] ? skin : 'padrao';
    const glass = sharedMesh(lathe(`flask:${k}`, P.glass, P.seg || 18),
      toon(`glass:${k}`, { color: P.tint || 0xd8fff0, transparent: true, opacity: P.opacity ?? 0.32, depthWrite: false }));
    const liquid = sharedMesh(lathe(`liquid:${k}`, P.liquid, P.seg || 18),
      toon('healLiquid', { color: 0x3ee88a, emissive: 0x1a9a5a, emissiveIntensity: 0.9 }));
    const [topR, topY] = P.liquid[P.liquid.length - 2];
    const surface = sharedMesh(once(`g:surf:${k}`, () => new THREE.CircleGeometry(topR, 18).rotateX(-Math.PI / 2)), toon('healTop', { color: 0x9affc8, emissive: 0x2ac07a }));
    surface.position.y = topY;
    const cord = sharedMesh(once('g:cord', () => new THREE.TorusGeometry(0.056, 0.012, 6, 14).rotateX(Math.PI / 2)), toon('cord', { color: 0x7a4a22 }));
    cord.position.y = 0.3;
    const cork = sharedMesh(once('g:cork', () => new THREE.CylinderGeometry(0.05, 0.044, 0.07, 10)), toon('cork', { color: 0xb07842 }));
    cork.position.y = 0.42;
    const body = new THREE.Group();
    body.add(liquid, surface, glass, cord, cork);
    if (P.cap) {
      const [r, c] = P.cap;
      const cap = sharedMesh(once(`g:cap:${k}`, () => new THREE.CylinderGeometry(r, r, 0.05, P.seg || 14)), toon(`cap:${k}`, { color: c }));
      cap.position.y = 0.41;
      body.remove(cork, cord);
      body.add(cap);
    }
    if (P.ring) { const r = sharedMesh(once('g:canteen', () => new THREE.TorusGeometry(0.07, 0.014, 6, 12, Math.PI)), toon(`ring:${k}`, { color: P.ring })); r.position.y = 0.42; body.add(r); }
    if (P.label) {
      const tag = sharedMesh(once('g:tag', () => new THREE.CylinderGeometry(0.143, 0.143, 0.11, 18, 1, true, -0.8, 1.6)), toon('tag', { color: 0xf2efe6, side: THREE.DoubleSide }));
      tag.position.y = 0.13;
      body.add(tag);
      for (const [w, h] of [[0.06, 0.018], [0.018, 0.06]]) { const m = sharedMesh(once(`g:cross${w}`, () => new THREE.BoxGeometry(w, h, 0.01)), toon('cross', { color: 0xc02a2a })); m.position.set(0, 0.13, 0.143); body.add(m); }
    }
    if (P.silk) [[0.05, 0.18, 0.02, 1], [0.12, -0.25, 0.14, 1], [0.17, 0.3, -0.1, 0.97], [0.23, -0.16, 0.2, 0.88], [0.09, 0.42, 0.3, 1.02]].forEach(([y, a, b, q], i) => {
      const f = sharedMesh(once('g:silk', () => new THREE.TorusGeometry(0.153, 0.0075, 5, 26).rotateX(Math.PI / 2)), toon('silk', { color: 0xc4c0b2 }));
      f.position.y = y; f.rotation.set(a, i, b); f.scale.set(q, 1, q); body.add(f);
    });
    if (P.claws) for (let i = 0; i < 4; i++) {
      const claw = sharedMesh(once('g:claw', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.02, 0.05], [0, 0.03, 0.16], [0, 0.14, 0.195], [0, 0.23, 0.155], [0.02, 0.28, 0.1]].map((v) => new THREE.Vector3(...v))), 14, 0.018, 6)), toon('lodo', { color: 0x15161c }));
      const vein = sharedMesh(once('g:vein', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.01, 0.03, 0.182], [0.004, 0.14, 0.216], [0.012, 0.22, 0.178]].map((v) => new THREE.Vector3(...v))), 8, 0.005, 5)), basic('vein', { color: 0xff4a2a }));
      claw.rotation.y = vein.rotation.y = (i / 4) * Math.PI * 2;
      body.add(claw, vein);
    }
    body.position.y = -0.2;
    g.add(body, halo(0x7dffb0, 0.34));
  } else if (kind === 'coins') {
    // a MOEDA: disco cunhado (as duas faces com o olho do Outro Lado), borda serrilhada escura e um aro claro
    const geo = once('g:coin', () => new THREE.CylinderGeometry(0.17, 0.17, 0.045, 28));
    const side = toon('coinSide', { color: 0xb07a18, emissive: 0x3a2200 });
    const face = toon('coinFace', { map: coinFace(), emissive: 0x2a1a00 });
    const coin = sharedMesh(geo, [side, face, face]);
    coin.rotation.x = Math.PI / 2;
    const rim = sharedMesh(once('g:coinRim', () => new THREE.TorusGeometry(0.17, 0.014, 6, 28)), toon('coinRim', { color: 0xffd76a, emissive: 0x5a3a00 }));
    g.add(coin, rim, halo(0xffc040, 0.3));
  } else if (kind === 'xp') {
    // a EXPERIÊNCIA: três cristais azuis facetados (o do meio maior)
    const geo = once('g:shard', () => new THREE.OctahedronGeometry(0.1, 0));
    const mat = toon('xp', { color: 0x6ad1ff, emissive: 0x1a6ab0, emissiveIntensity: 0.8 });
    for (const [x, y, s, r] of [[0, 0.02, 1.25, 0], [-0.1, -0.06, 0.75, 0.35], [0.1, -0.07, 0.7, -0.4]]) {
      const m = sharedMesh(geo, mat);
      m.scale.set(s, s * 1.9, s);
      m.position.set(x, y, 0);
      m.rotation.z = r;
      g.add(m);
    }
    g.add(halo(0x6ad1ff, 0.3));
  } else if (kind === 'ingr') {
    // o INGREDIENTE RITUALÍSTICO: a bolsinha de couro torneada, a boca franzida, o cordão, o sigilo verde costurado e
    // o cristal verde-água saindo pela boca (o mesmo desenho do ícone: ui/lootIcons.js)
    const pouch = sharedMesh(lathe('pouch', [[0, 0], [0.1, 0.012], [0.15, 0.06], [0.162, 0.12], [0.135, 0.19], [0.075, 0.232], [0.058, 0.25], [0.085, 0.29], [0.07, 0.3], [0.0, 0.27]], 14),
      toon('leather', { color: 0xa06836 }));
    const tie = sharedMesh(once('g:tie', () => new THREE.TorusGeometry(0.062, 0.016, 6, 14).rotateX(Math.PI / 2)), toon('tie', { color: 0x4a2a12 }));
    tie.position.y = 0.245;
    const sigil = sharedMesh(once('g:sigil', () => new THREE.TorusGeometry(0.045, 0.009, 6, 18)), basic('sigil', { color: 0x7affc8, toneMapped: false }));
    sigil.position.set(0, 0.12, 0.157);
    // a cruz dentro do sigilo (como no ícone)
    const bar = once('g:sigilBar', () => new THREE.BoxGeometry(0.012, 0.075, 0.006));
    const v = sharedMesh(bar, basic('sigil', {}));
    v.position.set(0, 0.12, 0.16);
    const h = sharedMesh(bar, basic('sigil', {}));
    h.position.set(0, 0.12, 0.16);
    h.rotation.z = Math.PI / 2;
    const gem = sharedMesh(once('g:gem', () => new THREE.OctahedronGeometry(0.075, 0)), toon('gem', { color: 0x7affc8, emissive: 0x1a9a70, emissiveIntensity: 0.9 }));
    gem.scale.y = 1.7;
    gem.position.y = 0.34;
    const body = new THREE.Group();
    body.add(pouch, tie, sigil, v, h, gem);
    body.position.y = -0.17;
    g.add(body, halo(0x5affc0, 0.36));
  }
  return g;
}

// ------------------------------------------------ OS BAÚS (um por fase: Dungeon passa D.chestSkin)
// cada um: madeira/corpo, a cor das ferragens, a tampa e os detalhes do lugar. A geometria comum (0,9 × 0,5 × 0,6, a
// tampa em meio-cilindro na dobradiça de trás) não muda: a animação de abrir do Chest continua a mesma.
const SKINS = {
  // Mansão Endiabrada: mogno escuro, cantoneiras e fechadura douradas, pés torneados
  mansao: { body: 0x4a2414, lid: 0x55291a, metal: 0xd0a030, metalE: 0x3a2600, feet: true, corners: true },
  // Escola Nostradamus: baú escolar de carvalho, cintas de couro com fivelas e o brasão vermelho da escola
  escola: { body: 0x7a5530, lid: 0x84603a, metal: 0x3c3c44, straps: 0x4a2c14, crest: 0x8a1a22 },
  // Ilha de Tipora: baú de marinheiro, madeira desbotada pelo sal, ferragem de latão azinhavrado, alças de corda e
  // respingos da tinta do Outro Lado
  tipora: { body: 0x5c5c52, lid: 0x686858, metal: 0x4f7a68, ropes: 0xb89a62, ink: true },
  // Treb Ciach: a caixa de suprimentos da Vigília (tábuas claras, cintas de ferro, corda, palha e a Chama de Proteção)
  vigilia: { body: 0x7a5c36, lid: 0x84663e, metal: 0x2c2a28, vigilia: true },
  // Coroa de Espinhos: o baú de couro do sertão, cravejado de tachas de latão em fileiras e a estrela na frente
  sertao: { body: 0x8a4a22, lid: 0x7a3e1a, metal: 0xd8b060, metalE: 0x2a1a00, studs: true, star: true },
  // Torre da TV Varminho: o case de equipamento — corpo de metal escuro, quinas de alumínio, fechos e a faixa zebrada
  torre: { body: 0x2e3238, lid: 0x353a40, metal: 0xb0b8c0, metalE: 0x101418, caseEdges: true, hazard: true },
  // SANTO BERÇO, um por parte (dono, 2026-12-23: "poderia ter algo relacionado à caverna").
  // Fazenda: o caixote de ração de pinho claro, com feno saindo e a ferradura na frente
  fazenda: { body: 0xa07a48, lid: 0xac8652, metal: 0x4a4644, straps: 0x6a4426, hay: true, shoe: true },
  // Minas: a caixa de ferro e tábua queimada, com os cristais das três minas brotando
  minas: { body: 0x4e4236, lid: 0x5a4c3c, metal: 0x7a4a2c, metalE: 0x180a04, corners: true, crystals: true },
  // Bunker: a caixa militar verde-oliva dos Cinco Guardiões, com a cruz do posto e os fechos
  bunker: { body: 0x4c5638, lid: 0x545f3e, metal: 0x8a8e84, metalE: 0x0c0e0a, caseEdges: true, medic: true },
  // Labirinto: a arca branca, gasta, com a Espiral vermelha que só o portador enxerga no chão
  labirinto: { body: 0xd8dade, lid: 0xe6e8ea, metal: 0xaab0b8, metalE: 0x14161a, feet: true, spiral: 0xd02a1c },
  // Caverna Central: a arca que o lodo engoliu: tentáculos abraçando a madeira preta, veias acesas e a Espiral na tampa
  caverna: { body: 0x241e22, lid: 0x1c181c, metal: 0x3a3238, metalE: 0x0c0608, lodo: true, spiral: 0xff4a2a },
  // Floresta das Aranhas: o baú de viagem dos Abutres, enrolado em seda; quem segura a tampa são as mãozinhas das Desovadas
  floresta: { body: 0x3a2c22, lid: 0x33261e, metal: 0x6a665c, straps: 0x241812, web: true, hands: true },
};

// o baú: devolve as peças que a animação do Chest mexe (a tampa, a luz de dentro e o brilho)
export function chestModel(skin) {
  const S = SKINS[skin] || SKINS.mansao;
  const g = new THREE.Group();
  const T = (o) => new THREE.MeshToonMaterial(o);
  const map = S.caseEdges || S.studs || S.spiral ? null : woodGrainMap(); // o case da Torre e o baú de couro não são de madeira
  const tint = (c) => (map ? new THREE.Color(c).multiplyScalar(1.35) : c); // o veio escurece um pouco
  const body = T({ color: tint(S.body), map });
  const lidMat = T({ color: tint(S.lid), map });
  const metal = T({ color: S.metal, emissive: S.metalE || 0x000000 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x140c08 });
  const add = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const box = (parent, w, h, d, mat, x, y, z) => add(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z);

  // o corpo, com as tábuas marcadas (frisos escuros) e o rodapé
  box(g, 0.9, 0.5, 0.6, body, 0, 0.25, 0);
  if (!S.caseEdges && !S.studs) for (const y of [0.17, 0.34]) { box(g, 0.905, 0.012, 0.605, dark, 0, y, 0); }
  box(g, 0.94, 0.06, 0.64, S.caseEdges ? metal : T({ color: new THREE.Color(S.body).multiplyScalar(0.7) }), 0, 0.03, 0);
  // as ferragens: cintas verticais (ou as quinas de alumínio do case)
  if (S.caseEdges) {
    for (const x of [-0.44, 0.44]) for (const z of [-0.29, 0.29]) box(g, 0.05, 0.52, 0.05, metal, x, 0.26, z);
    for (const z of [-0.29, 0.29]) box(g, 0.92, 0.05, 0.05, metal, 0, 0.495, z);
  } else if (!S.studs) {
    for (const x of [-0.3, 0.3]) box(g, 0.07, 0.52, 0.62, S.straps ? T({ color: S.straps }) : metal, x, 0.25, 0);
  }
  if (S.corners) for (const x of [-0.43, 0.43]) for (const z of [-0.28, 0.28]) box(g, 0.06, 0.5, 0.06, metal, x, 0.25, z);
  if (S.feet) for (const x of [-0.38, 0.38]) for (const z of [-0.22, 0.22]) add(g, new THREE.SphereGeometry(0.05, 8, 6), metal, x, -0.01, z);
  if (S.straps) for (const x of [-0.3, 0.3]) { const b = box(g, 0.1, 0.08, 0.02, metal, x, 0.4, 0.315); b.scale.set(1, 1, 1); }
  if (S.crest) {
    const crest = add(g, new THREE.CylinderGeometry(0.1, 0.1, 0.02, 6).rotateX(Math.PI / 2), T({ color: S.crest }), 0, 0.24, 0.31);
    crest.scale.set(0.9, 1.1, 1);
    add(g, new THREE.TorusGeometry(0.1, 0.012, 4, 6), metal, 0, 0.24, 0.322).scale.set(0.9, 1.1, 1);
  }
  if (S.ropes) for (const x of [-0.47, 0.47]) { const r = add(g, new THREE.TorusGeometry(0.08, 0.016, 6, 12, Math.PI), T({ color: S.ropes }), x, 0.3, 0); r.rotation.set(0, Math.PI / 2, Math.PI); }
  if (S.studs) {
    // as tachas do baú de couro: fileiras em volta da frente e dos lados
    const stud = new THREE.SphereGeometry(0.016, 6, 4);
    for (let i = 0; i < 11; i++) { const x = -0.42 + i * 0.084; add(g, stud, metal, x, 0.06, 0.305); add(g, stud, metal, x, 0.46, 0.305); }
    for (let j = 0; j < 4; j++) { const y = 0.14 + j * 0.08; add(g, stud, metal, -0.42, y, 0.305); add(g, stud, metal, 0.42, y, 0.305); }
  }
  if (S.star) {
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 0.035 : 0.085; const px = Math.cos(a) * r; const py = Math.sin(a) * r; if (i) star.lineTo(px, py); else star.moveTo(px, py); }
    add(g, new THREE.ShapeGeometry(star), metal, 0, 0.26, 0.302);
  }
  if (S.hazard) {
    // a faixa zebrada amarela e preta na frente do case
    const c = document.createElement('canvas');
    c.width = 128; c.height = 16;
    const x2 = c.getContext('2d');
    x2.fillStyle = '#d8b030'; x2.fillRect(0, 0, 128, 16);
    x2.fillStyle = '#141414';
    for (let i = -16; i < 128; i += 16) { x2.beginPath(); x2.moveTo(i, 16); x2.lineTo(i + 8, 16); x2.lineTo(i + 16, 0); x2.lineTo(i + 8, 0); x2.fill(); }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    add(g, new THREE.PlaneGeometry(0.8, 0.07), new THREE.MeshBasicMaterial({ map: tex }), 0, 0.13, 0.302);
    for (const x of [-0.25, 0.25]) box(g, 0.08, 0.06, 0.03, metal, x, 0.44, 0.31); // os fechos
  }
  if (S.hay) {
    const hay = T({ color: 0xd8b860 });
    for (let i = 0; i < 12; i++) { const h = box(g, 0.012, 0.24, 0.012, hay, -0.4 + i * 0.073, 0.49, 0.3 + (i % 3) * 0.012); h.rotation.set(0.9 + (i % 4) * 0.2, 0, ((i % 5) - 2) * 0.35); }
  }
  if (S.shoe) { const h = add(g, new THREE.TorusGeometry(0.085, 0.02, 6, 16, Math.PI * 1.45), metal, 0, 0.22, 0.31); h.rotation.z = -Math.PI * 0.225; }
  if (S.crystals) {
    const gem = new THREE.OctahedronGeometry(0.07, 0);
    for (const [x, y, z, c, s, r] of [[-0.46, 0.16, 0.2, 0x3dff72, 1.3, 0.7], [-0.44, 0.1, 0.3, 0x3dff72, 0.8, 0.4], [0.47, 0.2, 0.1, 0x4aa8ff, 1.3, -0.7], [0.44, 0.08, 0.28, 0x4aa8ff, 0.9, -0.4], [0.06, 0.1, 0.33, 0xff3a22, 1, 0.2], [-0.05, 0.08, 0.32, 0xff3a22, 0.7, -0.5]]) {
      const m = add(g, gem, T({ color: c, emissive: c, emissiveIntensity: 0.35 }), x, y, z);
      m.scale.set(s, s * 2.1, s); m.rotation.z = r;
    }
  }
  if (S.medic) {
    add(g, new THREE.CircleGeometry(0.12, 20), T({ color: 0xe8e6da }), 0, 0.24, 0.303);
    const red = T({ color: 0xb02424 });
    box(g, 0.15, 0.045, 0.01, red, 0, 0.24, 0.306); box(g, 0.045, 0.15, 0.01, red, 0, 0.24, 0.306);
    for (const x of [-0.27, 0.27]) box(g, 0.08, 0.09, 0.03, metal, x, 0.43, 0.31);
  }
  if (S.spiral) {
    // a ESPIRAL do Santo na frente
    const pts = [];
    for (let a = 0.4; a < Math.PI * 5; a += 0.22) pts.push(new THREE.Vector3(Math.cos(a) * a * 0.0088, Math.sin(a) * a * 0.0088, 0));
    add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.0075, 5), new THREE.MeshBasicMaterial({ color: S.spiral }), 0, 0.23, 0.312);
  }
  if (S.lodo) {
    // os TENTÁCULOS sobem do chão e abraçam o corpo; a tampa fica livre para abrir
    const goo = new THREE.MeshStandardMaterial({ color: 0x101116, roughness: 0.35, metalness: 0.15 }), vein = new THREE.MeshBasicMaterial({ color: 0xff4a2a });
    const tube = (list, r, m, n = 24) => add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list.map((v) => new THREE.Vector3(...v))), n, r, 7), m, 0, 0, 0);
    for (const s of [-1, 1]) {
      tube([[s * 0.75, 0, 0.42], [s * 0.52, 0.06, 0.4], [s * 0.36, 0.2, 0.34], [s * 0.3, 0.38, 0.335], [s * 0.17, 0.45, 0.33], [s * 0.13, 0.38, 0.35]], 0.042, goo);
      tube([[s * 0.5, 0.11, 0.425], [s * 0.36, 0.23, 0.385], [s * 0.3, 0.37, 0.38]], 0.008, vein, 12);
      tube([[s * 0.72, 0, -0.3], [s * 0.52, 0.12, -0.2], [s * 0.5, 0.32, 0], [s * 0.49, 0.4, 0.2], [s * 0.47, 0.3, 0.3]], 0.05, goo);
      tube([[s * 0.56, 0.14, -0.17], [s * 0.553, 0.32, 0], [s * 0.54, 0.41, 0.19]], 0.008, vein, 12);
    }
    const pool = add(g, new THREE.CircleGeometry(0.85, 24).rotateX(-Math.PI / 2), goo, 0, 0.012, 0.05);
    pool.scale.z = 0.8;
    // o lodo escorrendo da tampa
    for (const [x, h] of [[-0.36, 0.16], [-0.05, 0.1], [0.22, 0.2], [0.4, 0.12]]) { const m = add(g, new THREE.CapsuleGeometry(0.028, h, 4, 8), goo, x, 0.5 - h / 2, 0.3); m.scale.z = 0.6; }
  }
  if (S.web) {
    // as voltas de seda no corpo e os fios até o chão
    const silk = T({ color: 0x9a968a }), fio = (par, list, r, n = 18) => add(par, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list.map((v) => new THREE.Vector3(...v))), n, r, 5), silk, 0, 0, 0);
    for (let i = 0; i < 7; i++) { const y0 = 0.08 + i * 0.062, d = ((i * 37) % 11) / 55 - 0.1, w = 0.47, p = 0.315; fio(g, [[-w, y0, -0.1], [-w, y0 + d * 0.4, p * 0.8], [-w * 0.6, y0 + d, p + 0.01], [0, y0 - d * 0.5, p + 0.014], [w * 0.6, y0 + d * 0.7, p + 0.01], [w, y0 - d * 0.3, p * 0.8], [w, y0, -0.1]], 0.007 + (i % 3) * 0.004, 26); }
    for (const [x, z, a] of [[-0.42, 0.3, -0.5], [0.42, 0.3, 0.45], [0.05, 0.31, 0.1], [-0.46, -0.2, -1.4], [0.46, -0.2, 1.5]]) fio(g, [[x, 0.42, z], [x + Math.sin(a) * 0.18, 0.18, z + Math.cos(a) * 0.16], [x + Math.sin(a) * 0.5, 0.005, z + Math.cos(a) * 0.42]], 0.006, 10);
    // o retalho de seda grossa num canto
    const pano = add(g, new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), silk, 0.36, 0.0, 0.26); pano.scale.set(1.15, 0.9, 0.6);
  }
  if (S.vigilia) {
    const rope = T({ color: 0xb89a62 });
    for (const z of [-0.31, 0.31]) box(g, 0.94, 0.04, 0.04, rope, 0, 0.36, z);
    const straw = add(g, new THREE.ConeGeometry(0.16, 0.22, 6), T({ color: 0xd8b860 }), 0.32, 0.6, 0.12);
    straw.rotation.z = -0.5;
    const mark = add(g, new THREE.RingGeometry(0.08, 0.12, 16), new THREE.MeshBasicMaterial({ color: 0xffd84a, toneMapped: false }), 0, 0.26, 0.307);
    add(g, new THREE.CircleGeometry(0.05, 3), mark.material, 0, 0.27, 0.308);
  }

  // a luz de dentro (aparece pela fresta e quando abre)
  const inner = add(g, new THREE.BoxGeometry(0.8, 0.04, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0, toneMapped: false }), 0, 0.49, 0);
  // a tampa gira na dobradiça de trás
  const lid = new THREE.Group();
  lid.position.set(0, 0.5, -0.3);
  const top = add(lid, new THREE.CylinderGeometry(0.3, 0.3, 0.9, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), lidMat, 0, 0, 0.3);
  top.scale.set(1, 0.6, 1);
  // as tampas laterais (o meio-cilindro aberto mostrava o vazio de dentro)
  for (const x of [-0.45, 0.45]) {
    const cap = add(lid, new THREE.CircleGeometry(0.3, 16, 0, Math.PI), lidMat, x, 0, 0.3);
    cap.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2;
    cap.scale.set(1, 0.6, 1);
  }
  // as cintas da tampa (arcos) e a fechadura com o buraco da chave
  if (!S.studs && !S.vigilia) for (const x of S.caseEdges ? [-0.44, 0.44] : [-0.3, 0.3]) {
    const arc = add(lid, new THREE.TorusGeometry(0.3, 0.025, 4, 16, Math.PI), S.straps ? T({ color: S.straps }) : metal, x, 0, 0.3);
    arc.rotation.y = Math.PI / 2;
    arc.scale.set(1, 0.6, 1);
  }
  if (S.studs) for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; add(lid, new THREE.SphereGeometry(0.016, 6, 4), metal, 0, Math.sin(a) * 0.18, 0.3 + Math.cos(a) * 0.3).scale.set(1, 1, 1); }
  const lock = box(lid, 0.14, 0.16, 0.05, metal, 0, -0.02, 0.62);
  box(lid, 0.025, 0.05, 0.01, dark, 0, -0.04, 0.648);
  void lock;
  if (S.hands) {
    // mãozinhas de lodo agarradas na beirada: abrem junto com a tampa
    const goo = new THREE.MeshStandardMaterial({ color: 0x15120f, roughness: 0.38, metalness: 0.1 }), silk = T({ color: 0x9a968a });
    const tubo = (list, r, n = 10) => add(lid, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list.map((v) => new THREE.Vector3(...v))), n, r, 6), goo, 0, 0, 0);
    for (const [x, s] of [[-0.27, 1], [0.2, -1], [0.37, 1]]) {
      tubo([[x + s * 0.05, 0.19, 0.3], [x + s * 0.02, 0.17, 0.46], [x, 0.085, 0.575]], 0.02); // o braço vem de cima
      add(lid, new THREE.SphereGeometry(0.036, 10, 8), goo, x, 0.06, 0.598).scale.set(1.15, 0.95, 0.6);
      for (let k = 0; k < 4; k++) { const f = (k - 1.5) * 0.021; tubo([[x + f, 0.05, 0.612], [x + f * 1.5, 0.008, 0.632], [x + f * 1.7, -0.045 - (k === 1 || k === 2 ? 0.014 : 0), 0.618]], 0.0085, 8); }
      tubo([[x - s * 0.03, 0.06, 0.605], [x - s * 0.062, 0.035, 0.622], [x - s * 0.068, 0.0, 0.62]], 0.0095, 8);
    }
    for (const [a, b, c] of [[-0.4, 0.1, 0.02], [-0.1, 0.35, 0.05], [0.15, -0.2, 0.09]]) { const f = add(lid, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[a, 0.02, 0.605], [a * 0.6 + b * 0.4, 0.13 + c * 0.4, 0.5], [(a + b) / 2, 0.192, 0.3], [b, 0.12, 0.1]].map((v) => new THREE.Vector3(...v))), 16, 0.008, 5), silk, 0, 0, 0); f.position.y = 0.004; }
  }
  if (S.ink) {
    // respingos de tinta preta na tampa e no corpo (manchas achatadas)
    const inkMat = new THREE.MeshBasicMaterial({ color: 0x0c0606 });
    for (const [x, y, z, s] of [[-0.2, 0.17, 0.45, 0.07], [0.25, 0.13, 0.5, 0.05], [0.05, 0.18, 0.38, 0.04]]) { const m = add(lid, new THREE.SphereGeometry(s, 8, 6), inkMat, x, y, z); m.scale.y = 0.35; }
    for (const [x, y, s] of [[0.18, 0.3, 0.06], [-0.32, 0.12, 0.045]]) { const m = add(g, new THREE.SphereGeometry(s, 8, 6), inkMat, x, y, 0.3); m.scale.z = 0.25; }
  }
  g.add(lid);
  // o brilho que chama de longe (no breu da mansão)
  const glow = add(g, new THREE.SphereGeometry(0.75, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0.12, depthWrite: false, toneMapped: false }), 0, 0.4, 0);
  return { group: g, lid, inner, glow };
}

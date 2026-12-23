import { localRandom } from '../core/localRandom.js';
import * as THREE from 'three';
import { loadGLBRetry, forgetGLB } from '../models/glbRig.js';
import { ARENA_TEXTURES } from './arenaTextures.js';
import { gfxProfile } from '../config/settings.js';
import { blocksPointGeneric } from '../combat/positioning.js';
import { makeWindows, makeLightning, makeWalkers } from './nightLife.js';
import { buildRoomShell } from './roomShell.js';

// Cenário feito no Blender (tools/blender/arena_<id>.py → public/arenas/<id>.glb).
// Convenções dos objetos no .glb:
//   COL_cyl_*   → obstáculo redondo (centro e raio pela caixa do objeto); o objeto é removido
//   COL_box_*   → obstáculo retangular; removido
//   OCC_*       → fica transparente quando tampa a luta (paredes, pilares)
//   FLICKER_*   → lâmpada que pisca
//   SWAY_*      → balança devagar (balanços, estandartes)
//   HIDE_*      → removido (ajuda de modelagem)
// Materiais com nome em ARENA_TEXTURES recebem textura pintada em código.
// Na config: particles (um ou uma lista), stars (céu estrelado), fires (fogueiras animadas), mist (névoa), beacons (facho de farol).

const cache = {};

// o .glb já está carregado? (o Campo de Batalha usa os blocos cinza enquanto o .glb não existe)
export const isArenaLoaded = (cfg) => !!(cfg.glb && cache[cfg.glb]);

export async function preloadArena(cfg) {
  if (!cache[cfg.glb]) {
    const gltf = await loadGLBRetry(import.meta.env.BASE_URL + cfg.glb);
    if (gfxProfile().lite && !gltf.userData.lite) {
      gltf.userData.lite = true;
      try { const { simplifyScene, LITE } = await import('../models/lite.js'); await simplifyScene(gltf.scene, LITE.arena); } catch (e) { console.warn('Cenário sem a versão simplificada', cfg.glb, e); }
    }
    cache[cfg.glb] = gltf;
  }
  return cache[cfg.glb];
}

// CELULAR: um cenário por vez na memória (o próximo baixa do próprio aparelho, já guardado). Só entre lutas.
export function trimArenas(keepGlb = null) {
  for (const k of Object.keys(cache)) {
    if (k === keepGlb) continue;
    cache[k].scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    delete cache[k];
    forgetGLB(import.meta.env.BASE_URL + k);
  }
}

// METAL FALSO (vistoria de gráficos, 2026-11-15): as peças do Kenney chegam com metalness 0,4 em madeira, pedra,
// barraca, árvore... Sem mapa de ambiente, "40% metálico" só tira 40% da cor difusa — tudo isso saía mais escuro e
// apagado do que a cor da peça. Quem não é metal (pelo nome do material) volta a 0; o metal de verdade ganha um mapa de
// ambiente só para ele (um degradê céu → chão), sem clarear o resto do mapa (os noturnos continuam escuros).
const METAL_NAME = /metal|chrome|foil|iron|steel|ferro|a[cç]o|gold|ouro|silver|prata|bronze|cobre|copper|blade|l[aâ]mina/i;
let metalEnv = null;
function metalEnvMap() {
  if (metalEnv || typeof document === 'undefined') return metalEnv;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 32);
  grad.addColorStop(0, '#dfe6f0'); grad.addColorStop(0.48, '#8d94a0'); grad.addColorStop(0.52, '#4a4038'); grad.addColorStop(1, '#1c1814');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 32);
  metalEnv = new THREE.CanvasTexture(c);
  metalEnv.mapping = THREE.EquirectangularReflectionMapping;
  metalEnv.colorSpace = THREE.SRGBColorSpace;
  return metalEnv;
}
export function fixMetal(mat) {
  if (!mat || !mat.isMeshStandardMaterial || mat.userData.metalFixed) return;
  mat.userData.metalFixed = true;
  if (!(mat.metalness > 0)) return;
  if (METAL_NAME.test(mat.name || '')) {
    const env = metalEnvMap();
    if (env && !mat.envMap) { mat.envMap = env; mat.envMapIntensity = 0.7; mat.needsUpdate = true; }
  } else {
    mat.metalness = 0;
  }
}

// Separa um bloco juntado pelo Blender (um material, várias peças soltas) em uma malha por peça: as ilhas de triângulos
// ligados e, depois, as ilhas que se tocam no chão (a estátua e o pedestal, a cabeça e o corpo) viram uma peça só.
// Devolve as malhas novas (já no lugar da antiga) ou null se não valeu a pena (uma peça só, ou peças demais).
function splitPieces(o) {
  const geo = o.geometry;
  const idx = geo.index.array;
  const pos = geo.attributes.position;
  const n = pos.count;
  // ilhas: vértices ligados por triângulo (as costuras de UV de uma peça viram ilhas à parte, mas se encostam e o
  // agrupamento abaixo as junta de novo; juntar por posição igual grudava peças vizinhas, o pedestal no anel de pedra)
  const parent = new Int32Array(n).map((_, i) => i);
  const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const join = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[a] = b; };
  for (let t = 0; t < idx.length; t += 3) { join(idx[t], idx[t + 1]); join(idx[t], idx[t + 2]); }
  // a caixa (no chão, x/z) de cada ilha; ilhas que se encostam viram um grupo
  const box = new Map();
  for (let i = 0; i < n; i++) {
    const r = find(i);
    let b = box.get(r);
    if (!b) box.set(r, (b = [Infinity, Infinity, -Infinity, -Infinity]));
    b[0] = Math.min(b[0], pos.getX(i)); b[1] = Math.min(b[1], pos.getZ(i)); b[2] = Math.max(b[2], pos.getX(i)); b[3] = Math.max(b[3], pos.getZ(i));
  }
  const roots = [...box.keys()];
  if (roots.length < 2 || roots.length > 3000) return null;
  // grupos: ilhas que se encostam, até o grupo ter 10 m (sem o limite, os pedaços encostados em cadeia — o anel de
  // pedra em volta do Labirinto, peça a peça — juntavam o mapa todo de novo)
  const gp = new Map(roots.map((r) => [r, r]));
  const gbox = new Map(roots.map((r) => [r, box.get(r).slice()]));
  const gfind = (r) => { while (gp.get(r) !== r) r = gp.get(r); return r; };
  const PAD = 0.3;
  const MAXG = 10;
  const huge = (b) => b[2] - b[0] > MAXG || b[3] - b[1] > MAXG;
  for (let i = 0; i < roots.length; i++) {
    const a = box.get(roots[i]);
    if (huge(a)) continue;
    for (let j = i + 1; j < roots.length; j++) {
      const b = box.get(roots[j]);
      if (!(a[0] - PAD <= b[2] && b[0] - PAD <= a[2] && a[1] - PAD <= b[3] && b[1] - PAD <= a[3])) continue;
      const ga = gfind(roots[i]); const gb = gfind(roots[j]);
      if (ga === gb) continue;
      const A = gbox.get(ga); const B = gbox.get(gb);
      const U = [Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[2], B[2]), Math.max(A[3], B[3])];
      if (huge(U)) continue;
      gp.set(ga, gb);
      gbox.set(gb, U);
    }
  }
  const tris = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const g = gfind(find(idx[t]));
    if (!tris.has(g)) tris.set(g, []);
    tris.get(g).push(idx[t], idx[t + 1], idx[t + 2]);
  }
  if (tris.size < 2) return null;
  const out = [];
  for (const list of tris.values()) {
    const remap = new Map();
    for (const v of list) if (!remap.has(v)) remap.set(v, remap.size);
    const g2 = new THREE.BufferGeometry();
    // pelo getComponent, não por attr.array: o .glb otimizado (meshopt) traz os atributos INTERCALADOS e as normais/UVs
    // quantizadas; ler o array direto embaralhava as normais e as peças separadas ficavam pretas (dono, 2026-12-21:
    // "bugs de pretidão nos objetos" — fardos, poste e sebes do Campo). Sai em Float32, já sem a normalização
    for (const [name, attr] of Object.entries(geo.attributes)) {
      const k = attr.itemSize;
      const arr = new Float32Array(remap.size * k);
      for (const [from, to] of remap) for (let c = 0; c < k; c++) arr[to * k + c] = attr.getComponent(from, c);
      g2.setAttribute(name, new THREE.BufferAttribute(arr, k));
    }
    g2.setIndex(list.map((v) => remap.get(v)));
    g2.computeBoundingBox();
    g2.computeBoundingSphere();
    const m = new THREE.Mesh(g2, o.material);
    m.name = o.name;
    m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale);
    m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow;
    m.userData = { ...o.userData };
    out.push(m);
  }
  const parentObj = o.parent;
  for (const m of out) parentObj.add(m);
  parentObj.remove(o);
  for (const m of out) m.updateMatrixWorld(true);
  return out;
}

export function createGLBArena(cfg) {
  // colisores redondos extras da config (cfg.colliders: [{x, z, r}]), além dos que saem das peças do .glb
  const colliders = (cfg.colliders || []).map((c) => ({ ...c }));
  const boxes = [];
  const occluders = [];
  const solids = []; // blocos grandes que a câmera não atravessa
  const flicker = [];
  const sway = []; const spin = [];
  const crowd = []; // CROWD_*: a plateia (Palco do Anfitrião) pula com a empolgação da luta (cheer)
  let excite = 0.15; let exciteFor = 0; let exciteTo = 0.15; let clapFor = 0;
  let time = 0;
  let particles = [];
  let mist = null;
  let fires = [];
  let beacons = [];
  let night = []; // janelas acesas, relâmpagos e os Existidos andando (nightLife.js)
  const lightPool = { spots: [], lights: [], clock: 0 };
  // as luzes do pool vão para as lâmpadas mais perto do foco (refeito 4x por segundo; a troca acende devagar)
  function updateLightPool(dt) {
    const P = lightPool;
    P.clock -= dt;
    const f = arena.focus;
    if (P.clock <= 0 && f) {
      P.clock = 0.25;
      const near = P.spots.map((L) => ({ L, d: (L.pos[0] - f.x) ** 2 + (L.pos[2] - f.z) ** 2 })).sort((a, b) => a.d - b.d).slice(0, P.lights.length).map((x) => x.L);
      const free = P.lights.filter((pl) => !near.includes(pl.spot));
      for (const L of near) {
        if (P.lights.some((pl) => pl.spot === L)) continue;
        const pl = free.shift();
        if (!pl) break;
        pl.spot = L;
        pl.fade = 0;
        pl.light.color.set(L.color);
        pl.light.distance = L.distance ?? 15;
        pl.light.position.set(...L.pos);
      }
    }
    for (const pl of P.lights) {
      if (!pl.spot) continue;
      pl.fade = Math.min(1, (pl.fade ?? 1) + dt * 3);
      // arena.lightLift (v6.5.0, o poço das pilastras da Torre): as lâmpadas da área sobem junto com as luminárias
      const lift = arena.lightLift;
      const L = pl.spot;
      const up = lift && L.pos[0] > lift.minX && L.pos[0] < lift.maxX && L.pos[2] > lift.minZ && L.pos[2] < lift.maxZ ? lift.dy : 0;
      pl.light.position.set(L.pos[0], L.pos[1] + up, L.pos[2]);
      pl.light.distance = (L.distance ?? 15) + (up ? up + 2 : 0);
      const k = pl.spot.flicker ? (Math.sin(time * 23 + pl.seed) * Math.sin(time * 7.3 + pl.seed * 2) > 0.93 ? 0.15 : 0.85 + Math.sin(time * 9 + pl.seed) * 0.1) : 1;
      pl.light.intensity = pl.spot.intensity * pl.fade * k * (arena.dim ?? 1); // dim: o OUTRO LADO apaga as luzes nas cenas (a entrada do Espreitador)
    }
  }

  const arena = {
    id: cfg.id,
    name: cfg.name,
    radius: cfg.bounds.radius ?? 30,
    bounds: cfg.bounds.rects ? { rects: cfg.bounds.rects } : null,
    colliders,
    boxes,
    dressing: cfg.dressing || null, // portas e móveis do jogo nas salas do Outro Lado usadas como arena (fightDressing.js)
    occluders,
    solids,
    spawns: cfg.spawns,
    focus: cfg.lightPool ? null : undefined, // o foco do pool de luzes (World o move para o jogador)
    fireZones: cfg.fireZones || [], // fogo pisável que queima (arena/fireZones.js)

    build(scene) {
      const gltf = cache[cfg.glb];
      if (!gltf) throw new Error(`Cenário não carregado: ${cfg.id}`);
      const group = gltf.scene.clone(true);
      scene.add(group);
      arena.group = group;
      group.updateMatrixWorld(true);

      const remove = [];
      const texCache = {};
      // Objetos com vários materiais viram um grupo com várias malhas: o prefixo
      // (OCC_, FLICKER_...) fica no nome do grupo, então olha também os pais.
      const PREFIXES = ['COL_', 'HIDE_', 'OCC_', 'FLICKER_', 'SWAY_', 'GROUND', 'FLOOR', 'CROWD_'];
      const taggedNode = (o) => {
        for (let p = o; p && p !== group; p = p.parent) {
          if (PREFIXES.some((x) => (p.name || '').startsWith(x))) return p;
        }
        return o;
      };
      const swaySeen = new Set();
      spin.length = 0;
      crowd.length = 0;
      group.traverse((o) => {
        const node = taggedNode(o);
        const n = node.name || '';
        if (n.startsWith('CROWD_') && !crowd.some((c) => c.o === node)) crowd.push({ o: node, y: node.position.y, s: node.scale.clone(), seed: crowd.length * 1.7 });
        if (n.startsWith('COL_') || n.startsWith('HIDE_')) {
          // cfg.dropColliders: colisores do .glb que o jogo ignora (ex.: a fogueira do Acampamento virou fogo pisável)
          if (o.isMesh && !(cfg.dropColliders || []).some((p) => n.startsWith(p))) {
            const bb = new THREE.Box3().setFromObject(o);
            if (n.startsWith('COL_cyl')) {
              colliders.push({ x: (bb.min.x + bb.max.x) / 2, z: (bb.min.z + bb.max.z) / 2, r: Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2, h: bb.max.y });
            } else if (n.startsWith('COL_box')) {
              boxes.push({ minX: bb.min.x, maxX: bb.max.x, minZ: bb.min.z, maxZ: bb.max.z, h: bb.max.y });
            }
          }
          remove.push(o);
          return;
        }
        if (!o.isMesh) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) fixMetal(m);
        o.castShadow = !n.startsWith('GROUND') && !n.startsWith('FLOOR') && !n.startsWith('DECAL_'); // decalque no chão não faz sombra
        o.receiveShadow = true;
        // texturas pintadas pelo nome do material
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          const key = m.name.replace(/^MAT_[A-Z]+_/, ''); // nomes MAT_<CATEGORIA>_<nome> (V4)
          if (ARENA_TEXTURES[key] && !m.userData.textured) {
            const t = texCache[key] || (texCache[key] = ARENA_TEXTURES[key]());
            const tex = t.isTexture ? t : t.map;
            tex.flipY = false;
            tex.needsUpdate = true;
            m.map = tex;
            m.color.set(0xffffff);
            if (!t.isTexture && t.roughness !== undefined) m.roughness = t.roughness;
            if (!t.isTexture && t.glow) {
              // textura que brilha (ex.: o círculo ritual): a própria imagem vira a luz emitida
              m.emissive = new THREE.Color(0xffffff);
              m.emissiveMap = tex;
              m.emissiveIntensity = t.glow;
              m.transparent = true;
            }
            m.userData.textured = true;
            m.needsUpdate = true;
          }
          if (m.metalness > 0.5) m.metalness = 0.4;
        }
        // cfg.materials: a VARIANTE de horário do mesmo .glb (dia × noite de lua de sangue) troca cor/brilho de alguns
        // materiais pelo nome — numa cópia, porque o .glb em cache é o mesmo das outras variantes
        if (cfg.materials && mats.some((m) => cfg.materials[m.name.replace(/^MAT_[A-Z]+_/, '')])) {
          const swap = (m) => {
            const over = cfg.materials[m.name.replace(/^MAT_[A-Z]+_/, '')];
            if (!over) return m;
            const c = m.clone();
            if (over.color !== undefined) c.color.set(over.color);
            if (over.emissive !== undefined) c.emissive = new THREE.Color(over.emissive);
            if (over.emissiveIntensity !== undefined) c.emissiveIntensity = over.emissiveIntensity;
            if (over.hide) o.visible = false;
            if (over.fog === false) c.fog = false; // a lua no céu: a névoa da arena não a apaga
            return c;
          };
          o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
        }
        if (n.startsWith('OCC_')) {
          // material próprio para poder ficar transparente sozinho
          o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
          occluders.push(o);
        }
        if (n.startsWith('FLICKER_')) flicker.push({ o, base: (Array.isArray(o.material) ? o.material[0] : o.material).emissiveIntensity || 1, seed: localRandom() * 10 });
        if (n.startsWith('SPIN_')) spin.push({ o, speed: (0.05 + localRandom() * 0.06) * (spin.length % 2 ? -1 : 1) });
        if (n.startsWith('SWAY_') && !swaySeen.has(node)) {
          swaySeen.add(node);
          sway.push({ o: node, rot: node.rotation.clone(), seed: localRandom() * 10 });
        }
      });
      for (const o of remove) o.parent && o.parent.remove(o);
      // as salas do Outro Lado na luta: paredes mais altas e teto (roomShell.js)
      if (cfg.shell) buildRoomShell(group, occluders, cfg.shell);
      // além das peças OCC_, qualquer objeto ALTO do cenário (árvores, pedras, casas, colunas) fica transparente
      // quando fica entre a câmera e os lutadores (o material só é copiado na primeira vez que precisar sumir)
      const occSet = new Set(occluders);
      const toSplit = [];
      group.updateMatrixWorld(true);
      group.traverse((o) => {
        if (!o.isMesh || occSet.has(o)) return;
        const n = taggedNode(o).name || '';
        if (/^(GROUND|FLOOR|DECAL_|CROWD_)/.test(n)) return;
        const bb = new THREE.Box3().setFromObject(o);
        if (bb.max.y - bb.min.y < 1.2) return;
        // peças juntadas num bloco só (a cidade inteira, o cemitério): não dá para sumir uma casa sozinha — a câmera
        // é que chega para a frente do obstáculo (CameraRig)
        if (bb.max.x - bb.min.x > 12 || bb.max.z - bb.min.z > 12) {
          // …a não ser que o bloco seja um material só com peças soltas (no Campo de Santo Berço o Blender junta as cinco
          // estátuas dos Guardiões numa malha e os pedestais de tijolo com as peças do Kenney em outra; a câmera ficava
          // presa atrás delas — TODO "Câmera do Campo atrás das estátuas"): aí ele é separado por peça e cada uma some.
          // Só nos cenários que pedem (cfg.splitStatics): no Palco do Anfitrião o muro e a arquibancada viravam pedaços de
          // 10 m que sumiam na frente da câmera e o coliseu ficava escuro e cortado (dono, 2026-12-21: "mapa meio corrompido")
          if (cfg.splitStatics && /^static_/.test(n) && o.geometry.index && o.geometry.attributes.position.count < 20000) { toSplit.push(o); return; }
          if (bb.max.y - bb.min.y > 2.5) solids.push(o);
          return;
        }
        o.userData.autoOcc = true;
        occluders.push(o);
      });
      for (const o of toSplit) {
        const parts = splitPieces(o);
        if (!parts) { solids.push(o); continue; }
        for (const p of parts) {
          const bb = new THREE.Box3().setFromObject(p);
          if (bb.max.y - bb.min.y < 1.2) continue;
          if (bb.max.x - bb.min.x > 12 || bb.max.z - bb.min.z > 12) { if (bb.max.y - bb.min.y > 2.5) solids.push(p); continue; }
          p.userData.autoOcc = true;
          occluders.push(p);
        }
      }

      // céu, névoa e luzes definidos no cenário
      scene.background = cfg.sky.isTexture ? cfg.sky : new THREE.Color(cfg.sky);
      if (cfg.skyGradient) scene.background = gradientSky(cfg.skyGradient);
      scene.fog = cfg.fog ? new THREE.FogExp2(cfg.fog.color, cfg.fog.density) : null;
      // QUALIDADE GRÁFICA: luzes pontuais custam em CADA pixel do material toon — no baixo/médio ficam só as mais fortes
      // (a luz delas some do cálculo, não do cenário: o fogo e as lâmpadas continuam acesos como objetos)
      const G = gfxProfile();
      const points = cfg.lights.filter((L) => L.type === 'point').sort((a, b) => b.intensity - a.intensity).slice(0, G.pointLights);
      // cfg.lightPool (mapas longos do OUTRO LADO): poucas luzes pontuais de verdade, que vão para as lâmpadas MAIS
      // PERTO do foco (arena.focus, o jogador). O número de luzes não muda (trocar faria recompilar os materiais)
      if (cfg.lightPool) {
        lightPool.spots = cfg.lights.filter((L) => L.type === 'point');
        const n = Math.min(lightPool.spots.length, Math.max(2, Math.min(cfg.lightPool, G.pointLights + 2)));
        for (let i = 0; i < n; i++) {
          const light = new THREE.PointLight(0xffffff, 0, 10, 2);
          group.add(light);
          lightPool.lights.push({ light, spot: null, seed: localRandom() * 10 });
        }
        lightPool.clock = 0;
      }
      for (const L of cfg.lights) {
        if (L.type === 'point' && (cfg.lightPool || !points.includes(L))) continue;
        let light;
        if (L.type === 'hemi') light = new THREE.HemisphereLight(L.sky, L.ground, L.intensity);
        else if (L.type === 'ambient') light = new THREE.AmbientLight(L.color, L.intensity);
        else if (L.type === 'point') {
          light = new THREE.PointLight(L.color, L.intensity, L.distance ?? 15, L.decay ?? 2);
          light.position.set(...L.pos);
          if (L.flicker) flicker.push({ light, base: L.intensity, seed: localRandom() * 10 });
        } else if (L.type === 'dir') {
          light = new THREE.DirectionalLight(L.color, L.intensity);
          light.position.set(...L.pos);
          if (L.shadow) {
            light.castShadow = true;
            light.shadow.mapSize.set(G.shadowSize, G.shadowSize);
            const s = L.area ?? 26;
            const c = light.shadow.camera;
            c.left = c.bottom = -s; c.right = c.top = s; c.near = 1; c.far = 120;
            light.shadow.bias = -0.0006;
          }
        }
        if (light) group.add(light);
      }
      particles = [].concat(cfg.particles || []).map((o) => makeParticles(group, o));
      if (cfg.stars) makeStars(group, cfg.stars);
      fires = (cfg.fires || []).map((o) => makeFire(group, o));
      if (cfg.mist) mist = makeMist(group, cfg.mist);
      beacons = (cfg.beacons || []).map((o) => makeBeacon(group, o));
      night = [];
      if (cfg.windows) night.push(makeWindows(group, cfg.windows));
      if (cfg.lightning) night.push(makeLightning(group, cfg.lightning));
      if (cfg.walkers) night.push(makeWalkers(group, cfg.walkers));
    },

    update(dt) {
      time += dt;
      if (lightPool.lights.length) updateLightPool(dt);
      for (const f of flicker) {
        const k = Math.sin(time * 23 + f.seed) * Math.sin(time * 7.3 + f.seed * 2) > 0.93 ? 0.15 : 1;
        if (f.light) f.light.intensity = f.base * (0.85 + Math.sin(time * 9 + f.seed) * 0.1) * k;
        if (f.o) {
          const m = Array.isArray(f.o.material) ? f.o.material[0] : f.o.material;
          m.emissiveIntensity = f.base * k;
        }
      }
      for (const s of spin) s.o.rotation.y += s.speed * dt;
      if (crowd.length) {
        if (exciteFor > 0) exciteFor -= dt; else exciteTo = 0.15;
        excite += (exciteTo - excite) * Math.min(1, dt * 4);
        if (clapFor > 0) clapFor -= dt;
        const clap = clapFor > 0 ? Math.min(1, clapFor * 2) : 0;
        for (const c of crowd) {
          c.o.position.y = c.y + Math.abs(Math.sin(time * (5 + excite * 4) + c.seed)) * 0.35 * excite;
          const k = clap ? 1 + Math.abs(Math.sin(time * 22 + c.seed * 3)) * 0.07 * clap : 1;
          c.o.scale.set(c.s.x * k, c.s.y * (2 - k), c.s.z * k);
        }
      }
      for (const s of sway) {
        s.o.rotation.x = s.rot.x + Math.sin(time * 1.1 + s.seed) * 0.06;
        s.o.rotation.z = s.rot.z + Math.sin(time * 0.8 + s.seed) * 0.03;
      }
      for (const pt of particles) pt.update(dt);
      for (const f of fires) f.update(dt, time);
      if (mist) mist.update(dt);
      for (const b of beacons) b.rotation.y += b.userData.speed * dt;
      for (const n of night) n.update(dt, time);
    },

    // a plateia: level 0 (silêncio, prende a respiração) a 1 (de pé, pulando) por `time` s; depois volta ao normal
    cheer(level, time = 2.5, { clap = false } = {}) {
      if (level >= exciteTo || exciteFor <= 0 || level === 0) { exciteTo = level; exciteFor = time; }
      if (clap) clapFor = Math.max(clapFor, time);
    },

    // o ponto da plateia mais perto de `p` (para a câmera da cena da Plateia); null se a arena não tem plateia
    crowdPoint(p) {
      let best = null, bd = Infinity;
      // os grupos CROWD_ têm a origem no centro do mundo: o ponto é o centro da caixa de cada grupo (calculado uma vez)
      for (const c of crowd) {
        if (!c.center) c.center = new THREE.Box3().setFromObject(c.o).getCenter(new THREE.Vector3());
        const d = c.center.distanceToSquared(p);
        if (d < bd) { bd = d; best = c.center.clone(); }
      }
      return best;
    },

    blocksPoint(p, r = 0) {
      return blocksPointGeneric(arena, p, r);
    },

    clampCamera(p, fighters = []) {
      let cb = cfg.camera || {};
      // cenário fechado: com os dois lutando lá dentro, a câmera fica dentro (abaixo do teto)
      const inn = cb.interior;
      if (inn && fighters.length && fighters.every((f) => f.pos.x > inn.when.minX && f.pos.x < inn.when.maxX && f.pos.z > inn.when.minZ && f.pos.z < inn.when.maxZ)) {
        cb = inn;
      }
      if (cb.rect) {
        p.x = Math.max(cb.rect.minX, Math.min(cb.rect.maxX, p.x));
        p.z = Math.max(cb.rect.minZ, Math.min(cb.rect.maxZ, p.z));
      } else {
        const maxR = cb.radius ?? arena.radius + 6;
        const r = Math.hypot(p.x, p.z);
        if (r > maxR) { p.x *= maxR / r; p.z *= maxR / r; }
      }
      if (cb.maxY !== undefined) p.y = Math.min(cb.maxY, p.y);
    },

    dispose(scene) {
      if (arena.group) scene.remove(arena.group);
    },
  };
  return arena;
}

export function gradientSky(stops) {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  stops.forEach(([k, col]) => grd.addColorStop(k, col));
  g.fillStyle = grd;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// NÉVOA (Santo Berço): nuvens baixas e translúcidas girando devagar em volta de um centro; bancos (banks) mais densos
// em pontos fixos (ex.: sobre o labirinto). Sprites com textura radial suave; não entram nos raios da câmera.
function mistTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(255,255,255,0.55)');
  grd.addColorStop(0.45, 'rgba(255,255,255,0.22)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeMist(group, o) {
  const tex = mistTexture();
  const puffs = [];
  const add = (n, place, size, opacity) => {
    for (let i = 0; i < n; i++) {
      const mat = new THREE.SpriteMaterial({ map: tex, color: o.color, transparent: true, opacity: opacity * (0.6 + localRandom() * 0.4), depthWrite: false, fog: true });
      const sp = new THREE.Sprite(mat);
      const p = place(i, n);
      sp.scale.setScalar(size * (0.7 + localRandom() * 0.6));
      sp.raycast = () => {};
      sp.renderOrder = 2;
      group.add(sp);
      puffs.push({ sp, ...p, phase: localRandom() * Math.PI * 2 });
    }
  };
  const c = o.center ?? [0, 0];
  // anel baixo pela praça (não fica em cima da luta: começa a alguns metros do centro)
  add(o.count ?? 36, (i, n) => ({ cx: c[0], cz: c[1], r: (o.inner ?? 7) + localRandom() * ((o.radius ?? 20) - (o.inner ?? 7)), a: (i / n) * Math.PI * 2 + localRandom() * 0.4, y: 0.4 + localRandom() * (o.height ?? 2.2), spin: (o.swirl ?? 0.03) * (0.7 + localRandom() * 0.6) }), o.size ?? 7, o.opacity ?? 0.35);
  for (const b of o.banks || []) {
    add(b.count ?? 14, () => ({ cx: b.at[0], cz: b.at[1], r: localRandom() * (b.radius ?? 8), a: localRandom() * Math.PI * 2, y: (b.y ?? 2) + localRandom() * (b.height ?? 4), spin: (o.swirl ?? 0.03) * 2.5 }), b.size ?? 10, b.opacity ?? 0.5);
  }
  let t = 0;
  const place = (p) => {
    const a = p.a + t * p.spin;
    p.sp.position.set(p.cx + Math.sin(a) * p.r, p.y + Math.sin(t * 0.3 + p.phase) * 0.25, p.cz + Math.cos(a) * p.r);
  };
  puffs.forEach(place);
  return {
    update(dt) {
      t += dt;
      for (const p of puffs) place(p);
    },
  };
}

// Partículas do ambiente (poeira, folhas, cinzas, mosquitos na luz)
// SIGILOS DE ENERGIA (o.glyphs): em vez de pontinhos, cada partícula é um sigilo brilhante desenhado em canvas
// (4 desenhos, um grupo para cada), subindo como brasa — a chama de proteção do Treb Ciach (dono: "a chama de proteção é
// amarela e com sigilos de energia saindo como brasa"). PROPOSTA: o desenho dos sigilos (traços e círculos simples).
function sigilTexture(k, color) {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const col = new THREE.Color(color);
  const css = `rgb(${(col.r * 255) | 0},${(col.g * 255) | 0},${(col.b * 255) | 0})`;
  g.strokeStyle = css;
  g.shadowColor = css;
  g.shadowBlur = 8;
  g.lineWidth = 4;
  g.lineCap = 'round';
  g.translate(s / 2, s / 2);
  g.beginPath();
  if (k === 0) { g.arc(0, 0, 14, 0, Math.PI * 2); g.moveTo(0, -22); g.lineTo(0, 22); g.moveTo(-10, 8); g.lineTo(10, -8); }
  else if (k === 1) { g.moveTo(-14, 18); g.lineTo(0, -20); g.lineTo(14, 18); g.moveTo(-8, 4); g.lineTo(8, 4); g.moveTo(0, -20); g.lineTo(0, -26); }
  else if (k === 2) { g.arc(0, -6, 9, Math.PI * 0.2, Math.PI * 1.8); g.moveTo(0, 3); g.lineTo(0, 22); g.moveTo(-12, 14); g.lineTo(12, 14); }
  else { g.moveTo(-16, -16); g.lineTo(16, 16); g.moveTo(16, -16); g.lineTo(-16, 16); g.moveTo(0, 0); g.arc(0, 0, 7, 0, Math.PI * 2); }
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeParticles(group, o) {
  if (o.glyphs) {
    // 4 grupos, cada um com um sigilo; a cor vai na textura (o material fica branco)
    const parts = [0, 1, 2, 3].map((k) => makeParticles(group, { ...o, glyphs: false, count: Math.ceil((o.count ?? 40) / 4), map: sigilTexture(k, o.color), color: 0xffffff }));
    return { update(dt) { for (const p of parts) p.update(dt); } };
  }
  const n = o.count ?? 300;
  const pos = new Float32Array(n * 3);
  const vel = new Float32Array(n * 3);
  const A = o.area ?? 40;
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (localRandom() - 0.5) * A + (o.center?.[0] ?? 0);
    pos[i * 3 + 1] = localRandom() * (o.height ?? 8);
    pos[i * 3 + 2] = (localRandom() - 0.5) * A + (o.center?.[2] ?? 0);
    vel[i * 3] = (localRandom() - 0.5) * (o.drift ?? 0.4);
    vel[i * 3 + 1] = (o.rise ?? 0.2) * (0.5 + localRandom());
    vel[i * 3 + 2] = (localRandom() - 0.5) * (o.drift ?? 0.4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({
    color: o.color, size: o.size ?? 0.08, transparent: true, opacity: o.opacity ?? 0.6, depthWrite: false,
    ...(o.map ? { map: o.map, blending: THREE.AdditiveBlending, fog: false } : {}),
  }));
  group.add(pts);
  return {
    update(dt) {
      const p = g.attributes.position;
      for (let i = 0; i < n; i++) {
        let x = p.getX(i) + vel[i * 3] * dt;
        let y = p.getY(i) + vel[i * 3 + 1] * dt;
        let z = p.getZ(i) + vel[i * 3 + 2] * dt;
        if (y > (o.height ?? 8)) y = 0;
        if (y < 0) y = o.height ?? 8;
        p.setXYZ(i, x, y, z);
      }
      p.needsUpdate = true;
    },
  };
}

// FACHO DE FAROL: dois cones de luz aditiva saindo da lanterna em lados opostos, girando em volta dela
function makeBeacon(group, o) {
  const pivot = new THREE.Group();
  pivot.position.set(...o.pos);
  pivot.userData.speed = o.speed ?? 0.6;
  const len = o.length ?? 60;
  const geo = new THREE.ConeGeometry(o.radius ?? 4, len, 20, 1, true);
  geo.translate(0, -len / 2, 0);
  geo.rotateZ(Math.PI / 2); // a ponta na lanterna, abrindo para +x
  const mat = new THREE.MeshBasicMaterial({ color: o.color ?? 0xfff2c0, transparent: true, opacity: o.opacity ?? 0.15, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const s of [0, Math.PI]) {
    const beam = new THREE.Mesh(geo, mat);
    beam.rotation.y = s;
    beam.rotation.z = -0.04;
    pivot.add(beam);
  }
  group.add(pivot);
  return pivot;
}

// CÉU ESTRELADO: pontos numa cúpula longe (sem névoa), alguns maiores e mais brilhantes
export function makeStars(group, o) {
  const n = o.count ?? 900;
  const R = o.radius ?? 160;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = localRandom() * Math.PI * 2;
    const el = Math.asin(0.08 + localRandom() * 0.92); // só acima do horizonte
    pos[i * 3] = Math.cos(el) * Math.sin(a) * R;
    pos[i * 3 + 1] = Math.sin(el) * R;
    pos[i * 3 + 2] = Math.cos(el) * Math.cos(a) * R;
    const b = 0.45 + localRandom() * 0.55;
    const blue = localRandom() < 0.3;
    col[i * 3] = b * (blue ? 0.75 : 1);
    col[i * 3 + 1] = b * (blue ? 0.85 : 1);
    col[i * 3 + 2] = b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: o.size ?? 1.6, vertexColors: true, sizeAttenuation: true, fog: false, depthWrite: false, transparent: true }));
  pts.renderOrder = -1;
  pts.raycast = () => {};
  group.add(pts);
}

// FOGUEIRA animada: línguas de fogo (cones aditivos que dançam), brasa no centro
function makeFire(group, o) {
  const s = o.scale ?? 1;
  const root = new THREE.Group();
  root.position.set(...o.pos);
  group.add(root);
  const tongues = [];
  // o.colors: [fora, meio, miolo, brilho] (a chama de proteção de Treb Ciach é AMARELA); o.spread: quanto as línguas se
  // abrem pela base (fogueira larga); o.count: multiplica o número de línguas; o.opacity: multiplica a opacidade
  const col = o.colors || [0xd8400c, 0xff8a24, 0xffd070, 0xff7a20];
  const spread = o.spread ?? 0.6;
  const mult = o.count ?? 1;
  const fade = o.opacity ?? 1; // fogueira grande: muitas línguas somando luz estouram em branco
  const layers = [[col[0], 0.55, 1.5, 6, 0.55], [col[1], 0.4, 1.15, 5, 0.5], [col[2], 0.22, 0.75, 3, 0.45]];
  for (const [color, r, h, count0, op] of layers) {
    const count = Math.round(count0 * mult);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op * fade, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r * s * (0.7 + localRandom() * 0.5), h * s * (0.7 + localRandom() * 0.6), 7, 1, true), mat);
      const a = (i / count) * Math.PI * 2 + localRandom();
      const d = r * s * spread * localRandom();
      m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      m.geometry.translate(0, (h * s) / 2, 0);
      m.raycast = () => {};
      root.add(m);
      tongues.push({ m, seed: localRandom() * 10, base: m.position.clone() });
    }
  }
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.45 * s, 10, 8), new THREE.MeshBasicMaterial({ color: col[3], transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.y = 0.35;
  root.add(glow);
  return {
    update(dt, t) {
      for (const k of tongues) {
        const w = Math.sin(t * 9 + k.seed) * 0.5 + Math.sin(t * 15.3 + k.seed * 3) * 0.3;
        k.m.scale.set(1 + w * 0.12, 0.8 + (w + 0.8) * 0.35, 1 + w * 0.12);
        k.m.rotation.y = t * 0.6 + k.seed;
        k.m.position.x = k.base.x + Math.sin(t * 5 + k.seed) * 0.05 * s;
        k.m.position.z = k.base.z + Math.cos(t * 4 + k.seed) * 0.05 * s;
      }
      glow.material.opacity = (0.5 + Math.sin(t * 11) * 0.1) * fade;
    },
  };
}

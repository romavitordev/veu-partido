import * as THREE from 'three';
import { entalha } from './entalhe.js';
import { loadGLBRetry } from './glbRig.js';
import { toon } from './rig.js';

// Modelos de INVOCAÇÕES feitos no Blender em peças rígidas (tools/blender/npc_*.py → public/npcs/*.glb):
// a Marionete do Dante e os Zumbis de Sangue do Diabo. Não têm esqueleto: cada peça está presa numa junta (empty
// "J_<nome>") que o jogo gira em código. Carregados junto com os personagens; se faltar o arquivo, quem chama usa o
// modelo provisório feito em código.
export const NPC_MODELS = {
  marionette: 'npcs/marionette.glb',
  zumbi_sangue: 'npcs/zumbi_sangue.glb',
  zumbi_sangue_forte: 'npcs/zumbi_sangue_forte.glb',
  existido_morte: 'npcs/existido_morte.glb', // o Existido de Morte (invocação do Deus da Morte)
  existido: 'npcs/existido.glb', // o Existido de Conhecimento (os que vagam pelo Orfanato à noite; tools/blender/npc_existido.py)
  javali_tinta: 'npcs/javali_tinta.glb', // os animais infectados pela Tinta (invocação do Amigo Imaginário)
  cao_tinta: 'npcs/cao_tinta.glb',
  cobra_tinta: 'npcs/cobra_tinta.glb', // a Cobra Infectada (as ondas de Tipora e a fúria do Amigo)
  zumbi_tinta: 'npcs/zumbi_tinta.glb', // o Zumbi de Tinta (O Segredo na Ilha)
  zumbi_tinta_b: 'npcs/zumbi_tinta_b.glb', // o outro morador: regata, braços de veias e botas
  assombracao: 'npcs/assombracao.glb', // a Assombração fantasiada (A Vigília; tools/blender/npc_assombracao.py)
  esfinge: 'npcs/esfinge.glb', // o Carniçal da Esfinge (especial da Nubi)
  rastropoda: 'npcs/rastropoda.glb', // o Rastropoda (miniboss da Torre; tools/blender/npc_rastropoda.py)
  bilu: 'npcs/bilu.glb', // o Bilu (o quarto escuro da Torre; tools/blender/npc_bilu.py)
  // o bestiário do Sertão do Quibungo (tools/blender/npc_arara_*.py, npc_felino_*.py, npc_quibungo.py)
  arara_devorada: 'npcs/arara_devorada.glb',
  arara_infernal: 'npcs/arara_infernal.glb',
  felino_devorado: 'npcs/felino_devorado.glb', // sobre o cão da tinta (as juntas do InkBeast)
  felino_infernal: 'npcs/felino_infernal.glb', // sobre o Zumbi de Sangue fraco (de pé), mais o rabo
  quibungo: 'npcs/quibungo.glb', // sobre o Zumbi de Sangue gigante: 4 braços, mandíbulas, bocarra e língua nas costas
  // SANTO BERÇO, Ato 1 (docs/SANTO-BERCO-FASE.md, D30): a vaca Jennifer, o objetivo da Noite na Fazenda (tools/blender/npc_jennifer.py)
  jennifer: 'npcs/jennifer.glb',
  // os mobs do Lodo do Ato 1 (vistos nas miniaturas da wiki): Vulto (juntas do Zumbi), Cobra de Lodo (as da Cobra
  // Infectada + patas J_armL/R), Nidere e Cavalo de Lodo (as do InkBeast) — tools/blender/npc_<id>.py
  vulto: 'npcs/vulto.glb',
  cobra_lodo: 'npcs/cobra_lodo.glb',
  nidere: 'npcs/nidere.glb',
  cavalo_lodo: 'npcs/cavalo_lodo.glb',
  // as criaturas das Minas do Ato 2 (vistas nas miniaturas da wiki e na arte do Livro de Regras do Succ):
  // Toupeira de Lodo e Succ (juntas do InkBeast), Morcegosa (as do InkBeast + J_wingL/R), Labra (as da Cobra de Lodo)
  toupeira_lodo: 'npcs/toupeira_lodo.glb',
  morcegosa: 'npcs/morcegosa.glb',
  succ: 'npcs/succ.glb',
  labra: 'npcs/labra.glb',
  // o Ato 4, a Caverna Central (tools/blender/npc_zumbi_lodo.py, npc_mochila_kenan.py, npc_coracao_santo.py)
  zumbi_lodo: 'npcs/zumbi_lodo.glb', // sobre as juntas do Zumbi de Sangue
  luzidio: 'npcs/luzidio.glb', // os Luzidios que voltam do Bosque (Labirinto; tools/blender/npc_luzidio.py)
  mochila_kenan: 'npcs/mochila_kenan.glb', // a mochila de explosivos (pve/caverna.js)
  coracao_santo: 'npcs/coracao_santo.glb', // o coração suspenso: J_heart bate; J_tent0…3 recebem as cargas
  armadura_ferreiro: 'npcs/armadura_ferreiro.glb', // a armadura do Ferreiro chefe (tools/blender/npc_armadura_ferreiro.py): J_* em cada osso, sai voando ao quebrar
  arvore_oca: 'npcs/arvore_oca.glb', // o esconderijo do Manancial no Ato 1 (tools/blender/npc_arvore_oca.py; pve/manancial.js)
  // A FLORESTA DAS ARANHAS (O Segredo na Floresta, parte 1): as aranhas (aranhas_kit.py) e as peças da mata (npc_mata.py)
  aracnasita: 'npcs/aracnasita.glb',
  aranha_adulta: 'npcs/aranha_adulta.glb',
  desovada: 'npcs/desovada.glb',
  aranha_rosto: 'npcs/aranha_rosto.glb', // as cinco com um jeito próprio (tools/blender/npc_aranha_<jeito>.py; combat/aranhasMata.js)
  aranha_tecela: 'npcs/aranha_tecela.glb',
  aranha_cuspideira: 'npcs/aranha_cuspideira.glb',
  aranha_prenhe: 'npcs/aranha_prenhe.glb',
  aranha_cega: 'npcs/aranha_cega.glb',
  mata: 'npcs/mata.glb',
  kerberos: 'npcs/kerberos.glb', // a 2ª forma do Quibungo no Aniquilação: 6 patas e 3 cabeças (tools/blender/npc_kerberos.py)
  // ARMAS feitas no Blender (peças rígidas, mesmo carregador): models/weapons.js usa o .glb e, sem ele, a versão em código
  xande_bat: 'npcs/xande_bat.glb', // o taco com arame farpado do Xande
  leonora: 'npcs/leonora.glb', // a Leonora, a marreta do Lírio (tools/blender/npc_leonora.py)
  xande_skate: 'npcs/xande_skate.glb', // o Skate Caótico (escudo) do Xande
  aguiar_axe: 'npcs/aguiar_axe.glb', // o machado do Mutilador Noturno
  gal_blade: 'npcs/gal_blade.glb', // a Ereškigal, as lâminas em meia-lua do Gal
  // as armas da Carina pelas artes oficiais (tools/blender/npc_carina_*.py): a corrente do mangual e do nunchaku em juntas
  carina_flail: 'npcs/carina_flail.glb',
  carina_nunchaku: 'npcs/carina_nunchaku.glb',
  carina_glock: 'npcs/carina_glock.glb',
  carina_knife: 'npcs/carina_knife.glb',
};
const loaded = {};

// só os ids pedidos (a página Sobre precisa só das Assombrações, não das armas e invocações todas)
export async function ensureNpcModels(ids) {
  await Promise.all(ids.filter((id) => NPC_MODELS[id] && !loaded[id]).map(async (id) => {
    loaded[id] = await loadGLBRetry(import.meta.env.BASE_URL + NPC_MODELS[id]);
  }));
}

export async function preloadNpcModels() {
  await Promise.all(Object.entries(NPC_MODELS).map(async ([id, url]) => {
    try {
      loaded[id] = await loadGLBRetry(import.meta.env.BASE_URL + url);
    } catch (e) {
      console.warn(`Modelo de invocação indisponível (${id}), usando o provisório.`, e);
    }
  }));
}

// a geometria de uma PEÇA pelo nome (as da mata, que o cenário repete às centenas): é compartilhada, quem usa não descarta
export function npcPiece(id, name) {
  const o = loaded[id]?.scene.getObjectByName(name);
  return o?.isMesh ? o.geometry : null;
}

// contorno: casca de trás empurrada pela normal (as peças ficam longe da origem da junta, então escala não serve)
function outlineMat(thickness) {
  const m = new THREE.MeshBasicMaterial({ color: 0x0a0a0c, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n  transformed += normal * ${thickness.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => `contorno${thickness.toFixed(4)}`; // sem isto, a primeira espessura compilada valia para todos (o texto da função é igual)
  return m;
}

// instância nova do modelo `id` (ou null): { root, joint(name), meshes }
// noOutline: trechos do nome do material sem contorno (fitas finas: cabelo, pano, cordas, brilho)
export function buildNpcModel(id, { outline = 0.012, noOutline = ['hair', 'cloth', 'rope', 'glow', 'bolsa'] } = {}) {
  const gltf = loaded[id];
  if (!gltf) return null;
  const scene = gltf.scene.clone(true);
  const root = new THREE.Group();
  root.add(scene);
  const oMat = outlineMat(outline);
  const meshes = [];
  // junta a lista antes: o contorno é filho da malha e o traverse o visitaria de novo (recursão sem fim)
  const found = [];
  scene.traverse((o) => { if (o.isMesh) found.push(o); });
  found.forEach((o) => {
    const src = o.material;
    const name = src.name || '';
    const glow = src.emissive && src.emissive.r + src.emissive.g + src.emissive.b > 0.01;
    // cada instância tem os próprios materiais (o Zumbi recolore, o dano pisca)
    o.material = toon(src.color.clone(), {
      emissive: glow ? src.emissive.clone() : new THREE.Color(0),
      emissiveIntensity: glow ? 1.4 : 0,
      side: THREE.DoubleSide,
      transparent: src.transparent,
      opacity: src.opacity,
      vertexColors: !!o.geometry.attributes.color, // cor por vértice (sombras e manchas de Lodo; multiplica a textura)
      map: src.map || null, // textura do .glb (o Existido de Morte: a pele toda coberta de escrita)
    });
    o.material.name = name;
    if (name.includes('entalhe')) entalha(o.material);
    o.material.userData.glow = glow;
    o.castShadow = true;
    meshes.push(o);
    if (outline > 0 && !glow && !noOutline.some((k) => name.includes(k))) {
      const ol = new THREE.Mesh(o.geometry, oMat);
      ol.userData.isOutline = true;
      ol.raycast = () => {};
      o.add(ol);
    }
  });
  return { root, scene, meshes, joint: (n) => scene.getObjectByName('J_' + n) };
}

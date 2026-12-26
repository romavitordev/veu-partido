// Configuração dos cenários feitos no Blender: limites andáveis, luz, céu, névoa,
// partículas e câmera. A geometria e os obstáculos vêm do .glb (tools/blender/arena_*.py).
import { DUNGEONS } from '../pve/dungeons.js';

export const ORFANATO = {
  id: 'orfanato',
  name: 'Orfanato Santa Menefreda (Dia)',
  glb: 'arenas/orfanato.glb',
  bounds: { radius: 20.2 },
  spawns: [{ x: 0, z: -5 }, { x: 0, z: 5 }],
  sky: 0xc9ccd0,
  skyGradient: [[0, '#b8bcc2'], [0.6, '#d4d6d8'], [1, '#e6e6e4']],
  fog: { color: 0xc4c8cc, density: 0.024 },
  lights: [
    { type: 'hemi', sky: 0xdfe3e8, ground: 0x6a5a40, intensity: 1.5 },
    { type: 'dir', color: 0xf2f0ea, intensity: 1.3, pos: [-14, 26, 10], shadow: true, area: 30 },
    { type: 'ambient', color: 0x8a8a90, intensity: 0.35 },
    { type: 'point', color: 0xffb860, intensity: 18, distance: 10, pos: [19.2, 3, 0] },
  ],
  particles: { color: 0x8a6a3a, count: 160, area: 40, height: 6, rise: -0.25, drift: 0.8, size: 0.09, opacity: 0.8 }, // folhas secas caindo
  camera: { radius: 26, maxY: 14 },
};

// O ORFANATO À NOITE (pedido do dono, 2026-11-12): o mesmo pátio sob tempestade seca — relâmpagos clareando o céu
// escuro, janelas do casarão acesas (algumas piscando) e EXISTIDOS andando devagar do lado de fora da grade, com os olhos
// e as escritas do corpo brilhando (os Existidos do Santa Menefreda, Desconjuração). Tudo do jogo (nightLife.js): o .glb
// é o mesmo da versão de dia. Os vidros ficam logo atrás da fachada (x = 22), uma janela por célula de 3 m.
function orfanatoWindows() {
  const out = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let fl = 0; fl < 3; fl++) {
    for (let i = 0; i < 11; i++) {
      if (fl === 0 && i === 5) continue; // a porta
      const r = rnd();
      if (r < 0.25) continue; // apagada
      out.push({ pos: [22.2, fl * 3 + 1.62, (i - 5) * 3], size: [0.05, 1.15, 1.05], flicker: r > 0.72, intensity: 1.6 + rnd() * 1.2 });
    }
  }
  return out;
}
export const ORFANATO_NOITE = {
  ...ORFANATO,
  id: 'orfanato_noite',
  name: 'Orfanato Santa Menefreda (Noite)',
  sky: 0x0a0e18,
  skyGradient: [[0, '#04060c'], [0.55, '#0c1220'], [0.85, '#182236'], [1, '#26324a']],
  fog: { color: 0x0e1420, density: 0.02 },
  lights: [
    { type: 'hemi', sky: 0x5a6a90, ground: 0x1a1810, intensity: 0.9 },
    { type: 'ambient', color: 0x2a3040, intensity: 0.4 },
    { type: 'dir', color: 0x9aaad8, intensity: 1.0, pos: [-14, 26, 10], shadow: true, area: 30 }, // o luar entre as nuvens
    { type: 'point', color: 0xffb860, intensity: 18, distance: 10, pos: [19.2, 3, 0] }, // a porta
    { type: 'point', color: 0xffa850, intensity: 10, distance: 12, pos: [20.4, 5, -9], flicker: true }, // a luz das janelas
    { type: 'point', color: 0xffa850, intensity: 10, distance: 12, pos: [20.4, 5, 9] },
  ],
  windows: orfanatoWindows(),
  lightning: { interval: [5, 11], distance: 110, top: 80, bottom: 18, arc: [Math.PI * 0.9, Math.PI * 2.1], intensity: 2.4, skyOpacity: 0.3 },
  // cinco Existidos no corredor entre a grade de ferro (r 21) e a sebe (r 22,6): fora da área de luta (r 20,2), vistos
  // entre as barras com a sebe escura atrás; longe do casarão (+x). Vagam devagar, param e olham para o pátio
  walkers: [
    { arc: [2.7, 3.5], radius: 21.8, wobble: 0.15, speed: 0.75, scale: 1.15 },
    { arc: [3.7, 4.4], radius: 21.8, wobble: 0.15, speed: 0.6, scale: 1.2 },
    { arc: [4.6, 5.4], radius: 21.8, wobble: 0.15, speed: 0.8, scale: 1.1 },
    { arc: [5.6, 6.3], radius: 21.8, wobble: 0.15, speed: 0.7, scale: 1.2 },
    { arc: [6.45, 7.05], radius: 21.8, wobble: 0.15, speed: 0.65, scale: 1.15 },
  ],
  stars: { count: 300, radius: 170, size: 0.7 },
  particles: { color: 0x3a3428, count: 120, area: 40, height: 6, rise: -0.25, drift: 1.2, size: 0.08, opacity: 0.7 }, // folhas no vento
};

// Bar Suvaco Seco (refeito fiel ao de Hexatombe, v5.29): o salão com três portas, a esquina chanfrada com a placa,
// as calçadas com toldos, a rua principal (frente, +z), a rua lateral (+x) e a viela (-x)
export const SUVACO = {
  id: 'suvaco',
  name: 'Bar Suvaco Seco',
  glb: 'arenas/suvaco.glb',
  bounds: {
    // Os retângulos se sobrepõem BEM mais que o diâmetro do corpo (1 m): com sobreposição curta,
    // o raio descontado de cada lado abria frestas e o lutador travava numa "parede invisível" na porta.
    rects: [
      { minX: -8.8, maxX: 8.8, minZ: -5.8, maxZ: 5.9 }, // salão
      { minX: -2.55, maxX: -0.05, minZ: 3.0, maxZ: 9.5 }, // porta A (rua principal)
      { minX: 4.05, maxX: 6.75, minZ: 2.0, maxZ: 9.5 }, // porta B (ao lado da quina)
      { minX: 4.0, maxX: 12.5, minZ: 1.05, maxZ: 3.75 }, // porta C (rua lateral)
      { minX: -30, maxX: 30, minZ: 6.55, maxZ: 23.2 }, // calçada + rua principal + calçada de lá
      { minX: 9.55, maxX: 26.2, minZ: -28, maxZ: 23.2 }, // calçada + rua lateral + calçada de lá
      { minX: -12.3, maxX: -9.5, minZ: -11.7, maxZ: 8.0 }, // a viela
    ],
  },
  spawns: [{ x: -3.2, z: 0.6 }, { x: 3.2, z: 0.6 }],
  sky: 0x0c0e16,
  skyGradient: [[0, '#05060c'], [0.7, '#141a2a'], [1, '#2a2a34']],
  fog: { color: 0x161a26, density: 0.016 },
  lights: [
    { type: 'hemi', sky: 0x6a7aa0, ground: 0x2a2018, intensity: 0.85 },
    { type: 'ambient', color: 0x3a3a40, intensity: 0.4 },
    // as fluorescentes do salão (uma pisca), o fliperama e a geladeira amarela
    { type: 'point', color: 0xf2f4ea, intensity: 24, distance: 10, pos: [-4.5, 3.2, -3.0], flicker: true },
    { type: 'point', color: 0xf2f4ea, intensity: 24, distance: 10, pos: [-4.5, 3.2, 1.4] },
    { type: 'point', color: 0xf2f4ea, intensity: 24, distance: 10, pos: [5.4, 3.2, -1.6] },
    { type: 'point', color: 0xf2f4ea, intensity: 18, distance: 9, pos: [5.0, 3.2, 3.6] },
    { type: 'point', color: 0x7a8aff, intensity: 5, distance: 4, pos: [-7.8, 1.5, -2.7] },
    { type: 'point', color: 0xffe0a0, intensity: 4, distance: 3.5, pos: [2.45, 1.3, -4.9] },
    // os toldos e a placa da esquina
    { type: 'point', color: 0xffb860, intensity: 14, distance: 8, pos: [-4.0, 2.5, 7.6] },
    { type: 'point', color: 0xffb860, intensity: 12, distance: 8, pos: [3.0, 2.5, 7.6] },
    { type: 'point', color: 0xffb860, intensity: 12, distance: 8, pos: [10.6, 2.5, -2.0] },
    { type: 'point', color: 0xffc070, intensity: 12, distance: 7, pos: [9.4, 3.3, 6.4] },
    // postes da rua e a viela
    { type: 'point', color: 0xffc070, intensity: 40, distance: 18, pos: [11.1, 5.9, 10.6] },
    { type: 'point', color: 0xffc070, intensity: 34, distance: 17, pos: [-8, 5.2, 19.8] },
    { type: 'point', color: 0xffc070, intensity: 34, distance: 17, pos: [-28, 5.2, 19.8] },
    { type: 'point', color: 0xffc070, intensity: 32, distance: 17, pos: [22.6, 5.2, -8] },
    { type: 'point', color: 0xffc070, intensity: 30, distance: 17, pos: [22.6, 5.2, -24] },
    { type: 'point', color: 0xffd090, intensity: 9, distance: 8, pos: [-9.8, 2.9, -4.0] }, // viela
    { type: 'dir', color: 0x8ea0d0, intensity: 0.95, pos: [14, 24, 22], shadow: true, area: 34 },
  ],
  particles: { color: 0xffe0a0, count: 60, area: 16, height: 3.4, rise: 0.05, drift: 0.3, size: 0.03, opacity: 0.5, center: [0, 0, 0] }, // poeira na luz
  camera: {
    rect: { minX: -31, maxX: 29, minZ: -29, maxZ: 25 },
    maxY: 8.5,
    // dentro do salão: câmera presa no salão e abaixo do teto
    interior: { when: { minX: -9, maxX: 9, minZ: -6, maxZ: 5.6 }, rect: { minX: -8.6, maxX: 8.6, minZ: -5.6, maxZ: 5.7 }, maxY: 3.25 },
  },
};

// Santo Berço: a praça do vilarejo dos Luzidios em frente ao Labirinto Infinito, numa tarde dourada "perfeita"
// (a ilusão de conforto), com a névoa girando sobre o labirinto e esporos brilhando no ar
export const SANTO_BERCO = {
  id: 'santo_berco',
  splitStatics: true, // as estátuas e os pedestais juntados pelo Blender somem um a um na frente da câmera (glbArena)
  name: 'Santo Berço',
  glb: 'arenas/santo_berco.glb',
  bounds: { radius: 19.5 },
  spawns: [{ x: 0, z: -5 }, { x: 0, z: 5 }],
  sky: 0xe8c890,
  skyGradient: [[0, '#4a3a6a'], [0.45, '#b88aa0'], [0.75, '#f0c890'], [1, '#f6e0b0']],
  fog: { color: 0xd8c0b0, density: 0.018 },
  lights: [
    { type: 'hemi', sky: 0xffe0b8, ground: 0x4a5a2a, intensity: 1.15 },
    { type: 'dir', color: 0xffc888, intensity: 2.2, pos: [26, 18, 20], shadow: true, area: 30 },
    { type: 'ambient', color: 0x8a7a90, intensity: 0.3 },
    { type: 'point', color: 0xff7a2a, intensity: 22, distance: 9, pos: [-19.1, 1.6, -20.4], flicker: true }, // forja
    { type: 'point', color: 0xb8a0ff, intensity: 14, distance: 22, pos: [0, 5, -40] }, // brilho do labirinto
    { type: 'point', color: 0x3aff8a, intensity: 5, distance: 6, pos: [-8.5, 1.2, -9.5] }, // cristal verde
  ],
  particles: { color: 0xfff0b0, count: 260, area: 44, height: 7, rise: 0.12, drift: 0.6, size: 0.07, opacity: 0.7 }, // esporos dourados
  // névoa baixa girando pela praça e um banco denso sobre o Labirinto Infinito (ao fundo, z ≈ −40)
  mist: { color: 0xe8dcd8, count: 34, inner: 6, radius: 21, height: 1.8, size: 7, opacity: 0.32, swirl: 0.035, banks: [{ at: [0, -38], radius: 14, count: 18, y: 1.5, height: 6, size: 12, opacity: 0.55 }] },
  camera: { radius: 23, maxY: 14 }, // não entra nas casas nem nas árvores
};

// SANTO BERÇO — A NOITE (dono, 2026-11-29: "melhore algum mapa que faz tempo que não é atualizado para deixar com mais
// detalhes e mais fiel ao cânone"). Cânone (wiki "Santo Berço", O Segredo na Floresta): quando a cidade se sente
// ameaçada ela traz a "NOITE" — "uma onda imensa de névoa vinda do Labirinto Infinito cobre a região", seguida das
// criaturas de Morte; a ilusão da tarde dourada some. PROPOSTA (forma): o céu violeta-escuro sem sol, a névoa grossa
// rolando do labirinto (−z) por cima da praça, os cristais acesos no escuro, o Lodo Preto com o brilho hipnótico do
// Parasita de Dimensões e o Símbolo Espiral PRETO no chão (a Hipnose Espiral; v6.1.0: era violeta, o dono pediu preto).
export const SANTO_BERCO_NOITE = {
  ...SANTO_BERCO,
  id: 'santo_berco_noite',
  name: 'Santo Berço (A Noite)',
  sky: 0x120c20,
  skyGradient: [[0, '#05030a'], [0.5, '#120c22'], [0.8, '#241a3a'], [1, '#3a2c50']],
  fog: { color: 0x1c1630, density: 0.03 },
  materials: {
    crystal_green: { emissive: 0x3aff8a, emissiveIntensity: 1.6 },
    crystal_red: { emissive: 0xff3a3a, emissiveIntensity: 1.4 },
    crystal_blue: { emissive: 0x4aa8ff, emissiveIntensity: 1.6 },
    crystal_black: { emissive: 0x6a3aa8, emissiveIntensity: 0.9 },
    lodo_black: { emissive: 0x5a1a8a, emissiveIntensity: 0.7 }, // o Lodo hipnótico
    spiral_symbol: { color: 0x060408, emissive: 0x000000, emissiveIntensity: 0 }, // a Hipnose Espiral: tinta preta no chão, sem brilho
    mist_spiral: { emissive: 0x4a3a7a, emissiveIntensity: 0.6 },
    forge_fire: { emissiveIntensity: 3 },
  },
  lights: [
    { type: 'hemi', sky: 0x4a3a7a, ground: 0x1a1418, intensity: 0.95 },
    { type: 'ambient', color: 0x2a2440, intensity: 0.4 },
    { type: 'dir', color: 0x8a90c8, intensity: 0.75, pos: [-18, 30, 12], shadow: true, area: 30 }, // o luar atrás da névoa
    { type: 'point', color: 0xff7a2a, intensity: 30, distance: 11, pos: [-19.1, 1.6, -20.4], flicker: true }, // a forja, a única luz quente
    { type: 'point', color: 0x9a6aff, intensity: 40, distance: 34, pos: [0, 4, -36] }, // o labirinto aceso por dentro da névoa
    { type: 'point', color: 0x3aff8a, intensity: 8, distance: 7, pos: [-8.5, 1.2, -9.5] }, // o cristal verde
  ],
  stars: { count: 220, radius: 170, size: 0.6 },
  particles: [
    { color: 0xb8a0e0, count: 140, area: 44, height: 6, rise: -0.05, drift: 0.9, size: 0.06, opacity: 0.5 }, // poeira fria no vento
    { color: 0x0a080c, count: 50, area: 10, height: 3, rise: 0.15, drift: 0.3, size: 0.05, opacity: 0.75, center: [0, 0.2, 0] }, // cinza preta subindo da espiral
  ],
  // a ONDA DE NÉVOA vindo do labirinto: um banco alto no fundo, outro já entrando na praça e a névoa baixa por tudo
  // (o meio fica mais ralo: a luta precisa ser vista)
  mist: {
    color: 0x6a5a90, count: 60, inner: 5, radius: 24, height: 1.6, size: 8, opacity: 0.34, swirl: 0.05,
    banks: [
      { at: [0, -38], radius: 18, count: 26, y: 2, height: 9, size: 14, opacity: 0.7 },
      { at: [0, -22], radius: 12, count: 16, y: 1, height: 4, size: 11, opacity: 0.5 },
      { at: [-22, -8], radius: 9, count: 10, y: 1, height: 3, size: 9, opacity: 0.4 },
      { at: [22, -8], radius: 9, count: 10, y: 1, height: 3, size: 9, opacity: 0.4 },
    ],
  },
};

// Coliseu: arena de areia ao entardecer cercada por muralhas e torres em ruínas (peças do Castle Kit)
export const COLISEU = {
  id: 'coliseu',
  name: 'Coliseu',
  glb: 'arenas/coliseu.glb',
  bounds: { radius: 22.6 },
  spawns: [{ x: 0, z: -6 }, { x: 0, z: 6 }],
  sky: 0xe8915a,
  skyGradient: [[0, '#3a2a5a'], [0.45, '#c8604a'], [0.75, '#f0a060'], [1, '#f6d0a0']],
  fog: { color: 0xe0a070, density: 0.0085 },
  lights: [
    { type: 'hemi', sky: 0xffc8a0, ground: 0x6a4a3a, intensity: 1.0 },
    { type: 'dir', color: 0xffb070, intensity: 2.6, pos: [-34, 14, 18], shadow: true, area: 30 },
    { type: 'ambient', color: 0x8a6a6a, intensity: 0.3 },
  ],
  particles: { color: 0xf0c890, count: 240, area: 46, height: 7, rise: 0.08, drift: 1.2, size: 0.06, opacity: 0.55 }, // poeira dourada
  camera: { radius: 23, maxY: 16 }, // a muralha começa em ~24 m
};

// Acampamento Varminho (Sinais do Outro Lado, ep. 2): clareira no mato à noite ao lado da Estação de
// Transmissão de Varminho — fogueira no centro, barracas, a van dos Cinco e a torre ao fundo, céu estrelado
export const ACAMPAMENTO = {
  id: 'acampamento',
  name: 'Acampamento Varminho',
  glb: 'arenas/acampamento.glb',
  bounds: { radius: 20 },
  spawns: [{ x: 0, z: -6 }, { x: 0, z: 6 }],
  sky: 0x060a1a,
  skyGradient: [[0, '#04060f'], [0.55, '#0a1430'], [0.85, '#14264a'], [1, '#1c2e48']],
  fog: { color: 0x0a1222, density: 0.02 },
  lights: [
    { type: 'hemi', sky: 0x6a7ab8, ground: 0x141a14, intensity: 1.0 },
    { type: 'ambient', color: 0x3a4a6a, intensity: 0.45 },
    // luar azulado
    { type: 'dir', color: 0x9ab0ff, intensity: 1.5, pos: [-18, 26, -10], shadow: true, area: 28 },
    // a fogueira: a luz principal do acampamento
    { type: 'point', color: 0xff8a3a, intensity: 70, distance: 26, decay: 1.5, pos: [0, 1.6, 0], flicker: true },
    // varal de lâmpadas, lampiões das barracas e os faróis da van
    { type: 'point', color: 0xffc070, intensity: 10, distance: 11, pos: [-10.2, 2.8, -7.8], flicker: true },
    { type: 'point', color: 0xffb060, intensity: 4, distance: 7, pos: [7.5, 0.6, 8.5], flicker: true },
    { type: 'point', color: 0xffb060, intensity: 4, distance: 7, pos: [-7.8, 0.6, 8.2], flicker: true },
    { type: 'point', color: 0xe8f0ff, intensity: 14, distance: 14, pos: [-9.2, 1.2, -22.5] },
    // luz verde fraca na lateral da van (o grafite neon) para ela aparecer no fundo
    { type: 'point', color: 0x7dff9a, intensity: 9, distance: 9, pos: [-6.6, 2.0, -21.2] },
    // a luz vermelha no alto da torre
    { type: 'point', color: 0xff2020, intensity: 8, distance: 12, pos: [18, 29.6, -31], flicker: true },
  ],
  fires: [{ pos: [0, 0.15, 0], scale: 0.75 }],
  // a fogueira NÃO bloqueia (2026-11-01): dá para passar por cima, queimando 1/s (2/s em criatura de Morte)
  fireZones: [{ x: 0, z: 0, radius: 1.25, height: 1.0, dps: 1, deathDps: 2 }],
  dropColliders: ['COL_cyl_fire'], // o .glb ainda tem o colisor antigo (rebuild precisa dos kits Kenney)
  stars: { count: 1500, radius: 170, size: 0.85 },
  particles: [
    { color: 0xffa040, count: 60, area: 1.8, height: 4.5, rise: 1.4, drift: 0.45, size: 0.07, opacity: 0.85 }, // brasas da fogueira
    { color: 0xd8ff7a, count: 120, area: 46, height: 3, rise: 0.05, drift: 0.6, size: 0.07, opacity: 0.7 }, // vaga-lumes no mato
  ],
  camera: { radius: 24, maxY: 15 },
};

// O PALCO DO ANFITRIÃO (2026-11-01): o coliseu roxo dos jogos do Anfitrião, as tochas de Energia e a plateia de
// Anfitriões; o narrador e as regras novas ficam em palcoHost.js (ligado pelo Match só neste cenário)
const PALCO_TORCHES = Array.from({ length: 8 }, (_, k) => {
  const a = ((k + 0.5) / 8) * Math.PI * 2;
  return { type: 'point', color: 0xb060ff, intensity: 22, distance: 16, decay: 1.6, pos: [Math.sin(a) * 19.8, 3.6, Math.cos(a) * 19.8], flicker: true };
});
export const PALCO = {
  id: 'palco',
  name: 'O Palco do Anfitrião',
  glb: 'arenas/palco.glb',
  bounds: { radius: 20.2 },
  spawns: [{ x: 0, z: -6 }, { x: 0, z: 6 }],
  sky: 0x120820,
  skyGradient: [[0, '#06020c'], [0.5, '#1a0a30'], [0.8, '#3a1460'], [1, '#5a2080']],
  fog: { color: 0x1a0a2e, density: 0.011 },
  lights: [
    { type: 'hemi', sky: 0xc8a0ff, ground: 0x2a1440, intensity: 1.1 },
    { type: 'ambient', color: 0x5a3a7a, intensity: 0.35 },
    { type: 'dir', color: 0xd8b8ff, intensity: 2.2, pos: [-20, 30, 14], shadow: true, area: 28 }, // o holofote de cima
    { type: 'point', color: 0xb48cff, intensity: 30, distance: 14, decay: 1.4, pos: [0, 2.5, 0] }, // o Símbolo aceso no chão
    ...PALCO_TORCHES,
  ],
  particles: { color: 0xd0a0ff, count: 200, area: 40, height: 9, rise: 0.12, drift: 0.6, size: 0.06, opacity: 0.6 }, // faíscas de Energia
  camera: { radius: 21.5, maxY: 15 },
};

// IGREJA ANTIGA (Hexatombe): a base dos Vampiros, só o INTERIOR (o modelo 3D do próprio RPG). A porta está trancada; a
// NÉVOA DA MEMBRANA enche a nave e a LUA VERMELHA DE SANGUE entra pelos vitrais e tinge tudo; velas na mesa do banquete
// e no altar (a Dama da Culpa e o Serafim decapitado).
export const IGREJA = {
  id: 'igreja',
  name: 'Igreja Antiga',
  glb: 'arenas/igreja.glb',
  bounds: {
    rects: [
      { minX: -9.4, maxX: 9.4, minZ: -13.3, maxZ: 13.3 }, // a nave e os corredores (o altar e a porta ficam de fora)
    ],
  },
  spawns: [{ x: -3.2, z: 3.0 }, { x: 3.2, z: 3.0 }],
  sky: 0x0a0204,
  skyGradient: [[0, '#050102'], [0.6, '#1a0406'], [1, '#2a0608']],
  fog: { color: 0x1a0406, density: 0.012 },
  lights: [
    { type: 'hemi', sky: 0xa05a5a, ground: 0x3a1410, intensity: 1.25 },
    { type: 'ambient', color: 0x4a2224, intensity: 0.4 },
    { type: 'point', color: 0xff5a3a, intensity: 40, distance: 24, decay: 1.4, pos: [0, 7, 3] }, // a luz vermelha que enche a nave
    // a lua de sangue entrando pelos vitrais do lado direito
    { type: 'dir', color: 0xff4a3a, intensity: 2.8, pos: [16, 20, 6], shadow: true, area: 30 },
    { type: 'point', color: 0xff2a1a, intensity: 30, distance: 16, decay: 1.6, pos: [0, 8, -15] }, // o altar e o símbolo de sangue
    { type: 'point', color: 0xff2a1a, intensity: 14, distance: 12, pos: [-8.5, 7, 0] },
    { type: 'point', color: 0xff2a1a, intensity: 14, distance: 12, pos: [8.5, 7, 0] },
    { type: 'point', color: 0xff2a1a, intensity: 10, distance: 10, pos: [-8.5, 7, -9] },
    { type: 'point', color: 0xff2a1a, intensity: 10, distance: 10, pos: [8.5, 7, 9] },
    { type: 'point', color: 0xffa050, intensity: 14, distance: 8, pos: [0, 2.0, -8.5], flicker: true }, // as velas do banquete
    { type: 'point', color: 0xffa050, intensity: 8, distance: 6, pos: [-4, 3.2, -13.6], flicker: true },
    { type: 'point', color: 0xffa050, intensity: 8, distance: 6, pos: [4, 3.2, -13.6], flicker: true },
    { type: 'point', color: 0xffb060, intensity: 7, distance: 8, pos: [0, 6.5, -15.8] }, // o retábulo dourado
    { type: 'point', color: 0xff7a3a, intensity: 6, distance: 6, pos: [-5.6, 3.3, 0], flicker: true }, // as arandelas
    { type: 'point', color: 0xff7a3a, intensity: 6, distance: 6, pos: [5.6, 3.3, 0], flicker: true },
    { type: 'point', color: 0xff7a3a, intensity: 6, distance: 6, pos: [-5.6, 3.3, 8], flicker: true },
    { type: 'point', color: 0xff7a3a, intensity: 6, distance: 6, pos: [5.6, 3.3, -8], flicker: true },
  ],
  // a névoa da membrana: baixa, vermelho-escura, girando devagar pela nave e mais densa no fundo e na porta trancada
  mist: { color: 0x6a1018, count: 22, center: [0, 0], inner: 6, radius: 10, height: 1.2, size: 5, opacity: 0.16, swirl: 0.02, banks: [{ at: [0, -14], radius: 6, count: 10, y: 0.8, height: 3, size: 7, opacity: 0.28 }, { at: [0, 12.5], radius: 5, count: 8, y: 0.6, height: 2.5, size: 6, opacity: 0.26 }] },
  particles: { color: 0xff6a5a, count: 160, area: 20, height: 9, rise: 0.04, drift: 0.25, size: 0.04, opacity: 0.5, center: [0, 0, -1] }, // poeira na luz vermelha
  camera: { rect: { minX: -9.6, maxX: 9.6, minZ: -15.5, maxZ: 13.4 }, maxY: 9.5 },
};

// ILHA DE TIPORA (O Segredo na Ilha): a praça de terra no centro do vilarejo, à noite — as casas de tábua com as janelas
// acesas, os LAMPIÕES (a ilha não tem luz elétrica), a igreja no morro com o cemitério, e ao longe o MAR verde e o
// FAROL no rochedo, com o facho girando; a Mansão dos Moretti no penhasco
export const TIPORA = {
  id: 'tipora',
  name: 'Ilha de Tipora',
  glb: 'arenas/tipora.glb',
  bounds: { radius: 17 },
  spawns: [{ x: 0, z: -6 }, { x: 0, z: 6 }],
  sky: 0x0e2426,
  skyGradient: [[0, '#081414'], [0.5, '#123030'], [0.8, '#2a4a46'], [1, '#4a6660']],
  fog: { color: 0x1e3c3a, density: 0.0048 },
  lights: [
    { type: 'hemi', sky: 0x8ab8b0, ground: 0x2a2418, intensity: 1.05 },
    { type: 'ambient', color: 0x3a5250, intensity: 0.45 },
    // o luar esverdeado atrás das nuvens
    { type: 'dir', color: 0xb0d8d0, intensity: 1.4, pos: [-20, 28, -14], shadow: true, area: 28 },
    // os lampiões em volta da praça (r = 14, os mesmos do .glb)
    ...Array.from({ length: 7 }, (_, k) => {
      const a = ((k + 0.5) / 7) * Math.PI * 2;
      return { type: 'point', color: 0xffa850, intensity: 20, distance: 13, decay: 1.5, pos: [Math.sin(a) * 13.7, 2.4, Math.cos(a) * 13.7], flicker: true };
    }),
    // a igreja acesa no morro (ao norte) e a churrasqueira
    { type: 'point', color: 0xffb060, intensity: 16, distance: 14, pos: [19, 5, -4.5] }, // a igreja ao norte da praça
    { type: 'point', color: 0xff6a20, intensity: 5, distance: 6, pos: [15.5, 1.4, 2.5], flicker: true },
    // o farol ao longe
    { type: 'point', color: 0xfff0b0, intensity: 40, distance: 30, pos: [-27, 17, -90] },
  ],
  // o facho do farol girando (glbArena: beacons)
  beacons: [{ pos: [-27, 17, -90], length: 70, radius: 4, color: 0xfff2c0, opacity: 0.1, speed: 0.7 }],
  particles: { color: 0xffd890, count: 70, area: 30, height: 4, rise: 0.04, drift: 0.5, size: 0.06, opacity: 0.6 }, // vaga-lumes
  camera: { radius: 21, maxY: 14 },
};

// FERRO VELHO (Hexatombe, ep. 5 e 7): a base dos Couraças no fundo do cânion, à noite — o pátio entre as pilhas de
// carcaças, a muralha de chapas com estacas, o portão entre as duas torres de janelas vermelhas, a grua amarela com a
// cabine blindada do Miasma, a oficina acesa, o Abrigo vermelho da Escarlata e o símbolo de garras no paredão.
// Luz: a noite da LUA DE SANGUE de Hexatombe sobre o cânion, vermelho e âmbar embaixo (a versão de dia é FERRO_VELHO_DIA).
// Referências: docs/REFERENCIAS-MAPAS.md §1. As lâmpadas seguem os postes do .glb (r = 18,8; a do portão não existe).
const FERRO_LAMPS = Array.from({ length: 7 }, (_, k) => ((k + 0.5) / 7) * Math.PI * 2 + 0.2)
  .filter((a) => Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) >= 0.3)
  .map((a) => ({ type: 'point', color: 0xffa050, intensity: 9, distance: 11, decay: 1.6, pos: [Math.sin(a) * 18.8, 4.1, Math.cos(a) * 18.8], flicker: true }));
export const FERRO_VELHO = {
  id: 'ferro_velho',
  name: 'Ferro Velho',
  glb: 'arenas/ferro_velho.glb',
  bounds: { radius: 18 },
  spawns: [{ x: 0, z: -6 }, { x: 0, z: 6 }],
  sky: 0x1a0608,
  skyGradient: [[0, '#070204'], [0.5, '#22080c'], [0.8, '#421218'], [1, '#62201c']],
  fog: { color: 0x26090c, density: 0.012 },
  // a lua do .glb (moon_blue) vira a LUA DE SANGUE de Hexatombe
  materials: { moon_blue: { color: 0xff7a5a, emissive: 0xff2a10, emissiveIntensity: 2.6 } },
  lights: [
    { type: 'hemi', sky: 0x9a6070, ground: 0x2a1410, intensity: 1.05 },
    { type: 'ambient', color: 0x452630, intensity: 0.45 },
    // o luar vermelho descendo pelo cânion (a lua fica acima do paredão do fundo, à esquerda)
    { type: 'dir', color: 0xff7a66, intensity: 1.9, pos: [-14, 30, -26], shadow: true, area: 28 },
    // o tambor de fogo, a luz quente principal do pátio
    { type: 'point', color: 0xff7a20, intensity: 26, distance: 14, decay: 1.5, pos: [11, 1.6, 11.5], flicker: true },
    ...FERRO_LAMPS,
    // as janelas vermelhas das torres do portão, a oficina, o Abrigo e a cabine do Miasma
    { type: 'point', color: 0xff2a1a, intensity: 14, distance: 14, pos: [-5.6, 10, -23] },
    { type: 'point', color: 0xff2a1a, intensity: 14, distance: 14, pos: [5.6, 10, -23] },
    { type: 'point', color: 0xff9a40, intensity: 16, distance: 12, pos: [21.5, 3, -6.6] },
    { type: 'point', color: 0xff2a1a, intensity: 12, distance: 12, pos: [-21, 3, -7.7], flicker: true },
    { type: 'point', color: 0xff2a1a, intensity: 8, distance: 10, pos: [-6.4, 19.5, -22.2] },
  ],
  fires: [{ pos: [11, 0.95, 11.5], scale: 0.35 }],
  stars: { count: 900, radius: 170, size: 0.8 },
  particles: [
    { color: 0xffa040, count: 30, area: 0.8, height: 4, rise: 1.3, drift: 0.4, size: 0.06, opacity: 0.85, center: [11, 1, 11.5] }, // fagulhas do tambor
    { color: 0xb8a890, count: 160, area: 40, height: 6, rise: 0.04, drift: 0.9, size: 0.05, opacity: 0.45 }, // poeira de ferrugem
  ],
  camera: { radius: 22, maxY: 15 },
};

// CIRCO DOS PSIKOLERA (Hexatombe, ep. 4, 7 e 8): o antigo Circo dos Irmãos Davo, parado na caatinga e tomado pela
// banda — o pátio entre a lona com a entrada em cara de demônio, as barracas de jogos, os canhões e o medidor de força.
// A única arena DE DIA: sol forte, céu azul, terra clara (prints de HEX ep. 4, 3h18–3h36). Referências:
// docs/REFERENCIAS-MAPAS.md §2.
export const CIRCO = {
  id: 'circo',
  name: 'Circo dos Psikolera',
  glb: 'arenas/circo.glb',
  materials: { moon_blood: { hide: true } }, // a lua de sangue é só da variante de noite
  bounds: { radius: 18 },
  spawns: [{ x: 0, z: -6 }, { x: 0, z: 6 }],
  sky: 0x8ab8e8,
  skyGradient: [[0, '#3a78c8'], [0.45, '#6aa0dc'], [0.8, '#a8cceb'], [1, '#dcd8c8']],
  fog: { color: 0xc8d4dc, density: 0.0065 },
  lights: [
    { type: 'hemi', sky: 0xbcd6ff, ground: 0xb08a5a, intensity: 1.35 },
    { type: 'ambient', color: 0xfff0e0, intensity: 0.35 },
    // o sol da tarde, por trás da câmera e à direita (as sombras caem para o fundo, como nos prints)
    { type: 'dir', color: 0xfff0d6, intensity: 3.1, pos: [18, 30, 22], shadow: true, area: 30 },
    // o brilho quente que sai da boca da lona (o picadeiro lá dentro)
    { type: 'point', color: 0xff8a30, intensity: 10, distance: 9, decay: 1.6, pos: [0, 1.8, -22.8] },
  ],
  particles: { color: 0xe8d4b0, count: 140, area: 40, height: 5, rise: 0.03, drift: 1.1, size: 0.05, opacity: 0.4 }, // poeira de terra
  camera: { radius: 22, maxY: 15 },
};

// AS VARIANTES DE HORÁRIO dos mapas de Hexatombe (pedido do dono, 2026-11-12): o mesmo .glb com outro céu e outra luz
// (cfg.materials troca a lua, os vitrais e as lâmpadas). A noite é sempre a da LUA DE SANGUE.
const SUN_SKY = [[0, '#3a78c8'], [0.45, '#6aa0dc'], [0.8, '#a8cceb'], [1, '#dcd8c8']];
const BLOOD_SKY = [[0, '#070204'], [0.5, '#22080c'], [0.8, '#421218'], [1, '#62201c']];

export const FERRO_VELHO_DIA = {
  ...FERRO_VELHO,
  id: 'ferro_velho_dia',
  name: 'Ferro Velho (Dia)',
  sky: 0x8ab8e8,
  skyGradient: SUN_SKY,
  fog: { color: 0xcfc4b4, density: 0.0065 },
  materials: { moon_blue: { hide: true }, bulb_amber: { emissiveIntensity: 0.4 }, window_red: { emissiveIntensity: 0.5 } },
  lights: [
    { type: 'hemi', sky: 0xc0d4f0, ground: 0x7a5a40, intensity: 1.3 },
    { type: 'ambient', color: 0xfff0e0, intensity: 0.35 },
    // o sol de meio da tarde por cima do paredão da direita
    { type: 'dir', color: 0xfff0d6, intensity: 3.0, pos: [20, 32, 14], shadow: true, area: 30 },
    { type: 'point', color: 0xff7a20, intensity: 14, distance: 8, decay: 1.6, pos: [11, 1.6, 11.5], flicker: true }, // o tambor de fogo
    { type: 'point', color: 0xff9a40, intensity: 8, distance: 10, pos: [21.5, 3, -6.6] }, // a oficina
  ],
  stars: null,
  particles: [
    { color: 0xffa040, count: 20, area: 0.8, height: 3, rise: 1.3, drift: 0.4, size: 0.06, opacity: 0.8, center: [11, 1, 11.5] },
    { color: 0xd8c0a0, count: 160, area: 40, height: 6, rise: 0.04, drift: 1.0, size: 0.05, opacity: 0.4 }, // poeira do cânion
  ],
};

// o Circo à noite: a lua de sangue atrás da lona, as lâmpadas dos cordões acesas e a boca do demônio brilhando
const CIRCO_POLES = Array.from({ length: 8 }, (_, k) => ((k + 0.5) / 8) * Math.PI * 2)
  .map((a) => ({ type: 'point', color: 0xffc070, intensity: 7, distance: 11, decay: 1.6, pos: [Math.sin(a) * 19.6, 7.2, Math.cos(a) * 19.6] }));
export const CIRCO_NOITE = {
  ...CIRCO,
  id: 'circo_noite',
  name: 'Circo dos Psikolera (Noite)',
  sky: 0x1a0608,
  skyGradient: BLOOD_SKY,
  fog: { color: 0x26090c, density: 0.011 },
  materials: { bulb_warm: { emissiveIntensity: 4 }, mouth_glow: { emissiveIntensity: 2.6 }, crystal_ball: { emissiveIntensity: 3 } },
  lights: [
    { type: 'hemi', sky: 0x9a6070, ground: 0x3a2018, intensity: 1.0 },
    { type: 'ambient', color: 0x452630, intensity: 0.45 },
    { type: 'dir', color: 0xff7a66, intensity: 1.8, pos: [-18, 30, -30], shadow: true, area: 30 }, // a lua de sangue atrás da lona
    { type: 'point', color: 0xff8a30, intensity: 20, distance: 12, decay: 1.5, pos: [0, 1.8, -22.8] }, // a boca acesa
    ...CIRCO_POLES,
  ],
  stars: { count: 700, radius: 170, size: 0.8 },
  particles: { color: 0xffb070, count: 90, area: 36, height: 6, rise: 0.05, drift: 0.6, size: 0.05, opacity: 0.5 },
};

// a Igreja de dia: o sol entrando pelos vitrais (dourados de dia; de noite são a lua de sangue) e a poeira no facho
export const IGREJA_DIA = {
  ...IGREJA,
  id: 'igreja_dia',
  name: 'Igreja Antiga (Dia)',
  sky: 0xb8c8d8,
  skyGradient: [[0, '#6a90b8'], [0.6, '#a8c0d8'], [1, '#e0dcd0']],
  fog: { color: 0x8a7a6a, density: 0.008 },
  materials: { stained_blood: { color: 0xf0c880, emissive: 0xffd890, emissiveIntensity: 1.6 } },
  lights: [
    { type: 'hemi', sky: 0xe0d8cc, ground: 0x5a4a40, intensity: 1.35 },
    { type: 'ambient', color: 0xfff0e0, intensity: 0.4 },
    { type: 'point', color: 0xffe0b0, intensity: 26, distance: 24, decay: 1.4, pos: [0, 7, 3] }, // a luz do dia enchendo a nave
    { type: 'dir', color: 0xfff0d0, intensity: 3.0, pos: [16, 20, 6], shadow: true, area: 30 }, // o sol pelos vitrais
    { type: 'point', color: 0xff3a2a, intensity: 18, distance: 12, decay: 1.6, pos: [0, 8, -15] }, // o símbolo de sangue no altar
    { type: 'point', color: 0xffa050, intensity: 10, distance: 8, pos: [0, 2.0, -8.5], flicker: true },
    { type: 'point', color: 0xffb060, intensity: 7, distance: 8, pos: [0, 6.5, -15.8] },
  ],
  mist: { ...IGREJA.mist, color: 0xb8a890, opacity: 0.08, banks: [] },
  particles: { color: 0xfff0c0, count: 200, area: 20, height: 9, rise: 0.03, drift: 0.2, size: 0.04, opacity: 0.55, center: [0, 0, -1] }, // poeira no sol
};

// MANSÃO ENDIABRADA (OUTRO LADO: o território do Espreitador) — mapa em linha, sem teto, no breu. Só no modo PvE
// (fora da seleção de cenários). As luzes pontuais são um POOL que acompanha o jogador (lightPool). As portas trancadas,
// os armários do quarto, a fresta do corredor B e a porta de saída são do jogo (src/pve/Dungeon.js).
export const MANSAO = {
  id: 'mansao',
  name: 'Mansão Endiabrada',
  glb: 'arenas/mansao.glb',
  bounds: {
    rects: [
      { minX: -17.6, maxX: -10.2, minZ: -4.6, maxZ: 4.6 }, // hall
      { minX: -11.6, maxX: -4.4, minZ: -1.25, maxZ: 1.25 }, // corredor A
      { minX: -5.8, maxX: 5.8, minZ: -5.7, maxZ: 5.7 }, // sala de estar
      { minX: 4.4, maxX: 17.6, minZ: -1.45, maxZ: 1.45 }, // corredor B
      { minX: 16.2, maxX: 29.8, minZ: -6.2, maxZ: 6.2 }, // biblioteca
      { minX: 28.4, maxX: 39.6, minZ: -1.45, maxZ: 1.45 }, // corredor C
      { minX: 38.2, maxX: 61.8, minZ: -10.2, maxZ: 10.2 }, // quarto principal
      { minX: 60.4, maxX: 75.6, minZ: -1.1, maxZ: 1.1 }, // corredor de saída
    ],
  },
  spawns: [{ x: -14.5, z: 0.5 }, { x: 2.5, z: 0 }],
  sky: 0x020203,
  fog: { color: 0x050406, density: 0.045 },
  lightPool: 7,
  lights: [
    { type: 'hemi', sky: 0x3a3450, ground: 0x1a1008, intensity: 0.55 },
    { type: 'ambient', color: 0x2a2228, intensity: 0.4 },
    { type: 'dir', color: 0x6a80c0, intensity: 0.35, pos: [30, 30, 18], shadow: false },
    { type: 'point', color: 0xffb060, intensity: 22, distance: 11, pos: [-14, 2.4, 0], flicker: true }, // lustre do hall
    { type: 'point', color: 0xffb060, intensity: 8, distance: 6, pos: [-11.9, 1.2, -4.4] },
    { type: 'point', color: 0xffa050, intensity: 7, distance: 6, pos: [-8, 2.0, 1.4] }, // corredor A
    { type: 'point', color: 0xff7a30, intensity: 26, distance: 10, pos: [0, 0.8, -4.8], flicker: true }, // lareira
    { type: 'point', color: 0xffb060, intensity: 9, distance: 7, pos: [-5.6, 2.0, 2.5] },
    { type: 'point', color: 0xffb060, intensity: 9, distance: 7, pos: [5.6, 2.0, 2.5] },
    { type: 'point', color: 0xffb060, intensity: 8, distance: 7, pos: [8.6, 1.2, 1.3] }, // corredor B
    { type: 'point', color: 0xffa050, intensity: 6, distance: 6, pos: [10, 2.0, 1.6], flicker: true },
    { type: 'point', color: 0xffb060, intensity: 24, distance: 13, pos: [23, 2.4, 0], flicker: true }, // biblioteca
    { type: 'point', color: 0xffb060, intensity: 7, distance: 6, pos: [21.6, 1.2, 0.2] },
    { type: 'point', color: 0xffa050, intensity: 7, distance: 6, pos: [34, 2.0, 1.6] }, // corredor C
    { type: 'point', color: 0xffb060, intensity: 20, distance: 12, pos: [45, 2.5, 0], flicker: true }, // quarto
    { type: 'point', color: 0xffb060, intensity: 20, distance: 12, pos: [55, 2.5, 0], flicker: true },
    { type: 'point', color: 0x6a80c0, intensity: 10, distance: 9, pos: [41.2, 2, -9.5] }, // a lua nas janelas
    { type: 'point', color: 0x6a80c0, intensity: 10, distance: 9, pos: [58.8, 2, -9.5] },
    { type: 'point', color: 0xffb060, intensity: 6, distance: 6, pos: [42, 1.0, 8.6] },
    { type: 'point', color: 0x8090c0, intensity: 8, distance: 8, pos: [75, 1.5, 0] }, // fim do corredor de saída
    // as salas soltas (rodada 3): sala de jantar, quarto infantil e quarto dos olhos de gatos
    { type: 'point', color: 0xffb060, intensity: 18, distance: 10, pos: [4.8, 2.4, 40], flicker: true }, // jantar
    { type: 'point', color: 0xffb060, intensity: 18, distance: 10, pos: [9.2, 2.4, 40], flicker: true },
    { type: 'point', color: 0xffa050, intensity: 7, distance: 6, pos: [7, 1.3, 34.6] },
    { type: 'point', color: 0x6a80c0, intensity: 9, distance: 8, pos: [26, 2, 34.8] }, // infantil: a lua na janela
    { type: 'point', color: 0xffb060, intensity: 9, distance: 7, pos: [24, 0.6, 38], flicker: true }, // a vela no chão
    { type: 'point', color: 0xffa050, intensity: 8, distance: 7, pos: [31.4, 2.0, 40] },
    { type: 'point', color: 0xf2c230, intensity: 6, distance: 5, pos: [30.8, 1.8, 40.6] }, // o móbile
    { type: 'point', color: 0xffb060, intensity: 8, distance: 6, pos: [39.2, 1.2, 41.6], flicker: true }, // olhos: a vela
    { type: 'point', color: 0x6a80c0, intensity: 8, distance: 7, pos: [47.4, 2, 38] }, // a lua
    { type: 'point', color: 0xc8a020, intensity: 7, distance: 5, pos: [45.2, 1.2, 35.6], flicker: true }, // a porta emperrada
  ],
  particles: { color: 0xc8b8a0, count: 140, area: 30, height: 3, rise: 0.04, drift: 0.2, size: 0.03, opacity: 0.45, center: [20, 0, 0] }, // poeira
  camera: { rect: { minX: -26, maxX: 82, minZ: -22, maxZ: 22 }, maxY: 11 },
};

// ESCOLA NOSTRADAMUS (OUTRO LADO: o território da Degolificada, a 2ª dungeon) — salas soltas, sem teto, à noite. Só no
// modo PvE. Cada sala é um módulo (src/pve/dungeons.js DUNGEONS.degolificada); o bunker fica depois da passagem secreta da
// biblioteca. As caixas do bunker, as portas, as gavetas e a porta de saída são do jogo (src/pve/Dungeon.js).
const room = (x0, z0, w = 12, d = 10) => ({ minX: x0 + 0.3, maxX: x0 + w - 0.3, minZ: z0 + 0.3, maxZ: z0 + d - 0.3 });
const tube = (x, z, i = 12, flicker = false) => ({ type: 'point', color: 0xd8e8ff, intensity: i, distance: 8, pos: [x, 2.8, z], flicker });
export const ESCOLA = {
  id: 'escola',
  name: 'Escola Nostradamus',
  glb: 'arenas/escola.glb',
  bounds: {
    rects: [
      { minX: -21.6, maxX: -0.3, minZ: -1.95, maxZ: 1.95 }, // corredor
      room(0, 30), room(20, 30), room(40, 30), // as salas de aula
      room(0, 50), // laboratório
      { minX: 20.3, maxX: 29.7, minZ: 50.9, maxZ: 57.2 }, // arquivos
      { minX: 40.3, maxX: 55.7, minZ: 52.6, maxZ: 55.4 }, // corredor dos fundos
      { minX: 38.3, maxX: 61.7, minZ: -9.8, maxZ: 9.8 }, // biblioteca
      { minX: 60.2, maxX: 71.8, minZ: -1.2, maxZ: 1.2 }, // passagem secreta
      { minX: 70.3, maxX: 91.7, minZ: -8.7, maxZ: 8.7 }, // bunker
      { minX: 90.2, maxX: 103.6, minZ: -1.1, maxZ: 1.1 }, // saída do bunker
    ],
  },
  spawns: [{ x: -20.6, z: 0 }, { x: -19, z: 0 }],
  sky: 0x020304,
  fog: { color: 0x05070a, density: 0.05 },
  lightPool: 7,
  lights: [
    { type: 'hemi', sky: 0x34405a, ground: 0x12100c, intensity: 0.5 },
    { type: 'ambient', color: 0x22262e, intensity: 0.4 },
    { type: 'dir', color: 0x6a80c0, intensity: 0.3, pos: [20, 30, -18], shadow: false },
    // o corredor: as fluorescentes e a fuligem do incêndio
    tube(-19, 0), tube(-12.5, 0, 9, true), tube(-5, 0),
    { type: 'point', color: 0x30ff70, intensity: 4, distance: 4, pos: [-21.4, 2.8, 0] }, // a placa de saída
    // as salas de aula
    tube(4, 35, 10, true), tube(8.5, 35), tube(24, 35, 10, true), tube(28.5, 35), tube(44, 35, 10, true), tube(48.5, 35),
    { type: 'point', color: 0x6a80c0, intensity: 7, distance: 7, pos: [6, 2, 30.6] }, // a lua nas janelas
    { type: 'point', color: 0x6a80c0, intensity: 7, distance: 7, pos: [26, 2, 30.6] },
    { type: 'point', color: 0x6a80c0, intensity: 7, distance: 7, pos: [46, 2, 30.6] },
    // o laboratório: o fogo que ainda queima e as brasas
    tube(5, 55, 7, true),
    { type: 'point', color: 0xff6a20, intensity: 18, distance: 9, pos: [11, 0.8, 52.8], flicker: true },
    { type: 'point', color: 0xff4010, intensity: 8, distance: 6, pos: [7.5, 0.4, 55] },
    // arquivos e o corredor dos fundos
    tube(25, 54, 10, true), tube(43, 54, 8, true), tube(51, 54),
    // a biblioteca
    tube(44, -4, 10, true), tube(50, 4), tube(56, -4, 10, true), tube(44, 4), tube(56, 4),
    { type: 'point', color: 0x6a80c0, intensity: 8, distance: 8, pos: [61, 2.2, -6.5] }, // o vitral
    { type: 'point', color: 0x6a80c0, intensity: 8, distance: 8, pos: [61, 2.2, 6.5] },
    // a passagem e o bunker: lâmpadas nuas e as velas do círculo
    { type: 'point', color: 0xffc880, intensity: 8, distance: 6, pos: [66, 2.5, 0], flicker: true },
    { type: 'point', color: 0xffc880, intensity: 14, distance: 9, pos: [75, 2.5, 0], flicker: true },
    { type: 'point', color: 0xffc880, intensity: 12, distance: 9, pos: [87, 2.5, -4] },
    { type: 'point', color: 0xffc880, intensity: 12, distance: 9, pos: [87, 2.5, 4], flicker: true },
    { type: 'point', color: 0xff9a40, intensity: 12, distance: 8, pos: [81, 0.6, 0], flicker: true }, // as velas do ritual
    { type: 'point', color: 0x8090c0, intensity: 8, distance: 8, pos: [103, 1.5, 0] }, // o fim da saída
  ],
  particles: { color: 0xa8a8a0, count: 140, area: 30, height: 3, rise: 0.05, drift: 0.2, size: 0.03, opacity: 0.4, center: [40, 0, 20] }, // a cinza
  camera: { rect: { minX: -30, maxX: 110, minZ: -20, maxZ: 68 }, maxY: 11 },
};

// TORRE DA TV VARMINHO (OUTRO LADO: o território do Estrangeiro, a 3ª dungeon; docs/TORRE-TRANSMISSAO.md) — salas
// soltas como a Escola (tools/blender/arena_torre.py; módulos em pve/dungeons.js DUNGEONS.estrangeiro). As pilastras da
// sala do precipício são do jogo (pve/pillars.js).
const green = (x, z, i = 10, flicker = false) => ({ type: 'point', color: 0x5aff6a, intensity: i, distance: 8, pos: [x, 2.2, z], flicker });
const fluo = (x, z, i = 11, flicker = false) => ({ type: 'point', color: 0xf8f0c8, intensity: i, distance: 8, pos: [x, 2.8, z], flicker });
export const TORRE = {
  id: 'torre',
  name: 'Torre da TV Varminho',
  glb: 'arenas/torre.glb',
  bounds: {
    rects: [
      { minX: -21.6, maxX: -0.3, minZ: -5.7, maxZ: 5.7 }, // recepção
      // as salas de luta (17 × 14: cresceram, pedido do dono, 2026-11-13), a de análise e o quarto escuro
      room(0, 30, 17, 14), room(20, 30, 17, 14), room(40, 30, 17, 14), room(0, 50, 17, 14), room(20, 50, 17, 14), room(40, 50, 17, 14),
      room(0, 70, 17, 14), room(20, 70, 17, 14),
      { minX: 60.3, maxX: 77.7, minZ: 29.3, maxZ: 40.7 }, // os Becos
      { minX: 60.3, maxX: 75.7, minZ: 49.3, maxZ: 60.7 }, // o Fusca Azul
      { minX: 80.3, maxX: 103.7, minZ: 28.3, maxZ: 39.7 }, // as pilastras
      { minX: 110.3, maxX: 145.7, minZ: 50.3, maxZ: 85.7 }, // o labirinto dos Becos (as paredes de dentro: pve/maze.js)
      { minX: 70.3, maxX: 93.7, minZ: -10.7, maxZ: 10.7 }, // a Sala do Sino
      { minX: 38.3, maxX: 71.8, minZ: -1.5, maxZ: 1.5 }, // o corredor de cabos
      { minX: 92.2, maxX: 103.6, minZ: -1.0, maxZ: 1.0 }, // a saída
    ],
  },
  spawns: [{ x: -20.6, z: 0 }, { x: -19, z: 0 }],
  sky: 0x020403,
  fog: { color: 0x050806, density: 0.045 },
  lightPool: 7,
  lights: [
    { type: 'hemi', sky: 0x4a5a48, ground: 0x1a1c14, intensity: 1.0 },
    { type: 'ambient', color: 0x2a3026, intensity: 0.9 },
    { type: 'dir', color: 0x6a90a0, intensity: 0.25, pos: [20, 30, -18], shadow: false },
    fluo(-18, 0), fluo(-12, 0, 9, true), fluo(-6, 0), green(-9.5, -5, 8), // a recepção e o símbolo da emissora
    green(15.6, 36.3, 14, true), fluo(5.5, 37, 7, true), // a segurança: só a grade de monitores
    fluo(25, 37, 11, true), fluo(32, 37), // o editorial
    fluo(45, 37, 11), green(53, 37, 11), // o estúdio
    green(5, 57, 13, true), green(12.5, 57, 11), // o laboratório verde
    fluo(25, 57, 10, true), green(32, 57, 10), { ...fluo(45, 57, 16, true), distance: 10, pos: [45, 3.7, 57] }, { ...fluo(52, 57, 17), distance: 10, pos: [52, 3.7, 57] }, // casulos e armários (o teto dos armários é alto)
    green(5, 77, 11, true), fluo(12.5, 77, 9), // a análise (o Rastropoda)
    { type: 'point', color: 0xc8d0a0, intensity: 4, distance: 6, pos: [28.5, 2.8, 77], flicker: true }, // o quarto escuro (o Bilu): quase nada
    fluo(63, 35, 10, true), fluo(72, 35, 10), fluo(67, 55, 9, true), { type: 'point', color: 0xff3a2a, intensity: 8, distance: 6, pos: [71, 1.2, 55], flicker: true }, // Becos e o Fusca (o alarme)
    fluo(82, 34, 9, true), fluo(92, 34, 9), fluo(102, 34, 9, true), // as pilastras
    fluo(116, 56, 9, true), fluo(134, 56, 9), fluo(122, 68, 9), fluo(140, 68, 9, true), fluo(116, 80, 9), fluo(134, 80, 9, true), // o labirinto
    green(46, 0, 7, true), green(60, 0, 7, true), // o corredor de cabos
    green(82, 0, 18), green(76, -8, 9, true), green(88, 8, 9), green(92, -6.5, 9), green(92, 6.5, 9), // a Sala do Sino
    { type: 'point', color: 0x8090c0, intensity: 8, distance: 8, pos: [103, 1.5, 0] },
  ],
  particles: { color: 0x9aff8a, count: 120, area: 30, height: 3, rise: 0.04, drift: 0.2, size: 0.03, opacity: 0.35, center: [40, 0, 20] }, // a interferência
  camera: { rect: { minX: -30, maxX: 160, minZ: -20, maxZ: 100 }, maxY: 11 },
};

// ARENAS DE LUTA do Outro Lado (pedido do dono, 2026-11-06): uma sala só de cada mapa do PvE, no modo de luta. Usam o
// mesmo .glb; a luta fica presa na sala (bounds), a câmera não sai dela e só as luzes de dentro acendem (sem lightPool).
// PROPOSTA: a escolha da sala (o quarto principal da Mansão e o bunker da Escola), a névoa mais leve e os nascimentos.
const inRect = (r, m) => (L) => L.type !== 'point' || (L.pos[0] > r.minX - m && L.pos[0] < r.maxX + m && L.pos[2] > r.minZ - m && L.pos[2] < r.maxZ + m);
// LUZ (pedido do dono, 2026-11-06: "estão muito escuros"): o mapa do PvE é no breu de propósito; na arena de luta o
// ambiente sobe bastante, as lâmpadas da sala ficam mais fortes e entra uma luz de preenchimento quente no meio da sala
const brighten = (r, extra) => (L) => {
  if (L.type === 'hemi') return { ...L, intensity: L.intensity * 2.6 };
  if (L.type === 'ambient') return { ...L, intensity: L.intensity * 2.4 };
  if (L.type === 'dir') return { ...L, intensity: L.intensity * 3.2, shadow: true, area: Math.max(r.maxX - r.minX, r.maxZ - r.minZ) };
  if (L.type === 'point') return { ...L, intensity: L.intensity * 1.6, distance: (L.distance || 8) * 1.3 };
  return L;
};
function fightRoom(base, id, r, { spawns, fog, center, fill }) {
  const cx = (r.minX + r.maxX) / 2;
  const cz = (r.minZ + r.maxZ) / 2;
  return {
    ...base,
    id,
    bounds: { rects: [r] },
    spawns,
    lightPool: undefined,
    lights: [
      ...base.lights.filter(inRect(r, 1.5)).map(brighten(r)),
      { type: 'point', color: fill, intensity: 30, distance: 22, decay: 1.4, pos: [cx, 5, cz] },
    ],
    fog: { color: base.fog.color, density: fog },
    particles: { ...base.particles, area: 22, center },
    // a câmera fica DENTRO da sala (com o teto do roomShell.js, de fora ela via o vazio preto em volta das paredes)
    camera: { rect: { minX: r.minX + 0.6, maxX: r.maxX - 0.6, minZ: r.minZ + 0.6, maxZ: r.maxZ - 0.6 }, maxY: 5.6 },
  };
}
// o quarto principal (os armários e a lua nas janelas)
// as portas, os móveis e as caixas que no Outro Lado são do jogo (pve/Dungeon.js), parados aqui (arena/fightDressing.js);
// as posições vêm de pve/dungeons.js
const ESP = DUNGEONS.espreitador;
const DEG = DUNGEONS.degolificada;
// um quadro: a moldura dourada e a tela escura por cima (props do roomShell.js)
function portrait(x, y, z, rotY, w, h) {
  const nx = Math.round(Math.sin(rotY) * 100) / 100, nz = Math.round(Math.cos(rotY) * 100) / 100;
  return [
    { box: [x, y, z], size: [w, h, 0.06], rotY, color: 0x7a5a24, metal: 0.6, rough: 0.4 },
    { box: [x + nx * 0.035, y, z + nz * 0.035], size: [w - 0.22, h - 0.22, 0.02], rotY, color: 0x2a1c18 },
  ];
}
export const MANSAO_LUTA = {
  ...fightRoom(MANSAO, 'mansao_luta', MANSAO.bounds.rects[6], { spawns: [{ x: 45, z: 0 }, { x: 55, z: 0 }], fog: 0.012, center: [50, 0, 0], fill: 0xffc890 }),
  dressing: {
    // a porta por onde se entra no quarto e a da saída (o corredor escuro)
    doors: [ESP.modules.quarto.entry.door, { x: 61.98, z: 0, face: -Math.PI / 2, w: 2.2 }],
    closets: ESP.closets, // os 4 armários (as frestas do Espreitador), entreabertos
    drawers: ESP.modules.quarto.drawers,
  },
  // o papel de parede até o forro de madeira escura com vigas (roomShell.js)
  shell: {
    prefix: 'OCC_quarto_', layers: 1, ceiling: 0x1e1410, beams: { color: 0x2e1e14, every: 3, axis: 'z', depth: 0.3 }, trim: { color: 0x3a2618, h: 0.2 },
    // os retratos da família na parte de cima das paredes (PROPOSTA: a wiki não descreve a decoração do quarto)
    props: [
      ...portrait(50, 4.7, -10.44, 0, 2.0, 2.4),
      ...portrait(41.2, 4.6, -10.44, 0, 1.2, 1.5),
      ...portrait(58.8, 4.6, -10.44, 0, 1.2, 1.5),
      ...portrait(38.06, 4.6, -5.5, Math.PI / 2, 1.3, 1.0),
      ...portrait(38.06, 4.6, 5.5, Math.PI / 2, 1.0, 1.3),
      ...portrait(61.94, 4.6, -5.5, -Math.PI / 2, 1.0, 1.3),
      ...portrait(61.94, 4.6, 5.5, -Math.PI / 2, 1.3, 1.0),
    ],
  },
  // (as poças da goteira saíram do .glb: dono, 2026-11-14, "tem embaixo do tapete da sala do Espreitador, não devia ter")
};
// o bunker (o círculo do ritual e as velas)
export const ESCOLA_LUTA = {
  ...fightRoom(ESCOLA, 'escola_luta', ESCOLA.bounds.rects[ESCOLA.bounds.rects.length - 2], { spawns: [{ x: 76, z: 0 }, { x: 86, z: 0 }], fog: 0.012, center: [81, 0, 0], fill: 0xffd8a8 }),
  dressing: {
    // a passagem secreta da biblioteca (oeste) e a saída do bunker (leste), fechadas
    doors: [{ x: 70.32, z: 0, face: Math.PI / 2, w: 2.3 }, { x: 91.68, z: 0, face: -Math.PI / 2, w: 2.1 }],
    crates: DEG.enigma.boxes, // as caixas de mantimentos do bunker
  },
  // paredes de concreto até o teto de laje com vigas (roomShell.js)
  shell: {
    prefix: 'OCC_bunker_', layers: 1, ceiling: 0x24221f, beams: { color: 0x3a3632, every: 3.2, axis: 'z', depth: 0.45 }, trim: { color: 0x2e2b27, h: 0.22 },
    // os canos do abrigo correndo pelas paredes e pelo teto, a grade de ventilação e as arandelas gradeadas
    props: [
      { pipe: [81, 5.7, -8.72], r: 0.13, len: 22, axis: 'x', color: 0x5a3a26, metal: 0.5 },
      { pipe: [81, 5.3, -8.78], r: 0.07, len: 22, axis: 'x', color: 0x4a4a46, metal: 0.6 },
      { pipe: [81, 5.7, 8.72], r: 0.13, len: 22, axis: 'x', color: 0x5a3a26, metal: 0.5 },
      { pipe: [73.6, 6.05, 0], r: 0.1, len: 18, axis: 'z', color: 0x4a4a46, metal: 0.6 },
      { pipe: [88.4, 6.05, 0], r: 0.1, len: 18, axis: 'z', color: 0x4a4a46, metal: 0.6 },
      { pipe: [70.25, 4.8, -5], r: 0.09, len: 3.2, axis: 'y', color: 0x5a3a26, metal: 0.5 },
      { pipe: [91.75, 4.8, 5], r: 0.09, len: 3.2, axis: 'y', color: 0x5a3a26, metal: 0.5 },
      { box: [85, 4.6, -8.86], size: [1.4, 0.9, 0.06], color: 0x2a2a28, metal: 0.4 },
      { box: [77, 4.6, 8.86], size: [1.4, 0.9, 0.06], color: 0x2a2a28, metal: 0.4 },
      ...[[70.14, -5, 0], [70.14, 5, 0], [91.86, -5, 0], [91.86, 5, 0], [76, -8.86, 1], [86, 8.86, 1]].map(([x, z, f]) =>
        ({ box: [x, 4.3, z], size: f ? [0.3, 0.26, 0.14] : [0.14, 0.26, 0.3], color: 0xffd8a0, emissive: 0xffc070, ei: 2.5 })),
    ],
  },
};

const sala = (base, minX, maxZ) => base.bounds.rects.find((r) => r.minX === minX && r.maxZ === maxZ);
// a Sala do Sino (dono, 2026-12-26: "Só os dois fáceis"): o sino pendurado sobre o poço, que fica no meio e se contorna.
// As paredes sobem 3 camadas porque o sino vai até 7 m
export const TORRE_LUTA = {
  ...fightRoom(TORRE, 'torre_luta', sala(TORRE, 70.3, 10.7), { spawns: [{ x: 77, z: 0 }, { x: 87, z: 0 }], fog: 0.012, center: [82, 0, 0], fill: 0x9ad88a }),
  dressing: { doors: [{ x: 70.02, z: 0, face: Math.PI / 2, w: 3.1 }] }, // a do corredor de cabos, fechada
  shell: {
    prefix: 'OCC_sino_', layers: 2, ceiling: 0x141a14, beams: { color: 0x2a322a, every: 3.4, axis: 'z', depth: 0.45 }, trim: { color: 0x1e261e, h: 0.22 },
    // os cabos da emissora descendo do teto e correndo pelas paredes, e as lâmpadas de emergência (PROPOSTA)
    props: [
      { pipe: [82, 8.3, 0], r: 0.09, len: 2.6, axis: 'y', color: 0x3a3a34, metal: 0.7 },
      { pipe: [82, 4.6, -10.86], r: 0.1, len: 23, axis: 'x', color: 0x1e3a1e, metal: 0.2 },
      { pipe: [82, 4.9, -10.9], r: 0.06, len: 23, axis: 'x', color: 0x2a2a26, metal: 0.4 },
      { pipe: [82, 4.6, 10.86], r: 0.1, len: 23, axis: 'x', color: 0x1e3a1e, metal: 0.2 },
      { pipe: [93.86, 4.6, 0], r: 0.1, len: 21, axis: 'z', color: 0x1e3a1e, metal: 0.2 },
      ...[[75, -10.9, 1], [89, -10.9, 1], [75, 10.9, 1], [89, 10.9, 1], [93.9, -5, 0], [93.9, 5, 0], [70.1, -5, 0], [70.1, 5, 0]].map(([x, z, f]) =>
        ({ box: [x, 3.9, z], size: f ? [0.5, 0.22, 0.14] : [0.14, 0.22, 0.5], color: 0xc8ffb0, emissive: 0x8aff6a, ei: 2.5 })),
    ],
  },
};
// a Biblioteca da Escola: o meio livre entre as mesas de leitura e as estantes
export const BIBLIOTECA_LUTA = {
  ...fightRoom(ESCOLA, 'biblioteca_luta', sala(ESCOLA, 38.3, 9.8), { spawns: [{ x: 45, z: -1.5 }, { x: 55, z: -1.5 }], fog: 0.012, center: [50, 0, 0], fill: 0xffe0b0 }),
  dressing: {
    doors: [DEG.modules.biblioteca.entry.door, { x: 61.98, z: 0, face: -Math.PI / 2, w: 2.5 }], // a do corredor e a passagem secreta, fechadas
    drawers: DEG.modules.biblioteca.drawers, // o fichário
  },
  shell: {
    prefix: 'OCC_biblio_', layers: 1, lift: { rect: { minX: 39, maxX: 61, minZ: -9.4, maxZ: 9.4 }, minY: 2.7, dy: 3.2 }, // as luminárias vão ao forro
    ceiling: 0x2a2620, beams: { color: 0x3a2e22, every: 3.2, axis: 'z', depth: 0.35 }, trim: { color: 0x2e241a, h: 0.22 },
    props: [ // os quadros dos diretores no alto das paredes (PROPOSTA)
      ...portrait(44, 4.7, -10.44, 0, 1.3, 1.6), ...portrait(50, 4.8, -10.44, 0, 1.7, 2.0), ...portrait(56, 4.7, -10.44, 0, 1.3, 1.6),
      ...portrait(44, 4.7, 10.44, Math.PI, 1.3, 1.6), ...portrait(56, 4.7, 10.44, Math.PI, 1.3, 1.6),
    ],
  },
};

// VILAREJO DE TREB CIACH (A Vigília; pedido do dono, 2026-11-14: "duas versões, uma normal do vilarejo e uma dele em
// forma pós tempestade"). tools/blender/arena_treb_ciach.py; docs/REFERENCIAS-MAPAS.md §8.
// O dia do SAMHAIN, nublado e na névoa, com a grande fogueira (a chama de proteção e o símbolo do crânio de cervo).
export const TREB_CIACH = {
  id: 'treb_ciach',
  name: 'Vilarejo de Treb Ciach (Samhain)',
  glb: 'arenas/treb_ciach.glb',
  // o que é só de depois da tempestade; de dia as janelas e os nabos brilham pouco
  materials: {
    mud_trail: { hide: true },
    window_glow: { emissiveIntensity: 0.55 }, turnip_glow: { emissiveIntensity: 0.9 },
    // a chama de proteção é AMARELA; os cones parados do GLB saem e entra o fogo animado das fogueiras (dono, 2026-11-15:
    // "melhore a chama da proteção para parecer fogo mesmo, como as fogueiras que tem nos outros mapas")
    fire_flame: { hide: true },
    ghost_flower: { emissiveIntensity: 0 }, // de dia as flores do campo são brancas e não brilham
    // AV ep. 3: de dia as lamparinas das portas e os globos dos cordões brilham pouco
    protect_lamp: { emissiveIntensity: 0.6 },
    lamp_glass_blue: { emissiveIntensity: 0.4 }, lamp_glass_amber: { emissiveIntensity: 0.4 }, lamp_glass_rose: { emissiveIntensity: 0.35 },
    // o ANEL DA CHAMA DE PROTEÇÃO em volta do vilarejo: no dia do Samhain as lamparinas ainda estão APAGADAS
    ring_flame: { emissiveIntensity: 0 },
  },
  bounds: { radius: 18.5 }, // a fogueira (r ≈ 4,8) ocupa o meio: a luta é em volta dela
  spawns: [{ x: 0, z: -10.5 }, { x: 0, z: 10.5 }],
  // o DIA do Samhain (dono: "de dia, mas lembre do céu ser cinza. não dá pra ver o sol, apenas um dia todo nublado e
  // névoa por todos os lugares"): céu cinza chapado, luz difusa sem sombra dura, a névoa clara em toda parte
  sky: 0x8a8e90,
  skyGradient: [[0, '#5e6266'], [0.5, '#7e8286'], [0.82, '#9a9c9c'], [1, '#aeaeaa']],
  fog: { color: 0x949896, density: 0.026 },
  lights: [
    { type: 'hemi', sky: 0xc4c8cc, ground: 0x4a4a3e, intensity: 1.7 },
    { type: 'ambient', color: 0x8a9096, intensity: 0.45 },
    { type: 'dir', color: 0xd0d4d6, intensity: 0.7, pos: [-8, 40, -6], shadow: true, area: 28 }, // o sol escondido atrás das nuvens: de cima, fraco
    { type: 'point', color: 0xffd84a, intensity: 60, distance: 26, decay: 1.4, pos: [0, 3, 0], flicker: true }, // a chama de proteção (amarela)
  ],
  stars: null,
  // a CHAMA DE PROTEÇÃO: o fogo das fogueiras, em amarelo, largo como a grade de toras (r ≈ 2,6) e alto (≈ 5 m)
  fires: [{ pos: [0, 0.45, 0], scale: 4.2, spread: 1.0, count: 1.4, opacity: 0.26, colors: [0xd87c0c, 0xf0b020, 0xffe070, 0xe8a020] }],
  particles: [
    { color: 0xffe060, count: 90, area: 4.5, height: 10, rise: 2.2, drift: 0.5, size: 0.07, opacity: 0.9, center: [0, 1.2, 0] }, // as fagulhas
    // os SIGILOS DE ENERGIA subindo da chama como brasa (dono: "a chama de proteção é amarela e com sigilos de energia saindo como brasa")
    { color: 0xffd84a, glyphs: true, count: 40, area: 5, height: 14, rise: 1.1, drift: 0.35, size: 0.6, opacity: 0.95, center: [0, 1.4, 0] },
    { color: 0x6a6660, count: 50, area: 3, height: 20, rise: 1.2, drift: 0.8, size: 0.4, opacity: 0.25, center: [0, 6, 0] }, // a fumaça subindo
  ],
  // a NÉVOA em toda parte (AV ep. 1 5h08): baixa entre as casas, bancos grossos nas bordas, mais densa no pântano (−x)
  mist: {
    color: 0xc8ccce, count: 56, inner: 3, radius: 26, height: 1.8, size: 8, opacity: 0.24, swirl: 0.02,
    banks: [
      { at: [-26, 0], radius: 12, count: 18, y: 1, height: 4, size: 11, opacity: 0.5 },
      { at: [0, -30], radius: 14, count: 14, y: 1.5, height: 5, size: 12, opacity: 0.4 },
      { at: [30, 10], radius: 12, count: 12, y: 1, height: 4, size: 11, opacity: 0.4 },
      { at: [-14, 26], radius: 10, count: 10, y: 1, height: 4, size: 10, opacity: 0.35 },
    ],
  },
  camera: { radius: 24, maxY: 18 },
  // os ALDEÕES FANTASIADOS (mantos e palha, máscaras de bode, raízes e corvo) e duas ASSOMBRAÇÕES azuladas rodando o vilarejo entre a beira da luta
  // (r 18,5) e a frente das casas (r ≈ 24); vagam, param e voltam. Só cenário, sem colisão. PROPOSTA a disposição
  walkers: [
    { kind: 'assombracao', outfit: 'Manto', mask: 'Bode', arc: [0.2, 1.3], radius: 21.3, wobble: 0.3, speed: 0.7 },
    { kind: 'assombracao', outfit: 'Palha', mask: 'Raizes', arc: [1.7, 2.9], radius: 21.5, wobble: 0.3, speed: 0.6 },
    { kind: 'assombracao', spirit: true, arc: [3.0, 4.4], radius: 21.0, wobble: 0.4, speed: 0.45 },
    { kind: 'assombracao', outfit: 'Palha', mask: 'Corvo', arc: [4.5, 5.5], radius: 21.4, wobble: 0.3, speed: 0.75 },
    { kind: 'assombracao', spirit: true, arc: [5.6, 6.9], radius: 21.2, wobble: 0.4, speed: 0.5 },
  ],
};

// DEPOIS DA TEMPESTADE (AV ep. 2, "A Torre"; dono: "pode ser de noite, tudo fica com aquela aura azul fantasmagórica.
// a névoa ainda está por todos os lados"): tudo exala a FUMAÇA AZULADA espectral, os raios no céu, os rastros de lama
// dos Afogados vindos do pântano; a fogueira continua acesa (pedido do dono; no ep. 2 ela amanhece apagada). PROPOSTA: as janelas, as
// lanternas e os nabos com um brilho azul fraco (a aura da tempestade que ficou em tudo).
export const TREB_CIACH_TEMPESTADE = {
  ...TREB_CIACH,
  id: 'treb_ciach_tempestade',
  walkers: null, // o Outro Lado usa este mapa: sem figuras vagando no meio das ondas
  name: 'Vilarejo de Treb Ciach (Pós-Tempestade)',
  materials: {
    // a fogueira continua ACESA à noite, amarela (dono: "devia estar acesa mesmo no mapa de noite com chamas amarelas e
    // sigilos de conhecimento")
    fire_flame: { hide: true }, // o fogo animado (fires, herdado do Samhain) no lugar dos cones parados
    turnip_glow: { emissive: 0x4ad0ff, emissiveIntensity: 0.7 }, window_glow: { emissive: 0x3ab8ff, emissiveIntensity: 0.8 },
    // a AURA (print do ep. mandado pelo dono): as flores e o mato brilham em ciano, o chão com um reflexo azul
    ghost_flower: { emissiveIntensity: 2.2 }, grass_tuft: { emissive: 0x1a9ab8, emissiveIntensity: 0.55 },
    irish_grass: { emissive: 0x06303c, emissiveIntensity: 0.6 }, birch_bark: { emissive: 0x2a6a80, emissiveIntensity: 0.35 },
    // AV ep. 3: a Chama de Proteção nas lamparinas das portas continua amarela no meio do azul
    protect_lamp: { emissiveIntensity: 2.4 },
    // o ANEL DA CHAMA DE PROTEÇÃO em volta do vilarejo inteiro, ACESO (amarelo) na noite depois da tempestade
    ring_flame: { color: 0xffe8a0, emissiveIntensity: 3.2, fog: false }, // a chama fura a névoa: o anel se vê de longe
  },
  // os RAIOS da tempestade no céu (dono: "pode fazer o efeito de raios de tempestade nesse mapa de Treb Ciach à noite")
  lightning: { interval: [4, 9], distance: 110, top: 80, bottom: 18, arc: [0, Math.PI * 2], intensity: 2.6, skyOpacity: 0.35 },
  sky: 0x0e1e2a,
  skyGradient: [[0, '#02060c'], [0.5, '#081824'], [0.82, '#14303e'], [1, '#22485a']],
  fog: { color: 0x0a1a24, density: 0.028 },
  lights: [
    { type: 'hemi', sky: 0x4a8ab0, ground: 0x060e12, intensity: 0.75 },
    { type: 'ambient', color: 0x1a3a50, intensity: 0.35 },
    { type: 'dir', color: 0x8ad0ff, intensity: 0.9, pos: [16, 30, 18], shadow: true, area: 28 }, // a lua atrás da névoa azul
    { type: 'point', color: 0xffd84a, intensity: 55, distance: 24, decay: 1.5, pos: [0, 3, 0], flicker: true }, // a chama de proteção, amarela no meio do azul
  ],
  particles: [
    { color: 0x6ae0ff, count: 320, area: 40, height: 6, rise: 0.35, drift: 0.4, size: 0.12, opacity: 0.5 }, // a fumaça azulada de tudo
    { color: 0xffe060, count: 90, area: 4.5, height: 10, rise: 2.2, drift: 0.5, size: 0.07, opacity: 0.9, center: [0, 1.2, 0] }, // as fagulhas
    { color: 0xffd84a, glyphs: true, count: 40, area: 5, height: 14, rise: 1.1, drift: 0.35, size: 0.6, opacity: 0.95, center: [0, 1.4, 0] }, // os sigilos de conhecimento
  ],
  // a névoa ESPECTRAL azul que ficou depois da tempestade, por todos os lados (ep. 2: ela "permanece até certa parte do
  // pântano")
  mist: {
    color: 0x4ac0ee, count: 64, inner: 3, radius: 26, height: 2.2, size: 8, opacity: 0.2, swirl: 0.03,
    banks: [
      { at: [-26, 0], radius: 13, count: 20, y: 1, height: 5, size: 12, opacity: 0.45 },
      { at: [0, -30], radius: 14, count: 14, y: 1.5, height: 5, size: 12, opacity: 0.35 },
      { at: [30, 10], radius: 12, count: 12, y: 1, height: 4, size: 11, opacity: 0.35 },
      { at: [-14, 26], radius: 10, count: 10, y: 1, height: 4, size: 10, opacity: 0.3 },
    ],
  },
};

// ACAMPAMENTO DOS PÁSSAROS (Hexatombe, ep. 3 e 4): o abrigo da equipe Pássaros na beira do lago, depois do massacre dos
// Vampiros — a fogueira central com o caldeirão, as barracas de cada Pássaro com as cabeças nas estacas, a névoa
// espessa. De DIA: a manhã com névoa (a galeria da wiki, "Acampamento pela manhã com névoa"; HEX ep. 4, 4h14–4h23);
// a NOITE é a da lua de sangue (PASSAROS_NOITE). Referências: Referencias visuais/Mapas/acampamento-dos-passaros/.
export const PASSAROS = {
  id: 'passaros',
  name: 'Acampamento dos Pássaros (Dia)',
  glb: 'arenas/passaros.glb',
  materials: { moon_blood: { hide: true }, lantern_glow: { emissiveIntensity: 0.6 }, ember_bed: { emissiveIntensity: 1.4 } },
  bounds: { radius: 18 },
  spawns: [{ x: 0, z: -8 }, { x: 0, z: 8 }],
  sky: 0xc8a890,
  skyGradient: [[0, '#b89a86'], [0.5, '#c8a890'], [0.85, '#d8b8a0'], [1, '#c89a84']],
  fog: { color: 0xb8948a, density: 0.03 },
  lights: [
    { type: 'hemi', sky: 0xf0d8c8, ground: 0x6a3a2a, intensity: 1.5 },
    { type: 'ambient', color: 0xffe0d0, intensity: 0.35 },
    // o sol baixo da manhã atrás da névoa, difuso
    { type: 'dir', color: 0xffd8c0, intensity: 1.6, pos: [14, 22, -26], shadow: true, area: 28 },
    { type: 'point', color: 0xff8a3a, intensity: 45, distance: 18, decay: 1.5, pos: [0, 1.8, 0], flicker: true }, // a fogueira
  ],
  fires: [{ pos: [0, 0.2, 0], scale: 1.35 }],
  particles: [
    { color: 0xffa040, count: 60, area: 1.8, height: 6, rise: 1.5, drift: 0.45, size: 0.07, opacity: 0.85, center: [0, 1, 0] }, // brasas
    { color: 0x8a2a20, count: 120, area: 34, height: 4, rise: 0.02, drift: 0.5, size: 0.05, opacity: 0.35 }, // poeira avermelhada
  ],
  // a NÉVOA espessa que cobre o acampamento (wiki: "uma espessa névoa cobre todo o acampamento"), mais densa no lago
  mist: {
    color: 0xc8988a, count: 60, inner: 3, radius: 26, height: 1.6, size: 8, opacity: 0.3, swirl: 0.02,
    banks: [
      { at: [4, -40], radius: 18, count: 22, y: 1, height: 4, size: 13, opacity: 0.55 },
      { at: [-28, 4], radius: 12, count: 12, y: 1, height: 4, size: 11, opacity: 0.4 },
      { at: [28, -6], radius: 12, count: 12, y: 1, height: 4, size: 11, opacity: 0.4 },
    ],
  },
  camera: { radius: 23, maxY: 15 },
};

// o Acampamento à noite: a lua de sangue sobre o lago, a fogueira e as lanternas são a única luz, névoa vermelha
export const PASSAROS_NOITE = {
  ...PASSAROS,
  id: 'passaros_noite',
  name: 'Acampamento dos Pássaros (Noite)',
  materials: { lantern_glow: { emissiveIntensity: 3 }, ember_bed: { emissiveIntensity: 2.6 } },
  sky: 0x1a0608,
  skyGradient: [[0, '#070204'], [0.5, '#22080c'], [0.8, '#421218'], [1, '#62201c']],
  fog: { color: 0x2a0a0c, density: 0.026 },
  lights: [
    { type: 'hemi', sky: 0x9a5060, ground: 0x2a1410, intensity: 0.9 },
    { type: 'ambient', color: 0x452630, intensity: 0.45 },
    { type: 'dir', color: 0xff7a66, intensity: 1.6, pos: [-14, 30, -40], shadow: true, area: 28 }, // a lua de sangue sobre o lago
    { type: 'point', color: 0xff8a3a, intensity: 75, distance: 24, decay: 1.5, pos: [0, 1.8, 0], flicker: true }, // a fogueira
    { type: 'point', color: 0xffb060, intensity: 5, distance: 7, pos: [13.5, 0.6, 9.5], flicker: true },
    { type: 'point', color: 0xffb060, intensity: 5, distance: 7, pos: [-15, 0.6, 7.7], flicker: true },
  ],
  stars: { count: 600, radius: 170, size: 0.8 },
  mist: { ...PASSAROS.mist, color: 0x6a1a18, opacity: 0.22 },
};

// SERTÃO DO QUIBUNGO (Hexatombe, ep. 5, 2h05–2h48): o alto do morro na caatinga da Coroa de Espinhos onde Cristino,
// Jae e Labirinto armaram a emboscada para o Quibungo — a trilha de terra clara, a placa com a lamparina vermelha,
// as lamparinas em fila, os barris que explodiram e a mata seca em volta. A NOITE (lua cheia, névoa azul) é a do
// episódio; o DIA é PROPOSTA. Referências: Referencias visuais/Mapas/sertao-quibungo/.
export const SERTAO = {
  id: 'sertao',
  name: 'Sertão do Quibungo (Noite)',
  glb: 'arenas/sertao.glb',
  materials: { lantern_glow: { emissiveIntensity: 1.8 }, moon_full: { emissiveIntensity: 1.4, fog: false } },
  bounds: { radius: 18 },
  spawns: [{ x: 0, z: -8 }, { x: 0, z: 8 }],
  sky: 0x1c2448,
  skyGradient: [[0, '#0a0e22'], [0.45, '#1c2448'], [0.8, '#34407a'], [1, '#4a5490']],
  fog: { color: 0x2a3466, density: 0.019 }, // densa ao longe, mas a mata da borda (r 19–24) aparece
  lights: [
    { type: 'hemi', sky: 0x8a98e0, ground: 0x2a2430, intensity: 1.1 },
    { type: 'ambient', color: 0x4a5490, intensity: 0.45 },
    { type: 'dir', color: 0xc8d4ff, intensity: 1.5, pos: [10, 34, -60], shadow: true, area: 26 }, // a lua cheia sobre a trilha
    { type: 'point', color: 0xff4a2a, intensity: 6, distance: 6, pos: [-12.2, 2.1, -9.2], flicker: true }, // a lamparina da placa
    { type: 'point', color: 0xff6a2a, intensity: 10, distance: 9, pos: [9.5, 0.6, -4.2], flicker: true }, // o amontoado ao pé dos barris
    { type: 'point', color: 0xff8a3a, intensity: 30, distance: 16, decay: 1.5, pos: [-3.5, 1.0, -27], flicker: true }, // a trilha de fogo
  ],
  // a trilha de fogo descendo o morro (as lamparinas que o tiro do Cristino acendeu)
  fires: [{ pos: [-4.62, -0.1, -22], scale: 0.7 }, { pos: [-2.06, -1.0, -28], scale: 0.6 }, { pos: [-4.59, -2.35, -34], scale: 0.55 }, { pos: [-1.19, -2.9, -40], scale: 0.5 }],
  particles: [
    { color: 0xffa040, count: 30, area: 8, height: 5, rise: 1.2, drift: 0.5, size: 0.06, opacity: 0.8, center: [-3, -1, -30] }, // brasas da trilha
    { color: 0xb8c4ff, count: 90, area: 34, height: 4, rise: 0.02, drift: 0.4, size: 0.04, opacity: 0.25 }, // poeira ao luar
  ],
  // a NÉVOA azul densa da mata (todos os prints)
  mist: {
    color: 0x6a78c0, count: 60, inner: 4, radius: 28, height: 1.6, size: 8, opacity: 0.26, swirl: 0.02,
    banks: [
      { at: [0, -40], radius: 18, count: 18, y: -4, height: 5, size: 13, opacity: 0.45 },
      { at: [-30, -10], radius: 12, count: 12, y: -2, height: 4, size: 11, opacity: 0.35 },
      { at: [28, 12], radius: 12, count: 12, y: -2, height: 4, size: 11, opacity: 0.35 },
    ],
  },
  stars: { count: 400, radius: 170, size: 0.7 },
  camera: { radius: 23, maxY: 15 },
};

// o sertão de dia (PROPOSTA): a caatinga seca sob o sol forte, céu claro e poeira; sem lua, sem fogo
export const SERTAO_DIA = {
  ...SERTAO,
  id: 'sertao_dia',
  name: 'Sertão do Quibungo (Dia)',
  materials: { moon_full: { hide: true }, lantern_glow: { emissiveIntensity: 0.5 } },
  sky: 0xd8c8a8,
  skyGradient: [[0, '#8ab0d8'], [0.5, '#b8cce0'], [0.85, '#e0d4b8'], [1, '#e8c898']],
  fog: { color: 0xd8c4a0, density: 0.014 },
  lights: [
    { type: 'hemi', sky: 0xfff0d8, ground: 0x7a5a3a, intensity: 1.6 },
    { type: 'ambient', color: 0xfff0e0, intensity: 0.35 },
    { type: 'dir', color: 0xfff0d0, intensity: 2.6, pos: [18, 40, 12], shadow: true, area: 26 }, // o sol a pino
  ],
  fires: [],
  particles: [{ color: 0xc8a878, count: 120, area: 34, height: 3, rise: 0.02, drift: 0.7, size: 0.05, opacity: 0.35 }], // poeira
  mist: { ...SERTAO.mist, color: 0xe0cca8, opacity: 0.12 },
  stars: null,
};

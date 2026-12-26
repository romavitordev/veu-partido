// ECO POR CENÁRIO (seção 10 do GUIA_TECNOLOGIAS_GAME_DEV.txt): quanto tempo o som fica soando (time, em s) e quanto do
// eco se mistura (wet, 0..1). damp escurece a cauda (pedra e madeira abafam o agudo). O eco é gerado na hora
// (ruído com queda exponencial — AudioManager.setAcoustics), sem arquivo baixado.
// Lugares fechados ecoam mais; ao ar livre quase nada (só as muralhas e casas devolvem um pouco).
const OUTDOOR = { time: 0.6, wet: 0.07, damp: 0.5 };

export const ACOUSTICS = {
  // fechados
  igreja: { time: 3.2, wet: 0.3, damp: 0.35 }, // nave de pedra
  igreja_dia: { time: 3.2, wet: 0.3, damp: 0.35 },
  mansao: { time: 1.6, wet: 0.22, damp: 0.55 }, // quartos de madeira, cortinas
  mansao_luta: { time: 1.6, wet: 0.22, damp: 0.55 },
  escola: { time: 1.4, wet: 0.24, damp: 0.4 }, // corredores e o bunker de concreto
  escola_luta: { time: 1.4, wet: 0.26, damp: 0.35 },
  biblioteca_luta: { time: 1.1, wet: 0.18, damp: 0.6 }, // os livros comem o eco
  torre_luta: { time: 2.2, wet: 0.24, damp: 0.25 },
  torre: { time: 2.2, wet: 0.24, damp: 0.25 }, // a torre de metal e concreto
  suvaco: { time: 0.9, wet: 0.16, damp: 0.6 }, // bar pequeno, cheio de gente e madeira
  circo: { time: 1.1, wet: 0.12, damp: 0.6 }, // a lona
  circo_noite: { time: 1.1, wet: 0.12, damp: 0.6 },
  // cercados (muros, plateia)
  coliseu: { time: 1.4, wet: 0.13, damp: 0.4 },
  palco: { time: 1.6, wet: 0.15, damp: 0.4 },
  orfanato: { time: 0.9, wet: 0.09, damp: 0.5 }, // o pátio na frente do casarão
  orfanato_noite: { time: 0.9, wet: 0.09, damp: 0.5 },
  // ao ar livre
  santo_berco: OUTDOOR,
  santo_berco_noite: { time: 0.8, wet: 0.08, damp: 0.55 }, // a névoa abafa e prolonga
  santo_berco_campo: OUTDOOR, // o vilarejo aberto
  santo_berco_caverna: { time: 2.4, wet: 0.24, damp: 0.4 }, // rocha alta e funda: o eco do coração
  santo_berco_campo_noite: { time: 0.8, wet: 0.08, damp: 0.55 }, // a névoa abafa e prolonga (como a Noite da praça)
  tipora: OUTDOOR,
  treb_ciach: OUTDOOR,
  treb_ciach_tempestade: OUTDOOR,
  ferro_velho: { time: 0.8, wet: 0.09, damp: 0.3 }, // fundo de cânion, sucata de metal
  ferro_velho_dia: { time: 0.8, wet: 0.09, damp: 0.3 },
  acampamento: { time: 0.5, wet: 0.05, damp: 0.6 },
  passaros: { time: 0.5, wet: 0.05, damp: 0.6 },
  passaros_noite: { time: 0.5, wet: 0.05, damp: 0.6 },
  // a mata fechada: folha e tronco seguram o agudo; o quartinho do bar é madeira e lata (pve/florestaPatio.js liga lá dentro)
  floresta_aranhas: { time: 0.7, wet: 0.08, damp: 0.75 },
  floresta_bar: { time: 0.45, wet: 0.24, damp: 0.5 },
  // lugares dentro de uma fase (pve/eco.js liga quando o jogador entra)
  minas: { time: 1.9, wet: 0.22, damp: 0.45 }, // galeria estreita de pedra e madeira
  bunker: { time: 1.3, wet: 0.26, damp: 0.3 }, // concreto e metal
  labirinto: { time: 0.35, wet: 0.05, damp: 0.85 }, // as sebes engolem o som: silêncio de corredor
  hotel: { time: 1.0, wet: 0.17, damp: 0.6 }, // tapete e madeira
  casa: { time: 0.5, wet: 0.13, damp: 0.6 }, // taverna, ferraria e as outras casas
  sertao: OUTDOOR,
  sertao_dia: OUTDOOR,
};

export const acousticsFor = (arenaId) => ACOUSTICS[arenaId] || OUTDOOR;

// SOM 3D: de onde o som vem em relação à câmera. Devolve { pan -1..1, gain 0..1 } — barato (StereoPanner, sem HRTF),
// para a luta continuar clara: o lado conta, a distância só abafa quem está longe (Outro Lado, monstros fora da tela).
// ABAFADO: `lp` é o corte do agudo em Hz. De longe o ar come o agudo e sobra o eco; atrás da câmera
// perde um pouco; do outro lado de uma parede (audio.paredes, quem tem é o cenário) sobra só o grave.
export const SPATIAL = { panMax: 0.8, near: 12, minGain: 0.35, claro: 18000, longe: 2400, some: 45, costas: 5200, parede: 850, atrasDaParede: 0.62 };

// a linha reta de a até b cruza uma destas caixas { minX, maxX, minZ, maxZ, h }? (visto de cima; caixa baixa não abafa)
export function parede(a, b, caixas) {
  const dx = b.x - a.x, dz = b.z - a.z;
  for (const c of caixas) {
    if ((c.h ?? 9) < 2) continue;
    let t0 = 0, t1 = 1;
    for (const [p, d, lo, hi] of [[a.x, dx, c.minX, c.maxX], [a.z, dz, c.minZ, c.maxZ]]) {
      if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) t0 = 2; continue; }
      const u = (lo - p) / d, v = (hi - p) / d;
      t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
    }
    if (t0 <= t1) return true;
  }
  return false;
}

export function spatialize(cam, pos, muros = null) {
  if (!cam || !pos || !cam.matrixWorldInverse) return null;
  const e = cam.matrixWorldInverse.elements, py = pos.y ?? 1; // um ponto do mapa sem altura também vale
  const x = e[0] * pos.x + e[4] * py + e[8] * pos.z + e[12];
  const y = e[1] * pos.x + e[5] * py + e[9] * pos.z + e[13];
  const z = e[2] * pos.x + e[6] * py + e[10] * pos.z + e[14];
  const dist = Math.hypot(x, y, z);
  const ahead = Math.max(3, -z); // a câmera olha para -z; perto dela o lado vale menos
  const pan = Math.max(-SPATIAL.panMax, Math.min(SPATIAL.panMax, (x / ahead) * 0.9));
  let gain = dist <= SPATIAL.near ? 1 : Math.max(SPATIAL.minGain, SPATIAL.near / dist);
  const far = Math.min(1, Math.max(0, (dist - SPATIAL.near) / (SPATIAL.some - SPATIAL.near)));
  let lp = SPATIAL.claro * (SPATIAL.longe / SPATIAL.claro) ** far; // em oitavas, como o ouvido percebe
  if (z > 1.5) lp = Math.min(lp, SPATIAL.costas);
  if (muros?.caixas && parede(muros.de?.() || cam.position, pos, muros.caixas)) { lp = Math.min(lp, SPATIAL.parede); gain *= SPATIAL.atrasDaParede; }
  return { pan, gain, lp, far };
}

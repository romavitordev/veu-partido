// Configuração central da Noite na Fazenda (Ato 1).
// Mantém os valores atuais; mudanças de posição devem aguardar conferência visual/navegável.
// Consulte docs/CLAUDE-HANDOFF-SANTO-BERCO.md antes de escolher um novo pasto.
export const FARM = {
  // Posições atuais no mapa aberto. A posição da Jennifer é provisória: o espaço em volta está apertado.
  cow: { x: -9, z: -17.6, yaw: 0.35, radius: 1.4 },
  fazendeira: { x: -5.4, z: -19.6 },
  layoutReview: { status: 'needs-gameplay-review', cowClearance: null },

  hp: { easy: 1250, normal: 950, hard: 900, superhard: 850, annihilation: 800 },
  calm: 22,
  calmRange: 2.6,
  safeRange: 4,
  rest: 0.12,
  preyChance: 0.5,
  spawns: [[-14.5, -25.5], [-3.5, -26], [-18, -26.2], [1.5, -27], [2.5, -18.5], [-18.5, -13], [-27, -12], [-1, -26.5]],
  spawnAway: 6,
  grumble: ['QUEM QUE IRRITOU A MINHA VACA?!', 'LARGA A PEQUENINA!', 'ELES ESTÃO NA JENNIFER!'],

  // Props, indicador de vida e câmera ficam neste mesmo layout para uma futura troca de pasto coerente.
  stake: { forward: 2.6, height: 0.65, radiusTop: 0.09, radiusBottom: 0.11, length: 1.3 },
  chain: { neckForward: 1.5, neckHeight: 1.35, stakeTop: 1.0, segments: 7, sag: 0.35, linkRadius: 0.05, tubeRadius: 0.016 },
  healthRing: { inner: 2.0, outer: 2.2, segments: 48, y: 0.05, backY: 0.04 },
  camera: {
    talk: { distance: 3.4, height: 1.75, lookHeight: 1.35, fov: 45, defaultPlayerOffset: 1.6 },
    intro: {
      cow: { duration: 2.4, fov: 46, start: [7, 3.4, 8], travel: [-2, -0.8, -2], look: [1.5, 1.4, -0.5] },
      fazendeira: { duration: 1.8, fov: 40, start: [0.9, 2.0, 3.6], travel: [-0.3, 0, -0.5], look: [-0.3, 1.7, 0] },
    },
  },
};

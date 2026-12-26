// LABIRINTO: os golpes da Antena (2026-12-26). Chamado no fim de clips.js. O `grip` gira a Antena DENTRO da mão (Animator.updateGrip):
// ângulo da parabólica ≈ (−ombro.x − cotovelo.x) + 1,08 − grip, onde 0 = para baixo, π/2 = para a frente, π = para cima; a ponta de
// ferro aponta sempre para o lado contrário.
//   lab_carrega   a Antena deitada debaixo do braço, a parabólica no alvo, o corpo encolhendo enquanto ela enche
//   lab_dispara   o empurrão e o coice: o tronco vai para trás e a haste sobe
//   lab_prato     a mão no quadril, a haste na diagonal e a parabólica na frente do rosto
//   lab_haste     a parabólica vai para trás e a ponta de ferro sobe por baixo, no queixo de quem bateu
//   lab_desenha   curvado, risca um círculo no chão com a ponta de ferro
//   lab_estica    puxa o arame da haste como a corda de um arco e lança
//   lab_puxa      calcanhar no chão, o corpo inteiro para trás
//   lab_crava_ar  no ar, as duas mãos em cima, o ferro para baixo
//   lab_crava     ajoelhado, o ferro enterrado e a parabólica no alto
export function addLabirintoClips(CLIPS, k) {
  const G = { h: -0.12, hip: [0, -0.7, 0], sp: [0.1, 0.6, 0], hd: [0, -0.6, 0], sR: [-0.4, 0.3, -0.2], eR: [-1.2, 0, 0], sL: [-1.3, -0.4, 0.1], eL: [-0.3, 0, 0], lL: [-0.4, 0, 0.18], kL: [0.5, 0, 0], lR: [0.4, 0, -0.12], kR: [0.35, 0, 0] };
  const MIRA = { ...G, h: -0.18, hip: [0, -0.55, 0], sp: [0.18, 0.25, 0], hd: [0, 0.2, 0], sR: [0.35, 0, -0.2], eR: [-1.5, 0, 0], sL: [-1.15, -0.45, 0.05], eL: [-0.65, 0, 0], lL: [-0.7, 0, 0.16], kL: [0.75, 0, 0], lR: [0.45, 0, -0.14], kR: [0.45, 0, 0] };
  const CHEIO = { ...MIRA, h: -0.3, sp: [0.02, 0.05, 0], hd: [0.08, 0.3, 0], sR: [0.6, 0, -0.25], eR: [-1.75, 0, 0], lL: [-0.95, 0, 0.18], kL: [1.05, 0, 0], kR: [0.9, 0, 0] };
  const SOLTA = { ...MIRA, h: -0.2, sp: [0.3, 0.45, 0], hd: [-0.15, -0.1, 0], sR: [-0.95, 0, -0.1], eR: [-0.5, 0, 0], lL: [-1.0, 0, 0.12], kL: [0.9, 0, 0], kR: [0.1, 0, 0] };
  const COICE = { ...MIRA, h: -0.16, hip: [0, -0.35, 0], sp: [-0.45, 0.1, 0], hd: [0.3, 0.1, 0], sR: [-1.7, 0, -0.35], eR: [-1.1, 0, 0], sL: [-1.9, -0.2, 0.3], eL: [-0.7, 0, 0], lL: [-0.95, 0, 0.14], kL: [0.35, 0, 0], lR: [0.35, 0, -0.16], kR: [0.95, 0, 0] };
  const PRATO = { ...G, h: -0.24, hip: [0, -0.45, 0], sp: [0.14, 0.2, 0], hd: [0.02, 0.2, 0], sR: [0.45, 0.2, -0.3], eR: [-1.35, 0, 0], sL: [-1.2, -0.55, 0], eL: [-0.95, 0, 0], lL: [-0.75, 0, 0.22], kL: [0.95, 0, 0], lR: [0.45, 0, -0.22], kR: [0.75, 0, 0] };
  const ENCOLHE = { ...PRATO, h: -0.34, hip: [0, -0.75, 0], sp: [0.24, -0.25, 0], hd: [-0.05, 0.75, 0], sR: [0.55, 0, -0.4], eR: [-1.5, 0, 0], kL: [1.15, 0, 0], kR: [1.0, 0, 0] };
  const SOBE = { ...PRATO, h: -0.12, hip: [0, 0, 0], sp: [0.12, 0.4, 0], hd: [0, -0.3, 0], sR: [-1.25, 0, -0.05], eR: [-0.25, 0, 0], sL: [-0.5, 0, 0.5], eL: [-1.2, 0, 0], lL: [-1.0, 0, 0.12], kL: [0.8, 0, 0], lR: [0.6, 0, -0.12], kR: [0.15, 0, 0] };
  const PASSA = { ...SOBE, h: -0.06, sp: [-0.2, 0.55, 0], sR: [-2.0, 0, -0.1], eR: [-0.35, 0, 0] };
  const RISCA = (y, z) => ({ ...G, h: -0.3, hip: [0, -0.1, 0], sp: [0.55, y * 0.6, 0], hd: [0.1, -y * 0.4, 0], sR: [-0.75, y, z], eR: [-0.3, 0, 0], sL: [0.2, 0, 0.5], eL: [-0.7, 0, 0], lL: [-0.9, 0, 0.2], kL: [1.15, 0, 0], lR: [0.35, 0, -0.2], kR: [1.0, 0, 0] });
  const PEGA = { ...MIRA, sp: [0.12, 0.35, 0], sR: [-1.4, 0, -0.1], eR: [-0.3, 0, 0], sL: [-1.45, -0.55, 0], eL: [-0.35, 0, 0] };
  const ARCO = { ...PEGA, h: -0.24, hip: [0, -0.75, 0], sp: [0, -0.35, 0], hd: [0, 0.75, 0], sR: [-1.5, 0.35, -0.1], eR: [-0.1, 0, 0], sL: [-1.15, 0.35, 0.95], eL: [-2.2, 0, 0] };
  const LANCA = { ...PEGA, h: -0.2, hip: [0, 0.05, 0], sp: [0.38, 0.4, 0], hd: [-0.2, -0.3, 0], sR: [-1.75, 0, -0.05], eR: [-0.05, 0, 0], sL: [-0.7, 0, 1.0], eL: [-0.35, 0, 0], lL: [-1.05, 0, 0.12], kL: [0.95, 0, 0] };
  const PUXA = { ...PEGA, h: -0.34, hip: [0, -0.9, 0], sp: [-0.3, -0.35, 0], hd: [0.25, 0.9, 0], sR: [0.35, 0, -0.35], eR: [-1.6, 0, 0], sL: [-0.2, 0, 0.35], eL: [-1.9, 0, 0], lL: [-1.15, 0, 0.14], kL: [0.35, 0, 0], lR: [0.25, 0, -0.2], kR: [1.4, 0, 0] };
  const NOAR = { h: 0, hip: [0, 0, 0], sp: [-0.3, 0, 0], hd: [0.35, 0, 0], sR: [-2.35, 0, -0.1], eR: [-0.9, 0, 0], sL: [-2.25, -0.3, 0.05], eL: [-0.95, 0, 0], lL: [-1.15, 0, 0.12], kL: [1.7, 0, 0], lR: [-0.35, 0, -0.12], kR: [1.6, 0, 0] };
  const CRAVA = { h: -0.5, hip: [0, 0.1, 0], sp: [0.5, 0, 0], hd: [-0.1, 0, 0], sR: [-1.2, 0, -0.1], eR: [-0.8, 0, 0], sL: [-1.2, -0.4, 0], eL: [-0.85, 0, 0], lL: [-1.5, 0, 0.16], kL: [1.7, 0, 0], lR: [0.15, 0, -0.1], kR: [1.85, 0, 0] };
  const TREME = { ...CRAVA, h: -0.54, sp: [0.58, 0.04, 0], hd: [0.05, 0, 0] };
  Object.assign(CLIPS, {
    lab_carrega: { dur: 0.9, keys: [k(0, G), k(0.22, MIRA), k(0.6, { ...CHEIO, h: -0.25 }), k(1, CHEIO)], grip: [[0, 0], [0.22, 0.45], [1, 0.45]] },
    lab_dispara: { dur: 0.52, keys: [k(0, CHEIO), k(0.18, SOLTA), k(0.36, COICE), k(0.6, { ...COICE, sp: [-0.3, 0.15, 0] }), k(1, G)], grip: [[0, 0.45], [0.18, 0.95], [0.36, 1.45], [0.6, 1.3], [1, 0]] },
    lab_prato: { dur: 0.9, keys: [k(0, G), k(0.12, PRATO), k(0.35, { ...PRATO, h: -0.27, sp: [0.18, 0.17, 0] }), k(0.62, PRATO), k(1, G)], grip: [[0, 0], [0.12, -0.32], [0.62, -0.32], [1, 0]] },
    lab_haste: { dur: 0.55, keys: [k(0, PRATO), k(0.18, ENCOLHE), k(0.36, SOBE), k(0.52, PASSA), k(0.7, PASSA), k(1, G)], grip: [[0, -0.32], [0.18, -0.6], [0.36, -2.05], [0.52, -1.9], [0.7, -1.9], [1, 0]] },
    lab_desenha: { dur: 0.7, keys: [k(0, G), k(0.2, RISCA(-0.45, -0.15)), k(0.38, RISCA(0.1, -0.35)), k(0.56, RISCA(0.5, -0.05)), k(0.74, RISCA(0, 0.05)), k(1, G)], grip: [[0, 0], [0.2, -1.5], [0.74, -1.5], [1, 0]] },
    lab_estica: { dur: 0.64, keys: [k(0, G), k(0.18, PEGA), k(0.5, ARCO), k(0.66, LANCA), k(1, LANCA)], grip: [[0, 0], [0.18, 1.2], [0.5, 1.1], [0.66, 1.3], [1, 1.3]] },
    lab_puxa: { dur: 0.5, keys: [k(0, LANCA), k(0.3, PUXA), k(0.65, PUXA), k(1, G)], grip: [[0, 1.3], [0.3, 0.6], [0.65, 0.6], [1, 0]] },
    lab_crava_ar: { dur: 0.3, keys: [k(0, G), k(0.5, NOAR), k(1, { ...NOAR, sp: [-0.38, 0, 0], sR: [-2.55, 0, -0.1] })], grip: [[0, 0], [0.5, 1.2], [1, 1.35]] },
    lab_crava: { dur: 0.62, keys: [k(0, CRAVA), k(0.12, TREME), k(0.24, CRAVA), k(0.36, TREME), k(0.6, CRAVA), k(1, G)], grip: [[0, -0.75], [0.6, -0.75], [1, 0]] },
  });
}

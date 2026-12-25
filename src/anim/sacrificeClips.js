// Animações dos SACRIFÍCIOS do Hexatombe (2026-12-12): o Caíto e o Damir de Hexatombe. Chamado no fim de clips.js.
// Convenções de clips.js: ombro x < 0 vai à frente, z abre para o lado (esq. +, dir. −), cotovelo x < 0 dobra, perna
// x < 0 vai à frente, joelho x > 0 dobra, tronco x > 0 inclina para a frente, h = altura do quadril.
const EASY = { lL: [-0.1, 0, 0.1], kL: [0.12, 0, 0], lR: [0.12, 0, -0.12], kR: [0.1, 0, 0] };

export function addSacrificeClips(CLIPS, k) {
  // CAÍTO parado: largado e desinteressado (a postura arrogante da wiki) — o peso numa perna, ombros caídos, o revólver
  // pendurado na mão direita, a cabeça inclinada olhando de lado
  const CAI = { h: -0.04, hip: [0, -0.2, 0.06], sp: [0.12, 0.15, -0.05], hd: [0.1, -0.25, 0.12], sR: [-0.25, 0, -0.12], eR: [-0.35, 0, 0], sL: [0.08, 0, 0.12], eL: [-0.2, 0, 0], lL: [-0.06, 0, 0.14], kL: [0.22, 0, 0], lR: [0.1, 0, -0.08], kR: [0.04, 0, 0] };
  // o revólver na própria têmpora (a Exigência e o começo do especial): braço direito erguido de lado, cotovelo fechado
  const HEAD = { h: -0.03, hip: [0, -0.1, 0], sp: [0.02, 0.1, -0.08], hd: [-0.05, 0.15, -0.22], sR: [-0.5, 0.3, -1.55], eR: [-2.35, 0, 0], sL: [-0.2, 0, 0.5], eL: [-0.5, 0, 0], ...EASY };
  // encolhido dentro do Globo da Morte: agachado, os braços cobrindo a cabeça (o covarde da guerra de intenções)
  const COWER = { h: -0.42, hip: [0, 0, 0], sp: [0.6, 0, 0], hd: [0.45, 0, 0], sL: [-2.3, 0, 0.35], eL: [-1.9, 0, 0], sR: [-2.3, 0, -0.35], eR: [-1.9, 0, 0], lL: [-1.3, 0, 0.18], kL: [2.0, 0, 0], lR: [-1.1, 0, -0.18], kR: [1.9, 0, 0] };
  // DAMIR (Hexatombe) parado: curvado e cansado, apoiado na bengala com a direita, a mão esquerda enfaixada no peito
  // sobre a ferida do estigma
  const DMH = { h: -0.06, hip: [0, -0.15, 0], sp: [0.22, 0.12, 0], hd: [0.2, -0.12, 0.05], sR: [-0.45, 0, -0.18], eR: [-0.55, 0, 0], sL: [-0.5, 0.2, 0.08], eL: [-1.9, 0, 0], lL: [-0.08, 0, 0.12], kL: [0.25, 0, 0], lR: [0.12, 0, -0.1], kR: [0.2, 0, 0] };
  // dentro da Dama da Culpa: de pé, braços cruzados apertando o peito, a cabeça baixa (preso e esperando)
  const CROSS = { h: -0.02, hip: [0, 0, 0], sp: [0.08, 0, 0], hd: [0.4, 0, 0], sL: [-0.75, -0.7, 0.1], eL: [-2.0, 0, 0], sR: [-0.75, 0.7, -0.1], eR: [-2.0, 0, 0], ...EASY };
  // NANDO parado: queixo para cima, a mão esquerda no bolso e a direita solta, quase de costas para a luta
  const NAN = { h: -0.02, hip: [0, 0.25, 0.05], sp: [-0.1, -0.12, 0.04], hd: [-0.2, -0.1, 0.08], sR: [-0.15, 0, -0.2], eR: [-0.45, 0, 0], sL: [0.22, 0, 0.3], eL: [-0.95, 0, 0], lL: [-0.05, 0, 0.12], kL: [0.06, 0, 0], lR: [0.1, 0, -0.14], kR: [0.16, 0, 0] };
  // "bate aqui": o tronco para a frente, o rosto virado de lado e o dedo na própria bochecha
  const BATE = { ...NAN, hip: [0, 0, 0], sp: [0.34, 0.25, 0.05], hd: [-0.1, 0.5, 0.22], sR: [-1.55, 0.5, -0.25], eR: [-2.3, 0, 0], sL: [0.45, 0, 0.35], eL: [-0.7, 0, 0] };
  const FONE = { ...NAN, sp: [0.06, 0, 0], hd: [0.38, 0.12, 0], sL: [-0.95, -0.35, 0.15], eL: [-1.7, 0, 0] };
  const VEM = { ...NAN, sp: [-0.14, 0.15, 0], hd: [-0.24, 0, 0.12], sR: [-1.35, 0, -0.35], eR: [-0.5, 0, 0], sL: [-1.25, 0, 0.5], eL: [-0.55, 0, 0] };
  const passo = (s) => ({ ...NAN, hip: [0, 0.12 * s, 0], sp: [-0.08, -0.1 * s, 0], hd: [-0.12, 0, 0], lL: [-0.42 * s, 0, 0.05], kL: [s > 0 ? 0.12 : 0.5, 0, 0], lR: [0.42 * s, 0, -0.05], kR: [s > 0 ? 0.5 : 0.12, 0, 0], sR: [-0.35 * s, 0, -0.16] });
  Object.assign(CLIPS, {
    idle_nando: { dur: 3.2, loop: true, keys: [k(0, NAN), k(0.45, { ...NAN, h: -0.03, sp: [-0.13, -0.05, 0.02], hd: [-0.14, 0.3, 0.02] }), k(0.7, { ...NAN, hd: [-0.16, 0.26, 0] }), k(1, NAN)] },
    nando_bate: { dur: 0.3, keys: [k(0, NAN), k(0.6, BATE), k(1, { ...BATE, hd: [-0.14, 0.55, 0.26] })] },
    nando_celular: { dur: 0.45, keys: [k(0, NAN), k(0.35, FONE), k(0.7, { ...FONE, eL: [-1.85, 0, 0] }), k(1, FONE)] },
    nando_chama: { dur: 0.6, keys: [k(0, NAN), k(0.35, VEM), k(0.6, { ...VEM, eR: [-1.3, 0, 0], eL: [-1.3, 0, 0] }), k(0.8, VEM), k(1, { ...VEM, eR: [-1.2, 0, 0], eL: [-1.2, 0, 0] })] },
    nando_anda: { dur: 1.05, loop: true, keys: [k(0, passo(1)), k(0.5, passo(-1)), k(1, passo(1))] },
    idle_caito: { dur: 2.6, loop: true, keys: [k(0, CAI), k(0.5, { ...CAI, h: -0.05, sp: [0.14, 0.12, -0.06], hd: [0.08, -0.3, 0.14] }), k(1, CAI)] },
    gun_head: { dur: 0.7, keys: [k(0, { ...CAI }), k(0.35, HEAD), k(1, { ...HEAD, hd: [-0.08, 0.2, -0.26] })] },
    cower: { dur: 0.5, keys: [k(0, CAI), k(0.4, COWER), k(1, { ...COWER, h: -0.44, hd: [0.5, 0.05, 0] })] },
    idle_damir_hex: { dur: 3.0, loop: true, keys: [k(0, DMH), k(0.5, { ...DMH, h: -0.075, sp: [0.26, 0.1, 0], hd: [0.24, -0.1, 0.05] }), k(1, DMH)] },
    cross_arms: { dur: 0.5, keys: [k(0, DMH), k(0.45, CROSS), k(1, { ...CROSS, hd: [0.45, 0.05, 0] })] },
  });
}

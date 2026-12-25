// AARON (Ordo Realitas): pouco movimento e nenhum gesto sobrando. Chamado no fim de clips.js (convenções de sacrificeClips.js).
//   idle_aaron     parado de verdade: a mão esquerda na bandoleira, a direita solta; só a cabeça varre, devagar
//   aaron_shh      o dedo na frente da máscara
//   aaron_sinal    o "oi" em Libras, na altura do peito (o que ele troca com o Arthur)
//   aaron_gancho   lança o gancho para cima com a esquerda
//   aaron_pendura  preso no cabo pela esquerda, os joelhos juntos, o rifle na direita apontado para baixo (anim/aim.js)
//   aaron_voa      a travessia no cabo
//   aaron_estica   ajoelha e finca a estaca do cabo
//   aaron_cotovelo o cotovelo curto do combo
//   vic_aaron      já de lado, indo embora: uma olhada por cima do ombro
export function addAaronClips(CLIPS, k) {
  const P = { h: -0.015, hip: [0, 0.14, 0], sp: [0.03, -0.08, 0], hd: [0.06, -0.06, 0], sL: [0.02, -0.68, 0.06], eL: [-2.1, 0, 0], sR: [0.06, 0, -0.14], eR: [-0.22, 0, 0], lL: [-0.08, 0, 0.12], kL: [0.08, 0, 0], lR: [0.1, 0, -0.13], kR: [0.1, 0, 0] };
  const SHH = { ...P, sp: [0.1, 0.06, 0], hd: [0.12, 0, 0], sR: [-1.12, 0.8, -0.4], eR: [-2.0, 0, 0] };
  const OI = { ...P, sp: [0.02, 0.05, 0], hd: [0.08, 0.05, 0], sR: [-0.72, 0.18, -0.28], eR: [-2.0, 0, 0] };
  const JOGA = { ...P, h: -0.08, sp: [-0.2, 0.25, 0], hd: [-0.5, 0, 0], sL: [-3.0, 0, 0.12], eL: [-0.08, 0, 0], sR: [0.25, 0, -0.3], eR: [-0.5, 0, 0], kL: [0.35, 0, 0], kR: [0.3, 0, 0] };
  const ARMA = { ...JOGA, h: -0.16, sp: [0.18, -0.2, 0], hd: [-0.3, 0, 0], sL: [0.5, 0, 0.35], eL: [-1.1, 0, 0], kL: [0.6, 0, 0], kR: [0.55, 0, 0] };
  const PEN = { h: 0, hip: [0.12, 0.2, 0.05], sp: [0.2, 0.28, 0.04], hd: [0.32, -0.2, 0.05], sL: [-3.02, 0, 0.06], eL: [-0.16, 0, 0], sR: [-1.2, 0.3, 0], eR: [-0.7, 0, 0], lL: [-0.95, 0, 0.06], kL: [1.5, 0, 0], lR: [-0.5, 0, -0.06], kR: [1.35, 0, 0] };
  const VOA = { ...PEN, hip: [0.4, 0, 0], sp: [0.15, 0, 0], hd: [-0.1, 0, 0], sR: [0.5, 0, -0.5], eR: [-0.6, 0, 0], lL: [-0.3, 0, 0.08], kL: [0.7, 0, 0], lR: [0.35, 0, -0.08], kR: [0.95, 0, 0] };
  const FINCA = { h: -0.5, hip: [0, 0.15, 0], sp: [0.62, 0.1, 0], hd: [-0.2, 0, 0], sL: [-1.35, 0, 0.3], eL: [-0.35, 0, 0], sR: [-1.35, 0, -0.3], eR: [-0.35, 0, 0], lL: [-1.5, 0, 0.12], kL: [1.7, 0, 0], lR: [0.15, 0, -0.08], kR: [1.85, 0, 0] };
  const VIC = { ...P, hip: [0, 0.75, 0], sp: [0.04, 0.1, 0], hd: [0.08, -0.85, 0] };
  Object.assign(CLIPS, {
    aaron_cotovelo: { dur: 0.32, keys: [k(0, P), k(0.28, { ...P, h: -0.05, sp: [0.05, -0.65, 0], sR: [-0.75, 0, -0.85], eR: [-2.2, 0, 0] }), k(0.55, { ...P, h: -0.08, hip: [0, 0.35, 0], sp: [0.14, 0.75, 0], sR: [-1.5, 0.55, -0.25], eR: [-2.35, 0, 0], sL: [-0.7, 0.2, 0.2], eL: [-1.9, 0, 0] }), k(1, P)] },
    idle_aaron: { dur: 5.2, loop: true, keys: [k(0, P), k(0.3, { ...P, h: -0.02, hd: [0.06, -0.3, 0] }), k(0.55, { ...P, hd: [0.06, -0.3, 0] }), k(0.8, { ...P, h: -0.02, hd: [0.05, 0.18, 0] }), k(1, P)] },
    aaron_shh: { dur: 0.7, keys: [k(0, P), k(0.45, SHH), k(1, { ...SHH, hd: [0.15, 0.04, 0] })] },
    aaron_sinal: { dur: 0.9, keys: [k(0, P), k(0.25, OI), k(0.5, { ...OI, eR: [-1.7, 0, 0], sR: [-0.72, 0.05, -0.36] }), k(0.75, OI), k(1, OI)] },
    aaron_gancho: { dur: 0.3, keys: [k(0, P), k(0.35, ARMA), k(0.75, JOGA), k(1, JOGA)] },
    aaron_pendura: { dur: 1.2, loop: true, keys: [k(0, PEN), k(0.5, { ...PEN, hip: [0.12, 0.26, 0.09] }), k(1, PEN)] },
    aaron_voa: { dur: 0.6, keys: [k(0, PEN), k(0.3, VOA), k(0.8, VOA), k(1, { ...PEN, sp: [0.3, 0, 0] })] },
    aaron_estica: { dur: 0.6, keys: [k(0, P), k(0.4, FINCA), k(0.7, { ...FINCA, sp: [0.7, -0.15, 0] }), k(1, FINCA)] },
    vic_aaron: { dur: 4.4, loop: true, keys: [k(0, VIC), k(0.4, { ...VIC, h: -0.02 }), k(0.55, { ...VIC, hd: [0.02, -0.5, 0] }), k(0.85, { ...VIC, hd: [0.02, -0.5, 0] }), k(1, VIC)] },
  });
}

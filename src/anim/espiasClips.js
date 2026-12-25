// AS TRÊS ESPIÃS (Ordo Realitas) e a Clarissa em Calamidade: posturas, tiro de duas mãos, mergulho atirando, chave de pernas, cabo do teto.
// Convenções do rig em clips.js (ombro x<0 = à frente; z abre L + / R −; perna x<0 à frente; joelho x>0 dobra).
// Os clipes que miram as DUAS mãos estão no MODE de aim.js como 'duas'.
export function addEspiasClips(CLIPS, k) {
  const P = (o) => ({ h: -0.05, hip: [0, 0, 0], sp: [0.05, 0, 0], hd: [0, 0, 0], sL: [0, 0, 0.12], eL: [-0.25, 0, 0], sR: [0, 0, -0.12], eR: [-0.25, 0, 0], lL: [-0.12, 0, 0.1], kL: [0.2, 0, 0], lR: [0.12, 0, -0.1], kR: [0.2, 0, 0], ...o });
  // a mesma pose com esquerda e direita trocadas
  const esp = (p) => {
    const n = (v) => [v[0], -v[1], -v[2]];
    const o = { ...p, hip: n(p.hip), sp: n(p.sp), hd: n(p.hd) };
    for (const [a, b] of [['sL', 'sR'], ['eL', 'eR'], ['lL', 'lR'], ['kL', 'kR']]) { o[a] = n(p[b]); o[b] = n(p[a]); }
    return o;
  };
  const respira = (p, dur, d = {}) => ({ dur, loop: true, keys: [k(0, p), k(0.5, { ...p, h: p.h - 0.025, sp: [p.sp[0] + 0.03, p.sp[1], p.sp[2]], ...d }), k(1, p)] });
  const fica = (p, dur = 1.3) => ({ dur, keys: [k(0, P({})), k(0.45, p), k(1, { ...p, h: p.h - 0.015 })] });

  // ---------------- posturas
  // Clarissa: solta, o peso numa perna; uma pistola erguida perto do ombro, a outra baixa
  const CLA = P({ h: -0.07, hip: [0, -0.35, 0.05], sp: [0.02, 0.3, -0.04], hd: [0, 0.05, 0.08], sR: [-0.95, 0.1, -0.35], eR: [-2.05, 0, 0], sL: [-0.35, 0, 0.3], eL: [-0.75, 0, 0], lL: [-0.38, 0, 0.12], kL: [0.42, 0, 0], lR: [0.18, 0, -0.14], kR: [0.22, 0, 0] });
  CLIPS.idle_clarissa = respira(CLA, 1.7, { sL: [-0.4, 0, 0.34], hd: [0.02, 0.05, 0.05] });
  // Alexia: mãos livres e guarda aberta, o queixo erguido
  const ALE = P({ h: -0.07, hip: [0, -0.4, 0], sp: [0.06, 0.38, 0], hd: [-0.05, 0, 0.05], sL: [-0.95, -0.1, 0.18], eL: [-1.35, 0, 0], sR: [-0.5, 0.2, -0.4], eR: [-1.55, 0, 0], lL: [-0.36, 0, 0.14], kL: [0.4, 0, 0], lR: [0.24, 0, -0.14], kR: [0.3, 0, 0] });
  CLIPS.idle_alexia = respira(ALE, 1.5, { sL: [-1.0, -0.1, 0.18], eL: [-1.45, 0, 0] });
  // Samantha: baixa e quieta, a faca à frente do corpo e a outra mão cobrindo
  const SAM = P({ h: -0.13, hip: [0, 0.38, 0], sp: [0.16, -0.32, 0], hd: [-0.06, -0.06, 0], sR: [-0.95, 0.15, -0.15], eR: [-1.35, 0, 0], sL: [-0.6, 0, 0.3], eL: [-1.7, 0, 0], lL: [0.24, 0, 0.14], kL: [0.55, 0, 0], lR: [-0.5, 0, -0.12], kR: [0.62, 0, 0] });
  CLIPS.idle_samantha = respira(SAM, 2.0, { sR: [-1.0, 0.18, -0.15] });
  // Calamidade: pés plantados, ombros à frente, as duas Uzis baixas e prontas
  const CAL = P({ h: -0.09, hip: [0, -0.12, 0], sp: [0.16, 0.12, 0], hd: [0.02, 0, 0], sR: [-0.5, 0, -0.3], eR: [-0.85, 0, 0], sL: [-0.58, 0, 0.3], eL: [-0.95, 0, 0], lL: [-0.3, 0, 0.2], kL: [0.38, 0, 0], lR: [0.2, 0, -0.2], kR: [0.34, 0, 0] });
  CLIPS.idle_calamidade = respira(CAL, 1.3);

  // ---------------- tiro de duas mãos
  const MIRA = P({ h: -0.09, hip: [0, -0.1, 0], sp: [0.08, 0.1, 0], sR: [-1.5, 0.12, -0.1], eR: [-0.12, 0, 0], sL: [-1.5, -0.12, 0.1], eL: [-0.12, 0, 0], lL: [-0.36, 0, 0.14], kL: [0.45, 0, 0], lR: [0.32, 0, -0.14], kR: [0.32, 0, 0] });
  CLIPS.espia_duas = { dur: 0.9, keys: [k(0, CLA), k(0.14, MIRA), k(0.85, { ...MIRA, sp: [0.1, 0.06, 0] }), k(1, { ...MIRA, sR: [-1.1, 0.1, -0.2], eR: [-0.7, 0, 0], sL: [-1.1, -0.1, 0.2], eL: [-0.7, 0, 0] })] };
  const passo = (a, b) => ({ ...MIRA, h: -0.07, lL: [a, 0, 0.1], kL: [a < 0 ? 0.2 : 0.75, 0, 0], lR: [b, 0, -0.1], kR: [b < 0 ? 0.2 : 0.75, 0, 0] });
  CLIPS.espia_duas_anda = { dur: 0.62, loop: true, keys: [k(0, passo(-0.5, 0.4)), k(0.25, { ...passo(0, 0), h: -0.04, kR: [0.8, 0, 0] }), k(0.5, passo(0.4, -0.5)), k(0.75, { ...passo(0, 0), h: -0.04, kL: [0.8, 0, 0] }), k(1, passo(-0.5, 0.4))] };
  // Calamidade: as Uzis brigam com os braços (cotovelos dobrados, o corpo jogado para a frente)
  const RAJ = P({ h: -0.14, hip: [0, 0, 0], sp: [0.28, 0, 0], hd: [-0.2, 0, 0], sR: [-1.35, 0.1, -0.24], eR: [-0.42, 0, 0], sL: [-1.35, -0.1, 0.24], eL: [-0.42, 0, 0], lL: [-0.5, 0, 0.22], kL: [0.65, 0, 0], lR: [0.4, 0, -0.22], kR: [0.35, 0, 0] });
  CLIPS.calam_rajada = { dur: 1.1, keys: [k(0, CAL), k(0.1, RAJ), k(0.3, { ...RAJ, sp: [0.25, 0.1, 0] }), k(0.5, { ...RAJ, sp: [0.3, -0.1, 0] }), k(0.7, { ...RAJ, sp: [0.25, 0.1, 0] }), k(0.9, RAJ), k(1, CAL)] };
  CLIPS.espia_pernas = { dur: 0.6, keys: [k(0, CAL), k(0.25, { ...RAJ, h: -0.24, sp: [0.4, 0.15, 0], sR: [-1.0, 0.1, -0.15], eR: [-0.15, 0, 0], sL: [-0.95, -0.1, 0.2], eL: [-0.2, 0, 0], kL: [0.95, 0, 0], kR: [0.75, 0, 0] }), k(0.8, { ...RAJ, h: -0.24, sp: [0.38, 0.05, 0], sR: [-1.05, 0.1, -0.15], eR: [-0.15, 0, 0], sL: [-1.0, -0.1, 0.2], eL: [-0.2, 0, 0], kL: [0.95, 0, 0], kR: [0.75, 0, 0] }), k(1, CAL)] };

  // ---------------- CAMBALHOTA: o mergulho de lado com as duas armas na frente, o rolamento e o joelho no chão
  const VOO = P({ h: -0.15, hip: [0, 0, -1.25], sp: [0.05, 0, -0.12], hd: [0, 0, 0.6], sR: [-1.55, 0.05, -0.05], eR: [-0.05, 0, 0], sL: [-1.6, -0.05, 0.05], eL: [-0.05, 0, 0], lL: [-0.35, 0, 0.3], kL: [0.7, 0, 0], lR: [0.25, 0, -0.05], kR: [0.25, 0, 0] });
  CLIPS.espia_mergulho = { dur: 0.42, keys: [k(0, MIRA), k(0.35, VOO), k(1, { ...VOO, h: -0.55, hip: [0, 0, -1.45] })] };
  CLIPS.espia_mergulho_e = { dur: 0.42, keys: CLIPS.espia_mergulho.keys.map((q) => k(q.t, esp(q.pose))) };
  const JOE = P({ h: -0.42, hip: [0, -0.15, 0], sp: [0.1, 0.12, 0], lL: [-1.35, 0, 0.12], kL: [1.45, 0, 0], lR: [0.1, 0, -0.12], kR: [1.75, 0, 0], sR: [-1.5, 0.12, -0.1], eR: [-0.1, 0, 0], sL: [-1.5, -0.12, 0.1], eL: [-0.1, 0, 0] });
  CLIPS.espia_joelho = { dur: 0.5, keys: [k(0, JOE), k(0.7, JOE), k(1, CLA)] };

  // ---------------- PISCADINHA: guarda aberta de propósito, a cabeça de lado; depois as duas pistolas no peito de quem veio
  const PIS = P({ h: -0.05, hip: [0, 0.25, 0.09], sp: [-0.04, -0.2, -0.08], hd: [0.04, 0, 0.2], sR: [-0.7, 0.25, -0.35], eR: [-2.3, 0, 0], sL: [0.25, 0, 0.7], eL: [-1.65, 0, 0], lL: [-0.05, 0, 0.06], kL: [0.08, 0, 0], lR: [-0.3, 0, -0.16], kR: [0.5, 0, 0] });
  CLIPS.espia_piscada = { dur: 0.95, keys: [k(0, CLA), k(0.2, PIS), k(0.45, { ...PIS, hd: [0.06, 0, 0.27] }), k(0.85, PIS), k(1, CLA)] };
  const QUE = P({ h: -0.16, sp: [0.2, 0, 0], sR: [-1.15, 0.2, -0.1], eR: [-0.75, 0, 0], sL: [-1.15, -0.2, 0.1], eL: [-0.75, 0, 0], lL: [-0.6, 0, 0.12], kL: [0.7, 0, 0], lR: [0.4, 0, -0.12], kR: [0.35, 0, 0] });
  CLIPS.espia_queima = { dur: 0.6, keys: [k(0, P({ h: -0.3, hip: [0, 1.0, 0], sp: [0.4, 0.4, 0], sR: [-0.6, 0, -0.3], eR: [-1.9, 0, 0], sL: [-0.6, 0, 0.3], eL: [-1.9, 0, 0], kL: [1, 0, 0], kR: [1, 0, 0] })), k(0.3, QUE), k(0.7, { ...QUE, sp: [0.12, 0, 0] }), k(1, CLA)] };
  // APARELHO DE CHAMADA: a caixinha perto do rosto, o polegar no botão, a outra pistola ainda no alvo
  const CHA = P({ h: -0.06, hip: [0, 0.2, 0.04], sp: [0.02, -0.15, 0], hd: [0.08, 0.25, 0.08], sL: [-1.2, -0.25, 0.18], eL: [-1.95, 0, 0], sR: [-1.35, 0.1, -0.14], eR: [-0.3, 0, 0], lL: [-0.3, 0, 0.12], kL: [0.36, 0, 0], lR: [0.2, 0, -0.14], kR: [0.26, 0, 0] });
  CLIPS.espia_chama = { dur: 0.55, keys: [k(0, CLA), k(0.28, CHA), k(0.7, { ...CHA, eL: [-2.05, 0, 0] }), k(1, CLA)] };
  // o finalizador: o pé empurra e as duas armas já estão na frente
  CLIPS.espia_despede = { dur: 0.6, keys: [k(0, CLA), k(0.22, { ...MIRA, sp: [-0.1, 0.1, 0], lR: [-1.3, 0, 0], kR: [1.9, 0, 0], sR: [-1.0, 0.1, -0.3], eR: [-1.5, 0, 0], sL: [-1.0, -0.1, 0.3], eL: [-1.5, 0, 0] }), k(0.42, { ...MIRA, h: -0.03, sp: [-0.28, 0, 0], hd: [0.2, 0, 0], lR: [-1.6, 0, 0], kR: [0.05, 0, 0], lL: [0.02, 0, 0.05], kL: [0.2, 0, 0] }), k(0.7, MIRA), k(1, CLA)] };

  // ---------------- ALEXIA
  // a planta aberta numa mão, a outra traçando o caminho
  const PLA = P({ h: -0.06, hip: [0, -0.15, 0.04], sp: [0.12, 0.1, 0], hd: [0.38, 0.1, 0], sL: [-0.85, -0.15, 0.2], eL: [-1.15, 0, 0], sR: [-0.95, 0.45, -0.1], eR: [-1.25, 0, 0], lL: [-0.15, 0, 0.1], kL: [0.25, 0, 0], lR: [0.05, 0, -0.12], kR: [0.12, 0, 0] });
  CLIPS.espia_planta = { dur: 0.8, keys: [k(0, ALE), k(0.25, PLA), k(0.5, { ...PLA, sR: [-1.05, 0.15, -0.1], eR: [-1.1, 0, 0] }), k(0.72, { ...PLA, sR: [-0.9, 0.55, -0.1], eR: [-1.35, 0, 0] }), k(1, { ...PLA, hd: [0.05, 0, 0], sR: [-1.5, 0.1, -0.1], eR: [-0.1, 0, 0] })] };
  // o aparelho de choque entra por baixo da guarda
  CLIPS.espia_choque = { dur: 0.6, keys: [k(0, P({ h: -0.22, hip: [0, -0.5, 0], sp: [0.3, 0.5, 0], sR: [-0.2, 0, -0.5], eR: [-1.7, 0, 0], sL: [-1.2, -0.2, 0.2], eL: [-1.0, 0, 0], lL: [-0.8, 0, 0.1], kL: [0.8, 0, 0], lR: [0.6, 0, -0.1], kR: [0.6, 0, 0] })), k(0.35, P({ h: -0.18, hip: [0, 0.35, 0], sp: [0.28, -0.35, 0], sR: [-1.3, 0.05, -0.05], eR: [-0.15, 0, 0], sL: [-0.4, 0, 0.4], eL: [-1.6, 0, 0], lL: [-0.9, 0, 0.1], kL: [0.75, 0, 0], lR: [0.75, 0, -0.1], kR: [0.25, 0, 0] })), k(0.75, P({ h: -0.18, hip: [0, 0.35, 0], sp: [0.32, -0.38, 0], sR: [-1.35, 0.05, -0.05], eR: [-0.1, 0, 0], sL: [-0.4, 0, 0.4], eL: [-1.6, 0, 0], lL: [-0.9, 0, 0.1], kL: [0.75, 0, 0], lR: [0.75, 0, -0.1], kR: [0.25, 0, 0] })), k(1, ALE)] };

  // ---------------- SAMANTHA
  // CHAVE DE PERNA: sobe pelo braço dele, fecha as pernas no pescoço, gira pendurada e leva os dois ao chão
  const TES = P({ h: 0.62, hip: [-0.95, 0, 0], sp: [-0.15, 0, 0], hd: [0.55, 0, 0], lL: [-0.85, 0, 0.34], kL: [1.25, 0, 0], lR: [-0.85, 0, -0.34], kR: [1.25, 0, 0], sL: [-0.4, 0, 0.9], eL: [-0.6, 0, 0], sR: [-0.4, 0, -0.9], eR: [-0.6, 0, 0] });
  CLIPS.espia_tesoura = { dur: 1.0, keys: [
    k(0, P({ h: -0.3, sp: [0.45, 0, 0], sL: [-1.4, 0, 0.2], eL: [-0.4, 0, 0], sR: [-1.4, 0, -0.2], eR: [-0.4, 0, 0], lL: [-0.9, 0, 0.1], kL: [1.3, 0, 0], lR: [0.3, 0, -0.1], kR: [0.9, 0, 0] })),
    k(0.22, TES), k(0.5, { ...TES, h: 0.66, hip: [-1.25, 0.25, 0] }), k(0.6, { ...TES, h: 0.3, hip: [-2.0, 0.4, 0] }),
    k(0.72, P({ h: -0.72, hip: [-2.55, 0, 0], sp: [0.3, 0, 0], hd: [0.5, 0, 0], lL: [-0.7, 0, 0.3], kL: [1.1, 0, 0], lR: [-0.7, 0, -0.3], kR: [1.1, 0, 0], sL: [-0.3, 0, 1.1], eL: [-0.5, 0, 0], sR: [-0.3, 0, -1.1], eR: [-0.5, 0, 0] })),
    k(0.88, P({ h: -0.5, sp: [0.5, 0, 0], hd: [-0.3, 0, 0], sL: [-0.8, 0, 0.5], eL: [-0.5, 0, 0], sR: [-0.6, 0, -0.5], eR: [-1.2, 0, 0], lL: [-1.5, 0, 0.2], kL: [1.7, 0, 0], lR: [0.0, 0, -0.2], kR: [1.7, 0, 0] })), k(1, SAM)] };
  // puxada pelo cabo de aço, os pés na frente
  CLIPS.espia_puxada = { dur: 0.35, keys: [k(0, P({ h: 0.05, hip: [-0.4, 0, 0], sR: [-1.6, 0, -0.1], eR: [-0.1, 0, 0], lL: [-0.6, 0, 0.1], kL: [1.0, 0, 0], lR: [-0.8, 0, -0.1], kR: [1.4, 0, 0] })), k(1, P({ h: 0.1, hip: [-0.75, 0, 0], sp: [0.1, 0, 0], hd: [0.4, 0, 0], sR: [-1.2, 0, -0.2], eR: [-0.8, 0, 0], sL: [-0.3, 0, 0.8], eL: [-0.4, 0, 0], lL: [-0.5, 0, 0.1], kL: [1.5, 0, 0], lR: [-1.0, 0, -0.08], kR: [0.08, 0, 0] }))] };
  // o sinal de mão: três dedos
  CLIPS.espia_sinal = { dur: 0.7, keys: [k(0, SAM), k(0.3, { ...SAM, h: -0.08, hd: [0.05, 0, 0], sL: [-1.15, 0.1, 0.4], eL: [-1.75, 0, 0], sR: [-0.4, 0, -0.25], eR: [-0.8, 0, 0] }), k(0.55, { ...SAM, h: -0.08, sL: [-1.5, 0, 0.12], eL: [-0.3, 0, 0], sR: [-0.4, 0, -0.25], eR: [-0.8, 0, 0] }), k(1, SAM)] };

  // ---------------- o CABO DO TETO (Entrada sem Convite): de cabeça para baixo, atirando com as duas mãos
  const CAB = P({ h: 0.25, hip: [0.1, 0, 3.14], sp: [0.06, 0, 0], hd: [-0.12, 0, 0], sR: [-1.5, 0.05, -0.14], eR: [-0.12, 0, 0], sL: [-2.75, 0, 0.5], eL: [-0.35, 0, 0], lL: [0.02, 0, 0.02], kL: [0.1, 0, 0], lR: [-0.75, 0, -0.1], kR: [1.75, 0, 0] }); // de ponta-cabeça e de frente para ele
  const CAT = { ...CAB, sp: [-0.12, 0, 0], hd: [-0.75, 0, 0], sR: [-2.75, 0.1, -0.1], eR: [-0.08, 0, 0], sL: [-2.75, -0.1, 0.1], eL: [-0.08, 0, 0] }; // atirando para baixo
  CLIPS.espia_cabo = { dur: 2, loop: true, keys: [k(0, CAB), k(0.5, { ...CAB, sp: [0.1, 0.06, 0] }), k(1, CAB)] };
  CLIPS.espia_cabo_tiro = { dur: 0.5, loop: true, keys: [k(0, CAT), k(0.5, { ...CAT, sR: [-2.62, 0.1, -0.16], sL: [-2.85, -0.1, 0.06] }), k(1, CAT)] };
  // Calamidade: a cabeça baixa, os braços soltos; depois ergue o rosto
  const SO = P({ h: -0.05, sp: [0.2, 0, 0], hd: [0.5, 0.05, 0], sR: [-0.12, 0, -0.16], eR: [-0.18, 0, 0], sL: [-0.12, 0, 0.16], eL: [-0.18, 0, 0], lL: [-0.1, 0, 0.12], kL: [0.14, 0, 0], lR: [0.1, 0, -0.14], kR: [0.16, 0, 0] });
  CLIPS.calam_ergue = { dur: 1.4, keys: [k(0, SO), k(0.42, SO), k(0.7, { ...SO, sp: [0.02, 0, 0], hd: [-0.06, 0, 0] }), k(1, { ...SO, sp: [0.02, 0, 0], hd: [-0.04, 0, 0] })] };
  CLIPS.calam_so = { dur: 1.3, keys: [k(0, { ...SO, sp: [0.02, 0, 0], hd: [-0.04, 0, 0] }), k(0.3, { ...SO, sp: [0.02, 0, 0], hd: [-0.04, 0.35, 0] }), k(0.75, SO), k(1, SO)] };

  // agachada nos ombros do alvo, uma mão na cabeça dele; depois os óculos no rosto, de costas para a explosão
  const OMB = P({ h: -0.42, hip: [0.12, 0, 0], sp: [0.5, 0, 0], hd: [0.2, 0, 0], lL: [-1.95, 0, 0.3], kL: [2.15, 0, 0], lR: [-1.95, 0, -0.3], kR: [2.15, 0, 0], sL: [-0.35, 0, 1.0], eL: [-0.35, 0, 0], sR: [-0.55, 0, -0.12], eR: [-0.25, 0, 0] });
  CLIPS.espia_ombros = { dur: 0.8, keys: [k(0, { ...OMB, h: -0.1, sL: [-0.6, 0, 1.6], sR: [-0.6, 0, -1.6] }), k(0.3, { ...OMB, h: -0.5 }), k(0.55, OMB), k(1, { ...OMB, hd: [0.3, 0.1, 0] })] };
  // o mortal para trás, recolhida no ar
  const GRU = { sp: [0.55, 0, 0], hd: [0.35, 0, 0], lL: [-1.75, 0, 0.12], kL: [2.0, 0, 0], lR: [-1.75, 0, -0.12], kR: [2.0, 0, 0], sL: [-0.9, 0, 0.35], eL: [-1.3, 0, 0], sR: [-0.9, 0, -0.35], eR: [-1.3, 0, 0] };
  CLIPS.espia_mortal = { dur: 0.46, keys: [k(0, P({ h: -0.2, hip: [0.2, 0, 0], sp: [0.2, 0, 0], sL: [-1.9, 0, 0.3], sR: [-1.9, 0, -0.3], kL: [1.2, 0, 0], lL: [-0.9, 0, 0.1], kR: [1.2, 0, 0], lR: [-0.9, 0, -0.1] })), k(0.2, P({ h: 0.05, hip: [-0.9, 0, 0], sp: [-0.25, 0, 0], sL: [-2.6, 0, 0.3], sR: [-2.6, 0, -0.3], lL: [0.1, 0, 0.08], kL: [0.3, 0, 0], lR: [0.1, 0, -0.08], kR: [0.3, 0, 0] })),
    k(0.45, P({ h: 0.1, hip: [-2.7, 0, 0], ...GRU })), k(0.7, P({ h: 0.05, hip: [-4.9, 0, 0], ...GRU })), k(1, P({ h: -0.3, hip: [-6.28, 0, 0], sp: [0.35, 0, 0], lL: [-0.95, 0, 0.16], kL: [1.35, 0, 0], lR: [-0.95, 0, -0.16], kR: [1.35, 0, 0], sL: [-0.2, 0, 0.8], sR: [-0.2, 0, -0.8] }))] };
  const CALMA = P({ h: -0.03, hip: [0, 0.12, 0.05], sp: [-0.03, -0.1, -0.04], hd: [0, 0, 0.05], sL: [0.12, 0, 0.3], eL: [-0.45, 0, 0], sR: [0.05, 0, -0.22], eR: [-0.5, 0, 0], lL: [-0.05, 0, 0.09], kL: [0.06, 0, 0], lR: [0.08, 0, -0.12], kR: [0.14, 0, 0] });
  CLIPS.espia_oculos = { dur: 1.3, keys: [k(0, CALMA), k(0.18, { ...CALMA, hd: [0.32, 0, 0], sR: [-0.75, 0.55, 0.05], eR: [-1.85, 0, 0] }), k(0.4, { ...CALMA, hd: [0.1, 0, 0], sR: [-1.35, 0.5, 0], eR: [-2.05, 0, 0] }), k(0.62, { ...CALMA, hd: [-0.08, 0, 0.04], sR: [-1.38, 0.45, 0], eR: [-2.05, 0, 0] }), k(0.85, CALMA), k(1, CALMA)] };
  // o botão na mão esquerda, na altura do rosto; o dedo desce no meio do clipe
  const BOT = P({ h: -0.03, hip: [0, -0.2, 0], sp: [0, 0.15, 0], hd: [0.02, 0, 0.09], sL: [-1.15, 0.05, 0.32], eL: [-1.75, 0, 0], sR: [0.3, 0, -0.62], eR: [-1.6, 0, 0], lL: [-0.12, 0, 0.12], kL: [0.12, 0, 0], lR: [0.1, 0, -0.14], kR: [0.14, 0, 0] });
  CLIPS.espia_botao = { dur: 1.1, keys: [k(0, ALE), k(0.25, BOT), k(0.5, { ...BOT, hd: [-0.04, 0, 0.16] }), k(0.58, { ...BOT, sL: [-1.02, 0.05, 0.32], eL: [-1.82, 0, 0] }), k(0.66, BOT), k(1, BOT)] };

  // ---------------- vitórias
  CLIPS.vic_clarissa = fica(P({ h: -0.04, hip: [0, 0.3, 0.1], sp: [-0.05, -0.2, -0.1], hd: [0, -0.05, 0.14], sR: [-1.05, 0.25, -0.35], eR: [-2.35, 0, 0], sL: [0.3, 0, 0.72], eL: [-1.7, 0, 0], lL: [-0.02, 0, 0.05], kL: [0.05, 0, 0], lR: [-0.34, 0, -0.2], kR: [0.6, 0, 0] }));
  CLIPS.vic_alexia = fica(P({ h: -0.03, hip: [0, -0.2, -0.08], sp: [-0.04, 0.2, 0.06], hd: [0.12, 0, -0.08], sL: [-0.85, -0.2, 0.2], eL: [-1.35, 0, 0], sR: [0.3, 0, -0.72], eR: [-1.7, 0, 0], lL: [-0.3, 0, 0.16], kL: [0.5, 0, 0], lR: [0, 0, -0.06], kR: [0.05, 0, 0] }));
  CLIPS.vic_samantha = fica(P({ h: -0.03, hip: [0, 0.25, 0], sp: [0.02, -0.2, 0], hd: [0.02, 0, -0.06], sR: [-0.85, 0.75, -0.05], eR: [-1.95, 0, 0], sL: [-0.5, -0.9, 0.1], eL: [-1.75, 0, 0], lL: [0.05, 0, 0.08], kL: [0.08, 0, 0], lR: [-0.2, 0, -0.12], kR: [0.3, 0, 0] }));
  CLIPS.vic_clarissa_calamidade = fica(P({ h: -0.05, hip: [0, -0.2, 0], sp: [0.12, 0.12, 0], hd: [0.32, 0.05, 0], sR: [-0.1, 0, -0.28], eR: [-0.35, 0, 0], sL: [-1.0, -0.65, 0.1], eL: [-1.75, 0, 0], lL: [-0.12, 0, 0.18], kL: [0.15, 0, 0], lR: [0.12, 0, -0.18], kR: [0.15, 0, 0] }));
}

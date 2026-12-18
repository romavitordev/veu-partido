// Animações do SUCC (Santo Berço; tools/blender/char_succ.py). Chamado no fim de clips.js. O esqueleto dele é o dos
// lutadores, mas o REPOUSO é a escultura: quatro patas de aranha abertas e o pescoço de serpente em gancho. Por isso a
// pose "zerada" já é ele parado, e os ângulos aqui são pequenos, somados a ela:
//   sL/sR = patas da FRENTE e lL/lR = patas de TRÁS (z abre/ergue a pata para o lado, x balança para a frente/trás)
//   sp = a base do pescoço (x > 0 deita para a frente), hd = a cabeça (40% vai para o meio do pescoço), hip = o corpo
const Z = [0, 0, 0];
const BASE = { h: 0, hip: Z, sp: Z, hd: Z, sL: Z, eL: Z, sR: Z, eR: Z, lL: Z, kL: Z, lR: Z, kR: Z };
const P = (o) => ({ ...BASE, ...o });
// uma pata no ar: ergue (z) e dá o passo (x); a esquerda abre com z +, a direita com z −
const up = (side, x) => [x, 0, side * 0.28];

export function addSuccClips(CLIPS, k) {
  const COIL = P({ h: -0.1, sp: [-0.35, 0, 0], hd: [-0.25, 0, 0], sL: [0.1, 0, 0.12], sR: [0.1, 0, -0.12], lL: [-0.1, 0, 0.12], lR: [-0.1, 0, -0.12] }); // recolhe o pescoço, como cobra
  const REACH = P({ h: -0.06, hip: [0.12, 0, 0], sp: [0.75, 0, 0], hd: [-0.55, 0, 0], sL: [-0.22, 0, 0.05], sR: [-0.22, 0, -0.05], lL: [0.2, 0, 0], lR: [0.2, 0, 0] }); // o bote: o pescoço estica
  const REAR = P({ h: 0.1, hip: [-0.5, 0, 0], sp: [-0.1, 0, 0], hd: [0.35, 0, 0], sL: [-0.7, 0, 0.35], eL: [-0.3, 0, 0], sR: [-0.7, 0, -0.35], eR: [-0.3, 0, 0], lL: [0.5, 0, 0], lR: [0.5, 0, 0] }); // empina nas patas de trás
  const A = { sL: up(1, -0.3), sR: [0.28, 0, 0], lL: [0.28, 0, 0], lR: up(-1, -0.3) };
  const B = { sL: [0.28, 0, 0], sR: up(-1, -0.3), lL: up(1, -0.3), lR: [0.28, 0, 0] };
  const walk = (dur, body) => ({ dur, loop: true, keys: [k(0, P({ ...body, ...A })), k(0.5, P({ ...body, ...B, sp: [body.sp[0] + 0.06, 0.06, 0], hd: [body.hd[0] - 0.05, -0.1, 0] })), k(1, P({ ...body, ...A }))] });
  const side = (s) => {
    const a = { sL: [0, 0.25 * s, 0.28], sR: [0, -0.2 * s, 0], lL: [0, -0.2 * s, 0], lR: [0, 0.25 * s, -0.28] };
    const b = { sL: [0, -0.2 * s, 0], sR: [0, 0.25 * s, -0.28], lL: [0, 0.25 * s, 0.28], lR: [0, -0.2 * s, 0] };
    return { dur: 0.36, loop: true, keys: [k(0, P({ ...a, hip: [0, 0, -0.06 * s] })), k(0.5, P({ ...b, hip: [0, 0, -0.06 * s] })), k(1, P({ ...a, hip: [0, 0, -0.06 * s] }))] };
  };
  const bite = (yaw, dur) => ({ dur, keys: [
    k(0, P({})),
    k(0.22, { ...COIL, sp: [-0.35, yaw * 0.8, 0], hd: [-0.2, yaw * 0.5, 0] }),
    k(0.42, { ...REACH, sp: [0.75, -yaw * 0.5, 0], hd: [-0.55, -yaw * 0.4, 0] }),
    k(0.6, { ...REACH, sp: [0.6, -yaw * 0.7, 0], hd: [-0.4, -yaw * 0.6, 0] }),
    k(1, P({})),
  ] });
  const REACH_UP = { ...REACH, sp: [0.1, 0, 0], hd: [-0.9, 0, 0] };
  Object.assign(CLIPS, {
    // parado: o pescoço balança devagar, "puxando o ar" (a cabeça sobe e desce), uma pata tateia
    idle_succ: { dur: 2.2, loop: true, keys: [
      k(0, P({})),
      k(0.3, P({ h: 0.015, sp: [-0.05, 0.1, 0], hd: [-0.08, 0.08, 0] })),
      k(0.5, P({ sp: [0.04, 0, 0], hd: [0.06, -0.1, 0.05], sL: [-0.06, 0, 0.1] })),
      k(0.75, P({ h: 0.015, sp: [-0.04, -0.1, 0], hd: [-0.06, -0.08, 0] })),
      k(1, P({})),
    ] },
    walk_succ: walk(0.5, { sp: [0.05, 0, 0], hd: [-0.05, 0, 0] }),
    walk_back_succ: walk(0.5, { sp: [-0.15, 0, 0], hd: [0, 0, 0] }),
    run_succ: walk(0.28, { h: -0.05, hip: [0.08, 0, 0], sp: [0.35, 0, 0], hd: [-0.35, 0, 0] }), // a disparada: o corpo baixo e o pescoço na frente
    strafe_L_succ: side(1),
    strafe_R_succ: side(-1),
    dash_succ: { dur: 0.3, keys: [k(0, P({ ...A })), k(0.4, P({ ...B, h: -0.08, sp: [0.3, 0, 0], hd: [-0.3, 0, 0] })), k(1, P({}))] },
    charge_succ: { dur: 0.5, loop: true, keys: [k(0, COIL), k(0.5, { ...COIL, sp: [-0.42, 0.05, 0], hd: [-0.32, -0.08, 0] }), k(1, COIL)] },
    block_succ: { dur: 0.3, keys: [k(0, P({})), k(0.4, P({ h: -0.14, sp: [-0.5, 0, 0], hd: [0.6, 0, 0], sL: [-0.5, -0.5, 0.25], sR: [-0.5, 0.5, -0.25] })), k(1, P({ h: -0.14, sp: [-0.5, 0, 0], hd: [0.6, 0, 0], sL: [-0.5, -0.5, 0.25], sR: [-0.5, 0.5, -0.25] }))] }, // cruza as patas da frente
    hit_succ: { dur: 0.3, keys: [k(0, P({})), k(0.3, P({ h: -0.05, hip: [-0.12, 0, 0.05], sp: [-0.35, 0.2, 0], hd: [-0.3, 0.3, 0] })), k(1, P({}))] },
    stagger_succ: { dur: 0.8, loop: true, keys: [k(0, P({ h: -0.08, sp: [0.2, 0.2, 0.1], hd: [0.4, 0.2, 0] })), k(0.5, P({ h: -0.1, sp: [0.25, -0.2, -0.1], hd: [0.45, -0.2, 0] })), k(1, P({ h: -0.08, sp: [0.2, 0.2, 0.1], hd: [0.4, 0.2, 0] }))] },
    succ_bite: bite(0, 0.34),
    succ_bite_l: bite(0.6, 0.34),
    succ_bite_r: bite(-0.6, 0.34),
    // as duas patas da frente cravam juntas
    succ_stab: { dur: 0.46, keys: [k(0, P({})), k(0.35, REAR), k(0.55, P({ h: -0.1, hip: [0.25, 0, 0], sp: [0.35, 0, 0], hd: [-0.5, 0, 0], sL: [-0.35, -0.3, -0.05], sR: [-0.35, 0.3, 0.05] })), k(1, P({}))] },
    succ_up: { dur: 0.46, keys: [k(0, P({})), k(0.25, P({ h: -0.14, sp: [0.85, 0, 0], hd: [0.2, 0, 0] })), k(0.5, REACH_UP), k(1, P({}))] },
    // varre com o pescoço inteiro
    succ_sweep: { dur: 0.46, keys: [k(0, P({})), k(0.25, P({ sp: [0.4, 0.9, 0], hd: [-0.2, 0.5, 0] })), k(0.6, P({ sp: [0.6, -0.9, 0], hd: [-0.3, -0.6, 0] })), k(1, P({}))] },
    succ_air: { dur: 0.44, keys: [k(0, COIL), k(0.4, P({ hip: [0.4, 0, 0], sp: [0.7, 0, 0], hd: [-0.2, 0, 0], sL: [-0.6, 0, 0.2], sR: [-0.6, 0, -0.2] })), k(1, P({ hip: [0.3, 0, 0], sp: [0.5, 0, 0] }))] },
    // o BOTE DO PESCOÇO: encolhe as patas, salta e cai em cima
    succ_pounce: { dur: 1.0, keys: [k(0, P({})), k(0.28, { ...COIL, h: -0.24 }), k(0.5, P({ hip: [0.1, 0, 0], sp: [0.1, 0, 0], hd: [-0.4, 0, 0], sL: [-0.6, 0, 0.3], sR: [-0.6, 0, -0.3], lL: [0.5, 0, 0.2], lR: [0.5, 0, -0.2] })), k(0.74, { ...REACH, h: -0.16 }), k(1, P({}))] },
    // a SUCÇÃO: finca as patas e puxa o ar (o pescoço esticado, o funil aberto tremendo)
    succ_suck: { dur: 1.4, keys: [
      k(0, P({})), k(0.16, COIL),
      ...[0.3, 0.42, 0.54, 0.66, 0.78].map((t, i) => k(t, P({ h: -0.1, hip: [0.06, 0, 0], sp: [0.4, i % 2 ? 0.07 : -0.07, 0], hd: [-0.35, i % 2 ? -0.1 : 0.1, 0.04], sL: [-0.15, 0, 0.12], sR: [-0.15, 0, -0.12], lL: [-0.12, 0, 0.12], lR: [-0.12, 0, -0.12] }))),
      k(1, P({})),
    ] },
    succ_spit: { dur: 0.5, keys: [k(0, P({})), k(0.35, COIL), k(0.55, { ...REACH, sp: [0.5, 0, 0], hd: [-0.4, 0, 0] }), k(1, P({}))] },
    // grudado no rosto: empinado, as patas da frente abraçando a vítima e a cabeça colada
    succ_latch: { dur: 0.5, keys: [k(0, REACH), k(0.45, P({ h: 0.02, hip: [-0.15, 0, 0], sp: [0.3, 0, 0], hd: [-0.6, 0, 0], sL: [-1.0, -0.5, 0.2], sR: [-1.0, 0.5, -0.2] })), k(0.75, P({ h: 0.05, hip: [-0.2, 0, 0], sp: [0.22, 0.06, 0], hd: [-0.68, 0.06, 0], sL: [-1.05, -0.55, 0.2], sR: [-1.05, 0.55, -0.2] })), k(1, P({ h: 0.02, hip: [-0.15, 0, 0], sp: [0.3, 0, 0], hd: [-0.6, 0, 0], sL: [-1.0, -0.5, 0.2], sR: [-1.0, 0.5, -0.2] }))] },
    // empina, sacode as patas e sopra o ar roubado para o teto
    vic_succ: { dur: 1.6, keys: [k(0, P({})), k(0.35, { ...REAR, hd: [-0.5, 0, 0] }), k(0.6, { ...REAR, sp: [-0.15, 0.12, 0], hd: [-0.6, 0.15, 0], sL: [-0.9, 0, 0.45] }), k(0.82, { ...REAR, sp: [-0.15, -0.12, 0], hd: [-0.55, -0.15, 0], sR: [-0.9, 0, -0.45] }), k(1, { ...REAR, hd: [-0.5, 0, 0] })] },
  });
}

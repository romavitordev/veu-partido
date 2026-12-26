// Animações próprias do ARNALDO FRITZ, do ANFITRIÃO, do SENHOR VERÍSSIMO (UPD de 2026-10-06), do AMIGO IMAGINÁRIO e dos MANANCIAIS.
// Chamado no fim de clips.js (recebe CLIPS e o ajudante k para não criar import circular).
//   arn_*: ARNALDO — ator + espadachim experiente: guarda de esgrima de lado, mão livre atrás das costas, floreios,
//          reverências e estocadas em afundo; teatral, mas preciso (não é dança).
//   ver_*: VERÍSSIMO — comandante: coluna firme, espada baixa e econômica, golpes curtos e diretos, gestos de ordem.
//   host_*: ANFITRIÃO — apresentador do caos: cabeça inclinada, braços abertos, trancos, reverências e risadas.

export function addCharClips(CLIPS, k) {
  // ======================= O ESTRANGEIRO =======================
  // de pé, alto e imóvel como nas artes: os braços compridos caídos ao lado do corpo com as garras pendendo, a cabeça
  // um pouco baixa olhando por cima; quase não respira — só a cabeça inclina devagar de um lado para o outro, e os
  // dedos abrem e fecham (o cotovelo mexe pouco). Nada de guarda de luta: ele não precisa.
  const EST = {
    h: 0, hip: [0, 0, 0], sp: [0.06, 0, 0], hd: [0.16, 0, 0.06],
    sL: [0.04, 0, 0.2], eL: [-0.22, 0, 0], sR: [0.04, 0, -0.2], eR: [-0.22, 0, 0],
    lL: [-0.03, 0, 0.07], kL: [0.06, 0, 0], lR: [0.05, 0, -0.07], kR: [0.06, 0, 0],
  };
  Object.assign(CLIPS, {
    est_idle: { dur: 3.6, loop: true, keys: [
      k(0, EST),
      k(0.3, { ...EST, h: -0.012, sp: [0.08, 0.04, 0], hd: [0.2, 0.12, -0.1], sL: [0.02, 0, 0.23], eL: [-0.3, 0, 0], sR: [0.06, 0, -0.18], eR: [-0.18, 0, 0] }),
      k(0.55, { ...EST, h: -0.006, hd: [0.18, 0.1, -0.12] }),
      k(0.8, { ...EST, h: -0.01, sp: [0.07, -0.03, 0], hd: [0.14, -0.06, 0.1], sL: [0.06, 0, 0.18], eL: [-0.18, 0, 0], sR: [0.02, 0, -0.23], eR: [-0.3, 0, 0] }),
      k(1, EST),
    ] },
  });

  // ======================= AMALIA (o arco) =======================
  // de lado para o alvo: o braço esquerdo estendido segurando o arco, o direito puxando a corda até o rosto; o tiro solta
  // a mão direita para trás (follow-through) e o arco recua um pouco
  const ARCO = {
    h: -0.03, hip: [0, -0.5, 0], sp: [0.02, -0.25, 0], hd: [0, 0.65, 0],
    sL: [-1.5, -0.2, 0], eL: [-0.08, 0, 0], sR: [-1.35, 0.85, 0], eR: [-2.1, 0, 0],
    lL: [-0.2, 0, 0.12], kL: [0.2, 0, 0], lR: [0.18, 0, -0.1], kR: [0.15, 0, 0],
  };
  const ARCO_UP = { ...ARCO, sp: [-0.28, -0.25, 0], hd: [-0.45, 0.6, 0], sL: [-2.6, -0.2, 0], sR: [-2.45, 0.85, 0] };
  const BOW_REST = { h: 0, hip: [0, -0.2, 0], sp: [0.03, -0.1, 0], hd: [0, 0.2, 0], sL: [-0.35, 0, 0.2], eL: [-0.4, 0, 0], sR: [0.1, 0, -0.2], eR: [-0.3, 0, 0], lL: [-0.06, 0, 0.06], kL: [0.06, 0, 0], lR: [0.06, 0, -0.06], kR: [0.06, 0, 0] };
  Object.assign(CLIPS, {
    bow_idle: { dur: 2.4, loop: true, keys: [k(0, BOW_REST), k(0.5, { ...BOW_REST, h: -0.012, sp: [0.05, -0.12, 0], sL: [-0.4, 0, 0.22] }), k(1, BOW_REST)] },
    // puxa a corda (segura no fim) e solta
    bow_shot: { dur: 0.6, keys: [
      k(0, { ...ARCO, sR: [-1.4, 0.4, 0], eR: [-1.4, 0, 0] }),
      k(0.55, ARCO),
      k(0.7, { ...ARCO, sR: [-1.1, 1.2, 0], eR: [-1.5, 0, 0], sL: [-1.42, -0.2, 0] }),
      k(1, { ...ARCO, sR: [-0.9, 1.0, 0], eR: [-1.2, 0, 0] }),
    ] },
    // CHUVA DE FLECHAS: o mesmo tiro, mas mirando para o CÉU (os braços sobem ~60°, o tronco e a cabeça inclinam para trás)
    bow_shot_up: { dur: 0.7, keys: [
      k(0, { ...ARCO_UP, sR: [-2.3, 0.4, 0], eR: [-1.3, 0, 0] }),
      k(0.6, ARCO_UP),
      k(0.72, { ...ARCO_UP, sR: [-2.0, 1.2, 0], eR: [-1.4, 0, 0], sL: [-2.55, -0.2, 0] }),
      k(1, { ...ARCO_UP, sR: [-1.8, 1.0, 0], eR: [-1.1, 0, 0] }),
    ] },
    // mira longa (Longa-Distância): segura a corda puxada
    bow_aim: { dur: 1.0, keys: [k(0, { ...ARCO, sR: [-1.4, 0.4, 0], eR: [-1.4, 0, 0] }), k(0.4, ARCO), k(1, { ...ARCO, sp: [0.02, -0.28, 0] })] },
  });

  // ======================= ARNALDO =======================
  // guarda de esgrima: de lado, espada à frente com a ponta um pouco alta, mão esquerda nas costas
  const FENCE = {
    h: -0.1, hip: [0, -0.6, 0], sp: [0.05, 0.5, 0], hd: [0, -0.5, 0.04],
    sR: [-1.25, 0.1, -0.1], eR: [-0.5, 0, 0], sL: [0.55, 0.2, 0.35], eL: [-1.7, 0, 0],
    lL: [-0.38, 0, 0.16], kL: [0.45, 0, 0], lR: [0.36, 0, -0.1], kR: [0.32, 0, 0],
  };
  const FLEGS = { h: FENCE.h, hip: FENCE.hip, lL: FENCE.lL, kL: FENCE.kL, lR: FENCE.lR, kR: FENCE.kR };
  const LUNGE = { h: -0.26, hip: [0, -0.7, 0], lL: [-1.05, 0, 0.12], kL: [1.0, 0, 0], lR: [0.75, 0, -0.08], kR: [0.05, 0, 0] };
  const BOW = { ...FLEGS, h: -0.12, sp: [0.5, 0.2, 0], hd: [0.35, -0.2, 0], sR: [-0.5, 0, -1.15], eR: [-0.1, 0, 0], sL: [-0.75, -0.95, 0.1], eL: [-1.9, 0, 0] };
  Object.assign(CLIPS, {
    // a ponta da espada desenha pequenos círculos; o corpo respira na base de esgrima
    idle_arnaldo: { dur: 1.8, loop: true, keys: [
      k(0, FENCE),
      k(0.25, { ...FENCE, h: -0.12, sR: [-1.3, 0.16, -0.12] }),
      k(0.5, { ...FENCE, h: -0.13, sp: [0.08, 0.52, 0], sR: [-1.22, 0.2, -0.06] }),
      k(0.75, { ...FENCE, h: -0.11, sR: [-1.18, 0.12, -0.1] }),
      k(1, FENCE),
    ] },
    // 1 — Abertura de Cena: corte rápido e elegante (sem tirar a mão das costas)
    arn_open: { dur: 0.32, keys: [k(0, { ...FENCE, sp: [0.05, 0.85, 0], sR: [-1.4, -1.1, 0], eR: [-0.4, 0, 0] }), k(0.45, { ...FENCE, sp: [0.1, -0.2, 0], sR: [-1.45, 1.0, 0], eR: [-0.1, 0, 0] }), k(1, FENCE)] },
    // 2 — Estocada de Palco: afundo clássico, braço de trás jogado para trás
    arn_lunge: { dur: 0.36, keys: [k(0, { ...FENCE, sR: [-1.1, 0.1, -0.1], eR: [-1.6, 0, 0] }), k(0.45, { ...LUNGE, sp: [0.2, 0.15, 0], hd: [0, -0.2, 0], sR: [-1.6, 0, 0], eR: [0, 0, 0], sL: [0.7, 0, 0.9], eL: [-0.2, 0, 0] }), k(0.7, { ...LUNGE, sp: [0.2, 0.15, 0], hd: [0, -0.2, 0], sR: [-1.6, 0, 0], eR: [0, 0, 0], sL: [0.7, 0, 0.9], eL: [-0.2, 0, 0] }), k(1, FENCE)] },
    // 3 — Corte em Reverência: corte de volta e termina numa pequena reverência
    arn_bowcut: { dur: 0.42, keys: [k(0, { ...FENCE, sp: [0.1, -0.4, 0], sR: [-1.4, 1.0, 0], eR: [-0.2, 0, 0] }), k(0.4, { ...FENCE, sp: [0.1, 0.8, 0], sR: [-1.45, -1.2, 0], eR: [-0.1, 0, 0] }), k(0.75, BOW), k(1, FENCE)] },
    // 4 — Floreio: gira a espada na frente do corpo (a fita acompanha)
    arn_flourish: { dur: 0.42, keys: [k(0, FENCE), k(0.25, { ...FENCE, sp: [0.05, 0.3, 0], sR: [-1.5, -0.8, -0.3], eR: [-1.2, 0, 0] }), k(0.5, { ...FENCE, sp: [0.05, 0.7, 0], sR: [-1.9, 0.6, -0.1], eR: [-0.4, 0, 0] }), k(0.75, { ...FENCE, sp: [0.12, -0.3, 0], sR: [-1.3, 1.1, 0], eR: [-0.3, 0, 0] }), k(1, FENCE)] },
    // 5 — Ato Final: ergue a espada no alto e desce num grande corte, terminando de lado com a espada estendida
    arn_final: { dur: 0.62, keys: [k(0, FENCE), k(0.35, { ...FLEGS, h: 0, sp: [-0.25, 0.4, 0], hd: [-0.2, -0.3, 0], sR: [-3.0, 0, -0.2], eR: [-0.4, 0, 0], sL: [0.4, 0, 0.6], eL: [-0.4, 0, 0] }), k(0.55, { ...LUNGE, sp: [0.55, -0.3, 0], hd: [0.1, 0.2, 0], sR: [-0.5, 0.9, -0.2], eR: [0, 0, 0], sL: [0.6, 0, 1.0], eL: [-0.2, 0, 0] }), k(0.8, { ...LUNGE, sp: [0.3, -0.5, 0], hd: [0, 0.3, 0], sR: [-0.4, 0.1, -1.2], eR: [0, 0, 0], sL: [0.4, 0, 1.1], eL: [-0.3, 0, 0] }), k(1, FENCE)] },
    // reverência completa (Ato Final, Aniquilador, provocação)
    arn_bow: { dur: 0.7, keys: [k(0, FENCE), k(0.4, BOW), k(0.7, BOW), k(1, FENCE)] },
    // Finta Teatral: provoca com a mão livre (chama o adversário) antes de avançar
    arn_taunt: { dur: 0.42, keys: [k(0, FENCE), k(0.5, { ...FLEGS, h: -0.06, sp: [-0.1, 0.3, 0], hd: [-0.15, -0.3, 0.12], sR: [-0.5, 0, -0.5], eR: [-0.3, 0, 0], sL: [-1.4, -0.4, 0.2], eL: [-0.6, 0, 0] }), k(1, { ...FLEGS, h: -0.06, sp: [-0.1, 0.3, 0], hd: [-0.15, -0.3, 0.12], sR: [-0.5, 0, -0.5], eR: [-0.3, 0, 0], sL: [-1.4, -0.4, 0.2], eL: [-1.2, 0, 0] })] },
    // MIGUEL (Equipe Kelvin) — a conversa: as duas mãos abertas à frente, o peso numa perna só, a cabeça de lado
    mig_talk: { dur: 0.62, keys: [
      k(0, { h: -0.02, sp: [0, 0, 0], hd: [0, 0, 0], sR: [-0.4, 0, -0.25], eR: [-1.2, 0, 0], sL: [-0.4, 0, 0.25], eL: [-1.2, 0, 0], lL: [-0.04, 0, 0.1], lR: [0.05, 0, -0.1] }),
      k(0.35, { h: -0.03, sp: [-0.1, 0.12, 0.05], hd: [-0.06, -0.1, 0.16], sR: [-0.6, 0, -0.42], eR: [-1.05, 0, 0], sL: [-0.6, 0, 0.42], eL: [-1.05, 0, 0], lL: [-0.04, 0, 0.12], lR: [0.08, 0, -0.14] }),
      k(0.7, { h: -0.03, sp: [-0.06, -0.1, 0.03], hd: [0.05, 0.06, 0.2], sR: [-0.95, 0.2, -0.3], eR: [-0.9, 0, 0], sL: [-0.45, 0, 0.45], eL: [-1.3, 0, 0], lL: [-0.04, 0, 0.12], lR: [0.08, 0, -0.14] }),
      k(1, { h: -0.03, sp: [-0.06, 0, 0.03], hd: [0, 0, 0.12], sR: [-0.6, 0, -0.36], eR: [-1.1, 0, 0], sL: [-0.6, 0, 0.36], eL: [-1.1, 0, 0], lL: [-0.04, 0, 0.12], lR: [0.08, 0, -0.14] })] },
    // — a Pose de Campeão: abaixa, junta a força e abre o duplo bíceps
    mig_flex: { dur: 0.5, keys: [
      k(0, { h: -0.12, sp: [0.3, 0, 0], hd: [0.2, 0, 0], sR: [-0.5, 0.3, -0.2], eR: [-1.1, 0, 0], sL: [-0.5, -0.3, 0.2], eL: [-1.1, 0, 0], lL: [-0.3, 0, 0.18], kL: [0.45, 0, 0], lR: [-0.3, 0, -0.18], kR: [0.45, 0, 0] }),
      k(0.45, { h: -0.02, sp: [-0.14, 0, 0], hd: [-0.12, 0.25, 0], sR: [-0.2, 0, -1.45], eR: [-2.25, 0, 0], sL: [-0.2, 0, 1.45], eL: [-2.25, 0, 0], lL: [-0.05, 0, 0.18], lR: [0.05, 0, -0.18] }),
      k(1, { h: -0.02, sp: [-0.16, 0, 0], hd: [-0.12, 0.35, 0], sR: [-0.2, 0, -1.5], eR: [-2.3, 0, 0], sL: [-0.2, 0, 1.5], eL: [-2.3, 0, 0], lL: [-0.05, 0, 0.18], lR: [0.05, 0, -0.18] })] },
    // MARIANA — tapa os ouvidos antes da bomba do Kenan (o especial em equipe): encolhe os ombros e baixa a cabeça
    mar_ouvidos: { dur: 0.4, keys: [
      k(0, { h: -0.02, sp: [0, 0, 0], hd: [0, 0, 0], sR: [-0.5, 0, -0.2], eR: [-1.4, 0, 0], sL: [-0.5, 0, 0.2], eL: [-1.4, 0, 0], lL: [-0.06, 0, 0.1], lR: [0.06, 0, -0.1] }),
      k(0.6, { h: -0.06, sp: [0.12, 0, 0], hd: [0.2, 0.1, 0], sR: [-1.8, 0, -0.3], eR: [-2.2, 0, 0], sL: [-1.8, 0, 0.3], eL: [-2.2, 0, 0], lL: [-0.12, 0, 0.12], kL: [0.2, 0, 0], lR: [0.04, 0, -0.12], kR: [0.16, 0, 0] }),
      k(1, { h: -0.05, sp: [0.1, 0, 0], hd: [0.16, 0.1, 0], sR: [-1.8, 0, -0.3], eR: [-2.2, 0, 0], sL: [-1.8, 0, 0.3], eL: [-2.2, 0, 0], lL: [-0.12, 0, 0.12], kL: [0.2, 0, 0], lR: [0.04, 0, -0.12], kR: [0.16, 0, 0] })] },
    // Rodopio: giro completo com a espada aberta (a fita gira junto)
    arn_spin: { dur: 0.5, keys: [k(0, { ...FENCE, sR: [-1.5, -0.3, -0.8], eR: [0, 0, 0] }), k(0.5, { ...FENCE, hip: [0, -3.74, 0], sR: [-1.5, -0.3, -0.9], eR: [0, 0, 0] }), k(1, { ...FENCE, hip: [0, -6.88, 0], sR: [-1.4, 0, -0.5], eR: [-0.2, 0, 0] })] },
    // Emissor de Pulsos: estende a mão esquerda com a caixa (a espada fica pronta atrás)
    arn_emit: { dur: 0.5, keys: [k(0, FENCE), k(0.4, { ...FLEGS, hip: [0, -0.2, 0], sp: [0.05, -0.2, 0], hd: [0, 0.1, 0], sL: [-1.5, 0.1, 0.1], eL: [-0.1, 0, 0], sR: [-0.6, 0, -0.4], eR: [-1.2, 0, 0] }), k(1, { ...FLEGS, hip: [0, -0.2, 0], sp: [0.05, -0.2, 0], hd: [0, 0.1, 0], sL: [-1.45, 0.1, 0.1], eL: [-0.2, 0, 0], sR: [-0.6, 0, -0.4], eR: [-1.3, 0, 0] })] },
    // Aniquilador: a postura muda — baixa o corpo, encara, a espada recolhe junto ao rosto (agressivo)
    arn_focus: { dur: 0.7, keys: [k(0, FENCE), k(0.5, { ...FENCE, h: -0.2, sp: [0.25, 0.6, 0], hd: [0.1, -0.6, 0], sR: [-1.9, 0.4, -0.2], eR: [-1.6, 0, 0], kL: [0.8, 0, 0], kR: [0.6, 0, 0] }), k(1, { ...FENCE, h: -0.18, sp: [0.2, 0.55, 0], hd: [0.05, -0.55, 0], sR: [-1.4, 0.2, -0.1], eR: [-0.7, 0, 0], kL: [0.7, 0, 0], kR: [0.5, 0, 0] })] },
    // Ensaio Geral: postura controlada, espada vertical na frente
    arn_guard: { dur: 0.5, keys: [k(0, FENCE), k(0.6, { ...FLEGS, sp: [0, 0.2, 0], hd: [0, -0.2, 0], sR: [-1.2, 0.5, 0], eR: [-1.6, 0, 0], sL: [0.55, 0.2, 0.35], eL: [-1.7, 0, 0] }), k(1, { ...FLEGS, sp: [0, 0.2, 0], hd: [0, -0.2, 0], sR: [-1.2, 0.5, 0], eR: [-1.6, 0, 0], sL: [0.55, 0.2, 0.35], eL: [-1.7, 0, 0] })] },
  });

  // ======================= VERÍSSIMO =======================
  // comandante: coluna firme, pés na largura dos ombros, espada baixa na diagonal, mão esquerda solta
  const CMD = {
    h: -0.05, hip: [0, -0.25, 0], sp: [-0.02, 0.2, 0], hd: [-0.05, -0.2, 0],
    sR: [-0.6, 0.15, -0.15], eR: [-0.55, 0, 0], sL: [-0.15, 0, 0.18], eL: [-0.45, 0, 0],
    lL: [-0.22, 0, 0.1], kL: [0.25, 0, 0], lR: [0.2, 0, -0.1], kR: [0.2, 0, 0],
  };
  const CLEGS = { h: CMD.h, hip: CMD.hip, lL: CMD.lL, kL: CMD.kL, lR: CMD.lR, kR: CMD.kR };
  Object.assign(CLIPS, {
    idle_verissimo: { dur: 2.4, loop: true, keys: [k(0, CMD), k(0.5, { ...CMD, h: -0.06, sp: [0, 0.2, 0] }), k(1, CMD)] },
    // estocada curta: o pé da frente avança pouco, braço reto, sem floreio
    ver_thrust: { dur: 0.3, keys: [k(0, { ...CMD, sR: [-1.0, 0.1, -0.1], eR: [-1.4, 0, 0] }), k(0.45, { ...CLEGS, h: -0.12, lL: [-0.55, 0, 0.1], kL: [0.55, 0, 0], sp: [0.1, -0.1, 0], hd: [0, 0, 0], sR: [-1.55, 0, 0], eR: [0, 0, 0], sL: [-0.1, 0, 0.3], eL: [-0.6, 0, 0] }), k(1, CMD)] },
    // corte seco e o retorno (curtos, do ombro, sem girar o corpo inteiro)
    ver_cut: { dur: 0.3, keys: [k(0, { ...CMD, sR: [-1.3, -0.9, 0], eR: [-0.5, 0, 0] }), k(0.45, { ...CMD, sp: [0.05, -0.2, 0], sR: [-1.4, 0.8, 0], eR: [-0.1, 0, 0] }), k(1, CMD)] },
    ver_back: { dur: 0.3, keys: [k(0, { ...CMD, sR: [-1.35, 0.8, 0], eR: [-0.3, 0, 0] }), k(0.45, { ...CMD, sp: [0.05, 0.45, 0], sR: [-1.4, -0.9, 0], eR: [-0.1, 0, 0] }), k(1, CMD)] },
    // Comando: golpe final forte, de cima, com o peso do corpo
    ver_command: { dur: 0.46, keys: [k(0, CMD), k(0.4, { ...CLEGS, h: -0.02, sp: [-0.2, 0.1, 0], hd: [-0.15, 0, 0], sR: [-2.9, 0, -0.1], eR: [-0.6, 0, 0], sL: [-2.7, 0.2, 0.1], eL: [-0.7, 0, 0] }), k(0.6, { ...CLEGS, h: -0.2, lL: [-0.6, 0, 0.1], kL: [0.7, 0, 0], sp: [0.5, 0, 0], hd: [0.1, 0, 0], sR: [-0.6, 0.1, 0], eR: [0, 0, 0], sL: [-0.6, -0.1, 0], eL: [-0.2, 0, 0] }), k(1, CMD)] },
    // ORDEM: observa, aponta com a mão esquerda e dá a ordem
    ver_order: { dur: 0.7, keys: [k(0, CMD), k(0.35, { ...CMD, hd: [0.05, -0.4, 0], sp: [0, 0.35, 0] }), k(0.6, { ...CLEGS, sp: [-0.05, -0.3, 0], hd: [-0.05, 0.25, 0], sL: [-1.6, -0.35, 0.15], eL: [0, 0, 0], sR: [-0.5, 0.1, -0.2], eR: [-0.5, 0, 0] }), k(1, { ...CLEGS, sp: [-0.05, -0.3, 0], hd: [-0.05, 0.25, 0], sL: [-1.55, -0.35, 0.15], eL: [-0.1, 0, 0], sR: [-0.5, 0.1, -0.2], eR: [-0.5, 0, 0] })] },
    // Guarda do Comandante: espada atravessada na frente, firme
    ver_guard: { dur: 0.62, keys: [k(0, CMD), k(0.25, { ...CLEGS, h: -0.12, sp: [0.1, 0.1, 0], hd: [0, -0.1, 0], sR: [-1.3, 0.6, -0.2], eR: [-1.3, 0, 0], sL: [-1.2, -0.4, 0.1], eL: [-1.5, 0, 0] }), k(1, { ...CLEGS, h: -0.12, sp: [0.1, 0.1, 0], hd: [0, -0.1, 0], sR: [-1.3, 0.6, -0.2], eR: [-1.3, 0, 0], sL: [-1.2, -0.4, 0.1], eL: [-1.5, 0, 0] })] },
    // Despertar: respira fundo, ajeita a roupa, puxa as mangas
    ver_sleeves: { dur: 1.4, keys: [
      k(0, CMD),
      k(0.2, { ...CLEGS, sp: [-0.15, 0, 0], hd: [-0.3, 0, 0], sL: [-0.3, 0, 0.3], eL: [-0.6, 0, 0], sR: [-0.3, 0, -0.3], eR: [-0.6, 0, 0] }),
      k(0.45, { ...CLEGS, sp: [0.1, 0, 0], hd: [0.2, 0, 0], sL: [-1.0, -0.8, 0.1], eL: [-1.6, 0, 0], sR: [-0.9, 0.3, -0.1], eR: [-1.5, 0, 0] }),
      k(0.7, { ...CLEGS, sp: [0.1, 0, 0], hd: [0.2, 0, 0], sR: [-1.0, 0.8, -0.1], eR: [-1.6, 0, 0], sL: [-0.9, -0.3, 0.1], eL: [-1.5, 0, 0] }),
      k(1, { ...CMD, h: -0.1, sR: [-1.1, 0.2, -0.1], eR: [-0.9, 0, 0] }),
    ] },
  });

  // ======================= ANFITRIÃO =======================
  // apresentador do caos: cabeça inclinada de lado, braços meio abertos, peso torto; trancos no meio da respiração
  const HOST = {
    h: -0.06, hip: [0, -0.1, 0.06], sp: [-0.08, 0.1, -0.08], hd: [0.12, 0.1, 0.42],
    sL: [-0.45, 0, 0.85], eL: [-0.7, 0, 0], sR: [-0.4, 0, -0.9], eR: [-0.6, 0, 0],
    lL: [-0.2, 0, 0.18], kL: [0.2, 0, 0], lR: [0.25, 0, -0.08], kR: [0.35, 0, 0],
  };
  const HLEGS = { h: HOST.h, hip: HOST.hip, lL: HOST.lL, kL: HOST.kL, lR: HOST.lR, kR: HOST.kR };
  Object.assign(CLIPS, {
    idle_host: { dur: 2.2, loop: true, keys: [
      k(0, HOST),
      k(0.3, { ...HOST, hd: [0.1, 0.12, 0.45] }),
      k(0.34, { ...HOST, hd: [0.05, -0.25, -0.35], sp: [-0.05, -0.15, 0.1] }), // tranco: a cabeça vira de repente
      k(0.6, { ...HOST, hd: [0.08, -0.2, -0.3], sp: [-0.05, -0.12, 0.08], sL: [-0.55, 0, 0.95] }),
      k(0.64, { ...HOST, hd: [0.2, 0.1, 0.5] }),
      k(1, HOST),
    ] },
    // palmas (A Plateia fora do Palco): as mãos se abrem e batem na frente do peito, a cabeça torta balançando
    host_clap: { dur: 0.34, loop: true, keys: [
      k(0, { ...HLEGS, sp: [0.05, 0, 0], hd: [0.05, 0, 0.35], sR: [-1.05, 0.3, 0], eR: [-1.4, 0, 0], sL: [-1.05, -0.3, 0], eL: [-1.4, 0, 0] }),
      k(0.5, { ...HLEGS, sp: [0.08, 0, 0], hd: [0.1, 0, 0.42], sR: [-1.1, 0.78, 0], eR: [-1.55, 0, 0], sL: [-1.1, -0.78, 0], eL: [-1.55, 0, 0] }),
      k(1, { ...HLEGS, sp: [0.05, 0, 0], hd: [0.05, 0, 0.35], sR: [-1.05, 0.3, 0], eR: [-1.4, 0, 0], sL: [-1.05, -0.3, 0], eL: [-1.4, 0, 0] }),
    ] },
    // reverência de apresentador: um braço dobrado na barriga, o outro aberto para a "plateia"
    host_bow: { dur: 0.9, keys: [k(0, HOST), k(0.45, { ...HLEGS, sp: [0.6, 0, 0], hd: [0.3, 0, 0], sR: [-0.7, -0.9, 0], eR: [-1.8, 0, 0], sL: [-0.2, 0, 1.3], eL: [-0.1, 0, 0], lL: [-0.35, 0, 0.18] }), k(0.75, { ...HLEGS, sp: [0.62, 0, 0], hd: [0.32, 0, 0], sR: [-0.7, -0.9, 0], eR: [-1.8, 0, 0], sL: [-0.2, 0, 1.35], eL: [-0.1, 0, 0] }), k(1, HOST)] },
    // risada: cabeça para trás, ombros sacudindo
    host_laugh: { dur: 0.8, keys: [k(0, HOST), k(0.2, { ...HLEGS, sp: [-0.3, 0, 0], hd: [-0.5, 0, 0.1], sL: [-0.2, 0, 1.1], eL: [-0.4, 0, 0], sR: [-0.2, 0, -1.1], eR: [-0.4, 0, 0] }), k(0.35, { ...HLEGS, sp: [-0.2, 0, 0], hd: [-0.35, 0, -0.1], sL: [-0.3, 0, 1.0], eL: [-0.5, 0, 0], sR: [-0.3, 0, -1.0], eR: [-0.5, 0, 0] }), k(0.5, { ...HLEGS, sp: [-0.32, 0, 0], hd: [-0.52, 0, 0.12], sL: [-0.2, 0, 1.15], eL: [-0.4, 0, 0], sR: [-0.2, 0, -1.15], eR: [-0.4, 0, 0] }), k(0.7, { ...HLEGS, sp: [-0.2, 0, 0], hd: [-0.3, 0, 0], sL: [-0.3, 0, 1.0], eL: [-0.5, 0, 0], sR: [-0.3, 0, -1.0], eR: [-0.5, 0, 0] }), k(1, HOST)] },
    // "apresentando o programa": varre o braço do relógio na frente do corpo
    host_present: { dur: 0.7, keys: [k(0, HOST), k(0.4, { ...HLEGS, sp: [-0.05, -0.5, 0], hd: [0, 0.4, 0.2], sL: [-1.5, -0.8, 0.2], eL: [-0.2, 0, 0], sR: [-0.3, 0, -0.9], eR: [-0.4, 0, 0] }), k(1, { ...HLEGS, sp: [-0.05, 0.4, 0], hd: [0, -0.3, 0.3], sL: [-1.5, 0.9, 0.4], eL: [-0.1, 0, 0], sR: [-0.3, 0, -0.9], eR: [-0.4, 0, 0] })] },
    // Chicotada do Caos: o braço sobe atrás da cabeça e desce estalando
    host_lash: { dur: 0.5, keys: [k(0, HOST), k(0.35, { ...HLEGS, sp: [-0.25, -0.5, 0], hd: [0, 0.3, 0.2], sL: [-2.9, 0.5, 0.4], eL: [-1.2, 0, 0] }), k(0.6, { ...HLEGS, h: -0.12, sp: [0.4, 0.4, 0], hd: [0.1, -0.2, 0.3], sL: [-1.0, -0.6, 0.1], eL: [0, 0, 0] }), k(1, HOST)] },
    // estalo que inicia a disputa pelo botão
    host_snap: { dur: 0.65, keys: [
      k(0, HOST),
      k(0.28, { ...HLEGS, sp: [-0.15, -0.2, 0.1], hd: [0.1, 0.2, 0.15], sR: [-0.55, -0.8, -0.35], eR: [-1.45, 0, 0.2], sL: [-0.2, 0, 1.25], eL: [-0.2, 0, 0] }),
      k(0.48, { ...HLEGS, sp: [-0.1, -0.15, 0.05], hd: [0.1, 0.25, 0.2], sR: [-0.4, -0.95, -0.25], eR: [-1.55, 0, 0.1], sL: [-0.2, 0, 1.25], eL: [-0.2, 0, 0] }),
      k(1, HOST),
    ] },
    // olha para a "câmera" (de frente, cabeça torta) — A Plateia e as ocorrências aleatórias
    host_look: { dur: 0.6, keys: [k(0, HOST), k(0.3, { ...HOST, hip: [0, 0.6, 0], sp: [0, 0.6, 0], hd: [0.05, 0.6, 0.6] }), k(1, { ...HOST, hip: [0, 0.6, 0], sp: [0, 0.6, 0], hd: [0.05, 0.62, 0.65] })] },
    // inclinação impossível (movimento "errado" do caos): o tronco dobra de lado além do normal
    host_tilt: { dur: 0.5, keys: [k(0, HOST), k(0.3, { ...HOST, sp: [0.1, 0, -0.9], hd: [0, 0, -0.8], sL: [-0.2, 0, 1.6], eL: [-0.1, 0, 0], sR: [-0.2, 0, -0.3], eR: [-0.2, 0, 0] }), k(0.7, { ...HOST, sp: [0.1, 0, -0.95], hd: [0, 0, -0.85], sL: [-0.2, 0, 1.6], eL: [-0.1, 0, 0] }), k(1, HOST)] },
    // Botão do Anfitrião: agacha, a mão paira sobre o botão (tensão)... e aperta
    host_press: { dur: 1.0, keys: [
      k(0, HOST),
      k(0.3, { h: -0.3, hip: [0, 0, 0], sp: [0.55, 0, 0.1], hd: [0.1, 0, 0.5], sR: [-2.0, 0, -0.35], eR: [-1.1, 0, 0], sL: [-0.2, 0, 1.3], eL: [-0.2, 0, 0], lL: [-0.8, 0, 0.12], kL: [1.3, 0, 0], lR: [-0.25, 0, -0.1], kR: [0.8, 0, 0] }),
      k(0.62, { h: -0.32, hip: [0, 0, 0], sp: [0.6, 0, 0.12], hd: [0.15, 0, 0.6], sR: [-2.1, 0, -0.3], eR: [-1.2, 0, 0], sL: [-0.2, 0, 1.35], eL: [-0.2, 0, 0], lL: [-0.8, 0, 0.12], kL: [1.3, 0, 0], lR: [-0.25, 0, -0.1], kR: [0.8, 0, 0] }),
      k(0.72, { h: -0.38, hip: [0, 0, 0], sp: [0.8, 0, 0], hd: [0.3, 0, 0.2], sR: [-1.1, 0, -0.15], eR: [-0.1, 0, 0], sL: [-0.2, 0, 1.4], eL: [-0.2, 0, 0], lL: [-0.85, 0, 0.12], kL: [1.4, 0, 0], lR: [-0.25, 0, -0.1], kR: [0.85, 0, 0] }),
      k(1, { h: -0.36, hip: [0, 0, 0], sp: [0.75, 0, 0], hd: [0.2, 0, 0.3], sR: [-1.15, 0, -0.15], eR: [-0.1, 0, 0], sL: [-0.2, 0, 1.4], eL: [-0.2, 0, 0], lL: [-0.85, 0, 0.12], kL: [1.4, 0, 0], lR: [-0.25, 0, -0.1], kR: [0.85, 0, 0] }),
    ] },
    // Tradição de Família: junta a Energia entre as mãos, tremendo... e abre os braços na explosão
    host_charge: { dur: 1.0, keys: [
      k(0, HOST),
      k(0.25, { h: -0.25, hip: [0, 0, 0], sp: [0.3, 0, 0], hd: [0.2, 0, 0.2], sL: [-1.2, 0.6, 0.25], eL: [-1.5, 0, 0], sR: [-1.2, -0.6, -0.25], eR: [-1.5, 0, 0], lL: [-0.55, 0, 0.25], kL: [0.9, 0, 0], lR: [-0.15, 0, -0.25], kR: [0.8, 0, 0] }),
      k(0.5, { h: -0.27, hip: [0, 0, 0], sp: [0.34, 0.05, 0.05], hd: [0.25, 0.05, 0.3], sL: [-1.25, 0.65, 0.2], eL: [-1.55, 0, 0], sR: [-1.25, -0.65, -0.2], eR: [-1.55, 0, 0], lL: [-0.55, 0, 0.25], kL: [0.95, 0, 0], lR: [-0.15, 0, -0.25], kR: [0.85, 0, 0] }),
      k(0.75, { h: -0.28, hip: [0, 0, 0], sp: [0.36, -0.05, -0.05], hd: [0.28, -0.05, 0.1], sL: [-1.2, 0.7, 0.2], eL: [-1.6, 0, 0], sR: [-1.2, -0.7, -0.2], eR: [-1.6, 0, 0], lL: [-0.55, 0, 0.25], kL: [0.95, 0, 0], lR: [-0.15, 0, -0.25], kR: [0.85, 0, 0] }),
      k(0.85, { h: 0, hip: [0, 0, 0], sp: [-0.35, 0, 0], hd: [-0.5, 0, 0], sL: [-0.6, 0, 1.6], eL: [-0.1, 0, 0], sR: [-0.6, 0, -1.6], eR: [-0.1, 0, 0], lL: [-0.3, 0, 0.3], kL: [0.2, 0, 0], lR: [0.1, 0, -0.3], kR: [0.2, 0, 0] }),
      k(1, { h: 0, hip: [0, 0, 0], sp: [-0.3, 0, 0], hd: [-0.45, 0, 0], sL: [-0.6, 0, 1.55], eL: [-0.1, 0, 0], sR: [-0.6, 0, -1.55], eR: [-0.1, 0, 0], lL: [-0.3, 0, 0.3], kL: [0.2, 0, 0], lR: [0.1, 0, -0.3], kR: [0.2, 0, 0] }),
    ] },
    // ergue o braço do relógio bem alto (Tempo Distorcido, Multiplicação, Regra do Caos)
    host_cast: { dur: 0.8, keys: [
      k(0, HOST),
      k(0.35, { ...HLEGS, sp: [-0.2, -0.2, 0.15], hd: [-0.35, -0.1, 0.35], sL: [-2.9, 0, 0.3], eL: [-0.2, 0, 0], sR: [-0.3, 0, -1.2], eR: [-0.3, 0, 0] }),
      k(0.8, { ...HLEGS, sp: [-0.22, -0.2, 0.18], hd: [-0.38, -0.1, 0.45], sL: [-2.95, 0, 0.32], eL: [-0.15, 0, 0], sR: [-0.3, 0, -1.25], eR: [-0.3, 0, 0] }),
      k(1, HOST),
    ] },
  });

  // ======================= MANANCIAIS (invocação do Ferreiro) =======================
  // man_*: enlouquecidos nas salas brancas — curvados, cabeça tombada, braços soltos; correm aos trancos e arranham
  // desesperados com as duas mãos
  const MAN = { h: -0.1, hip: [0, 0, 0], sp: [0.35, 0, 0.12], hd: [0.25, 0, 0.35], sL: [-0.2, 0, 0.12], eL: [-0.2, 0, 0], sR: [-0.25, 0, -0.1], eR: [-0.3, 0, 0], lL: [-0.15, 0, 0.1], kL: [0.35, 0, 0], lR: [0.15, 0, -0.1], kR: [0.3, 0, 0] };
  const manRun = (s1) => ({ ...MAN, h: -0.16, sp: [0.6, 0, s1 * 0.12], hd: [0.1, 0, -s1 * 0.25], sL: [-0.6 - s1 * 0.6, 0, 0.3], eL: [-0.4, 0, 0], sR: [-0.6 + s1 * 0.6, 0, -0.3], eR: [-0.4, 0, 0], lL: [-0.8 * s1, 0, 0.05], kL: [s1 > 0 ? 0.3 : 1.2, 0, 0], lR: [0.8 * s1, 0, -0.05], kR: [s1 > 0 ? 1.2 : 0.3, 0, 0] });
  const scratchUp = { ...MAN, h: -0.04, sp: [0.05, 0, 0], hd: [-0.2, 0, 0.1], sL: [-2.6, 0, 0.5], eL: [-0.8, 0, 0], sR: [-2.6, 0, -0.5], eR: [-0.8, 0, 0] };
  const scratchDown = { ...MAN, h: -0.22, sp: [0.8, 0, 0], hd: [0.3, 0, 0], sL: [-1.1, -0.3, 0.1], eL: [-0.2, 0, 0], sR: [-1.1, 0.3, -0.1], eR: [-0.2, 0, 0], lL: [-0.6, 0, 0.1], kL: [0.7, 0, 0] };
  Object.assign(CLIPS, {
    man_idle: { dur: 1.6, loop: true, keys: [k(0, MAN), k(0.3, { ...MAN, hd: [0.3, 0.15, 0.45] }), k(0.36, { ...MAN, hd: [0.2, -0.1, 0.2] }), k(0.7, { ...MAN, h: -0.13, sp: [0.4, 0, 0.16] }), k(1, MAN)] },
    man_run: { dur: 0.55, loop: true, keys: [k(0, manRun(1)), k(0.5, manRun(-1)), k(1, manRun(1))] },
    // arranhão: as duas mãos sobem e descem rasgando
    man_scratch: { dur: 0.4, keys: [k(0, MAN), k(0.35, scratchUp), k(0.6, scratchDown), k(1, MAN)] },
    // agarra e puxa
    man_grab: { dur: 0.42, keys: [k(0, MAN), k(0.3, { ...MAN, sp: [0.1, 0, 0], sL: [-1.4, -0.4, 0.4], eL: [-0.2, 0, 0], sR: [-1.4, 0.4, -0.4], eR: [-0.2, 0, 0] }), k(0.55, { ...MAN, h: -0.2, sp: [0.7, 0, 0], hd: [0.4, 0, 0], sL: [-1.5, 0.2, 0.1], eL: [-1.4, 0, 0], sR: [-1.5, -0.2, -0.1], eR: [-1.4, 0, 0], lL: [-0.7, 0, 0.1], kL: [0.8, 0, 0] }), k(1, MAN)] },
    // se joga em cima, de cabeça
    man_lunge: { dur: 0.46, keys: [k(0, MAN), k(0.3, { ...MAN, h: -0.25, sp: [0.9, 0, 0], hd: [0.1, 0, 0], ...{ sL: [0.6, 0, 0.4], sR: [0.6, 0, -0.4] }, kL: [1.0, 0, 0], kR: [1.0, 0, 0] }), k(0.55, { ...MAN, h: -0.05, sp: [1.0, 0, 0], hd: [-0.2, 0, 0], sL: [-1.7, 0, 0.3], eL: [-0.3, 0, 0], sR: [-1.7, 0, -0.3], eR: [-0.3, 0, 0], lL: [-1.0, 0, 0.1], kL: [0.4, 0, 0], lR: [0.6, 0, -0.1], kR: [0.2, 0, 0] }), k(1, MAN)] },
  });

  // ======================= AMIGO IMAGINÁRIO =======================
  // ai_*: a criatura curvada de O Segredo na Ilha — não anda, DESLIZA (o manto arrasta pelo chão), o capuz pende para a
  // frente e os braços secos e compridos pendem soltos; ataca em arcos largos e lentos de garra, chicoteia com o corpo
  // (os tentáculos vêm junto) e se curva sobre a vítima para despejar a tinta do rosto.
  const AI = { h: -0.06, hip: [0, 0, 0], sp: [0.55, 0, 0], hd: [0.2, 0, 0], sL: [-0.55, 0, 0.18], eL: [-0.5, 0, 0], sR: [-0.55, 0, -0.18], eR: [-0.5, 0, 0], lL: [0, 0, 0], kL: [0.2, 0, 0], lR: [0, 0, 0], kR: [0.2, 0, 0] };
  const neg = (a) => a && [a[0], -a[1], -a[2]];
  const mir = (p) => {
    const o = { ...p };
    for (const [a, b] of [['sL', 'sR'], ['eL', 'eR'], ['lL', 'lR'], ['kL', 'kR']]) { o[a] = neg(p[b]); o[b] = neg(p[a]); }
    for (const j of ['sp', 'hd', 'hip']) if (p[j]) o[j] = neg(p[j]);
    return o;
  };
  const both = (x, z, e) => ({ sL: [x, 0, z], eL: [e, 0, 0], sR: [x, 0, -z], eR: [e, 0, 0] });
  // garra: o braço sobe aberto bem alto e rasga em diagonal por cima, o corpo inteiro gira junto
  const clawWind = { ...AI, h: -0.02, sp: [0.35, -0.55, 0.08], hd: [0.05, 0.3, 0], sR: [-2.7, -0.2, -0.75], eR: [-0.5, 0, 0], sL: [-0.4, 0, 0.35], eL: [-0.4, 0, 0] };
  const clawHit = { ...AI, h: -0.14, sp: [0.85, 0.6, -0.05], hd: [0.4, -0.15, 0], sR: [-0.8, 0.95, -0.05], eR: [-0.1, 0, 0], sL: [-0.2, 0, 0.5], eL: [-0.6, 0, 0] };
  // chicote: o corpo enrola para trás e desenrola de uma vez (o manto e os tentáculos varrem)
  const lashWind = { ...AI, sp: [0.3, -0.85, 0.12], hd: [0.1, 0.45, 0], hip: [0, -0.4, 0], sR: [-1.1, -0.9, -1.0], eR: [-1.3, 0, 0], sL: [-0.3, 0.3, 0.6], eL: [-0.3, 0, 0] };
  const lashHit = { ...AI, h: -0.1, sp: [0.7, 0.85, -0.12], hd: [0.3, -0.4, 0], hip: [0, 0.5, 0], sR: [-1.55, 1.15, -0.2], eR: [0, 0, 0], sL: [-0.2, 0, 0.9], eL: [-0.2, 0, 0] };
  const pourReach = { ...AI, h: -0.08, sp: [0.85, 0, 0], hd: [0.35, 0, 0], sL: [-1.45, -0.25, 0.25], eL: [-0.5, 0, 0], sR: [-1.45, 0.25, -0.25], eR: [-0.5, 0, 0] };
  const pourHold = { ...AI, h: -0.12, sp: [1.05, 0, 0], hd: [0.7, 0, 0], sL: [-1.25, -0.55, 0.1], eL: [-1.25, 0, 0], sR: [-1.25, 0.55, -0.1], eR: [-1.25, 0, 0] };
  const bellOpen = { ...AI, h: 0.02, sp: [-0.12, 0, 0], hd: [-0.55, 0, 0], ...both(-0.5, 1.45, -0.25) };
  const guard = { ...AI, h: -0.12, sp: [0.75, 0, 0], hd: [0.5, 0, 0], sL: [-1.75, -0.75, 0.1], eL: [-1.6, 0, 0], sR: [-1.75, 0.75, -0.1], eR: [-1.6, 0, 0] };
  const glide = (lean, arms, sway) => ({ ...AI, h: -0.08, sp: [lean, 0, sway], hd: [-0.15, 0, -sway], sL: [arms, 0, 0.45], eL: [-0.35, 0, 0], sR: [arms, 0, -0.45], eR: [-0.35, 0, 0], kL: [0.3, 0, 0], kR: [0.3, 0, 0] });
  const side = (y) => ({ ...AI, sp: [0.6, y, y * 0.5], hd: [0.2, -y * 1.2, 0] });
  const back = { ...AI, sp: [0.4, 0, 0], hd: [0.3, 0, 0], ...both(-0.9, 0.3, -0.8) };
  Object.assign(CLIPS, {
    // deslizando: curvado, braços arrastando para trás, o corpo balança de um lado para o outro
    ai_run: { dur: 0.8, loop: true, keys: [k(0, glide(0.85, 0.7, 0.08)), k(0.5, { ...glide(0.9, 0.8, -0.08), h: -0.12 }), k(1, glide(0.85, 0.7, 0.08))] },
    ai_walk: { dur: 1.2, loop: true, keys: [k(0, glide(0.65, 0.2, 0.06)), k(0.5, { ...glide(0.7, 0.3, -0.06), h: -0.1 }), k(1, glide(0.65, 0.2, 0.06))] },
    ai_strafe_L: { dur: 1.0, loop: true, keys: [k(0, side(0.25)), k(0.5, { ...side(0.3), h: -0.1 }), k(1, side(0.25))] },
    ai_strafe_R: { dur: 1.0, loop: true, keys: [k(0, side(-0.25)), k(0.5, { ...side(-0.3), h: -0.1 }), k(1, side(-0.25))] },
    ai_walk_back: { dur: 1.2, loop: true, keys: [k(0, back), k(0.5, { ...back, h: -0.1, sp: [0.42, 0, 0] }), k(1, back)] },
    ai_dash: { dur: 0.4, loop: true, keys: [k(0, glide(1.05, 1.0, 0)), k(1, { ...glide(1.1, 1.1, 0), h: -0.14 })] },
    // garras secas (direita / esquerda)
    ai_claw_r: { dur: 0.36, keys: [k(0, AI), k(0.3, clawWind), k(0.55, clawHit), k(1, AI)] },
    ai_claw_l: { dur: 0.36, keys: [k(0, AI), k(0.3, mir(clawWind)), k(0.55, mir(clawHit)), k(1, AI)] },
    // chicote de tentáculo (para os dois lados)
    ai_lash: { dur: 0.44, keys: [k(0, AI), k(0.35, lashWind), k(0.55, lashHit), k(0.75, lashHit), k(1, AI)] },
    ai_lash_l: { dur: 0.44, keys: [k(0, AI), k(0.35, mir(lashWind)), k(0.55, mir(lashHit)), k(0.75, mir(lashHit)), k(1, AI)] },
    // dez garras: as duas mãos sobem e rasgam em sequência, direita e esquerda
    ai_rake: { dur: 0.48, keys: [
      k(0, AI),
      k(0.18, { ...AI, h: 0, sp: [0.2, 0, 0], hd: [-0.1, 0, 0], ...both(-2.7, 0.6, -0.4) }),
      k(0.4, { ...AI, h: -0.12, sp: [0.8, 0.35, 0], hd: [0.35, 0, 0], sR: [-0.7, 0.7, -0.1], eR: [-0.1, 0, 0], sL: [-2.6, 0, 0.6], eL: [-0.4, 0, 0] }),
      k(0.68, { ...AI, h: -0.14, sp: [0.9, -0.35, 0], hd: [0.4, 0, 0], sR: [-0.6, 0.5, -0.2], eR: [-0.1, 0, 0], sL: [-0.7, -0.7, 0.1], eL: [-0.1, 0, 0] }),
      k(1, AI),
    ] },
    // RASGAR O QUADRO: cruza os braços bem alto e rasga para fora e para baixo, como quem rasga uma tela
    ai_tear: { dur: 0.64, keys: [
      k(0, AI),
      k(0.35, { ...AI, h: 0.04, sp: [-0.05, 0, 0], hd: [-0.35, 0, 0], sL: [-2.9, -0.45, 0.05], eL: [-0.6, 0, 0], sR: [-2.9, 0.45, -0.05], eR: [-0.6, 0, 0] }),
      k(0.58, { ...AI, h: -0.2, sp: [0.95, 0, 0], hd: [0.55, 0, 0], ...both(-0.9, 1.25, -0.05) }),
      k(0.8, { ...AI, h: -0.22, sp: [1.0, 0, 0], hd: [0.6, 0, 0], ...both(-0.7, 1.35, -0.05) }),
      k(1, AI),
    ] },
    // ERGUER PELOS TENTÁCULOS: afunda e arranca para cima com as duas garras
    ai_up: { dur: 0.46, keys: [k(0, AI), k(0.3, { ...AI, h: -0.3, sp: [1.0, 0, 0], hd: [0.4, 0, 0], ...both(-0.35, 0.3, -0.2) }), k(0.6, { ...AI, h: 0.06, sp: [-0.1, 0, 0], hd: [-0.4, 0, 0], ...both(-2.85, 0.4, -0.3) }), k(1, AI)] },
    // ESMAGAR: se ergue alto e desaba com o capuz e as garras no chão
    ai_down: { dur: 0.5, keys: [
      k(0, AI),
      k(0.35, { ...AI, h: 0.06, sp: [-0.15, 0, 0], hd: [-0.4, 0, 0], ...both(-2.9, 0.5, -0.6) }),
      k(0.58, { ...AI, h: -0.38, sp: [1.2, 0, 0], hd: [0.55, 0, 0], ...both(-1.05, 0.3, -0.1) }),
      k(0.8, { ...AI, h: -0.38, sp: [1.2, 0, 0], hd: [0.55, 0, 0], ...both(-1.0, 0.3, -0.1) }),
      k(1, AI),
    ] },
    // DESABAR (no ar): mergulha com o capuz à frente e as garras abertas
    ai_air: { dur: 0.46, keys: [k(0, { ...AI, sp: [0.2, 0, 0], hd: [-0.2, 0, 0], ...both(-2.6, 0.8, -0.6) }), k(0.4, { ...AI, sp: [1.1, 0, 0], hd: [0.4, 0, 0], ...both(-1.1, 0.35, -0.1) }), k(1, { ...AI, sp: [1.0, 0, 0], hd: [0.3, 0, 0], ...both(-0.9, 0.3, -0.2) })] },
    // TENTÁCULO (□): arremessa o braço à frente e o tentáculo sai junto
    ai_fling: { dur: 0.56, keys: [
      k(0, AI),
      k(0.35, { ...AI, sp: [0.4, -0.5, 0], hd: [0.1, 0.4, 0], sR: [-2.3, -0.4, -0.8], eR: [-0.9, 0, 0] }),
      k(0.55, { ...AI, h: -0.1, sp: [0.8, 0.35, 0], hd: [0.3, -0.2, 0], sR: [-1.55, 0.1, -0.1], eR: [0, 0, 0], sL: [-0.2, 0, 0.6], eL: [-0.3, 0, 0] }),
      k(1, { ...AI, sp: [0.75, 0.3, 0], hd: [0.3, -0.2, 0], sR: [-1.5, 0.1, -0.1], eR: [0, 0, 0] }),
    ] },
    // aponta a garra (Agarrão)
    ai_point: { dur: 0.5, keys: [
      k(0, AI),
      k(0.5, { ...AI, sp: [0.6, 0.35, 0], hd: [0.15, -0.3, 0], sR: [-1.6, 0.1, -0.1], eR: [-0.15, 0, 0], sL: [-0.3, 0, 0.45], eL: [-0.5, 0, 0] }),
      k(1, { ...AI, sp: [0.62, 0.38, 0], hd: [0.15, -0.32, 0], sR: [-1.62, 0.1, -0.1], eR: [-0.1, 0, 0], sL: [-0.3, 0, 0.45], eL: [-0.5, 0, 0] }),
    ] },
    // DERRETER: agarra a cabeça da vítima e curva o capuz sobre o rosto dela — a tinta despeja
    ai_pour: { dur: 1.2, keys: [
      k(0, AI), k(0.2, pourReach), k(0.32, pourHold),
      k(0.45, { ...pourHold, sp: [1.1, 0.06, 0.04] }), k(0.6, { ...pourHold, sp: [1.08, -0.06, -0.04] }), k(0.75, { ...pourHold, sp: [1.1, 0.04, 0.03] }),
      k(0.86, pourHold), k(1, AI),
    ] },
    // O SINO: abre os braços, joga o capuz para trás e o corpo inteiro treme a cada badalada
    ai_bell: { dur: 1.2, keys: [
      k(0, AI), k(0.18, bellOpen),
      k(0.26, { ...bellOpen, sp: [-0.18, 0, 0.1], hd: [-0.6, 0, 0.12] }), k(0.34, bellOpen),
      k(0.5, { ...bellOpen, sp: [-0.18, 0, -0.1], hd: [-0.6, 0, -0.12] }), k(0.58, bellOpen),
      k(0.74, { ...bellOpen, h: 0.05, sp: [-0.22, 0, 0.12], hd: [-0.66, 0, 0.14] }), k(0.85, bellOpen),
      k(1, AI),
    ] },
    // DISSOLVER: se encolhe e afunda na própria tinta
    ai_dissolve: { dur: 0.9, keys: [
      k(0, AI),
      k(0.3, { ...AI, h: -0.45, sp: [1.25, 0, 0], hd: [0.6, 0, 0], sL: [-0.9, -0.8, 0.1], eL: [-2.0, 0, 0], sR: [-0.9, 0.8, -0.1], eR: [-2.0, 0, 0] }),
      k(0.75, { ...AI, h: -0.5, sp: [1.3, 0, 0], hd: [0.65, 0, 0], sL: [-0.9, -0.8, 0.1], eL: [-2.1, 0, 0], sR: [-0.9, 0.8, -0.1], eR: [-2.1, 0, 0] }),
      k(1, AI),
    ] },
    // braços cruzados na frente do capuz
    ai_block: { dur: 0.3, keys: [k(0, AI), k(0.6, guard), k(1, guard)] },
    ai_block_hit: { dur: 0.25, keys: [k(0, { ...guard, h: -0.16, sp: [0.55, 0, 0], hd: [0.3, 0, 0] }), k(1, guard)] },
    // carga: curvado, braços abertos, a tinta escorrendo mais forte
    ai_charge: { dur: 0.9, loop: true, keys: [
      k(0, { ...AI, h: -0.12, sp: [0.8, 0, 0], hd: [0.45, 0, 0], ...both(-0.5, 0.85, -0.7) }),
      k(0.5, { ...AI, h: -0.15, sp: [0.85, 0, 0.05], hd: [0.5, 0, 0.06], ...both(-0.55, 0.9, -0.75) }),
      k(1, { ...AI, h: -0.12, sp: [0.8, 0, 0], hd: [0.45, 0, 0], ...both(-0.5, 0.85, -0.7) }),
    ] },
    // FRENESI DE SANGUE: se ergue, abre tudo e o corpo convulsiona
    ai_frenzy: { dur: 0.9, keys: [
      k(0, AI),
      k(0.25, { ...AI, h: 0.06, sp: [-0.3, 0, 0], hd: [-0.7, 0, 0], ...both(-2.4, 1.0, -0.4) }),
      k(0.4, { ...AI, h: 0.04, sp: [-0.25, 0.15, 0.1], hd: [-0.6, 0.2, 0.15], ...both(-2.5, 1.05, -0.3) }),
      k(0.55, { ...AI, h: 0.06, sp: [-0.3, -0.15, -0.1], hd: [-0.7, -0.2, -0.15], ...both(-2.4, 1.0, -0.4) }),
      k(0.8, { ...AI, h: -0.15, sp: [0.9, 0, 0], hd: [0.4, 0, 0], ...both(-0.8, 0.9, -0.6) }),
      k(1, AI),
    ] },
  });

  // ======================= NUBI (Escriptas) =======================
  // inquietantemente calma: apoiada na bengala fincada um pouco à frente (o braço direito desce em diagonal, a bengala
  // segue o antebraço), a mão esquerda à frente do corpo, o queixo baixo e o olhar fixo; respira devagar e inclina a
  // cabeça de leve, como quem observa o oponente
  const NB = {
    h: -0.02, hip: [0, 0, 0], sp: [0.04, 0, 0], hd: [0.12, 0, 0.06],
    sR: [-0.38, 0, -0.06], eR: [-0.3, 0, 0], sL: [-0.5, 0, -0.42], eL: [-1.1, 0, 0],
    lL: [-0.05, 0, 0.04], kL: [0.08, 0, 0], lR: [0.05, 0, -0.03], kR: [0.06, 0, 0],
  };
  Object.assign(CLIPS, {
    idle_nubi: { dur: 3.2, loop: true, keys: [
      k(0, NB),
      k(0.28, { ...NB, sp: [0.06, 0.02, 0], hd: [0.14, 0.12, 0.1], sL: [-0.52, 0, -0.44] }),
      k(0.55, { ...NB, sp: [0.03, -0.02, 0], hd: [0.08, -0.05, 0.03], eL: [-1.14, 0, 0] }),
      k(0.8, { ...NB, sp: [0.05, 0, 0], hd: [0.11, 0.04, 0.08] }),
      k(1, NB),
    ] },
    // conjurando (Carniçal da Esfinge, rituais longos): as duas mãos na bengala à frente do corpo e a cabeça baixa —
    // o Lodo sai dos olhos e da boca
    nubi_ritual: { dur: 1.2, loop: true, keys: [
      k(0, { ...NB, h: -0.05, sp: [0.16, 0, 0], hd: [0.5, 0, 0], sR: [-0.85, 0, -0.28], eR: [-0.55, 0, 0], sL: [-0.85, 0, 0.28], eL: [-0.55, 0, 0] }),
      k(0.5, { ...NB, h: -0.06, sp: [0.2, 0, 0], hd: [0.56, 0, 0.03], sR: [-0.88, 0, -0.28], eR: [-0.55, 0, 0], sL: [-0.88, 0, 0.28], eL: [-0.55, 0, 0] }),
      k(1, { ...NB, h: -0.05, sp: [0.16, 0, 0], hd: [0.5, 0, 0], sR: [-0.85, 0, -0.28], eR: [-0.55, 0, 0], sL: [-0.85, 0, 0.28], eL: [-0.55, 0, 0] }),
    ] },
  });
}

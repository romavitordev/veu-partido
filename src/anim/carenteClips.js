// O CARENTE (tools/blender/char_carente.py; characters/carente.js). As mesmas juntas dos lutadores: os braços a mais, a cauda e
// o ferrão são de models/carenteProps.js.
//   idle_carente  curvado sobre a presa, os braços da frente pendurados; a cabeça se inclina de lado, como quem não entendeu
//   run_carente   o corpo deitado para a frente, os braços esticados para alcançar
//   vic_carente   encolhido no chão, abraçando os próprios joelhos e se balançando
export function addCarenteClips(CLIPS, k) {
  const STAND = { h: -0.14, hip: [0.1, 0, 0], sp: [0.3, 0, 0], hd: [-0.3, 0, 0], sL: [-0.55, 0, 0.4], eL: [-0.75, 0, 0], sR: [-0.55, 0, -0.4], eR: [-0.75, 0, 0], lL: [-0.55, 0, 0.16], kL: [0.7, 0, 0], lR: [-0.1, 0, -0.18], kR: [0.5, 0, 0] };
  const RUN = { h: -0.2, hip: [0.3, 0, 0], sp: [0.45, 0, 0], hd: [-0.65, 0, 0], sL: [-1.5, 0, 0.35], eL: [-0.35, 0, 0], sR: [-1.5, 0, -0.35], eR: [-0.35, 0, 0] };
  const HUG = { h: -0.62, hip: [0.12, 0, 0], sp: [0.7, 0, 0], hd: [0.25, 0, 0], sL: [-1.0, -0.75, 0.1], eL: [-1.5, 0, 0], sR: [-1.0, 0.75, -0.1], eR: [-1.5, 0, 0], lL: [-1.75, 0, 0.12], kL: [2.1, 0, 0], lR: [-1.65, 0, -0.12], kR: [2.05, 0, 0] };
  Object.assign(CLIPS, {
    idle_carente: { dur: 3.4, loop: true, keys: [
      k(0, STAND), k(0.25, { ...STAND, h: -0.16, sp: [0.35, 0.05, 0], hd: [-0.34, 0.05, 0.05] }),
      k(0.5, { ...STAND, h: -0.15, sp: [0.32, 0.1, 0.03], hd: [-0.32, -0.1, 0.34], sR: [-0.75, 0, -0.35] }),
      k(0.72, { ...STAND, h: -0.15, sp: [0.32, 0.08, 0.03], hd: [-0.3, -0.12, 0.36], sR: [-0.7, 0, -0.35] }), k(1, STAND)] },
    run_carente: { dur: 0.5, loop: true, keys: [
      k(0, { ...RUN, sp: [0.45, 0.14, 0], lL: [-1.05, 0, 0.1], kL: [0.6, 0, 0], lR: [0.65, 0, -0.1], kR: [0.8, 0, 0] }),
      k(0.25, { ...RUN, h: -0.12, sL: [-1.3, 0, 0.4], lL: [-0.3, 0, 0.1], kL: [0.35, 0, 0], lR: [-0.1, 0, -0.1], kR: [1.4, 0, 0] }),
      k(0.5, { ...RUN, sp: [0.45, -0.14, 0], lL: [0.65, 0, 0.1], kL: [0.8, 0, 0], lR: [-1.05, 0, -0.1], kR: [0.6, 0, 0] }),
      k(0.75, { ...RUN, h: -0.12, sR: [-1.3, 0, -0.4], lL: [-0.1, 0, 0.1], kL: [1.4, 0, 0], lR: [-0.3, 0, -0.1], kR: [0.35, 0, 0] }),
      k(1, { ...RUN, sp: [0.45, 0.14, 0], lL: [-1.05, 0, 0.1], kL: [0.6, 0, 0], lR: [0.65, 0, -0.1], kR: [0.8, 0, 0] })] },
    vic_carente: { dur: 3, loop: true, keys: [
      k(0, HUG), k(0.25, { ...HUG, hip: [0.24, 0, 0], hd: [0.32, 0.1, 0] }), k(0.5, HUG), k(0.75, { ...HUG, hip: [0.02, 0, 0], hd: [0.1, -0.12, 0.12] }), k(1, HUG)] },
  });
}

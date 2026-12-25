// ARTHUR (Calamidade), SOLO DO ABUTRE (specials/eliteShot.js): um braço só, então o tiro certo é DEITADO, com o bipé no chão.
//   abutre_saca    a mão vai por cima do ombro até a capa da guitarra e volta com o rifle em pé
//   abutre_deita   de bruços, apoiado no cotovelo, o rosto na luneta (o braço e a arma: anim/aim.js, modo bipé)
//   abutre_tiro    o mesmo, com o solavanco do disparo
export function addAbutreClips(CLIPS, k) {
  const pe = { lL: [-0.12, 0, 0.12], kL: [0.15, 0, 0], lR: [0.1, 0, -0.14], kR: [0.05, 0, 0], h: -0.03 };
  const capa = { ...pe, sp: [0.12, -0.3, 0.06], hd: [0.1, 0.5, 0.04], sR: [-2.75, 0.1, -0.2], eR: [-2.25, 0, 0], sL: [0, 0, 0.12], eL: [0, 0, 0] };
  const pronto = { ...pe, sp: [-0.05, 0.22, 0], hd: [0.06, -0.15, 0.05], sR: [-1.1, 0.1, -0.25], eR: [-1.95, 0, 0], sL: [0, 0, 0.12], eL: [0, 0, 0] };
  const chao = { h: -0.755, hip: [1.42, 0.1, 0], sp: [-0.34, 0, 0.05], hd: [-0.86, -0.1, 0.12], sR: [-2.2, 0.2, -0.3], eR: [-1.1, 0, 0], sL: [0.1, 0, 0.35], eL: [-0.2, 0, 0], lL: [-0.04, 0, 0.3], kL: [0.12, 0, 0], lR: [0.02, 0, -0.24], kR: [0.06, 0, 0] };
  Object.assign(CLIPS, {
    abutre_saca: { dur: 0.6, keys: [k(0, { ...pe, sR: [-0.2, 0, -0.15], eR: [-0.3, 0, 0] }), k(0.42, capa), k(0.58, capa), k(1, pronto)] },
    abutre_deita: { dur: 0.5, keys: [k(0, chao), k(1, chao)] },
    abutre_tiro: { dur: 0.7, keys: [k(0, chao), k(0.1, { ...chao, sp: [-0.44, 0, 0.05], hd: [-0.96, -0.1, 0.12], h: -0.74 }), k(1, chao)] },
  });
}

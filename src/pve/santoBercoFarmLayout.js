// Configuração central da Noite na Fazenda (Ato 1).
// O PASTO DA JENNIFER (dono, 2026-12-13: "está muito apertado ali, elas poderiam ter um lugar próprio e mais aberto, o
// labirinto atrapalha bastante"): a vaca e a Fazendeira saíram da Fazenda (entre os celeiros, o feno e as estátuas do
// Labirinto) para o campo plano a LESTE, entre o Hotel, a casa 4 e o bosquete da Torre — medido nas superfícies reais
// do mapa (arena/santoBercoCampo.js): 8,8 m livres até a casa mais perto, chão plano (y 0, onde as criaturas andam),
// 42 m do Labirinto, e as criaturas chegam por 7 caminhos abertos (norte, nordeste, sudeste, sul e oeste). Na região
// da Fazenda não sobra chão plano com mais de ~5 m livres (o que é aberto lá é a encosta do morro).
export const FARM = {
  cow: { x: 42, z: -6, yaw: 0.35, radius: 1.4 },
  // a dona a 4 m, a oeste (do lado de quem chega pela estrada; 4,8 m livres), sem ficar entre a vaca e as criaturas
  fazendeira: { x: 38.4, z: -7.6 },
  layoutReview: { status: 'reviewed', cowClearance: 8.8, fazendeiraClearance: 4.8 },

  hp: { easy: 1250, normal: 950, hard: 900, superhard: 850, annihilation: 800 },
  calm: 22,
  calmRange: 2.6,
  safeRange: 4,
  rest: 0.12,
  preyChance: 0.5,
  // de 10 a 16 m da vaca, nos caminhos abertos (cada ponto com 3 a 6 m livres, medido)
  spawns: [[42, 7], [54.1, -1.1], [45.7, -15.3], [42, -18], [51.2, -15.2], [38.3, 3.3], [26, -6], [46.9, -18.1]],
  spawnAway: 6,
  // A JENNIFER MORREU (dono, 2026-12-18: "as ondas restantes vem ainda mais fortes"): quanto a vida e o dano das criaturas
  // sobem dali até o fim da noite, inclusive os da onda em curso (só o dano). PROPOSTA: os números.
  mourn: { hp: 1.35, dealt: 1.25, barks: [[0.6, 5], [6.2, 5.5], [12.4, 6.5], [19.6, 5, 'thiago']] }, // barks: [quando (s), quanto tempo na tela, quem fala (sem nada: a Fazendeira)]
  grumble: ['QUEM QUE IRRITOU A MINHA VACA?!', 'LARGA A PEQUENINA!', 'ELES ESTÃO NA JENNIFER!'],

  // O CELEIRO DO PASTO (dono, 2026-12-22: "Celeiro junto ao pasto"; D12/D13 e o cânone do ep. 11: as criaturas da névoa
  // não entram no celeiro). Na metade da noite a Jennifer é levada para dentro; as criaturas que vinham por ela atacam a
  // PORTA (vida própria) e quem joga conserta SEGURANDO o interagir; a porta caiu = ela foge de volta para a estaca e fica
  // exposta; na onda final a névoa grossa arromba o celeiro e ela sai de novo. Um galpão vermelho a leste da vaca, a porta
  // virada para ela (o lado oeste). PROPOSTA: tudo (posição medida no mapa em 2026-12-22, ver o teste do celeiro).
  barn: {
    x: 48.2, z: -8.4, hw: 2.1, hd: 1.7, wall: 2.5, roof: 1.25,
    shelterAt: 0.5, // depois de vencer esta fração das ondas (sem contar a final)
    door: { hp: 0.6, holdTime: 1.0, repair: 0.22, reach: 2.2, ring: [0.85, 1.0] }, // vida = 60% da vaca; cada segurada conserta 22%
  },

  // A PERSEGUIÇÃO DO MANANCIAL (D12; pve/manancial.js): da porta do celeiro, por trás do Hotel (norte), em volta do Labirinto e pelo arco
  // até a árvore oca no Bosque. 77 m; o caminho tem pelo menos 1,8 m livres de cada lado (tests/manancial.test.js mede).
  chase: {
    route: [[45.2, -8.4], [44.6, -1.8], [38, -2.6], [25, -2.8], [17.5, 2], [13.4, 8.6], [8, 14.2], [0, 17], [-5.5, 22], [-8.5, 26.5], [-8.9, 31.5]],
    speed: { run: 7.1, close: 8.6, far: 5.4 }, // quem joga corre a 7,5: dá para seguir, não para alcançar
    close: 4, far: 11, wait: 17, resume: 12, // distâncias de quem está mais perto dele (m)
    wound: 0.12, // o que ele tira da Jennifer (nunca a derruba abaixo da metade)
    pack: { easy: 1, normal: 1, hard: 2, superhard: 2, annihilation: 3 },
    ambush: [{ leg: 3, at: [28.5, -3] }, { leg: 6, at: [11.6, 10.6] }, { leg: 9, at: [-6.5, 23.4] }], // ao chegar a este ponto do caminho
    tree: { x: -9, z: 35.6, yaw: Math.PI, r: 1.45 }, // o oco virado para o sul, de onde o grupo chega
    den: [-9.1, 34.85], stand: [-9, 32.6], // encolhido na boca do oco; onde a luta começa
    meet: 7.5,
    daze: { at: 0.5, time: 3 },
    returnTime: 15, // o tempo de voltar os 77 m antes da onda final
  },

  // Props, indicador de vida e câmera ficam neste mesmo layout para uma futura troca de pasto coerente.
  stake: { forward: 2.6, height: 0.65, radiusTop: 0.09, radiusBottom: 0.11, length: 1.3 },
  chain: { neckForward: 1.5, neckHeight: 1.35, stakeTop: 1.0, segments: 7, sag: 0.35, linkRadius: 0.05, tubeRadius: 0.016 },
  healthRing: { inner: 2.0, outer: 2.2, segments: 48, y: 0.05, backY: 0.04 },
  camera: {
    talk: { distance: 3.4, height: 1.75, lookHeight: 1.35, fov: 45, defaultPlayerOffset: 1.6 },
    intro: {
      cow: { duration: 2.4, fov: 46, start: [-6, 3.4, 7], travel: [2, -0.8, -2], look: [-0.5, 1.4, -0.5] }, // de sudoeste: o ponto antigo (+7, +8) caía dentro da sebe do Labirinto
      fazendeira: { duration: 1.8, fov: 40, start: [0.9, 2.0, 3.6], travel: [-0.3, 0, -0.5], look: [-0.3, 1.7, 0] },
    },
  },
};

// Valores globais de combate. Tudo que for "regra do jogo" e não de um
// personagem específico mora aqui. Os personagens podem sobrescrever
// a maioria desses valores no próprio arquivo de definição.

export const COMBAT = {
  maxHealth: 1500, // igual para todos (os Portadores aguentam mais); o número não aparece na tela
  maxEnergy: 100,
  startEnergy: 30,
  energyRegen: 2.5, // por segundo, passivo
  chargeRate: 32, // por segundo enquanto segura a Carga de Poder

  // Dano base de TODOS os especiais ofensivos. Nenhum especial deve ser
  // mais forte só por ser mais elaborado visualmente.
  specialDamage: 250,
  specialEnergyCost: 50,
  specialCooldown: 14,
  // preparo do especial: o lutador concentra a energia e fica VULNERÁVEL — um projétil (ou qualquer golpe)
  // nesse momento interrompe o especial (a sanidade gasta se perde; recarga curta)
  specialStartup: { time: 0.45, interruptedCooldown: 4 },

  // COMANDOS DE CARGA (como no Storm): △ → ○ = habilidade; △ → △ → ○ = especial. Cada △ só vale por um instante — a
  // sequência precisa ser tocada seguida. Nada fica "guardado": segurar △ para carregar e depois apertar ○ é ataque normal
  cargaWindow: 0.45, // segundos para o próximo toque da sequência (△ ou ○) depois de cada △
  cargaComboWindow: 0.4, // △ → ○ / △ → □: tempo máximo entre soltar o △ e apertar o segundo botão
  // Comandos de duas teclas (ex.: Energia + Pulo). Tolerância entre os toques.
  chordWindow: 0.16,

  comboChainGrace: 0.22, // tempo extra após um golpe para encadear o próximo

  gravity: 32,
  jumpVelocity: 11.5,
  doubleJumpVelocity: 9, // pulo duplo dos campos abertos (arena.movement): soma ~1,3 m ao pulo de ~2 m
  moveSpeed: 7.5,
  chargeMoveSpeed: 0.45, // carregando andando: anda a 45% da velocidade...
  chargeMoveRate: 0.5, // ...e carrega a 50% da velocidade parada
  bodyRadius: 0.5,
  bodyHeight: 1.8,

  hitstun: 0.32,
  // golpes físicos da sequência seguram o alvo até o próximo golpe chegar (combo contínuo, como no Storm;
  // só a substituição tira do combo)
  meleeHitstun: 0.55,
  launchHitstun: 0.85,
  hitstop: 0.055, // congelamento rápido no impacto

  roundTime: 150, // cabe a vida de 1500 (1,5× os 99 s de quando a vida era 1000)
  roundsToWin: 2,

  // ---- V2: defesa ----
  block: {
    meleeChip: 0.15, // fração do dano físico que passa pela defesa
    rangedChip: 0.35, // fração do dano à distância/habilidade que passa
    maxGuard: 100, // "resistência" da defesa — não dura para sempre
    guardDamage: 0.9, // quanto cada ponto de dano bloqueado gasta da defesa
    guardRegen: 28, // por segundo, após guardRegenDelay sem bloquear
    guardRegenDelay: 0.7,
    breakStun: 1.0, // atordoamento quando a defesa quebra
    specialGuardDamage: 70, // especial defendido (parado) gasta muito da defesa
    specialChip: 0.1, // e passa 10% do dano
    attackerRecoil: 0.22, // quem bate na defesa fica exposto (contra-ataque)
    pushback: 2.2,
    arc: 110, // só bloqueia golpes vindos da frente (graus)
    turnRate: 5, // parado na defesa, gira devagar para acompanhar o adversário (laterais podem passar)
    // Perfect Block para TODOS: defender no instante do impacto anula o dano e abre o atacante
    perfect: { window: 0.1, counterStun: 0.35 },
  },
  // ---- V2: esquiva (padrão; personagens podem sobrescrever em `dodge`) ----
  dodge: {
    distance: 4.2,
    duration: 0.26,
    iframes: 0.18, // invulnerabilidade no início
    cooldown: 0.6,
    cancelAfter: 0.45, // fração da esquiva a partir da qual pode contra-atacar
    charges: 4, // barra de esquivas
    damagePerCharge: 70, // a cada 70 de dano recebido recupera 1 esquiva
    emptyLockout: 3, // gastou TODAS: por esse tempo (s) o dano recebido não conta para recarregar
  },
  // ---- Dashes ----
  // A/× + A/× (toque duplo no pulo) = dash curto para frente
  // △/Y + A/× = dash longo que persegue o adversário (Joui: teleporte no lugar)
  dash: {
    doubleTapWindow: 0.32,
    short: { distance: 5, duration: 0.22, cooldown: 0.35, energyCost: 0, stopAt: 1.3 },
    long: { distance: 14, duration: 0.42, cooldown: 1.0, energyCost: 10, stopAt: 1.4, homing: true },
    // passo da defesa (Storm 4): segurando Defesa + direção, emenda passos rápidos para lá, de frente para o rival
    step: { distance: 2.6, duration: 0.2, cooldown: 0.2, energyCost: 0, stopAt: 0 },
  },
  // ---- Agarrão: Defesa + ○/B. Curta distância, NÃO pode ser defendido (só esquivado) ----
  grab: {
    range: 1.35,
    arc: 70,
    reach: [0.1, 0.24], // janela em que agarra
    whiffRecovery: 0.75, // errar deixa exposto
    holdTime: 0.3, // segura antes de arremessar
    damage: 70,
    knockback: 9,
    cooldown: 1.2,
  },
  // ---- Escala de dano em combo: cada acerto seguido no mesmo combo vale menos ----
  comboScaling: [1, 1, 0.9, 0.8, 0.72, 0.65, 0.58, 0.5],
  comboScalingFloor: { special: 0.75, grab: 0.75 }, // especial e agarrão nunca caem abaixo disso
  maxLaunchesPerCombo: 1, // depois do 1º lançamento, novos "lançamentos" viram empurrão
  // ---- Limite de combo (todos): passou de `time` s ou `hits` acertos seguidos, os golpes param de segurar e quem apanha
  // escapa com um instante invulnerável (antes os combos chegavam a 5–7 s de hitstun direto). Especial e agarrão contam,
  // mas não são cortados no meio
  comboBreak: { time: 3.0, hits: 12, iframes: 0.5 },
  // ---- Pausa no impacto por peso do golpe ----
  hitstopBy: { light: 0.04, medium: 0.055, heavy: 0.075, launch: 0.11, finisher: 0.14 }, // finisher: último golpe do combo (estalo maior, ver docs/REFERENCIAS-ANIMACAO.md §1)
  // ---- Elementos: ciclo Sangue > Conhecimento > Energia > Morte > Sangue (Medo neutro) ----
  elements: { advantage: 1.15, disadvantage: 0.85 },
  // ---- Substituição: L2 enquanto apanha, gasta 1 carga de esquiva e desvia com um passo curto para o lado ----
  // (perto de onde estava, nunca para as costas do atacante; sem espaço, fica no mesmo lugar)
  substitution: { charges: 1, cooldown: 1.2, iframes: 0.35, sidestep: 1.2, back: 0.4 },
  // ---- Escapar do agarrão: Defesa + ○ logo no começo ----
  grabTech: { window: 0.22, push: 6 },
  // ---- Buffer de comandos (apertou um pouco antes de poder agir) ----
  inputBuffer: 0.12,
  // ---- Levantar depois de ser lançado ----
  wakeupInvuln: 0.35,
  // ---- Barra de Transformação (só quem tem `awakening` no kit: Juan, Kemi, Ferreiro) ----
  // Enche com o dano recebido (fillPerHealth × % da vida perdida). Cheia + vida ≤ healthRatio: segurar △ enche a
  // sanidade e, com ela cheia, mais `overcharge` segundos segurando → a transformação. Zera a cada round.
  storm: { fillPerHealth: 1.4, healthRatio: 0.35, overcharge: 1.0, decay: 1.5 },
  // ---- Combos verticais (dentro de um combo): ↑ + ○ lança para cima, ↓ + ○ derruba ----
  airCombo: { chase: 12.5, maxHits: 3, hang: 2.0, pop: 4.0, chainMult: 0.6, finalMult: 1.2 },
  // ---- Dash de perseguição no meio do combo (× depois de acertar) ----
  // Rush de combo (estilo Storm): △+× depois de acertar um golpe da sequência de ○ — persegue o alvo e a
  // sequência RECOMEÇA do 1º golpe. Sem limite fixo: o que segura é a sanidade (custo por rush), a escala
  // de dano do combo e a Substituição de quem apanha.
  comboDash: { maxPerCombo: Infinity, energyCost: 8 },
  // ---- Queda: caído não toma dano; dá para levantar rolando (× ou L2) ----
  // caído depois do fim de um combo: invulnerável deitado e levantando (~1,5 s) — tempo para os dois carregarem a
  // sanidade (estilo Storm 4). × / L2 logo depois de cair levanta rolando, mais cedo.
  down: { lie: 0.95, techFrom: 0.12, techUntil: 0.6, techDistance: 2.6, techTime: 0.32, getup: 0.55 },
  // ---- Batalha em equipe: troca de personagem (estilo Storm 4) ----
  switch: { cooldown: 5, assistCooldown: 6, invuln: 0.35 }, // vida e sanidade são da equipe
  // BARRA DE EQUIPE (batalha em equipe, estilo Storm 4): enche usando as assistências (cada chamada que sai) e trocando
  // de personagem; vale a partida inteira (não zera por round). Cheia: transformação em equipe e o Especial em Equipe
  // (△ △ △ ○) — ver TODO.md, "EQUIPE — BARRA DE EQUIPE E ESPECIAIS EM EQUIPE"
  // devagar de propósito: ~17 chamadas para encher (≈ uma vez por partida) — o Especial em Equipe é raro numa luta
  teamGauge: { max: 100, assist: 6, swap: 3 },
  // ESPECIAL EM EQUIPE — as assistências avançam em ordem de slot e depois o líder; qualquer acerto inicia a cinemática customizada
  // (combat/teamSpecials.js). Os três golpes de abertura podem ser defendidos/esquivados; nome → retratos → coreografia:
  // todos juntos com o líder no golpe final. Dano TOTAL exato, em escada (pedido do dono: especial normal < especial
  // transformado < em equipe < em equipe transformado): especial normal = specialDamage (250), transformado ≈ 300 (fichas
  // das formas), em equipe = damage, com o líder transformado = formDamage.
  //   openingSpeed/damage: velocidade e dano das investidas de confirmação · banner/cards: duração do nome e dos retratos (os
  //   textos entram um de cada vez, sem sobrepor) · beat: intervalo entre os golpes de cada membro · crewShare: o quanto do
  //   total sai nos golpes individuais (o resto é o golpe final de todos)
  //   REVISÃO DOS DANOS (2026-11-01, medido no jogo contra o Balu — o número da ficha é o total ANTES da escala de combo):
  //   especial normal ~160–240 · especial transformado ~250–300 · em equipe SEM ligação plainDamage · com LIGAÇÃO damage
  //   (a equipe de verdade da lore vale mais) · com o líder transformado, o degrau de cima de cada um
  teamSpecial: { plainDamage: 360, plainFormDamage: 430, damage: 420, formDamage: 500, openingSpeed: 12, openingAssistDamage: 28, openingPlayerDamage: 36, banner: 1.5, cards: 0.95, beat: 0.85, crewShare: 0.5 },
  // ---- Anti-repetição ----
  maxVolleys: 2, // no máximo 2 disparos do mesmo jogador no ar (um terceiro apaga o mais antigo)
  repeat: { after: 2, mult: 0.7, window: 2.5 }, // o mesmo golpe 3x seguidas causa 70% (até variar)
  // Finalizadores: o último golpe de cada sequência escolhe um destes efeitos
  finishers: {
    launch: { knockback: 7, launch: true, hitstun: 0.85 },
    knockdown: { knockback: 3, launch: true, lowLaunch: true, hitstun: 1.0 },
    push: { knockback: 11, launch: true, lowLaunch: true, hitstun: 0.9 }, // afasta E derruba: todo fim de combo derruba
    stun: { knockback: 1, stun: 0.75 },
    launchHigh: { knockback: 0.8, launch: true, high: true, hitstun: 1.4 }, // ↑ + ○: sobe para o combo aéreo
    spike: { knockback: 2, launch: true, spike: true, hitstun: 1.0 }, // fim do combo aéreo: crava no chão
  },
};

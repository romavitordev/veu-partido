// Cor de cada equipe/temporada (fundo dos retratos e etiqueta na seleÃ§Ã£o). Ordo amarelo, Mascarados vermelho, Os Cinco
// verde, Escriptas roxo, Portadores das RelÃ­quias branco-osso. Quem nÃ£o tem equipe (vilÃµes, formas sem origem) usa a prÃ³pria cor.
export const TEAM_COLORS = {
  'Ordo Realitas': '#e8b830',
  Escriptas: '#9a6aff',
  'Os Cinco': '#3ec878',
  Mascarados: '#e83a42',
  Transtornados: '#d0702c',
  'Couraças': '#b8863a', // os donos do Ferro Velho em Hexatombe (Escarlata; Ana e Argano depois): o latão gasto das armaduras (PROPOSTA)
  PSIKOLERA: '#c6f03a', // a banda de Hexatombe (Eloy; Cindy, Franco... depois): verde-ácido de pôster de show (PROPOSTA)
  Vampiros: '#b01020', // os Vampiros de Hexatombe (Raziel e a ceia na Igreja Antiga): vermelho-sangue escuro // a equipe do Cristino em Hexatombe (ApÃ³stolos de Sangue): ferrugem/laranja do lampiÃ£o
  // (2026-10-27) PORTADORES â‰  RELÃQUIAS: quem CARREGA a RelÃ­quia (Juan / Sangue, Arnaldo / Energia, Ferreiro / Morte) fica
  // no branco-osso; quem Ã‰ a RelÃ­quia (O Diabo, O Deus da Morte, A Magistrada, O AnfitriÃ£o) no MAGENTA (o dourado de
  // antes era quase o amarelo da Ordo â€” nenhuma outra equipe usa magenta); e os Sinos de Tenebris (o Estrangeiro e o
  // Amigo ImaginÃ¡rio) no verde-acinzentado do OUTRO LADO
  'RelÃ­quias': '#d63c8c',
  'Outro Lado': '#7fa89a',
  'Santo Berço': '#b0664a', // os Luzidios da vila e das Minas (2026-12-18): o barro e a brasa do cristal vermelho (PROPOSTA)
  'A Vigília': '#7a8aa8', // A Vigília (Treb Ciach, 890): o cinza-azulado das penas do corvo e da noite do Samhain (PROPOSTA)
  // SACRIFÍCIOS (dono, 2026-12-12: "criar uma classe só para os Sacrifícios"): os estigmados do Hexatombe que o Diabo
  // escolheu, um por equipe (Caíto da PSIKOLERA, Damir dos Vampiros, Henri dos Mascarados). É a 2ª equipe deles
  // (teams), a 1ª segue a do Hexatombe; a cor é o osso do estigma gravado na pele (PROPOSTA)
  'Sacrifícios': '#d8cdb4',
  'Ordo Calamitas': '#4a62e0', // a ordem de 67 d.C. (Celestine, Gaius, Amalia, Cornelius): azul-real, nenhuma outra usa
};

export const TEAM_SHORT = { 'Ordo Realitas': 'Ordem', 'Ordo Calamitas': 'Calamitas' }; // cabe no cartÃ£o pequeno

export function teamColor(def) {
  return TEAM_COLORS[def && def.origin] || null;
}

// todas as equipes do personagem: a principal (origin) e as outras (teams) â€” ex.: Arnaldo = Portadores + Ordo Realitas
export function defTeams(def) {
  return def ? [def.origin, ...(def.teams || [])].filter(Boolean) : [];
}

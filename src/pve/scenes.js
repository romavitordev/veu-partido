// CENAS CURTAS DO OUTRO LADO (TODO: "sistema de diálogo em dados", v6.7.0). Cada cena é só dado: quando roda, quem
// fala e a chave do texto. O leitor (ui/DialogueBox.js) mostra a caixa; o Dungeon só pergunta "tem cena para este
// momento?" (pickScene) e não sabe nada de fase nenhuma. O TEXTO mora nas traduções (src/i18n/locales, chaves scene.*),
// então a cena sai no idioma escolhido como o resto da interface.
//
// Formato de uma cena:
//   id       único (vai para run.scenes quando roda: uma vez por tentativa)
//   dungeon  em qual fase (o id de pve/dungeons.js); sem ele, qualquer fase
//   after    { kind, count }: depois da sala do tipo `kind` (fight, waves…) número `count` ficar limpa
//   lines    [{ who, key, if }]
//     who  'player' (quem joga), 'team' (o primeiro do time; a fala some se não houver) ou o id de um personagem
//     key  chave em src/i18n/locales
//     if   'team' / 'solo': a fala só entra com time / sozinho
//
// O texto das falas é PROPOSTA (não é fala do cânone): situação da sala, sem inventar história de personagem.
export const SCENES = [
  {
    id: 'espreitador_copias',
    dungeon: 'espreitador',
    after: { kind: 'fight', count: 1 },
    lines: [
      { who: 'player', key: 'scene.espreitador_copias.1' },
      { who: 'team', key: 'scene.espreitador_copias.2', if: 'team' },
      { who: 'player', key: 'scene.espreitador_copias.3', if: 'solo' },
      { who: 'player', key: 'scene.espreitador_copias.4' },
    ],
  },
];

// A cena deste momento (ou null). ctx: { dungeon, kind, count, hasTeam, seen: [ids que já rodaram] }.
// Devolve a cena com as falas já filtradas pela condição (sem fala nenhuma, não há cena).
export function pickScene(ctx, list = SCENES) {
  const seen = ctx.seen || [];
  for (const s of list) {
    if (seen.includes(s.id)) continue;
    if (s.dungeon && s.dungeon !== ctx.dungeon) continue;
    if (!s.after || s.after.kind !== ctx.kind || s.after.count !== ctx.count) continue;
    const lines = s.lines.filter((l) => {
      if (l.if === 'team' && !ctx.hasTeam) return false;
      if (l.if === 'solo' && ctx.hasTeam) return false;
      if (l.who === 'team' && !ctx.hasTeam) return false;
      return true;
    });
    if (lines.length) return { id: s.id, lines };
  }
  return null;
}

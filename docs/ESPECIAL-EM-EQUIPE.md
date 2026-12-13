# Especial em equipe — confirmação de acerto

O especial em equipe usa uma abertura em três investidas, inspirada no ritmo de *Naruto Shippuden: Ultimate Ninja Storm 4*. A coreografia/cena customizada da equipe não começa ao apertar o comando: ela só é disparada quando um dos três golpes de confirmação conecta.

## Ordem da abertura

1. A primeira assistência da equipe (slot 1) corre até o adversário e tenta acertar um golpe corpo a corpo.
2. Se errar, a segunda assistência (slot 2) corre até o adversário e tenta o próprio golpe.
3. Se as duas errarem, o personagem controlado corre e tenta acertar.
4. O primeiro golpe que conectar inicia a apresentação e a coreografia — customizada quando houver uma ligação de equipe, genérica nos demais casos. As investidas seguintes são canceladas.
5. Se os três errarem, o especial termina sem iniciar a cena e sem consumir a energia/cooldown do especial do líder.

As tentativas são sequenciais, direcionadas ao alvo atual, com deslocamento real e checagem de alcance no contato. Podem ser defendidas ou esquivadas. Um acerto confirmado é suficiente para iniciar o especial; não é necessário que os três acertem. Se todos errarem, a energia e o cooldown do especial próprio do líder não são consumidos (a barra de equipe continua gasta ao iniciar a tentativa). A configuração de velocidade e dano da abertura fica em `COMBAT.teamSpecial`.

## Implementação

- `src/combat/teamSpecials.js`: sequência, deslocamento e confirmação por contato; a cena existente começa no primeiro acerto.
- `src/config/combat.js`: `openingSpeed`, `openingAssistDamage` e `openingPlayerDamage`.
- `src/combat/assists.js`: entrada, atualização e saída das assistências usadas pela abertura.

As coreografias customizadas em `teamSpecials.js` continuam responsáveis pela sequência cinematográfica posterior à confirmação; não substituem a abertura de três tentativas.

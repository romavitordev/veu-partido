// FORMAS QUE TAMBÉM SÃO SELECIONÁVEIS (pedido de 2026-10-27): dá para começar a luta já como a Relíquia ou o Portador.
// São as MESMAS definições das formas (forms/*.js: mesmo id, modelo, kit, falas e retrato), só com a equipe da seleção e
// cópias próprias dos golpes (o ritmo de ataque do elenco — applyAttackSpeed — mexe nos golpes, e a forma usada na
// transformação não pode mudar junto).
//   PORTADORES: JUAN (o Portador; a forma com ódio do Henri) → Portador do Trono
//   RELÍQUIAS:  O DEUS DA MORTE (Morte) e O ANFITRIÃO (Energia — com a aparência do AMPHITRUO, versão do Gaius), ao lado do
//               Diabo (Sangue) e da Magistrada (Conhecimento)
import juanOdio from './forms/juan_odio.js';
import kenanThomas from './kenan_thomas.js';
import amphitruo from './forms/amphitruo.js';
import deusMorte from './forms/deus_morte.js';
import branInquebravel from './forms/bran_inquebravel.js';
import maelHeroi from './forms/mael_heroi.js';
import gwayneMorto from './forms/gwayne_morto.js';
import zuriGuerreira from './forms/zuri_guerreira.js';
import eileenFantasia from './forms/eileen_fantasia.js';
import maedbAssombracao from './forms/maedb_assombracao.js';
import fergusAssombracao from './forms/fergus_assombracao.js';
import marbanTuatha from './forms/marban_tuatha.js';
import aedAssombracao from './forms/aed_assombracao.js';
import jaserDesassombrado from './forms/jaser_desassombrado.js';
import diaboTrono from './forms/diabo.js';
import oDiabo from './o_diabo.js';
import bran from './bran.js';
import mael from './mael.js';
import gwayne from './gwayne.js';
import zuri from './zuri.js';
import eileen from './eileen.js';
import maedb from './maedb.js';
import fergus from './fergus.js';
import marban from './marban.js';
import aed from './aed.js';
import colosso from './forms/colosso.js';
import aguiarMutilador from './forms/aguiar_mutilador.js';
import jaeX from './forms/jae_x.js';
import fantasma from './forms/fantasma.js';
import labirintoElmo from './forms/labirinto_elmo.js';
import dalmo from './dalmo.js';
import aguiar from './aguiar.js';
import jae from './jae.js';
import kemi from './kemi.js';
import labirinto from './labirinto.js';

const copyMelee = (m) => {
  if (!m) return m;
  const out = { ...m, strikes: (m.strikes || []).map((s) => ({ ...s })) };
  for (const k of ['up', 'down', 'forward', 'back', 'side', 'air', 'ground']) if (m[k]) out[k] = { ...m[k] };
  return out;
};
// selectableForm: a forma como lutador da seleção — já é a forma final de alguém, então fica fora das regras do elenco
// base (vida igual, especial de 250, transformação obrigatória) e fala pelas falas do personagem base (dialogues.js)
const selectable = (form, extra) => ({ ...form, form: false, selectableForm: true, melee: copyMelee(form.melee), ...extra });

export const juanPortador = selectable(juanOdio, { origin: 'Mascarados', teams: ['Sacrifícios'] }); // (2026-11-20) a equipe Portadores saiu: o Juan é a versão do Henri Sacrifício / Mascarados (o dono, 2026-12-12)
// O DESASSOMBRADO (Enigma do Medo): dá para começar já livre, com o kit da forma (o Jaser chega nela na Transformação)
export const jaserDesassombradoVersao = selectable(jaserDesassombrado, { origin: 'Culto do Medo', teams: [] });
export const deusMorteReliquia = selectable(deusMorte, { origin: 'Relíquias', teams: [], relic: 'morte' });
// o Anfitrião das Relíquias é o AMPHITRUO (o Gaius consumido; 2026-10-29) — mantém o id anfitriao (falas, Torre, Destronar)
export const anfitriaoReliquia = selectable(amphitruo, { id: 'anfitriao', origin: 'Relíquias', teams: [], relic: 'energia' });

// A VIGÍLIA — a fantasia do Samhain como SKIN (dono, 2026-11-28: "não faz sentido ter os personagens da Vigília versão
// transformados à parte, transforme como se fosse uma skin diferente, vai ter os mesmos golpes, e quando se transformar
// adquire as habilidades da versão transformada"). A versão na seleção é o PERSONAGEM BASE (mesmos golpes, habilidades,
// especial, vida e balanço) com o modelo, o nome e o retrato da fantasia; a Transformação continua trocando para o kit
// da forma (forms/*.js). Mantém o id da forma: retrato, falas (BASE_CHARACTER), agarrão e desbloqueio já apontam para ele.
const skin = (base, form) => ({
  ...base,
  id: form.id,
  baseId: base.id,
  name: form.name,
  model: form.model,
  skinOf: base.id,
  melee: copyMelee(base.melee), // cópia própria: o ritmo de ataque (applyAttackSpeed) não pode escalar os golpes duas vezes
  info: { ...base.info, identity: `Skin: ${form.name.split('—').pop().trim()} (o kit é o do personagem; na Transformação, o da forma)` },
});
// O PORTADOR DO TRONO (dono, 2026-12-22: "dois personagens no mesmo, o mesmo kit, mas skins e nomes distintos"): o
// Diabo e o Juan no Trono são a mesma Relíquia de Sangue. O kit, a vida e o balanço são os de o_diabo.js
export const portadorTronoVersao = { ...skin(oDiabo, diaboTrono), portrait: { zoom: 1.75 } };
// KENAN — O PRISIONEIRO: o velho da cela branca (O Segredo na Floresta, 36 anos depois), com o kit do jovem
export const kenanVelhoVersao = {
  ...skin(kenanThomas, { id: 'kenan_velho', name: 'KENAN — O PRISIONEIRO', model: 'kenan_luta' }),
  info: { ...kenanThomas.info, identity: 'O velho da cela branca: trinta e seis anos depois, a mochila ainda estava onde ele escondeu (mesmo kit do Kenan jovem)', tagline: 'Trinta e seis anos sem apertar um botão. Que saudade.' },
};
// OS MASCARADOS DE MÁSCARA (dono, 2026-12-24: "Mascarados transformados devem ter na loja de personagens do outro lado"):
// o assassino já de máscara, com o kit da forma e SEM se transformar outra vez (dono, 2026-12-26: "mesmo transformados estao
// conseguindo se transformar novamente"). A vida é a do personagem: a extra da forma vem da Transformação
const mascarado = (form, base) => selectable(form, { stats: { ...form.stats, maxHealth: base.stats?.maxHealth }, awakening: null });
export const colossoVersao = mascarado(colosso, dalmo);
export const mutiladorVersao = mascarado(aguiarMutilador, aguiar);
export const jaeXVersao = mascarado(jaeX, jae);
export const fantasmaVersao = mascarado(fantasma, kemi);
export const labirintoElmoVersao = mascarado(labirintoElmo, labirinto);
export const branInquebravelVersao = skin(bran, branInquebravel);
export const maelHeroiVersao = skin(mael, maelHeroi);
export const gwayneMortoVersao = skin(gwayne, gwayneMorto);
export const zuriGuerreiraVersao = skin(zuri, zuriGuerreira);
export const eileenFantasiaVersao = skin(eileen, eileenFantasia);
export const maedbAssombracaoVersao = skin(maedb, maedbAssombracao); // a Assombração de Maedb (a arte da wiki)
export const fergusAssombracaoVersao = skin(fergus, fergusAssombracao); // a Assombração de Fergus (a arte da wiki)
export const aedAssombracaoVersao = skin(aed, aedAssombracao); // a Assombração de Aed (a arte da wiki)
export const marbanTuathaVersao = skin(marban, marbanTuatha); // Marban na forma real dos Tuatha Dé Danann (o cadáver do ep. 2)

// AS VOZES DAS CENAS DO OUTRO LADO (dono, 2026-12-22: "vozes de IA para os dialogos e fitas"; depois: "alguns diálogos
// estão sem áudio"). Todo mundo que fala tem voz: os NPCs, a Aghata da loja e quem joga — duas vozes de jogador,
// uma feminina e uma masculina, com o tom de cada personagem (playerVoice). Só em português do Brasil: nos outros idiomas a
// fala continua em texto. São vozes SINTÉTICAS genéricas, sem imitar o elenco da série; só as FITAS DA EVA são as gravações
// originais da série (da wiki, tools/fitas).
// O arquivo é achado pelo próprio texto: voices/pt-BR/<hash de quem|texto>.mp3. Mudou a fala, o hash muda, e ela fica
// muda até rodar tools/voices.mjs de novo (tests/voices.test.js acusa).
import { VOICE_LINES } from './voiceLines.js';

const BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '';

export function voiceKey(who, text) {
  let h = 0x811c9dc5;
  for (const c of `${who}|${text}`) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  return h.toString(36);
}
// quem joga com quem: a voz e a velocidade do som (< 1 = corpo maior, mais grave)
const FEM = new Set(('escarlata clarissa clarissa_calamidade alexia samantha erin aghata carina beatrice ivete mia liz mariana cleo liz_iniciacao liz_desconjuracao dara nubi artemis jae kemi cindy alvira zuri zuri_guerreira eileen '
  + 'eileen_fantasia maedb maedb_assombracao cascadia karise celestine amalia magistrada degolificada sabara').split(' '));
const DEEP = { kenan_velho: 0.94, ferreiro: 0.88, minerador: 0.88, verissimo: 0.92, arnaldo: 0.93, balu: 0.93, boris: 0.92, bran: 0.93, bran_inquebravel: 0.9, diabo: 0.84, o_diabo: 0.92,
  deus_morte: 0.82, anfitriao: 0.95, estrangeiro: 0.8, amigo: 0.8, carnical: 0.78, degolificada: 0.88, espreitador: 0.78, quibungo: 0.76, succ: 0.76, carente: 0.8, veritus_rancor: 0.86, magistrada: 0.94 };
const MUTE = new Set(['aaron']); // cânone: nunca fala (a legenda da cena continua)
export const playerVoice = (id) => (MUTE.has(id) ? null : { who: FEM.has(id) ? 'voz_f' : 'voz_m', rate: DEEP[id] || 1 });
export const hasVoice = (who, text) => VOICE_LINES.has(voiceKey(who, text));
export const voiceUrl = (key) => `${BASE}voices/pt-BR/${key}.mp3`;

// AS VOZES DE SANTO BERÇO (dono, 2026-12-22: "vozes de IA para os dialogos e fitas"). Só quem não é o jogador tem voz (os
// Guardiões, o Thiago, o documento do Eric e a Porta), e só em português do Brasil: nos outros idiomas a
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
export const hasVoice = (who, text) => VOICE_LINES.has(voiceKey(who, text));
export const voiceUrl = (key) => `${BASE}voices/pt-BR/${key}.mp3`;

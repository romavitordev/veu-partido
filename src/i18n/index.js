// Textos da INTERFACE (menus, HUD, pausa, online). Os 13 arquivos têm exatamente as mesmas chaves (teste em
// tests/). Conteúdo dos personagens, falas e novidades continuam em português.
import { RIDDLES } from '../config/riddles.js';
import { RIDDLES_I18N } from './riddles.js';
import ptBR from './locales/pt-BR.js';
import ptPT from './locales/pt-PT.js';
import en from './locales/en.js';
import es from './locales/es.js';
import de from './locales/de.js';
import fr from './locales/fr.js';
import it from './locales/it.js';
import ru from './locales/ru.js';
import zh from './locales/zh.js';
import ja from './locales/ja.js';
import ko from './locales/ko.js';
import tr from './locales/tr.js';
import pl from './locales/pl.js';

export const SUPPORTED_LANGUAGES = [
  { id: 'pt-BR', label: 'Português (Brasil)', flag: '🇧🇷' },
  { id: 'pt-PT', label: 'Português (Portugal)', flag: '🇵🇹' },
  { id: 'en', label: 'English', flag: '🇺🇸' },
  { id: 'es', label: 'Español', flag: '🇪🇸' },
  { id: 'de', label: 'Deutsch', flag: '🇩🇪' },
  { id: 'fr', label: 'Français', flag: '🇫🇷' },
  { id: 'it', label: 'Italiano', flag: '🇮🇹' },
  { id: 'ru', label: 'Русский', flag: '🇷🇺' },
  { id: 'zh', label: '中文', flag: '🇨🇳' },
  { id: 'ja', label: '日本語', flag: '🇯🇵' },
  { id: 'ko', label: '한국어', flag: '🇰🇷' },
  { id: 'tr', label: 'Türkçe', flag: '🇹🇷' },
  { id: 'pl', label: 'Polski', flag: '🇵🇱' },
];

export const LOCALES = { 'pt-BR': ptBR, 'pt-PT': ptPT, en, es, de, fr, it, ru, zh, ja, ko, tr, pl };

const DEFAULT_LANG = 'pt-BR';
let currentLang = DEFAULT_LANG;
const listeners = new Set();

export function detectBrowserLanguage() {
  if (typeof navigator === 'undefined' || !navigator.language) return DEFAULT_LANG;
  const nav = navigator.language.toLowerCase();
  if (nav.startsWith('pt-br')) return 'pt-BR';
  if (nav.startsWith('pt')) return 'pt-PT';
  if (nav.startsWith('es')) return 'es';
  if (nav.startsWith('en')) return 'en';
  if (nav.startsWith('de')) return 'de';
  if (nav.startsWith('fr')) return 'fr';
  if (nav.startsWith('it')) return 'it';
  if (nav.startsWith('ru')) return 'ru';
  if (nav.startsWith('zh')) return 'zh';
  if (nav.startsWith('ja')) return 'ja';
  if (nav.startsWith('ko')) return 'ko';
  if (nav.startsWith('tr')) return 'tr';
  if (nav.startsWith('pl')) return 'pl';
  return DEFAULT_LANG;
}

export function getLanguage() {
  return currentLang;
}

export function setLanguage(lang) {
  if (!SUPPORTED_LANGUAGES.some((l) => l.id === lang)) return;
  if (currentLang === lang) return;
  currentLang = lang;
  try {
    localStorage.setItem('arena-paranormal:lang', lang);
  } catch {
    /* sem persistência */
  }
  for (const fn of listeners) {
    try { fn(currentLang); } catch (e) { console.warn('i18n listener error', e); }
  }
}

export function onLanguageChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function initLanguage(preferred) {
  let lang = preferred;
  if (!lang) {
    try {
      lang = localStorage.getItem('arena-paranormal:lang');
    } catch {
      lang = null;
    }
  }
  if (!lang || !SUPPORTED_LANGUAGES.some((l) => l.id === lang)) {
    lang = detectBrowserLanguage();
  }
  currentLang = lang;
  return currentLang;
}

export function t(key, params = {}) {
  const dict = LOCALES[currentLang] || LOCALES[DEFAULT_LANG];
  let text = dict?.[key] ?? LOCALES[DEFAULT_LANG]?.[key] ?? key;
  if (typeof text !== 'string') return key;
  for (const [k, v] of Object.entries(params)) {
    text = text.replaceAll(`{${k}}`, String(v));
  }
  return text;
}

// Avisos de combate (Fighter.notify) e mensagens da partida online (netToast, erro da tela ONLINE): o código escreve o texto em pt-BR; os avisos do SISTEMA (errou, recarregando,
// longe demais…) viram a chave combat.* / alert.* de mesmo texto. Nomes de poderes e frases dos personagens não estão
// na tabela e ficam como vieram.
let alertIndex = null;
// TEXTO FIXO DE UMA FASE escrito em pt-BR no código (as falas soltas das Minas de Santo Berço): acha a chave
// `${prefix}*` de mesmo texto em pt-BR e devolve a tradução; o que não está na tabela fica como veio
const phraseIndex = new Map();
export function tPhrase(prefix, text) {
  if (currentLang === DEFAULT_LANG || typeof text !== 'string') return text;
  let idx = phraseIndex.get(prefix);
  if (!idx) {
    idx = new Map();
    for (const [k, v] of Object.entries(LOCALES[DEFAULT_LANG])) if (k.startsWith(prefix)) idx.set(v, k);
    phraseIndex.set(prefix, idx);
  }
  const key = idx.get(text);
  return key ? t(key) : text;
}

// OS MENUS DO OUTRO LADO (dono, 2026-12-23: "coloquei em inglês, mas permanece em português"): o código escreve em pt-BR e
// a tradução sai do grupo `ol.` (tools/i18n-outro-lado.mjs acha o que falta). {n} e os outros marcadores vêm em `params`
export function tl(text, params) {
  let s = tPhrase('ol.', text);
  if (s === text) s = tPhrase('av.', text);
  if (params) for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
// os textos das TABELAS (melhorias, dificuldades…): o campo vira uma leitura traduzida, no idioma do momento
export function trFields(list, ...keys) {
  for (const o of list) for (const k of keys) {
    const v = o[k];
    if (typeof v === 'string') Object.defineProperty(o, k, { get: () => tl(v), enumerable: true, configurable: true });
    else if (Array.isArray(v)) Object.defineProperty(o, k, { get: () => v.map((x) => tl(x)), enumerable: true, configurable: true });
  }
  return list;
}

// OS AVISOS DE DENTRO DAS FASES (dono, 2026-12-23): callout, dica, objetivo, popup, botão… O código das fases escreve em pt-BR
// e a tradução acontece AQUI, na hora de desenhar (HUD.js, pveHud.js, InteractPrompt), nunca na simulação (coop online).
// 1) o texto inteiro; 2) os modelos do grupo `av.` ("ONDA {n}: {x}": n, a, b são números; x, y qualquer texto, traduzido
// também); 3) as partes: "A · B", "A (B)", "A: B". O que não está na tabela passa como veio (nomes próprios, texto já
// traduzido). tools/i18n-outro-lado.mjs acha o que falta
const HUD_GROUPS = ['av.', 'ol.', 'sb3.', 'minas.', 'farm.'];
let hudRules = null;
let upperIndex = null;
let hudMemo = new Map();
let hudMemoLang = null;
function buildHudRules() {
  return Object.entries(LOCALES[DEFAULT_LANG]).filter(([k, v]) => k.startsWith('av.') && v.includes('{')).sort((a, b) => b[1].length - a[1].length).map(([key, v]) => {
    const names = [];
    const src = v.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, (_, n) => { names.push(n); return /^[nab]$/.test(n) ? '([-+−]?\\d[\\d.,:]*)' : '(.+?)'; });
    return { key, names, re: new RegExp(`^${src}$`, 's') };
  });
}
function hudText(text, miss) {
  if (!/\p{L}{2}/u.test(text)) return text;
  for (const g of HUD_GROUPS) { const s = tPhrase(g, text); if (s !== text || phraseIndex.get(g)?.has(text)) return s; }
  // os avisos escrevem nomes em MAIÚSCULAS (`NOVA FUSÃO: ${nome.toUpperCase()}`): acha o texto normal e devolve em maiúsculas
  if (text === text.toUpperCase()) {
    if (!upperIndex) {
      upperIndex = new Map();
      for (const [k, v] of Object.entries(LOCALES[DEFAULT_LANG])) if (HUD_GROUPS.some((g) => k.startsWith(g)) && !v.includes('{') && !upperIndex.has(v.toUpperCase())) upperIndex.set(v.toUpperCase(), k);
    }
    const k = upperIndex.get(text);
    if (k) return t(k).toLocaleUpperCase(currentLang);
  }
  // "CHOQUE!" é o mesmo texto de "CHOQUE" com ponto de exclamação: cada língua põe o seu
  if (/[^!]!$/.test(text)) {
    const base = text.slice(0, -1), lost = [], s = hudText(base, lost);
    if (!lost.length && s !== base) return currentLang === 'es' ? `¡${s}!` : currentLang === 'ja' || currentLang === 'zh' ? `${s}！` : currentLang === 'fr' ? `${s} !` : `${s}!`;
  }
  for (const r of hudRules) {
    const m = r.re.exec(text);
    if (m) return t(r.key, Object.fromEntries(r.names.map((n, i) => [n, hudText(m[i + 1], miss)])));
  }
  if (text.includes(' · ')) return text.split(' · ').map((x) => hudText(x, miss)).join(' · ');
  let m = /^(.+) \(([^()]+)\)$/s.exec(text);
  if (m) return `${hudText(m[1], miss)} (${hudText(m[2], miss)})`;
  m = /^([^:]+): (.+)$/s.exec(text);
  if (m) return `${hudText(m[1], miss)}: ${hudText(m[2], miss)}`;
  if (miss) miss.push(text);
  return text;
}
// O enigma da Esfinge na língua de quem lê: devolve a função que troca cada texto (pergunta ou resposta) daquele enigma.
export function tRiddle(idx) {
  const line = RIDDLES_I18N[currentLang]?.[idx], R = RIDDLES[idx];
  const pt = R ? [R.q, R.a, ...R.w] : [];
  return (text) => (line && line[pt.indexOf(text)]) || text;
}
export function tHud(text, miss = null) {
  if (currentLang === DEFAULT_LANG || typeof text !== 'string' || !text) return text;
  if (!hudRules) hudRules = buildHudRules();
  if (miss) return hudText(text, miss);
  if (hudMemoLang !== currentLang || hudMemo.size > 1500) { hudMemo = new Map(); hudMemoLang = currentLang; }
  let s = hudMemo.get(text);
  if (s === undefined) { s = hudText(text, null); hudMemo.set(text, s); }
  return s;
}

export function tAlert(text) {
  if (currentLang === DEFAULT_LANG || typeof text !== 'string') return text;
  if (!alertIndex) {
    alertIndex = new Map();
    for (const [k, v] of Object.entries(LOCALES[DEFAULT_LANG])) {
      if (/^(alert|combat|net)\./.test(k) || k === 'lan.code_invalid') { if (!v.includes('{')) alertIndex.set(v, k); }
    }
  }
  const key = alertIndex.get(text);
  if (key) return t(key);
  let m = text.match(/^PRECISA DE (\d+)% DE SANIDADE$/);
  if (m) return t('alert.need_sanity', { n: m[1] });
  m = text.match(/^Versões diferentes do jogo \((.+) na sala, (.+) aí\)\. Atualizem a página\.$/);
  if (m) return t('net.version', { a: m[1], b: m[2] });
  m = text.match(/^(.+): RECARREGANDO$/);
  if (m) return t('combat.cooldown', { name: m[1] });
  return tHud(text);
}

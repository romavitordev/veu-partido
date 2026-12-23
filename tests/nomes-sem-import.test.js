// NOME USADO SEM IMPORTAR: a v7.15.0 saiu com `tl(...)` em pve/Dungeon.js sem o import, e a tela "Voltar à vida?" de quem
// joga sozinho quebrava. O build não acusa (vira erro só na hora de jogar), então este teste lê todo o src: um nome usado
// que não foi importado, declarado nem recebido em lugar nenhum do arquivo, e que não é do navegador, é erro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parseAst } from 'rollup/parseAst';

const BROWSER = new Set(`window document navigator location history localStorage sessionStorage Storage fetch performance screen self caches crypto indexedDB
  requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback setTimeout clearTimeout setInterval clearInterval queueMicrotask structuredClone getComputedStyle matchMedia
  innerWidth innerHeight devicePixelRatio addEventListener removeEventListener dispatchEvent alert confirm prompt atob btoa createImageBitmap
  AudioContext webkitAudioContext OfflineAudioContext AudioBuffer Audio Image ImageData ImageBitmap OffscreenCanvas Path2D DOMParser XMLSerializer Blob File FileReader FormData Headers Request Response URL URLSearchParams
  WebSocket RTCPeerConnection RTCSessionDescription RTCIceCandidate BroadcastChannel Worker MessageChannel AbortController AbortSignal TextEncoder TextDecoder CompressionStream DecompressionStream
  Event CustomEvent KeyboardEvent MouseEvent PointerEvent TouchEvent Element HTMLElement HTMLCanvasElement HTMLImageElement HTMLVideoElement HTMLInputElement Node NodeFilter MutationObserver ResizeObserver IntersectionObserver PerformanceObserver
  MediaRecorder MediaStream SpeechSynthesisUtterance speechSynthesis Notification CSS FontFace WebGLRenderingContext WebGL2RenderingContext process __APP_VERSION__ __SHELL__ __HASHES__`.split(/\s+/));
// (__APP_VERSION__, __SHELL__ e __HASHES__: marcas que o build preenche)
const known = (n) => n in globalThis || BROWSER.has(n) || n === 'undefined' || n === 'arguments';

function freeNames(src) {
  const said = new Set(), used = new Map();
  const bind = (p) => {
    if (!p) return;
    if (p.type === 'Identifier') said.add(p.name);
    else if (p.type === 'ObjectPattern') p.properties.forEach((q) => bind(q.type === 'RestElement' ? q.argument : q.value));
    else if (p.type === 'ArrayPattern') p.elements.forEach(bind);
    else if (p.type === 'AssignmentPattern') bind(p.left);
    else if (p.type === 'RestElement') bind(p.argument);
  };
  const walk = (x, parent, key) => {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) { x.forEach((y) => walk(y, parent, key)); return; }
    if (/^Import(Default|Namespace)?Specifier$/.test(x.type)) { said.add(x.local.name); return; }
    if (/^Export(Specifier|AllDeclaration)$/.test(x.type)) return;
    if (/^(Function|ArrowFunction|Class)/.test(x.type)) { bind(x.id); (x.params || []).forEach(bind); }
    if (x.type === 'VariableDeclarator') bind(x.id);
    if (x.type === 'CatchClause') bind(x.param);
    if (x.type === 'Identifier') {
      const label = (key === 'property' && parent.type === 'MemberExpression' && !parent.computed) || (key === 'key' && !parent.computed) || key === 'label' || parent.type === 'MetaProperty';
      if (!label && !used.has(x.name)) used.set(x.name, src.slice(0, x.start).split('\n').length);
      return;
    }
    for (const k in x) if (k !== 'type' && k !== 'start' && k !== 'end') walk(x[k], x, k);
  };
  walk(parseAst(src, { allowReturnOutsideFunction: true }));
  return [...used].filter(([n]) => !said.has(n) && !known(n));
}

test('no file in src uses a name it never imported or declared', () => {
  assert.deepEqual(freeNames("import { t } from './i'; const a = (b) => t(b) + tl('Você');").map(([n]) => n), ['tl'], 'the check itself catches the 7.15.0 bug');
  const bad = [];
  for (const f of readdirSync('src', { recursive: true })) {
    if (!f.endsWith('.js')) continue;
    for (const [n, line] of freeNames(readFileSync(`src/${f}`, 'utf8'))) bad.push(`${f}:${line} ${n}`);
  }
  assert.deepEqual(bad, []);
});

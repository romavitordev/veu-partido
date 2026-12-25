// Gera as VOZES das falas de Santo Berço (src/audio/voices.js) com o edge-tts e o ffmpeg.
//   node tools/voices.mjs --list       → só lista quem fala o quê
//   node tools/voices.mjs              → gera as que faltam, apaga as órfãs e reescreve src/audio/voiceLines.js
//   node tools/voices.mjs --who eva    → refaz as de uma pessoa (ao mudar a voz dela em CAST)
// Precisa de `pip install edge-tts` e do ffmpeg. O texto das falas vai para o serviço de voz da Microsoft (edge-tts não é
// um serviço oficial para distribuição: ver docs/VOZES.md). Para trocar de motor, troque só `speak`.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(join(root, p)).href);
const { voiceKey } = await imp('src/audio/voices.js');

const ANTONIO = 'pt-BR-AntonioNeural';
const FRANCISCA = 'pt-BR-FranciscaNeural';
// size: < 1 = garganta maior (mais grave e mais velho); fx: filtro extra do ffmpeg
export const CAST = {
  minerador: { voice: ANTONIO, rate: '+6%', size: 0.83, fx: 'bass=g=4:f=140' },
  ferreiro: { voice: 'en-US-BrianMultilingualNeural', rate: '-8%', size: 0.88, fx: 'bass=g=3:f=120' },
  porteiro: { voice: 'en-US-AndrewMultilingualNeural', rate: '-6%', size: 1.04 },
  taverneiro: { voice: 'en-US-BrianMultilingualNeural', rate: '+0%', size: 0.96 },
  doutor: { voice: 'en-US-AndrewMultilingualNeural', rate: '-16%', size: 0.92 }, // vive com sono
  fazendeira: { voice: FRANCISCA, rate: '+4%', size: 0.87 },
  thiago: { voice: ANTONIO, rate: '+4%', size: 0.98 },
  kenan: { voice: 'en-US-BrianMultilingualNeural', rate: '+2%', size: 0.93, fx: 'highpass=f=90,treble=g=2:f=3200' }, // velho, seco e irônico
  manancial: { voice: 'en-US-AndrewMultilingualNeural', rate: '-14%', size: 1.05, fx: 'tremolo=f=6:d=0.25,aecho=0.8:0.5:60:0.2' }, // assustado, longe daqui
  hoteleiro: { voice: 'en-US-AndrewMultilingualNeural', rate: '-12%', size: 0.9, fx: 'lowpass=f=5200' }, // manso, devagar, sempre acordado
  // a criança que bate na porta do Hotel: voz fina, baixinha, do outro lado da madeira
  crianca: { voice: FRANCISCA, rate: '-10%', size: 1.24, fx: 'lowpass=f=3200,aecho=0.8:0.6:45:0.22' },
  // as FITAS não são IA: são as gravações ORIGINAIS da série (dono, 2026-12-22: "tinha elas na própria wiki"), em TAPES
  eva: { original: true },
  // o documento do Eric Jour, "ouvido" na cabeça de quem lê: baixo, abafado e com eco
  diario: { voice: ANTONIO, rate: '-14%', size: 0.9, fx: 'lowpass=f=2600,aecho=0.8:0.6:90|170:0.28|0.16' },
  // QUEM JOGA: uma voz feminina e uma masculina; o tom de cada personagem vem do jogo (audio/voices.js playerVoice)
  voz_f: { voice: 'en-US-AvaMultilingualNeural', rate: '+4%', size: 1 },
  voz_m: { voice: 'en-US-AndrewMultilingualNeural', rate: '+6%', size: 0.97 },
  aghata: { voice: 'en-US-EmmaMultilingualNeural', rate: '+0%', size: 0.95 }, // a loja
  // o painel da Porta: máquina
  porta: { voice: ANTONIO, rate: '-10%', size: 0.94, fx: 'highpass=f=260,lowpass=f=3400,aecho=0.8:0.8:11|19:0.7|0.5,tremolo=f=44:d=0.55' },
};

// [arquivo de tools/fitas, início, fim]: cortado no meio das pausas (silencedetect), no trecho que a legenda resume
const TAPES = {
  'amarela.1': ['Amarela', 0, 13.3], 'amarela.2': ['Amarela', 13.3, 28.4], 'amarela.3': ['Amarela', 28.4, 65.9],
  'vermelha.1': ['Vermelha', 0, 19.6], 'vermelha.2': ['Vermelha', 19.6, 47.4],
  'azul.1': ['Azul', 0, 20.5], 'azul.2': ['Azul', 20.5, 38.9], 'azul.3': ['Azul', 38.9, 59.8], 'azul.4': ['Azul', 59.8, 84.3],
};

// ---------------------------------------------------------------- quem fala o quê
export async function collect() {
  const { SCENES } = await imp('src/pve/scenes.js');
  const pt = (await imp('src/i18n/locales/pt-BR.js')).default;
  const out = new Map();
  const add = (who, text, key) => {
    if (/^(player|team|bearer)2?$/.test(who)) { add('voz_f', text, key); add('voz_m', text, key); return; }
    if (CAST[who] && text && !text.includes('${') && !/\{\w+\}/.test(text)) out.set(voiceKey(who, text), { who, text, key });
  };
  for (const s of SCENES) for (const l of s.lines) add(l.who.split('|').pop(), pt[l.key], l.key); // 'liz|player': a Liz do grupo ou quem joga, com a voz de quem joga
  const str = /'((?:[^'\\]|\\.)*)'/g;
  const un = (s) => s.replace(/\\(['"\\])/g, '$1');
  const dir = join(root, 'src/pve');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js') && x !== 'scenes.js')) {
    const src = readFileSync(join(dir, f), 'utf8').replace(/(^|[\s;,{])\/\/ .*$/gm, '$1'); // sem os comentários
    for (const m of src.matchAll(/who: '(\w+)', text: '((?:[^'\\]|\\.)*)'/g)) add(m[1], un(m[2])); // as cenas filmadas
    for (const m of src.matchAll(/(?:bark|say)\('(\w+)', (.+)/g)) for (const s of m[2].matchAll(/t[bm]\('((?:[^'\\]|\\.)*)'\)/g)) add(m[1], un(s[1]));
    for (const m of src.matchAll(/['`][^'`]*?Minerador: ((?:[^'`\\$]|\\.)+)['`]/g)) add('minerador', un(m[1])); // minas.js say()
    // as listas que o Minerador sorteia: `Minerador: ${[...]…}` e o L[…] da luta dele
    for (const m of src.matchAll(/Minerador: (?:\$\{|' \+ )(\[[^\]]+\])/g)) for (const s of m[1].matchAll(str)) add('minerador', un(s[1]));
  }
  const fights = readFileSync(join(dir, 'minasFights.js'), 'utf8');
  const L = /const L = \[([\s\S]*?)\];[\s\S]{0,300}?'Minerador: ' \+ L\[/.exec(fights);
  if (L) for (const s of L[1].matchAll(str)) add('minerador', un(s[1]));
  const lab = /export const LAB_WHISPER = \{([\s\S]*?)\n\};/.exec(readFileSync(join(dir, 'labirinto.js'), 'utf8'));
  if (lab) for (const s of lab[1].matchAll(str)) { add('thiago', un(s[1])); add('bearer', un(s[1])); } // quem leva o Símbolo
  const { AGHATA_LINES } = await imp('src/pve/aghataShop.js');
  const all = (v) => (Array.isArray(v) ? v : Object.values(v).flatMap(all));
  for (const s of all(AGHATA_LINES)) add('aghata', s);
  for (const [who, L] of Object.entries((await imp('src/pve/allyAid.js')).LINES)) for (const s of Object.values(L)) add(who, s);
  for (const k of [1, 2, 3]) add('fazendeira', pt[`farm.mourn.${k}`]);
  add('thiago', pt['farm.mourn.4']);
  add('thiago', pt['thiago.low']);
  return out;
}

// ---------------------------------------------------------------- gerar
const run = (cmd, args) => new Promise((ok, no) => {
  const p = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let err = '';
  p.stderr.on('data', (d) => { err += d; });
  p.on('close', (c) => (c ? no(new Error(`${cmd}: ${err.slice(-400)}`)) : ok()));
  p.on('error', no);
});

// o que se lê em voz alta: sem as aspas e os parênteses da tela
// o que a voz LÊ (a legenda não muda): sem vogal ela soletra ("Hm" saía "agá eme"), então a interjeição vai como se fala
const SAY = [[/\bH+m+\b/gi, 'Hum'], [/\bSh+\b/gi, 'Xiiu'], [/\bHa\b/g, 'Rá'], [/\bDr\./g, 'Doutor'], [/\b01\b/g, 'zero um']];
export const spoken = (t) => SAY.reduce((s, [re, to]) => s.replace(re, to), t.replace(/["“”()]/g, '').replace(/…/g, '...')).trim();
// tools/falar_ptbr.py: o edge-tts pedindo pt-BR (a linha de comando dele pede inglês e as vozes multilíngues erravam frases curtas)
const speak = (C, text, file) => run('python', [join(root, 'tools/falar_ptbr.py'), C.voice, C.rate, file, text]);

async function make(key, { who, text, key: line }, dir) {
  const C = CAST[who];
  if (C.original) {
    const [f, a, b] = TAPES[line.split('_fita_')[1]];
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', `${a}`, '-to', `${b}`, '-i', join(root, `tools/fitas/Fita_${f}_da_Eva.mp3`),
      '-af', 'afade=t=in:d=0.05,loudnorm=I=-18:TP=-2:LRA=9', '-ac', '1', '-ar', '32000', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', join(dir, `${key}.mp3`)]);
    return;
  }
  const raw = join(tmpdir(), `voz_${key}.mp3`);
  for (let i = 0; ; i++) { try { await speak(C, spoken(text), raw); break; } catch (e) { if (i >= 3) throw e; await new Promise((r) => setTimeout(r, 1500 * (i + 1))); } }
  const chain = ['silenceremove=start_periods=1:start_threshold=-45dB'];
  if (C.size !== 1) chain.push(`asetrate=${Math.round(24000 * C.size)}`, 'aresample=24000', `atempo=${(1 / C.size).toFixed(4)}`);
  if (C.fx) chain.push(C.fx);
  const norm = 'loudnorm=I=-18:TP=-2:LRA=9';
  const enc = ['-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', join(dir, `${key}.mp3`)];
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-af', [...chain, norm].join(','), ...enc]);
  rmSync(raw, { force: true });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const lines = await collect();
  if (process.argv.includes('--list')) {
    for (const [k, l] of lines) console.log(k.padEnd(8), l.who.padEnd(11), l.text);
    console.log(lines.size, 'falas,', [...lines.values()].reduce((n, l) => n + l.text.length, 0), 'letras');
  } else {
    const dir = join(root, 'public/voices/pt-BR');
    mkdirSync(dir, { recursive: true });
    const w = process.argv.indexOf('--who');
    const redo = w > 0 ? process.argv[w + 1].split(',') : []; // --who aghata,kenan: refaz as falas deles
    const todo = [...lines].filter(([k, l]) => redo.includes(l.who) || !existsSync(join(dir, `${k}.mp3`)));
    for (const f of readdirSync(dir)) if (!lines.has(f.replace('.mp3', ''))) rmSync(join(dir, f));
    let n = 0, bad = 0;
    const work = async () => { for (let j; (j = todo.pop());) { try { await make(...j, dir); n++; } catch (e) { bad++; console.warn(j[1].text, e.message); } } };
    await Promise.all(Array.from({ length: 5 }, work));
    const have = [...lines.keys()].filter((k) => existsSync(join(dir, `${k}.mp3`))).sort();
    writeFileSync(join(root, 'src/audio/voiceLines.js'), `// Gerado por tools/voices.mjs: as falas que têm voz (hash de quem|texto, src/audio/voices.js)\nexport const VOICE_LINES = new Set((\n${have.join(' ').replace(/(.{1,110})(?: |$)/g, "  '$1 ' +\n")}  '').trim().split(' '));\n`);
    console.log(`${n} geradas, ${bad} falharam, ${have.length} de ${lines.size} com voz`);
  }
}

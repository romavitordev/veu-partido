// Sons do jogo. Cada som tem um nome. Por padrão ele é sintetizado na hora (WebAudio); se o nome estiver em
// SOUND_FILES (src/audio/soundFiles.js, gerado por tools/import-sounds.py a partir dos pacotes CC0), um dos arquivos
// é sorteado a cada toque, com uma pequena variação de tom. Arquivo que não carregar → volta ao som sintetizado.
import { localRandom } from '../core/localRandom.js';
import { SOUND_FILES } from './soundFiles.js';
import { spatialize } from './acoustics.js';
import { hasVoice, voiceKey, voiceUrl } from './voices.js';
import { getLanguage } from '../i18n/index.js';

export { SOUND_FILES };
const BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '';

// CANAIS DE VOLUME (OPÇÕES): cada som vai para um canal, e cada canal tem o seu volume; todos passam pelo GERAL
//   ui    os sons dos menus (navegar, confirmar, negar)
//   hum   o zumbido da Carga de Poder (o som contínuo enquanto segura △)
//   voice as falas com voz de Santo Berço (audio/voices.js), só em português do Brasil
//   sfx   todo o resto: golpes, rituais, explosões, falas sonoras dos especiais
const UI_SOUNDS = new Set(['select', 'confirm', 'denied', 'back', 'move']);

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.master = null;
    this.volume = 0.55;
    this.levels = { sfx: 1, ui: 1, hum: 1, music: 0.7, voice: 1 }; // volume de cada canal (0..1)
    this.buses = null;
    this.out = null; // canal do som que está sendo montado agora (os blocos de síntese ligam nele)
    this.loops = new Map();
    // SOM 3D (audio/acoustics.js): a câmera que ouve e de onde vem o som que está tocando agora. O mundo marca a
    // posição de quem está agindo (World.update: lutadores, NPCs, projéteis) — as centenas de audio.play dos golpes
    // não precisam passar a posição; quem quiser, passa opts.pos
    this.listener = null;
    this.emitter = null;
    this.paredes = null; // { caixas, de() } do cenário que abafa através da parede; de: quem ouve (acoustics.js)
    this.acoustics = null;
  }

  // de onde vem o som tocado dentro de fn (volta ao anterior depois)
  at(pos, fn) {
    const prev = this.emitter;
    this.emitter = pos;
    try { return fn(); } finally { this.emitter = prev; }
  }

  // o destino de um som do canal sfx: com posição, passa por volume + lado antes do canal
  _route(bus, ch, opts) {
    const pos = opts.pos || this.emitter;
    if (ch !== 'sfx' || !pos || !this.listener) return bus;
    const s = spatialize(this.listener, pos, this.paredes);
    if (!s) return bus;
    const g = this.ctx.createGain();
    g.gain.value = s.gain;
    let sai = g;
    if (s.lp < 9000) {
      sai = this.ctx.createBiquadFilter();
      sai.type = 'lowpass'; sai.frequency.value = s.lp; sai.Q.value = 0.5;
      g.connect(sai);
      if (s.far > 0.3 && this.reverbSend) sai.connect(this.reverbSend); // de longe chega mais eco do que som direto
    }
    if (this.ctx.createStereoPanner && Math.abs(s.pan) > 0.02) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = s.pan;
      sai.connect(p).connect(bus);
    } else sai.connect(bus);
    return g;
  }

  // ECO DO CENÁRIO (audio/acoustics.js): { time, wet, damp } ou null (menus: sem eco)
  setAcoustics(a) {
    this.acoustics = a || null;
    if (!this.ctx || !this.reverbSend) return;
    const t = this.ctx.currentTime;
    this.reverbSend.gain.setTargetAtTime(a ? a.wet : 0, t, 0.15);
    if (!a) return;
    const key = `${a.time}|${a.damp}`;
    if (this.reverbKey === key) return;
    this.reverbKey = key;
    this.convolver.buffer = this._impulse(a.time, a.damp ?? 0.5);
  }

  // resposta de uma sala: ruído estéreo que cai 60 dB em `time` s, cada vez mais abafado (damp)
  _impulse(time, damp) {
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * Math.min(4, time)));
    const buf = this.ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const k = i / len;
        const a = Math.min(0.97, damp * (0.3 + k)); // filtro de um polo: o fim da cauda fica mais grave
        lp = lp * a + (localRandom() * 2 - 1) * (1 - a);
        d[i] = lp * Math.exp(-6.9 * k) * (i < sr * 0.004 ? i / (sr * 0.004) : 1);
      }
    }
    return buf;
  }

  // volume GERAL (OPÇÕES): 0..1 sobre o volume base
  setVolume(k) {
    this.volume = 0.55 * Math.max(0, Math.min(1, k));
    if (this.master) this.master.gain.value = this.volume;
  }

  // volume de um canal (sfx / ui / hum / music / voice): 0..1
  setChannel(ch, k) {
    if (ch === 'master') return this.setVolume(k);
    this.levels[ch] = Math.max(0, Math.min(1, k));
    if (this.buses && this.buses[ch]) this.buses[ch].gain.value = this.levels[ch];
  }

  channelOf(name) { return UI_SOUNDS.has(name) ? 'ui' : 'sfx'; }

  // Navegadores só liberam áudio após interação do usuário.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    this.buses = {};
    for (const ch of ['sfx', 'ui', 'hum', 'music', 'voice']) {
      const g = this.ctx.createGain();
      g.gain.value = this.levels[ch];
      g.connect(this.master);
      this.buses[ch] = g;
    }
    // eco: os efeitos da luta mandam uma parte para a "sala" (ConvolverNode), que volta no geral
    this.convolver = this.ctx.createConvolver();
    this.reverbSend = this.ctx.createGain();
    this.reverbSend.gain.value = 0;
    this.buses.sfx.connect(this.reverbSend).connect(this.convolver).connect(this.master);
    if (this.acoustics) { const a = this.acoustics; this.acoustics = null; this.setAcoustics(a); }
    this.noiseBuf = this._makeNoise(1.5);
    for (const [name, urls] of Object.entries(SOUND_FILES)) for (const url of [].concat(urls)) this._load(name, url);
  }

  // cada nome guarda uma lista de variações já decodificadas
  async _load(name, url) {
    try {
      const res = await fetch(BASE + url);
      if (!res.ok) return;
      const data = await res.arrayBuffer();
      const buf = await this.ctx.decodeAudioData(data);
      (this.buffers[name] ||= []).push(buf);
    } catch {
      /* arquivo ausente ou formato não suportado: segue usando o som sintetizado */
    }
  }

  // ---------------- as FALAS COM VOZ. Uma por vez: a nova corta a anterior. As próximas da cena são baixadas antes
  // (preloadVoices), para a voz começar junto com o texto
  _voiceBuffer(key) {
    this.voiceBufs ||= new Map();
    if (!this.voiceBufs.has(key)) {
      if (this.voiceBufs.size > 40) this.voiceBufs.delete(this.voiceBufs.keys().next().value);
      this.voiceBufs.set(key, fetch(voiceUrl(key)).then((r) => (r.ok ? r.arrayBuffer() : null)).then((d) => (d ? this.ctx.decodeAudioData(d) : null)).catch(() => null));
    }
    return this.voiceBufs.get(key);
  }

  canVoice(who, text) { return !!this.ctx && getLanguage() === 'pt-BR' && this.levels.voice > 0 && hasVoice(who, text); }

  // a fala de quem joga vem com `voice` ({ who, rate }, audio/voices.js playerVoice); a dos outros usa o próprio `who`
  preloadVoices(lines) { for (const l of lines) { const who = l.voice?.who || l.who; if (this.canVoice(who, l.text)) this._voiceBuffer(voiceKey(who, l.text)); } }

  sayLine(l) { this.voice(l.voice?.who || l.who, l.text, l.voice?.rate); }

  voice(who, text, rate = 1) {
    this.stopVoice();
    if (!this.canVoice(who, text)) return;
    const turn = this.voiceTurn;
    this._voiceBuffer(voiceKey(who, text)).then((buf) => {
      if (!buf || turn !== this.voiceTurn) return; // a fala já passou enquanto baixava
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = this.ctx.createGain();
      src.connect(g).connect(this.buses.voice);
      this._duck(0.4);
      src.onended = () => { if (this.voiceNow?.src === src) { this.voiceNow = null; this._duck(1); } };
      src.start();
      this.voiceNow = { src, g };
    });
  }

  stopVoice() {
    this.voiceTurn = (this.voiceTurn || 0) + 1;
    const v = this.voiceNow;
    if (!v) return;
    this.voiceNow = null;
    v.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02); // sem estalo
    v.src.stop(this.ctx.currentTime + 0.12);
    this._duck(1);
  }

  // a música abaixa enquanto alguém fala
  _duck(k) { this.buses.music.gain.setTargetAtTime(this.levels.music * k, this.ctx.currentTime, 0.15); }

  _makeNoise(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = localRandom() * 2 - 1;
    return buf;
  }

  play(name, opts = {}) {
    if (!this.ctx || !name) return;
    const vol = opts.volume ?? 1;
    const list = this.buffers[name];
    if (list && list.length) {
      const src = this.ctx.createBufferSource();
      // interface: sempre o mesmo clique, sem variar o tom (menu soa consistente); golpes variam (±5%)
      const ui = UI_SOUNDS.has(name);
      src.buffer = ui ? list[0] : list[Math.floor(localRandom() * list.length)];
      src.playbackRate.value = (opts.pitch ?? 1) * (ui ? 1 : 0.95 + localRandom() * 0.1);
      const g = this.ctx.createGain();
      g.gain.value = vol;
      const ch = this.channelOf(name);
      src.connect(g).connect(this._route(this.buses[ch], ch, opts));
      src.start();
      return;
    }
    const synth = SYNTHS[name];
    if (!synth) return;
    const prev = this.out; // um som pode tocar outro por dentro (ex.: a explosão chama o soco pesado)
    const ch = this.channelOf(name);
    this.out = this._route(this.buses[ch], ch, opts);
    try { synth(this, this.ctx.currentTime, vol, opts); } finally { this.out = prev; }
  }

  // Som contínuo (ex.: zumbido da Carga de Poder). Retorna id para parar.
  startLoop(id, kind = 'chargeHum', pitch = 1) {
    if (!this.ctx || this.loops.has(id)) return;
    const t = this.ctx.currentTime;
    // gravado (soundFiles.js): toca em loop, subindo o tom enquanto carrega, como o sintetizado fazia
    const rec = this.buffers[kind];
    if (rec && rec.length) {
      const src = this.ctx.createBufferSource();
      src.buffer = rec[0];
      src.loop = true;
      src.playbackRate.setValueAtTime(0.85 * pitch, t);
      src.playbackRate.linearRampToValueAtTime(1.35 * pitch, t + 2.5);
      const g = this.ctx.createGain();
      g.gain.value = 0;
      g.gain.linearRampToValueAtTime(0.4, t + 0.15);
      src.connect(g).connect(this.buses.hum);
      src.start();
      this.loops.set(id, { src, g });
      return;
    }
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const f = this.ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc2.type = 'sine';
    osc.frequency.value = 70 * pitch;
    osc2.frequency.value = 140 * pitch;
    osc.frequency.linearRampToValueAtTime(130 * pitch, t + 2.5);
    osc2.frequency.linearRampToValueAtTime(280 * pitch, t + 2.5);
    f.type = 'lowpass';
    f.frequency.value = 600;
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.12, t + 0.15);
    osc.connect(f);
    osc2.connect(f);
    f.connect(g).connect(this.buses.hum);
    osc.start();
    osc2.start();
    this.loops.set(id, { osc, osc2, g });
  }

  stopLoop(id) {
    const l = this.loops.get(id);
    if (!l || !this.ctx) return;
    const t = this.ctx.currentTime;
    l.g.gain.cancelScheduledValues(t);
    l.g.gain.setValueAtTime(l.g.gain.value, t);
    l.g.gain.linearRampToValueAtTime(0, t + 0.12);
    if (l.src) l.src.stop(t + 0.15);
    else { l.osc.stop(t + 0.15); l.osc2.stop(t + 0.15); }
    this.loops.delete(id);
  }

  stopAllLoops() {
    for (const id of [...this.loops.keys()]) this.stopLoop(id);
  }

  // ---- blocos de síntese ----
  noise(t, dur, { vol = 1, type = 'lowpass', freq = 1000, freqEnd, q = 1, attack = 0.002, rate = 1 } = {}) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.playbackRate.value = rate;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.out || this.master);
    src.start(t, localRandom() * 0.5);
    src.stop(t + dur + 0.05);
  }

  tone(t, dur, { vol = 0.5, type = 'sine', freq = 440, freqEnd, attack = 0.005 } = {}) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out || this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

// Biblioteca de sons sintetizados. Nome → função.
const SYNTHS = {
  // OUTRO LADO — a Mansão Endiabrada: a goteira, a porta do armário batendo, o rangido, a cura e o subir de nível
  drip: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    a.tone(t, 0.09, { vol: 0.2 * v, freq: 1400 * p, freqEnd: 2600 * p, type: 'sine', attack: 0.002 });
    a.tone(t + 0.05, 0.16, { vol: 0.08 * v, freq: 900 * p, freqEnd: 1500 * p, type: 'sine' });
  },
  closetSlam: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    a.tone(t, 0.3, { vol: 0.6 * v, freq: 120 * p, freqEnd: 45 * p, type: 'sine' });
    a.noise(t, 0.18, { vol: 0.5 * v, type: 'lowpass', freq: 1400 * p, freqEnd: 300 });
    a.noise(t + 0.06, 0.25, { vol: 0.12 * v, type: 'bandpass', freq: 3000, q: 6 }); // a tranca de ferro
  },
  creak: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    a.tone(t, 0.7, { vol: 0.1 * v, freq: 210 * p, freqEnd: 330 * p, type: 'sawtooth', attack: 0.15 });
    a.noise(t, 0.7, { vol: 0.12 * v, type: 'bandpass', freq: 700 * p, freqEnd: 1100 * p, q: 9, attack: 0.2 });
  },
  // a VIBE DE TERROR da Mansão (referência do dono: Doors, do Roblox): batidas, sussurro, coração, lâmpada, passos, susto
  knock: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    for (let i = 0; i < (o.count ?? 3); i++) {
      a.tone(t + i * 0.32, 0.12, { vol: 0.45 * v, freq: 95 * p, freqEnd: 60 * p, type: 'sine' });
      a.noise(t + i * 0.32, 0.08, { vol: 0.3 * v, type: 'lowpass', freq: 900 * p });
    }
  },
  // o TROVÃO (os raios das noites de tempestade, arena/nightLife.js): o estalo seco e o ronco grave que rola longe
  thunder: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    a.noise(t, 0.35, { vol: 0.35 * v, type: 'lowpass', freq: 1600 * p, freqEnd: 300 * p, attack: 0.01 });
    const f = [220, 160, 120, 90, 70];
    for (let i = 0; i < f.length; i++) a.noise(t + 0.15 + i * 0.45, 1.0, { vol: (0.5 - i * 0.07) * v, type: 'lowpass', freq: f[i] * p, freqEnd: (f[i + 1] || 55) * p, q: 0.7, attack: 0.18 });
  },
  // o VENTO da caatinga (o silêncio antes do Quibungo, pve/sertaoHush.js): um sopro longo que sobe e desce
  wind: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    // o ruído base dura ~1 s: o sopro é feito de lufadas encavaladas, a altura subindo e descendo
    const f = [380, 620, 900, 700, 460];
    for (let i = 0; i < f.length; i++) a.noise(t + i * 0.5, 1.0, { vol: (i === 0 || i === f.length - 1 ? 0.09 : 0.15) * v, type: 'bandpass', freq: f[i] * p, freqEnd: (f[i + 1] || 320) * p, q: 0.8, attack: 0.45 });
  },
  whisper: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    for (let i = 0; i < 5; i++) a.noise(t + i * 0.22 + localRandom() * 0.08, 0.2 + localRandom() * 0.15, { vol: 0.07 * v, type: 'bandpass', freq: (2400 + localRandom() * 1800) * p, q: 3, attack: 0.05 });
  },
  // A TENSÃO (pve/tensao.js): folhas roçando, um galho que estala e uma respiração perto demais
  rustle: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    for (let i = 0; i < 7; i++) a.noise(t + i * 0.11 + localRandom() * 0.06, 0.12 + localRandom() * 0.12, { vol: (0.09 + localRandom() * 0.1) * v, type: 'bandpass', freq: (2600 + localRandom() * 2600) * p, q: 1.1, attack: 0.03 });
  },
  // as patas da aranha pequena: muitos toques secos e miúdos, cada vez mais juntos (combat/desovada.js)
  skitter: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    for (let i = 0, q = 0; i < 13; i++) { q += 0.052 - i * 0.0018 + localRandom() * 0.012; a.noise(t + q, 0.022, { vol: (0.16 + localRandom() * 0.16) * v, type: 'bandpass', freq: (3100 + localRandom() * 2300) * p, q: 5 }); }
  },
  twig: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    a.noise(t, 0.05, { vol: 0.5 * v, type: 'bandpass', freq: 1900 * p, q: 1.6 });
    a.noise(t + 0.07, 0.04, { vol: 0.32 * v, type: 'bandpass', freq: 2700 * p, q: 2 });
    a.tone(t, 0.05, { vol: 0.12 * v, freq: 320 * p, freqEnd: 140 * p, type: 'triangle' });
  },
  breath: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    a.noise(t, 0.75, { vol: 0.16 * v, type: 'bandpass', freq: 620 * p, freqEnd: 1150 * p, q: 1.6, attack: 0.4 });
    a.noise(t + 0.95, 0.95, { vol: 0.2 * v, type: 'bandpass', freq: 900 * p, freqEnd: 380 * p, q: 1.4, attack: 0.18 });
  },
  // o LATIDO do Lupi (Mia): dois "au" curtos — o tom sobe e cai rápido, com o sopro rouco por cima
  bark: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    for (const d of [0, 0.2]) {
      a.tone(t + d, 0.13, { vol: 0.32 * v, freq: 420 * p, freqEnd: 260 * p, type: 'sawtooth', attack: 0.008 });
      a.tone(t + d, 0.11, { vol: 0.2 * v, freq: 640 * p, freqEnd: 380 * p, type: 'square', attack: 0.006 });
      a.noise(t + d, 0.12, { vol: 0.22 * v, type: 'bandpass', freq: 1300 * p, freqEnd: 800 * p, q: 1.4, attack: 0.005 });
    }
  },
  // o RÁDIO DO DÉJÀ VU (Mia): a estática que puxa o tempo cinco segundos para trás — um chiado que DESCE de tom
  radioRewind: (a, t, v) => {
    a.noise(t, 0.55, { vol: 0.22 * v, type: 'bandpass', freq: 4200, freqEnd: 700, q: 2.5, attack: 0.02 });
    a.tone(t, 0.5, { vol: 0.12 * v, freq: 1800, freqEnd: 220, type: 'sine', attack: 0.01 });
    a.tone(t + 0.05, 0.45, { vol: 0.08 * v, freq: 1760, freqEnd: 200, type: 'sine', attack: 0.01 });
  },
  heartbeat: (a, t, v) => {
    a.tone(t, 0.14, { vol: 0.5 * v, freq: 62, freqEnd: 40, type: 'sine', attack: 0.01 });
    a.tone(t + 0.22, 0.16, { vol: 0.38 * v, freq: 55, freqEnd: 36, type: 'sine', attack: 0.01 });
  },
  buzz: (a, t, v) => {
    a.tone(t, 0.6, { vol: 0.07 * v, freq: 120, type: 'sawtooth', attack: 0.02 });
    a.noise(t, 0.6, { vol: 0.05 * v, type: 'bandpass', freq: 3200, q: 4 });
  },
  steps: (a, t, v, o = {}) => {
    const n = o.count ?? 4;
    for (let i = 0; i < n; i++) a.noise(t + i * 0.42, 0.1, { vol: 0.16 * v * (1 - i / (n + 2)), type: 'lowpass', freq: 500, freqEnd: 200 });
  },
  scare: (a, t, v) => {
    a.tone(t, 0.9, { vol: 0.22 * v, freq: 180, freqEnd: 1900, type: 'sawtooth', attack: 0.02 });
    a.tone(t, 0.9, { vol: 0.16 * v, freq: 190, freqEnd: 2050, type: 'square', attack: 0.02 });
    a.noise(t, 0.7, { vol: 0.25 * v, type: 'highpass', freq: 2500 });
  },
  pickup: (a, t, v) => {
    a.tone(t, 0.12, { vol: 0.18 * v, freq: 660, freqEnd: 990, type: 'triangle' });
    a.tone(t + 0.08, 0.2, { vol: 0.14 * v, freq: 990, freqEnd: 1320, type: 'sine' });
  },
  levelUp: (a, t, v) => {
    [523, 659, 784, 1047].forEach((f, i) => a.tone(t + i * 0.08, 0.35, { vol: 0.16 * v, freq: f, type: 'triangle' }));
    a.noise(t, 0.6, { vol: 0.06 * v, type: 'highpass', freq: 5000, attack: 0.1 });
  },
  // a SIRENE de Santo Berço (um Manancial morreu): sobe e desce, estridente, e some ao longe
  siren: (a, t, v) => {
    for (let i = 0; i < 2; i++) {
      a.tone(t + i * 0.9, 0.9, { vol: 0.22 * v, type: 'sawtooth', freq: 520, freqEnd: 940, attack: 0.08 });
      a.tone(t + i * 0.9 + 0.45, 0.5, { vol: 0.18 * v, type: 'sawtooth', freq: 940, freqEnd: 500, attack: 0.02 });
    }
    a.noise(t, 1.8, { vol: 0.08 * v, type: 'bandpass', freq: 800, q: 4, attack: 0.3 });
  },
  // O SINO do Amigo Imaginário: sino de igreja grave (parciais de sino: hum, prime, terça menor, quinta, nominal)
  bellToll: (a, t, v, o = {}) => {
    const f0 = 196 * (o.pitch ?? 1);
    a.noise(t, 0.05, { vol: 0.35 * v, type: 'bandpass', freq: 2400, q: 2 });
    for (const [k, d, g] of [[0.5, 3.2, 0.32], [1, 2.6, 0.3], [1.19, 2.0, 0.2], [1.5, 1.6, 0.14], [2, 1.3, 0.16], [2.66, 0.9, 0.08], [3.01, 0.7, 0.06]]) {
      a.tone(t, d, { vol: g * v, freq: f0 * k, freqEnd: f0 * k * 0.997, type: 'sine', attack: 0.004 });
    }
  },
  // a tinta despejando / derretendo: gorgolejo grave e úmido
  inkPour: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    a.noise(t, 0.9, { vol: 0.45 * v, type: 'bandpass', freq: 420 * p, freqEnd: 180 * p, q: 3, attack: 0.05 });
    for (let i = 0; i < 6; i++) a.tone(t + i * 0.12 + localRandom() * 0.05, 0.09, { vol: 0.12 * v, freq: (260 + localRandom() * 200) * p, freqEnd: 90 * p, type: 'sine' });
  },
  // "Shhh..." da Jae: sopro sibilado (ruído agudo filtrado, entra devagar e some)
  shhh: (a, t, v) => {
    a.noise(t, 0.85, { vol: 0.42 * v, type: 'bandpass', freq: 4300, freqEnd: 3100, q: 1.1, attack: 0.18 });
    a.noise(t + 0.05, 0.7, { vol: 0.18 * v, type: 'highpass', freq: 6500, attack: 0.2 });
  },
  punch: (a, t, v) => {
    a.tone(t, 0.12, { vol: 0.6 * v, freq: 160, freqEnd: 50, type: 'sine' });
    a.noise(t, 0.08, { vol: 0.5 * v, freq: 1800, freqEnd: 300 });
  },
  // BATERIA DO ELOY (Solo de Bateria): caixa, tom, bumbo e prato
  drumSnare: (a, t, v) => {
    a.tone(t, 0.1, { vol: 0.45 * v, freq: 230, freqEnd: 170, type: 'triangle' });
    a.noise(t, 0.18, { vol: 0.55 * v, type: 'highpass', freq: 1800 });
  },
  drumTom: (a, t, v) => {
    a.tone(t, 0.32, { vol: 0.7 * v, freq: 150, freqEnd: 85 });
    a.noise(t, 0.05, { vol: 0.25 * v, freq: 1600, freqEnd: 400 });
  },
  drumKick: (a, t, v) => {
    a.tone(t, 0.3, { vol: 0.95 * v, freq: 95, freqEnd: 38 });
    a.noise(t, 0.03, { vol: 0.3 * v, freq: 2400, freqEnd: 600 });
  },
  drumCrash: (a, t, v) => {
    a.noise(t, 1.3, { vol: 0.42 * v, type: 'highpass', freq: 4200, attack: 0.003 });
    a.noise(t, 0.6, { vol: 0.22 * v, type: 'bandpass', freq: 7000, q: 0.7 });
  },
  // CINDY (PSIKOLERA): o tiro seco do Fuzil Baixo, a NOTA grave do baixo (o especial, a Última Nota) e o grito do Silenciar
  rifleShot: (a, t, v) => {
    a.noise(t, 0.09, { vol: 0.75 * v, freq: 3200, freqEnd: 500, attack: 0.002 });
    a.tone(t, 0.1, { vol: 0.5 * v, freq: 140, freqEnd: 50 });
  },
  bassNote: (a, t, v, o = {}) => {
    const f = o.freq ?? 55;
    a.tone(t, 0.55, { vol: 0.75 * v, freq: f, freqEnd: f * 0.98, type: 'sawtooth', attack: 0.01 });
    a.tone(t, 0.5, { vol: 0.5 * v, freq: f * 2, freqEnd: f * 1.96, type: 'triangle', attack: 0.01 });
  },
  // a GUITARRA do Arthur (Solo do Abutre): a palhetada, a corda com a quinta por cima e a afinação cedendo no fim
  guitarNote: (a, t, v, o = {}) => {
    const f = o.freq ?? 196, d = o.dur ?? 0.9;
    a.noise(t, 0.025, { vol: 0.3 * v, type: 'bandpass', freq: 2600, q: 1.5, attack: 0.002 });
    a.tone(t, d, { vol: 0.3 * v, freq: f, freqEnd: f * 0.985, type: 'sawtooth', attack: 0.004 });
    a.tone(t, d * 0.8, { vol: 0.2 * v, freq: f * 1.004, freqEnd: f * 0.99, type: 'square', attack: 0.004 });
    a.tone(t, d * 0.65, { vol: 0.13 * v, freq: f * 1.5, freqEnd: f * 1.48, type: 'sawtooth', attack: 0.006 });
    a.tone(t, d * 0.5, { vol: 0.1 * v, freq: f * 3, freqEnd: f * 2.96, type: 'triangle', attack: 0.004 });
  },
  scream: (a, t, v) => {
    a.noise(t, 0.6, { vol: 0.55 * v, type: 'bandpass', freq: 1400, freqEnd: 2600, q: 3, attack: 0.03 });
    a.tone(t, 0.55, { vol: 0.35 * v, freq: 620, freqEnd: 900, type: 'sawtooth', attack: 0.03 });
  },
  kick: (a, t, v) => {
    a.tone(t, 0.16, { vol: 0.7 * v, freq: 120, freqEnd: 40 });
    a.noise(t, 0.1, { vol: 0.45 * v, freq: 1200, freqEnd: 200 });
  },
  heavyPunch: (a, t, v) => {
    a.tone(t, 0.28, { vol: 0.9 * v, freq: 110, freqEnd: 30 });
    a.noise(t, 0.2, { vol: 0.7 * v, freq: 2500, freqEnd: 150 });
  },
  // MANOPLAS DO COLOSSO: o soco pesado gravado + o tinido do metal batendo
  metalPunch: (a, t, v) => {
    a.play('heavyPunch', { volume: v });
    a.tone(t, 0.32, { vol: 0.16 * v, freq: 1240, freqEnd: 1190, type: 'triangle' });
    a.tone(t, 0.26, { vol: 0.1 * v, freq: 1870, freqEnd: 1820, type: 'sine' });
    a.noise(t, 0.06, { vol: 0.3 * v, type: 'highpass', freq: 3500 });
  },
  // um punho de metal batendo no outro ("Aí sim, neném!"): CLANG grave com o metal ressoando
  fistClang: (a, t, v) => {
    a.play('heavyPunch', { volume: 0.8 * v, pitch: 0.8 });
    a.noise(t, 0.08, { vol: 0.5 * v, type: 'highpass', freq: 2800 });
    for (const [f, d, k] of [[520, 0.9, 0.22], [784, 0.75, 0.16], [1310, 0.6, 0.12], [2090, 0.45, 0.07]]) {
      a.tone(t, d, { vol: k * v, freq: f, freqEnd: f * 0.985, type: 'triangle' });
    }
  },
  impact: (a, t, v) => {
    a.tone(t, 0.2, { vol: 0.6 * v, freq: 90, freqEnd: 35 });
    a.noise(t, 0.15, { vol: 0.5 * v, freq: 3000, freqEnd: 400 });
  },
  swing: (a, t, v) => a.noise(t, 0.14, { vol: 0.25 * v, type: 'bandpass', freq: 900, freqEnd: 2600, q: 2, attack: 0.04 }),
  blade: (a, t, v) => {
    a.noise(t, 0.16, { vol: 0.35 * v, type: 'bandpass', freq: 3000, freqEnd: 7000, q: 3, attack: 0.02 });
    a.tone(t + 0.02, 0.18, { vol: 0.08 * v, type: 'triangle', freq: 2400, freqEnd: 1800 });
  },
  bladeHit: (a, t, v) => {
    a.noise(t, 0.12, { vol: 0.55 * v, type: 'highpass', freq: 2500 });
    a.tone(t, 0.15, { vol: 0.35 * v, freq: 140, freqEnd: 60 });
  },
  m4: (a, t, v) => {
    a.noise(t, 0.09, { vol: 0.8 * v, freq: 4000, freqEnd: 500 });
    a.tone(t, 0.07, { vol: 0.4 * v, freq: 220, freqEnd: 60, type: 'square' });
  },
  // Erin: granadas e escopeta
  explosion: (a, t, v) => {
    a.noise(t, 0.9, { vol: 1.1 * v, freq: 3000, freqEnd: 60 });
    a.tone(t, 0.6, { vol: 1.0 * v, freq: 90, freqEnd: 25 });
    a.noise(t + 0.15, 1.4, { vol: 0.25 * v, freq: 500, freqEnd: 80, attack: 0.1 });
  },
  shotgun: (a, t, v) => {
    a.noise(t, 0.35, { vol: 1.0 * v, freq: 3500, freqEnd: 200 });
    a.tone(t, 0.22, { vol: 0.7 * v, freq: 130, freqEnd: 35, type: 'square' });
    a.tone(t + 0.35, 0.05, { vol: 0.2 * v, freq: 900, type: 'square' }); // bombeia
    a.tone(t + 0.45, 0.05, { vol: 0.2 * v, freq: 700, type: 'square' });
  },
  grenadePin: (a, t, v) => {
    a.tone(t, 0.04, { vol: 0.3 * v, freq: 2400, type: 'square' });
    a.noise(t + 0.05, 0.1, { vol: 0.2 * v, type: 'highpass', freq: 3000 });
  },
  // Aguiar: machado e armadilha de urso
  axeHit: (a, t, v) => {
    a.tone(t, 0.25, { vol: 0.85 * v, freq: 120, freqEnd: 35 });
    a.noise(t, 0.18, { vol: 0.6 * v, type: 'highpass', freq: 1800 });
    a.noise(t + 0.03, 0.25, { vol: 0.3 * v, freq: 800, freqEnd: 200 });
  },
  trapSnap: (a, t, v) => {
    a.tone(t, 0.05, { vol: 0.6 * v, freq: 1600, freqEnd: 400, type: 'square' });
    a.noise(t, 0.2, { vol: 0.7 * v, type: 'highpass', freq: 2200 });
    a.tone(t + 0.02, 0.2, { vol: 0.5 * v, freq: 140, freqEnd: 50 });
  },
  maskOn: (a, t, v) => {
    a.tone(t, 0.6, { vol: 0.35 * v, freq: 70, freqEnd: 40, type: 'sawtooth' });
    a.noise(t, 0.5, { vol: 0.25 * v, freq: 400, freqEnd: 120, attack: 0.2 });
  },
  silenciador: (a, t, v) => { // o .50 silenciado do Aaron: o sopro curto, o ferrolho e nada de estrondo
    a.noise(t, 0.09, { vol: 0.55 * v, freq: 2600, freqEnd: 420 });
    a.tone(t, 0.07, { vol: 0.5 * v, freq: 190, freqEnd: 60, type: 'sine', attack: 0.001 });
    a.tone(t + 0.055, 0.03, { vol: 0.16 * v, freq: 2300, freqEnd: 1500, type: 'square' });
    a.tone(t + 0.1, 0.03, { vol: 0.12 * v, freq: 1700, type: 'square' });
  },
  shock: (a, t, v, o = {}) => { // choque elétrico (o Amuleto da Erin, o aparelho da Alexia): estalos curtos por cima de um zumbido
    const p = o.pitch ?? 1;
    a.tone(t, 0.26, { vol: 0.24 * v, freq: 118 * p, freqEnd: 96 * p, type: 'sawtooth' });
    for (let i = 0; i < 5; i++) a.noise(t + i * 0.045, 0.028, { vol: (0.5 - i * 0.07) * v, freq: 5200 * p, freqEnd: 1800 * p });
  },
  pistolaSilenciada: (a, t, v) => { // as pistolas das Espiãs: o "tuf" curto e o ferrolho leve
    a.noise(t, 0.055, { vol: 0.5 * v, freq: 3400, freqEnd: 700 });
    a.tone(t, 0.045, { vol: 0.34 * v, freq: 260, freqEnd: 90, type: 'sine', attack: 0.001 });
    a.tone(t + 0.035, 0.022, { vol: 0.13 * v, freq: 3100, freqEnd: 2200, type: 'square' });
  },
  uzi: (a, t, v) => { // a Uzi da Clarissa em Calamidade: seca e rápida (a rajada soma os tiros)
    a.noise(t, 0.075, { vol: 0.62 * v, freq: 4600, freqEnd: 420 });
    a.tone(t, 0.05, { vol: 0.4 * v, freq: 210, freqEnd: 55, type: 'square', attack: 0.001 });
    a.tone(t + 0.028, 0.018, { vol: 0.1 * v, freq: 2600, type: 'square' });
  },
  sniper: (a, t, v) => {
    a.noise(t, 0.6, { vol: 1.0 * v, freq: 5000, freqEnd: 120 });
    a.tone(t, 0.35, { vol: 0.8 * v, freq: 160, freqEnd: 30, type: 'square' });
    a.noise(t + 0.25, 0.9, { vol: 0.15 * v, freq: 600, freqEnd: 100 });
  },
  reload: (a, t, v) => {
    a.tone(t, 0.04, { vol: 0.25 * v, freq: 1800, type: 'square' });
    a.tone(t + 0.12, 0.05, { vol: 0.25 * v, freq: 1200, type: 'square' });
  },
  ready: (a, t, v) => {
    a.tone(t, 0.12, { vol: 0.15 * v, freq: 880, type: 'triangle' });
    a.tone(t + 0.07, 0.18, { vol: 0.15 * v, freq: 1320, type: 'triangle' });
  },
  denied: (a, t, v) => a.tone(t, 0.12, { vol: 0.2 * v, freq: 180, type: 'square', freqEnd: 140 }),
  carga: (a, t, v, o) => {
    const p = o.pitch || 1;
    a.tone(t, 0.35, { vol: 0.3 * v, freq: 220 * p, freqEnd: 660 * p, type: 'sawtooth' });
    a.noise(t, 0.4, { vol: 0.2 * v, type: 'bandpass', freq: 500, freqEnd: 3000, q: 4, attack: 0.1 });
  },
  armed: (a, t, v) => {
    a.tone(t, 0.25, { vol: 0.25 * v, freq: 660, type: 'triangle' });
    a.tone(t + 0.08, 0.35, { vol: 0.25 * v, freq: 990, type: 'triangle' });
  },
  specialStart: (a, t, v) => {
    a.noise(t, 0.8, { vol: 0.5 * v, type: 'bandpass', freq: 200, freqEnd: 4000, q: 2, attack: 0.5 });
    a.tone(t, 0.9, { vol: 0.3 * v, freq: 60, freqEnd: 240, type: 'sawtooth' });
  },
  banner: (a, t, v) => {
    a.noise(t, 0.5, { vol: 0.4 * v, freq: 6000, freqEnd: 200 });
    a.tone(t, 0.6, { vol: 0.4 * v, freq: 55, type: 'sawtooth', freqEnd: 40 });
  },
  powerUp: (a, t, v) => {
    a.tone(t, 1.4, { vol: 0.35 * v, freq: 80, freqEnd: 320, type: 'sawtooth', attack: 0.3 });
    a.noise(t, 1.5, { vol: 0.35 * v, type: 'lowpass', freq: 300, freqEnd: 2500, attack: 0.6 });
  },
  smoke: (a, t, v) => a.noise(t, 1.2, { vol: 0.3 * v, type: 'lowpass', freq: 500, freqEnd: 1200, attack: 0.4 }),
  swarm: (a, t, v) => a.noise(t, 1.4, { vol: 0.28 * v, type: 'bandpass', freq: 230, freqEnd: 280, attack: 0.12 }), // o enxame da Eileen
  bloodClaw: (a, t, v) => {
    a.noise(t, 0.6, { vol: 0.5 * v, type: 'bandpass', freq: 300, freqEnd: 1500, q: 3, attack: 0.2 });
    a.tone(t, 0.7, { vol: 0.3 * v, freq: 50, freqEnd: 110, type: 'sawtooth', attack: 0.2 });
  },
  clawHit: (a, t, v) => {
    a.noise(t, 0.18, { vol: 0.7 * v, type: 'bandpass', freq: 1200, freqEnd: 300, q: 1.5 });
    a.tone(t, 0.2, { vol: 0.4 * v, freq: 90, freqEnd: 40 });
  },
  // a INTERFERÊNCIA DE SINAL das abduções do Estrangeiro: chiado de rádio picotado e um zumbido que oscila
  signalStatic: (a, t, v, o = {}) => {
    const p = o.pitch ?? 1;
    for (let i = 0; i < 7; i++) a.noise(t + i * 0.09 + localRandom() * 0.04, 0.07, { vol: (0.16 + localRandom() * 0.12) * v, type: 'bandpass', freq: (1800 + localRandom() * 2400) * p, q: 6 });
    a.tone(t, 0.7, { vol: 0.07 * v, type: 'square', freq: 220 * p, freqEnd: 330 * p, attack: 0.05 });
    a.tone(t + 0.1, 0.6, { vol: 0.05 * v, type: 'square', freq: 338 * p, freqEnd: 212 * p, attack: 0.05 });
  },
  teleport: (a, t, v) => {
    a.noise(t, 0.22, { vol: 0.35 * v, type: 'bandpass', freq: 4000, freqEnd: 400, q: 3 });
    a.tone(t, 0.2, { vol: 0.15 * v, freq: 1400, freqEnd: 200, type: 'sine' });
  },
  knifeThrow: (a, t, v) => a.noise(t, 0.2, { vol: 0.3 * v, type: 'bandpass', freq: 2000, freqEnd: 5000, q: 5 }),
  bladeWave: (a, t, v) => {
    a.noise(t, 0.45, { vol: 0.45 * v, type: 'bandpass', freq: 1500, freqEnd: 6000, q: 2 });
    a.tone(t, 0.4, { vol: 0.15 * v, freq: 900, freqEnd: 300, type: 'triangle' });
  },
  shockwave: (a, t, v) => {
    a.tone(t, 0.5, { vol: 0.8 * v, freq: 70, freqEnd: 25 });
    a.noise(t, 0.5, { vol: 0.5 * v, freq: 1500, freqEnd: 80 });
  },
  drain: (a, t, v) => a.tone(t, 0.25, { vol: 0.15 * v, freq: 300, freqEnd: 900, type: 'triangle' }),
  slashFinal: (a, t, v) => {
    a.noise(t, 0.5, { vol: 0.7 * v, type: 'highpass', freq: 2000 });
    a.tone(t, 0.6, { vol: 0.25 * v, freq: 3000, freqEnd: 600, type: 'triangle' });
    a.tone(t, 0.5, { vol: 0.5 * v, freq: 80, freqEnd: 30 });
  },
  heartbeat: (a, t, v) => {
    a.tone(t, 0.15, { vol: 0.5 * v, freq: 60, freqEnd: 40 });
    a.tone(t + 0.22, 0.15, { vol: 0.4 * v, freq: 55, freqEnd: 38 });
  },
  jump: (a, t, v) => a.noise(t, 0.12, { vol: 0.15 * v, freq: 600, freqEnd: 1500, attack: 0.03 }),
  land: (a, t, v) => a.noise(t, 0.1, { vol: 0.2 * v, freq: 500, freqEnd: 150 }),
  ko: (a, t, v) => {
    a.tone(t, 1.2, { vol: 0.6 * v, freq: 50, freqEnd: 25 });
    a.noise(t, 1.0, { vol: 0.4 * v, freq: 2000, freqEnd: 80 });
  },
  // ---- V2 ----
  blockHit: (a, t, v) => {
    a.noise(t, 0.08, { vol: 0.45 * v, type: 'highpass', freq: 1800 });
    a.tone(t, 0.1, { vol: 0.2 * v, freq: 420, freqEnd: 300, type: 'square' });
  },
  guardBreak: (a, t, v) => {
    a.noise(t, 0.4, { vol: 0.7 * v, type: 'highpass', freq: 1200 });
    a.tone(t, 0.4, { vol: 0.4 * v, freq: 600, freqEnd: 80, type: 'sawtooth' });
  },
  perfectBlock: (a, t, v) => {
    a.tone(t, 0.3, { vol: 0.3 * v, freq: 1760, type: 'triangle' });
    a.tone(t, 0.4, { vol: 0.25 * v, freq: 2640, type: 'sine' });
    a.noise(t, 0.1, { vol: 0.4 * v, type: 'highpass', freq: 4000 });
  },
  chainThrow: (a, t, v) => {
    for (let i = 0; i < 5; i++) a.tone(t + i * 0.035, 0.04, { vol: 0.12 * v, freq: 2400 + i * 200, type: 'square' });
    a.noise(t, 0.25, { vol: 0.25 * v, type: 'bandpass', freq: 3000, q: 4 });
  },
  chainPull: (a, t, v) => {
    for (let i = 0; i < 6; i++) a.tone(t + i * 0.03, 0.04, { vol: 0.14 * v, freq: 3200 - i * 250, type: 'square' });
    a.tone(t, 0.25, { vol: 0.4 * v, freq: 120, freqEnd: 60 });
  },
  fearGaze: (a, t, v) => {
    a.tone(t, 0.9, { vol: 0.3 * v, freq: 55, freqEnd: 45, type: 'sawtooth', attack: 0.2 });
    a.tone(t, 0.9, { vol: 0.15 * v, freq: 1500, freqEnd: 900, type: 'sine', attack: 0.3 });
    a.noise(t, 0.8, { vol: 0.2 * v, type: 'bandpass', freq: 400, freqEnd: 150, q: 6, attack: 0.3 });
  },
  descarnar: (a, t, v) => {
    for (let i = 0; i < 6; i++) a.noise(t + i * 0.07, 0.1, { vol: 0.4 * v, type: 'bandpass', freq: 3500 + i * 300, q: 3 });
    a.tone(t, 0.5, { vol: 0.25 * v, freq: 90, freqEnd: 50, type: 'sawtooth' });
  },
  ritual: (a, t, v) => {
    a.tone(t, 1.4, { vol: 0.3 * v, freq: 70, freqEnd: 140, type: 'sawtooth', attack: 0.5 });
    a.noise(t, 1.4, { vol: 0.25 * v, type: 'bandpass', freq: 300, freqEnd: 2000, q: 3, attack: 0.6 });
  },
  rebirth: (a, t, v) => {
    a.tone(t, 1.0, { vol: 0.35 * v, freq: 60, freqEnd: 220, type: 'sawtooth', attack: 0.2 });
    for (let i = 0; i < 8; i++) a.noise(t + i * 0.09, 0.05, { vol: 0.3 * v, type: 'highpass', freq: 5000 });
  },
  blink: (a, t, v) => {
    a.tone(t, 0.25, { vol: 0.25 * v, freq: 200, freqEnd: 1600, type: 'sine' });
    a.noise(t, 0.2, { vol: 0.3 * v, type: 'bandpass', freq: 800, freqEnd: 5000, q: 3 });
  },
  fearBlade: (a, t, v) => {
    a.tone(t, 0.6, { vol: 0.35 * v, freq: 3000, freqEnd: 200, type: 'triangle' });
    a.tone(t, 0.6, { vol: 0.5 * v, freq: 70, freqEnd: 30, type: 'sawtooth' });
    a.noise(t, 0.5, { vol: 0.6 * v, type: 'highpass', freq: 2500 });
  },
  // ---- Anfitrião ----
  whip: (a, t, v) => {
    a.noise(t, 0.16, { vol: 0.5 * v, type: 'bandpass', freq: 900, freqEnd: 7000, q: 4 });
    a.noise(t + 0.12, 0.08, { vol: 0.7 * v, type: 'highpass', freq: 3500 });
    a.tone(t + 0.12, 0.12, { vol: 0.2 * v, freq: 1800, freqEnd: 400, type: 'triangle' });
  },
  // risada distorcida pela máscara: pulsos "ha" descendo de tom
  laugh: (a, t, v) => {
    for (let i = 0; i < 5; i++) {
      a.tone(t + i * 0.13, 0.1, { vol: 0.22 * v, freq: 260 - i * 18, freqEnd: 200 - i * 18, type: 'sawtooth', attack: 0.01 });
      a.noise(t + i * 0.13, 0.09, { vol: 0.12 * v, type: 'bandpass', freq: 900, q: 5 });
    }
  },
  // palmas da "plateia" (A Plateia): estalos curtos espalhados
  applause: (a, t, v) => {
    for (let i = 0; i < 26; i++) a.noise(t + i * 0.045 + (i % 3) * 0.013, 0.035, { vol: (0.18 + (i % 4) * 0.05) * v, type: 'bandpass', freq: 1400 + (i % 5) * 300, q: 2 });
  },
  tick: (a, t, v) => {
    a.noise(t, 0.03, { vol: 0.35 * v, type: 'highpass', freq: 5000 });
    a.tone(t, 0.04, { vol: 0.12 * v, freq: 2100, type: 'square' });
  },
  button: (a, t, v) => {
    a.tone(t, 0.08, { vol: 0.35 * v, freq: 180, freqEnd: 90, type: 'square' });
    a.noise(t, 0.06, { vol: 0.4 * v, type: 'lowpass', freq: 900 });
    a.tone(t + 0.1, 0.5, { vol: 0.2 * v, freq: 880, freqEnd: 1320, type: 'triangle' });
  },
  // COMEÇO DE LUTA — "ROUND N": vento subindo + gongo metálico (parciais inarmônicas)
  roundCall: (a, t, v) => {
    a.noise(t, 0.45, { vol: 0.28 * v, type: 'bandpass', freq: 400, freqEnd: 3200, q: 1.2, attack: 0.3 });
    for (const [f, d, g] of [[98, 1.6, 0.3], [196, 1.2, 0.18], [271, 1.0, 0.12], [389, 0.8, 0.08], [553, 0.6, 0.05]])
      a.tone(t + 0.3, d, { vol: g * v, freq: f, freqEnd: f * 0.985, type: 'sine', attack: 0.004 });
    a.noise(t + 0.3, 0.12, { vol: 0.3 * v, type: 'lowpass', freq: 1800 });
  },
  // tela de VS (carregando a luta): dois riscos cruzando + batida grave + brilho subindo
  versus: (a, t, v) => {
    a.noise(t, 0.28, { vol: 0.3 * v, type: 'bandpass', freq: 600, freqEnd: 5000, q: 2, attack: 0.18 });
    a.noise(t + 0.08, 0.28, { vol: 0.25 * v, type: 'bandpass', freq: 5000, freqEnd: 700, q: 2, attack: 0.15 });
    a.tone(t + 0.3, 0.6, { vol: 0.6 * v, freq: 90, freqEnd: 38, type: 'sine', attack: 0.002 });
    a.noise(t + 0.3, 0.22, { vol: 0.4 * v, type: 'lowpass', freq: 2400, freqEnd: 200 });
    for (const f of [220, 330, 440]) a.tone(t + 0.3, 0.9, { vol: 0.06 * v, freq: f, freqEnd: f * 1.5, type: 'sawtooth', attack: 0.3 });
  },
  // contagem 3-2-1: bumbo + bipe que sobe a cada número (o.n = 3, 2, 1)
  count: (a, t, v, o = {}) => {
    const f = { 3: 523, 2: 622, 1: 784 }[o.n] || 523;
    a.tone(t, 0.18, { vol: 0.55 * v, freq: 150, freqEnd: 45, type: 'sine', attack: 0.002 });
    a.noise(t, 0.04, { vol: 0.25 * v, type: 'highpass', freq: 3000 });
    a.tone(t, 0.22, { vol: 0.16 * v, freq: f, type: 'square', attack: 0.003 });
    a.tone(t, 0.3, { vol: 0.2 * v, freq: f * 2, type: 'sine', attack: 0.003 });
  },
  // "LUTE!": impacto grave + estouro de ruído + acorde de metais com eco
  fightGo: (a, t, v) => {
    a.tone(t, 0.55, { vol: 0.75 * v, freq: 110, freqEnd: 32, type: 'sine', attack: 0.002 });
    a.noise(t, 0.35, { vol: 0.5 * v, type: 'lowpass', freq: 5000, freqEnd: 300 });
    a.noise(t, 0.05, { vol: 0.35 * v, type: 'highpass', freq: 2500 });
    for (const [d, g] of [[0, 1], [0.16, 0.35], [0.32, 0.14]])
      for (const f of [392, 523, 659, 784])
        a.tone(t + 0.02 + d, 0.55 - d, { vol: 0.07 * g * v, freq: f, type: 'sawtooth', attack: 0.012 });
    a.tone(t + 0.02, 0.7, { vol: 0.12 * v, freq: 1046, freqEnd: 1100, type: 'triangle', attack: 0.01 });
  },
  select: (a, t, v) => a.tone(t, 0.06, { vol: 0.15 * v, freq: 660, type: 'triangle' }),
  confirm: (a, t, v) => {
    a.tone(t, 0.1, { vol: 0.2 * v, freq: 440, type: 'square' });
    a.tone(t + 0.08, 0.2, { vol: 0.2 * v, freq: 880, type: 'square' });
  },
};

// todos os nomes de som que o jogo sabe tocar (sintetizados + arquivos) — o check-roster confere os kits contra eles
export const SOUND_NAMES = () => new Set([...Object.keys(SYNTHS), ...Object.keys(SOUND_FILES)]);

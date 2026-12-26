import { KEYBOARD_LAYOUTS, GAMEPAD_LAYOUT, GAMEPAD_LAYOUTS, GAMEPAD_DEADZONE, PLAYER_DEVICES, QUICK_KEYS } from '../config/controls.js';

const ACTIONS = ['physical', 'ranged', 'carga', 'jump', 'block', 'dodge', 'start', 'select', 'assist1', 'assist2', 'switch1', 'switch2', 'pageL', 'pageR', 'quick1', 'quick2', 'quick3', 'quick4', 'quick5', 'quickSp', 'grab', 'interact', 'lock', 'quick6', 'quick7', 'quick8', 'quick9'];
const DIRS = ['up', 'down', 'left', 'right'];
const cameraStickAxis = (value) => {
  const magnitude = Math.abs(value || 0);
  return magnitude <= GAMEPAD_DEADZONE ? 0 : Math.sign(value) * (magnitude - GAMEPAD_DEADZONE) / (1 - GAMEPAD_DEADZONE);
};

// Estado de entrada de UM jogador, já normalizado (teclado + controle somados).
// O combate só enxerga isto — nunca teclas ou botões diretamente.
export class PlayerInput {
  constructor(index) {
    this.index = index;
    this.moveX = 0; // -1..1  (direita +)
    this.moveY = 0; // -1..1  (frente/cima +)
    this.held = {};
    this.pressed = {};
    this.pressTime = {}; // tempo (s) do último toque de cada ação
    this.menu = { up: false, down: false, left: false, right: false };
    this._prevHeld = {};
    this._prevDir = {};
    this.source = 'keyboard';
    this.cpu = null; // controlador de IA opcional
    this.look = { x: 0, y: 0, mx: 0, my: 0, lockBtn: false }; // CÂMERA LIVRE (Outro Lado): analógico direito (-1..1) e mouse (pixels no quadro)
  }

  // Usado pela IA e por testes: injeta um estado completo.
  setVirtual(state) {
    this._virtual = state;
  }
}

export class InputManager {
  constructor() {
    this.keys = new Set();
    this.players = [new PlayerInput(0), new PlayerInput(1)];
    this.coopLook = false; // OUTRO LADO 2 jogadores: o P2 também tem câmera própria (analógico direito, R3, B interage)
    this.time = 0;
    this.anyPressed = false;

    // toques que aconteceram desde o último frame (não perde toque rápido)
    this.tapped = new Set();
    this.frameTaps = new Set();
    // controles de toque na tela (celular): somados ao jogador 1 — ver ui/touchControls.js
    this.touch = { active: false, moveX: 0, moveY: 0, held: {}, taps: new Set() };
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      // digitando num campo (código da partida LAN): as teclas não viram comandos
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      this.keys.add(e.code);
      this.tapped.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace', 'Tab', 'NumpadDecimal'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouseHeld.clear(); });
    // CÂMERA LIVRE (Outro Lado, pedido do dono 2026-11-05): com freeLook ligado, um clique no jogo trava o ponteiro e o
    // mouse gira a câmera (o personagem gira junto para mirar); travado, o botão esquerdo é o ataque físico e o direito
    // o à distância. O analógico direito também gira a câmera (e deixa de trocar o personagem).
    this.freeLook = false;
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.mouseHeld = new Set();
    const locked = () => !!document.pointerLockElement;
    window.addEventListener('mousemove', (e) => { if (this.freeLook && locked()) { this.mouseDX += e.movementX || 0; this.mouseDY += e.movementY || 0; } });
    window.addEventListener('mousedown', (e) => {
      if (!this.freeLook) return;
      if (!locked()) {
        const cv = e.target && e.target.tagName === 'CANVAS' ? e.target : null;
        if (cv && cv.requestPointerLock) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch { /* sem trava */ } }
        return;
      }
      this.mouseHeld.add(e.button);
      this.tapped.add(`Mouse${e.button}`);
      e.preventDefault();
    });
    // os botões do lado (3 e 4) voltariam a página do navegador ao soltar
    window.addEventListener('mouseup', (e) => { if (this.mouseHeld.delete(e.button) && e.button > 2) e.preventDefault(); });
    window.addEventListener('contextmenu', (e) => { if (this.freeLook && locked()) e.preventDefault(); });
  }

  connectedPads() {
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    return pads.filter((p) => p && p.connected);
  }

  update(dt) {
    this.time += dt;
    const pads = this.connectedPads();
    this.anyPressed = false;

    // PARTIDA LAN: os dois lados vêm do quadro sincronizado (netFrame), nunca dos aparelhos daqui (os toques do
    // teclado ficam guardados para o readLocal)
    if (this.netFrame) {
      this.frameTaps = new Set();
      this.players.forEach((p, i) => {
        const v = this.netFrame[i];
        if (!v) {
          // o 3º lugar (o inimigo do Outro Lado online): a CPU roda igual nos dois computadores (sorteio com semente)
          const c = p.cpu ? p.cpu.produce(dt) : p._virtual || { held: {} };
          const held = {};
          for (const a of ACTIONS) held[a] = !!(c.held && c.held[a]);
          this.applyHeld(p, c.moveX || 0, c.moveY || 0, held);
          p.source = 'cpu';
          return;
        }
        this.applyHeld(p, v.moveX, v.moveY, v.held);
        p.humanPressed = { start: p.pressed.start, select: p.pressed.select };
        p.source = i === this.netSlot ? this.localSource || 'keyboard' : 'keyboard';
        // a câmera livre de cada um (Outro Lado online) vem no quadro sincronizado
        if (p.look && v.look) Object.assign(p.look, v.look);
      });
      return;
    }
    this.frameTaps = this.tapped;
    this.tapped = new Set();
    this.players.forEach((p, i) => {
      const dev = PLAYER_DEVICES[i];
      const layout = KEYBOARD_LAYOUTS[dev.keyboard] || {};
      const pad = pads[dev.gamepadSlot];
      const held = {};
      let mx = 0;
      let my = 0;

      // Start/Select do aparelho físico (para pausar/reiniciar mesmo com a CPU no controle)
      {
        const kbStart = layout.start && layout.start.some((c) => this.frameTaps.has(c) || this.keys.has(c));
        const kbSelect = layout.select && layout.select.some((c) => this.frameTaps.has(c) || this.keys.has(c));
        const padBtn = (ids) => pad && ids && ids.some((id) => pad.buttons[id] && pad.buttons[id].pressed);
        const PL = GAMEPAD_LAYOUTS[i] || GAMEPAD_LAYOUT;
        const now = { start: !!(kbStart || padBtn(PL.start)), select: !!(kbSelect || padBtn(PL.select)) };
        const prev = p._prevHuman || {};
        p.humanPressed = { start: now.start && !prev.start, select: now.select && !prev.select };
        p._prevHuman = now;
      }

      if (p.cpu || p._virtual) {
        const v = p.cpu ? p.cpu.produce(dt) : p._virtual;
        mx = v.moveX || 0;
        my = v.moveY || 0;
        for (const a of ACTIONS) held[a] = !!(v.held && v.held[a]);
        p.source = 'cpu';
      } else if (!dev.keyboard) {
        p.source = 'cpu'; // o 3º lugar é só da CPU: sem ela, fica parado (nenhum aparelho mexe nele)
      } else {
        const d = this.readDevice(i, pads, this.frameTaps, p.source);
        mx = d.mx;
        my = d.my;
        Object.assign(held, d.held);
        p.source = d.source;
      }

      this.applyHeld(p, mx, my, held);
      // a câmera livre é só do jogador 1 neste computador
      if (i === 1 && p.look) {
        // o P2 no coop local do Outro Lado: câmera própria pelo analógico direito (sem mouse), R3 trava a mira
        const L = p.look;
        L.x = 0; L.y = 0; L.mx = 0; L.my = 0; L.lockBtn = false;
        if (this.coopLook && this.freeLook && !p.cpu && !p._virtual && pad) {
          const rx = pad.axes[2] || 0;
          const ry = pad.axes[3] || 0;
          L.x = cameraStickAxis(rx);
          L.y = cameraStickAxis(ry);
          L.lockBtn = !!(pad.buttons[11] && pad.buttons[11].pressed);
        }
      }
      if (i === 0) {
        const L = p.look;
        L.x = 0; L.y = 0; L.mx = 0; L.my = 0;
        if (this.freeLook && !p.cpu && !p._virtual) {
          if (pad) {
            const rx = pad.axes[2] || 0;
            const ry = pad.axes[3] || 0;
            L.x = cameraStickAxis(rx);
            L.y = cameraStickAxis(ry);
          }
          L.mx = this.mouseDX;
          L.my = this.mouseDY;
          // TRAVA NO INIMIGO (Outro Lado, pedido do dono 2026-11-06): F, botão do meio do mouse (trocáveis) ou R3 liga/desliga
          L.lockBtn = !!held.lock || !!(pad && pad.buttons[11] && pad.buttons[11].pressed);
        } else L.lockBtn = false;
        this.mouseDX = 0;
        this.mouseDY = 0;
      }
    });
  }

  // aplica o estado de um quadro num jogador: movimento, botões e as bordas (apertou agora / menu)
  applyHeld(p, mx, my, held) {
    // CÓDIGO da Celestine (combat/celestinePowers.js): os botões ficam trocados — golpe ↔ tiro, defesa ↔ esquiva
    if (p.swapButtons) held = { ...held, physical: held.ranged, ranged: held.physical, block: held.dodge, dodge: held.block };
    const mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }
    p.moveX = mx;
    p.moveY = my;

    for (const a of ACTIONS) {
      p.pressed[a] = held[a] && !p._prevHeld[a];
      if (p.pressed[a]) {
        p.pressTime[a] = this.time;
        this.anyPressed = true;
      }
    }
    p.held = held;
    p._prevHeld = held;

    // Navegação de menu com detecção de borda
    const dirNow = { up: my > 0.5, down: my < -0.5, left: mx < -0.5, right: mx > 0.5 };
    for (const d of DIRS) {
      p.menu[d] = dirNow[d] && !p._prevDir[d];
      if (p.menu[d]) this.anyPressed = true;
    }
    p._prevDir = dirNow;
  }

  // aparelhos físicos do jogador i (teclado do layout dele + controle do slot dele + toque na tela no P1)
  readDevice(i, pads, taps, prevSource = 'keyboard') {
    const dev = PLAYER_DEVICES[i];
    const layout = KEYBOARD_LAYOUTS[dev.keyboard];
    const pad = pads[dev.gamepadSlot];
    const PL = GAMEPAD_LAYOUTS[i] || GAMEPAD_LAYOUT; // o controle DESTE jogador (as trocas das Opções são por jogador)
    const held = {};
    let mx = 0;
    let my = 0;
    let source = prevSource;
    const kbHeld = (codes) => codes && codes.some((c) => this.keys.has(c) || taps.has(c));
    // INTERAGIR só vale no Outro Lado (lido logo abaixo); fora dele a tecla não vira comando
    for (const a of ACTIONS) held[a] = a !== 'interact' && kbHeld(layout[a]);
    // TECLADO + MOUSE SIMPLES (Outro Lado, pedido do dono 2026-11-06): cada habilidade numa tecla só — por padrão 1 a 9 as
    // habilidades, Z o especial, G o agarrão, C também carrega a sanidade; as assistências ficam só no Q e no R; o clique
    // esquerdo é o golpe e o direito o tiro. Todas trocáveis nas Opções (as 'ol.*' de config/controls.js)
    if (i === 0 && this.freeLook) {
      const mouse = !!document.pointerLockElement; // os cliques só valem com o ponteiro travado
      const ol = (a) => layout['ol.' + a].some((c) => (c.startsWith('Mouse') ? mouse && (this.mouseHeld.has(+c.slice(5)) || taps.has(c)) : kbHeld([c])));
      held.physical = held.physical || ol('physical');
      held.ranged = held.ranged || ol('ranged');
      for (let k = 1; k <= QUICK_KEYS; k++) held['quick' + k] = ol('quick' + k);
      held.quickSp = ol('quickSp');
      held.grab = ol('grab');
      held.interact = kbHeld(layout.interact || ['KeyE']); // INTERAGIR (portas, gavetas, baús): a Dungeon decide se vira defesa
      held.carga = held.carga || ol('carga');
      held.assist1 = ol('assist1');
      held.assist2 = ol('assist2');
      held.lock = ol('lock');
      held.switch1 = false;
      held.switch2 = false;
    }
    // o P2 no teclado (coop local): interage com a própria tecla de defesa (como o E do P1)
    if (i === 1 && this.coopLook && this.freeLook) held.interact = held.interact || kbHeld(layout.block);
    mx += (kbHeld(layout.right) ? 1 : 0) - (kbHeld(layout.left) ? 1 : 0);
    my += (kbHeld(layout.up) ? 1 : 0) - (kbHeld(layout.down) ? 1 : 0);

    // toque na tela (celular): botões e joystick virtuais do jogador 1
    const T = this.touch;
    if (i === 0 && T.active) {
      // mute: num quadro de botão de habilidade, a DEF segurada não conta (senão DEF + △ viraria outra habilidade)
      for (const a of ACTIONS) if ((T.held[a] && !(T.mute && T.mute.includes(a))) || T.taps.has(a)) held[a] = true;
      if (Math.abs(T.moveX) > Math.abs(mx)) mx = T.moveX;
      if (Math.abs(T.moveY) > Math.abs(my)) my = T.moveY;
      // nudge: direção de UM quadro (botão de habilidade □ + direção — frente/trás/lado em relação ao adversário)
      if (T.nudge) { [mx, my] = T.nudge; source = 'touch'; }
      T.nudge = null;
      T.mute = null;
      if (T.moveX || T.moveY || T.taps.size || ACTIONS.some((a) => T.held[a])) source = 'touch';
      T.taps.clear();
    }
    if (pad) {
      // gatilhos (LT/RT) são analógicos: considera apertado acima de 35%
      const btn = (ids) => ids.some((id) => pad.buttons[id] && (pad.buttons[id].pressed || pad.buttons[id].value > 0.35));
      if ((i === 0 || (i === 1 && this.coopLook)) && this.freeLook && btn(PL.interact || [1])) held.interact = true; // B/○: interagir perto de porta/gaveta/baú (na luta, segurar abre só o baú)
      for (const a of ACTIONS) if (a !== 'interact' && PL[a] && btn(PL[a])) held[a] = true;
      // analógico direito ◀/▶: TROCA o personagem em campo pelo da assistência 1/2
      // (as assistências são chamadas por L1/LB e R1/RB)
      const rx = pad.axes[2] || 0;
      if (!this.freeLook && rx < -0.6) held.switch1 = true;
      if (!this.freeLook && rx > 0.6) held.switch2 = true;
      let ax = pad.axes[0] || 0;
      let ay = -(pad.axes[1] || 0);
      const mag = Math.hypot(ax, ay);
      if (mag < GAMEPAD_DEADZONE) { ax = 0; ay = 0; }
      ax += (btn(PL.right) ? 1 : 0) - (btn(PL.left) ? 1 : 0);
      ay += (btn(PL.up) ? 1 : 0) - (btn(PL.down) ? 1 : 0);
      if (Math.abs(ax) > Math.abs(mx)) mx = ax;
      if (Math.abs(ay) > Math.abs(my)) my = ay;
      if (ax || ay || ACTIONS.some((a) => PL[a] && btn(PL[a]))) source = 'gamepad';
      else if (mx || my || ACTIONS.some((a) => held[a])) source = 'keyboard';
    } else if (source !== 'touch') {
      source = 'keyboard';
    }
    return { mx, my, held, source };
  }

  // PARTIDA LAN: comandos do jogador LOCAL (aparelhos do P1 deste computador), lidos uma vez por quadro de rede
  readLocal() {
    const taps = this.tapped;
    this.tapped = new Set();
    const pads = this.connectedPads();
    const d = this.readDevice(0, pads, taps, this.localSource);
    this.localSource = d.source;
    d.escape = taps.has('Escape') || this.keys.has('Escape');
    // a câmera livre (Outro Lado online): o analógico direito, o mouse e o botão de travar deste computador
    d.look = null;
    if (this.freeLook) {
      const pad = pads[PLAYER_DEVICES[0].gamepadSlot];
      const rx = pad ? pad.axes[2] || 0 : 0;
      const ry = pad ? pad.axes[3] || 0 : 0;
      d.look = { x: cameraStickAxis(rx), y: cameraStickAxis(ry), mx: this.mouseDX, my: this.mouseDY, lockBtn: !!d.held.lock || !!(pad && pad.buttons[11] && pad.buttons[11].pressed) };
    }
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }

  // Tecla "global" (ex.: Enter no título)
  keyPressedOnce(code) {
    return this.frameTaps.has(code);
  }
}

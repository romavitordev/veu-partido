import test from 'node:test';
import assert from 'node:assert/strict';
import { FLO, TOTAL, noCaminho, ponto, vao, teias, troncos } from '../src/pve/florestaMapa.js';

test('Floresta das Aranhas: dá para atravessar o teial sem pisar em teia nem bater em tronco', () => {
  const T = teias(), W = troncos();
  assert.ok(T.length > 35, `teias: ${T.length}`);
  for (let s = 0; s < TOTAL; s += 0.5) {
    const q = s > FLO.teial[0] && s < FLO.teial[1] ? vao(s) : ponto(s);
    const n = noCaminho(q.x, q.z);
    assert.ok(n.d < n.hw - 0.4, `o vão sai do caminho em ${s}`);
    if (s > FLO.teial[0] && s < FLO.teial[1]) for (const w of T) assert.ok(Math.hypot(w.x - q.x, w.z - q.z) > w.r + 0.5, `teia no vão em ${s}`);
    for (const t of W) assert.ok(Math.hypot(t.x - q.x, t.z - q.z) > t.r + 0.5, `tronco no caminho em ${s}`);
  }
});

test('Floresta das Aranhas: o mapa é sempre o mesmo (online)', () => {
  assert.deepEqual(teias(), teias());
  assert.deepEqual(troncos(), troncos());
});

test('com aranha no corpo o B arranca, a esquiva também serve, e nenhum dos dois vira golpe', async () => {
  const { FlorestaAct } = await import('../src/pve/floresta.js');
  for (const botao of ['physical', 'dodge']) {
    const p = { state: 'idle', pos: {}, invuln: 0 }, z = { maxHp: 10, soltou: 0, cai() { this.soltou++; }, hitBy() {} };
    const A = Object.assign(Object.create(FlorestaAct.prototype), {
      d: { views: [] }, w: { audio: { at() {} } }, who: new Map(), presas: () => (z.soltou ? [] : [z]),
    });
    const aperta = () => { const inp = { pressed: { [botao]: true } }; A.input({ p, inp }); return inp.pressed[botao]; };
    assert.equal(aperta(), false, `${botao}: o aperto é gasto arrancando`);
    aperta();
    assert.equal(z.soltou, 0);
    aperta();
    assert.equal(z.soltou, 1, `${botao}: três apertos soltam`);
    assert.equal(aperta(), true, `${botao}: sem aranha no corpo o botão volta a ser golpe`);
  }
});

// v7.24.3: a adulta herdava a escolha do Zumbi de Sangue, que pede uma garra que ela não tem: dava erro ao perseguir e ela sumia do jogo
test('Floresta das Aranhas: a aranha adulta só escolhe golpes que ela tem', async () => {
  const { AranhaAdulta } = await import('../src/combat/aranhaAdulta.js');
  const z = Object.create(AranhaAdulta.prototype), golpes = z.configFor().attacks;
  Object.assign(z, { cfg: { attacks: golpes }, cds: { bite: 0 } });
  let mordeu = 0;
  for (let d = 0; d < 14; d += 0.1) for (let i = 0; i < 20; i++) {
    const pick = z.pickAttack(d);
    assert.ok(pick === null || golpes[pick], `golpe inexistente a ${d.toFixed(1)} m: ${pick}`);
    if (pick === 'bite') mordeu++;
  }
  assert.ok(mordeu > 0, 'de perto ela morde');
});

const ato = async (extra) => Object.assign(Object.create((await import('../src/pve/floresta.js')).FlorestaAct.prototype), extra);
const patioDe = async (extra) => Object.assign(Object.create((await import('../src/pve/florestaPatio.js')).Patio.prototype), extra);

test('preso no casulo, montado nela ou no QTE: nenhuma aranha agarra nem rouba o botão', async () => {
  const p = { state: 'grabbed', pos: { x: 0, z: 0 }, yaw: 0, isInvulnerable: () => false };
  const A = await ato({ d: { views: [], world: {} }, w: { audio: { at() {} } }, who: new Map(), stats: { grabs: 0, worst: 0 }, presas: () => [] });
  const z = { pos: { x: 0, z: 1 } };
  assert.equal(A.agarra(z, p), 'passou');
  assert.equal(z.host, undefined);
  A.presas = () => [{ cai() {}, hitBy() {}, maxHp: 1 }]; // já estava no corpo quando o casulo pegou
  const inp = { pressed: { physical: true, dodge: true } };
  A.input({ p, inp });
  assert.deepEqual(inp.pressed, { physical: true, dodge: true }, 'o aperto é do Escape/Ritmo');
});

test('dupla: quem está no quartinho do bar é cada um pela sua câmera', async () => {
  const { PORTA } = await import('../src/pve/florestaMapa.js');
  const p1 = { state: 'idle', pos: { x: 0, z: -390 } }, p2 = { state: 'idle', pos: { x: PORTA.x, z: PORTA.z - 1 } };
  const views = [p1, p2].map((p) => ({ p, rig: { camera: { userData: {} } } }));
  const patio = await patioDe({ aberta: true });
  const A = await ato({ stage: 'patio', patio, mata: {}, d: { views, eye: () => views[0] } });
  const um = A.camera({ player: p1 }), foraUm = A.mata.dentro;
  const dois = A.camera({ player: p2 }), foraDois = A.mata.dentro; // a câmera é presa logo depois desta chamada
  assert.equal(foraUm, false); assert.equal(foraDois, true);
  assert.ok(dois.dist < um.dist, 'só a câmera de quem entrou chega perto');
  assert.deepEqual(views.map((V) => V.rig.camera.userData.dentro), [false, true], 'a parede some só na tela dele');
});

test('o gerador é um alvo: a pequena rói até apagar, avisa, e um golpe a tira de lá', async () => {
  const { Desovada } = await import('../src/combat/desovada.js');
  const { GERADOR } = await import('../src/pve/florestaMapa.js');
  const monta = async () => {
    const avisos = [], audio = { at() {}, play() {} }, p = { state: 'idle', pos: { x: 9, z: -380 }, yaw: 0, vel: { x: 0, z: 0 }, onGround: true };
    const z = Object.create(Desovada.prototype);
    Object.assign(z, { alive: true, state: 'chase', stateT: 0, t: 0, flash: 0, cd: 0, id0: 1, side: 1, seed: 0, hp: 45, cfg: { speed: 3.6 }, pos: { x: GERADOR.x + 4, y: 0, z: GERADOR.z + 8 },
      model: { root: { position: {} } }, world: { audio, fx: { burst() {}, impact() {} } }, finishTick() {} });
    z.setState = (s) => { z.state = s; z.stateT = 0; };
    const act = { d: { players: [p], eye: () => ({ p }) }, w: { fx: { burst() {} }, audio }, aberto: new Set(), mata: {}, vivos: () => [p], vivas: () => [z], callout: (t) => avisos.push(t), hint: (t) => avisos.push(t), lit: () => true, podeSaltar: () => true, agarra: () => 'passou', st: () => ({}) };
    const P = await patioDe({ act, d: act.d, w: act.w, isca: { pos: { x: GERADOR.x, y: 0, z: GERADOR.z }, yaw: 0, vel: null, state: 'idle', gerador: true }, t: 0, onda: 1e9, aviso: 0, luz: 26, religa: 0, mordendo: 0, fogo: 0, aberta: false });
    act.patio = P; z.act = act; act.preyFor = (q) => P.presa(q) || p;
    const roda = (s) => { for (let i = 0; i < s * 60; i++) { z.update(1 / 60); P.update(1 / 60); } };
    return { P, z, p, avisos, roda };
  };
  const a = await monta();
  a.roda(12);
  assert.equal(a.P.luz, 0, 'sem ninguém defender, a luz apaga');
  assert.ok(a.avisos.some((t) => /gerador/i.test(t)), `avisa antes: ${a.avisos.join(' | ')}`);
  const b = await monta();
  for (let i = 0; i < 600 && !(b.P.mordendo > 1); i++) b.roda(1 / 60);
  assert.ok(b.P.mordendo > 1, 'chegou a roer');
  b.z.hitBy(b.p, 5, { kind: 'melee' });
  b.roda(1.2);
  assert.ok(b.P.luz > 0 && b.P.mordendo === 0, 'o golpe interrompe');
});

test('a Tecelã desce ao alcance, e tiro e golpe no ar a acertam pendurada', async () => {
  const { Tecela, MATA } = await import('../src/combat/aranhasMata.js');
  const p = { pos: { x: 0, y: 0, z: 4 }, onGround: true }, dicas = [];
  const z = Object.create(Tecela.prototype);
  Object.assign(z, { alive: true, t: 0, cd: 0, brilho: 0, height: MATA.tecela.height, radius: MATA.tecela.radius, yaw: 0, pos: { x: 0, y: 0, z: 0, set(x, y, w) { Object.assign(this, { x, y, z: w }); } },
    fio: { parent: {}, position: { set() {} }, scale: {}, material: {} }, world: { audio: { at() {} } },
    act: { lit: () => false, nearestPlayer: () => ({ p, d: 4 }), hint: (t) => dicas.push(t), golpes: { add: () => assert.fail('a 4 m ela não arma o bote') } } });
  z.casa(0, 0);
  assert.ok(z.hitTest({ x: 0, y: 1.95, z: 0 }, 0.2), 'um tiro dado no pulo acerta');
  assert.ok(!z.hitTest({ x: 0, y: 1.15, z: 0 }, 0.2), 'com ela no alto, o tiro do chão passa por baixo');
  let baixo = 0;
  for (let i = 0; i < 12 * 60; i++) { z.t += 1 / 60; z.vive(1 / 60); if (z.pos.y <= 1.4) { baixo += 1 / 60; assert.ok(z.hitTest({ x: 0, y: 1.15, z: 0 }, 0.2), 'embaixo, o tiro do chão pega'); } }
  assert.ok(baixo > 2, `tempo ao alcance do chão: ${baixo.toFixed(1)} s`);
  assert.ok(dicas.length, 'avisa que ela desceu');
});

// Juiz, 2026-12-26: a bola saía de trás da câmera e só aparecia no fim, sem tempo de reagir. A câmera e a corrida são as do jogo
test('perseguição: quem foge vê a teia passar por cima pelo menos 0,7 s antes de ela cair, e ouve o estalo atrás', async () => {
  const [THREE, { Fuga, ARA }, { Golpes }, { TRECHOS }] = await Promise.all([import('three'), import('../src/pve/florestaChefe.js'), import('../src/pve/cavernaGolpes.js'), import('../src/pve/florestaMapa.js')]);
  const PASSO = 7.2, cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 300), v = new THREE.Vector3(), sons = [];
  for (const gap of [5, 9, 13]) {
    let s = TRECHOS.fuga[0] + 8, onde = null;
    const p = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, z: PASSO }, state: 'idle', maxHealth: 100, levou: 0, takeDamage(n) { this.levou += n; }, isInvulnerable: () => false };
    const poe = () => { const q = ponto(s); Object.assign(p.pos, { x: q.x, z: q.z }); const a = ponto(s - 4.9), b = ponto(s + 2.2); cam.position.set(a.x, 2.3, a.z); cam.lookAt(b.x, 1.25, b.z); cam.updateMatrixWorld(); };
    poe();
    const act = { group: new THREE.Group(), d: { players: [p] }, sDe: () => s, seda() {}, tremorPerto() {}, chama() {}, mata: { solta: () => null } }, G = act.golpes = new Golpes(act);
    const F = { pos: { set() {} }, yaw: 0, t: 0, olha() {}, em: (f, y) => { const q = ponto(f2.s + f); return v.clone().set(q.x, y, q.z); } };
    const f2 = Object.assign(Object.create(Fuga.prototype), { act, F, d: {}, k: 0.94, s: s - gap, zonza: 0, golpe: 0, frente: 9, pegos: 0, w: { audio: { at: (q, fn) => { onde = q; fn(); }, play: (n) => sons.push([n, onde, { ...p.pos }]) } } });
    let viu = null, o = null, t = 0;
    for (; !o || o.t < o.wind; t += 1 / 60) {
      f2.golpe = Math.max(f2.golpe, o ? 1 : 0);
      f2.update(1 / 60, [p]); G.update(1 / 60);
      o ??= G.list[0];
      s += PASSO / 60; poe();
      const m = G.act.group.children.flatMap((c) => c.children).find((c) => c.isInstancedMesh);
      if (!m || o.t >= o.wind) continue;
      const e = m.instanceMatrix.array, r = Math.hypot(e[0], e[1], e[2]), frente = -v.set(e[12], e[13], e[14]).applyMatrix4(cam.matrixWorldInverse).z;
      v.set(e[12], e[13], e[14]).project(cam);
      if (viu === null && r > 0.2 && frente > 0.3 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1) viu = o.t;
    }
    assert.ok(viu !== null && o.wind - viu >= 0.7, `com ela a ${gap} m, a bola fica ${viu === null ? 0 : (o.wind - viu).toFixed(2)} s na tela`);
    assert.ok(p.levou > 0, 'quem corre reto é acertado: a marca continua valendo');
    assert.ok(o.r + 0.2 < PASSO * 0.4, 'dá para sair de lado em menos de meio segundo');
    const estalo = sons.find((q) => q[0] === 'whip');
    assert.ok(estalo, 'o estalo do lançamento'); sons.length = 0;
    assert.ok(noCaminho(estalo[1].x, estalo[1].z).s < noCaminho(estalo[2].x, estalo[2].z).s, 'o estalo vem de trás');
  }
  assert.ok(ARA.fuga.every > ARA.fuga.wind, 'uma teia de cada vez');
});

test('trecho novo (cena): casulo, bolas de teia, casulos caindo e avisos no chão somem', async () => {
  const some = [], p = { state: 'grabbed', buffered: 1, setState(s) { this.state = s; } };
  const coisa = (n) => ({ removeFromParent: () => some.push(n) });
  const q = { web: 1, hold: 1, casulo: { M: coisa('casulo'), E: { close: () => some.push('botão') } } };
  const A = await ato({ d: { players: [p], copias: [] }, who: new Map([[p, q]]), st: () => q, bolas: [{ M: coisa('bola') }], caindo: [{ M: coisa('caindo') }], golpes: { clear: () => some.push('avisos') } });
  A.limpaMata();
  assert.deepEqual(some.sort(), ['avisos', 'bola', 'botão', 'caindo', 'casulo']);
  assert.equal(p.state, 'idle'); assert.equal(q.casulo, null); assert.equal(A.bolas.length + A.caindo.length, 0); assert.equal(q.web + q.hold, 0);
});

test('Floresta das Aranhas: quem anda no chão contorna as árvores e nunca fica presa atrás delas', async () => {
  const { contorna, CORPO } = await import('../src/pve/desvio.js');
  const col = troncos().filter((t) => { const n = noCaminho(t.x, t.z); return n.d < n.hw + 1.4; });
  let n = 0, cruzou = 0;
  for (const [v, torto] of [[3.5, 0.25], [5.4, 0]]) for (const c of col) for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2, alvo = { x: c.x + Math.sin(a) * 4, z: c.z + Math.cos(a) * 4 }, q = noCaminho(alvo.x, alvo.z);
    if (q.d >= q.hw) continue;
    const p = { x: c.x - Math.sin(a) * 4, z: c.z - Math.cos(a) * 4 }, mem = {}, perto = col.filter((o) => Math.hypot(o.x - c.x, o.z - c.z) < 14);
    let t = 0, miolo = false;
    for (; t < 9 && Math.hypot(alvo.x - p.x, alvo.z - p.z) > 1.6; t += 1 / 60) {
      const ant = { ...p }, y = Math.atan2(alvo.x - p.x, alvo.z - p.z) + torto;
      p.x += Math.sin(y) * v / 60; p.z += Math.cos(y) * v / 60;
      contorna(mem, p, ant, perto, 1 / 60);
      if (Math.hypot(p.x - c.x, p.z - c.z) < c.r + CORPO * 0.5) miolo = true;
    }
    assert.ok(t < 9, `presa no tronco ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`);
    n++; if (miolo) cruzou++;
  }
  assert.ok(n > 500 && cruzou / n < 0.1, `atravessou o tronco em ${cruzou} de ${n}`);
});

test('Floresta das Aranhas: no meio do golpe a aranha não desvia, senão erra a própria marca; a Tecelã fica na árvore', async () => {
  const nova = (foe, extra) => ({ foe, alive: true, awake: true, state: 'chase', pos: { x: 0.3, z: 0 }, model: { root: { position: { x: 0.3, z: 0 } } }, ...extra });
  const A = await ato({ A: { colliders: [{ x: 0, z: 0, r: 0.4 }] } });
  const casos = [[nova('aranhaAdulta'), true], [nova('desovada'), true], [nova('aranhaAdulta', { own: {} }), false], [nova('cega', { arma: 0.2 }), false], [nova('desovada', { state: 'cling' }), false], [nova('tecela'), false]];
  A.d = { copias: casos.map(([z]) => Object.assign(z, { act: A })) };
  A.desvia(1 / 60);
  for (const [z, move] of casos) {
    assert.equal(z.pos.x !== 0.3 || z.pos.z !== 0, move, `${z.foe} ${z.own || z.arma ? 'golpeando' : z.state}`);
    assert.equal(z.model.root.position.x, z.pos.x, 'o corpo que se vê acompanha');
  }
});

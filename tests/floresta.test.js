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

test('trecho novo (cena): casulo, bolas de teia, casulos caindo e avisos no chão somem', async () => {
  const some = [], p = { state: 'grabbed', buffered: 1, setState(s) { this.state = s; } };
  const coisa = (n) => ({ removeFromParent: () => some.push(n) });
  const q = { web: 1, hold: 1, casulo: { M: coisa('casulo'), E: { close: () => some.push('botão') } } };
  const A = await ato({ d: { players: [p], copias: [] }, who: new Map([[p, q]]), st: () => q, bolas: [{ M: coisa('bola') }], caindo: [{ M: coisa('caindo') }], golpes: { clear: () => some.push('avisos') } });
  A.limpaMata();
  assert.deepEqual(some.sort(), ['avisos', 'bola', 'botão', 'caindo', 'casulo']);
  assert.equal(p.state, 'idle'); assert.equal(q.casulo, null); assert.equal(A.bolas.length + A.caindo.length, 0); assert.equal(q.web + q.hold, 0);
});

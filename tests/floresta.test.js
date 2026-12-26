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

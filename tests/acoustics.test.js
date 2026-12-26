import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { spatialize, acousticsFor, ACOUSTICS, SPATIAL } from '../src/audio/acoustics.js';
import { ARENAS } from '../src/arena/index.js';

function cam() {
  const c = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  c.position.set(0, 3, 10);
  c.lookAt(0, 1, 0);
  c.updateMatrixWorld(true);
  return c;
}

test('som 3D: à direita da tela sai na direita, no meio sai no meio, longe fica mais baixo', () => {
  const c = cam();
  const mid = spatialize(c, new THREE.Vector3(0, 1, 0));
  assert.ok(Math.abs(mid.pan) < 0.01);
  assert.equal(mid.gain, 1);
  const right = spatialize(c, new THREE.Vector3(4, 1, 0));
  const left = spatialize(c, new THREE.Vector3(-4, 1, 0));
  assert.ok(right.pan > 0.25 && right.pan <= SPATIAL.panMax);
  assert.ok(Math.abs(left.pan + right.pan) < 1e-9);
  const far = spatialize(c, new THREE.Vector3(0, 1, -40));
  assert.ok(far.gain < 0.5 && far.gain >= SPATIAL.minGain);
  assert.equal(spatialize(c, null), null);
});

test('eco: todo cenário de luta tem sala definida, e a igreja ecoa mais que o acampamento', () => {
  const ids = Object.keys(ARENAS);
  const missing = ids.filter((id) => !ACOUSTICS[id]);
  assert.deepEqual(missing, [], `cenários sem eco: ${missing.join(', ')}`);
  for (const a of Object.values(ACOUSTICS)) {
    assert.ok(a.time > 0 && a.time <= 4);
    assert.ok(a.wet >= 0 && a.wet <= 0.4);
  }
  assert.ok(acousticsFor('igreja').time > acousticsFor('acampamento').time);
  assert.ok(acousticsFor('nao_existe').wet > 0); // desconhecido: ar livre
});

test('som abafado: longe, atrás da câmera e do outro lado de uma parede perde o agudo', async () => {
  const { parede } = await import('../src/audio/acoustics.js');
  const c = cam(), perto = spatialize(c, new THREE.Vector3(0, 1, 0)), longe = spatialize(c, new THREE.Vector3(0, 1, -40));
  assert.ok(perto.lp > 9000, 'de perto e na frente não passa por filtro nenhum');
  assert.ok(longe.lp < 3000 && longe.far > 0.8);
  assert.ok(spatialize(c, new THREE.Vector3(0, 3, 16)).lp <= SPATIAL.costas);
  const caixas = [{ minX: -2, maxX: 2, minZ: 3, maxZ: 4, h: 3 }], muros = { caixas, de: () => ({ x: 0, z: 8 }) };
  const atras = spatialize(c, new THREE.Vector3(0, 1, 0), muros), lado = spatialize(c, new THREE.Vector3(6, 1, 7), muros);
  assert.ok(atras.lp <= SPATIAL.parede && atras.gain < perto.gain);
  assert.ok(lado.lp > 9000);
  assert.equal(parede({ x: 0, z: 8 }, { x: 0, z: 0 }, [{ ...caixas[0], h: 0.8 }]), false, 'caixa baixa não abafa');
});

test('fases: o eco muda com o lugar e volta, e a parede abafa com as caixas de agora', async () => {
  const { EcoDaFase } = await import('../src/pve/eco.js');
  const { INTERIORS } = await import('../src/pve/vilaInteriors.js');
  const fora = ACOUSTICS.santo_berco_campo_noite, p = { x: 9999, z: 9999 };
  const audio = { acoustics: fora, paredes: null, setAcoustics(a) { this.acoustics = a; } };
  const d = { world: { audio, arena: { boxes: [1] } }, eye: () => ({ p: { pos: p } }), vila: {} };
  const eco = new EcoDaFase(d);
  eco.update();
  assert.equal(audio.acoustics, fora);
  d.vila = null; d.minas = {}; eco.update();
  assert.equal(audio.acoustics, ACOUSTICS.minas);
  d.labirinto = {}; d.minas = null; eco.update();
  assert.equal(audio.acoustics, ACOUSTICS.labirinto);
  d.labirinto = null; d.vila = {}; eco.update();
  assert.equal(audio.acoustics, fora);
  d.world.arena.boxes = [1, 2];
  assert.equal(audio.paredes.caixas.length, 2);
  eco.dispose();
  assert.equal(audio.paredes, null);
  assert.ok(INTERIORS.hotel);
});

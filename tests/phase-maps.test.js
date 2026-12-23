import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { arenaCfg, ARENAS } from '../src/arena/index.js';
import { DUNGEONS } from '../src/pve/dungeons.js';
import { VILA } from '../src/pve/vila.js';

// Santo Berço (v7.8.0 e v7.9.0) abria em caixas cinza: o carregador das fases não achava o .glb da vila e seguia calado
test('todo mapa de fase e de luta acha o seu .glb', () => {
  const phases = Object.values(DUNGEONS).map((d) => d.arena).filter(Boolean);
  assert.ok(phases.includes('santo_berco_campo_noite'));
  for (const id of new Set([...phases, VILA.dayArena, ...Object.keys(ARENAS)])) {
    const cfg = arenaCfg(id);
    assert.ok(cfg?.glb, `sem ficha de .glb: ${id}`);
    assert.ok(existsSync(new URL(`../public/${cfg.glb}`, import.meta.url)), `arquivo ausente: ${cfg.glb}`);
  }
});

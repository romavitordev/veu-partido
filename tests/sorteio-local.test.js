// O que só este computador vê ou ouve não pode gastar o sorteio da partida online: com o som ligado num lado e mudo no
// outro, os dois PCs saíam de sincronia (o parceiro em outro lugar, inimigos diferentes). Usa core/localRandom.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const LOCAIS = ['audio/AudioManager', 'audio/music', 'fx/Effects', 'fx/library', 'fx/inkFx', 'fx/acacia', 'fx/vigiliaFx', 'fx/woundBlood', 'arena/glbArena', 'arena/nightLife', 'arena/arenaTextures',
  'models/textures', 'models/props', 'models/weapons', 'ui/HUD', 'ui/selectStage', 'ui/towerStage', 'pve/ambience', 'pve/dread', 'pve/mazeDark', 'pve/sertaoHush', 'pve/tvStatic', 'pve/inkScreen', 'pve/marcenaria'];

test('som, efeito e desenho não usam o sorteio da partida online', () => {
  for (const f of LOCAIS) {
    const code = readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    assert.ok(!code.includes('Math.random'), `src/${f}.js usa Math.random: troque por localRandom (core/localRandom.js)`);
  }
});

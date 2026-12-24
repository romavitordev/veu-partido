// Os PONTOS da vila de dia (pve/vila.js usa resolveSantoBercoVillagePoints e o progresso das conversas).
// Base: docs/SANTO-BERCO-FASE.md D4, D8, D11, D14-D16 e D29;
// docs/CLAUDE-HANDOFF-SANTO-BERCO.md.
// A vila livre reutiliza o mapa existente. Os pontos de interação são derivados das peças do mapa
// para não duplicar coordenadas de casas; entrada/spawn ainda precisam de validação em gameplay.
import { SANTO_BERCO_CAMPO_SURFACES } from '../arena/santoBercoCampo.js';

export const SANTO_BERCO_VILLAGE = Object.freeze({
  arenaId: 'santo_berco_campo', // versão diurna; não altera a arena da luta noturna
  initialSpawn: Object.freeze({ x: 0, z: 14.5, yaw: Math.PI }),
  interactionRange: 2.4,
  route: Object.freeze(['talk_ferreiro', 'find_minerador', 'ready_for_mines']),
  poi: Object.freeze({
    ferraria: Object.freeze({ surface: 'ferraria_corpo', type: 'npc', actor: 'ferreiro', required: true, frontOffset: 1.35 }),
    doutor: Object.freeze({ surface: 'casa_doutor_corpo', type: 'service', actor: 'doutor', required: false, frontOffset: 1.35 }),
    taverna: Object.freeze({ surface: 'taverna_corpo', type: 'npc', actor: 'minerador', required: true, frontOffset: 1.35 }),
    hotel: Object.freeze({ surface: 'hotel_corpo', type: 'ambient', actor: null, required: false, frontOffset: 1.35 }),
    torre: Object.freeze({ surface: 'torre_corpo', type: 'ambient', actor: null, required: false, frontOffset: 1.3 }),
    estatuas: Object.freeze({ surface: 'pedestal_2', type: 'ambient', actor: null, required: false, frontOffset: 1.1 }),
    minas: Object.freeze({ surface: 'caverna_boca', type: 'exit', actor: null, required: true, frontOffset: 3.2 }),
  }),
  // IDs de localização planejados; ainda sem traduções e sem registro em pve/scenes.js.
  dialogue: Object.freeze({
    ferreiro: Object.freeze({
      scene: 'santo_berco_vila_ferreiro', speaker: 'npc.ferreiro', implementation: 'planned',
      lines: Object.freeze(['scene.santo_berco_vila_ferreiro.1', 'scene.santo_berco_vila_ferreiro.2']),
    }),
    doutor: Object.freeze({
      scene: 'santo_berco_vila_doutor', speaker: 'npc.doutor', implementation: 'planned',
      lines: Object.freeze(['scene.santo_berco_vila_doutor.1', 'scene.santo_berco_vila_doutor.2']),
    }),
    // O Minerador ainda não existe como NPC/modelo no código; isto é só um contrato de conteúdo.
    minerador: Object.freeze({
      scene: 'santo_berco_vila_minerador', speaker: 'npc.minerador', implementation: 'character-pending',
      lines: Object.freeze(['scene.santo_berco_vila_minerador.1', 'scene.santo_berco_vila_minerador.2']),
    }),
  }),
  objectives: Object.freeze({
    talk_ferreiro: Object.freeze({ key: 'task.santo_berco_vila.talk_ferreiro', poi: 'ferraria', next: 'find_minerador' }),
    find_minerador: Object.freeze({ key: 'task.santo_berco_vila.find_minerador', poi: 'taverna', next: 'ready_for_mines' }),
    ready_for_mines: Object.freeze({ key: 'task.santo_berco_vila.ready_for_mines', poi: 'minas', next: null }),
  }),
});

// Catálogo declarativo, deliberadamente inativo. Custos/regras em aberto não viram comportamento de jogo.
export const SANTO_BERCO_SERVICES = Object.freeze({
  active: false,
  favorCurrency: Object.freeze({
    id: 'favor', active: false,
    earningRules: null, // fonte/valores de favores ainda precisam de decisão (D29)
  }),
  doctorHeal: Object.freeze({
    poi: 'doutor', actor: 'doutor', active: false, oncePerVisit: true,
    cost: Object.freeze({ type: 'free', amount: 0 }), effect: 'restore_missing_health_without_overheal',
  }),
  tavernFood: Object.freeze({
    poi: 'taverna', active: false, oncePerItem: true, duration: 'until_phase_end',
    items: Object.freeze([
      Object.freeze({ id: 'butter', cost: null, effectKey: 'service.santo_berco.taverna.butter.effect' }),
      Object.freeze({ id: 'water', cost: null, effectKey: 'service.santo_berco.taverna.water.effect' }),
      Object.freeze({ id: 'sandwich', cost: null, effectKey: 'service.santo_berco.taverna.sandwich.effect' }),
      Object.freeze({ id: 'soup', cost: null, effectKey: 'service.santo_berco.taverna.soup.effect' }),
    ]),
    costCurrency: 'favor', costDecision: 'pending',
  }),
  forgeUpgrade: Object.freeze({
    poi: 'ferraria', actor: 'ferreiro', active: false,
    cost: Object.freeze({ currency: 'favor', amount: null }), effect: null, decision: 'pending',
  }),
});

const surfaceByName = (surfaces) => new Map(surfaces.map((surface) => [surface.name, surface]));

// Localiza o ponto de parada diante da fachada (não dentro da casa). Não instancia NPCs nem objetos de cena.
export function resolveSantoBercoVillagePoints(surfaces = SANTO_BERCO_CAMPO_SURFACES) {
  const byName = surfaceByName(surfaces);
  const points = {};
  const missing = [];
  for (const [id, spec] of Object.entries(SANTO_BERCO_VILLAGE.poi)) {
    const building = byName.get(spec.surface);
    if (!building) { missing.push(spec.surface); continue; }
    const rot = building.rot || 0;
    const distance = (building.hd || 0) + spec.frontOffset;
    points[id] = Object.freeze({
      id,
      x: building.cx + Math.sin(rot) * distance,
      z: building.cz + Math.cos(rot) * distance,
      yaw: rot + Math.PI,
      type: spec.type,
      actor: spec.actor,
      required: spec.required,
    });
  }
  return Object.freeze({ points: Object.freeze(points), missing: Object.freeze(missing) });
}

// Progresso puro para a futura integração; encontros e transições continuam sendo responsabilidade do Dungeon.
export function createSantoBercoVillageProgress() {
  return { objective: 'talk_ferreiro', talked: [], visited: [], servicesUsed: [], departed: false };
}

export function canTalkSantoBercoVillage(progress, actorId) {
  if (!progress || progress.departed) return false;
  if (actorId === 'ferreiro') return true; // fala de história pode repetir após a primeira conversa
  if (actorId === 'doutor') return true; // serviço/fala opcional, gratuito pela decisão D29
  if (actorId === 'minerador') return progress.talked.includes('ferreiro');
  return false;
}

export function recordSantoBercoVillageTalk(progress, actorId) {
  if (!canTalkSantoBercoVillage(progress, actorId)) return progress;
  const next = {
    ...progress,
    talked: progress.talked.includes(actorId) ? [...progress.talked] : [...progress.talked, actorId],
  };
  if (actorId === 'ferreiro') next.objective = 'find_minerador';
  if (actorId === 'minerador') next.objective = 'ready_for_mines';
  return next;
}

export function markSantoBercoVillageVisited(progress, poiId) {
  if (!progress || progress.visited.includes(poiId)) return progress;
  return { ...progress, visited: [...progress.visited, poiId] };
}

// TODO de integração: validar raio contra o jogador, exibir marcador do objetivo e chamar Room/Scene APIs.
export function getSantoBercoVillageObjective(progress) {
  if (!progress || progress.departed) return null;
  return SANTO_BERCO_VILLAGE.objectives[progress.objective]?.poi || null;
}

// Checagem sem efeitos colaterais para o futuro botão de interação por proximidade.
export function getSantoBercoVillageInteraction(progress, poiId, playerPosition, points = resolveSantoBercoVillagePoints().points) {
  const poi = points[poiId];
  if (!poi || !playerPosition || !poi.actor || !canTalkSantoBercoVillage(progress, poi.actor)) return null;
  const distance = Math.hypot(playerPosition.x - poi.x, playerPosition.z - poi.z);
  if (distance > SANTO_BERCO_VILLAGE.interactionRange) return null;
  return Object.freeze({ poiId, actorId: poi.actor, distance, dialogue: SANTO_BERCO_VILLAGE.dialogue[poi.actor] || null });
}

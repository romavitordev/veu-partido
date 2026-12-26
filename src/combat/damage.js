import * as THREE from 'three';
import { PASSIVES, hasPassive } from './passives.js';
import { COMBAT } from '../config/combat.js';
import { angleDiff, yawTo, DEG, distXZ } from '../core/util.js';
import { elementMultiplier } from '../config/elements.js';
import { weaknessMult } from './forms.js';
import { balanceOf } from '../config/balance.js';
import { rumble, rumbleHit } from '../input/rumble.js';
import { igniteFighter } from './burn.js';
import { attackAngle } from './verissimoPowers.js';
import { amuletCounter } from './erinPowers.js';
import { nullifyCounter, formationDeflect, veteranHolds } from './gaiusPowers.js';
import { weakPointMult } from './cincoPowers.js';

const woundDir = new THREE.Vector3();
const woundAt = new THREE.Vector3();
const woundOff = new THREE.Vector3();

// Pausa no impacto conforme o peso do golpe
function hitstopFor(o, dealt) {
  const H = COMBAT.hitstopBy;
  if (o.hitstop) return o.hitstop;
  if (o.launch) return H.launch;
  if (dealt >= 55) return H.heavy;
  if (dealt <= 24) return H.light;
  return H.medium;
}

// Escala de combo: quantos acertos seguidos o alvo já tomou neste combo
function comboScale(victim, o) {
  const S = COMBAT.comboScaling;
  let k = S[Math.min(victim.comboHits || 0, S.length - 1)];
  const floor = o.grab ? COMBAT.comboScalingFloor.grab : COMBAT.comboScalingFloor[o.kind];
  if (floor) k = Math.max(k, floor);
  return k;
}

const tmp = new THREE.Vector3();
const src = new THREE.Vector3();

/**
 * Ponto único de aplicação de dano. Todo golpe (físico, à distância, habilidade,
 * especial) passa por aqui, então regras novas entram num só lugar.
 * o: { damage, kind:'melee'|'ranged'|'ability'|'special', knockback, hitstun, launch, lowLaunch,
 *      stun, dir:Vector3, strike, color, sound, pos, reaction:boolean, ignoreInvuln,
 *      unblockable, guardBreak, scale, applyMeleePassives }
 * Retorna o dano causado (número) ou 'blocked' | 'parried' | 'countered'.
 */
// OUTRO LADO: o dano do jogador nos MONSTROS das salas (npcs: zumbis, clones, Alheios) passa pelas melhorias como no
// chefe — as passivas (Fúria, Foco, Mira) e as cartas do KIT do golpe. Antes o npc levava o dano cru (2026-11-14)
export function npcDamage(attacker, dmg, kind, abilityId = null) {
  const m = attacker && attacker.pveMods;
  if (!m || !dmg) return dmg;
  let k = m.dealt[kind] ?? 1;
  if (m.kitDmg) k *= m.kitDmg[kind === 'ability' ? (abilityId || attacker.lastAbilityId) : kind] ?? 1;
  if (m.npcProc) k *= m.npcProc(kind); // Tesoura da Costureira / Chama da Vigília (achados das fases)
  if (m.dealtHook) k *= m.dealtHook({ kind }); // v6.2.0: Contra-Golpe e Vela Apagada também nos monstros
  // v6.3.0 (revisão das melhorias): o CRÍTICO (Golpe Certeiro, Olho Morto, Execução...) também nos monstros das salas —
  // antes só valia no applyHit (chefes e cópias), e a maior parte da tentativa é contra monstros
  if (m.crit > 0 && kind !== 'status' && Math.random() < m.crit) k *= 2;
  if (m.onNpcDealt) m.onNpcDealt(dmg * k, kind); // o DANO da tela do fim conta os monstros; o roubo de vida físico também
  return dmg * k;
}

// FURTIVIDADE: cada carga do buff `veil` desvia um ATAQUE (os vários golpes de um mesmo ataque — um combo de
// várias batidas, uma rajada — contam uma vez só); um ESPECIAL é desviado inteiro e gasta a furtividade toda. Assim
// quem quer usar o especial no furtivo erra o especial, ou bate duas vezes antes e só então usa o especial.
// A Identificação Macabra (Aghata) acha o verdadeiro: não se desvia dela.
function veilEvade(world, attacker, victim, o) {
  if (!attacker || attacker === victim || !victim.findBuff || o.kind === 'status') return false;
  const sp = o.kind === 'special';
  // a ação de quem bate: no combo, cada batida nova tem a sua lista de acertos; fora dele, o número da ação (Fighter.setState)
  const key = attacker.state === 'attack' && attacker.combo ? attacker.combo.hits : attacker.actionNo || null;
  const ev = victim.veilEvaded;
  // o mesmo ataque que já foi desviado: os outros golpes dele também passam direto
  if (ev && ev.by === attacker) {
    if (ev.special && sp && ev.key != null && attacker.actionNo === ev.key) return true;
    if (!ev.special && !sp && ((key && key === ev.key && world.time - ev.at < 1.2) || world.time - ev.at < 0.3)) return true;
  }
  const b = victim.findBuff('veil');
  if (!b || !(b.time > 0) || !(b.dodges > 0)) return false;
  if (hasPassive(attacker, 'macabreId')) return false;
  if (sp) b.dodges = 0;
  else b.dodges -= 1;
  if (b.dodges <= 0) b.time = 0;
  victim.veilEvaded = { by: attacker, key: sp ? attacker.actionNo : key, special: sp, at: world.time };
  const c = victim.chestPos();
  world.fx.burst(c, { count: 18, color: 0x0a0608, kind: 'smoke', speed: 2.4, up: 0.6, life: 0.5, size: 0.5, grow: 1 });
  if (world.audio) world.audio.play('swing', { volume: 0.6, pitch: 0.8 });
  victim.notify(sp ? 'DESVIOU DO ESPECIAL!' : b.dodges > 0 ? `ESQUIVOU! (${b.dodges})` : 'ESQUIVOU!', true);
  if (attacker.notify) attacker.notify('NÃO ACHOU!', true);
  return true;
}

export function applyHit(world, attacker, victim, o) {
  if (!victim || victim.state === 'ko') return 0;
  // Outro Lado: o inimigo ESCONDIDO da sala (o Devorado `lurking`) não é alvo — um especial que mira "o oponente" o
  // acertava e o fazia aparecer: o "Joui cinza parado" do labirinto (dono, 2026-11-14)
  if (victim.lurking) return 0;
  // o DUBLÊ de um bicho (pve/duble.js) só leva habilidade/especial: golpe e tiro comuns já acertam o próprio bicho
  if (victim.standIn && o.kind !== 'ability' && o.kind !== 'special') return 0;
  // dentro da CÁPSULA aberta durante a Presença (pve/sino.js): ninguém o ataca — nem os Homens de Terno
  if (victim.capsuleSafe) return 0;
  // golpe contra o chão (o.otg): acerta quem está CAÍDO, uma vez por queda (não vale na invulnerabilidade de levantar)
  const otg = !!o.otg && victim.state === 'downed' && !victim.otgTaken && victim.invuln <= 0 && victim.visible;
  if (otg) o = { ...o, reaction: false, ignoreInvuln: true };
  if (!o.ignoreInvuln && victim.isInvulnerable()) {
    if (victim.state === 'dodge' && victim.dodge) victim.dodge.threat = true; // a esquiva desviou de algo: gasta a carga
    return 0;
  }

  // FURTIVIDADE (abilities.js veilFighter): o furtivo desvia dos 2 próximos ataques ou de um especial
  if (!o.thorns && (o.kind === 'special' || !o.ignoreInvuln) && veilEvade(world, attacker, victim, o)) return 0;

  // PERCEPÇÃO ANACRÔNICA (Anfitrião): ele já sabe o que vai acontecer — de tempos em tempos desvia sozinho de um golpe
  // (não vale contra especiais nem no meio de uma cena)
  if (!o.ignoreInvuln && o.kind !== 'special' && (victim.chronoCd || 0) <= 0 && hasPassive(victim, 'chronoSense')
    && ['idle', 'walk', 'run', 'charging', 'block', 'attack', 'ranged', 'hitstun'].includes(victim.state)) {
    const P = victim.def.passives.find((p) => p.type === 'chronoSense');
    if (victim.trySubstitution({ free: true, label: P.label || 'PERCEPÇÃO ANACRÔNICA!' })) {
      victim.chronoCd = P.cooldown ?? 15;
      // ele já sabia: o próximo golpe dele (por pouco tempo) vem mais forte
      if (!victim.findBuff('anachronic')) victim.addBuff({ type: 'anachronic', name: P.buffName || 'JÁ SABIA', time: P.window ?? 1.5, duration: P.window ?? 1.5, mult: P.mult ?? 1.2, affects: ['melee', 'ranged', 'ability'] });
      return 0;
    }
  }

  // INSTINTOS BESTIAIS (Quibungo): o bicho sente o tiro vindo e sai da frente (só projétil; com recarga)
  if (!o.ignoreInvuln && o.kind === 'ranged' && !o.grab && hasPassive(victim, 'beastInstinct') && world.time >= (victim.instinctReady || 0)
    && ['idle', 'walk', 'run', 'charging', 'attack'].includes(victim.state)) {
    const P = victim.def.passives.find((p) => p.type === 'beastInstinct');
    if (P && victim.trySubstitution({ free: true, label: 'INSTINTOS BESTIAIS' })) {
      victim.instinctReady = world.time + (P.cooldown ?? 8);
      return 0;
    }
  }

  // DESVIO IMPERTURBÁVEL (Nubi): na janela de calma, o golpe (não especial) é desviado com a Substituição do jogo
  const ce = victim.calmEvade;
  if (ce && world.time <= ce.until && o.kind !== 'special' && !o.ignoreInvuln && !o.grab) {
    victim.calmEvade = null;
    if (victim.trySubstitution({ free: true, label: ce.label })) {
      world.fx.burst(victim.chestPos(), { count: 14, color: 0x0c0a0e, kind: 'smoke', speed: 1.4, life: 0.4, size: 0.4 });
      return 0;
    }
  }

  // ALIANÇA FALSA (Celestine): com a mão estendida, quem a ataca (golpe físico ou habilidade, não especial nem projétil)
  // cai na armadilha — ela escapa e a habilidade devolve pelas costas (abilities.js falseAlliance lê `betrayed`)
  const fa = victim.allianceStance;
  if (fa && fa.active && (o.kind === 'melee' || o.kind === 'ability') && attacker === victim.opponent && !o.grab) {
    fa.active = false;
    fa.betrayed = attacker;
    return 'countered';
  }

  // ANULAR (Gaius): a habilidade que o acerta na janela é desfeita; FORMAÇÃO: o tiro de frente volta na maça
  if (nullifyCounter(world, attacker, victim, o)) return 'countered';
  if (formationDeflect(world, attacker, victim, o)) return 'countered';

  // AMULETO ELÉTRICO carregado (Erin): quem bate de perto leva o choque inteiro e o golpe não entra
  if (amuletCounter(world, attacker, victim, o)) return 'countered';

  // EMBARALHAR (Guizo): o golpe pode acertar uma das cópias ilusórias em vez dele
  if (shuffleDodge(world, attacker, victim, o)) return 'countered';

  // "PODE VIR!" (Dalmo / Colosso): na postura do □, um golpe físico ou habilidade do adversário vindo da frente e de
  // perto é segurado — ele agarra quem bateu e devolve (projéteis e especiais passam)
  const cs = victim.counterStance;
  if (cs && cs.active && (victim.state === 'ranged' || victim.state === 'ability') && (o.kind === 'melee' || o.kind === 'ability') && attacker === victim.opponent
    && Math.hypot(attacker.pos.x - victim.pos.x, attacker.pos.z - victim.pos.z) <= (cs.reach ?? 3.4)
    && Math.abs(angleDiff(victim.yaw, yawTo(victim.pos, attacker.pos))) <= 100 * DEG) {
    victim.arenaRiposte(attacker);
    return 'countered';
  }

  // Postura de contra-ataque (ex.: Joui): anula o golpe físico e revida
  if (o.kind === 'melee' && victim.state === 'attack' && victim.combo.strike && victim.combo.strike.counter && !victim.combo.counterUsed) {
    const w = victim.combo.strike.counter.window;
    if (victim.stateTime >= w[0] && victim.stateTime <= w[1]) {
      victim.triggerCounter(attacker);
      return 'countered';
    }
  }

  let mult = attacker.damageMultiplier(o.kind);
  mult *= weakPointMult(world, attacker, victim, o); // PONTO FRACO (Scanner do Chico): o próximo golpe dele é crítico
  for (const p of attacker.def.passives || []) {
    const P = PASSIVES[p.type];
    if (P && P.damageMod) mult *= P.damageMod({ attacker, victim, kind: o.kind, passive: p, world, o });
  }
  // elemento (ciclo do Diário de Deus): só RITUAIS (habilidades e especiais) têm vantagem/desvantagem,
  // não os golpes físicos nem o ataque principal. O elemento do ritual é o dele (o.element) ou o de quem conjura.
  const ritual = o.kind === 'ability' || o.kind === 'special';
  const element = ritual ? o.element || attacker.def.element : null;
  const E = COMBAT.elements;
  if (ritual) mult *= elementMultiplier(element, victim.def.element, E.advantage, E.disadvantage);
  // a ARMA AMALDIÇOADA leva o elemento do ritual nos golpes físicos (o Xande escolhe o que supera o adversário)
  else if (o.kind === 'melee' || o.kind === 'ranged') {
    const cw = attacker.findBuff && attacker.findBuff('curse');
    if (cw && cw.element) mult *= elementMultiplier(cw.element, victim.def.element, E.advantage, E.disadvantage);
  }
  for (const p of victim.def.passives || []) {
    const P = PASSIVES[p.type];
    if (P && P.damageTakenMod) mult *= P.damageTakenMod({ attacker, victim, kind: o.kind, element, passive: p, world, o });
  }
  // (typeof: takenMult 0 também vale — o ANULAR do Gaius zera o dano das habilidades)
  // VERÍSSIMO (combat/verissimoPowers.js): BRECHA NA GUARDA (o flanco marcado dói mais) e a ORDEM: FLANQUEAR (o próximo
  // golpe físico pelo lado ou pelas costas dobra)
  if (o.kind !== 'special' && o.kind !== 'status') {
    const br = victim.findBuff && victim.findBuff('brecha');
    const ang = (br || attacker.buffs) ? attackAngle(victim, attacker) : 0;
    if (br && ang >= (br.minAngle ?? 50)) mult *= br.flankTaken ?? 1.25;
    const fl = o.kind === 'melee' && attacker.findBuff && (attacker.buffs || []).find((b) => b.flankMult && !b.flankUsed);
    if (fl && ang >= 60) { mult *= fl.flankMult; fl.flankUsed = true; fl.time = Math.min(fl.time, 0.01); attacker.notify('FLANQUEOU!', true); }
  }
  for (const b of victim.buffs || []) if (b.rangedTakenMult && o.kind === 'ranged') mult *= b.rangedTakenMult; // Elmo Sangrento: segura bala
  for (const b of victim.buffs || []) if (typeof b.takenMult === 'number' && (!b.takenKinds || b.takenKinds.includes(o.kind))) mult *= b.takenMult;
  // RESGATANDO no coop (pve/coopRescue.js RESCUE.taken): apanha, mas menos — dá para levantar o amigo no meio da luta
  if (victim.rescue && typeof victim.rescueTaken === 'number') mult *= victim.rescueTaken;
  // fraquezas da forma (Deus da Morte: fogo e Energia)
  const weak = weaknessMult(victim, attacker, o);
  if (weak > 1 && !o.noWeakFx) victim.notify('FRAQUEZA!', true);
  mult *= weak;
  // vantagem do nível Super Difícil (CpuController.attach): a CPU bate mais e aguenta mais, como um chefe
  if (attacker.cpuEdge) mult *= attacker.cpuEdge.dealt ?? 1;
  if (victim.cpuEdge) mult *= victim.cpuEdge.taken ?? 1;
  // OUTRO LADO (PvE): as melhorias da tentativa e da árvore permanente (pve/upgrades.js → computeMods)
  if (attacker.pveMods) {
    mult *= attacker.pveMods.dealt[o.kind] ?? 1;
    if (attacker.pveMods.bossDealt && victim.pveBoss) mult *= 1 + attacker.pveMods.bossDealt; // Olho da Fresta e Caça aos Chefes; o chefe que é criatura: Marionette.hitBy (npcs.js)
    // as cartas do KIT: o golpe que causou (a habilidade pelo id; senão o tiro, o combo ou o especial)
    const kd = attacker.pveMods.kitDmg;
    if (kd) mult *= kd[o.kind === 'ability' ? (o.ability || attacker.lastAbilityId) : o.kind] ?? 1;
    // OUTRO LADO: Golpe Certeiro (habilidade do baú) — chance de dano dobrado (Math.random é a semente no online)
    if (attacker.pveMods.crit > 0 && o.kind !== 'status' && Math.random() < attacker.pveMods.crit) { mult *= 2; o.crit = true; }
    // v6.2.0 (pve/relicFx.js): Contra-Golpe e Vela Apagada — só nos golpes do jogador, não nos efeitos dos achados
    if (attacker.pveMods.dealtHook && !o.relicFx && !o.thorns && victim !== attacker) mult *= attacker.pveMods.dealtHook(o, victim);
  }
  if (victim.pveMods) mult *= victim.pveMods.taken;
  // v6.2.0: Retalho Costurado e Escudo de Sanidade (o golpe amortecido)
  if (victim.pveMods && victim.pveMods.takenHook && attacker !== victim) mult *= victim.pveMods.takenHook(o, attacker, o.damage * mult);
  // BALANCEAMENTO GERAL (config/balance.js): o ajuste fino de cada personagem
  const balA = balanceOf(attacker);
  const balV = balanceOf(victim);
  if (balA && balA.dealt) mult *= balA.dealt;
  if (balV && balV.taken) mult *= balV.taken;
  const attempted = Math.round(o.damage * mult);
  // passivas de peso: quem bate empurra/atordoa mais (Mão Pesada); quem apanha é empurrado menos (Casca Grossa)
  let kbMult = 1;
  let stunBonus = 0;
  for (const p of attacker.def.passives || []) {
    const P = PASSIVES[p.type];
    if (P && P.knockbackMod) kbMult *= P.knockbackMod({ kind: o.kind, passive: p });
    if (P && P.hitstunBonus) stunBonus += P.hitstunBonus({ kind: o.kind, passive: p });
  }
  for (const p of victim.def.passives || []) {
    const P = PASSIVES[p.type];
    if (P && P.knockbackTakenMod) kbMult *= P.knockbackTakenMod({ kind: o.kind, passive: p, o });
  }
  for (const b of victim.buffs || []) if (b.knockbackTakenMult) kbMult *= b.knockbackTakenMult; // ex.: Resistência à Dor (Balu)

  // ---------------- defesa ----------------
  const B = COMBAT.block;
  if (o.dir) src.copy(o.dir).negate().add(victim.pos);
  else src.copy(attacker.pos);
  const facing = Math.abs(angleDiff(victim.yaw, yawTo(victim.pos, src))) <= (B.arc * DEG) / 2;
  if (victim.isGuarding() && facing && !o.unblockable && o.kind !== 'special') {
    // BRECHA NA GUARDA (Veríssimo): golpe que entra pelo flanco marcado quebra a defesa
    const brG = victim.findBuff && victim.findBuff('brecha');
    if (brG && (o.kind === 'melee' || o.kind === 'ability') && attackAngle(victim, attacker) >= (brG.minAngle ?? 50) - 15 && !o.guardBreak) {
      o = { ...o, guardBreak: true };
      victim.notify('GUARDA ABERTA', true);
    }
    if (o.guardCrush && !o.guardBreak) victim.guard -= o.guardCrush; // golpe forte: gasta muito da defesa
    if (o.guardBreak) {
      victim.guardBreak(); // golpe que quebra a defesa: dano cheio a seguir
    } else {
      const pb = (victim.def.defense && victim.def.defense.perfectBlock) || B.perfect;
      // um estado ativo pode alargar a janela (ex.: a Afinidade com Precognição do Gal vê o golpe antes de ele vir)
      const pbWin = Math.max(pb ? pb.window : 0, ...(victim.buffs || []).map((b) => b.perfectBlockWindow || 0));
      if (pb && !victim.guardMoving && world.inputTime - victim.blockPressTime <= pbWin) {
        // Bloqueio Perfeito: nega o dano e abre janela de contra-ataque
        const p = victim.chestPos();
        world.fx.play('FX_PERFECT_BLOCK', p, { color: victim.def.energyColor, yaw: victim.yaw });
        world.audio.play('perfectBlock', { pos: victim.pos });
        world.hitstop(0.12);
        victim.notify('BLOQUEIO PERFEITO!', true);
        // golpe físico: o atacante fica aberto; projétil: só é anulado
        if (o.kind === 'melee') attacker.stun(Math.max(pb.counterStun, ...(victim.buffs || []).map((b) => b.perfectCounterStun || 0)), 'stagger'); // Sentir Através (Kaiser): fica aberto mais tempo
        if (o.kind === 'melee') cursedShieldBite(world, victim, attacker, 1.5);
        victim.setState('idle'); // livre para contra-atacar na hora
        world.onParry && world.onParry(victim, attacker);
        blockPassives(world, attacker, victim, o);
        return 'parried';
      }
      let chip = o.kind === 'melee' ? B.meleeChip : B.rangedChip;
      let guardMod = 1;
      for (const p of victim.def.passives || []) {
        const P = PASSIVES[p.type];
        if (P && P.blockChipMod) chip *= P.blockChipMod({ passive: p });
        if (P && P.guardDamageMod) guardMod *= P.guardDamageMod({ passive: p });
      }
      const dealt = victim.takeDamage(Math.round(attempted * chip));
      // golpe forte (guardCrush) já gastou a defesa: não soma o desgaste normal
      if (victim.state !== 'ko') victim.onBlockedHit(o.guardCrush ? 0 : attempted * guardMod, attacker);
      // bloqueio pesado: quem tem animação própria finca os pés e absorve o impacto com o corpo
      if (victim.state === 'block' && (o.guardCrush || attempted >= 40) && victim.heavyBlockReact) victim.heavyBlockReact(attacker);
      world.hitstop(COMBAT.hitstop * 0.6);
      rumble(victim, world, 'block'); // vibração do controle (input/rumble.js)
      if (o.kind === 'melee') runMeleePassives(world, attacker, victim, o, dealt, attempted);
      if (o.kind === 'melee') cursedShieldBite(world, victim, attacker);
      world.onHit && world.onHit(attacker, victim, dealt, { ...o, blocked: true });
      blockPassives(world, attacker, victim, o);
      return 'blocked';
    }
  }

  // quem vem no dash longo e toma um golpe pesado (quebra/gasta defesa) ou um agarrão cai no chão
  if (victim.state === 'dashing' && victim.dash && victim.dash.kind === 'long' && (o.guardBreak || o.guardCrush || o.grab)) {
    o = { ...o, launch: true, lowLaunch: true, knockback: Math.max(o.knockback || 0, 4), hitstun: 1.0 };
    victim.notify('DASH INTERROMPIDO', true);
  }
  let incoming = Math.round(attempted * comboScale(victim, o));
  // escudo (ex.: Tela de Ruído): absorve dano de impacto, corte e projétil até acabar
  const shield = (victim.buffs || []).find((b) => b.shield > 0 && (!b.shieldKinds || b.shieldKinds.includes(o.kind)));
  if (shield && incoming > 0) {
    const absorbed = Math.min(shield.shield, incoming);
    shield.shield -= absorbed;
    incoming -= absorbed;
    world.fx.burst(victim.chestPos(), { count: 10, color: shield.color ?? 0x7ad0ff, speed: 3, life: 0.25, size: 0.18 });
    if (shield.shield <= 0) { shield.time = 0; victim.notify('TELA ROMPIDA', true); }
  }
  const dealt = victim.takeDamage(incoming);
  if (attacker.pveMods && attacker.pveMods.onDealt && dealt > 0) attacker.pveMods.onDealt(dealt, o.kind, victim, o); // roubo de vida (PvE)
  if (victim.pveMods && victim.pveMods.onTaken && dealt > 0 && attacker !== victim) victim.pveMods.onTaken(dealt, o.kind, attacker, o); // Pele de Espinhos (PvE)
  if (!victim.comboHits) victim.comboStart = world.time; // começo do combo (para o limite de combo)
  victim.comboHits = (victim.comboHits || 0) + 1;
  victim.comboDamage = (victim.comboDamage || 0) + dealt;

  // limite de lançamentos por combo: o próximo vira empurrão
  let launch = !!o.launch;
  let knockback = (o.knockback ?? 2) * kbMult;
  if (launch && !o.juggle && !o.high && (victim.comboLaunches || 0) >= COMBAT.maxLaunchesPerCombo && victim.state !== 'idle') {
    launch = false;
    knockback = Math.max(knockback, 6);
  }
  // JAQUETA DE VERÍSSIMO (passiva): o primeiro golpe que o derrubaria em cada round não derruba — ele recua de pé
  if (launch && o.kind !== 'special' && !o.grab && !victim.jacketUsed && hasPassive(victim, 'verissimoJacket') && victim.state !== 'ko') {
    victim.jacketUsed = true;
    launch = false;
    knockback = Math.min(knockback, 2.5);
    o = { ...o, hitstun: 0.3 };
    world.fx.flash(victim.chestPos(), { color: 0xc89060, size: 2.4, life: 0.18 });
    victim.notify('JAQUETA DE VERÍSSIMO', true);
    const pr = victim.rig && victim.rig.props && victim.rig.props.jacket;
    if (pr && !pr.visible) { victim.rig.showProp('jacket', true); world.after(2.5, () => { if (!victim.findBuff('awakened')) victim.rig.showProp('jacket', false); }); }
  }
  // super armadura (Transcender): aguenta o golpe sem reagir
  let reaction = o.reaction !== false;
  if (reaction && victim.armorHits > 0 && o.kind !== 'special' && !o.grab && victim.state !== 'ko') {
    victim.armorHits--;
    reaction = false;
    world.fx.flash(victim.chestPos(), { color: victim.def.energyColor, size: 2.5, life: 0.15 });
    victim.notify('AGUENTOU!', true);
  }

  // victim.noFlinch: não reage a golpe nenhum (a Degolificada: a IA dela controla o corpo; ela se defende com o cabelo)
  if (reaction && victim.noFlinch) reaction = false;
  // VETERANO (Gaius): com pouca vida, não recua (gaiusPowers.js)
  if (reaction && veteranHolds(victim, o, launch)) reaction = false;
  // firmeza de chefe (def.poise): depois de N golpes seguidos no mesmo combo, para de reagir (não fica preso em combo)
  if (reaction && victim.def.poise && victim.comboHits > victim.def.poise.hits && !o.grab && o.kind !== 'special') {
    reaction = false;
    if (victim.comboHits === victim.def.poise.hits + 1) { victim.notify('INABALÁVEL', true); world.fx.play('FX_BLOCK', victim.chestPos(), { color: 0x6a6670 }); }
  }
  // LIMITE DE COMBO (todos): combo longo demais não segura mais — quem apanha escapa, invulnerável por um instante
  const CB = COMBAT.comboBreak;
  if (reaction && CB && !o.grab && o.kind !== 'special' && victim.state !== 'ko' && victim.health > 0
    && (victim.comboHits > CB.hits || world.time - (victim.comboStart ?? world.time) > CB.time)) {
    reaction = false;
    victim.invuln = Math.max(victim.invuln || 0, CB.iframes);
    if ((victim.state === 'hitstun' || victim.state === 'stun') && victim.onGround) { victim.launched = false; victim.setState('idle'); }
    victim.comboHits = 0;
    victim.comboLaunches = 0;
    world.fx.ring(victim.chestPos(), { color: 0xffffff, radius: 1.4, life: 0.3 });
    victim.notify('ESCAPOU DO COMBO', true);
  }
  // resistência DURANTE golpes pesados (victim.superArmor): um golpe pequeno não cancela um golpe pesado já avançado.
  // Golpes fortes, lançamentos, agarrões, quebras de defesa e especiais continuam interrompendo.
  const sa = victim.superArmor;
  if (reaction && sa && sa.hits > 0 && world.time >= sa.from && world.time <= sa.to && o.kind !== 'special' && !o.grab && !o.guardBreak && !launch && incoming <= sa.max) {
    sa.hits--;
    reaction = false;
    world.fx.play('FX_BLOCK', victim.chestPos(), { color: 0xd8c8a8 });
    victim.notify('AGUENTOU!', true);
  }

  const dir = o.dir ? tmp.copy(o.dir).setY(0).normalize() : tmp.subVectors(victim.pos, attacker.pos).setY(0).normalize();
  if (reaction) {
    victim.react({
      dir,
      knockback,
      hitstun: (o.hitstun ?? (launch ? COMBAT.launchHitstun : o.launch ? 0.55 : COMBAT.hitstun)) + stunBonus,
      launch,
      lowLaunch: !!o.lowLaunch,
      high: !!o.high,
      spike: !!o.spike,
      stun: o.stun,
    });
    if (launch && !o.juggle) victim.comboLaunches = (victim.comboLaunches || 0) + 1;
  }

  const p = o.pos || victim.chestPos();
  const color = o.color ?? attacker.def.energyColor;
  const scale = o.scale ?? (launch ? 1.5 : 1);
  world.fx.play(launch || scale >= 1.5 ? 'FX_HIT_HEAVY' : 'FX_HIT_SMALL', p, { color, scale });
  if (o.strike && o.strike.impactFx === 'smash') world.fx.play('FX_DUST', victim.pos, { scale: Math.min(1.6, scale) });
  // SANGUE NOS FERIMENTOS (fx/woundBlood.js; Opções → SANGUE): respingo para o lado do golpe; golpe forte deixa pingando.
  // def.noBlood: quem não sangra (fica para corpos sem sangue). Dano 70 ≈ golpe médio; 300+ ≈ especial.
  if (dealt > 0 && world.fx.wounds && !victim.def.noBlood) {
    const bdir = o.dir ? woundDir.copy(o.dir).setY(0).normalize() : woundDir.subVectors(victim.pos, attacker.pos).setY(0).normalize();
    const power = Math.min(2.5, 0.35 + dealt / 90 + (launch ? 0.5 : 0));
    world.fx.wounds.hit(p, bdir, power);
    if (dealt >= 90 || launch) {
      // o ferimento fica do lado do golpe (fora do corpo, senão as gotas caem por dentro do modelo)
      const ox = -bdir.x * 0.3, oz = -bdir.z * 0.3, oy = Math.max(-0.4, Math.min(0.5, p.y - victim.chestPos(woundAt).y));
      world.fx.wounds.drip(() => (victim.state === 'ko' || !victim.visible ? null : victim.chestPos(woundAt).add(woundOff.set(ox, oy, oz))), 0.8 + Math.min(1.6, dealt / 200));
    }
  }
  // o ELEMENTO no impacto (pedido de 2026-10-26: "energia deveria ter raios e eletricidade em volta"): rituais e tiros de
  // Energia, e golpes com a arma amaldiçoada de Energia, soltam arcos elétricos em volta do corpo de quem apanha
  const curseEl = (o.kind === 'melee' || o.kind === 'ranged') && attacker.findBuff && attacker.findBuff('curse');
  const hitElement = o.element || (curseEl && curseEl.element) || ((o.kind === 'ability' || o.kind === 'special') ? attacker.def.element : null);
  if (hitElement === 'energia') energyHitFx(world, victim, o.color ?? 0xc89aff, scale);
  if (otg) {
    victim.otgTaken = true;
    world.fx.play('FX_GROUND_SMASH', victim.pos, { scale: 0.9 });
    victim.notify('NO CHÃO!', true);
  }
  if (attacker.buffMultiplierActive(o.kind)) world.fx.play('FX_ENERGY', p);
  world.audio.play(o.sound || 'impact', { volume: launch ? 1.1 : 0.9, pos: victim.pos });
  world.hitstop(hitstopFor({ ...o, launch }, dealt));
  world.cameraRig.shake(launch ? 0.35 : 0.15, 0.2);
  rumbleHit(world, attacker, victim, dealt, o, launch); // vibração do controle pelo peso do golpe (input/rumble.js)

  if (o.kind === 'melee' || o.applyMeleePassives) runMeleePassives(world, attacker, victim, o, dealt, attempted);

  // arma amaldiçoada (Aghata): golpes físicos e a faca arremessada abrem sangramento
  // (por elemento — abilities.js CURSE_ELEMENTS): Sangue sangra; Morte apodrece (dano contínuo) e deixa lento um
  // instante; Conhecimento drena a sanidade; Energia às vezes descarrega um choque extra
  const curse = attacker.findBuff && attacker.findBuff('curse');
  if (curse && (o.kind === 'melee' || o.kind === 'ranged') && victim.state !== 'ko') {
    if (curse.bleed) victim.applyBleed(curse.bleed, attacker);
    if (curse.slow && victim.addBuff) {
      const sb = victim.findBuff('curseSlow');
      if (sb) sb.time = curse.slow.time;
      else victim.addBuff({ type: 'curseSlow', name: 'APODRECENDO', time: curse.slow.time, duration: curse.slow.time, speedMult: curse.slow.mult });
    }
    if (curse.drain && victim.energy !== undefined) {
      victim.energy = Math.max(0, victim.energy - curse.drain);
      world.fx.burst(victim.chestPos(), { count: 4, color: 0xf2c230, speed: 1.2, up: 1, life: 0.4, size: 0.08 });
    }
    if (curse.shock && Math.random() < curse.shock.chance) {
      const n = victim.takeDamage(curse.shock.damage);
      world.fx.burst(victim.chestPos(), { count: 14, color: 0xc89aff, speed: 4, life: 0.25, size: 0.08 });
      world.audio.play('chargeHum', { volume: 0.7, pitch: 2 });
      world.onHit && world.onHit(attacker, victim, n, { kind: 'ability', ability: 'choque' });
    }
  }
  // golpe que corta fundo (ex.: machado do Mutilador) e estados que fazem sangrar (máscara do Aguiar)
  if (o.kind === 'melee' && victim.state !== 'ko' && o.strike && o.strike.bleed) victim.applyBleed(o.strike.bleed, attacker);
  // FOGO EM GERAL (Franco, cânone: o bônus de aliado que deixa o alvo "Em chamas" com a Guitarra Lança-Chamas): os golpes
  // de perto acendem o alvo (QUEIMANDO por alguns segundos)
  if (o.kind === 'melee' && victim.state !== 'ko' && attacker && attacker.def && attacker.world) {
    const fire = (attacker.def.passives || []).find((x) => x.type === 'fogoEmGeral');
    if (fire) igniteFighter(attacker.world, attacker, victim, fire.burn);
  }
  // buff.meleeBleed: máscara do Mutilador (TODO golpe do machado sangra — corpo a corpo e o machado na corda) e o Tomado
  // pelo Ódio do Joui (os poderes da máscara)
  if ((o.kind === 'melee' || o.kind === 'ranged') && victim.state !== 'ko') {
    const mb = (attacker.buffs || []).find((b) => b.meleeBleed);
    if (mb) victim.applyBleed(mb.meleeBleed, attacker);
  }
  // Vínculo de Sangue (Juan): parte do dano que ele recebe é replicada no alvo marcado pelo outro símbolo
  const link = victim.findBuff && victim.findBuff('bloodLink');
  if (link && dealt > 0 && link.target && link.target.state !== 'ko') {
    const back = Math.round(dealt * link.ratio);
    if (back > 0) {
      link.target.takeDamage(back);
      world.fx.tracer(victim.chestPos(), link.target.chestPos(), { color: 0xc01828, life: 0.15, width: 0.04 });
      world.fx.burst(link.target.chestPos(), { count: 8, color: 0x9a0010, speed: 2, life: 0.4, size: 0.14, gravity: 6 });
    }
  }
  // VAMPIRISMO (Alvira): quem marcou o alvo bebe parte de todo dano que causa nele
  const vamp = victim.findBuff && victim.findBuff('vampirismo');
  if (vamp && dealt > 0 && attacker && vamp.owner === attacker && attacker.state !== 'ko') {
    const heal = Math.round(dealt * vamp.ratio);
    if (heal > 0) {
      attacker.health = Math.min(attacker.maxHealth, attacker.health + heal);
      if (world.fx && Math.random() < 0.6) world.fx.tracer(victim.chestPos(), attacker.chestPos(), { color: vamp.color ?? 0xa01018, life: 0.18, width: 0.03 });
    }
  }
  // REAÇÃO (Luciano, cânone de Desconjuração): segurando o aparelho eletrônico e concentrado no símbolo, metade do dano
  // volta para quem bateu como Energia caótica; a outra metade vai para a mente (o corpo leva a metade — takenMult no
  // buff — e a sanidade, que é a barra de energia, paga o resto)
  const react = victim.findBuff && victim.findBuff('reacao');
  if (react && dealt > 0 && attacker && attacker !== victim && attacker.state !== 'ko' && !o.reflected) {
    const back = Math.round(dealt * (react.reflect ?? 1));
    if (back > 0) {
      applyHit(world, victim, attacker, { kind: 'ability', damage: back, element: 'energia', knockback: 0.6, hitstun: 0.2, reflected: true, color: react.color, impactScale: 0.9 });
      world.fx.tracer(victim.chestPos(), attacker.chestPos(), { color: react.color ?? 0xa865ff, life: 0.18, width: 0.05 });
    }
    if (react.mindCost && victim.energy != null) victim.energy = Math.max(0, victim.energy - Math.round(dealt * react.mindCost));
  }
  // passivas de quem apanha (ex.: Amuleto Elétrico)
  for (const p of victim.def.passives || []) {
    const P = PASSIVES[p.type];
    if (P && P.onHitTaken) P.onHitTaken({ attacker, victim, kind: o.kind, dealt, passive: p, world, o, applyHit: (a, v, hit) => applyHit(world, a, v, hit) });
  }
  // passivas de quem BATE, a cada acerto que tira vida (ex.: Caótica da Amalia)
  for (const p of (attacker && attacker.def && attacker.def.passives) || []) {
    const P = PASSIVES[p.type];
    if (P && P.onHitDealt && dealt > 0) P.onHitDealt({ attacker, victim, kind: o.kind, dealt, passive: p, world, o });
  }
  // Arma de Sangue (Arthur): a lâmina do próprio sangue faz o alvo sangrar
  const blade = attacker.findBuff && attacker.findBuff('bloodBlade');
  if (blade && o.kind === 'melee' && victim.state !== 'ko') victim.applyBleed(blade.bleed, attacker);

  // ECO ESPIRAL "Eco Dolor" (Dante — Olhos Abertos): o vulto do alvo repete cada golpe do Dante (danteAbilities.js)
  const eco = victim.findBuff && victim.findBuff('ecoDolor');
  if (eco && eco.owner === attacker && !o.echo && dealt > 0 && victim.state !== 'ko') eco.queue(dealt, o);

  world.onHit && world.onHit(attacker, victim, dealt, o);
  return dealt;
}

// arcos elétricos em volta do corpo (Energia): 3–5 raios curtos entre pontos aleatórios em volta do peito, faíscas e um
// anel rápido; o estalo só de vez em quando (golpes rápidos não viram um zumbido contínuo)
function energyHitFx(world, victim, color, scale = 1) {
  const c = victim.chestPos();
  const R = 0.45 + 0.15 * scale;
  const pt = () => c.clone().add({ x: (Math.random() - 0.5) * R * 2, y: (Math.random() - 0.4) * R * 2.2, z: (Math.random() - 0.5) * R * 2 });
  const n = 5 + Math.round(Math.min(3, scale * 1.5));
  // cada raio é um zigue-zague de segmentos GROSSOS (fx.lightning é linha de 1 px e some à distância da câmera)
  for (let i = 0; i < n; i++) {
    const a0 = pt();
    const b0 = pt();
    const life = 0.14 + Math.random() * 0.08;
    let prev = a0;
    for (let s = 1; s <= 5; s++) {
      const q = a0.clone().lerp(b0, s / 5);
      if (s < 5) q.add({ x: (Math.random() - 0.5) * 0.22, y: (Math.random() - 0.5) * 0.22, z: (Math.random() - 0.5) * 0.22 });
      world.fx.tracer(prev, q, { color: i % 2 ? 0xf4ecff : color, life, width: i % 2 ? 0.03 : 0.05 });
      prev = q;
    }
  }
  world.fx.flash(c, { color, size: 1.1 * scale, life: 0.12 });
  world.fx.burst(c, { count: 16, color: 0xf4ecff, speed: 5, life: 0.25, size: 0.08, gravity: 4 });
  world.fx.ring(c, { color, radius: 0.9 * scale, life: 0.18, vertical: true, yaw: Math.random() * Math.PI, inner: 0.88, opacity: 0.7 });
  if (Math.random() < 0.5) world.audio.play('chargeHum', { volume: 0.35, pitch: 2.2 });
}

// DEFESA (A Vigília): quem defendeu ganha (onBlock — a Leitura de Combate da Zuri) e quem teve o golpe defendido ou
// aparado também (onBlocked — o Ímpeto da Eileen: falhou, junta força)
function blockPassives(world, attacker, victim, o) {
  if (o.kind === 'status') return;
  for (const p of victim.def.passives || []) PASSIVES[p.type]?.onBlock?.({ victim, attacker, o, passive: p, world });
  for (const p of (attacker && attacker.def && attacker.def.passives) || []) PASSIVES[p.type]?.onBlocked?.({ attacker, victim, o, passive: p, world });
}

function runMeleePassives(world, attacker, victim, o, dealt, attempted) {
  // também as passivas de um estado ativo (buff.passives — ex.: a Técnica Secreta do despertar do Joui)
  const fromBuffs = (attacker.buffs || []).flatMap((b) => b.passives || []);
  for (const passive of [...(attacker.def.passives || []), ...fromBuffs]) {
    const P = PASSIVES[passive.type];
    if (P && P.onMeleeHit && !(o.strike && o.strike.noPassive)) {
      P.onMeleeHit({ attacker, victim, strike: o.strike || { damage: attempted }, dealt, attempted, passive, world });
    }
  }
}

// (antes em guizoAbilities.js: importá-lo de lá fechava o ciclo damage → guizoAbilities → abilities → beasts → npcs →
// damage, e a galeria quebrava com "Cannot access 'BloodZombie' before initialization")
// EMBARALHAR (lido em damage.js): um golpe que ia acertar o Guizo pega numa cópia — ela se desfaz e o dano some
function shuffleDodge(world, attacker, victim, o) {
  const b = victim.findBuff && victim.findBuff('shuffle');
  if (!b || o.kind === 'special' || o.ignoreInvuln || !['melee', 'ranged', 'ability'].includes(o.kind)) return false;
  const alive = b.copies.filter((c) => c.alive);
  if (!alive.length) return false;
  if (Math.random() > b.perCopy * alive.length) return false;
  // a cópia mais perto de quem bateu leva o golpe
  alive.sort((x, y) => distXZ(x.pos, attacker.pos) - distXZ(y.pos, attacker.pos));
  alive[0].shatter(0xd8c070);
  victim.notify('ERA UMA CÓPIA!', true);
  if (attacker.notify) attacker.notify('ERA UMA CÓPIA!');
  return true;
}

// ESCUDO AMALDIÇOADO (Xande, 2026-11-20 — dono: "ao ele usar o amaldiçoar arma, deveria amaldiçoar o skate dele também,
// porque ele arremessa e usa de escudo"): com a arma amaldiçoada, quem bate na defesa dele (o skate erguido) leva o
// elemento de volta — um pouco de dano e o efeito da maldição (sangra, apodrece, perde sanidade ou toma choque).
// def.curseShield = dano devolvido; o bloqueio perfeito devolve mais (mult).
function cursedShieldBite(world, victim, attacker, mult = 1) {
  const D = victim.def.curseShield;
  if (!D || !attacker || attacker.state === 'ko' || !attacker.takeDamage) return;
  const curse = victim.findBuff && victim.findBuff('curse');
  if (!curse) return;
  const n = attacker.takeDamage(Math.round(D * mult));
  if (curse.bleed && attacker.applyBleed) attacker.applyBleed({ dps: curse.bleed.dps, duration: curse.bleed.duration * 0.6 }, victim);
  if (curse.slow && attacker.addBuff && !attacker.findBuff('curseSlow')) attacker.addBuff({ type: 'curseSlow', name: 'APODRECENDO', time: curse.slow.time, duration: curse.slow.time, speedMult: curse.slow.mult });
  if (curse.drain && attacker.energy !== undefined) attacker.energy = Math.max(0, attacker.energy - curse.drain * 0.6);
  const color = { sangue: 0xc0141c, morte: 0x3a3a3a, conhecimento: 0xf2c230, energia: 0xc89aff }[curse.element] ?? 0xffffff;
  world.fx.burst(attacker.chestPos(), { count: 10, color, speed: 3, life: 0.3, size: 0.09 });
  if (curse.element === 'energia') world.audio.play('chargeHum', { volume: 0.6, pitch: 2 });
  world.onHit && world.onHit(victim, attacker, n, { kind: 'ability', ability: 'escudoAmaldicoado' });
}

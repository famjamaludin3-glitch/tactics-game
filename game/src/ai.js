// Enemy AI, three tiers. Recruit chases the nearest foe; Veteran picks the weakest
// and spends abilities; Warlord kites, uses terrain, and hunts healers and mages first.
import { TERRAIN, T_EMBER } from './config.js';
import { terrainAt } from './maps.js';
import { manhattan, reachableTiles, attackTiles, unitAt, hitChance, damagePreview, resolveAttack, resolveAbility } from './combat.js';

function foes(units, side) { return units.filter((u) => u.alive && u.side !== side); }

function targetValue(aiLevel, foe) {
  let v = 100 - foe.hp; // weaker first
  if (foe.classKey === 'cleric') v += 40;
  if (foe.classKey === 'embermage') v += 25;
  if (foe.classKey === 'ranger') v += 10;
  if (aiLevel === 'warlord') {
    if (foe.classKey === 'cleric') v += 20;
    v += foe.dmg * 2;
  }
  return v;
}

/** Score a destination tile for this unit: reach a good target, hold good ground. */
function tileScore(unit, tx, ty, map, units, aiLevel) {
  let score = 0;
  const t = terrainAt(map, tx, ty);
  if (t === T_EMBER) score -= aiLevel === 'recruit' ? 0 : 30;
  score += TERRAIN[t].evade * 0.5 + TERRAIN[t].defense * 4;
  let best = null;
  for (const foe of foes(units, unit.side)) {
    const d = manhattan(tx, ty, foe.x, foe.y);
    if (d >= unit.minRange && d <= unit.range) {
      const v = targetValue(aiLevel, foe) + hitChance(unit, foe, map) / 4;
      if (best === null || v > best.v) best = { foe, v };
    } else {
      score -= d * (aiLevel === 'recruit' ? 2 : 3);
    }
  }
  if (best) score += 200 + best.v;
  return { score, best };
}

/**
 * Run one enemy unit's turn. Returns the action log lines for the feed.
 * The AI plans in the open: it moves, then attacks or uses its ability.
 * `onKill` is called with each log whose attack slew its target.
 */
export function runEnemyUnit(unit, map, units, rng, aiLevel, onKill = null) {
  const logs = [];
  const note = (entries) => {
    for (const e of entries) {
      logs.push(e);
      if (onKill && e.killed) onKill(e);
    }
  };
  if (!unit.alive) return logs;
  const reach = reachableTiles(unit, map, units);
  let bestTile = { x: unit.x, y: unit.y };
  let bestScore = -Infinity;
  let bestTarget = null;
  for (const tile of reach) {
    const { score, best } = tileScore(unit, tile.x, tile.y, map, units, aiLevel);
    if (score > bestScore) { bestScore = score; bestTile = tile; bestTarget = best; }
  }
  if (bestTile.x !== unit.x || bestTile.y !== unit.y) {
    unit.x = bestTile.x;
    unit.y = bestTile.y;
    unit.moved = true;
    logs.push({ text: `${unit.name} moves to (${unit.x + 1}, ${unit.y + 1}).`, kind: 'move' });
  }

  // Ability first when it clearly pays (Veteran+).
  if (aiLevel !== 'recruit' && unit.ability.cd === 0) {
    const ab = unit.ability;
    if (ab.id === 'burst' || ab.id === 'slam' || ab.id === 'volley' || ab.id === 'siphon') {
      const targets = foes(units, unit.side).filter((f) => manhattan(unit.x, unit.y, f.x, f.y) <= unit.range || ab.id === 'slam');
      if (targets.length > 0) {
        const foe = targets.sort((a, b) => targetValue(aiLevel, b) - targetValue(aiLevel, a))[0];
        if (ab.id === 'slam') {
          const adjacent = foes(units, unit.side).filter((f) => manhattan(unit.x, unit.y, f.x, f.y) === 1);
          if (adjacent.length >= 2) {
            note(resolveAbility(unit, { x: unit.x, y: unit.y }, map, units, rng));
            unit.acted = true;
            return logs;
          }
        } else {
          note(resolveAbility(unit, { x: foe.x, y: foe.y }, map, units, rng));
          unit.acted = true;
          return logs;
        }
      }
    } else if (ab.id === 'frenzy' || ab.id === 'ambush') {
      const near = foes(units, unit.side).some((f) => manhattan(unit.x, unit.y, f.x, f.y) <= unit.range + 1);
      if (near) {
        logs.push(...resolveAbility(unit, { x: unit.x, y: unit.y }, map, units, rng));
      }
    }
  }

  // Plain attack: the best target in range.
  const inRange = foes(units, unit.side)
    .filter((f) => manhattan(unit.x, unit.y, f.x, f.y) >= unit.minRange && manhattan(unit.x, unit.y, f.x, f.y) <= unit.range)
    .sort((a, b) => {
      const va = targetValue(aiLevel, a) + hitChance(unit, a, map) / 4 - damagePreview(unit, a, map).dmg;
      const vb = targetValue(aiLevel, b) + hitChance(unit, b, map) / 4 - damagePreview(unit, b, map).dmg;
      return vb - va;
    });
  if (inRange.length > 0) {
    const foe = inRange[0];
    const log = resolveAttack(unit, foe, map, rng);
    logs.push(log);
    if (onKill && log.killed) onKill(log);
    unit.acted = true;
  }
  return logs;
}

/** Run the whole enemy phase, one unit at a time, in spawn order. */
export function runEnemyPhase(map, units, rng, aiLevel, onKill = null) {
  const logs = [];
  for (const u of units.filter((x) => x.side === 'enemy' && x.alive)) {
    logs.push(...runEnemyUnit(u, map, units, rng, aiLevel, onKill));
  }
  return logs;
}

/**
 * Autopilot for the player side (used by screenshot scenes): a simple greedy
 * player that moves toward the nearest foe and attacks when it can.
 */
export function runPlayerAutopilot(map, units, rng, onKill = null) {
  const logs = [];
  const note = (log) => {
    logs.push(log);
    if (onKill && log.killed) onKill(log);
  };
  for (const u of units.filter((x) => x.side === 'player' && x.alive)) {
    const reach = reachableTiles(u, map, units);
    let bestTile = { x: u.x, y: u.y };
    let bestScore = -Infinity;
    for (const tile of reach) {
      const { score } = tileScore(u, tile.x, tile.y, map, units, 'veteran');
      if (score > bestScore) { bestScore = score; bestTile = tile; }
    }
    if (bestTile.x !== u.x || bestTile.y !== u.y) { u.x = bestTile.x; u.y = bestTile.y; u.moved = true; }
    const targets = foes(units, u.side)
      .filter((f) => manhattan(u.x, u.y, f.x, f.y) >= u.minRange && manhattan(u.x, u.y, f.x, f.y) <= u.range)
      .sort((a, b) => targetValue('veteran', b) - targetValue('veteran', a));
    if (targets.length > 0) {
      // Clerics heal the most wounded ally instead of attacking.
      if (u.classKey === 'cleric') {
        const wounded = units.filter((a) => a.side === 'player' && a.alive && a.hp < a.maxHp && manhattan(u.x, u.y, a.x, a.y) <= u.range)
          .sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
        if (wounded) {
          const healed = Math.min(u.heal, wounded.maxHp - wounded.hp);
          wounded.hp += healed;
          logs.push({ text: `${u.name} heals ${wounded.name} for ${healed}.`, kind: 'heal' });
          u.acted = true;
          continue;
        }
      }
      const log = resolveAttack(u, targets[0], map, rng);
      note(log);
      u.acted = true;
    }
  }
  return logs;
}

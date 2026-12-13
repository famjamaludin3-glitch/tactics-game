// Unit factory, leveling and per-unit state.
import { CLASSES, ENEMY_CLASSES, XP_PER_LEVEL } from './config.js';

let nextId = 1;

/** Build a unit from a class key. side: 'player' | 'enemy'. */
export function makeUnit(classKey, side, x, y, opts = {}) {
  const def = side === 'player' ? CLASSES[classKey] : ENEMY_CLASSES[classKey];
  const hpMul = opts.hpMul ?? 1;
  const dmgMul = opts.dmgMul ?? 1;
  const maxHp = Math.max(1, Math.round(def.hp * hpMul));
  return {
    id: nextId++,
    classKey,
    name: opts.name ?? def.name,
    side,
    x, y,
    maxHp,
    hp: maxHp,
    move: def.move,
    range: def.range,
    minRange: def.minRange,
    dmg: Math.max(1, Math.round(def.dmg * dmgMul)),
    def: def.def,
    hit: def.hit,
    heal: def.heal ?? 0,
    color: def.color,
    dark: def.dark,
    icon: def.icon,
    silhouette: def.silhouette,
    ability: { ...def.ability, cd: 0 },
    level: 1,
    xp: 0,
    moved: false,
    acted: false,
    bulwark: false,
    riposte: false,
    ambush: false,
    frenzy: false,
    alive: true,
  };
}

/** Award XP; returns true when the unit levels up. */
export function awardXp(unit, amount) {
  if (!unit.alive) return false;
  unit.xp += amount;
  if (unit.xp >= XP_PER_LEVEL * unit.level) {
    unit.xp -= XP_PER_LEVEL * unit.level;
    unit.level += 1;
    unit.maxHp += 4;
    unit.hp = Math.min(unit.maxHp, unit.hp + 4);
    unit.dmg += 1;
    return true;
  }
  return false;
}

/** Apply a shop upgrade to every living player unit. */
export function applyShopUpgrade(units, itemId) {
  for (const u of units) {
    if (u.side !== 'player') continue;
    if (itemId === 'hp') { u.maxHp += 6; u.hp += 6; }
    if (itemId === 'dmg') u.dmg += 2;
    if (itemId === 'boots') u.move += 1;
    if (itemId === 'ward') u.def += 1;
    if (itemId === 'focus') u.hit += 6;
  }
}

/** Reset the per-turn flags at the start of a side's phase. */
export function resetPhase(units, side) {
  for (const u of units) {
    if (u.side !== side || !u.alive) continue;
    u.moved = false;
    u.acted = false;
    u.bulwark = false;
    u.riposte = false;
    u.frenzy = false;
    if (u.ability.cd > 0) u.ability.cd -= 1;
  }
}

export function resetIds() { nextId = 1; }

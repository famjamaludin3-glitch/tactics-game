// Combat: movement reach, hit chance, damage, abilities and their feedback.
// Every number the player sees (preview, hit %, "why it missed") comes from here.
import { TERRAIN, T_EMBER, T_FORT, COLS, ROWS } from './config.js';
import { terrainAt } from './maps.js';

export function manhattan(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) ?? null;
}

export function inRange(attacker, tx, ty) {
  const d = manhattan(attacker.x, attacker.y, tx, ty);
  return d >= attacker.minRange && d <= attacker.range;
}

/** Breadth-first reachable tiles for a unit, given terrain cost and occupancy. */
export function reachableTiles(unit, map, units) {
  const start = { x: unit.x, y: unit.y, cost: 0 };
  const best = new Map();
  best.set(`${unit.x},${unit.y}`, 0);
  const queue = [start];
  const out = [];
  while (queue.length > 0) {
    const cur = queue.shift();
    out.push({ x: cur.x, y: cur.y, cost: cur.cost });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const t = terrainAt(map, nx, ny);
      const step = TERRAIN[t].moveCost;
      if (step >= 99) continue;
      const nc = cur.cost + step;
      if (nc > unit.move) continue;
      const key = `${nx},${ny}`;
      if (best.has(key) && best.get(key) <= nc) continue;
      const occ = unitAt(units, nx, ny);
      if (occ && occ !== unit) continue;
      best.set(key, nc);
      queue.push({ x: nx, y: ny, cost: nc });
    }
  }
  return out;
}

/** Tiles the unit can attack from its current tile (or from a given tile). */
export function attackTiles(unit, map, units, fromX = unit.x, fromY = unit.y) {
  const out = [];
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const d = manhattan(fromX, fromY, x, y);
      if (d >= unit.minRange && d <= unit.range) out.push({ x, y });
    }
  }
  return out;
}

/** Hit chance 0..100. Forest hides, hills and forts shield, focus helps. */
export function hitChance(attacker, defender, map) {
  let chance = attacker.hit;
  const t = terrainAt(map, defender.x, defender.y);
  chance -= TERRAIN[t].evade;
  if (attacker.y !== undefined && terrainAt(map, attacker.x, attacker.y) === 2) chance += 5; // hill vantage
  if (attacker.ambush) chance += 10;
  return Math.max(5, Math.min(100, chance));
}

/** Raw damage before the roll, with the reasons listed for the preview. */
export function damagePreview(attacker, defender, map) {
  let dmg = attacker.dmg;
  const notes = [];
  const t = terrainAt(map, defender.x, defender.y);
  const def = defender.def + TERRAIN[t].defense + (defender.bulwark ? 4 : 0);
  if (attacker.frenzy) { dmg += 3; notes.push('Frenzy +3'); }
  if (attacker.ambush) { dmg *= 2; notes.push('Ambush x2'); }
  dmg -= def;
  if (def > 0) notes.push(`- ${def} defense`);
  if (TERRAIN[t].defense > 0) notes.push(`${TERRAIN[t].name} shields`);
  return { dmg: Math.max(1, dmg), notes, def };
}

/**
 * Resolve one attack. Returns an event log the renderer and the feedback line use.
 * rng supplies the hit roll; a miss says exactly why (cover, terrain, bad luck).
 */
export function resolveAttack(attacker, defender, map, rng, opts = {}) {
  const pierce = opts.pierce ?? false;
  const chance = pierce ? 100 : hitChance(attacker, defender, map);
  const roll = Math.floor(rng() * 100) + 1;
  const log = { attacker, defender, chance, roll, hit: false, dmg: 0, killed: false, why: '' };
  if (roll > chance) {
    const t = terrainAt(map, defender.x, defender.y);
    const cover = TERRAIN[t].evade > 0 ? `${TERRAIN[t].name} cover (-${TERRAIN[t].evade}%)` : null;
    log.why = cover
      ? `Missed! ${defender.name} sheltered in ${cover} — rolled ${roll} vs ${chance}%.`
      : `Missed! Rolled ${roll} vs ${chance}% — a clean shot that went wide.`;
    return log;
  }
  let { dmg, notes } = damagePreview(attacker, defender, map);
  if (pierce) { dmg = attacker.dmg + 4; notes = ['Piercing Shot ignores defense']; }
  if (attacker.classKey === 'rogue' && !opts.noDouble) {
    // Rogues strike twice.
    const second = damagePreview(attacker, defender, map);
    dmg += second.dmg;
    notes.push('Double strike');
  }
  log.hit = true;
  log.dmg = dmg;
  log.notes = notes;
  defender.hp -= dmg;
  if (defender.hp <= 0) { defender.hp = 0; defender.alive = false; log.killed = true; }
  return log;
}

/** Resolve an ability. Returns log entries (one per affected unit/tile). */
export function resolveAbility(user, target, map, units, rng) {
  const logs = [];
  const ab = user.ability;
  const inTiles = (cx, cy, r) => units.filter((u) => u.alive && manhattan(u.x, u.y, cx, cy) <= r);
  switch (ab.id) {
    case 'bulwark':
      user.bulwark = true;
      logs.push({ text: `${user.name} raises Bulwark: +4 defense until next turn.`, kind: 'buff' });
      break;
    case 'pierce': {
      const foe = unitAt(units, target.x, target.y);
      if (foe && foe.side !== user.side) logs.push(resolveAttack(user, foe, map, rng, { pierce: true }));
      break;
    }
    case 'burst': {
      for (const u of inTiles(target.x, target.y, 1)) {
        if (u.side === user.side) continue;
        const roll = Math.floor(rng() * 100) + 1;
        const chance = Math.max(5, Math.min(100, user.hit - 8));
        if (roll > chance) { logs.push({ text: `Ember Burst missed ${u.name} (${roll} vs ${chance}%).`, kind: 'miss' }); continue; }
        const dmg = Math.max(1, user.dmg - u.def);
        u.hp -= dmg;
        if (u.hp <= 0) { u.hp = 0; u.alive = false; }
        logs.push({ attacker: user, defender: u, chance, roll, hit: true, dmg, killed: !u.alive, notes: ['Ember Burst'], kind: 'hit' });
      }
      if (logs.length === 0) logs.push({ text: 'Ember Burst scorched empty ground.', kind: 'miss' });
      break;
    }
    case 'mend': {
      for (const u of inTiles(user.x, user.y, 1)) {
        if (u.side !== user.side || u === user || !u.alive) continue;
        const healed = Math.min(10, u.maxHp - u.hp);
        u.hp += healed;
        logs.push({ text: `Radiant Mend heals ${u.name} for ${healed}.`, kind: 'heal' });
      }
      if (logs.length === 0) logs.push({ text: 'Radiant Mend: no wounded ally stands adjacent.', kind: 'buff' });
      break;
    }
    case 'shadow': {
      user.x = target.x;
      user.y = target.y;
      logs.push({ text: `${user.name} Shadowsteps across the board.`, kind: 'buff' });
      break;
    }
    case 'riposte':
      user.riposte = true;
      logs.push({ text: `${user.name} takes Riposte Stance — every melee hit will be answered.`, kind: 'buff' });
      break;
    case 'frenzy':
      user.frenzy = true;
      logs.push({ text: `${user.name} works into an Ash Frenzy: +3 damage this turn.`, kind: 'buff' });
      break;
    case 'volley': {
      const foe = unitAt(units, target.x, target.y);
      if (foe && foe.side !== user.side) logs.push(resolveAttack(user, foe, map, rng));
      break;
    }
    case 'siphon': {
      const foe = unitAt(units, target.x, target.y);
      if (foe && foe.side !== user.side) {
        const log = resolveAttack(user, foe, map, rng);
        logs.push(log);
        if (log.hit) user.hp = Math.min(user.maxHp, user.hp + 8);
      }
      break;
    }
    case 'slam': {
      for (const u of inTiles(user.x, user.y, 1)) {
        if (u.side === user.side) continue;
        const dmg = Math.max(1, 8 - u.def);
        u.hp -= dmg;
        if (u.hp <= 0) { u.hp = 0; u.alive = false; }
        logs.push({ attacker: user, defender: u, chance: 100, roll: 0, hit: true, dmg, killed: !u.alive, notes: ['Ground Slam'], kind: 'hit' });
      }
      break;
    }
    case 'ambush':
      user.ambush = true;
      logs.push({ text: `${user.name} melts into shadow — its next attack deals double damage.`, kind: 'buff' });
      break;
    default:
      logs.push({ text: `${user.name} uses ${ab.name}.`, kind: 'buff' });
  }
  user.ability.cd = ab.cooldown;
  return logs;
}

/** Start-of-turn terrain effects: ember burns, forts mend. */
export function terrainEffects(unit, map) {
  const t = terrainAt(map, unit.x, unit.y);
  if (t === T_EMBER) {
    unit.hp -= 2;
    if (unit.hp <= 0) { unit.hp = 0; unit.alive = false; }
    return { text: `${unit.name} stands in ember and takes 2 burn damage.`, kind: 'burn' };
  }
  if (t === T_FORT && unit.hp < unit.maxHp) {
    unit.hp = Math.min(unit.maxHp, unit.hp + 3);
    return { text: `${unit.name} rests in the fort and recovers 3 HP.`, kind: 'heal' };
  }
  return null;
}

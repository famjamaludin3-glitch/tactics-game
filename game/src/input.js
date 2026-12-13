// Mouse + keyboard input: click to select/move/attack, right-click or A for
// ability, Space to end the turn, arrows + Enter for keyboard play.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS } from './config.js';
import { unitAt, reachableTiles, attackTiles, manhattan, resolveAttack, resolveAbility } from './combat.js';
import { tallyKill } from './state.js';

export function tileFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * 1280);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * 720);
  const tx = Math.floor((x - BOARD_X) / TILE);
  const ty = Math.floor((y - BOARD_Y) / TILE);
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return null;
  return { x: tx, y: ty };
}

export function inRect(x, y, rx, ry, rw, rh) {
  return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
}

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}

/** Handle a click on the board during the player phase. */
export function handleBoardClick(battle, tile, sfx) {
  if (!tile || battle.over || battle.phase !== 'player') return;
  const clicked = unitAt(battle.units, tile.x, tile.y);
  const sel = battle.selected ? battle.units.find((u) => u.id === battle.selected) : null;

  // Clicking one of your own units selects it.
  if (clicked && clicked.side === 'player') {
    battle.selected = clicked.id;
    sfx('select');
    return;
  }
  if (!sel || !sel.alive) return;

  // Ability targeting mode: ability armed, click a target tile.
  if (battle.abilityArmed) {
    useAbility(battle, sel, tile, sfx);
    return;
  }

  // Attack: enemy on a tile inside range, and the unit has not acted.
  if (clicked && clicked.side === 'enemy' && !sel.acted) {
    const d = manhattan(sel.x, sel.y, clicked.x, clicked.y);
    if (d >= sel.minRange && d <= sel.range) {
      const log = resolveAttack(sel, clicked, battle.map, battle.rng);
      battle.log.push(log);
      tallyKill(battle, log);
      if (log.hit && clicked.alive && clicked.riposte) {
        // Riposte: the defender answers a melee hit.
        const back = resolveAttack(clicked, sel, battle.map, battle.rng);
        back.notes = ['Riposte'];
        battle.log.push(back);
        tallyKill(battle, back);
      }
      sel.acted = true;
      sel.moved = true;
      sfx(log.hit ? 'hit' : 'miss');
      battle.selected = sel.alive ? sel.id : null;
      return;
    }
  }

  // Cleric heal: ally on a tile inside range.
  if (clicked && clicked.side === 'player' && sel.classKey === 'cleric' && !sel.acted && clicked !== sel) {
    const d = manhattan(sel.x, sel.y, clicked.x, clicked.y);
    if (d >= 1 && d <= sel.range && clicked.hp < clicked.maxHp) {
      const healed = Math.min(sel.heal, clicked.maxHp - clicked.hp);
      clicked.hp += healed;
      battle.log.push({ text: `${sel.name} heals ${clicked.name} for ${healed}.`, kind: 'heal' });
      sel.acted = true;
      sel.moved = true;
      sfx('heal');
      return;
    }
  }

  // Move: a reachable tile.
  if (!sel.moved) {
    const reach = reachableTiles(sel, battle.map, battle.units);
    if (reach.some((t) => t.x === tile.x && t.y === tile.y)) {
      sel.x = tile.x;
      sel.y = tile.y;
      sel.moved = true;
      sfx('move');
      return;
    }
  }
}

/** Arm or fire the selected unit's ability. */
export function useAbility(battle, sel, tile, sfx) {
  const ab = sel.ability;
  if (ab.cd > 0) {
    battle.log.push({ text: `${ab.name} is on cooldown (${ab.cd} turn${ab.cd > 1 ? 's' : ''} left).`, kind: 'info' });
    battle.abilityArmed = false;
    return;
  }
  const selfCast = ab.id === 'bulwark' || ab.id === 'mend' || ab.id === 'riposte' || ab.id === 'frenzy' || ab.id === 'ambush' || ab.id === 'slam';
  if (selfCast) {
    const logs = resolveAbility(sel, { x: sel.x, y: sel.y }, battle.map, battle.units, battle.rng);
    for (const l of logs) { battle.log.push(l); tallyKill(battle, l); }
    sel.acted = true;
    sel.moved = true;
    battle.abilityArmed = false;
    sfx('ability');
    return;
  }
  if (!tile) { battle.abilityArmed = true; return; }
  const d = manhattan(sel.x, sel.y, tile.x, tile.y);
  if (d > ab.range) {
    battle.log.push({ text: `${ab.name} is out of range (range ${ab.range}).`, kind: 'info' });
    battle.abilityArmed = false;
    return;
  }
  if (ab.id === 'shadow') {
    // Shadowstep needs an empty tile.
    if (unitAt(battle.units, tile.x, tile.y)) {
      battle.log.push({ text: 'Shadowstep needs an empty tile.', kind: 'info' });
      battle.abilityArmed = false;
      return;
    }
    const logs = resolveAbility(sel, tile, battle.map, battle.units, battle.rng);
    for (const l of logs) battle.log.push(l);
    battle.abilityArmed = false;
    sfx('ability');
    return;
  }
  const target = unitAt(battle.units, tile.x, tile.y);
  if (!target || target.side === sel.side) {
    battle.log.push({ text: `${ab.name} needs an enemy target.`, kind: 'info' });
    battle.abilityArmed = false;
    return;
  }
  const logs = resolveAbility(sel, tile, battle.map, battle.units, battle.rng);
  for (const l of logs) { battle.log.push(l); tallyKill(battle, l); }
  sel.acted = true;
  sel.moved = true;
  battle.abilityArmed = false;
  sfx('ability');
}

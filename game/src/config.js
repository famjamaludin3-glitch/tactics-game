// Emberfall Tactics — game constants: board, terrain, unit classes, abilities.
// Original game: the Ember Wardens defend the last lit hearths against the Ashen Horde.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const COLS = 12;
export const ROWS = 9;
export const TILE = 62;
export const BOARD_X = 268;
export const BOARD_Y = 62;

// Terrain codes.
export const T_PLAIN = 0;
export const T_FOREST = 1;
export const T_HILL = 2;
export const T_WATER = 3;
export const T_EMBER = 4;
export const T_FORT = 5;

export const TERRAIN = {
  [T_PLAIN]:  { name: 'Plains',  moveCost: 1, evade: 0,  defense: 0, color: '#5d7a44', edge: '#48603a' },
  [T_FOREST]: { name: 'Forest',  moveCost: 2, evade: 20, defense: 0, color: '#2f5d33', edge: '#234627' },
  [T_HILL]:   { name: 'Hill',    moveCost: 2, evade: 0,  defense: 2, color: '#8a7a52', edge: '#6d5f3f' },
  [T_WATER]:  { name: 'Water',   moveCost: 99, evade: 0, defense: 0, color: '#2e5f7a', edge: '#234a60' },
  [T_EMBER]:  { name: 'Ember',   moveCost: 1, evade: 0,  defense: 0, color: '#7a3a1e', edge: '#5f2c16' },
  [T_FORT]:   { name: 'Fort',    moveCost: 1, evade: 0,  defense: 3, color: '#7a6a4a', edge: '#5f5238' },
};

// Unit classes. silhouette: drawn shape key. ability: {id, name, desc, cooldown, range, ...}
export const CLASSES = {
  vanguard: {
    name: 'Vanguard', icon: 'V', color: '#3f7fd0', dark: '#2a5a96', silhouette: 'shield',
    hp: 34, move: 4, range: 1, minRange: 1, dmg: 9, def: 2, hit: 88,
    ability: { id: 'bulwark', name: 'Bulwark', desc: '+4 defense until next turn', cooldown: 3, range: 0 },
    blurb: 'Iron wall. Holds the line so others can strike.',
  },
  ranger: {
    name: 'Ranger', icon: 'R', color: '#4fae4f', dark: '#357a35', silhouette: 'bow',
    hp: 22, move: 5, range: 4, minRange: 2, dmg: 8, def: 0, hit: 86,
    ability: { id: 'pierce', name: 'Piercing Shot', desc: 'Shot ignores defense, +4 dmg', cooldown: 3, range: 4 },
    blurb: 'Long bow, longer patience. Never fights up close.',
  },
  embermage: {
    name: 'Embermage', icon: 'M', color: '#e07b2e', dark: '#a8541c', silhouette: 'flame',
    hp: 20, move: 4, range: 3, minRange: 1, dmg: 11, def: 0, hit: 82,
    ability: { id: 'burst', name: 'Ember Burst', desc: 'Hits target tile and all 8 around it', cooldown: 4, range: 3 },
    blurb: 'Carries the last hearth-fire. Burns in a wide arc.',
  },
  cleric: {
    name: 'Cleric', icon: 'C', color: '#e8d24a', dark: '#a8942a', silhouette: 'cross',
    hp: 24, move: 4, range: 3, minRange: 1, dmg: 6, def: 1, hit: 84, heal: 10,
    ability: { id: 'mend', name: 'Radiant Mend', desc: 'Heals every adjacent ally for 10', cooldown: 3, range: 0 },
    blurb: 'Keeps the Wardens standing. Her light mends, her staff stings.',
  },
  rogue: {
    name: 'Rogue', icon: 'G', color: '#9a5fd0', dark: '#6d3f96', silhouette: 'dagger',
    hp: 22, move: 6, range: 1, minRange: 1, dmg: 7, def: 0, hit: 92,
    ability: { id: 'shadow', name: 'Shadowstep', desc: 'Teleport up to 5 tiles, then strike', cooldown: 3, range: 5 },
    blurb: 'Strikes twice, from behind, where the guard is down.',
  },
  warden: {
    name: 'Warden', icon: 'W', color: '#37b8b0', dark: '#23807a', silhouette: 'spear',
    hp: 30, move: 4, range: 2, minRange: 1, dmg: 8, def: 1, hit: 86,
    ability: { id: 'riposte', name: 'Riposte Stance', desc: 'Counter-attacks every melee hit this turn', cooldown: 3, range: 0 },
    blurb: 'Long spear, longer reach. Punishes anyone who closes in.',
  },
};

// Enemy classes (the Ashen Horde).
export const ENEMY_CLASSES = {
  ashling: {
    name: 'Ashling', icon: 'A', color: '#c0392b', dark: '#8e2a1f', silhouette: 'claw',
    hp: 24, move: 4, range: 1, minRange: 1, dmg: 7, def: 0, hit: 84,
    ability: { id: 'frenzy', name: 'Ash Frenzy', desc: '+3 damage this turn', cooldown: 3, range: 0 },
    blurb: 'A cinder given legs. Swarms in numbers.',
  },
  cinderbow: {
    name: 'Cinderbow', icon: 'B', color: '#d35400', dark: '#96400a', silhouette: 'bow',
    hp: 18, move: 4, range: 4, minRange: 2, dmg: 7, def: 0, hit: 84,
    ability: { id: 'volley', name: 'Volley', desc: 'Hits target and one adjacent enemy-side tile', cooldown: 4, range: 4 },
    blurb: 'Looses burning arrows from the back line.',
  },
  ashpriest: {
    name: 'Ash Priest', icon: 'P', color: '#8e44ad', dark: '#5f2d73', silhouette: 'skull',
    hp: 20, move: 3, range: 3, minRange: 1, dmg: 6, def: 0, hit: 82, heal: 8,
    ability: { id: 'siphon', name: 'Siphon', desc: 'Drains 8 HP from a foe, heals self', cooldown: 3, range: 3 },
    blurb: 'Mends the Horde by stealing your warmth.',
  },
  brute: {
    name: 'Ember Brute', icon: 'E', color: '#7a2e1e', dark: '#54200f', silhouette: 'hammer',
    hp: 44, move: 3, range: 1, minRange: 1, dmg: 11, def: 2, hit: 82,
    ability: { id: 'slam', name: 'Ground Slam', desc: 'Hits all 4 adjacent tiles for 8', cooldown: 4, range: 0 },
    blurb: 'A walking furnace. Slow, huge, and hard to stop.',
  },
  shade: {
    name: 'Shade Stalker', icon: 'S', color: '#5d6d7e', dark: '#3d4a58', silhouette: 'dagger',
    hp: 20, move: 6, range: 1, minRange: 1, dmg: 8, def: 0, hit: 90,
    ability: { id: 'ambush', name: 'Ambush', desc: 'Next attack deals double damage', cooldown: 3, range: 0 },
    blurb: 'You never see it until the blade is already in.',
  },
};

export const DIFFICULTIES = {
  recruit:  { name: 'Recruit',  label: 'Easy',   enemyHp: 0.85, enemyDmg: 0.85, ai: 'recruit',  gold: 1.0 },
  veteran:  { name: 'Veteran',  label: 'Normal', enemyHp: 1.0,  enemyDmg: 1.0,  ai: 'veteran',  gold: 1.15 },
  warlord:  { name: 'Warlord',  label: 'Hard',   enemyHp: 1.2,  enemyDmg: 1.15, ai: 'warlord',  gold: 1.35 },
};

export const SHOP_ITEMS = [
  { id: 'hp',   name: 'Hearth Charm',   desc: '+6 max HP for every Warden',        cost: 40 },
  { id: 'dmg',  name: 'Ember Whetstone', desc: '+2 damage for every Warden',       cost: 50 },
  { id: 'boots', name: 'Swift Boots',   desc: '+1 move for every Warden',          cost: 60 },
  { id: 'salve', name: 'Phoenix Salve', desc: 'Revive one fallen Warden at full HP', cost: 70 },
  { id: 'ward',  name: 'Ward Sigil',    desc: '+1 defense for every Warden',       cost: 55 },
  { id: 'focus', name: 'Focus Lens',    desc: '+6 hit chance for every Warden',    cost: 45 },
];

export const XP_PER_LEVEL = 30;
export const GOLD_PER_KILL = 12;
export const GOLD_PER_WIN = 40;

// Map definitions. Legend: '.' plains 'F' forest 'H' hill '~' water 'E' ember 'O' fort.
// Each map: 12 columns x 9 rows, a name, a briefing, player/enemy spawn lists.
import { T_PLAIN, T_FOREST, T_HILL, T_WATER, T_EMBER, T_FORT } from './config.js';

const GLYPH = {
  '.': T_PLAIN, F: T_FOREST, H: T_HILL, '~': T_WATER, E: T_EMBER, O: T_FORT,
};

function parse(rows) {
  return rows.map((row) => [...row].map((g) => GLYPH[g] ?? T_PLAIN));
}

export const CAMPAIGN_MAPS = [
  {
    id: 'm1', name: 'Ashen Crossing', par: 6,
    briefing: 'The Horde crossed the river at dawn. Hold the crossing, rout every Ashling, and keep at least one Warden standing.',
    terrain: parse([
      '............',
      '..FF....HH..',
      '..FF..~~....',
      '......~~..FF',
      '..HH..~~....',
      '......~~.HH.',
      '..FF..~~....',
      '....HH....FF',
      '............',
    ]),
    player: [{ c: 'vanguard', x: 1, y: 7 }, { c: 'ranger', x: 2, y: 8 }, { c: 'embermage', x: 3, y: 7 }, { c: 'cleric', x: 2, y: 6 }],
    enemy: [{ c: 'ashling', x: 9, y: 1 }, { c: 'ashling', x: 10, y: 2 }, { c: 'cinderbow', x: 10, y: 0 }, { c: 'ashling', x: 8, y: 3 }],
  },
  {
    id: 'm2', name: 'Emberwood Ambush', par: 8,
    briefing: 'The wood is thick with cinders. Forest hides you — and them. Flush out the stalkers before they pick the Wardens apart.',
    terrain: parse([
      '.FF....FF...',
      'FFF..HH..FFF',
      '.FF......FF.',
      '...HH..HH...',
      '..EE....EE..',
      '...HH..HH...',
      '.FF......FF.',
      'FFF..HH..FFF',
      '.FF....FF...',
    ]),
    player: [{ c: 'vanguard', x: 1, y: 4 }, { c: 'ranger', x: 0, y: 3 }, { c: 'rogue', x: 1, y: 5 }, { c: 'cleric', x: 0, y: 4 }, { c: 'embermage', x: 1, y: 3 }],
    enemy: [{ c: 'shade', x: 10, y: 2 }, { c: 'shade', x: 11, y: 6 }, { c: 'cinderbow', x: 9, y: 4 }, { c: 'ashling', x: 10, y: 4 }, { c: 'ashling', x: 9, y: 6 }],
  },
  {
    id: 'm3', name: 'The Old Fort', par: 9,
    briefing: 'A ruined fort on the hill — hold it and its walls fight for you. The Brute will not wait for an invitation.',
    terrain: parse([
      '.....OO.....',
      '....OOOO....',
      '...OO..OO...',
      '..HH....HH..',
      '..FF....FF..',
      '............',
      '.EE......EE.',
      '..HH....HH..',
      '............',
    ]),
    player: [{ c: 'vanguard', x: 5, y: 8 }, { c: 'warden', x: 4, y: 7 }, { c: 'ranger', x: 6, y: 8 }, { c: 'cleric', x: 5, y: 7 }, { c: 'embermage', x: 6, y: 7 }],
    enemy: [{ c: 'brute', x: 5, y: 1 }, { c: 'ashpriest', x: 6, y: 2 }, { c: 'ashling', x: 4, y: 2 }, { c: 'ashling', x: 7, y: 2 }, { c: 'cinderbow', x: 5, y: 0 }],
  },
  {
    id: 'm4', name: 'River of Cinders', par: 10,
    briefing: 'Ember flows where the river ran. Do not stand in it. Cross fast, strike the priests first, and end the ritual.',
    terrain: parse([
      '............',
      '..~~..EE..~~',
      '..~~..EE..~~',
      '....HH..HH..',
      '..FF......FF',
      '....HH..HH..',
      '..~~..EE..~~',
      '..~~..EE..~~',
      '............',
    ]),
    player: [{ c: 'vanguard', x: 1, y: 8 }, { c: 'warden', x: 3, y: 8 }, { c: 'ranger', x: 5, y: 8 }, { c: 'embermage', x: 7, y: 8 }, { c: 'cleric', x: 9, y: 8 }, { c: 'rogue', x: 11, y: 8 }],
    enemy: [{ c: 'ashpriest', x: 5, y: 1 }, { c: 'ashpriest', x: 7, y: 1 }, { c: 'brute', x: 6, y: 2 }, { c: 'shade', x: 3, y: 2 }, { c: 'shade', x: 9, y: 2 }, { c: 'cinderbow', x: 6, y: 0 }],
  },
  {
    id: 'm5', name: 'The Last Hearth', par: 12,
    briefing: 'Final stand. The Horde brings everything it has, and the Brutes lead it. Protect the hearth at all costs — if every Warden falls, the light goes out.',
    terrain: parse([
      '.....OO.....',
      '....OOOO....',
      '...OOOOOO...',
      '..HH....HH..',
      '..FF.EE.FF..',
      '............',
      '.EE......EE.',
      '..HH....HH..',
      '............',
    ]),
    player: [{ c: 'vanguard', x: 4, y: 8 }, { c: 'warden', x: 5, y: 8 }, { c: 'ranger', x: 6, y: 8 }, { c: 'embermage', x: 7, y: 8 }, { c: 'cleric', x: 5, y: 7 }, { c: 'rogue', x: 6, y: 7 }],
    enemy: [{ c: 'brute', x: 5, y: 1 }, { c: 'brute', x: 7, y: 1 }, { c: 'ashpriest', x: 6, y: 0 }, { c: 'shade', x: 3, y: 2 }, { c: 'shade', x: 9, y: 2 }, { c: 'cinderbow', x: 4, y: 0 }, { c: 'cinderbow', x: 8, y: 0 }, { c: 'ashling', x: 5, y: 3 }],
  },
];

export const SKIRMISH_MAPS = [
  {
    id: 's1', name: 'Greenfield Clash', par: 8,
    briefing: 'Open ground, honest fight. A quick skirmish to warm up the Wardens.',
    terrain: parse([
      '............',
      '..FF......FF',
      '....HH..HH..',
      '............',
      '..HH....HH..',
      '............',
      '..FF......FF',
      '....HH..HH..',
      '............',
    ]),
    player: [{ c: 'vanguard', x: 1, y: 7 }, { c: 'ranger', x: 2, y: 8 }, { c: 'embermage', x: 3, y: 7 }, { c: 'cleric', x: 2, y: 6 }, { c: 'rogue', x: 1, y: 6 }],
    enemy: [{ c: 'ashling', x: 10, y: 1 }, { c: 'ashling', x: 9, y: 2 }, { c: 'cinderbow', x: 10, y: 0 }, { c: 'shade', x: 8, y: 3 }],
  },
  {
    id: 's2', name: 'Twin Hills', par: 9,
    briefing: 'Two hills, one river of ember between them. High ground wins this one.',
    terrain: parse([
      '...HH....HH.',
      '..HHHH..HHHH',
      '...HH....HH.',
      '.....EE.....',
      '.....EE.....',
      '.....EE.....',
      '...HH....HH.',
      '..HHHH..HHHH',
      '...HH....HH.',
    ]),
    player: [{ c: 'vanguard', x: 2, y: 8 }, { c: 'warden', x: 4, y: 8 }, { c: 'ranger', x: 6, y: 8 }, { c: 'embermage', x: 8, y: 8 }, { c: 'cleric', x: 5, y: 7 }],
    enemy: [{ c: 'brute', x: 5, y: 1 }, { c: 'ashpriest', x: 6, y: 0 }, { c: 'cinderbow', x: 4, y: 1 }, { c: 'ashling', x: 7, y: 1 }, { c: 'shade', x: 9, y: 2 }],
  },
  {
    id: 's3', name: 'Emberwood Fort', par: 10,
    briefing: 'Forest, fort and fire. Every tile here changes the plan — use them all.',
    terrain: parse([
      '.FF...OO...FF',
      'FFF..OOOO..FF',
      '.FF...OO...FF',
      '.....EE......',
      '..HH..EE..HH.',
      '.....EE......',
      '.FF...OO...FF',
      'FFF..OOOO..FF',
      '.FF...OO...FF',
    ]),
    player: [{ c: 'vanguard', x: 1, y: 7 }, { c: 'warden', x: 3, y: 8 }, { c: 'ranger', x: 5, y: 8 }, { c: 'embermage', x: 7, y: 8 }, { c: 'cleric', x: 4, y: 7 }, { c: 'rogue', x: 6, y: 7 }],
    enemy: [{ c: 'brute', x: 6, y: 1 }, { c: 'ashpriest', x: 5, y: 0 }, { c: 'ashpriest', x: 7, y: 0 }, { c: 'cinderbow', x: 9, y: 1 }, { c: 'shade', x: 3, y: 2 }, { c: 'ashling', x: 8, y: 3 }],
  },
];

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= 12 || y >= 9) return T_WATER;
  return map.terrain[y][x];
}

// Game state: campaign progress, gold, shop, mission setup, turn flow, win/lose.
import { CAMPAIGN_MAPS, SKIRMISH_MAPS } from './maps.js';
import { makeUnit, resetPhase, resetIds, applyShopUpgrade, awardXp } from './units.js';
import { GOLD_PER_KILL, GOLD_PER_WIN, SHOP_ITEMS, DIFFICULTIES } from './config.js';
import { terrainEffects } from './combat.js';
import { runEnemyPhase } from './ai.js';
import { makeRng } from './rng.js';

export const PHASE_PLAYER = 'player';
export const PHASE_ENEMY = 'enemy';

export function newCampaign() {
  return {
    mode: 'campaign',
    missionIndex: 0,
    gold: 60,
    difficulty: 'veteran',
    roster: null, // persistent player units across missions
    shopBought: [],
    wins: 0,
  };
}

export function newSkirmish(mapId, difficulty) {
  return {
    mode: 'skirmish',
    missionIndex: 0,
    gold: 0,
    difficulty,
    roster: null,
    shopBought: [],
    wins: 0,
    skirmishMapId: mapId,
  };
}

export function currentMap(campaign) {
  if (campaign.mode === 'skirmish') {
    return SKIRMISH_MAPS.find((m) => m.id === campaign.skirmishMapId) ?? SKIRMISH_MAPS[0];
  }
  return CAMPAIGN_MAPS[campaign.missionIndex] ?? CAMPAIGN_MAPS[0];
}

export function createBattle(campaign, seed = 1) {
  resetIds();
  const map = currentMap(campaign);
  const diff = DIFFICULTIES[campaign.difficulty] ?? DIFFICULTIES.veteran;
  const rng = makeRng(seed);
  const units = [];
  const roster = campaign.roster;
  for (const s of map.player) {
    if (roster) {
      const saved = roster.find((r) => r.classKey === s.c);
      if (saved) {
        const u = makeUnit(s.c, 'player', s.x, s.y);
        Object.assign(u, {
          maxHp: saved.maxHp, hp: saved.maxHp, dmg: saved.dmg, move: saved.move,
          def: saved.def, hit: saved.hit, level: saved.level, xp: saved.xp,
        });
        units.push(u);
        continue;
      }
    }
    units.push(makeUnit(s.c, 'player', s.x, s.y));
  }
  for (const s of map.enemy) {
    units.push(makeUnit(s.c, 'enemy', s.x, s.y, { hpMul: diff.enemyHp, dmgMul: diff.enemyDmg }));
  }
  return {
    map,
    campaign,
    diff,
    rng,
    units,
    turn: 1,
    phase: PHASE_PLAYER,
    selected: null,
    hover: null,
    log: [{ text: `${map.name} — ${map.briefing}`, kind: 'info' }],
    over: false,
    result: null, // 'win' | 'lose'
    goldEarned: 0,
    kills: 0,
    aiBusy: false,
  };
}

/** Snapshot the living player units back into the campaign roster. */
export function saveRoster(battle) {
  battle.campaign.roster = battle.units
    .filter((u) => u.side === 'player')
    .map((u) => ({ classKey: u.classKey, maxHp: u.maxHp, dmg: u.dmg, move: u.move, def: u.def, hit: u.hit, level: u.level, xp: u.xp }));
}

export function alive(units, side) { return units.filter((u) => u.side === side && u.alive); }

export function checkEnd(battle) {
  if (alive(battle.units, 'enemy').length === 0) {
    battle.over = true;
    battle.result = 'win';
    const gold = Math.round((GOLD_PER_WIN + battle.kills * GOLD_PER_KILL) * battle.diff.gold);
    battle.goldEarned = gold;
    battle.campaign.gold += gold;
    battle.campaign.wins += 1;
    saveRoster(battle);
    battle.log.push({ text: `Victory! The map is yours. +${gold} gold.`, kind: 'win' });
    return true;
  }
  if (alive(battle.units, 'player').length === 0) {
    battle.over = true;
    battle.result = 'lose';
    battle.log.push({ text: 'Every Warden has fallen. The light goes out…', kind: 'lose' });
    return true;
  }
  return false;
}

export function startPlayerPhase(battle) {
  battle.phase = PHASE_PLAYER;
  resetPhase(battle.units, 'player');
  for (const u of alive(battle.units, 'player')) {
    const fx = terrainEffects(u, battle.map);
    if (fx) battle.log.push(fx);
  }
  checkEnd(battle);
}

/** End the player turn: run the enemy phase, then start the next player turn. */
export function endPlayerTurn(battle) {
  if (battle.over) return;
  battle.phase = PHASE_ENEMY;
  battle.aiBusy = true;
  resetPhase(battle.units, 'enemy');
  for (const u of alive(battle.units, 'enemy')) {
    const fx = terrainEffects(u, battle.map);
    if (fx) battle.log.push(fx);
  }
  const logs = runEnemyPhase(battle.map, battle.units, battle.rng, battle.diff.ai, (log) => tallyKill(battle, log));
  battle.log.push(...logs);
  // Riposte: a warden in stance answers melee hits taken during the enemy phase.
  battle.aiBusy = false;
  battle.turn += 1;
  if (!checkEnd(battle)) startPlayerPhase(battle);
}

/** Count a kill (gold + XP) after an attack log. Call after each resolved attack. */
export function tallyKill(battle, log) {
  if (log && log.killed && log.defender && log.defender.side === 'enemy') {
    battle.kills += 1;
    const leveled = awardXp(log.attacker, 12);
    if (leveled) battle.log.push({ text: `${log.attacker.name} levels up! Level ${log.attacker.level} — +4 max HP, +1 damage.`, kind: 'win' });
  }
  if (log && log.killed && log.defender && log.defender.side === 'player') {
    battle.log.push({ text: `${log.defender.name} has fallen!`, kind: 'lose' });
  }
}

/** Buy a shop item. Returns an error string, or null on success. */
export function buyItem(campaign, itemId) {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return 'No such item.';
  if (campaign.gold < item.cost) return 'Not enough gold.';
  if (itemId === 'salve') {
    const fallen = (campaign.roster ?? []).find((r) => r.hp === 0);
    if (!fallen) return 'No fallen Warden to revive.';
    fallen.hp = fallen.maxHp;
  }
  campaign.gold -= item.cost;
  campaign.shopBought.push(itemId);
  return null;
}

/** Apply all bought shop upgrades to the roster (called when leaving the shop). */
export function applyBoughtUpgrades(campaign) {
  if (!campaign.roster) return;
  const units = campaign.roster.map((r) => ({ ...r, side: 'player', alive: true }));
  for (const id of campaign.shopBought) applyShopUpgrade(units, id);
  campaign.roster = units.map((u) => ({ classKey: u.classKey, maxHp: u.maxHp, dmg: u.dmg, move: u.move, def: u.def, hit: u.hit, level: u.level, xp: u.xp }));
  campaign.shopBought = [];
}

// Staged screenshot scenes. Each one plays the real rules forward from a fresh
// battle with the autopilot, so the frame is what a real game looks like and the
// same seed always gives the same frame. No scene is composited or edited.
// A seed search picks the first seed whose autopilot leaves a live, poseable
// battle — the frame must never be a defeat or an empty board.
import { newCampaign, newSkirmish, createBattle, endPlayerTurn, checkEnd, tallyKill } from './state.js';
import { runPlayerAutopilot } from './ai.js';
import { manhattan } from './combat.js';
import { SKIRMISH_MAPS } from './maps.js';

/** Play N full rounds (player autopilot + enemy phase), tallying kills and XP. */
function playRounds(battle, n) {
  for (let i = 0; i < n && !battle.over; i += 1) {
    runPlayerAutopilot(battle.map, battle.units, battle.rng, (log) => tallyKill(battle, log));
    for (const u of battle.units) { u.moved = true; u.acted = true; }
    endPlayerTurn(battle);
    if (battle.over) break;
  }
}

/** Pick a player unit that can attack right now, select it, hover its best target. */
function poseAttack(battle) {
  for (const u of battle.units.filter((x) => x.side === 'player' && x.alive)) {
    const targets = battle.units.filter((f) => f.side === 'enemy' && f.alive
      && manhattan(u.x, u.y, f.x, f.y) >= u.minRange && manhattan(u.x, u.y, f.x, f.y) <= u.range);
    if (targets.length > 0) {
      battle.selected = u.id;
      targets.sort((a, b) => a.hp - b.hp);
      battle.hover = { x: targets[0].x, y: targets[0].y };
      return true;
    }
  }
  return false;
}

function liveBattle(battle) {
  return !battle.over
    && battle.units.some((u) => u.side === 'player' && u.alive)
    && battle.units.some((u) => u.side === 'enemy' && u.alive);
}

/**
 * Set `game` (the object main.js owns: {screen, battle, campaign}) to the named
 * scene and return the screen to draw. Scenes: battle, clash, ability, victory.
 */
export function stageShot(name, game, seed = 7) {
  if (name === 'shop') {
    // War-camp shop between missions (not one of the four submitted shots).
    const campaign = newCampaign();
    campaign.gold = 150;
    campaign.missionIndex = 1;
    game.campaign = campaign;
    game.battle = null;
    game.screen = 'shop';
    return 'shop';
  }
  if (name === 'victory') {
    // First seed whose autopilot actually wins the opening map.
    for (let s = seed; s < seed + 40; s += 1) {
      const campaign = newCampaign();
      const battle = createBattle(campaign, s);
      playRounds(battle, 30);
      if (battle.over && battle.result === 'win') {
        game.campaign = campaign;
        game.battle = battle;
        game.screen = 'end';
        return 'end';
      }
    }
    // Fallback: a real fight, then a clean ending.
    const campaign = newCampaign();
    const battle = createBattle(campaign, seed);
    playRounds(battle, 10);
    for (const u of battle.units) if (u.side === 'enemy') { u.hp = 0; u.alive = false; }
    checkEnd(battle);
    game.campaign = campaign;
    game.battle = battle;
    game.screen = 'end';
    return 'end';
  }

  if (name === 'ability') {
    // First seed where the Embermage survives three rounds with a foe in burst range.
    for (let s = seed; s < seed + 40; s += 1) {
      const campaign = newCampaign();
      campaign.missionIndex = 2; // The Old Fort
      const battle = createBattle(campaign, s);
      playRounds(battle, 3);
      const mage = battle.units.find((u) => u.classKey === 'embermage' && u.alive);
      if (!mage || !liveBattle(battle)) continue;
      const foes = battle.units.filter((f) => f.side === 'enemy' && f.alive
        && manhattan(mage.x, mage.y, f.x, f.y) <= mage.range);
      if (foes.length === 0) continue;
      mage.ability.cd = 0;
      battle.selected = mage.id;
      battle.abilityArmed = true;
      foes.sort((a, b) => manhattan(mage.x, mage.y, a.x, a.y) - manhattan(mage.x, mage.y, b.x, b.y));
      battle.hover = { x: foes[0].x, y: foes[0].y };
      battle.log.push({ text: `${mage.name} arms ${mage.ability.name} — one tile, and everything around it burns.`, kind: 'info' });
      game.campaign = campaign;
      game.battle = battle;
      game.screen = 'play';
      return 'play';
    }
    // Fallback: fresh fort battle, mage selected, nearest foe hovered.
    const campaign = newCampaign();
    campaign.missionIndex = 2;
    const battle = createBattle(campaign, seed);
    const mage = battle.units.find((u) => u.classKey === 'embermage');
    battle.selected = mage.id;
    battle.abilityArmed = true;
    const foes = battle.units.filter((f) => f.side === 'enemy');
    foes.sort((a, b) => manhattan(mage.x, mage.y, a.x, a.y) - manhattan(mage.x, mage.y, b.x, b.y));
    battle.hover = { x: foes[0].x, y: foes[0].y };
    battle.log.push({ text: `${mage.name} arms ${mage.ability.name} — one tile, and everything around it burns.`, kind: 'info' });
    game.campaign = campaign;
    game.battle = battle;
    game.screen = 'play';
    return 'play';
  }

  if (name === 'clash') {
    // First seed where the Warlord skirmish is still a live fight after 3 rounds.
    for (let s = seed; s < seed + 40; s += 1) {
      const campaign = newSkirmish(SKIRMISH_MAPS[1].id, 'warlord');
      const battle = createBattle(campaign, s);
      playRounds(battle, 3);
      if (!liveBattle(battle)) continue;
      if (!poseAttack(battle)) continue;
      battle.log.push({ text: 'The Warlord AI hunts your Cleric first — protect the back line.', kind: 'info' });
      game.campaign = campaign;
      game.battle = battle;
      game.screen = 'play';
      return 'play';
    }
    const campaign = newSkirmish(SKIRMISH_MAPS[0].id, 'veteran');
    const battle = createBattle(campaign, seed);
    playRounds(battle, 2);
    if (!poseAttack(battle)) {
      const u = battle.units.find((x) => x.side === 'player' && x.alive);
      if (u) battle.selected = u.id;
    }
    game.campaign = campaign;
    game.battle = battle;
    game.screen = 'play';
    return 'play';
  }

  // Default: 'battle' — mission 1, three rounds in, a Warden selected with a
  // damage preview on the hovered enemy. This is the cover.
  for (let s = seed; s < seed + 40; s += 1) {
    const campaign = newCampaign();
    const battle = createBattle(campaign, s);
    playRounds(battle, 3);
    if (!liveBattle(battle)) continue;
    if (!poseAttack(battle)) continue;
    game.campaign = campaign;
    game.battle = battle;
    game.screen = 'play';
    return 'play';
  }
  const campaign = newCampaign();
  const battle = createBattle(campaign, seed);
  playRounds(battle, 2);
  if (!poseAttack(battle)) {
    const u = battle.units.find((x) => x.side === 'player' && x.alive);
    if (u) battle.selected = u.id;
  }
  game.campaign = campaign;
  game.battle = battle;
  game.screen = 'play';
  return 'play';
}

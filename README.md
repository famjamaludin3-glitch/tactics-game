# tactics-game

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/famjamaludin3-glitch/tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/famjamaludin3-glitch/tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberfall Tactics** — an original turn-based tactics game built for make.fun's "Make the best turn-based tactics game" bounty ($100 in USDC). The Ember Wardens defend the last lit hearths against the Ashen Horde, one grid at a time.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request: `game/index.html` and its ES modules play offline in desktop Chrome. Keyboard and mouse: click a Warden, move on blue tiles, attack on red tiles, `A` for its ability, `Space` to end the turn, arrows + `Enter` to play by keyboard.

## What's in the game

- **6 Warden classes** with distinct silhouettes, stats and abilities: Vanguard (Bulwark), Ranger (Piercing Shot), Embermage (Ember Burst, 3×3), Cleric (Radiant Mend), Rogue (Shadowstep, double strike), Warden (Riposte Stance).
- **5 campaign maps** with a briefing, a war-camp shop between missions (gold buys HP, damage, move, defense, hit upgrades), XP levels and a persistent roster — plus **3 skirmish maps**.
- **3 AI difficulties** — Recruit, Veteran and Warlord. The Warlord kites with ranged units, uses terrain, and hunts your Cleric and Embermage first.
- **Terrain that changes the plan**: forest hides (+20% evade), hills shield (+2 defense), forts mend (+3 HP/turn), ember burns (2 damage/turn), water blocks movement.
- **Feel**: damage preview with hit chance before every attack, a battle log that says *why* a shot missed (forest cover, bad roll), hit/miss/heal/ability feedback, synthesized sound effects.
- **Structure**: one job per file — `config.js` (classes, terrain), `maps.js` (8 maps), `units.js`, `combat.js` (hit chance, damage, abilities), `ai.js` (3 tiers), `state.js` (campaign, shop, turns), `render.js`, `input.js`, `shots.js` (staged screenshot scenes), `audio.js`, `main.js`.

## Screenshots

`shots.json` stages four scenes from the real game (same seed, same frame every time): a mid-battle cover with move/attack overlays and a damage preview, a Warlord skirmish clash, an Ember Burst about to land, and the victory report.

---

<sub>Entered on [make.fun](https://make.fun/?ref=m7a26mec&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>

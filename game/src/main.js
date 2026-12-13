// Emberfall Tactics — entry point. Owns the screen state machine (title, select,
// brief, play, shop, end), wires mouse and keyboard, and runs the render loop.
// Play it with `node serve.ts` and open http://localhost:8080.
import { VIEW_W, VIEW_H } from './config.js';
import { CAMPAIGN_MAPS, SKIRMISH_MAPS } from './maps.js';
import { newCampaign, newSkirmish, createBattle, endPlayerTurn, checkEnd, buyItem, applyBoughtUpgrades, startPlayerPhase } from './state.js';
import { drawBattle, drawTitle, drawBrief, drawShop, drawEnd } from './render.js';
import { tileFromEvent, canvasPoint, inRect, handleBoardClick, useAbility } from './input.js';
import { stageShot } from './shots.js';
import { sfx, toggleMute } from './audio.js';
import { DIFFICULTIES, SHOP_ITEMS } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const game = {
  screen: 'title', // title | select | brief | play | shop | end | complete
  campaign: newCampaign(),
  battle: null,
  selectMap: 0,
  selectDiff: 'veteran',
  cursor: { x: 5, y: 4 },
  shotMode: false,
};

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') ?? 7) || 7;

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startCampaign() {
  game.campaign = newCampaign();
  game.screen = 'brief';
  announce('Campaign briefing.');
}

function startSkirmish() {
  game.campaign = newSkirmish(SKIRMISH_MAPS[game.selectMap].id, game.selectDiff);
  game.screen = 'brief';
  announce('Skirmish briefing.');
}

function deploy() {
  game.battle = createBattle(game.campaign, (Math.random() * 1e9) | 0);
  game.battle.abilityArmed = false;
  game.screen = 'play';
  announce(`${game.battle.map.name}. Your phase — select a Warden.`);
}

function endTurn() {
  const b = game.battle;
  if (!b || b.over || b.phase !== 'player') return;
  b.selected = null;
  b.abilityArmed = false;
  endPlayerTurn(b);
  if (b.over) {
    game.screen = 'end';
    sfx(b.result === 'win' ? 'win' : 'lose');
    announce(b.result === 'win' ? 'Victory!' : 'Defeat.');
  }
}

function afterEnd() {
  const b = game.battle;
  if (!b) { game.screen = 'title'; return; }
  if (b.result === 'lose') { deploy(); return; } // retry the same map
  if (game.campaign.mode === 'skirmish') { game.screen = 'title'; return; }
  if (game.campaign.missionIndex >= CAMPAIGN_MAPS.length - 1) {
    game.screen = 'complete';
    return;
  }
  applyBoughtUpgrades(game.campaign);
  game.campaign.missionIndex += 1;
  game.screen = 'shop';
}

function render() {
  switch (game.screen) {
    case 'title': drawTitle(ctx, game.campaign); break;
    case 'select': drawSelect(ctx); break;
    case 'brief': drawBrief(ctx, currentMapForBrief(), game.campaign); break;
    case 'play': if (game.battle) drawBattle(ctx, game.battle); break;
    case 'shop': drawShop(ctx, game.campaign); break;
    case 'end': if (game.battle) drawEnd(ctx, game.battle); break;
    case 'complete': drawComplete(ctx); break;
    default: drawTitle(ctx, game.campaign);
  }
}

function currentMapForBrief() {
  if (game.campaign.mode === 'skirmish') return SKIRMISH_MAPS.find((m) => m.id === game.campaign.skirmishMapId);
  return CAMPAIGN_MAPS[game.campaign.missionIndex];
}

function drawSelect(ctx2) {
  // Skirmish picker: three maps, three difficulties.
  ctx2.fillStyle = '#10141f';
  ctx2.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx2.fillStyle = '#ffd94a';
  ctx2.font = 'bold 40px system-ui, sans-serif';
  ctx2.textAlign = 'center';
  ctx2.fillText('SKIRMISH', 640, 110);
  ctx2.fillStyle = '#e8eefc';
  ctx2.font = '18px system-ui, sans-serif';
  ctx2.fillText('Pick a map and a difficulty — one battle, winner takes the field.', 640, 145);
  ctx2.textAlign = 'left';
  SKIRMISH_MAPS.forEach((m, i) => {
    const x = 190 + i * 310;
    const chosen = game.selectMap === i;
    ctx2.fillStyle = chosen ? 'rgba(224,123,46,0.25)' : 'rgba(16,20,32,0.92)';
    ctx2.fillRect(x, 190, 290, 170);
    ctx2.strokeStyle = chosen ? '#e07b2e' : '#2e3a55';
    ctx2.lineWidth = chosen ? 3 : 1;
    ctx2.strokeRect(x + 0.5, 190.5, 289, 169);
    ctx2.fillStyle = '#ffd94a';
    ctx2.font = 'bold 15px system-ui, sans-serif';
    ctx2.fillText(m.name.toUpperCase(), x + 14, 220);
    ctx2.fillStyle = '#e8eefc';
    ctx2.font = '13px system-ui, sans-serif';
    const lines = m.briefing.split(' ');
    let line = '';
    let y = 244;
    for (const w of lines) {
      if (ctx2.measureText(line + ' ' + w).width > 262 && line) { ctx2.fillText(line, x + 14, y); line = w; y += 17; } else line = line ? `${line} ${w}` : w;
    }
    ctx2.fillText(line, x + 14, y);
    ctx2.fillStyle = '#8fa3c4';
    ctx2.fillText(`Par ${m.par} turns`, x + 14, 340);
  });
  Object.keys(DIFFICULTIES).forEach((key, i) => {
    const x = 340 + i * 200;
    const chosen = game.selectDiff === key;
    ctx2.fillStyle = chosen ? '#e07b2e' : '#2e3a55';
    ctx2.fillRect(x, 400, 180, 44);
    ctx2.fillStyle = '#fff';
    ctx2.font = 'bold 15px system-ui, sans-serif';
    ctx2.textAlign = 'center';
    ctx2.fillText(DIFFICULTIES[key].name, x + 90, 428);
    ctx2.textAlign = 'left';
  });
  ctx2.fillStyle = '#e07b2e';
  ctx2.fillRect(520, 480, 240, 48);
  ctx2.fillStyle = '#fff';
  ctx2.font = 'bold 18px system-ui, sans-serif';
  ctx2.textAlign = 'center';
  ctx2.fillText('FIGHT  (Enter)', 640, 510);
  ctx2.textAlign = 'left';
}

function drawComplete(ctx2) {
  ctx2.fillStyle = '#10141f';
  ctx2.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx2.fillStyle = '#ffd94a';
  ctx2.font = 'bold 56px system-ui, sans-serif';
  ctx2.textAlign = 'center';
  ctx2.fillText('THE HEARTH ENDURES', 640, 200);
  ctx2.fillStyle = '#e8eefc';
  ctx2.font = '20px system-ui, sans-serif';
  ctx2.fillText('All five maps are yours. The Ember Wardens kept the light alive.', 640, 245);
  ctx2.fillText(`Gold: ${game.campaign.gold}  •  Victories: ${game.campaign.wins}`, 640, 285);
  ctx2.fillStyle = '#e07b2e';
  ctx2.fillRect(490, 340, 300, 48);
  ctx2.fillStyle = '#fff';
  ctx2.font = 'bold 18px system-ui, sans-serif';
  ctx2.fillText('PLAY AGAIN  (Enter)', 640, 370);
  ctx2.textAlign = 'left';
}

// ---- Mouse ----

canvas.addEventListener('mousemove', (e) => {
  if (game.screen !== 'play' || !game.battle) return;
  game.battle.hover = tileFromEvent(canvas, e);
});

canvas.addEventListener('click', (e) => {
  const p = canvasPoint(canvas, e);
  if (game.screen === 'title') {
    if (inRect(p.x, p.y, 190, 400, 120, 36)) startCampaign();
    else if (inRect(p.x, p.y, 500, 400, 120, 36)) game.screen = 'select';
    return;
  }
  if (game.screen === 'select') {
    SKIRMISH_MAPS.forEach((m, i) => { if (inRect(p.x, p.y, 190 + i * 310, 190, 290, 170)) game.selectMap = i; });
    Object.keys(DIFFICULTIES).forEach((key, i) => { if (inRect(p.x, p.y, 340 + i * 200, 400, 180, 44)) game.selectDiff = key; });
    if (inRect(p.x, p.y, 520, 480, 240, 48)) startSkirmish();
    return;
  }
  if (game.screen === 'brief') {
    if (inRect(p.x, p.y, 520, 520, 240, 48)) deploy();
    return;
  }
  if (game.screen === 'shop') {
    SHOP_ITEMS.forEach((it, i) => {
      const x = 190 + (i % 3) * 310;
      const y = 250 + Math.floor(i / 3) * 130;
      if (inRect(p.x, p.y, x + 12, y + 72, 110, 28)) {
        const err = buyItem(game.campaign, it.id);
        if (!err) sfx('heal');
      }
    });
    if (inRect(p.x, p.y, 520, 560, 240, 48)) { applyBoughtUpgrades(game.campaign); game.screen = 'brief'; }
    return;
  }
  if (game.screen === 'end') {
    if (inRect(p.x, p.y, 490, 500, 300, 48)) afterEnd();
    return;
  }
  if (game.screen === 'complete') {
    if (inRect(p.x, p.y, 490, 340, 300, 48)) { game.campaign = newCampaign(); game.screen = 'title'; }
    return;
  }
  if (game.screen === 'play' && game.battle) {
    const b = game.battle;
    if (inRect(p.x, p.y, 1036, 500, 224, 44)) { endTurn(); return; }
    const tile = tileFromEvent(canvas, e);
    handleBoardClick(b, tile, sfx);
    if (b.over) { game.screen = 'end'; sfx(b.result === 'win' ? 'win' : 'lose'); }
  }
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (game.screen !== 'play' || !game.battle) return;
  const b = game.battle;
  const sel = b.selected ? b.units.find((u) => u.id === b.selected) : null;
  if (!sel || sel.side !== 'player' || sel.acted) return;
  const tile = tileFromEvent(canvas, e);
  if (sel.ability.cd > 0) return;
  const selfCast = ['bulwark', 'mend', 'riposte', 'frenzy', 'ambush', 'slam'].includes(sel.ability.id);
  if (selfCast) useAbility(b, sel, null, sfx);
  else if (tile) useAbility(b, sel, tile, sfx);
  if (b.over) { game.screen = 'end'; sfx(b.result === 'win' ? 'win' : 'lose'); }
});

// ---- Keyboard ----

window.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') { toggleMute(); return; }
  if (game.screen === 'title' && e.key === 'Enter') { startCampaign(); return; }
  if (game.screen === 'brief' && e.key === 'Enter') { deploy(); return; }
  if (game.screen === 'shop' && e.key === 'Enter') { applyBoughtUpgrades(game.campaign); game.screen = 'brief'; return; }
  if (game.screen === 'end' && e.key === 'Enter') { afterEnd(); return; }
  if (game.screen === 'complete' && e.key === 'Enter') { game.campaign = newCampaign(); game.screen = 'title'; return; }
  if (game.screen === 'select' && e.key === 'Enter') { startSkirmish(); return; }
  if (game.screen !== 'play' || !game.battle) return;
  const b = game.battle;
  if (e.key === ' ') { e.preventDefault(); endTurn(); return; }
  if (e.key === 'Escape') { b.selected = null; b.abilityArmed = false; return; }
  if (e.key === 'a' || e.key === 'A') {
    const sel = b.selected ? b.units.find((u) => u.id === b.selected) : null;
    if (sel && !sel.acted && sel.ability.cd === 0) {
      const selfCast = ['bulwark', 'mend', 'riposte', 'frenzy', 'ambush', 'slam'].includes(sel.ability.id);
      if (selfCast) useAbility(b, sel, null, sfx);
      else { b.abilityArmed = true; announce(`${sel.ability.name} armed — click an enemy tile.`); }
    }
    return;
  }
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    const c = game.cursor;
    if (e.key === 'ArrowLeft') c.x = Math.max(0, c.x - 1);
    if (e.key === 'ArrowRight') c.x = Math.min(11, c.x + 1);
    if (e.key === 'ArrowUp') c.y = Math.max(0, c.y - 1);
    if (e.key === 'ArrowDown') c.y = Math.min(8, c.y + 1);
    b.hover = { ...c };
    return;
  }
  if (e.key === 'Enter') {
    handleBoardClick(b, { ...game.cursor }, sfx);
    if (b.over) { game.screen = 'end'; sfx(b.result === 'win' ? 'win' : 'lose'); }
  }
});

// ---- Boot ----

if (shotName) {
  game.shotMode = true;
  stageShot(shotName, game, shotSeed);
  document.title = `Emberfall Tactics — shot ${shotName}`;
}

function loop() {
  render();
  requestAnimationFrame(loop);
}
loop();

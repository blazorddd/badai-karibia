// The heads-up display: hull and gold bars, the wind compass, the crew and
// cargo panel, the charted minimap, event messages, and the port trade
// panel. Everything is drawn on the canvas so the screenshots carry it.

import { clamp } from './util.js';
import { cargoCount, WIN_GOLD, GAME_TIME } from './economy.js';
import { WORLD_W, WORLD_H } from './sea.js';

export function createHud() {
  return { messages: [] };
}

export function pushMessage(hud, text) {
  hud.messages.unshift({ text, life: 5 });
  if (hud.messages.length > 5) hud.messages.length = 5;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 24, 38, 0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#f2e8c9';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 4);
}

export function drawHud(ctx, G) {
  const { ship, eco, sea, timeLeft } = G;
  // Top bar: hull, gold, banked progress, timer.
  panel(ctx, 12, 10, 560, 64);
  bar(ctx, 24, 20, 220, 16, ship.hull / ship.maxHull, ship.hull > 35 ? '#5da85d' : '#c0392b', 'HULL ' + Math.max(0, Math.ceil(ship.hull)));
  ctx.fillStyle = '#f2e8c9';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('Gold on board: ' + eco.gold, 260, 32);
  ctx.fillText('Banked: ' + eco.banked + ' / ' + WIN_GOLD, 260, 54);
  bar(ctx, 24, 44, 220, 14, eco.banked / WIN_GOLD, '#d9a441', 'BANKED');
  const mins = Math.floor(Math.max(0, timeLeft) / 60);
  const secs = Math.floor(Math.max(0, timeLeft) % 60);
  ctx.fillStyle = timeLeft < 60 ? '#e86a5a' : '#f2e8c9';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(mins + ':' + String(secs).padStart(2, '0'), 560, 52);
  ctx.textAlign = 'left';

  // Wind compass, top right.
  const wx = 1280 - 92;
  const wy = 42;
  panel(ctx, wx - 66, 10, 148, 64);
  ctx.save();
  ctx.translate(wx, wy);
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f2e8c9';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -26);
  const wa = sea.windDir;
  ctx.rotate(wa + Math.PI / 2);
  ctx.fillStyle = '#7ec8e3';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(6, 4);
  ctx.lineTo(-6, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f2e8c9';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Wind ' + ['calm', 'light', 'fresh', 'strong'][Math.min(3, Math.floor(sea.windStrength * 4))], wx - 58, 30);
  ctx.fillText('Sails: ' + ['down', 'half', 'three-quarter', 'full'][ship.sails], wx - 58, 52);

  // Crew and cargo panel, right side.
  panel(ctx, 1280 - 212, 84, 200, 196);
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('CREW & CARGO', 1280 - 200, 106);
  ctx.fillStyle = '#f2e8c9';
  ctx.font = '14px Georgia, serif';
  const rows = [
    'Crew: ' + eco.crew + ' hands',
    'Cannonballs: ' + eco.balls,
    'Supplies: ' + eco.supplies,
    'Rum: ' + eco.rum,
    'Sugar: ' + eco.sugar,
    'Spice: ' + eco.spice,
    'Hold: ' + cargoCount(eco) + ' / 24',
  ];
  rows.forEach((r, i) => ctx.fillText(r, 1280 - 200, 130 + i * 20));
  ctx.fillStyle = '#c9b98a';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Heavy hold slows the ship.', 1280 - 200, 272);

  // Chart: the minimap of the whole sea, bottom left.
  const mw = 210;
  const mh = 152;
  const mx = 12;
  const my = 720 - mh - 12;
  panel(ctx, mx, my, mw, mh);
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx + 4, my + 4, mw - 8, mh - 8);
  ctx.clip();
  const sx = (mw - 8) / WORLD_W;
  const sy = (mh - 8) / WORLD_H;
  ctx.fillStyle = '#0f3a5e';
  ctx.fillRect(mx + 4, my + 4, mw - 8, mh - 8);
  for (const isl of sea.islands) {
    ctx.fillStyle = '#4d7a3a';
    ctx.beginPath();
    ctx.arc(mx + 4 + isl.x * sx, my + 4 + isl.y * sy, Math.max(2, isl.r * sx), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const port of sea.ports) {
    ctx.fillStyle = '#d9a441';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚓', mx + 4 + port.x * sx, my + 8 + port.y * sy);
  }
  for (const t of eco.treasure) {
    ctx.fillStyle = '#ffd25e';
    ctx.fillRect(mx + 2 + t.x * sx, my + 2 + t.y * sy, 3, 3);
  }
  for (const e of G.enemies) {
    ctx.fillStyle = '#e86a5a';
    ctx.beginPath();
    ctx.arc(mx + 4 + e.x * sx, my + 4 + e.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(mx + 4 + ship.x * sx, my + 4 + ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.beginPath();
  ctx.arc(mx + 4 + ship.x * sx, my + 4 + ship.y * sy, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#f2e8c9';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHART', mx + 6, my - 4);

  // Event messages, bottom center.
  ctx.font = '14px Georgia, serif';
  G.hud.messages.forEach((m, i) => {
    ctx.fillStyle = `rgba(242, 232, 201, ${clamp(m.life, 0, 1)})`;
    ctx.textAlign = 'center';
    ctx.fillText(m.text, 640, 700 - i * 20);
  });
  ctx.textAlign = 'left';

  // Objective line, top center, on a dark backing so it reads over any sea.
  ctx.fillStyle = 'rgba(8, 24, 38, 0.85)';
  ctx.fillRect(360, 80, 560, 24);
  ctx.fillStyle = '#c9b98a';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Bank ' + WIN_GOLD + ' gold at a port before the wind dies down', 640, 97);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(8, 24, 38, 0.82)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BADAI KARIBIA', 640, 220);
  ctx.fillStyle = '#f2e8c9';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('A pirate game on a charted sea', 640, 262);
  ctx.font = '17px Georgia, serif';
  const lines = [
    'Sail with the wind, mind the cargo in your hold, and keep your crew fed.',
    'Sink enemy ships, pick up their treasure, and bank ' + WIN_GOLD + ' gold at a port',
    'before the six minutes run out. The sea is yours in every direction.',
    '',
    'W/S raise and lower sails, A/D work the helm, mouse aims the cannon arc,',
    'click or Space fires the broadside, E docks at a port, P pauses.',
    '',
    'Click or press Enter to set sail.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 640, 320 + i * 28));
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, won, eco, timeLeft) {
  ctx.fillStyle = 'rgba(8, 24, 38, 0.85)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = won ? '#d9a441' : '#e86a5a';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'THE TREASURE IS YOURS' : 'THE SEA CLAIMS YOU', 640, 300);
  ctx.fillStyle = '#f2e8c9';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Banked gold: ' + eco.banked + ' of ' + WIN_GOLD, 640, 350);
  ctx.fillText('Gold on board: ' + eco.gold, 640, 382);
  ctx.fillText('Press Enter to sail again.', 640, 440);
  ctx.textAlign = 'left';
}

export function drawTrade(ctx, G) {
  const port = G.dockedPort;
  if (!port) return;
  ctx.fillStyle = 'rgba(8, 24, 38, 0.88)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(port.name + ' — Trading Post', 640, 110);
  ctx.fillStyle = '#f2e8c9';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Gold on board: ' + G.eco.gold + '   Banked: ' + G.eco.banked + ' / ' + WIN_GOLD, 640, 150);
  ctx.font = '16px Georgia, serif';
  const rows = [
    ['1', 'Sell rum', 'get ' + port.prices.rum + ' gold', G.eco.rum + ' in hold'],
    ['2', 'Sell sugar', 'get ' + port.prices.sugar + ' gold', G.eco.sugar + ' in hold'],
    ['3', 'Sell spice', 'get ' + port.prices.spice + ' gold', G.eco.spice + ' in hold'],
    ['4', 'Buy rum', 'pay ' + port.prices.rum + ' gold', 'hold ' + cargoCount(G.eco) + '/24'],
    ['5', 'Buy sugar', 'pay ' + port.prices.sugar + ' gold', 'hold ' + cargoCount(G.eco) + '/24'],
    ['6', 'Buy spice', 'pay ' + port.prices.spice + ' gold', 'hold ' + cargoCount(G.eco) + '/24'],
    ['7', 'Buy 10 cannonballs', 'pay 2 gold', G.eco.balls + ' aboard'],
    ['8', 'Hire 2 crew', 'pay 15 gold', G.eco.crew + ' hands'],
    ['9', 'Patch the hull', 'pay 10 gold', Math.ceil(G.ship.hull) + ' hull'],
    ['0', 'Buy 5 supplies', 'pay 5 gold', G.eco.supplies + ' aboard'],
    ['B', 'Bank all gold', 'safe in the port vault', G.eco.gold + ' on board'],
  ];
  rows.forEach((r, i) => {
    const y = 200 + i * 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9a441';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('[' + r[0] + ']', 380, y);
    ctx.fillStyle = '#f2e8c9';
    ctx.fillText(r[1], 430, y);
    ctx.fillStyle = '#c9b98a';
    ctx.fillText(r[2], 660, y);
    ctx.fillText(r[3], 860, y);
  });
  ctx.fillStyle = '#c9b98a';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press a number key to trade, E or Esc to cast off and sail on.', 640, 600);
  if (G.tradeMsg) {
    ctx.fillStyle = '#ffd25e';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(G.tradeMsg, 640, 640);
  }
  ctx.textAlign = 'left';
}

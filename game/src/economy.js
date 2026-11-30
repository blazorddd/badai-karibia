// Cargo, crew and treasure: the economy of the game. Rum, sugar and spice
// are bought cheap in one port and sold dear in another; cargo weighs the
// ship down while crew speeds her guns and sails. Treasure picked up at sea
// is gold on board until it is banked at a port, and banking 600 wins.

import { clamp, dist, rand } from './util.js';
import { isOnLand, WORLD_W, WORLD_H } from './sea.js';

export const WIN_GOLD = 600;
export const GAME_TIME = 360;

export function createEconomy() {
  return {
    gold: 0,
    banked: 0,
    crew: 8,
    balls: 30,
    rum: 0,
    sugar: 0,
    spice: 0,
    supplies: 10,
    treasure: [],
  };
}

export function cargoCount(eco) {
  return eco.rum + eco.sugar + eco.spice;
}

export function spawnTreasure(eco, sea, n) {
  for (let i = 0; i < n; i++) {
    for (let tries = 0; tries < 20; tries++) {
      const x = 200 + rand(0, WORLD_W - 400);
      const y = 200 + rand(0, WORLD_H - 400);
      if (isOnLand(sea, x, y, 90)) continue;
      eco.treasure.push({
        x,
        y,
        kind: Math.random() < 0.7 ? 'chest' : 'barrel',
        value: 0,
        bob: rand(0, Math.PI * 2),
      });
      const t = eco.treasure[eco.treasure.length - 1];
      t.value = t.kind === 'chest' ? 25 : 8;
      break;
    }
  }
}

export function dropLoot(eco, x, y, value) {
  eco.treasure.push({ x, y, kind: 'chest', value, bob: rand(0, Math.PI * 2) });
}

// Pick up treasure by sailing over it. Returns the gold collected.
export function collectTreasure(eco, shipX, shipY) {
  let got = 0;
  eco.treasure = eco.treasure.filter((t) => {
    if (dist(t.x, t.y, shipX, shipY) < 46) {
      got += t.value;
      if (t.kind === 'barrel') eco.supplies = Math.min(20, eco.supplies + 2);
      return false;
    }
    return true;
  });
  eco.gold += got;
  return got;
}

export function drawTreasure(ctx, eco, cam, time) {
  for (const t of eco.treasure) {
    const x = t.x - cam.x;
    const y = t.y - cam.y;
    if (x < -60 || x > 1340 || y < -60 || y > 780) continue;
    const bob = Math.sin(time * 2 + t.bob) * 3;
    if (t.kind === 'chest') {
      ctx.fillStyle = '#6b4a26';
      ctx.fillRect(x - 12, y - 8 + bob, 24, 16);
      ctx.fillStyle = '#d9a441';
      ctx.fillRect(x - 2, y - 8 + bob, 4, 16);
      ctx.fillStyle = '#f2e8c9';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('+' + t.value, x, y - 14 + bob);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = '#7a5a2e';
      ctx.beginPath();
      ctx.arc(x, y + bob, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3a2a12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y + bob, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    // A glint so treasure is easy to spot on the water.
    ctx.fillStyle = `rgba(255, 220, 120, ${0.4 + 0.3 * Math.sin(time * 4 + t.bob)})`;
    ctx.beginPath();
    ctx.arc(x, y + bob, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Trading at a port. Prices differ per port, so buying low and selling high
// pays. `action` is one of: sell-rum, sell-sugar, sell-spice, buy-balls,
// hire-crew, repair, buy-supplies, bank.
export function trade(eco, port, action) {
  const p = port.prices;
  switch (action) {
    case 'sell-rum':
      if (eco.rum <= 0) return 'No rum in the hold.';
      eco.gold += p.rum;
      eco.rum -= 1;
      return 'Sold 1 rum for ' + p.rum + ' gold.';
    case 'sell-sugar':
      if (eco.sugar <= 0) return 'No sugar in the hold.';
      eco.gold += p.sugar;
      eco.sugar -= 1;
      return 'Sold 1 sugar for ' + p.sugar + ' gold.';
    case 'sell-spice':
      if (eco.spice <= 0) return 'No spice in the hold.';
      eco.gold += p.spice;
      eco.spice -= 1;
      return 'Sold 1 spice for ' + p.spice + ' gold.';
    case 'buy-rum':
      if (eco.gold < p.rum) return 'Not enough gold.';
      if (cargoCount(eco) >= 24) return 'The hold is full.';
      eco.gold -= p.rum;
      eco.rum += 1;
      return 'Bought 1 rum for ' + p.rum + ' gold.';
    case 'buy-sugar':
      if (eco.gold < p.sugar) return 'Not enough gold.';
      if (cargoCount(eco) >= 24) return 'The hold is full.';
      eco.gold -= p.sugar;
      eco.sugar += 1;
      return 'Bought 1 sugar for ' + p.sugar + ' gold.';
    case 'buy-spice':
      if (eco.gold < p.spice) return 'Not enough gold.';
      if (cargoCount(eco) >= 24) return 'The hold is full.';
      eco.gold -= p.spice;
      eco.spice += 1;
      return 'Bought 1 spice for ' + p.spice + ' gold.';
    case 'buy-balls':
      if (eco.gold < 2) return 'Not enough gold.';
      eco.gold -= 2;
      eco.balls += 10;
      return 'Bought 10 cannonballs for 2 gold.';
    case 'hire-crew':
      if (eco.gold < 15) return 'Not enough gold.';
      if (eco.crew >= 24) return 'The crew is full.';
      eco.gold -= 15;
      eco.crew += 2;
      return 'Hired 2 crew for 15 gold.';
    case 'repair':
      if (eco.gold < 10) return 'Not enough gold.';
      eco.gold -= 10;
      return 'Hull patched for 10 gold.';
    case 'buy-supplies':
      if (eco.gold < 5) return 'Not enough gold.';
      eco.gold -= 5;
      eco.supplies = Math.min(20, eco.supplies + 5);
      return 'Bought 5 supplies for 5 gold.';
    case 'bank':
      if (eco.gold <= 0) return 'No gold on board to bank.';
      eco.banked += eco.gold;
      eco.gold = 0;
      return 'Banked your gold at the port.';
    default:
      return '';
  }
}

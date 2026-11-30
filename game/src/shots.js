// Screenshot staging: when the page opens with ?shot=N, the game is placed
// into a scene that shows it at its best, using the same spawn and place
// functions the game itself uses. The render is the game's own code; only
// the starting positions are staged, so the screenshots are real renders.

import { spawnTreasure, dropLoot } from './economy.js';
import { spawnEnemy } from './enemies.js';
import { fireBroadside } from './cannons.js';

export function shotParam() {
  const m = /[?&]shot=(\d)/.exec(window.location.search);
  return m ? parseInt(m[1], 10) : 0;
}

// Stage scene N on the live game state G. Called once after the world is
// built and before the first frame.
export function applyShotPreset(G, n) {
  const { ship, sea, eco, enemies, cannons } = G;
  if (n === 1) {
    // Cover: the ship under sail on the charted sea, an enemy sail on the
    // horizon, the cannon arc drawn toward the mouse, treasure ahead, the
    // crew and cargo panel and the chart all on screen.
    ship.x = 1800;
    ship.y = 1300;
    ship.heading = -0.5;
    ship.sails = 3;
    eco.rum = 6;
    eco.sugar = 4;
    eco.spice = 2;
    eco.crew = 14;
    eco.balls = 30;
    eco.gold = 120;
    eco.banked = 210;
    enemies.length = 0;
    enemies.push({
      kind: 'frigate', name: 'HMS Ironclad', hull: 60, speed: 60,
      color: '#5a6068', sail: '#e8e0c8', guns: 2, range: 330, reward: 45,
      x: 2250, y: 1150, heading: Math.PI * 0.85, fireTimer: 5,
      wanderTimer: 5, wanderDir: 0, hitFlash: 0,
    });
    enemies.push({
      kind: 'sloop', name: 'Black Gull', hull: 40, speed: 90,
      color: '#3d2b1a', sail: '#c9b98a', guns: 1, range: 300, reward: 30,
      x: 1500, y: 1050, heading: 0.4, fireTimer: 5,
      wanderTimer: 5, wanderDir: 0, hitFlash: 0,
    });
    eco.treasure.length = 0;
    dropLoot(eco, 2050, 1450, 25);
    dropLoot(eco, 2150, 1520, 25);
    cannons.aimX = ship.x + 420;
    cannons.aimY = ship.y - 260;
    G.stagedAim = true;
    sea.windDir = -0.7;
    sea.windStrength = 0.8;
  } else if (n === 2) {
    // Broadside: the player has just fired, balls in the air, the enemy
    // close and smoking, a splash where a ball missed.
    ship.x = 1800;
    ship.y = 1300;
    ship.heading = -0.3;
    ship.sails = 3;
    eco.rum = 3;
    eco.sugar = 2;
    eco.crew = 12;
    eco.gold = 85;
    eco.banked = 150;
    enemies.length = 0;
    enemies.push({
      kind: 'galleon', name: 'Santa Fortuna', hull: 55, speed: 50,
      color: '#6b3a1e', sail: '#f0e6cc', guns: 3, range: 360, reward: 70,
      x: 2250, y: 1150, heading: Math.PI * 0.9, fireTimer: 4,
      wanderTimer: 5, wanderDir: 0, hitFlash: 0.4,
    });
    eco.treasure.length = 0;
    cannons.aimX = 2250;
    cannons.aimY = 1150;
    G.stagedAim = true;
    fireBroadside(cannons, ship.x, ship.y, 2250, 1150, true, eco.crew);
    fireBroadside(cannons, 2250, 1150, ship.x, ship.y, false, 0);
    for (let i = 0; i < 10; i++) {
      cannons.particles.push({
        x: 2250 + (Math.random() - 0.5) * 60,
        y: 1150 + (Math.random() - 0.5) * 40,
        vx: 0, vy: -20, life: 0.8, maxLife: 0.9, size: 8, color: 'smoke',
      });
    }
    sea.windDir = -0.5;
    sea.windStrength = 0.75;
  } else if (n === 3) {
    // At port: docked at Port Royale with the trading post open.
    ship.x = 560;
    ship.y = 480;
    ship.heading = 0;
    ship.sails = 0;
    ship.hull = 72;
    eco.rum = 8;
    eco.sugar = 5;
    eco.spice = 3;
    eco.crew = 12;
    eco.gold = 240;
    eco.banked = 320;
    eco.balls = 18;
    enemies.length = 0;
    enemies.push({
      kind: 'sloop', name: 'Black Gull', hull: 40, speed: 80,
      color: '#3d2b1a', sail: '#c9b98a', guns: 1, range: 300, reward: 30,
      x: 1150, y: 900, heading: 0.6, fireTimer: 5,
      wanderTimer: 5, wanderDir: 0, hitFlash: 0,
    });
    eco.treasure.length = 0;
    G.dockedPort = sea.ports[0];
    G.state = 'trade';
    sea.windDir = -0.9;
    sea.windStrength = 0.6;
  } else if (n === 4) {
    // Treasure run: full sail toward a cluster of chests, islands around,
    // an enemy on the horizon, the chart showing the whole sea.
    ship.x = 1500;
    ship.y = 1700;
    ship.heading = -1.1;
    ship.sails = 3;
    eco.crew = 10;
    eco.gold = 60;
    eco.banked = 90;
    enemies.length = 0;
    enemies.push({
      kind: 'frigate', name: 'HMS Ironclad', hull: 60, speed: 70,
      color: '#5a6068', sail: '#e8e0c8', guns: 2, range: 330, reward: 45,
      x: 2000, y: 1500, heading: Math.PI * 0.8, fireTimer: 5,
      wanderTimer: 5, wanderDir: 0, hitFlash: 0,
    });
    eco.treasure.length = 0;
    dropLoot(eco, 1750, 1450, 25);
    dropLoot(eco, 1830, 1400, 25);
    dropLoot(eco, 1900, 1500, 25);
    spawnTreasure(eco, sea, 4);
    cannons.aimX = ship.x + 380;
    cannons.aimY = ship.y - 300;
    G.stagedAim = true;
    sea.windDir = -1.1;
    sea.windStrength = 0.9;
  }
}

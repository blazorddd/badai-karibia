// Enemy ships: navy frigates and rival pirate sloops. They patrol the sea,
// close on the player when he comes over the horizon, and open fire when
// their guns bear. Sinking one leaves floating loot.

import { clamp, dist, angleDiff, rand, pick } from './util.js';
import { isOnLand, WORLD_W, WORLD_H } from './sea.js';

const KINDS = [
  { kind: 'frigate', name: 'HMS Ironclad', hull: 60, speed: 95, color: '#5a6068', sail: '#e8e0c8', guns: 2, range: 330, reward: 45 },
  { kind: 'sloop', name: 'Black Gull', hull: 40, speed: 120, color: '#3d2b1a', sail: '#c9b98a', guns: 1, range: 300, reward: 30 },
  { kind: 'galleon', name: 'Santa Fortuna', hull: 90, speed: 75, color: '#6b3a1e', sail: '#f0e6cc', guns: 3, range: 360, reward: 70 },
];

export function createEnemies() {
  return [];
}

export function spawnEnemy(enemies, playerX, playerY, sea) {
  // Spawn just over the horizon from the player, never on land.
  for (let tries = 0; tries < 20; tries++) {
    const a = rand(0, Math.PI * 2);
    const d = rand(700, 1000);
    const x = clamp(playerX + Math.cos(a) * d, 120, WORLD_W - 120);
    const y = clamp(playerY + Math.sin(a) * d, 120, WORLD_H - 120);
    if (isOnLand(sea, x, y, 60)) continue;
    const base = pick(KINDS);
    enemies.push({
      ...base,
      x,
      y,
      heading: rand(0, Math.PI * 2),
      speed: 0,
      fireTimer: rand(1, 3),
      wanderTimer: rand(3, 7),
      wanderDir: rand(-1, 1),
      hitFlash: 0,
    });
    return;
  }
}

export function updateEnemies(enemies, player, sea, dt, fireAt) {
  for (const e of enemies) {
    const d = dist(e.x, e.y, player.x, player.y);
    const toPlayer = Math.atan2(player.y - e.y, player.x - e.x);
    let wantHeading = e.heading;
    if (d < 520) {
      // Close on the player and try to keep the guns bearing.
      wantHeading = toPlayer;
    } else {
      e.wanderTimer -= dt;
      if (e.wanderTimer <= 0) {
        e.wanderTimer = rand(3, 7);
        e.wanderDir = rand(-1, 1);
      }
      wantHeading = e.heading + e.wanderDir * 0.4 * dt;
    }
    e.heading += clamp(angleDiff(e.heading, wantHeading), -1.4 * dt, 1.4 * dt);
    const targetSpeed = d < 520 ? e.speed : e.speed * 0.55;
    e.speed += (targetSpeed - e.speed) * Math.min(1, dt);
    const nx = e.x + Math.cos(e.heading) * e.speed * dt;
    const ny = e.y + Math.sin(e.heading) * e.speed * dt;
    if (!isOnLand(sea, nx, e.y, 30) && nx > 60 && nx < WORLD_W - 60) e.x = nx;
    if (!isOnLand(sea, e.x, ny, 30) && ny > 60 && ny < WORLD_H - 60) e.y = ny;

    e.fireTimer -= dt;
    if (d < e.range && e.fireTimer <= 0) {
      e.fireTimer = 2.6 + rand(0, 1.2);
      fireAt(e, player.x, player.y);
    }
    if (e.hitFlash > 0) e.hitFlash -= dt;
  }
}

export function drawEnemies(ctx, enemies, cam, time) {
  for (const e of enemies) {
    const x = e.x - cam.x;
    const y = e.y - cam.y;
    if (x < -80 || x > 1360 || y < -80 || y > 800) continue;
    const bob = Math.sin(time * 1.8 + e.x * 0.01) * 2;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(e.heading);
    if (e.hitFlash > 0) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 30);
    // Hull, darker and broader than the player's brig.
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.quadraticCurveTo(18, -15, -10, -14);
    ctx.lineTo(-28, -10);
    ctx.lineTo(-28, 10);
    ctx.lineTo(-10, 14);
    ctx.quadraticCurveTo(18, 15, 32, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, -9);
    ctx.lineTo(-24, -9);
    ctx.moveTo(28, 9);
    ctx.lineTo(-24, 9);
    ctx.stroke();
    // Sails.
    ctx.fillStyle = e.sail;
    ctx.beginPath();
    ctx.moveTo(10, -26);
    ctx.quadraticCurveTo(22, -18, 18, -8);
    ctx.lineTo(-2, -8);
    ctx.quadraticCurveTo(-12, -18, 10, -26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = e.kind === 'frigate' ? '#8a1f1f' : '#111';
    ctx.beginPath();
    ctx.moveTo(-14, -30);
    ctx.lineTo(0, -26);
    ctx.lineTo(-14, -22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Name and hull bar.
    ctx.fillStyle = '#f2e8c9';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(e.name, x, y - 46);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - 24, y - 42, 48, 5);
    ctx.fillStyle = e.hull > 30 ? '#e8b13c' : '#c0392b';
    ctx.fillRect(x - 24, y - 42, 48 * clamp(e.hull / (e.kind === 'galleon' ? 90 : e.kind === 'frigate' ? 60 : 40), 0, 1), 5);
    ctx.textAlign = 'left';
  }
}

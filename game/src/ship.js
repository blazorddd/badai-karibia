// The player's ship: a brig with three sails. Sailing answers the helm at
// once, but speed is the wind's gift: sails full with the wind behind, slow
// work beating into it. Cargo weighs her down; crew keeps her lively.

import { clamp, dist, angleDiff } from './util.js';
import { windFactor, isOnLand, WORLD_W, WORLD_H } from './sea.js';

export function createShip() {
  return {
    x: WORLD_W / 2,
    y: WORLD_H / 2 + 300,
    heading: -Math.PI / 2,
    speed: 0,
    sails: 1,
    hull: 100,
    maxHull: 100,
    radius: 26,
    wakeTimer: 0,
    hitFlash: 0,
    turn: 0,
  };
}

export function shipSpeed(ship, sea, cargo) {
  const cargoLoad = cargo.rum + cargo.sugar + cargo.spice;
  const cargoPenalty = clamp(1 - cargoLoad * 0.012, 0.55, 1);
  const crewBonus = 1 + Math.min(cargo.crew, 24) * 0.006;
  const sailPower = [0, 0.45, 0.75, 1][ship.sails];
  return 150 * sailPower * windFactor(sea, ship.heading) * cargoPenalty * crewBonus;
}

export function updateShip(ship, sea, input, cargo, dt, spawnWake) {
  // Sails: W raises, S lowers.
  if (input.wasPressed('KeyW', 'ArrowUp')) ship.sails = clamp(ship.sails + 1, 0, 3);
  if (input.wasPressed('KeyS', 'ArrowDown')) ship.sails = clamp(ship.sails - 1, 0, 3);

  // Helm: A/D turn. A ship answers faster when she has way on.
  const helm = (input.isDown('KeyA', 'ArrowLeft') ? -1 : 0) + (input.isDown('KeyD', 'ArrowRight') ? 1 : 0);
  const target = shipSpeed(ship, sea, cargo);
  ship.speed += (target - ship.speed) * Math.min(1, dt * 1.6);
  const turnRate = 1.15 * clamp(0.35 + ship.speed / 150, 0.35, 1.2);
  ship.heading += helm * turnRate * dt;
  ship.turn = helm;

  const nx = ship.x + Math.cos(ship.heading) * ship.speed * dt;
  const ny = ship.y + Math.sin(ship.heading) * ship.speed * dt;
  // Land and the chart edge stop her: she slides along instead of beaching.
  if (!isOnLand(sea, nx, ship.y, 30) && nx > 40 && nx < WORLD_W - 40) ship.x = nx;
  if (!isOnLand(sea, ship.x, ny, 30) && ny > 40 && ny < WORLD_H - 40) ship.y = ny;

  ship.wakeTimer -= dt;
  if (ship.speed > 30 && ship.wakeTimer <= 0) {
    ship.wakeTimer = 0.09;
    spawnWake(ship.x - Math.cos(ship.heading) * 26, ship.y - Math.sin(ship.heading) * 26);
  }
  if (ship.hitFlash > 0) ship.hitFlash -= dt;
}

export function drawShip(ctx, ship, sea, cam, time) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  const bob = Math.sin(time * 2 + ship.x * 0.01) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(ship.heading);
  if (ship.hitFlash > 0) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 30);

  // Hull: a dark brig with a gold stripe and a carved bow.
  ctx.fillStyle = '#4a2c14';
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.quadraticCurveTo(18, -13, -8, -12);
  ctx.lineTo(-26, -9);
  ctx.lineTo(-26, 9);
  ctx.lineTo(-8, 12);
  ctx.quadraticCurveTo(18, 13, 30, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, -8);
  ctx.lineTo(-22, -8);
  ctx.moveTo(26, 8);
  ctx.lineTo(-22, 8);
  ctx.stroke();

  // Deck planks.
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = -20; i <= 20; i += 8) {
    ctx.moveTo(i, -9);
    ctx.lineTo(i, 9);
  }
  ctx.stroke();

  // Masts and sails: white canvas, full when the wind is behind.
  const sailFill = ship.sails === 0 ? 0 : 0.55 + 0.45 * windFactor(sea, ship.heading);
  for (const mx of [8, -12]) {
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(mx, 0);
    ctx.lineTo(mx, -26);
    ctx.stroke();
    if (ship.sails > 0) {
      const wdt = 13 * sailFill;
      ctx.fillStyle = '#f4ead0';
      ctx.beginPath();
      ctx.moveTo(mx, -26);
      ctx.quadraticCurveTo(mx + wdt, -20, mx + wdt * 0.8, -8);
      ctx.lineTo(mx - wdt * 0.8, -8);
      ctx.quadraticCurveTo(mx - wdt, -20, mx, -26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(90, 60, 20, 0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Jolly Roger on the stern mast.
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.moveTo(-12, -30);
  ctx.lineTo(2, -26);
  ctx.lineTo(-12, -22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2e8c9';
  ctx.beginPath();
  ctx.arc(-6, -26, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Name tag.
  ctx.fillStyle = '#f2e8c9';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Badai Karibia', x, y - 44);
  ctx.textAlign = 'left';
}

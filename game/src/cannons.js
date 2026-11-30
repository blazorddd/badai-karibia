// Cannons: the firing arc drawn on the water, the broadside, the balls in
// flight, splashes, smoke and the damage they do. A ball that finds a hull
// pays; one that finds only water makes a fine splash.

import { clamp, dist, rand } from './util.js';

export function createCannons() {
  return {
    balls: [],
    particles: [],
    reload: 0,
    reloadTime: 1.2,
    aimX: 0,
    aimY: 0,
  };
}

export function fireBroadside(cannons, fromX, fromY, aimX, aimY, isPlayer, crew) {
  const dx = aimX - fromX;
  const dy = aimY - fromY;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 10) return false;
  const base = Math.atan2(dy, dx);
  const count = isPlayer ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const spread = (i - (count - 1) / 2) * 0.09 + rand(-0.02, 0.02);
    const a = base + spread;
    cannons.balls.push({
      x: fromX + Math.cos(a) * 34,
      y: fromY + Math.sin(a) * 34,
      vx: Math.cos(a) * 520,
      vy: Math.sin(a) * 520,
      fromPlayer: isPlayer,
      life: 1.1,
      damage: 12,
    });
  }
  // Muzzle smoke.
  for (let i = 0; i < 6; i++) {
    cannons.particles.push({
      x: fromX + Math.cos(base) * 40 + rand(-8, 8),
      y: fromY + Math.sin(base) * 40 + rand(-8, 8),
      vx: rand(-20, 20),
      vy: rand(-30, -5),
      life: rand(0.5, 0.9),
      maxLife: 0.9,
      size: rand(6, 12),
      color: 'smoke',
    });
  }
  if (isPlayer) cannons.reload = Math.max(0.7, cannons.reloadTime - Math.min(crew, 24) * 0.02);
  return true;
}

export function spawnWake(particles, x, y) {
  particles.push({
    x: x + rand(-6, 6),
    y: y + rand(-6, 6),
    vx: rand(-8, 8),
    vy: rand(-8, 8),
    life: rand(0.5, 0.9),
    maxLife: 0.9,
    size: rand(4, 9),
    color: 'wake',
  });
}

export function spawnSplash(particles, x, y) {
  for (let i = 0; i < 8; i++) {
    particles.push({
      x,
      y,
      vx: rand(-70, 70),
      vy: rand(-90, -10),
      life: rand(0.3, 0.6),
      maxLife: 0.6,
      size: rand(2, 5),
      color: 'splash',
    });
  }
}

export function spawnBurst(particles, x, y, color) {
  for (let i = 0; i < 14; i++) {
    const a = rand(0, Math.PI * 2);
    const sp = rand(40, 160);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: rand(0.3, 0.7),
      maxLife: 0.7,
      size: rand(2, 5),
      color: color || 'spark',
    });
  }
}

export function updateCannons(cannons, dt, onHit) {
  if (cannons.reload > 0) cannons.reload -= dt;
  for (const b of cannons.balls) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  cannons.balls = cannons.balls.filter((b) => b.life > 0);
  for (const p of cannons.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 40 * dt;
    p.life -= dt;
  }
  cannons.particles = cannons.particles.filter((p) => p.life > 0);
  if (onHit) onHit();
}

// The cannon arc: a cone from the ship toward the aim point, drawn on the
// water so the player can see the range and the spread before firing.
export function drawCannonArc(ctx, cannons, fromX, fromY, cam, range) {
  const dx = cannons.aimX - fromX;
  const dy = cannons.aimY - fromY;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 10) return;
  const base = Math.atan2(dy, dx);
  const spread = 0.16;
  const sx = fromX - cam.x;
  const sy = fromY - cam.y;
  const reach = Math.min(range, d);
  ctx.save();
  ctx.fillStyle = 'rgba(232, 177, 60, 0.13)';
  ctx.strokeStyle = 'rgba(232, 177, 60, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.arc(sx, sy, reach, base - spread, base + spread);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Range ring at the aim point.
  ctx.beginPath();
  ctx.arc(sx + Math.cos(base) * reach, sy + Math.sin(base) * reach, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx + Math.cos(base) * reach - 16, sy + Math.sin(base) * reach);
  ctx.lineTo(sx + Math.cos(base) * reach + 16, sy + Math.sin(base) * reach);
  ctx.moveTo(sx + Math.cos(base) * reach, sy + Math.sin(base) * reach - 16);
  ctx.lineTo(sx + Math.cos(base) * reach, sy + Math.sin(base) * reach + 16);
  ctx.stroke();
  ctx.restore();
}

export function drawBallsAndParticles(ctx, cannons, cam) {
  for (const p of cannons.particles) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    const a = clamp(p.life / p.maxLife, 0, 1);
    if (p.color === 'smoke') {
      ctx.fillStyle = `rgba(220, 220, 220, ${a * 0.5})`;
    } else if (p.color === 'wake') {
      ctx.fillStyle = `rgba(200, 230, 245, ${a * 0.45})`;
    } else if (p.color === 'splash') {
      ctx.fillStyle = `rgba(180, 220, 245, ${a * 0.8})`;
    } else {
      ctx.fillStyle = `rgba(255, 190, 60, ${a})`;
    }
    ctx.beginPath();
    ctx.arc(x, y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const b of cannons.balls) {
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 120, 0.7)';
    ctx.beginPath();
    ctx.arc(x - 2, y - 2, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

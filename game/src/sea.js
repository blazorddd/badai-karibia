// The charted sea: the world, its islands and ports, the wind, and the
// water itself. The sea is drawn as layered waves over a deep blue, with a
// faint chart grid, a compass rose, islands, reefs and port towns.

import { clamp, mulberry32, rand, dist } from './util.js';

export const WORLD_W = 3600;
export const WORLD_H = 2600;

const PORT_NAMES = [
  { name: 'Port Royale', x: 420, y: 480 },
  { name: 'Tortuga', x: 3180, y: 560 },
  { name: 'Nassau', x: 1800, y: 2140 },
];

export function createSea() {
  const rng = mulberry32(20261130);
  const islands = [];
  // A scatter of islands that never sit on a port.
  for (let i = 0; i < 14; i++) {
    const x = 200 + rng() * (WORLD_W - 400);
    const y = 200 + rng() * (WORLD_H - 400);
    if (PORT_NAMES.some((p) => dist(x, y, p.x, p.y) < 420)) continue;
    if (dist(x, y, WORLD_W / 2, WORLD_H / 2) < 420) continue;
    islands.push({
      x,
      y,
      r: 60 + rng() * 110,
      bumps: Array.from({ length: 9 }, () => 0.75 + rng() * 0.5),
    });
  }
  const reefs = [];
  for (let i = 0; i < 10; i++) {
    reefs.push({
      x: 200 + rng() * (WORLD_W - 400),
      y: 200 + rng() * (WORLD_H - 400),
      r: 26 + rng() * 30,
    });
  }
  const ports = PORT_NAMES.map((p) => ({
    name: p.name,
    x: p.x,
    y: p.y,
    r: 90,
    prices: {
      rum: 6 + Math.floor(rng() * 5),
      sugar: 4 + Math.floor(rng() * 4),
      spice: 9 + Math.floor(rng() * 6),
    },
  }));
  return {
    time: 0,
    islands,
    reefs,
    ports,
    windDir: -Math.PI / 4,
    windStrength: 0.7,
    windTarget: -Math.PI / 4,
    windTimer: 0,
  };
}

export function updateWind(sea, dt) {
  sea.time += dt;
  sea.windTimer -= dt;
  if (sea.windTimer <= 0) {
    sea.windTimer = rand(14, 26);
    sea.windTarget = sea.windDir + rand(-0.9, 0.9);
  }
  const turn = clamp(sea.windTarget - sea.windDir, -dt * 0.08, dt * 0.08);
  sea.windDir += turn;
  sea.windStrength = clamp(sea.windStrength + rand(-0.02, 0.02) * dt, 0.35, 1);
}

// How well the wind fills the sails for a ship heading `heading`:
// 1 with the wind at the back, 0.25 straight into it.
export function windFactor(sea, heading) {
  const d = Math.cos(heading - sea.windDir);
  return clamp(0.55 + 0.45 * d, 0.25, 1);
}

export function isOnLand(sea, x, y, pad) {
  for (const isl of sea.islands) {
    if (dist(x, y, isl.x, isl.y) < isl.r + (pad || 0)) return true;
  }
  for (const p of sea.ports) {
    if (dist(x, y, p.x, p.y) < p.r * 0.55 + (pad || 0)) return true;
  }
  return false;
}

export function drawSea(ctx, sea, cam) {
  const { x: cx, y: cy, w, h } = cam;
  // Deep water gradient.
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#164a72');
  g.addColorStop(0.55, '#0f3a5e');
  g.addColorStop(1, '#0a2c4c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Faint chart grid, drawn in world space.
  ctx.strokeStyle = 'rgba(242, 232, 201, 0.07)';
  ctx.lineWidth = 1;
  const grid = 200;
  const x0 = Math.floor(cx / grid) * grid;
  const y0 = Math.floor(cy / grid) * grid;
  ctx.beginPath();
  for (let gx = x0; gx < cx + w + grid; gx += grid) {
    ctx.moveTo(gx - cx, 0);
    ctx.lineTo(gx - cx, h);
  }
  for (let gy = y0; gy < cy + h + grid; gy += grid) {
    ctx.moveTo(0, gy - cy);
    ctx.lineTo(w, gy - cy);
  }
  ctx.stroke();

  // Rolling wave lines, two layers drifting with the wind.
  for (let layer = 0; layer < 2; layer++) {
    const alpha = layer === 0 ? 0.10 : 0.07;
    ctx.strokeStyle = `rgba(180, 220, 245, ${alpha})`;
    ctx.lineWidth = layer === 0 ? 2 : 3;
    const spacing = layer === 0 ? 90 : 140;
    const speed = layer === 0 ? 26 : 14;
    const off = (sea.time * speed) % spacing;
    ctx.beginPath();
    for (let wy = -spacing + off; wy < h + spacing; wy += spacing) {
      for (let wx = 0; wx <= w; wx += 32) {
        const wave = Math.sin((wx + sea.time * 40 + layer * 90) * 0.012 + wy * 0.02) * 6;
        const px = wx;
        const py = wy + wave;
        if (wx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
  }

  // World edge: the chart ends in a drawn border.
  ctx.strokeStyle = 'rgba(242, 232, 201, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-cx, -cy, WORLD_W, WORLD_H);

  // Reefs: pale shallow patches with jagged rock.
  for (const reef of sea.reefs) {
    const rx = reef.x - cx;
    const ry = reef.y - cy;
    if (rx < -120 || rx > w + 120 || ry < -120 || ry > h + 120) continue;
    ctx.fillStyle = 'rgba(120, 190, 200, 0.20)';
    ctx.beginPath();
    ctx.arc(rx, ry, reef.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d6b52';
    ctx.beginPath();
    ctx.arc(rx - reef.r * 0.3, ry, reef.r * 0.35, 0, Math.PI * 2);
    ctx.arc(rx + reef.r * 0.35, ry + reef.r * 0.2, reef.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Islands: sand ring, green body, palm dots.
  for (const isl of sea.islands) {
    const ix = isl.x - cx;
    const iy = isl.y - cy;
    if (ix < -260 || ix > w + 260 || iy < -260 || iy > h + 260) continue;
    ctx.fillStyle = '#d9c27a';
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const rr = isl.r * isl.bumps[i % 9];
      const px = ix + Math.cos(a) * rr;
      const py = iy + Math.sin(a) * rr * 0.8;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4d7a3a';
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const rr = isl.r * 0.72 * isl.bumps[i % 9];
      const px = ix + Math.cos(a) * rr;
      const py = iy + Math.sin(a) * rr * 0.8;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    // Palm trees.
    ctx.strokeStyle = '#2e5230';
    ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      const px = ix + (k - 1) * isl.r * 0.3;
      const py = iy - isl.r * 0.15 + k * 6;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - 14);
      ctx.moveTo(px, py - 14);
      ctx.lineTo(px - 8, py - 20);
      ctx.moveTo(px, py - 14);
      ctx.lineTo(px + 8, py - 20);
      ctx.stroke();
    }
  }

  // Ports: a town on the shore with a dock and an anchor mark.
  for (const port of sea.ports) {
    const px = port.x - cx;
    const py = port.y - cy;
    if (px < -260 || px > w + 260 || py < -260 || py > h + 260) continue;
    ctx.fillStyle = '#d9c27a';
    ctx.beginPath();
    ctx.arc(px, py, port.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b98a4a';
    ctx.beginPath();
    ctx.arc(px, py, port.r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    // Little houses.
    ctx.fillStyle = '#7a4a2b';
    for (let k = 0; k < 5; k++) {
      const hx = px + Math.cos(k * 1.9) * port.r * 0.4;
      const hy = py + Math.sin(k * 1.9) * port.r * 0.35;
      ctx.fillRect(hx - 8, hy - 8, 16, 14);
      ctx.fillStyle = '#5d3418';
      ctx.beginPath();
      ctx.moveTo(hx - 10, hy - 8);
      ctx.lineTo(hx, hy - 16);
      ctx.lineTo(hx + 10, hy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7a4a2b';
    }
    // Dock reaching into the sea.
    ctx.fillStyle = '#6b4a26';
    ctx.fillRect(px + port.r * 0.4, py - 8, 70, 16);
    // Anchor mark and name.
    ctx.fillStyle = '#f2e8c9';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚓ ' + port.name, px, py - port.r - 10);
    ctx.textAlign = 'left';
  }
}

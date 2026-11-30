// Badai Karibia: the game loop. Owns the game state, the camera, the win and
// lose conditions, and wires input, sea, ship, enemies, cannons, economy and
// HUD together. The simulation runs at the display's frame rate with a
// clamped delta so the helm always answers at once.

import { createInput } from './input.js';
import { createSea, updateWind, drawSea, WORLD_W, WORLD_H } from './sea.js';
import { createShip, updateShip, drawShip } from './ship.js';
import { createEnemies, spawnEnemy, updateEnemies, drawEnemies } from './enemies.js';
import {
  createCannons, fireBroadside, spawnWake, spawnSplash, spawnBurst,
  updateCannons, drawCannonArc, drawBallsAndParticles,
} from './cannons.js';
import {
  createEconomy, spawnTreasure, collectTreasure, dropLoot, trade,
  drawTreasure, WIN_GOLD, GAME_TIME,
} from './economy.js';
import { createHud, pushMessage, drawHud, drawTitle, drawEnd, drawTrade } from './hud.js';
import { playCannon, playSplash, playHit, playCoin, playDock, playWin, playLose, toggleMute } from './audio.js';
import { shotParam, applyShotPreset } from './shots.js';
import { clamp, dist } from './util.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newGame() {
  const sea = createSea();
  const ship = createShip();
  const enemies = createEnemies();
  const cannons = createCannons();
  const eco = createEconomy();
  spawnTreasure(eco, sea, 10);
  spawnEnemy(enemies, ship.x, ship.y, sea);
  spawnEnemy(enemies, ship.x, ship.y, sea);
  return {
    sea,
    ship,
    enemies,
    cannons,
    eco,
    hud: createHud(),
    state: 'title',
    timeLeft: GAME_TIME,
    time: 0,
    cam: { x: 0, y: 0, w: 1280, h: 720 },
    shake: 0,
    dockedPort: null,
    tradeMsg: '',
    spawnTimer: 6,
    supplyTimer: 45,
    won: false,
  };
}

let G = newGame();
const input = createInput(canvas);
const shot = shotParam();
if (shot > 0) {
  applyShotPreset(G, shot);
  G.state = G.state === 'trade' ? 'trade' : 'playing';
  pushMessage(G.hud, 'Badai Karibia: bank ' + WIN_GOLD + ' gold at a port to win.');
}

function resetGame() {
  G = newGame();
  G.state = 'playing';
  pushMessage(G.hud, 'Set sail! Bank ' + WIN_GOLD + ' gold at a port to win.');
}

function nearestPort() {
  for (const p of G.sea.ports) {
    if (dist(G.ship.x, G.ship.y, p.x, p.y) < p.r + 60) return p;
  }
  return null;
}

function firePlayer() {
  if (G.cannons.reload > 0 || G.eco.balls <= 0) return;
  const aimX = G.cam.x + input.mouseX;
  const aimY = G.cam.y + input.mouseY;
  G.cannons.aimX = aimX;
  G.cannons.aimY = aimY;
  if (fireBroadside(G.cannons, G.ship.x, G.ship.y, aimX, aimY, true, G.eco.crew)) {
    G.eco.balls -= 3;
    playCannon();
  }
}

function update(dt) {
  G.time += dt;
  // Messages age out.
  for (const m of G.hud.messages) m.life -= dt;
  G.hud.messages = G.hud.messages.filter((m) => m.life > 0);

  if (G.state === 'title') {
    if (input.wasPressed('Enter', 'Space') || input.wasPressed('Mouse')) resetGame();
    return;
  }
  if (G.state === 'won' || G.state === 'lost') {
    if (input.wasPressed('Enter')) resetGame();
    return;
  }
  if (input.wasPressed('KeyM')) {
    const muted = toggleMute();
    pushMessage(G.hud, muted ? 'Sound muted.' : 'Sound on.');
  }
  if (G.state === 'trade') {
    const port = G.dockedPort;
    const keyMap = {
      Digit1: 'sell-rum', Digit2: 'sell-sugar', Digit3: 'sell-spice',
      Digit4: 'buy-rum', Digit5: 'buy-sugar', Digit6: 'buy-spice',
      Digit7: 'buy-balls', Digit8: 'hire-crew', Digit9: 'repair',
      Digit0: 'buy-supplies', KeyB: 'bank',
    };
    for (const [code, action] of Object.entries(keyMap)) {
      if (input.wasPressed(code)) {
        const msg = trade(G.eco, port, action);
        if (action === 'repair' && msg.startsWith('Hull patched')) G.ship.hull = G.ship.maxHull;
        if (action === 'bank' && msg.startsWith('Banked')) playCoin();
        G.tradeMsg = msg;
        if (G.eco.banked >= WIN_GOLD) {
          G.state = 'won';
          G.won = true;
          playWin();
        }
      }
    }
    if (input.wasPressed('KeyE', 'Escape')) {
      G.state = 'playing';
      G.dockedPort = null;
      G.tradeMsg = '';
      pushMessage(G.hud, 'Cast off! The sea is waiting.');
    }
    return;
  }

  // Playing.
  if (input.wasPressed('KeyP')) {
    G.state = 'paused';
    return;
  }
  updateWind(G.sea, dt);
  updateShip(G.ship, G.sea, input, G.eco, dt, (x, y) => spawnWake(G.cannons.particles, x, y));

  // Aim follows the mouse, unless a screenshot preset staged the aim.
  if (!G.stagedAim) {
    G.cannons.aimX = G.cam.x + input.mouseX;
    G.cannons.aimY = G.cam.y + input.mouseY;
  }
  if (input.wasPressed('Mouse', 'Space')) firePlayer();

  // Dock at a port.
  if (input.wasPressed('KeyE')) {
    const port = nearestPort();
    if (port) {
      G.state = 'trade';
      G.dockedPort = port;
      G.tradeMsg = '';
      playDock();
      pushMessage(G.hud, 'Docked at ' + port.name + '.');
    }
  }

  // Enemies close, shoot, and sink.
  updateEnemies(G.enemies, G.ship, G.sea, dt, (e, tx, ty) => {
    fireBroadside(G.cannons, e.x, e.y, tx, ty, false, 0);
    playCannon();
  });
  G.spawnTimer -= dt;
  if (G.enemies.length < 3 && G.spawnTimer <= 0) {
    G.spawnTimer = 8;
    spawnEnemy(G.enemies, G.ship.x, G.ship.y, G.sea);
  }

  // Cannonballs: move, hit ships, or splash into the sea.
  updateCannons(G.cannons, dt, () => {
    for (const b of G.cannons.balls) {
      if (b.fromPlayer) {
        for (const e of G.enemies) {
          if (dist(b.x, b.y, e.x, e.y) < 34) {
            e.hull -= b.damage;
            e.hitFlash = 0.25;
            b.life = 0;
            spawnBurst(G.cannons.particles, b.x, b.y, 'spark');
            playHit();
            G.shake = Math.max(G.shake, 3);
            if (e.hull <= 0) {
              G.enemies.splice(G.enemies.indexOf(e), 1);
              dropLoot(G.eco, e.x, e.y, e.reward);
              G.eco.gold += 10;
              pushMessage(G.hud, e.name + ' sunk! Her treasure floats on the water.');
              playCoin();
            }
            break;
          }
        }
      } else if (dist(b.x, b.y, G.ship.x, G.ship.y) < 30) {
        G.ship.hull -= b.damage;
        G.ship.hitFlash = 0.3;
        b.life = 0;
        spawnBurst(G.cannons.particles, b.x, b.y, 'spark');
        playHit();
        G.shake = Math.max(G.shake, 6);
        if (G.ship.hull <= 0) {
          G.ship.hull = 0;
          G.state = 'lost';
          playLose();
        }
      }
      if (b.life <= 0 && b.life > -0.05 && Math.random() < 0.5) spawnSplash(G.cannons.particles, b.x, b.y);
    }
    // Balls that flew past their range splash where they die.
    for (const b of G.cannons.balls) {
      if (b.life <= 0.02 && b.life > 0) spawnSplash(G.cannons.particles, b.x, b.y);
    }
  });

  // Treasure pickup.
  const got = collectTreasure(G.eco, G.ship.x, G.ship.y);
  if (got > 0) {
    playCoin();
    pushMessage(G.hud, 'Picked up treasure: +' + got + ' gold.');
  }

  // Supplies feed the crew; an unfed crew deserts.
  G.supplyTimer -= dt;
  if (G.supplyTimer <= 0) {
    G.supplyTimer = 45;
    const need = Math.ceil(G.eco.crew / 8);
    if (G.eco.supplies >= need) {
      G.eco.supplies -= need;
    } else if (G.eco.crew > 4) {
      G.eco.crew -= 1;
      pushMessage(G.hud, 'No supplies! A crewman deserts.');
    }
  }

  // The clock.
  G.timeLeft -= dt;
  if (G.timeLeft <= 0) {
    G.timeLeft = 0;
    G.state = G.eco.banked >= WIN_GOLD ? 'won' : 'lost';
    if (G.state === 'won') playWin();
    else playLose();
  }

  // Camera follows the ship, clamped to the chart.
  const cam = G.cam;
  cam.x = clamp(G.ship.x - cam.w / 2, -80, WORLD_W - cam.w + 80);
  cam.y = clamp(G.ship.y - cam.h / 2, -80, WORLD_H - cam.h + 80);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 14);
}

function render() {
  const cam = G.cam;
  const shX = G.shake > 0 ? (Math.random() - 0.5) * G.shake : 0;
  const shY = G.shake > 0 ? (Math.random() - 0.5) * G.shake : 0;
  const view = { x: cam.x + shX, y: cam.y + shY, w: cam.w, h: cam.h };
  ctx.clearRect(0, 0, 1280, 720);

  if (G.state === 'title') {
    drawSea(ctx, G.sea, { x: 900, y: 700, w: 1280, h: 720 });
    drawTitle(ctx);
    return;
  }

  drawSea(ctx, G.sea, view);
  drawTreasure(ctx, G.eco, view, G.time);
  drawEnemies(ctx, G.enemies, view, G.time);
  drawShip(ctx, G.ship, G.sea, view, G.time);
  if (G.state === 'playing') {
    drawCannonArc(ctx, G.cannons, G.ship.x, G.ship.y, view, 420);
  }
  drawBallsAndParticles(ctx, G.cannons, view);
  drawHud(ctx, G);

  if (G.state === 'paused') {
    ctx.fillStyle = 'rgba(8, 24, 38, 0.7)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#f2e8c9';
    ctx.font = 'bold 48px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BECALMED — PAUSED', 640, 360);
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Press P to sail on.', 640, 400);
    ctx.textAlign = 'left';
  }
  if (G.state === 'trade') drawTrade(ctx, G);
  if (G.state === 'won' || G.state === 'lost') drawEnd(ctx, G.state === 'won', G.eco, G.timeLeft);
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Expose the state for the screenshot helper and debugging.
window.__badai = { get state() { return G; }, reset: resetGame };
requestAnimationFrame(frame);

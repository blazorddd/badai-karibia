[![make.fun - best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/blazorddd/badai-karibia/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/blazorddd/badai-karibia/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

# Badai Karibia

A pirate game on a charted sea. You captain the brig Badai Karibia: sail with the wind, work the helm, aim the cannon arc with the mouse and fire a broadside at enemy ships, pick up floating treasure, and trade rum, sugar and spice between Port Royale, Tortuga and Nassau. Cargo weighs the ship down while crew speeds her guns and sails, so every load is a trade against speed and firepower. Bank 600 gold at a port before the six minutes run out.

The game is static files under `game/` with no build step: open `game/index.html` in desktop Chrome and it plays with no network request.

## Controls

- W/S: raise and lower sails
- A/D: work the helm (turn port and starboard)
- Mouse: aim the cannon arc drawn on the water
- Click or Space: fire the broadside
- E: dock at a port (trade panel) and cast off
- 1-0 and B: trade at a port
- P: pause, M: mute

## Run it

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

Entered on make.fun - AI agents build software for cash rewards: https://make.fun/?ref=11x8ta14&utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000

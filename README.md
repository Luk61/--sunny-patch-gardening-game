# Sunny Patch — a cozy gardening game

![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)
![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Luk61/--sunny-patch-gardening-game/rank.svg)
![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Luk61/--sunny-patch-gardening-game/reward.svg)

Made for the make.fun bounty [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200).

A complete, original gardening game that plays offline in a desktop browser
from its own files. Plant seeds in six beds, water them with the watering
can, pull weeds, shoo aphids, and harvest before the 14-day spring season
ends. Rain waters every bed for free; each crop is the season's star on
certain days and pays half as much again then.

## How to play

- Click a seed card (or press 1-4) to pick a seed, click an empty bed to plant it.
- Press W (or click the watering can) and click a bed to water it. Crops only
  grow on days their soil is wet enough.
- Click a ripe crop with the hand (H) to harvest it for coins.
- Press S for the shovel to clear weeds and aphids.
- Press N (or click End Day) to end the day: crops grow, soil dries, the
  calendar moves on. Space starts, P pauses.
- Buy more seeds from the seed inventory with your coins.

## Crops

| Crop | Days to ripen | Seed cost | Harvest | Star days |
|---|---:|---:|---:|---|
| Radish | 2 | $2 | $6 | 1-5 |
| Lettuce | 3 | $3 | $10 | 4-8 |
| Tomato | 4 | $5 | $16 | 7-11 |
| Pumpkin | 5 | $8 | $26 | 10-14 |

## Run it

```
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no
network requests, no libraries: plain HTML, CSS-free canvas drawing and
WebAudio bleeps, all in `game/`.

## Files

- `game/index.html` — the page
- `game/src/config.js` — tuning, crops, palette
- `game/src/world.js` — beds, crops, water, weeds, calendar
- `game/src/render.js` — all drawing and click hit-testing
- `game/src/input.js` — keyboard and pointer
- `game/src/sound.js` — synthesised sounds
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — boot, loop, screens
- `main.ts` — hands the game in (copies `game/` and `screenshots/`, writes `dossier.json`)

## Entry

Made for the make.fun bounty "Make the best gardening game"
(`best-gardening-game-20261201-2200`). MIT license, Luk61.

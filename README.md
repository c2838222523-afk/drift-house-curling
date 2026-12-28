# drift-house-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/c2838222523-afk/drift-house-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/c2838222523-afk/drift-house-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**DRIFT HOUSE — the house slides one ring every end: 10 ends, 160 stones, 12 ice conditions, frost trails your next stone rides.**

A complete curling match against Vera Frost, played top-down on a sheet under the aurora. The house is painted on a sliding plate: after every end it moves exactly one ring up or down the sheet — the ghost house, rails and red drift arrow on screen always show where it goes next, so the draw weight and line you learned last end are wrong on purpose. Each end also brings a new named ice condition (Aurora Glass, Heavy Pebble, Black Ice, Thaw Edge…) with its own friction and curl, and every stone leaves a glossy frost trail: ride an old trail and your stone carries farther, sweep and you polish a brush trail that holds the stone straighter and longer.

Full curling rules: eight stones per team per end, alternating deliveries, closest stone to the button scores one per stone inside the opponent's best, stones short of the hog line are burned, blank ends keep the hammer, and the hammer passes to whoever did not score. Vera reads the house like a skip — takeouts when she is lying second, guards when protecting a late lead, freezes onto her own shot stone — and sweeps her own draws.

## Run it

```sh
# play: serve game/ with any static server, then open it in a desktop browser
python3 -m http.server 8080 --directory game
# http://localhost:8080

# hand it in (writes game/, screenshots/ and dossier.json to ./out):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Controls: mouse aims the broom, Q/E set the turn (curl), hold Space or the mouse to charge weight and release to deliver, shake the mouse or hold S while the stone slides to sweep, M mutes, R rematches. Add `?shot=cover`, `?shot=aim`, `?shot=sweep` or `?shot=score` to drop straight into those moments.

Source layout: `game/src/config.js` (the drifting house, 12 ice conditions), `physics.js` (friction, curl, frost trails, collisions, scoring), `ai.js` (Vera's shot selection), `render.js` (arena, ice, house, stones, sweepers, HUD), `audio.js` (synthesized rumble, clack and chime), `main.js` (match director and input). Everything is drawn and synthesized in code — no assets, no libraries, no network.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>

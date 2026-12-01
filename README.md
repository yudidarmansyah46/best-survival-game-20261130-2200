# Emberfall — Survive the Ashen Vale

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/yudidarmansyah46/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/yudidarmansyah46/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

**Emberfall** is an original 2D canvas survival game built for the
[make.fun best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200).

Wren the lantern-keeper wakes in the Ashen Vale, where night belongs to
the wolves. Gather wood, stone, berries and fibre by day; build a
campfire before dark; craft a torch and a spear; cook berry stew at the
fire; eat, or hunger will finish what the wolves start. Every day the
sun sets a little sooner in your mind — survive as many days as you can.

## How to play

- **WASD / arrows** — walk the vale
- **E / click a tree, rock, bush or shrub** — gather it (wood, stone, berries, fibre)
- **1** — craft a torch (1 wood + 1 fibre): wider light, wolves keep off
- **2** — craft a spear (2 wood + 1 stone): fight back
- **3** — build a campfire (3 wood + 2 stone): safe light, wolves will not enter it
- **4** — cook berry stew at a campfire (2 berries): +58 food, +12 health
- **Space / click a wolf** — strike with the spear (or shove without one)
- **Q** — eat a berry (+26 food) · **X** — eat meat (+22) · **C** — eat stew (+58)
- **P** — pause · **M** — mute · **R** — survive again after the vale claims you

Wolves hunt after dark and keep their distance from campfire light and
a lit torch. A wolf driven off drops meat. Resources regrow after a
while. Hunger drains across the day; starving drains health.

## Play it

Serve `game/` with any static HTTP server and open `game/index.html` in
a desktop browser. Everything it loads is a file under `game/` — no
network requests, no libraries, all art drawn in code and all sounds
synthesized with WebAudio.

```sh
cd game && python3 -m http.server 8080
```

## Layout

- `game/index.html` — the page, loads the game as local ES modules
- `game/src/main.js` — game loop and state machine (title, playing, paused, over)
- `game/src/config.js` — tuning numbers, recipes and costs
- `game/src/world.js` — the seeded vale: pines, rocks, bushes, pond, ground
- `game/src/player.js` — Wren: movement, gathering, eating, crafting
- `game/src/creatures.js` — the wolves: hunting, firelight, bites
- `game/src/render.js` — all canvas drawing: vale, characters, night light, HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects
- `game/src/shots.js` — deterministic screenshot states (`?shot=start|day|night|end`)
- `game/src/random.js` — seeded random generator
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
- `screenshots/` — four real renders of the game (title, day, night, game over)

## License

MIT — see [LICENSE](LICENSE).

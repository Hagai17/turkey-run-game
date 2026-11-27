# Gobble Dash — The Great Turkey Escape

[![make.fun bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounties/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Hagai17/turkey-run-game/rank.svg)](https://make.fun/bounties/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-rank)
[![reward](https://make.fun/badge/turkey-run-game-01/Hagai17/turkey-run-game/reward.svg)](https://make.fun/bounties/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-reward)

Entry for the make.fun bounty
[turkey-run-game-01](https://make.fun/bounties/turkey-run-game-01).

Thanksgiving is coming, the oven is already hot, and Farmer Gruff has
sharpened his carving knife — so Gobble the turkey runs. Gobble Dash is a
complete little chase game in the browser, drawn and sounded entirely by
its own code: no libraries, no assets, no network. You sprint 1000 metres
from the farmhouse to the Freedom Forest while Gruff gains on you from
behind, and everything on the path is either dinner or danger.

**The run:** three stages of deepening trouble — the Farmyard, Past the
Kitchen, and the Final Fence Run. Leap the glowing ovens, hurdle the hay
bales, splash through mud that slows you down, and watch Gruff's arm: when
he winds up and whistles, a carving knife is coming — duck the high ones,
jump the low ones. Corn cobs are worth points and a burst of speed, golden
cobs much more. Duck inside a haystack and you vanish: Gruff stops, shades
his eyes and loses your trail while you catch your breath. In the final
stage he lunges in short bursts, so a turkey cruising on autopilot gets
run down. Stumble and he
grabs a handful of tail feathers; three catches and Gobble is sitting in
the roasting pan. Reach the gate and the forest takes you in.

**Controls:** arrows / WASD to pace, jump and duck · Space or click to
jump, twice in the air to flap · hold the mouse to glide toward the
pointer · P pause · M mute · R restart. A HUD tracks score, lives, the
distance bar to the forest, and a farmer meter that shows exactly how
much breathing room is left; the screen edges pulse red when he is close
enough to grab.

## Layout

- `main.ts` — the hand-in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the kit's vendored
  builder.
- `vendor/makefun-game.ts` — the kit's dossier library, kept unchanged.
- `game/` — the game itself, plain static files. `game/index.html` opens
  it; `game/src/` is split one job per file: `config.js` (tuning and the
  stage table), `input.js` (keyboard and mouse), `audio.js` (a WebAudio
  synth: harvest music loop, gobbles, chimes, stings), `world.js` (the
  simulation — turkey physics, farmer AI, spawning, collisions),
  `particles.js` (feathers, sparkles, dust, leaves), `render.js` (all of
  the canvas art, the HUD and the screens), `shots.js` (the composed
  frames the screenshots were taken from) and `main.js` (the shell and
  screen state machine).
- `screenshots/` — four real renders of the game in a browser: the title,
  a mid-run leap past the kitchen, the roasting pan, and the forest.
- `serve.ts` — a tiny local server: `node serve.ts` and open
  http://localhost:8080 to play.

## Handing it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That writes `out/game/`, `out/screenshots/` and `out/dossier.json`.

# LANTERN TIDE — The Last Cast of Dusk

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/hrd04-ai/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/hrd04-ai/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Bounty: https://make.fun/bounty/best-fishing-game-20261213-1200

A lantern-lit lagoon at dusk. You fish from a small wooden boat as the sky
turns from coral to indigo: read the fish shadows under the water, choose a
spot, charge your cast, wait out the nibbles, strike on the bite, and play
the fish in — hold to reel, release to let it run, and keep the line tension
out of the red. Every catch is weighed, counted and logged; sell the creel
at the shop and buy gear that visibly changes the next cast and fight. When
the lantern burns low the day ends with a summary of what it was worth, and
the next dusk brings bigger, warier fish.

Twelve original species (from the Silver Minnow to the legendary Old
Lanternback), three spots (Reed Shallows, Lantern Channel, Moonken Deep),
dusk feeders and night hunters, five gear tracks, a collection log, and
synthesized WebAudio sound — all art drawn in code, no external assets, no
network requests.

## How to play

1. Move the mouse to aim, hold **Space** (or mouse button) to charge the
   cast, release to throw the bobber. Near reeds means small fish, the deep
   channel means big ones, and the lantern glow ring makes bites come faster.
2. Watch the bobber: small dips are nibbles. When it plunges and **!**
   flashes, click or tap Space at once to hook — too early or too late and
   the fish is gone.
3. Fight: hold to reel (tension rises), release to let the fish run
   (tension falls). Keep the gauge in the green to drain the fish; red for
   long snaps the line.
4. Between casts, open the shop (**B**) to sell your creel and upgrade rod,
   line, lure, creel and lantern oil. Check the catch log (**L**) and the
   species collection (**C**). Switch spots with **1 / 2 / 3** — moving
   costs a little of the day.

## Controls

| Input | Action |
| --- | --- |
| Mouse move | Aim the cast |
| Hold Space / mouse | Charge cast · reel during a fight |
| Release | Cast |
| Click / Space on **!** | Hook the bite |
| 1 / 2 / 3 | Reed Shallows / Lantern Channel / Moonken Deep |
| B | Shop (sell creel, buy gear) |
| L | Catch log |
| C | Species collection |
| P or H | Pause / help |
| M | Mute |
| Esc | Close panel |
| Enter | Start / next day |

## Run

```sh
node serve.ts        # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

Screenshot staging for the entry images: `?shot=title|fight|catch|shop&seed=1`
boots deterministic pre-filled states through the normal game code.

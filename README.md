# Pippa and the Paper Moon

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/blacksky2301/pippa-paper-moon/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/blacksky2301/pippa-paper-moon/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

A point-and-click adventure for the [make.fun bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000): the paper moon has fallen into the lantern canal and dawn is ten minutes away. Pippa, the small keeper with the red scarf, must fish the moon out, light a ferryman cat's lantern, trade a paper crane for a kite frame, build a moon-kite in her inventory, and launch it from the rooftop before the sun rises.

## How to play

- **Click a verb, click a thing** — Walk to / Look at / Take / Use / Talk to, the classic verb bar. Pippa walks to what you clicked and acts when she arrives. Hovering any hotspot names it with the current verb.
- **Inventory strip** along the bottom: click an item, then click a thing in the scene to use it there; click two items together to combine them (string + frame, then moon + kite).
- **Three painted scenes** — Lantern Canal Dock, Lantern Market, the kite-maker's rooftop — with Miso the ferryman cat and Wren the kite-seller to talk to.
- **Six linked puzzles** against a visible dawn countdown. Score is puzzles × 150, plus a dawn bonus for minutes of night left, minus 50 per hint. The objective ladder at the top fills one moon per puzzle.
- **Keys:** 1–5 verbs · H hint · M mute · R restart. Click advances dialogue.

Every object is used twice: the matches light the dock lantern and later the rooftop brazier whose warm air lifts the kite; the paper crane is a keepsake and the trade that earns the frame. Wrong verbs and wrong combinations answer with a line, never a dead end — but standing still loses, because dawn does not wait.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files and all art and sound are generated in code (canvas paper-cut scenes + synthesised WebAudio).

## Layout

- `game/index.html` — the page, one canvas
- `game/src/data.js` — items, scenes, hotspots, dialogue, the six-puzzle chain
- `game/src/sim.js` — pure game logic: verbs, combining, hints, dawn clock, score
- `game/src/render.js` — everything drawn: painted scenes, Pippa, Miso, Wren, verb bar, inventory strip, dialogue, cover, ending
- `game/src/audio.js` — synthesised WebAudio: night bed, splashes, chimes, launch
- `game/src/game.js` — input, walking, dialogue flow, deterministic screenshot staging
- `main.ts` — the hand-in program (Node 22): copies `game/` and the screenshots named in `shots.json` to `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game (cover, dock dialogue, rooftop launch, moon home)

## License

MIT — see [LICENSE](LICENSE).

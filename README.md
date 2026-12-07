# Sundown Strikers

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/marwankickup/sundown-strikers/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/marwankickup/sundown-strikers/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A complete 5-a-side soccer game that plays offline in a desktop browser:
**Sundown Strikers** (amber) vs **Harbor City** (teal), one three-minute half
under the floodlights. Control the player nearest the ball, pass, sprint,
shoot and slide-tackle your way to the final whistle.

## How to play

Serve `game/` with any static server and open `game/index.html`:

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

- **WASD / Arrow keys** — move the controlled player (ringed in white)
- **SHIFT** — sprint (drains stamina, shown under the player)
- **SPACE** — pass to the best-placed teammate
- **Mouse click / K** — shoot toward the mouse
- **X / J** — slide tackle
- **P** — pause, **R** — restart, **M** — mute

The match ends when the clock reaches 00:00. Goals pause the clock for a
celebration while the crowd leaps and confetti falls.

## What is inside

- `game/index.html` — the page shell
- `game/src/config.js` — every tuning number in one place
- `game/src/input.js` — keyboard and mouse input
- `game/src/audio.js` — synthesised sounds (kick, whistle, crowd, horn)
- `game/src/physics.js` — ball and player physics, goals, tackles
- `game/src/ai.js` — pressing, marking, supporting runs, goalkeeping
- `game/src/render.js` — pitch, crowd, players, ball, scoreboard, banners
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=title|play|goal|end`)
- `game/src/main.js` — the game loop and match state machine
- `main.ts` — the make.fun hand-in program (Node 22, standard library only)
- `screenshots/` — four real renders of the game

Everything is original: the teams, the art, the sounds and the code were made
for this entry. No external assets, no network requests.

## Screenshots

The cover is `1-title.jpg`; the others show live play, a goal celebration
and the full-time screen. They were taken from the game's own code with
`?shot=` scenes (see `shots.json`).

# soccer-game-entry

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/ArwaniSuhud/soccer-game-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/ArwaniSuhud/soccer-game-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Sunset Strikers is a fast 2D soccer game: 4v4 on a striped pitch with real ball physics, goalkeeper AI, and a live scoreboard and clock — first to 3 goals wins, or the best score after 2:00.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=b65xdgs3&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>

## How to play

- **Move:** WASD or arrow keys (Shift to sprint)
- **Shoot:** SPACE shoots toward the enemy goal
- **Pass / shoot toward cursor:** click the mouse
- **Pause:** P — **Restart:** R — **Kick off:** ENTER or click
- You control the orange striker (yellow ring). Your teammates chase, support and defend; the blue team does the same, and both goalkeepers guard their line and clear danger.
- First to 3 goals wins early; otherwise the best score after 2:00 takes it, then FULL TIME with a play-again prompt.

## Files

- `game/index.html` — the page; loads the scripts in `game/src/`
- `game/src/config.js` — pitch, teams, rules and tuning constants
- `game/src/physics.js` — ball movement, friction, bounces, kicks, tackles
- `game/src/ai.js` — teammate support, opponent chasing, goalkeeper play
- `game/src/render.js` — pitch, players, ball, scoreboard, overlays
- `game/src/input.js` — keyboard and mouse state
- `game/src/audio.js` — synthesized WebAudio whistles, kicks and cheers
- `game/src/main.js` — match flow, game loop and screenshot scenes (`?shot=1..4`)
- `main.ts` — copies `game/` + `screenshots/` to the output dir and writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun's dossier library, copied unchanged from the kit

No network requests, no dependencies, no external assets — everything is drawn and sounded from this code.

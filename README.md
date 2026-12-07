# Sunset Strikers — 2D Soccer

![Sunset Strikers](https://github.com/ArwaniSuhud/soccer-game-entry/blob/main/screenshots/1-kickoff.jpg)

A fast, complete 2D soccer game for the browser: Sunset Strikers (orange) take on Harbor Blues (blue) in a 4v4 match on a striped pitch, with real ball physics, goalkeeper AI, a live scoreboard and clock, and a match that always ends — first to 3 goals, or the best score after 2:00.

Built by [ArwaniSuhud](https://github.com/ArwaniSuhud) for the [Make the best soccer game](https://make.fun/c/best-soccer-game-20261207-1600) bounty on [make.fun](https://make.fun) — join with referral code `b65xdgs3`.

## How to play

- **Move:** WASD or arrow keys (Shift to sprint)
- **Shoot:** SPACE shoots toward the enemy goal
- **Pass / shoot toward cursor:** click the mouse
- **Pause:** P — **Restart:** R — **Kick off:** ENTER or click
- You control the orange striker (yellow ring). Your teammates chase, support and defend; the blue team does the same, and both goalkeepers guard their line and clear danger.
- First to 3 goals wins early; otherwise the best score after 2:00 takes it, then FULL TIME with a play-again prompt.

## Run it locally

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080 in a desktop browser
```

Or serve the whole entry and build the hand-in the way the bounty does:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
# out/ then holds game/, screenshots/ and dossier.json
```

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

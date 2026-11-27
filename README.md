# Range Rush — a browser target-range FPS

A complete first-person shooter that runs in a desktop browser from static files.
No build step, no network at runtime, no account. Open it, click to play, clear the yard.

**[Play it locally](#running-it)** — serve the `game/` folder and open `index.html`.

![Gameplay](game/screenshots/2-play.jpg)

## The game

You are alone in a fenced shooting yard with a rifle and five waves to survive.

- **Pop-up targets** rise from stands around the yard. Hit one: **+100**.
- **Rusher drones** float in from the arena gates and beeline for you. They take two
  hits (+25 for the first, +150 for the kill) and explode on contact for **12 damage**.
- Each wave adds more targets and more drones. Clear all five waves and the range is yours.
  Let your health hit zero and the range wins.

Waves are paced by a simple director: boards pop on a timer, drones arrive staggered,
and a wave only ends once everything that spawned is resolved — shot, missed, or exploded.

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` | Move |
| Mouse | Look (pointer lock) |
| Left click | Fire |
| `R` | Reload (12-round magazine) |
| `Shift` | Sprint |
| `Space` | Jump |
| `Esc` | Pause / release pointer |

## Running it

```bash
cd game
python3 -m http.server 8123
```

Then open `http://127.0.0.1:8123/index.html` in desktop Chrome and click **CLICK TO PLAY**.
(Opening the file directly also works in most browsers, but a local server is the reliable route.)

Requires a desktop browser with WebGL and Pointer Lock. No touch input.

## How it is built

- **Three.js r149**, vendored locally as `game/vendor/three.min.js` (official release build,
  MIT). Nothing is fetched from a CDN at runtime.
- **Vanilla JavaScript**, no framework, no build step. The whole game is a handful of
  small modules under `game/js/`:
  - `main.js` — state machine (title / playing / paused / over), main loop, wave director
  - `world.js` — the yard: ground, walls, crates, barrels, stands, pylons
  - `player.js` — pointer-lock look, WASD movement with wall sliding, shooting, reload
  - `targets.js` — pop-up boards and rusher-drone AI
  - `hud.js` — score, wave, timer, health, ammo, banners, overlays
  - `audio.js` — synthesised WebAudio sound effects, no audio files
  - `stage.js` — deterministic staging (`?shot=title|play|play2|end`) for screenshots
- All art is primitives (boxes, cylinders, spheres) and all sounds are synthesised.
  No copied assets, no copied code.

## Screenshots

| | |
| --- | --- |
| `game/screenshots/1-start.jpg` | Title screen |
| `game/screenshots/2-play.jpg` | Wave 2 gameplay with HUD |
| `game/screenshots/3-rusher.jpg` | Wave 3, drone up close |
| `game/screenshots/4-end.jpg` | Victory screen |

Screenshots are real renders of the game's own code, captured headless with
`?shot=` staging (pointer lock cannot run headless).

## License

MIT — see [LICENSE](LICENSE).

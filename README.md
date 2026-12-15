# Twin Lanterns — 6 scenes, 42 differences, combo scoring, 3 hints, magnifier cursor, star ranks
[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/t8pgfjkrvb-pixel/makefun-spotdiff-game-20261215/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/t8pgfjkrvb-pixel/makefun-spotdiff-game-20261215/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Two pictures hang side by side under the lanterns. They look the same —
they are not. A cloud has drifted off, a hat has vanished, the cat has
changed colour, and the moon has lost a bite. Find every difference
before the lanterns burn down.

## How to play

| Action | Input |
| --- | --- |
| Mark a difference | Click or tap **either** picture |
| Move the magnifier, mark | Arrows / WASD, then Enter or Space |
| Hint (glowing quadrant) | H or the Hint button (3 per scene) |
| Pause / restart scene | P or Esc / R |
| Sound on/off | M or the Sound button |
| Choose a scene | Click a scene card, or keys 1–6 |

## The campaign

- **6 handcrafted scenes**, every one drawn in code on canvas — no image
  files: Harbor Dawn, Night Market, Garden Pond, The Bakery, Dusk
  Station and the Lantern Festival finale.
- **42 differences** in total, rising 5 → 6 → 7 → 7 → 8 → 9 per scene:
  things vanish, change colour, open, go dark, or tell a new time.
- A **big remaining counter** ("6 LEFT" with progress dots) sits over
  the twin pictures; found differences get gold rings with tick badges
  on **both** pictures at once.
- **Combo scoring**: finds within 6 seconds of each other raise a
  multiplier up to ×8 (100 points × combo), plus a 5-points-per-second
  time bonus. Wrong clicks cost 8 seconds and 40 points, shake the
  picture and stamp a red X.
- **3 hints per scene** light up the quadrant hiding one unfound
  difference; each hint costs 60 points.
- **Star ranks** (1–3 per scene, 18 in all) reward speed and a clean
  sheet; finishing a scene **unlocks** the next, and the title screen
  shows live previews, stars and your best score.
- A keyboard **magnifier cursor** (mirrored on the second picture),
  mouse hover ring, touch support, pause, synthesized WebAudio cues
  (find chimes rise with your combo) and a campaign-complete finale.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Or open `game/index.html` in any modern browser — it is plain static
HTML/JS with no build step, no libraries and no network requests.
Deterministic screenshot scenes: `?shot=cover`, `?shot=play`,
`?shot=hint`, `?shot=win` (see `shots.json`).

## Source layout

- `game/src/scenes.js` — the 6 procedural scenes; both pictures render
  from one seeded drawing, differing only at the 42 marked spots.
- `game/src/logic.js` — pure hit-testing, combo, star and quadrant logic.
- `game/src/render.js` — HUD, twin pictures, rings, hint glow, title, overlays.
- `game/src/main.js` — state, input, timer, progression.
- `game/src/audio.js` — synthesized sound effects. `game/src/shots.js` — screenshot scenes.

MIT licensed. Built for the make.fun spot-the-difference bounty.

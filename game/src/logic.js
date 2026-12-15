// Pure game logic — hit-testing, scoring, stars. Imported by the game and
// by the headless logic test, so it must stay free of DOM/canvas access.
import { BASE_FIND_SCORE, COMBO_WINDOW_MS } from './config.js';

/** Index of the unfound difference whose ring contains (x, y) in panel-local
 *  coordinates, or -1. Nearest centre wins when rings overlap. */
export function hitDifference(diffs, found, x, y) {
  let best = -1, bestDist = Infinity;
  diffs.forEach((d, i) => {
    if (found.has(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) { best = i; bestDist = dist; }
  });
  return best;
}

export function remainingCount(diffs, found) { return diffs.length - found.size; }

/** Combo multiplier for a find `msSinceLastFind` after the previous one. */
export function nextCombo(combo, msSinceLastFind) {
  if (msSinceLastFind === null || msSinceLastFind > COMBO_WINDOW_MS) return 1;
  return Math.min(combo + 1, 8);
}

export function findScore(combo) { return BASE_FIND_SCORE * combo; }

/** 1–3 stars: finishing always earns one; speed and a clean sheet add more. */
export function starRank(timeLeft, timeLimit, mistakes, hintsUsed) {
  let stars = 1;
  if (timeLeft >= timeLimit * 0.35) stars++;
  if (mistakes <= 1 && hintsUsed === 0) stars++;
  else if (mistakes === 0 && timeLeft >= timeLimit * 0.55) stars++;
  return Math.min(3, stars);
}

/** Which quadrant of the panel a point sits in (for the hint glow). */
export function quadrantOf(x, y, w, h) {
  return { col: x < w / 2 ? 0 : 1, row: y < h / 2 ? 0 : 1 };
}

/** Deterministic RNG so both panels render identically except differences. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

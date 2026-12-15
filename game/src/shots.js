// Deterministic ?shot= scenes for the entry screenshots. Each one stages a
// real game state (found rings, remaining counter, hint glow, win stars)
// with the clock frozen, so screenshots are identical on every render.
import { LEVELS } from './scenes.js';

export function applyShot(g, name) {
  g.frozen = true;
  g.unlocked = 6;
  g.stars = [3, 2, 3, 0, 0, 0];
  g.bestScore = 4820;
  const stage = (level, foundIdx, extra = {}) => {
    g.mode = 'play'; g.level = level;
    g.found = new Set(foundIdx);
    g.mistakes = extra.mistakes ?? 1;
    g.hintsLeft = extra.hintsLeft ?? 2;
    g.hintsUsed = 3 - g.hintsLeft;
    g.score = extra.score ?? 900;
    g.combo = extra.combo ?? 1;
    g.comboUntil = 1e9;
    g.timeLeft = extra.timeLeft ?? LEVELS[level].time * 0.62;
    g.cursor = extra.cursor ?? { x: 300, y: 256 };
    g.mouse = { panel: -1, x: 0, y: 0 };
    g.msg = extra.msg ?? ''; g.msgUntil = 1e9;
    g.hint = extra.hintIdx !== undefined ? { idx: extra.hintIdx, until: 1e9 } : null;
  };
  if (name === 'cover') {
    // Lantern Festival mid-hunt: 3 ringed, 6 still hiding, combo running.
    stage(5, [0, 1, 6], { score: 1450, combo: 3, timeLeft: 148, mistakes: 1,
      cursor: { x: 430, y: 330 }, msg: 'Nice eye! +300 · 6 still hiding…' });
  } else if (name === 'play') {
    // Night Market: 2 found, 4 to go.
    stage(1, [2, 5], { score: 640, combo: 2, timeLeft: 104, mistakes: 0,
      cursor: { x: 150, y: 330 }, msg: 'Found it! The sign became a star ⭐' });
  } else if (name === 'hint') {
    // Garden Pond with the hint quadrant glowing over the stone lantern.
    stage(2, [0, 1, 3, 5], { score: 1180, combo: 1, timeLeft: 86, mistakes: 2,
      hintsLeft: 2, hintIdx: 4, cursor: { x: 420, y: 180 },
      msg: '💡 Hint: look in the glowing corner…' });
  } else if (name === 'win') {
    stage(3, [0, 1, 2, 3, 4, 5, 6], { score: 2310, timeLeft: 74, mistakes: 0, hintsLeft: 3 });
    g.mode = 'win'; g.earnedStars = 3; g.stars = [3, 2, 3, 3, 0, 0]; g.unlocked = 5;
  } else {
    return false;
  }
  return true;
}

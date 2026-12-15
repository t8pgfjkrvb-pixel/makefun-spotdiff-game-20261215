// Twin Lanterns — game state, input (mouse / touch / keyboard magnifier),
// timer, combo scoring, hints, progression and the render loop.
import { W, H, PANEL_W, PANEL_H, PANEL_X, PANEL_Y, HINTS_PER_LEVEL,
  MISTAKE_TIME_PENALTY, MISTAKE_SCORE_PENALTY, HINT_SCORE_COST } from './config.js';
import { LEVELS } from './scenes.js';
import { hitDifference, remainingCount, nextCombo, findScore, starRank } from './logic.js';
import { draw, BUTTONS, WIN_BUTTONS, titleCards } from './render.js';
import { sfx, sound } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);

export const g = {
  mode: 'title', level: 0, found: new Set(), mistakes: 0,
  hintsLeft: HINTS_PER_LEVEL, hintsUsed: 0, score: 0, combo: 1,
  comboUntil: 0, lastFindAt: null, timeLeft: 0,
  cursor: { x: PANEL_W / 2, y: PANEL_H / 2 }, mouse: { panel: -1, x: 0, y: 0 },
  hint: null, findFx: [], missFx: [], shakeUntil: 0, shakePanel: 0,
  msg: '', msgUntil: 0, unlocked: 1, stars: [0, 0, 0, 0, 0, 0],
  bestScore: 0, earnedStars: 0, frozen: false,
};
window.__game = g;

function say(s) { status.textContent = s; }
function flash(msg, now) { g.msg = msg; g.msgUntil = now + 2.6; say(msg); }

export function startLevel(i, now = performance.now() / 1000) {
  g.level = i; g.mode = 'play'; g.found = new Set(); g.mistakes = 0;
  g.hintsLeft = HINTS_PER_LEVEL; g.hintsUsed = 0; g.combo = 1; g.lastFindAt = null;
  g.timeLeft = LEVELS[i].time; g.hint = null; g.findFx = []; g.missFx = [];
  g.cursor = { x: PANEL_W / 2, y: PANEL_H / 2 };
  flash(`${LEVELS[i].name} — find ${LEVELS[i].diffs.length} differences!`, now);
  sfx.click();
}

export function mark(panel, x, y, now = performance.now() / 1000) {
  if (g.mode !== 'play') return;
  const lvl = LEVELS[g.level];
  const idx = hitDifference(lvl.diffs, g.found, x, y);
  if (idx >= 0) {
    g.found.add(idx);
    const ms = g.lastFindAt === null ? null : (now - g.lastFindAt) * 1000;
    g.combo = nextCombo(g.combo, ms);
    g.lastFindAt = now; g.comboUntil = now + 6;
    const points = findScore(g.combo);
    g.score += points;
    const d = lvl.diffs[idx];
    g.findFx.push({ x: d.x, y: d.y, points, until: now + 0.9 });
    if (g.hint && g.hint.idx === idx) g.hint = null;
    sfx.find(g.combo);
    const left = remainingCount(lvl.diffs, g.found);
    if (left === 0) return completeLevel(now);
    flash(`Found it — ${d.label}! +${points}${g.combo > 1 ? ` · combo ×${g.combo}` : ''} · ${left} left`, now);
  } else {
    g.mistakes++; g.combo = 1; g.lastFindAt = null;
    g.timeLeft = Math.max(0, g.timeLeft - MISTAKE_TIME_PENALTY);
    g.score = Math.max(0, g.score - MISTAKE_SCORE_PENALTY);
    g.missFx.push({ panel, x, y, until: now + 0.8 });
    g.shakePanel = panel; g.shakeUntil = now + 0.32;
    sfx.miss();
    flash(`Not there — −${MISTAKE_TIME_PENALTY}s. Keep looking!`, now);
    if (g.timeLeft <= 0) failLevel(now);
  }
}

function completeLevel(now) {
  const lvl = LEVELS[g.level];
  g.earnedStars = starRank(g.timeLeft, lvl.time, g.mistakes, g.hintsUsed);
  g.score += Math.round(g.timeLeft) * 5; // time bonus
  g.stars[g.level] = Math.max(g.stars[g.level], g.earnedStars);
  g.bestScore = Math.max(g.bestScore, g.score);
  const wasLocked = g.unlocked <= g.level + 1;
  g.unlocked = Math.max(g.unlocked, Math.min(6, g.level + 2));
  g.mode = g.level === 5 ? 'campaign' : 'win';
  sfx.win(); if (wasLocked && g.level < 5) setTimeout(() => sfx.unlock(), 450);
  say(`Scene complete, ${g.earnedStars} stars. Score ${g.score}.`);
}

function failLevel(now) {
  g.mode = 'fail'; sfx.lose();
  say(`Out of time. Found ${g.found.size} of ${LEVELS[g.level].diffs.length}.`);
}

export function useHint(now = performance.now() / 1000) {
  if (g.mode !== 'play' || g.hintsLeft <= 0) return;
  const lvl = LEVELS[g.level];
  const unfound = lvl.diffs.map((_, i) => i).filter(i => !g.found.has(i));
  if (!unfound.length) return;
  g.hintsLeft--; g.hintsUsed++;
  g.score = Math.max(0, g.score - HINT_SCORE_COST);
  g.hint = { idx: unfound[Math.floor(Math.random() * unfound.length)], until: now + 4 };
  sfx.hint();
  flash('💡 Hint: look in the glowing corner…', now);
}

function pressButton(id, now) {
  if (id === 'hint') useHint(now);
  else if (id === 'pause' && (g.mode === 'play' || g.mode === 'pause'))
    g.mode = g.mode === 'play' ? 'pause' : 'play';
  else if (id === 'restart') startLevel(g.level, now);
  else if (id === 'sound') { sound.on = !sound.on; if (sound.on) sfx.click(); }
  else if (id === 'menu') { g.mode = 'title'; sfx.click(); }
  else if (id === 'next') {
    if (g.mode === 'fail') startLevel(g.level, now);
    else if (g.level < 5) startLevel(g.level + 1, now);
    else { g.mode = 'title'; }
  } else if (id === 'replay') startLevel(g.level, now);
}
window.__actions = { startLevel, mark, useHint, pressButton };

// ---------- input ----------
function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  const ox = r.x + (r.width - W * scale) / 2, oy = r.y + (r.height - H * scale) / 2;
  return { x: (e.clientX - ox) / scale, y: (e.clientY - oy) / scale };
}
const inRect = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

canvas.addEventListener('pointermove', e => {
  const p = toLogical(e);
  g.mouse = { panel: -1, x: 0, y: 0 };
  PANEL_X.forEach((px, side) => {
    if (p.x >= px && p.x <= px + PANEL_W && p.y >= PANEL_Y && p.y <= PANEL_Y + PANEL_H)
      g.mouse = { panel: side, x: p.x - px, y: p.y - PANEL_Y };
  });
});
canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  const p = toLogical(e), now = performance.now() / 1000;
  if (g.mode === 'title') {
    const i = titleCards().findIndex(card => inRect(p, card));
    if (i >= 0 && i < g.unlocked) startLevel(i, now);
    else if (i >= 0) flash('🔒 Finish the scene before to unlock this one', now);
    return;
  }
  if (g.mode === 'win' || g.mode === 'fail' || g.mode === 'campaign') {
    const b = WIN_BUTTONS.find(b => inRect(p, b));
    if (b) pressButton(b.id, now);
    return;
  }
  const b = BUTTONS.find(b => inRect(p, b));
  if (b) { pressButton(b.id, now); return; }
  if (g.mode !== 'play') return;
  PANEL_X.forEach((px, side) => {
    if (p.x >= px && p.x <= px + PANEL_W && p.y >= PANEL_Y && p.y <= PANEL_Y + PANEL_H) {
      g.cursor = { x: p.x - px, y: p.y - PANEL_Y };
      mark(side, p.x - px, p.y - PANEL_Y, now);
    }
  });
});

window.addEventListener('keydown', e => {
  const now = performance.now() / 1000, k = e.key.toLowerCase();
  const step = e.shiftKey ? 42 : 15;
  if (g.mode === 'title') {
    const n = parseInt(k, 10);
    if (n >= 1 && n <= 6 && n <= g.unlocked) startLevel(n - 1, now);
    if (k === 'm') sound.on = !sound.on;
    return;
  }
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'arrowleft' || k === 'a') g.cursor.x = Math.max(8, g.cursor.x - step);
  else if (k === 'arrowright' || k === 'd') g.cursor.x = Math.min(PANEL_W - 8, g.cursor.x + step);
  else if (k === 'arrowup' || k === 'w') g.cursor.y = Math.max(8, g.cursor.y - step);
  else if (k === 'arrowdown' || k === 's') g.cursor.y = Math.min(PANEL_H - 8, g.cursor.y + step);
  else if (k === 'enter' || k === ' ') {
    if (g.mode === 'play') mark(0, g.cursor.x, g.cursor.y, now);
    else if (g.mode === 'win' || g.mode === 'fail' || g.mode === 'campaign') pressButton('next', now);
  }
  else if (k === 'h') useHint(now);
  else if (k === 'm') sound.on = !sound.on;
  else if (k === 'p' || k === 'escape') pressButton(g.mode === 'play' || g.mode === 'pause' ? 'pause' : 'menu', now);
  else if (k === 'r') startLevel(g.level, now);
});

// ---------- loop ----------
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

const shot = params.get('shot');
if (shot) applyShot(g, shot);
let last = performance.now() / 1000, frames = 0;
function frame() {
  const now = performance.now() / 1000;
  const dt = Math.min(0.05, now - last); last = now;
  if (g.mode === 'play' && !g.frozen) {
    g.timeLeft -= dt;
    if (g.timeLeft <= 0) { g.timeLeft = 0; failLevel(now); }
  }
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#141021'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  draw(ctx, g, g.frozen ? 12.62 : now);
  if (shot && ++frames === 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

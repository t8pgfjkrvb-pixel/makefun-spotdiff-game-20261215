// All canvas rendering: HUD with the big remaining counter, the twin
// pictures with found-rings / hint glow / magnifier, title cards with live
// scene previews, and pause / win / fail overlays.
import { W, H, PANEL_W, PANEL_H, PANEL_X, PANEL_Y, BAR_Y, COLORS, fmtTime } from './config.js';
import { LEVELS, TOTAL_DIFFS } from './scenes.js';
import { remainingCount, quadrantOf } from './logic.js';
import { sound } from './audio.js';

export const BUTTONS = [
  { id: 'hint', x: 356, y: BAR_Y + 18, w: 150, h: 46, label: '💡 Hint (H)' },
  { id: 'pause', x: 518, y: BAR_Y + 18, w: 118, h: 46, label: '⏸ Pause' },
  { id: 'restart', x: 648, y: BAR_Y + 18, w: 128, h: 46, label: '↻ Restart' },
  { id: 'sound', x: 788, y: BAR_Y + 18, w: 128, h: 46, label: '🔊 Sound' },
  { id: 'menu', x: 928, y: BAR_Y + 18, w: 118, h: 46, label: '☰ Scenes' },
];
export function titleCards() {
  return LEVELS.map((_, i) => ({ x: 64 + (i % 3) * 400, y: 196 + Math.floor(i / 3) * 216, w: 368, h: 196 }));
}
export const WIN_BUTTONS = [
  { id: 'next', x: 410, y: 486, w: 180, h: 54, label: 'Next scene ▶' },
  { id: 'replay', x: 606, y: 486, w: 150, h: 54, label: '↻ Replay' },
  { id: 'menu', x: 772, y: 486, w: 150, h: 54, label: '☰ Scenes' },
];

function rr(c, x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function text(c, s, x, y, size, col, align = 'left', weight = 700) {
  c.fillStyle = col; c.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
function bg(c) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d1440'); g.addColorStop(0.6, '#241a3d'); g.addColorStop(1, '#17102e');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function button(c, b, label, hot = false) {
  rr(c, b.x, b.y, b.w, b.h, 14, hot ? '#ffb53a' : '#372a5e');
  c.strokeStyle = hot ? '#ffd98a' : '#5a478a'; c.lineWidth = 2;
  c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 14); c.stroke();
  text(c, label, b.x + b.w / 2, b.y + b.h / 2 + 1, 20, hot ? '#3a2408' : '#fff6e3', 'center');
}

function drawPanel(c, g, side, t) {
  const lvl = LEVELS[g.level];
  const shake = g.shakeUntil > t ? Math.sin(t * 70) * 5 : 0;
  const ox = PANEL_X[side] + (side === g.shakePanel ? shake : 0);
  c.save();
  rr(c, ox - 5, PANEL_Y - 5, PANEL_W + 10, PANEL_H + 10, 18, '#0f0a22');
  c.beginPath(); c.roundRect(ox, PANEL_Y, PANEL_W, PANEL_H, 14); c.clip();
  c.translate(ox, PANEL_Y);
  lvl.draw(c, side, t);
  // hint quadrant glow (both pictures)
  if (g.hint && g.hint.until > t) {
    const d = lvl.diffs[g.hint.idx];
    const q = quadrantOf(d.x, d.y, PANEL_W, PANEL_H);
    const pulse = 0.24 + 0.12 * Math.sin(t * 6);
    c.fillStyle = `rgba(255,213,79,${pulse})`;
    c.fillRect(q.col * PANEL_W / 2, q.row * PANEL_H / 2, PANEL_W / 2, PANEL_H / 2);
    c.strokeStyle = `rgba(255,190,40,${0.8 + 0.2 * Math.sin(t * 6)})`;
    c.lineWidth = 6; c.setLineDash([16, 10]);
    c.strokeRect(q.col * PANEL_W / 2 + 4, q.row * PANEL_H / 2 + 4, PANEL_W / 2 - 8, PANEL_H / 2 - 8);
    c.setLineDash([]);
  }
  // found rings on BOTH pictures
  g.found.forEach(i => {
    const d = lvl.diffs[i], r = Math.max(24, d.r * 0.74);
    c.strokeStyle = 'rgba(20,12,40,0.55)'; c.lineWidth = 9;
    c.beginPath(); c.arc(d.x, d.y, r, 0, 7); c.stroke();
    c.strokeStyle = '#ffd54f'; c.lineWidth = 5;
    c.beginPath(); c.arc(d.x, d.y, r, 0, 7); c.stroke();
    c.strokeStyle = '#fff6e3'; c.lineWidth = 2;
    c.beginPath(); c.arc(d.x, d.y, r - 5, 0, 7); c.stroke();
    // tick badge
    c.fillStyle = '#2ec4b6'; c.beginPath(); c.arc(d.x + r * 0.72, d.y - r * 0.72, 13, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 3.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(d.x + r * 0.72 - 6, d.y - r * 0.72);
    c.lineTo(d.x + r * 0.72 - 1.5, d.y - r * 0.72 + 5);
    c.lineTo(d.x + r * 0.72 + 7, d.y - r * 0.72 - 6); c.stroke();
  });
  // find burst + floating score
  g.findFx = g.findFx.filter(f => f.until > t);
  g.findFx.forEach(f => {
    const k = 1 - (f.until - t) / 0.9;
    c.strokeStyle = `rgba(255,213,79,${1 - k})`; c.lineWidth = 5 - k * 3;
    c.beginPath(); c.arc(f.x, f.y, 26 + k * 46, 0, 7); c.stroke();
    if (side === 0) text(c, `+${f.points}`, f.x, f.y - 44 - k * 30, 26, '#ffd54f', 'center', 900);
  });
  // miss X
  g.missFx = g.missFx.filter(f => f.until > t);
  g.missFx.filter(f => f.panel === side).forEach(f => {
    const k = (f.until - t) / 0.8;
    c.strokeStyle = `rgba(255,70,70,${Math.min(1, k + 0.3)})`; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(f.x - 17, f.y - 17); c.lineTo(f.x + 17, f.y + 17);
    c.moveTo(f.x + 17, f.y - 17); c.lineTo(f.x - 17, f.y + 17); c.stroke();
  });
  // magnifier cursor (keyboard) + mouse hover ring
  if (g.mode === 'play') {
    const cur = g.cursor;
    c.strokeStyle = side === 0 ? 'rgba(255,246,227,0.95)' : 'rgba(255,246,227,0.4)';
    c.lineWidth = 3.4;
    c.beginPath(); c.arc(cur.x, cur.y, 30, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(cur.x + 21, cur.y + 21); c.lineTo(cur.x + 40, cur.y + 40); c.stroke();
    c.fillStyle = 'rgba(255,181,58,0.9)';
    c.beginPath(); c.arc(cur.x, cur.y, 3.6, 0, 7); c.fill();
    if (g.mouse.panel === side) {
      c.strokeStyle = 'rgba(255,213,79,0.75)'; c.lineWidth = 2.6;
      c.beginPath(); c.arc(g.mouse.x, g.mouse.y, 20, 0, 7); c.stroke();
    }
  }
  c.restore();
  // frame + side label
  c.strokeStyle = '#5a478a'; c.lineWidth = 3;
  c.beginPath(); c.roundRect(ox, PANEL_Y, PANEL_W, PANEL_H, 14); c.stroke();
  const lx = side === 0 ? ox + 14 : ox + PANEL_W - 132;
  rr(c, lx, PANEL_Y + 12, 118, 28, 14, 'rgba(20,12,40,0.72)');
  text(c, side === 0 ? '◀ ORIGINAL' : 'CHANGED ▶', lx + 59, PANEL_Y + 27, 15, '#fff6e3', 'center');
}

function drawHUD(c, g, t) {
  const lvl = LEVELS[g.level];
  const left = remainingCount(lvl.diffs, g.found);
  text(c, '🏮 Twin Lanterns', 28, 34, 30, '#ffd98a', 'left', 900);
  text(c, `Scene ${g.level + 1}/6 · ${lvl.name}`, 28, 66, 19, '#cdbcf0');
  // THE counter — centre, big, impossible to miss
  rr(c, 468, 10, 344, 66, 20, left === 0 ? '#1e6e5e' : '#372a5e');
  c.strokeStyle = '#ffb53a'; c.lineWidth = 3;
  c.beginPath(); c.roundRect(468, 10, 344, 66, 20); c.stroke();
  text(c, left === 0 ? 'ALL FOUND! 🎉' : `${left} LEFT`, 640, 34, 38, '#fff6e3', 'center', 900);
  lvl.diffs.forEach((_, i) => {
    const x = 640 + (i - (lvl.diffs.length - 1) / 2) * 26;
    c.fillStyle = g.found.has(i) ? '#2ec4b6' : 'rgba(255,246,227,0.28)';
    c.beginPath(); c.arc(x, 62, 7, 0, 7); c.fill();
    if (g.found.has(i)) text(c, '✓', x, 63, 11, '#0f2e2a', 'center', 900);
  });
  // timer + score (right)
  const urgent = g.timeLeft <= 20 && g.mode === 'play';
  text(c, `⏱ ${fmtTime(g.timeLeft)}`, 1252, 32, 32, urgent ? '#ff6b6b' : '#fff6e3', 'right', 900);
  const frac = Math.max(0, g.timeLeft / lvl.time);
  rr(c, 1012, 54, 240, 13, 7, 'rgba(255,246,227,0.18)');
  rr(c, 1012, 54, 240 * frac, 13, 7, urgent ? '#ff6b6b' : '#2ec4b6');
  text(c, `Score ${g.score}`, 1012, 32, 24, '#ffd98a', 'left', 900);
  if (g.combo > 1 && g.comboUntil > t)
    text(c, `🔥 COMBO ×${g.combo}`, 872, 34, 24, '#ff9a3c', 'center', 900);
}

function drawBar(c, g, t) {
  const lvl = LEVELS[g.level];
  text(c, `Found ${g.found.size}/${lvl.diffs.length}`, 28, BAR_Y + 30, 22, '#fff6e3', 'left', 900);
  text(c, `💡×${g.hintsLeft}   ✗ ${g.mistakes}`, 28, BAR_Y + 62, 19, '#cdbcf0');
  text(c, 'Click either picture', 1064, BAR_Y + 30, 17, '#cdbcf0', 'left');
  text(c, 'Arrows+Enter · H · M', 1064, BAR_Y + 58, 15, '#9a86c4', 'left');
  BUTTONS.forEach(b => {
    let label = b.label;
    if (b.id === 'hint') label = `💡 Hint ×${g.hintsLeft}`;
    if (b.id === 'sound') label = sound.on ? '🔊 Sound' : '🔇 Muted';
    if (b.id === 'pause') label = g.mode === 'pause' ? '▶ Resume' : '⏸ Pause';
    button(c, b, label, b.id === 'hint' && g.hintsLeft > 0);
  });
  if (g.msg && g.msgUntil > t) {
    rr(c, 390, PANEL_Y + 12, 500, 46, 16, 'rgba(20,12,40,0.88)');
    c.strokeStyle = 'rgba(255,181,58,0.7)'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(390, PANEL_Y + 12, 500, 46, 16); c.stroke();
    text(c, g.msg, 640, PANEL_Y + 36, 22, '#ffd98a', 'center', 900);
  }
}

function drawTitle(c, g, t) {
  bg(c);
  // lantern strings across the top
  for (let row = 0; row < 2; row++) {
    const y0 = 4 + row * 30;
    c.strokeStyle = 'rgba(255,246,227,0.25)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, y0); c.quadraticCurveTo(640, y0 + 34, 1280, y0); c.stroke();
    const cols = ['#ff5d5d', '#ffb53a', '#ff8ac2', '#2ec4b6', '#7b5ea7'];
    for (let i = 0; i < 15; i++) {
      const k = (i + 0.5) / 15, x = k * 1280;
      const y = (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * (y0 + 34) + k * k * y0;
      c.fillStyle = 'rgba(255,220,150,0.28)';
      c.beginPath(); c.ellipse(x, y + 15, 17, 19, 0, 0, 7); c.fill();
      c.fillStyle = cols[(i + row * 2) % 5];
      c.beginPath(); c.ellipse(x, y + 15, 9.5, 12, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,246,227,0.55)';
      c.beginPath(); c.ellipse(x, y + 15, 4, 7, 0, 0, 7); c.fill();
    }
  }
  text(c, '🏮 TWIN LANTERNS 🏮', 640, 116, 56, '#ffd98a', 'center', 900);
  text(c, `Spot the differences · 6 scenes · ${TOTAL_DIFFS} differences · combo scoring · 3 hints · star ranks`,
    640, 158, 22, '#e8dcff', 'center');
  const totalStars = g.stars.reduce((a, b) => a + b, 0);
  text(c, `★ ${totalStars}/18   ·   Best score ${g.bestScore}`, 640, 186, 19, '#ffb53a', 'center', 900);
  titleCards().forEach((card, i) => {
    const lvl = LEVELS[i], locked = i >= g.unlocked;
    rr(c, card.x, card.y, card.w, card.h, 18, '#2c2050');
    c.save();
    c.beginPath(); c.roundRect(card.x + 10, card.y + 10, card.w - 20, 112, 12); c.clip();
    c.translate(card.x + 10, card.y + 10); c.scale((card.w - 20) / PANEL_W, (card.w - 20) / PANEL_W);
    lvl.draw(c, 0, t);
    c.restore();
    if (locked) { rr(c, card.x + 10, card.y + 10, card.w - 20, 112, 12, 'rgba(16,10,34,0.72)');
      text(c, '🔒', card.x + card.w / 2, card.y + 66, 44, '#fff6e3', 'center'); }
    text(c, `${i + 1}. ${lvl.name}`, card.x + 18, card.y + 142, 24, '#fff6e3', 'left', 900);
    text(c, `${lvl.diffs.length} differences · ${fmtTime(lvl.time)}`, card.x + 18, card.y + 170, 17, '#cdbcf0');
    const st = g.stars[i] || 0;
    text(c, '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st), card.x + card.w - 18, card.y + 142, 24, '#ffb53a', 'right', 900);
    text(c, locked ? 'finish the scene before' : lvl.sub, card.x + card.w - 18, card.y + 170, 15, '#9a86c4', 'right');
    c.strokeStyle = '#5a478a'; c.lineWidth = 2.4;
    c.beginPath(); c.roundRect(card.x, card.y, card.w, card.h, 18); c.stroke();
  });
  text(c, 'Click a scene or press 1–6 · Click either picture to mark a difference · Arrows/WASD + Enter works too · H hint · M sound',
    640, 668, 18, '#cdbcf0', 'center');
  text(c, 'Quick finds build your combo. Wrong clicks cost 8 seconds. Finish fast and clean for 3 stars.',
    640, 696, 17, '#9a86c4', 'center');
}

function overlay(c, title, lines, g, t, showButtons) {
  c.fillStyle = 'rgba(13,8,30,0.66)'; c.fillRect(0, 0, W, H);
  rr(c, 390, 168, 560, 392, 26, '#2c2050');
  c.strokeStyle = '#ffb53a'; c.lineWidth = 3.4;
  c.beginPath(); c.roundRect(390, 168, 560, 392, 26); c.stroke();
  text(c, title, 670, 226, 44, '#ffd98a', 'center', 900);
  lines.forEach((ln, i) => {
    const o = typeof ln === 'string' ? { s: ln } : ln;
    text(c, o.s, 670, 286 + i * 38, o.size || 23, o.col || '#fff6e3', 'center', o.weight || 700);
  });
  if (showButtons) WIN_BUTTONS.forEach((b, i) =>
    button(c, b, g.mode === 'fail' && b.id === 'next' ? '↻ Try again'
      : g.level === 5 && b.id === 'next' ? '🏆 Finish' : b.label, i === 0));
}

export function draw(c, g, t) {
  if (g.mode === 'title') { drawTitle(c, g, t); return; }
  bg(c);
  drawHUD(c, g, t);
  drawPanel(c, g, 0, t);
  drawPanel(c, g, 1, t);
  drawBar(c, g, t);
  if (g.mode === 'pause') {
    overlay(c, '⏸ Paused', ['Take a breath — the lanterns wait.'], g, t, false);
    text(c, 'Press P or click Resume to keep hunting', 670, 360, 21, '#cdbcf0', 'center');
  } else if (g.mode === 'win' || g.mode === 'campaign') {
    const lvl = LEVELS[g.level];
    const starStr = '★★★'.slice(0, g.earnedStars) + '☆☆☆'.slice(0, 3 - g.earnedStars);
    const lines = [
      { s: starStr, size: 54, col: '#ffb53a', weight: 900 },
      `All ${lvl.diffs.length} differences found in ${lvl.name}!`,
      `Time left ${fmtTime(g.timeLeft)} · Mistakes ${g.mistakes} · Hints used ${g.hintsUsed}`,
      `Score ${g.score}${g.level < 5 ? ` · Scene ${g.level + 2} unlocked!` : ''}`,
    ];
    if (g.mode === 'campaign') lines.push(`🏆 Campaign complete — ${g.stars.reduce((a, b) => a + b, 0)}/18 stars!`);
    overlay(c, g.mode === 'campaign' ? '🏆 Festival Master!' : '🎉 Scene complete!', lines, g, t, true);
  } else if (g.mode === 'fail') {
    overlay(c, '🌙 Out of time', [
      `You found ${g.found.size} of ${LEVELS[g.level].diffs.length} differences.`,
      'The lanterns dim… but the scene is still there.',
      `Score ${g.score}`,
    ], g, t, true);
  }
}

// Six handcrafted, procedurally drawn scenes. Each draw(c, v, t) paints one
// 600x512 picture; v=0 is the left picture, v=1 the right. The seeded RNG is
// reset on every call, so both pictures are pixel-identical except where a
// `v ? … : …` branch changes one element — and every such branch has a
// matching entry in the level's diffs list (panel-local centre + ring radius).
import { seeded } from './logic.js';

// ---------- tiny drawing helpers ----------
function grad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function ell(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function rrect(c, x, y, w, h, r, col) {
  c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
}
function tri(c, x1, y1, x2, y2, x3, y3, col) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fill();
}
function line(c, x1, y1, x2, y2, col, w = 3) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
function cloud(c, x, y, s, col) {
  ell(c, x, y, 34 * s, 15 * s, col); ell(c, x - 24 * s, y + 5 * s, 24 * s, 12 * s, col);
  ell(c, x + 26 * s, y + 5 * s, 26 * s, 12 * s, col); ell(c, x + 2 * s, y - 10 * s, 24 * s, 14 * s, col);
}
function stars(c, R, n, ymax) {
  for (let i = 0; i < n; i++) {
    const x = R() * 600, y = R() * ymax, r = 0.8 + R() * 1.7;
    circ(c, x, y, r, `rgba(255,244,214,${0.45 + R() * 0.55})`);
  }
}
function gull(c, x, y, s, col = '#33415e') {
  c.strokeStyle = col; c.lineWidth = 2.6 * s; c.lineCap = 'round';
  c.beginPath(); c.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  c.beginPath(); c.arc(x + 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
}
function lantern(c, x, y, r, col, glow = true) {
  if (glow) { const g = c.createRadialGradient(x, y, 2, x, y, r * 2.6);
    g.addColorStop(0, 'rgba(255,190,90,0.5)'); g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.6, 0, 7); c.fill(); }
  ell(c, x, y, r * 0.82, r, col);
  c.strokeStyle = 'rgba(90,30,20,0.45)'; c.lineWidth = 1.4;
  [-0.45, 0, 0.45].forEach(k => { c.beginPath(); c.ellipse(x, y, Math.abs(r * 0.82 * Math.cos(k * 1.9)) + 1, r, 0, 0, 7); c.stroke(); });
  rect(c, x - r * 0.34, y - r - 4, r * 0.68, 5, '#8a5a2b');
  rect(c, x - r * 0.34, y + r - 1, r * 0.68, 5, '#8a5a2b');
  line(c, x, y + r + 4, x, y + r + 13, '#d94f4f', 2.4);
}
function lanternString(c, x1, y1, x2, y2, sag, n, cols, swapIdx = -1, swapCol = null) {
  c.strokeStyle = 'rgba(20,14,34,0.8)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag * 2, x2, y2); c.stroke();
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * (x1 + x2) / 2 + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag * 2) + t * t * y2;
    line(c, x, y, x, y + 8, 'rgba(20,14,34,0.8)', 2);
    lantern(c, x, y + 24, 15, i === swapIdx ? swapCol : cols[i % cols.length]);
  }
}
function person(c, x, y, s, shirt, pants, skin = '#f2c49b', hat = null) {
  // y = feet. Simple storybook figure with head, torso, arms, legs.
  line(c, x - 4 * s, y - 26 * s, x - 7 * s, y, pants, 7 * s);
  line(c, x + 4 * s, y - 26 * s, x + 8 * s, y, pants, 7 * s);
  rrect(c, x - 10 * s, y - 58 * s, 20 * s, 36 * s, 7 * s, shirt);
  line(c, x - 10 * s, y - 50 * s, x - 19 * s, y - 30 * s, shirt, 6.5 * s);
  line(c, x + 10 * s, y - 50 * s, x + 19 * s, y - 34 * s, shirt, 6.5 * s);
  circ(c, x, y - 68 * s, 11 * s, skin);
  c.fillStyle = '#3a2a20'; c.beginPath(); c.arc(x, y - 71 * s, 11 * s, Math.PI, 0); c.fill();
  if (hat) { ell(c, x, y - 76 * s, 17 * s, 4.5 * s, hat); rrect(c, x - 10 * s, y - 88 * s, 20 * s, 13 * s, 5 * s, hat); }
}
function tree(c, x, y, s, leaf, trunk = '#6b4630') {
  rect(c, x - 6 * s, y - 62 * s, 12 * s, 62 * s, trunk);
  line(c, x, y - 48 * s, x - 26 * s, y - 78 * s, trunk, 7 * s);
  line(c, x, y - 54 * s, x + 28 * s, y - 86 * s, trunk, 7 * s);
  [[0, -104, 42], [-34, -84, 30], [34, -88, 32], [-14, -122, 30], [18, -124, 28]].forEach(([dx, dy, r]) =>
    circ(c, x + dx * s, y + dy * s, r * s, leaf));
}
function windows(c, x, y, cols, rows, dx, dy, w, h, lit, dark, R, litRatio = 0.55) {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
    rect(c, x + i * dx, y + j * dy, w, h, R() < litRatio ? lit : dark);
}
function sparkleWater(c, R, y0, y1, col, n = 46) {
  c.strokeStyle = col; c.lineWidth = 2.4; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = R() * 580 + 10, y = y0 + R() * (y1 - y0), len = 12 + R() * 30;
    c.globalAlpha = 0.25 + R() * 0.5;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke();
  }
  c.globalAlpha = 1;
}
function clockFace(c, x, y, r, hourAngle, minAngle) {
  circ(c, x, y, r + 4, '#8a5a2b'); circ(c, x, y, r, '#fff6e3');
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    line(c, x + Math.sin(a) * (r - 6), y - Math.cos(a) * (r - 6), x + Math.sin(a) * (r - 2), y - Math.cos(a) * (r - 2), '#5a4632', 2);
  }
  line(c, x, y, x + Math.sin(hourAngle) * r * 0.52, y - Math.cos(hourAngle) * r * 0.52, '#33241a', 4.4);
  line(c, x, y, x + Math.sin(minAngle) * r * 0.78, y - Math.cos(minAngle) * r * 0.78, '#33241a', 3);
  circ(c, x, y, 3.4, '#d94f4f');
}

// ---------- Level 1 · Harbor Dawn (5 differences) ----------
function drawHarbor(c, v) {
  const R = seeded(101);
  grad(c, 0, 0, 600, 512, [[0, '#3d5a99'], [0.42, '#e88ca0'], [0.62, '#ffb877'], [0.66, '#2e7d8c'], [1, '#175263']]);
  circ(c, 432, 212, 62, 'rgba(255,190,110,0.35)'); circ(c, 432, 212, 42, '#ffd98a');
  if (!v) cloud(c, 180, 80, 1.15, 'rgba(255,226,214,0.95)'); // DIFF 1: cloud gone
  cloud(c, 330, 56, 0.85, 'rgba(255,214,205,0.9)'); cloud(c, 512, 96, 0.95, 'rgba(255,226,214,0.9)');
  cloud(c, 74, 128, 0.7, 'rgba(255,205,200,0.85)');
  gull(c, 250, 128, 1); gull(c, 292, 104, 0.75); gull(c, 520, 158, 0.85);
  // distant headland + shore town
  tri(c, 330, 338, 470, 268, 600, 338, '#5d6f9e'); tri(c, 430, 338, 540, 288, 600, 338, '#4c5e8c');
  const townCols = ['#f4e3c8', '#eec9a8', '#f7d9b0', '#e8b48f', '#f4e3c8'];
  for (let i = 0; i < 5; i++) {
    const x = 168 + i * 52, h = 52 + (i % 3) * 16;
    rect(c, x, 338 - h, 46, h, townCols[i]);
    tri(c, x - 4, 338 - h, x + 23, 338 - h - 20, x + 50, 338 - h, '#b5533c');
    windows(c, x + 8, 338 - h + 12, 2, 2, 18, 20, 11, 13, '#ffd98a', '#7a6a8a', R, 0.6);
  }
  rect(c, 0, 332, 600, 12, '#8a6a52'); // quay
  // lighthouse (left)
  rect(c, 44, 300, 52, 38, '#7a6a8a');
  for (let i = 0; i < 4; i++) {
    const y = 176 + i * 32, wTop = 30 + i * 3;
    c.fillStyle = i === 1 ? (v ? '#2ec4b6' : '#d94f4f') : '#fdf3e0'; // DIFF 2: stripe colour
    c.beginPath(); c.moveTo(70 - wTop / 2, y); c.lineTo(70 + wTop / 2, y);
    c.lineTo(70 + (wTop + 3) / 2, y + 32); c.lineTo(70 - (wTop + 3) / 2, y + 32); c.closePath(); c.fill();
  }
  rect(c, 52, 162, 36, 16, '#33415e'); circ(c, 70, 170, 8, '#ffe9a8');
  tri(c, 48, 162, 70, 138, 92, 162, '#b5533c');
  c.fillStyle = 'rgba(255,233,168,0.20)';
  c.beginPath(); c.moveTo(78, 170); c.lineTo(240, 132); c.lineTo(240, 208); c.closePath(); c.fill();
  // water + reflections
  sparkleWater(c, R, 356, 500, '#bfe8ef', 52);
  ell(c, 432, 392, 34, 7, 'rgba(255,200,120,0.55)'); ell(c, 432, 420, 46, 6, 'rgba(255,200,120,0.4)');
  ell(c, 432, 452, 30, 5, 'rgba(255,200,120,0.3)');
  // big sailboat (centre)
  line(c, 300, 322, 300, 428, '#5a4030', 5);
  tri(c, 306, 330, 306, 420, 372, 420, v ? '#ff7a5c' : '#fdf3e0'); // DIFF 3: sail colour
  tri(c, 294, 344, 294, 420, 244, 420, '#f7d9b0');
  tri(c, 300, 322, 300, 338, 326, 330, '#d94f4f');
  c.fillStyle = '#8a4a34'; c.beginPath();
  c.moveTo(238, 428); c.lineTo(376, 428); c.lineTo(352, 456); c.lineTo(262, 456); c.closePath(); c.fill();
  rect(c, 238, 422, 138, 8, '#6b3626');
  person(c, 322, 424, 0.62, '#2e7d8c', '#33415e');
  // fishing boat (left) with flag
  line(c, 140, 392, 140, 452, '#5a4030', 4);
  tri(c, 140, 392, 140, 410, 166, 401, v ? '#7b5ea7' : '#ffb53a'); // DIFF 5: flag colour
  tri(c, 136, 404, 136, 448, 104, 448, '#fdf3e0');
  c.fillStyle = '#2e6f7e'; c.beginPath();
  c.moveTo(92, 452); c.lineTo(196, 452); c.lineTo(178, 476); c.lineTo(108, 476); c.closePath(); c.fill();
  person(c, 158, 450, 0.58, '#d94f4f', '#33415e', '#c98a5e', '#f4e3c8');
  // rowboat + buoy (right)
  c.fillStyle = '#b5533c'; c.beginPath();
  c.moveTo(448, 458); c.lineTo(548, 458); c.lineTo(528, 482); c.lineTo(468, 482); c.closePath(); c.fill();
  line(c, 498, 452, 540, 478, '#8a6a52', 4); person(c, 498, 456, 0.6, '#ffb53a', '#5d6f9e');
  if (!v) { circ(c, 522, 392, 13, '#ff5d5d'); rect(c, 510, 388, 24, 8, '#fdf3e0'); // DIFF 4: buoy gone
    ell(c, 522, 410, 20, 4, 'rgba(255,255,255,0.35)'); }
  // dock crates & barrels (foreground corners)
  [[16, 462], [52, 462], [34, 428]].forEach(([x, y]) => { rect(c, x, y, 34, 34, '#a9764f');
    c.strokeStyle = '#7a5233'; c.lineWidth = 3; c.strokeRect(x + 2, y + 2, 30, 30);
    line(c, x + 2, y + 2, x + 32, y + 32, '#7a5233', 2.4); });
  [[556, 462], [522, 470]].forEach(([x, y]) => { rrect(c, x, y, 30, 38, 8, '#7a5233');
    rect(c, x, y + 8, 30, 5, '#5a3a22'); rect(c, x, y + 26, 30, 5, '#5a3a22'); });
}

// ---------- Level 2 · Night Market (6 differences) ----------
function stall(c, x, awning, goods, R) {
  rect(c, x, 300, 150, 130, '#4a3560');
  rect(c, x + 8, 316, 134, 74, '#2c1e42');
  for (let i = 0; i < 6; i++) { // striped awning
    c.fillStyle = i % 2 ? '#fdf3e0' : awning;
    c.beginPath(); const ax = x - 8 + i * 28;
    c.moveTo(ax, 268); c.lineTo(ax + 28, 268); c.lineTo(ax + 34, 306); c.lineTo(ax - 6, 306); c.closePath(); c.fill();
    circ(c, ax + 14, 308, 11, i % 2 ? '#fdf3e0' : awning);
  }
  rect(c, x - 4, 392, 158, 16, '#8a5a2b'); // counter
  for (let pile = 0; pile < 3; pile++) { // goods piles
    const gx = x + 30 + pile * 46, col = goods[pile % goods.length];
    [[0, 0], [-13, 2], [13, 2], [-7, -11], [7, -11], [0, -21]].forEach(([dx, dy]) => circ(c, gx + dx, 384 + dy, 10, col));
    ell(c, gx, 396, 26, 6, '#6b4630');
  }
  lantern(c, x + 18, 336, 11, '#ffb53a'); lantern(c, x + 132, 336, 11, '#ff8a7a');
}
function drawMarket(c, v) {
  const R = seeded(202);
  grad(c, 0, 0, 600, 512, [[0, '#1b1440'], [0.55, '#33235e'], [0.8, '#4a2c5e'], [1, '#2c1e42']]);
  stars(c, R, 90, 240);
  if (v) { circ(c, 522, 64, 30, '#f7e8c3'); circ(c, 510, 56, 6, '#e3d0a4'); circ(c, 534, 76, 8, '#e3d0a4'); }
  else { circ(c, 522, 64, 30, '#f7e8c3'); circ(c, 538, 52, 26, '#241a4a'); } // DIFF 1: crescent vs full
  // rooftops silhouette
  [[-10, 196, 130, 90], [120, 176, 110, 110], [380, 186, 120, 100], [500, 206, 110, 80]].forEach(([x, y, w, h]) => {
    rect(c, x, y, w, h, '#3a2a66'); tri(c, x - 8, y, x + w / 2, y - 34, x + w + 8, y, '#2c2050');
    windows(c, x + 16, y + 18, 3, 2, 32, 34, 15, 19, '#ffd98a', '#33235e', R, 0.65);
  });
  lanternString(c, -6, 96, 606, 84, 34, 9, ['#ff5d5d', '#ffb53a', '#ff8ac2', '#2ec4b6'],
    v ? 3 : -1, '#ffd93c'); // DIFF 2: one lantern changes colour (x≈200)
  lanternString(c, -6, 168, 606, 158, 26, 8, ['#ffb53a', '#ff5d5d', '#7b5ea7', '#ff8ac2']);
  stall(c, 28, '#d94f4f', [v ? '#8fd94f' : '#ff9a3c', '#ff5d5d', '#ffd93c'], R); // DIFF 4: fruit colour
  stall(c, 225, v ? '#2ec4b6' : '#7b5ea7', ['#ff8ac2', '#ffb53a', '#ff5d5d'], R); // DIFF 3: awning colour
  stall(c, 422, '#2e7d8c', ['#ffd93c', '#8fd94f', '#ff9a3c'], R);
  // hanging sign on right stall: disc vs star
  line(c, 505, 306, 505, 322, '#8a5a2b', 3);
  if (v) { c.fillStyle = '#ffd93c'; c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 24;
      const px = 505 + Math.cos(a) * r, py = 346 + Math.sin(a) * r; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.closePath(); c.fill(); }
  else { circ(c, 505, 346, 23, '#ff5d5d'); circ(c, 505, 346, 14, '#ffb53a'); circ(c, 505, 346, 6, '#fdf3e0'); } // DIFF 6
  // ground + crowd
  rect(c, 0, 430, 600, 82, '#241a3d');
  for (let i = 0; i < 14; i++) ell(c, 24 + i * 42, 466 + (i % 2) * 26, 20, 5, 'rgba(255,200,140,0.13)');
  person(c, 120, 492, 0.95, '#2ec4b6', '#33415e');
  person(c, 196, 500, 0.85, '#ff8ac2', '#5d3a6e', '#c98a5e');
  person(c, 318, 494, 1.0, '#ffb53a', '#33415e', '#f2c49b', '#d94f4f');
  person(c, 432, 496, 0.92, '#7b5ea7', '#2c1e42', '#8a5a3c', v ? null : '#ffd93c'); // DIFF 5: hat gone
  person(c, 530, 490, 0.8, '#ff5d5d', '#33415e', '#f2c49b');
  // crates & jars foreground
  [[56, 470], [88, 478]].forEach(([x, y]) => { rect(c, x, y, 30, 30, '#6b4630');
    c.strokeStyle = '#4a2f1e'; c.lineWidth = 3; c.strokeRect(x + 2, y + 2, 26, 26); });
  rrect(c, 556, 462, 26, 38, 9, '#b5533c'); rect(c, 560, 454, 18, 10, '#8a3a2a');
}

// ---------- Level 3 · Garden Pond (7 differences) ----------
function drawGarden(c, v) {
  const R = seeded(303);
  grad(c, 0, 0, 600, 512, [[0, '#8fd3f4'], [0.45, '#cdeffd'], [0.62, '#b8e6b0'], [1, '#7ec98a']]);
  circ(c, 84, 70, 34, '#ffd93c'); circ(c, 84, 70, 48, 'rgba(255,217,60,0.3)');
  cloud(c, 300, 62, 0.9, 'rgba(255,255,255,0.95)'); cloud(c, 492, 104, 0.75, 'rgba(255,255,255,0.9)');
  tri(c, -20, 300, 150, 196, 320, 300, '#8fce9b'); tri(c, 280, 300, 460, 210, 620, 300, '#7cc48c');
  // cottage behind trees
  rect(c, 252, 238, 104, 70, '#fdf3e0'); tri(c, 242, 238, 304, 196, 366, 238, '#b5533c');
  rect(c, 292, 262, 24, 46, '#8a5a2b'); rect(c, 262, 254, 20, 20, '#bfe8ef'); rect(c, 326, 254, 20, 20, '#bfe8ef');
  rect(c, 332, 206, 14, 26, '#9a8a7a');
  // fence
  for (let i = 0; i < 16; i++) { const x = 8 + i * 38; rect(c, x, 302, 8, 34, '#e8dcc4'); tri(c, x, 302, x + 4, 294, x + 8, 302, '#e8dcc4'); }
  rect(c, 0, 312, 600, 6, '#d9c9a8');
  // big green tree (left) + bird
  tree(c, 118, 356, 1.25, '#4da65a');
  circ(c, 92, 238, 30, '#5cb86a'); circ(c, 152, 246, 26, '#5cb86a');
  [[86, 262], [128, 224], [160, 272], [104, 292]].forEach(([x, y]) => circ(c, x, y, 7, '#ff5d5d'));
  if (!v) { ell(c, 140, 205, 13, 9, '#3a86c8'); circ(c, 151, 198, 7, '#3a86c8'); // DIFF 7: bird gone
    tri(c, 157, 198, 166, 201, 157, 204, '#ffb53a'); tri(c, 128, 202, 114, 194, 120, 210, '#2e6aa8');
    circ(c, 153, 196, 2, '#1c1430'); }
  // cherry tree (right): blossom colour swap
  tree(c, 502, 360, 1.2, v ? '#fdf3e0' : '#f7a8c4', '#5a4030'); // DIFF 2
  circ(c, 470, 252, 28, v ? '#fdf3e0' : '#fbc2d9'); circ(c, 536, 258, 24, v ? '#f7e8c3' : '#fbc2d9');
  for (let i = 0; i < 22; i++) circ(c, 440 + R() * 130, 380 + R() * 34, 3.4, 'rgba(247,168,196,0.8)');
  // butterfly
  const bf = v ? '#ff9a3c' : '#7b5ea7'; // DIFF 1: wing colour
  ell(c, 234, 138, 17, 10, bf); ell(c, 266, 138, 17, 10, bf);
  ell(c, 238, 160, 12, 8, bf); ell(c, 262, 160, 12, 8, bf);
  circ(c, 232, 136, 4, 'rgba(255,255,255,0.7)'); circ(c, 268, 136, 4, 'rgba(255,255,255,0.7)');
  ell(c, 250, 150, 4, 13, '#33241a'); line(c, 250, 138, 240, 126, '#33241a', 2); line(c, 250, 138, 260, 126, '#33241a', 2);
  ell(c, 392, 118, 11, 8, '#ff8ac2'); ell(c, 412, 118, 11, 8, '#ff8ac2'); ell(c, 402, 120, 3.4, 10, '#33241a');
  // lawn, flower beds, stone lantern
  rect(c, 0, 336, 600, 62, '#8fd694');
  const tulip = v ? '#ffd93c' : '#ff5d5d'; // DIFF 6: tulip colour
  for (let i = 0; i < 9; i++) { const x = 236 + i * 16;
    line(c, x, 398, x, 382, '#3e8a4c', 3); ell(c, x, 376, 7, 10, tulip); }
  for (let i = 0; i < 7; i++) { const x = 420 + i * 17;
    line(c, x, 398, x, 384, '#3e8a4c', 3); ell(c, x, 378, 6.4, 9, '#7b5ea7'); }
  // stone lantern: lit vs dark
  rect(c, 80, 356, 20, 34, '#9a9aa8'); rect(c, 72, 322, 36, 34, '#b8b8c4');
  rect(c, 80, 330, 20, 18, v ? '#5a5a6e' : '#ffd98a'); // DIFF 5
  if (!v) circ(c, 90, 339, 26, 'rgba(255,217,138,0.35)');
  tri(c, 66, 322, 90, 300, 114, 322, '#8a8a9c'); circ(c, 90, 296, 6, '#8a8a9c');
  // pond
  grad(c, 0, 398, 600, 114, [[0, '#5ec8d8'], [1, '#2e8aa8']]);
  ell(c, 300, 398, 320, 16, '#a8e6a0');
  sparkleWater(c, R, 420, 500, '#dff7ff', 30);
  // arched bridge
  c.strokeStyle = '#b5533c'; c.lineWidth = 15;
  c.beginPath(); c.arc(300, 452, 118, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
  c.strokeStyle = '#8a3a2a'; c.lineWidth = 5;
  c.beginPath(); c.arc(300, 446, 118, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
  for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.16 + i * 0.113);
    const x = 300 + Math.cos(a) * 118, y = 446 + Math.sin(a) * 118;
    line(c, x, y, x, y - 22, '#8a3a2a', 5); circ(c, x, y - 25, 5, '#d94f4f'); }
  // lily pads + flower
  [[120, 452, 30], [196, 478, 24], [452, 462, 28], [516, 438, 20]].forEach(([x, y, r]) => {
    c.fillStyle = '#3e9a5c'; c.beginPath(); c.moveTo(x, y);
    c.arc(x, y, r, 0.5, 5.9); c.closePath(); c.fill(); });
  if (!v) { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; // DIFF 3: lily flower gone
      ell(c, 180 + Math.cos(a) * 10, 440 + Math.sin(a) * 7, 9, 6, '#ff8ac2'); }
    circ(c, 180, 440, 6, '#ffd93c'); }
  // koi
  const koi = v ? '#fdf3e0' : '#ff8a3c'; // DIFF 4: koi colour
  ell(c, 380, 465, 30, 12, koi); tri(c, 352, 465, 330, 452, 330, 478, koi);
  circ(c, 398, 461, 3.4, '#1c1430'); ell(c, 376, 462, 9, 6, 'rgba(217,79,79,0.75)');
  ell(c, 96, 492, 24, 10, '#ffb53a'); tri(c, 74, 492, 56, 482, 56, 502, '#ffb53a'); circ(c, 110, 489, 3, '#1c1430');
  ell(c, 520, 486, 22, 9, '#ff8ac2'); tri(c, 500, 486, 484, 477, 484, 495, '#ff8ac2');
}

// ---------- Level 4 · The Bakery (7 differences) ----------
function loaf(c, x, y, s, col = '#e0a458') {
  ell(c, x, y, 26 * s, 15 * s, col);
  c.strokeStyle = '#b57a34'; c.lineWidth = 2.6 * s;
  [-12, 0, 12].forEach(dx => { c.beginPath(); c.moveTo(x + (dx - 5) * s, y - 9 * s);
    c.lineTo(x + (dx + 5) * s, y - 3 * s); c.stroke(); });
}
function drawBakery(c, v) {
  const R = seeded(404);
  grad(c, 0, 0, 600, 512, [[0, '#f7e3c3'], [0.72, '#f2d5ae'], [1, '#c98a5e']]);
  for (let i = 0; i < 8; i++) line(c, 0, 428 + i * 12, 600, 428 + i * 12, 'rgba(150,100,60,0.35)', 2);
  // bunting across the top
  const buntCols = ['#ff5d5d', '#ffb53a', '#2ec4b6', '#ff8ac2', '#7b5ea7'];
  c.strokeStyle = '#8a6a52'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, 26); c.quadraticCurveTo(300, 66, 600, 26); c.stroke();
  for (let i = 0; i < 13; i++) { const t = (i + 0.5) / 13;
    const x = t * 600, y = (1 - t) * (1 - t) * 26 + 2 * (1 - t) * t * 66 + t * t * 26;
    tri(c, x - 13, y, x + 13, y, x, y + 26, buntCols[i % 5]); }
  // window (left) with curtains
  rrect(c, 36, 96, 150, 196, 10, '#8a5a2b');
  grad(c, 46, 106, 130, 176, [[0, '#a8dcf0'], [0.7, '#cdeffd'], [1, '#8fce9b']]);
  circ(c, 140, 140, 20, '#ffd93c'); cloud(c, 92, 150, 0.55, 'rgba(255,255,255,0.95)');
  tri(c, 46, 282, 100, 216, 150, 282, '#7cc48c'); tri(c, 110, 282, 156, 230, 176, 282, '#5cb86a');
  line(c, 111, 106, 111, 282, '#8a5a2b', 6); line(c, 46, 194, 176, 194, '#8a5a2b', 6);
  const curtain = v ? '#2ec4b6' : '#ff8a7a'; // DIFF 6: curtain colour
  [[36, 1], [186, -1]].forEach(([x, dir]) => {
    c.fillStyle = curtain; c.beginPath(); c.moveTo(x, 92);
    c.quadraticCurveTo(x + dir * 34, 170, x + dir * 12, 262);
    c.lineTo(x, 262); c.closePath(); c.fill();
    for (let i = 0; i < 5; i++) circ(c, x + dir * (10 + (i % 2) * 9), 122 + i * 30, 4.4, 'rgba(255,255,255,0.75)'); });
  rect(c, 28, 88, 166, 9, '#6b4630');
  // hanging lamps
  [[232, '#ff5d5d'], [368, v ? '#7b5ea7' : '#ffb53a']].forEach(([x, shade], i) => {
    line(c, x, 44, x, 84, '#5a4632', 3);
    tri(c, x - 30, 116, x + 30, 116, x, 80, shade); // DIFF 5: right lamp shade (368,100)
    circ(c, x, 122, 9, '#ffe9a8'); circ(c, x, 122, 26, 'rgba(255,220,140,0.30)'); });
  // wall clock: hands move
  clockFace(c, 500, 118, 36, v ? 5.5 : 2.2, v ? 0.4 : 3.6); // DIFF 1
  // menu board (shapes, no words)
  rrect(c, 216, 150, 120, 96, 8, '#33415e'); rrect(c, 224, 158, 104, 80, 6, '#3f5170');
  [0, 1, 2].forEach(i => { circ(c, 242, 176 + i * 24, 7, buntCols[i]);
    rect(c, 258, 172 + i * 24, 52 - i * 9, 7, 'rgba(253,243,224,0.85)'); });
  // shelves (right) with loaves & jars
  [196, 268, 340].forEach(y => { rect(c, 376, y, 208, 10, '#8a5a2b');
    tri(c, 388, y + 10, 388, y + 26, 404, y + 10, '#6b4630');
    tri(c, 560, y + 10, 560, y + 26, 576, y + 10, '#6b4630'); });
  loaf(c, 416, 182, 0.95); loaf(c, 478, 182, 0.95, '#d18a3e');
  rrect(c, 522, 152, 30, 44, 7, v ? '#8fd94f' : '#ff5d5d'); rect(c, 526, 144, 22, 10, '#8a5a2b'); // DIFF 3: jar colour (537,174)
  circ(c, 537, 176, 8, 'rgba(255,255,255,0.5)');
  loaf(c, 414, 254, 0.95); if (!v) loaf(c, 478, 254, 0.95, '#e8b06a'); // DIFF 7: loaf gone (478,254)
  loaf(c, 542, 254, 0.9, '#d18a3e');
  [[404, '#ff8ac2'], [452, '#ffb53a'], [500, '#2ec4b6'], [548, '#ff5d5d']].forEach(([x, col]) => {
    rrect(c, x - 15, 300, 30, 40, 7, col); rect(c, x - 11, 292, 22, 10, '#8a5a2b');
    circ(c, x, 322, 7, 'rgba(255,255,255,0.55)'); });
  // counter with cake stand (centre)
  rect(c, 196, 428, 252, 84, '#7a4a34'); rect(c, 188, 416, 268, 16, '#a9764f');
  for (let i = 0; i < 4; i++) rrect(c, 214 + i * 60, 444, 46, 54, 6, '#8a5a3e');
  line(c, 300, 416, 300, 392, '#c9c9d4', 6); ell(c, 300, 392, 52, 8, '#e8e8f0');
  rrect(c, 258, 356, 84, 36, 8, '#f7a8c4'); rrect(c, 270, 330, 60, 28, 8, '#fdf3e0');
  for (let i = 0; i < 7; i++) circ(c, 264 + i * 12, 358, 6, '#fff6e3');
  if (!v) { circ(c, 300, 320, 10, '#d92038'); line(c, 300, 312, 308, 300, '#3e8a4c', 3); } // DIFF 2: cherry gone
  circ(c, 282, 324, 7, '#d92038'); circ(c, 318, 324, 7, '#d92038');
  // croissants & cupcakes on the counter
  [[222, 404], [384, 404], [420, 404]].forEach(([x, y]) => {
    ell(c, x, y, 20, 11, '#e0a458'); ell(c, x - 14, y + 3, 10, 7, '#d18a3e'); ell(c, x + 14, y + 3, 10, 7, '#d18a3e'); });
  [[248, '#7b5ea7'], [356, '#2ec4b6']].forEach(([x, col]) => {
    tri(c, x - 13, 416, x + 13, 416, x + 8, 396, '#f4e3c8'); tri(c, x - 13, 416, x - 8, 396, x + 8, 396, '#e8d0a8');
    circ(c, x, 392, 13, col); circ(c, x, 378, 5, '#d92038'); });
  // table + chairs (left), teapot
  ell(c, 104, 420, 62, 13, '#a9764f'); rect(c, 98, 420, 12, 66, '#8a5a2b');
  ell(c, 104, 490, 36, 8, '#8a5a2b');
  ell(c, 88, 402, 20, 15, '#2e7d8c'); tri(c, 104, 396, 122, 388, 106, 406, '#2e7d8c');
  circ(c, 88, 386, 5, '#33415e');
  rrect(c, 128, 404, 22, 14, 4, '#fdf3e0');
  [[22], [168]].forEach(([x]) => { rect(c, x, 392, 10, 62, '#8a5a2b');
    rect(c, x - 4, 438, 34, 9, '#a9764f'); rect(c, x, 447, 8, 40, '#8a5a2b');
    rect(c, x + 20, 447, 8, 40, '#8a5a2b'); });
  // cat on a rug (bottom left): coat colour swap
  ell(c, 104, 496, 72, 13, '#b5533c'); ell(c, 104, 496, 52, 9, '#d98a5e');
  const cat = v ? '#8a8a9c' : '#f09a3c'; // DIFF 4
  ell(c, 104, 478, 34, 15, cat); circ(c, 136, 466, 14, cat);
  tri(c, 126, 456, 130, 442, 138, 454, cat); tri(c, 140, 454, 148, 442, 150, 456, cat);
  c.strokeStyle = cat; c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.arc(66, 472, 16, 0.4, 2.4); c.stroke();
  line(c, 132, 466, 138, 466, '#33241a', 2.4); circ(c, 146, 470, 2.6, '#d96a7a');
  [[92, 470], [112, 466]].forEach(([x, y]) => line(c, x, y - 8, x, y + 8, 'rgba(90,50,20,0.5)', 4));
  // baker behind counter (right of cake)
  person(c, 500, 512, 1.06, '#fdf3e0', '#7a4a34', '#c98a5e');
  rrect(c, 482, 512 - 96, 36, 20, 8, '#ffffff'); ell(c, 500, 512 - 98, 24, 12, '#ffffff');
  rrect(c, 484, 512 - 62, 32, 44, 6, '#ff8a7a');
}

// ---------- Level 5 · Dusk Station (8 differences) ----------
function drawStation(c, v) {
  const R = seeded(505);
  grad(c, 0, 0, 600, 512, [[0, '#4a4a8c'], [0.4, '#c96a7a'], [0.58, '#ffb877'], [0.62, '#6e5a7a'], [1, '#4a3a5e']]);
  circ(c, 96, 210, 34, '#ffd98a'); circ(c, 96, 210, 52, 'rgba(255,200,120,0.3)');
  cloud(c, 300, 70, 0.9, 'rgba(255,205,190,0.85)'); cloud(c, 500, 120, 0.8, 'rgba(255,205,190,0.8)');
  if (!v) { gull(c, 280, 92, 1, '#2c2444'); gull(c, 322, 116, 0.75, '#2c2444'); } // DIFF 6: birds gone
  gull(c, 430, 66, 0.85, '#2c2444');
  tri(c, 380, 300, 510, 196, 620, 300, '#5d5a8c');
  tri(c, 478, 224, 510, 196, 542, 224, '#fdf3e0'); // snowcap (same both pictures)
  tri(c, -30, 300, 90, 222, 210, 300, '#6e6aa0');
  // station building + clock tower (left)
  rect(c, 28, 236, 196, 96, '#e8cfa8'); tri(c, 18, 236, 126, 196, 234, 236, '#8a4a5e');
  windows(c, 48, 256, 4, 2, 44, 38, 24, 26, '#ffd98a', '#7a6a8a', R, 0.7);
  rect(c, 104, 128, 62, 128, '#f2dcba'); tri(c, 96, 128, 135, 82, 174, 128, '#8a4a5e');
  line(c, 135, 82, 135, 58, '#5a4632', 3); tri(c, 135, 58, 135, 74, 158, 66, '#ff5d5d');
  clockFace(c, 135, 162, 24, v ? 0.6 : 4.4, v ? 5.8 : 1.2); // DIFF 3: tower clock
  rect(c, 120, 206, 30, 50, '#7a4a34');
  // signal gantry (far left): red vs green
  line(c, 58, 332, 58, 252, '#33415e', 6); rrect(c, 44, 252, 28, 52, 7, '#241a3d');
  circ(c, 58, 266, 8, v ? '#3a2c3a' : '#ff4040'); // DIFF 7: signal colour
  circ(c, 58, 290, 8, v ? '#3ce88a' : '#2c3a2c');
  // train (centre-right)
  rrect(c, 196, 252, 392, 104, 26, '#2e6f8e');
  rrect(c, 196, 252, 392, 30, 15, '#3a86a8');
  rect(c, 196, 322, 392, 16, v ? '#ffb53a' : '#ff5d5d'); // DIFF 1: stripe colour (392,330)
  rrect(c, 536, 262, 52, 84, 20, '#bfe8ef'); // cab window
  for (let i = 0; i < 5; i++) {
    const x = 300 + i * 48;
    rrect(c, x, 272, 38, 42, 8, '#ffe9b8');
    if (i === 3 && !v) { circ(c, x + 19, 292, 10, '#5a4030'); // DIFF 2: passenger gone (463,293)
      ell(c, x + 19, 314, 13, 9, '#7b5ea7'); }
    else if (i === 1) { circ(c, x + 19, 292, 10, '#8a5a3c'); ell(c, x + 19, 314, 13, 9, '#2ec4b6'); }
    else if (i === 4) { circ(c, x + 19, 292, 10, '#f2c49b'); ell(c, x + 19, 314, 13, 9, '#ff8ac2'); }
  }
  // sliding door: closed vs open (dark gap)
  if (v) { rrect(c, 222, 266, 44, 84, 8, '#17303e'); rect(c, 240, 266, 4, 84, '#0e222c'); }
  else { rrect(c, 222, 266, 44, 84, 8, '#3a86a8'); rrect(c, 230, 276, 28, 36, 6, '#ffe9b8');
    line(c, 244, 266, 244, 350, '#2e6f8e', 4); } // DIFF 4: door (244,308)
  circ(c, 578, 330, 9, '#ffe9a8'); circ(c, 578, 330, 22, 'rgba(255,233,168,0.35)');
  [250, 330, 470, 545].forEach(x => { circ(c, x, 364, 17, '#241a3d'); circ(c, x, 364, 7, '#8a8a9c'); });
  // platform, tracks
  rect(c, 0, 356, 600, 44, '#9a8aa8'); rect(c, 0, 356, 600, 8, '#fdf3e0');
  for (let i = 0; i < 10; i++) rect(c, 14 + i * 62, 362, 30, 5, '#ffb53a');
  rect(c, 0, 400, 600, 112, '#3e324e');
  [424, 462].forEach(y => { line(c, 0, y, 600, y, '#c9c9d4', 5); line(c, 0, y + 16, 600, y + 16, '#8a8a9c', 4);
    for (let i = 0; i < 12; i++) rect(c, 8 + i * 52, y + 2, 26, 12, '#5a4632'); });
  // lamp post (right): lit vs dark
  line(c, 552, 356, 552, 262, '#241a3d', 6); line(c, 552, 262, 528, 250, '#241a3d', 5);
  circ(c, 524, 252, 11, v ? '#5a5a6e' : '#ffe9a8'); // DIFF 5
  if (!v) circ(c, 524, 252, 34, 'rgba(255,233,168,0.32)');
  line(c, 170, 356, 170, 276, '#241a3d', 6); circ(c, 170, 268, 10, '#ffe9a8');
  circ(c, 170, 268, 30, 'rgba(255,233,168,0.3)');
  // waiting people + suitcases (platform left)
  person(c, 96, 398, 0.92, '#d94f4f', '#33415e', '#f2c49b', '#f4e3c8');
  person(c, 150, 402, 0.8, '#2ec4b6', '#5d3a6e', '#8a5a3c');
  rrect(c, 112, 402, 40, 34, 7, v ? '#2ec4b6' : '#b5533c'); // DIFF 8b→ suitcase colour (132,419)
  rect(c, 112, 416, 40, 6, 'rgba(0,0,0,0.25)'); line(c, 124, 402, 124, 392, '#5a4632', 4);
  line(c, 140, 402, 140, 392, '#5a4632', 4); line(c, 124, 392, 140, 392, '#5a4632', 4);
  rrect(c, 44, 410, 34, 28, 6, '#7b5ea7'); rect(c, 44, 422, 34, 5, 'rgba(0,0,0,0.25)');
  // departure board (shapes)
  rrect(c, 356, 150, 150, 74, 8, '#241a3d');
  [0, 1, 2].forEach(i => { circ(c, 378, 170 + i * 20, 6, ['#3ce88a', '#ffb53a', '#ff5d5d'][i]);
    rect(c, 394, 166 + i * 20, 84 - i * 16, 8, 'rgba(253,243,224,0.85)'); });
  line(c, 380, 224, 380, 252, '#241a3d', 6); line(c, 482, 224, 482, 252, '#241a3d', 6);
}

// ---------- Level 6 · Lantern Festival (9 differences) ----------
function firework(c, x, y, r, col, R) {
  for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7 + R() * 0.14;
    const x2 = x + Math.cos(a) * r, y2 = y + Math.sin(a) * r;
    line(c, x + Math.cos(a) * r * 0.34, y + Math.sin(a) * r * 0.34, x2, y2, col, 3);
    circ(c, x2, y2, 3.6, col); }
  circ(c, x, y, 5, '#fff6e3');
}
function drawFestival(c, v) {
  const R = seeded(606);
  grad(c, 0, 0, 600, 512, [[0, '#141038'], [0.5, '#2c1e5e'], [0.74, '#4a2c6e'], [0.78, '#1e3a5e'], [1, '#12283e']]);
  stars(c, R, 110, 300);
  circ(c, 512, 72, 34, '#f7e8c3');
  if (v) circ(c, 528, 60, 28, '#1d1650'); // DIFF 4: moon notch appears
  circ(c, 498, 62, 6, '#e3d0a4'); circ(c, 520, 86, 8, '#e3d0a4');
  firework(c, 118, 92, 52, v ? '#2ec4b6' : '#ff5d8a', R); // DIFF 1: firework colour
  firework(c, 428, 128, 38, '#ffb53a', R);
  firework(c, 238, 64, 30, '#7b9ef0', R);
  // pagoda (centre)
  const tiers = [[196, 318, 208, 44], [222, 256, 156, 40], [246, 200, 108, 36], [266, 152, 68, 32]];
  tiers.forEach(([x, y, w, h], ti) => {
    rect(c, x, y, w, h, ti % 2 ? '#8a3a4a' : '#a84455');
    c.fillStyle = '#4a3578'; c.beginPath();
    c.moveTo(x - 26, y + 4); c.quadraticCurveTo(x + w / 2, y - 30, x + w + 26, y + 4);
    c.quadraticCurveTo(x + w / 2, y - 8, x - 26, y + 4); c.fill();
    lantern(c, x - 20, y + 16, 9, '#ff5d5d'); lantern(c, x + w + 20, y + 16, 9, '#ffb53a');
    const n = 4 - ti;
    for (let i = 0; i < n; i++) {
      const wx = x + (i + 0.5) * w / n - 11;
      const dark = ti === 1 && i === 1 && v; // DIFF 8: one window goes dark (300,276)
      rrect(c, wx, y + 12, 22, 26, 4, dark ? '#3a2440' : '#ffd98a');
    }
  });
  line(c, 300, 152, 300, 116, '#c9a24a', 4);
  circ(c, 300, 108, 10, v ? '#2ec4b6' : '#ffd93c'); // DIFF 2: finial orb colour
  circ(c, 300, 108, 20, 'rgba(255,217,60,0.25)');
  rect(c, 282, 326, 36, 40, '#5e2432'); circ(c, 300, 344, 8, '#ffd98a');
  // side pavilions + trees
  [[36, 300], [468, 300]].forEach(([x, y]) => {
    rect(c, x, y, 96, 66, '#6e3244');
    c.fillStyle = '#4a3578'; c.beginPath();
    c.moveTo(x - 16, y + 4); c.quadraticCurveTo(x + 48, y - 34, x + 112, y + 4);
    c.quadraticCurveTo(x + 48, y - 8, x - 16, y + 4); c.fill();
    windows(c, x + 14, y + 16, 3, 1, 28, 30, 17, 24, '#ffd98a', '#3a2440', R, 0.8);
  });
  tree(c, 160, 372, 0.95, '#2c4a5e', '#241a3d'); tree(c, 448, 372, 0.9, '#2c4a5e', '#241a3d');
  lanternString(c, -6, 196, 250, 238, 26, 6, ['#ff5d5d', '#ffb53a', '#ff8ac2']);
  lanternString(c, 350, 238, 606, 196, 26, 6, ['#ffb53a', '#ff5d5d', '#2ec4b6'],
    v ? 2 : -1, '#ff8ac2'); // DIFF 5: lantern colour (x≈478,y≈252) — verified in test
  // river + reflections
  sparkleWater(c, R, 404, 500, '#9ad8f0', 36);
  ell(c, 300, 420, 60, 6, 'rgba(255,190,110,0.4)'); ell(c, 300, 448, 84, 6, 'rgba(255,150,130,0.3)');
  ell(c, 512, 428, 30, 5, 'rgba(247,232,195,0.45)');
  // floating lanterns on the water
  const floaters = [[84, 442], [160, 468], [248, 438], [356, 472], [430, 444]];
  floaters.forEach(([x, y], i) => {
    if (i === 1 && v) return; // DIFF 3: floating lantern gone (160,468)
    ell(c, x, y + 16, 20, 4, 'rgba(255,190,110,0.4)');
    lantern(c, x, y, 13, ['#ff5d5d', '#ffb53a', '#ff8ac2', '#ff5d5d', '#ffb53a'][i]);
  });
  if (!v) { ell(c, 356, 496, 26, 5, 'rgba(255,93,93,0.55)'); } // DIFF 9: red reflection gone
  else ell(c, 356, 496, 26, 5, 'rgba(46,196,182,0.5)');
  // lantern boat (right)
  line(c, 498, 356, 498, 424, '#3a2a20', 5);
  tri(c, 504, 364, 504, 420, 552, 420, v ? '#2ec4b6' : '#f7d9b0'); // DIFF 6: sail colour (522,398)
  tri(c, 492, 376, 492, 420, 458, 420, '#e8b48f');
  c.fillStyle = '#5e3244'; c.beginPath();
  c.moveTo(446, 424); c.lineTo(566, 424); c.lineTo(542, 448); c.lineTo(468, 448); c.closePath(); c.fill();
  lantern(c, 498, 352, 10, '#ff5d5d'); person(c, 520, 422, 0.55, '#ffb53a', '#2c1e42');
  // crowd silhouettes + umbrella (foreground)
  rect(c, 0, 478, 600, 34, '#17102e');
  [[52, '#ff5d5d'], [128, '#2ec4b6'], [330, '#ffb53a'], [416, '#ff8ac2'], [556, '#7b5ea7']].forEach(([x, col]) =>
    person(c, x, 512, 0.88, col, '#1c1430', '#c98a5e'));
  person(c, 232, 512, 0.92, '#3a86c8', '#1c1430', '#f2c49b');
  c.fillStyle = v ? '#ffd93c' : '#ff5d5d'; // DIFF 7: umbrella colour
  c.beginPath(); c.arc(232, 446, 46, Math.PI, 0); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(90,30,20,0.5)'; c.lineWidth = 2;
  [-30, -15, 0, 15, 30].forEach(dx => line(c, 232, 446, 232 + dx * 1.45, 446 - Math.sqrt(46 * 46 - (dx * 1.45) ** 2) + 2, 'rgba(90,30,20,0.45)', 2));
  line(c, 232, 400, 232, 470, '#5a4632', 4);
}

export const LEVELS = [
  { name: 'Harbor Dawn', sub: 'sails & stripes', time: 150, draw: drawHarbor,
    diffs: [
      { x: 180, y: 80, r: 44, label: 'a cloud drifted away' },
      { x: 70, y: 208, r: 38, label: 'the lighthouse stripe changed colour' },
      { x: 332, y: 378, r: 48, label: 'the big sail changed colour' },
      { x: 522, y: 392, r: 32, label: 'the buoy is missing' },
      { x: 148, y: 401, r: 30, label: 'the little flag changed colour' },
    ] },
  { name: 'Night Market', sub: 'lanterns & fruit', time: 170, draw: drawMarket,
    diffs: [
      { x: 522, y: 64, r: 40, label: 'the moon filled in' },
      { x: 232, y: 150, r: 32, label: 'one lantern changed colour' },
      { x: 300, y: 287, r: 46, label: 'the middle awning changed colour' },
      { x: 58, y: 368, r: 38, label: 'the fruit changed colour' },
      { x: 432, y: 422, r: 34, label: 'a hat vanished' },
      { x: 505, y: 346, r: 36, label: 'the sign became a star' },
    ] },
  { name: 'Garden Pond', sub: 'koi & tulips', time: 180, draw: drawGarden,
    diffs: [
      { x: 250, y: 150, r: 34, label: 'the butterfly changed colour' },
      { x: 502, y: 252, r: 50, label: 'the blossom turned white' },
      { x: 180, y: 440, r: 34, label: 'the lily flower is missing' },
      { x: 380, y: 465, r: 38, label: 'the koi changed colour' },
      { x: 90, y: 339, r: 34, label: 'the stone lantern went dark' },
      { x: 300, y: 382, r: 44, label: 'the tulips changed colour' },
      { x: 140, y: 202, r: 32, label: 'the bird flew off' },
    ] },
  { name: 'The Bakery', sub: 'warm bread', time: 180, draw: drawBakery,
    diffs: [
      { x: 500, y: 118, r: 44, label: 'the clock tells a new time' },
      { x: 300, y: 322, r: 36, label: 'the top cherry is missing' },
      { x: 537, y: 174, r: 34, label: 'the jam jar changed colour' },
      { x: 112, y: 472, r: 42, label: 'the cat changed colour' },
      { x: 368, y: 102, r: 38, label: 'a lamp shade changed colour' },
      { x: 56, y: 190, r: 42, label: 'the curtains changed colour' },
      { x: 478, y: 254, r: 38, label: 'a loaf is missing' },
    ] },
  { name: 'Dusk Station', sub: 'the 6:40 train', time: 200, draw: drawStation,
    diffs: [
      { x: 392, y: 330, r: 56, label: 'the train stripe changed colour' },
      { x: 463, y: 293, r: 34, label: 'a passenger left their seat' },
      { x: 135, y: 162, r: 36, label: 'the tower clock moved' },
      { x: 244, y: 308, r: 42, label: 'the train door opened' },
      { x: 524, y: 252, r: 36, label: 'the platform lamp went out' },
      { x: 292, y: 102, r: 40, label: 'the birds flew off' },
      { x: 58, y: 278, r: 34, label: 'the signal turned green' },
      { x: 132, y: 419, r: 38, label: 'the suitcase changed colour' },
    ] },
  { name: 'Lantern Festival', sub: 'river fireworks', time: 220, draw: drawFestival,
    diffs: [
      { x: 118, y: 92, r: 56, label: 'the firework changed colour' },
      { x: 300, y: 108, r: 32, label: 'the pagoda orb changed colour' },
      { x: 160, y: 468, r: 34, label: 'a floating lantern drifted off' },
      { x: 512, y: 72, r: 44, label: 'the moon lost a bite' },
      { x: 457, y: 280, r: 34, label: 'one lantern changed colour' },
      { x: 522, y: 398, r: 42, label: 'the boat sail changed colour' },
      { x: 232, y: 428, r: 48, label: 'the umbrella changed colour' },
      { x: 300, y: 276, r: 36, label: 'a pagoda window went dark' },
      { x: 356, y: 496, r: 34, label: 'the reflection changed colour' },
    ] },
];
export const TOTAL_DIFFS = LEVELS.reduce((n, l) => n + l.diffs.length, 0);

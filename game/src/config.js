// Twin Lanterns — layout constants and scoring rules.
export const W = 1280, H = 720;
export const PANEL_W = 600, PANEL_H = 512;
export const PANEL_Y = 96;
export const PANEL_X = [24, 656]; // left / right picture origins
export const HUD_H = 84;
export const BAR_Y = 624; // bottom control bar

export const HINTS_PER_LEVEL = 3;
export const MISTAKE_TIME_PENALTY = 8; // seconds off the clock
export const MISTAKE_SCORE_PENALTY = 40;
export const COMBO_WINDOW_MS = 6000; // find again inside this to raise the multiplier
export const BASE_FIND_SCORE = 100;
export const HINT_SCORE_COST = 60;

export const COLORS = {
  ink: '#1c1430', paper: '#fff6e3', gold: '#ffb53a', coral: '#ff5d5d',
  teal: '#2ec4b6', violet: '#7b5ea7', night: '#141021', panel: '#241a3d',
};

export function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

// NBC Synthwave Color Palette and Design System Constants
export const NBC = {
  CYAN: '#00E5FF',
  MAGENTA: '#FF00FF',
  DARK_BG: '#1A1A2E',
  DARK_ROW: '#16213E',
  DEEP_BLUE: '#0F3460',
  ACCENT_RED: '#E94560',
  WARM_GOLD: '#FFD700',
  WHITE: '#FFFFFF',
  LIGHT_GRAY: '#CCCCCC',
  MED_GRAY: '#888888',
} as const;

export const NBC_FONTS = {
  PRIMARY: 'Arial, Helvetica, sans-serif',
  MONO: 'Courier New, monospace',
} as const;

export const NBC_DEFAULTS = {
  FPS: 24,
  WIDTH: 1920,
  HEIGHT: 1080,
  DURATION_YOUTUBE: 120 * 24, // 2 min at 24fps
  DURATION_RADIO_LOOP: 30 * 24, // 30s loop
  DURATION_LIVESTREAM: 60 * 24, // 1 min loop
  DURATION_EPISODE_INTRO: 20 * 24, // 20s
  DURATION_SOCIAL: 15 * 24, // 15s
} as const;

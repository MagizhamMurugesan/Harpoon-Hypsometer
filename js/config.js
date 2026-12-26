export const CONFIG = {
  CANVAS_WIDTH: 960,
  CANVAS_HEIGHT: 540,
  MAX_DELTA_TIME: 0.05, // Clamp dt to 50ms to prevent physics spikes on tab switch
  WATERLINE_Y: 160,
  PLAYER: {
    WIDTH: 48,
    HEIGHT: 24,
    SPEED: 280,
    Y: 144,
  },
  COLORS: {
    SKY_TOP: '#0a1929',
    SKY_BOTTOM: '#1b3b5a',
    WATER_TOP: '#0f3d5e',
    WATER_BOTTOM: '#04121f',
    WATERLINE: '#66c7f4',
    PLAYER: '#f4a261',
    RETICLE: '#e76f51',
    TEXT_PRIMARY: '#f1faee',
    TEXT_MUTED: '#a8dadc',
    OVERLAY_BG: 'rgba(4, 14, 24, 0.72)',
  },
};

export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
});

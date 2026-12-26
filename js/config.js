export const CONFIG = {
  CANVAS_WIDTH: 960,
  CANVAS_HEIGHT: 540,
  MAX_DELTA_TIME: 0.05, // Clamp dt to 50ms to prevent physics spikes on tab switch
  DOCK_DECK_Y: 430,
  ELEVATION_METERS_PER_PIXEL: 2.5,
  LEVEL_TWO_TARGET_WINDOW_SECONDS: 120,
  LEVEL_COMPLETE_BUTTON: {
    x: 330,
    y: 356,
    width: 300,
    height: 56,
  },
  LEVEL_RESTART_BUTTON: {
    x: 330,
    y: 426,
    width: 300,
    height: 48,
  },
  ATTEMPT_RETRY_BUTTON: {
    x: 330,
    y: 448,
    width: 300,
    height: 44,
  },
  HUD_BUTTONS: {
    HEAT: { x: 16, y: 84, width: 108, height: 26 },
    MEASURE: { x: 836, y: 84, width: 108, height: 26 },
  },
  BAROMETRIC_TUBE: {
    AMBIENT_TEMPERATURE_C: 20,
    READY_TEMPERATURE_C: 100,
    HEATING_RATE_C_PER_SECOND: 20,
  },
  PLAYER: {
    WIDTH: 44,
    HEIGHT: 28,
    SPEED: 280,
    Y: 402,
  },
  WINCH: {
    REEL_SPEED: 160,
    MIN_LENGTH: 28,
    MAX_LENGTH: 340,
    INITIAL_LENGTH: 70,
    STABILIZE_DAMPING: 12,
    MAX_SAFE_TENSION: 1.0,
    SNAP_COOLDOWN: 1.5,
    LEVEL_TWO_MIN_LENGTH: 36,
    LEVEL_TWO_MAX_LENGTH: 308,
    LEVEL_TWO_MAX_SAFE_TENSION: 0.78,
    LEVEL_TWO_ALIGNMENT_RADIUS: 14,
    LEVEL_TWO_LANE_TRANSFER_LENGTH: 132,
  },
  COLORS: {
    // Atmospheric sky gradient (high-altitude twilight-to-amber)
    SKY_TOP: '#12264a',
    SKY_MID: '#2b5876',
    SKY_HORIZON: '#e89973',
    SUN_GLOW: 'rgba(255, 214, 153, 0.28)',

    // Background layers
    CLOUD_FAR: 'rgba(255, 236, 224, 0.22)',
    CLOUD_MID: 'rgba(255, 222, 199, 0.36)',
    WHALE_FAR: 'rgba(28, 49, 84, 0.42)',
    WHALE_MID: 'rgba(20, 39, 71, 0.68)',

    // Midground & Dock structures
    SHAFT_BG: 'rgba(13, 28, 51, 0.55)',
    SHAFT_FRAME: '#4a7c9b',
    SHAFT_GRID: 'rgba(136, 212, 245, 0.2)',
    PLATFORM_TOP: '#d99b52',
    PLATFORM_BODY: '#354f69',
    PLATFORM_TRIM: '#7ec8e3',

    // Measurement stations & Target indicators
    STATION_BODY: '#263b52',
    STATION_ACCENT: '#48cae4',
    STATION_LIGHT: '#90e0ef',
    TARGET_GLOW: '#ff6b6b',
    TARGET_RING: '#ffd166',

    // Foreground
    PLAYER: '#f4a261',
    PLAYER_ACCENT: '#2a9d8f',
    RETICLE: '#ffd166',
    TEXT_PRIMARY: '#f8fafc',
    TEXT_MUTED: '#bde0fe',
    OVERLAY_BG: 'rgba(10, 20, 40, 0.72)',
  },
};

export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
});

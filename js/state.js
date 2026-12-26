import { CONFIG, GAME_STATES } from './config.js';

export class StateManager {
  constructor() {
    this.current = GAME_STATES.MENU;
    this.score = 0;
    this.lives = 3;
    this.altitude = 0; // Hypsometer reading (meters)
    this.elapsedTime = 0;

    this.player = {
      x: CONFIG.CANVAS_WIDTH / 2 - CONFIG.PLAYER.WIDTH / 2,
      y: CONFIG.PLAYER.Y,
      width: CONFIG.PLAYER.WIDTH,
      height: CONFIG.PLAYER.HEIGHT,
      vx: 0,
    };

    this.entities = [];
  }

  setState(nextState) {
    if (!Object.values(GAME_STATES).includes(nextState)) {
      throw new Error(`Invalid game state: ${nextState}`);
    }
    this.current = nextState;
  }

  startNewGame() {
    this.score = 0;
    this.lives = 3;
    this.altitude = 0;
    this.elapsedTime = 0;
    this.player.x = CONFIG.CANVAS_WIDTH / 2 - CONFIG.PLAYER.WIDTH / 2;
    this.player.vx = 0;
    this.entities = [];
    this.setState(GAME_STATES.PLAYING);
  }

  togglePause() {
    if (this.current === GAME_STATES.PLAYING) {
      this.setState(GAME_STATES.PAUSED);
    } else if (this.current === GAME_STATES.PAUSED) {
      this.setState(GAME_STATES.PLAYING);
    }
  }

  is(state) {
    return this.current === state;
  }
}

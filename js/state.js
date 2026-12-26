import { CONFIG, GAME_STATES } from './config.js';

export class StateManager {
  constructor() {
    this.current = GAME_STATES.MENU;
    this.level = 1;
    this.score = 0;
    this.lives = 3;
    this.levelStartScore = this.score;
    this.levelStartLives = this.lives;
    this.gameOverReason = '';
    this.altitude = 0; // Hypsometer reading (meters)
    this.elapsedTime = 0;
    this.visibilityTimeRemaining = 0;

    this.player = {
      x: CONFIG.CANVAS_WIDTH / 2 - CONFIG.PLAYER.WIDTH / 2,
      y: CONFIG.PLAYER.Y,
      width: CONFIG.PLAYER.WIDTH,
      height: CONFIG.PLAYER.HEIGHT,
      vx: 0,
    };

    this.winch = {
      tetherLength: CONFIG.WINCH.INITIAL_LENGTH,
      reelAngle: 0,
      isExtending: false,
      isRetracting: false,
      isStabilizing: false,
      tension: 0, // 0..1+
      laneTransferBlocked: false,
      tensionWarning: false,
      isSnapped: false,
      snapTimer: 0,
    };

    this.hypsometer = {
      x: CONFIG.CANVAS_WIDTH / 2,
      y: CONFIG.PLAYER.Y + CONFIG.PLAYER.HEIGHT + CONFIG.WINCH.INITIAL_LENGTH,
      radius: 10,
      swayAngle: 0,
      swayVel: 0,
      barometricLevel: 0.5, // 0..1 fluid column level
      isMeasuring: false,
      temperatureC: CONFIG.BAROMETRIC_TUBE.AMBIENT_TEMPERATURE_C,
      isHeating: false,
      isReady: false,
    };

    this.measurement = {
      activeShaftIndex: -1,
      activeTargetIndex: 0,
      aligned: false,
      elevationDelta: 0,
      targetElevation: 0,
      measuredElevation: null,
      targetVisible: true,
      attempts: 0,
      canRetry: false,
      targetProgress: new Map(),
      feedback: '',
      feedbackType: '',
      feedbackTimer: 0,
      completedTargets: new Set(),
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
    this.level = 1;
    this.score = 0;
    this.lives = 3;
    this.levelStartScore = this.score;
    this.levelStartLives = this.lives;
    this.gameOverReason = '';
    this._resetLevelProgress();
  }

  configureTargets(targets) {
    this.measurement.targetProgress = new Map(
      targets.map((target) => [
        target.code,
        { attempts: 0, completed: false, measuredElevation: null },
      ])
    );
  }

  startNextLevel() {
    if (!this.is(GAME_STATES.LEVEL_COMPLETE)) {
      throw new Error('Cannot advance before completing the current level.');
    }
    this.level += 1;
    this.levelStartScore = this.score;
    this.levelStartLives = this.lives;
    this._resetLevelProgress();
  }

  restartLevel() {
    this.score = this.levelStartScore;
    this.lives = this.levelStartLives;
    this._resetLevelProgress();
  }

  _resetLevelProgress() {
    this.altitude = 0;
    this.elapsedTime = 0;
    this.gameOverReason = '';
    this.visibilityTimeRemaining =
      this.level === 2 ? CONFIG.LEVEL_TWO_TARGET_WINDOW_SECONDS : 0;
    this.player.x = CONFIG.CANVAS_WIDTH / 2 - CONFIG.PLAYER.WIDTH / 2;
    this.player.vx = 0;
    this.winch.tetherLength = CONFIG.WINCH.INITIAL_LENGTH;
    this.winch.reelAngle = 0;
    this.winch.isExtending = false;
    this.winch.isRetracting = false;
    this.winch.isStabilizing = false;
    this.winch.tension = 0;
    this.winch.laneTransferBlocked = false;
    this.winch.tensionWarning = false;
    this.winch.isSnapped = false;
    this.winch.snapTimer = 0;
    this.hypsometer.swayAngle = 0;
    this.hypsometer.swayVel = 0;
    this.hypsometer.barometricLevel = 0.5;
    this.hypsometer.isMeasuring = false;
    this.hypsometer.temperatureC = CONFIG.BAROMETRIC_TUBE.AMBIENT_TEMPERATURE_C;
    this.hypsometer.isHeating = false;
    this.hypsometer.isReady = false;
    this.measurement.activeShaftIndex = -1;
    this.measurement.activeTargetIndex = 0;
    this.measurement.aligned = false;
    this.measurement.elevationDelta = 0;
    this.measurement.targetElevation = 0;
    this.measurement.measuredElevation = null;
    this.measurement.targetVisible = true;
    this.measurement.attempts = 0;
    this.measurement.canRetry = false;
    for (const progress of this.measurement.targetProgress.values()) {
      progress.attempts = 0;
      progress.completed = false;
      progress.measuredElevation = null;
    }
    this.measurement.feedback = '';
    this.measurement.feedbackType = '';
    this.measurement.feedbackTimer = 0;
    this.measurement.completedTargets.clear();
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

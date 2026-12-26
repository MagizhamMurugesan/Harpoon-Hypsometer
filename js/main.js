import { CONFIG, GAME_STATES } from './config.js';
import { AudioFeedback } from './audio.js';
import { StateManager } from './state.js';
import { InputManager } from './input.js';
import { CollisionSystem } from './collision.js';
import { Renderer } from './renderer.js';
import { Environment } from './environment.js';
import { TutorialSystem } from './tutorial.js';

const canvas = document.getElementById('game-canvas');
const state = new StateManager();
state.canvasWidth = CONFIG.CANVAS_WIDTH;
state.canvasHeight = CONFIG.CANVAS_HEIGHT;

const audio = new AudioFeedback();
const input = new InputManager(canvas, () => audio.unlock());
const collision = new CollisionSystem();
const renderer = new Renderer(canvas);
const environment = new Environment(state.level);
state.configureTargets(environment.targetIndicators);
const tutorial = new TutorialSystem();

let lastTimestamp = 0;

function restartMeasurementAttempt() {
  state.winch.tetherLength = CONFIG.WINCH.INITIAL_LENGTH;
  state.winch.reelAngle = 0;
  state.winch.tension = 0;
  state.winch.isExtending = false;
  state.winch.isRetracting = false;
  state.winch.isStabilizing = false;
  state.winch.tensionWarning = false;
  state.winch.laneTransferBlocked = false;
  state.winch.isSnapped = false;
  state.winch.snapTimer = 0;
  state.hypsometer.swayAngle = 0;
  state.hypsometer.swayVel = 0;
  state.measurement.aligned = false;
  state.measurement.canRetry = false;
  state.measurement.feedback = '';
  state.measurement.feedbackType = '';
  state.measurement.feedbackTimer = 0;
}

function restartCurrentLevel() {
  state.restartLevel();
  environment.setLevel(state.level);
  state.configureTargets(environment.targetIndicators);
  tutorial.reset();
}

function update(dt) {
  if (!state.is(GAME_STATES.MENU) && input.wasKeyPressed('KeyR')) {
    restartCurrentLevel();
    return;
  }

  if (state.is(GAME_STATES.MENU)) {
    if (input.wasKeyPressed('Enter') || input.pointer.justClicked) {
      state.startNewGame();
      environment.setLevel(state.level);
      state.configureTargets(environment.targetIndicators);
      tutorial.reset();
    }
    return;
  }

  if (state.is(GAME_STATES.GAME_OVER)) {
    const restartClicked =
      input.pointer.justClicked &&
      CollisionSystem.pointInRect(
        input.pointer.x,
        input.pointer.y,
        CONFIG.LEVEL_RESTART_BUTTON
      );
    if (restartClicked) {
      restartCurrentLevel();
      return;
    }
    if (input.wasKeyPressed('Enter') || input.pointer.justClicked) {
      state.startNewGame();
      environment.setLevel(state.level);
      state.configureTargets(environment.targetIndicators);
      tutorial.reset();
    }
    return;
  }

  if (state.is(GAME_STATES.LEVEL_COMPLETE)) {
    const restartClicked =
      input.pointer.justClicked &&
      CollisionSystem.pointInRect(
        input.pointer.x,
        input.pointer.y,
        CONFIG.LEVEL_RESTART_BUTTON
      );
    if (restartClicked) {
      restartCurrentLevel();
      return;
    }
    const buttonClicked =
      input.pointer.justClicked &&
      CollisionSystem.pointInRect(input.pointer.x, input.pointer.y, CONFIG.LEVEL_COMPLETE_BUTTON);
    if (input.wasKeyPressed('Enter') || buttonClicked) {
      if (state.level === 1) {
        state.startNextLevel();
      } else {
        state.startNewGame();
      }
      environment.setLevel(state.level);
      state.configureTargets(environment.targetIndicators);
      tutorial.reset();
    }
    return;
  }

  if (input.wasKeyPressed('Escape') || input.wasKeyPressed('KeyP')) {
    state.togglePause();
  }

  if (state.is(GAME_STATES.PAUSED) && input.pointer.justClicked) {
    state.togglePause();
    return;
  }

  if (!state.is(GAME_STATES.PLAYING)) {
    return;
  }

  state.elapsedTime += dt;
  if (state.level === 2) {
    state.visibilityTimeRemaining = Math.max(0, state.visibilityTimeRemaining - dt);
    if (state.visibilityTimeRemaining === 0) {
      state.gameOverReason = 'visibility';
      state.setState(GAME_STATES.GAME_OVER);
      return;
    }
  }

  const retryButtonClicked =
    input.pointer.justClicked &&
    CollisionSystem.pointInRect(input.pointer.x, input.pointer.y, CONFIG.ATTEMPT_RETRY_BUTTON);
  if (state.level === 2 && state.measurement.canRetry && retryButtonClicked) {
    restartMeasurementAttempt();
    return;
  }

  const heatButtonClicked =
    input.pointer.justClicked &&
    CollisionSystem.pointInRect(input.pointer.x, input.pointer.y, CONFIG.HUD_BUTTONS.HEAT);
  if (
    (input.wasKeyPressed('Space') || input.wasKeyPressed('KeyH') || heatButtonClicked) &&
    !state.hypsometer.isReady
  ) {
    state.hypsometer.isHeating = true;
  }
  if (state.hypsometer.isHeating) {
    state.hypsometer.temperatureC = Math.min(
      CONFIG.BAROMETRIC_TUBE.READY_TEMPERATURE_C,
      state.hypsometer.temperatureC +
        CONFIG.BAROMETRIC_TUBE.HEATING_RATE_C_PER_SECOND * dt
    );
    if (state.hypsometer.temperatureC >= CONFIG.BAROMETRIC_TUBE.READY_TEMPERATURE_C) {
      state.hypsometer.isHeating = false;
      state.hypsometer.isReady = true;
    }
  }

  // Horizontal movement
  let moveDir = 0;
  if (input.isKeyDown('ArrowLeft') || input.isKeyDown('KeyA')) moveDir -= 1;
  if (input.isKeyDown('ArrowRight') || input.isKeyDown('KeyD')) moveDir += 1;

  const previousPlayerCenter = state.player.x + state.player.width / 2;
  state.player.vx = moveDir * CONFIG.PLAYER.SPEED;
  state.player.x += state.player.vx * dt;
  collision.update(state);
  state.winch.laneTransferBlocked = false;
  const laneDivider = CONFIG.CANVAS_WIDTH / 2;
  const currentPlayerCenter = state.player.x + state.player.width / 2;
  const crossedLaneDivider =
    (previousPlayerCenter < laneDivider && currentPlayerCenter >= laneDivider) ||
    (previousPlayerCenter >= laneDivider && currentPlayerCenter < laneDivider);
  if (
    state.level === 2 &&
    crossedLaneDivider &&
    state.winch.tetherLength > CONFIG.WINCH.LEVEL_TWO_LANE_TRANSFER_LENGTH
  ) {
    state.player.x = laneDivider - state.player.width / 2;
    state.winch.laneTransferBlocked = true;
  }

  // Handle snapped cable recovery
  if (state.winch.isSnapped) {
    state.winch.snapTimer -= dt;
    if (state.winch.snapTimer <= 0) {
      state.winch.isSnapped = false;
      state.winch.tetherLength = CONFIG.WINCH.INITIAL_LENGTH;
      state.winch.tension = 0;
      state.hypsometer.swayAngle = 0;
      state.hypsometer.swayVel = 0;
    }
    tutorial.update(state);
    return;
  }

  // Winch tether extend / retract (W/Up = retract, S/Down = extend) & stabilize (Shift)
  let reelDir = 0;
  if (input.isKeyDown('ArrowUp') || input.isKeyDown('KeyW')) reelDir -= 1;
  if (input.isKeyDown('ArrowDown') || input.isKeyDown('KeyS')) reelDir += 1;

  state.winch.isRetracting = reelDir < 0;
  state.winch.isExtending = reelDir > 0;
  state.winch.isStabilizing = input.isKeyDown('ShiftLeft') || input.isKeyDown('ShiftRight');

  const minTetherLength =
    state.level === 2 ? CONFIG.WINCH.LEVEL_TWO_MIN_LENGTH : CONFIG.WINCH.MIN_LENGTH;
  const maxTetherLength =
    state.level === 2 ? CONFIG.WINCH.LEVEL_TWO_MAX_LENGTH : CONFIG.WINCH.MAX_LENGTH;
  state.winch.tetherLength = Math.min(
    maxTetherLength,
    Math.max(
      minTetherLength,
      state.winch.tetherLength + reelDir * CONFIG.WINCH.REEL_SPEED * dt
    )
  );
  state.winch.reelAngle += reelDir * 5.5 * dt;

  // Pendulum sway with stabilization damping
  const targetSway = state.winch.isStabilizing ? 0 : -moveDir * 0.24;
  const stiffness = state.winch.isStabilizing ? 28 : 18;
  state.hypsometer.swayVel += (targetSway - state.hypsometer.swayAngle) * stiffness * dt;
  const damping = state.winch.isStabilizing ? 0.002 : 0.08;
  state.hypsometer.swayVel *= Math.pow(damping, dt);
  state.hypsometer.swayAngle += state.hypsometer.swayVel * dt;

  // Cable tension calculation & snap check
  const speedFactor = Math.abs(moveDir) * 0.32;
  const swayFactor = Math.min(0.55, Math.abs(state.hypsometer.swayAngle) * 1.9);
  const lengthFactor = (state.winch.tetherLength / maxTetherLength) * 0.28;
  const reelFactor = reelDir !== 0 ? 0.14 : 0;
  const targetTension = speedFactor + swayFactor + lengthFactor + reelFactor;
  state.winch.tension += (targetTension - state.winch.tension) * Math.min(1, 6 * dt);

  const maxSafeTension =
    state.level === 2
      ? CONFIG.WINCH.LEVEL_TWO_MAX_SAFE_TENSION
      : CONFIG.WINCH.MAX_SAFE_TENSION;
  const tensionRatio = state.winch.tension / maxSafeTension;
  state.winch.tensionWarning = tensionRatio >= 0.75;
  if (state.winch.tension >= maxSafeTension) {
    state.winch.isSnapped = true;
    state.winch.snapTimer = CONFIG.WINCH.SNAP_COOLDOWN;
    state.lives -= 1;
    state.measurement.canRetry = true;
    audio.playSnap();
    if (state.lives <= 0) {
      state.gameOverReason = 'cable';
      state.setState(GAME_STATES.GAME_OVER);
    }
    tutorial.update(state);
    return;
  }

  // Measure the currently active target above the dock deck.
  const anchorX = state.player.x + state.player.width / 2;
  const anchorY = state.player.y + state.player.height;
  state.hypsometer.x = anchorX + Math.sin(state.hypsometer.swayAngle) * state.winch.tetherLength;
  state.hypsometer.y = anchorY - Math.cos(state.hypsometer.swayAngle) * state.winch.tetherLength;

  // Barometric tube level & live elevation reading
  const normDepth =
    (state.winch.tetherLength - minTetherLength) /
    (maxTetherLength - minTetherLength);
  state.hypsometer.barometricLevel = 0.15 + normDepth * 0.85;
  state.hypsometer.isMeasuring =
    state.hypsometer.isReady &&
    (input.isKeyDown('KeyE') ||
      (input.pointer.isDown &&
        CollisionSystem.pointInRect(
          input.pointer.x,
          input.pointer.y,
          CONFIG.HUD_BUTTONS.MEASURE
        )));

  // Each calibrated target maps to its corresponding shaft.
  const hx = state.hypsometer.x;
  const hy = state.hypsometer.y;
  state.measurement.elevationDelta =
    (CONFIG.DOCK_DECK_Y - hy) * CONFIG.ELEVATION_METERS_PER_PIXEL;
  state.altitude = state.measurement.elevationDelta;

  let shaftIndex = -1;
  for (let i = 0; i < environment.shafts.length; i++) {
    const s = environment.shafts[i];
    if (hx >= s.x && hx <= s.x + s.width && hy >= s.topY && hy <= s.bottomY) {
      shaftIndex = i;
      break;
    }
  }
  state.measurement.activeShaftIndex = shaftIndex;

  const pendingTargetIndices = environment.targetIndicators
    .map((indicator, index) => ({ indicator, index }))
    .filter(({ indicator }) => !state.measurement.completedTargets.has(indicator.code));
  const targetOnCurrentShaft =
    state.level === 2
      ? pendingTargetIndices.find(({ indicator }) => indicator.shaftIndex === shaftIndex)
      : undefined;
  const targetIndex =
    targetOnCurrentShaft?.index ?? pendingTargetIndices[0]?.index ?? 0;
  state.measurement.activeTargetIndex = targetIndex;
  const target =
    environment.targetIndicators[targetIndex] ||
    environment.targetIndicators[environment.targetIndicators.length - 1];
  const targetElevation = (CONFIG.DOCK_DECK_Y - target.y) * CONFIG.ELEVATION_METERS_PER_PIXEL;
  state.measurement.targetElevation = targetElevation;
  state.measurement.targetVisible = environment.isTargetVisible(target);
  const targetShaftIndex = target.shaftIndex ?? state.measurement.activeTargetIndex;
  const alignmentRadius =
    state.level === 2
      ? CONFIG.WINCH.LEVEL_TWO_ALIGNMENT_RADIUS
      : 26;
  const isAligned =
    state.measurement.targetVisible &&
    shaftIndex === targetShaftIndex &&
    Math.hypot(hx - target.x, hy - target.y) <= alignmentRadius;
  state.measurement.aligned = isAligned;
  state.measurement.feedbackTimer = Math.max(0, state.measurement.feedbackTimer - dt);
  if (state.measurement.feedbackTimer === 0) {
    state.measurement.feedback = '';
    state.measurement.feedbackType = '';
  }

  const measureButtonClicked =
    input.pointer.justClicked &&
    CollisionSystem.pointInRect(input.pointer.x, input.pointer.y, CONFIG.HUD_BUTTONS.MEASURE);
  const attemptedMeasurement = input.wasKeyPressed('KeyE') || measureButtonClicked;
  if (attemptedMeasurement && !state.measurement.completedTargets.has(target.code)) {
    state.measurement.feedbackTimer = 3.5;

    if (!state.measurement.targetVisible) {
      state.measurement.feedback = `${target.code} is obscured by fog — wait for a clear window.`;
      state.measurement.feedbackType = 'incorrect';
    } else if (!state.hypsometer.isReady) {
      state.measurement.feedback = 'Tube not ready — press SPACE or click HEAT before measuring.';
      state.measurement.feedbackType = 'incorrect';
    } else {
      state.measurement.attempts += 1;
      state.measurement.canRetry = true;
      const targetProgress = state.measurement.targetProgress.get(target.code);
      targetProgress.attempts += 1;
      const measuredElevation = Math.round(state.measurement.elevationDelta / 5) * 5;
      state.measurement.measuredElevation = measuredElevation;
      targetProgress.measuredElevation = measuredElevation;

      if (shaftIndex !== targetShaftIndex) {
        state.measurement.feedback =
          `Incorrect — move the rig into Shaft ${targetShaftIndex + 1} beside ${target.code}.`;
        state.measurement.feedbackType = 'incorrect';
      } else if (!isAligned) {
        state.measurement.feedback =
          `Incorrect — align the hypsometer with the ${target.code} target ring.`;
        state.measurement.feedbackType = 'incorrect';
      } else if (measuredElevation !== targetElevation) {
        state.measurement.feedback =
          `Incorrect — ${measuredElevation} m; ${target.code} is ${targetElevation} m. Adjust the winch and retry.`;
        state.measurement.feedbackType = 'incorrect';
      } else {
        state.measurement.completedTargets.add(target.code);
        targetProgress.completed = true;
        state.measurement.canRetry = false;
        state.score += 100;
        audio.playMeasurement();
        state.measurement.feedback = `Correct! ${target.code} elevation: ${targetElevation} m.`;
        state.measurement.feedbackType = 'correct';
        if (state.measurement.completedTargets.size >= environment.targetIndicators.length) {
          state.setState(GAME_STATES.LEVEL_COMPLETE);
        }
      }
    }
  }

  tutorial.update(state);
}

function gameLoop(timestamp) {
  const rawDt = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;
  const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DELTA_TIME);

  environment.update(dt, state.is(GAME_STATES.PLAYING));
  update(dt);
  audio.update(dt, {
    isPlaying: state.is(GAME_STATES.PLAYING),
    winchMoving:
      !state.winch.isSnapped && (state.winch.isRetracting || state.winch.isExtending),
    isHeating: state.hypsometer.isHeating,
    tensionWarning: state.winch.tensionWarning && !state.winch.isSnapped,
  });
  renderer.render(state, input, environment, tutorial);
  input.endFrame();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame((timestamp) => {
  lastTimestamp = timestamp;
  requestAnimationFrame(gameLoop);
});

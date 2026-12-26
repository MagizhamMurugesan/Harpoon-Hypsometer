import { CONFIG, GAME_STATES } from './config.js';
import { StateManager } from './state.js';
import { InputManager } from './input.js';
import { CollisionSystem } from './collision.js';
import { Renderer } from './renderer.js';
import { Environment } from './environment.js';

const canvas = document.getElementById('game-canvas');
const state = new StateManager();
state.canvasWidth = CONFIG.CANVAS_WIDTH;
state.canvasHeight = CONFIG.CANVAS_HEIGHT;

const input = new InputManager(canvas);
const collision = new CollisionSystem();
const renderer = new Renderer(canvas);
const environment = new Environment();

let lastTimestamp = 0;

function update(dt) {
  if (state.is(GAME_STATES.MENU)) {
    if (input.wasKeyPressed('Enter') || input.pointer.justClicked) {
      state.startNewGame();
    }
    return;
  }

  if (state.is(GAME_STATES.GAME_OVER)) {
    if (input.wasKeyPressed('Enter') || input.pointer.justClicked) {
      state.startNewGame();
    }
    return;
  }

  if (input.wasKeyPressed('Escape') || input.wasKeyPressed('KeyP')) {
    state.togglePause();
  }

  if (!state.is(GAME_STATES.PLAYING)) {
    return;
  }

  state.elapsedTime += dt;

  // Horizontal movement
  let moveDir = 0;
  if (input.isKeyDown('ArrowLeft') || input.isKeyDown('KeyA')) moveDir -= 1;
  if (input.isKeyDown('ArrowRight') || input.isKeyDown('KeyD')) moveDir += 1;

  state.player.vx = moveDir * CONFIG.PLAYER.SPEED;
  state.player.x += state.player.vx * dt;

  collision.update(state);
}

function gameLoop(timestamp) {
  const rawDt = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;
  const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DELTA_TIME);

  update(dt);
  environment.update(dt);
  renderer.render(state, input, environment);
  input.endFrame();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame((timestamp) => {
  lastTimestamp = timestamp;
  requestAnimationFrame(gameLoop);
});

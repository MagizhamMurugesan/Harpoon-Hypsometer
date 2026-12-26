import { CONFIG, GAME_STATES } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(state, input) {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    this._drawEnvironment(ctx, canvas);
    this._drawPlayer(ctx, state.player);
    this._drawAimReticle(ctx, input.pointer);
    this._drawHUD(ctx, state);

    if (state.is(GAME_STATES.MENU)) {
      this._drawOverlay(ctx, canvas, 'HARPOON HYPSOMETER', 'Press ENTER or Click to Launch');
    } else if (state.is(GAME_STATES.PAUSED)) {
      this._drawOverlay(ctx, canvas, 'PAUSED', 'Press ESC or P to Resume');
    } else if (state.is(GAME_STATES.GAME_OVER)) {
      this._drawOverlay(ctx, canvas, 'GAME OVER', `Score: ${state.score} — Press ENTER to Retry`);
    }
  }

  _drawEnvironment(ctx, canvas) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, CONFIG.WATERLINE_Y);
    skyGrad.addColorStop(0, CONFIG.COLORS.SKY_TOP);
    skyGrad.addColorStop(1, CONFIG.COLORS.SKY_BOTTOM);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, CONFIG.WATERLINE_Y);

    const waterGrad = ctx.createLinearGradient(0, CONFIG.WATERLINE_Y, 0, canvas.height);
    waterGrad.addColorStop(0, CONFIG.COLORS.WATER_TOP);
    waterGrad.addColorStop(1, CONFIG.COLORS.WATER_BOTTOM);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, CONFIG.WATERLINE_Y, canvas.width, canvas.height - CONFIG.WATERLINE_Y);

    ctx.strokeStyle = CONFIG.COLORS.WATERLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, CONFIG.WATERLINE_Y);
    ctx.lineTo(canvas.width, CONFIG.WATERLINE_Y);
    ctx.stroke();
  }

  _drawPlayer(ctx, player) {
    ctx.fillStyle = CONFIG.COLORS.PLAYER;
    ctx.fillRect(player.x, player.y, player.width, player.height);
  }

  _drawAimReticle(ctx, pointer) {
    ctx.save();
    ctx.strokeStyle = CONFIG.COLORS.RETICLE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 10, 0, Math.PI * 2);
    ctx.moveTo(pointer.x - 14, pointer.y);
    ctx.lineTo(pointer.x + 14, pointer.y);
    ctx.moveTo(pointer.x, pointer.y - 14);
    ctx.lineTo(pointer.x, pointer.y + 14);
    ctx.stroke();
    ctx.restore();
  }

  _drawHUD(ctx, state) {
    ctx.save();
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Score: ${state.score}`, 16, 28);
    ctx.fillText(`Lives: ${state.lives}`, 16, 50);

    ctx.textAlign = 'right';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.fillText(`Hypsometer: ${state.altitude.toFixed(1)} m`, this.canvas.width - 16, 28);
    ctx.restore();
  }

  _drawOverlay(ctx, canvas, title, subtitle) {
    ctx.save();
    ctx.fillStyle = CONFIG.COLORS.OVERLAY_BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.textAlign = 'center';
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 12);

    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 28);
    ctx.restore();
  }
}

import { CONFIG, GAME_STATES } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(state, input, environment, tutorial) {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Background layer: sky, sun glow, distant clouds, sky-whale silhouettes
    this._drawSky(ctx, canvas, environment.palette);
    this._drawClouds(ctx, environment.clouds, 'far', environment.palette);
    this._drawWhales(ctx, environment.whales, environment.time, 'far');
    this._drawClouds(ctx, environment.clouds, 'mid', environment.palette);
    this._drawWhales(ctx, environment.whales, environment.time, 'mid');
    if (state.level === 1) {
      this._drawFog(ctx, environment.fog, environment.time);
    } else if (state.level === 2) {
      this._drawLevelTwoLanes(ctx, environment.lanes);
      this._drawCloudDocks(ctx, environment.cloudDocks);
    }

    // 2. Midground layer: vertical shafts, floating platforms, stations, far-side targets
    this._drawVerticalShafts(ctx, environment.shafts);
    const activeTarget =
      environment.targetIndicators[state.measurement.activeTargetIndex] ||
      environment.targetIndicators[environment.targetIndicators.length - 1];
    this._drawTargetIndicators(
      ctx,
      environment.targetIndicators,
      environment.time,
      activeTarget.code
    );
    if (state.level === 2) {
      this._drawVisibilityFog(ctx, environment.visibilityFog, environment.time);
    }
    this._drawPlatforms(ctx, environment.platforms);
    this._drawMeasurementStations(ctx, environment.stations, environment.time);

    // 3. Foreground layer: winch-tether hypsometer assembly, player, reticle, HUD
    this._drawWinchAndTether(ctx, state);
    this._drawPlayer(ctx, state.player);
    this._drawWinchDrum(ctx, state.player, state.winch);
    this._drawHypsometerDevice(ctx, state.hypsometer, state.winch, state.level);
    this._drawBarometricTube(ctx, state.player, state.hypsometer);
    this._drawAimReticle(ctx, input.pointer);
    this._drawHUD(ctx, state, environment, input);
    if (tutorial && state.level === 1 && state.is(GAME_STATES.PLAYING)) {
      this._drawTutorialBanner(ctx, canvas, tutorial.getCurrentMessage());
    }

    if (state.is(GAME_STATES.LEVEL_COMPLETE)) {
      this._drawLevelCompleteScreen(ctx, canvas, state, input);
    } else if (state.is(GAME_STATES.GAME_OVER)) {
      this._drawGameOverScreen(ctx, canvas, state);
    } else if (state.is(GAME_STATES.MENU)) {
      this._drawOverlay(ctx, canvas, 'HARPOON HYPSOMETER', 'Press ENTER or Click to Launch');
    } else if (state.is(GAME_STATES.PAUSED)) {
      this._drawOverlay(ctx, canvas, 'PAUSED', 'Press ESC or P to Resume');
    }
  }

  _drawSky(ctx, canvas, palette) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    skyGrad.addColorStop(0, palette.skyTop);
    skyGrad.addColorStop(0.58, palette.skyMid);
    skyGrad.addColorStop(1, palette.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Warm atmospheric sun glow near horizon
    const sunGrad = ctx.createRadialGradient(
      canvas.width * 0.78,
      canvas.height * 0.72,
      20,
      canvas.width * 0.78,
      canvas.height * 0.72,
      260
    );
    sunGrad.addColorStop(0,     palette.sunGlow);
    sunGrad.addColorStop(1, 'rgba(255, 214, 153, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  _drawClouds(ctx, clouds, layer, palette) {
    ctx.save();
    ctx.fillStyle = layer === 'far' ? palette.cloudFar : palette.cloudMid;
    for (const c of clouds) {
      if (c.layer !== layer) continue;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.width, c.height, c.height / 2);
      ctx.arc(c.x + c.width * 0.3, c.y + 4, c.height * 0.55, 0, Math.PI * 2);
      ctx.arc(c.x + c.width * 0.62, c.y - 2, c.height * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawLevelTwoLanes(ctx, lanes) {
    ctx.save();
    for (const lane of lanes) {
      ctx.fillStyle = 'rgba(125, 220, 218, 0.035)';
      ctx.fillRect(lane.x, 70, lane.width, CONFIG.DOCK_DECK_Y - 70);
      ctx.strokeStyle = 'rgba(175, 235, 230, 0.18)';
      ctx.setLineDash([8, 10]);
      ctx.lineWidth = 1;
      ctx.strokeRect(lane.x, 70, lane.width, CONFIG.DOCK_DECK_Y - 70);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(218, 244, 240, 0.62)';
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lane.label, lane.x + lane.width / 2, 88);
    }
    ctx.restore();
  }

  _drawVisibilityFog(ctx, fogBanks, time) {
    ctx.save();
    for (const bank of fogBanks) {
      const driftY = Math.sin(time * 1.4 + bank.phase) * 4;
      const fogGrad = ctx.createLinearGradient(
        bank.x - bank.width / 2,
        0,
        bank.x + bank.width / 2,
        0
      );
      fogGrad.addColorStop(0, 'rgba(207, 232, 236, 0)');
      fogGrad.addColorStop(0.28, 'rgba(207, 232, 236, 0.62)');
      fogGrad.addColorStop(0.72, 'rgba(207, 232, 236, 0.78)');
      fogGrad.addColorStop(1, 'rgba(207, 232, 236, 0)');
      ctx.fillStyle = fogGrad;
      ctx.beginPath();
      ctx.ellipse(
        bank.x,
        bank.y + driftY,
        bank.width / 2,
        bank.height / 2,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  _drawCloudDocks(ctx, cloudDocks) {
    ctx.save();
    for (const dock of cloudDocks) {
      ctx.fillStyle = dock.tint;
      ctx.strokeStyle = 'rgba(226, 249, 246, 0.72)';
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.roundRect(dock.x, dock.y + dock.height * 0.34, dock.width, dock.height * 0.66, 20);
      ctx.arc(dock.x + dock.width * 0.22, dock.y + dock.height * 0.42, dock.height * 0.36, Math.PI, 0);
      ctx.arc(dock.x + dock.width * 0.48, dock.y + dock.height * 0.25, dock.height * 0.48, Math.PI, 0);
      ctx.arc(dock.x + dock.width * 0.76, dock.y + dock.height * 0.43, dock.height * 0.34, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(58, 112, 132, 0.34)';
      ctx.fillRect(dock.x + 14, dock.y + dock.height - 8, dock.width - 28, 4);
    }
    ctx.restore();
  }

  _drawFog(ctx, fogBanks, time) {
    ctx.save();
    for (const bank of fogBanks) {
      const driftY = Math.sin(time * 0.35 + bank.phase) * 5;
      const gradient = ctx.createLinearGradient(
        bank.x - bank.width / 2,
        0,
        bank.x + bank.width / 2,
        0
      );
      gradient.addColorStop(0, 'rgba(214, 235, 244, 0)');
      gradient.addColorStop(0.35, 'rgba(214, 235, 244, 0.08)');
      gradient.addColorStop(0.65, 'rgba(214, 235, 244, 0.08)');
      gradient.addColorStop(1, 'rgba(214, 235, 244, 0)');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.ellipse(
        bank.x,
        bank.y + driftY,
        bank.width / 2,
        bank.height / 2,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  _drawWhales(ctx, whales, time, layer) {
    for (const w of whales) {
      if (w.layer !== layer) continue;
      const bobY = Math.sin(time * 1.1 + w.bobOffset) * 6;
      ctx.save();
      ctx.translate(w.x, w.y + bobY);
      ctx.scale(w.dir * w.scale, w.scale);
      ctx.fillStyle = layer === 'far' ? CONFIG.COLORS.WHALE_FAR : CONFIG.COLORS.WHALE_MID;

      // Streamlined sky-whale body silhouette
      ctx.beginPath();
      ctx.moveTo(-75, 0);
      ctx.quadraticCurveTo(-30, -26, 35, -18);
      ctx.quadraticCurveTo(75, -10, 88, 2);
      ctx.quadraticCurveTo(65, 16, 15, 18);
      ctx.quadraticCurveTo(-35, 18, -75, 0);
      ctx.fill();

      // Tail fluke
      ctx.beginPath();
      ctx.moveTo(-72, 0);
      ctx.lineTo(-102, -16);
      ctx.lineTo(-92, 0);
      ctx.lineTo(-102, 14);
      ctx.closePath();
      ctx.fill();

      // Dorsal fin
      ctx.beginPath();
      ctx.moveTo(-8, -19);
      ctx.lineTo(-22, -32);
      ctx.lineTo(4, -18);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  _drawVerticalShafts(ctx, shafts) {
    ctx.save();
    for (const s of shafts) {
      const height = s.bottomY - s.topY;
      ctx.fillStyle = CONFIG.COLORS.SHAFT_BG;
      ctx.fillRect(s.x, s.topY, s.width, height);

      // Calibration tick lines inside shaft
      ctx.strokeStyle = CONFIG.COLORS.SHAFT_GRID;
      ctx.lineWidth = 1;
      for (let y = s.topY + 20; y < s.bottomY; y += 28) {
        ctx.beginPath();
        ctx.moveTo(s.x + 6, y);
        ctx.lineTo(s.x + s.width - 6, y);
        ctx.stroke();
      }

      // Shaft side rails
      ctx.strokeStyle = CONFIG.COLORS.SHAFT_FRAME;
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x, s.topY, s.width, height);
    }
    ctx.restore();
  }

  _drawPlatforms(ctx, platforms) {
    ctx.save();
    for (const p of platforms) {
      // Main platform body
      ctx.fillStyle = CONFIG.COLORS.PLATFORM_BODY;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.width, p.height, 4);
      ctx.fill();

      // Top brass/amber deck trim
      ctx.fillStyle = CONFIG.COLORS.PLATFORM_TOP;
      ctx.fillRect(p.x, p.y, p.width, 5);

      // Subtle underside cyan trim
      ctx.fillStyle = CONFIG.COLORS.PLATFORM_TRIM;
      ctx.fillRect(p.x + 8, p.y + p.height - 3, p.width - 16, 2);
    }
    ctx.restore();
  }

  _drawMeasurementStations(ctx, stations, time) {
    ctx.save();
    for (const st of stations) {
      // Station housing
      ctx.fillStyle = CONFIG.COLORS.STATION_BODY;
      ctx.fillRect(st.x, st.y, st.width, st.height);
      ctx.strokeStyle = CONFIG.COLORS.STATION_ACCENT;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(st.x, st.y, st.width, st.height);

      // Pulsing hypsometer beacon
      const pulse = 0.55 + 0.45 * Math.sin(time * 3 + st.x);
      ctx.fillStyle = `rgba(144, 224, 239, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(st.x + st.width / 2, st.y + 12, 5, 0, Math.PI * 2);
      ctx.fill();

      // Station label
      ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
      ctx.font = '600 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.label, st.x + st.width / 2, st.y + st.height - 7);
    }
    ctx.restore();
  }

  _drawTargetIndicators(ctx, targets, time, activeCode) {
    ctx.save();
    for (const t of targets) {
      ctx.globalAlpha = t.code === activeCode ? 1 : 0.28;
      const pulse = 1 + 0.14 * Math.sin(time * 2.8 + t.phase);
      const r = t.radius * pulse;

      // Outer ring
      ctx.strokeStyle = CONFIG.COLORS.TARGET_RING;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // Inner beacon dot
      ctx.fillStyle = CONFIG.COLORS.TARGET_GLOW;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Far-side target code
      ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.code, t.x, t.y - r - 6);
    }
    ctx.restore();
  }

  _drawPlayer(ctx, player) {
    ctx.save();
    ctx.fillStyle = CONFIG.COLORS.PLAYER;
    ctx.beginPath();
    ctx.roundRect(player.x, player.y, player.width, player.height, 4);
    ctx.fill();

    ctx.fillStyle = CONFIG.COLORS.PLAYER_ACCENT;
    ctx.fillRect(player.x + 6, player.y + 6, player.width - 12, 6);
    ctx.restore();
  }

  _drawWinchAndTether(ctx, state) {
    const anchorX = state.player.x + state.player.width / 2;
    const anchorY = state.player.y + state.player.height;

    ctx.save();
    if (state.winch.isSnapped) {
      ctx.strokeStyle = '#ff6b6b';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      ctx.lineTo(anchorX, anchorY + 18);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const maxSafeTension =
      state.level === 2
        ? CONFIG.WINCH.LEVEL_TWO_MAX_SAFE_TENSION
        : CONFIG.WINCH.MAX_SAFE_TENSION;
    const tensionRatio = state.winch.tension / maxSafeTension;
    ctx.strokeStyle =
      tensionRatio >= 0.85 ? '#ff6b6b' : tensionRatio >= 0.65 ? '#ffd166' : '#cbd5e1';
    ctx.lineWidth = state.winch.isStabilizing ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY);
    ctx.lineTo(state.hypsometer.x, state.hypsometer.y);
    ctx.stroke();
    ctx.restore();
  }

  _drawWinchDrum(ctx, player, winch) {
    const cx = player.x + player.width / 2;
    const cy = player.y + player.height - 4;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(winch.reelAngle);

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.restore();
  }

  _drawHypsometerDevice(ctx, hypsometer, winch, level) {
    ctx.save();
    ctx.translate(hypsometer.x, hypsometer.y);

    // Outer brass/steel capsule
    const maxSafeTension =
      level === 2
        ? CONFIG.WINCH.LEVEL_TWO_MAX_SAFE_TENSION
        : CONFIG.WINCH.MAX_SAFE_TENSION;
    const tensionRatio = winch.tension / maxSafeTension;
    ctx.fillStyle =
      winch.isSnapped || tensionRatio >= 0.85
        ? '#ff6b6b'
        : hypsometer.isMeasuring
          ? '#ff6b6b'
          : tensionRatio >= 0.65
            ? '#ffd166'
            : '#48cae4';
    ctx.beginPath();
    ctx.arc(0, 0, hypsometer.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner sensor core
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawBarometricTube(ctx, player, hypsometer) {
    const tubeX = player.x - 14;
    const tubeY = player.y - 16;
    const tubeW = 8;
    const tubeH = 40;

    ctx.save();
    // Glass tube housing
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.strokeStyle = '#90e0ef';
    ctx.lineWidth = 1.5;
    ctx.fillRect(tubeX, tubeY, tubeW, tubeH);
    ctx.strokeRect(tubeX, tubeY, tubeW, tubeH);

    // Barometric fluid column
    const fillH = Math.max(4, (tubeH - 4) * hypsometer.barometricLevel);
    ctx.fillStyle = hypsometer.isMeasuring ? '#ff6b6b' : '#ffd166';
    ctx.fillRect(tubeX + 2, tubeY + tubeH - 2 - fillH, tubeW - 4, fillH);
    ctx.restore();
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

  _drawHUD(ctx, state, environment, input) {
    ctx.save();
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Score: ${state.score}`, 16, 28);
    ctx.fillText(`Lives: ${state.lives}`, 16, 50);
    const maxSafeTension =
      state.level === 2
        ? CONFIG.WINCH.LEVEL_TWO_MAX_SAFE_TENSION
        : CONFIG.WINCH.MAX_SAFE_TENSION;
    const tensionPct = Math.min(100, Math.round((state.winch.tension / maxSafeTension) * 100));
    ctx.fillStyle = tensionPct >= 75 ? '#ff6b6b' : CONFIG.COLORS.TEXT_MUTED;
    ctx.fillText(`Tension: ${tensionPct}%${state.winch.isSnapped ? ' (SNAPPED)' : ''}`, 16, 72);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(16, 80, 160, 8);
    ctx.fillStyle =
      tensionPct >= 85 ? '#ff6b6b' : tensionPct >= 65 ? '#ffd166' : '#7bf1a8';
    ctx.fillRect(16, 80, 160 * (tensionPct / 100), 8);
    ctx.strokeStyle = '#90e0ef';
    ctx.lineWidth = 1;
    ctx.strokeRect(16, 80, 160, 8);

    const tube = state.hypsometer;
    const tubeProgress = Math.max(
      0,
      Math.min(
        1,
        (tube.temperatureC - CONFIG.BAROMETRIC_TUBE.AMBIENT_TEMPERATURE_C) /
          (CONFIG.BAROMETRIC_TUBE.READY_TEMPERATURE_C -
            CONFIG.BAROMETRIC_TUBE.AMBIENT_TEMPERATURE_C)
      )
    );
    const tubeColor = tube.isReady ? '#7bf1a8' : '#ffd166';
    ctx.textAlign = 'left';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.fillText('BAROMETRIC TUBE', 16, 96);
    ctx.textAlign = 'right';
    ctx.fillStyle = tubeColor;
    ctx.fillText(`${Math.round(tube.temperatureC)}°C`, 176, 96);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(16, 104, 160, 9);
    ctx.fillStyle = tubeColor;
    ctx.fillRect(16, 104, 160 * tubeProgress, 9);
    ctx.strokeStyle = '#90e0ef';
    ctx.lineWidth = 1;
    ctx.strokeRect(16, 104, 160, 9);
    ctx.textAlign = 'left';
    ctx.fillStyle = tubeColor;
    ctx.fillText(
      tube.isReady ? 'READY — MEASUREMENT ENABLED' : tube.isHeating ? 'HEATING…' : 'PRESS H TO HEAT',
      16,
      130
    );

    const target =
      environment.targetIndicators[state.measurement.activeTargetIndex] ||
      environment.targetIndicators[environment.targetIndicators.length - 1];
    const targetShaftIndex = target.shaftIndex ?? state.measurement.activeTargetIndex;
    const targetElevation =
      (CONFIG.DOCK_DECK_Y - target.y) * CONFIG.ELEVATION_METERS_PER_PIXEL;
    const liveReading = Math.round(state.measurement.elevationDelta / 5) * 5;

    ctx.textAlign = 'right';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.fillText(`Live reading: ${liveReading} m`, this.canvas.width - 16, 28);
    if (state.level === 2) {
      const timeLeft = Math.ceil(state.visibilityTimeRemaining);
      const minutes = Math.floor(timeLeft / 60);
      const seconds = String(timeLeft % 60).padStart(2, '0');
      ctx.fillStyle = timeLeft <= 20 ? '#ff8c8c' : CONFIG.COLORS.TEXT_MUTED;
      ctx.fillText(`TARGET WINDOW: ${minutes}:${seconds}`, this.canvas.width - 16, 50);
    } else {
      ctx.fillText(`${target.code} target: ${targetElevation} m`, this.canvas.width - 16, 50);
    }

    let statusText = `MOVE THE RIG INTO SHAFT ${targetShaftIndex + 1}`;
    let statusColor = '#94a3b8';
    if (state.level === 2 && !state.measurement.targetVisible) {
      statusText = `${target.code} OBSCURED BY FOG — WAIT FOR CLEAR VISIBILITY`;
      statusColor = '#ffd166';
    } else if (
      state.measurement.activeShaftIndex === targetShaftIndex &&
      state.measurement.aligned
    ) {
      statusText = state.hypsometer.isReady
        ? `${target.code} ALIGNED — PRESS SPACE OR CLICK TO MEASURE`
        : `${target.code} ALIGNED — HEAT THE TUBE TO MEASURE`;
      statusColor = state.hypsometer.isReady ? '#ffd166' : '#48cae4';
    } else if (state.measurement.activeShaftIndex === targetShaftIndex) {
      statusText = `IN SHAFT ${targetShaftIndex + 1} — OPERATE WINCH TO ALIGN ${target.code}`;
      statusColor = '#48cae4';
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = statusColor;
    ctx.fillText(statusText, this.canvas.width / 2, 28);

    if (state.level === 2) {
      this._drawTargetProgress(ctx, state, environment);
      ctx.fillStyle = state.winch.laneTransferBlocked ? '#ffd166' : CONFIG.COLORS.TEXT_MUTED;
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        state.winch.laneTransferBlocked
          ? 'RETRACT THE TETHER BELOW 132 TO CROSS LANES'
          : 'LANE TRANSFER: RETRACT THE TETHER BELOW 132',
        this.canvas.width / 2,
        116
      );
    }

    if (state.winch.tensionWarning || state.winch.isSnapped) {
      ctx.fillStyle = state.winch.isSnapped ? '#ff6b6b' : '#ffd166';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        state.winch.isSnapped
          ? 'CABLE SNAPPED — RESET THE MEASUREMENT ATTEMPT'
          : 'CABLE DANGER — RETRACT OR HOLD SHIFT TO STEADY',
        this.canvas.width / 2,
        146
      );
    }

    if (state.measurement.feedback) {
      ctx.fillStyle =
        state.measurement.feedbackType === 'correct' ? '#7bf1a8' : '#ff8c8c';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(state.measurement.feedback, this.canvas.width / 2, state.level === 2 ? 96 : 68);
    }

    if (state.level === 2 && state.measurement.canRetry) {
      this._drawAttemptRetryButton(ctx, input, state.winch.isSnapped);
    }
    ctx.restore();
  }

  _drawAttemptRetryButton(ctx, input, isSnapped) {
    const button = CONFIG.ATTEMPT_RETRY_BUTTON;
    const isHovered =
      input.pointer.x >= button.x &&
      input.pointer.x <= button.x + button.width &&
      input.pointer.y >= button.y &&
      input.pointer.y <= button.y + button.height;

    ctx.fillStyle = isHovered ? '#ffd166' : '#354f69';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(button.x, button.y, button.width, button.height, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      isSnapped ? 'RESET MEASUREMENT ATTEMPT (R)' : 'RETRY MEASUREMENT (R)',
      this.canvas.width / 2,
      button.y + 27
    );
  }

  _drawTargetProgress(ctx, state, environment) {
    const indicatorWidth = 154;
    const indicatorHeight = 38;
    const gap = 12;
    const startX =
      this.canvas.width / 2 - (indicatorWidth * environment.targetIndicators.length + gap) / 2;
    const y = 44;

    ctx.save();
    for (let i = 0; i < environment.targetIndicators.length; i++) {
      const target = environment.targetIndicators[i];
      const progress = state.measurement.targetProgress.get(target.code);
      const x = startX + i * (indicatorWidth + gap);
      const elevation = Math.round(
        (CONFIG.DOCK_DECK_Y - target.y) * CONFIG.ELEVATION_METERS_PER_PIXEL
      );
      const targetVisible = environment.isTargetVisible(target);
      let status = 'PENDING';
      if (progress.completed) {
        status = 'RECORDED';
      } else if (!targetVisible) {
        status = 'OBSCURED';
      } else if (progress.attempts > 0) {
        status = `${progress.attempts} ATTEMPT${progress.attempts === 1 ? '' : 'S'}`;
      }
      const statusColor = progress.completed
        ? '#7bf1a8'
        : targetVisible
          ? CONFIG.COLORS.TEXT_MUTED
          : '#ffd166';

      ctx.fillStyle = 'rgba(10, 28, 42, 0.78)';
      ctx.strokeStyle = progress.completed ? '#7bf1a8' : 'rgba(144, 224, 239, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, indicatorWidth, indicatorHeight, 6);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText(target.code, x + 9, y + 15);
      ctx.textAlign = 'right';
      ctx.fillStyle = statusColor;
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.fillText(status, x + indicatorWidth - 9, y + 15);
      ctx.textAlign = 'left';
      ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
      ctx.font = '500 10px system-ui, sans-serif';
      ctx.fillText(`Shaft ${target.shaftIndex + 1} · ${elevation} m`, x + 9, y + 30);
    }
    ctx.restore();
  }

  _drawLevelCompleteScreen(ctx, canvas, state, input) {
    ctx.save();
    ctx.fillStyle = CONFIG.COLORS.OVERLAY_BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const accuracy =
      state.measurement.attempts === 0
        ? 0
        : Math.round((state.measurement.completedTargets.size / state.measurement.attempts) * 100);
    const accuracyFeedback =
      accuracy === 100
        ? 'Perfect accuracy!'
        : accuracy >= 75
          ? 'Excellent precision.'
          : accuracy >= 50
            ? 'Good work — keep refining your aim.'
            : 'Targets complete — keep refining your aim.';

    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.font = '700 38px system-ui, sans-serif';
    ctx.fillText(`LEVEL ${state.level} COMPLETE`, canvas.width / 2, 142);
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText(`Score: ${state.score}`, canvas.width / 2, 200);
    ctx.fillText(
      `Accuracy: ${state.measurement.completedTargets.size}/${state.measurement.attempts} correct (${accuracy}%)`,
      canvas.width / 2,
      235
    );
    ctx.fillStyle = accuracy === 100 ? '#7bf1a8' : '#ffd166';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(accuracyFeedback, canvas.width / 2, 270);

    const button = CONFIG.LEVEL_COMPLETE_BUTTON;
    const isHovered =
      input.pointer.x >= button.x &&
      input.pointer.x <= button.x + button.width &&
      input.pointer.y >= button.y &&
      input.pointer.y <= button.y + button.height;
    ctx.fillStyle = isHovered ? '#ffd166' : '#d99b52';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(button.x, button.y, button.width, button.height, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#102030';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(
      state.level === 1 ? 'PROCEED TO LEVEL 2' : 'RETURN TO LEVEL 1',
      canvas.width / 2,
      button.y + 35
    );
    ctx.restore();
  }

  _drawGameOverScreen(ctx, canvas, state) {
    ctx.save();
    ctx.fillStyle = CONFIG.COLORS.OVERLAY_BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const accuracy =
      state.measurement.attempts === 0
        ? 0
        : Math.round((state.measurement.completedTargets.size / state.measurement.attempts) * 100);

    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.fillText(`LEVEL ${state.level} FAILED`, canvas.width / 2, 200);
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText(`Score: ${state.score}`, canvas.width / 2, 246);
    ctx.fillText(`Accuracy: ${accuracy}%`, canvas.width / 2, 278);
    ctx.fillText(
      state.gameOverReason === 'visibility'
        ? 'The targets disappeared into the fog.'
        : 'The cable limit was exceeded.',
      canvas.width / 2,
      312
    );
    ctx.fillText('Press ENTER or click to retry', canvas.width / 2, 350);
    ctx.restore();
  }

  _drawTutorialBanner(ctx, canvas, message) {
    if (!message) return;
    const bannerW = 920;
    const bannerH = 34;
    const x = canvas.width / 2 - bannerW / 2;
    const y = canvas.height - 48;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 20, 40, 0.82)';
    ctx.strokeStyle = '#48cae4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, bannerW, bannerH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '500 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(message, canvas.width / 2, y + 22);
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

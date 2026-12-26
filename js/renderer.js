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
      activeTarget.code,
      state.measurement.completedTargets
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
      this._drawGameOverScreen(ctx, canvas, state, input);
    } else if (state.is(GAME_STATES.MENU)) {
      this._drawOverlay(ctx, canvas, 'HARPOON HYPSOMETER', 'Press ENTER or click to launch');
      this._drawIntroControls(ctx, canvas);
      this.canvas.style.cursor = 'pointer';
    } else if (state.is(GAME_STATES.PAUSED)) {
      this._drawOverlay(ctx, canvas, 'PAUSED', 'Press ESC or click to resume');
      this.canvas.style.cursor = 'pointer';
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
      const driftX = Math.sin(time * 0.7 + bank.phase) * 10;
      const driftY = Math.sin(time * 1.4 + bank.phase) * 5;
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

      ctx.globalAlpha = 0.38;
      ctx.beginPath();
      ctx.ellipse(
        bank.x + driftX,
        bank.y + driftY + Math.sin(time * 0.9 + bank.phase) * 5,
        bank.width * 0.34,
        bank.height * 0.38,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.globalAlpha = 1;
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

      for (let wisp = 0; wisp < 2; wisp++) {
        const phase = bank.phase + wisp * Math.PI;
        const driftX = Math.sin(time * 0.28 + phase) * bank.width * 0.2;
        const wispY = bank.y + Math.sin(time * 0.55 + phase) * bank.height * 0.22;
        const wispGradient = ctx.createLinearGradient(
          bank.x + driftX - bank.width * 0.25,
          0,
          bank.x + driftX + bank.width * 0.25,
          0
        );
        wispGradient.addColorStop(0, 'rgba(214, 235, 244, 0)');
        wispGradient.addColorStop(0.45, 'rgba(214, 235, 244, 0.075)');
        wispGradient.addColorStop(1, 'rgba(214, 235, 244, 0)');
        ctx.fillStyle = wispGradient;
        ctx.beginPath();
        ctx.ellipse(
          bank.x + driftX,
          wispY + driftY,
          bank.width * 0.32,
          bank.height * 0.34,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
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

  _drawTargetIndicators(ctx, targets, time, activeCode, completedTargets) {
    ctx.save();
    for (const t of targets) {
      const isCompleted = completedTargets.has(t.code);
      const isActive = t.code === activeCode;
      ctx.globalAlpha = isCompleted || isActive ? 1 : 0.38;
      const pulse = 1 + 0.14 * Math.sin(time * 2.8 + t.phase);
      const r = t.radius * pulse;
      const glowRgb = isCompleted ? '123, 241, 168' : isActive ? '72, 202, 228' : '255, 209, 102';
      const glow = ctx.createRadialGradient(t.x, t.y, 2, t.x, t.y, r * 2.5);
      glow.addColorStop(0, `rgba(${glowRgb}, ${isCompleted || isActive ? 0.42 : 0.18})`);
      glow.addColorStop(1, `rgba(${glowRgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(t.x, t.y, r * 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Outer ring
      ctx.strokeStyle = isCompleted ? '#7bf1a8' : isActive ? '#90e0ef' : CONFIG.COLORS.TARGET_RING;
      ctx.lineWidth = isActive || isCompleted ? 2.5 : 2;
      ctx.beginPath();
      ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // Inner beacon dot
      ctx.fillStyle = isCompleted ? '#7bf1a8' : isActive ? '#48cae4' : CONFIG.COLORS.TARGET_GLOW;
      ctx.beginPath();
      ctx.arc(t.x, t.y, isActive || isCompleted ? 5.5 : 4.5, 0, Math.PI * 2);
      ctx.fill();

      if (isCompleted) {
        const successPulse = 1 + 0.12 * Math.sin(time * 5 + t.phase);
        ctx.strokeStyle = `rgba(123, 241, 168, ${0.62 + 0.2 * Math.sin(time * 5 + t.phase)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(t.x, t.y, r * 1.65 * successPulse, 0, Math.PI * 2);
        ctx.stroke();
        for (let spark = 0; spark < 4; spark++) {
          const angle = time * 1.4 + t.phase + (spark * Math.PI) / 2;
          ctx.beginPath();
          ctx.arc(
            t.x + Math.cos(angle) * r * 1.95,
            t.y + Math.sin(angle) * r * 1.95,
            1.6,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      // Far-side target code
      ctx.fillStyle = isCompleted ? '#b7ffd0' : CONFIG.COLORS.TEXT_MUTED;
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
    const maxSafeTension =
      state.level === 2
        ? CONFIG.WINCH.LEVEL_TWO_MAX_SAFE_TENSION
        : CONFIG.WINCH.MAX_SAFE_TENSION;
    const tensionPct = Math.min(100, Math.round((state.winch.tension / maxSafeTension) * 100));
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
    const target =
      environment.targetIndicators[state.measurement.activeTargetIndex] ||
      environment.targetIndicators[environment.targetIndicators.length - 1];
    const targetShaftIndex = target.shaftIndex ?? state.measurement.activeTargetIndex;
    const targetElevation =
      (CONFIG.DOCK_DECK_Y - target.y) * CONFIG.ELEVATION_METERS_PER_PIXEL;
    const liveReading = Math.round(state.measurement.elevationDelta / 5) * 5;
    const targetCount = environment.targetIndicators.length;
    const completedCount = state.measurement.completedTargets.size;
    const visibleCount = environment.targetIndicators.filter((indicator) =>
      environment.isTargetVisible(indicator)
    ).length;
    const objective =
      state.level === 1
        ? 'RECORD T1–T3'
        : 'RECORD T4 + T5 BEFORE FOG WINDOW CLOSES';
    const tubeColor = tube.isReady ? '#7bf1a8' : '#ffd166';
    const tensionColor =
      tensionPct >= 85 ? '#ff6b6b' : tensionPct >= 65 ? '#ffd166' : '#7bf1a8';
    const timeLeft = Math.ceil(state.visibilityTimeRemaining);
    const minutes = Math.floor(timeLeft / 60);
    const seconds = String(timeLeft % 60).padStart(2, '0');
    const timerLabel = state.level === 2 ? `${minutes}:${seconds}` : 'NO DEADLINE';
    const visibilityPercent =
      targetCount === 0 ? 100 : Math.round((visibleCount / targetCount) * 100);

    this._drawHudPanel(ctx, 12, 8, this.canvas.width - 24, 30, true);
    ctx.textAlign = 'left';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(`LEVEL ${state.level}`, 24, 27);
    ctx.fillStyle = '#90e0ef';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(`OBJECTIVE  ${objective}`, 112, 27);
    ctx.textAlign = 'right';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(
      `PROGRESS ${completedCount}/${targetCount}   SCORE ${state.score}   LIVES ${state.lives}`,
      this.canvas.width - 24,
      27
    );

    const panels = [
      { x: 16, width: 210 },
      { x: 234, width: 210 },
      { x: 525, width: 190 },
      { x: 723, width: 221 },
    ];
    for (const panel of panels) {
      this._drawHudPanel(ctx, panel.x, 42, panel.width, 36);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.font = '600 9px system-ui, sans-serif';
    ctx.fillText('ELEVATION  ·  LIVE / TARGET', panels[0].x + 9, 54);
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`${liveReading} m  /  ${target.code} ${targetElevation} m`, panels[0].x + 9, 70);

    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.font = '600 9px system-ui, sans-serif';
    ctx.fillText('BAROMETRIC TUBE', panels[1].x + 9, 54);
    ctx.fillStyle = tubeColor;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(
      `${Math.round(tube.temperatureC)}°C  ·  ${
        tube.isReady ? 'READY' : tube.isHeating ? 'HEATING' : 'COLD'
      }`,
      panels[1].x + 9,
      70
    );
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(panels[1].x + 9, 73, panels[1].width - 18, 3);
    ctx.fillStyle = tubeColor;
    ctx.fillRect(panels[1].x + 9, 73, (panels[1].width - 18) * tubeProgress, 3);

    const cableStatus = state.winch.isSnapped
      ? 'SNAPPED'
      : state.winch.tensionWarning
        ? 'DANGER'
        : tensionPct >= 65
          ? 'HIGH'
          : 'SAFE';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.font = '600 9px system-ui, sans-serif';
    ctx.fillText('WINCH TENSION  ·  CABLE', panels[2].x + 9, 54);
    ctx.fillStyle = state.winch.isSnapped || state.winch.tensionWarning ? '#ff8c8c' : tensionColor;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`${tensionPct}%  ·  ${cableStatus}`, panels[2].x + 9, 70);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(panels[2].x + 9, 73, panels[2].width - 18, 3);
    ctx.fillStyle = tensionColor;
    ctx.fillRect(panels[2].x + 9, 73, (panels[2].width - 18) * (tensionPct / 100), 3);

    const visibilityColor = visibilityPercent <= 50 ? '#ffd166' : '#90e0ef';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.font = '600 9px system-ui, sans-serif';
    ctx.fillText('FOG VISIBILITY  ·  TIME LEFT', panels[3].x + 9, 54);
    ctx.fillStyle = state.level === 2 && timeLeft <= 20 ? '#ff8c8c' : visibilityColor;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(
      `${visibilityPercent}% CLEAR  ·  ${timerLabel}`,
      panels[3].x + 9,
      70
    );

    const heatButton = CONFIG.HUD_BUTTONS.HEAT;
    const measureButton = CONFIG.HUD_BUTTONS.MEASURE;
    const heatHovered =
      input.pointer.x >= heatButton.x &&
      input.pointer.x <= heatButton.x + heatButton.width &&
      input.pointer.y >= heatButton.y &&
      input.pointer.y <= heatButton.y + heatButton.height;
    const measureHovered =
      input.pointer.x >= measureButton.x &&
      input.pointer.x <= measureButton.x + measureButton.width &&
      input.pointer.y >= measureButton.y &&
      input.pointer.y <= measureButton.y + measureButton.height;
    this._drawHudButton(
      ctx,
      heatButton,
      tube.isReady ? 'TUBE READY' : tube.isHeating ? 'HEATING...' : 'SPACE · HEAT',
      tube.isReady,
      heatHovered
    );
    this._drawHudButton(
      ctx,
      measureButton,
      'E · MEASURE',
      tube.isReady && state.measurement.aligned && state.measurement.targetVisible,
      measureHovered
    );
    const retryButton = CONFIG.ATTEMPT_RETRY_BUTTON;
    const retryHovered =
      input.pointer.x >= retryButton.x &&
      input.pointer.x <= retryButton.x + retryButton.width &&
      input.pointer.y >= retryButton.y &&
      input.pointer.y <= retryButton.y + retryButton.height;
    this.canvas.style.cursor =
      state.is(GAME_STATES.PLAYING) && (heatHovered || measureHovered || retryHovered)
        ? 'pointer'
        : 'crosshair';

    this._drawTargetProgress(ctx, state, environment);

    let statusText = `MOVE TO SHAFT ${targetShaftIndex + 1}  ·  ${target.code}`;
    let statusColor = CONFIG.COLORS.TEXT_MUTED;
    if (state.winch.isSnapped) {
      statusText =
        state.level === 2
          ? 'CABLE SNAPPED — CLICK RETRY OR PRESS R TO RESTART LEVEL'
          : 'CABLE SNAPPED — PRESS R TO RESTART LEVEL';
      statusColor = '#ff6b6b';
    } else if (state.winch.tensionWarning) {
      statusText = 'CABLE DANGER — RETRACT OR HOLD SHIFT TO STEADY';
      statusColor = '#ffd166';
    } else if (state.level === 2 && !state.measurement.targetVisible) {
      statusText = `${target.code} OBSCURED BY FOG — WAIT FOR CLEAR VISIBILITY`;
      statusColor = '#ffd166';
    } else if (state.measurement.activeShaftIndex === targetShaftIndex && state.measurement.aligned) {
      statusText = state.hypsometer.isReady
        ? `${target.code} ALIGNED — PRESS E OR CLICK MEASURE`
        : `${target.code} ALIGNED — PRESS SPACE OR CLICK HEAT`;
      statusColor = state.hypsometer.isReady ? '#ffd166' : '#48cae4';
    } else if (state.measurement.activeShaftIndex === targetShaftIndex) {
      statusText = `IN SHAFT ${targetShaftIndex + 1} — OPERATE WINCH TO ALIGN ${target.code}`;
      statusColor = '#48cae4';
    }
    this._drawHudPanel(ctx, this.canvas.width / 2 - 240, 158, 480, 44);
    ctx.textAlign = 'center';
    ctx.fillStyle = statusColor;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(statusText, this.canvas.width / 2, 174);

    if (state.measurement.feedback) {
      ctx.fillStyle =
        state.measurement.feedbackType === 'correct' ? '#7bf1a8' : '#ff8c8c';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillText(state.measurement.feedback, this.canvas.width / 2, 194);
    }

    if (state.level === 2) {
      ctx.fillStyle = state.winch.laneTransferBlocked ? '#ffd166' : CONFIG.COLORS.TEXT_MUTED;
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.fillText(
        state.winch.laneTransferBlocked
          ? 'RETRACT BELOW 132 TO CROSS LANES'
          : 'LANE TRANSFER  ·  RETRACT BELOW 132',
        this.canvas.width / 2,
        214
      );
    }

    if (state.level === 2 && state.measurement.canRetry) {
      this._drawAttemptRetryButton(ctx, input, state.winch.isSnapped);
    }
    ctx.restore();
  }

  _drawHudPanel(ctx, x, y, width, height, isHeader = false) {
    ctx.fillStyle = isHeader ? 'rgba(8, 24, 40, 0.9)' : 'rgba(8, 24, 40, 0.82)';
    ctx.strokeStyle = isHeader ? 'rgba(144, 224, 239, 0.62)' : 'rgba(144, 224, 239, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, isHeader ? 7 : 6);
    ctx.fill();
    ctx.stroke();
  }

  _drawHudButton(ctx, button, label, isActive, isHovered) {
    ctx.fillStyle = isHovered
      ? 'rgba(255, 209, 102, 0.92)'
      : isActive
        ? 'rgba(25, 82, 71, 0.96)'
        : 'rgba(18, 45, 65, 0.96)';
    ctx.strokeStyle = isHovered ? '#fff1c1' : isActive ? '#7bf1a8' : '#90e0ef';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(button.x, button.y, button.width, button.height, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isHovered ? '#102030' : CONFIG.COLORS.TEXT_PRIMARY;
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, button.x + button.width / 2, button.y + 17);
  }

  _drawRestartButton(ctx, input) {
    const button = CONFIG.LEVEL_RESTART_BUTTON;
    const isHovered =
      input.pointer.x >= button.x &&
      input.pointer.x <= button.x + button.width &&
      input.pointer.y >= button.y &&
      input.pointer.y <= button.y + button.height;

    ctx.fillStyle = isHovered ? '#ffd166' : '#354f69';
    ctx.strokeStyle = '#90e0ef';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(button.x, button.y, button.width, button.height, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isHovered ? '#102030' : CONFIG.COLORS.TEXT_PRIMARY;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RESTART LEVEL (R)', this.canvas.width / 2, button.y + 30);
    return isHovered;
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
    ctx.fillText(isSnapped ? 'RESET MEASUREMENT ATTEMPT' : 'RETRY MEASUREMENT', this.canvas.width / 2, button.y + 27);
  }

  _drawTargetProgress(ctx, state, environment) {
    const indicatorWidth = environment.targetIndicators.length > 2 ? 124 : 190;
    const indicatorHeight = 38;
    const gap = 8;
    const startX =
      this.canvas.width / 2 -
      (indicatorWidth * environment.targetIndicators.length +
        gap * (environment.targetIndicators.length - 1)) /
        2;
    const y = 118;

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
      } else if (state.measurement.activeTargetIndex === i && state.measurement.aligned) {
        status = 'ALIGNED';
      } else if (progress.attempts > 0) {
        status = `${progress.attempts} ATTEMPT${progress.attempts === 1 ? '' : 'S'}`;
      }
      const statusColor = progress.completed
        ? '#7bf1a8'
        : !targetVisible
          ? '#ffd166'
          : state.measurement.activeTargetIndex === i && state.measurement.aligned
            ? '#7bf1a8'
            : CONFIG.COLORS.TEXT_MUTED;

      this._drawHudPanel(ctx, x, y, indicatorWidth, indicatorHeight);
      ctx.strokeStyle = progress.completed
        ? '#7bf1a8'
        : state.measurement.activeTargetIndex === i
          ? '#90e0ef'
          : 'rgba(144, 224, 239, 0.36)';
      ctx.lineWidth = progress.completed || state.measurement.activeTargetIndex === i ? 1.5 : 1;
      ctx.beginPath();
      ctx.roundRect(x, y, indicatorWidth, indicatorHeight, 6);
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.fillText(`${target.code} · SH${target.shaftIndex + 1}`, x + 8, y + 14);
      ctx.textAlign = 'right';
      ctx.fillStyle = statusColor;
      ctx.font = '700 9px system-ui, sans-serif';
      ctx.fillText(status, x + indicatorWidth - 8, y + 14);
      ctx.textAlign = 'left';
      ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
      ctx.font = '500 9px system-ui, sans-serif';
      ctx.fillText(
        `${elevation} m  ·  ${progress.attempts} attempt${progress.attempts === 1 ? '' : 's'}`,
        x + 8,
        y + 30
      );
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
    const restartHovered = this._drawRestartButton(ctx, input);
    this.canvas.style.cursor = isHovered || restartHovered ? 'pointer' : 'crosshair';
    ctx.restore();
  }

  _drawGameOverScreen(ctx, canvas, state, input) {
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
    ctx.fillText('Press ENTER or click for a new run; press R to restart this level', canvas.width / 2, 350);
    this._drawRestartButton(ctx, input);
    this.canvas.style.cursor = 'pointer';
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

  _drawIntroControls(ctx, canvas) {
    const controls = [
      'A / D (or arrows)  Move the winch horizontally',
      'W  Reel in / retract; S  Pay out / extend the tether',
      'SPACE  Heat the barometric tube',
      'E  Measure when aligned and ready',
      'Mouse  Click the HEAT and MEASURE buttons',
      'R  Restart the current level',
      'ESC / P  Pause; click to resume',
    ];

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#90e0ef';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('CONTROLS', canvas.width / 2, 344);
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.font = '500 12px system-ui, sans-serif';
    for (let i = 0; i < controls.length; i++) {
      ctx.fillText(controls[i], canvas.width / 2, 366 + i * 19);
    }
    ctx.restore();
  }
}

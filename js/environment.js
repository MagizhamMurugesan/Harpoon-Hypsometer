import { CONFIG } from './config.js';

export class Environment {
  constructor(level = 1) {
    this.time = 0;
    this.setLevel(level);
  }

  setLevel(level) {
    this.level = level;

    if (level === 2) {
      this.palette = {
        skyTop: '#14283d',
        skyMid: '#397083',
        skyHorizon: '#d59c88',
        sunGlow: 'rgba(166, 236, 218, 0.22)',
        cloudFar: 'rgba(188, 224, 232, 0.18)',
        cloudMid: 'rgba(180, 218, 228, 0.28)',
      };
      this.clouds = [
        { x: 100, y: 58, width: 230, height: 42, speed: 5, layer: 'far' },
        { x: 450, y: 88, width: 190, height: 34, speed: 7, layer: 'far' },
        { x: 760, y: 48, width: 260, height: 46, speed: 4, layer: 'far' },
        { x: 240, y: 170, width: 260, height: 48, speed: 9, layer: 'mid' },
        { x: 660, y: 145, width: 300, height: 52, speed: 7, layer: 'mid' },
      ];
      this.fog = [];
      this.visibilityFog = [
        { x: -180, y: 166, width: 280, height: 82, speed: 68, targetCode: 'T4', phase: 0.4 },
        { x: 1450, y: 124, width: 280, height: 82, speed: -64, targetCode: 'T5', phase: 2.1 },
      ];
      this.whales = [
        { x: 330, y: 112, scale: 0.85, speed: 12, dir: 1, bobOffset: 1.2, layer: 'far' },
        { x: 820, y: 208, scale: 0.9, speed: 16, dir: -1, bobOffset: 2.8, layer: 'mid' },
      ];
      this.lanes = [
        { x: 64, width: 390, label: 'WEST LANE' },
        { x: 506, width: 390, label: 'EAST LANE' },
      ];
      this.cloudDocks = [
        { x: 18, y: 374, width: 264, height: 62, tint: '#b7d9df' },
        { x: 274, y: 342, width: 210, height: 54, tint: '#a9d1da' },
        { x: 484, y: 375, width: 230, height: 60, tint: '#c2e0e1' },
        { x: 700, y: 338, width: 242, height: 58, tint: '#afd5de' },
      ];
      this.shafts = [
        { x: 128, topY: 105, bottomY: CONFIG.DOCK_DECK_Y, width: 58 },
        { x: 352, topY: 82, bottomY: CONFIG.DOCK_DECK_Y, width: 54 },
        { x: 572, topY: 95, bottomY: CONFIG.DOCK_DECK_Y, width: 56 },
        { x: 786, topY: 72, bottomY: CONFIG.DOCK_DECK_Y, width: 60 },
      ];
      this.platforms = [
        { x: 40, y: CONFIG.DOCK_DECK_Y, width: 248, height: 24, isMainDeck: true },
        { x: 300, y: CONFIG.DOCK_DECK_Y, width: 182, height: 24, isMainDeck: true },
        { x: 496, y: CONFIG.DOCK_DECK_Y, width: 218, height: 24, isMainDeck: true },
        { x: 730, y: CONFIG.DOCK_DECK_Y, width: 190, height: 24, isMainDeck: true },
        { x: 76, y: 304, width: 142, height: 16, isMainDeck: false },
        { x: 364, y: 272, width: 154, height: 16, isMainDeck: false },
        { x: 594, y: 292, width: 142, height: 16, isMainDeck: false },
        { x: 766, y: 252, width: 146, height: 16, isMainDeck: false },
      ];
      this.stations = [
        { x: 142, y: 266, width: 34, height: 38, label: 'H-21' },
        { x: 414, y: 234, width: 34, height: 38, label: 'H-22' },
        { x: 648, y: 254, width: 34, height: 38, label: 'H-23' },
        { x: 820, y: 214, width: 34, height: 38, label: 'H-24' },
      ];
      this.targetIndicators = [
        { x: 157, y: 166, radius: 15, phase: 0.6, code: 'T4', shaftIndex: 0 },
        { x: 816, y: 124, radius: 16, phase: 2.2, code: 'T5', shaftIndex: 3 },
      ];
      return;
    }

    this.palette = {
      skyTop: CONFIG.COLORS.SKY_TOP,
      skyMid: CONFIG.COLORS.SKY_MID,
      skyHorizon: CONFIG.COLORS.SKY_HORIZON,
      sunGlow: CONFIG.COLORS.SUN_GLOW,
      cloudFar: CONFIG.COLORS.CLOUD_FAR,
      cloudMid: CONFIG.COLORS.CLOUD_MID,
    };
    // Distant drifting cloud banks (background layer)
    this.clouds = [
      { x: 60, y: 75, width: 170, height: 38, speed: 8, layer: 'far' },
      { x: 340, y: 52, width: 220, height: 46, speed: 6, layer: 'far' },
      { x: 700, y: 90, width: 190, height: 40, speed: 9, layer: 'far' },
      { x: 160, y: 150, width: 210, height: 48, speed: 15, layer: 'mid' },
      { x: 560, y: 135, width: 250, height: 52, speed: 13, layer: 'mid' },
      { x: 840, y: 175, width: 180, height: 42, speed: 16, layer: 'mid' },
    ];

    this.fog = [
      { x: 100, y: 218, width: 420, height: 48, speed: 4, phase: 0.3 },
      { x: 500, y: 302, width: 520, height: 56, speed: -3, phase: 1.8 },
      { x: 880, y: 248, width: 400, height: 44, speed: 3.5, phase: 3.2 },
    ];
    this.visibilityFog = [];

    // Sky-whale silhouettes gliding across the background
    this.whales = [
      { x: 180, y: 120, scale: 0.75, speed: 14, dir: 1, bobOffset: 0.4, layer: 'far' },
      { x: 760, y: 195, scale: 1.15, speed: 22, dir: -1, bobOffset: 2.1, layer: 'mid' },
    ];

    // Vertical measurement / harpoon shafts
    this.shafts = [
      { x: 190, topY: 95, bottomY: CONFIG.DOCK_DECK_Y, width: 52 },
      { x: 470, topY: 70, bottomY: CONFIG.DOCK_DECK_Y, width: 58 },
      { x: 750, topY: 110, bottomY: CONFIG.DOCK_DECK_Y, width: 52 },
    ];

    // Floating dock platforms
    this.platforms = [
      { x: 40, y: CONFIG.DOCK_DECK_Y, width: 880, height: 26, isMainDeck: true },
      { x: 110, y: 315, width: 150, height: 18, isMainDeck: false },
      { x: 405, y: 260, width: 160, height: 18, isMainDeck: false },
      { x: 690, y: 330, width: 155, height: 18, isMainDeck: false },
    ];

    // Hypsometer measurement stations mounted on platforms
    this.stations = [
      { x: 148, y: 277, width: 34, height: 38, label: 'H-01' },
      { x: 468, y: 222, width: 36, height: 38, label: 'H-02' },
      { x: 748, y: 292, width: 34, height: 38, label: 'H-03' },
    ];

    // Far-side target indicators (for atmospheric range & altitude calibration)
    this.targetIndicators = [
      { x: 216, y: 132, radius: 13, phase: 0.0, code: 'T1', shaftIndex: 0 },
      { x: 499, y: 102, radius: 14, phase: 1.4, code: 'T2', shaftIndex: 1 },
      { x: 776, y: 148, radius: 13, phase: 2.7, code: 'T3', shaftIndex: 2 },
    ];
  }

  update(dt, advanceVisibility = true) {
    this.time += dt;

    for (const cloud of this.clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - 40 > CONFIG.CANVAS_WIDTH) {
        cloud.x = -cloud.width - 40;
      }
    }

    for (const bank of this.fog) {
      bank.x += bank.speed * dt;
      if (bank.speed > 0 && bank.x - bank.width / 2 > CONFIG.CANVAS_WIDTH) {
        bank.x = -bank.width / 2;
      } else if (bank.speed < 0 && bank.x + bank.width / 2 < 0) {
        bank.x = CONFIG.CANVAS_WIDTH + bank.width / 2;
      }
    }

    if (advanceVisibility) {
      for (const bank of this.visibilityFog) {
        bank.x += bank.speed * dt;
        if (bank.speed > 0 && bank.x - bank.width / 2 > CONFIG.CANVAS_WIDTH) {
          bank.x = -bank.width / 2;
        } else if (bank.speed < 0 && bank.x + bank.width / 2 < 0) {
          bank.x = CONFIG.CANVAS_WIDTH + bank.width / 2;
        }
      }
    }

    for (const whale of this.whales) {
      whale.x += whale.speed * whale.dir * dt;
      if (whale.dir > 0 && whale.x - 140 > CONFIG.CANVAS_WIDTH) {
        whale.x = -160;
      } else if (whale.dir < 0 && whale.x + 140 < 0) {
        whale.x = CONFIG.CANVAS_WIDTH + 160;
      }
    }
  }

  isTargetVisible(target) {
    return !this.visibilityFog.some((bank) => {
      if (bank.targetCode !== target.code) return false;
      const horizontalOverlap = Math.abs(target.x - bank.x) <= bank.width * 0.46 + target.radius;
      const verticalOverlap = Math.abs(target.y - bank.y) <= bank.height * 0.5 + target.radius;
      return horizontalOverlap && verticalOverlap;
    });
  }
}

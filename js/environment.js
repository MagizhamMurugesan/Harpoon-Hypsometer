import { CONFIG } from './config.js';

export class Environment {
  constructor() {
    this.time = 0;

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
      { x: 216, y: 132, radius: 13, phase: 0.0, code: 'T1' },
      { x: 499, y: 102, radius: 14, phase: 1.4, code: 'T2' },
      { x: 776, y: 148, radius: 13, phase: 2.7, code: 'T3' },
    ];
  }

  update(dt) {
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

    for (const whale of this.whales) {
      whale.x += whale.speed * whale.dir * dt;
      if (whale.dir > 0 && whale.x - 140 > CONFIG.CANVAS_WIDTH) {
        whale.x = -160;
      } else if (whale.dir < 0 && whale.x + 140 < 0) {
        whale.x = CONFIG.CANVAS_WIDTH + 160;
      }
    }
  }
}

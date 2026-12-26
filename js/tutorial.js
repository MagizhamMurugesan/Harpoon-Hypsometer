export class TutorialSystem {
  constructor() {
    this.step = 0;
    this.messages = [
      'LEVEL 1 — CALM DOCKS: Move your rig with A / D (or Left / Right) into a vertical shaft.',
      'STEP 2: Use W / S (or Up / Down) to align the hypsometer with a target ring (T1–T3).',
      'STEP 3: Hold SHIFT to stabilize the tether, then hold SPACE or CLICK to measure.',
      'STEP 4: Great! Measure all 3 target indicators (T1–T3) to complete Level 1.',
      'LEVEL 1 COMPLETE! All dock measurement stations calibrated.',
    ];
  }

  reset() {
    this.step = 0;
  }

  update(state) {
    if (state.level !== 1) return;

    if (this.step === 0 && state.measurement.activeShaftIndex !== -1) {
      this.step = 1;
    } else if (this.step === 1 && state.measurement.aligned) {
      this.step = 2;
    } else if (this.step === 2 && state.measurement.completedTargets.size >= 1) {
      this.step = 3;
    } else if (this.step === 3 && state.measurement.completedTargets.size >= 3) {
      this.step = 4;
    }
  }

  getCurrentMessage() {
    return this.messages[this.step] || '';
  }
}

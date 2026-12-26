export class TutorialSystem {
  constructor() {
    this.step = 0;
    this.messages = [
      'FIRST ELEVATION CHALLENGE: Move left with A / D (or Arrow keys) into Shaft 1.',
      'Heat the barometric tube: press H and watch its temperature gauge until READY.',
      'Operate the winch: S / Down pays out toward T1; W / Up reels in. Hold SHIFT to steady the hypsometer.',
      'Align with T1 at 745 m, then press SPACE or click to measure once the tube is READY.',
      'CORRECT READING! You completed the first elevation challenge.',
    ];
  }

  reset() {
    this.step = 0;
  }

  update(state) {
    if (state.level !== 1) return;

    if (this.step === 0 && state.measurement.activeShaftIndex === 0) {
      this.step = 1;
    } else if (this.step === 1 && state.hypsometer.isReady) {
      this.step = 2;
    } else if (this.step === 2 && state.measurement.aligned) {
      this.step = 3;
    } else if (this.step === 3 && state.measurement.completedTargets.has('T1')) {
      this.step = 4;
    }
  }

  getCurrentMessage() {
    return this.messages[this.step] || '';
  }
}

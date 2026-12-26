export class TutorialSystem {
  constructor() {
    this.step = 0;
    this.messages = [
      'FIRST ELEVATION CHALLENGE: Move left with A / D (or Arrow keys) into Shaft 1.',
      'Operate the winch: S / Down pays out toward T1; W / Up reels in. Hold SHIFT to steady the hypsometer.',
      'Align the hypsometer with T1 at 745 m, then press SPACE or click to take your reading.',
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
    } else if (this.step === 1 && state.measurement.aligned) {
      this.step = 2;
    } else if (this.step === 2 && state.measurement.completedTargets.has('T1')) {
      this.step = 3;
    }
  }

  getCurrentMessage() {
    return this.messages[this.step] || '';
  }
}

export class AudioFeedback {
  constructor() {
    this.context = null;
    this.warningCooldown = 0;
  }

  unlock() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return;

    if (!this.context) {
      this.context = new AudioContextConstructor();
    }
    if (this.context.state === 'suspended') {
      this.context.resume();
    }
  }

  update(dt, tensionRatio) {
    this.warningCooldown = Math.max(0, this.warningCooldown - dt);
    if (tensionRatio >= 0.75 && this.warningCooldown === 0) {
      this._playTone(620, 0.1, 0.035);
      this.warningCooldown = 0.8;
    }
  }

  playSnap() {
    this._playTone(150, 0.3, 0.08);
  }

  _playTone(frequency, duration, volume) {
    if (!this.context || this.context.state !== 'running') return;

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const now = this.context.currentTime;

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }
}

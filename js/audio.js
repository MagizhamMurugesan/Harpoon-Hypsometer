export class AudioFeedback {
  constructor() {
    this.context = null;
    this.warningCooldown = 0;
    this.winchCooldown = 0;
    this.boilCooldown = 0;
    this.bubbleIndex = 0;
    this.wasTensionWarning = false;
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

  update(dt, activity) {
    if (!activity.isPlaying || !this.context || this.context.state !== 'running') {
      this.wasTensionWarning = false;
      this.warningCooldown = 0;
      this.winchCooldown = 0;
      this.boilCooldown = 0;
      return;
    }

    this.warningCooldown = Math.max(0, this.warningCooldown - dt);
    if (activity.tensionWarning) {
      if (!this.wasTensionWarning || this.warningCooldown === 0) {
        this._playTone(590, 0.075, 0.025);
        this._playTone(790, 0.075, 0.02, 0.11);
        this.warningCooldown = 0.8;
      }
    } else {
      this.warningCooldown = 0;
    }
    this.wasTensionWarning = activity.tensionWarning;

    this.winchCooldown = Math.max(0, this.winchCooldown - dt);
    if (activity.winchMoving && this.winchCooldown === 0) {
      this._playSweep(260, 135, 0.09, 0.03, 'sawtooth');
      this._playTone(410, 0.045, 0.012, 0.03);
      this.winchCooldown = 0.22;
    }

    this.boilCooldown = Math.max(0, this.boilCooldown - dt);
    if (activity.isHeating && this.boilCooldown === 0) {
      const pitch = 155 + (this.bubbleIndex % 4) * 28;
      this._playSweep(pitch, 82, 0.14, 0.024, 'triangle');
      this.bubbleIndex += 1;
      this.boilCooldown = 0.32;
    }
  }

  playMeasurement() {
    this._playTone(660, 0.12, 0.035);
    this._playTone(990, 0.16, 0.03, 0.12);
  }

  playSnap() {
    this._playSweep(180, 48, 0.24, 0.07, 'sawtooth');
    if (!this.context || this.context.state !== 'running') return;

    const duration = 0.16;
    const frameCount = Math.floor(this.context.sampleRate * duration);
    const noiseBuffer = this.context.createBuffer(1, frameCount, this.context.sampleRate);
    const channel = noiseBuffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      channel[i] = Math.random() * 2 - 1;
    }

    const noise = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    noise.buffer = noiseBuffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1500, now);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.context.destination);
    noise.start(now);
    noise.stop(now + duration);
  }

  _playTone(frequency, duration, volume, delay = 0) {
    this._playSweep(frequency, frequency, duration, volume, 'sine', delay);
  }

  _playSweep(startFrequency, endFrequency, duration, volume, type, delay = 0) {
    if (!this.context || this.context.state !== 'running') return;

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const startTime = this.context.currentTime + delay;
    const endTime = startTime + duration;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFrequency, startTime);
    if (startFrequency !== endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, endTime);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, endTime);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(startTime);
    oscillator.stop(endTime);
  }
}

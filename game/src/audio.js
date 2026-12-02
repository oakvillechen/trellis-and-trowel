// Trellis & Trowel — Procedural Web Audio API garden soundscape (zero external audio files).

export class GardenAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) this.ctx = new AudioCtor();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  play(eventType) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    switch (eventType) {
      case 'water':
      case 'refill':
        this.playWaterPour(now, eventType === 'refill' ? 0.34 : 0.22);
        break;
      case 'plant':
      case 'compost':
      case 'mulch':
        this.playSoilPat(now);
        break;
      case 'harvest':
        this.playChime(now, [523.25, 659.25, 783.99], 0.14);
        break;
      case 'coin':
        this.playChime(now, [880, 1174.66], 0.11);
        break;
      case 'contract':
        this.playChime(now, [523.25, 659.25, 783.99, 1046.5], 0.16);
        break;
      case 'dawn':
        this.playDawnBirdsong(now);
        break;
      case 'error':
        this.playTone(now, 195, 165, 0.12, 'triangle', 0.08);
        break;
      default:
        this.playTone(now, 440, 460, 0.06, 'sine', 0.05);
    }
  }

  playWaterPour(now, duration) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const env = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.32;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(1850, now + duration);
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    source.start(now);
  }

  playSoilPat(now) {
    this.playTone(now, 165, 86, 0.09, 'sine', 0.14);
    this.playTone(now + 0.03, 240, 140, 0.06, 'triangle', 0.06);
  }

  playChime(now, notes, volume) {
    notes.forEach((freq, idx) => {
      this.playTone(now + idx * 0.055, freq, freq * 1.01, 0.22, 'sine', volume);
    });
  }

  playDawnBirdsong(now) {
    this.playTone(now, 1046.5, 1318.5, 0.11, 'sine', 0.08);
    this.playTone(now + 0.12, 1318.5, 1567.98, 0.14, 'sine', 0.08);
    this.playTone(now + 0.28, 1174.66, 1567.98, 0.16, 'sine', 0.07);
  }

  playTone(start, f0, f1, duration, type, volume) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), start + duration);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }
}

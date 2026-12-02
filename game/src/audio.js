// Trellis & Trowel v2 — Procedural Web Audio seasonal soundtrack, weather ambience, and tactile SFX.
// Zero external audio files: synthesizes warm harp/kalimba plucks, seasonal pads, gentle rainfall,
// morning birdsong, rising harvest combo chimes, and cozy tactile garden effects.

const SEASON_SCALES = {
  // Bright airy G-major pentatonic / lydian for Spring mornings
  spring: {
    tempoMs: 540,
    bass: [196.0, 220.0, 246.94, 164.81],
    melody: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99],
    chords: [
      [196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63],
      [164.81, 246.94, 329.63],
      [196.0, 293.66, 369.99],
    ],
  },
  // Warm sunlit D-major / add9 feel for Summer golden hours
  summer: {
    tempoMs: 500,
    bass: [146.83, 185.0, 220.0, 164.81],
    melody: [293.66, 369.99, 440.0, 493.88, 587.33, 659.25],
    chords: [
      [146.83, 220.0, 293.66],
      [164.81, 246.94, 329.63],
      [185.0, 220.0, 293.66],
      [196.0, 246.94, 369.99],
    ],
  },
  // Cozy mellow Cmaj7 / Am9 acoustic warmth for Autumn
  autumn: {
    tempoMs: 620,
    bass: [130.81, 164.81, 174.61, 146.83],
    melody: [261.63, 329.63, 392.0, 440.0, 493.88, 523.25],
    chords: [
      [130.81, 196.0, 246.94],
      [110.0, 164.81, 246.94],
      [174.61, 220.0, 261.63],
      [146.83, 220.0, 261.63],
    ],
  },
  // Crystalline F-lydian celesta stillness for snowy Winter Conservatory nights
  winter: {
    tempoMs: 660,
    bass: [174.61, 196.0, 164.81, 146.83],
    melody: [349.23, 440.0, 493.88, 523.25, 659.25, 783.99],
    chords: [
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
      [164.81, 196.0, 246.94],
      [146.83, 220.0, 261.63],
    ],
  },
};

const HARVEST_COMBO_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

export class GardenAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.rainGain = null;
    this.rainSource = null;

    this.muted = false;
    this.musicMuted = false;
    this.started = false;
    this.currentSeason = 'spring';
    this.currentWeather = 'sunny';
    this.isDusk = false;

    this.stepIndex = 0;
    this.schedulerId = null;
    this.comboCount = 0;
    this.lastHarvestAt = 0;
  }

  unlock(seasonId = this.currentSeason, weatherId = this.currentWeather) {
    this.currentSeason = seasonId;
    this.currentWeather = weatherId;

    if (!this.ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return false;
      this.ctx = new AudioCtor();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicMuted ? 0 : 0.42;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.78;
      this.sfxGain.connect(this.masterGain);

      this.setupRainAmbience();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.started) {
      this.started = true;
      this.startMusicLoop();
    }
    this.syncEnvironment(seasonId, weatherId, this.isDusk);
    return true;
  }

  setupRainAmbience() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink-tinted noise loop for soft rainfall & gentle garden breeze
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.018) * 0.75;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 920;
    filter.Q.value = 0.7;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.015;

    src.connect(filter);
    filter.connect(this.rainGain);
    this.rainGain.connect(this.musicGain);
    src.start();
    this.rainSource = src;
  }

  syncEnvironment(seasonId, weatherId, isDusk = false) {
    this.currentSeason = seasonId || 'spring';
    this.currentWeather = weatherId || 'sunny';
    this.isDusk = isDusk;

    if (!this.ctx || !this.rainGain) return;
    const now = this.ctx.currentTime;
    // Rainy days bring gentle audible rainfall; windy/sunny days keep a whisper-soft garden breeze
    const targetAmbience =
      weatherId === 'rain' ? 0.16 : weatherId === 'breeze' ? 0.048 : weatherId === 'frost' ? 0.022 : 0.028;
    this.rainGain.gain.setTargetAtTime(targetAmbience, now, 0.35);
  }

  startMusicLoop() {
    if (this.schedulerId) clearInterval(this.schedulerId);
    const tick = () => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted || this.musicMuted) return;
      const spec = SEASON_SCALES[this.currentSeason] ?? SEASON_SCALES.spring;
      const now = this.ctx.currentTime + 0.04;
      const step = this.stepIndex % 16;
      const bar = Math.floor(step / 4);
      const beat = step % 4;
      const volScale = this.isDusk ? 0.65 : 1;

      // Warm soft pad chord on the downbeat of each 4-beat bar
      if (beat === 0) {
        const chord = spec.chords[bar % spec.chords.length];
        for (const freq of chord) {
          this.playWarmPad(now, freq, 2.2, 0.032 * volScale);
        }
        // Soft acoustic bass note
        this.playPluck(now, spec.bass[bar % spec.bass.length], 0.9, 0.065 * volScale);
      }

      // Gentle melodic kalimba/harp arpeggio pattern with natural musical rests
      const pattern = [0, -1, 2, 4, 3, -1, 1, 5, 2, 4, -1, 3, 1, 0, -1, 2];
      const noteIdx = pattern[step];
      if (noteIdx >= 0) {
        const melodyFreq = spec.melody[(noteIdx + bar) % spec.melody.length];
        this.playPluck(now, melodyFreq, 0.68, 0.055 * volScale);
      }

      // Occasional distant garden songbird chirp on bright Spring/Summer mornings
      if (!this.isDusk && this.currentWeather !== 'rain' && (step === 6 || step === 14) && Math.random() < 0.42) {
        this.playBirdChirp(now + 0.18);
      }

      this.stepIndex += 1;
    };

    tick();
    this.schedulerId = setInterval(tick, 540);
  }

  playWarmPad(start, freq, duration, volume) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    filter.type = 'lowpass';
    filter.frequency.value = 640;

    gain.gain.setValueAtTime(0.0005, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.32);
    gain.gain.exponentialRampToValueAtTime(0.0006, start + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  playPluck(start, freq, duration, volume) {
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, start);

    const overGain = this.ctx.createGain();
    overGain.gain.value = 0.14;

    gain.gain.setValueAtTime(0.0008, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0006, start + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.musicGain);

    osc.start(start);
    overtone.start(start);
    osc.stop(start + duration + 0.04);
    overtone.stop(start + duration + 0.04);
  }

  playBirdChirp(start) {
    const base = 1760 + Math.random() * 520;
    this.playSfxTone(start, base, base * 1.24, 0.08, 'sine', 0.032, this.musicGain);
    this.playSfxTone(start + 0.1, base * 1.12, base * 1.38, 0.09, 'sine', 0.028, this.musicGain);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicMuted ? 0 : 0.42, this.ctx.currentTime, 0.08);
    }
    return this.musicMuted;
  }

  play(eventType) {
    if (this.muted) return;
    this.unlock(this.currentSeason, this.currentWeather);
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    switch (eventType) {
      case 'water':
      case 'refill':
        this.playWaterPour(now, eventType === 'refill' ? 0.38 : 0.24);
        break;
      case 'plant':
      case 'compost':
      case 'mulch':
        this.playSoilPat(now);
        break;
      case 'weed':
        this.playSfxTone(now, 320, 480, 0.1, 'triangle', 0.11);
        this.playSfxTone(now + 0.06, 520, 680, 0.11, 'sine', 0.09);
        break;
      case 'harvest': {
        const ms = performance.now();
        this.comboCount = ms - this.lastHarvestAt < 2600 ? Math.min(HARVEST_COMBO_NOTES.length - 1, this.comboCount + 1) : 0;
        this.lastHarvestAt = ms;
        const root = HARVEST_COMBO_NOTES[this.comboCount];
        this.playChime(now, [root, root * 1.25, root * 1.5], 0.14);
        break;
      }
      case 'coin':
        this.playChime(now, [880, 1174.66], 0.11);
        break;
      case 'upgrade':
        this.playChime(now, [523.25, 659.25, 783.99, 1046.5, 1318.5], 0.15);
        break;
      case 'contract':
      case 'guide':
        this.playChime(now, [523.25, 659.25, 783.99, 1046.5], 0.15);
        break;
      case 'dawn':
        this.playDawnBirdsong(now);
        break;
      case 'ledger':
        this.playSfxTone(now, 260, 340, 0.08, 'sine', 0.07);
        break;
      case 'error':
        this.playSfxTone(now, 210, 160, 0.12, 'triangle', 0.08);
        break;
      default:
        this.playSfxTone(now, 440, 465, 0.06, 'sine', 0.05);
    }
  }

  playWaterPour(now, duration) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const env = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.36;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1050, now);
    filter.frequency.exponentialRampToValueAtTime(2100, now + duration);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start(now);

    // Subtle bubbly droplet bloop
    this.playSfxTone(now + 0.04, 520, 780, 0.07, 'sine', 0.06);
    this.playSfxTone(now + 0.12, 620, 920, 0.06, 'sine', 0.05);
  }

  playSoilPat(now) {
    this.playSfxTone(now, 170, 82, 0.09, 'sine', 0.16);
    this.playSfxTone(now + 0.03, 250, 130, 0.07, 'triangle', 0.07);
  }

  playChime(now, notes, volume) {
    notes.forEach((freq, idx) => {
      this.playSfxTone(now + idx * 0.052, freq, freq * 1.008, 0.24, 'sine', volume);
    });
  }

  playDawnBirdsong(now) {
    this.playSfxTone(now, 1046.5, 1318.5, 0.11, 'sine', 0.09);
    this.playSfxTone(now + 0.12, 1318.5, 1567.98, 0.14, 'sine', 0.09);
    this.playSfxTone(now + 0.28, 1174.66, 1567.98, 0.18, 'sine', 0.08);
  }

  playSfxTone(start, f0, f1, duration, type, volume, target = this.sfxGain) {
    if (!this.ctx || !target) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), start + duration);
    gain.gain.setValueAtTime(0.0008, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0006, start + duration);
    osc.connect(gain);
    gain.connect(target);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }
}

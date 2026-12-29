export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.volume = 0.65;
    this.soundEnabled = true;
    this.musicEnabled = true;
    this.musicVolume = 0.75;
    this.sfxEnabled = true;
    this.sfxVolume = 0.85;
    this.ambientStarted = false;
    this.bossMode = false;
    this._musicTimer = null;
    this._rainNode = null;
    this._loadingTimers = [];
    this._loadingGain = null;
  }

  init(withAmbience = false) {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      if (withAmbience) this.setAmbienceActive(true);
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.soundEnabled ? this.volume : 0;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicEnabled ? this.musicVolume : 0;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
    this.sfxGain.connect(this.masterGain);

    if (withAmbience) this.startAmbience();
  }

  setAmbienceActive(active) {
    if (!this.ctx) return;
    if (active && !this.ambientStarted) {
      this.startAmbience();
    }
    this._ambienceActive = active;
    if (this._rainGain) {
      this._rainGain.gain.setTargetAtTime(active ? 0.035 : 0.0, this.ctx.currentTime, 0.15);
    }
  }

  _syncGains() {
    if (this.ctx) {
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.soundEnabled ? this.volume : 0, this.ctx.currentTime, 0.04);
      }
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(this.musicEnabled ? this.musicVolume : 0, this.ctx.currentTime, 0.04);
      }
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? this.sfxVolume : 0, this.ctx.currentTime, 0.04);
      }
    }
    if (this._loadingAudioEl) {
      this._loadingAudioEl.volume = this.soundEnabled && this.musicEnabled ? this.volume * this.musicVolume : 0;
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    this._syncGains();
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = Boolean(enabled);
    this._syncGains();
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    this._syncGains();
  }

  setMusicVolume(val) {
    this.musicVolume = Math.max(0, Math.min(1, val));
    this._syncGains();
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = Boolean(enabled);
    this._syncGains();
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.max(0, Math.min(1, val));
    this._syncGains();
  }

  setBossMode(enabled) {
    this.bossMode = enabled;
  }

  startAmbience() {
    if (!this.ctx || this.ambientStarted) return;
    this.ambientStarted = true;

    const scale = [146.83, 155.56, 196.0, 220.0, 261.63, 293.66, 311.13];
    let step = 0;
    this._musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this._ambienceActive) return;
      if (this.bossMode) {
        this._playTaiko(step % 2 === 0 ? 68 : 54, 0.22);
        if (step % 2 === 0) {
          const note = scale[(step * 3) % scale.length] * 0.5;
          this._playKoto(note, 0.12);
        }
      } else {
        if (step % 4 === 0 && Math.random() < 0.75) {
          const note = scale[Math.floor(Math.random() * scale.length)];
          this._playKoto(note, 0.08);
        }
        if (step % 8 === 0) {
          this._playTaiko(52, 0.08);
        }
      }
      step++;
    }, 480);
  }

  _playKoto(freq, gainAmount) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainAmount, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
    osc.connect(gain);
    gain.connect(this.musicGain || this.masterGain);
    osc.start(now);
    osc.stop(now + 1.65);
  }

  _playTaiko(freq, gainAmount, targetGain = null) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.6, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.18);
    gain.gain.setValueAtTime(gainAmount, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(gain);
    gain.connect(targetGain || this.musicGain || this.masterGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  playSlash(heavy = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 320 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 75 : 130, now + (heavy ? 0.24 : 0.14));
    gain.gain.setValueAtTime(heavy ? 0.18 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.25 : 0.15));

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain || this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playClang() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [880, 1340, 2120].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.09 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain || this.masterGain);
      osc.start(now);
      osc.stop(now + 0.34);
    });
  }

  playCoin() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [1568, 2093].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.07 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + idx * 0.07 + 0.34);
      osc.connect(gain);
      gain.connect(this.sfxGain || this.masterGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.36);
    });
  }

  playHeal() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.1, now + idx * 0.11 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + idx * 0.11 + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain || this.masterGain);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.7);
    });
  }

  playHit() {
    if (!this.ctx) return;
    this._playTaiko(95, 0.26, this.sfxGain || this.masterGain);
  }

  playShuriken() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.1);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxGain || this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playSmokeBomb() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.4);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.4);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain || this.masterGain);
    src.start(now);
  }

  playAlert() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.setValueAtTime(780, now + 0.08);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.sfxGain || this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playFootstep(crouching = false) {
    if (!this.ctx) return;
    this._playTaiko(crouching ? 45 : 70, crouching ? 0.03 : 0.06, this.sfxGain || this.masterGain);
  }

  playMenuHover() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.07, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g);
    g.connect(this.sfxGain || this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  stopLoadingTheme() {
    for (const id of this._loadingTimers) clearTimeout(id);
    this._loadingTimers = [];
    if (this._loadingAudioEl) {
      this._loadingAudioEl.pause();
      this._loadingAudioEl.currentTime = 0;
      this._loadingAudioEl = null;
    }
    if (this._loadingGain && this.ctx) {
      const now = this.ctx.currentTime;
      this._loadingGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  /**
   * Plays the synthesized cinematic Japanese loading score.
   * (No /loading-theme.mp3 ships in public/, so don't fetch it — that 404'd.)
   */
  playLoadingTheme(durationSec = 6) {
    this.init();
    if (!this.ctx) return;
    this.stopLoadingTheme();

    this._playSynthTsushimaTheme(durationSec);
  }

  _playSynthTsushimaTheme(durationSec = 6) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const themeGain = this.ctx.createGain();
    themeGain.gain.setValueAtTime(0.001, now);
    themeGain.gain.linearRampToValueAtTime(0.9, now + 0.5);
    themeGain.gain.setValueAtTime(0.9, now + Math.max(0.6, durationSec - 0.9));
    themeGain.gain.linearRampToValueAtTime(0.0001, now + durationSec);
    themeGain.connect(this.musicGain || this.masterGain);
    this._loadingGain = themeGain;

    // Warm cinematic string pad chord (no harsh buzz)
    const playPad = (freqs, startOffset, dur, vol = 0.08) => {
      const t0 = now + startOffset;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 680;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.65);
      g.gain.setValueAtTime(vol, t0 + Math.max(0.7, dur - 0.7));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      filter.connect(g);
      g.connect(themeGain);

      for (const f of freqs) {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t0);
        osc.connect(filter);
        osc.start(t0);
        osc.stop(t0 + dur + 0.05);
      }
    };

    // Pure warm Koto harp pluck (sine + soft 2nd harmonic)
    const playWarmKoto = (freq, startOffset, vol = 0.16) => {
      const t0 = now + startOffset;
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const g2 = this.ctx.createGain();

      o1.type = 'sine';
      o1.frequency.setValueAtTime(freq, t0);
      o2.type = 'sine';
      o2.frequency.setValueAtTime(freq * 2, t0);
      g2.gain.value = 0.22;

      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8);

      o1.connect(g);
      o2.connect(g2);
      g2.connect(g);
      g.connect(themeGain);

      o1.start(t0);
      o2.start(t0);
      o1.stop(t0 + 1.85);
      o2.stop(t0 + 1.85);
    };

    // Warm string chords: F#m -> Dmaj -> E -> F#m
    playPad([185.0, 220.0, 277.18], 0.0, 2.2, 0.09);
    playPad([146.83, 220.0, 293.66], 2.0, 2.0, 0.09);
    playPad([164.81, 246.94, 329.63], 3.8, 2.2, 0.09);

    // Traditional Sakura / Tsushima-inspired delicate Koto melody (F# - G# - A - C# - D - F#)
    const notes = [
      [369.99, 0.20, 0.17], // F#4
      [369.99, 0.65, 0.15], // F#4
      [440.00, 1.10, 0.18], // A4
      [369.99, 1.70, 0.15], // F#4
      [440.00, 2.15, 0.17], // A4
      [554.37, 2.65, 0.19], // C#5
      [493.88, 3.15, 0.16], // B4
      [440.00, 3.60, 0.17], // A4
      [369.99, 4.10, 0.18], // F#4
      [440.00, 4.60, 0.17], // A4
      [587.33, 5.05, 0.19], // D5
      [554.37, 5.45, 0.16], // C#5
    ];
    for (const [f, t, v] of notes) {
      playWarmKoto(f, t, v);
    }

    // Deep atmospheric Taiko pulse
    [0.15, 2.0, 3.85, 5.05].forEach((tOff) => {
      const id = setTimeout(() => {
        if (this.ctx && this.ctx.state === 'running') {
          this._playTaiko(54, 0.2);
        }
      }, tOff * 1000);
      this._loadingTimers.push(id);
    });
  }
}

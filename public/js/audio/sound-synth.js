// Original procedural Web Audio API sound effects (zero external assets, 100% original).
// Each sound runs ~2.5 - 3.5 seconds and respects master volume & mute state.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.8;
    this.muted = false;
    this.activeNodes = [];
    this.stopTimer = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  stopAll() {
    if (this.stopTimer) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    this.activeNodes.forEach((n) => {
      try {
        if (typeof n.stop === 'function') n.stop();
        if (typeof n.disconnect === 'function') n.disconnect();
      } catch {
        // already stopped
      }
    });
    this.activeNodes = [];
  }

  createNoiseBuffer(durationSec) {
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  play(soundId, onEnded) {
    const ctx = this.ensureContext();
    if (!ctx) {
      if (onEnded) onEnded();
      return 0;
    }
    this.stopAll();

    const durationSec = this._dispatch(soundId, ctx);
    this.stopTimer = setTimeout(() => {
      this.stopAll();
      if (onEnded) onEnded();
    }, durationSec * 1000);
    return durationSec;
  }

  _track(node) {
    this.activeNodes.push(node);
    return node;
  }

  _dispatch(id, ctx) {
    const now = ctx.currentTime;
    switch (id) {
      case 'coffee-machine': {
        // Low pump hum + pressurized steam hiss
        const hum = this._track(ctx.createOscillator());
        const humGain = this._track(ctx.createGain());
        hum.type = 'sawtooth';
        hum.frequency.setValueAtTime(110, now);
        humGain.gain.setValueAtTime(0.01, now);
        humGain.gain.linearRampToValueAtTime(0.14, now + 0.3);
        humGain.gain.setValueAtTime(0.14, now + 2.4);
        humGain.gain.linearRampToValueAtTime(0.001, now + 3.0);

        const lp = this._track(ctx.createBiquadFilter());
        lp.type = 'lowpass';
        lp.frequency.value = 280;
        hum.connect(lp).connect(humGain).connect(this.masterGain);
        hum.start(now);
        hum.stop(now + 3.0);

        const noise = this._track(ctx.createBufferSource());
        noise.buffer = this.createNoiseBuffer(3.0);
        const bp = this._track(ctx.createBiquadFilter());
        bp.type = 'bandpass';
        bp.frequency.value = 2400;
        bp.Q.value = 1.2;
        const nGain = this._track(ctx.createGain());
        nGain.gain.setValueAtTime(0.01, now);
        nGain.gain.linearRampToValueAtTime(0.12, now + 0.5);
        nGain.gain.linearRampToValueAtTime(0.001, now + 3.0);
        noise.connect(bp).connect(nGain).connect(this.masterGain);
        noise.start(now);
        return 3.0;
      }

      case 'milk-frothing': {
        // High-pitched steam wand hiss with LFO bubble modulation
        const noise = this._track(ctx.createBufferSource());
        noise.buffer = this.createNoiseBuffer(3.0);
        const hp = this._track(ctx.createBiquadFilter());
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(3200, now);
        hp.frequency.linearRampToValueAtTime(1800, now + 2.8);
        hp.Q.value = 2.0;

        const lfo = this._track(ctx.createOscillator());
        lfo.frequency.value = 14;
        const lfoGain = this._track(ctx.createGain());
        lfoGain.gain.value = 600;
        lfo.connect(lfoGain).connect(hp.frequency);

        const gain = this._track(ctx.createGain());
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.26, now + 0.2);
        gain.gain.setValueAtTime(0.22, now + 2.5);
        gain.gain.linearRampToValueAtTime(0.001, now + 3.0);

        noise.connect(hp).connect(gain).connect(this.masterGain);
        noise.start(now);
        lfo.start(now);
        lfo.stop(now + 3.0);
        return 3.0;
      }

      case 'cup-clinking': {
        // Crisp ceramic/glass resonant pings
        const hits = [0.1, 0.45, 0.95, 1.3, 1.95, 2.35];
        hits.forEach((t, idx) => {
          const osc = this._track(ctx.createOscillator());
          const osc2 = this._track(ctx.createOscillator());
          const gain = this._track(ctx.createGain());
          const base = idx % 2 === 0 ? 1950 : 2320;
          osc.type = 'sine';
          osc2.type = 'sine';
          osc.frequency.setValueAtTime(base, now + t);
          osc2.frequency.setValueAtTime(base * 1.51, now + t);
          gain.gain.setValueAtTime(0.001, now + t);
          gain.gain.linearRampToValueAtTime(0.24, now + t + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + t + 0.36);
          osc.connect(gain);
          osc2.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now + t);
          osc2.start(now + t);
          osc.stop(now + t + 0.4);
          osc2.stop(now + t + 0.4);
        });
        return 2.9;
      }

      case 'dog-barking': {
        // Percussive pitched woof bursts
        const barks = [0.15, 0.55, 1.35, 1.75, 2.25];
        barks.forEach((t) => {
          const osc = this._track(ctx.createOscillator());
          const gain = this._track(ctx.createGain());
          const filter = this._track(ctx.createBiquadFilter());
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(220, now + t);
          osc.frequency.exponentialRampToValueAtTime(115, now + t + 0.16);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(900, now + t);
          filter.frequency.exponentialRampToValueAtTime(300, now + t + 0.16);
          gain.gain.setValueAtTime(0.001, now + t);
          gain.gain.linearRampToValueAtTime(0.32, now + t + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.19);
          osc.connect(filter).connect(gain).connect(this.masterGain);
          osc.start(now + t);
          osc.stop(now + t + 0.21);
        });
        return 2.7;
      }

      case 'cat-meowing': {
        // Smooth gliding meow contours
        const meows = [0.2, 1.45];
        meows.forEach((t) => {
          const osc = this._track(ctx.createOscillator());
          const filter = this._track(ctx.createBiquadFilter());
          const gain = this._track(ctx.createGain());
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(480, now + t);
          osc.frequency.linearRampToValueAtTime(740, now + t + 0.28);
          osc.frequency.exponentialRampToValueAtTime(420, now + t + 0.85);
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(1100, now + t);
          filter.Q.value = 1.5;
          gain.gain.setValueAtTime(0.001, now + t);
          gain.gain.linearRampToValueAtTime(0.35, now + t + 0.15);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.9);
          osc.connect(filter).connect(gain).connect(this.masterGain);
          osc.start(now + t);
          osc.stop(now + t + 0.95);
        });
        return 2.7;
      }

      case 'bird-chirping': {
        // Fast high-pitched FM tweets
        const tweets = [0.15, 0.42, 0.95, 1.18, 1.45, 2.05, 2.28];
        tweets.forEach((t, i) => {
          const osc = this._track(ctx.createOscillator());
          const gain = this._track(ctx.createGain());
          const base = i % 2 === 0 ? 2400 : 2850;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base, now + t);
          osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + t + 0.06);
          osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + t + 0.13);
          gain.gain.setValueAtTime(0.001, now + t);
          gain.gain.linearRampToValueAtTime(0.22, now + t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.15);
          osc.connect(gain).connect(this.masterGain);
          osc.start(now + t);
          osc.stop(now + t + 0.16);
        });
        return 2.7;
      }

      case 'rain': {
        // Steady filtered noise rain patter
        const noise = this._track(ctx.createBufferSource());
        noise.buffer = this.createNoiseBuffer(3.2);
        const bp = this._track(ctx.createBiquadFilter());
        bp.type = 'bandpass';
        bp.frequency.value = 1400;
        bp.Q.value = 0.6;
        const gain = this._track(ctx.createGain());
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.4);
        gain.gain.setValueAtTime(0.22, now + 2.6);
        gain.gain.linearRampToValueAtTime(0.001, now + 3.2);
        noise.connect(bp).connect(gain).connect(this.masterGain);
        noise.start(now);
        return 3.2;
      }

      case 'thunder': {
        // Deep low-pass rumble with sharp crack attack
        const noise = this._track(ctx.createBufferSource());
        noise.buffer = this.createNoiseBuffer(3.4);
        const lp = this._track(ctx.createBiquadFilter());
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(950, now + 0.1);
        lp.frequency.exponentialRampToValueAtTime(110, now + 2.5);
        const gain = this._track(ctx.createGain());
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.55, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.002, now + 3.3);
        noise.connect(lp).connect(gain).connect(this.masterGain);
        noise.start(now);
        return 3.4;
      }

      case 'wind': {
        // Sweeping resonant bandpass howl
        const noise = this._track(ctx.createBufferSource());
        noise.buffer = this.createNoiseBuffer(3.3);
        const bp = this._track(ctx.createBiquadFilter());
        bp.type = 'bandpass';
        bp.Q.value = 5.0;
        bp.frequency.setValueAtTime(320, now);
        bp.frequency.linearRampToValueAtTime(860, now + 1.4);
        bp.frequency.linearRampToValueAtTime(360, now + 3.2);
        const gain = this._track(ctx.createGain());
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.32, now + 0.8);
        gain.gain.linearRampToValueAtTime(0.001, now + 3.3);
        noise.connect(bp).connect(gain).connect(this.masterGain);
        noise.start(now);
        return 3.3;
      }

      case 'doorbell': {
        // Classic two-tone ding-dong chime
        const notes = [
          { t: 0.15, freq: 659.25, dur: 0.9 },
          { t: 0.7, freq: 523.25, dur: 1.4 },
          { t: 1.65, freq: 659.25, dur: 0.6 },
          { t: 2.1, freq: 523.25, dur: 0.9 },
        ];
        notes.forEach(({ t, freq, dur }) => {
          const osc = this._track(ctx.createOscillator());
          const gain = this._track(ctx.createGain());
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + t);
          gain.gain.setValueAtTime(0.001, now + t);
          gain.gain.linearRampToValueAtTime(0.28, now + t + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + dur);
          osc.connect(gain).connect(this.masterGain);
          osc.start(now + t);
          osc.stop(now + t + dur + 0.05);
        });
        return 3.0;
      }

      case 'phone-ringing': {
        // Classic dual-tone phone ring bursts
        const rings = [0.1, 1.5];
        rings.forEach((t) => {
          const osc1 = this._track(ctx.createOscillator());
          const osc2 = this._track(ctx.createOscillator());
          const lfo = this._track(ctx.createOscillator());
          const lfoGain = this._track(ctx.createGain());
          const gain = this._track(ctx.createGain());

          osc1.frequency.value = 440;
          osc2.frequency.value = 480;
          lfo.frequency.value = 20;
          lfoGain.gain.value = 0.1;
          gain.gain.value = 0.15;

          lfo.connect(lfoGain).connect(gain.gain);
          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(this.masterGain);

          osc1.start(now + t);
          osc2.start(now + t);
          lfo.start(now + t);
          osc1.stop(now + t + 0.9);
          osc2.stop(now + t + 0.9);
          lfo.stop(now + t + 0.9);
        });
        return 2.6;
      }

      case 'ocean-waves': {
        const noise = this._track(ctx.createBufferSource());
        noise.buffer = this.createNoiseBuffer(3.4);
        const lp = this._track(ctx.createBiquadFilter());
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(300, now);
        lp.frequency.linearRampToValueAtTime(1100, now + 1.5);
        lp.frequency.linearRampToValueAtTime(260, now + 3.3);
        const gain = this._track(ctx.createGain());
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.32, now + 1.3);
        gain.gain.linearRampToValueAtTime(0.02, now + 3.4);
        noise.connect(lp).connect(gain).connect(this.masterGain);
        noise.start(now);
        return 3.4;
      }

      case 'cricket-chirping': {
        const chirps = [0.15, 0.75, 1.35, 1.95, 2.5];
        chirps.forEach((t) => {
          for (let p = 0; p < 3; p += 1) {
            const osc = this._track(ctx.createOscillator());
            const gain = this._track(ctx.createGain());
            osc.type = 'sine';
            osc.frequency.value = 4200;
            const start = now + t + p * 0.055;
            gain.gain.setValueAtTime(0.001, start);
            gain.gain.linearRampToValueAtTime(0.18, start + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.04);
            osc.connect(gain).connect(this.masterGain);
            osc.start(start);
            osc.stop(start + 0.045);
          }
        });
        return 2.9;
      }

      case 'frog-croaking': {
        const croaks = [0.2, 1.25, 2.15];
        croaks.forEach((t) => {
          const osc = this._track(ctx.createOscillator());
          const bp = this._track(ctx.createBiquadFilter());
          const gain = this._track(ctx.createGain());
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(115, now + t);
          osc.frequency.linearRampToValueAtTime(175, now + t + 0.18);
          bp.type = 'bandpass';
          bp.frequency.value = 480;
          bp.Q.value = 3;
          gain.gain.setValueAtTime(0.001, now + t);
          gain.gain.linearRampToValueAtTime(0.32, now + t + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.28);
          osc.connect(bp).connect(gain).connect(this.masterGain);
          osc.start(now + t);
          osc.stop(now + t + 0.3);
        });
        return 2.7;
      }

      case 'clock-ticking': {
        const ticks = [0.1, 0.6, 1.1, 1.6, 2.1, 2.6];
        ticks.forEach((t, i) => {
          const noise = this._track(ctx.createBufferSource());
          noise.buffer = this.createNoiseBuffer(0.03);
          const bp = this._track(ctx.createBiquadFilter());
          bp.type = 'bandpass';
          bp.frequency.value = i % 2 === 0 ? 2200 : 1650;
          bp.Q.value = 4;
          const gain = this._track(ctx.createGain());
          gain.gain.setValueAtTime(0.35, now + t);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.025);
          noise.connect(bp).connect(gain).connect(this.masterGain);
          noise.start(now + t);
        });
        return 2.8;
      }

      case 'microwave-ding': {
        const hum = this._track(ctx.createOscillator());
        const hGain = this._track(ctx.createGain());
        hum.type = 'sine';
        hum.frequency.value = 120;
        hGain.gain.setValueAtTime(0.08, now);
        hGain.gain.setValueAtTime(0.08, now + 1.4);
        hGain.gain.linearRampToValueAtTime(0.001, now + 1.5);
        hum.connect(hGain).connect(this.masterGain);
        hum.start(now);
        hum.stop(now + 1.55);

        const bell = this._track(ctx.createOscillator());
        const bGain = this._track(ctx.createGain());
        bell.type = 'sine';
        bell.frequency.value = 1567.98; // G6
        bGain.gain.setValueAtTime(0.001, now + 1.55);
        bGain.gain.linearRampToValueAtTime(0.32, now + 1.57);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 2.85);
        bell.connect(bGain).connect(this.masterGain);
        bell.start(now + 1.55);
        bell.stop(now + 2.9);
        return 2.9;
      }

      case 'sizzling-pan': {
        const noise = this._track(ctx.createBufferSource());
        noise.buffer = this.createNoiseBuffer(3.0);
        const hp = this._track(ctx.createBiquadFilter());
        hp.type = 'highpass';
        hp.frequency.value = 3200;
        const gain = this._track(ctx.createGain());
        gain.gain.setValueAtTime(0.02, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.3);
        gain.gain.setValueAtTime(0.22, now + 2.6);
        gain.gain.linearRampToValueAtTime(0.001, now + 3.0);
        noise.connect(hp).connect(gain).connect(this.masterGain);
        noise.start(now);
        return 3.0;
      }

      case 'police-siren': {
        const osc = this._track(ctx.createOscillator());
        const gain = this._track(ctx.createGain());
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.linearRampToValueAtTime(1180, now + 0.7);
        osc.frequency.linearRampToValueAtTime(620, now + 1.4);
        osc.frequency.linearRampToValueAtTime(1180, now + 2.1);
        osc.frequency.linearRampToValueAtTime(620, now + 2.8);
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.15);
        gain.gain.setValueAtTime(0.2, now + 2.6);
        gain.gain.linearRampToValueAtTime(0.001, now + 2.85);
        osc.connect(gain).connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 2.9);
        return 2.9;
      }

      case 'heartbeat': {
        const beats = [0.2, 0.42, 1.1, 1.32, 2.0, 2.22];
        beats.forEach((t, idx) => {
          const osc = this._track(ctx.createOscillator());
          const gain = this._track(ctx.createGain());
          osc.type = 'sine';
          osc.frequency.setValueAtTime(idx % 2 === 0 ? 75 : 65, now + t);
          osc.frequency.exponentialRampToValueAtTime(35, now + t + 0.16);
          gain.gain.setValueAtTime(0.001, now + t);
          gain.gain.linearRampToValueAtTime(0.45, now + t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.18);
          osc.connect(gain).connect(this.masterGain);
          osc.start(now + t);
          osc.stop(now + t + 0.2);
        });
        return 2.6;
      }

      case 'keyboard-typing':
      default: {
        // Rapid mechanical key click-clacks
        const clicks = [0.1, 0.24, 0.36, 0.52, 0.63, 0.78, 0.92, 1.15, 1.28, 1.42, 1.58, 1.72, 1.9, 2.15, 2.3, 2.48];
        clicks.forEach((t, idx) => {
          const noise = this._track(ctx.createBufferSource());
          noise.buffer = this.createNoiseBuffer(0.045);
          const hp = this._track(ctx.createBiquadFilter());
          hp.type = 'bandpass';
          hp.frequency.value = idx % 5 === 0 ? 1100 : 2800 + (idx % 3) * 450;
          hp.Q.value = 2.0;
          const gain = this._track(ctx.createGain());
          gain.gain.setValueAtTime(0.32, now + t);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.04);
          noise.connect(hp).connect(gain).connect(this.masterGain);
          noise.start(now + t);
        });
        return 2.7;
      }
    }
  }
}

export const soundEngine = new SoundEngine();

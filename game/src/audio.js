// Synthesised sound: every effect is built from oscillators and noise in
// code, so the game ships no audio files and makes no network request.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Browsers only allow audio after a user gesture; call this on any input.
  ensure() {
    if (!this.ctx) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  _tone(freq, durSec, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + durSec);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + durSec);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + durSec + 0.02);
  }

  _noise(durSec, gain, lowpassHz) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * durSec));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpassHz;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + durSec);
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t0);
  }

  // A boot hitting the ball: short low thump.
  kick(power = 1) {
    this._tone(150, 0.09, 'sine', 0.35 * power, 60);
    this._noise(0.05, 0.12, 900);
  }

  pass() {
    this._tone(220, 0.07, 'triangle', 0.18, 140);
  }

  // The referee's whistle: two blasts, higher for full time.
  whistle(long = false) {
    this._tone(2350, long ? 0.55 : 0.22, 'square', 0.07);
    if (long) {
      setTimeout(() => this._tone(2350, 0.55, 'square', 0.07), 650);
      setTimeout(() => this._tone(2350, 0.9, 'square', 0.08), 1350);
    }
  }

  // The crowd rising: filtered noise that swells, then settles.
  cheer(big = false) {
    this._noise(big ? 2.2 : 1.1, big ? 0.5 : 0.28, 1400);
    this._tone(520, 0.5, 'sine', 0.05, 780);
  }

  // A low goal horn over the cheer.
  horn() {
    this._tone(196, 0.9, 'sawtooth', 0.12, 185);
    this._tone(147, 0.9, 'sawtooth', 0.1, 140);
  }

  // A soft bounce off the post or the boards.
  bounce() {
    this._tone(320, 0.06, 'sine', 0.12, 180);
  }

  click() {
    this._tone(880, 0.05, 'triangle', 0.1);
  }
}

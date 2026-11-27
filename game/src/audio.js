// Gobble Dash — all sound is synthesized with WebAudio; there are no
// audio files. A tiny note scheduler plays a cheerful harvest loop while
// short oscillator blips cover the effects: gobbles, flaps, corn chimes,
// thuds, the farmer's whistle, and the stings for caught and escaped.

const MUSIC_BPM = 132;
const BASS_LINE = [110, 0, 110, 0, 130.81, 0, 110, 0, 98, 0, 98, 0, 146.83, 0, 164.81, 0];
const LEAD_LINE = [440, 0, 523.25, 659.25, 0, 523.25, 440, 0, 392, 0, 440, 493.88, 523.25, 0, 0, 0];

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.step = 0;
    this.nextNoteTime = 0;
  }

  // Browsers only allow audio after a gesture; call this from any input.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, { type = 'square', dur = 0.12, vol = 0.2, slide = 0, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.15, vol = 0.2, delay = 0, low = 400 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  jump() {
    this.tone(300, { type: 'square', dur: 0.14, vol: 0.12, slide: 320 });
  }

  flap() {
    this.noise({ dur: 0.1, vol: 0.1, low: 900 });
    this.tone(520, { type: 'triangle', dur: 0.1, vol: 0.08, slide: 160 });
  }

  gobble() {
    // A wobbly little warble: five fast descending chirps.
    for (let i = 0; i < 5; i++) {
      this.tone(700 - i * 60, { type: 'sawtooth', dur: 0.07, vol: 0.07, slide: -260, delay: i * 0.055 });
    }
  }

  corn(golden) {
    this.tone(golden ? 880 : 660, { type: 'sine', dur: 0.09, vol: 0.16 });
    this.tone(golden ? 1320 : 990, { type: 'sine', dur: 0.14, vol: 0.14, delay: 0.06 });
    if (golden) this.tone(1760, { type: 'sine', dur: 0.2, vol: 0.1, delay: 0.12 });
  }

  nearMiss() {
    this.noise({ dur: 0.08, vol: 0.06, low: 2400 });
  }

  hit() {
    this.tone(140, { type: 'sawtooth', dur: 0.22, vol: 0.2, slide: -70 });
    this.noise({ dur: 0.18, vol: 0.22, low: 500 });
  }

  knifeThrow() {
    this.noise({ dur: 0.16, vol: 0.07, low: 3200 });
    this.tone(1200, { type: 'sine', dur: 0.16, vol: 0.04, slide: -700 });
  }

  farmerWhistle() {
    this.tone(1560, { type: 'sine', dur: 0.12, vol: 0.08, slide: 240 });
    this.tone(1800, { type: 'sine', dur: 0.16, vol: 0.08, delay: 0.13 });
  }

  caughtSting() {
    const notes = [392, 370, 349, 311];
    notes.forEach((f, i) => this.tone(f, { type: 'triangle', dur: 0.24, vol: 0.16, delay: i * 0.17 }));
    this.noise({ dur: 0.5, vol: 0.06, low: 300, delay: 0.1 });
  }

  escapeFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone(f, { type: 'square', dur: 0.16, vol: 0.1, delay: i * 0.11 }));
    this.gobble();
  }

  stageJingle() {
    this.tone(587.33, { type: 'square', dur: 0.1, vol: 0.09 });
    this.tone(880, { type: 'square', dur: 0.16, vol: 0.09, delay: 0.09 });
  }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.step = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    const stepDur = 60 / MUSIC_BPM / 2; // eighth notes
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx) return;
      while (this.nextNoteTime < this.ctx.currentTime + 0.12) {
        this.playStep(this.step, this.nextNoteTime, stepDur);
        this.nextNoteTime += stepDur;
        this.step = (this.step + 1) % 16;
      }
    }, 40);
  }

  playStep(step, t0, stepDur) {
    if (this.muted) return;
    const bass = BASS_LINE[step];
    if (bass) this.scheduledTone(bass, t0, 'triangle', stepDur * 0.95, 0.1);
    const lead = LEAD_LINE[step];
    if (lead) this.scheduledTone(lead, t0, 'square', stepDur * 0.8, 0.035);
    if (step % 4 === 2) this.scheduledNoise(t0, 0.03, 0.02, 6000);
  }

  scheduledTone(freq, t0, type, dur, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  scheduledNoise(t0, dur, vol, high) {
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = high;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  stopMusic() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}

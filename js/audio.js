// Audio Engine for Estenopo (Web Audio API)
// Efectos suaves; falla en silencio si el navegador no soporta AudioContext.
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.darkroomOsc = null;
    this.darkroomGain = null;
    this.darkroomLfo = null;
  }

  init() {
    if (this.initialized) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.initialized = true;
    } catch (_) {
      this.ctx = null;
      this.initialized = false;
    }
  }

  async resume() {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch (_) { /* noop */ }
    }
  }

  _ready() {
    if (!this.initialized) this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return true;
  }

  playTapePeel() {
    if (!this._ready()) return;
    const duration = 0.35;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2500, this.ctx.currentTime + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.35, this.ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
    noise.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
    noise.start(); noise.stop(this.ctx.currentTime + duration);
    this.playCanResonance(140, 0.08, 0.12);
  }

  playTapeStick() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.1);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.45, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.15);
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.05);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource(); noise.buffer = buffer;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.25, t);
    nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    noise.connect(nGain); nGain.connect(this.ctx.destination);
    noise.start(t); noise.stop(t + 0.05);
  }

  playCanResonance(freq = 420, decay = 0.35, vol = 0.2) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.7, t + decay);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + decay);
  }

  playCookTick(pitchMultiplier = 1.0) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(900 * pitchMultiplier, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.04);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.035, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.04);
  }

  playTraySlosh() {
    if (!this._ready()) return;
    const duration = 0.75;
    const t = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource(); noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, t);
    filter.frequency.linearRampToValueAtTime(650, t + duration * 0.4);
    filter.frequency.linearRampToValueAtTime(220, t + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.28, t + duration * 0.3);
    gain.gain.linearRampToValueAtTime(0.0001, t + duration);
    noise.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
    noise.start(t); noise.stop(t + duration);
    this.playCanResonance(220, 0.12, 0.15);
  }

  playPinSnap() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, t);
    osc.frequency.exponentialRampToValueAtTime(1200, t + 0.08);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.2);
  }

  startDarkroomAmbient() {
    if (!this._ready() || this.darkroomOsc) return;
    const t = this.ctx.currentTime;
    this.darkroomGain = this.ctx.createGain();
    this.darkroomGain.gain.setValueAtTime(0.0001, t);
    this.darkroomGain.gain.linearRampToValueAtTime(0.025, t + 1.2);
    this.darkroomGain.connect(this.ctx.destination);
    this.darkroomOsc = this.ctx.createOscillator();
    this.darkroomOsc.type = 'sine';
    this.darkroomOsc.frequency.setValueAtTime(58, t);
    this.darkroomLfo = this.ctx.createOscillator();
    this.darkroomLfo.type = 'sine';
    this.darkroomLfo.frequency.setValueAtTime(0.25, t);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(4, t);
    this.darkroomLfo.connect(lfoGain);
    lfoGain.connect(this.darkroomOsc.frequency);
    this.darkroomOsc.connect(this.darkroomGain);
    this.darkroomOsc.start(t);
    this.darkroomLfo.start(t);
  }

  stopDarkroomAmbient() {
    if (!this._ready() || !this.darkroomOsc || !this.darkroomGain) return;
    const t = this.ctx.currentTime;
    this.darkroomGain.gain.cancelScheduledValues(t);
    this.darkroomGain.gain.setValueAtTime(this.darkroomGain.gain.value || 0.02, t);
    this.darkroomGain.gain.linearRampToValueAtTime(0.0001, t + 0.7);
    const osc = this.darkroomOsc; const lfo = this.darkroomLfo;
    setTimeout(() => {
      try { osc.stop(); lfo.stop(); osc.disconnect(); lfo.disconnect(); } catch (_) {}
    }, 800);
    this.darkroomOsc = null; this.darkroomGain = null; this.darkroomLfo = null;
  }
}

window.fotolataAudio = new AudioEngine();

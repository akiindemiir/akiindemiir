import { storage } from './util.js';

/** Tüm sesler Web Audio ile üretilir; dışarıdan ses dosyası yüklenmez. */
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = storage.get('ebk-muted', '0') === '1';
    this.last = {};
    this.heart = 0;
    this.heli = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      this.ctx = null;
      return;
    }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(c.destination);
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.wind = this.loopNoise('bandpass', 500, 0.7);
  }

  loopNoise(type, freq, q) {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.value = 0;
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start();
    return { src, f, g };
  }

  setMuted(m) {
    this.muted = m;
    storage.set('ebk-muted', m ? '1' : '0');
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  update(game, dt) {
    if (!this.ctx || !this.wind) return;
    const t = this.ctx.currentTime;
    const S = game.storm;
    const target = game.mode === 'play' || game.mode === 'cut' ? 0.04 + 0.32 * S.intensity + 0.22 * S.gust : 0;
    this.wind.g.gain.setTargetAtTime(target, t, 0.3);
    this.wind.f.frequency.setTargetAtTime(380 + 700 * S.gust + 200 * S.intensity, t, 0.3);
    if (game.mode === 'play' && game.P.hp < 30) {
      this.heart -= dt;
      if (this.heart <= 0) {
        this.heart = 0.85;
        this.tone(55, 0.12, 'sine', 0.35, 40);
        setTimeout(() => this.tone(50, 0.1, 'sine', 0.25, 38), 160);
      }
    }
  }

  silence() {
    if (this.wind && this.ctx) this.wind.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    this.stopHeli();
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    const c = this.ctx;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  }

  burst(dur, type, freq, vol, q = 1, freqTo = null, delay = 0, attack = 0.005) {
    const c = this.ctx;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const gap = { step: 0.08, stepIce: 0.08, stepDeep: 0.08, dig: 0.05, radio: 0.3 }[name] || 0.03;
    if (this.last[name] && now - this.last[name] < gap) return;
    this.last[name] = now;
    switch (name) {
      case 'step': this.burst(0.07, 'highpass', 1800, 0.05, 0.7); break;
      case 'stepDeep': this.burst(0.12, 'lowpass', 900, 0.08, 0.7); break;
      case 'stepIce': this.burst(0.05, 'highpass', 4000, 0.05, 2); break;
      case 'pickup': this.tone(660, 0.1, 'triangle', 0.18); this.tone(990, 0.14, 'triangle', 0.16, null, 0.08); break;
      case 'crate': this.burst(0.15, 'lowpass', 600, 0.2); this.tone(520, 0.1, 'triangle', 0.15, null, 0.1); this.tone(780, 0.16, 'triangle', 0.15, null, 0.2); break;
      case 'checkpoint': [523, 659, 784].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.16, null, i * 0.1)); break;
      case 'hurt': this.tone(220, 0.25, 'square', 0.12, 90); this.burst(0.15, 'lowpass', 500, 0.2); break;
      case 'howl': {
        const o = this.tone(420, 1.8, 'sine', 0.12, 520);
        o.frequency.setValueAtTime(420, now);
        o.frequency.linearRampToValueAtTime(700, now + 0.6);
        o.frequency.linearRampToValueAtTime(560, now + 1.7);
        this.tone(380, 1.6, 'sine', 0.06, 600, 0.4);
        break;
      }
      case 'snarl': this.burst(0.35, 'bandpass', 300, 0.25, 3); break;
      case 'yelp': this.tone(900, 0.15, 'sawtooth', 0.08, 500); break;
      case 'growl': this.tone(70, 0.9, 'sawtooth', 0.14, 55); this.burst(0.9, 'lowpass', 260, 0.2, 2); break;
      case 'roar': this.tone(110, 0.7, 'sawtooth', 0.2, 60); this.burst(0.7, 'bandpass', 400, 0.35, 1.5, 150); break;
      case 'bonk': this.tone(160, 0.2, 'square', 0.18, 60); this.burst(0.2, 'lowpass', 300, 0.3); break;
      case 'rumble': this.burst(3.4, 'lowpass', 140, 0.6, 0.8, 220, 0, 1.6); break;
      case 'avalancheHit': this.burst(2.4, 'lowpass', 260, 0.7, 0.6, 90, 0, 0.05); break;
      case 'crack': this.burst(0.08, 'highpass', 2500, 0.3, 4); this.burst(0.08, 'highpass', 2000, 0.25, 4, null, 0.12); break;
      case 'collapse': this.burst(0.6, 'lowpass', 700, 0.4, 1, 120); break;
      case 'fall': this.tone(700, 0.9, 'sine', 0.14, 120); break;
      case 'thud': this.tone(90, 0.2, 'sine', 0.3, 50); this.burst(0.2, 'lowpass', 400, 0.2); break;
      case 'dig': this.burst(0.06, 'bandpass', 1200, 0.12, 2); break;
      case 'free': this.tone(400, 0.12, 'triangle', 0.15, 700); break;
      case 'eat': for (let i = 0; i < 3; i++) this.burst(0.05, 'bandpass', 1500, 0.12, 3, null, i * 0.09); break;
      case 'drink': for (let i = 0; i < 3; i++) this.tone(300 + i * 40, 0.09, 'sine', 0.12, 200, i * 0.12); break;
      case 'flare': this.burst(0.15, 'highpass', 1500, 0.3); this.burst(1.6, 'bandpass', 3000, 0.08, 0.5, null, 0.1); break;
      case 'heal': this.tone(440, 0.2, 'sine', 0.15, 660); break;
      case 'throw': this.burst(0.2, 'bandpass', 800, 0.15, 1, 300); break;
      case 'lose': this.tone(330, 0.18, 'triangle', 0.15, 160); break;
      case 'radio': this.tone(1350, 0.05, 'square', 0.05); this.tone(1350, 0.05, 'square', 0.05, null, 0.09); this.burst(0.25, 'bandpass', 2500, 0.05, 1, null, 0.18); break;
      case 'gust': this.burst(2.2, 'bandpass', 600, 0.25, 0.8, 1400, 0, 0.8); break;
      case 'deny': this.tone(180, 0.12, 'square', 0.08); break;
      case 'reach': [392, 523, 659].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.15, null, i * 0.12)); break;
      case 'blanket': this.burst(0.5, 'highpass', 3500, 0.08, 0.5); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.16, null, i * 0.15)); break;
      case 'fail': [392, 330, 262].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.15, null, i * 0.22)); break;
      case 'ui': this.tone(700, 0.06, 'triangle', 0.1); break;
      default: break;
    }
  }

  startHeli() {
    if (!this.ctx || this.heli) return;
    const c = this.ctx;
    const h = this.loopNoise('lowpass', 300, 1);
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 14;
    lg.gain.value = 0.18;
    lfo.connect(lg);
    lg.connect(h.g.gain);
    lfo.start();
    h.g.gain.setTargetAtTime(this.muted ? 0 : 0.22, c.currentTime, 1.5);
    this.heli = { ...h, lfo };
  }

  stopHeli() {
    if (!this.heli) return;
    const h = this.heli;
    this.heli = null;
    const t = this.ctx.currentTime;
    h.g.gain.cancelScheduledValues(t);
    h.g.gain.setTargetAtTime(0, t, 0.3);
    setTimeout(() => {
      try {
        h.src.stop();
        h.lfo.stop();
      } catch {
        /* zaten durmuş */
      }
    }, 1500);
  }
}

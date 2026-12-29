// Procedural sound: granite rumble, broom swish, stone clack,
// crowd murmur and a small rink organ. No audio files, all WebAudio.
export class RinkAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.rumbleGain = null;
    this.rumbleFilter = null;
    this.sweepGain = null;
    this.crowdGain = null;
    this.musicTimer = 0;
    this.chordStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.85;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp);
    comp.connect(this.ctx.destination);
    this.buildRumble();
    this.buildSweep();
    this.buildCrowd();
    return true;
  }

  noiseBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, rate * seconds, rate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      // Pinkish noise: granite and crowd both live down low.
      last = last * 0.72 + white * 0.28;
      data[i] = last * 2.4;
    }
    return buffer;
  }

  buildRumble() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(3);
    src.loop = true;
    this.rumbleFilter = this.ctx.createBiquadFilter();
    this.rumbleFilter.type = "lowpass";
    this.rumbleFilter.frequency.value = 240;
    this.rumbleGain = this.ctx.createGain();
    this.rumbleGain.gain.value = 0;
    src.connect(this.rumbleFilter);
    this.rumbleFilter.connect(this.rumbleGain);
    this.rumbleGain.connect(this.master);
    src.start();
  }

  buildSweep() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(2);
    src.loop = true;
    src.playbackRate.value = 1.7;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2600;
    filter.Q.value = 0.7;
    this.sweepGain = this.ctx.createGain();
    this.sweepGain.gain.value = 0;
    src.connect(filter);
    filter.connect(this.sweepGain);
    this.sweepGain.connect(this.master);
    src.start();
  }

  buildCrowd() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(4);
    src.loop = true;
    src.playbackRate.value = 0.6;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 620;
    filter.Q.value = 0.4;
    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.value = 0.012;
    src.connect(filter);
    filter.connect(this.crowdGain);
    this.crowdGain.connect(this.master);
    src.start();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) {
      this.master.gain.linearRampToValueAtTime(
        muted ? 0 : 0.85, this.ctx.currentTime + 0.15,
      );
    }
  }

  // Called every frame with the thrown stone's speed (0 when still).
  updateStone(speed, sweeping, grooveStrength) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rumble = Math.min(0.34, speed / 1500);
    this.rumbleGain.gain.setTargetAtTime(rumble, t, 0.09);
    this.rumbleFilter.frequency.setTargetAtTime(
      160 + speed * 0.9 + grooveStrength * 260, t, 0.12,
    );
    const swish = sweeping && speed > 20 ? 0.11 : 0;
    this.sweepGain.gain.setTargetAtTime(swish, t, 0.05);
  }

  tone(freq, dur, type, gain, when, glideTo) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime + (when || 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain || 0.12, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  clack(power) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    // Granite: a short bright knock over a low body thump.
    this.tone(1900 + power * 900, 0.09, "triangle", 0.1 + power * 0.2);
    this.tone(240 + power * 120, 0.16, "sine", 0.12 + power * 0.22);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.12);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 3200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16 * power + 0.03, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    this.crowdSwell(0.25 + power * 0.5);
  }

  crowdSwell(amount) {
    if (!this.ctx || !this.crowdGain) return;
    const t = this.ctx.currentTime;
    this.crowdGain.gain.cancelScheduledValues(t);
    this.crowdGain.gain.setTargetAtTime(0.012 + amount * 0.09, t, 0.12);
    this.crowdGain.gain.setTargetAtTime(0.012, t + 0.7, 0.9);
  }

  release() {
    this.tone(320, 0.22, "sine", 0.06, 0, 180);
  }

  grooveCatch() {
    // A soft rail hum as the stone falls into an old groove.
    this.tone(520, 0.5, "sine", 0.05, 0, 780);
    this.tone(1040, 0.4, "triangle", 0.03, 0.05, 1320);
  }

  buttonChime() {
    [880, 1174, 1568].forEach((f, i) => {
      this.tone(f, 0.55, "sine", 0.09, i * 0.09);
    });
    this.crowdSwell(1);
  }

  scoreSting(points, ours) {
    const base = ours ? [523, 659, 784, 1046] : [392, 370, 330, 262];
    base.slice(0, 2 + Math.min(2, points)).forEach((f, i) => {
      this.tone(f, 0.5, "triangle", 0.11, i * 0.13);
    });
    this.crowdSwell(ours ? 0.9 : 0.4);
  }

  blankSting() {
    this.tone(440, 0.4, "sine", 0.07);
    this.tone(440, 0.4, "sine", 0.07, 0.28);
  }

  uiClick() {
    this.tone(740, 0.07, "triangle", 0.06);
  }

  uiHover() {
    this.tone(980, 0.04, "sine", 0.02);
  }

  throwWhoosh() {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.7);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(500, t);
    filter.frequency.exponentialRampToValueAtTime(2400, t + 0.35);
    filter.frequency.exponentialRampToValueAtTime(700, t + 0.65);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.15);
    g.gain.linearRampToValueAtTime(0, t + 0.65);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  fanfare() {
    [392, 523, 659, 784, 1046, 1318].forEach((f, i) => {
      this.tone(f, 0.8, "triangle", 0.12, i * 0.16);
      this.tone(f / 2, 0.8, "sine", 0.07, i * 0.16);
    });
    this.crowdSwell(1.4);
  }

  defeat() {
    [523, 494, 440, 392].forEach((f, i) => {
      this.tone(f, 0.7, "triangle", 0.1, i * 0.22);
    });
  }

  // Gentle rink-organ chords under menus; call with frame dt.
  updateMusic(dt, active) {
    if (!this.ctx || !active) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 3.4;
    const chords = [
      [262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294],
    ];
    const chord = chords[this.chordStep % chords.length];
    this.chordStep++;
    for (const f of chord) {
      this.tone(f, 3.6, "triangle", 0.022);
      this.tone(f * 2, 3.2, "sine", 0.008);
    }
  }
}

// Audio worklets for the GM's NPC voice (runs on the audio thread).

// Pitch shifter: two read heads sweep through a short delay line at a speed
// set by `ratio` (0.5 = an octave down, 2 = an octave up) and cross-fade so the
// jumps back are not heard. Cheap, low latency, a little grainy, which suits
// mutants and machines well.
class PitchShift extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'ratio', defaultValue: 1, minValue: 0.25, maxValue: 4, automationRate: 'k-rate' }];
  }
  constructor() {
    super();
    this.size = 16384;
    this.buf = new Float32Array(this.size);
    this.w = 0;
    this.phase = 0;
    this.win = Math.round(sampleRate * 0.06);
  }
  read(d) {
    const pos = this.w - d;
    const i = Math.floor(pos);
    const f = pos - i;
    const m = this.size - 1;
    const a = this.buf[(i + this.size) & m], b = this.buf[(i + 1 + this.size) & m];
    return a + (b - a) * f;
  }
  process(inputs, outputs, params) {
    const input = inputs[0][0], out = outputs[0][0];
    if (!out) return true;
    const ratio = params.ratio[0];
    const step = (1 - ratio) / this.win;
    const m = this.size - 1;
    for (let n = 0; n < out.length; n++) {
      this.buf[this.w & m] = input ? input[n] : 0;
      if (ratio === 1) { out[n] = input ? input[n] : 0; this.w++; continue; }
      this.phase += step;
      this.phase -= Math.floor(this.phase);
      const p2 = (this.phase + 0.5) % 1;
      const g1 = Math.sin(Math.PI * this.phase), g2 = Math.sin(Math.PI * p2);
      out[n] = this.read(1 + this.phase * this.win) * g1 * g1 + this.read(1 + p2 * this.win) * g2 * g2;
      this.w++;
    }
    for (let c = 1; c < outputs[0].length; c++) outputs[0][c].set(out);
    return true;
  }
}
registerProcessor('pitch-shift', PitchShift);

// Hands the finished voice to the page in blocks, for the server relay that is
// used when a player's browser cannot get a direct link.
class PcmTap extends AudioWorkletProcessor {
  constructor() {
    super();
    this.on = false;
    this.port.onmessage = (e) => (this.on = !!e.data);
  }
  process(inputs) {
    const ch = inputs[0][0];
    if (this.on && ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor('pcm-tap', PcmTap);

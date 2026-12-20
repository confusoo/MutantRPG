// Audio worklets for the GM's NPC voice (runs on the audio thread).

// Pitch shifter: two read heads sweep through a short delay line at a speed
// set by `ratio` (0.5 = an octave down, 2 = an octave up) and cross-fade so the
// jumps back are not heard. Cheap, low latency, a little grainy, which suits
// mutants and machines well.
class VoiceEffect extends AudioWorkletProcessor {
  constructor() {
    super();
    this.port.onmessage = () => { this.stopped = true; };
  }
}

class PitchShift extends VoiceEffect {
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
    if (this.stopped) return false;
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
    this.port.onmessage = (e) => {
      this.stopped = e.data === 'stop';
      this.on = e.data === true;
    };
  }
  process(inputs) {
    if (this.stopped) return false;
    const ch = inputs[0][0];
    if (this.on && ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor('pcm-tap', PcmTap);

// Shift the spectral envelope without moving the harmonics. At 48 kHz each
// frame covers 21 ms. Reuse all buffers on the real-time thread.
const N = 1024, HOP = N / 4, HALF = N / 2;
const windowFn = new Float32Array(N);
const cos = new Float32Array(HALF), sin = new Float32Array(HALF);
const reverse = new Uint16Array(N);
for (let i = 0; i < N; i++) {
  windowFn[i] = Math.sin(Math.PI * i / N);
  reverse[i] = (reverse[i >> 1] >> 1) | ((i & 1) * HALF);
  if (i < HALF) {
    cos[i] = Math.cos(2 * Math.PI * i / N);
    sin[i] = Math.sin(2 * Math.PI * i / N);
  }
}

function fft(real, imag, inverse) {
  for (let i = 0; i < N; i++) {
    const j = reverse[i];
    if (i >= j) continue;
    const r = real[i], m = imag[i];
    real[i] = real[j]; imag[i] = imag[j];
    real[j] = r; imag[j] = m;
  }
  for (let size = 2; size <= N; size *= 2) {
    const half = size / 2;
    for (let start = 0; start < N; start += size) {
      for (let i = start, k = 0; i < start + half; i++, k += N / size) {
        const j = i + half, c = cos[k], s = inverse ? sin[k] : -sin[k];
        const r = real[j] * c - imag[j] * s, m = real[j] * s + imag[j] * c;
        real[j] = real[i] - r; imag[j] = imag[i] - m;
        real[i] += r; imag[i] += m;
      }
    }
  }
}

class Timbre extends VoiceEffect {
  static get parameterDescriptors() {
    return ['shift', 'air', 'rasp', 'hiss'].map(name => ({ name, automationRate:'k-rate' }));
  }
  input = new Float32Array(N);
  output = new Float32Array(N);
  real = new Float32Array(N);
  imag = new Float32Array(N);
  envelope = new Float32Array(HALF + 1);
  pos = 0;
  level = 0;
  phase = 0;
  previous = 0;

  frame(ratio) {
    const { real, imag, envelope } = this;
    for (let i = 0; i < N; i++) real[i] = this.input[(this.pos + i) % N] * windowFn[i];
    imag.fill(0);
    fft(real, imag, false);
    // Smooth over individual harmonics with a two-sided exponential filter.
    let avg = 0;
    for (let i = 0; i <= HALF; i++) {
      avg += .24 * (Math.sqrt(real[i] ** 2 + imag[i] ** 2) - avg);
      envelope[i] = avg;
    }
    for (let i = HALF - 1; i >= 0; i--) envelope[i] += .76 * (envelope[i + 1] - envelope[i]);
    for (let i = 1; i < HALF; i++) {
      const index = Math.min(HALF - 1, i / ratio), j = Math.floor(index);
      const target = envelope[j] + (index - j) * (envelope[j + 1] - envelope[j]);
      const g = Math.max(.18, Math.min(5, (target + .001) / (envelope[i] + .001)));
      real[i] *= g; imag[i] *= g;
      real[N - i] = real[i]; imag[N - i] = -imag[i];
    }
    fft(real, imag, true);
    // Four overlapping squared sine windows sum to two.
    for (let i = 0; i < N; i++) this.output[(this.pos + i) % N] += real[i] * windowFn[i] / (2 * N);
  }

  process(inputs, outputs, p) {
    if (this.stopped) return false;
    const input = inputs[0][0], out = outputs[0][0];
    const ratio = p.shift[0], air = p.air[0], rasp = p.rasp[0];
    for (let i = 0; i < out.length; i++) {
      const x = input ? input[i] : 0;
      this.input[this.pos] = x;
      let y = this.output[this.pos];
      this.output[this.pos] = 0;
      this.pos = (this.pos + 1) % N;
      if (this.pos % HOP === 0) this.frame(ratio);
      this.level = Math.max(Math.abs(y), this.level * .998);
      const noise = Math.random() * 2 - 1;
      this.phase = (this.phase + (31 + noise * 26) / sampleRate) % 1;
      y *= 1 + rasp * (.72 * Math.sin(this.phase * 2 * Math.PI) + .28 * noise);
      out[i] = y * (1 - .78 * air) + (noise - this.previous) * this.level * air * .25 + noise * p.hiss[0];
      this.previous = noise;
    }
    return true;
  }
}
registerProcessor('voice-timbre', Timbre);

// Voice effects: anyone (players and GM) holds a button (or V) and talks; the
// browser changes the voice and sends it to the other players' browsers. The
// group's own call keeps going as usual. Audio goes peer to peer (WebRTC); if a
// link cannot be made, the server relays it (a bit more delay). See voice.js.

const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
const RELAY_RATE = 16000;

import { PRESETS } from './voice-presets.js';
import { createStudio } from './voice-studio.js';
export { PRESETS };

// ---------- the effect chains ----------
function shaper(ctx, k) {
  const n = 1024, curve = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x)); }
  const s = ctx.createWaveShaper(); s.curve = curve; s.oversample = '2x';
  return s;
}
function filter(ctx, type, freq, Q = 0.7, gain = 0) {
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = Q; f.gain.value = gain;
  return f;
}
function gain(ctx, v) { const g = ctx.createGain(); g.gain.value = v; return g; }
function reverb(ctx, seconds, decay) {
  const len = Math.round(ctx.sampleRate * seconds), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  const r = ctx.createConvolver(); r.buffer = ir;
  return r;
}
const line = (...nodes) => { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; };

const impulses = new WeakMap();

// Each chain owns its input so a retiring effect can fade independently.
export function buildChain(ctx, src, preset, tone = 1) {
  const { fx, values } = PRESETS.find(p => p.id === preset) || PRESETS[0];
  const input = gain(ctx, 1), out = gain(ctx, 1);
  src.connect(input);
  const nodes = [], oscillators = [];
  function worklet(name) {
    const node = new AudioWorkletNode(ctx, name, { outputChannelCount:[1] });
    nodes.push(node);
    return node;
  }
  function modulate(hz, target) {
    const osc = ctx.createOscillator(), depth = gain(ctx, 0);
    osc.frequency.value = hz;
    osc.connect(depth).connect(target.gain);
    osc.start();
    oscillators.push(osc);
    return depth.gain;
  }
  function delay(seconds) {
    const node = ctx.createDelay();
    node.delayTime.value = seconds;
    return node;
  }
  const pitch = worklet('pitch-shift'), second = worklet('pitch-shift');
  const timbre = worklet('voice-timbre');
  timbre.parameters.get('hiss').value = fx.hiss || 0;
  const doubled = gain(ctx, 0), sum = gain(ctx, 1);
  line(input, pitch, timbre, sum);
  line(input, second, delay(fx.delay || .048), doubled, sum);
  const third = fx.chorus && worklet('pitch-shift');
  if (third) line(input, third, delay(.12), gain(ctx, .62), doubled);

  const bass = filter(ctx, 'lowshelf', 300), nasal = filter(ctx, 'peaking', 1550, 1.7);
  const ring = gain(ctx, 1), pulse = gain(ctx, 1);
  const metal = modulate(fx.hz || 49, ring), tremor = modulate(fx.speed || 5, pulse);
  line(sum, bass, nasal, ring, pulse);
  const clean = gain(ctx, 1), grit = gain(ctx, 0), color = gain(ctx, 1);
  line(pulse, clean, color);
  line(pulse, shaper(ctx, 14), grit, color);
  const signal = line(color, filter(ctx, 'highpass', fx.low || 35), filter(ctx, 'lowpass', fx.high || 18000));
  const wet = gain(ctx, 1), dry = gain(ctx, 0), echo = gain(ctx, 0), room = gain(ctx, 0);
  signal.connect(wet);
  line(signal, delay(fx.time || .32), filter(ctx, 'lowpass', 2400), echo, wet);
  const hall = ctx.createConvolver();
  if (!impulses.has(ctx)) impulses.set(ctx, reverb(ctx, 2.6, 2.5).buffer);
  hall.buffer = impulses.get(ctx);
  line(signal, hall, room, wet);
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.ratio.value = 6;
  compressor.knee.value = 9;
  compressor.attack.value = .003;
  compressor.release.value = .16;
  line(input, dry, compressor);
  const limiter = ctx.createWaveShaper();
  limiter.curve = Float32Array.of(-.95, 0, .95);
  line(wet, compressor, limiter, out);

  function update(v, initial = false) {
    const set = (param, value) => {
      if (initial) param.value = value;
      else param.setTargetAtTime(value, ctx.currentTime, .012);
    };
    const ratio = tone * 2 ** (v.pitch / 12);
    set(pitch.parameters.get('ratio'), ratio);
    set(second.parameters.get('ratio'), ratio * 2 ** ((fx.interval ?? -4) / 12));
    if (third) set(third.parameters.get('ratio'), ratio * .74);
    set(timbre.parameters.get('shift'), 2 ** (v.formant / 12) / ratio);
    set(timbre.parameters.get('air'), v.air / 100);
    set(timbre.parameters.get('rasp'), v.rasp / 100);
    set(bass.gain, -v.resonance * .09);
    set(nasal.gain, v.resonance * .09);
    set(metal, v.metal / 100);
    set(ring.gain, 1 - v.metal / 100);
    set(tremor, v.tremor / 200);
    set(pulse.gain, 1 - v.tremor / 200);
    set(doubled.gain, v.double * .009);
    set(clean.gain, 1 - v.distortion / 100);
    set(grit.gain, v.distortion * .0028);
    set(echo.gain, v.echo * .007);
    set(room.gain, v.room * .011);
    set(dry.gain, 1 - v.mix / 100);
    set(wet.gain, v.mix / 100);
  }
  update(values, true);
  return { out, update, stop() {
    src.disconnect(input);
    for (const osc of oscillators) osc.stop();
    for (const node of nodes) node.port.postMessage('stop');
    out.disconnect();
  } };
}

// Float32 at the context rate -> Int16 at 16 kHz
export function toRelay(input, rate, carry = { t: 0 }) {
  const step = rate / RELAY_RATE;
  const out = [];
  let t = carry.t;
  for (; t < input.length - 1; t += step) {
    const i = Math.floor(t), f = t - i;
    const v = input[i] + (input[i + 1] - input[i]) * f;
    out.push(Math.max(-32768, Math.min(32767, Math.round(v * 32767))));
  }
  carry.t = t - input.length;
  if (carry.t < 0) carry.t = 0;
  return Int16Array.from(out);
}

// Mic sensitivity (0..1, 0.5 = as the mic is): input gain 0.25x..4x, and the
// level (0..1 of full scale) a sound must reach for the noise gate to open.
export const sensGain = (s) => Math.pow(2, (s - 0.5) * 4);
export const gateLevel = (s) => 0.012 + 0.05 * (1 - s);

export function initVoice({ $, esc, socket, toast, getState, lockCallMic = () => true }) {
  // ---------- GM side ----------
  const gm = {
    session: 0, want: false, open: false, ctx: null, mic: null, chain: null, out: null, tap: null,
    preset: 'monstro', to: '', talking: false, latch: false, monitor: false,
    sens: Math.min(1, Math.max(0, +localStorage.getItem('vox-sens') || 0.5)), gateOn: localStorage.getItem('vox-gate') !== '0', gateOpen: false, hold: 0, ns: localStorage.getItem('vox-ns') !== '0',
    peers: new Map(), // socket id -> {pc, pid, gate, dest, relay}
    pcm: [], carry: { t: 0 }, timer: 0, meter: null,
  };

  let test = null;
  const studio = createStudio({
    esc, toast,
    change(id) { gm.preset = id; switchEffect(); },
    adjust(values) { gm.chain?.update(values); },
  });

  const box = document.createElement('div');
  box.id = 'vox';
  box.className = 'vox hidden';
  box.dataset.noi18n = '';
  document.body.appendChild(box);

  const btn = document.createElement('button');
  btn.className = 'tool';
  btn.id = 'vox-open';
  btn.title = 'Efeitos de voz';
  btn.textContent = '🎙';
  $('#tools').appendChild(btn);
  btn.onclick = () => (box.classList.contains('hidden') ? show() : hide());

  function statusText() {
    const online = (getState()?.players || []).filter((p) => p.id !== getState().me && p.online).length;
    const linked = [...gm.peers.values()].filter((p) => p.ok || p.relay).length;
    return gm.open ? `${Math.min(linked, online)} de ${online} jogador${online === 1 ? '' : 'es'} conectado${online === 1 ? '' : 's'}` : 'Abrindo o microfone…';
  }
  function status() {
    const el = box.querySelector('.vox-status');
    if (el) el.textContent = statusText();
  }

  function render() {
    const S = getState();
    const players = (S?.players || []).filter((p) => p.id !== S.me);
    box.innerHTML = `
      <header><b>🎙 Efeitos de voz</b><button class="vox-x" data-x aria-label="Fechar">✕</button></header>
      <p class="vox-status">${statusText()}</p>
      <div data-studio></div>
      <div class="vox-actions">
        ${!test ? '<button data-test>🎧 Testar voz · 4 s</button><small>Privado · use fone</small>' :
          (test.loop ? '<label><input type="checkbox" data-original> Ouvir original</label>' : '<strong>Gravando 4 s…</strong>') +
          '<button data-end>Descartar teste</button>'}
      </div>
      <label class="vox-row">Quem ouve <select data-to><option value="">Todos</option>${players.map((p) => `<option value="${p.id}"${gm.to === p.id ? ' selected' : ''}>Só ${esc(p.name)}${p.online ? '' : ' (fora)'}</option>`).join('')}</select></label>
      <label class="vox-row">Sensib. mic <input type="range" min="0" max="1" step="0.05" value="${gm.sens}" data-sens><small>${Math.round(gm.sens * 100)}%</small></label>
      <div class="vox-meter"><i></i><b style="left:${Math.min(100, gateLevel(gm.sens) * 160)}%"></b></div>
      <button class="vox-talk${gm.talking ? ' on' : ''}" data-talk>${gm.talking ? 'Falando…' : 'Segure para falar'}</button>
      <div class="vox-opts">
        <label><input type="checkbox" data-ns${gm.ns ? ' checked' : ''}> Supressor de ruído com IA (teclado, ventilador, eco)</label>
        <label><input type="checkbox" data-gate${gm.gateOn ? ' checked' : ''}> Cortar ruído de fundo (só abre com voz)</label>
        <label><input type="checkbox" data-latch${gm.latch ? ' checked' : ''}> Travar (toque liga/desliga)</label>
        <label><input type="checkbox" data-mon${gm.monitor ? ' checked' : ''}> Ouvir minha voz (use fone)</label>
      </div>
      <p class="vox-hint">No computador, segure <kbd>V</kbd>. Se sua voz falha, suba a sensibilidade; se pega ruído, desça. Mute-se na chamada enquanto fala com efeito.</p>`;
    gm.meter = box.querySelector('.vox-meter i');
    box.querySelector('[data-x]').onclick = hide;
    box.querySelector('[data-studio]').append(studio.el);
    box.querySelector('[data-test]')?.addEventListener('click', beginTest);
    box.querySelector('[data-end]')?.addEventListener('click', endTest);
    const original = box.querySelector('[data-original]');
    if (original) {
      original.checked = !!test.raw;
      original.onchange = () => {
        test.raw = original.checked;
        test.original.gain.setTargetAtTime(test.raw ? 1 : 0, gm.ctx.currentTime, .01);
        test.output.gain.setTargetAtTime(test.raw ? 0 : 1, gm.ctx.currentTime, .01);
      };
    }
    box.querySelector('[data-ns]').disabled = !!test;
    const sens = box.querySelector('[data-sens]');
    sens.oninput = () => { setSens(+sens.value); sens.nextElementSibling.textContent = Math.round(gm.sens * 100) + '%'; };
    box.querySelector('[data-ns]').onchange = (e) => { gm.ns = e.target.checked; localStorage.setItem('vox-ns', gm.ns ? '1' : '0'); applyNs(); rebuild(); };
    box.querySelector('[data-gate]').onchange = (e) => { gm.gateOn = e.target.checked; localStorage.setItem('vox-gate', gm.gateOn ? '1' : '0'); };
    box.querySelector('[data-to]').onchange = (e) => { gm.to = e.target.value; if (gm.talking) talk(true, true); };
    box.querySelector('[data-latch]').onchange = (e) => { gm.latch = e.target.checked; if (!gm.latch) talk(false); };
    box.querySelector('[data-mon]').onchange = (e) => { gm.monitor = e.target.checked; route(); };
    const tb = box.querySelector('[data-talk]');
    tb.disabled = !!test;
    if (test) tb.textContent = 'Teste privado';
    tb.onpointerdown = (e) => { e.preventDefault(); tb.setPointerCapture?.(e.pointerId); talk(gm.latch ? !gm.talking : true); };
    const up = () => { if (!gm.latch) talk(false); };
    tb.onpointerup = up; tb.onpointercancel = up;
    tb.oncontextmenu = (e) => e.preventDefault();
  }

  async function show() {
    box.classList.remove('hidden');
    btn.classList.add('on');
    const session = ++gm.session;
    gm.want = true;
    render();
    try { await start(); } catch (err) {
      if (session !== gm.session) return;
      console.error(err);
      toast(err?.name === 'NotAllowedError' ? 'Libere o microfone no navegador para usar os efeitos de voz.' : 'Não deu para abrir o microfone.');
      return hide();
    }
    if (session === gm.session) render();
  }

  function hide() {
    box.classList.add('hidden');
    btn.classList.remove('on');
    gm.session++;
    gm.want = false;
    endTest();
    talk(false);
    stop();
  }

  async function start() {
    const ctx = gm.ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: 48000 });
    await ctx.audioWorklet.addModule('/voice-worklet.js');
    if (ctx !== gm.ctx) return;
    await loadAi(ctx);
    if (ctx !== gm.ctx) return;
    await ctx.resume();
    if (ctx !== gm.ctx) return;
    const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: gm.ns, autoGainControl: false } });
    if (ctx !== gm.ctx) return mic.getTracks().forEach(t => t.stop());
    gm.mic = mic;
    gm.out = gain(gm.ctx, 0); // the talk gate
    gm.tap = new AudioWorkletNode(gm.ctx, 'pcm-tap', { numberOfOutputs: 1 });
    gm.out.connect(gm.tap);
    gm.tap.connect(gain(gm.ctx, 0)).connect(gm.ctx.destination); // keeps the tap running
    gm.tap.port.onmessage = (e) => relayChunk(e.data);
    rebuild();
    route();
    gm.open = true;
    await new Promise((r) => socket.emit('voice:open', {}, r));
    if (ctx === gm.ctx) meter();
  }

  function stop() {
    gm.open = false;
    socket.emit('voice:close', {});
    for (const id of [...gm.peers.keys()]) drop(id);
    gm.chain?.stop(); gm.chain = null;
    gm.mic?.getTracks().forEach((t) => t.stop()); gm.mic = null;
    gm.ai?.destroy?.(); gm.ai = null;
    gm.ctx?.close(); gm.ctx = null;
    gm.hp = gm.pre = gm.noise = gm.tap = gm.an = gm.out = null;
    clearInterval(gm.timer);
  }

  function rebuild() {
    if (!gm.ctx || !gm.mic) return;
    gm.chain?.stop();
    gm.chain = null;
    gm.hp?.disconnect(); gm.ai?.disconnect(); gm.pre?.disconnect();
    // mic -> sensitivity gain -> noise gate -> effect; the analyser listens before the gate
    const mic = gm.ctx.createMediaStreamSource(gm.mic);
    gm.hp = filter(gm.ctx, 'highpass', gm.ns ? 100 : 10); // cuts rumble and wind
    gm.pre = gain(gm.ctx, sensGain(gm.sens));
    gm.noise = gain(gm.ctx, gm.gateOpen || !gm.gateOn ? 1 : 0);
    gm.an = gm.ctx.createAnalyser(); gm.an.fftSize = 512;
    gm.ai?.destroy?.(); gm.ai = null;
    if (gm.ns && gm.aiLib) {
      gm.ai = new gm.aiLib.RnnoiseWorkletNode(gm.ctx, { maxChannels: 1, wasmBinary: gm.aiWasm });
      line(mic, gm.hp, gm.ai, gm.pre, gm.noise);
    } else line(mic, gm.hp, gm.pre, gm.noise);
    gm.pre.connect(gm.an);
    switchEffect();
  }

  function switchEffect() {
    if (!gm.mic || (test && !test.loop)) return;
    const source = test ? test.loop : gm.noise;
    const old = gm.chain;
    const next = buildChain(gm.ctx, source, gm.preset);
    next.update(studio.values, true);
    next.out.connect(test ? test.output : gm.out);
    gm.chain = next;
    if (old) {
      const now = gm.ctx.currentTime;
      next.out.gain.setValueAtTime(0, now);
      next.out.gain.linearRampToValueAtTime(1, now + .075);
      old.out.gain.setTargetAtTime(0, now + .025, .015);
      setTimeout(() => old.stop(), 140);
    }
  }

  // The recorder taps the mic before the voice effects. Its playback graph
  // has no connection to the outgoing gate, WebRTC or the server relay.
  function beginTest() {
    if (!gm.open || test) return;
    if (!lockCallMic(true)) return toast('Desligue o microfone da chamada para testar em privado.');
    talk(false);
    gm.chain.stop();
    gm.chain = null;
    const ctx = gm.ctx;
    const recorder = new AudioWorkletNode(ctx, 'pcm-tap');
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    let offset = 0;
    test = { recorder };
    gm.noise.connect(recorder).connect(gain(ctx, 0)).connect(ctx.destination);
    recorder.port.onmessage = ({ data }) => {
      if (test?.recorder !== recorder) return;
      samples.set(data.subarray(0, samples.length - offset), offset);
      offset += data.length;
      if (offset < samples.length) return;
      stopRecording();
      test.loop = ctx.createBufferSource();
      test.loop.buffer = buffer;
      test.loop.loop = true;
      test.output = gain(ctx, 1);
      test.original = gain(ctx, 0);
      test.output.connect(ctx.destination);
      line(test.loop, test.original, ctx.destination);
      switchEffect();
      test.loop.start();
      render();
    };
    recorder.port.postMessage(true);
    render();
  }

  function stopRecording() {
    const { recorder } = test;
    if (!recorder) return;
    gm.noise.disconnect(recorder);
    recorder.port.onmessage = null;
    recorder.port.postMessage('stop');
    recorder.disconnect();
    test.recorder = null;
  }

  function endTest() {
    if (!test) return;
    stopRecording();
    gm.chain?.stop();
    gm.chain = null;
    test.loop?.stop();
    test.output?.disconnect();
    test.original?.disconnect();
    test = null;
    lockCallMic(false);
    if (gm.want) {
      switchEffect();
      render();
    }
  }

  // the browser's own noise suppression on the live mic, plus a low-cut filter
  function applyNs() {
    gm.mic?.getAudioTracks().forEach((t) => t.applyConstraints({ noiseSuppression: gm.ns, echoCancellation: true, autoGainControl: false }).catch(() => {}));
    gm.hp?.frequency.setTargetAtTime(gm.ns ? 100 : 10, gm.ctx.currentTime, 0.02);
  }

  // AI noise suppression (RNNoise, the same family of model Discord's Krisp
  // competes with): runs in an audio worklet, nothing leaves the browser
  async function loadAi(ctx) {
    try {
      const lib = await import('/vendor/rnnoise/index.js');
      await ctx.audioWorklet.addModule('/vendor/rnnoise/rnnoise/workletProcessor.js');
      gm.aiWasm = await lib.loadRnnoise({ url: '/vendor/rnnoise/rnnoise.wasm', simdUrl: '/vendor/rnnoise/rnnoise_simd.wasm' });
      gm.aiLib = lib;
    } catch (e) { console.warn('rnnoise unavailable, using the browser suppressor only', e); gm.aiLib = null; }
  }

  function setSens(v) {
    gm.sens = v;
    localStorage.setItem('vox-sens', String(v));
    gm.pre?.gain.setTargetAtTime(sensGain(v), gm.ctx.currentTime, 0.02);
    const mark = box.querySelector('.vox-meter b');
    if (mark) mark.style.left = Math.min(100, gateLevel(v) * 160) + '%';
  }

  // the gate feeds each player through their own little gate, so a player
  // who is not being spoken to receives silence, not muted audio
  function route() {
    if (!gm.mic) return;
    try { gm.out.disconnect(gm.ctx.destination); } catch { /* not connected */ }
    if (gm.monitor) gm.out.connect(gm.ctx.destination);
    for (const peer of gm.peers.values()) peer.gate.gain.setTargetAtTime(hears(peer) ? 1 : 0, gm.ctx.currentTime, 0.01);
    gm.tap.port.postMessage(gm.talking && [...gm.peers.values()].some((p) => p.relay && hears(p)));
  }
  const hears = (peer) => gm.talking && (!gm.to || gm.to === peer.pid);

  function talk(on, force = false) {
    if (!gm.open || test) return;
    if (on === gm.talking && !force) return;
    gm.pcm = [];
    gm.talking = on;
    gm.out.gain.setTargetAtTime(on ? 1 : 0, gm.ctx.currentTime, 0.015);
    socket.emit('voice:talk', { on, to: gm.to || null });
    route();
    const tb = box.querySelector('[data-talk]');
    if (tb) { tb.classList.toggle('on', on); tb.textContent = on ? 'Falando…' : 'Segure para falar'; }
  }

  // one loop (not tied to the screen refresh, so it keeps running in a hidden
  // tab) reads the mic level: it draws the meter and opens/closes the noise gate
  function meter() {
    clearInterval(gm.timer);
    if (!gm.an) return;
    const data = new Uint8Array(gm.an.fftSize);
    gm.timer = setInterval(() => {
      if (!gm.ctx) return;
      gm.an.getByteTimeDomainData(data);
      let peak = 0;
      for (const v of data) peak = Math.max(peak, Math.abs(v - 128) / 128);
      if (gm.meter) gm.meter.style.width = Math.min(100, peak * 160) + '%';
      const now = performance.now();
      if (peak >= gateLevel(gm.sens)) gm.hold = now + 350;
      const open = !gm.gateOn || now < gm.hold;
      if (open !== gm.gateOpen) {
        gm.gateOpen = open;
        gm.noise.gain.setTargetAtTime(open ? 1 : 0, gm.ctx.currentTime, open ? 0.005 : 0.06);
      }
    }, 30);
  }

  function relayChunk(f32) {
    if (!gm.ctx || test || !gm.talking) return;
    const pcm = toRelay(f32, gm.ctx.sampleRate, gm.carry);
    gm.pcm.push(pcm);
    const total = gm.pcm.reduce((n, a) => n + a.length, 0);
    if (total < 1024) return;
    const all = new Int16Array(total);
    let o = 0;
    for (const a of gm.pcm) { all.set(a, o); o += a.length; }
    gm.pcm = [];
    socket.emit('voice:pcm', all.buffer);
  }

  async function connect(sid, pid) {
    drop(sid);
    const pc = new RTCPeerConnection({ iceServers: ICE });
    const gate = gain(gm.ctx, 0);
    const dest = gm.ctx.createMediaStreamDestination();
    gm.out.connect(gate).connect(dest);
    const peer = { pc, pid, gate, dest, relay: false, ok: false };
    gm.peers.set(sid, peer);
    for (const t of dest.stream.getAudioTracks()) pc.addTrack(t, dest.stream);
    pc.onicecandidate = (e) => e.candidate && socket.emit('voice:sig', { to: sid, data: { type: 'ice', for: 'listener', c: e.candidate.toJSON() } });
    pc.onconnectionstatechange = () => { peer.ok = pc.connectionState === 'connected'; status(); };
    await pc.setLocalDescription(await pc.createOffer());
    socket.emit('voice:sig', { to: sid, data: { type: 'offer', sdp: pc.localDescription.sdp } });
    route();
  }

  function drop(sid) {
    const peer = gm.peers.get(sid);
    if (!peer) return;
    peer.pc.close();
    try { peer.gate.disconnect(); } catch { /* fine */ }
    gm.peers.delete(sid);
  }

  async function gmSignal({ from, pid, data }) {
    if (!gm.open) return;
    if (data.type === 'hello') await connect(from, pid);
    else if (data.type === 'answer') await gm.peers.get(from)?.pc.setRemoteDescription({ type: 'answer', sdp: data.sdp }).catch(() => {});
    else if (data.type === 'ice' && data.for === 'speaker') await gm.peers.get(from)?.pc.addIceCandidate(data.c).catch(() => {});
    else if (data.type === 'relay') { const p = gm.peers.get(from); if (p) { p.relay = true; route(); } }
    else if (data.type === 'bye') drop(from);
    status();
  }

  document.addEventListener('keydown', (e) => {
    if (gm.open && !e.repeat && !document.activeElement?.isContentEditable &&
        !document.activeElement?.matches('textarea,input:not([type=range]):not([type=checkbox])')) studio.shortcut(e);
    if (e.code !== 'KeyV' || e.repeat || !gm.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.activeElement?.matches('textarea,select,input:not([type=range]):not([type=checkbox])') || document.activeElement?.isContentEditable) return;
    e.preventDefault();
    talk(gm.latch ? !gm.talking : true);
  });
  document.addEventListener('keyup', (e) => { if (e.code === 'KeyV' && gm.open && !gm.latch) talk(false); });

  // ---------- listener side: one link per speaker ----------
  const hear = new Map(); // speaker socket id -> {pc, audio, relay, timer, name, next, talking}
  let rctx = null;       // shared context for relayed audio
  const badge = document.createElement('div');
  badge.id = 'vox-hear';
  badge.className = 'vox-hear hidden';
  badge.dataset.noi18n = '';
  document.body.appendChild(badge);

  function unlock() {
    for (const h of hear.values()) h.audio?.paused && h.audio.srcObject && h.audio.play().catch(() => {});
    rctx?.state === 'suspended' && rctx.resume();
  }
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);

  function showBadge() {
    const on = [...hear.values()].filter((h) => h.talking);
    badge.classList.toggle('hidden', !on.length);
    if (!on.length) return;
    badge.textContent = on.length > 1 ? '🗣 Várias vozes falam…'
      : on[0].solo ? `🌀 ${on[0].name ? on[0].name + ': só' : 'Só'} você ouve uma voz…` : `🗣 ${on[0].name || 'Uma voz'} fala com efeito…`;
  }

  function leave(sid) {
    const h = hear.get(sid);
    if (!h) return;
    clearTimeout(h.timer);
    h.pc?.close();
    if (h.audio) h.audio.srcObject = null;
    hear.delete(sid);
    showBadge();
  }

  async function ready({ from, name }) {
    if (!from) return;
    leave(from);
    const h = { pc: new RTCPeerConnection({ iceServers: ICE }), audio: new Audio(), relay: false, timer: 0, name: name || '', next: 0, talking: false, solo: false };
    hear.set(from, h);
    const pc = h.pc;
    h.audio.autoplay = true; h.audio.setAttribute('playsinline', '');
    pc.ontrack = (e) => { h.audio.srcObject = e.streams[0] || new MediaStream([e.track]); h.audio.play().catch(() => {}); };
    pc.onicecandidate = (e) => e.candidate && socket.emit('voice:sig', { to: from, data: { type: 'ice', for: 'speaker', c: e.candidate.toJSON() } });
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') useRelay(from); };
    h.timer = setTimeout(() => { if (hear.get(from) === h && pc.connectionState !== 'connected') useRelay(from); }, 7000);
    socket.emit('voice:sig', { to: from, data: { type: 'hello' } });
  }

  function useRelay(sid) {
    const h = hear.get(sid);
    if (!h || h.relay) return;
    h.relay = true;
    if (!rctx) rctx = new AudioContext();
    socket.emit('voice:relay', { to: sid });
  }

  async function playerSignal({ from, data }) {
    const h = hear.get(from);
    if (!h) return;
    if (data.type === 'offer') {
      await h.pc.setRemoteDescription({ type: 'offer', sdp: data.sdp });
      await h.pc.setLocalDescription(await h.pc.createAnswer());
      socket.emit('voice:sig', { to: from, data: { type: 'answer', sdp: h.pc.localDescription.sdp } });
    } else if (data.type === 'ice' && data.for === 'listener') await h.pc.addIceCandidate(data.c).catch(() => {});
  }

  socket.on('voice:pcm', ({ from, buf }) => {
    const h = hear.get(from);
    if (!rctx || !h) return;
    const i16 = new Int16Array(buf instanceof ArrayBuffer ? buf : buf.buffer || buf);
    const ab = rctx.createBuffer(1, i16.length, RELAY_RATE);
    const d = ab.getChannelData(0);
    for (let i = 0; i < i16.length; i++) d[i] = i16[i] / 32768;
    const src = rctx.createBufferSource();
    src.buffer = ab;
    src.connect(rctx.destination);
    const now = rctx.currentTime;
    if (h.next < now + 0.05 || h.next > now + 0.6) h.next = now + 0.15;
    src.start(h.next);
    h.next += ab.duration;
  });

  socket.on('voice:talk', ({ from, name, on, solo }) => {
    const h = hear.get(from);
    if (!h) return;
    if (name) h.name = name;
    h.talking = on; h.solo = solo;
    showBadge();
    if (on) {
      unlock();
      const blocked = h.relay ? rctx?.state === 'suspended' : h.audio?.paused;
      if (blocked) toast('Toque na tela para ouvir a voz.');
    }
  });
  socket.on('voice:ready', ready);
  socket.on('voice:closed', ({ from }) => leave(from));
  // one message at a time, so an ICE candidate never lands before its offer/answer
  let queue = Promise.resolve();
  socket.on('voice:sig', (msg) => {
    const speaker = msg.data?.type === 'hello' || msg.data?.type === 'answer' || msg.data?.type === 'relay' || msg.data?.type === 'bye' || (msg.data?.type === 'ice' && msg.data.for === 'speaker');
    queue = queue.then(() => (speaker ? gmSignal(msg) : playerSignal(msg))).catch((e) => console.warn('voice', e));
  });
  socket.on('connect', () => { me.asked = false; gm.open = false; for (const sid of [...hear.keys()]) leave(sid); });
  const me = { asked: false };

  return {
    // called on every state: re-opens after a reconnect, late joiners say hello
    update() {
      const S = getState();
      if (!S) return;
      if (gm.want && !gm.open && gm.mic) { gm.open = true; socket.emit('voice:open', {}); for (const id of [...gm.peers.keys()]) drop(id); }
      const n = S.players.length;
      if (n !== gm.seen && !gm.talking && !box.classList.contains('hidden')) render();
      gm.seen = n;
      status();
      if (!me.asked) {
        me.asked = true;
        socket.emit('voice:hello?');
      }
    },
  };
}

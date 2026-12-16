// GM "NPC voice": the GM holds a button (or V) and talks; the browser changes
// the voice and sends it to the players' browsers. The group's own call keeps
// going as usual. Audio goes peer to peer (WebRTC); if a link cannot be made,
// the server relays it (a bit more delay). See voice.js on the server.

const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
const RELAY_RATE = 16000;

export const PRESETS = [
  { id: 'natural', name: 'Natural', icon: '🙂', hint: 'Só sua voz, com o tom ajustado' },
  { id: 'monstro', name: 'Monstro', icon: '👹', hint: 'Grave, áspero, enorme' },
  { id: 'criatura', name: 'Criatura', icon: '🐀', hint: 'Aguda e nervosa' },
  { id: 'robo', name: 'Robô', icon: '🤖', hint: 'Máquina do Velho Mundo' },
  { id: 'radio', name: 'Rádio', icon: '📻', hint: 'Transmissão chiando' },
  { id: 'caverna', name: 'Caverna', icon: '🕳️', hint: 'Eco de túnel e ruína' },
  { id: 'vozes', name: 'Vozes', icon: '🌀', hint: 'Coro de vozes na cabeça' },
];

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

// Builds the preset between `src` and a new output node. Returns {out, stop}.
export function buildChain(ctx, src, preset, tone = 1) {
  const live = [];
  const ps = (r) => { const n = new AudioWorkletNode(ctx, 'pitch-shift'); n.parameters.get('ratio').value = r * tone; live.push(n); return n; };
  const out = gain(ctx, 1);
  const osc = [];
  const add = (n) => (live.push(n), n);
  switch (preset) {
    case 'monstro':
      line(src, ps(0.62), add(filter(ctx, 'lowshelf', 220, 0.7, 9)), add(shaper(ctx, 5)), add(filter(ctx, 'lowpass', 3200)), add(gain(ctx, 0.7)), out);
      break;
    case 'criatura':
      line(src, ps(1.65), add(filter(ctx, 'highpass', 320)), add(filter(ctx, 'peaking', 3000, 1, 5)), out);
      break;
    case 'robo': {
      const ring = add(gain(ctx, 0));
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 55; o.connect(ring.gain); o.start(); osc.push(o);
      const comb = add(ctx.createDelay(0.05)); comb.delayTime.value = 0.011;
      const fb = add(gain(ctx, 0.45));
      line(src, ps(1), ring, add(filter(ctx, 'bandpass', 1300, 0.6)), out);
      line(ring, comb, fb, comb); comb.connect(out);
      break;
    }
    case 'radio': {
      line(src, ps(1), add(filter(ctx, 'highpass', 550)), add(filter(ctx, 'lowpass', 2700)), add(shaper(ctx, 18)), add(gain(ctx, 0.55)), out);
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const hiss = ctx.createBufferSource(); hiss.buffer = buf; hiss.loop = true; hiss.start(); osc.push(hiss);
      line(hiss, add(filter(ctx, 'bandpass', 3000, 0.5)), add(gain(ctx, 0.035)), out);
      break;
    }
    case 'caverna': {
      const p = ps(0.88);
      line(src, p, add(gain(ctx, 0.7)), out);
      const echo = add(ctx.createDelay(1)); echo.delayTime.value = 0.32;
      line(p, add(reverb(ctx, 3, 2.5)), add(gain(ctx, 0.9)), out);
      line(p, echo, add(filter(ctx, 'lowpass', 1800)), add(gain(ctx, 0.35)), out);
      break;
    }
    case 'vozes': {
      const wet = add(gain(ctx, 1));
      line(src, ps(0.74), add(gain(ctx, 0.55)), wet);
      line(src, ps(1.32), add(gain(ctx, 0.45)), wet);
      line(src, ps(1), add(gain(ctx, 0.35)), wet);
      const whisper = add(filter(ctx, 'highpass', 260));
      line(wet, whisper, add(gain(ctx, 0.6)), out);
      const echo = add(ctx.createDelay(1)); echo.delayTime.value = 0.18; const fb = add(gain(ctx, 0.4));
      line(whisper, echo, fb, echo); line(echo, add(gain(ctx, 0.5)), out);
      line(whisper, add(reverb(ctx, 2.5, 2)), add(gain(ctx, 0.8)), out);
      break;
    }
    default:
      line(src, ps(1), out);
  }
  return {
    out,
    stop() {
      for (const o of osc) try { o.stop(); } catch { /* already */ }
      try { src.disconnect(); } catch { /* fine */ }
      for (const n of live) try { n.disconnect(); } catch { /* fine */ }
      out.disconnect();
    },
  };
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

export function initVoice({ $, esc, socket, toast, getState }) {
  // ---------- GM side ----------
  const gm = {
    want: false, open: false, ctx: null, mic: null, chain: null, out: null, tap: null,
    preset: 'monstro', tone: 1, to: '', talking: false, latch: false, monitor: false,
    peers: new Map(), // socket id -> {pc, pid, gate, dest, relay}
    pcm: [], carry: { t: 0 }, timer: 0, meter: null,
  };

  const box = document.createElement('div');
  box.id = 'vox';
  box.className = 'vox hidden';
  box.dataset.noi18n = '';
  document.body.appendChild(box);

  const btn = document.createElement('button');
  btn.className = 'tool gm-only';
  btn.id = 'vox-open';
  btn.title = 'Voz do NPC';
  btn.textContent = '🎙';
  $('#tools').appendChild(btn);
  btn.onclick = () => (box.classList.contains('hidden') ? show() : hide());

  function statusText() {
    const online = (getState()?.players || []).filter((p) => !p.isGM && p.online).length;
    const linked = [...gm.peers.values()].filter((p) => p.ok || p.relay).length;
    return gm.open ? `${Math.min(linked, online)} de ${online} jogador${online === 1 ? '' : 'es'} conectado${online === 1 ? '' : 's'}` : 'Abrindo o microfone…';
  }
  function status() {
    const el = box.querySelector('.vox-status');
    if (el) el.textContent = statusText();
  }

  function render() {
    const S = getState();
    const players = (S?.players || []).filter((p) => !p.isGM);
    box.innerHTML = `
      <header><b>🎙 Voz do NPC</b><button class="vox-x" data-x aria-label="Fechar">✕</button></header>
      <p class="vox-status">${statusText()}</p>
      <div class="vox-presets">${PRESETS.map((p) => `<button class="vox-p${p.id === gm.preset ? ' on' : ''}" data-p="${p.id}" title="${esc(p.hint)}"><span>${p.icon}</span>${esc(p.name)}</button>`).join('')}</div>
      <label class="vox-row">Tom <input type="range" min="0.7" max="1.4" step="0.05" value="${gm.tone}" data-tone><small>${Math.round(gm.tone * 100)}%</small></label>
      <label class="vox-row">Quem ouve <select data-to><option value="">Todos os jogadores</option>${players.map((p) => `<option value="${p.id}"${gm.to === p.id ? ' selected' : ''}>Só ${esc(p.name)}${p.online ? '' : ' (fora)'}</option>`).join('')}</select></label>
      <div class="vox-meter"><i></i></div>
      <button class="vox-talk${gm.talking ? ' on' : ''}" data-talk>${gm.talking ? 'Falando…' : 'Segure para falar'}</button>
      <div class="vox-opts">
        <label><input type="checkbox" data-latch${gm.latch ? ' checked' : ''}> Travar (toque liga/desliga)</label>
        <label><input type="checkbox" data-mon${gm.monitor ? ' checked' : ''}> Ouvir minha voz (use fone)</label>
      </div>
      <p class="vox-hint">No computador, segure <kbd>V</kbd>. Mute-se na chamada enquanto fala como NPC.</p>`;
    gm.meter = box.querySelector('.vox-meter i');
    box.querySelector('[data-x]').onclick = hide;
    box.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { gm.preset = b.dataset.p; rebuild(); render(); }));
    const tone = box.querySelector('[data-tone]');
    tone.oninput = () => { gm.tone = +tone.value; tone.nextElementSibling.textContent = Math.round(gm.tone * 100) + '%'; };
    tone.onchange = () => rebuild();
    box.querySelector('[data-to]').onchange = (e) => { gm.to = e.target.value; if (gm.talking) talk(true, true); };
    box.querySelector('[data-latch]').onchange = (e) => { gm.latch = e.target.checked; if (!gm.latch) talk(false); };
    box.querySelector('[data-mon]').onchange = (e) => { gm.monitor = e.target.checked; route(); };
    const tb = box.querySelector('[data-talk]');
    tb.onpointerdown = (e) => { e.preventDefault(); tb.setPointerCapture?.(e.pointerId); talk(gm.latch ? !gm.talking : true); };
    const up = () => { if (!gm.latch) talk(false); };
    tb.onpointerup = up; tb.onpointercancel = up;
    tb.oncontextmenu = (e) => e.preventDefault();
  }

  async function show() {
    box.classList.remove('hidden');
    btn.classList.add('on');
    gm.want = true;
    render();
    try { await start(); } catch (err) {
      console.error(err);
      toast(err?.name === 'NotAllowedError' ? 'Libere o microfone no navegador para usar a voz do NPC.' : 'Não deu para abrir o microfone.');
      return hide();
    }
    render();
  }

  function hide() {
    box.classList.add('hidden');
    btn.classList.remove('on');
    gm.want = false;
    talk(false);
    stop();
  }

  async function start() {
    if (!gm.ctx) {
      gm.ctx = new AudioContext({ latencyHint: 'interactive' });
      await gm.ctx.audioWorklet.addModule('/voice-worklet.js');
    }
    await gm.ctx.resume();
    if (!gm.mic) {
      gm.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    }
    gm.out = gain(gm.ctx, 0); // the talk gate
    gm.an = gm.ctx.createAnalyser(); gm.an.fftSize = 512;
    gm.out.connect(gm.an);
    gm.tap = new AudioWorkletNode(gm.ctx, 'pcm-tap', { numberOfOutputs: 1 });
    gm.out.connect(gm.tap);
    gm.tap.connect(gain(gm.ctx, 0)).connect(gm.ctx.destination); // keeps the tap running
    gm.tap.port.onmessage = (e) => relayChunk(e.data);
    rebuild();
    route();
    gm.open = true;
    await new Promise((r) => socket.emit('voice:open', {}, r));
    meter();
  }

  function stop() {
    gm.open = false;
    socket.emit('voice:close', {});
    for (const id of [...gm.peers.keys()]) drop(id);
    gm.chain?.stop(); gm.chain = null;
    gm.mic?.getTracks().forEach((t) => t.stop()); gm.mic = null;
    gm.ctx?.close(); gm.ctx = null;
    cancelAnimationFrame(gm.timer);
  }

  function rebuild() {
    if (!gm.ctx || !gm.mic) return;
    gm.chain?.stop();
    const src = gm.ctx.createMediaStreamSource(gm.mic);
    gm.chain = buildChain(gm.ctx, src, gm.preset, gm.tone);
    gm.chain.out.connect(gm.out);
  }

  // the gate feeds each player through their own little gate, so a player
  // who is not being spoken to receives silence, not muted audio
  function route() {
    if (!gm.ctx) return;
    try { gm.out.disconnect(gm.ctx.destination); } catch { /* not connected */ }
    if (gm.monitor) gm.out.connect(gm.ctx.destination);
    for (const peer of gm.peers.values()) peer.gate.gain.setTargetAtTime(hears(peer) ? 1 : 0, gm.ctx.currentTime, 0.01);
    gm.tap.port.postMessage(gm.talking && [...gm.peers.values()].some((p) => p.relay && hears(p)));
  }
  const hears = (peer) => gm.talking && (!gm.to || gm.to === peer.pid);

  function talk(on, force = false) {
    if (!gm.open) return;
    if (on === gm.talking && !force) return;
    gm.talking = on;
    gm.out.gain.setTargetAtTime(on ? 1 : 0, gm.ctx.currentTime, 0.015);
    socket.emit('voice:talk', { on, to: gm.to || null });
    route();
    const tb = box.querySelector('[data-talk]');
    if (tb) { tb.classList.toggle('on', on); tb.textContent = on ? 'Falando…' : 'Segure para falar'; }
  }

  function meter() {
    if (!gm.an) return;
    const data = new Uint8Array(gm.an.fftSize);
    const tick = () => {
      if (!gm.ctx) return;
      gm.an.getByteTimeDomainData(data);
      let peak = 0;
      for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
      if (gm.meter) gm.meter.style.width = Math.min(100, (peak / 128) * 160) + '%';
      gm.timer = requestAnimationFrame(tick);
    };
    tick();
  }

  function relayChunk(f32) {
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
    pc.onicecandidate = (e) => e.candidate && socket.emit('voice:sig', { to: sid, data: { type: 'ice', c: e.candidate.toJSON() } });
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
    else if (data.type === 'ice') await gm.peers.get(from)?.pc.addIceCandidate(data.c).catch(() => {});
    else if (data.type === 'relay') { const p = gm.peers.get(from); if (p) { p.relay = true; route(); } }
    else if (data.type === 'bye') drop(from);
    status();
  }

  document.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyV' || e.repeat || !gm.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable) return;
    e.preventDefault();
    talk(gm.latch ? !gm.talking : true);
  });
  document.addEventListener('keyup', (e) => { if (e.code === 'KeyV' && gm.open && !gm.latch) talk(false); });

  // ---------- player side ----------
  const me = { pc: null, gm: null, audio: null, ctx: null, relay: false, next: 0, timer: 0, asked: false };
  const badge = document.createElement('div');
  badge.id = 'vox-hear';
  badge.className = 'vox-hear hidden';
  badge.dataset.noi18n = '';
  document.body.appendChild(badge);

  function unlock() {
    me.audio?.paused && me.audio.srcObject && me.audio.play().catch(() => {});
    me.ctx?.state === 'suspended' && me.ctx.resume();
  }
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);

  function close() {
    clearTimeout(me.timer);
    me.pc?.close(); me.pc = null;
    if (me.audio) me.audio.srcObject = null;
    me.relay = false;
    badge.classList.add('hidden');
  }

  async function ready({ gm: sid }) {
    if (getState()?.isGM) return;
    close();
    me.gm = sid;
    const pc = (me.pc = new RTCPeerConnection({ iceServers: ICE }));
    if (!me.audio) { me.audio = new Audio(); me.audio.autoplay = true; me.audio.setAttribute('playsinline', ''); }
    pc.ontrack = (e) => { me.audio.srcObject = e.streams[0] || new MediaStream([e.track]); me.audio.play().catch(() => {}); };
    pc.onicecandidate = (e) => e.candidate && socket.emit('voice:sig', { data: { type: 'ice', c: e.candidate.toJSON() } });
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') useRelay(); };
    me.timer = setTimeout(() => { if (me.pc === pc && pc.connectionState !== 'connected') useRelay(); }, 7000);
    socket.emit('voice:sig', { data: { type: 'hello' } });
  }

  function useRelay() {
    if (me.relay) return;
    me.relay = true;
    if (!me.ctx) me.ctx = new AudioContext();
    socket.emit('voice:relay');
  }

  async function playerSignal({ data }) {
    if (!me.pc) return;
    if (data.type === 'offer') {
      await me.pc.setRemoteDescription({ type: 'offer', sdp: data.sdp });
      await me.pc.setLocalDescription(await me.pc.createAnswer());
      socket.emit('voice:sig', { data: { type: 'answer', sdp: me.pc.localDescription.sdp } });
    } else if (data.type === 'ice') await me.pc.addIceCandidate(data.c).catch(() => {});
  }

  socket.on('voice:pcm', (buf) => {
    if (!me.ctx) return;
    const i16 = new Int16Array(buf instanceof ArrayBuffer ? buf : buf.buffer || buf);
    const ab = me.ctx.createBuffer(1, i16.length, RELAY_RATE);
    const d = ab.getChannelData(0);
    for (let i = 0; i < i16.length; i++) d[i] = i16[i] / 32768;
    const src = me.ctx.createBufferSource();
    src.buffer = ab;
    src.connect(me.ctx.destination);
    const now = me.ctx.currentTime;
    if (me.next < now + 0.05 || me.next > now + 0.6) me.next = now + 0.15;
    src.start(me.next);
    me.next += ab.duration;
  });

  socket.on('voice:talk', ({ on, solo }) => {
    badge.textContent = solo ? '🌀 Só você ouve uma voz…' : '🗣 Uma voz ecoa pela Zona…';
    badge.classList.toggle('hidden', !on);
    if (on) {
      unlock();
      const blocked = me.relay ? me.ctx?.state === 'suspended' : me.audio?.paused;
      if (blocked) toast('Toque na tela para ouvir a voz do Mestre.');
    }
  });
  socket.on('voice:ready', ready);
  socket.on('voice:closed', close);
  // one message at a time, so an ICE candidate never lands before its offer/answer
  let queue = Promise.resolve();
  socket.on('voice:sig', (msg) => {
    queue = queue.then(() => (getState()?.isGM ? gmSignal(msg) : playerSignal(msg))).catch((e) => console.warn('voice', e));
  });
  socket.on('connect', () => { me.asked = false; gm.open = false; close(); });

  return {
    // called on every state: re-opens after a reconnect, late joiners say hello
    update() {
      const S = getState();
      if (!S) return;
      if (S.isGM) {
        if (gm.want && !gm.open && gm.ctx) { gm.open = true; socket.emit('voice:open', {}); for (const id of [...gm.peers.keys()]) drop(id); }
        const n = S.players.filter((p) => !p.isGM).length;
        if (n !== gm.seen && !gm.talking && !box.classList.contains('hidden')) render();
        gm.seen = n;
        status();
      } else if (!me.asked) {
        me.asked = true;
        socket.emit('voice:hello?');
      }
    },
  };
}

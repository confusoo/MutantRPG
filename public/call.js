export function initCall(socket) {
  const el = id => document.getElementById(id);
  const panel = el('call'), open = el('call-open'), status = el('call-status');
  const kinds = ['audio', 'video'];
  const peers = new Map();
  const local = new MediaStream();
  let session, preview, micLocked = false;

  open.onclick = () => open.setAttribute('aria-expanded', !panel.classList.toggle('hidden'));
  el('call-hide').onclick = () => open.click();
  el('call-join').onclick = () => {
    if (!socket.connected) return status.textContent = 'Aguardando conexão com a mesa.';
    if (!window.RTCPeerConnection) return status.textContent = 'Este navegador não suporta chamadas.';
    socket.emit('call:join');
  };

  function tile(name, stream, self = false) {
    const card = document.createElement('article');
    const video = document.createElement('video');
    const label = document.createElement('small');
    video.autoplay = video.playsInline = true;
    video.muted = self;
    video.srcObject = stream;
    video.onloadedmetadata = () => video.play().catch(() => { video.controls = true; });
    card.append(video, label);
    el('call-grid').append(card);
    function update(media, state) {
      video.hidden = !media.video;
      const info = state === 'failed' ? 'Falha de conexão' :
        state !== 'connected' ? 'Conectando…' : media.audio ? 'Mic ligado' : 'Mic desligado';
      label.textContent = name + ' · ' + info;
    }
    update({}, 'new');
    return { card, update };
  }

  function track(kind) {
    return local.getTracks().find(t => t.kind === kind);
  }

  function refresh() {
    const media = { audio: !!track('audio'), video: !!track('video') };
    preview.update(media, 'connected');
    for (const kind of kinds) el(kind + '-toggle').setAttribute('aria-pressed', media[kind]);
    open.textContent = '☎ ' + (1 + peers.size) + (media.audio ? ' 🎙' : '') + (media.video ? ' 📹' : '');
    for (const peer of peers.values()) peer.sync();
  }

  function stop(t) {
    local.removeTrack(t);
    t.stop();
    refresh();
  }

  for (const kind of kinds) {
    const button = el(kind + '-toggle');
    button.onclick = async () => {
      if (kind === 'audio' && micLocked) return status.textContent = 'Encerre o teste de voz primeiro.';
      const current = session;
      status.textContent = '';
      if (track(kind)) return stop(track(kind));
      if (!navigator.mediaDevices?.getUserMedia) return status.textContent = 'Use HTTPS ou localhost para ativar os dispositivos.';
      button.disabled = true;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          [kind]: kind === 'audio' ? { echoCancellation: true } : { width: 480, height: 360, frameRate: 20 }
        });
        const [t] = stream.getTracks();
        if (session !== current || (kind === 'audio' && micLocked)) return t.stop();
        local.addTrack(t);
        t.onended = () => stop(t);
        refresh();
      } catch {
        if (session === current) status.textContent = 'Verifique o dispositivo e a permissão do navegador.';
      } finally {
        button.disabled = false;
      }
    };
  }

  socket.on('call:start', id => {
    session = id;
    status.textContent = '';
    el('call-intro').classList.add('hidden');
    el('call-controls').classList.remove('hidden');
    open.classList.add('active');
    preview = tile('Você', local, true);
    refresh();
  });

  socket.on('call:peer', ({ id, name, offer }) => {
    if (!session) return;
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    const stream = new MediaStream();
    const view = tile(name, stream);
    let media = {};
    const render = () => view.update(media, pc.connectionState);
    const send = (type, data) => {
      if (peers.has(id)) socket.emit('call:signal', { to: id, type, data });
    };
    const timeout = setTimeout(() => {
      if (pc.connectionState !== 'connected') failed();
    }, 15000);
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') clearTimeout(timeout);
      render();
    };
    pc.ontrack = e => stream.addTrack(e.track);
    pc.onicecandidate = e => { if (e.candidate) send('ice', JSON.stringify(e.candidate)); };

    // Negotiate both directions once, even for listeners with no devices.
    function sync() {
      for (const { sender, receiver } of pc.getTransceivers()) {
        sender.replaceTrack(track(receiver.track.kind) || null).catch(failed);
      }
      send('media', JSON.stringify({ audio: !!track('audio'), video: !!track('video') }));
    }
    function failed() {
      if (peers.has(id)) view.update({}, 'failed');
    }
    async function describe() {
      await pc.setLocalDescription();
      send(pc.localDescription.type, pc.localDescription.sdp);
    }
    const pending = [];
    async function receive(type, data) {
      if (type === 'media') {
        media = JSON.parse(data) || {};
        render();
      } else if (type === 'ice') {
        if (!pc.remoteDescription) pending.push(JSON.parse(data));
        else await pc.addIceCandidate(JSON.parse(data));
      } else {
        await pc.setRemoteDescription({ type, sdp: data });
        if (type === 'offer') {
          for (const t of pc.getTransceivers()) t.direction = 'sendrecv';
          sync();
          await describe();
        }
        for (const candidate of pending.splice(0)) await pc.addIceCandidate(candidate);
      }
    }
    let queue = Promise.resolve();
    peers.set(id, {
      sync, close() { clearTimeout(timeout); pc.close(); view.card.remove(); },
      signal(type, data) { queue = queue.then(() => receive(type, data)).catch(failed); }
    });
    if (offer) {
      for (const kind of kinds) pc.addTransceiver(kind, { direction: 'sendrecv' });
      queue = describe().catch(failed);
    }
    refresh();
  });
  socket.on('call:signal', ({ from, type, data }) => peers.get(from)?.signal(type, data));
  socket.on('call:left', id => {
    peers.get(id)?.close();
    peers.delete(id);
    if (session) refresh();
  });

  function reset() {
    session = null;
    for (const peer of peers.values()) peer.close();
    peers.clear();
    for (const t of local.getTracks()) { t.stop(); local.removeTrack(t); }
    el('call-grid').replaceChildren();
    el('call-controls').classList.add('hidden');
    el('call-intro').classList.remove('hidden');
    open.classList.remove('active');
    open.innerHTML = '☎ <span>Chamada</span>';
    status.textContent = '';
  }
  socket.on('disconnect', reset);
  socket.on('call:end', reset);
  el('call-leave').onclick = () => {
    reset();
    socket.emit('call:leave');
  };
  window.addEventListener('pagehide', () => { if (session) el('call-leave').click(); });
  return function lockCallMic(locked) {
    if (locked && track('audio')) return false;
    micLocked = locked;
    return true;
  };
}

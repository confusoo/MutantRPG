// GM "NPC voice" channel: the GM talks through a voice changer and the sound
// reaches the players' browsers. Audio goes peer to peer (WebRTC); this file
// only passes the handshake along and, when a peer link cannot be made, relays
// the GM's audio itself. Nothing here is saved with the game.
//
// Events (all small objects):
//   GM     -> voice:open {}            opens the channel (this socket owns it)
//   GM     -> voice:close {}
//   server -> voice:ready {gm}         to every player socket: say hello to the GM
//   player -> voice:sig {to?, data}    to the GM (no `to`) or GM -> {to: socketId}
//   server -> voice:sig {from, pid, data}
//   GM     -> voice:talk {on, to}      to = null (everyone) or a player id
//   server -> voice:talk {on, solo}    only to the players who hear it
//   player -> voice:relay {}           peer link failed: send me audio here
//   GM     -> voice:pcm  ArrayBuffer   relayed to relay sockets being spoken to
export function registerVoice(io, socket, { live, room: roomOf }) {
  const channels = registerVoice.channels || (registerVoice.channels = new Map()); // code -> {sid, pid, talk}
  const here = () => {
    const room = roomOf(socket.data.code);
    const p = room?.players[socket.data.pid];
    return room && p ? { room, p } : null;
  };
  const sockets = (code) => [...(live.get(code) || [])];
  const listeners = (code) => sockets(code).filter((s) => !roomOf(code)?.players[s.data.pid]?.isGM);
  const mine = (c) => { const ch = channels.get(c.room.code); return ch && ch.sid === socket.id ? ch : null; };
  const hears = (ch, s) => ch.talk && (!ch.talk.to || ch.talk.to === s.data.pid);

  socket.on('voice:open', (_ = {}, cb) => {
    const c = here();
    if (!c?.p.isGM) return cb?.({ error: 'Only the GM can do that.' });
    channels.set(c.room.code, { sid: socket.id, pid: c.p.id, talk: null });
    for (const s of listeners(c.room.code)) { s.data.voiceRelay = false; s.emit('voice:ready', { gm: socket.id }); }
    cb?.({ ok: true });
  });

  const close = (code) => {
    channels.delete(code);
    for (const s of listeners(code)) s.emit('voice:closed');
  };
  socket.on('voice:close', (_ = {}, cb) => {
    const c = here();
    if (c && mine(c)) close(c.room.code);
    cb?.({ ok: true });
  });

  socket.on('voice:sig', (msg = {}) => {
    const c = here();
    if (!c || !msg || typeof msg !== 'object') return;
    const ch = channels.get(c.room.code);
    if (!ch) return;
    const data = msg.data;
    if (!data || typeof data !== 'object' || JSON.stringify(data).length > 20000) return;
    if (ch.sid === socket.id) {
      // GM -> one player socket in the same room
      const to = sockets(c.room.code).find((s) => s.id === msg.to);
      if (to && to.id !== socket.id) to.emit('voice:sig', { from: socket.id, data });
    } else if (!c.p.isGM) {
      const gm = sockets(c.room.code).find((s) => s.id === ch.sid);
      gm?.emit('voice:sig', { from: socket.id, pid: c.p.id, data });
    }
  });

  socket.on('voice:talk', (msg = {}, cb) => {
    const c = here();
    const ch = c && mine(c);
    if (!ch) return cb?.({ error: 'Open the voice channel first.' });
    const to = msg?.to && c.room.players[msg.to] && !c.room.players[msg.to].isGM ? msg.to : null;
    const before = ch.talk;
    ch.talk = msg?.on ? { to } : null;
    for (const s of listeners(c.room.code)) {
      const was = !!before && (!before.to || before.to === s.data.pid);
      const now = hears(ch, s);
      if (was !== !!now) s.emit('voice:talk', { on: !!now, solo: !!to });
    }
    cb?.({ ok: true });
  });

  socket.on('voice:relay', () => {
    const c = here();
    const ch = c && channels.get(c.room.code);
    if (!ch || c.p.isGM) return;
    socket.data.voiceRelay = true;
    sockets(c.room.code).find((s) => s.id === ch.sid)?.emit('voice:sig', { from: socket.id, pid: c.p.id, data: { type: 'relay' } });
  });

  socket.on('voice:pcm', (buf) => {
    const c = here();
    const ch = c && mine(c);
    if (!ch || !ch.talk || !(buf instanceof Buffer || buf instanceof ArrayBuffer) || buf.byteLength > 16000) return;
    for (const s of listeners(c.room.code)) if (s.data.voiceRelay && hears(ch, s)) s.emit('voice:pcm', buf);
  });

  // a player who arrives while the channel is open says hello too
  socket.on('voice:hello?', () => {
    const c = here();
    const ch = c && channels.get(c.room.code);
    if (ch && !c.p.isGM) socket.emit('voice:ready', { gm: ch.sid });
  });

  socket.on('disconnect', () => {
    const code = socket.data.code;
    const ch = code && channels.get(code);
    if (!ch) return;
    if (ch.sid === socket.id) return close(code);
    sockets(code).find((s) => s.id === ch.sid)?.emit('voice:sig', { from: socket.id, data: { type: 'bye' } });
  });
}

// "Voice effects" channel: any player (the GM included) can open the channel and
// talk through a voice changer; the sound reaches the other players' browsers.
// Audio goes peer to peer (WebRTC); this file only passes the handshake along
// and, when a peer link cannot be made, relays the speaker's audio itself.
// Nothing here is saved with the game.
//
// A "speaker" is a socket that opened the channel. Everyone else in the room is
// a listener of every open speaker.
//
//   any    -> voice:open {}             this socket becomes a speaker
//   any    -> voice:close {}
//   server -> voice:ready {from, pid, name}  to the other sockets: say hello to `from`
//   server -> voice:closed {from}
//   any    -> voice:sig {to, data}      handshake to one socket in the room
//   server -> voice:sig {from, pid, data}
//   speaker-> voice:talk {on, to}       to = null (everyone else) or a player id
//   server -> voice:talk {from, name, on, solo}  only to those who hear it
//   listener-> voice:relay {to}         peer link failed: send me `to`'s audio here
//   speaker-> voice:pcm  ArrayBuffer    relayed to relay sockets being spoken to
//   any    -> voice:hello?              list the open speakers (late arrivals)
//   GM     -> voice:mute {pid, on}      silence a player's voice effects for everyone
//   server -> voice:mutes {pids}        who is muted, to the whole room
export function registerVoice(io, socket, { live, room: roomOf }) {
  const channels = registerVoice.channels || (registerVoice.channels = new Map()); // code -> Map(sid -> {pid, talk})
  const here = () => {
    const room = roomOf(socket.data.code);
    const p = room?.players[socket.data.pid];
    return room && p ? { room, p } : null;
  };
  const sockets = (code) => [...(live.get(code) || [])];
  const others = (code) => sockets(code).filter((s) => s.id !== socket.id);
  const chans = (code) => channels.get(code);
  const mine = (c) => chans(c.room.code)?.get(socket.id) || null;
  const hears = (ch, s) => ch.talk && s.data.pid !== ch.pid && (!ch.talk.to || ch.talk.to === s.data.pid);
  const muted = registerVoice.muted || (registerVoice.muted = new Map()); // code -> Set(pid)
  const isMuted = (code, pid) => !!muted.get(code)?.has(pid);
  const nameOf = (c, pid) => c.room.players[pid]?.name || '';

  socket.on('voice:open', (_ = {}, cb) => {
    const c = here();
    if (!c) return cb?.({ error: 'Join a table first.' });
    if (isMuted(c.room.code, c.p.id)) return cb?.({ error: 'muted' });
    if (!channels.has(c.room.code)) channels.set(c.room.code, new Map());
    chans(c.room.code).set(socket.id, { pid: c.p.id, talk: null });
    for (const s of others(c.room.code)) s.emit('voice:ready', { from: socket.id, pid: c.p.id, name: c.p.name });
    cb?.({ ok: true });
  });

  const close = (code, sid) => {
    const m = chans(code);
    if (!m?.delete(sid)) return;
    if (!m.size) channels.delete(code);
    for (const s of sockets(code)) if (s.id !== sid) s.emit('voice:closed', { from: sid });
  };
  socket.on('voice:close', (_ = {}, cb) => {
    const c = here();
    if (c && mine(c)) close(c.room.code, socket.id);
    cb?.({ ok: true });
  });

  socket.on('voice:sig', (msg = {}) => {
    const c = here();
    if (!c || !msg || typeof msg !== 'object') return;
    const m = chans(c.room.code);
    if (!m) return;
    const data = msg.data;
    if (!data || typeof data !== 'object' || JSON.stringify(data).length > 20000) return;
    const to = sockets(c.room.code).find((s) => s.id === msg.to);
    // one end of the pair must be an open speaker
    if (!to || to.id === socket.id || !(m.has(socket.id) || m.has(to.id))) return;
    to.emit('voice:sig', { from: socket.id, pid: c.p.id, data });
  });

  socket.on('voice:talk', (msg = {}, cb) => {
    const c = here();
    const ch = c && mine(c);
    if (!ch) return cb?.({ error: 'Open the voice channel first.' });
    if (isMuted(c.room.code, c.p.id)) return cb?.({ error: 'muted' });
    const to = msg?.to && msg.to !== c.p.id && c.room.players[msg.to] ? msg.to : null;
    const before = ch.talk;
    ch.talk = msg?.on ? { to } : null;
    for (const s of others(c.room.code)) {
      const was = !!before && (!before.to || before.to === s.data.pid);
      const now = !!hears(ch, s);
      if (was !== now) s.emit('voice:talk', { from: socket.id, name: nameOf(c, c.p.id), on: now, solo: !!to });
    }
    cb?.({ ok: true });
  });

  const announceMutes = (code, to) => {
    const msg = { pids: [...(muted.get(code) || [])] };
    for (const s of to ? [to] : sockets(code)) s.emit('voice:mutes', msg);
  };
  socket.on('voice:mute', (msg = {}, cb) => {
    const c = here();
    if (!c?.p.isGM) return cb?.({ error: 'Only the GM can do that.' });
    const pid = msg?.pid;
    if (!pid || pid === c.p.id || !c.room.players[pid]) return cb?.({ error: 'Unknown player.' });
    const set = muted.get(c.room.code) || new Set();
    if (msg.on) set.add(pid); else set.delete(pid);
    muted.set(c.room.code, set);
    if (msg.on) {
      // cut whatever they are saying right now
      for (const s of sockets(c.room.code)) {
        const ch = s.data.pid === pid && chans(c.room.code)?.get(s.id);
        if (!ch?.talk) continue;
        const before = ch.talk; ch.talk = null;
        for (const o of sockets(c.room.code)) if (o.id !== s.id && !!before && (!before.to || before.to === o.data.pid)) o.emit('voice:talk', { from: s.id, name: nameOf(c, pid), on: false, solo: false });
      }
    }
    announceMutes(c.room.code);
    cb?.({ ok: true });
  });

  socket.on('voice:relay', (msg = {}) => {
    const c = here();
    const target = c && sockets(c.room.code).find((s) => s.id === msg?.to);
    if (!target || !chans(c.room.code)?.has(target.id) || target.id === socket.id) return;
    (socket.data.voiceRelay ||= new Set()).add(target.id);
    target.emit('voice:sig', { from: socket.id, pid: c.p.id, data: { type: 'relay' } });
  });

  socket.on('voice:pcm', (buf) => {
    const c = here();
    const ch = c && mine(c);
    if (!ch || !ch.talk || !(buf instanceof Buffer || buf instanceof ArrayBuffer) || buf.byteLength > 16000) return;
    for (const s of others(c.room.code)) if (s.data.voiceRelay?.has(socket.id) && hears(ch, s)) s.emit('voice:pcm', { from: socket.id, buf });
  });

  // a player who arrives while a channel is open says hello too
  socket.on('voice:hello?', () => {
    const c = here();
    if (c) announceMutes(c.room.code, socket);
    const m = c && chans(c.room.code);
    if (!m) return;
    for (const [sid, ch] of m) if (sid !== socket.id) socket.emit('voice:ready', { from: sid, pid: ch.pid, name: nameOf(c, ch.pid) });
  });

  socket.on('disconnect', () => {
    const code = socket.data.code;
    const m = code && chans(code);
    if (!m) return;
    if (m.has(socket.id)) close(code, socket.id);
    for (const sid of m.keys()) sockets(code).find((s) => s.id === sid)?.emit('voice:sig', { from: socket.id, data: { type: 'bye' } });
  });
}

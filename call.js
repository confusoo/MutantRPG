import { randomUUID } from 'node:crypto';

// Membership belongs to one connection and never goes into saved game state.
const members = new Map();

export function leaveCall(socket) {
  const id = socket.data.call;
  if (!id) return;
  members.delete(id);
  delete socket.data.call;
  socket.emit('call:end');
  for (const peer of members.values()) {
    if (peer.data.code === socket.data.code) peer.emit('call:left', id);
  }
}

export function registerCall(socket, ctx) {
  socket.on('call:join', () => {
    const current = ctx();
    if (!current || socket.data.call) return;
    const id = randomUUID();
    socket.data.call = id;
    socket.emit('call:start', id);
    for (const [other, peer] of members) {
      if (peer.data.code !== current.room.code) continue;
      peer.emit('call:peer', { id, name: current.p.name, offer: true });
      socket.emit('call:peer', { id: other, name: current.room.players[peer.data.pid].name });
    }
    members.set(id, socket);
  });

  socket.on('call:signal', (msg) => {
    const peer = members.get(msg?.to);
    const from = socket.data.call;
    if (!from || !peer || peer === socket || peer.data.code !== socket.data.code) return;
    const { type, data } = msg;
    if (!['offer', 'answer', 'ice', 'media'].includes(type)) return;
    if (typeof data !== 'string' || data.length > 65536) return;
    peer.emit('call:signal', { from, type, data });
  });
  socket.on('call:leave', () => leaveCall(socket));
  socket.on('disconnect', () => leaveCall(socket));
}

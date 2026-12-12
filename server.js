// Zone Table: real-time virtual table server (Express + Socket.IO).
// All game state lives in memory and is saved to a JSON file so a campaign
// survives restarts. The server is authoritative for dice and permissions.
import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { randomBytes, randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { newRoll, pushRoll } from './dice.js';
import { blankSheet, sanitizeSheet } from './sheet.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'rooms.json');
const MAX_IMAGE = 6_000_000; // bytes of data URL
const LOG_CAP = 300;
const COLORS = ['#d9b72b', '#5c9a3a', '#3f8fb0', '#c4572a', '#9a5cc4', '#c43a6a', '#2ab0a0', '#e08a2c'];

// ---------- persistence ----------
let rooms = {};
try {
  rooms = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
} catch {
  rooms = {};
}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(DATA_FILE + '.tmp', JSON.stringify(rooms));
      fs.renameSync(DATA_FILE + '.tmp', DATA_FILE);
    } catch (err) {
      console.error('Could not save rooms:', err);
    }
  }, 400);
}

// ---------- helpers ----------
const uid = (n = 10) => randomBytes(16).toString('base64url').slice(0, n);
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode() {
  let code;
  do code = Array.from({ length: 5 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');
  while (rooms[code]);
  return code;
}
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.trunc(Number(v) || 0)));
const isImage = (d) => typeof d === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,/.test(d) && d.length <= MAX_IMAGE;

function makeRoom(code) {
  return {
    code,
    createdAt: Date.now(),
    players: {},
    sheets: {},
    tokens: {},
    log: [],
    map: { bg: null, bgVersion: 0, grid: 70, cols: 24, rows: 16, fog: true, revealed: {} },
    handout: null,
  };
}

function addLog(room, entry) {
  room.log.push({ id: uid(), ts: Date.now(), ...entry });
  if (room.log.length > LOG_CAP) room.log.splice(0, room.log.length - LOG_CAP);
}

// sockets currently connected, per room
const live = new Map(); // code -> Set<socket>
function onlineIds(code) {
  const ids = new Set();
  for (const s of live.get(code) || []) ids.add(s.data.pid);
  return ids;
}

function tokenVisible(room, tok, p) {
  if (p.isGM || tok.owner === p.id) return true;
  if (tok.hidden) return false;
  if (!room.map.fog) return true;
  for (let dx = 0; dx < tok.size; dx++)
    for (let dy = 0; dy < tok.size; dy++) if (room.map.revealed[`${tok.x + dx},${tok.y + dy}`]) return true;
  return false;
}

function view(room, p) {
  const online = onlineIds(room.code);
  const { bg, ...map } = room.map;
  return {
    code: room.code,
    me: p.id,
    isGM: !!p.isGM,
    players: Object.values(room.players).map(({ id, name, color, isGM }) => ({ id, name, color, isGM, online: online.has(id) })),
    sheets: room.sheets,
    tokens: Object.values(room.tokens).filter((t) => tokenVisible(room, t, p)),
    log: room.log.filter((e) => !e.secret || p.isGM || e.by === p.id),
    map: { ...map, hasBg: !!bg },
    handoutTs: room.handout?.ts || null,
  };
}

function broadcast(room) {
  for (const s of live.get(room.code) || []) {
    const p = room.players[s.data.pid];
    if (p) s.emit('state', view(room, p));
  }
  save();
}

// ---------- server ----------
const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.get('/shared/sheet.js', (_req, res) => res.type('application/javascript').sendFile(path.join(__dirname, 'sheet.js')));
app.get('/health', (_req, res) => res.send('ok'));
const http = createServer(app);
const io = new Server(http, { maxHttpBufferSize: 8e6 });

io.on('connection', (socket) => {
  const ctx = () => {
    const room = rooms[socket.data.code];
    const p = room?.players[socket.data.pid];
    return room && p ? { room, p } : null;
  };
  // Wrap a handler so it only runs for a joined player (and optionally GM).
  const on = (event, { gm = false } = {}, fn) =>
    socket.on(event, (payload = {}, cb) => {
      const c = ctx();
      if (!c) return typeof cb === 'function' && cb({ error: 'Not in a game.' });
      if (gm && !c.p.isGM) return typeof cb === 'function' && cb({ error: 'Only the GM can do that.' });
      try {
        const res = fn(c.room, c.p, payload || {});
        if (typeof cb === 'function') cb(res || { ok: true });
      } catch (err) {
        console.error(event, err);
        if (typeof cb === 'function') cb({ error: 'Something went wrong.' });
      }
    });

  socket.on('room:create', (payload = {}, cb) => {
    const name = str(payload.name, 24) || 'GM';
    const code = newCode();
    const room = (rooms[code] = makeRoom(code));
    const gm = { id: uid(), key: uid(24), name, color: '#c4572a', isGM: true };
    room.players[gm.id] = gm;
    addLog(room, { type: 'system', text: `${name} opened the table.` });
    save();
    cb?.({ code, playerId: gm.id, key: gm.key });
  });

  socket.on('room:join', (payload = {}, cb) => {
    const code = str(payload.code, 8).toUpperCase();
    const room = rooms[code];
    if (!room) return cb?.({ error: 'No game with that code.' });
    let p = room.players[payload.playerId];
    if (!p || p.key !== payload.key) {
      const name = str(payload.name, 24);
      if (!name) return cb?.({ error: 'Pick a name first.' });
      const used = Object.values(room.players).map((x) => x.color);
      p = { id: uid(), key: uid(24), name, color: COLORS.find((c) => !used.includes(c)) || COLORS[randomInt(COLORS.length)], isGM: false };
      room.players[p.id] = p;
      room.sheets[p.id] = blankSheet(name);
      addLog(room, { type: 'system', text: `${name} entered the Zone.` });
    }
    // leave a previous room if any
    if (socket.data.code) {
      live.get(socket.data.code)?.delete(socket);
      socket.leave(socket.data.code);
    }
    socket.data = { code, pid: p.id };
    socket.join(code);
    if (!live.has(code)) live.set(code, new Set());
    live.get(code).add(socket);
    cb?.({ ok: true, code, playerId: p.id, key: p.key });
    if (room.map.bg) socket.emit('map:bg', { dataUrl: room.map.bg, version: room.map.bgVersion });
    broadcast(room);
  });

  socket.on('disconnect', () => {
    const set = live.get(socket.data.code);
    if (!set) return;
    set.delete(socket);
    const room = rooms[socket.data.code];
    if (room) broadcast(room);
  });

  // ----- chat and dice -----
  on('chat', {}, (room, p, { text }) => {
    text = str(text, 500);
    if (!text) return;
    addLog(room, { type: 'chat', by: p.id, name: p.name, color: p.color, text });
    broadcast(room);
  });

  on('roll', {}, (room, p, d) => {
    const roll = newRoll(d);
    if (!roll.base.length && !roll.skill.length && !roll.gear.length) return { error: 'Add some dice first.' };
    const attr = ['str', 'agi', 'wit', 'emp'].includes(d.attr) ? d.attr : null;
    addLog(room, { type: 'roll', by: p.id, name: p.name, color: p.color, label: str(d.label, 40), attr, secret: !!d.secret, ...roll });
    broadcast(room);
  });

  on('roll:push', {}, (room, p, { id }) => {
    const e = room.log.find((x) => x.id === id && x.type === 'roll');
    if (!e) return { error: 'Roll not found.' };
    if (e.by !== p.id && !p.isGM) return { error: 'Only the roller can push.' };
    if (e.pushed) return { error: 'Already pushed.' };
    pushRoll(e);
    const sheet = room.sheets[e.by];
    if (sheet && e.trauma > 0) {
      sheet.mp = Math.min(99, sheet.mp + e.trauma);
      if (e.attr) sheet.dmg[e.attr] = Math.min(sheet.attrs[e.attr], sheet.dmg[e.attr] + e.trauma);
      e.applied = true;
    }
    broadcast(room);
  });

  on('quick', {}, (room, p, { kind, secret }) => {
    const r = () => randomInt(1, 7);
    const value = kind === 'd66' ? `${r()}${r()}` : kind === 'd666' ? `${r()}${r()}${r()}` : String(r());
    addLog(room, { type: 'quick', by: p.id, name: p.name, color: p.color, kind: ['d6', 'd66', 'd666'].includes(kind) ? kind : 'd6', value, secret: !!secret });
    broadcast(room);
  });

  // ----- sheets -----
  on('sheet:update', {}, (room, p, { playerId, sheet }) => {
    if (!room.sheets[playerId]) return { error: 'No such sheet.' };
    if (playerId !== p.id && !p.isGM) return { error: 'Not your sheet.' };
    room.sheets[playerId] = sanitizeSheet(sheet);
    broadcast(room);
  });

  // ----- tokens -----
  on('token:add', {}, (room, p, t) => {
    if (!p.isGM && Object.values(room.tokens).some((x) => x.owner === p.id)) return { error: 'You already have a token.' };
    const size = int(t.size || 1, 1, 4);
    const tok = {
      id: uid(),
      label: str(t.label, 24) || (p.isGM ? 'Threat' : p.name),
      color: /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : p.color,
      owner: p.isGM ? (room.players[t.owner] ? t.owner : null) : p.id,
      x: int(t.x, 0, room.map.cols - size),
      y: int(t.y, 0, room.map.rows - size),
      size,
      hidden: p.isGM ? !!t.hidden : false,
    };
    // don't stack on top of another token: walk outward to the nearest free cell
    const taken = (x, y) => Object.values(room.tokens).some((o) => x < o.x + o.size && x + size > o.x && y < o.y + o.size && y + size > o.y);
    search: for (let r = 0; r < 12; r++)
      for (let dx = -r; dx <= r; dx++)
        for (let dy = -r; dy <= r; dy++) {
          const x = tok.x + dx, y = tok.y + dy;
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || x < 0 || y < 0 || x > room.map.cols - size || y > room.map.rows - size) continue;
          if (!taken(x, y)) { tok.x = x; tok.y = y; break search; }
        }
    room.tokens[tok.id] = tok;
    broadcast(room);
  });

  const canTouch = (p, tok) => tok && (p.isGM || tok.owner === p.id);

  on('token:move', {}, (room, p, { id, x, y }) => {
    const tok = room.tokens[id];
    if (!canTouch(p, tok)) return { error: 'Not your token.' };
    tok.x = int(x, 0, room.map.cols - tok.size);
    tok.y = int(y, 0, room.map.rows - tok.size);
    broadcast(room);
  });

  on('token:update', {}, (room, p, t) => {
    const tok = room.tokens[t.id];
    if (!canTouch(p, tok)) return { error: 'Not your token.' };
    if (t.label !== undefined) tok.label = str(t.label, 24) || tok.label;
    if (/^#[0-9a-f]{6}$/i.test(t.color)) tok.color = t.color;
    if (p.isGM) {
      if (t.hidden !== undefined) tok.hidden = !!t.hidden;
      if (t.size !== undefined) tok.size = int(t.size, 1, 4);
      if (t.owner !== undefined) tok.owner = room.players[t.owner] ? t.owner : null;
    }
    broadcast(room);
  });

  on('token:remove', {}, (room, p, { id }) => {
    if (!canTouch(p, room.tokens[id])) return { error: 'Not your token.' };
    delete room.tokens[id];
    broadcast(room);
  });

  // ----- map -----
  on('map:bg', { gm: true }, (room, _p, { dataUrl, width, height }) => {
    if (dataUrl === null) {
      room.map.bg = null;
    } else {
      if (!isImage(dataUrl)) return { error: 'Image too big or not an image.' };
      room.map.bg = dataUrl;
      room.map.cols = int(Math.ceil(width / room.map.grid), 4, 120);
      room.map.rows = int(Math.ceil(height / room.map.grid), 4, 120);
    }
    room.map.bgVersion++;
    io.to(room.code).emit('map:bg', { dataUrl: room.map.bg, version: room.map.bgVersion });
    broadcast(room);
  });

  on('map:settings', { gm: true }, (room, _p, s) => {
    if (s.grid !== undefined) room.map.grid = int(s.grid, 20, 300);
    if (s.cols !== undefined) room.map.cols = int(s.cols, 4, 120);
    if (s.rows !== undefined) room.map.rows = int(s.rows, 4, 120);
    if (s.fog !== undefined) room.map.fog = !!s.fog;
    broadcast(room);
  });

  on('fog:set', { gm: true }, (room, _p, { cells, reveal }) => {
    if (!Array.isArray(cells)) return;
    for (const c of cells.slice(0, 20000)) {
      const k = `${int(c[0], 0, 999)},${int(c[1], 0, 999)}`;
      if (reveal) room.map.revealed[k] = 1;
      else delete room.map.revealed[k];
    }
    broadcast(room);
  });

  on('fog:all', { gm: true }, (room, _p, { reveal }) => {
    room.map.revealed = {};
    if (reveal) for (let x = 0; x < room.map.cols; x++) for (let y = 0; y < room.map.rows; y++) room.map.revealed[`${x},${y}`] = 1;
    broadcast(room);
  });

  on('ping', {}, (room, p, { x, y }) => {
    io.to(room.code).emit('ping', { x: Number(x) || 0, y: Number(y) || 0, color: p.color, name: p.name });
  });

  // ----- handouts (show an image to everyone) -----
  on('handout', { gm: true }, (room, _p, { title, dataUrl }) => {
    if (dataUrl && !isImage(dataUrl)) return { error: 'Image too big or not an image.' };
    room.handout = dataUrl ? { title: str(title, 80), dataUrl, ts: Date.now() } : null;
    io.to(room.code).emit('handout', room.handout);
    broadcast(room);
  });

  on('handout:get', {}, (room) => {
    socket.emit('handout', room.handout);
  });

  // ----- GM housekeeping -----
  on('player:remove', { gm: true }, (room, p, { playerId }) => {
    const target = room.players[playerId];
    if (!target || target.isGM) return { error: 'Cannot remove that player.' };
    delete room.players[playerId];
    delete room.sheets[playerId];
    for (const t of Object.values(room.tokens)) if (t.owner === playerId) t.owner = null;
    for (const s of live.get(room.code) || []) if (s.data.pid === playerId) s.disconnect(true);
    addLog(room, { type: 'system', text: `${target.name} left the table.` });
    broadcast(room);
  });

  on('log:clear', { gm: true }, (room) => {
    room.log = [];
    addLog(room, { type: 'system', text: 'The GM cleared the log.' });
    broadcast(room);
  });
});

http.listen(PORT, () => console.log(`Zone Table running on http://localhost:${PORT}`));

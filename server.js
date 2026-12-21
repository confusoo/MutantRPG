import { crossing, departure } from './departure.js';
// Zone Table: real-time virtual table server (Express + Socket.IO).
// All game state lives in memory and is saved to a JSON file so a campaign
// survives restarts. The server is authoritative for dice and permissions.
import { hatch } from './ark-map.js';
import { releaseInfo } from './release.js';
import { ensureTable, rot } from './mesa-core.js';
import { dispatch, mesaView, cancelUndo } from './mesa.js';
import { initiative, march, settleFight } from './conflict.js';
import { specialist, isMerchant } from './public/livro.js';
import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { randomBytes, randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { newRoll, pushRoll } from './dice.js';
import { blankSheet, sanitizeSheet } from './sheet.js';
import { createAuth } from './auth.js';
import { createAgentReady } from './agent-ready.js';
import { ensureSectors, activeSector, tokenOnMap, currentLevel, currentLight, tokenVisible, sectorView, sectorMove, registerSectorHandlers, viewLevel, tokLevel, fogOf, lighting } from './sectors.js';
import { blockedBy } from './sector-rules.js';
import { createItemHelpers, lootState } from './items-server.js';
import { createStore } from './store.js';
import { createAdmin } from './admin.js';
import { registerBlackjack, bjView, isDealer } from './blackjack.js';
import { registerTalk, talkView, endUnavailableTalks } from './talk.js';
import { registerInteract, shopVisit, publicDetails, rumourFor } from './interact.js';
import { SHOPS, sells } from './public/shops.js';
import { registerCall, leaveCall } from './call.js';
import { registerVoice } from './voice.js';
import { registerLore } from './lore.js';
import { registerTrail } from './trail.js';
import { registerJourney, pending as journeyPending, roadGuard } from './journey.js';
import { registerRecap } from './recap.js';
import { registerScene, sceneView, tokenForView, isStuck, solidAt, afterMove } from './scene.js';
import { placePeople, registerArc } from './compendium.js';
import { isVehicle, vehicleOf, moveVehicle, syncVehicles, travel } from './vehicles.js';
import { sectorHooks } from './sectors.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const MAX_IMAGE = 6_000_000; // bytes of data URL
const LOG_CAP = 300;
const MAX_TOKEN_IMG = 150_000; // ~256px JPEG portrait
const PHASE_NAMES = { ark: 'In the Ark', journey: 'Into the Zone', sector: 'Exploring', encounter: 'Encounter', combat: 'Combat', home: 'Back home' };
const COLORS = ['#d9b72b', '#5c9a3a', '#3f8fb0', '#c4572a', '#9a5cc4', '#c43a6a', '#2ab0a0', '#e08a2c'];

// ---------- persistence ----------
// No top-level await here: some hosts (LiteSpeed's lsnode) load this file with require().
let store = null;
let rooms = {};
const settings = { locked: false }; // admin switches, kept in storage
const ready = createStore({ dataDir: DATA_DIR }).then(async (s) => {
  store = s;
  rooms = await s.loadRooms();
  for (const room of Object.values(rooms)) {
    if (!room.table?.fight) continue;
    ensureTable(room);
    const outcome = settleFight(room);
    if (outcome) {
      room.table.seq++;
      addLog(room, { type: 'system', text: outcome });
      save();
    }
  }
  Object.assign(settings, await s.loadSettings());
  console.log(`Storage: ${store.kind}, ${Object.keys(rooms).length} room(s) loaded.`);
});
let saveTimer = null;
let saving = Promise.resolve();
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saving = saving
      .then(() => store.saveRooms(rooms))
      .catch((err) => console.error('Could not save rooms:', err.message));
  }, store?.kind === 'mysql' ? 1500 : 400);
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
    map: { bg: null, bgVersion: 0, grid: 70, cols: 24, rows: 16, fog: true, dynamicLight: false, lightRadius: 5, revealed: {}, sectorId: null },
    sectors: {},
    handout: null,
    campaign: blankCampaign(),
  };
}

function blankCampaign() {
  return {
    phase: 'ark',
    sector: { name: '', rot: 1, notes: '' },
    ark: { food: 0, culture: 0, tech: 0, war: 0, projects: [] },
    init: { round: 0, turn: 0, list: [], highFirst: true },
    guideDone: {},
    guidePages: {},
    bookmarks: [],
    hasBook: false,
    sounds: [],
  };
}
// rooms saved before the campaign tools existed get them on load
function ensureCampaign(room) {
  room.campaign ||= {};
  for (const [k, v] of Object.entries(blankCampaign())) if (room.campaign[k] === undefined) room.campaign[k] = v;
  lootState(room.campaign);
  for (const sh of Object.values(room.sheets || {})) {
    sh.items ||= [];
    sh.res ||= { grub: 0, water: 0, bullets: 0, booze: 0 };
  }
  return room;
}

function addLog(room, entry) {
  room.log.push({ id: uid(), ts: Date.now(), ...entry });
  if (room.log.length > LOG_CAP) room.log.splice(0, room.log.length - LOG_CAP);
}

// sockets currently connected, per room
const seatGraceMs = Math.max(1000, Number(process.env.BLACKJACK_GRACE_MS) || 60000);
const seatTimers = new WeakMap();
const live = new Map(); // code -> Set<socket>
function onlineIds(code) {
  const ids = new Set();
  for (const s of live.get(code) || []) ids.add(s.data.pid);
  return ids;
}

function ping(room, marker) {
  const key = Math.floor(marker.x) + ',' + Math.floor(marker.y);
  for (const socket of live.get(room.code) || []) {
    const player = room.players[socket.data.pid];
    if (!player) continue;
    const light = currentLight(room, player);
    if (!light || light[key]) socket.emit('ping', marker);
  }
}

// A visit belongs to a single connected seat and ends when the NPC leaves view
// (the Mercante token) or when the player walks away from a shop counter (a map
// spot carrying `shop`, see interact.js). Returns { id, shop } or null.
function visit(room, player, socket, light = currentLight(room,player)) {
  const open = room.table.book && !room.table.fight && ['ark', 'home'].includes(room.campaign.phase);
  if (socket.data.merchant) {
    const token = room.tokens[socket.data.merchant];
    if (open && isMerchant(token) && tokenOnMap(room, token) && tokenVisible(room, token, player, light))
      return { id: token.id, shop: 'feira' };
    delete socket.data.merchant;
  }
  if (!open) {
    delete socket.data.spot;
    return null;
  }
  const spot = shopVisit(room, player, socket);
  return spot ? { id: spot.id, shop: spot.shop } : null;
}
const visiting = (room, player, socket, light) => visit(room, player, socket, light)?.id || null;

// Only borrow a player's map visibility. All commands, sheets and secrets
// continue to use the authenticated seat.
function combatLens(room,p) {
  const f = room.table.fight;
  if (!f?.id || p.isGM) return p;
  const owner = room.tokens[f.active]?.owner;
  const lens = room.players[owner];
  return lens && !lens.isGM ? lens : p;
}

function view(room, p, socket) {
  ensureSectors(room);
  ensureCampaign(room);
  const table = mesaView(room, p);
  const lens = combatLens(room,p);
  const light = currentLight(room, lens);
  const level = viewLevel(room, lens); // the floor this person looks at
  if (light && table.path?.hint && !light[table.path.hint.join(',')])
    table.path = { ...table.path, hint: undefined };
  if (!p.isGM) {
    const v = visit(room, p, socket, light);
    table.merchant = v?.id || null;
    table.shop = v?.shop || null;
    if (!table.merchant) table.stock = {};
    for (const id of Object.keys(table.npc)) {
      const t = room.tokens[id];
      if (!t || !tokenOnMap(room,t,level) || !tokenVisible(room,t,lens,light)) delete table.npc[id];
    }
  }
  const sectorData = sectorView(room, lens, light);
  if (sectorData.sector && level===0) sectorData.sector.departure = departure(room,p);
  if (!p.isGM && sectorData.sector) sectorData.sector.details = publicDetails(sectorData.sector.details);
  journeyPending(room);
  const camp = campaignView(ensureCampaign(room).campaign, p);
  if (!p.isGM && table.book) {
    camp.sector = { ...camp.sector, notes: '', rot: sectorData.sector ? (table.path?.rot ?? '?') : camp.sector.rot };
    if (sectorData.sector) sectorData.sector.rot = camp.sector.rot;
  }
  const online = onlineIds(room.code);
  const { bg, classic, ...map } = room.map;
  Object.assign(map, lighting(room, level));
  if (p.isGM && map.dynamicLight) {
    map.preview = {};
    const owners = new Set(Object.values(room.tokens).filter(t => t.owner && tokenOnMap(room,t,level)).map(t => t.owner));
    for (const id of owners) {
      const player = room.players[id];
      if (player && viewLevel(room, player) === level) Object.assign(map.preview, currentLight(room, player));
    }
  }
  if (light) {
    map.revealed = light;
  } else if (room.map.sectorId) map.revealed = fogOf(room, activeSector(room), level);
  return {
    code: room.code,
    me: p.id,
    isGM: !!p.isGM,
    players: Object.values(room.players).map(({ id, name, color, isGM }) => ({ id, name, color, isGM, online: online.has(id) })),
    table,
    sheets: table.book && !p.isGM ? publicSheets(room, p) : room.sheets,
    hasDog: Object.values(room.tokens).some(t => t.handler === p.id),
    tokens: Object.values(room.tokens)
      .filter((t) => tokenOnMap(room, t, level) && tokenVisible(room, t, lens, light))
      // players only learn that an NPC has something to say, never the script itself
      .map((t) => (p.isGM || (!t.talk && !t.talkDone) ? t : (({ talk, talkDone, ...rest }) => ({ ...rest, talks: !!talk }))(t)))
      // an effect marked secret (the voices) shows only to its player and the GM
      .map((t) => tokenForView(t, p)),
    log: room.log.filter((e) => !e.secret || p.isGM || e.by === p.id),
    map: { ...map, hasBg: !!bg },
    handoutTs: room.handout?.ts || null,
    campaign: camp,
    ...sectorData,
    bj: bjView(room, p),
    talk: talkView(room, p, (t) => tokenOnMap(room, t, level) && tokenVisible(room, t, p, light)),
    scene: sceneView(room, p, light),
  };
}

function publicSheets(room, p) {
  return Object.fromEntries(
    Object.entries(room.sheets).map(([id, s]) => [
      id,
      {
        ...s,
        items: s.items.map((i) =>
          i.understood
            ? i
            : {
                id: i.id,
                src: 'artifact',
                name: 'Unknown artifact',
                pt: 'Artefato desconhecido',
                kind: 'artifact',
                teaser: i.teaser,
                teaserPt: i.teaserPt,
                understood: false,
                weight: i.weight,
                failed: i.failed?.includes(p.id) ? [p.id] : [],
                devBonus: {},
                slot: '',
                doses: null,
              },
        ),
      },
    ]),
  );
}
function campaignView(c, p) {
  if (p.isGM) return c;
  // Campaign state is also delivered through the regular room snapshot. Keep
  // this allowlist deliberately small: Zone geography, future threats, guide
  // progress and private notes belong to the GM until they are revealed.
  return {
    phase: c.phase,
    sector: { name: c.sector?.name || '', rot: c.sector?.rot ?? 1, notes: '' },
    ark: c.ark,
    init: c.init,
    hasBook: !!c.hasBook,
    sounds: c.sounds || [],
    journeyProposals: (c.journeyProposals || []).map((x) => ({ id: x.id, toName: x.toName, byName: x.byName, createdAt: x.createdAt, mine: x.by === p.id })),
  };
}

function emitTo(room, pid, event, data) {
  for (const s of live.get(room.code) || []) if (s.data.pid === pid) s.emit(event, data);
}
const items = createItemHelpers({ uid, addLog, broadcast: (r) => broadcast(r), ensureCampaign, emitTo });
// Used by other features (e.g. sector maps) to hand a found thing to a player.
export const giveLoot = items.giveLoot;

// the group's vehicles drive along to the next sector
sectorHooks.afterSwitch.push((room, from, to) => travel(room, from, to, (text) => addLog(room, { type: 'system', text })));

// walking sends a step every ~180 ms per player: gather them into one update
const FACING = ['down', 'left', 'right', 'up'];
const soon = new Map();
function broadcastSoon(room) {
  if (soon.has(room.code)) return;
  soon.set(room.code, setTimeout(() => broadcast(room), 40));
}
// Atlas maps are large and their terrain rarely changes, so a socket that has
// opted in (atlas:cache) gets the terrain only when it differs from the last
// copy sent to it. The comparison uses the same strings and arrays the room
// holds, so it costs a few reference checks rather than a serialization.
const TERRAIN = ['tiles', 'below', 'details', 'buildings', 'volumes'];
function sendState(room, p, s) {
  const state = view(room, p, s), sec = state.sector;
  if (s.data.atlasCache && sec?.templateId) {
    const mark = [sec.id, sec.floor, ...TERRAIN.map((k) => sec[k])];
    const last = s.data.terrain;
    if (last && last.length === mark.length && last.every((v, i) => v === mark[i])) {
      sec.cachedTerrain = true;
      for (const k of TERRAIN) delete sec[k];
    } else s.data.terrain = mark;
  } else delete s.data.terrain;
  s.emit('state', state);
}
function broadcast(room) {
  endUnavailableTalks(room);
  syncVehicles(room);
  clearTimeout(soon.get(room.code));
  soon.delete(room.code);
  for (const s of live.get(room.code) || []) {
    const p = room.players[s.data.pid];
    if (p) sendState(room, p, s);
  }
  save();
}

// ---------- server ----------
const auth = createAuth();
const app = express();
app.set('trust proxy', 1);
auth.routes(app, express);
app.use(createAgentReady({ publicDir: path.join(__dirname, 'public'), isLoggedIn: auth.loggedIn }).middleware);
app.use(auth.guard);
const release = releaseInfo(__dirname, process.env.DEPLOY_ID || process.env.RENDER_DEPLOY_ID || process.env.RAILWAY_DEPLOYMENT_ID);
app.get('/release.json', (_req, res) => res.set('Cache-Control', 'no-store').json(release));
createAdmin({
  rooms: () => rooms,
  onlineCount: (code) => onlineIds(code).size,
  settings,
  saveSettings: () => store.saveSettings(settings),
  storeInfo: async () => {
    const books = {};
    try { for (const f of fs.readdirSync(BOOK_DIR)) if (f.endsWith('.pdf')) books[f.slice(0, -4)] = fs.statSync(path.join(BOOK_DIR, f)).size; } catch { /* no books yet */ }
    return { kind: store.kind, blobs: await store.blobSizes(), books };
  },
  deleteRoom: async (code) => {
    for (const s of live.get(code) || []) { leaveCall(s); s.emit('room:closed'); s.data.code = null; s.leave(code); }
    live.delete(code);
    delete rooms[code];
    clearTimeout(saveTimer);
    await saving; // a save already running must not write the room back
    await store.deleteRoom(code);
    fs.rmSync(bookPath(code), { force: true });
    console.log(`Admin deleted game ${code}.`);
    save();
  },
}).routes(app, express);
app.use('/vendor/rnnoise', express.static(path.join(__dirname, 'node_modules/@sapphi-red/web-noise-suppressor/dist')));
app.use('/vendor/addons', express.static(path.join(__dirname, 'node_modules/three/examples/jsm')));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three/build')));
app.use(express.static(path.join(__dirname, 'public')));
for (const f of ['sheet.js', 'items.js', 'sector-rules.js', 'salvage.js']) app.get('/shared/' + f, (_req, res) => res.type('application/javascript').sendFile(path.join(__dirname, f)));
// sector-rules.js imports the camp's props from ./public/camp.js
app.get('/shared/public/relics.js', (_req, res) => res.type('application/javascript').sendFile(path.join(__dirname, 'public/relics.js')));
app.get('/shared/public/camp.js', (_req, res) => res.type('application/javascript').sendFile(path.join(__dirname, 'public/camp.js')));
app.get('/shared/public/hull.js', (_req, res) => res.type('application/javascript').sendFile(path.join(__dirname, 'public/hull.js')));
// ----- rules book: the GM's own PDF, stored on this server only, GM-only access -----
const BOOK_DIR = path.join(DATA_DIR, 'books');
const bookPath = (code) => path.join(BOOK_DIR, `${code.replace(/[^A-Z0-9]/g, '')}.pdf`);
function gmFromReq(req) {
  const room = rooms[String(req.params.code || '').toUpperCase()];
  const p = room?.players[req.get('x-player-id') || req.query.pid];
  const key = req.get('x-key') || req.query.key;
  return room && p && p.isGM && p.key === key ? room : null;
}
app.post('/api/rooms/:code/book', express.raw({ type: 'application/pdf', limit: '250mb' }), (req, res) => {
  const room = gmFromReq(req);
  if (!room) return res.status(403).json({ error: 'Only the GM can upload the book.' });
  if (!req.body?.length || req.body.subarray(0, 5).toString() !== '%PDF-') return res.status(400).json({ error: 'That is not a PDF.' });
  fs.mkdirSync(BOOK_DIR, { recursive: true });
  fs.writeFileSync(bookPath(room.code), req.body);
  ensureCampaign(room).campaign.hasBook = true;
  broadcast(room);
  res.json({ ok: true });
});
app.get('/api/rooms/:code/book', (req, res) => {
  const room = gmFromReq(req);
  if (!room) return res.status(403).send('GM only');
  if (!fs.existsSync(bookPath(room.code))) return res.status(404).send('No book uploaded');
  res.set('Cache-Control', 'private, no-store');
  res.sendFile(bookPath(room.code));
});
app.delete('/api/rooms/:code/book', (req, res) => {
  const room = gmFromReq(req);
  if (!room) return res.status(403).json({ error: 'GM only' });
  fs.rmSync(bookPath(room.code), { force: true });
  ensureCampaign(room).campaign.hasBook = false;
  broadcast(room);
  res.json({ ok: true });
});
// ----- soundboard: the GM uploads short sounds; everyone at the table can fetch them -----
const MAX_SOUND = 5 * 1024 * 1024;
const MAX_SOUNDS = 40;
function playerFromReq(req) {
  const room = rooms[String(req.params.code || '').toUpperCase()];
  const p = room?.players[req.get('x-player-id') || req.query.pid];
  const key = req.get('x-key') || req.query.key;
  return room && p && p.key === key ? { room, p } : null;
}
app.post('/api/rooms/:code/sounds', express.raw({ type: 'audio/*', limit: MAX_SOUND }), async (req, res) => {
  const room = gmFromReq(req);
  if (!room) return res.status(403).json({ error: 'Only the GM can add sounds.' });
  const mime = String(req.get('content-type') || '').split(';')[0];
  if (!/^audio\/[\w.+-]+$/.test(mime) || !req.body?.length) return res.status(400).json({ error: 'That is not a sound file.' });
  const c = ensureCampaign(room).campaign;
  if (c.sounds.length >= MAX_SOUNDS) return res.status(400).json({ error: 'The soundboard is full.' });
  const id = uid(16);
  try {
    await store.putBlob(id, room.code, mime, req.body);
  } catch (err) {
    console.error('sound upload', err.message);
    return res.status(500).json({ error: 'Could not store the sound.' });
  }
  c.sounds.push({ id, name: str(req.query.name, 24) || 'Sound', emoji: str(req.query.emoji, 4), loop: req.query.loop === '1' });
  broadcast(room);
  res.json({ ok: true, id });
});
app.get('/api/rooms/:code/sounds/:id', async (req, res) => {
  const who = playerFromReq(req);
  if (!who || !ensureCampaign(who.room).campaign.sounds.some((x) => x.id === req.params.id)) return res.status(404).send('No such sound');
  const blob = await store.getBlob(req.params.id).catch(() => null);
  if (!blob) return res.status(404).send('No such sound');
  res.set('Cache-Control', 'private, max-age=86400');
  res.type(blob.mime).send(blob.data);
});
app.delete('/api/rooms/:code/sounds/:id', async (req, res) => {
  const room = gmFromReq(req);
  if (!room) return res.status(403).json({ error: 'GM only' });
  const c = ensureCampaign(room).campaign;
  c.sounds = c.sounds.filter((x) => x.id !== req.params.id);
  await store.deleteBlob(req.params.id).catch(() => {});
  broadcast(room);
  res.json({ ok: true });
});
app.use('/vendor/pdfjs', express.static(path.join(__dirname, 'node_modules/pdfjs-dist/build')));
const BOOT = uid(6); // tells apart copies of the app, if a host starts more than one
app.get('/health', (_req, res) => res.send(`ok ${BOOT}`));
const http = createServer(app);
const io = new Server(http, { maxHttpBufferSize: 8e6, allowRequest: auth.allowSocket });

io.on('connection', (socket) => {
  // The client asks for the full terrain again when its copy does not match.
  socket.on('atlas:cache', () => {
    socket.data.atlasCache = true;
    delete socket.data.terrain;
    const room = rooms[socket.data.code], p = room?.players[socket.data.pid];
    if (p) sendState(room, p, socket);
  });
  // Ephemeral intent is never dispatched, logged or persisted.
  let previewAt = 0;
  socket.on('combat:preview', data => {
    const c = ctx();
    if (!c || !data || Date.now()-previewAt < 40) return;
    previewAt = Date.now();
    const {room,p} = c, f = room.table?.fight;
    if (!f?.id || f.pending || data.seq !== room.table.seq || data.fight !== f.id) return;
    const actor = room.tokens[f.active];
    if (!actor || actor.owner !== p.id || p.isGM || actor.id !== data.actor) return;
    const preview = {actor:actor.id, fight:f.id, seq:data.seq, x:actor.x, y:actor.y};
    if (typeof data.target === 'string' && data.target) {
      const t = room.tokens[data.target];
      if (!t || !f.turn[t.id] || !tokenOnMap(room,t,viewLevel(room,p)) || !tokenVisible(room,t,p)) return;
      preview.target = t.id;
    } else if (typeof data.cell === 'string' && /^\d{1,4},\d{1,4}$/.test(data.cell)) {
      const [x,y] = data.cell.split(',').map(Number);
      const light = currentLight(room,p);
      if (x >= room.map.cols || y >= room.map.rows || (light && !light[data.cell])) return;
      preview.cell = data.cell;
    } else if (data.command === 'weapon' || data.command === 'move') preview.command = data.command;
    for (const other of live.get(room.code) || []) {
      if (other !== socket) other.emit('combat:preview',preview);
    }
  });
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
        const m = ensureTable(c.room);
        if (event !== 'mesa') {
          if (m.fight?.id && event==='item:equip' && !c.p.isGM)
            return cb?.({ error:'Use o comando Arma durante o conflito.' });
          if (m.book) {
            const admin = c.p.isGM;
            if (!m.tiger && event.startsWith('bj:') && event !== 'bj:leave') return cb?.({ error: 'El Tigre desativado.' });
            if (m.fight && ['talk:open', 'talk:choose'].includes(event)) return cb?.({ error: 'No time to talk in a fight.' });
            if (!admin && ['res:set', 'item:add', 'item:update'].includes(event))
              return cb?.({ error: 'Peça ao Mestre ou use a Feira.' });
            if (!m.customScrap && event.startsWith('loot:') && payload?.src === 'scrap')
              return cb?.({ error: 'Use Ações → Sessão → Entregar sucata (D666).' });
            if (!admin && (m.fight || m.jobs[c.p.id]) && ['roll:push', 'job:finish'].includes(event))
              return cb?.({ error: 'Resolva a ação assistida primeiro.' });
            if (event === 'roll' && payload?.job && !(m.legacyUpgrade && payload.job.type === 'upgrade'))
              return cb?.({ error: 'Use Ações → Bancada.' });
            if (Object.keys(m.jobs).length && /^(sector:|journey:(go|arrive|cancel)|player:remove|camp:ark)/.test(event))
              return cb?.({ error: 'Conclua os testes em andamento.' });
            if (
              m.fight &&
              (/^(init:|sector:|journey:(go|arrive|cancel)|token:remove|token:update|camp:phase|player:remove)/.test(event) ||
                (!admin && ['item:use', 'item:give', 'item:drop', 'item:donate', 'item:equip', 'armor:roll'].includes(event)))
            )
              return cb?.({ error: 'Resolva pela janela do conflito.' });
            if (m.jobs[payload?.playerId] && /^(item:|sheet:update)/.test(event))
              return cb?.({ error: 'Resolva a rolagem em andamento.' });
          }
          if (!['ping', 'handout:get', 'chat', 'merchant:open', 'merchant:close', 'spot:use', 'spot:leave', 'trail:get', 'journey:quote', 'journey:pending'].includes(event)) cancelUndo(c.room);
          const guard = roadGuard(c.room, event, payload);
          if (guard) return cb?.({ error: guard });
        }
        const res = fn(c.room, c.p, payload || {});
        if (typeof cb === 'function') cb(res || { ok: true });
      } catch (err) {
        console.error(event, err);
        if (typeof cb === 'function') cb({ error: 'Something went wrong.' });
      }
    });

  socket.on('room:create', (payload = {}, cb) => {
    if (settings.locked) return cb?.({ error: 'New games are closed for now. Ask the admin.' });
    const name = str(payload.name, 24) || 'GM';
    const code = newCode();
    const room = (rooms[code] = makeRoom(code));
    room.table = { book: payload.book === true };
    ensureTable(room);
    room.openedBy = name;
    const gm = { id: uid(), key: uid(24), name, color: '#c4572a', isGM: true };
    room.players[gm.id] = gm;
    addLog(room, { type: 'system', text: '{name} opened the table.', args: { name } });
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
      cancelUndo(room);
      room.players[p.id] = p;
      room.sheets[p.id] = blankSheet(name);
      addLog(room, { type: 'system', text: '{name} entered the Zone.', args: { name } });
    }
    // leave a previous room if any
    if (socket.data.code) {
      leaveCall(socket);
      live.get(socket.data.code)?.delete(socket);
      checkSeat(rooms[socket.data.code], socket.data.pid);
      socket.leave(socket.data.code);
    }
    // a new seat starts without a terrain copy; the cache opt-in stays
    socket.data = { code, pid: p.id, atlasCache: socket.data.atlasCache };
    socket.join(code);
    if (!live.has(code)) live.set(code, new Set());
    live.get(code).add(socket);
    for (const pid of Object.keys(room.bj || {})) checkSeat(room, pid);
    cb?.({ ok: true, code, playerId: p.id, key: p.key });
    if (room.map.bg) socket.emit('map:bg', { dataUrl: room.map.bg, version: room.map.bgVersion });
    broadcast(room);
  });

  function checkSeat(room, pid) {
    const hand = room?.bj?.[pid];
    if (!hand) return;
    if (onlineIds(room.code).has(pid)) {
      clearTimeout(seatTimers.get(hand));
      seatTimers.delete(hand);
    } else if (!seatTimers.has(hand)) {
      const timer = setTimeout(() => {
        seatTimers.delete(hand);
        if (room.bj?.[pid] === hand && !onlineIds(room.code).has(pid)) blackjack.leave(room, { id: pid });
      }, seatGraceMs);
      seatTimers.set(hand, timer.unref());
    }
  }

  socket.on('disconnect', () => {
    const set = live.get(socket.data.code);
    if (!set) return;
    set.delete(socket);
    const room = rooms[socket.data.code];
    checkSeat(room, socket.data.pid);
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
    const extra = {};
    // rolling with an item: its current bonus is the gear dice
    const item = d.itemId && room.sheets[p.id]?.items.find((i) => i.id === d.itemId);
    if (item) {
      if (room.table?.book && (!item.understood || item.spent || item.oneUse || room.table.fight))
        return { error: 'Use Ações para resolver este item.' };
      d = { ...d, gear: item.understood ? item.bonus : 0 };
      Object.assign(extra, { itemId: item.id, itemName: item.name });
    }
    if (d.job) {
      const j = items.prepareJob(room, p, d.job);
      if (j?.error) return j;
      if (j?.job) extra.job = j.job;
    }
    const roll = newRoll(d);
    if (!roll.base.length && !roll.skill.length && !roll.gear.length) return { error: 'Add some dice first.' };
    const attr = ['str', 'agi', 'wit', 'emp'].includes(d.attr) ? d.attr : null;
    addLog(room, { type: 'roll', by: p.id, name: p.name, color: p.color, label: str(d.label, 40), attr, secret: !!d.secret, ...extra, ...roll });
    broadcast(room);
  });

  on('job:finish', {}, (room, p, { id }) => {
    const e = room.log.find((x) => x.id === id && x.type === 'roll' && x.job);
    if (!e) return { error: 'Roll not found.' };
    if (e.by !== p.id && !p.isGM) return { error: 'Only the roller can do that.' };
    if (e.job.done) return { error: 'Already done.' };
    e.job.result = items.finishJob(room, e);
    e.job.done = true;
    broadcast(room);
  });

  on('roll:push', {}, (room, p, { id }) => {
    const e = room.log.find((x) => x.id === id && x.type === 'roll');
    if (!e) return { error: 'Roll not found.' };
    if (e.by !== p.id && !p.isGM) return { error: 'Only the roller can push.' };
    if (e.pushed) return { error: 'Already pushed.' };
    if (e.job?.done) return { error: 'Already done.' };
    pushRoll(e);
    const it = e.itemId && room.sheets[e.by]?.items.find((i) => i.id === e.itemId);
    if (it && e.gearDamage) it.bonus = Math.max(0, it.bonus - e.gearDamage);
    const sheet = room.sheets[e.by];
    if (sheet && e.trauma > 0) {
      sheet.mp = Math.min(99, sheet.mp + e.trauma);
      if (e.attr) sheet.dmg[e.attr] = Math.min(sheet.attrs[e.attr], sheet.dmg[e.attr] + e.trauma);
      e.applied = true;
    }
    broadcast(room);
  });

  on('quick', {}, (room, p, { kind, secret, label }) => {
    const r = () => randomInt(1, 7);
    const value = kind === 'd66' ? `${r()}${r()}` : kind === 'd666' ? `${r()}${r()}${r()}` : String(r());
    addLog(room, { type: 'quick', by: p.id, name: p.name, color: p.color, kind: ['d6', 'd66', 'd666'].includes(kind) ? kind : 'd6', label: str(label, 40), value, secret: !!secret });
    broadcast(room);
  });

  // ----- sheets -----
  on('sheet:mutations', {}, (room, p, { playerId, mutations, previous }) => {
    const sheet = room.sheets[playerId], m = room.table;
    if (!sheet || (!p.isGM && (playerId !== p.id || (m.book && (m.started || m.ended || m.fight)))) || m.jobs[playerId])
      return { error: 'Edição indisponível.' };
    if (sheet.mutations !== previous || typeof mutations !== 'string' || mutations.length > 2000)
      return { error: 'Confira a ficha e tente novamente.' };
    sheet.mutations = mutations.trim();
    broadcast(room);
  });

  on('sheet:update', {}, (room, p, { playerId, sheet, seq }) => {
    if (!room.sheets[playerId]) return { error: 'No such sheet.' };
    if (playerId !== p.id && !p.isGM) return { error: 'Not your sheet.' };
    // items and resources change through their own events, never through a whole-sheet save
    const old = room.sheets[playerId];
    if (room.table?.book && !sheet) return { error: 'Ficha inválida.' };
    if (room.table?.book && !p.isGM && room.table.fight) return { error: 'Edição suspensa durante o conflito.' };
    if (room.table?.book && seq !== undefined && seq !== room.table.seq) return { error: 'A mesa mudou. Reabra a ficha para editar.' };
    const changes = sanitizeSheet(sheet);
    if (room.table?.book) {
      if (!p.isGM && (room.table.started || room.table.ended)) {
        for (const k of Object.keys(changes)) if (!['name', 'dream', 'relationships', 'notes', 'gear'].includes(k)) delete changes[k];
      }
      if (specialist[changes.role]) {
        [changes.roleSkill.name, changes.roleSkill.attr] = specialist[changes.role];
      }
    }
    room.sheets[playerId] = {
      ...old,
      ...changes,
      items: old.items || [],
      res: old.res || sanitizeSheet({}).res,
      avatar: old.avatar || null,
    };
    if (Object.keys(old.attrs).every(k=>room.sheets[playerId].attrs[k]>room.sheets[playerId].dmg[k])) delete room.sheets[playerId].doctorTried;
    if (room.sheets[playerId].role !== 'Dog Handler') {
      for (const t of Object.values(room.tokens)) if (t.handler === playerId) delete room.tokens[t.id];
    }
    broadcast(room);
  });

  // a picture for the sheet and the backpack window (own upload; null = the role's drawing)
  on('avatar:set', {}, (room, p, { playerId, img }) => {
    if (!room.sheets[playerId]) return { error: 'No such sheet.' };
    if (playerId !== p.id && !p.isGM) return { error: 'Not your sheet.' };
    if (img && !(isImage(img) && img.length <= MAX_TOKEN_IMG)) return { error: 'Image too big or not an image.' };
    room.sheets[playerId].avatar = img || null;
    broadcast(room);
  });

  on('merchant:open', {}, (room, p, { id }) => {
    if (p.isGM || typeof id !== 'string') return { error: 'Selecione o Mercante.' };
    socket.data.merchant = id;
    delete socket.data.spot;
    if (!visiting(room, p, socket)) return { error: 'O Mercante só atende na Arca, fora de combate.' };
    sendState(room, p, socket);
  });
  on('merchant:close', {}, (room, p) => {
    delete socket.data.merchant;
    sendState(room, p, socket);
  });

  on('mesa', {}, (room, p, z) => {
    if (z.op === 'commission' && visit(room, p, socket)?.shop !== 'oficina')
      return { error: 'Visite o Engenhoqueiro na Oficina da Arca.' };
    if (z.op === 'clinic' && (!room.tokens[z.id] || !tokenVisible(room,room.tokens[z.id],p))) return {error:'Médico indisponível.'};
    const v = (z.op === 'order' || (z.op === 'check' && z.kind === 'deal')) && visit(room, p, socket);
    if ((z.op === 'order' || (z.op === 'check' && z.kind === 'deal')) && !v)
      return { error: 'Toque no Mercante no mapa para abrir a Feira.' };
    if (z.op === 'order' && !sells(v.shop, z.key)) return { error: 'Este balcão não vende isso.' };
    try {
      const msg = dispatch(room, p, z);
      addLog(room, { type: 'system', text: msg });
      const out = { ok: true, msg };
      // a drink paid at the bar comes with what the barkeeper heard
      if (z.op === 'order' && SHOPS[v.shop]?.rumourFor === z.key && !/Proposta/.test(msg)) out.rumour = rumourFor(room);
      broadcast(room);
      return out;
    } catch (error) {
      return { error: error.message };
    }
  });
  items.register(on);
  const blackjack = registerBlackjack(on, { broadcast, addLog, uid, giveLoot: items.giveLoot });
  const talk = registerTalk(on, { broadcast, addLog, giveLoot: items.giveLoot, tokenVisible, blackjack,
    depart(room, npc, action) {
      for (const sock of live.get(room.code) || []) {
        const viewer = room.players[sock.data.pid];
        if (viewer && tokenOnMap(room, npc, viewLevel(room, viewer)) && tokenVisible(room, npc, viewer))
          sock.emit('talk:depart', { id: npc.id, action });
      }
      removeToken(room, npc.id);
    },
  });
  registerArc(on); // the GM's guide to the Compêndio da Zona I places
  registerInteract(on, { socket, broadcast, addLog, sendState });
  registerCall(socket, ctx);
  registerVoice(io, socket, { live, room: (code) => rooms[code] });
  registerScene(on, { broadcast, addLog, uid, emitRoom: (room, ev, data) => io.to(room.code).emit(ev, data) });
  registerLore(on, { broadcast, addLog, emitRoom: (room, ev, data) => io.to(room.code).emit(ev, data) });
  registerTrail(on, { broadcast, addLog, emitRoom: (room, ev, data) => io.to(room.code).emit(ev, data) });
  registerRecap(on, { broadcast, addLog, emitRoom: (room, ev, data) => io.to(room.code).emit(ev, data) });

  // ----- tokens -----
  on('token:add', {}, (room, p, t) => {
    const dog = !p.isGM && t.icon === 'companion';
    if (dog && room.sheets[p.id]?.role !== 'Dog Handler') return { error: 'Apenas o Adestrador pode colocar seu cão.' };
    if (!p.isGM && Object.values(room.tokens).some((x) => dog ? x.handler === p.id : x.owner === p.id))
      return { error: dog ? 'Seu cão já está no mapa.' : 'You already have a token.' };
    const size = dog ? 1 : int(t.size || 1, 1, 4);
    const tok = {
      id: uid(),
      label: str(t.label, 24) || (p.isGM ? 'Threat' : str(room.sheets[p.id]?.name, 24) || p.name),
      color: /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : p.color,
      owner: p.isGM ? (room.players[t.owner] ? t.owner : null) : p.id,
      x: int(t.x, 0, room.map.cols - size),
      y: int(t.y, 0, room.map.rows - size),
      size,
      hidden: p.isGM ? !!t.hidden : false,
      icon: /^[a-z]{2,20}$/.test(t.icon) ? t.icon : null,
      img: isImage(t.img) && t.img.length <= MAX_TOKEN_IMG ? t.img : null,
    };
    const ark = activeSector(room);
    if (!p.isGM && !dog && ark?.start) {
      const entry = currentLevel(room) === 0 ? ark.start :
        ark.env === 'arca' ? hatch : ark.floors?.[ark.floor]?.start || ark.start;
      tok.x = entry.x;
      tok.y = entry.y;
    }
    if (dog) Object.assign(tok, { owner: null, handler: p.id, img: null, label: room.sheets[p.id].dogName || 'Cão' });
    // GM tokens (NPCs, threats) live in the sector they were placed in
    if (!tok.owner && !tok.handler && room.map.sectorId) { tok.sector = room.map.sectorId; tok.level = currentLevel(room); }
    // don't stack on top of another token: walk outward to the nearest free cell
    const taken = (x, y) => Object.values(room.tokens).some((o) => tokenOnMap(room, o) && x < o.x + o.size && x + size > o.x && y < o.y + o.size && y + size > o.y);
    const sector = (dog || !p.isGM) && ark;
    let placed = false;
    search: for (let r = 0; r < 12; r++)
      for (let dx = -r; dx <= r; dx++)
        for (let dy = -r; dy <= r; dy++) {
          const x = tok.x + dx, y = tok.y + dy;
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || x < 0 || y < 0 || x > room.map.cols - size || y > room.map.rows - size) continue;
          if (taken(x, y) || (sector && sectorMove(sector, tok, x, y, false).error)) continue;
          tok.x = x; tok.y = y; placed = true;
          break search;
        }
    if (sector && !placed) return { error: 'Não há espaço livre por perto.' };
    if (isMerchant(tok) && !tok.icon && !tok.img) tok.icon = 'merchant';
    isDealer(tok); // a token named after the Dealer gets his look and his cards
    room.tokens[tok.id] = tok;
    if (ark && tok.owner) sectors.explore(room,ark,tok,p);
    broadcast(room);
  });

  const canTouch = (p, tok) => tok && (p.isGM || tok.owner === p.id || tok.handler === p.id);

  on('token:move', {}, (room, p, { id, x, y, dir, step, tactical, confirmSeq, seq, origin }) => {
    const report = result => {
      if (result?.message) addLog(room, { type: 'system', text: result.message });
      if (result?.stop) broadcast(room);
      return result;
    };
    if (confirmSeq !== undefined && (!room.table?.fight || confirmSeq !== room.table.seq))
      return { error: 'O combate mudou. Tente novamente.' };
    const override = p.isGM && !tactical;
    let tok = room.tokens[id];
    // inside a vehicle: the driver's keys steer it, the others sit still
    if (tactical && seq !== undefined && (!room.table.fight || seq !== room.table.seq ||
        tok?.x !== origin?.[0] || tok?.y !== origin?.[1])) return {error:'O combate mudou. Tente novamente.'};
    const car = vehicleOf(room, tok);
    if (car && canTouch(p, tok)) {
      if (car.veh.driver !== tok.id) {
        broadcast(room);
        return { error: 'Você está de passageiro. Desça ou assuma o volante.' };
      }
      tok = car;
    }
    if (isVehicle(tok)) {
      const driver = room.tokens[tok.veh.driver];
      if (!p.isGM && driver?.owner !== p.id) return { error: 'Só quem dirige move o veículo.' };
      const nx = int(x, 0, room.map.cols - tok.size), ny = int(y, 0, room.map.rows - tok.size);
      if (step && Math.max(Math.abs(nx - tok.x), Math.abs(ny - tok.y)) > 1) {
        broadcast(room);
        return { error: 'Too far: up to {n} squares per move.', args: { n: 1 } };
      }
      const previous = {x:tok.x,y:tok.y,size:tok.size};
      try {
        const r = moveVehicle(room, p, tok, nx, ny, { step: !!step, override, march, confirmSeq, dir: FACING.includes(dir) ? dir : null });
        if (report(r)?.stop) return r;
        if (r.turned) return broadcastSoon(room);
      } catch (err) {
        broadcast(room);
        return { error: err.message };
      }
      const sector = activeSector(room);
      crossing(room,tok,previous);
      // the headlights: everyone inside sees around the vehicle
      if (sector) for (const rid of tok.veh.riders) if (room.tokens[rid]) sectors.explore(room, sector, room.tokens[rid], p);
      for (const text of tokenOnMap(room, tok) ? afterMove(room, tok) : []) addLog(room, { type: 'system', text });
      if (journey.arrived(room)) return;
      if (step) broadcastSoon(room);
      else broadcast(room);
      return;
    }
    if (!canTouch(p, tok)) return { error: 'Not your token.' };
    const nx = int(x, 0, room.map.cols - tok.size), ny = int(y, 0, room.map.rows - tok.size);
    if (FACING.includes(dir)) tok.dir = dir;
    step = !!step;
    if (step && Math.max(Math.abs(nx - tok.x), Math.abs(ny - tok.y)) > 1) {
      broadcast(room);
      return { error: 'Too far: up to {n} squares per move.', args: { n: 1 } };
    }
    // turning on the spot (walking into a wall) only shows the new facing
    if (step && nx === tok.x && ny === tok.y) return broadcastSoon(room);
    const sector = activeSector(room);
    // on a sector map players walk a few squares at a time and never through walls
    // the floor the token stands on (players take the stairs on their own)
    const floorOf = sector ? tokLevel(sector, tok) : undefined;
    const onFloor = (o) => tokenOnMap(room, o, floorOf);
    const rule = sector && onFloor(tok) ? sectorMove(sector, tok, nx, ny, override, Object.values(room.tokens).filter(onFloor), step) : { ok: true };
    if (rule.error) {
      broadcast(room); // put the token back where it was on every screen
      return rule;
    }
    // roots, a net, a grabbing tree: a stuck token frees itself first (scene:free)
    if (!p.isGM && isStuck(tok) && (nx !== tok.x || ny !== tok.y)) {
      broadcast(room);
      return { error: 'Você está preso! Use "Soltar-se" (gasta uma ação).' };
    }
    if (!override && tokenOnMap(room, tok) && solidAt(room, tok, nx, ny)) {
      broadcast(room);
      return { error: 'Entulho bloqueia a passagem.' };
    }
    if (!override && onFloor(tok) && blockedBy(Object.values(room.tokens).filter(onFloor), tok, nx, ny)) {
      broadcast(room);
      return { error: 'That square is taken.' };
    }
    try {
      if (tok.handler && !p.isGM && room.table?.fight)
        throw new Error('Em combate, peça ao mestre para mover o cão.');
      const result = report(march(room, override ? p : { ...p, isGM: false }, tok, nx, ny, step, null, null, confirmSeq));
      if (result?.stop) return result;
    } catch (err) {
      broadcast(room);
      return { error: err.message };
    }
    const previous = {x:tok.x,y:tok.y,size:tok.size};
    tok.x = nx;
    tok.y = ny;
    crossing(room,tok,previous);
    const before = JSON.stringify([room.bj, room.talks, room.log.at(-1)?.id, sector?.items?.filter((i) => i.found).length]);
    if (sector) sectors.explore(room, sector, tok, p);
    // stopped on a stair: up or down to the floor it leads to
    const climb = sector && sectors.takeStairs(room, sector, tok);
    if (climb) {
      sectors.explore(room, sector, tok, p);
      if (climb.door) addLog(room, { type: 'system', text: '🚪 {name} passa por {door}: {floor}.', args: { name: tok.label || p.name, door: climb.door, floor: climb.to } });
      else addLog(room, { type: 'system', text: climb.up ? '🪜 {name} sobe: {floor}.' : '🪜 {name} desce: {floor}.', args: { name: tok.label || p.name, floor: climb.to } });
    }
    talk.onMove(room);
    // walked into roots, fire, a rot cloud…
    for (const text of tokenOnMap(room, tok) ? afterMove(room, tok) : []) addLog(room, { type: 'system', text });
    if (journey.arrived(room)) return; // the end of the road: the group arrives
    // a plain step is sent a moment later with the next ones; a find or a deal goes out at once
    if (step && before === JSON.stringify([room.bj, room.talks, room.log.at(-1)?.id, sector?.items?.filter((i) => i.found).length])) broadcastSoon(room);
    else broadcast(room);
  });

  on('token:update', {}, (room, p, t) => {
    const tok = room.tokens[t.id];
    if (!canTouch(p, tok)) return { error: 'Not your token.' };
    if (t.label !== undefined) tok.label = str(t.label, 24) || tok.label;
    if (/^#[0-9a-f]{6}$/i.test(t.color)) tok.color = t.color;
    if (!tok.handler && t.icon !== undefined && (p.isGM || t.icon !== 'companion')) tok.icon = /^[a-z]{2,20}$/.test(t.icon) ? t.icon : null;
    if (!tok.handler && t.img !== undefined) tok.img = isImage(t.img) && t.img.length <= MAX_TOKEN_IMG ? t.img : null;
    if (p.isGM) {
      if (t.hidden !== undefined) tok.hidden = !!t.hidden;
      if (t.size !== undefined) tok.size = int(t.size, 1, 4);
      if (!tok.handler && t.owner !== undefined) tok.owner = room.players[t.owner] ? t.owner : null;
    }
    broadcast(room);
  });

  on('token:remove', {}, (room, p, { id }) => {
    if (!canTouch(p, room.tokens[id])) return { error: 'Not your token.' };
    removeToken(room, id);
    broadcast(room);
  });

  function removeToken(room, id) {
    // a vehicle taken off the map lets everyone out where it stood
    for (const rid of room.tokens[id].veh?.riders || []) if (room.tokens[rid]) delete room.tokens[rid].ride;
    delete room.tokens[id];
    if (room.table?.npc) delete room.table.npc[id];
    talk.onMove(room); // a talk with a token that is gone ends
  }

  // ----- Zone sectors (pixel-art maps, hidden finds) -----
  // a find a player walks up to goes straight onto their sheet
  const onFind = (room, pid, it) => {
    if (it.kind === 'gear' && it.key === 'scraprifle')
      return !!items.giveLoot(room,pid,'gear',it.key,null,'vorhan')?.item;
    if (it.kind === 'artifact' || it.kind === 'scrap') {
      const r = items.giveLoot(room, pid, it.kind, it.key || '');
      if (!r?.item) return false;
      it.name = r.item.understood ? r.item.pt || r.item.name : 'Artefato desconhecido';
      it.key = r.item.understood ? r.item.key : '';
    } else if (['grub', 'water', 'bullets'].includes(it.kind)) items.giveLoot(room, pid, 'scrap', it.kind);
  };
  const sectors = registerSectorHandlers(on, { broadcast, addLog, uid, str, int, ping, onFind, placePeople: (room, s) => placePeople(room, s, uid) });

  const journey = registerJourney(on, { broadcast, addLog, uid, sectors, online: (room, pid) => [...(live.get(room.code) || [])].some((s) => s.data.pid === pid) });

  // ----- map -----
  on('map:bg', { gm: true }, (room, _p, { dataUrl }) => {
    if (dataUrl !== null && !isImage(dataUrl)) return { error: 'Image too big or not an image.' };
    if (dataUrl !== null && room.map.sectorId) sectors.switchTo(room, null, { gather: false });
    if (dataUrl === null) {
      room.map.bg = null;
    } else {
      room.map.bg = dataUrl;
      room.map.placement = { mode: 'stretch' };
    }
    room.map.bgVersion++;
    io.to(room.code).emit('map:bg', { dataUrl: room.map.bg, version: room.map.bgVersion });
    broadcast(room);
  });

  on('map:settings', { gm: true }, (room, _p, s) => {
    if (s.arkNight !== undefined && typeof s.arkNight !== 'boolean') return {error:'Modo de noite inválido.'};
    if (s.dynamicLight !== undefined && typeof s.dynamicLight !== 'boolean')
      return { error: 'Modo de iluminação inválido.' };
    if (s.lightRadius !== undefined && (!Number.isInteger(s.lightRadius) || s.lightRadius < 1 || s.lightRadius > 30))
      return { error: 'Escolha um alcance de 1 a 30 casas.' };
    const sector = activeSector(room);
    if (!sector) {
      const cols = int(s.cols ?? room.map.cols, 4, 120), rows = int(s.rows ?? room.map.rows, 4, 120);
      const outside = Object.values(room.tokens).filter(t => tokenOnMap(room,t) && (t.x+t.size > cols || t.y+t.size > rows));
      if ((s.cols !== undefined || s.rows !== undefined) && outside.length)
        return { error: 'Move tokens inside the new grid first.' };
      if (s.placement !== undefined) {
        const { mode, x, y, w, h } = s.placement || {};
        if (!['stretch','contain','manual'].includes(mode) || (mode === 'manual' &&
          (![x,y,w,h].every(n => Number.isFinite(n) && Math.abs(n) <= 100) || w <= 0 || h <= 0)))
          return { error: 'Invalid image placement.' };
        room.map.placement = mode === 'manual' ? { mode, x, y, w, h } : { mode };
      }
      Object.assign(room.map, { cols, rows });
      if (typeof s.showGrid === 'boolean') room.map.showGrid = s.showGrid;
    }
    const floor = sector?.floors?.[sector.floor];
    const settings = floor ? (floor.lighting ||= {}) : room.map;
    for (const key of ['arkNight','dynamicLight','lightRadius','fog'])
      if (s[key] !== undefined) settings[key] = key === 'fog' ? !!s[key] : s[key];
    if (s.grid !== undefined) room.map.grid = int(s.grid, 20, 300);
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
    ping(room, { x: Number(x) || 0, y: Number(y) || 0, color: p.color, name: p.name });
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
    const table = ensureTable(room);
    for (const key of ['orders', 'offers', 'jobs', 'used', 'requests', 'approvals', 'buffs']) delete table[key][playerId];
    for (const [key, v] of Object.entries(table.offers)) if (v.fromId === playerId) delete table.offers[key];
    for (const v of Object.values(table.requests)) v.help = v.help.filter((id) => id !== playerId);
    for (const t of Object.values(room.tokens)) if (t.handler === playerId) delete room.tokens[t.id];
    for (const s of live.get(room.code) || []) if (s.data.pid === playerId) leaveCall(s);
    if (room.bj) delete room.bj[playerId];
    delete room.players[playerId];
    delete room.sheets[playerId];
    for (const t of Object.values(room.tokens)) if (t.owner === playerId) t.owner = null;
    for (const s of live.get(room.code) || []) if (s.data.pid === playerId) s.disconnect(true);
    addLog(room, { type: 'system', text: '{name} left the table.', args: { name: target.name } });
    broadcast(room);
  });

  // ----- campaign: phase, sector, Ark, initiative, GM guide -----
  const PHASES = ['ark', 'journey', 'sector', 'encounter', 'combat', 'home'];
  on('camp:phase', { gm: true }, (room, _p, { phase }) => {
    if (!PHASES.includes(phase)) return { error: 'Unknown phase.' };
    const c = ensureCampaign(room).campaign;
    c.phase = phase;
    addLog(room, { type: 'system', text: 'Phase: {phase}.', args: { phase: PHASE_NAMES[phase] }, tr: ['phase'] });
    broadcast(room);
  });

  on('camp:sector', { gm: true }, (room, _p, s) => {
    const c = ensureCampaign(room).campaign;
    c.sector = { name: str(s.name, 60), rot: int(s.rot, 0, 3), notes: str(s.notes, 2000) };
    broadcast(room);
  });

  on('camp:ark', { gm: true }, (room, _p, a) => {
    const c = ensureCampaign(room).campaign;
    c.ark = {
      food: int(a.food, 0, 99),
      culture: int(a.culture, 0, 99),
      tech: int(a.tech, 0, 99),
      war: int(a.war, 0, 99),
      projects: (Array.isArray(a.projects) ? a.projects : []).slice(0, 100).map((x) => ({
        id: str(x.id, 14) || uid(),
        name: str(x.name, 60),
        progress: int(x.progress, 0, 99),
        needed: int(x.needed, 1, 99),
        done: !!x.done,
      })),
    };
    broadcast(room);
  });

  // count-the-ones roll (e.g. Rot), logged like other quick rolls
  on('ones', {}, (room, p, { dice, label, secret }) => {
    const vals = Array.from({ length: int(dice, 1, 12) }, () => randomInt(1, 7));
    addLog(room, { type: 'ones', by: p.id, name: p.name, color: p.color, label: str(label, 40) || 'Count the 1s', vals, ones: vals.filter((v) => v === 1).length, secret: !!secret });
    broadcast(room);
  });

  const sortInit = (i) => i.list.sort((a, b) => (i.highFirst ? b.value - a.value : a.value - b.value));
  on('init:set', { gm: true }, (room, _p, { list, round, turn, highFirst }) => {
    const c = ensureCampaign(room).campaign;
    c.init.list = (Array.isArray(list) ? list : []).slice(0, 30).map((x) => ({ id: str(x.id, 12) || uid(), name: str(x.name, 30), value: int(x.value, 0, 99), color: /^#[0-9a-f]{6}$/i.test(x.color) ? x.color : '#888888' }));
    if (highFirst !== undefined) c.init.highFirst = !!highFirst;
    sortInit(c.init);
    if (round !== undefined) c.init.round = int(round, 0, 999);
    c.init.turn = int(turn ?? c.init.turn, 0, Math.max(0, c.init.list.length - 1));
    broadcast(room);
  });

  on('init:draw', { gm: true }, (room) => {
    // everyone rolls a D6; ties are broken by rolling again (kept as a hidden tiebreak)
    const c = ensureCampaign(room).campaign;
    if (room.table.book) initiative(room, c.init.list);
    else {
      for (const x of c.init.list) {
        x.value = randomInt(1, 7);
        x.tie = Math.random();
      }
      c.init.list.sort((a, b) => (c.init.highFirst ? b.value - a.value || b.tie - a.tie : a.value - b.value || a.tie - b.tie));
      c.init.list.forEach((x) => delete x.tie);
    }
    c.init.round = 1;
    c.init.turn = 0;
    addLog(room, { type: 'system', text: 'Initiative: {list}.', args: { list: c.init.list.map((x) => `${x.name} ${x.value}`).join(', ') } });
    broadcast(room);
  });

  // GM threat roll on entering a sector: base dice = threat level (+3 at night).
  // 1s mean a threat (more 1s, nastier); 6s mean artifacts if the sector can hold them.
  on('threat', { gm: true }, (room, p, { level, night, artifacts, secret }) => {
    const n = Math.min(15, int(level, 0, 12) + (night ? 3 : 0));
    const vals = Array.from({ length: n }, () => randomInt(1, 7));
    if (room.table.book) room.table.threat = { six: artifacts ? vals.filter((n) => n === 6).length : 0 };
    addLog(room, {
      type: 'threat',
      by: p.id,
      name: p.name,
      color: p.color,
      vals,
      night: !!night,
      artifacts: !!artifacts,
      ones: vals.filter((v) => v === 1).length,
      sixes: artifacts ? vals.filter((v) => v === 6).length : 0,
      secret: secret !== false,
    });
    broadcast(room);
  });

  // A mutant takes a Rot point: add it, then roll base dice equal to all Rot points; each 1 is Strength damage.
  on('rot:gain', {}, (room, p, { playerId }) => {
    const pid = p.isGM && playerId ? playerId : p.id;
    const sheet = room.sheets[pid];
    if (!sheet) return { error: 'No sheet.' };
    if (room.table.book) {
      addLog(room, { type: 'system', text: sheet.name + ' • ' + rot(sheet) });
      broadcast(room);
      return;
    }
    sheet.rot = Math.min(99, sheet.rot + 1);
    const total = Math.min(15, sheet.rot + sheet.rotPerm);
    const vals = Array.from({ length: total }, () => randomInt(1, 7));
    const ones = vals.filter((v) => v === 1).length;
    sheet.dmg.str = Math.min(sheet.attrs.str, sheet.dmg.str + ones);
    const who = room.players[pid];
    addLog(room, { type: 'ones', by: pid, name: who?.name || sheet.name, color: who?.color, label: 'Rot point taken', vals, ones, rot: true });
    broadcast(room);
  });

  on('init:next', { gm: true }, (room, _p, { dir }) => {
    const i = ensureCampaign(room).campaign.init;
    if (!i.list.length) return;
    i.turn += dir === -1 ? -1 : 1;
    if (i.turn >= i.list.length) { i.turn = 0; i.round++; }
    if (i.turn < 0) { i.turn = i.list.length - 1; i.round = Math.max(1, i.round - 1); }
    broadcast(room);
  });

  on('guide:set', { gm: true }, (room, _p, { step, done, page }) => {
    const c = ensureCampaign(room).campaign;
    const k = str(step, 30);
    if (done !== undefined) done ? (c.guideDone[k] = 1) : delete c.guideDone[k];
    if (page !== undefined) page ? (c.guidePages[k] = int(page, 1, 2000)) : delete c.guidePages[k];
    broadcast(room);
  });

  on('guide:reset', { gm: true }, (room) => {
    ensureCampaign(room).campaign.guideDone = {};
    broadcast(room);
  });

  on('bookmark:add', { gm: true }, (room, _p, { label, page }) => {
    const c = ensureCampaign(room).campaign;
    c.bookmarks.push({ id: uid(), label: str(label, 60) || `Page ${page}`, page: int(page, 1, 2000) });
    c.bookmarks.sort((a, b) => a.page - b.page);
    broadcast(room);
  });

  on('bookmark:remove', { gm: true }, (room, _p, { id }) => {
    const c = ensureCampaign(room).campaign;
    c.bookmarks = c.bookmarks.filter((b) => b.id !== id);
    broadcast(room);
  });

  // ----- soundboard -----
  on('sound:play', { gm: true }, (room, p, { id, all, vol }) => {
    const snd = ensureCampaign(room).campaign.sounds.find((x) => x.id === id);
    if (!snd) return { error: 'No such sound.' };
    const msg = { id, loop: snd.loop, vol: Math.max(0, Math.min(1, Number(vol) || 0.8)) };
    if (all) socket.to(room.code).emit('sound:play', msg);
    return { ok: true, ...msg };
  });
  on('sound:stop', { gm: true }, (room) => {
    socket.to(room.code).emit('sound:stop', {});
  });
  on('sound:edit', { gm: true }, (room, _p, { id, name, emoji, loop }) => {
    const snd = ensureCampaign(room).campaign.sounds.find((x) => x.id === id);
    if (!snd) return { error: 'No such sound.' };
    if (name !== undefined) snd.name = str(name, 24) || snd.name;
    if (emoji !== undefined) snd.emoji = str(emoji, 4);
    if (loop !== undefined) snd.loop = !!loop;
    broadcast(room);
  });

  on('log:clear', { gm: true }, (room) => {
    room.log = [];
    addLog(room, { type: 'system', text: 'The GM cleared the log.' });
    broadcast(room);
  });
});

ready
  .then(() => http.listen(PORT, () => console.log(`Zone Table running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Could not open storage:', err);
    process.exit(1);
  });

// write pending changes before the host stops or restarts the app
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.once(sig, async () => {
    clearTimeout(saveTimer);
    try { await saving; if (store) await store.saveRooms(rooms); } catch (err) { console.error('Final save failed:', err.message); }
    process.exit(0);
  });
}

// Baseline numbers for the atlas: save size with every location open, the
// size of a state message with and without the terrain cache, and how long a
// move takes to reach everyone with 2 and 6 players.
// Run: node scripts/bench-atlas.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { ENVIRONMENTS } from '../sectors.js';

const PORT = 4110, URL = 'http://localhost:' + PORT;
const DATA = mkdtempSync(path.join(tmpdir(), 'atlas-bench-'));
const srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', PORT, DATA_DIR: DATA } });
await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('running') && r()));
const emit = (s, ev, p) => new Promise((r) => s.emit(ev, p, r));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const sockets = [];
const out = {};

try {
  for (const players of [2, 6]) {
    const gm = io(URL, { forceNew: true }); sockets.push(gm);
    const room = await emit(gm, 'room:create', { name: 'GM' });
    await emit(gm, 'room:join', room);
    const pls = [];
    for (let i = 0; i < players; i++) {
      const s = io(URL, { forceNew: true }); sockets.push(s);
      s.emit('atlas:cache');
      await emit(s, 'room:join', { code: room.code, name: 'P' + i });
      pls.push(s);
    }
    let t0 = performance.now();
    await emit(gm, 'sector:generate', { env: 'esp_castelo', open: true });
    const openMs = performance.now() - t0;
    for (let i = 0; i < players; i++) await emit(pls[i], 'token:add', { x: 1 + i, y: 1 });
    // message sizes seen by one player
    const sizes = [];
    pls[0].on('state', (st) => sizes.push(JSON.stringify(st).length));
    const ids = [];
    gm.once('state', (st) => ids.push(...st.tokens.filter((t) => t.owner).map((t) => t.id)));
    pls[0].emit('atlas:cache'); // one full copy, to measure it
    await emit(gm, 'chat', { text: 'x' });
    await pause(100);
    // 20 moves: time until every player has the update
    const times = [];
    for (let k = 0; k < 20; k++) {
      const got = pls.map((s) => new Promise((r) => s.once('state', r)));
      t0 = performance.now();
      const res = await emit(gm, 'token:move', { id: ids[0], x: 1 + (k % 2), y: 1 });
      if (res?.error) throw new Error(res.error);
      await Promise.all(got);
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    out[`${players} players`] = {
      openLargestMapMs: Math.round(openMs),
      moveToAllMedianMs: +times[10].toFixed(1),
      moveToAllWorstMs: +times[19].toFixed(1),
      cachedStateKB: +(Math.min(...sizes) / 1024).toFixed(1),
      fullStateKB: +(Math.max(...sizes) / 1024).toFixed(1),
    };
  }
  // every atlas location open in one room: how big does the save get?
  const gm = io(URL, { forceNew: true }); sockets.push(gm);
  const room = await emit(gm, 'room:create', { name: 'All' });
  await emit(gm, 'room:join', room);
  let t0 = performance.now();
  for (const env of Object.keys(ENVIRONMENTS)) await emit(gm, 'sector:generate', { env });
  out.openAll19Ms = Math.round(performance.now() - t0);
  await pause(1200);
  const files = readdirSync(DATA, { recursive: true }).map((f) => path.join(DATA, String(f))).filter((f) => statSync(f).isFile());
  const biggest = Math.max(...files.map((f) => statSync(f).size));
  out.saveWithAll19MB = +(biggest / 1048576).toFixed(2);
} finally {
  for (const s of sockets) s.close();
  srv.kill();
}
// a fresh server load of that save
const srv2 = spawn(process.execPath, ['server.js'], { env: { ...process.env, APP_USER: '', PORT: PORT + 1, DATA_DIR: DATA } });
const t1 = performance.now();
await new Promise((r) => srv2.stdout.on('data', (d) => String(d).includes('running') && r()));
out.startupWithSaveMs = Math.round(performance.now() - t1);
srv2.kill();
console.log(JSON.stringify(out, null, 1));

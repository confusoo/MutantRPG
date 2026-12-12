// Where the table keeps its data.
// With DB_HOST and DB_NAME set (e.g. Hostinger's MySQL), rooms and uploaded
// sounds go to MySQL. Without them, everything stays in files under DATA_DIR.
import fs from 'node:fs';
import path from 'node:path';

export async function createStore({ dataDir, env = process.env }) {
  const store = env.DB_HOST && env.DB_NAME ? await mysqlStore(env, dataDir) : fileStore(dataDir);
  return store;
}

function fileStore(dataDir) {
  const file = path.join(dataDir, 'rooms.json');
  const blobDir = path.join(dataDir, 'blobs');
  const safe = (id) => String(id).replace(/[^A-Za-z0-9_-]/g, '');
  let all = {};
  return {
    kind: 'file',
    async loadRooms() {
      try { all = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { all = {}; }
      return all;
    },
    async saveRooms(rooms) {
      fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(file + '.tmp', JSON.stringify(rooms));
      fs.renameSync(file + '.tmp', file);
    },
    async putBlob(id, room, mime, buf) {
      fs.mkdirSync(blobDir, { recursive: true });
      fs.writeFileSync(path.join(blobDir, safe(id)), buf);
      fs.writeFileSync(path.join(blobDir, safe(id) + '.json'), JSON.stringify({ room, mime }));
    },
    async getBlob(id) {
      try {
        const meta = JSON.parse(fs.readFileSync(path.join(blobDir, safe(id) + '.json'), 'utf8'));
        return { ...meta, data: fs.readFileSync(path.join(blobDir, safe(id))) };
      } catch { return null; }
    },
    async deleteBlob(id) {
      fs.rmSync(path.join(blobDir, safe(id)), { force: true });
      fs.rmSync(path.join(blobDir, safe(id) + '.json'), { force: true });
    },
    // the rooms file is rewritten whole on every save, so a deleted room just drops out
    async deleteRoom(code) {
      for (const f of fs.existsSync(blobDir) ? fs.readdirSync(blobDir) : []) {
        if (!f.endsWith('.json')) continue;
        try { if (JSON.parse(fs.readFileSync(path.join(blobDir, f), 'utf8')).room === code) await this.deleteBlob(f.slice(0, -5)); } catch { /* skip */ }
      }
    },
    async blobSizes() {
      const out = {};
      for (const f of fs.existsSync(blobDir) ? fs.readdirSync(blobDir) : []) {
        if (!f.endsWith('.json')) continue;
        try {
          const { room } = JSON.parse(fs.readFileSync(path.join(blobDir, f), 'utf8'));
          out[room] = (out[room] || 0) + fs.statSync(path.join(blobDir, f.slice(0, -5))).size;
        } catch { /* skip */ }
      }
      return out;
    },
    async loadSettings() {
      try { return JSON.parse(fs.readFileSync(path.join(dataDir, 'settings.json'), 'utf8')); } catch { return {}; }
    },
    async saveSettings(s) {
      fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(path.join(dataDir, 'settings.json'), JSON.stringify(s));
    },
  };
}

async function mysqlStore(env, dataDir) {
  const mysql = await import('mysql2/promise');
  const pool = mysql.createPool({
    host: env.DB_HOST, port: Number(env.DB_PORT || 3306), user: env.DB_USER, password: env.DB_PASS, database: env.DB_NAME,
    connectionLimit: 4, charset: 'utf8mb4',
  });
  await pool.query(`CREATE TABLE IF NOT EXISTS zt_rooms (
    code VARCHAR(8) PRIMARY KEY, data LONGTEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) CHARACTER SET utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS zt_blobs (
    id VARCHAR(24) PRIMARY KEY, room VARCHAR(8), mime VARCHAR(80), data LONGBLOB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP) CHARACTER SET utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS zt_meta (k VARCHAR(40) PRIMARY KEY, v TEXT NOT NULL) CHARACTER SET utf8mb4`);
  const last = new Map(); // code -> last saved JSON, so unchanged rooms are skipped
  return {
    kind: 'mysql',
    async loadRooms() {
      const [rows] = await pool.query('SELECT code, data FROM zt_rooms');
      const rooms = {};
      for (const r of rows) {
        try { rooms[r.code] = JSON.parse(r.data); last.set(r.code, r.data); } catch (err) { console.error('Bad room row', r.code, err.message); }
      }
      // first start on MySQL: bring over what the file store had
      if (!rows.length) {
        try {
          const old = JSON.parse(fs.readFileSync(path.join(dataDir, 'rooms.json'), 'utf8'));
          Object.assign(rooms, old);
          if (Object.keys(old).length) console.log(`Moved ${Object.keys(old).length} room(s) from rooms.json to MySQL.`);
        } catch { /* nothing to move */ }
      }
      return rooms;
    },
    async saveRooms(rooms) {
      for (const [code, room] of Object.entries(rooms)) {
        const json = JSON.stringify(room);
        if (last.get(code) === json) continue;
        await pool.query('INSERT INTO zt_rooms (code, data) VALUES (?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data)', [code, json]);
        last.set(code, json);
      }
    },
    async putBlob(id, room, mime, buf) {
      await pool.query('REPLACE INTO zt_blobs (id, room, mime, data) VALUES (?, ?, ?, ?)', [id, room, mime, buf]);
    },
    async getBlob(id) {
      const [rows] = await pool.query('SELECT room, mime, data FROM zt_blobs WHERE id = ?', [id]);
      return rows[0] || null;
    },
    async deleteBlob(id) {
      await pool.query('DELETE FROM zt_blobs WHERE id = ?', [id]);
    },
    async deleteRoom(code) {
      await pool.query('DELETE FROM zt_blobs WHERE room = ?', [code]);
      await pool.query('DELETE FROM zt_rooms WHERE code = ?', [code]);
      last.delete(code);
    },
    async blobSizes() {
      const [rows] = await pool.query('SELECT room, SUM(LENGTH(data)) AS n FROM zt_blobs GROUP BY room');
      return Object.fromEntries(rows.map((r) => [r.room, Number(r.n)]));
    },
    async loadSettings() {
      const [rows] = await pool.query("SELECT v FROM zt_meta WHERE k = 'settings'");
      try { return rows[0] ? JSON.parse(rows[0].v) : {}; } catch { return {}; }
    },
    async saveSettings(s) {
      await pool.query("REPLACE INTO zt_meta (k, v) VALUES ('settings', ?)", [JSON.stringify(s)]);
    },
  };
}

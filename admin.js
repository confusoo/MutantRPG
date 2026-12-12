// Admin area: see every game on this server, who opened it and how much space
// it takes, delete games, and stop new games from being opened.
//   ADMIN_PASS_HASH  scrypt hash from `npm run hash-password -- <password>`
// Without it the admin area stays closed (except in local development, where
// the site login is off too).
import { randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import { checkPassword } from './auth.js';

const COOKIE = 'zt_admin';
const MAX_AGE = 60 * 60 * 8; // 8 hours

export function createAdmin({ env = process.env, rooms, onlineCount, deleteRoom, storeInfo, settings, saveSettings }) {
  const hash = env.ADMIN_PASS_HASH;
  const dev = !env.APP_USER && !hash; // local development: no passwords at all
  const enabled = !!hash || dev;
  const secret = (env.SESSION_SECRET || randomBytes(32).toString('hex')) + ':admin';
  const sign = (v) => createHmac('sha256', secret).update(v).digest('base64url');
  const makeToken = () => { const p = `admin.${Math.floor(Date.now() / 1000) + MAX_AGE}`; return `${p}.${sign(p)}`; };
  const valid = (t) => {
    const [a, exp, sig] = String(t || '').split('.');
    if (a !== 'admin' || !sig) return false;
    const good = sign(`${a}.${exp}`);
    return sig.length === good.length && timingSafeEqual(Buffer.from(sig), Buffer.from(good)) && Number(exp) > Date.now() / 1000;
  };
  const cookieOf = (h) => { const m = String(h || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`)); return m ? decodeURIComponent(m[1]) : null; };
  const isAdmin = (req) => dev || (enabled && valid(cookieOf(req.headers.cookie)));
  const need = (req, res, next) => (isAdmin(req) ? next() : res.status(401).json({ error: 'Admin login needed.' }));

  const fails = new Map();
  const blocked = (ip) => { const f = fails.get(ip); return f && Date.now() - f.t < 600_000 && f.n >= 5; };

  function summary(room, sizes) {
    const players = Object.values(room.players || {});
    const gm = players.find((p) => p.isGM);
    const last = Math.max(room.createdAt || 0, ...(room.log || []).map((e) => e.ts || 0));
    const json = Buffer.byteLength(JSON.stringify(room));
    const blobs = sizes.blobs[room.code] || 0;
    const book = sizes.books[room.code] || 0;
    return {
      code: room.code,
      createdAt: room.createdAt || null,
      lastActive: last || null,
      openedBy: room.openedBy || gm?.name || '?',
      players: players.filter((p) => !p.isGM).map((p) => p.name),
      online: onlineCount(room.code),
      sounds: room.campaign?.sounds?.length || 0,
      hasBook: !!book,
      bytes: { data: json, sounds: blobs, book, total: json + blobs + book },
    };
  }

  function routes(app, express) {
    app.get('/api/admin/status', (req, res) => res.json({ enabled, admin: isAdmin(req), locked: !!settings.locked }));
    app.post('/api/admin/login', express.json(), (req, res) => {
      if (!enabled || dev) return res.json({ ok: true });
      if (blocked(req.ip)) return res.status(429).json({ error: 'Too many tries. Wait a few minutes.' });
      if (!checkPassword(req.body?.pass, hash)) {
        const f = fails.get(req.ip);
        fails.set(req.ip, f && Date.now() - f.t < 600_000 ? { t: f.t, n: f.n + 1 } : { t: Date.now(), n: 1 });
        return res.status(401).json({ error: 'Wrong password.' });
      }
      fails.delete(req.ip);
      const secure = req.secure || req.get('x-forwarded-proto') === 'https';
      res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(makeToken())}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${MAX_AGE}${secure ? '; Secure' : ''}`);
      res.json({ ok: true });
    });
    app.post('/api/admin/logout', (_req, res) => {
      res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
      res.json({ ok: true });
    });
    app.get('/api/admin/rooms', need, async (_req, res) => {
      const sizes = await storeInfo();
      const list = Object.values(rooms()).map((r) => summary(r, sizes)).sort((a, b) => (b.lastActive || 0) - (a.lastActive || 0));
      res.json({ rooms: list, locked: !!settings.locked, storage: sizes.kind, total: list.reduce((n, r) => n + r.bytes.total, 0) });
    });
    app.delete('/api/admin/rooms/:code', need, async (req, res) => {
      const code = String(req.params.code).toUpperCase();
      if (!rooms()[code]) return res.status(404).json({ error: 'No game with that code.' });
      await deleteRoom(code);
      res.json({ ok: true });
    });
    app.post('/api/admin/settings', need, express.json(), async (req, res) => {
      if (typeof req.body?.locked === 'boolean') settings.locked = req.body.locked;
      await saveSettings();
      res.json({ ok: true, locked: !!settings.locked });
    });
  }
  return { routes, enabled };
}

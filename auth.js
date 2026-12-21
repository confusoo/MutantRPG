// Site login: one shared account for the table, set by environment variables.
//   APP_USER        login name
//   APP_PASS_HASH   scrypt hash from `npm run hash-password -- <password>`
//   SESSION_SECRET  any long random string (signs the login cookie)
// If APP_USER is not set, the login is turned off (handy for local development).
import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';

const COOKIE = 'zt_session';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export function hashPassword(pass) {
  const salt = randomBytes(16).toString('hex');
  return `scrypt:${salt}:${scryptSync(pass, salt, 32).toString('hex')}`;
}

export function checkPassword(pass, stored) {
  const [kind, salt, hex] = String(stored || '').split(':');
  if (kind !== 'scrypt' || !salt || !hex) return false;
  const want = Buffer.from(hex, 'hex');
  const got = scryptSync(String(pass), salt, want.length);
  return timingSafeEqual(want, got);
}

export function createAuth(env = process.env) {
  const user = env.APP_USER;
  const hash = env.APP_PASS_HASH;
  const enabled = !!user;
  if (enabled && !hash) throw new Error('APP_USER is set but APP_PASS_HASH is missing.');
  if (enabled && !env.SESSION_SECRET) console.warn('SESSION_SECRET not set: logins will reset when the server restarts.');
  const secret = env.SESSION_SECRET || randomBytes(32).toString('hex');
  const sign = (v) => createHmac('sha256', secret).update(v).digest('base64url');

  const makeToken = () => {
    const payload = `${user}.${Math.floor(Date.now() / 1000) + MAX_AGE}`;
    return `${payload}.${sign(payload)}`;
  };
  const validToken = (t) => {
    const parts = String(t || '').split('.');
    if (parts.length !== 3) return false;
    const [u, exp, sig] = parts;
    const good = sign(`${u}.${exp}`);
    if (sig.length !== good.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return false;
    return u === user && Number(exp) > Date.now() / 1000;
  };
  const cookieOf = (header) => {
    const m = String(header || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
    return m ? decodeURIComponent(m[1]) : null;
  };
  const loggedIn = (req) => !enabled || validToken(cookieOf(req.headers.cookie));

  // simple brute-force brake: 10 failed tries per IP per 10 minutes
  const fails = new Map();
  const tooMany = (ip) => {
    const f = fails.get(ip);
    if (!f || Date.now() - f.t > 600_000) return false;
    return f.n >= 10;
  };

  function routes(app, express) {
    app.post('/login', express.urlencoded({ extended: false }), express.json(), (req, res) => {
      if (!enabled) return res.json({ ok: true });
      const ip = req.ip;
      if (tooMany(ip)) return res.status(429).json({ error: 'Too many tries. Wait a few minutes.' });
      const ok = req.body?.user === user && checkPassword(req.body?.pass, hash);
      if (!ok) {
        const f = fails.get(ip);
        fails.set(ip, f && Date.now() - f.t < 600_000 ? { t: f.t, n: f.n + 1 } : { t: Date.now(), n: 1 });
        return res.status(401).json({ error: 'Wrong login or password.' });
      }
      fails.delete(ip);
      const secure = req.secure || req.get('x-forwarded-proto') === 'https';
      res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(makeToken())}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secure ? '; Secure' : ''}`);
      res.json({ ok: true });
    });
    app.post('/logout', (_req, res) => {
      res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
      res.json({ ok: true });
    });
    app.get('/auth/status', (req, res) => res.json({ loggedIn: loggedIn(req), enabled }));
  }

  // Everything except the login page and its assets needs a session.
  const OPEN = new Set(['/login.html', '/style.css', '/i18n.js', '/login', '/auth/status', '/health', '/favicon.ico']);
  function guard(req, res, next) {
    if (loggedIn(req) || OPEN.has(req.path)) return next();
    if (req.method === 'GET' && (req.path === '/' || req.path.endsWith('.html'))) return res.redirect(`/login.html${req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''}`);
    res.status(401).json({ error: 'Log in first.' });
  }

  return { enabled, routes, guard, loggedIn, allowSocket: (req, cb) => cb(null, loggedIn(req)) };
}

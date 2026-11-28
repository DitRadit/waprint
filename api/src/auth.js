import { createHmac, timingSafeEqual } from 'node:crypto';

if (process.env.NODE_ENV === 'production' && !(process.env.ADMIN_PASSWORD && process.env.AUTH_SECRET)) {
  throw new Error('Set ADMIN_PASSWORD and AUTH_SECRET in production');
}
// shortcut: dev defaults below, and no login rate limit; set the env vars and add rate limiting before real use.
const SECRET = process.env.AUTH_SECRET ?? 'dev-secret-change-me';
const sign = (payload) => createHmac('sha256', SECRET).update(payload).digest('base64url');
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function issueToken(ttlMs = 8 * 3600 * 1000) {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + ttlMs })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

function verifyToken(token = '') {
  const [payload, signature = ''] = token.split('.');
  if (!payload || !same(signature, sign(payload))) return false;
  return JSON.parse(Buffer.from(payload, 'base64url')).exp > Date.now();
}

export const checkCredentials = (user, password) =>
  same(String(user), process.env.ADMIN_USER ?? 'admin') && same(String(password), process.env.ADMIN_PASSWORD ?? 'admin123');

export function requireAdmin(req, res, next) {
  return verifyToken(req.headers.authorization?.replace('Bearer ', '')) ? next() : res.status(401).json({ error: 'Login admin diperlukan' });
}

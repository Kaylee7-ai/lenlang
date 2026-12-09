import crypto from 'node:crypto';

const KEY_LENGTH = 64;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, KEY_LENGTH).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  const [scheme, salt, hash] = String(stored ?? '').split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(String(password), salt, KEY_LENGTH);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function newSessionToken() {
  const token = crypto.randomBytes(32).toString('base64url');
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export const SESSION_COOKIE = 'll_session';
const SESSION_DAYS = 30;

export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' || process.env.COOKIE_SECURE === 'true',
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

export function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

export function passwordProblems(password) {
  const problems = [];
  const value = String(password ?? '');
  if (value.length < 10) problems.push('Use at least 10 characters.');
  if (!/[a-zA-Z]/.test(value)) problems.push('Include at least one letter.');
  if (!/[0-9]/.test(value)) problems.push('Include at least one number.');
  return problems;
}

export function isEmail(value) {
  const email = String(value ?? '').trim();
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) && email.length <= 254;
}

/** Attaches req.user / req.profile or answers 401. Every private route uses this. */
export function requireAuth(repos) {
  return (req, res, next) => {
    const token = readCookie(req, SESSION_COOKIE);
    if (!token) return res.status(401).json({ error: 'not_authenticated', message: 'Sign in to continue.' });
    const session = repos.sessions.byTokenHash(hashToken(token));
    if (!session) return res.status(401).json({ error: 'not_authenticated', message: 'Your session expired. Sign in again.' });
    const user = repos.users.byId(session.userId);
    if (!user) return res.status(401).json({ error: 'not_authenticated', message: 'Sign in to continue.' });
    req.session = session;
    req.user = user;
    req.profile = repos.profiles.ensure(user.id);
    return next();
  };
}

/**
 * Blocks cross-site state-changing requests. SameSite=Lax already blocks most of
 * them; this catches the rest without breaking the Vite dev proxy.
 */
export function sameOriginGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (!origin) return next();
  const host = req.headers.host;
  let originHost;
  try {
    originHost = new URL(origin).host;
  } catch {
    return res.status(403).json({ error: 'bad_origin', message: 'Request blocked.' });
  }
  if (originHost !== host) {
    return res.status(403).json({ error: 'bad_origin', message: 'Request blocked: origin mismatch.' });
  }
  return next();
}

/** Fixed-window limiter held in memory; the app runs as a single process. */
export function rateLimit({ windowMs, max, key, message }) {
  const hits = new Map();
  const timer = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [k, entry] of hits) if (entry.start < cutoff) hits.delete(k);
  }, Math.max(windowMs, 30_000));
  timer.unref?.();

  return (req, res, next) => {
    const bucket = `${key(req)}`;
    const now = Date.now();
    const entry = hits.get(bucket);
    if (!entry || now - entry.start > windowMs) {
      hits.set(bucket, { start: now, count: 1 });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.start + windowMs - now) / 1000);
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({
        error: 'rate_limited',
        message: message || `Too many attempts. Try again in ${retryAfter}s.`,
        retryAfter,
      });
    }
    return next();
  };
}

export function clientIp(req) {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

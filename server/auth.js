import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

// With no stored hash (unknown email) it still does the work, so response time doesn't reveal who has an account.
export async function checkPassword(password, stored) {
  const [salt, key] = (stored || `${'0'.repeat(32)}:${'0'.repeat(KEY_LENGTH * 2)}`).split(':');
  const actual = await scryptAsync(password, Buffer.from(salt, 'hex'), KEY_LENGTH);
  return timingSafeEqual(actual, Buffer.from(key, 'hex')) && Boolean(stored);
}

export const newToken = () => randomBytes(32).toString('hex');

// Only this hash is stored, so a leaked database can't be used to sign in.
export const hashToken = (token) => createHash('sha256').update(token).digest('hex');

// Blocks a key after `max` hits until the window has passed.
export function createLimiter({ max, windowMs }) {
  const hits = new Map();
  const current = (key) => {
    const entry = hits.get(key);
    if (entry && entry.until <= Date.now()) hits.delete(key);
    return hits.get(key);
  };
  return {
    isBlocked: (key) => (current(key)?.count ?? 0) >= max,
    hit(key) {
      if (hits.size > 10_000) for (const k of [...hits.keys()]) current(k);
      const entry = current(key) ?? { count: 0, until: Date.now() + windowMs };
      entry.count++;
      hits.set(key, entry);
    },
    clear: (key) => hits.delete(key),
  };
}

// The single admin login. Its sessions live in memory, so restarting the server (which is
// needed to change the password in .env) also logs the admin out everywhere.
export function createAdmin({ email, password }) {
  const sessions = new Map();
  const digest = (text) => createHash('sha256').update(text).digest();
  const adminEmail = email.toLowerCase();
  const domain = adminEmail.slice(adminEmail.lastIndexOf('@'));
  return {
    user: { role: 'admin', name: 'Admin', email },
    isEmail: (candidate) => candidate === adminEmail,
    // Clients can't register lookalike addresses at the admin's domain.
    isReserved: (candidate) => candidate.endsWith(domain),
    checkPassword: (candidate) => timingSafeEqual(digest(candidate), digest(password)),
    startSession(tokenHash, expiresAt) {
      for (const [key, expiry] of sessions) if (expiry <= Date.now()) sessions.delete(key);
      sessions.set(tokenHash, expiresAt.getTime());
    },
    hasSession: (tokenHash) => (sessions.get(tokenHash) ?? 0) > Date.now(),
    endSession: (tokenHash) => sessions.delete(tokenHash),
  };
}

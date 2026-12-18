import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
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

// The single admin login.
export function createAdmin({ email, password }) {
  const digest = (text) => createHash('sha256').update(text).digest();
  const adminEmail = email.toLowerCase();
  const domain = adminEmail.slice(adminEmail.lastIndexOf('@'));
  return {
    user: { role: 'admin', name: 'Admin', email },
    isEmail: (candidate) => candidate === adminEmail,
    // Clients can't register lookalike addresses at the admin's domain.
    isReserved: (candidate) => candidate.endsWith(domain),
    checkPassword: (candidate) => timingSafeEqual(digest(candidate), digest(password)),
    // What identifies an admin session in the database. It depends on the login details,
    // so changing the admin password also logs the admin out everywhere.
    sessionKey: (token) => createHmac('sha256', token).update(`${adminEmail}\n${password}`).digest('hex'),
  };
}

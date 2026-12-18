import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Load settings from .env in the project root, if there is one. Real environment variables win.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env');

// The files that create the database tables. Netlify looks for them in this folder.
export const MIGRATIONS = path.join(root, 'netlify', 'database', 'migrations');

try {
  process.loadEnvFile(envFile);
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

export function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`${name} is not set. Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }
  return value;
}

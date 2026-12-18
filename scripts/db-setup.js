// Creates the app database (and the test database, if TEST_DATABASE_URL is set) and its tables.
import pg from 'pg';
import { MIGRATIONS, requireEnv } from '../server/env.js';
import { createDb, explainDbError } from '../server/db.js';

async function ensureDatabase(url) {
  const name = new URL(url).pathname.slice(1);
  // Connect to the built-in "postgres" database on the same server to create the target one.
  const admin = new URL(url);
  admin.pathname = '/postgres';
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (rowCount) {
      console.log(`Database "${name}" already exists.`);
    } else {
      await client.query(`CREATE DATABASE ${pg.escapeIdentifier(name)}`);
      console.log(`Created database "${name}".`);
    }
  } finally {
    await client.end();
  }

  const db = createDb(url);
  try {
    await db.migrate(MIGRATIONS);
    console.log(`Tables are ready in "${name}".`);
  } finally {
    await db.close();
  }
}

const urls = [requireEnv('DATABASE_URL'), process.env.TEST_DATABASE_URL].filter(Boolean);
try {
  for (const url of urls) await ensureDatabase(url);
} catch (err) {
  console.error(`Database setup failed: ${explainDbError(err)}`);
  process.exit(1);
}

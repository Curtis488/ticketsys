import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MIGRATIONS, requireEnv } from './env.js';
import { createAppFromEnv } from './setup.js';
import { createDb, explainDbError } from './db.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 3000;
const dev = process.argv.includes('--dev');

const db = createDb(requireEnv('DATABASE_URL'));
try {
  await db.migrate(MIGRATIONS);
} catch (err) {
  console.error(`Could not connect to the database: ${explainDbError(err)}`);
  process.exit(1);
}

const appUrl = process.env.APP_URL || `http://localhost:${port}`;
const { app, mailer } = createAppFromEnv({ db, appUrl });
if (mailer) {
  mailer.verify().then(
    () => console.log('Email is ready.'),
    (err) => console.error(`Email is not working: ${err.message}`)
  );
} else {
  console.log('Email is off: set SMTP_USER and SMTP_PASS in .env to send welcome and password emails.');
}

const server = http.createServer(app);

if (dev) {
  // Run Vite inside Express so the UI (with hot reload) and the API share one port.
  const { createServer } = await import('vite');
  const vite = await createServer({
    configFile: path.join(root, 'vite.config.js'),
    server: { middlewareMode: true, hmr: { server } },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  const dist = path.join(root, 'dist');
  if (!fs.existsSync(path.join(dist, 'index.html'))) {
    console.error('No built UI found. Run "npm run build" first, or use "npm run dev".');
    process.exit(1);
  }
  app.use(express.static(dist));
  app.get('/{*path}', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

server.listen(port, () => {
  console.log(`Ticket system running at http://localhost:${port}${dev ? ' (dev)' : ''}`);
});

import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireEnv } from './env.js';
import { createApp } from './app.js';
import { createAdmin } from './auth.js';
import { createMailer } from './mailer.js';
import { createDb, explainDbError } from './db.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 3000;
const dev = process.argv.includes('--dev');

const db = createDb(requireEnv('DATABASE_URL'));
try {
  await db.migrate();
} catch (err) {
  console.error(`Could not connect to the database: ${explainDbError(err)}`);
  process.exit(1);
}

const adminPassword = requireEnv('ADMIN_PASSWORD');
if (adminPassword.length < 8) {
  console.error('ADMIN_PASSWORD in .env must be at least 8 characters.');
  process.exit(1);
}
const admin = createAdmin({ email: requireEnv('ADMIN_EMAIL'), password: adminPassword });

const mailer = createMailer({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 465,
  user: process.env.SMTP_USER,
  pass: process.env.SMTP_PASS,
  from: process.env.MAIL_FROM,
});
if (mailer) {
  mailer.verify().then(
    () => console.log('Email is ready.'),
    (err) => console.error(`Email is not working: ${err.message}`)
  );
} else {
  console.log('Email is off: set SMTP_USER and SMTP_PASS in .env to send welcome and password emails.');
}

const appUrl = (process.env.APP_URL || `http://localhost:${port}`).replace(/\/+$/, '');
const app = createApp({ db, admin, mailer, appUrl });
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

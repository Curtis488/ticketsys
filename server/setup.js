import { createApp } from './app.js';
import { createAdmin } from './auth.js';
import { createMailer } from './mailer.js';

function need(name) {
  if (!process.env[name]) throw new Error(`${name} is not set.`);
  return process.env[name];
}

// Builds the API from the settings. Shared by the local server and the Netlify function.
export function createAppFromEnv({ db, appUrl }) {
  const password = need('ADMIN_PASSWORD');
  if (password.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters.');
  const mailer = createMailer({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM,
  });
  const admin = createAdmin({ email: need('ADMIN_EMAIL'), password });
  return { app: createApp({ db, admin, mailer, appUrl: appUrl.replace(/\/+$/, '') }), mailer };
}

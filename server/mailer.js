import nodemailer from 'nodemailer';

const APP_NAME = 'Restaurant Orders';

// Returns null when email isn't set up in .env.
export function createMailer({ host, port, user, pass, from }) {
  const address = from || user;
  if (!host || !address || (user && !pass)) return null;
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: Boolean(user), // never send the mailbox password unencrypted
    auth: user ? { user, pass } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return {
    verify: () => transport.verify(),
    send: ({ to, subject, text }) =>
      transport.sendMail({ from: { name: APP_NAME, address }, to: { name: '', address: to }, subject, text }),
  };
}

export const welcomeEmail = ({ name, email }, appUrl) => ({
  to: email,
  subject: `Welcome to ${APP_NAME}`,
  text: `Hello ${name},

Your account has been created with this email address. You can now order and follow your orders here:
${appUrl}

If you didn't create this account, someone else used your address. You can take control of it by choosing "Forgot password?" on the login page.
`,
});

export const passwordEmail = ({ name, email }, link) => ({
  to: email,
  subject: 'Confirm your password change',
  text: `Hello ${name},

We received a request to change your password. If it was you, open this link to confirm and choose a new one:
${link}

The link works once and expires in 1 hour.

If it wasn't you, ignore this email. Your password stays the same.
`,
});

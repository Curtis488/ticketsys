import crypto from 'node:crypto';
import express from 'express';
import { checkPassword, hashPassword, hashToken, newToken } from './auth.js';
import { passwordEmail, welcomeEmail } from './mailer.js';

const CATEGORIES = ['soups', 'rice', 'grills', 'sides', 'extras', 'drinks'];
const ORDER_TYPES = ['dine_in', 'takeaway', 'delivery'];
const STATUSES = ['new', 'preparing', 'ready', 'completed', 'cancelled'];
const REPORT_PERIODS = ['day', 'week', 'month', 'year'];
const MAX_ID = 2147483647; // Postgres integer
const MAX_PRICE = 1_000_000; // pesewas, i.e. GH₵ 10,000

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 200;
const SESSION_COOKIE = 'session';
const HOUR_MS = 60 * 60 * 1000;
const SESSION_MS = 7 * 24 * HOUR_MS;

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const isIntBetween = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

// A real date from 2000 to 2099, written as 2026-12-17.
function isDate(v) {
  if (typeof v !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(v)) return false;
  const date = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(v);
}

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO = '2mb'; // the app shrinks photos to far less than this before sending them

// What kind of photo the bytes really are, whatever the sender called them. Null if it isn't one.
function photoType(data) {
  if (!Buffer.isBuffer(data)) return null;
  const starts = (hex) => data.subarray(0, hex.length / 2).toString('hex') === hex;
  if (starts('ffd8ff')) return 'image/jpeg';
  if (starts('89504e470d0a1a0a')) return 'image/png';
  if (starts('52494646') && data.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

const PRICE_ERROR = 'price must be between GH₵ 0 and GH₵ 10,000';

const passwordErrors = (password) =>
  typeof password === 'string' && password.length >= MIN_PASSWORD && password.length <= MAX_PASSWORD
    ? []
    : [`password must be ${MIN_PASSWORD} to ${MAX_PASSWORD} characters`];

function validateRegistration(body) {
  const value = { name: str(body.name, 100), email: str(body.email, 255).toLowerCase(), password: body.password };
  const errors = [];
  if (!value.name) errors.push('name is required');
  if (!/^[^\s@,;<>()"]+@[^\s@,;<>()"]+\.[^\s@,;<>()"]+$/.test(value.email)) errors.push('a valid email is required');
  errors.push(...passwordErrors(value.password));
  return { errors, value };
}

function validateDish(body) {
  const value = {
    name: str(body.name, 100),
    description: str(body.description, 300),
    category: body.category,
    price: body.price,
  };
  const errors = [];
  if (!value.name) errors.push('name is required');
  if (!CATEGORIES.includes(value.category)) errors.push(`category must be one of ${CATEGORIES.join(', ')}`);
  if (!isIntBetween(value.price, 0, MAX_PRICE)) errors.push(PRICE_ERROR);
  return { errors, value };
}

// Checks only the fields that were sent; the rest stay as they are.
function validateDishPatch(body) {
  const errors = [];
  const value = {};
  if ('name' in body) {
    value.name = str(body.name, 100);
    if (!value.name) errors.push('name is required');
  }
  if ('description' in body) value.description = str(body.description, 300);
  if ('category' in body) {
    value.category = body.category;
    if (!CATEGORIES.includes(value.category)) errors.push(`category must be one of ${CATEGORIES.join(', ')}`);
  }
  if ('price' in body) {
    value.price = body.price;
    if (!isIntBetween(value.price, 0, MAX_PRICE)) errors.push(PRICE_ERROR);
  }
  if ('available' in body) {
    value.available = body.available;
    if (typeof value.available !== 'boolean') errors.push('available must be true or false');
  }
  if ('photo' in body) {
    value.photo = body.photo;
    if (!['starter', 'none'].includes(value.photo)) errors.push('photo must be starter or none');
  }
  if (!Object.keys(value).length) errors.push('nothing to change');
  return { errors, value };
}

function validateOrder(body) {
  const isDelivery = body.type === 'delivery';
  const value = {
    type: body.type,
    customer: str(body.customer, 100),
    phone: isDelivery ? str(body.phone, 30) : '',
    location: isDelivery ? str(body.location, 200) : '',
    notes: str(body.notes, 500),
    items: [],
  };
  const errors = [];
  if (!ORDER_TYPES.includes(value.type)) errors.push(`type must be one of ${ORDER_TYPES.join(', ')}`);
  else if (!value.customer) errors.push(value.type === 'dine_in' ? 'table is required' : 'customer name is required');

  if (isDelivery) {
    if (!/^\+?[\d\s()-]+$/.test(value.phone) || !isIntBetween(value.phone.replace(/\D/g, '').length, 9, 15)) {
      errors.push('a valid phone number is required');
    }
    if (!value.location) errors.push('location is required');
  }

  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length) errors.push('choose at least one dish');
  if (items.some((i) => !isObject(i) || !isIntBetween(i.dishId, 1, MAX_ID) || !isIntBetween(i.quantity, 1, 99))) {
    errors.push('each dish needs a quantity from 1 to 99');
  } else if (new Set(items.map((i) => i.dishId)).size !== items.length) {
    errors.push('each dish can only be listed once; use quantity instead');
  } else {
    value.items = items.map(({ dishId, quantity }) => ({ dishId, quantity }));
  }
  return { errors, value };
}

function sessionToken(req) {
  const match = /(?:^|;\s*)session=([0-9a-f]{64})(?:;|$)/.exec(req.headers.cookie || '');
  return match && match[1];
}

const requireRole = (role) => (req, res, next) =>
  req.user.role === role ? next() : res.status(403).json({ error: `Only ${role === 'admin' ? 'the admin' : 'clients'} can do that` });
const requireAdmin = requireRole('admin');
const requireClient = requireRole('client');

const notFound = (res) => res.status(404).json({ error: 'not found' });

function apiRouter({ db, admin, mailer, appUrl }) {
  const router = express.Router();
  router.use(express.json({ limit: '1mb' }));

  // Every handler gets a plain-object body, even when none was sent.
  router.use((req, res, next) => {
    req.body = isObject(req.body) ? req.body : {};
    next();
  });

  // Ids are positive Postgres integers; anything else can't exist.
  router.param('id', (req, res, next, id) => {
    if (!/^\d+$/.test(id) || !isIntBetween(Number(id), 1, MAX_ID)) return notFound(res);
    req.id = Number(id);
    next();
  });

  // ---------- accounts ----------

  const cookieOptions = (req) => ({ httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/' });

  // Allows `max` attempts per key until the window has passed. Keys are hashed because they
  // contain email and network addresses.
  const limiter = (name, max, windowMs) => {
    const keyFor = (key) => hashToken(`${name} ${key}`);
    return {
      tooMany: async (key) => (await db.countAttempt(keyFor(key), windowMs)) > max,
      clear: (key) => db.clearAttempts(keyFor(key)),
    };
  };
  const logins = limiter('login', 10, HOUR_MS / 4);
  const registrations = limiter('register', 30, HOUR_MS);
  const passwordRequests = limiter('password', 5, HOUR_MS);

  async function startSession(req, res, user) {
    const token = newToken();
    const expiresAt = new Date(Date.now() + SESSION_MS);
    if (user.role === 'admin') await db.createAdminSession(admin.sessionKey(token), expiresAt);
    else await db.createSession(hashToken(token), user.id, expiresAt);
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions(req), maxAge: SESSION_MS });
  }

  const asClient = (user) => ({ ...user, role: 'client' });

  router.use(async (req, res, next) => {
    const token = sessionToken(req);
    req.user = null;
    if (token) {
      const [client, isAdmin] = await Promise.all([
        db.getSessionUser(hashToken(token)),
        db.hasAdminSession(admin.sessionKey(token)),
      ]);
      req.user = isAdmin ? admin.user : client && asClient(client);
    }
    next();
  });

  router.get('/me', (req, res) => {
    res.json({ user: req.user });
  });

  // Resolves to whether the email was handed to the mail server.
  async function trySend(message) {
    if (!mailer) return false;
    try {
      await mailer.send(message);
      return true;
    } catch (err) {
      console.error(`Could not send "${message.subject}": ${err.message}`);
      return false;
    }
  }

  // New accounts are always clients. The only admin is the one in the settings.
  router.post('/register', async (req, res) => {
    const { errors, value } = validateRegistration(req.body);
    if (errors.length) return res.status(400).json({ errors });
    const { name, email, password } = value;
    if (admin.isReserved(email)) return res.status(400).json({ errors: ['that email address cannot be registered'] });
    if (await registrations.tooMany(req.ip)) {
      return res.status(429).json({ error: 'Too many new accounts. Try again later.' });
    }
    const user = asClient(await db.createUser({ name, email, passwordHash: await hashPassword(password) }));
    await startSession(req, res, user);
    res.status(201).json({ user, emailSent: await trySend(welcomeEmail(user, appUrl)) });
  });

  router.post('/login', async (req, res) => {
    const email = str(req.body.email, 255).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password.slice(0, MAX_PASSWORD + 1) : '';
    const key = `${req.ip} ${email}`;
    if (await logins.tooMany(key)) {
      return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
    }
    let user = null;
    if (admin.isEmail(email)) {
      if (admin.checkPassword(password)) user = admin.user;
    } else {
      const { passwordHash, ...client } = (await db.getLogin(email)) ?? {};
      if (await checkPassword(password, passwordHash)) user = asClient(client);
    }
    if (!user) return res.status(401).json({ error: 'Wrong email or password' });
    await logins.clear(key);
    await startSession(req, res, user);
    res.json({ user });
  });

  router.post('/logout', async (req, res) => {
    const token = sessionToken(req);
    if (token) {
      await db.deleteAdminSession(admin.sessionKey(token));
      await db.deleteSession(hashToken(token));
    }
    res.clearCookie(SESSION_COOKIE, cookieOptions(req));
    res.status(204).end();
  });

  // Emails a one-time link; the password only changes once that link is used.
  async function sendPasswordLink(user) {
    const token = newToken();
    await db.createPasswordReset(hashToken(token), user.id, new Date(Date.now() + HOUR_MS));
    return trySend(passwordEmail(user, `${appUrl}/reset-password?token=${token}`));
  }

  // Works for a logged-in client, or for anyone with an email address ("Forgot password?").
  router.post('/password/request', async (req, res) => {
    if (req.user?.role === 'admin') {
      return res.status(403).json({ error: 'The admin password is changed in the server settings' });
    }
    if (!mailer) return res.status(503).json({ error: 'Email is not set up yet, so passwords cannot be changed' });
    const email = req.user?.email ?? str(req.body.email, 255).toLowerCase();
    if (!email) return res.status(400).json({ errors: ['email is required'] });
    if (await passwordRequests.tooMany(email)) {
      return res.status(429).json({ error: 'Too many requests. Try again in an hour.' });
    }

    if (req.user) {
      const sent = await sendPasswordLink(req.user);
      return sent ? res.status(204).end() : res.status(502).json({ error: 'The email could not be sent. Try again later.' });
    }
    // Answer the same way, at the same speed, whether or not the address has an account.
    const sending = (async () => {
      const user = await db.getLogin(email);
      if (user) await sendPasswordLink(user);
    })().catch((err) => console.error(err));
    req.waitUntil?.(sending); // Netlify would otherwise stop as soon as the answer is sent
    res.status(204).end();
  });

  router.post('/password/reset', async (req, res) => {
    const errors = passwordErrors(req.body.password);
    if (errors.length) return res.status(400).json({ errors });
    const tokenHash = hashToken(str(req.body.token, 100));
    if (!(await db.resetPassword(tokenHash, await hashPassword(req.body.password)))) {
      return res.status(400).json({ error: 'This link has expired or was already used. Ask for a new one.' });
    }
    res.clearCookie(SESSION_COOKIE, cookieOptions(req));
    res.status(204).end();
  });

  // Everything below needs an account.
  router.use((req, res, next) => (req.user ? next() : res.status(401).json({ error: 'Please log in' })));

  router.patch('/me', requireClient, async (req, res) => {
    const name = str(req.body.name, 100);
    if (!name) return res.status(400).json({ errors: ['name is required'] });
    res.json({ user: asClient(await db.renameUser(req.user.id, name)) });
  });

  // ---------- menu ----------

  router.get('/dishes', async (req, res) => {
    res.json(await db.listDishes());
  });

  router.post('/dishes', requireAdmin, async (req, res) => {
    const { errors, value } = validateDish(req.body);
    if (errors.length) return res.status(400).json({ errors });
    res.status(201).json(await db.createDish(value));
  });

  router.patch('/dishes/:id', requireAdmin, async (req, res) => {
    const { errors, value } = validateDishPatch(req.body);
    if (errors.length) return res.status(400).json({ errors });
    const dish = await db.updateDish(req.id, value);
    dish ? res.json(dish) : notFound(res);
  });

  // Checks for the admin before reading the photo.
  router.put('/dishes/:id/photo', requireAdmin, express.raw({ type: PHOTO_TYPES, limit: MAX_PHOTO }), async (req, res) => {
    const type = photoType(req.body);
    if (!type) return res.status(400).json({ error: 'The photo must be a JPEG, PNG or WebP picture' });
    const version = crypto.createHash('sha256').update(req.body).digest('hex').slice(0, 16);
    const dish = await db.setDishPhoto(req.id, { type, data: req.body, version });
    dish ? res.json(dish) : notFound(res);
  });

  // A new photo gets a new address, so browsers can keep each one.
  router.get('/dishes/:id/photo/:version', async (req, res) => {
    const photo = await db.getDishPhoto(req.id, req.params.version);
    if (!photo) return notFound(res);
    res.set({
      'Content-Type': photo.type,
      'Cache-Control': 'private, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
    res.send(photo.data);
  });

  // ---------- orders ----------

  router.get('/orders', requireAdmin, async (req, res) => {
    res.json(await db.listActiveOrders());
  });

  function periodErrors({ period, date }) {
    const errors = [];
    if (!REPORT_PERIODS.includes(period)) errors.push(`period must be one of ${REPORT_PERIODS.join(', ')}`);
    if (date !== undefined && !isDate(date)) errors.push('date must look like 2026-12-17');
    return errors;
  }

  // The admin sees every order, or those of one day, week, month or year; clients see their own.
  router.get('/orders/history', async (req, res) => {
    const before = req.query.before === undefined ? MAX_ID : Number(req.query.before);
    if (!isIntBetween(before, 1, MAX_ID)) return res.status(400).json({ errors: ['before must be an order number'] });
    const isAdmin = req.user.role === 'admin';
    if (isAdmin && req.query.period !== undefined) {
      const errors = periodErrors(req.query);
      if (errors.length) return res.status(400).json({ errors });
      return res.json(await db.listPeriodOrders(req.query.period, req.query.date ?? null, before));
    }
    res.json(await db.listOrderHistory(before, isAdmin ? null : req.user.id));
  });

  router.get('/reports', requireAdmin, async (req, res) => {
    const { period, date } = req.query;
    const errors = periodErrors(req.query);
    if (errors.length) return res.status(400).json({ errors });
    res.json(await db.getReport(period, date ?? null));
  });

  router.post('/orders', requireClient, async (req, res) => {
    const { errors, value } = validateOrder(req.body);
    if (errors.length) return res.status(400).json({ errors });
    res.status(201).json(await db.createOrder(req.user.id, value));
  });

  router.patch('/orders/:id', async (req, res) => {
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ errors: [`status must be one of ${STATUSES.join(', ')}`] });
    }
    const isAdmin = req.user.role === 'admin';
    if (!isAdmin && status !== 'cancelled') return res.status(403).json({ error: 'Only the admin can do that' });
    const order = isAdmin
      ? await db.setOrderStatus(req.id, status)
      : await db.cancelOwnOrder(req.id, req.user.id);
    order ? res.json(order) : notFound(res);
  });

  router.use((req, res) => notFound(res));

  // eslint-disable-next-line no-unused-vars
  router.use((err, req, res, next) => {
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'internal error' : err.message });
  });

  return router;
}

// `mailer` may be null when email isn't set up. `appUrl` is where links in emails point.
export function createApp({ db, admin, mailer, appUrl }) {
  const app = express();
  app.use('/api', apiRouter({ db, admin, mailer, appUrl }));
  return app;
}

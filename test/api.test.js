import { test, after } from 'node:test';
import assert from 'node:assert';
import pg from 'pg';
import { MIGRATIONS, requireEnv } from '../server/env.js';
import { createApp } from '../server/app.js';
import { createAdmin } from '../server/auth.js';
import { createDb } from '../server/db.js';

// Runs against TEST_DATABASE_URL, whose tables are emptied first.
const testUrl = requireEnv('TEST_DATABASE_URL');
const admin = new pg.Client({ connectionString: testUrl });
await admin.connect();

const db = createDb(testUrl);
await db.migrate(MIGRATIONS);
await admin.query(
  `TRUNCATE order_items, orders, dish_photos, dishes, sessions, admin_sessions, attempts, password_resets, users RESTART IDENTITY`
);
await db.migrate(MIGRATIONS); // puts the starter menu back
await admin.end();

const ADMIN = { email: 'name@restaurant.Admin', password: 'admin-test-pass' };
const outbox = [];
let mailWorks = true;
const mailer = {
  async send(message) {
    if (!mailWorks) throw new Error('mail server is down (expected in this test)');
    outbox.push(message);
  },
};
const server = createApp({ db, admin: createAdmin(ADMIN), mailer, appUrl: 'https://app.test' }).listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://localhost:${server.address().port}/api`;

after(async () => {
  server.close();
  await db.close();
});

async function callAs(cookie, method, url, body) {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', cookie },
    body: body && JSON.stringify(body),
  });
  return {
    status: res.status,
    body: res.status === 204 ? null : await res.json(),
    setCookie: res.headers.get('set-cookie'),
  };
}

// Registers someone and returns the cookie that keeps them logged in.
async function register(name, extra) {
  const account = { name, email: `${name}@example.com`, password: 'correct horse', ...extra };
  const res = await callAs('', 'POST', '/register', account);
  assert.strictEqual(res.status, 201);
  return { cookie: res.setCookie.split(';')[0], setCookie: res.setCookie, ...res.body };
}

const login = (email, password) => callAs('', 'POST', '/login', { email, password });
const adminLogin = await login(ADMIN.email, ADMIN.password);
assert.strictEqual(adminLogin.status, 200);
const adminCookie = adminLogin.setCookie.split(';')[0];
const regular = await register('regular');
// Acts as the admin, except for placing orders, which only clients can do.
const call = (method, url, body) =>
  callAs(method === 'POST' && url === '/orders' ? regular.cookie : adminCookie, method, url, body);

const menu = (await call('GET', '/dishes')).body;
const dish = (name) => menu.find((d) => d.name === name);
const jollof = dish('Jollof Rice with Chicken');
const sobolo = dish('Sobolo');

const order = (items, extra) => ({ type: 'dine_in', customer: 'Table 4', items, ...extra });

test('starter menu is added once', async () => {
  assert.ok(menu.length > 20);
  assert.strictEqual(dish('Extra Shito').category, 'extras');
  assert.strictEqual(dish('Extra Chicken').category, 'extras');
  await db.migrate(MIGRATIONS);
  assert.strictEqual((await call('GET', '/dishes')).body.length, menu.length);
});

test('order lifecycle', async () => {
  const created = await call('POST', '/orders', order(
    [{ dishId: jollof.id, quantity: 2 }, { dishId: sobolo.id, quantity: 3, price: 1 }],
    { notes: 'no pepper' }
  ));
  assert.strictEqual(created.status, 201);
  assert.strictEqual(created.body.status, 'new');
  assert.strictEqual(created.body.notes, 'no pepper');
  assert.strictEqual(created.body.total, 2 * jollof.price + 3 * sobolo.price); // client price ignored
  assert.deepStrictEqual(created.body.items.map((i) => [i.name, i.quantity]), [
    ['Jollof Rice with Chicken', 2],
    ['Sobolo', 3],
  ]);
  const { id } = created.body;
  const later = await call('POST', '/orders', order([{ dishId: sobolo.id, quantity: 1 }]));

  const active = await call('GET', '/orders');
  assert.deepStrictEqual(active.body.map((o) => o.id), [id, later.body.id]);

  for (const status of ['preparing', 'ready', 'completed']) {
    const res = await call('PATCH', `/orders/${id}`, { status });
    assert.strictEqual(res.body.status, status);
  }
  assert.deepStrictEqual((await call('GET', '/orders')).body.map((o) => o.id), [later.body.id]);

  // History has every order, finished or not, newest first.
  const history = (await call('GET', '/orders/history')).body;
  assert.deepStrictEqual(history.orders.map((o) => [o.id, o.status]), [[later.body.id, 'new'], [id, 'completed']]);
  assert.strictEqual(history.hasMore, false);
});

test('history pages through all orders without gaps or repeats', async () => {
  for (let i = 0; i < 55; i++) await call('POST', '/orders', order([{ dishId: sobolo.id, quantity: 1 }]));
  const first = (await call('GET', '/orders/history')).body;
  assert.strictEqual(first.orders.length, 50);
  assert.strictEqual(first.hasMore, true);
  const second = (await call('GET', `/orders/history?before=${first.orders.at(-1).id}`)).body;
  assert.strictEqual(second.hasMore, false);
  const ids = [...first.orders, ...second.orders].map((o) => o.id);
  assert.deepStrictEqual(ids, Array.from({ length: ids[0] }, (_, i) => ids[0] - i));
  assert.strictEqual((await call('GET', '/orders/history?before=abc')).status, 400);
});

test('sold-out dishes cannot be ordered, and nothing is saved', async () => {
  const before = (await call('GET', '/orders')).body.length;
  const kelewele = dish('Kelewele');
  assert.strictEqual((await call('PATCH', `/dishes/${kelewele.id}`, { available: false })).body.available, false);

  const items = [{ dishId: jollof.id, quantity: 1 }, { dishId: kelewele.id, quantity: 1 }];
  const refused = await call('POST', '/orders', order(items));
  assert.strictEqual(refused.status, 409);
  assert.strictEqual(refused.body.error, 'Kelewele is sold out');
  assert.strictEqual((await call('GET', '/orders')).body.length, before);

  await call('PATCH', `/dishes/${kelewele.id}`, { available: true });
  assert.strictEqual((await call('POST', '/orders', order(items))).status, 201);
});

test('changing a price does not alter existing tickets', async () => {
  const waakye = dish('Waakye Special');
  const { body: o } = await call('POST', '/orders', order([{ dishId: waakye.id, quantity: 1 }]));
  const patched = await call('PATCH', `/dishes/${waakye.id}`, { price: 9900 });
  assert.strictEqual(patched.body.price, 9900);
  assert.strictEqual(patched.body.available, true);
  const saved = (await call('GET', '/orders')).body.find((x) => x.id === o.id);
  assert.strictEqual(saved.total, waakye.price);
});

test('adding a dish', async () => {
  const added = await call('POST', '/dishes', { name: 'Gari Foto', category: 'rice', price: 4000 });
  assert.strictEqual(added.status, 201);
  assert.strictEqual(added.body.available, true);
  assert.strictEqual((await call('POST', '/dishes', { name: 'gari foto', category: 'rice', price: 1 })).status, 409);
});

test('editing a dish', async () => {
  const redRed = dish('Red Red');
  const { body: o } = await call('POST', '/orders', order([{ dishId: redRed.id, quantity: 1 }]));
  const changes = { name: 'Red Red with Fish', description: '', category: 'sides', price: 5000 };
  const edited = await call('PATCH', `/dishes/${redRed.id}`, changes);
  assert.deepStrictEqual(edited.body, { id: redRed.id, available: true, photo: 'starter', ...changes });
  const saved = (await call('GET', '/orders')).body.find((x) => x.id === o.id);
  assert.strictEqual(saved.items[0].name, 'Red Red');

  assert.strictEqual((await call('PATCH', `/dishes/${redRed.id}`, { name: 'sobolo' })).status, 409);
  assert.strictEqual((await call('PATCH', `/dishes/${redRed.id}`, { name: ' ' })).status, 400);
  assert.strictEqual((await call('PATCH', `/dishes/${redRed.id}`, { category: 'x' })).status, 400);
  assert.strictEqual((await call('PATCH', '/dishes/9999', { name: 'x' })).status, 404);
});

// The first bytes decide what a file is, so these are enough to pass for photos.
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x80, 0xfe, 0x0d, 0x0a]);
const PNG = Buffer.from('89504e470d0a1a0a00ff', 'hex');
const sendPhoto = (cookie, id, data, type = 'image/jpeg') =>
  fetch(`${base}/dishes/${id}/photo`, { method: 'PUT', headers: { 'Content-Type': type, cookie }, body: data });
const getPhoto = (cookie, id, version) => fetch(`${base}/dishes/${id}/photo/${version}`, { headers: { cookie } });

test('only the admin can add, change and remove dish photos', async () => {
  const { id } = sobolo;
  const photoNow = async () => (await call('GET', '/dishes')).body.find((d) => d.id === id).photo;
  assert.strictEqual(sobolo.photo, 'starter');

  assert.strictEqual((await sendPhoto('', id, JPEG)).status, 401);
  assert.strictEqual((await sendPhoto(regular.cookie, id, JPEG)).status, 403);
  assert.strictEqual((await callAs(regular.cookie, 'PATCH', `/dishes/${id}`, { photo: 'none' })).status, 403);
  assert.strictEqual(await photoNow(), 'starter');

  const added = await sendPhoto(adminCookie, id, JPEG);
  assert.strictEqual(added.status, 200);
  const first = (await added.json()).photo;
  assert.strictEqual(await photoNow(), first);
  const seen = await getPhoto(regular.cookie, id, first); // clients can look
  assert.strictEqual(seen.headers.get('content-type'), 'image/jpeg');
  assert.strictEqual(seen.headers.get('x-content-type-options'), 'nosniff');
  assert.deepStrictEqual(Buffer.from(await seen.arrayBuffer()), JPEG);
  assert.strictEqual((await getPhoto('', id, first)).status, 401);

  // A client still can't change or remove it. Other changes to the dish leave it alone.
  assert.strictEqual((await sendPhoto(regular.cookie, id, PNG)).status, 403);
  assert.strictEqual((await callAs(regular.cookie, 'PATCH', `/dishes/${id}`, { photo: 'none' })).status, 403);
  await call('PATCH', `/dishes/${id}`, { available: true });
  assert.strictEqual(await photoNow(), first);

  const second = (await (await sendPhoto(adminCookie, id, PNG, 'image/png')).json()).photo;
  assert.notStrictEqual(second, first);
  assert.strictEqual((await getPhoto(adminCookie, id, first)).status, 404);
  assert.strictEqual((await getPhoto(adminCookie, id, second)).headers.get('content-type'), 'image/png');

  // Not photos, whatever they're called.
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';
  assert.strictEqual((await sendPhoto(adminCookie, id, svg, 'image/jpeg')).status, 400);
  assert.strictEqual((await sendPhoto(adminCookie, id, svg, 'image/svg+xml')).status, 400);
  assert.strictEqual((await call('PUT', `/dishes/${id}/photo`, { photo: 'x' })).status, 400);
  assert.strictEqual((await sendPhoto(adminCookie, id, Buffer.concat([JPEG, Buffer.alloc(3_000_000)]))).status, 413);
  assert.strictEqual((await sendPhoto(adminCookie, 9999, JPEG)).status, 404);
  assert.strictEqual((await call('PATCH', `/dishes/${id}`, { photo: first })).status, 400);
  assert.strictEqual(await photoNow(), second);

  assert.strictEqual((await call('PATCH', `/dishes/${id}`, { photo: 'none' })).body.photo, 'none');
  assert.strictEqual((await getPhoto(adminCookie, id, second)).status, 404);
  assert.strictEqual((await call('PATCH', `/dishes/${id}`, { photo: 'starter' })).body.photo, 'starter');
});

test('validation errors', async () => {
  const item = { dishId: jollof.id, quantity: 1 };
  const bad = [
    order([]),
    order([item, item]),
    order([item], { customer: ' ' }),
    order([item], { type: 'drone' }),
    ...[0, -1, 1.5, 100, '2', null].map((quantity) => order([{ dishId: jollof.id, quantity }])),
  ];
  for (const body of bad) assert.strictEqual((await call('POST', '/orders', body)).status, 400, JSON.stringify(body));
  assert.strictEqual((await call('POST', '/orders', order([{ dishId: 9999, quantity: 1 }]))).status, 409);

  assert.strictEqual((await call('POST', '/dishes', { name: '', category: 'rice', price: 1 })).status, 400);
  assert.strictEqual((await call('PATCH', `/dishes/${jollof.id}`, { price: -5 })).status, 400);
  assert.strictEqual((await call('PATCH', `/dishes/${jollof.id}`, {})).status, 400);
  assert.strictEqual((await call('PATCH', '/orders/1', { status: 'bogus' })).status, 400);
  assert.strictEqual((await call('PATCH', '/orders/9999', { status: 'ready' })).status, 404);
  assert.strictEqual((await call('PATCH', '/orders/abc', { status: 'ready' })).status, 404);

  const badJson = await fetch(base + '/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', cookie: regular.cookie },
    body: '{not json',
  });
  assert.strictEqual(badJson.status, 400);
  assert.ok((await badJson.json()).error);
});

test('without logging in, nothing is available', async () => {
  const requests = [
    ['GET', '/dishes'], ['POST', '/dishes'], ['PATCH', '/dishes/1'],
    ['GET', '/orders'], ['GET', '/orders/history'], ['POST', '/orders'], ['PATCH', '/orders/1'],
  ];
  for (const cookie of ['', `session=${'0'.repeat(64)}`]) {
    for (const [method, url] of requests) {
      assert.strictEqual((await callAs(cookie, method, url)).status, 401, `${method} ${url}`);
    }
    assert.strictEqual((await callAs(cookie, 'GET', '/me')).body.user, null);
  }
});

test('registration always makes a client, and rejects bad input', async () => {
  const sly = await register('sly', { role: 'admin' });
  assert.strictEqual(sly.user.role, 'client');
  assert.match(sly.setCookie, /HttpOnly/);
  for (const email of ['name@restaurant.admin', 'other@Restaurant.Admin']) {
    const res = await callAs('', 'POST', '/register', { name: 'x', email, password: 'long enough' });
    assert.strictEqual(res.status, 400);
  }
  assert.deepStrictEqual(Object.keys(sly.user).sort(), ['email', 'id', 'name', 'role']);

  const account = { name: 'A', email: 'a@example.com', password: 'long enough' };
  for (const bad of [{ name: '' }, { email: 'nope' }, { email: 'a,b@example.com' }, { password: 'short' }, { password: 12345678 }]) {
    assert.strictEqual((await callAs('', 'POST', '/register', { ...account, ...bad })).status, 400);
  }
  assert.strictEqual((await callAs('', 'POST', '/register', { ...account, email: 'SLY@example.com' })).status, 409);
});

test('login and logout', async () => {
  await register('kofi');
  assert.strictEqual((await login('kofi@example.com', 'wrong')).status, 401);
  assert.strictEqual((await login('nobody@example.com', 'correct horse')).status, 401);
  const ok = await login('Kofi@Example.com', 'correct horse');
  assert.strictEqual(ok.status, 200);
  assert.strictEqual(ok.body.user.passwordHash, undefined);
  const cookie = ok.setCookie.split(';')[0];
  assert.strictEqual((await callAs(cookie, 'GET', '/me')).body.user.name, 'kofi');
  assert.strictEqual((await callAs(cookie, 'POST', '/logout')).status, 204);
  assert.strictEqual((await callAs(cookie, 'GET', '/dishes')).status, 401);

  for (let i = 0; i < 10; i++) await login('kofi@example.com', 'wrong');
  assert.strictEqual((await login('kofi@example.com', 'correct horse')).status, 429);
});

test('clients only reach their own orders', async () => {
  const ama = (await register('ama')).cookie;
  const yaw = (await register('yaw')).cookie;
  const items = [{ dishId: jollof.id, quantity: 1 }];

  const adminOnly = [
    ['GET', '/orders'],
    ['GET', '/reports?period=day'],
    ['PATCH', `/dishes/${jollof.id}`, { price: 1 }],
    ['POST', '/dishes', { name: 'Free food', category: 'rice', price: 0 }],
  ];
  for (const [method, url, body] of adminOnly) {
    assert.strictEqual((await callAs(ama, method, url, body)).status, 403, `${method} ${url}`);
  }

  const { body: first } = await callAs(ama, 'POST', '/orders', order(items));
  const { body: second } = await callAs(ama, 'POST', '/orders', order(items));
  const historyIds = async (cookie) => (await callAs(cookie, 'GET', '/orders/history')).body.orders.map((o) => o.id);
  assert.deepStrictEqual(await historyIds(ama), [second.id, first.id]);
  assert.deepStrictEqual(await historyIds(yaw), []);
  const seenByAdmin = (await call('GET', '/orders')).body.find((o) => o.id === first.id);
  assert.strictEqual(seenByAdmin.clientName, 'ama');

  const setStatus = (cookie, id, status) => callAs(cookie, 'PATCH', `/orders/${id}`, { status });
  assert.strictEqual((await setStatus(ama, first.id, 'completed')).status, 403);
  assert.strictEqual((await setStatus(yaw, first.id, 'cancelled')).status, 404);
  assert.strictEqual((await setStatus(ama, first.id, 'cancelled')).body.status, 'cancelled');
  await call('PATCH', `/orders/${second.id}`, { status: 'preparing' });
  assert.strictEqual((await setStatus(ama, second.id, 'cancelled')).status, 409);
});

test('reports add up completed orders for each period', async () => {
  const sql = new pg.Client({ connectionString: testUrl });
  await sql.connect();
  const finish = async (time, quantity, status = 'completed') => {
    const { body } = await call('POST', '/orders', order([{ dishId: jollof.id, quantity }]));
    await call('PATCH', `/orders/${body.id}`, { status });
    await sql.query('UPDATE orders SET updated_at = $2 WHERE id = $1', [body.id, time]);
    return body.total;
  };
  // 2020-02-12 is a Wednesday; its week starts on Monday the 10th.
  const price = await finish('2020-02-12T13:05:00Z', 1);
  await finish('2020-02-12T23:59:59Z', 2);
  await finish('2020-02-12T15:00:00Z', 9, 'cancelled');
  await finish('2020-02-11T10:00:00Z', 4);
  await finish('2020-02-29T10:00:00Z', 8);
  await finish('2020-12-31T10:00:00Z', 16);
  await sql.end();

  const report = async (period, date = '2020-02-12') => (await call('GET', `/reports?period=${period}&date=${date}`)).body;
  const day = await report('day');
  assert.deepStrictEqual([day.orders, day.revenue, day.cancelled], [2, 3 * price, 1]);
  assert.deepStrictEqual(day.previous, { orders: 1, revenue: 4 * price });
  assert.deepStrictEqual([day.from, day.previousDate, day.nextDate], ['2020-02-12T00:00:00', '2020-02-11', '2020-02-13']);
  assert.strictEqual(day.buckets.length, 24);
  assert.deepStrictEqual(day.buckets[13], { start: '2020-02-12T13:00:00', orders: 1, revenue: price });
  assert.deepStrictEqual([day.dishes[0].id, day.dishes[0].quantity], [jollof.id, 3]);
  assert.strictEqual(day.dishes.at(-1).quantity, 0);

  const summary = ({ from, orders, revenue, buckets }) => [from.slice(0, 10), orders, revenue / price, buckets.length];
  assert.deepStrictEqual(summary(await report('week')), ['2020-02-10', 3, 7, 7]);
  assert.deepStrictEqual(summary(await report('month')), ['2020-02-01', 4, 15, 29]);
  assert.deepStrictEqual(summary(await report('year')), ['2020-01-01', 5, 31, 12]);

  const today = (await call('GET', '/reports?period=day')).body;
  assert.deepStrictEqual([today.inProgress, today.nextDate], [true, null]);
  for (const query of ['', '?period=hour', '?period=day&date=2020-02-30', '?period=day&date=x']) {
    assert.strictEqual((await call('GET', `/reports${query}`)).status, 400, query);
  }
});

test('the admin can look at order history by day, week, month or year', async () => {
  const sql = new pg.Client({ connectionString: testUrl });
  await sql.connect();
  const place = async (time) => {
    const { body } = await call('POST', '/orders', order([{ dishId: jollof.id, quantity: 1 }]));
    await sql.query('UPDATE orders SET created_at = $2 WHERE id = $1', [body.id, time]);
    return body.id;
  };
  // 2021-02-10 is a Wednesday; its week starts on Monday the 8th.
  const monday = await place('2021-02-08T00:00:00Z');
  const tuesday = await place('2021-02-09T23:59:59Z');
  const wednesday = await place('2021-02-10T00:00:00Z');
  const later = await place('2021-02-28T12:00:00Z');
  const december = await place('2021-12-31T23:59:59Z');
  assert.deepStrictEqual([tuesday, wednesday, december], [monday + 1, monday + 2, monday + 4]); // numbers carry on

  const history = async (period, extra = '&date=2021-02-10') => (await call('GET', `/orders/history?period=${period}${extra}`)).body;
  const ids = (page) => page.orders.map((o) => o.id);
  const day = await history('day');
  assert.deepStrictEqual(ids(day), [wednesday]);
  assert.deepStrictEqual(
    [day.from, day.previousDate, day.nextDate, day.count, day.hasMore],
    ['2021-02-10T00:00:00', '2021-02-09', '2021-02-11', 1, false]
  );
  assert.deepStrictEqual(ids(await history('week')), [wednesday, tuesday, monday]);
  assert.deepStrictEqual(ids(await history('month')), [later, wednesday, tuesday, monday]);
  assert.deepStrictEqual(ids(await history('year')), [december, later, wednesday, tuesday, monday]);
  assert.deepStrictEqual(ids(await history('week', `&date=2021-02-10&before=${tuesday}`)), [monday]);
  assert.deepStrictEqual(ids(await history('day', '&date=2021-02-11')), []);

  const fresh = (await call('POST', '/orders', order([{ dishId: jollof.id, quantity: 1 }]))).body.id;
  const today = await history('day', '');
  assert.deepStrictEqual([ids(today)[0], today.inProgress, today.nextDate], [fresh, true, null]);

  for (const query of ['?period=hour', '?period=day&date=2021-02-30']) {
    assert.strictEqual((await call('GET', `/orders/history${query}`)).status, 400, query);
  }
  // It gives clients nothing extra.
  const own = (await callAs((await register('yaa')).cookie, 'GET', '/orders/history?period=year&date=2021-02-10')).body;
  assert.deepStrictEqual(own, { orders: [], hasMore: false });
  await sql.end();
});

test('the admin login', async () => {
  assert.strictEqual((await login('NAME@restaurant.admin', ADMIN.password)).body.user.role, 'admin');
  assert.strictEqual((await login(ADMIN.email, 'wrong')).status, 401);
  const placed = await callAs(adminCookie, 'POST', '/orders', order([{ dishId: jollof.id, quantity: 1 }]));
  assert.strictEqual(placed.status, 403);
  assert.strictEqual((await callAs(adminCookie, 'POST', '/password/request')).status, 403);

  const other = (await login(ADMIN.email, ADMIN.password)).setCookie.split(';')[0];
  assert.strictEqual((await callAs(other, 'GET', '/orders')).status, 200);
  await callAs(other, 'POST', '/logout');
  assert.strictEqual((await callAs(other, 'GET', '/orders')).status, 401);
});

test('registering sends a welcome email, and still works if email is down', async () => {
  const efua = await register('efua');
  assert.strictEqual(efua.emailSent, true);
  assert.strictEqual(outbox.at(-1).to, 'efua@example.com');
  assert.match(outbox.at(-1).text, /Hello efua[^]*account has been created/);

  mailWorks = false;
  const adwoa = await register('adwoa');
  assert.strictEqual(adwoa.emailSent, false);
  assert.strictEqual((await callAs(adwoa.cookie, 'POST', '/password/request')).status, 502);
  mailWorks = true;
});

test('a password only changes through the emailed link, once', async () => {
  const email = 'kwame@example.com';
  const kwame = await register('kwame');
  const linkToken = () => /^https:\/\/app\.test\/reset-password\?token=([0-9a-f]{64})$/m.exec(outbox.at(-1).text)[1];
  const reset = (token, password) => callAs('', 'POST', '/password/reset', { token, password });

  assert.strictEqual((await callAs(kwame.cookie, 'POST', '/password/request')).status, 204);
  assert.strictEqual(outbox.at(-1).to, email);
  const first = linkToken();
  assert.strictEqual((await callAs(kwame.cookie, 'GET', '/dishes')).status, 200);
  assert.strictEqual((await login(email, 'correct horse')).status, 200); // nothing has changed yet

  // A second link, through "Forgot password?" this time. It is sent after the reply.
  const sent = outbox.length;
  assert.strictEqual((await callAs('', 'POST', '/password/request', { email: 'Kwame@example.com' })).status, 204);
  for (let i = 0; i < 100 && outbox.length === sent; i++) await new Promise((r) => setTimeout(r, 20));
  const second = linkToken();
  assert.notStrictEqual(second, first);

  assert.strictEqual((await reset('0'.repeat(64), 'brand new pass')).status, 400);
  assert.strictEqual((await reset(second, 'short')).status, 400);
  assert.strictEqual((await reset(second, 'brand new pass')).status, 204);
  assert.strictEqual((await callAs(kwame.cookie, 'GET', '/dishes')).status, 401); // logged out everywhere
  assert.strictEqual((await login(email, 'correct horse')).status, 401);
  assert.strictEqual((await login(email, 'brand new pass')).status, 200);
  assert.strictEqual((await reset(second, 'another pass')).status, 400); // used
  assert.strictEqual((await reset(first, 'another pass')).status, 400); // cancelled by the change
  assert.strictEqual((await login('regular@example.com', 'correct horse')).status, 200); // others unaffected
});

test('password requests do not reveal who has an account, and are limited', async () => {
  const sent = outbox.length;
  const request = () => callAs('', 'POST', '/password/request', { email: 'stranger@example.com' });
  for (let i = 0; i < 5; i++) assert.strictEqual((await request()).status, 204);
  assert.strictEqual((await request()).status, 429);
  assert.strictEqual(outbox.length, sent);
});

test('expired links are refused', async () => {
  const { user } = await register('late');
  const { hashToken } = await import('../server/auth.js');
  const token = 'a'.repeat(64);
  await db.createPasswordReset(hashToken(token), user.id, new Date(Date.now() - 1000));
  assert.strictEqual((await callAs('', 'POST', '/password/reset', { token, password: 'long enough' })).status, 400);
});

test('only delivery orders need, and keep, a phone number and location', async () => {
  const items = [{ dishId: jollof.id, quantity: 1 }];
  const delivery = { type: 'delivery', customer: 'Ama', phone: '+233 24 123 4567', location: 'Osu, Oxford Street' };
  const { status, body } = await call('POST', '/orders', order(items, delivery));
  assert.strictEqual(status, 201);
  assert.deepStrictEqual([body.type, body.phone, body.location], ['delivery', delivery.phone, delivery.location]);

  for (const bad of [{ phone: '' }, { phone: '12345' }, { phone: 'call me 0241234567' }, { location: ' ' }]) {
    const res = await call('POST', '/orders', order(items, { ...delivery, ...bad }));
    assert.strictEqual(res.status, 400, JSON.stringify(bad));
  }
  assert.strictEqual((await call('POST', '/orders', order(items, { type: 'takeaway', customer: 'Ama' }))).status, 201);
  for (const type of ['takeaway', 'dine_in']) {
    const other = await call('POST', '/orders', order(items, { ...delivery, type }));
    assert.deepStrictEqual([other.body.type, other.body.phone, other.body.location], [type, '', '']);
  }
});

test('changing the admin password ends admin sessions', async () => {
  const changed = createApp({ db, admin: createAdmin({ ...ADMIN, password: 'another-pass' }), mailer: null, appUrl: '' }).listen(0);
  await new Promise((resolve) => changed.once('listening', resolve));
  const res = await fetch(`http://localhost:${changed.address().port}/api/me`, { headers: { cookie: adminCookie } });
  changed.close();
  assert.strictEqual((await res.json()).user, null);
  assert.strictEqual((await call('GET', '/me')).body.user.role, 'admin');
});

test('the Netlify function runs the same API', async () => {
  Object.assign(process.env, {
    NETLIFY_DB_URL: testUrl,
    ADMIN_EMAIL: ADMIN.email,
    ADMIN_PASSWORD: ADMIN.password,
    SMTP_USER: '',
    SMTP_PASS: '',
    MAIL_FROM: '',
  });
  const { default: api } = await import('../netlify/functions/api.js');
  const send = (method, url, { body, cookie = '', type = 'application/json' } = {}) =>
    api(
      new Request(`https://app.test/api${url}`, {
        method,
        headers: { 'Content-Type': type, cookie },
        body: Buffer.isBuffer(body) ? body : body && JSON.stringify(body),
      }),
      { ip: '203.0.113.7', waitUntil() {} }
    );

  assert.strictEqual((await send('GET', '/dishes')).status, 401);
  assert.strictEqual((await send('POST', '/login', { body: { email: ADMIN.email, password: 'nope' } })).status, 401);

  const loggedIn = await send('POST', '/login', { body: ADMIN });
  assert.strictEqual(loggedIn.status, 200);
  const [setCookie] = loggedIn.headers.getSetCookie();
  assert.match(setCookie, /HttpOnly; Secure; SameSite=Lax/);
  const cookie = setCookie.split(';')[0];

  assert.strictEqual((await (await send('GET', '/dishes', { cookie })).json())[0].name, menu[0].name);
  assert.strictEqual((await send('GET', '/reports?period=day&date=2026-12-17', { cookie })).status, 200);

  // Photos go through it unharmed both ways.
  const photoPath = `/dishes/${sobolo.id}/photo`;
  const { photo } = await (await send('PUT', photoPath, { cookie, body: JPEG, type: 'image/jpeg' })).json();
  const seen = await send('GET', `${photoPath}/${photo}`, { cookie });
  assert.strictEqual(seen.headers.get('content-type'), 'image/jpeg');
  assert.deepStrictEqual(Buffer.from(await seen.arrayBuffer()), JPEG);

  assert.strictEqual((await send('POST', '/logout', { cookie })).status, 204);
  assert.strictEqual((await send('GET', '/dishes', { cookie })).status, 401);
});

test('clients can change their own name', async () => {
  const esi = await register('esi');
  const placed = await callAs(esi.cookie, 'POST', '/orders', order([{ dishId: sobolo.id, quantity: 1 }]));
  const renamed = await callAs(esi.cookie, 'PATCH', '/me', { name: '  Esi Boateng ', email: 'new@example.com', role: 'admin' });
  assert.strictEqual(renamed.status, 200);
  assert.deepStrictEqual(renamed.body.user, { ...esi.user, name: 'Esi Boateng' }); // nothing else changes
  assert.deepStrictEqual((await callAs(esi.cookie, 'GET', '/me')).body.user, renamed.body.user);
  const seen = (await call('GET', '/orders')).body.find((o) => o.id === placed.body.id);
  assert.strictEqual(seen.clientName, 'Esi Boateng');

  assert.strictEqual((await callAs(esi.cookie, 'PATCH', '/me', { name: '   ' })).status, 400);
  assert.strictEqual((await callAs('', 'PATCH', '/me', { name: 'X' })).status, 401);
  assert.strictEqual((await callAs(adminCookie, 'PATCH', '/me', { name: 'X' })).status, 403);
  assert.strictEqual((await callAs(regular.cookie, 'GET', '/me')).body.user.name, 'regular');
});

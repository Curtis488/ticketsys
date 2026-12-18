import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const HISTORY_PAGE = 50;

const USER_COLUMNS = 'id, name, email';
const DISH_COLUMNS = 'id, name, description, category, price, available, photo';

// One row per order, with its items and total.
const SELECT_ORDERS = `
  SELECT o.id, o.type, o.customer, o.phone, o.location, o.notes, o.status,
         o.created_at AS "createdAt", o.updated_at AS "updatedAt",
         (SELECT u.name FROM users u WHERE u.id = o.user_id) AS "clientName",
         sum(i.price * i.quantity)::int AS total,
         json_agg(json_build_object(
           'dishId', i.dish_id, 'name', i.name, 'price', i.price, 'quantity', i.quantity
         ) ORDER BY i.dish_id) AS items
    FROM orders o JOIN order_items i ON i.order_id = o.id`;

// The length of one bar in the sales chart.
const REPORT_STEPS = { day: '1 hour', week: '1 day', month: '1 day', year: '1 month' };

// The day, week, month or year ($1) containing a date ($2, or today), in Ghana time.
const PERIOD = `
  WITH clock AS (
    SELECT now() AT TIME ZONE 'Africa/Accra' AS now_local, ('1 ' || $1)::interval AS step
  ), bounds AS (
    SELECT *, date_trunc($1, coalesce($2::date::timestamp, now_local)) AS since FROM clock
  ), period AS (
    SELECT since, since + step AS until, since - step AS prev_since,
           now_local >= since AND now_local < since + step AS in_progress,
           CASE WHEN now_local >= since AND now_local < since + step
                THEN least(since - step + (now_local - since), since) ELSE since END AS prev_until,
           now_local
      FROM bounds
  )`;

const PERIOD_COLUMNS = `$1 AS period, since AS "from", in_progress AS "inProgress",
         (until - interval '1 day')::timestamp AS "lastDay",
         prev_since::date AS "previousDate",
         CASE WHEN until <= now_local THEN until::date END AS "nextDate"`;

const SELECT_PERIOD = `${PERIOD}
  SELECT ${PERIOD_COLUMNS}, since AT TIME ZONE 'Africa/Accra' AS since, until AT TIME ZONE 'Africa/Accra' AS until
    FROM period`;

// Totals for one period.
// Orders count from when they were completed, which is the last time their status changed.
// A period still in progress is compared with the previous one up to the same point.
const SELECT_REPORT = `${PERIOD}, finished AS (
    SELECT o.id, o.type, o.status, o.updated_at AT TIME ZONE 'Africa/Accra' AS at,
           (SELECT sum(i.price * i.quantity) FROM order_items i WHERE i.order_id = o.id) AS total
      FROM orders o, period
     WHERE o.status IN ('completed', 'cancelled')
       AND o.updated_at >= prev_since AT TIME ZONE 'Africa/Accra'
       AND o.updated_at < until AT TIME ZONE 'Africa/Accra'
  ), done AS (
    SELECT finished.* FROM finished, period WHERE status = 'completed' AND at >= since
  )
  SELECT ${PERIOD_COLUMNS},
         (SELECT count(*) FROM done) AS orders,
         (SELECT coalesce(sum(total), 0) FROM done) AS revenue,
         (SELECT count(*) FROM finished WHERE status = 'cancelled' AND at >= since) AS cancelled,
         (SELECT json_build_object('orders', count(*), 'revenue', coalesce(sum(total), 0))
            FROM finished WHERE status = 'completed' AND at < prev_until) AS previous,
         (SELECT json_agg(t) FROM (SELECT type, count(*) AS orders FROM done GROUP BY type) t) AS types,
         (SELECT json_agg(b ORDER BY b.start) FROM (
            SELECT start, count(done.id) AS orders, coalesce(sum(total), 0) AS revenue
              FROM generate_series(since, until - $3::interval, $3::interval) AS start
              LEFT JOIN done ON at >= start AND at < start + $3::interval
             GROUP BY start) b) AS buckets,
         (SELECT json_agg(d ORDER BY d.quantity DESC, d.revenue DESC, d.name) FROM (
            SELECT dishes.id, dishes.name, available, coalesce(sum(i.quantity), 0) AS quantity,
                   coalesce(sum(i.price * i.quantity), 0) AS revenue
              FROM dishes
              LEFT JOIN (order_items i JOIN done ON done.id = i.order_id) ON i.dish_id = dishes.id
             GROUP BY dishes.id) d) AS dishes
    FROM period`;

// Turns the usual connection problems into advice someone can act on.
export function explainDbError(err) {
  if (/client password must be a string/.test(err.message)) {
    return 'No database password given. Set PGPASSWORD in .env.';
  }
  if (err.code === '28P01') return 'The database rejected the password. Check PGPASSWORD in .env.';
  if (err.code === '3D000') return `${err.message}. Run "npm run db:setup" to create it.`;
  if (err.code === 'ECONNREFUSED') return 'Could not reach PostgreSQL. Is it running, and is the host and port in .env right?';
  return err.message;
}

const conflict = (message) => Object.assign(new Error(message), { status: 409 });

export function createDb(connectionString, poolOptions) {
  const pool = new pg.Pool({ connectionString, ...poolOptions });
  // Without a listener, losing an idle connection (e.g. PostgreSQL restarting) would crash the server.
  pool.on('error', (err) => console.error(`Database connection lost: ${err.message}`));

  const one = async (text, params) => (await pool.query(text, params)).rows[0] ?? null;

  // Runs an insert/update, turning a duplicate into a readable error.
  async function saveUnique(duplicateMessage, text, params) {
    try {
      return await one(text, params);
    } catch (err) {
      if (err.code === '23505') throw conflict(duplicateMessage);
      throw err;
    }
  }

  const saveDish = (text, params) => saveUnique('A dish with that name is already on the menu', text, params);

  const getOrder = (id) => one(`${SELECT_ORDERS} WHERE o.id = $1 GROUP BY o.id`, [id]);

  return {
    // Runs every .sql file in the folder, in order. They are all safe to repeat.
    async migrate(folder) {
      for (const file of fs.readdirSync(folder).sort()) {
        if (file.endsWith('.sql')) await pool.query(fs.readFileSync(path.join(folder, file), 'utf8'));
      }
    },
    close: () => pool.end(),

    createUser: ({ name, email, passwordHash }) =>
      saveUnique(
        'That email is already registered. Log in instead.',
        `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING ${USER_COLUMNS}`,
        [name, email, passwordHash]
      ),

    renameUser: (id, name) => one(`UPDATE users SET name = $2 WHERE id = $1 RETURNING ${USER_COLUMNS}`, [id, name]),

    getLogin: (email) =>
      one(`SELECT ${USER_COLUMNS}, password_hash AS "passwordHash" FROM users WHERE email = $1`, [email]),

    async createSession(tokenHash, userId, expiresAt) {
      await pool.query('DELETE FROM sessions WHERE expires_at <= now()');
      await pool.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
        tokenHash,
        userId,
        expiresAt,
      ]);
    },

    getSessionUser: (tokenHash) =>
      one(
        `SELECT ${USER_COLUMNS} FROM users
          WHERE id = (SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > now())`,
        [tokenHash]
      ),

    deleteSession: (tokenHash) => pool.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]),

    async createAdminSession(key, expiresAt) {
      await pool.query('DELETE FROM admin_sessions WHERE expires_at <= now()');
      await pool.query('INSERT INTO admin_sessions (session_key, expires_at) VALUES ($1, $2)', [key, expiresAt]);
    },

    hasAdminSession: async (key) =>
      Boolean(await one('SELECT 1 FROM admin_sessions WHERE session_key = $1 AND expires_at > now()', [key])),

    deleteAdminSession: (key) => pool.query('DELETE FROM admin_sessions WHERE session_key = $1', [key]),

    // Counts one more attempt and resolves to how many there have been since the window opened.
    async countAttempt(key, windowMs) {
      await pool.query('DELETE FROM attempts WHERE expires_at <= now()');
      const { count } = await one(
        `INSERT INTO attempts AS a (key, count, expires_at)
         VALUES ($1, 1, now() + $2 * interval '1 millisecond')
         ON CONFLICT (key) DO UPDATE SET count = a.count + 1
         RETURNING count`,
        [key, windowMs]
      );
      return count;
    },

    clearAttempts: (key) => pool.query('DELETE FROM attempts WHERE key = $1', [key]),

    async createPasswordReset(tokenHash, userId, expiresAt) {
      await pool.query('DELETE FROM password_resets WHERE expires_at <= now()');
      await pool.query('INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
        tokenHash,
        userId,
        expiresAt,
      ]);
    },

    // Uses up the link (and any others for that person), sets the password and logs them out everywhere.
    // Null if the link is unknown, used or expired.
    resetPassword: (tokenHash, passwordHash) =>
      one(
        `WITH used AS (
           DELETE FROM password_resets
            WHERE user_id = (SELECT user_id FROM password_resets WHERE token_hash = $1 AND expires_at > now())
           RETURNING user_id
         ), logged_out AS (
           DELETE FROM sessions WHERE user_id IN (SELECT user_id FROM used)
         )
         UPDATE users SET password_hash = $2 WHERE id IN (SELECT user_id FROM used) RETURNING id`,
        [tokenHash, passwordHash]
      ),

    async listDishes() {
      return (await pool.query(`SELECT ${DISH_COLUMNS} FROM dishes ORDER BY id`)).rows;
    },

    createDish: ({ name, description, category, price }) =>
      saveDish(
        `INSERT INTO dishes (name, description, category, price)
         VALUES ($1, $2, $3, $4) RETURNING ${DISH_COLUMNS}`,
        [name, description, category, price]
      ),

    // Fields left out of `changes` keep their current value.
    updateDish: (id, { name, description, category, price, available, photo }) =>
      saveDish(
        `WITH removed AS (DELETE FROM dish_photos WHERE dish_id = $1 AND $7::text IS NOT NULL)
         UPDATE dishes
            SET name = coalesce($2, name),
                description = coalesce($3, description),
                category = coalesce($4, category),
                price = coalesce($5, price),
                available = coalesce($6, available),
                photo = coalesce($7, photo)
          WHERE id = $1 RETURNING ${DISH_COLUMNS}`,
        [id, name ?? null, description ?? null, category ?? null, price ?? null, available ?? null, photo ?? null]
      ),

    // Replaces the photo the dish had.
    setDishPhoto: (id, { type, data, version }) =>
      one(
        `WITH dish AS (
           UPDATE dishes SET photo = $2 WHERE id = $1 RETURNING ${DISH_COLUMNS}
         ), stored AS (
           INSERT INTO dish_photos (dish_id, type, data) SELECT id, $3, $4 FROM dish
           ON CONFLICT (dish_id) DO UPDATE SET type = excluded.type, data = excluded.data
         )
         SELECT * FROM dish`,
        [id, version, type, data]
      ),

    getDishPhoto: (id, version) =>
      one(
        `SELECT p.type, p.data FROM dish_photos p JOIN dishes d ON d.id = p.dish_id
          WHERE d.id = $1 AND d.photo = $2`,
        [id, version]
      ),

    // Orders still in progress, oldest first, as a kitchen queue.
    async listActiveOrders() {
      const { rows } = await pool.query(
        `${SELECT_ORDERS} WHERE o.status IN ('new', 'preparing', 'ready')
         GROUP BY o.id ORDER BY o.created_at, o.id`
      );
      return rows;
    },

    // Newest first, one page at a time. `before` is the last order id of the previous page.
    // With a userId, only that person's orders; with null, everyone's.
    async listOrderHistory(before, userId) {
      const { rows } = await pool.query(
        `${SELECT_ORDERS} WHERE o.id < $1 AND ($2::int IS NULL OR o.user_id = $2)
         GROUP BY o.id ORDER BY o.id DESC LIMIT ${HISTORY_PAGE + 1}`,
        [before, userId]
      );
      return { orders: rows.slice(0, HISTORY_PAGE), hasMore: rows.length > HISTORY_PAGE };
    },

    // Every order made in a period, newest first, one page at a time like listOrderHistory.
    async listPeriodOrders(period, date, before) {
      const { info } = await one(`SELECT row_to_json(p) AS info FROM (${SELECT_PERIOD}) p`, [period, date]);
      const { since, until, ...dates } = info;
      const [{ count }, { rows }] = await Promise.all([
        one('SELECT count(*)::int AS count FROM orders WHERE created_at >= $1 AND created_at < $2', [since, until]),
        pool.query(
          `${SELECT_ORDERS} WHERE o.id < $1 AND o.created_at >= $2 AND o.created_at < $3
           GROUP BY o.id ORDER BY o.id DESC LIMIT ${HISTORY_PAGE + 1}`,
          [before, since, until]
        ),
      ]);
      return { ...dates, count, orders: rows.slice(0, HISTORY_PAGE), hasMore: rows.length > HISTORY_PAGE };
    },

    async getReport(period, date) {
      // As JSON, so counts arrive as numbers and times without a time zone.
      const { report } = await one(`SELECT row_to_json(r) AS report FROM (${SELECT_REPORT}) r`, [
        period,
        date,
        REPORT_STEPS[period],
      ]);
      return { ...report, types: report.types ?? [], dishes: report.dishes ?? [] };
    },

    // `items` is [{ dishId, quantity }] with no repeated dish. Prices always come from the menu.
    async createOrder(userId, { type, customer, phone, location, notes, items }) {
      const client = await pool.connect();
      let orderId;
      try {
        await client.query('BEGIN');
        const { rows: dishes } = await client.query(
          'SELECT id, name, price, available FROM dishes WHERE id = ANY($1::int[]) FOR SHARE',
          [items.map((i) => i.dishId)]
        );
        const byId = new Map(dishes.map((d) => [d.id, d]));
        for (const { dishId } of items) {
          const dish = byId.get(dishId);
          if (!dish) throw conflict('A dish on this ticket is no longer on the menu');
          if (!dish.available) throw conflict(`${dish.name} is sold out`);
        }
        const { rows } = await client.query(
          `INSERT INTO orders (user_id, type, customer, phone, location, notes)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
          [userId, type, customer, phone, location, notes]
        );
        orderId = rows[0].id;
        for (const { dishId, quantity } of items) {
          const { name, price } = byId.get(dishId);
          await client.query(
            'INSERT INTO order_items (order_id, dish_id, name, price, quantity) VALUES ($1, $2, $3, $4, $5)',
            [orderId, dishId, name, price, quantity]
          );
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
      return getOrder(orderId);
    },

    // Clients can cancel their own order until the kitchen starts on it. Null if it isn't theirs.
    async cancelOwnOrder(id, userId) {
      const cancelled = await one(
        `UPDATE orders SET status = 'cancelled', updated_at = now()
          WHERE id = $1 AND user_id = $2 AND status = 'new' RETURNING id`,
        [id, userId]
      );
      if (cancelled) return getOrder(id);
      const own = await one('SELECT id FROM orders WHERE id = $1 AND user_id = $2', [id, userId]);
      if (own) throw conflict('This order can no longer be cancelled here. Please ask the staff.');
      return null;
    },

    async setOrderStatus(id, status) {
      const updated = await one(
        'UPDATE orders SET status = $2, updated_at = now() WHERE id = $1 RETURNING id',
        [id, status]
      );
      return updated && getOrder(id);
    },
  };
}

# ticketsys

Order tickets for a Ghanaian restaurant: pick dishes, set quantities, and track each ticket through the kitchen. A React frontend (built with Vite, styled with Tailwind CSS, shadcn/ui components and Motion), an Express API, and a PostgreSQL database.

## Run

Requires Node 20.12+ and PostgreSQL 13+.

```sh
npm install
cp .env.example .env   # then set PGPASSWORD (and adjust the URLs if needed)
npm run db:setup       # creates the ticketsys and ticketsys_test databases and their tables
npm run dev            # http://localhost:3000, UI hot-reloads as you edit
```

### Accounts

There is one **admin** login, set by `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`. It sees all orders and edits the menu.

Anyone can register as a **client** to order, follow their own orders, and cancel one the kitchen hasn't started.
Clients get a welcome email. To change a password they must open a one-time link sent to their email.

### Email

Set `SMTP_USER` and `SMTP_PASS` in `.env`. For Gmail, use an [app password](https://myaccount.google.com/apppasswords).
Set `APP_URL` to the app's public address once it is hosted, because the links in emails use it.
Without email the app still runs, but passwords can't be changed.

The server also creates any missing tables when it starts; the schema is in [netlify/database/migrations](netlify/database/migrations).

For production:

```sh
npm run build      # builds the UI into dist/
npm start          # serves the built UI and the API
```

`npm test` runs the API tests against `TEST_DATABASE_URL`. It empties that database's tables first.

Settings come from `.env` or the environment: `DATABASE_URL`, `TEST_DATABASE_URL`, `PGPASSWORD`, and `PORT` (default 3000).

## Layout

```
server/
  index.js     starts the server; in dev mode runs Vite inside Express
  app.js       the Express API routes and validation
  db.js        PostgreSQL queries
  setup.js     builds the API from the settings (local server and Netlify)
  env.js       loads .env
  auth.js      password hashing, session tokens, limits, the admin login
  mailer.js    sends the welcome and password emails
scripts/db-setup.js    creates the databases
client/
  index.html
  src/
    App.jsx            picks the login page, AdminApp.jsx or ClientApp.jsx
    api.js             calls to the API
    components/        the pages and forms; ui/ holds the shadcn/ui parts (buttons, badges, switches)
    styles.css         colours for both themes, and layout
test/api.test.js
```

## Features

- **New order**: select dishes and extras, and set quantities
- **Ticket**: check the order, choose dine-in, takeaway or delivery, and create the ticket
- **Receipt**: every order has a printable receipt (**View receipt**); the restaurant's name and phone number on it are set in `client/src/util.js`
- **Orders**: tickets move `new → preparing → ready → completed`, or are cancelled; refreshes every 5 seconds
- **History**: every order with its date, time and status, newest first. The admin sees one day, week, month or year at a time (Ghana time, by when the order was made). Order numbers never restart
- **Notifications**: the admin sees how many new orders are waiting, and clients see how many of theirs became ready or completed. Sounds play for new and completed orders (admin) and ready orders (client); the numbers and the sound can each be turned off in **Settings**
- **Reports** (admin): completed orders, sales, the most and least bought food, and a short analysis for a day, week, month or year (Ghana time)
- **Menu** (admin): add and edit dishes and their photos, change prices, and mark dishes as sold out

Clients can change their name, and their password through an emailed link, in **Settings**.

Only the admin can add, change or remove dish photos, under **Edit** on the menu page. The browser crops and shrinks them first, and they are kept in the database.

The photos of the starter menu are in `client/public/dishes`, and `client/src/dishPhotos.json` matches them to dishes by name, with the photographer and licence of each (shown under **Photo credits** on the menu). A dish without one shows the icon of its category.

The light or dark theme follows the device until someone picks one in **Settings**.

A guided tutorial opens the first time each person logs in on a device, and again from **Settings**.
Its steps are in `client/src/tutorials.js`.

A starter menu of Ghanaian dishes is added when the menu is empty. Its prices are placeholders.

## API

Prices are whole pesewas (100 = GH₵ 1).

| Method | Path | Body |
|---|---|---|
| GET | `/api/me` | |
| POST | `/api/register` | `{ name, email, password }` |
| POST | `/api/login` | `{ email, password }` |
| POST | `/api/logout` | |
| POST | `/api/password/request` | `{ email }`, or nothing when logged in |
| POST | `/api/password/reset` | `{ token, password }` |
| GET | `/api/dishes` | |
| POST (admin) | `/api/dishes` | `{ name, category, price, description? }` |
| PATCH (admin) | `/api/dishes/:id` | any of `name, description, category, price, available`, and `photo` as `none` (remove it) or `starter` (the original) |
| PUT (admin) | `/api/dishes/:id/photo` | the JPEG, PNG or WebP file itself, up to 2 MB |
| GET | `/api/dishes/:id/photo/:version` | |
| GET (admin) | `/api/orders` (in progress) | |
| GET | `/api/orders/history?before=` (50 per page; clients get their own) | |
| POST (client) | `/api/orders` | `{ type, customer, items: [{ dishId, quantity }], notes? }`, plus `phone` and `location` for delivery |
| PATCH | `/api/orders/:id` | `{ status }`; clients can only cancel their own new orders |

Categories are `soups`, `rice`, `grills`, `sides` and `drinks`. Order types are `dine_in`, `takeaway` and `delivery`.

## Hosting on Netlify

The pages are served from `dist`, the API runs as one function ([netlify/functions/api.js](netlify/functions/api.js)) and the data lives in Netlify Database, which is separate from the local one. Deploying creates the database and applies the files in `netlify/database/migrations`. Each file is applied only once there, so put later table changes in a new numbered file that is safe to repeat.

Set these in the Netlify site's environment variables: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and for emails `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASS`. Links in emails use the site's own address unless `APP_URL` is set.

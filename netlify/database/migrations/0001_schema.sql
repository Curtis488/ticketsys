-- Safe to run repeatedly: locally, the server runs every file in this folder on each start.
-- On Netlify each file runs once, so once the site is live, put changes in a new numbered file.
-- All money is stored in pesewas (100 pesewas = GH₵ 1) so totals are exact.

-- Clients only. The one admin login lives in .env.
CREATE TABLE IF NOT EXISTS users (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          text NOT NULL,
  email         text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  text PRIMARY KEY,
  user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  session_key text PRIMARY KEY,
  expires_at  timestamptz NOT NULL
);

-- Counts recent attempts (logins, sign-ups, password emails) so they can be limited.
CREATE TABLE IF NOT EXISTS attempts (
  key         text PRIMARY KEY,
  count       integer NOT NULL,
  expires_at  timestamptz NOT NULL
);

-- One-time links for changing a password.
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash  text PRIMARY KEY,
  user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS dishes (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  description text NOT NULL DEFAULT '',
  category    text NOT NULL CHECK (category IN ('soups', 'rice', 'grills', 'sides', 'extras', 'drinks')),
  price       integer NOT NULL CHECK (price >= 0),
  available   boolean NOT NULL DEFAULT true
);

-- Databases made before there were extras have an older rule here.
ALTER TABLE dishes
  DROP CONSTRAINT IF EXISTS dishes_category_check,
  ADD CONSTRAINT dishes_category_check CHECK (category IN ('soups', 'rice', 'grills', 'sides', 'extras', 'drinks'));

CREATE UNIQUE INDEX IF NOT EXISTS dishes_name_idx ON dishes (lower(name));

CREATE TABLE IF NOT EXISTS orders (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type        text NOT NULL CHECK (type IN ('dine_in', 'takeaway', 'delivery')),
  customer    text NOT NULL, -- table for dine-in, otherwise the customer's name
  notes       text NOT NULL DEFAULT '',
  status      text NOT NULL DEFAULT 'new'
              CHECK (status IN ('new', 'preparing', 'ready', 'completed', 'cancelled')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status, created_at);

-- For reports, which go by when an order was completed.
CREATE INDEX IF NOT EXISTS orders_updated_idx ON orders (updated_at);

-- Databases made before delivery was its own type have an older rule here.
ALTER TABLE orders
  DROP CONSTRAINT IF EXISTS orders_type_check,
  ADD CONSTRAINT orders_type_check CHECK (type IN ('dine_in', 'takeaway', 'delivery'));

-- Delivery orders (and takeaway orders from before delivery was its own type).
ALTER TABLE orders ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS location text NOT NULL DEFAULT '';

-- Who placed the order; empty for orders made before accounts existed.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id integer REFERENCES users (id);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id, id);

-- Name and price are copied from the dish, so later menu changes don't alter old tickets.
CREATE TABLE IF NOT EXISTS order_items (
  order_id    integer NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  dish_id     integer NOT NULL REFERENCES dishes (id),
  name        text NOT NULL,
  price       integer NOT NULL,
  quantity    integer NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  PRIMARY KEY (order_id, dish_id)
);

-- Starter menu, added only while the menu is empty. Prices are placeholders: edit them on the Menu page.
INSERT INTO dishes (name, description, category, price)
SELECT v.* FROM (VALUES
  ('Fufu with Light Soup', 'Pounded cassava and plantain, goat meat in spicy tomato broth', 'soups', 7000),
  ('Fufu with Abenkwan', 'Pounded cassava and plantain in palm nut soup', 'soups', 7500),
  ('Omo Tuo with Nkatenkwan', 'Rice balls in groundnut soup with chicken', 'soups', 6500),
  ('Banku with Okro Stew', 'Fermented corn and cassava dough, okro, crab and beef', 'soups', 6500),
  ('Banku with Grilled Tilapia', 'Whole tilapia, fresh pepper, onions and tomato', 'soups', 10000),
  ('Tuo Zaafi with Ayoyo', 'Soft millet and corn dough, ayoyo leaves and stew', 'soups', 5500),
  ('Akple with Fetri Detsi', 'Ewe corn dough with okro soup and fish', 'soups', 6000),
  ('Kenkey with Fried Fish', 'Ga kenkey, fried fish, shito and ground pepper', 'soups', 5000),
  ('Jollof Rice with Chicken', 'Rice cooked in spiced tomato sauce, fried chicken', 'rice', 6000),
  ('Waakye Special', 'Rice and beans, gari, spaghetti, egg, wele and shito', 'rice', 5500),
  ('Angwa Mo', 'Oiled rice with fried egg, sardines and pepper', 'rice', 4500),
  ('Plain Rice with Kontomire Stew', 'Cocoyam leaf stew with egusi and smoked fish', 'rice', 5000),
  ('Red Red', 'Black-eyed bean stew in palm oil with fried plantain', 'rice', 4500),
  ('Ampesi with Kontomire', 'Boiled yam and plantain with cocoyam leaf stew', 'rice', 5000),
  ('Chichinga', 'Spiced beef kebab skewers', 'grills', 2500),
  ('Grilled Chicken', 'Quarter chicken with pepper sauce', 'grills', 4500),
  ('Fried Yam with Chofi', 'Fried yam, turkey tail and shito', 'grills', 4500),
  ('Domedo', 'Spiced fried pork with onions and pepper', 'grills', 5000),
  ('Kelewele', 'Spicy fried plantain cubes with groundnuts', 'sides', 2000),
  ('Fried Plantain', 'Sweet ripe plantain slices', 'sides', 1500),
  ('Koose', 'Bean fritters', 'sides', 1000),
  ('Boiled Egg', '', 'sides', 500),
  ('Extra Shito', 'Black pepper sauce', 'sides', 500),
  ('Sobolo', 'Chilled hibiscus drink with ginger', 'drinks', 1500),
  ('Asaana', 'Caramelised fermented corn drink', 'drinks', 1500),
  ('Lamugin', 'Spiced rice and ginger drink', 'drinks', 1500),
  ('Fresh Coconut', '', 'drinks', 1500),
  ('Malt', 'Chilled bottle', 'drinks', 1500),
  ('Bottled Water', '', 'drinks', 500)
) AS v
WHERE NOT EXISTS (SELECT 1 FROM dishes);

-- Starter extras, added only while there are none. Two of the starter sides belong with them.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM dishes WHERE category = 'extras') THEN
    UPDATE dishes SET category = 'extras' WHERE name IN ('Boiled Egg', 'Extra Shito') AND category = 'sides';
    INSERT INTO dishes (name, description, category, price) VALUES
      ('Extra Chicken', 'One piece of fried chicken', 'extras', 2000),
      ('Extra Fish', 'One piece of fried fish', 'extras', 2000),
      ('Extra Goat Meat', 'For soups and stews', 'extras', 2500),
      ('Extra Beef', 'For soups and stews', 'extras', 2000),
      ('Extra Wele', 'Cooked cow skin', 'extras', 1000),
      ('Extra Spaghetti', '', 'extras', 500),
      ('Extra Gari', '', 'extras', 300),
      ('Avocado', 'Sliced', 'extras', 1000)
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

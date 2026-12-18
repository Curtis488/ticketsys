-- Photos the admin uploads. Like every file here, this is safe to repeat.

-- 'starter': the photo that comes with the starter menu, if that dish has one.
-- 'none':    the admin took the photo away.
-- Otherwise: the version of the uploaded photo, which changes with every upload.
ALTER TABLE dishes ADD COLUMN IF NOT EXISTS photo text NOT NULL DEFAULT 'starter';

CREATE TABLE IF NOT EXISTS dish_photos (
  dish_id integer PRIMARY KEY REFERENCES dishes (id) ON DELETE CASCADE,
  type    text NOT NULL CHECK (type IN ('image/jpeg', 'image/png', 'image/webp')),
  data    bytea NOT NULL
);

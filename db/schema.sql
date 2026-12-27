-- PostgreSQL schema (Supabase). Safe to run many times.
-- Timestamps are kept as UTC text "YYYY-MM-DD HH:MM:SS"; the app converts to Philippine time when it shows them.

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('student', 'stall', 'admin')),
  status        TEXT NOT NULL DEFAULT 'approved',   -- pending | approved | rejected | disabled
  created_at    TEXT NOT NULL DEFAULT to_char(timezone('utc', now()), 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS stalls (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL UNIQUE,
  description  TEXT,
  gcash_number TEXT,                                 -- where students send payment
  user_id      INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  active       INTEGER NOT NULL DEFAULT 1            -- 0 = removed by an admin (history is kept)
);

CREATE TABLE IF NOT EXISTS menu_items (
  id        SERIAL PRIMARY KEY,
  stall_id  INTEGER NOT NULL REFERENCES stalls(id) ON DELETE CASCADE,
  name      TEXT NOT NULL,
  price     DOUBLE PRECISION NOT NULL CHECK (price >= 0),
  available INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0, 1)),
  category  TEXT NOT NULL DEFAULT 'Meals'
);

CREATE TABLE IF NOT EXISTS orders (
  id              SERIAL PRIMARY KEY,
  student_id      INTEGER NOT NULL REFERENCES users(id),
  stall_id        INTEGER NOT NULL REFERENCES stalls(id),
  status          TEXT NOT NULL DEFAULT 'pending_payment'
                  CHECK (status IN ('pending_payment','accepted','preparing','ready','picked_up','rejected','no_show','cancelled')),
  payment_ref     TEXT,
  screenshot_path TEXT,
  total           DOUBLE PRECISION NOT NULL DEFAULT 0,
  reject_reason   TEXT,
  pickup_time     TEXT,
  created_at      TEXT NOT NULL DEFAULT to_char(timezone('utc', now()), 'YYYY-MM-DD HH24:MI:SS'),
  updated_at      TEXT NOT NULL DEFAULT to_char(timezone('utc', now()), 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS order_items (
  id           SERIAL PRIMARY KEY,
  order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id INTEGER NOT NULL REFERENCES menu_items(id),
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  price        DOUBLE PRECISION NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_student ON orders(student_id);
CREATE INDEX IF NOT EXISTS idx_orders_stall   ON orders(stall_id);
CREATE INDEX IF NOT EXISTS idx_menu_stall     ON menu_items(stall_id);

-- Login sessions (used by connect-pg-simple).
CREATE TABLE IF NOT EXISTS session (
  sid    VARCHAR NOT NULL PRIMARY KEY,
  sess   JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_session_expire ON session(expire);

-- Supabase turns on Row Level Security for tables made in its dashboard. This app talks to the database
-- directly with its own login checks, and nobody can reach these tables through Supabase's public API
-- unless a policy is added. Turning RLS on with no policy keeps the public API closed.
ALTER TABLE users       ENABLE ROW LEVEL SECURITY;
ALTER TABLE stalls      ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items  ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders      ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE session     ENABLE ROW LEVEL SECURITY;

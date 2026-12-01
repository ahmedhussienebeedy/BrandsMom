CREATE TABLE IF NOT EXISTS shop_products (
  id UUID PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(20) NOT NULL CHECK (category IN ('نساء', 'أطفال', 'فساتين')),
  price NUMERIC(10, 2) NOT NULL CHECK (price > 0),
  cost_price NUMERIC(10, 2) CHECK (cost_price >= 0),
  image_url TEXT NOT NULL CHECK (image_url ~ '^https://'),
  is_new BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE shop_products
  ADD COLUMN IF NOT EXISTS cost_price NUMERIC(10, 2) CHECK (cost_price >= 0);

CREATE INDEX IF NOT EXISTS shop_products_active_created_idx
  ON shop_products (is_active, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_login_attempts (
  ip_key VARCHAR(128) PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  blocked_until TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS shop_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name VARCHAR(100) NOT NULL,
  customer_phone VARCHAR(24) NOT NULL,
  address VARCHAR(500) NOT NULL,
  total NUMERIC(12, 2) NOT NULL CHECK (total > 0),
  status VARCHAR(32) NOT NULL DEFAULT 'awaiting_confirmation'
    CHECK (status IN (
      'awaiting_confirmation',
      'confirmed',
      'preparing',
      'shipped',
      'delivered',
      'cancelled'
    )),
  items JSONB NOT NULL CHECK (jsonb_typeof(items) = 'array'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS shop_orders_created_at_idx
  ON shop_orders (created_at DESC);

CREATE INDEX IF NOT EXISTS shop_orders_status_created_idx
  ON shop_orders (status, created_at DESC);

CREATE TABLE IF NOT EXISTS shop_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  description VARCHAR(100) NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS shop_expenses_created_at_idx
  ON shop_expenses (created_at DESC);

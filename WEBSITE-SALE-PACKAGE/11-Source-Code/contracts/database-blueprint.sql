-- Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
-- Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
-- Enterprise Hospitality Platform — PostgreSQL / Supabase Blueprint
-- Multi-tenant, multi-branch schema with Row-Level Security (RLS) and seed data.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE tenants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('restaurant', 'hotel', 'combined')),
  default_currency TEXT NOT NULL DEFAULT 'USD',
  theme_tokens JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE branches (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  country TEXT NOT NULL,
  timezone TEXT NOT NULL,
  currency TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL,
  loyalty_tier TEXT NOT NULL DEFAULT 'Explorer',
  loyalty_points INTEGER NOT NULL DEFAULT 0,
  dietary_preferences TEXT[] NOT NULL DEFAULT '{}',
  preferred_locale TEXT NOT NULL DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE menu_items (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  meal_period TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  dietary_tags TEXT[] NOT NULL DEFAULT '{}',
  allergens TEXT[] NOT NULL DEFAULT '{}',
  badges TEXT[] NOT NULL DEFAULT '{}',
  spice_level INTEGER NOT NULL DEFAULT 0,
  calories INTEGER NOT NULL DEFAULT 0,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_menu_branch_category ON menu_items(branch_id, category, available);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  customer_name TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('delivery', 'pickup', 'dine_in', 'room_service')),
  status TEXT NOT NULL CHECK (status IN ('received', 'preparing', 'ready', 'dispatched', 'completed', 'cancelled')),
  items JSONB NOT NULL,
  subtotal_cents INTEGER NOT NULL,
  tax_cents INTEGER NOT NULL,
  tip_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  currency TEXT NOT NULL,
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_branch_status ON orders(branch_id, status, created_at DESC);

CREATE TABLE dining_tables (
  id TEXT PRIMARY KEY,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  area TEXT NOT NULL,
  capacity INTEGER NOT NULL,
  x_pos INTEGER NOT NULL,
  y_pos INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'available'
);

CREATE TABLE table_reservations (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  table_id TEXT REFERENCES dining_tables(id),
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  guest_phone TEXT NOT NULL,
  party_size INTEGER NOT NULL CHECK (party_size > 0),
  reservation_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  seating_area TEXT NOT NULL,
  occasion TEXT,
  status TEXT NOT NULL CHECK (status IN ('confirmed', 'seated', 'waitlist', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rooms (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  room_number TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  base_rate_cents INTEGER NOT NULL,
  max_guests INTEGER NOT NULL,
  size_sqm INTEGER NOT NULL,
  housekeeping_status TEXT NOT NULL DEFAULT 'inspected',
  amenities TEXT[] NOT NULL DEFAULT '{}'
);

CREATE TABLE room_bookings (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  room_id TEXT NOT NULL REFERENCES rooms(id),
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  guests_count INTEGER NOT NULL,
  rate_plan TEXT NOT NULL,
  total_cents INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('confirmed', 'checked_in', 'checked_out', 'cancelled')),
  folio JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_bookings_dates ON room_bookings(room_id, check_in, check_out);

CREATE TABLE offers (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  discount_type TEXT NOT NULL,
  discount_value INTEGER NOT NULL,
  valid_until TIMESTAMPTZ NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE reviews (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  domain TEXT NOT NULL CHECK (domain IN ('dining', 'hotel', 'spa')),
  comment TEXT NOT NULL,
  reply TEXT,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row-Level Security Policies
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE table_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_orders ON orders
  USING (tenant_id = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_bookings ON room_bookings
  USING (tenant_id = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_reservations ON table_reservations
  USING (tenant_id = current_setting('app.tenant_id', true));

-- Seed Data
INSERT INTO tenants (id, name, mode, default_currency)
VALUES ('valmont-group', 'Maison Valmont', 'combined', 'USD');

INSERT INTO branches (id, tenant_id, name, city, country, timezone, currency, phone, address, lat, lng)
VALUES
  ('paris-flagship', 'valmont-group', 'Maison Valmont Paris', 'Paris', 'France', 'Europe/Paris', 'EUR', '+33 1 42 68 55 00', '14 Rue Saint-Honore, 75001 Paris', 48.8662, 2.3315),
  ('geneva-lakefront', 'valmont-group', 'Valmont Quai du Mont-Blanc', 'Geneva', 'Switzerland', 'Europe/Zurich', 'CHF', '+41 22 908 10 00', 'Quai du Mont-Blanc 21, 1201 Geneva', 46.2104, 6.1489),
  ('milan-brera', 'valmont-group', 'Casa Valmont Brera', 'Milan', 'Italy', 'Europe/Rome', 'EUR', '+39 02 8942 1100', 'Via Solferino 18, 20121 Milano', 45.4748, 9.1886);

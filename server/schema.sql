CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS sessions (
  token text primary key,
  phone text not null,
  expires timestamptz not null default now()+interval '1 day'
);

CREATE TABLE IF NOT EXISTS businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner text unique not null
);

CREATE TABLE IF NOT EXISTS rooms (
  id uuid primary key default gen_random_uuid(),
  business uuid references businesses not null,
  name text not null,
  days jsonb not null,
  unique(business,name)
);

CREATE TABLE IF NOT EXISTS bookings (
  id uuid primary key default gen_random_uuid(),
  room uuid references rooms not null,
  phone text not null,
  date text not null,
  start int not null,
  "end" int not null,
  price int not null check(price>0),
  status text not null default 'created' check(status in ('created','confirmed','cancelled')),
  history jsonb not null default '[]',
  version int not null default 1,
  check(start>=0 and start<"end" and "end"<=48),
  exclude using gist(room with =, date with =, int4range(start,"end") with &&) where(status<>'cancelled')
);

CREATE INDEX IF NOT EXISTS customer ON bookings(phone,date);

CREATE TABLE IF NOT EXISTS outbox (
  id uuid primary key default gen_random_uuid(),
  payload jsonb not null,
  attempts int not null default 0,
  due timestamptz default now()
);

CREATE TABLE IF NOT EXISTS receipts (
  business uuid references businesses,
  id uuid,
  primary key(business,id)
);

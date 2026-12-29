-- Esquema do Finanças+ (Neon Postgres)
-- Todos os dados são isolados por user_id (o "sub" do JWT emitido pela Neon Auth).

create table if not exists profiles (
  user_id uuid primary key,
  monthly_goal numeric(12, 2) not null default 0 check (monthly_goal >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null check (char_length(name) between 1 and 80),
  target_amount numeric(12, 2) not null check (target_amount > 0),
  icon text not null default 'target',
  deadline date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists goals_user_idx on goals (user_id, created_at);

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  goal_id uuid references goals (id) on delete set null,
  type text not null check (type in ('saved', 'withdrawal')),
  amount numeric(12, 2) not null check (amount > 0),
  description text not null default '',
  occurred_on date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists transactions_user_idx on transactions (user_id, occurred_on desc, created_at desc);
create index if not exists transactions_goal_idx on transactions (goal_id);

create table if not exists investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null check (char_length(name) between 1 and 80),
  category text not null check (category in ('poupanca', 'renda_fixa', 'fundos', 'acoes', 'cripto', 'outros')),
  amount_invested numeric(12, 2) not null check (amount_invested > 0),
  current_value numeric(12, 2) not null check (current_value >= 0),
  invested_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists investments_user_idx on investments (user_id, invested_on);

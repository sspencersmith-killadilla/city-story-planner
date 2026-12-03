create table public.delivery_providers (
  channel text primary key check (channel in ('email', 'sms')),
  provider text not null check (provider in ('twilio', 'sendgrid', 'ses')),
  from_value text not null,
  secret_ciphertext text not null,
  hint text not null default '',
  updated_by uuid,
  updated_at timestamptz not null default now()
);
grant all on public.delivery_providers to service_role;
alter table public.delivery_providers enable row level security;

create table public.delivery_log (
  id uuid primary key default gen_random_uuid(),
  channel text not null,
  recipient text not null,
  subject text not null default '',
  post_id text,
  kind text not null default 'notice',
  status text not null check (status in ('sent', 'failed', 'skipped')),
  error text,
  created_at timestamptz not null default now()
);
create index delivery_log_created_idx on public.delivery_log (created_at desc);
create index delivery_log_post_idx on public.delivery_log (post_id);
grant select on public.delivery_log to authenticated;
grant all on public.delivery_log to service_role;
alter table public.delivery_log enable row level security;
create policy "Staff read delivery log" on public.delivery_log for select to authenticated using (public.is_staff(auth.uid()));
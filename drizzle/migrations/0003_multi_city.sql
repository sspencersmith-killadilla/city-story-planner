create table public.cities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,40}$'),
  name text not null,
  config jsonb not null default '{}',
  created_by uuid,
  created_at timestamptz not null default now()
);
grant select on public.cities to anon, authenticated;
grant all on public.cities to service_role;
alter table public.cities enable row level security;
create policy "Anyone can see cities" on public.cities for select to anon, authenticated using (true);

insert into public.cities (id, slug, name, config) values ('00000000-0000-0000-0000-00000000a001', 'oakridge', 'City of Oakridge',
'{"cityName":"City of Oakridge","shortName":"Oakridge","sealUrl":"/oakridge-seal.svg","colors":{"primary":"#1d3f72","secondary":"#0f766e","emergencyAccent":"#b42318"},"contact":{"phone":"(555) 010-2000","email":"communications@oakridge.example.gov","address":"100 Civic Center Plaza, Oakridge, ST 00000","website":"https://oakridge.example.gov"},"timezone":"America/Chicago","population":64200,"activeDepartments":[{"id":"parks","name":"Parks & Rec"},{"id":"public-works","name":"Public Works"},{"id":"council","name":"City Council"},{"id":"public-safety","name":"Police/Fire"},{"id":"economic-dev","name":"Economic Development"},{"id":"communications","name":"Communications"}],"neighborhoods":["Downtown","Northgate","Riverside","Westfield","Eastwood Hills"],"languages":[{"code":"en","label":"English"},{"code":"es","label":"Español"}]}');

create table public.city_staff (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id) on delete cascade,
  user_id uuid not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (city_id, user_id)
);
create index city_staff_user_idx on public.city_staff (user_id);
grant select on public.city_staff to authenticated;
grant all on public.city_staff to service_role;
alter table public.city_staff enable row level security;
insert into public.city_staff (city_id, user_id, role) select '00000000-0000-0000-0000-00000000a001', user_id, role from public.user_roles on conflict do nothing;
comment on table public.user_roles is 'DEPRECATED: replaced by city_staff';

create or replace function public.is_city_staff(_city uuid, _uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.city_staff where city_id = _city and user_id = _uid)
$$;
create or replace function public.has_city_role(_city uuid, _uid uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.city_staff where city_id = _city and user_id = _uid and role = _role)
$$;
revoke execute on function public.is_city_staff(uuid, uuid) from public, anon;
revoke execute on function public.has_city_role(uuid, uuid, public.app_role) from public, anon;
grant execute on function public.is_city_staff(uuid, uuid) to authenticated, service_role;
grant execute on function public.has_city_role(uuid, uuid, public.app_role) to authenticated, service_role;

create policy "Staff see their city's staff" on public.city_staff for select to authenticated
  using (user_id = auth.uid() or public.is_city_staff(city_id, auth.uid()));

create or replace function public.handle_new_staff()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  return new;
end $$;

alter table public.civic_docs add column city_id uuid not null default '00000000-0000-0000-0000-00000000a001' references public.cities(id) on delete cascade;
alter table public.archive add column city_id uuid not null default '00000000-0000-0000-0000-00000000a001' references public.cities(id) on delete cascade;
alter table public.subscribers add column city_id uuid not null default '00000000-0000-0000-0000-00000000a001' references public.cities(id) on delete cascade;
alter table public.feedback add column city_id uuid not null default '00000000-0000-0000-0000-00000000a001' references public.cities(id) on delete cascade;
alter table public.delivery_log add column city_id uuid not null default '00000000-0000-0000-0000-00000000a001' references public.cities(id) on delete cascade;
create index civic_docs_city_idx on public.civic_docs (city_id, collection);
create index archive_city_idx on public.archive (city_id, seq);
create index subscribers_city_idx on public.subscribers (city_id, status);
create index feedback_city_idx on public.feedback (city_id);
create index delivery_log_city_idx on public.delivery_log (city_id, created_at desc);

alter table public.archive drop constraint archive_prev_hash_key;
create unique index archive_city_prev_hash_idx on public.archive (city_id, prev_hash);

create table public.city_delivery_providers (
  city_id uuid not null references public.cities(id) on delete cascade,
  channel text not null check (channel in ('email', 'sms')),
  provider text not null check (provider in ('twilio', 'sendgrid', 'ses')),
  from_value text not null,
  secret_ciphertext text not null,
  hint text not null default '',
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (city_id, channel)
);
grant all on public.city_delivery_providers to service_role;
alter table public.city_delivery_providers enable row level security;
comment on table public.delivery_providers is 'DEPRECATED: replaced by city_delivery_providers';

-- civic_docs policies
drop policy "Staff read all docs" on public.civic_docs;
drop policy "Staff insert docs" on public.civic_docs;
drop policy "Staff update docs" on public.civic_docs;
drop policy "Staff delete docs" on public.civic_docs;
create policy "City staff read docs" on public.civic_docs for select to authenticated using (public.is_city_staff(city_id, auth.uid()));
create policy "City staff insert docs" on public.civic_docs for insert to authenticated with check (public.is_city_staff(city_id, auth.uid()));
create policy "City staff update docs" on public.civic_docs for update to authenticated using (public.is_city_staff(city_id, auth.uid())) with check (public.is_city_staff(city_id, auth.uid()));
create policy "City staff delete docs" on public.civic_docs for delete to authenticated using (public.is_city_staff(city_id, auth.uid()) and collection <> 'audit');

create or replace function public.civic_docs_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
declare old_status text; new_status text := new.data->>'status'; uid uuid := auth.uid();
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and new.city_id <> old.city_id then raise exception 'documents cannot move between cities'; end if;
  new.is_public := case
    when new.collection = 'posts' then coalesce(new_status = 'published', false)
    when new.collection in ('alerts', 'events', 'campaigns') then true
    else false end;
  if new.collection = 'audit' and tg_op = 'UPDATE' then raise exception 'audit entries are immutable'; end if;
  if new.collection = 'posts' and uid is not null then
    if tg_op = 'UPDATE' then old_status := old.data->>'status'; end if;
    if new_status = 'published' and old_status is distinct from 'published' and not public.has_city_role(new.city_id, uid, 'publisher') then
      raise exception 'only publishers can publish';
    end if;
    if new_status = 'approved' and old_status is distinct from 'approved' and not (public.has_city_role(new.city_id, uid, 'reviewer') or public.has_city_role(new.city_id, uid, 'publisher')) then
      raise exception 'only PIO reviewers can approve';
    end if;
  end if;
  return new;
end $$;

-- archive policies + per-city chain
drop policy "Staff append to archive" on public.archive;
drop policy "Staff set retention and holds" on public.archive;
create policy "City staff append to archive" on public.archive for insert to authenticated with check (public.is_city_staff(city_id, auth.uid()));
create policy "City staff set retention and holds" on public.archive for update to authenticated using (public.is_city_staff(city_id, auth.uid())) with check (public.is_city_staff(city_id, auth.uid()));

create or replace function public.archive_guard()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare last_hash text; max_seq bigint;
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext('civicpulse_archive'));
    select hash into last_hash from public.archive where city_id = new.city_id order by seq desc limit 1;
    select coalesce(max(seq), 0) into max_seq from public.archive;
    new.seq := max_seq + 1;
    new.at_text := coalesce(new.at_text, to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
    new.at := new.at_text::timestamptz;
    new.prev_hash := coalesce(last_hash, repeat('0', 64));
    new.hash := encode(extensions.digest(concat_ws('|', new.seq, new.entry_id, new.kind, new.title, new.body, new.department, new.author_id, new.at_text, coalesce(new.metrics->>'recipients', '0'), new.prev_hash), 'sha256'), 'hex');
    return new;
  end if;
  if (new.seq, new.city_id, new.entry_id, new.kind, new.title, new.body, new.department, new.author_id, new.at_text, new.metrics, new.prev_hash, new.hash)
     is distinct from (old.seq, old.city_id, old.entry_id, old.kind, old.title, old.body, old.department, old.author_id, old.at_text, old.metrics, old.prev_hash, old.hash) then
    raise exception 'archive records are immutable; only retention and legal hold may change';
  end if;
  return new;
end $$;

drop policy "Staff read subscribers" on public.subscribers;
create policy "City staff read subscribers" on public.subscribers for select to authenticated using (public.is_city_staff(city_id, auth.uid()));
drop policy "Staff read feedback" on public.feedback;
create policy "City staff read feedback" on public.feedback for select to authenticated using (public.is_city_staff(city_id, auth.uid()));
drop policy "Staff read delivery log" on public.delivery_log;
create policy "City staff read delivery log" on public.delivery_log for select to authenticated using (public.is_city_staff(city_id, auth.uid()));
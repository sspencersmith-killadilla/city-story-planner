create type public.app_role as enum ('drafter', 'reviewer', 'publisher');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
create index user_roles_user_id_idx on public.user_roles (user_id);
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.is_staff(uuid) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.is_staff(uuid) to authenticated, service_role;

create policy "Users read own roles" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'publisher'));
create policy "Publishers add roles" on public.user_roles for insert to authenticated
  with check (public.has_role(auth.uid(), 'publisher'));
create policy "Publishers remove roles" on public.user_roles for delete to authenticated
  using (public.has_role(auth.uid(), 'publisher'));

create or replace function public.handle_new_staff()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role = 'publisher') then
    insert into public.user_roles (user_id, role) values (new.id, 'publisher');
  else
    insert into public.user_roles (user_id, role) values (new.id, 'drafter');
  end if;
  return new;
end $$;
create trigger on_auth_user_created_role after insert on auth.users
  for each row execute function public.handle_new_staff();

create table public.civic_docs (
  collection text not null,
  id text not null,
  data jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);
create index civic_docs_public_idx on public.civic_docs (is_public);
grant select on public.civic_docs to anon;
grant select, insert, update, delete on public.civic_docs to authenticated;
grant all on public.civic_docs to service_role;
alter table public.civic_docs enable row level security;
create policy "Public reads published docs" on public.civic_docs for select to anon, authenticated using (is_public);
create policy "Staff read all docs" on public.civic_docs for select to authenticated using (public.is_staff(auth.uid()));
create policy "Staff insert docs" on public.civic_docs for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Staff update docs" on public.civic_docs for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "Staff delete docs" on public.civic_docs for delete to authenticated using (public.is_staff(auth.uid()) and collection <> 'audit');

create or replace function public.civic_docs_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
declare old_status text; new_status text := new.data->>'status'; uid uuid := auth.uid();
begin
  new.updated_at := now();
  new.is_public := case
    when new.collection = 'posts' then coalesce(new_status = 'published', false)
    when new.collection in ('alerts', 'events', 'campaigns') then true
    else false end;
  if new.collection = 'audit' and tg_op = 'UPDATE' then raise exception 'audit entries are immutable'; end if;
  if new.collection = 'posts' and uid is not null then
    if tg_op = 'UPDATE' then old_status := old.data->>'status'; end if;
    if new_status = 'published' and old_status is distinct from 'published' and not public.has_role(uid, 'publisher') then
      raise exception 'only publishers can publish';
    end if;
    if new_status = 'approved' and old_status is distinct from 'approved' and not (public.has_role(uid, 'reviewer') or public.has_role(uid, 'publisher')) then
      raise exception 'only PIO reviewers can approve';
    end if;
  end if;
  return new;
end $$;
create trigger civic_docs_before_write before insert or update on public.civic_docs
  for each row execute function public.civic_docs_before_write();

create table public.archive (
  seq bigserial primary key,
  entry_id text not null,
  kind text not null,
  title text not null,
  body text not null,
  department text not null,
  author_id text not null,
  at timestamptz not null,
  metrics jsonb not null default '{"recipients":0,"opens":0,"clicks":0}',
  retention_years int not null default 5,
  legal_hold boolean not null default false,
  prev_hash text not null unique,
  hash text not null unique
);
grant select on public.archive to anon;
grant select, insert, update on public.archive to authenticated;
grant usage on sequence public.archive_seq_seq to authenticated;
grant all on public.archive to service_role;
alter table public.archive enable row level security;
create policy "Anyone reads the public archive" on public.archive for select to anon, authenticated using (true);
create policy "Staff append to archive" on public.archive for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Staff set retention and holds" on public.archive for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

create or replace function public.archive_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare last_hash text; last_seq bigint;
begin
  if tg_op = 'INSERT' then
    select hash, seq into last_hash, last_seq from public.archive order by seq desc limit 1;
    if new.prev_hash <> coalesce(last_hash, repeat('0', 64)) or new.seq <> coalesce(last_seq, 0) + 1 then
      raise exception 'archive chain conflict: reload and retry';
    end if;
    return new;
  end if;
  if (new.seq, new.entry_id, new.kind, new.title, new.body, new.department, new.author_id, new.at, new.metrics, new.prev_hash, new.hash)
     is distinct from (old.seq, old.entry_id, old.kind, old.title, old.body, old.department, old.author_id, old.at, old.metrics, old.prev_hash, old.hash) then
    raise exception 'archive records are immutable; only retention and legal hold may change';
  end if;
  return new;
end $$;
create trigger archive_guard before insert or update on public.archive
  for each row execute function public.archive_guard();
create or replace function public.archive_no_delete()
returns trigger language plpgsql set search_path = public as $$
begin raise exception 'archive records cannot be deleted from the app'; end $$;
create trigger archive_no_delete before delete on public.archive for each row execute function public.archive_no_delete();

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('email', 'sms')),
  contact text not null,
  topics text[] not null default '{}',
  zones text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending', 'active', 'unsubscribed')),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  consent_text text not null,
  consent_at timestamptz not null default now(),
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);
create index subscribers_status_idx on public.subscribers (status);
grant select on public.subscribers to authenticated;
grant all on public.subscribers to service_role;
alter table public.subscribers enable row level security;
create policy "Staff read subscribers" on public.subscribers for select to authenticated using (public.is_staff(auth.uid()));

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  campaign_slug text not null,
  answers jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index feedback_campaign_idx on public.feedback (campaign_slug);
grant insert on public.feedback to anon, authenticated;
grant select on public.feedback to authenticated;
grant all on public.feedback to service_role;
alter table public.feedback enable row level security;
create policy "Anyone submits feedback" on public.feedback for insert to anon, authenticated
  with check (length(campaign_slug) between 1 and 80 and pg_column_size(answers) < 8000);
create policy "Staff read feedback" on public.feedback for select to authenticated using (public.is_staff(auth.uid()));
-- CommonWire schema for self-hosted Supabase. Run once in the SQL editor.
create extension if not exists pgcrypto;

create type public.app_role as enum ('drafter', 'reviewer', 'publisher');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique (user_id, role));
grant select on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());
create or replace function public.has_role(_uid uuid, _role app_role) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.user_roles where user_id = _uid and role = _role) $$;
create or replace function public.is_staff(_uid uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.user_roles where user_id = _uid) $$;
revoke execute on function public.has_role(uuid, app_role) from public, anon;
revoke execute on function public.is_staff(uuid) from public, anon;
grant execute on function public.has_role(uuid, app_role), public.is_staff(uuid) to authenticated, service_role;

create table public.posts (id uuid primary key default gen_random_uuid(), slug text unique, title text not null, summary text, body text, hero_image text, hero_alt text, department text not null, audiences text[] default '{}', status text not null default 'draft' check (status in ('draft','in_review','approved','published')), published_at timestamptz, author_id uuid references auth.users(id), channels jsonb default '{}', translations jsonb default '{}', campaign_slug text, created_at timestamptz default now(), updated_at timestamptz default now());
grant select on public.posts to anon; grant select, insert, update on public.posts to authenticated; grant all on public.posts to service_role;
alter table public.posts enable row level security;
create policy "public reads published" on public.posts for select to anon, authenticated using (status = 'published');
create policy "staff read all" on public.posts for select to authenticated using (public.is_staff(auth.uid()));
create policy "staff write" on public.posts for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "staff update" on public.posts for update to authenticated using (public.is_staff(auth.uid()));
create policy "only publishers publish" on public.posts as restrictive for update to authenticated with check (status <> 'published' or public.has_role(auth.uid(), 'publisher'));

create table public.alerts (id uuid primary key default gen_random_uuid(), severity text not null check (severity in ('info','advisory','emergency')), title text not null, message text not null, expires_at timestamptz not null, created_at timestamptz default now());
grant select on public.alerts to anon, authenticated; grant insert, update on public.alerts to authenticated; grant all on public.alerts to service_role;
alter table public.alerts enable row level security;
create policy "public active alerts" on public.alerts for select to anon, authenticated using (expires_at > now());
create policy "publishers manage alerts" on public.alerts for all to authenticated using (public.has_role(auth.uid(), 'publisher')) with check (public.has_role(auth.uid(), 'publisher'));

create table public.marketing_plans (id uuid primary key default gen_random_uuid(), title text not null, department text, template text, share_token text unique default encode(gen_random_bytes(12), 'hex'), content jsonb not null default '{}', updated_at timestamptz default now());
grant select, insert, update, delete on public.marketing_plans to authenticated; grant all on public.marketing_plans to service_role;
alter table public.marketing_plans enable row level security;
create policy "staff plans" on public.marketing_plans for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
-- Shared read-only links are served by a server function using the service role and the share_token.

create table public.subscribers (id uuid primary key default gen_random_uuid(), channel text not null check (channel in ('email','sms')), contact text not null, topics text[] not null, zones text[] default '{}', status text not null default 'pending', token text unique not null default encode(gen_random_bytes(16), 'hex'), consent_text text not null, consent_at timestamptz not null default now(), consent_ip inet, confirmed_at timestamptz, created_at timestamptz default now());
grant select on public.subscribers to authenticated; grant all on public.subscribers to service_role;
alter table public.subscribers enable row level security;
create policy "staff read subscribers" on public.subscribers for select to authenticated using (public.is_staff(auth.uid()));
-- Sign-up, confirmation and unsubscribe go through server functions (service role) so PII is never exposed to anon.

create table public.archive (seq bigserial primary key, kind text not null, title text not null, body text not null, department text not null, author_id uuid, created_at timestamptz not null default now(), metrics jsonb not null default '{}', retention_years int not null default 5, legal_hold boolean not null default false, prev_hash text not null, hash text not null);
grant select on public.archive to anon, authenticated; grant insert on public.archive to authenticated; grant all on public.archive to service_role;
alter table public.archive enable row level security;
create policy "public archive" on public.archive for select to anon, authenticated using (true);
create policy "staff append" on public.archive for insert to authenticated with check (public.is_staff(auth.uid()));
create or replace function public.archive_chain() returns trigger language plpgsql as $$
declare last text;
begin
  select hash into last from public.archive order by seq desc limit 1;
  new.prev_hash := coalesce(last, repeat('0', 64));
  new.hash := encode(digest(concat_ws('|', new.seq, new.kind, new.title, new.body, new.department, new.author_id, new.created_at, new.prev_hash), 'sha256'), 'hex');
  return new;
end $$;
create trigger archive_chain before insert on public.archive for each row execute function public.archive_chain();
create or replace function public.archive_immutable() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' and (old.legal_hold or old.created_at + make_interval(years => old.retention_years) > now()) then raise exception 'record is under retention or legal hold'; end if;
  if tg_op = 'UPDATE' and (new.title, new.body, new.hash, new.prev_hash) is distinct from (old.title, old.body, old.hash, old.prev_hash) then raise exception 'archive records are immutable'; end if;
  return coalesce(new, old);
end $$;
create trigger archive_immutable before update or delete on public.archive for each row execute function public.archive_immutable();

create table public.audit_log (id bigserial primary key, at timestamptz default now(), actor uuid, action text not null, target text);
grant select, insert on public.audit_log to authenticated; grant all on public.audit_log to service_role;
alter table public.audit_log enable row level security;
create policy "staff audit" on public.audit_log for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

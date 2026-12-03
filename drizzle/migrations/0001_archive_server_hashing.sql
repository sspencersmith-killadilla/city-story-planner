create extension if not exists pgcrypto with schema extensions;
alter table public.archive add column at_text text;
alter table public.archive alter column at set default now();
alter table public.archive alter column prev_hash drop not null;
alter table public.archive alter column hash drop not null;
comment on column public.archive.at is 'DEPRECATED: use at_text (exact ISO timestamp used in the hash)';

create or replace function public.archive_guard()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare last_hash text; last_seq bigint;
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext('civicpulse_archive'));
    select hash, seq into last_hash, last_seq from public.archive order by seq desc limit 1;
    new.seq := coalesce(last_seq, 0) + 1;
    new.at_text := coalesce(new.at_text, to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
    new.at := new.at_text::timestamptz;
    new.prev_hash := coalesce(last_hash, repeat('0', 64));
    new.hash := encode(extensions.digest(concat_ws('|', new.seq, new.entry_id, new.kind, new.title, new.body, new.department, new.author_id, new.at_text, coalesce(new.metrics->>'recipients', '0'), new.prev_hash), 'sha256'), 'hex');
    return new;
  end if;
  if (new.seq, new.entry_id, new.kind, new.title, new.body, new.department, new.author_id, new.at_text, new.metrics, new.prev_hash, new.hash)
     is distinct from (old.seq, old.entry_id, old.kind, old.title, old.body, old.department, old.author_id, old.at_text, old.metrics, old.prev_hash, old.hash) then
    raise exception 'archive records are immutable; only retention and legal hold may change';
  end if;
  return new;
end $$;
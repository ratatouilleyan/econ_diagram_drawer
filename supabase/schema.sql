-- EconGraph: run in Supabase -> SQL Editor -> New query -> Run.
-- Safe to run more than once.
-- One row per graph (plus one 'meta' row for projects), private to its owner.

create table if not exists public.graphs (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id         text        not null,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.graphs enable row level security;

-- Let signed-in users reach the table through the API (row access is still limited by the policy below).
grant select, insert, update, delete on public.graphs to authenticated;

drop policy if exists "Users manage their own graphs" on public.graphs;
create policy "Users manage their own graphs" on public.graphs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Live sync between a person's open devices.
do $$ begin
  alter publication supabase_realtime add table public.graphs;
exception when duplicate_object then null;
end $$;

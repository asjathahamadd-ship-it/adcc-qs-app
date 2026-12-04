-- applied via Supabase connection on 2026-12-04
create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  project_id uuid references public.projects on delete set null,
  week_start date not null, week_end date not null, data jsonb default '{}',
  created_at timestamptz default now(), updated_at timestamptz default now()
);
alter table public.weekly_reports enable row level security;
create policy "own weekly reports" on public.weekly_reports for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.weekly_reports to authenticated;

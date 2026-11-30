alter table public.projects add column if not exists phase text default 'Ongoing';
alter table public.projects add column if not exists consultant text;
alter table public.projects add column if not exists tender_due date;
update public.projects set phase = 'Tender – pricing' where name not ilike '%mamzar%';
update public.projects set phase = 'Ongoing' where name ilike '%mamzar%';

-- Run this once in your Supabase Dashboard -> SQL Editor to set up the database & storage.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role' and typnamespace = 'public'::regnamespace) then
    create type public.app_role as enum ('admin', 'user');
  end if;
end $$;

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

drop policy if exists "Users read own roles" on public.user_roles;
create policy "Users read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table if not exists public.admin_emails (
  email text primary key,
  created_at timestamptz not null default now()
);
grant all on public.admin_emails to service_role;
alter table public.admin_emails enable row level security;

create or replace function public.claim_admin_role()
returns boolean language plpgsql security definer set search_path = public
as $$
declare
  _uid uuid := auth.uid();
  _ok boolean;
begin
  if _uid is null then return false; end if;
  select exists (
    select 1 from auth.users u
    join public.admin_emails a on lower(a.email) = lower(u.email)
    where u.id = _uid and u.email_confirmed_at is not null
  ) into _ok;
  if _ok then
    insert into public.user_roles (user_id, role) values (_uid, 'admin')
    on conflict (user_id, role) do nothing;
  end if;
  return public.has_role(_uid, 'admin');
end;
$$;
revoke execute on function public.claim_admin_role() from public, anon;
grant execute on function public.claim_admin_role() to authenticated, service_role;

create table if not exists public.site_content (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;
grant all on public.site_content to service_role;
alter table public.site_content enable row level security;

drop policy if exists "Public reads site content" on public.site_content;
create policy "Public reads site content" on public.site_content for select to anon using (true);

drop policy if exists "Signed-in reads site content" on public.site_content;
create policy "Signed-in reads site content" on public.site_content for select to authenticated using (true);

drop policy if exists "Admins insert site content" on public.site_content;
create policy "Admins insert site content" on public.site_content for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));

drop policy if exists "Admins update site content" on public.site_content;
create policy "Admins update site content" on public.site_content for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

insert into public.site_content (id, data) values ('main', '{}'::jsonb)
on conflict (id) do nothing;

create table if not exists public.review_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  handle text not null default '' check (char_length(handle) <= 60),
  quote text not null check (char_length(quote) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists review_submissions_created_at_idx on public.review_submissions (created_at desc);
grant insert on public.review_submissions to anon, authenticated;
grant select, delete on public.review_submissions to authenticated;
grant all on public.review_submissions to service_role;
alter table public.review_submissions enable row level security;

drop policy if exists "Visitors submit reviews" on public.review_submissions;
create policy "Visitors submit reviews" on public.review_submissions for insert to anon with check (true);

drop policy if exists "Signed-in submit reviews" on public.review_submissions;
create policy "Signed-in submit reviews" on public.review_submissions for insert to authenticated with check (true);

drop policy if exists "Admins read submissions" on public.review_submissions;
create policy "Admins read submissions" on public.review_submissions for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

drop policy if exists "Admins delete submissions" on public.review_submissions;
create policy "Admins delete submissions" on public.review_submissions for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- Storage bucket & policies for admin-uploaded photos
insert into storage.buckets (id, name, public)
values ('site-media', 'site-media', false)
on conflict (id) do nothing;

drop policy if exists "Public reads site media" on storage.objects;
create policy "Public reads site media" on storage.objects for select to anon, authenticated
  using (bucket_id = 'site-media');

drop policy if exists "Admins upload site media" on storage.objects;
create policy "Admins upload site media" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and (select public.has_role((select auth.uid()), 'admin')));

drop policy if exists "Admins update site media" on storage.objects;
create policy "Admins update site media" on storage.objects for update to authenticated
  using (bucket_id = 'site-media' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'site-media' and (select public.has_role((select auth.uid()), 'admin')));

drop policy if exists "Admins delete site media" on storage.objects;
create policy "Admins delete site media" on storage.objects for delete to authenticated
  using (bucket_id = 'site-media' and (select public.has_role((select auth.uid()), 'admin')));

-- Allowlist your admin email(s) so you can sign in at /admin:
insert into public.admin_emails (email)
values ('lokeshgr30@gmail.com')
on conflict do nothing;

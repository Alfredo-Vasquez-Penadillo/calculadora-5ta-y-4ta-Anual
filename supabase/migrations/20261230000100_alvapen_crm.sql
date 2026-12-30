-- ALVAPEN CRM base for one private accounting studio.
-- Apply this migration in the Supabase SQL Editor before configuring crm.html.

create table if not exists public.studio_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  role text not null default 'accountant' check (role in ('admin', 'accountant')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  legal_name text not null check (length(trim(legal_name)) > 0),
  ruc text not null unique check (ruc ~ '^[0-9]{11}$'),
  tax_regime text not null default '',
  status text not null default 'active' check (status in ('active', 'paused', 'closed')),
  assigned_to uuid references public.studio_members (user_id) on delete set null,
  notes text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  details text not null default '',
  client_id uuid references public.clients (id) on delete set null,
  assigned_to uuid references public.studio_members (user_id) on delete set null,
  due_date date,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'done', 'cancelled')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists clients_status_name_idx on public.clients (status, legal_name);
create index if not exists clients_assigned_to_idx on public.clients (assigned_to);
create index if not exists tasks_status_due_date_idx on public.tasks (status, due_date);
create index if not exists tasks_assigned_to_idx on public.tasks (assigned_to);
create index if not exists tasks_client_id_idx on public.tasks (client_id);

create or replace function public.alvapen_is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.studio_members as m
    where m.user_id = (select auth.uid())
      and m.is_active = true
  );
$$;

create or replace function public.alvapen_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.studio_members as m
    where m.user_id = (select auth.uid())
      and m.is_active = true
      and m.role = 'admin'
  );
$$;

revoke all on function public.alvapen_is_active_member() from public, anon;
revoke all on function public.alvapen_is_admin() from public, anon;
grant execute on function public.alvapen_is_active_member() to authenticated;
grant execute on function public.alvapen_is_admin() to authenticated;

create or replace function public.alvapen_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists clients_set_updated_at on public.clients;
create trigger clients_set_updated_at
before update on public.clients
for each row execute function public.alvapen_set_updated_at();

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.alvapen_set_updated_at();

alter table public.studio_members enable row level security;
alter table public.clients enable row level security;
alter table public.tasks enable row level security;

revoke all on table public.studio_members from anon;
revoke all on table public.clients from anon;
revoke all on table public.tasks from anon;
grant select, insert, update, delete on table public.studio_members to authenticated;
grant select, insert, update, delete on table public.clients to authenticated;
grant select, insert, update, delete on table public.tasks to authenticated;

drop policy if exists studio_members_select_team on public.studio_members;
create policy studio_members_select_team
on public.studio_members for select to authenticated
using (
  user_id = (select auth.uid())
  or (select public.alvapen_is_active_member())
);

drop policy if exists studio_members_admin_insert on public.studio_members;
create policy studio_members_admin_insert
on public.studio_members for insert to authenticated
with check ((select public.alvapen_is_admin()));

drop policy if exists studio_members_admin_update on public.studio_members;
create policy studio_members_admin_update
on public.studio_members for update to authenticated
using ((select public.alvapen_is_admin()))
with check ((select public.alvapen_is_admin()));

drop policy if exists studio_members_admin_delete on public.studio_members;
create policy studio_members_admin_delete
on public.studio_members for delete to authenticated
using ((select public.alvapen_is_admin()));

drop policy if exists clients_select_team on public.clients;
create policy clients_select_team
on public.clients for select to authenticated
using ((select public.alvapen_is_active_member()));

drop policy if exists clients_insert_team on public.clients;
create policy clients_insert_team
on public.clients for insert to authenticated
with check (
  (select public.alvapen_is_active_member())
  and created_by = (select auth.uid())
);

drop policy if exists clients_update_team on public.clients;
create policy clients_update_team
on public.clients for update to authenticated
using ((select public.alvapen_is_active_member()))
with check ((select public.alvapen_is_active_member()));

drop policy if exists clients_delete_admin on public.clients;
create policy clients_delete_admin
on public.clients for delete to authenticated
using ((select public.alvapen_is_admin()));

drop policy if exists tasks_select_team on public.tasks;
create policy tasks_select_team
on public.tasks for select to authenticated
using ((select public.alvapen_is_active_member()));

drop policy if exists tasks_insert_team on public.tasks;
create policy tasks_insert_team
on public.tasks for insert to authenticated
with check (
  (select public.alvapen_is_active_member())
  and created_by = (select auth.uid())
);

drop policy if exists tasks_update_team on public.tasks;
create policy tasks_update_team
on public.tasks for update to authenticated
using ((select public.alvapen_is_active_member()))
with check ((select public.alvapen_is_active_member()));

drop policy if exists tasks_delete_admin on public.tasks;
create policy tasks_delete_admin
on public.tasks for delete to authenticated
using ((select public.alvapen_is_admin()));

-- Bootstrap: after the first owner creates an account in Supabase Auth,
-- insert that user's UUID into studio_members with role='admin'.


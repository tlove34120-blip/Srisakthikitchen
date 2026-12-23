-- Sri Sakthi Kitchen: family order assignment
-- Run once in Supabase SQL Editor while signed in as project owner.
-- Family WhatsApp numbers are intentionally NULL until the final setup step.

create table if not exists public.family_members (
  id uuid primary key default gen_random_uuid(),
  member_name text not null check (length(trim(member_name)) between 2 and 80),
  whatsapp_number text null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null default auth.uid() references auth.users(id)
);

create unique index if not exists family_members_name_unique
  on public.family_members (lower(trim(member_name)));

create table if not exists public.order_assignments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  family_member_id uuid not null references public.family_members(id) on delete restrict,
  assigned_at timestamptz not null default now(),
  assigned_by uuid not null default auth.uid() references auth.users(id),
  notes text null
);

create index if not exists order_assignments_member_idx
  on public.order_assignments (family_member_id);

alter table public.family_members enable row level security;
alter table public.order_assignments enable row level security;

revoke all on public.family_members from anon;
revoke all on public.order_assignments from anon;
grant select, insert, update, delete on public.family_members to authenticated;
grant select, insert, update, delete on public.order_assignments to authenticated;

drop policy if exists "sri_sakthi_admin_family_members" on public.family_members;
create policy "sri_sakthi_admin_family_members"
on public.family_members
for all
to authenticated
using (auth.uid() = '6470eaec-093f-440d-8bf9-0853a9206131'::uuid)
with check (auth.uid() = '6470eaec-093f-440d-8bf9-0853a9206131'::uuid);

drop policy if exists "sri_sakthi_admin_order_assignments" on public.order_assignments;
create policy "sri_sakthi_admin_order_assignments"
on public.order_assignments
for all
to authenticated
using (auth.uid() = '6470eaec-093f-440d-8bf9-0853a9206131'::uuid)
with check (auth.uid() = '6470eaec-093f-440d-8bf9-0853a9206131'::uuid);

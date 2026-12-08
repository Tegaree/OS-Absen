-- =============================================
-- Skema database aplikasi absensi karyawan OS
-- =============================================

-- Tabel site / lokasi penempatan
create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  nama text not null unique
);

-- Tabel karyawan
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null unique,        -- ID karyawan, mis. OS-001
  full_name text not null,
  site_id uuid not null references public.sites(id) on delete restrict
);

-- Tabel absensi (1 baris = 1 hari 1 karyawan)
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  work_date date not null,
  check_in timestamptz,
  check_out timestamptz,
  unique (employee_id, work_date)
);

-- Index untuk mempercepat filter riwayat
create index if not exists idx_attendance_date on public.attendance (work_date);
create index if not exists idx_employees_site on public.employees (site_id);

-- =============================================
-- Data awal: 2 site, 6 karyawan fiktif
-- =============================================
insert into public.sites (nama) values
  ('Site Surabaya'),
  ('Site Sidoarjo')
on conflict (nama) do nothing;

insert into public.employees (employee_id, full_name, site_id)
select v.eid, v.nama, s.id
from (values
  ('OS-001', 'Aqil Fawwaz',   'Site Surabaya'),
  ('OS-002', 'Bayu Pratama',    'Site Surabaya'),
  ('OS-003', 'Tegar Eka Suprianto',   'Site Surabaya'),
  ('OS-004', 'Hisyam Nur', 'Site Sidoarjo'),
  ('OS-005', 'Zaggad', 'Site Sidoarjo'),
  ('OS-006', 'Ilham Hibatulloh',   'Site Sidoarjo')
) as v(eid, nama, site)
join public.sites s on s.nama = v.site
on conflict (employee_id) do nothing;

-- =============================================
-- Row Level Security (sesuaikan bila perlu auth)
-- =============================================
alter table public.sites      enable row level security;
alter table public.employees  enable row level security;
alter table public.attendance enable row level security;

create policy "public read sites"      on public.sites      for select using (true);
create policy "public read employees"  on public.employees  for select using (true);
create policy "public read attendance" on public.attendance for select using (true);
create policy "public insert attendance" on public.attendance for insert with check (true);
create policy "public update attendance" on public.attendance for update using (true) with check (true);

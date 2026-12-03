-- Jalankan seluruh SQL ini di Supabase > SQL Editor > New query.
-- Setelah membuat akun admin melalui Authentication > Users, salin UUID user
-- lalu ganti UUID_DI_SINI pada perintah INSERT paling bawah.

create extension if not exists pgcrypto;

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  customer_name text not null,
  phone text not null,
  email text,
  visit_date date not null,
  booking_type text not null check (booking_type in ('Tiket Masuk','Paket Wisata')),
  package_name text,
  quantity integer not null check (quantity between 1 and 100),
  unit_price integer not null check (unit_price >= 0),
  total_amount integer not null check (total_amount >= 0),
  notes text,
  status text not null default 'Menunggu pembayaran'
    check (status in ('Menunggu pembayaran','Menunggu verifikasi','Dikonfirmasi','Ditolak')),
  payment_status text not null default 'Belum dibayar'
    check (payment_status in ('Belum dibayar','Menunggu verifikasi','Terverifikasi','Ditolak')),
  payment_proof_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.reservations enable row level security;
alter table public.admin_users enable row level security;

create or replace function public.is_refugia_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_refugia_admin() from public;
grant execute on function public.is_refugia_admin() to authenticated;

-- Pengunjung tanpa login hanya boleh mengirim reservasi baru.
drop policy if exists "public can create reservations" on public.reservations;
create policy "public can create reservations"
on public.reservations for insert to anon, authenticated
with check (
  status = 'Menunggu pembayaran'
  and (
    (payment_status = 'Belum dibayar' and payment_proof_path is null)
    or
    (payment_status = 'Menunggu verifikasi'
      and payment_proof_path is not null
      and split_part(payment_proof_path, '/', 1) = id::text)
  )
);

-- Hanya admin yang terdaftar boleh membaca dan mengelola reservasi.
drop policy if exists "admins can read reservations" on public.reservations;
create policy "admins can read reservations"
on public.reservations for select to authenticated
using (public.is_refugia_admin());

drop policy if exists "admins can update reservations" on public.reservations;
create policy "admins can update reservations"
on public.reservations for update to authenticated
using (public.is_refugia_admin())
with check (public.is_refugia_admin());

-- Tabel daftar admin: admin hanya dapat melihat entri miliknya sendiri.
drop policy if exists "admins can view own admin record" on public.admin_users;
create policy "admins can view own admin record"
on public.admin_users for select to authenticated
using (user_id = (select auth.uid()));

-- Bucket privat untuk bukti transfer.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false, file_size_limit=3145728,
  allowed_mime_types=array['image/jpeg','image/png','image/webp'];

-- Untuk versi awal, pengunjung dapat mengunggah file bukti ke bucket privat.
-- Mereka tidak diberi izin membaca/menghapus file. Admin dapat membuat signed URL.
drop policy if exists "visitors can upload payment proofs" on storage.objects;
create policy "visitors can upload payment proofs"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'payment-proofs');

drop policy if exists "admins can read payment proofs" on storage.objects;
create policy "admins can read payment proofs"
on storage.objects for select to authenticated
using (bucket_id = 'payment-proofs' and public.is_refugia_admin());

-- PENTING: buat akun admin terlebih dahulu di Authentication > Users.
-- Salin UUID akun tersebut, lalu jalankan contoh ini dengan UUID yang benar:
-- insert into public.admin_users (user_id) values ('UUID_DI_SINI');

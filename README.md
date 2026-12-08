# Absensi Karyawan OS

Aplikasi web sederhana untuk mencatat kehadiran karyawan outsourcing (OS) berdasarkan site penempatan. Dibangun dengan TypeScript, Supabase, dan Bootstrap 5.

![Tech](https://img.shields.io/badge/TypeScript-5-blue) ![Tech](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E) ![Tech](https://img.shields.io/badge/Bootstrap-5.3-7952B3)

## Fitur

- **Dashboard realtime** — jam & tanggal berdetak setiap detik di header.
- **Absen masuk & pulang** — pilih karyawan, tanggal dan jam tercatat otomatis.
- **Validasi absensi** — mencegah absen masuk/pulang dua kali di hari yang sama, dan mencegah absen pulang sebelum absen masuk. Dijamin berlapis: constraint `UNIQUE(employee_id, work_date)` di database + pemeriksaan di aplikasi.
- **Data karyawan** — tabel ID, nama, site, dan status hari ini (Belum absen / Sedang bekerja / Selesai).
- **Riwayat & rekap** — nama, site, tanggal, jam masuk, jam pulang; filter rentang tanggal dan site.
- **Responsif** — nyaman digunakan di desktop maupun ponsel (tombol ≥ 44px, tabel scrollable).

## Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | TypeScript (Vite), Bootstrap 5, Bootstrap Icons |
| Database | Supabase (PostgreSQL) dengan Row Level Security |
| Hosting | Statis (Vercel / Netlify / GitHub Pages) |

## Struktur Proyek

```
├── index.html              # Halaman utama (dashboard)
├── supabase/
│   └── schema.sql          # Skema tabel + seed data + kebijakan RLS
└── src/
    ├── main.ts             # Logika UI: absen, validasi, filter, jam realtime
    ├── supabase.ts         # Klien Supabase & tipe data
    ├── utils.ts            # Util tanggal/jam & toast
    └── style.css           # Gaya tambahan (aksen warna card, responsif)
```

## Cara Menjalankan

### 1. Siapkan Supabase

1. Buat project baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, jalankan seluruh isi `supabase/schema.sql` (membuat tabel, data awal, index, dan kebijakan RLS).
3. Jalankan juga perintah `GRANT` berikut di SQL Editor (diperlukan pada project Supabase terbaru):

   ```sql
   GRANT USAGE ON SCHEMA public TO anon;
   GRANT SELECT, INSERT, UPDATE
     ON public.sites, public.employees, public.attendance
     TO anon;
   ```

4. Dari **Project Settings → API**, salin *Project URL* dan *anon/publishable key*.

> ⚠️ Gunakan hanya kunci `publishable`/`anon` di frontend. Kunci `secret`/`service_role` tidak boleh pernah diletakkan di kode browser.

### 2. Konfigurasi & jalankan

```bash
git clone https://github.com/<username>/absensi-os.git
cd absensi-os
npm install
cp .env.example .env    # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
npm run dev
```

Buka `http://localhost:5173`.

### 3. Build produksi

```bash
npm run build
```

Hasil build ada di folder `dist/` dan dapat dihosting statis di mana saja.

## Skema Database

```
sites (id, nama)
  ↓ 1:N
employees (id, employee_id, full_name, site_id)
  ↓ 1:N
attendance (id, employee_id, work_date, check_in, check_out)
             UNIQUE(employee_id, work_date)
```

## Lisensi

MIT

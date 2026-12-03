# Website Reservasi Kebun Refugia

Website reservasi sederhana untuk tiket masuk dan paket wisata. Frontend di-host di GitHub Pages, database dan autentikasi menggunakan Supabase.

## Isi folder
- `index.html` — halaman publik dan formulir reservasi
- `style.css` — desain responsif
- `script.js` — logika formulir dan koneksi database
- `admin.html` — halaman login dan dashboard admin
- `admin.js` — logika admin
- `config.js` — konfigurasi URL dan anon key Supabase
- `supabase.sql` — struktur tabel, RLS, dan bucket bukti pembayaran

## 1. Buat project Supabase
1. Buka https://supabase.com/ lalu buat akun dan project baru.
2. Pilih password database yang kuat dan simpan secara pribadi.
3. Buka SQL Editor > New query.
4. Salin seluruh isi `supabase.sql`, lalu klik Run.
5. Buka Project Settings > API (atau Connect/API Keys pada tampilan baru).
6. Salin Project URL dan anon/public key (bukan `service_role` atau secret key).

## 2. Atur konfigurasi
Buka `config.js`, ganti:
- `https://YOUR-PROJECT.supabase.co` dengan Project URL.
- `YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY` dengan anon/publishable key.

Sesuaikan harga `ticketPrice` dan `packagePrice` dengan harga resmi Kebun Refugia.

Anon/publishable key memang digunakan pada frontend. Keamanan data harus dijaga oleh Row Level Security (RLS) yang dibuat di SQL. Jangan pernah menaruh service_role/secret key di file frontend atau GitHub.

## 3. Buat akun admin
1. Di Supabase buka Authentication > Users.
2. Tambahkan user admin dengan email dan password yang kuat.
3. Salin UUID user yang baru dibuat.
4. Kembali ke SQL Editor dan jalankan:
   `insert into public.admin_users (user_id) values ('UUID_DI_SINI');`
   Ganti `UUID_DI_SINI` dengan UUID asli, tanpa menghapus tanda petik.
5. Buka `admin.html` untuk login. Jangan membuat fitur pendaftaran admin publik.

## 4. Uji lokal
Cara paling mudah: buka folder dengan Visual Studio Code lalu pasang ekstensi Live Server. Klik kanan `index.html` > Open with Live Server.
Atau unggah ke GitHub terlebih dahulu dan uji setelah Pages aktif.

## 5. Upload ke GitHub
1. Login ke https://github.com/
2. Klik New repository, beri nama `reservasi-kebun-refugia`, pilih Public, lalu Create repository.
3. Upload seluruh file dari folder ini (bukan folder luarnya) ke repository.
4. Commit changes.

## 6. Aktifkan GitHub Pages
1. Repository > Settings > Pages.
2. Pada Build and deployment pilih Deploy from a branch.
3. Branch `main`, folder `/ (root)`, klik Save.
4. Tunggu proses deployment. Alamatnya biasanya:
   `https://USERNAME.github.io/reservasi-kebun-refugia/`
5. Halaman admin ada di:
   `https://USERNAME.github.io/reservasi-kebun-refugia/admin.html`

## 7. Pengaturan penting Supabase
Di Authentication > URL Configuration, tambahkan URL GitHub Pages ke Site URL / Redirect URLs bila diperlukan. Contoh:
`https://USERNAME.github.io/reservasi-kebun-refugia/`

## Catatan sebelum digunakan sungguhan
- Harga tiket dan paket di kode adalah CONTOH. Konfirmasi harga, fasilitas paket, rekening pembayaran, jam buka, alamat, dan kontak resmi ke pengelola.
- Versi ini belum membatasi kuota, belum mengirim notifikasi otomatis, dan belum membuat tiket QR/PDF.
- Pengunjung menerima kode reservasi saat pengajuan. Pada MVP ini pengunjung tidak memiliki halaman untuk mengecek status sendiri; admin menghubungi pengunjung melalui nomor yang diisi.
- Bukti transfer disimpan di bucket privat. Pengunjung dapat mengunggah bukti saat mengirim reservasi. Hanya admin terdaftar yang dapat melihatnya melalui dashboard.
- Kebijakan upload bukti pada versi awal mengizinkan unggahan anonim ke bucket privat dengan batas 3 MB dan tipe gambar yang dibatasi. Untuk penggunaan publik berskala besar, tambahkan validasi server-side/Edge Function, rate limit/CAPTCHA, dan aturan anti-spam.
- Karena tidak ada login pengunjung, jangan menyimpan data pribadi yang tidak diperlukan. Batasi akses admin dan gunakan password unik.
- GitHub Pages hanya hosting frontend statis. Supabase menyediakan database, autentikasi, dan storage.

# Task 35 — Melengkapi pengaturan profil akun

**Tujuan:** Memudahkan pembaca mengelola informasi profilnya sendiri.

**Prasyarat:** Task 22 — Profil dan dashboard pengguna.

**Pekerjaan:**
- Tampilkan dan izinkan pemilik akun memperbarui nama, bio, serta foto profil melalui tautan gambar.
- Tampilkan email login sebagai informasi baca-saja sampai alur verifikasi email tersedia.
- Pisahkan status sukses dan error pada formulir profil.

**Kriteria penerimaan:**
- Endpoint profil hanya memperbarui akun dari sesi aktif.
- Data profil tersimpan melalui API dan PostgreSQL.
- Formulir memberikan umpan balik sukses/error dan nyaman digunakan di layar kecil.

**Hasil:** Halaman `/profile` kini memiliki kartu pengaturan profil, pratinjau gambar, penghitung karakter bio, email baca-saja, dan status hasil penyimpanan.

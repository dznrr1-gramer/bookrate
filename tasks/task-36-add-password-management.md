# Task 36 — Menambahkan pengelolaan kata sandi

**Tujuan:** Memungkinkan pemilik akun mengganti kata sandi dengan aman.

**Prasyarat:** Task 15 — Autentikasi.

**Pekerjaan:**
- Tambahkan validasi kata sandi saat ini dan kata sandi baru minimal 12 karakter.
- Tambahkan endpoint perubahan kata sandi yang memverifikasi pemilik sesi dan hash kata sandi baru.
- Cabut sesi lain secara atomik sambil mempertahankan sesi yang sedang digunakan.
- Sediakan formulir perubahan kata sandi terpisah dari profil.

**Kriteria penerimaan:**
- Kata sandi saat ini yang salah tidak mengubah akun atau sesi.
- Kata sandi baru tidak pernah disimpan sebagai teks biasa.
- Perubahan kata sandi membatalkan sesi lain dan memberi umpan balik yang jelas.

**Hasil:** Endpoint `PATCH /auth/password` terautentikasi, transaksi pembaruan hash dan pencabutan sesi, formulir keamanan akun, serta test validator/service/API client telah ditambahkan.

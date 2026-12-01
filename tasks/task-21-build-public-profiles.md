# Task 21 — Membangun profil publik

**Tujuan:** Menampilkan profil dan aktivitas pengguna yang memang ditetapkan publik.

**Prasyarat:** Task 15–17.

**Pekerjaan:**
- Buat halaman profil publik dengan nama, avatar, bio, serta review/aktivitas yang diizinkan.
- Tentukan dan patuhi aturan privasi data; jangan tampilkan email atau informasi autentikasi.
- Berikan state profil tidak ditemukan atau tidak tersedia.

**Kriteria penerimaan:**
- Data privat tidak dikembalikan ke client atau dirender.
- Profil publik dapat dibuka Guest.
- Informasi aktivitas konsisten dengan policy privasi produk.

**Verifikasi:** Uji respons/HTML untuk memastikan field privat tidak bocor.

## Status implementasi

- API publik `GET /api/v1/users/:id` menampilkan nama, avatar, bio, waktu bergabung, jumlah review, serta review publik terpaginasikan. Query hanya memilih field publik; email, role, kredensial, favorit, dan reading list tidak disertakan.
- Halaman `/readers/:id` menampilkan profil, daftar review publik, tautan ke buku, navigasi pagination, serta state loading, error, dan profil tidak ditemukan. Route menggunakan Suspense untuk menangani `params` dan `searchParams` Next.js.
- Nama pembaca pada review homepage dan detail buku tertaut ke profil publik.
- Verifikasi API: test repository/service dan validasi route lulus; typecheck serta lint API lulus.
- Verifikasi web: test profil/API client lulus; typecheck dan lint web lulus.
- Uji API lokal sebagai Guest mengembalikan profil Raka Pembaca beserta dua review tanpa field privat.
- Uji browser lokal menampilkan profil Raka Pembaca, bio, dan kedua review dengan tautan ke detail buku.

**Status: Selesai.**

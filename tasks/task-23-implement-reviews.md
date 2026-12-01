# Task 23 — Mengimplementasikan rating dan review

**Tujuan:** Memungkinkan User membuat dan mengelola satu review per buku.

**Prasyarat:** Task 14–16 dan Task 20.

**Pekerjaan:**
- Implementasikan create, update, dan delete review berisi rating 1–5 dan teks.
- Batasi perubahan/penghapusan pada pemilik review atau admin sesuai policy.
- Buat sorting terbaru, rating, dan like serta paginasi untuk review.

**Kriteria penerimaan:**
- Satu user tidak dapat memiliki review ganda pada buku yang sama.
- Semua mutation memvalidasi input dan memeriksa izin di server.
- Review tampil pada detail buku dan profil dengan escaping konten.

**Verifikasi:** Uji CRUD, duplikasi, rating di luar rentang, unauthorized, dan akses lintas pemilik.

## Status implementasi

- API menyediakan create, update, delete, serta pengambilan review milik user aktif.
- Create/update/delete tervalidasi oleh Zod untuk rating 1–5 dan panjang konten.
- Duplikasi review pada pasangan user/buku ditangani sebagai konflik dan dibatasi oleh unique constraint database.
- Review dan rating disimpan melalui Prisma ke PostgreSQL; endpoint create/update/delete hanya dapat digunakan dengan session login.
- Update/delete memeriksa pemilik review atau role admin di server.
- Detail buku menampilkan sorting terbaru/rating/like, pagination, serta form create/update/delete untuk user login.
- Konten review dirender sebagai teks React sehingga karakter konten tidak dieksekusi sebagai HTML.
- Verifikasi terfokus: 13 test API/web lulus dan typecheck monorepo lulus.
- Web dan API lokal diverifikasi merespons 200; halaman detail review dapat dibuka di browser lokal.

**Status: Selesai.**

# Task 25 — Mengimplementasikan like review

**Tujuan:** Memungkinkan User menyukai atau membatalkan suka pada review.

**Prasyarat:** Task 16 dan 23.

**Pekerjaan:**
- Implementasikan like/unlike dengan relasi unik user-review.
- Tampilkan status like pengguna aktif dan jumlah like.
- Terapkan otorisasi dan update yang tahan terhadap request berulang.

**Kriteria penerimaan:**
- User tidak dapat membuat like duplikat.
- Unlike hanya menghapus like milik user aktif.
- Sorting berdasarkan like menggunakan jumlah yang konsisten.

**Verifikasi:** Uji like/unlike berulang, concurrent duplicate, Guest, dan dua user berbeda.

## Status implementasi

- API `PUT`/`DELETE /reviews/:id/likes` memerlukan sesi aktif; like menggunakan `createMany(skipDuplicates)` agar request berulang/bersamaan tidak menggandakan relasi, sedangkan unlike menghapus hanya pasangan user-review aktif.
- Endpoint status like menerima kumpulan ID review terbatas dan mengembalikan hanya like milik user aktif. Halaman detail menampilkan status aktif dan jumlah like; Guest tidak dapat mengubah state.
- Sorting review berdasarkan jumlah like tetap memakai agregat relasi like di database.
- Verifikasi mencakup duplicate create serentak, dua user berbeda, unlike berulang, status per user, review tidak ditemukan, Guest ditolak, serta test client/API.

**Status: Selesai.**

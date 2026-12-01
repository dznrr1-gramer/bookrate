# Task 27 — Mengimplementasikan buku favorit

**Tujuan:** Memungkinkan User menyimpan dan menghapus favorit.

**Prasyarat:** Task 14–16 dan Task 20.

**Pekerjaan:**
- Implementasikan add/remove favorite dengan aksi toggle yang aman.
- Tampilkan daftar favorit pada dashboard pengguna.
- Gunakan relasi unik user-buku dan state UI yang terhubung ke data server.

**Kriteria penerimaan:**
- Buku tidak dapat difavoritkan ganda oleh user yang sama.
- Hanya pemilik favorit yang dapat menghapusnya.
- Guest diminta login tanpa menyebabkan mutation.

**Verifikasi:** Uji add/remove berulang, akun berbeda, Guest, dan daftar kosong.

## Status implementasi

- API favorit memakai upsert pada pasangan user-buku dan penghapusan terbatas pada user aktif; daftar dan status favorit tersedia untuk dashboard serta halaman detail.
- Semua endpoint perubahan dilindungi autentikasi; Guest ditolak sebelum mutation.
- Verifikasi: test repository/service menguji add/remove berulang, buku tidak ditemukan, dan pasangan user-buku; test bootstrap menguji penolakan Guest. Suite API lengkap lulus.

**Status: Selesai.**

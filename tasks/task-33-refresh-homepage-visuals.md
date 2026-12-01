# Task 33 — Memperbarui tampilan beranda

**Tujuan:** Membuat beranda BookRate terasa lebih berwarna, modern, dan mengundang pembaca untuk mencari buku.

**Prasyarat:** Task 18.

**Pekerjaan:**
- Perbarui hero beranda dengan latar berwarna, aksen visual, dan ajakan pencarian yang lebih menonjol.
- Tulis ulang copy hero dengan bahasa Indonesia yang ramah dan menarik.
- Pastikan elemen visual tetap responsif dan teks mudah dibaca.

**Kriteria penerimaan:**
- Pengunjung langsung memahami manfaat BookRate dan cara mencari buku.
- Form pencarian tetap menuju katalog dengan kata kunci yang dimasukkan.
- Tampilan tetap berfungsi pada layar kecil dan besar.

## Catatan hasil pengerjaan

- Hero beranda kini memakai gradasi warna hangat, label aksen, panel pencarian yang lebih menonjol, serta ikon ajakan.
- Copy diperbarui menjadi lebih dekat dengan pembaca dan menekankan pengalaman menemukan serta membagikan cerita.
- Rak beranda mengambil buku dari API PostgreSQL. Sampul yang tersimpan di data buku kini ditampilkan; buku tanpa gambar mendapat ilustrasi fallback berwarna sesuai genre/kategori.
- Verifikasi data lokal: 5 buku tersedia; 2 memiliki ulasan dan muncul pada rak populer serta rating tertinggi. Buku tanpa ulasan tidak diberi rating buatan.
- Verifikasi: test web, lint, typecheck, dan production build berhasil.

**Status: Selesai.**

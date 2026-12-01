# Task 32 — Menghubungkan pencarian dengan Open Library

**Tujuan:** Saat pembaca mencari judul, penulis, atau ISBN di katalog, tampilkan juga hasil dari Open Library melalui API BookRate.

**Prasyarat:** Task 19, Task 30, dan Task API-02.

**Pekerjaan:**
- Gunakan endpoint pencarian Open Library di API BookRate dari halaman katalog.
- Jalankan pencarian eksternal otomatis berdasarkan kata kunci katalog.
- Jaga hasil pencarian lokal dan eksternal tetap terpisah; impor tetap memerlukan aksi pengguna.
- Abaikan respons usang bila pencarian baru dimulai atau halaman ditinggalkan.
- Tampilkan status memuat, hasil kosong, dan kegagalan dengan jelas.

**Kriteria penerimaan:**
- Kata kunci dari URL pencarian katalog otomatis dikirim ke endpoint API BookRate.
- Request browser hanya menuju API BookRate, bukan langsung ke Open Library.
- Kegagalan layanan eksternal tidak menghilangkan hasil katalog lokal.
- Hasil eksternal tidak disimpan ke katalog sampai pengguna memilih impor.

## Catatan hasil pengerjaan

- Halaman katalog otomatis meminta halaman pertama hasil Open Library untuk kata kunci pencarian yang dikirim melalui parameter `search` atau `q`.
- Request dapat dibatalkan agar hasil lama tidak menimpa pencarian terbaru; pencarian lanjutan dan impor tetap tersedia.
- Verifikasi terkait: 17 test API Open Library dan wiring endpoint lulus; test web, lint, typecheck, dan build juga berhasil.

**Status: Selesai.**

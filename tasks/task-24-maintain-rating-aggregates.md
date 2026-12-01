# Task 24 — Menjaga agregat rating

**Tujuan:** Menampilkan rata-rata rating dan jumlah review yang akurat.

**Prasyarat:** Task 23.

**Pekerjaan:**
- Tentukan strategi agregasi berdasarkan source of truth Review.
- Perbarui pembacaan rating di katalog/detail saat review dibuat, diedit, atau dihapus.
- Jika menyimpan nilai agregat terdenormalisasi, jaga konsistensi melalui transaksi/strategi yang terdokumentasi.

**Kriteria penerimaan:**
- Agregat sesuai perhitungan rating aktif pada seluruh buku.
- Buku tanpa rating memiliki tampilan yang jelas dan bukan rata-rata palsu.
- Edit/hapus review memperbarui nilai yang terlihat.

**Verifikasi:** Uji nilai awal, create, update, delete, serta beberapa operasi berdekatan terhadap hasil agregat.

## Status implementasi

- Review menjadi source of truth; agregat dihitung langsung oleh query database dan tidak disimpan terdenormalisasi, sehingga tidak ada nilai agregat terpisah yang perlu disinkronkan.
- Katalog dan detail buku membaca rata-rata serta jumlah dari review aktif. Buku tanpa review mengembalikan rating `null` dan jumlah `0`.
- Detail buku menampilkan “Belum ada rating” untuk buku tanpa review; kartu katalog tidak merender rating palsu.
- Uji repository mencakup kondisi awal, dua review yang dibuat berdekatan, perubahan rating, dan penghapusan; hasil agregat mengikuti data review aktif.

**Status: Selesai.**

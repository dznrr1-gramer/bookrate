# Task API-02 — Memperluas pencarian buku eksternal

**Tujuan:** Memungkinkan pembaca menemukan lebih banyak buku melalui API katalog eksternal dan menelusuri hasil pencarian secara bertahap dari katalog BookRate.

**Prasyarat:** Task API-01 dan Task 30.

**Pekerjaan:**
- Perluas endpoint pencarian eksternal yang sudah ada agar mendukung pagination provider, dengan jumlah hasil per halaman yang dibatasi dan tervalidasi di API.
- Pertahankan Google Books sebagai provider awal; implementasi pencarian hanya berjalan di server dan API key tidak boleh dikirim ke browser.
- Kembalikan metadata pagination yang cukup agar klien mengetahui jumlah hasil dan apakah halaman berikutnya tersedia.
- Tambahkan aksi “Muat lebih banyak buku” pada bagian pencarian eksternal katalog. Gabungkan hasil tambahan tanpa menampilkan entri ganda.
- Pertahankan pemisahan antara katalog lokal dan hasil eksternal. Buku eksternal baru masuk ke katalog lokal hanya setelah pengguna memilih aksi impor yang sudah tersedia.
- Tetap dukung pencarian judul, nama penulis, ISBN, dan query bebas yang diterima provider; validasi panjang query dan nomor halaman.
- Tangani hasil kosong, kegagalan provider, dan kegagalan memuat halaman lanjutan tanpa menghilangkan hasil sebelumnya atau mengganggu katalog lokal.

**Kriteria penerimaan:**
- Pengguna dapat mencari buku eksternal dengan query yang diinginkan melalui UI katalog.
- Hasil awal dan halaman lanjutan berasal dari endpoint API server, bukan request langsung dari browser ke provider.
- Pengguna dapat memuat hasil berikutnya sampai provider tidak lagi menyediakan hasil.
- Pagination menolak nomor halaman tidak valid dan tidak meminta halaman lanjutan saat hasil sudah habis.
- Hasil pencarian eksternal tetap terpisah dari katalog lokal sampai diimpor.
- Kegagalan provider atau halaman lanjutan ditampilkan dengan jelas; hasil yang telah dimuat tetap tersedia.
- Secret provider tidak terekspos di respons, bundle frontend, atau log.

**Verifikasi:** Uji schema query, pemetaan response provider beserta total hasil, offset halaman, halaman kosong/terakhir, validasi batas halaman, dan deduplikasi hasil. Uji API client serta UI untuk pencarian awal, memuat halaman lanjutan, kegagalan provider, dan katalog lokal yang tetap tersedia. Jalankan lint, typecheck, test, dan build workspace API/web serta validator.

**Status:** Selesai.

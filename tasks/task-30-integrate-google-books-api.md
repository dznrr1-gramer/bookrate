# Task 30 — Mengintegrasikan Google Books API

**Tujuan:** Memungkinkan pengguna menemukan buku melalui Google Books API dan mengimpor metadata buku terpilih ke katalog PostgreSQL BookRate.

**Prasyarat:** Task 07, 10–14, 17, 19–20, 23–24, dan 26–27.

**Pekerjaan:**
- Buat service server-side untuk mencari Google Books API; jangan memanggil provider langsung dari browser.
- Tampilkan hasil eksternal secara terpisah dari katalog lokal dan sediakan aksi eksplisit untuk mengimpor buku yang dipilih.
- Petakan metadata provider yang tersedia ke model Book; simpan Google Books volume ID sebagai identifier unik opsional.
- Cegah impor ganda berdasarkan volume ID dan ISBN bila tersedia. Jika buku lokal dengan ISBN yang sama sudah ada, gunakan entri lokal tersebut tanpa menimpa data editorial atau relasi komunitasnya.
- Tangani field yang tidak tersedia, timeout, rate limit, respons invalid, dan kegagalan provider dengan validasi serta status UI yang jelas. Katalog lokal tetap dapat digunakan saat provider gagal.
- Dokumentasikan konfigurasi API key bila digunakan melalui environment variable; jangan mengekspos atau menyimpan secret di repository.

**Kriteria penerimaan:**
- Pengguna dapat mencari buku eksternal, melihat hasil yang relevan, dan mengimpor pilihan ke PostgreSQL.
- Buku impor menjadi entri lokal yang dapat digunakan untuk detail, review, rating, favorit, dan reading list.
- Permintaan impor berulang tidak membuat duplikat dan tidak merusak data atau relasi pada buku lokal yang sudah ada.
- Kegagalan API eksternal tidak menyebabkan katalog lokal gagal dimuat dan ditampilkan kepada pengguna secara jelas.
- Tidak ada credential atau secret yang terekspos di client maupun repository.

**Verifikasi:** Uji pemetaan metadata lengkap/minimal, hasil kosong, error dan rate limit provider, impor sukses, impor berulang, konflik ISBN, serta penggunaan katalog lokal saat provider tidak tersedia.

## Status implementasi

- API server mencari Google Books dan memetakan metadata yang tersedia; key opsional hanya digunakan server-side. Endpoint impor memerlukan sesi aktif dan membuat entri lokal beserta relasi penulis/penerbit.
- Hasil eksternal memiliki bagian dan aksi impor tersendiri pada katalog. Error pencarian/impor ditampilkan terpisah sehingga katalog lokal tetap dapat dimuat.
- Impor memakai volume ID dan ISBN untuk deduplikasi; konflik unik akibat request bersamaan mengambil ulang entri lokal, sedangkan buku lokal ber-ISBN sama tidak ditimpa.
- Verifikasi: test provider mencakup metadata lengkap/minimal, hasil kosong, respons invalid, timeout, rate limit, dan key tidak muncul di hasil; test service/repository mencakup impor, pengulangan, konflik ISBN, dan transaksi persistensi. Test bootstrap memeriksa validasi pencarian dan penolakan Guest pada impor.

**Status: Selesai.**

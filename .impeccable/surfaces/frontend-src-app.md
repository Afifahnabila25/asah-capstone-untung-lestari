---
version: 1
slug: "frontend-src-app"
primary_target: "frontend/src/app"
related_targets: []
---

# Surface: aplikasi kerja UD Untung Lestari (frontend/)

Mode: Operate. Build path: code-led (tanpa image generation).
Cakupan putaran ini: token desain, komponen dasar, Login, Dashboard (Beranda), Pembelian Gabah (daftar + form nota tunggal/gabungan + layar sukses). Halaman lain menyusul di dunia yang sama.
Audiens & tugas: pekerja dan pemilik, ponsel di lokasi usaha, mencatat pembelian cepat dan membaca stok/ringkasan sekali lihat.
Konstrain: kontrak API v0.2 (field & endpoint tidak diubah), mock dulu; tidak boleh ada halaman terpotong atau perlu geser horizontal di ponsel; teks besar & kontras tinggi; langkah sesedikit mungkin; jangan terasa seperti bank/startup; jangan terlalu banyak angka sekaligus.
Patokan kerapian: BukuWarung, Linear/Stripe Dashboard, GoBiz merchant.

## Direction contract

THESIS: Aplikasi pembukuan UMKM yang biasa, dikerjakan setepat Linear/Stripe: pita header teal memegang konteks hari ini, sisanya putih tenang dan selalu satu ketukan dari "Catat". Menolak dashboard penuh kartu seragam + grafik dekoratif, dan menolak kostum rustic/alat tulis.

OWN-WORLD: Dasar #F6F7F9, permukaan putih, tinta #111827, teks sekunder #4B5563, garis #E5E7EB, aksen teal #0B6E5A (tekan #085646, tint #E4F2EE; digelapkan dari #0E7C66 agar teks sekunder #D2EDE6 di pita teal ≥4.5:1 untuk luar ruangan). Bahaya #B42318, peringatan #B54708. DATA SIMULASI ungu #5B3FD1 di #F1EEFC. Inter, angka tabular, dasar 16px; radius 12 (kontrol 10); bayangan 0 1px 2px + 0 1px 3px tinta 6%. Bahasa komponen: pita header teal dengan kartu ringkasan menumpang di tepinya, daftar baris (bukan tabel) di ponsel, tombol utama penuh lebar menempel di bawah, segmented control periode, bottom nav 5 slot / sidebar putih di desktop, ikon lucide satu ketebalan.

STORY: Pekerja membuka aplikasi → langsung melihat stok beras dan ringkasan periode → mengetuk "Catat Pembelian" → mengisi tanggal, pengepul, berat, harga (atau beberapa pengepul) dengan total perkiraan yang ikut berubah → Simpan → melihat nota tersimpan beserta lot yang terbentuk. Pemilik mengganti periode untuk membandingkan.

FIRST VIEWPORT: Ponsel 390px: pita teal (sapaan + "UD Untung Lestari" + periode) setinggi ±132px; grid 2×2 ringkasan menumpang 32px ke dalam pita (Stok beras, Gabah dibeli, Beras hasil, Penjualan); baris "Sedang diproses" (lot aktif, kloter berjalan); "Catatan terbaru" berupa daftar; tombol teal "+ Catat Pembelian" menempel di atas bottom nav. Desktop 1280px: sidebar putih 248px kiri, pita teal di atas area konten, ringkasan 4 kolom, catatan terbaru + sedang diproses berdampingan.

FORM: kanon kategori (standing exit, dipilih pengguna di putaran re-roll safer 1), dieksekusi penuh terhadap BukuWarung, Linear/Stripe, GoBiz. seed:8efe0a8476cadc3f. Interaksi khas: lembar "Catat" (bottom sheet aksi cepat) dari tombol + dan footer total perkiraan yang hidup pada form; gerak: lembar naik 220ms ease-out-expo, nol saat prefers-reduced-motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

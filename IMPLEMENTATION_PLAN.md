# Implementation plan

Kerjakan berurutan, checkpoint persetujuan setiap milestone. Deadline internal 18 Des 2026 dan resmi 20 Des 2026 23:59 WIB berdasarkan konteks proyek; verifikasi jika berubah. Prioritaskan akurasi dan keamanan daripada polish tambahan.

| Milestone | Output | Acceptance criteria |
|---|---|---|
| M0 Readiness | Inspeksi workspace, Node/npm/Git, izin AI, keputusan scope | Tidak ada perubahan sebelum izin; blocker tercatat |
| M1 Bootstrap | Next.js TS, Tailwind, Recharts, Lucide, TanStack Query, struktur folder, lint/test scripts | npm install, lint, typecheck, build lulus |
| M2 UI mock | Lima tab, komponen bersama, fixture fiktif, filter, responsive layout | Semua tab berfungsi, filter mengubah mock, 360/768/1024/1440 px tanpa overflow halaman, loading/error/empty |
| M3 Data architecture | Metadata schema, SQL proposal, definisi KPI dan unit test | Grain/FK diverifikasi, weighted metrics, fanout dan provenance diuji; tidak ada DDL tanpa izin |
| M4 Live API | Server connection read-only, endpoints, auth, query hooks | Tidak ada secret client, filter valid, refresh bekerja, akses tidak sah ditolak; jika auth belum siap tetap mock |
| M5 Validation | Rekonsiliasi 20 transaksi, edge cases, bukti | Selisih nilai/berat sesuai sumber dan presisi; semua mismatch dijelaskan, periode kosong aman |
| M6 Deployment | Repo privat, Vercel, patch iframe untuk FS, README | Build production, smoke test, auth/resize/mobile, tidak ada data primer publik |

## Uji minimum
Fixture: nota gabungan multi-lot, satu lot dipakai beberapa kloter, kloter multi-lot, kloter tanpa hasil, denominator nol, nilai kosong, periode kosong, tanggal batas, stok awal sebelum periode, stok negatif, penjualan tanpa pabrik tercatat, data sintetis dan unknown. Uji agregasi bulanan terhadap total periode. Uji perubahan transaksi melalui aplikasi existing dengan izin tim atau database test; jangan membuat transaksi palsu di produksi. Bandingkan dashboard dengan SQL independen dan 20 transaksi sampel sesuai Project Plan, catat expected/actual/delta/status/tanggal. Uji akses tanpa token, token expired, origin salah dan resize. Simpan bukti tanpa PII.

## Checkpoint report
Setiap milestone: tujuan, file berubah, perintah yang dijalankan, hasil aktual, screenshot mock bila perlu, keputusan/asumsi, blocker, langkah berikutnya. Jangan lanjut otomatis jika ada keputusan schema/auth atau perubahan scope. Dokumentasikan fitur yang belum selesai untuk Project Brief.

## Prioritas jika waktu terbatas
M1–M3 + UI lima tab terlebih dahulu; M4–M6 hanya setelah akses dan auth siap. Jangan mengganti live dengan mock tanpa label. Jangan menyatakan integrasi atau validasi selesai jika belum diuji. Hindari fitur export, animasi kompleks, AI tambahan, atau pengembangan sistem input.

# AGENTS.md — Pedoman Codex

Proyek: Dashboard UD Untung Lestari, tim A26-CS183. Bahasa UI dan dokumentasi: Indonesia. Kode TypeScript, komentar seperlunya. Baca PROJECT_SPEC.md, DASHBOARD_DESIGN.md, DATA_CONTRACT.md, IMPLEMENTATION_PLAN.md dan INTEGRATION_SECURITY.md sebelum mengubah kode.

- Kerjakan hanya milestone yang disetujui. Awali dengan inspeksi workspace, rencana file, asumsi dan risiko; jangan menimpa file existing tanpa alasan. Akhiri dengan daftar perubahan, perintah pengujian, hasil aktual dan blocker.
- Gunakan Next.js App Router, TypeScript strict, Tailwind, Recharts, Lucide, TanStack Query. Pilih versi stabil kompatibel dan lockfile npm; jangan menyalin versi repo utama tanpa verifikasi.
- Dashboard berdiri sendiri, read-only; jangan mengubah repository utama, schema produksi, data atau deployment tanpa persetujuan eksplisit. SQL disiapkan sebagai proposal, bukan dieksekusi otomatis.
- Pisahkan UI, domain metrics, query server, validasi input dan tipe response. Hindari `any`, duplikasi rumus, dekorasi komentar, data hardcoded di mode live. Mock harus berlabel dan terpisah.
- Jangan membaca atau mengirim kredensial, data primer, nama pemasok, catatan mentah atau token ke log/prompt/repo. `.env.local` diabaikan Git. Jangan memakai service role di browser.
- Jangan menonaktifkan autentikasi, RLS atau CSP demi demo. Jangan deploy data primer sebelum izin dan autentikasi tervalidasi. Jangan mengklaim pengujian yang belum dijalankan.
- Jika kontrak data belum terverifikasi, gunakan fixture fiktif dan catat blocker. Tidak boleh mengarang kolom atau mengasumsikan ID lintas tabel sama.
- Jalankan lint, typecheck, unit test dan build setelah perubahan yang relevan. Jangan menghapus test agar build lulus.
- Penggunaan AI untuk Capstone harus dikonfirmasi sesuai Kode Etik Asah/advisor sebelum implementasi. Jika belum, batasi pada perencanaan dan pembelajaran.

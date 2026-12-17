# Integrasi aplikasi utama

Dashboard dipasang sebagai iframe pada origin aplikasi utama `https://fe-capstone-three.vercel.app`; URL production dashboard `https://dashboard-ud-untung-lestari.vercel.app`.

## Pemasangan dan handshake

Gunakan contoh [`iframe-integration.tsx`](iframe-integration.tsx) di aplikasi utama. Tetapkan `dashboardOrigin` ke origin dashboard. Parent menerima `udul:ready`, memeriksa `event.origin` dan `event.source`, lalu membaca token `ul.token` dari `sessionStorage` dan mengirim `udul:session` bersama nonce. Jangan memakai target origin `*`. Pesan `udul:resize` menyesuaikan tinggi iframe.

Dashboard memeriksa origin parent, sumber window, nonce dan bentuk token. Token hanya tersimpan di memory dashboard. Request `/api/metadata` dan `/api/reports/{report}` mengirim `Authorization: Bearer <token>`.

## Validasi sesi dan error

Sebelum query database, server memvalidasi token melalui backend `GET https://capstoneasahbackend.vercel.app/api/v1/auth/me`. Respons sukses dengan `data.id` dan `data.username` valid memberi akses sesuai kebijakan aplikasi internal. Token hilang/tidak valid ditolak; kegagalan backend juga fail-closed. Kredensial database tidak dikirim ke browser.

Saat sesi berakhir parent mengirim `udul:logout`; dashboard menghapus token memory dan cache query. Respons API 401 juga membersihkan sesi/cache. Error ditampilkan di halaman dan pengguna dapat mencoba ulang.

Pengujian iframe production melalui sesi pengguna nyata belum dilakukan dalam audit dokumentasi ini.

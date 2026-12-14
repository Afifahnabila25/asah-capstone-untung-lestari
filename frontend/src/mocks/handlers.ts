import { delay, http, HttpResponse } from "msw";
import { db, dalamRentang, stokBeras } from "./db";
import type { BiayaInput, HasilProduksiInput, PabrikInput, RiwayatTransaksi, KloterDetail, KloterInput, LotDetail, PembelianInput, PengepulInput, PenjualanInput } from "@/types/contract";

const P = "*/api/v1";

const ok = <T,>(message: string, data: T, status = 200) => HttpResponse.json({ success: true, message, data }, { status });
const fail = (status: number, message: string, code: string, details: unknown = []) =>
  HttpResponse.json({ success: false, message, error: { code, details } }, { status });

const TOKEN = "contoh_token";
function authed(request: Request) {
  return request.headers.get("Authorization") === `Bearer ${TOKEN}`;
}
const unauth = () => fail(401, "Sesi berakhir. Silakan masuk lagi.", "UNAUTHORIZED");

const tunda = () => delay(250 + Math.random() * 450);

type Issue = { field: string; message: string };
const ringkas = ({ id, tanggal_mulai, status, total_berat_gabah, jumlah_lot }: KloterDetail) => ({
  id,
  tanggal_mulai,
  status,
  total_berat_gabah,
  jumlah_lot,
});
const urutKloter = (a: KloterDetail, b: KloterDetail) =>
  a.tanggal_mulai === b.tanggal_mulai ? b.id - a.id : b.tanggal_mulai.localeCompare(a.tanggal_mulai);

function catatStatus(l: LotDetail, status: string, tanggal: string) {
  if (l.riwayat.some((r) => r.status === status)) return;
  l.riwayat.push({ status, tanggal });
  l.status = status;
}

/** Validasi umum isian kloter (§15.2/§16.2). */
function cekKloter(body: KloterInput): Issue[] {
  const details: Issue[] = [];
  if (!body.tanggal_mulai) details.push({ field: "tanggal_mulai", message: "Tanggal mulai wajib diisi" });
  if (!Array.isArray(body.lots) || body.lots.length === 0) details.push({ field: "lots", message: "Pilih minimal satu lot" });
  const seen = new Set<number>();
  body.lots?.forEach((r, i) => {
    if (!db.lot.some((l) => l.id === r.lot_id)) details.push({ field: `lots.${i}.lot_id`, message: "Lot tidak ditemukan" });
    if (seen.has(r.lot_id)) details.push({ field: `lots.${i}.lot_id`, message: "Lot ini dipilih dua kali" });
    seen.add(r.lot_id);
    if (!(r.berat_digunakan > 0)) details.push({ field: `lots.${i}.berat_digunakan`, message: "Berat harus lebih dari 0" });
  });
  return details;
}

const ditolak = (message: string) => fail(409, message, "CONFLICT", null);
const kosong = () => ok("Data berhasil dihapus", null);

/** Validasi isian pengepul/pabrik (§12). */
function cekKontak(body: PengepulInput | PabrikInput): Issue[] {
  return body.nama?.trim() ? [] : [{ field: "nama", message: "Nama wajib diisi" }];
}

/** Validasi isian pembelian (§13.2). */
function cekPembelian(body: PembelianInput): Issue[] {
  const details: Issue[] = [];
  if (!body.tanggal) details.push({ field: "tanggal", message: "Tanggal wajib diisi" });
  if (!Array.isArray(body.pengepul) || body.pengepul.length === 0) details.push({ field: "pengepul", message: "Isi minimal satu pengepul" });
  body.pengepul?.forEach((row, i) => {
    if (!db.pengepul.some((p) => p.id === row.pengepul_id)) details.push({ field: `pengepul.${i}.pengepul_id`, message: "Pengepul tidak ditemukan" });
    if (!(row.berat_gabah > 0)) details.push({ field: `pengepul.${i}.berat_gabah`, message: "Berat harus lebih dari 0" });
    if (!(row.harga_per_kg > 0)) details.push({ field: `pengepul.${i}.harga_per_kg`, message: "Harga harus lebih dari 0" });
  });
  return details;
}

/** Menyimpan pembelian (baru atau pengganti) beserta lot-lotnya. */
function simpanPembelian(id: number, body: PembelianInput) {
  const lots = body.pengepul.map((r) => ({
    id: db.lotIdBerikut(),
    pengepul_id: r.pengepul_id,
    berat_gabah: r.berat_gabah,
    harga_per_kg: r.harga_per_kg,
    total_harga: Math.round(r.berat_gabah * r.harga_per_kg),
  }));
  const p = {
    id,
    tanggal: body.tanggal,
    tipe_nota: body.tipe_nota,
    total_berat_gabah: lots.reduce((s, l) => s + l.berat_gabah, 0),
    total_pembelian: lots.reduce((s, l) => s + l.total_harga, 0),
    lots,
    catatan: body.catatan,
  };
  for (const l of lots) {
    db.lot.push({
      id: l.id,
      pembelian_id: id,
      pengepul_id: l.pengepul_id,
      tanggal_masuk: body.tanggal,
      berat_awal: l.berat_gabah,
      berat_tersedia: l.berat_gabah,
      status: "diterima",
      riwayat: [{ status: "diterima", tanggal: body.tanggal }],
    });
  }
  return p;
}

/** §6.6: pembelian tidak boleh diubah/dihapus bila lot-nya sudah masuk kloter. */
function lotPembelianTerpakai(pembelianId: number) {
  return db.lot.some((l) => l.pembelian_id === pembelianId && l.berat_tersedia < l.berat_awal);
}

function hapusLotPembelian(pembelianId: number) {
  for (let i = db.lot.length - 1; i >= 0; i--) if (db.lot[i].pembelian_id === pembelianId) db.lot.splice(i, 1);
}

/** Setelah kloter diubah/dihapus: buang riwayat status yang tidak berlaku lagi, status = langkah terakhir. */
function rapikanStatusLot(lotIds: Iterable<number>) {
  for (const id of lotIds) {
    const l = db.lot.find((x) => x.id === id);
    if (!l) continue;
    const giling = db.kloterPenggilingan.filter((k) => k.lots.some((x) => x.lot_id === id));
    const berlaku: Record<string, boolean> = {
      diterima: true,
      pengeringan: db.kloterPengeringan.some((k) => k.lots.some((x) => x.lot_id === id)),
      penggilingan: giling.length > 0,
      selesai: giling.some((k) => db.hasil.some((h) => h.kloter_penggilingan_id === k.id)) && l.berat_tersedia === 0,
    };
    l.riwayat = l.riwayat.filter((r) => berlaku[r.status] ?? true);
    l.status = l.riwayat[l.riwayat.length - 1]?.status ?? "diterima";
  }
}

/** Kloter kering selesai bila semua lot-nya sudah masuk kloter giling. */
function rapikanStatusKering() {
  const digiling = new Set(db.kloterPenggilingan.flatMap((k) => k.lots.map((x) => x.lot_id)));
  for (const k of db.kloterPengeringan) k.status = k.lots.every((x) => digiling.has(x.lot_id)) ? "selesai" : "berlangsung";
}

/** PDF satu halaman yang valid, cukup untuk mencoba alur unduh (§23). */
function pdfSederhana(baris: string[]) {
  const esc = (t: string) => t.replace(/[\\()]/g, (c) => "\\" + c);
  const isi = ["BT", "/F1 14 Tf", "56 780 Td", "18 TL", ...baris.map((b) => `(${esc(b)}) '`), "ET"].join("\n");
  const obj = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${isi.length} >>\nstream\n${isi}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const off: number[] = [];
  obj.forEach((o, i) => {
    off.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${off.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new HttpResponse(out, { headers: { "Content-Type": "application/pdf" } });
}
const rp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
const kg = (n: number) => `${n.toLocaleString("id-ID")} kg`;

let hitungPenjelasan = 0;

// Model AI tiruan: angka dasar diambil dari response layanan AI asli (data sintetis).
const AI_DASAR = { model_version: "ridge_pengepul_harga-sintetis-v1", data_basis: "sintetis" };
const AI_PERINGATAN =
  "DATA SIMULASI: angka ini berasal dari data contoh buatan, bukan data usaha UD Untung Lestari. Pakai sebagai gambaran, bukan patokan pasti.";
const AI_PENGEPUL = [
  { pengepul: "Bu Sriyati", harga_tipikal: 7167, n_nota: 195, dasar: 0.6504 },
  { pengepul: "Bu Wartini", harga_tipikal: 7255, n_nota: 201, dasar: 0.6672 },
  { pengepul: "Pak Hartono", harga_tipikal: 7253, n_nota: 199, dasar: 0.6681 },
  { pengepul: "Pak Karnadi", harga_tipikal: 7150, n_nota: 233, dasar: 0.6567 },
  { pengepul: "Pak Rohmat", harga_tipikal: 7223, n_nota: 237, dasar: 0.6626 },
  { pengepul: "Pak Suyitno", harga_tipikal: 7266, n_nota: 211, dasar: 0.6724 },
  { pengepul: "Pak Tohari", harga_tipikal: 7313, n_nota: 213, dasar: 0.6816 },
  { pengepul: "Pak Widodo", harga_tipikal: 7201, n_nota: 203, dasar: 0.6697 },
];
const bulat = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;
/** Rendemen naik ±0,0000695 per rupiah di atas harga biasanya (dari selisih response asli). */
const rendemenAi = (p: (typeof AI_PENGEPUL)[number], harga: number) => bulat(p.dasar + 0.0000695 * (harga - p.harga_tipikal), 4);
const persenAi = (r: number) => `${(r * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
const catatanHarga = (h: number) =>
  h < 6700 || h > 7650
    ? `Harga ${rp(h)} jauh dari harga yang ada di data contoh (Rp6.700 sampai Rp7.650), jadi hasilnya kurang bisa dipercaya.`
    : null;
function cekHargaAi(h: unknown, field: string) {
  if (typeof h === "number" && h > 3000 && h < 15000) return null;
  return fail(422, "Isian tidak valid: harga beli harus antara Rp3.000 dan Rp15.000 per kg.", "VALIDATION_ERROR", [
    { field, message: "Harga beli harus antara Rp3.000 dan Rp15.000 per kg" },
  ]);
}

/** Meniru cold start layanan AI (info tim AI: 32–45 detik di Azure; di mock dipersingkat ~8 detik untuk panggilan pertama). */
let aiHidup = false;
async function tundaAi(ms: number) {
  if (!aiHidup) {
    aiHidup = true;
    await delay(8000);
  }
  await delay(ms);
}

export const handlers = [
  // §11 Auth
  http.post(`${P}/auth/login`, async ({ request }) => {
    await tunda();
    const body = (await request.json().catch(() => ({}))) as { username?: string; password?: string };
    const details = [];
    if (!body.username) details.push({ field: "username", message: "Nama pengguna wajib diisi" });
    if (!body.password) details.push({ field: "password", message: "Kata sandi wajib diisi" });
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);
    if (body.username !== "admin" || body.password !== "password")
      return fail(401, "Nama pengguna atau kata sandi salah", "INVALID_CREDENTIALS");
    return ok("Login berhasil", { user: { id: 1, username: "admin" }, access_token: TOKEN, token_type: "bearer" });
  }),
  http.post(`${P}/auth/logout`, async () => {
    await tunda();
    return ok("Logout berhasil", null);
  }),
  http.get(`${P}/auth/me`, async ({ request }) => {
    await delay(150);
    if (!authed(request)) return unauth();
    return ok("Data pengguna berhasil diambil", { id: 1, username: "admin" });
  }),

  // §12 Pengepul
  http.get(`${P}/pengepul`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    return ok("Data pengepul berhasil diambil", db.pengepul);
  }),
  http.post(`${P}/pengepul`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const body = (await request.json()) as PengepulInput;
    if (!body.nama?.trim()) return fail(422, "Data tidak valid", "VALIDATION_ERROR", [{ field: "nama", message: "Nama wajib diisi" }]);
    const baru = { id: Math.max(0, ...db.pengepul.map((p) => p.id)) + 1, ...body, nama: body.nama.trim(), status: "aktif" };
    db.pengepul.push(baru);
    return ok("Pengepul berhasil ditambahkan", baru, 201);
  }),
  http.get(`${P}/pengepul/:id`, async ({ request, params }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const p = db.pengepul.find((x) => x.id === Number(params.id));
    if (!p) return fail(404, "Pengepul tidak ditemukan", "NOT_FOUND", null);
    return ok("Detail pengepul berhasil diambil", p);
  }),
  http.put(`${P}/pengepul/:id`, async ({ request, params }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const p = db.pengepul.find((x) => x.id === Number(params.id));
    if (!p) return fail(404, "Pengepul tidak ditemukan", "NOT_FOUND", null);
    const body = (await request.json()) as PengepulInput;
    const details = cekKontak(body);
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);
    Object.assign(p, { nama: body.nama.trim(), alamat: body.alamat, no_telepon: body.no_telepon });
    return ok("Pengepul berhasil diperbarui", p);
  }),
  http.delete(`${P}/pengepul/:id`, async ({ request, params }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const i = db.pengepul.findIndex((x) => x.id === Number(params.id));
    if (i < 0) return fail(404, "Pengepul tidak ditemukan", "NOT_FOUND", null);
    if (db.lot.some((l) => l.pengepul_id === db.pengepul[i].id))
      return ditolak("Pengepul ini sudah tercatat di pembelian, jadi tidak bisa dihapus.");
    db.pengepul.splice(i, 1);
    return kosong();
  }),

  http.get(`${P}/pabrik`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    return ok("Data pabrik berhasil diambil", db.pabrik);
  }),
  http.post(`${P}/pabrik`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const body = (await request.json()) as PabrikInput;
    const details = cekKontak(body);
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);
    const baru = { id: Math.max(0, ...db.pabrik.map((p) => p.id)) + 1, nama: body.nama.trim(), alamat: body.alamat, no_telepon: body.no_telepon };
    db.pabrik.push(baru);
    return ok("Pabrik berhasil ditambahkan", baru, 201);
  }),
  http.get(`${P}/pabrik/:id`, async ({ request, params }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const p = db.pabrik.find((x) => x.id === Number(params.id));
    if (!p) return fail(404, "Pabrik tidak ditemukan", "NOT_FOUND", null);
    return ok("Detail pabrik berhasil diambil", p);
  }),
  http.put(`${P}/pabrik/:id`, async ({ request, params }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const p = db.pabrik.find((x) => x.id === Number(params.id));
    if (!p) return fail(404, "Pabrik tidak ditemukan", "NOT_FOUND", null);
    const body = (await request.json()) as PabrikInput;
    const details = cekKontak(body);
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);
    Object.assign(p, { nama: body.nama.trim(), alamat: body.alamat, no_telepon: body.no_telepon });
    return ok("Pabrik berhasil diperbarui", p);
  }),
  http.delete(`${P}/pabrik/:id`, async ({ request, params }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const i = db.pabrik.findIndex((x) => x.id === Number(params.id));
    if (i < 0) return fail(404, "Pabrik tidak ditemukan", "NOT_FOUND", null);
    if (db.penjualan.some((j) => j.pabrik_id === db.pabrik[i].id))
      return ditolak("Pabrik ini sudah tercatat di penjualan, jadi tidak bisa dihapus.");
    db.pabrik.splice(i, 1);
    return kosong();
  }),

  // §13 Pembelian
  http.get(`${P}/pembelian`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const list = [...db.pembelian]
      .sort((a, b) => (a.tanggal === b.tanggal ? b.id - a.id : b.tanggal.localeCompare(a.tanggal)))
      .map(({ id, tanggal, tipe_nota, total_berat_gabah, total_pembelian }) => ({ id, tanggal, tipe_nota, total_berat_gabah, total_pembelian }));
    return ok("Data pembelian berhasil diambil", list);
  }),
  http.get(`${P}/pembelian/:id`, async ({ request, params }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const p = db.pembelian.find((x) => x.id === Number(params.id));
    if (!p) return fail(404, "Pembelian tidak ditemukan", "NOT_FOUND", null);
    return ok("Detail pembelian berhasil diambil", p);
  }),
  http.post(`${P}/pembelian`, async ({ request }) => {
    await delay(700);
    if (!authed(request)) return unauth();
    const body = (await request.json()) as PembelianInput;
    const details = cekPembelian(body);
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);
    const baru = simpanPembelian(Math.max(0, ...db.pembelian.map((p) => p.id)) + 1, body);
    db.pembelian.push(baru);
    return ok("Pembelian berhasil dicatat", baru, 201);
  }),
  http.put(`${P}/pembelian/:id`, async ({ request, params }) => {
    await delay(700);
    if (!authed(request)) return unauth();
    const i = db.pembelian.findIndex((x) => x.id === Number(params.id));
    if (i < 0) return fail(404, "Pembelian tidak ditemukan", "NOT_FOUND", null);
    if (lotPembelianTerpakai(db.pembelian[i].id))
      return ditolak("Gabah dari nota ini sudah masuk pengeringan, jadi nota tidak bisa diubah.");
    const body = (await request.json()) as PembelianInput;
    const details = cekPembelian(body);
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);
    hapusLotPembelian(db.pembelian[i].id);
    db.pembelian[i] = simpanPembelian(db.pembelian[i].id, body);
    return ok("Pembelian berhasil diperbarui", db.pembelian[i]);
  }),
  http.delete(`${P}/pembelian/:id`, async ({ request, params }) => {
    await delay(500);
    if (!authed(request)) return unauth();
    const i = db.pembelian.findIndex((x) => x.id === Number(params.id));
    if (i < 0) return fail(404, "Pembelian tidak ditemukan", "NOT_FOUND", null);
    if (lotPembelianTerpakai(db.pembelian[i].id))
      return ditolak("Gabah dari nota ini sudah masuk pengeringan. Hapus atau ubah kloternya dulu.");
    hapusLotPembelian(db.pembelian[i].id);
    db.pembelian.splice(i, 1);
    return kosong();
  }),

  // §14 Lot
  http.get(`${P}/lot`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const list = [...db.lot]
      .sort((a, b) => (a.tanggal_masuk === b.tanggal_masuk ? b.id - a.id : b.tanggal_masuk.localeCompare(a.tanggal_masuk)))
      .map(({ id, pembelian_id, pengepul_id, tanggal_masuk, berat_awal, berat_tersedia, status }) => ({
        id,
        pembelian_id,
        pengepul_id,
        tanggal_masuk,
        berat_awal,
        berat_tersedia,
        status,
      }));
    return ok("Data lot berhasil diambil", list);
  }),
  http.get(`${P}/lot/:id`, async ({ request, params }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const l = db.lot.find((x) => x.id === Number(params.id));
    if (!l) return fail(404, "Lot tidak ditemukan", "NOT_FOUND", null);
    return ok("Detail lot berhasil diambil", l);
  }),
  // §22.2 Riwayat lot
  http.get(`${P}/riwayat/lot/:id`, async ({ request, params }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const l = db.lot.find((x) => x.id === Number(params.id));
    if (!l) return fail(404, "Lot tidak ditemukan", "NOT_FOUND", null);
    return ok("Riwayat lot berhasil diambil", { lot_id: l.id, riwayat: l.riwayat });
  }),

  // §15 Kloter pengeringan
  http.get(`${P}/kloter-pengeringan`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    return ok("Data kloter pengeringan berhasil diambil", [...db.kloterPengeringan].sort(urutKloter).map(ringkas));
  }),
  http.get(`${P}/kloter-pengeringan/:id`, async ({ request, params }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const k = db.kloterPengeringan.find((x) => x.id === Number(params.id));
    if (!k) return fail(404, "Kloter pengeringan tidak ditemukan", "NOT_FOUND", null);
    return ok("Detail kloter pengeringan berhasil diambil", k);
  }),
  http.post(`${P}/kloter-pengeringan`, async ({ request }) => {
    await delay(700);
    if (!authed(request)) return unauth();
    const body = (await request.json()) as KloterInput;
    const details = cekKloter(body);
    body.lots?.forEach((r, i) => {
      const l = db.lot.find((x) => x.id === r.lot_id);
      if (l && r.berat_digunakan > l.berat_tersedia)
        details.push({
          field: `lots.${i}.berat_digunakan`,
          message: `Melebihi berat tersedia (${l.berat_tersedia.toLocaleString("id-ID")} kg)`,
        });
    });
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);

    const lots = body.lots.map(({ lot_id, berat_digunakan }) => ({ lot_id, berat_digunakan }));
    const baru: KloterDetail = {
      id: Math.max(0, ...db.kloterPengeringan.map((k) => k.id)) + 1,
      tanggal_mulai: body.tanggal_mulai,
      status: "berlangsung",
      total_berat_gabah: lots.reduce((s, l) => s + l.berat_digunakan, 0),
      jumlah_lot: lots.length,
      lots,
      catatan: body.catatan,
    };
    db.kloterPengeringan.push(baru);
    for (const r of lots) {
      const l = db.lot.find((x) => x.id === r.lot_id)!;
      l.berat_tersedia -= r.berat_digunakan;
      catatStatus(l, "pengeringan", body.tanggal_mulai);
    }
    return ok("Kloter pengeringan berhasil dibuat", baru, 201);
  }),

  http.put(`${P}/kloter-pengeringan/:id`, async ({ request, params }) => {
    await delay(700);
    if (!authed(request)) return unauth();
    const k = db.kloterPengeringan.find((x) => x.id === Number(params.id));
    if (!k) return fail(404, "Kloter pengeringan tidak ditemukan", "NOT_FOUND", null);
    const digiling = new Set(db.kloterPenggilingan.flatMap((g) => g.lots.map((x) => x.lot_id)));
    if (k.lots.some((x) => digiling.has(x.lot_id))) return ditolak("Gabah dari kloter ini sudah digiling, jadi kloter tidak bisa diubah.");
    const body = (await request.json()) as KloterInput;
    const details = cekKloter(body);
    const lama = new Map(k.lots.map((x) => [x.lot_id, x.berat_digunakan]));
    body.lots?.forEach((r, i) => {
      const l = db.lot.find((x) => x.id === r.lot_id);
      const maks = l ? l.berat_tersedia + (lama.get(r.lot_id) ?? 0) : 0;
      if (l && r.berat_digunakan > maks)
        details.push({ field: `lots.${i}.berat_digunakan`, message: `Melebihi berat tersedia (${maks.toLocaleString("id-ID")} kg)` });
    });
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);
    for (const [id, b] of lama) db.lot.find((x) => x.id === id)!.berat_tersedia += b;
    k.lots = body.lots.map(({ lot_id, berat_digunakan }) => ({ lot_id, berat_digunakan }));
    Object.assign(k, {
      tanggal_mulai: body.tanggal_mulai,
      catatan: body.catatan,
      total_berat_gabah: k.lots.reduce((s, l) => s + l.berat_digunakan, 0),
      jumlah_lot: k.lots.length,
    });
    for (const r of k.lots) {
      const l = db.lot.find((x) => x.id === r.lot_id)!;
      l.berat_tersedia -= r.berat_digunakan;
      catatStatus(l, "pengeringan", body.tanggal_mulai);
    }
    rapikanStatusLot([...lama.keys(), ...k.lots.map((x) => x.lot_id)]);
    return ok("Kloter pengeringan berhasil diperbarui", k);
  }),
  http.delete(`${P}/kloter-pengeringan/:id`, async ({ request, params }) => {
    await delay(500);
    if (!authed(request)) return unauth();
    const i = db.kloterPengeringan.findIndex((x) => x.id === Number(params.id));
    if (i < 0) return fail(404, "Kloter pengeringan tidak ditemukan", "NOT_FOUND", null);
    const k = db.kloterPengeringan[i];
    const digiling = new Set(db.kloterPenggilingan.flatMap((g) => g.lots.map((x) => x.lot_id)));
    if (k.lots.some((x) => digiling.has(x.lot_id))) return ditolak("Gabah dari kloter ini sudah digiling. Hapus kloter penggilingannya dulu.");
    for (const r of k.lots) db.lot.find((x) => x.id === r.lot_id)!.berat_tersedia += r.berat_digunakan;
    db.kloterPengeringan.splice(i, 1);
    rapikanStatusLot(k.lots.map((x) => x.lot_id));
    return kosong();
  }),

  // §16 Kloter penggilingan
  http.get(`${P}/kloter-penggilingan`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    return ok("Data kloter penggilingan berhasil diambil", [...db.kloterPenggilingan].sort(urutKloter).map(ringkas));
  }),
  http.get(`${P}/kloter-penggilingan/:id`, async ({ request, params }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const k = db.kloterPenggilingan.find((x) => x.id === Number(params.id));
    if (!k) return fail(404, "Kloter penggilingan tidak ditemukan", "NOT_FOUND", null);
    return ok("Detail kloter penggilingan berhasil diambil", k);
  }),
  http.post(`${P}/kloter-penggilingan`, async ({ request }) => {
    await delay(700);
    if (!authed(request)) return unauth();
    const body = (await request.json()) as KloterInput;
    const details = cekKloter(body);
    // Asumsi mock: gabah yang digiling berasal dari kloter pengeringan yang masih berlangsung,
    // dan beratnya tidak lebih dari berat saat dikeringkan (gabah menyusut).
    const kering = db.kloterPengeringan.filter((k) => k.status === "berlangsung");
    body.lots?.forEach((r, i) => {
      const maks = kering.flatMap((k) => k.lots).filter((x) => x.lot_id === r.lot_id).reduce((s, x) => s + x.berat_digunakan, 0);
      if (maks === 0) details.push({ field: `lots.${i}.lot_id`, message: "Lot ini belum dikeringkan" });
      else if (r.berat_digunakan > maks)
        details.push({
          field: `lots.${i}.berat_digunakan`,
          message: `Melebihi berat saat dikeringkan (${maks.toLocaleString("id-ID")} kg)`,
        });
    });
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);

    const lots = body.lots.map(({ lot_id, berat_digunakan }) => ({ lot_id, berat_digunakan }));
    const baru: KloterDetail = {
      id: Math.max(0, ...db.kloterPenggilingan.map((k) => k.id)) + 1,
      tanggal_mulai: body.tanggal_mulai,
      status: "berlangsung",
      total_berat_gabah: lots.reduce((s, l) => s + l.berat_digunakan, 0),
      jumlah_lot: lots.length,
      lots,
      catatan: body.catatan,
    };
    db.kloterPenggilingan.push(baru);
    const ids = new Set(lots.map((l) => l.lot_id));
    for (const k of kering) if (k.lots.every((x) => ids.has(x.lot_id))) k.status = "selesai";
    for (const id of ids) catatStatus(db.lot.find((x) => x.id === id)!, "penggilingan", body.tanggal_mulai);
    return ok("Kloter penggilingan berhasil dibuat", ringkas(baru), 201);
  }),

  http.put(`${P}/kloter-penggilingan/:id`, async ({ request, params }) => {
    await delay(700);
    if (!authed(request)) return unauth();
    const k = db.kloterPenggilingan.find((x) => x.id === Number(params.id));
    if (!k) return fail(404, "Kloter penggilingan tidak ditemukan", "NOT_FOUND", null);
    if (db.hasil.some((h) => h.kloter_penggilingan_id === k.id))
      return ditolak("Kloter ini sudah punya catatan hasil beras. Hapus hasilnya dulu sebelum mengubah kloter.");
    const body = (await request.json()) as KloterInput;
    const details = cekKloter(body);
    // Asumsi mock: batas per lot = total berat lot itu di semua kloter pengeringan.
    body.lots?.forEach((r, i) => {
      const maks = db.kloterPengeringan.flatMap((x) => x.lots).filter((x) => x.lot_id === r.lot_id).reduce((s, x) => s + x.berat_digunakan, 0);
      if (maks === 0) details.push({ field: `lots.${i}.lot_id`, message: "Lot ini belum dikeringkan" });
      else if (r.berat_digunakan > maks)
        details.push({ field: `lots.${i}.berat_digunakan`, message: `Melebihi berat saat dikeringkan (${maks.toLocaleString("id-ID")} kg)` });
    });
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);
    const lamaIds = k.lots.map((x) => x.lot_id);
    k.lots = body.lots.map(({ lot_id, berat_digunakan }) => ({ lot_id, berat_digunakan }));
    Object.assign(k, {
      tanggal_mulai: body.tanggal_mulai,
      catatan: body.catatan,
      total_berat_gabah: k.lots.reduce((s, l) => s + l.berat_digunakan, 0),
      jumlah_lot: k.lots.length,
    });
    for (const r of k.lots) catatStatus(db.lot.find((x) => x.id === r.lot_id)!, "penggilingan", body.tanggal_mulai);
    rapikanStatusKering();
    rapikanStatusLot([...lamaIds, ...k.lots.map((x) => x.lot_id)]);
    return ok("Kloter penggilingan berhasil diperbarui", k);
  }),
  http.delete(`${P}/kloter-penggilingan/:id`, async ({ request, params }) => {
    await delay(500);
    if (!authed(request)) return unauth();
    const i = db.kloterPenggilingan.findIndex((x) => x.id === Number(params.id));
    if (i < 0) return fail(404, "Kloter penggilingan tidak ditemukan", "NOT_FOUND", null);
    const k = db.kloterPenggilingan[i];
    if (db.hasil.some((h) => h.kloter_penggilingan_id === k.id))
      return ditolak("Kloter ini sudah punya catatan hasil beras. Hapus hasilnya dulu.");
    db.kloterPenggilingan.splice(i, 1);
    rapikanStatusKering();
    rapikanStatusLot(k.lots.map((x) => x.lot_id));
    return kosong();
  }),

  // §17 Hasil produksi
  http.get(`${P}/hasil-produksi`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    return ok("Data hasil produksi berhasil diambil", [...db.hasil].sort((a, b) => b.tanggal_produksi.localeCompare(a.tanggal_produksi)));
  }),
  http.post(`${P}/hasil-produksi`, async ({ request }) => {
    await delay(700);
    if (!authed(request)) return unauth();
    const body = (await request.json()) as HasilProduksiInput;
    const details: Issue[] = [];
    const k = db.kloterPenggilingan.find((x) => x.id === body.kloter_penggilingan_id);
    if (!k) details.push({ field: "kloter_penggilingan_id", message: "Kloter penggilingan tidak ditemukan" });
    else if (db.hasil.some((h) => h.kloter_penggilingan_id === k.id))
      return fail(409, "Hasil kloter ini sudah pernah dicatat", "CONFLICT", null);
    if (!body.tanggal_produksi) details.push({ field: "tanggal_produksi", message: "Tanggal wajib diisi" });
    else if (k && body.tanggal_produksi < k.tanggal_mulai)
      details.push({ field: "tanggal_produksi", message: "Tanggal tidak boleh sebelum penggilingan dimulai" });
    if (!(body.berat_beras > 0)) details.push({ field: "berat_beras", message: "Berat beras harus lebih dari 0" });
    else if (k && body.berat_beras > k.total_berat_gabah)
      details.push({ field: "berat_beras", message: "Berat beras tidak mungkin melebihi berat gabah yang digiling" });
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);

    const baru = {
      id: Math.max(0, ...db.hasil.map((h) => h.id)) + 1,
      kloter_penggilingan_id: k!.id,
      tanggal_produksi: body.tanggal_produksi,
      berat_beras: body.berat_beras,
      catatan: body.catatan,
    };
    db.hasil.push(baru);
    k!.status = "selesai";
    for (const r of k!.lots) {
      const l = db.lot.find((x) => x.id === r.lot_id)!;
      const masihDiproses = [...db.kloterPengeringan, ...db.kloterPenggilingan].some(
        (x) => x.status === "berlangsung" && x.lots.some((y) => y.lot_id === l.id),
      );
      if (l.berat_tersedia === 0 && !masihDiproses) catatStatus(l, "selesai", body.tanggal_produksi);
    }
    return ok("Hasil produksi berhasil dicatat", { ...baru, stok_bertambah: baru.berat_beras }, 201);
  }),

  http.put(`${P}/hasil-produksi/:id`, async ({ request, params }) => {
    await delay(700);
    if (!authed(request)) return unauth();
    const h = db.hasil.find((x) => x.id === Number(params.id));
    if (!h) return fail(404, "Hasil produksi tidak ditemukan", "NOT_FOUND", null);
    const body = (await request.json()) as HasilProduksiInput;
    const k = db.kloterPenggilingan.find((x) => x.id === h.kloter_penggilingan_id)!;
    const details: Issue[] = [];
    if (!body.tanggal_produksi) details.push({ field: "tanggal_produksi", message: "Tanggal wajib diisi" });
    else if (body.tanggal_produksi < k.tanggal_mulai)
      details.push({ field: "tanggal_produksi", message: "Tanggal tidak boleh sebelum penggilingan dimulai" });
    if (!(body.berat_beras > 0)) details.push({ field: "berat_beras", message: "Berat beras harus lebih dari 0" });
    else if (body.berat_beras > k.total_berat_gabah)
      details.push({ field: "berat_beras", message: "Berat beras tidak mungkin melebihi berat gabah yang digiling" });
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);
    const sisa = stokBeras() - h.berat_beras + body.berat_beras;
    if (sisa < 0)
      return fail(409, "Stok beras tidak mencukupi", "INSUFFICIENT_STOCK", { requested: h.berat_beras - body.berat_beras, available: stokBeras() });
    Object.assign(h, { tanggal_produksi: body.tanggal_produksi, berat_beras: body.berat_beras, catatan: body.catatan });
    return ok("Hasil produksi berhasil diperbarui", h);
  }),
  http.delete(`${P}/hasil-produksi/:id`, async ({ request, params }) => {
    await delay(500);
    if (!authed(request)) return unauth();
    const i = db.hasil.findIndex((x) => x.id === Number(params.id));
    if (i < 0) return fail(404, "Hasil produksi tidak ditemukan", "NOT_FOUND", null);
    const h = db.hasil[i];
    if (stokBeras() - h.berat_beras < 0)
      return ditolak(`Beras dari hasil ini sudah terjual (stok sekarang ${kg(stokBeras())}). Ubah atau hapus penjualannya dulu.`);
    db.hasil.splice(i, 1);
    const k = db.kloterPenggilingan.find((x) => x.id === h.kloter_penggilingan_id);
    if (k && !db.hasil.some((x) => x.kloter_penggilingan_id === k.id)) {
      k.status = "berlangsung";
      rapikanStatusLot(k.lots.map((x) => x.lot_id));
    }
    return kosong();
  }),

  // §18 Persediaan
  http.get(`${P}/stok`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    return ok("Data stok berhasil diambil", { produk: "Beras", satuan: "kg", stok_tersedia: stokBeras() });
  }),
  http.get(`${P}/stok/mutasi`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const mutasi = [
      ...db.hasil.map((h) => ({ jenis_mutasi: "masuk", sumber: "hasil_produksi", referensi_id: h.id, jumlah: h.berat_beras, tanggal: h.tanggal_produksi })),
      ...db.penjualan.map((j) => ({ jenis_mutasi: "keluar", sumber: "penjualan", referensi_id: j.id, jumlah: j.berat_beras, tanggal: j.tanggal })),
    ]
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal))
      .map((m, i) => ({ id: i + 1, ...m }))
      .reverse();
    return ok("Riwayat mutasi berhasil diambil", mutasi);
  }),

  // §19 Penjualan
  http.get(`${P}/penjualan`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const list = [...db.penjualan].sort((a, b) => (a.tanggal === b.tanggal ? b.id - a.id : b.tanggal.localeCompare(a.tanggal)));
    return ok("Data penjualan berhasil diambil", list);
  }),
  http.get(`${P}/penjualan/:id`, async ({ request, params }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const j = db.penjualan.find((x) => x.id === Number(params.id));
    if (!j) return fail(404, "Penjualan tidak ditemukan", "NOT_FOUND", null);
    return ok("Detail penjualan berhasil diambil", j);
  }),
  http.post(`${P}/penjualan`, async ({ request }) => {
    await delay(700);
    if (!authed(request)) return unauth();
    const body = (await request.json()) as PenjualanInput;
    const details: Issue[] = [];
    if (!body.tanggal) details.push({ field: "tanggal", message: "Tanggal wajib diisi" });
    if (!db.pabrik.some((p) => p.id === body.pabrik_id)) details.push({ field: "pabrik_id", message: "Pabrik tidak ditemukan" });
    if (!(body.berat_beras > 0)) details.push({ field: "berat_beras", message: "Berat harus lebih dari 0" });
    if (!(body.harga_per_kg > 0)) details.push({ field: "harga_per_kg", message: "Harga harus lebih dari 0" });
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);
    const tersedia = stokBeras();
    if (body.berat_beras > tersedia)
      return fail(409, "Stok beras tidak mencukupi", "INSUFFICIENT_STOCK", { requested: body.berat_beras, available: tersedia });

    const baru = {
      id: Math.max(0, ...db.penjualan.map((j) => j.id)) + 1,
      tanggal: body.tanggal,
      pabrik_id: body.pabrik_id,
      berat_beras: body.berat_beras,
      harga_per_kg: body.harga_per_kg,
      total_penjualan: Math.round(body.berat_beras * body.harga_per_kg),
      catatan: body.catatan,
    };
    db.penjualan.push(baru);
    return ok("Penjualan berhasil dicatat", { ...baru, stok_tersisa: stokBeras() }, 201);
  }),

  http.put(`${P}/penjualan/:id`, async ({ request, params }) => {
    await delay(700);
    if (!authed(request)) return unauth();
    const j = db.penjualan.find((x) => x.id === Number(params.id));
    if (!j) return fail(404, "Penjualan tidak ditemukan", "NOT_FOUND", null);
    const body = (await request.json()) as PenjualanInput;
    const details: Issue[] = [];
    if (!body.tanggal) details.push({ field: "tanggal", message: "Tanggal wajib diisi" });
    if (!db.pabrik.some((p) => p.id === body.pabrik_id)) details.push({ field: "pabrik_id", message: "Pabrik tidak ditemukan" });
    if (!(body.berat_beras > 0)) details.push({ field: "berat_beras", message: "Berat harus lebih dari 0" });
    if (!(body.harga_per_kg > 0)) details.push({ field: "harga_per_kg", message: "Harga harus lebih dari 0" });
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);
    const tersedia = stokBeras() + j.berat_beras;
    if (body.berat_beras > tersedia)
      return fail(409, "Stok beras tidak mencukupi", "INSUFFICIENT_STOCK", { requested: body.berat_beras, available: tersedia });
    Object.assign(j, {
      tanggal: body.tanggal,
      pabrik_id: body.pabrik_id,
      berat_beras: body.berat_beras,
      harga_per_kg: body.harga_per_kg,
      total_penjualan: Math.round(body.berat_beras * body.harga_per_kg),
      catatan: body.catatan,
    });
    return ok("Penjualan berhasil diperbarui", j);
  }),
  http.delete(`${P}/penjualan/:id`, async ({ request, params }) => {
    await delay(500);
    if (!authed(request)) return unauth();
    const i = db.penjualan.findIndex((x) => x.id === Number(params.id));
    if (i < 0) return fail(404, "Penjualan tidak ditemukan", "NOT_FOUND", null);
    db.penjualan.splice(i, 1);
    return kosong();
  }),

  // §23 Dokumen PDF (isi contoh, bukan dokumen resmi)
  http.get(`${P}/dokumen/pembelian/:id/nota`, async ({ request, params }) => {
    await delay(600);
    if (!authed(request)) return unauth();
    const p = db.pembelian.find((x) => x.id === Number(params.id));
    if (!p) return fail(404, "Pembelian tidak ditemukan", "NOT_FOUND", null);
    const nama = (id: number) => db.pengepul.find((x) => x.id === id)?.nama ?? `Pengepul #${id}`;
    return pdfSederhana([
      "UD Untung Lestari - NOTA PEMBELIAN GABAH (DATA CONTOH)",
      `No. ${p.id}  Tanggal ${p.tanggal}  Nota ${p.tipe_nota}`,
      "",
      ...p.lots.map((l) => `${nama(l.pengepul_id)}: ${kg(l.berat_gabah)} x ${rp(l.harga_per_kg)} = ${rp(l.total_harga)}`),
      "",
      `Total ${kg(p.total_berat_gabah)}  ${rp(p.total_pembelian)}`,
    ]);
  }),
  ...(["invoice", "surat-jalan"] as const).map((jenis) =>
    http.get(`${P}/dokumen/penjualan/:id/${jenis}`, async ({ request, params }) => {
      await delay(600);
      if (!authed(request)) return unauth();
      const j = db.penjualan.find((x) => x.id === Number(params.id));
      if (!j) return fail(404, "Penjualan tidak ditemukan", "NOT_FOUND", null);
      const pabrik = db.pabrik.find((x) => x.id === j.pabrik_id)?.nama ?? `Pabrik #${j.pabrik_id}`;
      return pdfSederhana([
        `UD Untung Lestari - ${jenis === "invoice" ? "INVOICE" : "SURAT JALAN"} (DATA CONTOH)`,
        `No. ${j.id}  Tanggal ${j.tanggal}`,
        `Kepada: ${pabrik}`,
        "",
        `Beras ${kg(j.berat_beras)} (${Math.ceil(j.berat_beras / 50)} karung @50 kg)`,
        ...(jenis === "invoice" ? [`Harga ${rp(j.harga_per_kg)}/kg`, `Total ${rp(j.total_penjualan)}`] : ["", "Penerima: ____________"]),
      ]);
    }),
  ),

  // §24-30 AI lewat BE. Bentuk & angka meniru layanan AI asli (model sintetis), dibungkus envelope BE.
  http.get(`${P}/ai/health`, async ({ request }) => {
    await tundaAi(300);
    if (!authed(request)) return unauth();
    return ok("Layanan AI tersedia", { status: "ok", ...AI_DASAR });
  }),
  http.get(`${P}/ai/pengepul`, async ({ request }) => {
    await tundaAi(400);
    if (!authed(request)) return unauth();
    const pengepul = AI_PENGEPUL.map(({ pengepul, harga_tipikal, n_nota }) => ({ pengepul, harga_tipikal, n_nota }));
    return ok("Daftar pengepul model", { pengepul, ...AI_DASAR, peringatan: AI_PERINGATAN });
  }),
  http.post(`${P}/ai/prediksi-rendemen`, async ({ request }) => {
    await tundaAi(1000);
    if (!authed(request)) return unauth();
    const body = (await request.json()) as { pengepul?: string; harga_beli_kg?: number };
    const p = AI_PENGEPUL.find((x) => x.pengepul === body.pengepul);
    if (!p) return fail(422, `Pengepul '${body.pengepul ?? ""}' tidak ada dalam daftar.`, "VALIDATION_ERROR", [{ field: "pengepul", message: "Pengepul tidak dikenal model" }]);
    const salah = cekHargaAi(body.harga_beli_kg, "harga_beli_kg");
    if (salah) return salah;
    const h = body.harga_beli_kg!;
    const r = rendemenAi(p, h);
    return ok("Prediksi rendemen berhasil dibuat", {
      pengepul: p.pengepul,
      harga_beli_kg: h,
      prediksi_rendemen: r,
      rentang_95: [bulat(r - 0.0343, 4), bulat(r + 0.0343, 4)],
      catatan: catatanHarga(h),
      ...AI_DASAR,
      peringatan: AI_PERINGATAN,
    });
  }),
  http.post(`${P}/ai/peringkat-pengepul`, async ({ request }) => {
    await tundaAi(1200);
    if (!authed(request)) return unauth();
    const body = (await request.json()) as { penawaran?: { pengepul: string; harga_beli_kg: number }[] | null; urut?: string; top_k?: number | null };
    const urut = body.urut === "rendemen" ? "rendemen" : "biaya";
    const penawaran = body.penawaran ?? [];
    for (const [i, t] of penawaran.entries()) {
      if (!AI_PENGEPUL.some((x) => x.pengepul === t.pengepul))
        return fail(422, `Pengepul '${t.pengepul}' tidak ada dalam daftar.`, "VALIDATION_ERROR", [{ field: `penawaran.${i}.pengepul`, message: "Pengepul tidak dikenal model" }]);
      const salah = cekHargaAi(t.harga_beli_kg, `penawaran.${i}.harga_beli_kg`);
      if (salah) return salah;
    }
    const baris = AI_PENGEPUL.map((p) => {
      const t = penawaran.find((x) => x.pengepul === p.pengepul);
      const h = t?.harga_beli_kg ?? p.harga_tipikal;
      const r = rendemenAi(p, h);
      const biaya = Math.round(h / r);
      return {
        pengepul: p.pengepul,
        harga_beli_kg: h,
        sumber_harga: t ? "input" : "tipikal",
        prediksi_rendemen: r,
        biaya_per_kg_pk: biaya,
        rentang_biaya: [biaya - 37, biaya + 38] as [number, number],
      };
    });
    // Setara termurah: rentang biayanya bertumpang dengan rentang pengepul termurah.
    const termurah = baris.reduce((a, b) => (b.biaya_per_kg_pk < a.biaya_per_kg_pk ? b : a));
    const setara = (x: (typeof baris)[number]) => x.rentang_biaya[0] <= termurah.rentang_biaya[1];
    const jumlahSetara = baris.filter(setara).length;
    const ranking = baris
      .sort((a, b) => (urut === "biaya" ? a.biaya_per_kg_pk - b.biaya_per_kg_pk : b.prediksi_rendemen - a.prediksi_rendemen))
      .slice(0, body.top_k ?? baris.length)
      .map((x, i) => ({ ...x, rank: i + 1, setara_terbaik: jumlahSetara > 1 && setara(x) }));
    return ok("Peringkat pengepul berhasil dibuat", {
      urut,
      ranking,
      selisih_bermakna: jumlahSetara < 2,
      catatan:
        jumlahSetara > 1
          ? `Biaya ${jumlahSetara} pengepul hampir sama, jadi belum bisa dipastikan mana yang paling murah. Pilih berdasarkan pertimbangan lain, misalnya jarak atau kebiasaan kerja sama.`
          : null,
      catatan_harga: penawaran.map((t) => catatanHarga(t.harga_beli_kg)).filter(Boolean),
      peringatan: AI_PERINGATAN,
      biaya_belum_termasuk: "biaya operasional lain (misalnya pelet dan pengangkutan)",
      ...AI_DASAR,
    });
  }),
  http.post(`${P}/ai/penjelasan`, async ({ request }) => {
    await tundaAi(1500);
    if (!authed(request)) return unauth();
    const { hasil } = (await request.json()) as { hasil?: Record<string, unknown> };
    if (!hasil || typeof hasil !== "object") return fail(422, "Data tidak valid", "VALIDATION_ERROR", [{ field: "hasil", message: "Hasil wajib dikirim" }]);
    // Setiap permintaan ketiga meniru Gen AI gagal: tetap 200 dengan teks cadangan (§28).
    hitungPenjelasan += 1;
    const pembuka = "Ini masih data simulasi, bukan catatan asli UD Untung Lestari, jadi angkanya hanya perkiraan dan bukan jaminan hasil.";
    let penjelasan: string;
    if (hitungPenjelasan % 3 === 0) {
      penjelasan = "Penjelasan otomatis sementara tidak tersedia. Silakan tinjau hasil rekomendasi yang ditampilkan.";
    } else if (Array.isArray(hasil.ranking) && hasil.ranking.length) {
      const [a, ...lain] = hasil.ranking as { pengepul: string; biaya_per_kg_pk: number; prediksi_rendemen: number }[];
      penjelasan = `${pembuka} Urutan pertama adalah ${a.pengepul} dengan biaya per kg padi pecah kulit sekitar ${rp(a.biaya_per_kg_pk)} dan perkiraan rendemen ${persenAi(a.prediksi_rendemen)}. Berikutnya: ${lain
        .slice(0, 2)
        .map((x) => `${x.pengepul} (${rp(x.biaya_per_kg_pk)})`)
        .join(", ")}. ${hasil.selisih_bermakna ? "" : "Selisih antar pengepul belum bermakna, jadi urutan ini belum bisa dijadikan pegangan utama."}`.trim();
    } else {
      penjelasan = `${pembuka} Gabah dari ${String(hasil.pengepul)} pada harga ${rp(Number(hasil.harga_beli_kg))}/kg diperkirakan menghasilkan rendemen sekitar ${persenAi(Number(hasil.prediksi_rendemen))}.`;
    }
    return ok("Penjelasan berhasil dibuat", { penjelasan, sumber: "template", data_basis: AI_DASAR.data_basis });
  }),

  // §22.1 Riwayat transaksi (bentuk response: asumsi FE, lihat RiwayatTransaksi)
  http.get(`${P}/riwayat`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const u = new URL(request.url);
    const mulai = u.searchParams.get("tanggal_mulai");
    const akhir = u.searchParams.get("tanggal_akhir");
    const jenis = u.searchParams.get("jenis_transaksi");
    const page = Math.max(1, Number(u.searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(1, Number(u.searchParams.get("limit")) || 10));
    const namaPengepul = (id: number) => db.pengepul.find((x) => x.id === id)?.nama ?? `Pengepul #${id}`;
    const namaPabrik = (id: number) => db.pabrik.find((x) => x.id === id)?.nama ?? `Pabrik #${id}`;
    const kloterKet = (k: KloterDetail) => `Kloter #${k.id} · ${k.jumlah_lot} lot · ${k.status}`;

    const semua: RiwayatTransaksi[] = [
      ...db.pembelian.map((p) => ({
        jenis_transaksi: "pembelian",
        referensi_id: p.id,
        tanggal: p.tanggal,
        keterangan: [...new Set(p.lots.map((l) => namaPengepul(l.pengepul_id)))].join(", "),
        berat: p.total_berat_gabah,
        nilai: p.total_pembelian,
      })),
      ...db.kloterPengeringan.map((k) => ({
        jenis_transaksi: "pengeringan",
        referensi_id: k.id,
        tanggal: k.tanggal_mulai,
        keterangan: kloterKet(k),
        berat: k.total_berat_gabah,
        nilai: null,
      })),
      ...db.kloterPenggilingan.map((k) => ({
        jenis_transaksi: "penggilingan",
        referensi_id: k.id,
        tanggal: k.tanggal_mulai,
        keterangan: kloterKet(k),
        berat: k.total_berat_gabah,
        nilai: null,
      })),
      ...db.hasil.map((h) => ({
        jenis_transaksi: "hasil_produksi",
        referensi_id: h.id,
        tanggal: h.tanggal_produksi,
        keterangan: `Dari kloter giling #${h.kloter_penggilingan_id}`,
        berat: h.berat_beras,
        nilai: null,
      })),
      ...db.penjualan.map((j) => ({
        jenis_transaksi: "penjualan",
        referensi_id: j.id,
        tanggal: j.tanggal,
        keterangan: namaPabrik(j.pabrik_id),
        berat: j.berat_beras,
        nilai: j.total_penjualan,
      })),
      ...db.biaya.map((b) => ({
        jenis_transaksi: "biaya",
        referensi_id: b.id,
        tanggal: b.tanggal,
        keterangan: [b.jenis_biaya.replace(/_/g, " "), b.keterangan].filter(Boolean).join(" · "),
        berat: null,
        nilai: b.jumlah,
      })),
    ];
    const list = semua
      .filter((r) => dalamRentang(r.tanggal, mulai, akhir) && (!jenis || r.jenis_transaksi === jenis))
      .sort((a, b) => (a.tanggal === b.tanggal ? b.referensi_id - a.referensi_id : b.tanggal.localeCompare(a.tanggal)));
    return ok("Riwayat berhasil diambil", list.slice((page - 1) * limit, page * limit));
  }),

  // §20 Biaya operasional
  http.get(`${P}/biaya-operasional`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const list = [...db.biaya].sort((a, b) => (a.tanggal === b.tanggal ? b.id - a.id : b.tanggal.localeCompare(a.tanggal)));
    return ok("Data biaya berhasil diambil", list);
  }),
  http.post(`${P}/biaya-operasional`, async ({ request }) => {
    await delay(700);
    if (!authed(request)) return unauth();
    const body = (await request.json()) as BiayaInput;
    const details: Issue[] = [];
    if (!body.tanggal) details.push({ field: "tanggal", message: "Tanggal wajib diisi" });
    if (!body.jenis_biaya?.trim()) details.push({ field: "jenis_biaya", message: "Jenis biaya wajib diisi" });
    if (!(body.jumlah > 0)) details.push({ field: "jumlah", message: "Jumlah harus lebih dari 0" });
    if (details.length) return fail(422, "Data tidak valid", "VALIDATION_ERROR", details);
    const baru = {
      id: Math.max(0, ...db.biaya.map((x) => x.id)) + 1,
      tanggal: body.tanggal,
      jenis_biaya: body.jenis_biaya,
      jumlah: body.jumlah,
      keterangan: body.keterangan,
    };
    db.biaya.push(baru);
    return ok("Biaya berhasil dicatat", baru, 201);
  }),

  // §21 Dashboard (filter tanggal_mulai/tanggal_akhir: usulan FE, belum ada di kontrak)
  http.get(`${P}/dashboard`, async ({ request }) => {
    await tunda();
    if (!authed(request)) return unauth();
    const u = new URL(request.url);
    const mulai = u.searchParams.get("tanggal_mulai");
    const akhir = u.searchParams.get("tanggal_akhir");
    const beli = db.pembelian.filter((p) => dalamRentang(p.tanggal, mulai, akhir));
    const hasil = db.hasil.filter((h) => dalamRentang(h.tanggal_produksi, mulai, akhir));
    const jual = db.penjualan.filter((j) => dalamRentang(j.tanggal, mulai, akhir));
    return ok("Dashboard berhasil diambil", {
      total_pembelian_gabah: beli.reduce((s, p) => s + p.total_berat_gabah, 0),
      total_hasil_beras: hasil.reduce((s, h) => s + h.berat_beras, 0),
      stok_beras: stokBeras(),
      total_penjualan: jual.reduce((s, j) => s + j.total_penjualan, 0),
      jumlah_lot_aktif: db.lot.filter((l) => l.status !== "selesai").length,
      jumlah_kloter_berlangsung: [...db.kloterPengeringan, ...db.kloterPenggilingan].filter((k) => k.status === "berlangsung").length,
    });
  }),
];

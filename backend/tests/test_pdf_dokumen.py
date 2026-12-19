"""Tes pembuat PDF dokumen. Tidak memakai database maupun server."""
import re
import unittest
from datetime import date
from decimal import Decimal

from app.core.pdf_dokumen import (
    angka,
    buat_invoice,
    buat_nota_pembelian,
    buat_surat_jalan,
    nomor_dokumen,
    rupiah,
    tanggal_panjang,
    terbilang,
)

PEMBELIAN = {
    "id": 194,
    "tanggal": date(2026, 12, 16),
    "tipe_nota": "tunggal",
    "total_berat_gabah": Decimal("1000.00"),
    "total_pembelian": Decimal("10000000.00"),
    "catatan": "Gabah agak basah (diantar truk)",
}
LOTS = [{"nama": "Pak Budi", "berat_awal": Decimal("1000.00"), "harga_per_kg": Decimal("10000.00"), "total_harga": Decimal("10000000.00")}]
PENJUALAN = {
    "id": 7,
    "tanggal": "2026-12-17",
    "nama": "PT Sumber Pangan",
    "alamat": "Jl. Raya Industri No. 12, Kediri",
    "no_telepon": "0354-123456",
    "berat_pk": Decimal("5000.50"),
    "harga_per_kg": Decimal("10500"),
    "total_penjualan": Decimal("52505250"),
}


def periksa_struktur(tc: unittest.TestCase, pdf: bytes) -> str:
    """PDF valid: penanda awal/akhir, dan setiap offset xref menunjuk ke 'N 0 obj'."""
    tc.assertTrue(pdf.startswith(b"%PDF-1.4"))
    tc.assertTrue(pdf.rstrip().endswith(b"%%EOF"))
    teks = pdf.decode("ascii")
    mulai = int(re.search(r"startxref\n(\d+)\n%%EOF", teks).group(1))
    tc.assertTrue(teks[mulai:].startswith("xref\n"))
    jumlah = int(re.match(r"xref\n0 (\d+)\n", teks[mulai:]).group(1))
    entri = re.findall(r"(\d{10}) 00000 n ", teks[mulai:])
    tc.assertEqual(len(entri), jumlah - 1)
    for nomor, off in enumerate(entri, 1):
        tc.assertTrue(teks[int(off):].startswith(f"{nomor} 0 obj\n"), f"offset objek {nomor} salah")
    return teks


class FormatTests(unittest.TestCase):
    def test_terbilang(self):
        self.assertEqual(terbilang(18_500_000), "delapan belas juta lima ratus ribu")
        self.assertEqual(terbilang(1_000_000), "satu juta")
        self.assertEqual(terbilang(1500), "seribu lima ratus")
        self.assertEqual(terbilang(2000), "dua ribu")
        self.assertEqual(terbilang(11), "sebelas")
        self.assertEqual(terbilang(0), "nol")
        self.assertEqual(terbilang(Decimal("10000000.00")), "sepuluh juta")

    def test_angka_dan_rupiah(self):
        self.assertEqual(angka(Decimal("1000.00")), "1.000")
        self.assertEqual(angka(Decimal("1250.5")), "1.250,5")
        self.assertEqual(angka(5000.505), "5.000,51")
        self.assertEqual(rupiah(Decimal("10000000.00")), "Rp 10.000.000")
        self.assertEqual(rupiah(0), "Rp 0")

    def test_tanggal_dan_nomor(self):
        self.assertEqual(tanggal_panjang("2026-12-14"), "14 Desember 2026")
        self.assertEqual(tanggal_panjang(date(2026, 1, 5)), "5 Januari 2026")
        self.assertEqual(nomor_dokumen("INV", "2026-12-14", 12), "INV/2026/12/0012")


class DokumenTests(unittest.TestCase):
    def test_nota_pembelian(self):
        teks = periksa_struktur(self, buat_nota_pembelian(PEMBELIAN, LOTS))
        for harus_ada in ("(NOTA PEMBELIAN)", "NB/2026/12/0194", "16 Desember 2026", "Pak Budi", "1.000 kg", "Rp 10.000.000", "sepuluh juta rupiah", "Catatan: Gabah agak basah \\(diantar truk\\)"):
            self.assertIn(harus_ada, teks)
        self.assertIn("/Count 1 ", teks)

    def test_invoice(self):
        teks = periksa_struktur(self, buat_invoice(PENJUALAN))
        for harus_ada in ("(INVOICE)", "INV/2026/12/0007", "PT Sumber Pangan", "Padi pecah kulit \\(PK\\)", "5.000,5 kg", "Rp 52.505.250", "lima puluh dua juta"):
            self.assertIn(harus_ada, teks)

    def test_surat_jalan(self):
        teks = periksa_struktur(self, buat_surat_jalan(PENJUALAN))
        for harus_ada in (
            "(SURAT JALAN)", "SJ/2026/12/0007", "Dikirim kepada", "Tanggal penjualan",
            "5.000,5 kg", "Sopir", "No. kendaraan",
        ):
            self.assertIn(harus_ada, teks)
        self.assertNotIn("Rp 52.505.250", teks)  # surat jalan tidak memuat harga

    def test_penjualan_tanpa_alamat_dan_telepon(self):
        data = {k: v for k, v in PENJUALAN.items() if k not in {"alamat", "no_telepon"}}
        periksa_struktur(self, buat_invoice(data))
        periksa_struktur(self, buat_surat_jalan(data))

    def test_karakter_non_ascii_tidak_merusak_pdf(self):
        lots = [{**LOTS[0], "nama": "Bu Sri — “Pengepul” Désa ☃ (A\\B)"}]
        teks = periksa_struktur(self, buat_nota_pembelian({**PEMBELIAN, "catatan": "Café · ok"}, lots))
        self.assertNotIn("☃", teks)
        self.assertIn("\\(A\\\\B\\)", teks)

    def test_nama_panjang_dipotong(self):
        lots = [{**LOTS[0], "nama": "Pengepul " + "Sangat Panjang " * 10}]
        self.assertIn("...", periksa_struktur(self, buat_nota_pembelian(PEMBELIAN, lots)))

    def test_nota_gabungan_banyak_baris_berlanjut_ke_halaman_berikutnya(self):
        lots = [{"nama": f"Pengepul {i}", "berat_awal": Decimal("100"), "harga_per_kg": Decimal("7500"), "total_harga": Decimal("750000")} for i in range(1, 61)]
        pembelian = {**PEMBELIAN, "tipe_nota": "gabungan", "total_berat_gabah": Decimal("6000"), "total_pembelian": Decimal("45000000")}
        teks = periksa_struktur(self, buat_nota_pembelian(pembelian, lots))
        halaman = int(re.search(r"/Count (\d+)", teks).group(1))
        self.assertGreater(halaman, 1)
        self.assertIn(f"Halaman {halaman} dari {halaman}", teks)
        self.assertIn("60 pengepul \\(nota gabungan\\)", teks)
        self.assertEqual(teks.count("(Pengepul 60)"), 1)


if __name__ == "__main__":
    unittest.main()

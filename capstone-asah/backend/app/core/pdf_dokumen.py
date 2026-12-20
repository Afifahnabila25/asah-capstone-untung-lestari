"""Pembuat PDF dokumen UD Untung Lestari: nota pembelian, invoice, dan surat jalan.

Tanpa dependensi tambahan: PDF ditulis langsung memakai font bawaan Helvetica.
Modul ini tidak mengakses database; pemanggil mengirim data jadi (dict) dan
mendapat ``bytes`` PDF.

Teks dibatasi ke ASCII sehingga panjang byte sama dengan panjang string dan
offset xref tetap benar. Dokumen yang melebihi satu halaman dilanjutkan otomatis.
"""

from __future__ import annotations

import unicodedata
from dataclasses import dataclass
from datetime import date, datetime
from decimal import ROUND_HALF_UP, Decimal
from typing import Any, Iterable, Mapping, Sequence

from app.core.pdf_logo import LOGO_PDF

# --- Data kop surat. Alamat & telepon dikosongkan sampai ada data resmi; baris kosong tidak dicetak.
KOP = {"nama": "UD UNTUNG LESTARI", "bidang": "Penggilingan Padi", "alamat": "", "telepon": ""}

A4_LEBAR, A4_TINGGI = 595, 842
KIRI = 50
KANAN = A4_LEBAR - 50
BATAS_ISI = 780  # isi tidak boleh melewati garis ini (kaki halaman di 800)
AWAL_LANJUT = 56  # posisi atas pada halaman lanjutan

Rgb = tuple[float, float, float]


def _hex(h: str) -> Rgb:
    return tuple(int(h[i : i + 2], 16) / 255 for i in (1, 3, 5))  # type: ignore[return-value]


WARNA = {
    "ink": _hex("#1d232a"),
    "abu": _hex("#5b6570"),
    "garis": _hex("#cfd5db"),
    "hijau": _hex("#055c2b"),
    "hijau_muda": _hex("#e6f2ea"),
    "emas": _hex("#d8981a"),
    "putih": _hex("#ffffff"),
}

# --- Lebar glyph Helvetica / Helvetica-Bold (AFM standar, per 1000 em) untuk perataan kanan & tengah.
_LEBAR_R: dict[str, int] = {}
_LEBAR_B: dict[str, int] = {}


def _isi(tabel: dict[str, int], karakter: str, lebar: Sequence[int]) -> None:
    for c, w in zip(karakter, lebar):
        tabel[c] = w


_isi(_LEBAR_R, " !\"#$%&'()*+,-./:;<=>?@", [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 278, 278, 584, 584, 584, 556, 1015])
_isi(_LEBAR_R, "ABCDEFGHIJKLMNOPQRSTUVWXYZ", [667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611])
_isi(_LEBAR_R, "abcdefghijklmnopqrstuvwxyz", [556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500])
_isi(_LEBAR_R, "[]_", [278, 278, 556])
_isi(_LEBAR_B, " !\"#$%&'()*+,-./:;<=>?@", [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 333, 333, 584, 584, 584, 611, 975])
_isi(_LEBAR_B, "ABCDEFGHIJKLMNOPQRSTUVWXYZ", [722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611])
_isi(_LEBAR_B, "abcdefghijklmnopqrstuvwxyz", [556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500])
_isi(_LEBAR_B, "[]_", [333, 333, 556])
for _d in "0123456789":
    _LEBAR_R[_d] = _LEBAR_B[_d] = 556

_GANTI = {"–": "-", "—": "-", "·": "-", "•": "-", "‘": "'", "’": "'", "“": '"', "”": '"', "\u00a0": " "}


def _ascii(teks: Any) -> str:
    """Hanya ASCII yang bisa dicetak; tanda baca umum diganti padanannya, aksen dibuang."""
    s = "".join(_GANTI.get(c, c) for c in str(teks))
    s = unicodedata.normalize("NFD", s)
    return "".join(c for c in s if " " <= c <= "~")


def lebar_teks(teks: str, font: str, ukuran: float) -> float:
    tabel = _LEBAR_B if font == "B" else _LEBAR_R
    return sum(tabel.get(c, 556) for c in _ascii(teks)) * ukuran / 1000


def _potong(teks: str, font: str, ukuran: float, lebar: float) -> str:
    """Pangkas teks yang terlalu panjang dengan '...' supaya tidak menabrak kolom sebelahnya."""
    t = _ascii(teks)
    if lebar_teks(t, font, ukuran) <= lebar:
        return t
    while t and lebar_teks(t + "...", font, ukuran) > lebar:
        t = t[:-1]
    return t.rstrip() + "..."


# --- Format Indonesia ---------------------------------------------------------------------

_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]


def _ke_tanggal(nilai: date | datetime | str) -> date:
    if isinstance(nilai, datetime):
        return nilai.date()
    if isinstance(nilai, date):
        return nilai
    return date.fromisoformat(str(nilai)[:10])


def tanggal_panjang(nilai: date | datetime | str) -> str:
    """2026-12-14 -> '14 Desember 2026'."""
    d = _ke_tanggal(nilai)
    return f"{d.day} {_BULAN[d.month - 1]} {d.year}"


def nomor_dokumen(kode: str, tanggal: date | datetime | str, id_: int) -> str:
    """Nomor dokumen, mis. INV/2026/12/0012."""
    d = _ke_tanggal(tanggal)
    return f"{kode}/{d.year}/{d.month:02d}/{int(id_):04d}"


def _desimal(n: Any) -> Decimal:
    return n if isinstance(n, Decimal) else Decimal(str(n))


def angka(n: Any, desimal: int = 2) -> str:
    """1234.5 -> '1.234,5' (pemisah ribuan titik, desimal koma, nol di belakang dibuang)."""
    s = f"{_desimal(n).quantize(Decimal(1).scaleb(-desimal), ROUND_HALF_UP):,.{desimal}f}"
    s = s.replace(",", "\0").replace(".", ",").replace("\0", ".")
    return s.rstrip("0").rstrip(",") if "," in s else s


def rupiah(n: Any) -> str:
    return f"Rp {angka(n, 0)}"


def kg(n: Any) -> str:
    return f"{angka(n)} kg"


_SATUAN = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"]


def _eja(n: int) -> str:
    if n < 12:
        return _SATUAN[n]
    if n < 20:
        return f"{_eja(n - 10)} belas"
    if n < 100:
        return f"{_eja(n // 10)} puluh {_eja(n % 10)}".strip()
    if n < 200:
        return f"seratus {_eja(n - 100)}".strip()
    if n < 1000:
        return f"{_eja(n // 100)} ratus {_eja(n % 100)}".strip()
    if n < 2000:
        return f"seribu {_eja(n - 1000)}".strip()
    for besar, nama in ((10**12, "triliun"), (10**9, "miliar"), (10**6, "juta"), (10**3, "ribu")):
        if n >= besar:
            return f"{_eja(n // besar)} {nama} {_eja(n % besar)}".strip()
    return ""


def terbilang(n: Any) -> str:
    """18500000 -> 'delapan belas juta lima ratus ribu'. Pecahan dibulatkan ke rupiah terdekat."""
    bulat = int(_desimal(n).quantize(Decimal(1), ROUND_HALF_UP))
    return _eja(abs(bulat)) or "nol"


# --- Halaman & dokumen --------------------------------------------------------------------


class Halaman:
    """Satu halaman A4. Koordinat 'atas' dihitung dari ATAS halaman agar mudah dibaca."""

    def __init__(self) -> None:
        self.ops: list[str] = []

    @staticmethod
    def _y(atas: float) -> str:
        return f"{A4_TINGGI - atas:.2f}"

    @staticmethod
    def _rg(c: Rgb, besar: bool = False) -> str:
        return " ".join(f"{v:.3f}" for v in c) + (" RG" if besar else " rg")

    def teks(self, x: float, atas: float, s: Any, *, ukuran: float = 10, font: str = "R", warna: Rgb = WARNA["ink"], rata: str = "kiri") -> None:
        t = _ascii(s)
        w = lebar_teks(t, font, ukuran)
        x0 = x - w if rata == "kanan" else x - w / 2 if rata == "tengah" else x
        esc = t.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        self.ops.append(f"BT {self._rg(warna)} /F{2 if font == 'B' else 1} {ukuran:g} Tf {x0:.2f} {self._y(atas)} Td ({esc}) Tj ET")

    def paragraf(self, x: float, atas: float, s: Any, lebar: float, *, ukuran: float = 10, font: str = "R", warna: Rgb = WARNA["ink"], jarak: float | None = None) -> float:
        """Teks dibungkus ke beberapa baris selebar ``lebar``. Mengembalikan posisi baris terakhir."""
        jarak = jarak if jarak is not None else ukuran * 1.4
        baris, y = "", atas
        for kata in _ascii(s).split():
            coba = f"{baris} {kata}" if baris else kata
            if baris and lebar_teks(coba, font, ukuran) > lebar:
                self.teks(x, y, baris, ukuran=ukuran, font=font, warna=warna)
                baris, y = kata, y + jarak
            else:
                baris = coba
        if baris:
            self.teks(x, y, baris, ukuran=ukuran, font=font, warna=warna)
        return y

    def garis(self, x1: float, atas1: float, x2: float, atas2: float, warna: Rgb = WARNA["garis"], tebal: float = 0.75) -> None:
        self.ops.append(f"{self._rg(warna, True)} {tebal:g} w {x1:g} {self._y(atas1)} m {x2:g} {self._y(atas2)} l S")

    def kotak(self, x: float, atas: float, w: float, h: float, warna: Rgb) -> None:
        self.ops.append(f"{self._rg(warna)} {x:g} {self._y(atas + h)} {w:g} {h:g} re f")

    def logo(self, x: float, atas: float, ukuran: float) -> None:
        """Logo vektor (path asli 500x500, sumbu y ke bawah) di kotak ``ukuran`` x ``ukuran``."""
        s = f"{ukuran / 500:.5f}"
        self.ops.append(f"q {s} 0 0 -{s} {x:g} {self._y(atas)} cm\n{LOGO_PDF}\nQ")

    def isi(self) -> str:
        return "\n".join(self.ops)


class Dokumen:
    """Kumpulan halaman; ``baru()`` membuka halaman lanjutan bila isi tidak muat."""

    def __init__(self) -> None:
        self.halaman: list[Halaman] = [Halaman()]

    @property
    def h(self) -> Halaman:
        return self.halaman[-1]

    def baru(self) -> float:
        self.halaman.append(Halaman())
        return AWAL_LANJUT

    def pastikan(self, atas: float, butuh: float) -> float:
        """Kembalikan ``atas`` bila ``butuh`` tinggi masih muat; kalau tidak, pindah ke halaman baru."""
        return atas if atas + butuh <= BATAS_ISI else self.baru()

    def ke_pdf(self) -> bytes:
        n = len(self.halaman)
        for i, h in enumerate(self.halaman, 1):
            h.garis(KIRI, 800, KANAN, 800)
            h.teks(KIRI, 814, "Dicetak dari aplikasi pencatatan UD Untung Lestari.", ukuran=8, warna=WARNA["abu"])
            if n > 1:
                h.teks(KANAN, 814, f"Halaman {i} dari {n}", ukuran=8, warna=WARNA["abu"], rata="kanan")

        # Objek: 1 katalog, 2 daftar halaman, 3-4 font, lalu pasangan (halaman, isi) per halaman.
        anak = " ".join(f"{5 + 2 * i} 0 R" for i in range(n))
        objek = [
            "<< /Type /Catalog /Pages 2 0 R >>",
            f"<< /Type /Pages /Kids [{anak}] /Count {n} >>",
            "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
            "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
        ]
        for i, h in enumerate(self.halaman):
            isi = h.isi()
            objek.append(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {A4_LEBAR} {A4_TINGGI}] /Contents {6 + 2 * i} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>")
            objek.append(f"<< /Length {len(isi)} >>\nstream\n{isi}\nendstream")

        out = "%PDF-1.4\n"
        offset: list[int] = []
        for i, o in enumerate(objek, 1):
            offset.append(len(out))
            out += f"{i} 0 obj\n{o}\nendobj\n"
        xref = len(out)
        out += f"xref\n0 {len(objek) + 1}\n0000000000 65535 f \n" + "".join(f"{o:010d} 00000 n \n" for o in offset)
        out += f"trailer\n<< /Size {len(objek) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF"
        return out.encode("ascii")


# --- Blok bangunan ------------------------------------------------------------------------


def kop(doc: Dokumen, judul: str, nomor: str) -> float:
    """Kop surat: logo, nama usaha, bidang, (alamat), judul & nomor di kanan, garis ganda."""
    h = doc.h
    h.logo(KIRI, 38, 62)
    h.teks(KIRI + 74, 64, KOP["nama"], ukuran=19, font="B", warna=WARNA["hijau"])
    h.teks(KIRI + 74, 80, KOP["bidang"], ukuran=9.5, warna=WARNA["abu"])
    kontak = "  |  ".join(x for x in (KOP["alamat"], f"Telp. {KOP['telepon']}" if KOP["telepon"] else "") if x)
    if kontak:
        h.teks(KIRI + 74, 93, kontak, ukuran=9, warna=WARNA["abu"])
    h.teks(KANAN, 64, judul, ukuran=15, font="B", rata="kanan")
    h.teks(KANAN, 80, nomor, ukuran=9.5, warna=WARNA["abu"], rata="kanan")
    h.garis(KIRI, 110, KANAN, 110, WARNA["hijau"], 2)
    h.garis(KIRI, 113.5, KANAN, 113.5, WARNA["emas"], 0.75)
    return 140


def info(h: Halaman, atas: float, baris: Iterable[tuple[str, str]], x: float = 360) -> None:
    """Label kecil di kiri + isi tebal rata kanan (blok info dokumen)."""
    for i, (label, nilai) in enumerate(baris):
        y = atas + i * 16
        h.teks(x, y, label, ukuran=9.5, warna=WARNA["abu"])
        h.teks(KANAN, y, nilai, ukuran=10, font="B", rata="kanan")


@dataclass
class Kolom:
    judul: str
    x: float
    rata: str = "kiri"
    lebar: float | None = None  # batas lebar teks sel (kolom kiri); lebih panjang dipotong "..."


def tabel(doc: Dokumen, atas: float, kolom: Sequence[Kolom], baris: Iterable[Sequence[str]]) -> float:
    """Tabel dengan kepala hijau muda dan garis tipis antarbaris; kepala diulang di halaman lanjutan."""

    def kepala(y: float) -> float:
        doc.h.kotak(KIRI, y, KANAN - KIRI, 24, WARNA["hijau_muda"])
        for k in kolom:
            doc.h.teks(k.x, y + 16, k.judul, ukuran=9.5, font="B", warna=WARNA["hijau"], rata=k.rata)
        return y + 24

    y = kepala(atas)
    for b in baris:
        if y + 26 > BATAS_ISI:
            y = kepala(doc.baru())
        for sel, k in zip(b, kolom):
            teks = _potong(sel, "R", 10, k.lebar) if k.lebar else sel
            doc.h.teks(k.x, y + 17, teks, ukuran=10, rata=k.rata)
        y += 26
        doc.h.garis(KIRI, y, KANAN, y)
    return y


def tanda_tangan(h: Halaman, atas: float, kolom: Sequence[tuple[float, str, str | None]]) -> None:
    """Kotak tanda tangan berjajar: judul, ruang kosong, garis nama. Tiap kolom: (tengah, judul, nama)."""
    for tengah, judul, nama in kolom:
        h.teks(tengah, atas, judul, ukuran=10, rata="tengah")
        h.garis(tengah - 70, atas + 62, tengah + 70, atas + 62, WARNA["ink"], 0.6)
        h.teks(tengah, atas + 76, nama or "Nama & tanda tangan", ukuran=8.5, warna=WARNA["abu"], rata="tengah")


def _total(doc: Dokumen, atas: float, tambahan: Sequence[tuple[str, str]], total: Any) -> float:
    """Ringkasan di bawah tabel: baris tambahan, kotak TOTAL hijau, lalu terbilang."""
    y = doc.pastikan(atas, 26 * len(tambahan) + 80)
    h = doc.h
    for label, nilai in tambahan:
        h.teks(330, y + 18, label, ukuran=10, warna=WARNA["abu"])
        h.teks(KANAN - 10, y + 18, nilai, ukuran=10, font="B", rata="kanan")
        y += 26
    h.kotak(320, y + 8, KANAN - 320, 28, WARNA["hijau"])
    h.teks(330, y + 26, "TOTAL", ukuran=11, font="B", warna=WARNA["putih"])
    h.teks(KANAN - 10, y + 26, rupiah(total), ukuran=12, font="B", warna=WARNA["putih"], rata="kanan")
    y += 36
    return h.paragraf(KIRI, y + 22, f"Terbilang: {terbilang(total)} rupiah", KANAN - KIRI, ukuran=9.5, warna=WARNA["abu"])


def _catatan(doc: Dokumen, y: float, catatan: Any) -> float:
    if not catatan:
        return y
    y = doc.pastikan(y, 60)
    return doc.h.paragraf(KIRI, y + 22, f"Catatan: {catatan}", KANAN - KIRI, ukuran=9.5, warna=WARNA["abu"])


def _tanda_tangan(doc: Dokumen, y: float, minimal: float, kolom: Sequence[tuple[float, str, str | None]]) -> None:
    atas = doc.pastikan(max(y + 40, minimal), 90)
    tanda_tangan(doc.h, atas, kolom)


# --- Dokumen -------------------------------------------------------------------------------


def buat_nota_pembelian(pembelian: Mapping[str, Any], lots: Sequence[Mapping[str, Any]]) -> bytes:
    """Nota pembelian gabah.

    ``pembelian``: id, tanggal, tipe_nota, total_berat_gabah, total_pembelian, (catatan).
    ``lots``: per baris nama (pengepul), berat_awal, harga_per_kg, total_harga.
    """
    doc = Dokumen()
    y = kop(doc, "NOTA PEMBELIAN", f"No. {nomor_dokumen('NB', pembelian['tanggal'], pembelian['id'])}")
    h = doc.h
    nama = list(dict.fromkeys(str(x["nama"]) for x in lots))
    h.teks(KIRI, y, "Diterima dari", ukuran=9.5, warna=WARNA["abu"])
    h.teks(KIRI, y + 16, _potong(nama[0], "B", 12, 280) if len(nama) == 1 else f"{len(nama)} pengepul (nota gabungan)", ukuran=12, font="B")
    info(h, y, [("Tanggal", tanggal_panjang(pembelian["tanggal"])), ("Tipe nota", "Gabungan" if pembelian["tipe_nota"] == "gabungan" else "Tunggal")])
    y = tabel(
        doc,
        y + 50,
        [Kolom("No", KIRI + 10), Kolom("Pengepul", KIRI + 40, lebar=185), Kolom("Berat gabah", 350, "kanan"), Kolom("Harga/kg", 440, "kanan"), Kolom("Jumlah", KANAN - 10, "kanan")],
        [[str(i), str(x["nama"]), kg(x["berat_awal"]), rupiah(x["harga_per_kg"]), rupiah(x["total_harga"])] for i, x in enumerate(lots, 1)],
    )
    y = _total(doc, y, [("Total berat", kg(pembelian["total_berat_gabah"]))], pembelian["total_pembelian"])
    y = _catatan(doc, y, pembelian.get("catatan"))
    _tanda_tangan(doc, y + 10, 560, [(140, "Pengepul", None), (455, "Hormat kami,", "UD Untung Lestari")])
    return doc.ke_pdf()


def _penjualan(penjualan: Mapping[str, Any], invoice: bool) -> bytes:
    doc = Dokumen()
    kode, judul = ("INV", "INVOICE") if invoice else ("SJ", "SURAT JALAN")
    y = kop(doc, judul, f"No. {nomor_dokumen(kode, penjualan['tanggal'], penjualan['id'])}")
    h = doc.h
    h.teks(KIRI, y, "Ditagihkan kepada" if invoice else "Dikirim kepada", ukuran=9.5, warna=WARNA["abu"])
    h.teks(KIRI, y + 16, _potong(penjualan["nama"], "B", 12, 290), ukuran=12, font="B")
    y_kiri = y + 16
    if penjualan.get("alamat"):
        y_kiri = h.paragraf(KIRI, y_kiri + 15, penjualan["alamat"], 260, ukuran=9.5)
    if penjualan.get("no_telepon"):
        y_kiri += 14
        h.teks(KIRI, y_kiri, f"Telp. {penjualan['no_telepon']}", ukuran=9.5)
    info(
        h,
        y,
        [("Tanggal", tanggal_panjang(penjualan["tanggal"])), ("No. penjualan", f"#{penjualan['id']}")]
        if invoice
        else [("Tanggal penjualan", tanggal_panjang(penjualan["tanggal"])), ("No. penjualan", f"#{penjualan['id']}"), ("No. kendaraan", "......................")],
    )
    y = max(y_kiri, y + 32) + 30
    barang = "Padi pecah kulit (PK)"
    if invoice:
        y = tabel(
            doc,
            y,
            [Kolom("No", KIRI + 10), Kolom("Uraian", KIRI + 40), Kolom("Berat", 350, "kanan"), Kolom("Harga/kg", 440, "kanan"), Kolom("Jumlah", KANAN - 10, "kanan")],
            [["1", barang, kg(penjualan["berat_pk"]), rupiah(penjualan["harga_per_kg"]), rupiah(penjualan["total_penjualan"])]],
        )
        y = _total(doc, y, [], penjualan["total_penjualan"])
        y = _catatan(doc, y, penjualan.get("catatan"))
        _tanda_tangan(doc, y + 10, 520, [(140, "Penerima,", None), (455, "Hormat kami,", "UD Untung Lestari")])
    else:
        y = tabel(
            doc,
            y,
            [Kolom("No", KIRI + 10), Kolom("Nama barang", KIRI + 40), Kolom("Berat", KANAN - 10, "kanan")],
            [["1", barang, kg(penjualan["berat_pk"])]],
        )
        y = _catatan(doc, y, penjualan.get("catatan"))
        y = doc.pastikan(y, 60)
        y = doc.h.paragraf(KIRI, y + 26, "Barang di atas telah diterima dalam keadaan baik dan jumlah yang sesuai.", KANAN - KIRI, ukuran=10)
        _tanda_tangan(doc, y, 470, [(120, "Pengirim", "UD Untung Lestari"), (297, "Sopir", None), (475, "Penerima", None)])
    return doc.ke_pdf()


def buat_invoice(penjualan: Mapping[str, Any]) -> bytes:
    """Invoice penjualan PK. ``penjualan``: id, tanggal, nama (pabrik), berat_pk, harga_per_kg, total_penjualan, (alamat, no_telepon, catatan)."""
    return _penjualan(penjualan, invoice=True)


def buat_surat_jalan(penjualan: Mapping[str, Any]) -> bytes:
    """Surat jalan penjualan PK; data sama dengan invoice."""
    return _penjualan(penjualan, invoice=False)

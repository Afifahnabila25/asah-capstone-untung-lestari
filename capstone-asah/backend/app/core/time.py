"""Waktu operasional usaha menggunakan zona waktu Indonesia Barat (WIB)."""

from datetime import date, datetime, timezone
from zoneinfo import ZoneInfo

WIB = ZoneInfo("Asia/Jakarta")


def today_wib(now: datetime | None = None) -> date:
    """Return tanggal kalender WIB untuk validasi tanggal operasional.

    Parameter now hanya untuk pengujian; jika diberikan harus timezone-aware.
    """
    current = now if now is not None else datetime.now(timezone.utc)
    if current.tzinfo is None or current.utcoffset() is None:
        raise ValueError("Parameter now harus memiliki informasi zona waktu")
    return current.astimezone(WIB).date()

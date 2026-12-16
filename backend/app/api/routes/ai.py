from threading import Lock
from time import monotonic
from typing import Literal

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.responses import error, success

router = APIRouter(prefix="/ai", tags=["Layanan AI"])
AI_PREFIX = "/v1"
SIMULATION_WARNING = (
    "DATA SIMULASI: hasil model merupakan contoh dan bukan catatan transaksi "
    "UD Untung Lestari. Gunakan sebagai bahan pertimbangan, bukan kepastian."
)
SUPPLIER_CACHE_SECONDS = 5 * 60
_supplier_cache_lock = Lock()
_supplier_cache_data: dict | None = None
_supplier_cache_expires_at = 0.0


class PredictionBody(BaseModel):
    pengepul: str = Field(min_length=1)
    harga_beli_kg: float = Field(gt=3000, lt=15000)


class Offer(BaseModel):
    pengepul: str = Field(min_length=1)
    harga_beli_kg: float = Field(gt=3000, lt=15000)


class RankingBody(BaseModel):
    penawaran: list[Offer] | None = None
    urut: Literal["biaya", "rendemen"] = "biaya"
    top_k: int | None = Field(default=None, ge=1, le=50)


class ExplanationBody(BaseModel):
    hasil: dict


def _raise(status_code: int, message: str, code: str, details=None):
    raise HTTPException(status_code=status_code, detail=error(message, code, details))


def _request(method: str, path: str, payload: dict | None = None):
    url = settings.model_api_url.rstrip("/") + path
    try:
        # Satu batas waktu 90 detik untuk semua endpoint model, termasuk cold start.
        with httpx.Client(timeout=settings.ai_service_timeout_seconds) as client:
            response = client.request(method, url, json=payload)
    except httpx.TimeoutException:
        raise
    except httpx.HTTPError:
        raise
    try:
        data = response.json()
    except ValueError:
        data = {}
    return response, data


def _simulation_metadata(data: dict) -> dict:
    result = dict(data) if isinstance(data, dict) else {"result": data}
    result.setdefault("data_basis", "sintetis")
    if result.get("data_basis") in {"sintetis", "synthetic", "synthetic_data"}:
        result.setdefault("peringatan", SIMULATION_WARNING)
    return result


def _friendly_validation_message(field: str) -> str:
    if "harga_beli_kg" in field:
        return "Harga harus lebih dari Rp3.000 dan kurang dari Rp15.000 per kg."
    if "pengepul" in field:
        return "Pilih nama pengepul yang tersedia pada daftar model."
    if "top_k" in field:
        return "Jumlah hasil harus antara 1 dan 50."
    if "urut" in field:
        return "Pilih urutan biaya atau rendemen."
    if "penawaran" in field:
        return "Periksa kembali daftar harga tawaran. Setiap pengepul hanya boleh dicantumkan satu kali."
    return "Periksa kembali isian yang dikirim."


def _map_ai_validation(data: dict):
    raw = data.get("kesalahan") or data.get("errors") or data.get("detail")
    details = []
    if isinstance(raw, list):
        for item in raw:
            if isinstance(item, dict):
                location = item.get("loc") or item.get("kolom") or item.get("field") or []
                if isinstance(location, (list, tuple)):
                    field = ".".join(str(part) for part in location if str(part) not in {"body", "query"})
                else:
                    field = str(location)
                details.append({
                    "field": field or "input",
                    "message": _friendly_validation_message(field),
                })
    elif raw:
        details.append({
            "field": "pengepul" if "pengepul" in str(raw).lower() else "input",
            "message": _friendly_validation_message("pengepul" if "pengepul" in str(raw).lower() else "input"),
        })
    _raise(422, "Periksa kembali data rekomendasi yang dimasukkan.", "VALIDATION_ERROR", details)


def _proxy(method: str, path: str, payload: dict | None = None):
    try:
        response, data = _request(method, path, payload)
    except (httpx.TimeoutException, httpx.HTTPError):
        _raise(503, "Layanan rekomendasi belum bisa dihubungi. Silakan coba lagi sebentar.", "AI_SERVICE_UNAVAILABLE", None)
    if response.status_code == 422:
        _map_ai_validation(data if isinstance(data, dict) else {})
    if response.status_code >= 500 or response.status_code == 404:
        _raise(503, "Perkiraan belum bisa ditampilkan sekarang. Silakan coba lagi sebentar.", "AI_SERVICE_UNAVAILABLE", None)
    if not response.is_success:
        _raise(503, "Layanan rekomendasi gagal memproses permintaan. Silakan coba lagi.", "AI_SERVICE_UNAVAILABLE", None)
    if not isinstance(data, dict):
        _raise(503, "Format respons layanan rekomendasi tidak valid.", "AI_INVALID_RESPONSE", None)
    return _simulation_metadata(data)


@router.get("/health")
def ai_health(_: dict = Depends(get_current_user)):
    data = _proxy("GET", "/health")
    return success("Layanan AI tersedia", data)


@router.get("/pengepul")
def ai_pengepul(_: dict = Depends(get_current_user)):
    global _supplier_cache_data, _supplier_cache_expires_at
    now = monotonic()
    with _supplier_cache_lock:
        if _supplier_cache_data is not None and now < _supplier_cache_expires_at:
            return success("Daftar pengepul model berhasil diambil", _supplier_cache_data)
        data = _proxy("GET", f"{AI_PREFIX}/pengepul")
        _supplier_cache_data = data
        _supplier_cache_expires_at = monotonic() + SUPPLIER_CACHE_SECONDS
    return success("Daftar pengepul model berhasil diambil", data)


@router.post("/prediksi-rendemen")
def predict_yield(body: PredictionBody, _: dict = Depends(get_current_user)):
    data = _proxy("POST", f"{AI_PREFIX}/predict-rendemen", body.model_dump())
    return success("Prediksi rendemen berhasil dibuat", data)


@router.post("/peringkat-pengepul")
def rank_suppliers(body: RankingBody, _: dict = Depends(get_current_user)):
    data = _proxy("POST", f"{AI_PREFIX}/rank-pengepul", body.model_dump(exclude_none=True))
    return success("Peringkat pengepul berhasil dibuat", data)


@router.post("/penjelasan")
def explain_result(body: ExplanationBody, _: dict = Depends(get_current_user)):
    # Kontrak model selalu mengembalikan 200; pertahankan fallback jika koneksi gagal.
    try:
        data = _proxy("POST", f"{AI_PREFIX}/explain", body.model_dump())
        if "penjelasan" not in data:
            raise ValueError("Missing explanation text")
    except Exception:
        data = {
            "penjelasan": (
                "Penjelasan otomatis sementara belum tersedia. Hasil peringkat tetap "
                "dapat ditinjau dari angka, catatan, dan peringatan yang ditampilkan."
            ),
            "sumber": "template",
            "data_basis": "sintetis",
            "peringatan": SIMULATION_WARNING,
        }
    return success("Penjelasan hasil berhasil disiapkan", _simulation_metadata(data))

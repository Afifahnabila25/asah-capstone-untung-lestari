from datetime import date

from app.core.time import today_wib
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.pdf_dokumen import buat_invoice, buat_nota_pembelian, buat_surat_jalan
from app.core.responses import error, success

router = APIRouter(tags=["Riwayat, biaya, dokumen"])


def _raise(code_status: int, message: str, code: str, details=None):
    raise HTTPException(status_code=code_status, detail=error(message, code, details))


def _num(value) -> float:
    return float(value or 0)


class ExpenseBody(BaseModel):
    tanggal: date
    jenis_biaya: str = Field(min_length=1, max_length=120)
    jumlah: float = Field(gt=0)
    keterangan: str = ""

    @field_validator("jenis_biaya")
    @classmethod
    def jenis_tidak_boleh_kosong(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Jenis biaya wajib diisi")
        return value


@router.get("/biaya-operasional")
def list_expenses(_:dict=Depends(get_current_user),db:Session=Depends(get_db)):
    rows=[dict(x) for x in db.execute(text("""
      SELECT id,tanggal,jenis_biaya,jumlah,keterangan
      FROM biaya_operasional ORDER BY tanggal DESC,id DESC
    """)).mappings().all()]
    for row in rows:
        row["id"]=int(row["id"]);row["jumlah"]=_num(row["jumlah"])
    return success("Data biaya berhasil diambil",rows)


@router.post("/biaya-operasional",status_code=201)
def create_expense(body:ExpenseBody,user:dict=Depends(get_current_user),db:Session=Depends(get_db)):
    if body.tanggal>today_wib():
        _raise(422,"Data tidak valid","VALIDATION_ERROR",[{"field":"tanggal","message":"Tanggal tidak boleh di masa depan"}])
    row=db.execute(text("""
      INSERT INTO biaya_operasional(tanggal,jenis_biaya,jumlah,keterangan,created_by)
      VALUES(:tanggal,:jenis,:jumlah,:keterangan,:user_id)
      RETURNING id,tanggal,jenis_biaya,jumlah,keterangan
    """),{"tanggal":body.tanggal,"jenis":body.jenis_biaya.strip(),"jumlah":body.jumlah,
          "keterangan":body.keterangan,"user_id":int(user["id"])}).mappings().one()
    db.commit()
    result=dict(row);result["id"]=int(result["id"]);result["jumlah"]=_num(result["jumlah"])
    return success("Biaya berhasil dicatat",result)


@router.get("/riwayat")
def transaction_history(
    tanggal_mulai:date|None=None,
    tanggal_akhir:date|None=None,
    jenis_transaksi:str|None=None,
    page:int=Query(1,ge=1),
    limit:int=Query(10,ge=1,le=100),
    _:dict=Depends(get_current_user),
    db:Session=Depends(get_db),
):
    params={"mulai":tanggal_mulai,"akhir":tanggal_akhir}
    date_filter="(:mulai IS NULL OR t.tanggal>=:mulai) AND (:akhir IS NULL OR t.tanggal<=:akhir)"
    # UNION menghasilkan satu bentuk riwayat yang seragam sesuai tipe FE.
    rows=db.execute(text(f"""
      SELECT * FROM (
        SELECT 'pembelian'::text AS jenis_transaksi,p.id AS referensi_id,p.tanggal,
          COALESCE(string_agg(DISTINCT s.nama, ', '),'Pembelian') AS keterangan,
          p.total_berat_gabah AS berat,p.total_pembelian AS nilai
        FROM pembelian p LEFT JOIN lots l ON l.pembelian_id=p.id
        LEFT JOIN pengepul s ON s.id=l.pengepul_id
        GROUP BY p.id
        UNION ALL
        SELECT 'pengeringan',d.id,d.tanggal_mulai,
          'Kloter pengeringan #'||d.id::text,d.total_berat_gabah,NULL::numeric
        FROM kloter_pengeringan d
        UNION ALL
        SELECT 'penggilingan',m.id,m.tanggal_mulai,
          'Kloter penggilingan #'||m.id::text,m.total_berat_gabah,NULL::numeric
        FROM kloter_penggilingan m
        UNION ALL
        SELECT 'hasil_produksi',h.id,h.tanggal_produksi,
          'Hasil PK dari kloter #'||h.kloter_penggilingan_id::text,h.berat_pk AS berat_pk,NULL::numeric
        FROM hasil_produksi h
        UNION ALL
        SELECT 'penjualan',j.id,j.tanggal,COALESCE(f.nama,'Penjualan'),
          j.berat_pk AS berat_pk,j.total_penjualan
        FROM penjualan j LEFT JOIN pabrik f ON f.id=j.pabrik_id
        UNION ALL
        SELECT 'biaya',b.id,b.tanggal,b.jenis_biaya||CASE WHEN b.keterangan='' THEN '' ELSE ' · '||b.keterangan END,
          NULL::numeric,b.jumlah
        FROM biaya_operasional b
      ) t
      WHERE {date_filter} AND (CAST(:jenis AS text) IS NULL OR t.jenis_transaksi=CAST(:jenis AS text))
      ORDER BY t.tanggal DESC,t.referensi_id DESC
      LIMIT :limit OFFSET :offset
    """),{**params,"jenis":jenis_transaksi,"limit":limit,"offset":(page-1)*limit}).mappings().all()
    result=[]
    for row in rows:
        result.append({
          "jenis_transaksi":row["jenis_transaksi"],"referensi_id":int(row["referensi_id"]),
          "tanggal":str(row["tanggal"]),"keterangan":row["keterangan"],
          "berat":_num(row["berat"]) if row["berat"] is not None else None,
          "nilai":_num(row["nilai"]) if row["nilai"] is not None else None,
        })
    return success("Riwayat berhasil diambil",result)


def _pdf_response(content: bytes, filename: str) -> Response:
    return Response(
        content=content,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/dokumen/pembelian/{item_id}/nota")
def purchase_note(item_id:int, _:dict=Depends(get_current_user),db:Session=Depends(get_db)):
    purchase=db.execute(text("""
      SELECT id,tanggal,tipe_nota,total_berat_gabah,total_pembelian,catatan
      FROM pembelian WHERE id=:id
    """),{"id":item_id}).mappings().first()
    if not purchase:_raise(404,"Pembelian tidak ditemukan","NOT_FOUND",None)
    lines=db.execute(text("""
      SELECT s.nama,l.berat_awal,l.harga_per_kg,l.total_harga
      FROM lots l JOIN pengepul s ON s.id=l.pengepul_id
      WHERE l.pembelian_id=:id ORDER BY l.id
    """),{"id":item_id}).mappings().all()
    return _pdf_response(buat_nota_pembelian(purchase, lines), f"nota-pembelian-{item_id}.pdf")


def _sale_document(item_id:int,kind:str,db:Session):
    sale=db.execute(text("""
      SELECT j.id,j.tanggal,j.berat_pk,j.harga_per_kg,j.total_penjualan,j.catatan,
             f.nama,f.alamat,f.no_telepon
      FROM penjualan j JOIN pabrik f ON f.id=j.pabrik_id WHERE j.id=:id
    """),{"id":item_id}).mappings().first()
    if not sale:_raise(404,"Penjualan tidak ditemukan","NOT_FOUND",None)
    if kind=="invoice":
        return _pdf_response(buat_invoice(sale), f"invoice-penjualan-{item_id}.pdf")
    return _pdf_response(buat_surat_jalan(sale), f"surat-jalan-{item_id}.pdf")


@router.get("/dokumen/penjualan/{item_id}/invoice")
def sales_invoice(item_id:int, _:dict=Depends(get_current_user),db:Session=Depends(get_db)):
    return _sale_document(item_id,"invoice",db)


@router.get("/dokumen/penjualan/{item_id}/surat-jalan")
def delivery_note(item_id:int, _:dict=Depends(get_current_user),db:Session=Depends(get_db)):
    return _sale_document(item_id,"surat-jalan",db)

import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError } from "./client";

type FieldIssue = { field: string; message: string };

/**
 * Membaca `error.details` 422 ke daftar {field, message}.
 * Bentuk final belum disepakati (kontrak §4.5), jadi dua bentuk diterima:
 *  - [{ field: "pengepul.0.berat_gabah", message }]
 *  - bawaan FastAPI: [{ loc: ["body","pengepul",0,"berat_gabah"], msg }]
 */
export function readFieldIssues(details: unknown): FieldIssue[] {
  if (!Array.isArray(details)) return [];
  return details.flatMap((d): FieldIssue[] => {
    if (d && typeof d === "object") {
      const o = d as Record<string, unknown>;
      if (typeof o.field === "string") return [{ field: o.field, message: String(o.message ?? "Isian tidak valid") }];
      if (Array.isArray(o.loc)) {
        const parts = o.loc.filter((p) => p !== "body").map(String);
        return [{ field: parts.join("."), message: String(o.msg ?? "Isian tidak valid") }];
      }
    }
    return [];
  });
}

/** Memasang error 422 ke field form. Mengembalikan true jika ada yang terpasang. */
export function applyServerErrors<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>): boolean {
  if (!(err instanceof ApiError) || err.status !== 422) return false;
  const issues = readFieldIssues(err.details);
  issues.forEach((i) => setError(i.field as Path<T>, { type: "server", message: i.message }));
  return issues.length > 0;
}

/** Pesan yang aman ditampilkan untuk error apa pun. */
export function pesanError(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return "Terjadi kesalahan. Coba lagi.";
}

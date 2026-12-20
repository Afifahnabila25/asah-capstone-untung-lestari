"use client";
import { useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Alert } from "@/components/ui/states";
import { ApiError } from "@/lib/api/client";
import { pesanError } from "@/lib/api/errors";

/**
 * Tombol hapus + lembar konfirmasi yang menyebut dampaknya (kontrak §6.6).
 * Penolakan BE (mis. 409 karena data masih dipakai) ditampilkan apa adanya di lembar.
 */
export function TombolHapus({
  judul,
  dampak,
  jalankan,
  onSelesai,
  label = "Hapus",
  size = "md",
  block,
}: {
  judul: string;
  dampak: ReactNode;
  jalankan: () => Promise<unknown>;
  onSelesai?: () => void;
  label?: string;
  size?: "md" | "sm";
  block?: boolean;
}) {
  const [buka, setBuka] = useState(false);
  const [jalan, setJalan] = useState(false);
  const [gagal, setGagal] = useState<string | null>(null);

  async function ya() {
    setJalan(true);
    setGagal(null);
    try {
      await jalankan();
      setBuka(false);
      onSelesai?.();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return;
      setGagal(pesanError(e));
    } finally {
      setJalan(false);
    }
  }

  return (
    <>
      <Button
        variant="danger-ghost"
        size={size}
        block={block}
        className="border border-danger/25 bg-surface"
        icon={<Trash2 className={size === "sm" ? "size-4" : "size-5"} aria-hidden />}
        onClick={() => {
          setGagal(null);
          setBuka(true);
        }}
      >
        {label}
      </Button>
      <Sheet open={buka} onClose={() => !jalan && setBuka(false)} title={judul}>
        <div className="text-base text-ink">{dampak}</div>
        {gagal && (
          <div className="mt-4">
            <Alert title="Belum bisa dihapus">{gagal}</Alert>
          </div>
        )}
        <div className="mt-5 grid grid-cols-2 gap-3 pb-2">
          <Button variant="secondary" onClick={() => setBuka(false)} disabled={jalan}>
            Batal
          </Button>
          <Button variant="danger" loading={jalan} onClick={ya}>
            {jalan ? "Menghapus…" : "Ya, hapus"}
          </Button>
        </div>
      </Sheet>
    </>
  );
}

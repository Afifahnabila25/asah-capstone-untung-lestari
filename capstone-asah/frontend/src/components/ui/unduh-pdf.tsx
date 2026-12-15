"use client";
import { useState } from "react";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiFile } from "@/lib/api/client";
import { pesanError } from "@/lib/api/errors";

/** Mengambil dokumen PDF dari BE (§23) dengan sesi yang sama, lalu membukanya di tab baru. */
export function UnduhPdf({ path, label, namaFile }: { path: string; label: string; namaFile: string }) {
  const toast = useToast();
  const [jalan, setJalan] = useState(false);

  async function unduh() {
    // Tab dibuka lebih dulu (masih dalam ketukan pengguna) agar tidak diblokir browser.
    const tab = window.open("", "_blank");
    setJalan(true);
    try {
      const blob = await apiFile(path);
      const url = URL.createObjectURL(blob);
      if (tab) {
        tab.location.href = url;
      } else {
        const a = document.createElement("a");
        a.href = url;
        a.download = namaFile;
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      tab?.close();
      if (!(e instanceof ApiError && e.status === 401)) toast("error", `${label} belum bisa dibuat. ${pesanError(e)}`);
    } finally {
      setJalan(false);
    }
  }

  return (
    <Button variant="secondary" block loading={jalan} icon={<FileText className="size-5" aria-hidden />} onClick={unduh}>
      {jalan ? "Menyiapkan…" : label}
    </Button>
  );
}

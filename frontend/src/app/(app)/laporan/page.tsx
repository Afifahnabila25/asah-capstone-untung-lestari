/**
 * Halaman Laporan (embed Looker Studio). Berdiri sendiri.
 * Ganti laporan: ubah ID_LAPORAN dan ID_HALAMAN.
 * Hapus fitur: hapus folder ini dan baris "/laporan" di components/layout/nav-items.ts.
 */
import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClasses } from "@/components/ui/button";

const ID_LAPORAN = "2fc40fe0-f216-44e6-9187-656c117b1fe8";
const ID_HALAMAN = "p_wxczxqf49d";

const JALUR = `reporting/${ID_LAPORAN}/page/${ID_HALAMAN}`;
const URL_SEMAT = `https://datastudio.google.com/embed/${JALUR}`;
const URL_BUKA = `https://datastudio.google.com/${JALUR}`;

export const metadata: Metadata = { title: "Laporan" };

export default function Page() {
  return (
    <>
      <PageHeader title="Laporan" />
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-10 lg:px-8">
        <p className="text-base text-ink-2">
          Laporan berasal dari Google Looker Studio, angka dapat berbeda dengan
          catatan di aplikasi.
        </p>

        <a
          href={URL_BUKA}
          target="_blank"
          rel="noreferrer"
          className={buttonClasses({ block: true }) + " mt-4 lg:w-auto"}
        >
          <ExternalLink className="size-5" aria-hidden /> Buka laporan di tab
          baru
        </a>

        {/* Di ponsel tampil sebagai pratinjau kecil; untuk membaca angkanya, buka di tab baru. */}
        <iframe
          src={URL_SEMAT}
          title="Laporan Looker Studio"
          loading="lazy"
          allowFullScreen
          sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          className="mt-4 aspect-[600/379] w-full rounded-card border border-line bg-surface"
        />
      </div>
    </>
  );
}

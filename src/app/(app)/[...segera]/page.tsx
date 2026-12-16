import Link from "next/link";
import { notFound } from "next/navigation";
import { Hammer } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import { allNavItems } from "@/components/layout/nav-items";

/**
 * Halaman sementara: path-nya acak dan memanggil notFound() untuk path di luar menu,
 * sehingga Next tidak bisa memvalidasi instant navigation di sini. Dilewati saja;
 * setiap modul yang dibangun akan punya route sendiri.
 */
export const instant = false;

/** Halaman yang ada di menu tetapi belum dibangun pada tahap ini. */
export default async function SegeraPage({
  params,
}: PageProps<"/[...segera]">) {
  const { segera } = await params;
  const href = "/" + segera.join("/");
  const item = allNavItems.find(
    (i) => href === i.href || href.startsWith(i.href + "/"),
  );
  // Menu yang sudah punya halaman tidak boleh jatuh ke sini (mis. /pengepul/1/xyz): itu 404 biasa.
  if (!item || item.ready) notFound();
  return (
    <>
      <PageHeader title={item.label} />
      <div className="mx-auto flex max-w-md flex-col items-center px-6 py-16 text-center">
        <div className="mb-4 grid size-14 place-items-center rounded-full bg-brand-tint text-brand">
          <Hammer className="size-7" aria-hidden />
        </div>
        <p className="text-lg font-bold text-ink">
          Halaman {item.label} sedang dibuat
        </p>
        <p className="mt-1 text-base text-ink-2">
          Menu lain sudah bisa dipakai, misalnya pencatatan pembelian gabah.
        </p>
        <Link href="/pembelian/baru" className={buttonClasses() + " mt-6"}>
          Catat Pembelian Gabah
        </Link>
      </div>
    </>
  );
}

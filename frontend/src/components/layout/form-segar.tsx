"use client";
import { Fragment, useLayoutEffect, useState, type ReactNode } from "react";

/**
 * Dengan cacheComponents, halaman yang ditinggalkan hanya disembunyikan dan state-nya disimpan.
 * Untuk form pencatatan itu berbahaya: isian lama bisa terkirim dua kali, dan daftar lot jadi basi.
 * Cleanup efek berjalan saat halaman disembunyikan, lalu form dipasang ulang dari awal.
 */
export function FormSegar({ children }: { children: ReactNode }) {
  const [kunci, setKunci] = useState(0);
  useLayoutEffect(() => () => setKunci((k) => k + 1), []);
  return <Fragment key={kunci}>{children}</Fragment>;
}

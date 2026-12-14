export const env = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
  /** "on" = pakai data contoh (MSW). Default on selama BE belum siap. */
  mocking: (process.env.NEXT_PUBLIC_API_MOCKING ?? "on") === "on",
};

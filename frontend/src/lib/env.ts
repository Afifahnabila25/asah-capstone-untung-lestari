export const env = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
  /**
   * Mode mock hanya aktif jika diminta secara eksplisit.
   * Untuk local development, frontend diarahkan ke backend nyata.
   */
  mocking: (process.env.NEXT_PUBLIC_API_MOCKING ?? "off") === "on",
};

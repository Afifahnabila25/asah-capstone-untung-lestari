/**
 * Adapter autentikasi. Metode final (JWT vs cookie) masih TBD di kontrak §8,
 * jadi seluruh detail token disembunyikan di sini. Untuk beralih ke cookie,
 * cukup ganti `authAdapter` dengan versi yang memakai credentials: "include".
 */
const KEY = "ul.token";

export type AuthAdapter = {
  decorate(init: RequestInit): RequestInit;
  save(token: string): void;
  clear(): void;
  hasSession(): boolean;
};

let memoryToken: string | null = null;

export const tokenAdapter: AuthAdapter = {
  decorate(init) {
    const token = memoryToken ?? (typeof window !== "undefined" ? sessionStorage.getItem(KEY) : null);
    if (!token) return init;
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    return { ...init, headers };
  },
  save(token) {
    memoryToken = token;
    sessionStorage.setItem(KEY, token);
  },
  clear() {
    memoryToken = null;
    if (typeof window !== "undefined") sessionStorage.removeItem(KEY);
  },
  hasSession() {
    return Boolean(memoryToken ?? (typeof window !== "undefined" ? sessionStorage.getItem(KEY) : null));
  },
};

export const authAdapter: AuthAdapter = tokenAdapter;

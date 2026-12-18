import type { ApiResponse } from "@/types/api";
import { env } from "@/lib/env";
import { authAdapter } from "@/lib/auth";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiInit = Omit<RequestInit, "body"> & {
  body?: unknown;
  timeoutMs?: number;
  query?: Record<string, string | number | undefined>;
};

const PESAN_JARINGAN = "Tidak bisa terhubung ke server. Periksa sinyal internet, lalu coba lagi.";
const PESAN_SERVER = "Server sedang bermasalah. Data Anda belum tersimpan, coba lagi sebentar lagi.";

/** Fetch dengan base URL, query, timeout, dan header auth; error jaringan menjadi ApiError. */
async function panggil(path: string, init: ApiInit, accept: string): Promise<Response> {
  const { body, timeoutMs = 15000, query, ...rest } = init;
  const baseUrl = env.apiBaseUrl.replace(/\/+$/, "");
  if (!baseUrl) {
    throw new ApiError(0, "API_BASE_URL_MISSING", "Alamat backend belum dikonfigurasi. Atur NEXT_PUBLIC_API_BASE_URL pada environment frontend.", null);
  }

  let url: URL;
  try {
    url = new URL(`${baseUrl}${path}`);
  } catch {
    throw new ApiError(0, "INVALID_API_BASE_URL", "Alamat backend tidak valid. Periksa NEXT_PUBLIC_API_BASE_URL.", null);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ApiError(0, "INVALID_API_BASE_URL", "Alamat backend harus menggunakan HTTP atau HTTPS.", null);
  }
  if (query) {
    for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers = new Headers(rest.headers);
  headers.set("Accept", accept);
  if (body !== undefined) headers.set("Content-Type", "application/json");

  try {
    return await fetch(
      url,
      authAdapter.decorate({
        ...rest,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      }),
    );
  } catch (e) {
    const timeout = e instanceof DOMException && e.name === "AbortError";
    throw new ApiError(0, timeout ? "TIMEOUT" : "NETWORK_ERROR", timeout ? "Server terlalu lama menjawab. Coba lagi." : PESAN_JARINGAN, null);
  } finally {
    clearTimeout(timer);
  }
}

async function bacaJson<T>(res: Response): Promise<ApiResponse<T> | null> {
  try {
    return (await res.json()) as ApiResponse<T>;
  } catch {
    return null;
  }
}

/** Membuat ApiError dari response gagal; 401 menghapus sesi dan mengarahkan ke /login. */
function jadiError(res: Response, path: string, json: ApiResponse<unknown> | null): ApiError {
  if (res.status === 401 && !path.endsWith("/auth/login")) {
    authAdapter.clear();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      // Di luar React (tanpa router): muat ulang penuh agar cache data sesi lama ikut bersih.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/login?next=${next}`);
    }
  }
  const fallback = res.status >= 500 ? PESAN_SERVER : "Permintaan tidak dapat diproses.";
  if (json && json.success === false) {
    return new ApiError(res.status, json.error?.code ?? "UNKNOWN", json.message || fallback, json.error?.details ?? null);
  }
  return new ApiError(res.status, "UNKNOWN", fallback, null);
}

/**
 * Wrapper fetch untuk semua panggilan API.
 * - menggabungkan base URL + header auth (lewat authAdapter)
 * - membuka envelope { success, message, data } dan mengembalikan `data`
 * - melempar ApiError dengan code/details dari envelope error
 * - 401 menghapus sesi dan mengarahkan ke /login
 */
export async function api<T>(path: string, init: ApiInit = {}): Promise<T> {
  const res = await panggil(path, init, "application/json");
  if (res.status === 204) return undefined as T;
  const json = await bacaJson<T>(res);
  if (!res.ok || !json || json.success === false) throw jadiError(res, path, json);
  return json.data;
}

/** Untuk response berupa file (dokumen PDF §23). Error tetap dibaca sebagai envelope JSON. */
export async function apiFile(path: string, init: ApiInit = {}): Promise<Blob> {
  const res = await panggil(path, { timeoutMs: 30000, ...init }, "application/pdf, application/json");
  if (!res.ok) throw jadiError(res, path, await bacaJson(res));
  return res.blob();
}

import "server-only";

export type AuthorizationResult =
  | { authorized: true }
  | { authorized: false; status: 401 | 403 | 503; code: string };

export async function authorizeLiveRequest(request: Request): Promise<AuthorizationResult> {
  if (process.env.NODE_ENV === "development" && process.env.DASHBOARD_LOCAL_LIVE === "1") {
    return { authorized: true };
  }
  const header = request.headers.get("authorization");
  const match = header?.match(/^Bearer ([^\s]{1,8192})$/i);
  if (!match) return { authorized: false, status: 401, code: "AUTH_REQUIRED" };
  try {
    const response = await fetch("https://capstoneasahbackend.vercel.app/api/v1/auth/me", {
      headers: { Authorization: `Bearer ${match[1]}`, Accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 401 || response.status === 403) {
      return { authorized: false, status: 401, code: "INVALID_SESSION" };
    }
    if (!response.ok) return { authorized: false, status: 503, code: "AUTH_UNAVAILABLE" };
    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null || !("success" in body) || body.success !== true ||
        !("data" in body) || typeof body.data !== "object" || body.data === null ||
        !("id" in body.data) || !["number", "string"].includes(typeof body.data.id) ||
        !("username" in body.data) || typeof body.data.username !== "string" || !body.data.username) {
      return { authorized: false, status: 401, code: "INVALID_SESSION" };
    }
    // A successful auth/me response identifies an active authenticated account.
    return { authorized: true };
  } catch {
    return { authorized: false, status: 503, code: "AUTH_UNAVAILABLE" };
  }
}

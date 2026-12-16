import "server-only";

/** Placeholder for the agreed server-side token verifier. */
export type AuthorizationResult =
  | { authorized: true }
  | { authorized: false; reason: "authentication_unavailable" };

export function authorizeLiveRequest(): AuthorizationResult {
  if (process.env.NODE_ENV === "development" && process.env.DASHBOARD_LOCAL_LIVE === "1") {
    return { authorized: true };
  }
  return { authorized: false, reason: "authentication_unavailable" };
}

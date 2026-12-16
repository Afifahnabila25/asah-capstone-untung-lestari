export function isTransientConnectionError(error: unknown): boolean {
  const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
  if (["ECONNRESET", "EPIPE", "ETIMEDOUT", "ECONNREFUSED"].includes(String(code))) return true;
  return error instanceof Error && ["Connection terminated unexpectedly", "Connection terminated"].includes(error.message);
}

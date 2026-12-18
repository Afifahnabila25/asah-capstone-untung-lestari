import { describe, expect, it } from "vitest";
import { isTransientConnectionError } from "../src/lib/server/transient-error";

describe("kegagalan koneksi sementara", () => {
  it("mencoba ulang hanya kesalahan jaringan yang dikenal", () => {
    expect(isTransientConnectionError({code:"ECONNRESET"})).toBe(true);
    expect(isTransientConnectionError({code:"ETIMEDOUT"})).toBe(true);
    expect(isTransientConnectionError(new Error("Connection terminated unexpectedly"))).toBe(true);
    expect(isTransientConnectionError({code:"42501"})).toBe(false);
    expect(isTransientConnectionError(new Error("bad query"))).toBe(false);
  });
});

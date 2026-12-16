import { describe, expect, it } from "vitest";
import { validateReportQuery } from "../src/lib/metrics/validate-report-query";

describe("validasi parameter laporan", () => {
  it("menerima rentang inklusif dan filter yang berlaku", () => {
    expect(validateReportQuery("procurement", new URLSearchParams("from=2026-02-01&to=2026-02-28&supplierId=42"))).toBeNull();
  });
  it("menolak tanggal, filter, dan parameter berulang yang tidak valid", () => {
    expect(validateReportQuery("overview", new URLSearchParams("from=2026-02-30&to=2026-03-01"))).not.toBeNull();
    expect(validateReportQuery("overview", new URLSearchParams("from=2026-01-01&to=2026-02-01&supplierId=1"))).not.toBeNull();
    expect(validateReportQuery("financial", new URLSearchParams("from=2026-01-01&from=2026-01-02&to=2026-02-01"))).not.toBeNull();
    expect(validateReportQuery("financial", new URLSearchParams("from=2026-01-01&to=2026-02-01&pageSize=101"))).not.toBeNull();
  });
});

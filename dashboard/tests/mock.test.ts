import { describe, expect, it } from "vitest";
import { formatNumber, kg, percent, rupiah } from "../src/lib/format";
import { inPeriod, purchases, ratio, stockAt, sum } from "../src/lib/metrics/mock";

describe("format", () => {
  it("formats Indonesian values and undefined ratios", () => {
    expect(formatNumber(1234.5)).toBe("1.234,5");
    expect(rupiah(12000)).toBe("Rp12.000");
    expect(kg(1250)).toBe("1.250 kg");
    expect(percent(null)).toBe("—");
  });
});
describe("mock calculations", () => {
  it("filters dates inclusively and keeps distinct combined invoices", () => {
    const selected = inPeriod(purchases, "2026-03-11", "2026-03-11");
    expect(selected).toHaveLength(2);
    expect(new Set(selected.map(item => item.id)).size).toBe(1);
    expect(sum(selected, item => item.value)).toBe(18600000);
  });
  it("handles empty periods, zero denominators and stock history", () => {
    expect(inPeriod(purchases,"2025-01-01","2025-01-31")).toEqual([]);
    expect(ratio(2,0)).toBeNull();
    expect(stockAt("2026-01-01")).toBe(500);
    expect(stockAt("2026-01-31")).toBe(930);
  });
});

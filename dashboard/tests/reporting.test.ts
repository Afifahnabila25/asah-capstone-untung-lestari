import { describe, expect, it } from "vitest";
import { productionTotals, stockBalance, weightedPrice } from "../src/lib/metrics/reporting";

describe("agregasi laporan", () => {
  it("menghitung harga tertimbang dari total dan menjaga NULL", () => {
    expect(weightedPrice([{weight: 1, value: 10}, {weight: 9, value: 180}])).toBe(19);
    expect(weightedPrice([{weight: 0, value: 0}])).toBeNull();
    expect(weightedPrice([{weight: 1, value: null}])).toBeNull();
    expect(weightedPrice([])).toBeNull();
  });
  it("menghitung rendemen tertimbang dan mengecualikan hasil tidak valid", () => {
    const result = productionTotals([
      {status:"selesai", input:10, output:9, resultCount:1},
      {status:"selesai", input:90, output:45, resultCount:1},
      {status:"selesai", input:50, output:null, resultCount:0},
      {status:"selesai", input:50, output:20, resultCount:2},
      {status:"proses", input:20, output:10, resultCount:1},
    ], "selesai");
    expect(result).toEqual({input:100, output:54, yieldPercent:54, completedWithoutResult:1, multipleResults:1});
  });
  it("menghitung saldo awal, batas inklusif dan saldo negatif", () => {
    const facts = [
      {date:"2026-01-01",amount:10,direction:"in" as const},
      {date:"2026-02-01",amount:3,direction:"in" as const},
      {date:"2026-02-28",amount:20,direction:"out" as const},
      {date:"2026-03-01",amount:100,direction:"in" as const},
    ];
    expect(stockBalance(facts,"2026-02-01","2026-02-28")).toEqual({opening:10,incoming:3,outgoing:20,closing:-7});
    expect(stockBalance([...facts,{date:"2026-01-15",amount:1,direction:"unknown"}],"2026-02-01","2026-02-28").closing).toBeNull();
  });
});

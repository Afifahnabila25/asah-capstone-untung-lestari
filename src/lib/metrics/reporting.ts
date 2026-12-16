/** Calculations for local fixtures. Database values require decimal arithmetic on the server. */
export interface WeightedFact { weight: number | null; value: number | null }
export interface BatchFact { status: string; input: number | null; output: number | null; resultCount: number }
export interface StockFact { date: string; amount: number | null; direction: "in" | "out" | "unknown" }

export function weightedPrice(facts: WeightedFact[]): number | null {
  if (facts.length === 0 || facts.some(fact => fact.weight === null || fact.value === null)) return null;
  const weight = facts.reduce((total, fact) => total + (fact.weight ?? 0), 0);
  const value = facts.reduce((total, fact) => total + (fact.value ?? 0), 0);
  return weight > 0 ? value / weight : null;
}

export function productionTotals(facts: BatchFact[], completedStatus: string) {
  const eligible = facts.filter(fact => fact.status === completedStatus && fact.resultCount === 1 &&
    fact.input !== null && fact.input > 0 && fact.output !== null);
  const input = eligible.reduce((total, fact) => total + (fact.input ?? 0), 0);
  const output = eligible.reduce((total, fact) => total + (fact.output ?? 0), 0);
  return {
    input, output, yieldPercent: input > 0 ? 100 * output / input : null,
    completedWithoutResult: facts.filter(fact => fact.status === completedStatus && fact.resultCount === 0).length,
    multipleResults: facts.filter(fact => fact.resultCount > 1).length,
  };
}

export function stockBalance(facts: StockFact[], from: string, to: string) {
  const relevant = facts.filter(fact => fact.date <= to);
  if (relevant.some(fact => fact.amount === null || fact.direction === "unknown")) {
    return { opening: null, incoming: null, outgoing: null, closing: null };
  }
  const total = (items: StockFact[]) => items.reduce((sum, item) => sum +
    (item.direction === "in" ? item.amount ?? 0 : -(item.amount ?? 0)), 0);
  const before = relevant.filter(fact => fact.date < from);
  const period = relevant.filter(fact => fact.date >= from);
  const incoming = period.filter(fact => fact.direction === "in").reduce((sum, item) => sum + (item.amount ?? 0), 0);
  const outgoing = period.filter(fact => fact.direction === "out").reduce((sum, item) => sum + (item.amount ?? 0), 0);
  const opening = total(before);
  return { opening, incoming, outgoing, closing: opening + incoming - outgoing };
}

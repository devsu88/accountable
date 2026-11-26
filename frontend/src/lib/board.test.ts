import { describe, expect, it } from "vitest";
import type { Deal, Stage } from "../api/types";
import { applyMove, boardTotals, fullIndex, toColumns, totals, visibleDeals } from "./board";

const probabilities: Record<Stage, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
};
const ctx = { today: "2026-11-25", probabilities };

function deal(id: number, stage: Stage, position: number, value = 1000, extra: Partial<Deal> = {}): Deal {
  return {
    id,
    name: `D${id}`,
    organization_id: 1,
    organization_name: "Acme",
    contact_id: null,
    contact_name: null,
    stage,
    value,
    probability: probabilities[stage],
    expected_revenue: (value * probabilities[stage]) / 100,
    close_date: null,
    position,
    created_at: "2026-01-01T00:00:00",
    ...extra,
  };
}

const deals = [
  deal(1, "qualified", 0),
  deal(2, "qualified", 1),
  deal(3, "qualified", 2),
  deal(4, "proposal", 0, 4000),
  deal(5, "proposal", 1, 2000),
  deal(6, "won", 0, 9000, { close_date: "2026-11-01" }),
];
const names = (list: Deal[], stage: Stage) => toColumns(list)[stage].map((d) => d.id);

describe("applyMove", () => {
  it("reorders within a column", () => {
    const moved = applyMove(deals, 1, "qualified", 2, ctx);
    expect(names(moved, "qualified")).toEqual([2, 3, 1]);
    expect(toColumns(moved).qualified.map((d) => d.position)).toEqual([0, 1, 2]);
  });

  it("moves between columns, renumbers both, and applies the new stage's probability", () => {
    const moved = applyMove(deals, 2, "proposal", 1, ctx);
    expect(names(moved, "qualified")).toEqual([1, 3]);
    expect(names(moved, "proposal")).toEqual([4, 2, 5]);
    const card = moved.find((d) => d.id === 2)!;
    expect(card.stage).toBe("proposal");
    expect(card.probability).toBe(50);
    expect(card.expected_revenue).toBe(500);
    expect(toColumns(moved).qualified.map((d) => d.position)).toEqual([0, 1]);
    expect(toColumns(moved).proposal.map((d) => d.position)).toEqual([0, 1, 2]);
  });

  it("moves to the end of a column, and clamps an index past the end", () => {
    expect(names(applyMove(deals, 1, "proposal", 2, ctx), "proposal")).toEqual([4, 5, 1]);
    expect(names(applyMove(deals, 1, "proposal", 50, ctx), "proposal")).toEqual([4, 5, 1]);
    expect(names(applyMove(deals, 1, "negotiation", 0, ctx), "negotiation")).toEqual([1]);
  });

  it("leaves the board alone when a card is dropped in its own place", () => {
    expect(applyMove(deals, 2, "qualified", 1, ctx)).toEqual(deals);
  });

  it("sets today as the close date when moved to Won or Lost, but not for open stages", () => {
    expect(applyMove(deals, 1, "won", 0, ctx).find((d) => d.id === 1)!.close_date).toBe("2026-11-25");
    expect(applyMove(deals, 1, "lost", 0, ctx).find((d) => d.id === 1)!.probability).toBe(0);
    expect(applyMove(deals, 1, "proposal", 0, ctx).find((d) => d.id === 1)!.close_date).toBeNull();
  });

  it("does not change the input", () => {
    const copy = structuredClone(deals);
    applyMove(deals, 1, "won", 0, ctx);
    expect(deals).toEqual(copy);
  });
});

describe("totals", () => {
  it("works out a column's count, value and expected revenue after a move", () => {
    const before = totals(toColumns(deals).proposal);
    expect(before).toEqual({ count: 2, value: 6000, expected: 3000 });
    const after = totals(toColumns(applyMove(deals, 3, "proposal", 0, ctx)).proposal);
    expect(after).toEqual({ count: 3, value: 7000, expected: 3500 });
  });

  it("counts open stages only in the board totals", () => {
    expect(boardTotals(deals)).toEqual({ count: 5, value: 9000, expected: 750 + 2000 + 1000 });
  });

  it("removes a deal from the open totals when it moves to Won", () => {
    const moved = applyMove(deals, 4, "won", 0, ctx);
    expect(boardTotals(moved).count).toBe(4);
    expect(boardTotals(moved).value).toBe(5000);
  });
});

describe("hiding old closed deals", () => {
  const closed = [
    deal(10, "won", 0, 1, { close_date: "2026-11-20" }),
    deal(11, "won", 1, 1, { close_date: "2025-01-01" }),
    deal(12, "won", 2, 1, { close_date: "2026-09-01" }),
  ];

  it("shows only the last 90 days for Won and Lost, and everything for open stages", () => {
    expect(visibleDeals("won", closed, "2026-11-25").map((d) => d.id)).toEqual([10, 12]);
    expect(visibleDeals("qualified", deals, "2026-11-25")).toHaveLength(deals.length);
  });

  it("turns a visible drop place into a place among all deals", () => {
    const visible = visibleDeals("won", closed, "2026-11-25");
    expect(fullIndex(closed, visible, 0, 99)).toBe(0);
    expect(fullIndex(closed, visible, 1, 99)).toBe(2);
    expect(fullIndex(closed, visible, 2, 99)).toBe(3);
    expect(fullIndex(closed, [], 0, 99)).toBe(0);
  });
});

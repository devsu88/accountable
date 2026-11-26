import { addDays, format, parseISO } from "date-fns";
import type { Deal, Stage } from "../api/types";
import { ALL_STAGES, OPEN_STAGES, isOpen } from "./rules";

export type Columns = Record<Stage, Deal[]>;
export interface Totals {
  count: number;
  value: number;
  expected: number;
}

const byPosition = (a: Deal, b: Deal) => a.position - b.position || a.id - b.id;

/** Every stage's deals, in board order. */
export function toColumns(deals: Deal[]): Columns {
  const columns = Object.fromEntries(ALL_STAGES.map((s) => [s, [] as Deal[]])) as Columns;
  for (const deal of [...deals].sort(byPosition)) columns[deal.stage].push(deal);
  return columns;
}

/** Won and Lost show only deals closed in the last 90 days. */
export function visibleDeals(stage: Stage, deals: Deal[], today: string): Deal[] {
  if (isOpen(stage)) return deals;
  const since = format(addDays(parseISO(today), -90), "yyyy-MM-dd");
  return deals.filter((d) => !d.close_date || d.close_date >= since);
}

/**
 * The server numbers every deal in a column, but the board may hide old closed ones.
 * Turns "drop at this place among the visible cards" into a place among all of them.
 */
export function fullIndex(full: Deal[], visible: Deal[], visibleIndex: number, movingId: number): number {
  const all = full.filter((d) => d.id !== movingId);
  const shown = visible.filter((d) => d.id !== movingId);
  if (shown.length === 0) return 0;
  visibleIndex = Math.max(0, visibleIndex);
  if (visibleIndex >= shown.length) return all.findIndex((d) => d.id === shown[shown.length - 1].id) + 1;
  return all.findIndex((d) => d.id === shown[visibleIndex].id);
}

export interface MoveContext {
  today: string;
  probabilities: Record<Stage, number>;
}

/** What the server will do for a move, applied locally so the board answers at once. */
export function applyMove(deals: Deal[], dealId: number, stage: Stage, index: number, ctx: MoveContext): Deal[] {
  const moving = deals.find((d) => d.id === dealId);
  if (!moving) return deals;
  const columns = toColumns(deals);
  columns[moving.stage] = columns[moving.stage].filter((d) => d.id !== dealId);

  let moved = moving;
  if (stage !== moving.stage) {
    const probability = ctx.probabilities[stage];
    moved = {
      ...moving,
      stage,
      probability,
      expected_revenue: (moving.value * probability) / 100,
      close_date: isOpen(stage) ? moving.close_date : ctx.today,
    };
  }
  const target = columns[stage];
  target.splice(Math.max(0, Math.min(index, target.length)), 0, moved);

  const changed = new Map<number, Deal>();
  for (const key of new Set([moving.stage, stage])) {
    columns[key].forEach((deal, position) => changed.set(deal.id, { ...deal, position }));
  }
  return deals.map((d) => changed.get(d.id) ?? d);
}

export function totals(deals: Deal[]): Totals {
  return {
    count: deals.length,
    value: deals.reduce((sum, d) => sum + d.value, 0),
    expected: deals.reduce((sum, d) => sum + d.expected_revenue, 0),
  };
}

/** The board's headline figures count open deals only. */
export const boardTotals = (deals: Deal[]): Totals => totals(deals.filter((d) => OPEN_STAGES.includes(d.stage)));

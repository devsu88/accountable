import { addDays, format, parseISO } from "date-fns";
import type { Stage } from "../api/types";

export const OPEN_STAGES: Stage[] = ["new", "qualified", "proposal", "negotiation"];
export const ALL_STAGES: Stage[] = [...OPEN_STAGES, "won", "lost"];

export const STAGE_NAMES: Record<Stage, string> = {
  new: "New",
  qualified: "Qualified",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

export const isOpen = (stage: Stage) => OPEN_STAGES.includes(stage);

/** An open deal whose close date is before today. Dates are ISO `YYYY-MM-DD`, so they compare as text. */
export function isLate(stage: Stage, closeDate: string | null, today: string): boolean {
  return isOpen(stage) && closeDate !== null && closeDate < today;
}

export type FollowUpState = "overdue" | "upcoming" | "later" | "done";

export function followUpState(
  followUpDate: string | null,
  done: boolean,
  today: string,
): FollowUpState | null {
  if (!followUpDate) return null;
  if (done) return "done";
  if (followUpDate < today) return "overdue";
  const lastUpcoming = format(addDays(parseISO(today), 7), "yyyy-MM-dd");
  return followUpDate <= lastUpcoming ? "upcoming" : "later";
}

/** The one place the browser's own clock matters: the greeting. */
export function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

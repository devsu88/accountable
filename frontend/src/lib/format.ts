import { differenceInCalendarDays, differenceInMinutes, format, isSameDay, parseISO } from "date-fns";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** $12,500 */
export const money = (n: number) => usd.format(Math.round(n));

const trim = (n: number, digits: number) => n.toFixed(digits).replace(/\.?0+$/, "");

/** $1.24M, $556.4K, $950 */
export function shortMoney(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${trim(abs / 1_000_000, 2)}M`;
  if (abs >= 1_000) return `${sign}$${trim(abs / 1_000, 1)}K`;
  return `${sign}$${Math.round(abs)}`;
}

/** 75% */
export const percent = (n: number) => `${Math.round(n)}%`;

/** Nov 25, 2026 */
export const formatDate = (iso: string) => format(parseISO(iso), "MMM d, yyyy");

/** Nov 25, 2026, 9:30 AM */
export const formatDateTime = (iso: string) => format(parseISO(iso), "MMM d, yyyy, h:mm a");

/** Wednesday, Nov 25, 2026 */
export const formatLongDate = (iso: string) => format(parseISO(iso), "EEEE, MMM d, yyyy");

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "2 hours ago", "Yesterday", "3 days ago" */
export function relativeDate(iso: string, now: Date = new Date()): string {
  const then = parseISO(iso);
  if (then > now) return formatDate(iso);
  if (isSameDay(then, now)) {
    const minutes = differenceInMinutes(now, then);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${plural(minutes, "minute")} ago`;
    return `${plural(Math.floor(minutes / 60), "hour")} ago`;
  }
  const days = differenceInCalendarDays(now, then);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(iso);
}

/** "6 days overdue", "Today", "Tomorrow", "In 3 days" */
export function dueWording(date: string, today: string): string {
  const days = differenceInCalendarDays(parseISO(date), parseISO(today));
  if (days < 0) return `${plural(-days, "day")} overdue`;
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

/** The server's local "now" for form defaults: `YYYY-MM-DDTHH:mm`, using the server's date. */
export function nowForInput(today: string, clock: Date = new Date()): string {
  return `${today}T${format(clock, "HH:mm")}`;
}

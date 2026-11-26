import { describe, expect, it } from "vitest";
import { dueWording, formatDate, money, percent, relativeDate, shortMoney } from "./format";

describe("money", () => {
  it("shows full amounts with the currency", () => {
    expect(money(12500)).toBe("$12,500");
    expect(money(0)).toBe("$0");
    expect(money(1234567)).toBe("$1,234,567");
  });
  it("shortens big amounts", () => {
    expect(shortMoney(1240000)).toBe("$1.24M");
    expect(shortMoney(556400)).toBe("$556.4K");
    expect(shortMoney(950)).toBe("$950");
    expect(shortMoney(48500)).toBe("$48.5K");
    expect(shortMoney(250000)).toBe("$250K");
    expect(shortMoney(1200000)).toBe("$1.2M");
    expect(shortMoney(0)).toBe("$0");
  });
});

it("formats dates and percentages", () => {
  expect(formatDate("2026-11-25")).toBe("Nov 25, 2026");
  expect(formatDate("2026-11-25T09:30:00")).toBe("Nov 25, 2026");
  expect(percent(75)).toBe("75%");
  expect(percent(66.7)).toBe("67%");
});

describe("relativeDate", () => {
  const now = new Date("2026-11-25T15:00:00");
  it("uses hours and minutes on the same day", () => {
    expect(relativeDate("2026-11-25T13:00:00", now)).toBe("2 hours ago");
    expect(relativeDate("2026-11-25T14:30:00", now)).toBe("30 minutes ago");
    expect(relativeDate("2026-11-25T14:59:50", now)).toBe("Just now");
  });
  it("uses days after that", () => {
    expect(relativeDate("2026-11-24T23:00:00", now)).toBe("Yesterday");
    expect(relativeDate("2026-11-22T09:00:00", now)).toBe("3 days ago");
    expect(relativeDate("2026-11-01T09:00:00", now)).toBe("Nov 1, 2026");
  });
});

describe("dueWording", () => {
  const today = "2026-11-25";
  it("describes how far away a due date is", () => {
    expect(dueWording("2026-11-19", today)).toBe("6 days overdue");
    expect(dueWording("2026-11-24", today)).toBe("1 day overdue");
    expect(dueWording("2026-11-25", today)).toBe("Today");
    expect(dueWording("2026-11-26", today)).toBe("Tomorrow");
    expect(dueWording("2026-11-28", today)).toBe("In 3 days");
  });
});

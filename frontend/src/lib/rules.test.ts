import { describe, expect, it } from "vitest";
import { followUpState, greeting, isLate } from "./rules";

const today = "2026-11-25";

describe("isLate", () => {
  it("is late only for an open deal closing before today", () => {
    expect(isLate("proposal", "2026-11-24", today)).toBe(true);
    expect(isLate("proposal", "2026-11-25", today)).toBe(false);
    expect(isLate("proposal", "2026-11-26", today)).toBe(false);
    expect(isLate("proposal", null, today)).toBe(false);
    expect(isLate("won", "2026-01-01", today)).toBe(false);
    expect(isLate("lost", "2026-01-01", today)).toBe(false);
  });
});

describe("followUpState", () => {
  it("splits overdue, upcoming and later", () => {
    expect(followUpState("2026-11-24", false, today)).toBe("overdue");
    expect(followUpState("2026-11-25", false, today)).toBe("upcoming");
    expect(followUpState("2026-12-02", false, today)).toBe("upcoming");
    expect(followUpState("2026-12-03", false, today)).toBe("later");
  });
  it("handles done and missing follow-ups", () => {
    expect(followUpState("2026-11-24", true, today)).toBe("done");
    expect(followUpState(null, false, today)).toBeNull();
  });
  it("counts the week across a month end", () => {
    expect(followUpState("2026-12-02", false, "2026-11-25")).toBe("upcoming");
    expect(followUpState("2027-01-07", false, "2026-12-31")).toBe("upcoming");
    expect(followUpState("2027-01-08", false, "2026-12-31")).toBe("later");
  });
});

it("greets by time of day", () => {
  expect(greeting(new Date("2026-11-25T08:00:00"))).toBe("Good morning");
  expect(greeting(new Date("2026-11-25T11:59:00"))).toBe("Good morning");
  expect(greeting(new Date("2026-11-25T12:00:00"))).toBe("Good afternoon");
  expect(greeting(new Date("2026-11-25T17:59:00"))).toBe("Good afternoon");
  expect(greeting(new Date("2026-11-25T18:00:00"))).toBe("Good evening");
});

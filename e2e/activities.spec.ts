import { expect, getContacts, getDashboard, getDeals, test, toast } from "./fixtures";

async function dealWithContact(request: import("@playwright/test").APIRequestContext) {
  const deal = (await getDeals(request)).find(
    (d) => d.contact_id !== null && ["new", "qualified", "proposal", "negotiation"].includes(d.stage),
  )!;
  const contact = (await getContacts(request)).find((c) => c.id === deal.contact_id);
  return { deal, contact };
}

test("log a call with a follow-up: it shows in both timelines and on the dashboard, and can be ticked off", async ({
  page,
  request,
}) => {
  const { deal, contact } = await dealWithContact(request);
  const description = "Zed asked for revised pricing";

  await page.goto(`/deals/${deal.id}`);
  const log = page.getByRole("form", { name: "Log activity" });
  await log.getByRole("radio", { name: "Call" }).click();
  await log.getByLabel(/^Description/).fill(description);
  await log.getByLabel("Follow-up date").fill("2026-11-28"); // in 3 days
  await log.getByRole("button", { name: "Log activity" }).click();
  await expect(toast(page, "Activity logged")).toBeVisible();

  const dealTimeline = page.getByRole("region", { name: "Timeline" });
  await expect(dealTimeline.locator("li").first()).toContainText(description); // newest first
  await expect(dealTimeline.locator("li").first()).toContainText("Follow-up: In 3 days");
  await expect(log.getByLabel(/^Description/)).toHaveValue("");

  await page.goto(`/contacts/${contact.id}`);
  const contactTimeline = page.getByRole("region", { name: "Timeline" });
  await expect(contactTimeline.getByText(description)).toBeVisible();
  await expect(
    contactTimeline.locator("li").filter({ hasText: description }).getByRole("link", { name: deal.name }),
  ).toBeVisible();

  const before = (await getDashboard(request)).follow_ups.upcoming.length;
  await page.goto("/");
  const upcomingRow = page.getByTestId(/^follow-up-/).filter({ hasText: description });
  await expect(upcomingRow).toContainText("In 3 days");
  await expect(page.getByTestId("count-upcoming")).toHaveText(String(before));

  await page.getByRole("checkbox", { name: `Mark done: ${description}` }).click();
  await expect(upcomingRow).toHaveCount(0);
  await expect(page.getByTestId("count-upcoming")).toHaveText(String(before - 1));

  await page.goto(`/deals/${deal.id}`);
  await expect(page.getByRole("checkbox", { name: `Mark not done: ${description}` })).toBeChecked();
  await expect(
    page.getByRole("region", { name: "Timeline" }).locator("li").filter({ hasText: description }),
  ).toContainText("Follow-up done");

  // Bring it back from the timeline.
  await page.getByRole("checkbox", { name: `Mark not done: ${description}` }).click();
  await page.goto("/");
  await expect(page.getByTestId(/^follow-up-/).filter({ hasText: description })).toBeVisible();
});

test("edit and delete an activity", async ({ page, request }) => {
  const { deal } = await dealWithContact(request);
  await page.goto(`/deals/${deal.id}`);
  const log = page.getByRole("form", { name: "Log activity" });
  await log.getByLabel(/^Description/).fill("First draft of the note");
  await log.getByRole("button", { name: "Log activity" }).click();
  const timeline = page.getByRole("region", { name: "Timeline" });
  const entry = timeline.locator("li").filter({ hasText: "First draft of the note" });
  await expect(entry).toBeVisible();

  await entry.getByRole("button", { name: "Activity actions" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^Description/).fill("Final version of the note");
  await dialog.getByRole("radio", { name: "Email" }).click();
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(toast(page, "Activity saved")).toBeVisible();
  await expect(timeline.getByText("Final version of the note")).toBeVisible();
  await expect(timeline.getByText("First draft of the note")).toHaveCount(0);

  await timeline
    .locator("li")
    .filter({ hasText: "Final version of the note" })
    .getByRole("button", { name: "Activity actions" })
    .click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(page.getByRole("dialog")).toContainText("Delete this activity?");
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(toast(page, "Activity deleted")).toBeVisible();
  await expect(timeline.getByText("Final version of the note")).toHaveCount(0);
});

test("an activity can't be dated in the future", async ({ page, request }) => {
  const { deal } = await dealWithContact(request);
  await page.goto(`/deals/${deal.id}`);
  const log = page.getByRole("form", { name: "Log activity" });
  await log.getByLabel(/^Description/).fill("Time travel");
  await log.getByLabel(/When it happened/).fill("2026-11-27T09:00");
  await log.getByRole("button", { name: "Log activity" }).click();
  await expect(log.getByText("The date can't be in the future")).toBeVisible();
});

test("an overdue follow-up in the sample data shows under Overdue", async ({ page, request }) => {
  const overdue = (await getDashboard(request)).follow_ups.overdue;
  expect(overdue.length).toBeGreaterThanOrEqual(5);
  await page.goto("/");
  await expect(page.getByTestId("count-overdue")).toHaveText(String(overdue.length));
  const first = overdue[0];
  await expect(page.getByTestId(`follow-up-${first.id}`)).toContainText(first.description);
  await expect(page.getByTestId(`follow-up-${first.id}`)).toContainText("overdue");
  await expect(page.getByText(`${overdue.length} follow-ups are overdue`)).toBeVisible();
});

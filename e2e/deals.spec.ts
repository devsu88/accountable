import { expect, getDeals, getOrganizations, isLate, pickOption, test, toast } from "./fixtures";

test("saving with no organization says 'Choose an organization'", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).last().click();
  await page.getByLabel(/^Name/).fill("No org deal");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Choose an organization" })).toBeVisible();
});

test("add a deal, search it, and sort by value and by close date", async ({ page, request }) => {
  const org = (await getOrganizations(request))[0];
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).last().click();
  await page.getByLabel(/^Name/).fill("Zed big order");
  await pickOption(page, /^Organization/, org.name);
  await page.getByLabel(/^Value/).fill("999000");
  await page.getByLabel("Close date").fill("2027-03-01");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(toast(page, "Deal saved")).toBeVisible();

  await page.getByRole("searchbox").fill("zed big");
  await expect(page.getByTestId("row")).toHaveCount(1);
  await expect(page.getByTestId("row").first()).toContainText("$999,000");
  await expect(page.getByTestId("row").first()).toContainText("New");
  await expect(page.getByTestId("row").first()).toContainText("10%");
  await page.getByRole("searchbox").fill("");

  const values = (await getDeals(request)).map((d) => d.value);
  await page
    .getByRole("columnheader", { name: /^Value/ })
    .getByRole("button")
    .click();
  await expect(page.getByTestId("row").first()).toContainText(`$${Math.min(...values).toLocaleString("en-US")}`);
  await page
    .getByRole("columnheader", { name: /^Value/ })
    .getByRole("button")
    .click();
  await expect(page.getByTestId("row").first()).toContainText("$999,000");

  await page
    .getByRole("columnheader", { name: /Close date/ })
    .getByRole("button")
    .click();
  await expect(page.getByRole("columnheader", { name: /Close date/ })).toHaveAttribute("aria-sort", "ascending");
  await page
    .getByRole("columnheader", { name: /Close date/ })
    .getByRole("button")
    .click();
  await expect(page.getByTestId("row").first()).toContainText("Mar 1, 2027");
});

test("changing the stage in the edit form changes the probability and the timeline", async ({ page, request }) => {
  const deal = (await getDeals(request)).find((d) => d.stage === "qualified")!;
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Edit" }).click();
  await page
    .getByRole("dialog")
    .getByLabel(/^Stage/)
    .selectOption("proposal");
  await expect(page.getByLabel(/^Probability/)).toHaveValue("50");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(toast(page, "Deal saved")).toBeVisible();

  const timeline = page.getByRole("region", { name: "Timeline" });
  await expect(timeline.getByText("Moved from Qualified to Proposal")).toBeVisible();
  await expect(page.getByText("50%").first()).toBeVisible();

  await page.goto("/deals");
  await page.getByRole("searchbox").fill(deal.name);
  await expect(page.getByTestId("row").first()).toContainText("Proposal");
  await expect(page.getByTestId("row").first()).toContainText("50%");
});

test("a typed probability is kept when the stage changes in the same save", async ({ page, request }) => {
  const deal = (await getDeals(request)).find((d) => d.stage === "new")!;
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Edit" }).click();
  await page
    .getByRole("dialog")
    .getByLabel(/^Stage/)
    .selectOption("negotiation");
  await page.getByLabel(/^Probability/).fill("60");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(toast(page, "Deal saved")).toBeVisible();
  await expect.poll(async () => (await getDeals(request)).find((d) => d.id === deal.id)!.probability).toBe(60);
});

test("late deals show the Late chip", async ({ page, request }) => {
  const late = (await getDeals(request)).filter(isLate);
  expect(late.length).toBeGreaterThanOrEqual(4);
  await page.goto("/deals");
  await expect(page.getByTestId("row").filter({ hasText: "Late" })).toHaveCount(late.length);
  await page.getByRole("searchbox").fill(late[0].name);
  await expect(page.getByTestId("row").first()).toContainText("Late");
});

test("delete a deal along with its activities", async ({ page, request }) => {
  const deals = await getDeals(request);
  let target = null as null | { deal: (typeof deals)[number]; activities: number };
  for (const deal of deals) {
    const impact = await (await request.get(`/api/deals/${deal.id}/delete-impact`)).json();
    if (impact.activities > 0) {
      target = { deal, activities: impact.activities };
      break;
    }
  }
  const { deal, activities } = target!;
  await page.goto("/deals");
  await page.getByRole("searchbox").fill(deal.name);
  await page
    .getByRole("button", { name: `Delete ${deal.name}` })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    `This also deletes its ${activities} ${activities === 1 ? "activity" : "activities"}`,
  );
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(toast(page, "Deal deleted")).toBeVisible();
  expect((await getDeals(request)).find((d) => d.id === deal.id)).toBeUndefined();
});

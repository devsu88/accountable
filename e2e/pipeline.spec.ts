import {
  bottomOf,
  column,
  dragTo,
  dragWithKeyboard,
  expect,
  getDeals,
  isLate,
  lowerHalfOf,
  pickOption,
  test,
  toast,
  TODAY,
} from "./fixtures";

const names = async (page: import("@playwright/test").Page, stage: string) =>
  page
    .getByTestId(`column-${stage}`)
    .getByTestId(/^card-/)
    .locator("p:first-child")
    .allTextContents();

test("drag a card from Proposal to Negotiation", async ({ page, request }) => {
  const card = (await column(request, "proposal"))[0];
  await page.goto("/pipeline");
  const openCount = await page.getByTestId("board-count").textContent();
  const proposalCount = Number(await page.getByTestId("count-proposal").textContent());
  const negotiationCount = Number(await page.getByTestId("count-negotiation").textContent());
  const expectedBefore = await page.getByTestId("board-expected").getAttribute("title");

  const target = await bottomOf(page.getByTestId("column-negotiation"));
  await dragTo(page, page.getByTestId(`card-${card.id}`), target);

  // The figures change at once.
  await expect(page.getByTestId("count-proposal")).toHaveText(String(proposalCount - 1));
  await expect(page.getByTestId("count-negotiation")).toHaveText(String(negotiationCount + 1));
  await expect(page.getByTestId("board-count")).toHaveText(openCount!); // still open
  await expect(page.getByTestId("board-expected")).not.toHaveAttribute("title", expectedBefore!);
  await expect(page.getByTestId("column-negotiation").getByTestId(`card-${card.id}`)).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("column-negotiation").getByTestId(`card-${card.id}`)).toBeVisible();

  await page.goto("/deals");
  await page.getByRole("searchbox").fill(card.name);
  const row = page.getByTestId("row").filter({ hasText: card.name }).first();
  await expect(row).toContainText("Negotiation");
  await expect(row).toContainText("75%");
});

test("drag a card lower in its own column, and it keeps its place after a refresh", async ({ page, request }) => {
  const before = await column(request, "qualified");
  expect(before.length).toBeGreaterThanOrEqual(3);
  await page.goto("/pipeline");
  const lowerThird = page.getByTestId(`card-${before[2].id}`);
  await dragTo(page, page.getByTestId(`card-${before[0].id}`), await lowerHalfOf(lowerThird));

  await expect
    .poll(async () => (await column(request, "qualified")).map((d) => d.id))
    .toEqual([before[1].id, before[2].id, before[0].id, ...before.slice(3).map((d) => d.id)]);
  const shown = await names(page, "qualified");
  await page.reload();
  // A web-first assertion, because the board's cards arrive after the reload.
  await expect(
    page
      .getByTestId("column-qualified")
      .getByTestId(/^card-/)
      .locator("p:first-child"),
  ).toHaveText(shown);
  expect(shown[2]).toBe(before[0].name);
});

test("move a card with the keyboard", async ({ page, request }) => {
  const card = (await column(request, "new"))[0];
  await page.goto("/pipeline");
  await dragWithKeyboard(page, page.getByTestId(`card-${card.id}`), ["ArrowRight"]);
  await expect.poll(async () => (await getDeals(request)).find((d) => d.id === card.id)!.stage).toBe("qualified");
  await expect(page.getByTestId("column-qualified").getByTestId(`card-${card.id}`)).toBeVisible();
});

test("Enter on a focused card opens the deal, and so does a click", async ({ page, request }) => {
  const card = (await column(request, "proposal"))[0];
  await page.goto("/pipeline");
  await page.getByTestId(`card-${card.id}`).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/deals/${card.id}`);
  await page.goBack();
  await page.getByTestId(`card-${card.id}`).click();
  await expect(page).toHaveURL(`/deals/${card.id}`);
});

test("drag a card to Won: the close date becomes today and the open totals drop", async ({ page, request }) => {
  const card = (await column(request, "negotiation"))[0];
  await page.goto("/pipeline");
  const openCount = Number(await page.getByTestId("board-count").textContent());
  await dragTo(page, page.getByTestId(`card-${card.id}`), await bottomOf(page.getByTestId("column-won")));

  await expect(page.getByTestId("board-count")).toHaveText(String(openCount - 1));
  await expect(page.getByTestId("column-won").getByTestId(`card-${card.id}`)).toBeVisible();
  await expect
    .poll(async () => (await getDeals(request)).find((d) => d.id === card.id))
    .toMatchObject({
      stage: "won",
      close_date: TODAY,
      probability: 100,
    });
});

test("add a deal with a column's + button: it starts at that stage, at the top", async ({ page, request }) => {
  await page.goto("/pipeline");
  await page.getByRole("button", { name: "Add deal to Proposal" }).click();
  await expect(page.getByRole("dialog").getByLabel(/^Stage/)).toHaveValue("proposal");
  await expect(page.getByRole("dialog").getByLabel(/^Probability/)).toHaveValue("50");
  await page.getByRole("dialog").getByLabel(/^Name/).fill("Zed pipeline add");
  await pickOption(page, /^Organization/, /./);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(toast(page, "Deal saved")).toBeVisible();

  const first = (await column(request, "proposal"))[0];
  expect(first.name).toBe("Zed pipeline add");
  await expect(
    page
      .getByTestId("column-proposal")
      .getByTestId(/^card-/)
      .first(),
  ).toContainText("Zed pipeline add");
});

test("late cards show the Late chip", async ({ page, request }) => {
  const late = (await getDeals(request)).filter(isLate);
  await page.goto("/pipeline");
  await expect(page.getByTestId(/^card-/).filter({ hasText: "Late" })).toHaveCount(late.length);
  for (const d of late) await expect(page.getByTestId(`card-${d.id}`)).toContainText("Late");
});

test("'View all' on Won opens Deals filtered to Won", async ({ page, request }) => {
  const won = (await getDeals(request)).filter((d) => d.stage === "won").length;
  await page.goto("/pipeline");
  await page.getByRole("link", { name: "View all won deals" }).click();
  await expect(page).toHaveURL(/\/deals\?stage=won/);
  await expect(page.getByRole("radio", { name: /^Won/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText(`${won} deals`, { exact: true })).toBeVisible();
});

test("Won and Lost show only deals closed in the last 90 days", async ({ page, request }) => {
  const all = (await getDeals(request)).filter((d) => d.stage === "won");
  const since = "2026-08-27"; // 90 days before the fixed today
  const recent = all.filter((d) => !d.close_date || d.close_date >= since);
  expect(recent.length).toBeLessThan(all.length);
  await page.goto("/pipeline");
  await expect(page.getByTestId("count-won")).toHaveText(String(recent.length));
});

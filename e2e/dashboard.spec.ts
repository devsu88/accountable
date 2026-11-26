import { OPEN, TODAY, dollars, expect, getDashboard, getDeals, test } from "./fixtures";

test("the four figures match the data", async ({ page, request }) => {
  const deals = await getDeals(request);
  const open = deals.filter((d) => OPEN.includes(d.stage));
  const openValue = open.reduce((s, d) => s + d.value, 0);
  const expected = open.reduce((s, d) => s + (d.value * d.probability) / 100, 0);
  const wonThisMonth = deals.filter((d) => d.stage === "won" && d.close_date! >= "2026-11-01");
  const closed = deals.filter((d) => ["won", "lost"].includes(d.stage) && d.close_date! >= "2025-12-01");
  const rate = Math.round((closed.filter((d) => d.stage === "won").length / closed.length) * 100);

  await page.goto("/");
  await expect(page.getByTestId("kpi-open")).toHaveAttribute("title", dollars(openValue));
  await expect(page.getByText(`${open.length} open deals`)).toBeVisible();
  await expect(page.getByTestId("kpi-expected")).toHaveAttribute("title", dollars(expected));
  await expect(page.getByTestId("kpi-won")).toHaveAttribute(
    "title",
    dollars(wonThisMonth.reduce((s, d) => s + d.value, 0)),
  );
  await expect(page.getByTestId("kpi-win-rate")).toHaveText(`${rate}%`);
});

test("moving a deal to Won raises 'Won this month' and this month's point on the revenue chart", async ({
  page,
  request,
}) => {
  const deal = (await getDeals(request)).find((d) => d.stage === "negotiation")!;
  const before = await getDashboard(request);
  const nov = before.months.at(-1);

  expect((await request.post(`/api/deals/${deal.id}/move`, { data: { stage: "won", index: 0 } })).ok()).toBe(true);

  await page.goto("/");
  await expect(page.getByTestId("kpi-won")).toHaveAttribute("title", dollars(before.won_this_month.value + deal.value));
  const chart = page.getByTestId("revenue-chart");
  await expect(chart).toHaveAttribute(
    "aria-label",
    new RegExp(`Nov: ${dollars(nov.revenue + deal.value).replace("$", "\\$")} from ${nov.won_count + 1} deals`),
  );
  const after = await getDashboard(request);
  expect(after.months.at(-1).revenue).toBe(nov.revenue + deal.value);
  expect(after.open_pipeline.value).toBe(before.open_pipeline.value - deal.value);
});

test("a new follow-up raises the count", async ({ page, request }) => {
  const deal = (await getDeals(request))[0];
  await page.goto("/");
  const before = Number(await page.getByTestId("count-upcoming").textContent());
  const made = await request.post("/api/activities", {
    data: {
      type: "call",
      deal_id: deal.id,
      description: "Ring back about the contract",
      happened_at: `${TODAY}T00:01:00`,
      follow_up_date: "2026-11-26",
    },
  });
  expect(made.ok()).toBe(true);
  await page.reload();
  await expect(page.getByTestId("count-upcoming")).toHaveText(String(before + 1));
  await expect(page.getByText("Ring back about the contract")).toBeVisible();
});

test("the charts, the funnel and the open-pipeline bar are all there", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("revenue-chart").locator("svg").first()).toBeVisible();
  await expect(page.getByTestId("won-lost-chart").locator("svg").first()).toBeVisible();
  for (const stage of ["new", "qualified", "proposal", "negotiation", "won"]) {
    await expect(page.getByTestId(`funnel-section-${stage}`)).toBeVisible();
  }
  await expect(page.getByTestId("pipeline-bar").locator("a")).toHaveCount(4);
  await expect(page.getByText("Last 12 months", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recent activity" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Follow-ups" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Overdue" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Next 7 days" })).toBeVisible();

  await page.getByTestId("pipeline-bar").locator("a").first().click();
  await expect(page).toHaveURL("/pipeline");
});

test("the funnel and charts describe themselves for screen readers", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("img", { name: /^Sales funnel\. New: \d+ deals/ })).toBeVisible();
  await expect(page.getByTestId("revenue-chart")).toHaveAttribute("aria-label", /^Revenue won per month\. Dec: /);
  await expect(page.getByTestId("won-lost-chart")).toHaveAttribute(
    "aria-label",
    /^Deals won and lost per month\. Dec: /,
  );
});

import { expect, test } from "./fixtures";

const SECTIONS = [
  { tab: "Organizations", url: "/organizations", heading: "Organizations" },
  { tab: "Contacts", url: "/contacts", heading: "Contacts" },
  { tab: "Deals", url: "/deals", heading: "Deals" },
  { tab: "Pipeline", url: "/pipeline", heading: "Pipeline" },
];

test("opens on the dashboard with sample data", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Good (morning|afternoon|evening)/);
  await expect(page.getByText("Wednesday, Nov 25, 2026")).toBeVisible();
  await expect(page.getByTestId("kpi-open")).not.toHaveText("$0");
  await expect(page.getByRole("link", { name: /Accountable/ })).toBeVisible();
});

test("each of the five tabs opens its section, with data", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Sections" });
  for (const s of SECTIONS) {
    await nav.getByRole("link", { name: s.tab }).click();
    await expect(page).toHaveURL(s.url);
    await expect(page.getByRole("heading", { level: 1, name: s.heading })).toBeVisible();
    if (s.url === "/pipeline") await expect(page.getByTestId(/^card-/).first()).toBeVisible();
    else await expect(page.getByTestId("row").first()).toBeVisible();
  }
  await nav.getByRole("link", { name: "Dashboard" }).click();
  await expect(page).toHaveURL("/");
});

test("a refresh on every URL shows the same screen", async ({ page, request }) => {
  const org = (await (await request.get("/api/organizations")).json())[0];
  const contact = (await (await request.get("/api/contacts")).json())[0];
  const deal = (await (await request.get("/api/deals")).json())[0];
  const urls = [
    ["/", /Good/],
    ["/organizations", /Organizations/],
    [`/organizations/${org.id}`, new RegExp(org.name)],
    ["/contacts", /Contacts/],
    [`/contacts/${contact.id}`, new RegExp(contact.name)],
    ["/deals", /Deals/],
    [`/deals/${deal.id}`, new RegExp(deal.name)],
    ["/pipeline", /Pipeline/],
  ] as const;
  for (const [url, heading] of urls) {
    await page.goto(url);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await page.reload();
    await expect(page).toHaveURL(url);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  }
});

test.describe("unknown ids", () => {
  test.use({ allowedConsoleErrors: [/404/] });

  test("show a not-found message with a way back", async ({ page }) => {
    await page.goto("/deals/999999");
    await expect(page.getByText("This deal no longer exists")).toBeVisible();
    await page.getByRole("link", { name: "Back to deals" }).click();
    await expect(page).toHaveURL("/deals");

    await page.goto("/organizations/999999");
    await expect(page.getByText("This organization no longer exists")).toBeVisible();
    await page.goto("/contacts/999999");
    await expect(page.getByText("This contact no longer exists")).toBeVisible();
    await page.goto("/no/such/page");
    await expect(page.getByText("This page doesn't exist")).toBeVisible();
  });
});

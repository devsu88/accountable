import { expect, test as base, type APIRequestContext, type Locator, type Page } from "@playwright/test";

export const TODAY = "2026-11-25";

interface Options {
  /** Console messages that are expected in a test, such as the browser's note about a 404. */
  allowedConsoleErrors: RegExp[];
}

/**
 * Every test starts from the sample data, and fails on any console error or any request that
 * leaves localhost, which also proves the app works offline.
 */
export const test = base.extend<Options>({
  allowedConsoleErrors: [[], { option: true }],
  page: async ({ page, request, allowedConsoleErrors }, use) => {
    const reset = await request.post("/api/test/reset");
    expect(reset.ok()).toBe(true);

    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error" && !allowedConsoleErrors.some((re) => re.test(message.text()))) {
        problems.push(`console error: ${message.text()}`);
      }
    });
    page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
    page.on("request", (req) => {
      const { protocol, hostname } = new URL(req.url());
      if (protocol.startsWith("http") && !["127.0.0.1", "localhost"].includes(hostname)) {
        problems.push(`request to another host: ${req.url()}`);
      }
    });

    await use(page);
    expect(problems).toEqual([]);
  },
});
export { expect };

// ---- data helpers: read the server's own view, so tests don't depend on exact sample values ----

export interface Deal {
  id: number;
  name: string;
  organization_id: number;
  organization_name: string;
  contact_id: number | null;
  stage: string;
  value: number;
  probability: number;
  expected_revenue: number;
  close_date: string | null;
  position: number;
}
export const getDeals = async (r: APIRequestContext): Promise<Deal[]> => (await r.get("/api/deals")).json();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getContacts = async (r: APIRequestContext): Promise<any[]> => (await r.get("/api/contacts")).json();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getOrganizations = async (r: APIRequestContext): Promise<any[]> =>
  (await r.get("/api/organizations")).json();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getDashboard = async (r: APIRequestContext): Promise<any> => (await r.get("/api/dashboard")).json();
export const OPEN = ["new", "qualified", "proposal", "negotiation"];
export const isLate = (d: Deal) => OPEN.includes(d.stage) && d.close_date !== null && d.close_date < TODAY;
export const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export async function column(r: APIRequestContext, stage: string): Promise<Deal[]> {
  return (await getDeals(r)).filter((d) => d.stage === stage).sort((a, b) => a.position - b.position);
}

// ---- dragging ----

/** Drags in small steps with the mouse, which is what dnd-kit listens to. */
export async function dragTo(page: Page, card: Locator, target: { x: number; y: number }) {
  const box = (await card.boundingBox())!;
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 8, from.y + 8, { steps: 3 });
  await page.mouse.move(target.x, target.y, { steps: 18 });
  await page.waitForTimeout(150);
  await page.mouse.up();
}

/** A point near the bottom of a column, below its last card. */
export async function bottomOf(col: Locator) {
  const box = (await col.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height - 24 };
}

/** A point in the lower part of a card. */
export async function lowerHalfOf(card: Locator) {
  const box = (await card.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height * 0.8 };
}

/** Picks a card up with Space, moves it with arrow keys, and drops it with Space. */
export async function dragWithKeyboard(page: Page, card: Locator, keys: string[]) {
  await card.focus();
  await page.keyboard.press("Space");
  for (const key of keys) {
    await page.keyboard.press(key);
    await page.waitForTimeout(120);
  }
  await page.keyboard.press("Space");
}

// ---- forms ----

export async function pickOption(page: Page, comboboxName: RegExp, optionName: string | RegExp) {
  await page.getByRole("combobox", { name: comboboxName }).click();
  await page.getByRole("listbox").getByRole("option", { name: optionName }).first().click();
}

/** The visible toast with this text. */
export const toast = (page: Page, text: string) => page.getByTestId("toast").filter({ hasText: text });

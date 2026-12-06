import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const LIGHT_PAGE = "rgb(240, 244, 245)";
const DARK_PAGE = "rgb(4, 35, 46)";
const WHITE = "rgb(255, 255, 255)";
const BLACK = "rgb(0, 0, 0)";

const toggle = (page: Page) => page.getByRole("button", { name: "Dark mode" });
const html = (page: Page) => page.locator("html");
const body = (page: Page) => page.locator("body");

async function expectDark(page: Page) {
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  await expect(body(page)).toHaveCSS("background-color", DARK_PAGE);
  await expect(page.getByRole("banner")).toHaveCSS("background-color", BLACK);
}

async function expectLight(page: Page) {
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
  await expect(html(page)).not.toHaveAttribute("data-theme");
  await expect(body(page)).toHaveCSS("background-color", LIGHT_PAGE);
  await expect(page.getByRole("banner")).toHaveCSS("background-color", WHITE);
}

test("a first visit is in light mode", async ({ page }) => {
  await page.goto("/");
  await expectLight(page);
});

test("dark mode switches the app, holds across sections and dialogs, and survives a reload", async ({ page }) => {
  await page.goto("/");
  await toggle(page).click();
  await expectDark(page);
  const recentActivity = page.locator("section", { has: page.getByRole("heading", { name: "Recent activity" }) });
  await expect(recentActivity).toHaveCSS("background-color", BLACK);

  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Pipeline" }).click();
  await expect(page).toHaveURL("/pipeline");
  await expectDark(page);
  await expect(page.getByTestId(/^card-/).first()).toHaveCSS("background-color", BLACK);

  await page.getByRole("banner").getByRole("button", { name: "Add deal" }).click();
  await expect(page.getByRole("dialog")).toHaveCSS("background-color", BLACK);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Pipeline" })).toBeVisible();
  await expectDark(page);
});

test("the browser's own colours are dark before the app's code has loaded", async ({ page }) => {
  await page.goto("/");
  await toggle(page).click();
  await expectDark(page);

  // Hold the app's code back, then look at the page as it stands with only index.html applied.
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/src/main.tsx", async (route) => {
    await held;
    await route.continue();
  });
  await page.reload({ waitUntil: "commit" });
  await page.waitForFunction(() => document.readyState !== "loading");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe("dark");

  release();
  await expectDark(page);
});

test("the revenue chart's highlighted month follows dark mode", async ({ page }) => {
  await page.goto("/");
  await toggle(page).click();
  await expectDark(page);

  const chart = page.getByTestId("revenue-chart");
  await chart.hover();
  await expect(chart.locator(".recharts-active-dot circle")).toHaveCSS("stroke", BLACK);
});

test("switching back to light, here from the keyboard, survives a reload", async ({ page }) => {
  await page.goto("/");
  await toggle(page).click();
  await expectDark(page);

  await toggle(page).focus();
  await page.keyboard.press("Enter");
  await expectLight(page);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectLight(page);
});

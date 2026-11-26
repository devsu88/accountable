import { execFileSync } from "node:child_process";
import { testEnv } from "../playwright.config";
import { expect, getDeals, getOrganizations, test } from "./fixtures";

test("the seed command brings the sample data back, while the app is running", async ({ page, request }) => {
  const orgsBefore = (await getOrganizations(request)).length;
  const dealsBefore = (await getDeals(request)).length;

  // Change some data.
  const org = (await getOrganizations(request))[0];
  await request.delete(`/api/organizations/${org.id}`);
  await request.post("/api/organizations", { data: { name: "My own organization" } });
  expect((await getOrganizations(request)).length).toBe(orgsBefore);
  expect((await getDeals(request)).length).toBeLessThan(dealsBefore);

  // Run the real command against the test database, with the same settings as the test servers.
  const output = execFileSync("uv", ["run", "python", "-m", "backend.app.seed"], {
    env: { ...process.env, ...testEnv },
    encoding: "utf8",
  });
  expect(output).toContain("Reset");

  await page.goto("/organizations");
  await page.reload();
  await expect(page.getByText(`${orgsBefore} organizations`, { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: org.name, exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "My own organization" })).toHaveCount(0);
  expect((await getDeals(request)).length).toBe(dealsBefore);
});

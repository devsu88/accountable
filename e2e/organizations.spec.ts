import { expect, getContacts, getDeals, getOrganizations, test, toast } from "./fixtures";

test("add, search, sort, edit, and it survives a refresh", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).first().click();
  await expect(page.getByLabel(/^Name/)).toBeFocused();

  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter a name")).toBeVisible();

  await page.getByLabel(/^Name/).fill("Zeta Industries");
  await page.getByLabel("Website").fill("zeta.example");
  await page.getByLabel("Industry").fill("Manufacturing");
  await page.keyboard.press("Enter"); // Enter saves
  await expect(toast(page, "Organization saved")).toBeVisible();

  await page.getByRole("searchbox").fill("zeta");
  await expect(page.getByTestId("row")).toHaveCount(1);
  await expect(page.getByText("1 organization", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Zeta Industries" })).toBeVisible();
  await expect(page.getByText("zeta.example")).toBeVisible();

  await page.getByRole("searchbox").fill("");
  const header = page.getByRole("columnheader", { name: /Open value/ });
  await header.getByRole("button").click();
  await expect(header).toHaveAttribute("aria-sort", "ascending");
  await header.getByRole("button").click();
  await expect(header).toHaveAttribute("aria-sort", "descending");

  await page.getByRole("searchbox").fill("zeta");
  await page.getByRole("button", { name: "Edit Zeta Industries" }).click();
  await page.getByLabel("Industry").fill("Logistics");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(toast(page, "Organization saved")).toBeVisible();

  await page.reload();
  await page.getByRole("searchbox").fill("zeta");
  await expect(page.getByRole("link", { name: "Zeta Industries" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Logistics" })).toBeVisible();
});

test("Escape cancels a form without saving", async ({ page, request }) => {
  const before = (await getOrganizations(request)).length;
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).first().click();
  await page.getByLabel(/^Name/).fill("Never saved");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect((await getOrganizations(request)).length).toBe(before);
});

test("an organization's page shows its contacts and deals, with add buttons that pre-fill it", async ({
  page,
  request,
}) => {
  const orgs = await getOrganizations(request);
  const org = orgs.find((o) => o.contact_count > 0 && o.open_deal_count > 0)!;
  const deals = (await getDeals(request)).filter((d) => d.organization_id === org.id);
  const contacts = (await getContacts(request)).filter((c) => c.organization_id === org.id);

  await page.goto("/organizations");
  await page.getByRole("searchbox").fill(org.name);
  await page.getByRole("link", { name: org.name }).click();
  await expect(page.getByRole("heading", { level: 1, name: org.name })).toBeVisible();
  for (const c of contacts) await expect(page.getByRole("link", { name: c.name })).toBeVisible();
  for (const d of deals) await expect(page.getByRole("link", { name: d.name, exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Add deal" }).nth(1).click(); // the panel's button; the top bar has the first
  await expect(page.getByRole("combobox", { name: /Organization/ })).toHaveText(org.name);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Add contact" }).click();
  await expect(page.getByRole("combobox", { name: /Organization/ })).toHaveText(org.name);
});

test("deleting says what happens, and then does exactly that", async ({ page, request }) => {
  const org = (await getOrganizations(request)).find((o) => o.contact_count > 0 && o.open_deal_count > 0)!;
  const impact = await (await request.get(`/api/organizations/${org.id}/delete-impact`)).json();
  const contactIds = (await getContacts(request)).filter((c) => c.organization_id === org.id).map((c) => c.id);
  const dealIds = (await getDeals(request)).filter((d) => d.organization_id === org.id).map((d) => d.id);

  await page.goto("/organizations");
  await page.getByRole("searchbox").fill(org.name);
  await page.getByRole("button", { name: `Delete ${org.name}` }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(`Delete ${org.name}?`);
  await expect(dialog).toContainText(`${impact.deals} deal`);
  await expect(dialog).toContainText(`${impact.contacts} contact`);
  await expect(dialog).toContainText("with no organization");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();

  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(toast(page, "Organization deleted")).toBeVisible();

  const deals = await getDeals(request);
  expect(deals.filter((d) => dealIds.includes(d.id))).toHaveLength(0);
  const contacts = await getContacts(request);
  for (const id of contactIds) expect(contacts.find((c) => c.id === id).organization_id).toBeNull();

  await page.goto("/contacts");
  await page.getByRole("searchbox").fill(contacts.find((c) => c.id === contactIds[0]).name);
  await expect(page.getByTestId("row").first()).toContainText("None");
  await page.goto("/deals");
  await page.getByRole("searchbox").fill(org.name);
  await expect(page.getByText("No deals match")).toBeVisible();
});

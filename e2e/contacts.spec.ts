import { expect, getContacts, getDeals, getOrganizations, pickOption, test, toast } from "./fixtures";

test("add a lead without an organization, then filter by status", async ({ page, request }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add contact" }).first().click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter a name")).toBeVisible();
  await page.getByLabel(/^Name/).fill("Zed Newlead");
  await page.getByLabel("Email").fill("zed@lead.example");
  await page.keyboard.press("Enter");
  await expect(toast(page, "Contact saved")).toBeVisible();

  const contacts = await getContacts(request);
  const zed = contacts.find((c) => c.name === "Zed Newlead");
  expect(zed.organization_id).toBeNull();
  expect(zed.status).toBe("lead");

  const leads = contacts.filter((c) => c.status === "lead").length;
  await page.getByRole("radio", { name: /Leads/ }).click();
  await expect(page).toHaveURL(/status=lead/);
  await expect(page.getByText(`${leads} contacts`, { exact: true })).toBeVisible();
  const chips = page.getByTestId("row").getByText(/^(Lead|Qualified|Customer)$/);
  expect(await chips.allTextContents()).toEqual(Array(leads).fill("Lead"));

  await page.reload();
  await expect(page).toHaveURL(/status=lead/);
  await expect(page.getByRole("radio", { name: /Leads/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText(`${leads} contacts`, { exact: true })).toBeVisible();

  await page.getByRole("radio", { name: /All/ }).click();
  await expect(page).not.toHaveURL(/status=/);
});

test("edit a contact to customer", async ({ page, request }) => {
  const lead = (await getContacts(request)).find((c) => c.status === "lead")!;
  await page.goto("/contacts");
  await page.getByRole("searchbox").fill(lead.name);
  await page.getByRole("button", { name: `Edit ${lead.name}` }).click();
  await page
    .getByRole("dialog")
    .getByLabel(/^Status/)
    .selectOption("customer");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(toast(page, "Contact saved")).toBeVisible();
  await page.reload();
  await page.getByRole("searchbox").fill(lead.name);
  await expect(page.getByTestId("row").first().getByText("Customer", { exact: true })).toBeVisible();
});

test("a contact's page shows their organization, deals, and timeline entries from their deals", async ({
  page,
  request,
}) => {
  const deals = await getDeals(request);
  const contact = (await getContacts(request)).find(
    (c) => c.organization_id && deals.some((d) => d.contact_id === c.id),
  )!;
  const theirs = deals.filter((d) => d.contact_id === contact.id);

  await page.goto(`/contacts/${contact.id}`);
  await expect(page.getByRole("heading", { level: 1, name: contact.name })).toBeVisible();
  await expect(page.getByRole("link", { name: contact.organization_name }).first()).toBeVisible();
  for (const d of theirs) await expect(page.getByRole("link", { name: d.name, exact: true }).first()).toBeVisible();

  const timeline = page.getByRole("region", { name: "Timeline" });
  await expect(timeline.getByText(/Created in/).first()).toBeVisible(); // a stage-change entry from a deal
  await expect(timeline.getByRole("link", { name: theirs[0].name }).first()).toBeVisible(); // carrying the deal's name
});

test("deleting a contact leaves their deals with no main contact", async ({ page, request }) => {
  const deals = await getDeals(request);
  const contact = (await getContacts(request)).find((c) => deals.some((d) => d.contact_id === c.id))!;
  const dealIds = deals.filter((d) => d.contact_id === contact.id).map((d) => d.id);

  await page.goto(`/contacts/${contact.id}`);
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("dialog")).toContainText(`Delete ${contact.name}?`);
  await expect(page.getByRole("dialog")).toContainText("kept, with no main contact");
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL("/contacts");

  const after = await getDeals(request);
  for (const id of dealIds) expect(after.find((d) => d.id === id)).toMatchObject({ contact_id: null });
  await page.goto(`/deals/${dealIds[0]}`);
  await expect(page.getByText("Main contact")).toHaveCount(0);
});

test("a contact can be given an organization from the picker", async ({ page, request }) => {
  const lead = (await getContacts(request)).find((c) => c.organization_id === null)!;
  await page.goto(`/contacts/${lead.id}`);
  await page.getByRole("button", { name: "Edit" }).click();
  const org = (await getOrganizations(request))[0];
  await pickOption(page, /Organization/, org.name);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(toast(page, "Contact saved")).toBeVisible();
  await expect
    .poll(async () => (await getContacts(request)).find((c) => c.id === lead.id).organization_id)
    .toBe(org.id);
});

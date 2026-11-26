import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { API, DEALS } from "../test-fixtures";
import { mockApi, renderRoute } from "../test-utils";

/** Matches the one element whose whole text is `text`, even when it is split across child elements. */
const textIs = (text: string) => (_: string, element: Element | null) =>
  element?.textContent === text && ![...element.children].some((child) => child.textContent === text);

const rowNames = () => screen.getAllByTestId("row").map((row) => within(row).getAllByRole("cell")[0].textContent);

describe("dashboard", () => {
  it("shows the figures, the follow-ups and the recent activity", async () => {
    mockApi(API);
    renderRoute("/");
    expect(await screen.findByText("1 follow-up is overdue", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("$62K")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("5 days overdue")).toBeInTheDocument();
    expect(screen.getByText("In 3 days")).toBeInTheDocument();
    expect(screen.getByText("Recent activity")).toBeInTheDocument();
  });

  it("ticking a follow-up marks it done", async () => {
    const calls = mockApi({
      ...API,
      "PATCH /activities/1": { ...API["/dashboard"].follow_ups.overdue[0], done: true },
    });
    renderRoute("/");
    await userEvent.click(await screen.findByRole("checkbox", { name: "Mark done: Talked through the renewal terms" }));
    await waitFor(() => expect(calls).toContainEqual({ method: "PATCH", path: "/activities/1", body: { done: true } }));
  });
});

describe("optimistic updates", () => {
  it("a follow-up ticked off the dashboard comes back, with a message, when the server refuses it", async () => {
    mockApi({
      ...API,
      "PATCH /activities/1": new Response(JSON.stringify({ message: "This activity no longer exists" }), {
        status: 404,
      }),
    });
    renderRoute("/");
    const name = "Mark done: Talked through the renewal terms";
    await userEvent.click(await screen.findByRole("checkbox", { name }));
    expect(
      await screen.findByText(/Couldn't update the follow-up\. This activity no longer exists/),
    ).toBeInTheDocument();
    expect(await screen.findByRole("checkbox", { name })).toHaveAttribute("aria-checked", "false");
  });
});

describe("organizations", () => {
  it("lists organizations, and search narrows the list", async () => {
    mockApi(API);
    renderRoute("/organizations");
    expect(await screen.findByText("2 organizations")).toBeInTheDocument();
    expect(rowNames()).toEqual(["Acme Manufacturing", "Globex Logistics"]);
    await userEvent.type(screen.getByRole("searchbox"), "glob");
    expect(rowNames()).toEqual(["Globex Logistics"]);
  });

  it("adds an organization", async () => {
    const calls = mockApi({ ...API, "POST /organizations": { ...API["/organizations/1"], id: 3, name: "Initech" } });
    renderRoute("/organizations");
    await userEvent.click(await screen.findByRole("button", { name: "Add organization" }));
    await userEvent.type(screen.getByLabelText(/^Name/), "Initech");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(calls.some((c) => c.method === "POST" && c.path === "/organizations")).toBe(true));
    expect(calls.find((c) => c.method === "POST")?.body).toMatchObject({ name: "Initech" });
    expect(await screen.findByText("Organization saved")).toBeInTheDocument();
  });

  it("shows the server's message under the field it names", async () => {
    mockApi({
      ...API,
      "POST /organizations": new Response(JSON.stringify({ field: "website", message: "Enter a valid website" }), {
        status: 422,
      }),
    });
    renderRoute("/organizations");
    await userEvent.click(await screen.findByRole("button", { name: "Add organization" }));
    await userEvent.type(screen.getByLabelText(/^Name/), "Initech");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter a valid website");
  });

  it("shows an organization with its contacts and deals", async () => {
    mockApi(API);
    renderRoute("/organizations/1");
    expect(await screen.findByRole("heading", { name: "Acme Manufacturing" })).toBeInTheDocument();
    expect(screen.getByText("Buys every spring.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ann Archer" })).toHaveAttribute("href", "/contacts/1");
    expect(screen.getByRole("link", { name: "Acme pilot" })).toHaveAttribute("href", "/deals/2");
    expect(screen.getByText("Late")).toBeInTheDocument();
  });

  it("deletes an organization after saying what else goes", async () => {
    const calls = mockApi({
      ...API,
      "/organizations/1/delete-impact": { deals: 2, activities: 1, contacts: 2 },
      "DELETE /organizations/1": new Response(null, { status: 204 }),
    });
    const router = renderRoute("/organizations/1");
    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByText(
        "Delete Acme Manufacturing? This also deletes 2 deals and 1 activity. Its 2 contacts are kept, with no organization.",
      ),
    ).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/organizations"));
    expect(calls).toContainEqual({ method: "DELETE", path: "/organizations/1", body: undefined });
  });

  it("edits an organization", async () => {
    const calls = mockApi({ ...API, "PATCH /organizations/1": API["/organizations/1"] });
    renderRoute("/organizations/1");
    await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const name = screen.getByLabelText(/^Name/);
    expect(name).toHaveValue("Acme Manufacturing");
    await userEvent.clear(name);
    await userEvent.type(name, "Acme Holdings");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(calls.find((c) => c.method === "PATCH")?.body).toMatchObject({ name: "Acme Holdings" }));
  });
});

describe("contacts", () => {
  it("filters by status", async () => {
    mockApi(API);
    renderRoute("/contacts");
    expect(await screen.findByText("3 contacts")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: /Leads/ }));
    expect(rowNames()).toEqual(["Bob Baker"]);
  });

  it("shows a contact with their deals and timeline", async () => {
    mockApi(API);
    renderRoute("/contacts/1");
    expect(await screen.findByRole("heading", { name: "Ann Archer" })).toBeInTheDocument();
    expect(screen.getByText("Head of Operations at Acme Manufacturing", { exact: false })).toBeInTheDocument();
    expect(await screen.findByText(textIs("Note: Prefers email to calls"))).toBeInTheDocument();
    expect(screen.getByText(textIs("Follow-up: 5 days overdue"))).toBeInTheDocument();
  });

  it("deletes a contact, keeping their deals", async () => {
    const calls = mockApi({
      ...API,
      "/contacts/1/delete-impact": { activities: 1, deals: 1 },
      "DELETE /contacts/1": new Response(null, { status: 204 }),
    });
    const router = renderRoute("/contacts/1");
    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByText(
        "Delete Ann Archer? This also deletes 1 activity logged on them. Their 1 deal is kept, with no main contact.",
      ),
    ).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/contacts"));
    expect(calls).toContainEqual({ method: "DELETE", path: "/contacts/1", body: undefined });
  });

  it("logs an activity on a contact", async () => {
    const calls = mockApi({ ...API, "POST /activities": API["/contacts/1/timeline"][0] });
    renderRoute("/contacts/1");
    await userEvent.click(await screen.findByRole("radio", { name: "Call" }));
    await userEvent.type(screen.getByLabelText(/^Description/), "Asked about pricing");
    await userEvent.click(screen.getByRole("button", { name: "Log activity" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "POST")?.body).toMatchObject({
        contact_id: 1,
        type: "call",
        description: "Asked about pricing",
      }),
    );
    expect(await screen.findByText("Activity logged")).toBeInTheDocument();
  });
});

describe("deals", () => {
  it("filters by stage group and sorts by value", async () => {
    mockApi(API);
    renderRoute("/deals");
    expect(await screen.findByText("4 deals")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: /Open/ }));
    expect(rowNames().sort()).toEqual(["Acme pilot", "Acme renewal"]);
    await userEvent.click(screen.getByRole("radio", { name: /All/ }));
    await userEvent.click(screen.getByRole("button", { name: /^Value/ }));
    const byValue = [...DEALS].sort((a, b) => a.value - b.value).map((d) => d.name);
    expect([byValue, [...byValue].reverse()]).toContainEqual(rowNames());
  });

  it("shows a deal with its timeline", async () => {
    mockApi(API);
    renderRoute("/deals/1");
    expect(await screen.findByRole("heading", { name: "Acme renewal" })).toBeInTheDocument();
    expect(screen.getByText("$25,000")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ann Archer" })).toHaveAttribute("href", "/contacts/1");
    const change = (await screen.findByText("Moved from", { exact: false })).parentElement;
    expect(change).toHaveTextContent("Moved from Qualified to Proposal");
  });

  it("deletes a deal", async () => {
    const calls = mockApi({
      ...API,
      "/deals/1/delete-impact": { activities: 1 },
      "DELETE /deals/1": new Response(null, { status: 204 }),
    });
    const router = renderRoute("/deals/1");
    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByText("Delete Acme renewal? This also deletes its 1 activity."),
    ).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/deals"));
    expect(calls).toContainEqual({ method: "DELETE", path: "/deals/1", body: undefined });
  });

  it("adds a deal from the top bar", async () => {
    const calls = mockApi({ ...API, "POST /deals": { ...DEALS[0], id: 9, name: "Globex expansion" } });
    renderRoute("/pipeline");
    await userEvent.click(await screen.findByRole("button", { name: "Add deal" }));
    await userEvent.type(screen.getByLabelText(/^Name/), "Globex expansion");
    await userEvent.click(screen.getByRole("combobox", { name: /Organization/ }));
    await userEvent.click(await screen.findByRole("option", { name: "Globex Logistics" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "POST")?.body).toMatchObject({
        name: "Globex expansion",
        organization_id: 2,
      }),
    );
  });
});

describe("timeline actions", () => {
  const openActions = async () => {
    const [first] = await screen.findAllByRole("button", { name: "Activity actions" });
    first.focus();
    await userEvent.keyboard("{Enter}");
  };

  it("edits an activity", async () => {
    const calls = mockApi({ ...API, "PATCH /activities/1": API["/deals/1/timeline"][0] });
    renderRoute("/deals/1");
    await openActions();
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
    const description = await screen.findByDisplayValue("Talked through the renewal terms");
    await userEvent.clear(description);
    await userEvent.type(description, "Agreed the renewal terms");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")?.body).toMatchObject({ description: "Agreed the renewal terms" }),
    );
  });

  it("deletes an activity", async () => {
    const calls = mockApi({ ...API, "DELETE /activities/1": new Response(null, { status: 204 }) });
    renderRoute("/deals/1");
    await openActions();
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Delete this activity? Nothing else is deleted.")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(calls).toContainEqual({ method: "DELETE", path: "/activities/1", body: undefined }));
    expect(await screen.findByText("Activity deleted")).toBeInTheDocument();
  });
});

describe("pipeline", () => {
  it("shows each stage with its deals and totals", async () => {
    mockApi(API);
    renderRoute("/pipeline");
    const proposal = await screen.findByRole("region", { name: /Proposal/ });
    expect(within(proposal).getByText("Acme renewal")).toBeInTheDocument();
    expect(within(proposal).getByText("$25K expected")).toBeInTheDocument();
  });

  it("links from the closed columns to all won and lost deals", async () => {
    mockApi(API);
    renderRoute("/pipeline");
    expect(await screen.findByRole("link", { name: "View all won deals" })).toHaveAttribute("href", "/deals?stage=won");
    expect(screen.getByRole("link", { name: "View all lost deals" })).toHaveAttribute("href", "/deals?stage=lost");
  });

  it("Enter on a card opens the deal", async () => {
    mockApi(API);
    const router = renderRoute("/pipeline");
    (await screen.findByRole("button", { name: /Acme pilot/ })).focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(router.state.location.pathname).toBe("/deals/2"));
  });
});

describe("missing pages and records", () => {
  it("says when a page doesn't exist", async () => {
    mockApi(API);
    renderRoute("/nowhere");
    expect(await screen.findByText("This page doesn't exist")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to the dashboard" })).toHaveAttribute("href", "/");
  });

  it("says when a record no longer exists", async () => {
    mockApi(API);
    renderRoute("/deals/99");
    expect(await screen.findByText("This deal no longer exists")).toBeInTheDocument();
  });
});

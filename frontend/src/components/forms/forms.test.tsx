import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { META, mockApi, renderApp } from "../../test-utils";
import { ActivityForm } from "./ActivityForm";
import { ContactForm } from "./ContactForm";
import { DealForm } from "./DealForm";
import { OrganizationForm } from "./OrganizationForm";

const orgs = [
  {
    id: 1,
    name: "Acme",
    industry: null,
    website: null,
    notes: null,
    created_at: "",
    contact_count: 2,
    open_deal_count: 0,
    open_value: 0,
  },
  {
    id: 2,
    name: "Globex",
    industry: null,
    website: null,
    notes: null,
    created_at: "",
    contact_count: 1,
    open_deal_count: 0,
    open_value: 0,
  },
];
const contact = (id: number, name: string, organization_id: number) => ({
  id,
  name,
  organization_id,
  organization_name: "",
  email: null,
  phone: null,
  job_title: null,
  status: "lead",
  created_at: "",
});
const contacts = [contact(1, "Ann at Acme", 1), contact(2, "Bob at Acme", 1), contact(3, "Cy at Globex", 2)];
const base = { "/meta": META, "/organizations": orgs, "/contacts": contacts };

describe("required-field messages", () => {
  it("organization", async () => {
    mockApi(base);
    renderApp(<OrganizationForm onClose={() => {}} />);
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter a name")).toBeInTheDocument();
  });

  it("contact, and a bad email", async () => {
    const user = userEvent.setup();
    mockApi(base);
    renderApp(<ContactForm onClose={() => {}} />);
    await user.type(await screen.findByLabelText(/Email/), "nope");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter a name")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email address")).toBeInTheDocument();
  });

  it("deal", async () => {
    mockApi(base);
    renderApp(<DealForm onClose={() => {}} />);
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter a name")).toBeInTheDocument();
    expect(screen.getAllByRole("alert").map((a) => a.textContent)).toContain("Choose an organization");
  });

  it("activity", async () => {
    mockApi(base);
    renderApp(<ActivityForm parent={{ deal_id: 1 }} onDone={() => {}} />);
    await userEvent.click(await screen.findByRole("button", { name: "Log activity" }));
    expect(await screen.findByText("Enter a description")).toBeInTheDocument();
  });
});

it("puts focus in the first field", async () => {
  mockApi(base);
  renderApp(<OrganizationForm onClose={() => {}} />);
  await waitFor(() => expect(screen.getByLabelText(/Name/)).toHaveFocus());
});

describe("deal form", () => {
  it("fills in the stage's usual probability when the stage changes, which can then be overwritten", async () => {
    const user = userEvent.setup();
    mockApi(base);
    renderApp(<DealForm onClose={() => {}} />);
    const probability = await screen.findByLabelText(/Probability/);
    expect(probability).toHaveValue("10");
    await user.selectOptions(screen.getByLabelText(/Stage/), "negotiation");
    expect(probability).toHaveValue("75");
    await user.clear(probability);
    await user.type(probability, "60");
    expect(probability).toHaveValue("60");
  });

  it("lists only the chosen organization's contacts, and clears the contact when the organization changes", async () => {
    const user = userEvent.setup();
    mockApi(base);
    renderApp(<DealForm defaults={{ organization_id: 1, contact_id: 1 }} onClose={() => {}} />);
    const contactPicker = await screen.findByRole("combobox", { name: /Main contact/ });
    await waitFor(() => expect(contactPicker).toHaveTextContent("Ann at Acme"));

    await user.click(contactPicker);
    expect(screen.getByRole("option", { name: /Bob at Acme/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Cy at Globex/ })).not.toBeInTheDocument();
    await user.keyboard("{Escape}");

    await user.click(screen.getByRole("combobox", { name: /Organization/ }));
    await user.click(screen.getByRole("option", { name: "Globex" }));
    expect(screen.getByRole("combobox", { name: /Main contact/ })).toHaveTextContent("No main contact");
    await user.click(screen.getByRole("combobox", { name: /Main contact/ }));
    expect(screen.getByRole("option", { name: /Cy at Globex/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Bob at Acme/ })).not.toBeInTheDocument();
  });

  it("sends only the changed fields when editing, so a stage change gets the server's close-date rule", async () => {
    const user = userEvent.setup();
    const deal = {
      id: 5,
      name: "Sale",
      organization_id: 1,
      organization_name: "Acme",
      contact_id: null,
      contact_name: null,
      stage: "qualified",
      value: 1000,
      probability: 25,
      expected_revenue: 250,
      close_date: "2026-12-31",
      position: 0,
      created_at: "",
    };
    const calls = mockApi({ ...base, "PATCH /deals/5": { ...deal, stage: "won" } });
    renderApp(<DealForm deal={deal as never} onClose={() => {}} />);
    await user.selectOptions(await screen.findByLabelText(/Stage/), "won");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(calls.some((c) => c.method === "PATCH")).toBe(true));
    expect(calls.find((c) => c.method === "PATCH")!.body).toEqual({ stage: "won", probability: 100 });
  });
});

describe("activity form", () => {
  it("rejects a date in the future", async () => {
    const user = userEvent.setup();
    const calls = mockApi(base);
    renderApp(<ActivityForm parent={{ deal_id: 1 }} onDone={() => {}} />);
    await user.type(await screen.findByLabelText(/Description/), "Called them");
    const when = screen.getByLabelText(/When it happened/);
    await user.clear(when);
    await user.type(when, "2026-11-27T09:00");
    await user.click(screen.getByRole("button", { name: "Log activity" }));
    expect(await screen.findByText("The date can't be in the future")).toBeInTheDocument();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });
});

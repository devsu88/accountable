import { screen } from "@testing-library/react";
import { ConfirmDelete, deleteMessage } from "./ConfirmDelete";
import { META, mockApi, renderApp } from "../../test-utils";

describe("deleteMessage", () => {
  it("says what an organization's delete does", () => {
    expect(deleteMessage("organization", "Northwind Labs", { deals: 3, activities: 12, contacts: 4 })).toBe(
      "Delete Northwind Labs? This also deletes 3 deals and 12 activities. Its 4 contacts are kept, with no organization.",
    );
  });
  it("handles singular and empty counts", () => {
    expect(deleteMessage("organization", "Solo", { deals: 1, activities: 0, contacts: 1 })).toBe(
      "Delete Solo? This also deletes 1 deal. Its 1 contact is kept, with no organization.",
    );
    expect(deleteMessage("organization", "Empty", { deals: 0, activities: 0, contacts: 0 })).toBe(
      "Delete Empty? Nothing else is deleted.",
    );
  });
  it("says what a contact's delete does", () => {
    expect(deleteMessage("contact", "Ann Lee", { activities: 2, deals: 3 })).toBe(
      "Delete Ann Lee? This also deletes 2 activities logged on them. Their 3 deals are kept, with no main contact.",
    );
  });
  it("says what a deal's delete does", () => {
    expect(deleteMessage("deal", "Big sale", { activities: 5 })).toBe(
      "Delete Big sale? This also deletes its 5 activities.",
    );
    expect(deleteMessage("deal", "Quiet", { activities: 0 })).toBe("Delete Quiet? Nothing else is deleted.");
  });
});

describe("ConfirmDelete", () => {
  it("shows the server's counts and starts with Cancel focused", async () => {
    mockApi({
      "/meta": META,
      "/organizations/7/delete-impact": { deals: 3, activities: 12, contacts: 4, stage_changes: 9 },
    });
    renderApp(<ConfirmDelete kind="organization" id={7} name="Northwind Labs" onClose={() => {}} />);
    expect(await screen.findByText(/This also deletes 3 deals and 12 activities/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled();
  });
});

import type { ColumnDef } from "@tanstack/react-table";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { DataTable } from "./DataTable";

interface Row {
  id: number;
  name: string;
  industry: string;
  open: number;
}
const rows: Row[] = [
  { id: 1, name: "Northwind Labs", industry: "Manufacturing", open: 3 },
  { id: 2, name: "bluewater Logistics", industry: "Logistics", open: 12 },
  { id: 3, name: "Cartwheel", industry: "Logistics", open: 7 },
];
const columns: ColumnDef<Row>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "industry", header: "Industry" },
  { accessorKey: "open", header: "Open deals", meta: { numeric: true } },
];

function setup(data = rows) {
  render(
    <MemoryRouter>
      <DataTable
        data={data}
        columns={columns}
        noun={["organization", "organizations"]}
        initialSort={{ id: "name" }}
        rowHref={(r) => `/organizations/${r.id}`}
        rowLabel={(r) => r.name}
        onEdit={() => {}}
        onDelete={() => {}}
      />
    </MemoryRouter>,
  );
  return userEvent.setup();
}
const names = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((r) => within(r).getAllByRole("cell")[0].textContent);

describe("DataTable", () => {
  it("shows a count", () => {
    setup();
    expect(screen.getByText("3 organizations")).toBeInTheDocument();
  });

  it("searches every text column and ignores case", async () => {
    const user = setup();
    await user.type(screen.getByRole("searchbox"), "NORTHWIND");
    expect(names()).toEqual(["Northwind Labs"]);
    expect(screen.getByText("1 organization")).toBeInTheDocument();
    await user.clear(screen.getByRole("searchbox"));
    await user.type(screen.getByRole("searchbox"), "logistics");
    expect(names()).toEqual(["bluewater Logistics", "Cartwheel"]); // matched on name and on industry
  });

  it("sorts by a heading, and reverses on a second click", async () => {
    const user = setup();
    expect(names()).toEqual(["bluewater Logistics", "Cartwheel", "Northwind Labs"]);
    await user.click(screen.getByRole("button", { name: "Open deals" }));
    expect(names()).toEqual(["Northwind Labs", "Cartwheel", "bluewater Logistics"]); // 3, 7, 12
    await user.click(screen.getByRole("button", { name: "Open deals" }));
    expect(names()).toEqual(["bluewater Logistics", "Cartwheel", "Northwind Labs"]);
    expect(screen.getByRole("columnheader", { name: /Open deals/ })).toHaveAttribute("aria-sort", "descending");
  });

  it("shows an empty state when nothing matches, and clears the search", async () => {
    const user = setup();
    await user.type(screen.getByRole("searchbox"), "zzz");
    expect(screen.getByText("No organizations match")).toBeInTheDocument();
    expect(screen.getByText("0 organizations")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(names()).toHaveLength(3);
  });

  it("says so when there is no data at all", () => {
    setup([]);
    expect(screen.getByText("No organizations yet")).toBeInTheDocument();
  });

  it("gives every row reachable edit and delete buttons", () => {
    setup();
    expect(screen.getByRole("button", { name: "Edit Cartwheel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete Cartwheel" })).toBeInTheDocument();
  });
});

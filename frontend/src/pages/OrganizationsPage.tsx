import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useOrganizations } from "../api/hooks";
import type { OrganizationListItem } from "../api/types";
import { DataTable } from "../components/DataTable";
import { useForms } from "../components/forms/FormsProvider";
import { PageHeader } from "../components/layout/PageHeader";
import { Button } from "../components/ui/Button";
import { Loading, LoadFailed } from "../components/ui/Loading";
import { money } from "../lib/format";
import styles from "./Pages.module.css";

const columns: ColumnDef<OrganizationListItem>[] = [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => (
      <Link to={`/organizations/${row.original.id}`} className={styles.nameCell}>
        {row.original.name}
      </Link>
    ),
  },
  { accessorKey: "industry", header: "Industry", cell: ({ getValue }) => getValue<string | null>() ?? "" },
  {
    accessorKey: "website",
    header: "Website",
    cell: ({ getValue }) => getValue<string | null>()?.replace(/^https?:\/\//, "") ?? "",
  },
  { accessorKey: "contact_count", header: "Contacts", meta: { numeric: true } },
  { accessorKey: "open_deal_count", header: "Open deals", meta: { numeric: true } },
  {
    accessorKey: "open_value",
    header: "Open value",
    meta: { numeric: true },
    cell: ({ getValue }) => money(getValue<number>()),
  },
];

export function OrganizationsPage() {
  const forms = useForms();
  const { data, isLoading, isError, refetch } = useOrganizations();
  return (
    <>
      <PageHeader title="Organizations" subtitle="The businesses you sell to">
        <Button onClick={() => forms.add("organization")}>
          <Plus size={16} aria-hidden />
          Add organization
        </Button>
      </PageHeader>
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <LoadFailed onRetry={() => refetch()} />
      ) : (
        <DataTable
          data={data!}
          columns={columns}
          noun={["organization", "organizations"]}
          initialSort={{ id: "name" }}
          rowHref={(o) => `/organizations/${o.id}`}
          rowLabel={(o) => o.name}
          onEdit={(o) => forms.edit("organization", o)}
          onDelete={(o) => forms.remove("organization", o)}
          onAdd={() => forms.add("organization")}
          addLabel="Add organization"
        />
      )}
    </>
  );
}

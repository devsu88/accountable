import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useContacts } from "../api/hooks";
import type { Contact, ContactStatus } from "../api/types";
import { DataTable } from "../components/DataTable";
import { useForms } from "../components/forms/FormsProvider";
import { PageHeader } from "../components/layout/PageHeader";
import { Button } from "../components/ui/Button";
import { StatusChip } from "../components/ui/Chip";
import { Loading, LoadFailed } from "../components/ui/Loading";
import { Segmented } from "../components/ui/Segmented";
import styles from "./Pages.module.css";

const columns: ColumnDef<Contact>[] = [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => (
      <Link to={`/contacts/${row.original.id}`} className={styles.nameCell}>
        {row.original.name}
      </Link>
    ),
  },
  {
    id: "organization",
    header: "Organization",
    accessorFn: (c) => c.organization_name ?? "",
    cell: ({ row }) =>
      row.original.organization_id ? (
        <Link to={`/organizations/${row.original.organization_id}`}>{row.original.organization_name}</Link>
      ) : (
        <span className={styles.muted}>None</span>
      ),
  },
  { accessorKey: "job_title", header: "Job title", cell: ({ getValue }) => getValue<string | null>() ?? "" },
  { accessorKey: "email", header: "Email", cell: ({ getValue }) => getValue<string | null>() ?? "" },
  { accessorKey: "phone", header: "Phone", cell: ({ getValue }) => getValue<string | null>() ?? "" },
  { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusChip status={row.original.status} /> },
];

type Filter = "all" | ContactStatus;
const FILTERS: Filter[] = ["all", "lead", "qualified", "customer"];

export function ContactsPage() {
  const forms = useForms();
  const [params, setParams] = useSearchParams();
  const { data, isLoading, isError, refetch } = useContacts();
  const filter = FILTERS.includes(params.get("status") as Filter) ? (params.get("status") as Filter) : "all";
  const count = (status: Filter) => (data ?? []).filter((c) => status === "all" || c.status === status).length;
  const setFilter = (next: Filter) => setParams(next === "all" ? {} : { status: next }, { replace: true });

  return (
    <>
      <PageHeader title="Contacts" subtitle="Leads, qualified contacts and customers">
        <Button onClick={() => forms.add("contact")}>
          <Plus size={16} aria-hidden />
          Add contact
        </Button>
      </PageHeader>
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <LoadFailed onRetry={() => refetch()} />
      ) : (
        <DataTable
          data={data!.filter((c) => filter === "all" || c.status === filter)}
          columns={columns}
          noun={["contact", "contacts"]}
          initialSort={{ id: "name" }}
          rowHref={(c) => `/contacts/${c.id}`}
          rowLabel={(c) => c.name}
          onEdit={(c) => forms.edit("contact", c)}
          onDelete={(c) => forms.remove("contact", c)}
          onAdd={() => forms.add("contact")}
          addLabel="Add contact"
          toolbar={
            <Segmented
              label="Status"
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All", count: count("all") },
                { value: "lead", label: "Leads", count: count("lead") },
                { value: "qualified", label: "Qualified", count: count("qualified") },
                { value: "customer", label: "Customers", count: count("customer") },
              ]}
            />
          }
        />
      )}
    </>
  );
}

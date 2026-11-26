import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useDeals } from "../api/hooks";
import { useToday } from "../api/meta";
import type { Deal } from "../api/types";
import { DataTable } from "../components/DataTable";
import { useForms } from "../components/forms/FormsProvider";
import { PageHeader } from "../components/layout/PageHeader";
import { Button } from "../components/ui/Button";
import { LateChip, StageChip } from "../components/ui/Chip";
import { Loading, LoadFailed } from "../components/ui/Loading";
import { Segmented } from "../components/ui/Segmented";
import { formatDate, money, percent } from "../lib/format";
import { ALL_STAGES, STAGE_NAMES, isLate, isOpen } from "../lib/rules";
import styles from "./Pages.module.css";

type Filter = "all" | "open" | "won" | "lost";
const FILTERS: Filter[] = ["all", "open", "won", "lost"];
const matches = (deal: Deal, filter: Filter) =>
  filter === "all" || (filter === "open" ? isOpen(deal.stage) : deal.stage === filter);

export function DealsPage() {
  const forms = useForms();
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const { data, isLoading, isError, refetch } = useDeals();
  const filter = FILTERS.includes(params.get("stage") as Filter) ? (params.get("stage") as Filter) : "all";
  const count = (f: Filter) => (data ?? []).filter((d) => matches(d, f)).length;
  const setFilter = (next: Filter) => setParams(next === "all" ? {} : { stage: next }, { replace: true });

  const columns: ColumnDef<Deal>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => (
        <Link to={`/deals/${row.original.id}`} className={styles.nameCell}>
          {row.original.name}
        </Link>
      ),
    },
    {
      id: "organization",
      header: "Organization",
      accessorFn: (d) => d.organization_name,
      cell: ({ row }) => (
        <Link to={`/organizations/${row.original.organization_id}`}>{row.original.organization_name}</Link>
      ),
    },
    {
      id: "contact",
      header: "Main contact",
      accessorFn: (d) => d.contact_name ?? "",
      cell: ({ row }) =>
        row.original.contact_id ? (
          <Link to={`/contacts/${row.original.contact_id}`}>{row.original.contact_name}</Link>
        ) : (
          <span className={styles.muted}>None</span>
        ),
    },
    {
      id: "stage",
      header: "Stage",
      accessorFn: (d) => STAGE_NAMES[d.stage],
      sortingFn: (a, b) => ALL_STAGES.indexOf(a.original.stage) - ALL_STAGES.indexOf(b.original.stage),
      cell: ({ row }) => <StageChip stage={row.original.stage} />,
    },
    {
      accessorKey: "value",
      header: "Value",
      meta: { numeric: true },
      cell: ({ getValue }) => money(getValue<number>()),
    },
    {
      accessorKey: "probability",
      header: "Probability",
      meta: { numeric: true },
      cell: ({ getValue }) => percent(getValue<number>()),
    },
    {
      accessorKey: "expected_revenue",
      header: "Expected revenue",
      meta: { numeric: true },
      cell: ({ getValue }) => money(getValue<number>()),
    },
    {
      id: "close_date",
      header: "Close date",
      meta: { numeric: true },
      accessorFn: (d) => d.close_date ?? undefined,
      cell: ({ row }) => {
        const { stage, close_date } = row.original;
        if (!close_date) return <span className={styles.muted}>No date</span>;
        const late = isLate(stage, close_date, today);
        return (
          <span className={styles.dateCell}>
            {late && <LateChip />}
            <span className={late ? styles.late : undefined}>{formatDate(close_date)}</span>
          </span>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader title="Deals" subtitle="Everything in the pipeline, and everything closed">
        <Button onClick={() => forms.add("deal")}>
          <Plus size={16} aria-hidden />
          Add deal
        </Button>
      </PageHeader>
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <LoadFailed onRetry={() => refetch()} />
      ) : (
        <DataTable
          data={data!.filter((d) => matches(d, filter))}
          columns={columns}
          noun={["deal", "deals"]}
          initialSort={{ id: "close_date" }}
          rowHref={(d) => `/deals/${d.id}`}
          rowLabel={(d) => d.name}
          onEdit={(d) => forms.edit("deal", d)}
          onDelete={(d) => forms.remove("deal", d)}
          onAdd={() => forms.add("deal")}
          addLabel="Add deal"
          toolbar={
            <Segmented
              label="Stage"
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All", count: count("all") },
                { value: "open", label: "Open", count: count("open") },
                { value: "won", label: "Won", count: count("won") },
                { value: "lost", label: "Lost", count: count("lost") },
              ]}
            />
          }
        />
      )}
    </>
  );
}

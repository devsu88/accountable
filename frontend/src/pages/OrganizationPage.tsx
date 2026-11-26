import { Plus } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useOrganization } from "../api/hooks";
import { ApiError } from "../api/client";
import { useToday } from "../api/meta";
import { useForms } from "../components/forms/FormsProvider";
import { PageHeader } from "../components/layout/PageHeader";
import { MiniTable } from "../components/MiniTable";
import { RecordActions } from "../components/RecordActions";
import { Button } from "../components/ui/Button";
import { LateChip, StageChip, StatusChip } from "../components/ui/Chip";
import { Facts } from "../components/ui/Facts";
import { Loading, LoadFailed } from "../components/ui/Loading";
import { NotFound } from "../components/ui/NotFound";
import { Panel } from "../components/ui/Panel";
import { formatDate, money } from "../lib/format";
import { isLate } from "../lib/rules";
import styles from "./Pages.module.css";

export function OrganizationPage() {
  const id = Number(useParams().id);
  const forms = useForms();
  const today = useToday();
  const navigate = useNavigate();
  const { data, isLoading, error, refetch } = useOrganization(id);

  if (isLoading) return <Loading />;
  if (error instanceof ApiError && error.status === 404)
    return <NotFound what="organization" backTo="/organizations" backLabel="Back to organizations" />;
  if (error || !data) return <LoadFailed onRetry={() => refetch()} />;

  return (
    <div className={styles.stack}>
      <PageHeader title={data.name} subtitle={data.industry ?? "Organization"}>
        <RecordActions
          onEdit={() => forms.edit("organization", data)}
          onDelete={() => forms.remove("organization", data, () => navigate("/organizations"))}
        />
      </PageHeader>

      <Panel>
        <div className={styles.panelHead}>
          <h2>Details</h2>
        </div>
        <Facts
          items={[
            {
              label: "Website",
              value: data.website && (
                <a href={data.website} target="_blank" rel="noreferrer">
                  {data.website.replace(/^https?:\/\//, "")}
                </a>
              ),
            },
            { label: "Industry", value: data.industry },
            { label: "Added", value: formatDate(data.created_at) },
            { label: "Notes", value: data.notes },
          ]}
        />
      </Panel>

      <div className={styles.two}>
        <Panel>
          <div className={styles.panelHead}>
            <h2>Contacts</h2>
            <Button variant="secondary" onClick={() => forms.add("contact", { organization_id: data.id })}>
              <Plus size={15} aria-hidden />
              Add contact
            </Button>
          </div>
          <MiniTable
            rows={data.contacts}
            empty="No contacts at this organization yet."
            columns={[
              { header: "Name", cell: (c) => <Link to={`/contacts/${c.id}`}>{c.name}</Link> },
              { header: "Job title", cell: (c) => c.job_title ?? "" },
              { header: "Status", cell: (c) => <StatusChip status={c.status} /> },
            ]}
          />
        </Panel>
        <Panel>
          <div className={styles.panelHead}>
            <h2>Deals</h2>
            <Button variant="secondary" onClick={() => forms.add("deal", { organization_id: data.id })}>
              <Plus size={15} aria-hidden />
              Add deal
            </Button>
          </div>
          <MiniTable
            rows={data.deals}
            empty="No deals with this organization yet."
            columns={[
              { header: "Name", cell: (d) => <Link to={`/deals/${d.id}`}>{d.name}</Link> },
              { header: "Stage", cell: (d) => <StageChip stage={d.stage} /> },
              { header: "Value", numeric: true, cell: (d) => money(d.value) },
              {
                header: "Close date",
                numeric: true,
                cell: (d) =>
                  d.close_date ? (
                    <span className={isLate(d.stage, d.close_date, today) ? styles.late : undefined}>
                      {isLate(d.stage, d.close_date, today) && (
                        <>
                          <LateChip />{" "}
                        </>
                      )}
                      {formatDate(d.close_date)}
                    </span>
                  ) : (
                    ""
                  ),
              },
            ]}
          />
        </Panel>
      </div>
    </div>
  );
}

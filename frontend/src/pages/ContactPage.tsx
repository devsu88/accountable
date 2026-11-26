import { Link, useNavigate, useParams } from "react-router-dom";
import { useContact } from "../api/hooks";
import { ApiError } from "../api/client";
import { useToday } from "../api/meta";
import { useForms } from "../components/forms/FormsProvider";
import { PageHeader } from "../components/layout/PageHeader";
import { MiniTable } from "../components/MiniTable";
import { RecordActions } from "../components/RecordActions";
import { Timeline } from "../components/timeline/Timeline";
import { LateChip, StageChip, StatusChip } from "../components/ui/Chip";
import { Facts } from "../components/ui/Facts";
import { Loading, LoadFailed } from "../components/ui/Loading";
import { NotFound } from "../components/ui/NotFound";
import { Panel } from "../components/ui/Panel";
import { formatDate, money } from "../lib/format";
import { isLate } from "../lib/rules";
import styles from "./Pages.module.css";

export function ContactPage() {
  const id = Number(useParams().id);
  const forms = useForms();
  const today = useToday();
  const navigate = useNavigate();
  const { data, isLoading, error, refetch } = useContact(id);

  if (isLoading) return <Loading />;
  if (error instanceof ApiError && error.status === 404)
    return <NotFound what="contact" backTo="/contacts" backLabel="Back to contacts" />;
  if (error || !data) return <LoadFailed onRetry={() => refetch()} />;

  return (
    <div className={styles.stack}>
      <PageHeader
        title={data.name}
        subtitle={[data.job_title, data.organization?.name].filter(Boolean).join(" at ") || "Contact"}
      >
        <RecordActions
          onEdit={() => forms.edit("contact", data)}
          onDelete={() => forms.remove("contact", data, () => navigate("/contacts"))}
        />
      </PageHeader>

      <Panel>
        <div className={styles.panelHead}>
          <h2>Details</h2>
        </div>
        <Facts
          items={[
            { label: "Status", value: <StatusChip status={data.status} /> },
            {
              label: "Organization",
              value: data.organization && (
                <Link to={`/organizations/${data.organization.id}`}>{data.organization.name}</Link>
              ),
            },
            { label: "Job title", value: data.job_title },
            { label: "Email", value: data.email && <a href={`mailto:${data.email}`}>{data.email}</a> },
            { label: "Phone", value: data.phone },
          ]}
        />
      </Panel>

      <Panel>
        <div className={styles.panelHead}>
          <h2>Deals</h2>
        </div>
        <MiniTable
          rows={data.deals}
          empty="This contact isn't the main contact on any deal."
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

      <Timeline kind="contact" id={data.id} />
    </div>
  );
}

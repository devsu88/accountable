import { Link, useNavigate, useParams } from "react-router-dom";
import { useDeal } from "../api/hooks";
import { ApiError } from "../api/client";
import { useToday } from "../api/meta";
import { useForms } from "../components/forms/FormsProvider";
import { PageHeader } from "../components/layout/PageHeader";
import { RecordActions } from "../components/RecordActions";
import { Timeline } from "../components/timeline/Timeline";
import { LateChip, StageChip } from "../components/ui/Chip";
import { Facts } from "../components/ui/Facts";
import { Loading, LoadFailed } from "../components/ui/Loading";
import { NotFound } from "../components/ui/NotFound";
import { Panel } from "../components/ui/Panel";
import { formatDate, money, percent } from "../lib/format";
import { isLate } from "../lib/rules";
import styles from "./Pages.module.css";

export function DealPage() {
  const id = Number(useParams().id);
  const forms = useForms();
  const today = useToday();
  const navigate = useNavigate();
  const { data, isLoading, error, refetch } = useDeal(id);

  if (isLoading) return <Loading />;
  if (error instanceof ApiError && error.status === 404)
    return <NotFound what="deal" backTo="/deals" backLabel="Back to deals" />;
  if (error || !data) return <LoadFailed onRetry={() => refetch()} />;

  const late = isLate(data.stage, data.close_date, today);
  return (
    <div className={styles.stack}>
      <PageHeader title={data.name} subtitle={<StageChip stage={data.stage} />}>
        <RecordActions
          onEdit={() => forms.edit("deal", data)}
          onDelete={() => forms.remove("deal", data, () => navigate("/deals"))}
        />
      </PageHeader>

      <Panel>
        <div className={styles.figures} style={{ marginBottom: 20 }}>
          <div className={styles.figure}>
            <div className={styles.l}>Value</div>
            <div className={styles.v}>{money(data.value)}</div>
          </div>
          <div className={styles.figure}>
            <div className={styles.l}>Probability</div>
            <div className={styles.v}>{percent(data.probability)}</div>
          </div>
          <div className={styles.figure}>
            <div className={styles.l}>Expected revenue</div>
            <div className={`${styles.v} ${styles.good}`}>{money(data.expected_revenue)}</div>
          </div>
          <div className={styles.figure}>
            <div className={styles.l}>Close date</div>
            <div className={`${styles.v} ${late ? styles.late : ""}`}>
              {data.close_date ? formatDate(data.close_date) : "No date"}
              {late && <LateChip />}
            </div>
          </div>
        </div>
        <Facts
          items={[
            {
              label: "Organization",
              value: <Link to={`/organizations/${data.organization_id}`}>{data.organization_name}</Link>,
            },
            {
              label: "Main contact",
              value: data.contact_id && <Link to={`/contacts/${data.contact_id}`}>{data.contact_name}</Link>,
            },
            { label: "Added", value: formatDate(data.created_at) },
          ]}
        />
      </Panel>

      <Timeline kind="deal" id={data.id} />
    </div>
  );
}

import type { ContactStatus, Stage } from "../../api/types";
import { STAGE_NAMES } from "../../lib/rules";
import styles from "./Chip.module.css";

/** Stage and status chips always carry their word, so colour is never the only signal. */
export function StageChip({ stage }: { stage: Stage }) {
  return (
    <span className={styles.chip} data-stage={stage}>
      {STAGE_NAMES[stage]}
    </span>
  );
}

const STATUS_STAGE: Record<ContactStatus, Stage> = { lead: "lost", qualified: "qualified", customer: "new" };
const STATUS_NAMES: Record<ContactStatus, string> = { lead: "Lead", qualified: "Qualified", customer: "Customer" };

export function StatusChip({ status }: { status: ContactStatus }) {
  return (
    <span className={styles.chip} data-stage={STATUS_STAGE[status]}>
      {STATUS_NAMES[status]}
    </span>
  );
}

export function LateChip() {
  return <span className={`${styles.chip} ${styles.late}`}>Late</span>;
}

export function PlainChip({
  children,
  tone = "calm",
}: {
  children: React.ReactNode;
  tone?: "calm" | "alert" | "good";
}) {
  return <span className={`${styles.chip} ${styles[tone]}`}>{children}</span>;
}

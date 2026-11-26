import type { ReactNode } from "react";
import styles from "./Facts.module.css";

/** Label and value pairs for a record's details. Empty values are left out. */
export function Facts({ items }: { items: { label: string; value: ReactNode }[] }) {
  const shown = items.filter((i) => i.value !== null && i.value !== undefined && i.value !== "");
  if (shown.length === 0) return <p className={styles.empty}>No details yet.</p>;
  return (
    <dl className={styles.facts}>
      {shown.map((i) => (
        <div key={i.label}>
          <dt>{i.label}</dt>
          <dd>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

import type { ReactNode } from "react";
import styles from "./Segmented.module.css";

interface Option<T extends string> {
  value: T;
  label: ReactNode;
  count?: number;
}

/** A row of mutually exclusive choices: the activity type switch and the table filters. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: Option<T>[];
  label: string;
}) {
  return (
    <div className={styles.group} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={styles.option}
          data-on={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.count !== undefined && <span className={`${styles.count} mono`}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

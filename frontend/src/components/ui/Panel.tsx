import type { HTMLAttributes, ReactNode } from "react";
import styles from "./Panel.module.css";

export function Panel({ className, ...rest }: HTMLAttributes<HTMLElement>) {
  return <section className={[styles.panel, className].filter(Boolean).join(" ")} {...rest} />;
}

export function PanelTitle({ title, note, id }: { title: string; note?: ReactNode; id?: string }) {
  return (
    <div className={styles.title}>
      <h2 id={id}>{title}</h2>
      {note && <span>{note}</span>}
    </div>
  );
}

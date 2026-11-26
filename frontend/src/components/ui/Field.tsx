import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";
import styles from "./Field.module.css";

export interface ControlProps {
  id: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

interface Props {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  /** A control that takes an id, or a function that places those props itself. */
  children: ReactElement<Partial<ControlProps>> | ((props: ControlProps) => ReactElement);
}

export function Field({ label, required, error, hint, children }: Props) {
  const id = useId();
  const messageId = `${id}-message`;
  const props: ControlProps = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || hint ? messageId : undefined,
  };
  const control =
    typeof children === "function"
      ? children(props)
      : isValidElement(children)
        ? cloneElement(children, props)
        : children;
  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden>
            {" "}
            *
          </span>
        )}
      </label>
      {control as ReactNode}
      {error ? (
        <p id={messageId} className={styles.error} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

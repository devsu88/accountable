import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { IconButton } from "./Button";
import styles from "./Dialog.module.css";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  width?: number;
  /** Radix focuses the first field by default; confirm dialogs choose their own target. */
  onOpenAutoFocus?: (event: Event) => void;
}

/** Radix traps focus, closes on Escape, and gives focus back to what opened it. */
export function Dialog({ open, onOpenChange, title, description, children, width = 520, onOpenAutoFocus }: Props) {
  const content = useRef<HTMLDivElement>(null);
  // Without a choice from the caller, the first field gets focus rather than the close button.
  const focusFirstField = (event: Event) => {
    const first = content.current?.querySelector<HTMLElement>("input, textarea, select, [role=combobox]");
    if (first) {
      event.preventDefault();
      first.focus();
    }
  };
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className={styles.overlay} />
        <RadixDialog.Content
          ref={content}
          className={styles.content}
          style={{ width }}
          onOpenAutoFocus={onOpenAutoFocus ?? focusFirstField}
        >
          <div className={styles.head}>
            <RadixDialog.Title className={styles.title}>{title}</RadixDialog.Title>
            <RadixDialog.Close asChild>
              <IconButton label="Close">
                <X size={18} aria-hidden />
              </IconButton>
            </RadixDialog.Close>
          </div>
          {description ? (
            <RadixDialog.Description className={styles.description}>{description}</RadixDialog.Description>
          ) : (
            <RadixDialog.Description className="sr-only">{title}</RadixDialog.Description>
          )}
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>;
}

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { ActivityEntry, Contact, Deal, Organization } from "../../api/types";
import { ConfirmDelete, type ConfirmKind } from "../ui/ConfirmDelete";
import { Dialog } from "../ui/Dialog";
import { ActivityForm } from "./ActivityForm";
import { ContactForm } from "./ContactForm";
import { DealForm, type DealDefaults } from "./DealForm";
import { OrganizationForm } from "./OrganizationForm";

type Open =
  | { kind: "organization"; record?: Organization }
  | { kind: "contact"; record?: Contact; defaults?: Partial<Pick<Contact, "organization_id" | "status">> }
  | { kind: "deal"; record?: Deal; defaults?: DealDefaults }
  | { kind: "activity"; record: ActivityEntry };

interface Removal {
  kind: ConfirmKind;
  id: number;
  name: string;
  onDeleted?: () => void;
}

interface FormsApi {
  add: {
    (kind: "organization"): void;
    (kind: "contact", defaults?: Partial<Pick<Contact, "organization_id" | "status">>): void;
    (kind: "deal", defaults?: DealDefaults): void;
  };
  edit: {
    (kind: "organization", record: Organization): void;
    (kind: "contact", record: Contact): void;
    (kind: "deal", record: Deal): void;
    (kind: "activity", record: ActivityEntry): void;
  };
  remove: (kind: ConfirmKind, record: { id: number; name: string }, onDeleted?: () => void) => void;
}

const FormsContext = createContext<FormsApi | null>(null);

export function useForms(): FormsApi {
  const api = useContext(FormsContext);
  if (!api) throw new Error("useForms needs a FormsProvider");
  return api;
}

/** One place that opens the add, edit and delete dialogs, so any screen can ask for them. */
export function FormsProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open | null>(null);
  const [removal, setRemoval] = useState<Removal | null>(null);

  const api = useMemo<FormsApi>(
    () => ({
      add: ((kind: Open["kind"], defaults?: never) => setOpen({ kind, defaults } as Open)) as FormsApi["add"],
      edit: ((kind: Open["kind"], record: never) => setOpen({ kind, record } as Open)) as FormsApi["edit"],
      remove: (kind, record, onDeleted) => setRemoval({ kind, id: record.id, name: record.name, onDeleted }),
    }),
    [],
  );
  const close = () => setOpen(null);

  return (
    <FormsContext.Provider value={api}>
      {children}
      {open?.kind === "organization" && <OrganizationForm organization={open.record} onClose={close} />}
      {open?.kind === "contact" && <ContactForm contact={open.record} defaults={open.defaults} onClose={close} />}
      {open?.kind === "deal" && <DealForm deal={open.record} defaults={open.defaults} onClose={close} />}
      {open?.kind === "activity" && (
        <Dialog open onOpenChange={(o) => !o && close()} title="Edit activity">
          <ActivityForm activity={open.record} onDone={close} />
        </Dialog>
      )}
      {removal && <ConfirmDelete {...removal} onClose={() => setRemoval(null)} />}
    </FormsContext.Provider>
  );
}

import { useRef } from "react";
import { useDeleteActivity, useDeleteImpact, useDeleteRecord } from "../../api/hooks";
import type { DeleteImpact, DeleteKind } from "../../api/types";
import { Button } from "./Button";
import { Dialog, DialogActions } from "./Dialog";
import { useToast } from "./Toast";

export type ConfirmKind = DeleteKind | "activity";

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const be = (n: number) => (n === 1 ? "is" : "are");
const join = (parts: string[]) => parts.join(" and ");

const activities = (n: number) => count(n, "activity", "activities");

function organizationEffects({ deals = 0, activities: logged = 0, contacts = 0 }: DeleteImpact): string {
  const removed = [deals && count(deals, "deal"), logged && activities(logged)].filter(
    (part) => typeof part === "string",
  );
  let text = removed.length ? ` This also deletes ${join(removed)}.` : "";
  if (contacts) text += ` Its ${count(contacts, "contact")} ${be(contacts)} kept, with no organization.`;
  return text;
}

function contactEffects({ deals = 0, activities: logged = 0 }: DeleteImpact): string {
  let text = logged ? ` This also deletes ${activities(logged)} logged on them.` : "";
  if (deals) text += ` Their ${count(deals, "deal")} ${be(deals)} kept, with no main contact.`;
  return text;
}

const dealEffects = ({ activities: logged = 0 }: DeleteImpact) =>
  logged ? ` This also deletes its ${activities(logged)}.` : "";

// What else a delete changes, by kind. An activity deletes only itself.
const EFFECTS: Record<ConfirmKind, (impact: DeleteImpact) => string> = {
  organization: organizationEffects,
  contact: contactEffects,
  deal: dealEffects,
  activity: () => "",
};

/** The sentence the dialog shows, built from the counts the server says would be affected. */
export function deleteMessage(kind: ConfirmKind, name: string, impact: DeleteImpact): string {
  return `Delete ${name}?${EFFECTS[kind](impact) || " Nothing else is deleted."}`;
}

interface Props {
  kind: ConfirmKind;
  id: number;
  name: string;
  onClose: () => void;
  onDeleted?: () => void;
}

export function ConfirmDelete({ kind, id, name, onClose, onDeleted }: Props) {
  const toast = useToast();
  const cancel = useRef<HTMLButtonElement>(null);
  const deleteRecord = useDeleteRecord(kind === "activity" ? "deal" : kind);
  const deleteActivity = useDeleteActivity();
  const mutation = kind === "activity" ? deleteActivity : deleteRecord;
  // An activity deletes only itself, so there is nothing to look up.
  const impact = useDeleteImpact(kind === "activity" ? "deal" : kind, id, kind !== "activity");
  const ready = kind === "activity" || impact.isSuccess;

  const confirm = () =>
    mutation.mutate(id, {
      onSuccess: () => {
        toast.show(`${kind[0].toUpperCase()}${kind.slice(1)} deleted`);
        onClose();
        onDeleted?.();
      },
      onError: (error) => toast.error(error.message),
    });

  const message = !ready
    ? impact.isError
      ? `Delete ${name}?`
      : "Checking what else would be deleted"
    : deleteMessage(kind, name, impact.data ?? {});

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Delete ${kind}`}
      description={message}
      width={460}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        cancel.current?.focus();
      }}
    >
      <DialogActions>
        <Button ref={cancel} variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" onClick={confirm} disabled={!ready || mutation.isPending}>
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}

import { useRef } from "react";
import { useDeleteActivity, useDeleteImpact, useDeleteRecord } from "../../api/hooks";
import type { DeleteImpact, DeleteKind } from "../../api/types";
import { Button, } from "./Button";
import { Dialog, DialogActions } from "./Dialog";
import { useToast } from "./Toast";

export type ConfirmKind = DeleteKind | "activity";

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const be = (n: number) => (n === 1 ? "is" : "are");
const join = (parts: string[]) => parts.join(" and ");

/** The sentence the dialog shows, built from the counts the server says would be affected. */
export function deleteMessage(kind: ConfirmKind, name: string, impact: DeleteImpact): string {
  const { deals = 0, activities = 0, contacts = 0 } = impact;
  let text = `Delete ${name}?`;
  if (kind === "organization") {
    const removed = [deals && count(deals, "deal"), activities && count(activities, "activity", "activities")].filter(Boolean) as string[];
    if (removed.length) text += ` This also deletes ${join(removed)}.`;
    if (contacts) text += ` Its ${count(contacts, "contact")} ${be(contacts)} kept, with no organization.`;
    if (!removed.length && !contacts) text += " Nothing else is deleted.";
  } else if (kind === "contact") {
    if (activities) text += ` This also deletes ${count(activities, "activity", "activities")} logged on them.`;
    if (deals) text += ` Their ${count(deals, "deal")} ${be(deals)} kept, with no main contact.`;
    if (!activities && !deals) text += " Nothing else is deleted.";
  } else if (kind === "deal") {
    text += activities ? ` This also deletes its ${count(activities, "activity", "activities")}.` : " Nothing else is deleted.";
  } else {
    text += " Nothing else is deleted.";
  }
  return text;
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
    ? impact.isError ? `Delete ${name}?` : "Checking what else would be deleted"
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
        <Button ref={cancel} variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={confirm} disabled={!ready || mutation.isPending}>Delete</Button>
      </DialogActions>
    </Dialog>
  );
}

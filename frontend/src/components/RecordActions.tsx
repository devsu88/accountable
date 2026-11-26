import { Pencil, Trash2 } from "lucide-react";
import { Button } from "./ui/Button";

/** The edit and delete buttons in a record page's header. */
export function RecordActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <>
      <Button variant="secondary" onClick={onEdit}>
        <Pencil size={15} aria-hidden />
        Edit
      </Button>
      <Button variant="secondary" onClick={onDelete}>
        <Trash2 size={15} aria-hidden />
        Delete
      </Button>
    </>
  );
}

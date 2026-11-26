import { Check } from "lucide-react";
import { useToggleFollowUp } from "../../api/hooks";
import styles from "./Timeline.module.css";

/** The round tick box that marks a follow-up done, or brings it back. */
export function FollowUpTick({ id, done, description }: { id: number; done: boolean; description: string }) {
  const toggle = useToggleFollowUp();
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`${done ? "Mark not done" : "Mark done"}: ${description}`}
      title={done ? "Mark not done" : "Mark done"}
      className={styles.tick}
      data-done={done}
      onClick={() => toggle.mutate({ id, done: !done })}
    >
      {done && <Check size={12} strokeWidth={3} aria-hidden />}
    </button>
  );
}

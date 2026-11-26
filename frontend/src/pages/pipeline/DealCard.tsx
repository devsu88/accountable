import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { forwardRef, type HTMLAttributes, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useToday } from "../../api/meta";
import type { Deal } from "../../api/types";
import { LateChip } from "../../components/ui/Chip";
import { formatDate, money, percent } from "../../lib/format";
import { isLate } from "../../lib/rules";
import styles from "./Board.module.css";

interface ViewProps extends HTMLAttributes<HTMLDivElement> {
  deal: Deal;
  lifted?: boolean;
  placeholder?: boolean;
}

/** What a card looks like. The sortable and the drag overlay both use it. */
export const DealCardView = forwardRef<HTMLDivElement, ViewProps>(function DealCardView(
  { deal, lifted, placeholder, className, ...rest },
  ref,
) {
  const late = isLate(deal.stage, deal.close_date, useToday());
  return (
    <div
      ref={ref}
      data-stage={deal.stage}
      data-testid={`card-${deal.id}`}
      data-late={late}
      aria-label={`${deal.name}, ${deal.organization_name}`}
      className={[styles.card, lifted && styles.lifted, placeholder && styles.placeholder, className]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      <div className={styles.cardTop}>
        <div>
          <p className={styles.dealName}>{deal.name}</p>
          <p className={styles.org}>{deal.organization_name}</p>
        </div>
        {late && <LateChip />}
      </div>
      <p className={`${styles.value} mono`} title={money(deal.value)}>
        {money(deal.value)}
      </p>
      <div className={styles.meter} aria-hidden>
        <i style={{ width: `${Math.max(deal.probability, 3)}%` }} />
      </div>
      <div className={styles.foot}>
        <span className={late ? styles.lateDate : undefined}>
          {deal.close_date ? formatDate(deal.close_date) : "No close date"}
        </span>
        <span className="mono">{percent(deal.probability)}</span>
      </div>
    </div>
  );
});

export function SortableDealCard({ deal }: { deal: Deal }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });
  return (
    <DealCardView
      ref={setNodeRef}
      deal={deal}
      placeholder={isDragging}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={() => navigate(`/deals/${deal.id}`)}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        // Space picks a card up (dnd-kit); Enter opens it.
        if (event.key === "Enter") navigate(`/deals/${deal.id}`);
        else listeners?.onKeyDown?.(event);
      }}
    />
  );
}

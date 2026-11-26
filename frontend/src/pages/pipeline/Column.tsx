import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import type { Deal, Stage } from "../../api/types";
import { useForms } from "../../components/forms/FormsProvider";
import { shortMoney, money } from "../../lib/format";
import { STAGE_NAMES, isOpen } from "../../lib/rules";
import { totals } from "../../lib/board";
import { SortableDealCard } from "./DealCard";
import styles from "./Board.module.css";

export function Column({ stage, deals }: { stage: Stage; deals: Deal[] }) {
  const forms = useForms();
  const { setNodeRef } = useDroppable({ id: `col:${stage}` });
  const sums = totals(deals);
  const open = isOpen(stage);
  return (
    <section
      className={styles.column}
      data-stage={stage}
      data-testid={`column-${stage}`}
      aria-label={`${STAGE_NAMES[stage]} column`}
    >
      <header className={styles.header} data-solid={stage === "won"}>
        <div className={styles.headTop}>
          <h2>
            {STAGE_NAMES[stage]}{" "}
            <span className="mono" data-testid={`count-${stage}`}>
              {sums.count}
            </span>
          </h2>
          <button
            type="button"
            className={styles.add}
            aria-label={`Add deal to ${STAGE_NAMES[stage]}`}
            onClick={() => forms.add("deal", { stage })}
          >
            <Plus size={14} aria-hidden />
          </button>
        </div>
        <div className={styles.headBottom}>
          <b className="mono" title={money(sums.value)} data-testid={`value-${stage}`}>
            {shortMoney(sums.value)}
          </b>
          <span title={open ? money(sums.expected) : undefined} data-testid={`expected-${stage}`}>
            {open ? `${shortMoney(sums.expected)} expected` : "last 90 days"}
          </span>
        </div>
      </header>
      <div ref={setNodeRef} className={styles.cards}>
        <SortableContext items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
          {deals.map((deal) => (
            <SortableDealCard key={deal.id} deal={deal} />
          ))}
        </SortableContext>
      </div>
      {!open && (
        <Link to={`/deals?stage=${stage}`} className={styles.more}>
          View all {STAGE_NAMES[stage].toLowerCase()} deals
        </Link>
      )}
    </section>
  );
}

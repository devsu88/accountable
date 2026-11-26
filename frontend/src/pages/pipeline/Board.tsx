import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import { useMemo, useState } from "react";
import { useMoveDeal } from "../../api/hooks";
import { useProbabilities, useToday } from "../../api/meta";
import type { Deal, Stage } from "../../api/types";
import { applyMove, fullIndex, toColumns, visibleDeals } from "../../lib/board";
import { ALL_STAGES } from "../../lib/rules";
import { Column } from "./Column";
import { DealCardView } from "./DealCard";
import styles from "./Board.module.css";

interface Target {
  stage: Stage;
  index: number; // among all deals in the column, as the server numbers them
}

/** Left and right carry the card to the next column, up and down move it within the column. */
const columnCoordinates: KeyboardCoordinateGetter = (event, { context: { collisionRect, droppableRects } }) => {
  if (!collisionRect) return undefined;
  const columns = ALL_STAGES.map((stage) => droppableRects.get(`col:${stage}`)).filter((r) => r !== undefined);
  const centre = collisionRect.left + collisionRect.width / 2;
  const at = Math.max(
    0,
    columns.findIndex((r) => centre >= r.left && centre <= r.left + r.width),
  );
  const inside = (column: (typeof columns)[number], top: number) =>
    Math.min(Math.max(top, column.top), Math.max(column.top, column.top + column.height - collisionRect.height));
  const step = collisionRect.height + 8;

  if (event.code === "ArrowRight" || event.code === "ArrowLeft") {
    event.preventDefault();
    const next = columns[Math.min(Math.max(at + (event.code === "ArrowRight" ? 1 : -1), 0), columns.length - 1)];
    return { x: next.left + (next.width - collisionRect.width) / 2, y: inside(next, collisionRect.top) };
  }
  if (event.code === "ArrowDown" || event.code === "ArrowUp") {
    event.preventDefault();
    return {
      x: collisionRect.left,
      y: inside(columns[at], collisionRect.top + (event.code === "ArrowDown" ? step : -step)),
    };
  }
  return undefined;
};

export function Board({ deals }: { deals: Deal[] }) {
  const today = useToday();
  const probabilities = useProbabilities();
  const move = useMoveDeal();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  // With the keyboard the columns hold still while a card is carried, because dnd-kit works out the
  // next stop from where the other cards are. With the mouse the cards make room as you go.
  const [byKeyboard, setByKeyboard] = useState(false);

  // A small distance before a drag starts, so a plain click still opens the deal.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: columnCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] },
    }),
  );

  const base = useMemo(() => toColumns(deals), [deals]);
  const shown = useMemo(
    () =>
      activeId !== null && target && !byKeyboard
        ? applyMove(deals, activeId, target.stage, target.index, { today, probabilities })
        : deals,
    [deals, activeId, target, byKeyboard, today, probabilities],
  );
  const columns = useMemo(() => toColumns(shown), [shown]);
  const active = activeId !== null ? deals.find((d) => d.id === activeId) : undefined;

  /** Where a dragged card would land, from what it is currently over. */
  function resolve(event: DragOverEvent | DragEndEvent): Target | null {
    const { active: dragged, over } = event;
    if (!over || activeId === null) return null;
    const overId = String(over.id);
    let stage: Stage;
    let visibleIndex: number;
    if (overId.startsWith("col:")) {
      stage = overId.slice(4) as Stage;
      visibleIndex = Infinity; // dropped on the column itself: the end
    } else {
      const overDeal = deals.find((d) => d.id === over.id);
      if (!overDeal) return null;
      stage = overDeal.stage;
      const without = visibleDeals(stage, base[stage], today).filter((d) => d.id !== activeId);
      const at = without.findIndex((d) => d.id === over.id);
      if (at === -1) return null; // over the dragged card itself: nothing new to decide
      const rect = dragged.rect.current.translated;
      const below = rect ? rect.top + rect.height / 2 > over.rect.top + over.rect.height / 2 : false;
      visibleIndex = at + (below ? 1 : 0);
    }
    const visible = visibleDeals(stage, base[stage], today);
    return { stage, index: fullIndex(base[stage], visible, visibleIndex, activeId) };
  }

  const onDragStart = (event: DragStartEvent) => {
    setActiveId(Number(event.active.id));
    setByKeyboard(event.activatorEvent instanceof KeyboardEvent);
  };
  const onDragOver = (event: DragOverEvent) => {
    const next = resolve(event);
    setTarget((current) =>
      next && current && next.stage === current.stage && next.index === current.index ? current : (next ?? current),
    );
  };
  const onDragEnd = (event: DragEndEvent) => {
    const final = resolve(event) ?? target;
    if (activeId !== null && final) move.mutate({ dealId: activeId, stage: final.stage, index: final.index });
    setActiveId(null);
    setTarget(null);
  };
  const onDragCancel = () => {
    setActiveId(null);
    setTarget(null);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div className={styles.board}>
        {ALL_STAGES.map((stage) => (
          <Column key={stage} stage={stage} deals={visibleDeals(stage, columns[stage], today)} />
        ))}
      </div>
      <DragOverlay>{active && <DealCardView deal={active} lifted />}</DragOverlay>
    </DndContext>
  );
}

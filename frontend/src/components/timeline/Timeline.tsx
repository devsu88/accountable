import { ArrowRight, Mail, MoreHorizontal, Phone, StickyNote } from "lucide-react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Link } from "react-router-dom";
import { useTimeline } from "../../api/hooks";
import { useToday } from "../../api/meta";
import type { ActivityEntry, ActivityType, StageChangeEntry } from "../../api/types";
import { dueWording, formatDateTime } from "../../lib/format";
import { followUpState } from "../../lib/rules";
import { useForms } from "../forms/FormsProvider";
import { ActivityForm } from "../forms/ActivityForm";
import { IconButton } from "../ui/Button";
import { PlainChip, StageChip } from "../ui/Chip";
import { Loading, LoadFailed } from "../ui/Loading";
import { Panel, PanelTitle } from "../ui/Panel";
import { FollowUpTick } from "./FollowUpTick";
import styles from "./Timeline.module.css";

export const ACTIVITY_ICONS: Record<ActivityType, typeof Mail> = { note: StickyNote, call: Phone, email: Mail };
export const ACTIVITY_LABELS: Record<ActivityType, string> = { note: "Note", call: "Call", email: "Email" };

export function FollowUpChip({ entry }: { entry: ActivityEntry }) {
  const today = useToday();
  const state = followUpState(entry.follow_up_date, entry.done, today);
  if (!state || !entry.follow_up_date) return null;
  if (state === "done") return <PlainChip tone="good">Follow-up done</PlainChip>;
  const text = `Follow-up: ${dueWording(entry.follow_up_date, today)}`;
  return <PlainChip tone={state === "overdue" ? "alert" : "calm"}>{text}</PlainChip>;
}

function ActivityRow({ entry, showDeal }: { entry: ActivityEntry; showDeal: boolean }) {
  const forms = useForms();
  const Icon = ACTIVITY_ICONS[entry.type];
  return (
    <li className={styles.entry}>
      <span className={styles.pin}>
        <Icon size={12} aria-hidden />
      </span>
      <div className={styles.body}>
        <p className={styles.text}>
          <span className="sr-only">{ACTIVITY_LABELS[entry.type]}: </span>
          {entry.description}
        </p>
        <p className={styles.meta}>
          <time dateTime={entry.happened_at}>{formatDateTime(entry.happened_at)}</time>
          {showDeal && entry.deal_id && (
            <>
              {" "}
              · <Link to={`/deals/${entry.deal_id}`}>{entry.deal_name}</Link>
            </>
          )}
          <FollowUpChip entry={entry} />
        </p>
      </div>
      {entry.follow_up_date && <FollowUpTick id={entry.id} done={entry.done} description={entry.description} />}
      <Menu.Root>
        <Menu.Trigger asChild>
          <IconButton label="Activity actions">
            <MoreHorizontal size={16} aria-hidden />
          </IconButton>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content className={styles.menu} align="end" sideOffset={4}>
            <Menu.Item className={styles.menuItem} onSelect={() => forms.edit("activity", entry)}>
              Edit
            </Menu.Item>
            <Menu.Item
              className={`${styles.menuItem} ${styles.danger}`}
              onSelect={() => forms.remove("activity", { id: entry.id, name: "this activity" })}
            >
              Delete
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
    </li>
  );
}

/** Used by the timelines and the dashboard's recent activity: "Moved from A to B" with two chips. */
export function StageChangeSummary({ change }: { change: StageChangeEntry }) {
  if (change.from_stage === null) {
    return (
      <>
        Created in <StageChip stage={change.to_stage} />
      </>
    );
  }
  return (
    <>
      <span className="sr-only">Moved from </span>
      <StageChip stage={change.from_stage} />
      <ArrowRight size={13} aria-hidden />
      <span className="sr-only"> to </span>
      <StageChip stage={change.to_stage} />
    </>
  );
}

function StageChangeRow({ entry, showDeal }: { entry: StageChangeEntry; showDeal: boolean }) {
  return (
    <li className={`${styles.entry} ${styles.quiet}`}>
      <span className={styles.pin}>
        <ArrowRight size={12} aria-hidden />
      </span>
      <div className={styles.body}>
        <p className={styles.change}>
          <StageChangeSummary change={entry} />
          {showDeal && (
            <>
              <span aria-hidden>·</span>
              <Link to={`/deals/${entry.deal_id}`}>{entry.deal_name}</Link>
            </>
          )}
          <time className={styles.when} dateTime={entry.at}>
            {formatDateTime(entry.at)}
          </time>
        </p>
      </div>
    </li>
  );
}

/** The log box and the entries, newest first. A contact's timeline names the deal on entries from their deals. */
export function Timeline({ kind, id }: { kind: "contact" | "deal"; id: number }) {
  const timeline = useTimeline(kind, id);
  const parent = kind === "deal" ? { deal_id: id } : { contact_id: id };
  return (
    <>
      <Panel aria-labelledby="log-activity">
        <PanelTitle id="log-activity" title="Log activity" />
        <ActivityForm parent={parent} onDone={() => {}} />
      </Panel>
      <Panel aria-labelledby="timeline-title">
        <PanelTitle id="timeline-title" title="Timeline" note="Newest first" />
        {timeline.isLoading ? (
          <Loading />
        ) : timeline.isError ? (
          <LoadFailed onRetry={() => timeline.refetch()} />
        ) : timeline.data!.length === 0 ? (
          <p className={styles.empty}>Nothing logged yet.</p>
        ) : (
          <ol className={styles.list}>
            {timeline.data!.map((entry) =>
              entry.kind === "activity" ? (
                <ActivityRow key={`a${entry.id}`} entry={entry} showDeal={kind === "contact"} />
              ) : (
                <StageChangeRow key={`s${entry.id}`} entry={entry} showDeal={kind === "contact"} />
              ),
            )}
          </ol>
        )}
      </Panel>
    </>
  );
}

import { Link } from "react-router-dom";
import { useToday } from "../../api/meta";
import type { ActivityEntry, Dashboard } from "../../api/types";
import { FollowUpTick } from "../../components/timeline/FollowUpTick";
import { ACTIVITY_ICONS } from "../../components/timeline/Timeline";
import { Panel, PanelTitle } from "../../components/ui/Panel";
import { dueWording } from "../../lib/format";
import styles from "./Dashboard.module.css";

function Row({ entry, overdue }: { entry: ActivityEntry; overdue?: boolean }) {
  const today = useToday();
  const Icon = ACTIVITY_ICONS[entry.type];
  return (
    <li className={`${styles.fu} ${overdue ? styles.od : ""}`} data-testid={`follow-up-${entry.id}`}>
      <FollowUpTick id={entry.id} done={false} description={entry.description} />
      <div className={styles.fuMain}>
        <div className={styles.fuText}>{entry.description}</div>
        <div className={styles.fuSub}>
          <Icon size={12} aria-hidden />
          {entry.deal_id ? (
            <Link to={`/deals/${entry.deal_id}`}>{entry.deal_name}</Link>
          ) : (
            <Link to={`/contacts/${entry.contact_id}`}>{entry.contact_name}</Link>
          )}
        </div>
      </div>
      <div className={`${styles.due} ${overdue ? styles.overdue : ""}`}>{dueWording(entry.follow_up_date!, today)}</div>
    </li>
  );
}

function Group({
  title,
  entries,
  overdue,
  none,
}: {
  title: string;
  entries: ActivityEntry[];
  overdue?: boolean;
  none: string;
}) {
  return (
    <>
      <h3 className={`${styles.group} ${overdue ? styles.alert : ""}`} style={overdue ? undefined : { marginTop: 14 }}>
        {title}{" "}
        <span
          className={`${styles.n} ${overdue ? "" : styles.calm}`}
          data-testid={`count-${overdue ? "overdue" : "upcoming"}`}
        >
          {entries.length}
        </span>
      </h3>
      {entries.length === 0 ? (
        <p className={styles.none}>{none}</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {entries.map((e) => (
            <Row key={e.id} entry={e} overdue={overdue} />
          ))}
        </ul>
      )}
    </>
  );
}

export function FollowUps({ followUps }: { followUps: Dashboard["follow_ups"] }) {
  return (
    <Panel aria-labelledby="follow-ups">
      <PanelTitle id="follow-ups" title="Follow-ups" note="Tick to mark done" />
      <Group title="Overdue" entries={followUps.overdue} overdue none="Nothing overdue" />
      <Group title="Next 7 days" entries={followUps.upcoming} none="Nothing due in the next 7 days" />
    </Panel>
  );
}

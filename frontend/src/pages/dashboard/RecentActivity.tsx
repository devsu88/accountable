import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { Dashboard, TimelineEntry } from "../../api/types";
import { ACTIVITY_ICONS, StageChangeSummary } from "../../components/timeline/Timeline";
import { Panel, PanelTitle } from "../../components/ui/Panel";
import { relativeDate } from "../../lib/format";
import styles from "./Dashboard.module.css";

function Entry({ entry }: { entry: TimelineEntry }) {
  if (entry.kind === "stage_change") {
    return (
      <li className={styles.ev}>
        <span className={styles.pin}>
          <ArrowRight size={12} aria-hidden />
        </span>
        <div className={styles.evText}>
          <Link to={`/deals/${entry.deal_id}`}>{entry.deal_name}</Link>
          <span style={{ color: "var(--ink-muted)", fontWeight: 400 }}> · {entry.organization_name}</span>
        </div>
        <div className={styles.evSub}>
          <StageChangeSummary change={entry} />
          <time dateTime={entry.at}>{relativeDate(entry.at)}</time>
        </div>
      </li>
    );
  }
  const Icon = ACTIVITY_ICONS[entry.type];
  return (
    <li className={styles.ev}>
      <span className={styles.pin}>
        <Icon size={11} aria-hidden />
      </span>
      <div className={styles.evText}>{entry.description}</div>
      <div className={styles.evSub}>
        {entry.deal_id ? (
          <Link to={`/deals/${entry.deal_id}`}>{entry.deal_name}</Link>
        ) : (
          <Link to={`/contacts/${entry.contact_id}`}>{entry.contact_name}</Link>
        )}
        <time dateTime={entry.at}>{relativeDate(entry.at)}</time>
      </div>
    </li>
  );
}

export function RecentActivity({ entries }: { entries: Dashboard["recent_activity"] }) {
  return (
    <Panel aria-labelledby="recent-activity">
      <PanelTitle id="recent-activity" title="Recent activity" note="Latest 10" />
      {entries.length === 0 ? (
        <p className={styles.none}>Nothing has happened yet.</p>
      ) : (
        <ol className={styles.tl}>
          {entries.map((e) => (
            <Entry key={`${e.kind}${e.id}`} entry={e} />
          ))}
        </ol>
      )}
    </Panel>
  );
}

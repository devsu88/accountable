import { useDashboard } from "../api/hooks";
import { PageHeader } from "../components/layout/PageHeader";
import { Loading, LoadFailed } from "../components/ui/Loading";
import { Panel, PanelTitle } from "../components/ui/Panel";
import { formatLongDate } from "../lib/format";
import { greeting } from "../lib/rules";
import styles from "./dashboard/Dashboard.module.css";
import { FollowUps } from "./dashboard/FollowUps";
import { Funnel } from "./dashboard/Funnel";
import { HeroPanel } from "./dashboard/HeroPanel";
import { RecentActivity } from "./dashboard/RecentActivity";
import { WonLostChart } from "./dashboard/WonLostChart";

export function DashboardPage() {
  const { data, isLoading, isError, refetch } = useDashboard();
  if (isLoading) return <Loading />;
  if (isError || !data) return <LoadFailed onRetry={() => refetch()} />;

  const overdue = data.follow_ups.overdue.length;
  const subtitle = [
    formatLongDate(data.today),
    overdue > 0 && `${overdue} ${overdue === 1 ? "follow-up is" : "follow-ups are"} overdue`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <PageHeader title={greeting(new Date())} subtitle={subtitle}>
        <span className={styles.period}>
          <span className={styles.periodInner}>Last 12 months</span>
        </span>
      </PageHeader>
      <HeroPanel data={data} />
      <div className={`${styles.row} ${styles.row2}`}>
        <Panel>
          <PanelTitle title="Sales funnel" note="Value reaching each stage · deals created in the last 12 months" />
          <Funnel data={data.funnel} />
        </Panel>
        <Panel>
          <PanelTitle
            title="Deals won and lost"
            note={
              <span className={styles.keys}>
                <span>
                  <i className={styles.dot} style={{ background: "var(--ink)" }} /> Won
                </span>
                <span>
                  <i className={styles.dot} style={{ background: "var(--neutral)" }} /> Lost
                </span>
              </span>
            }
          />
          <WonLostChart months={data.months} />
        </Panel>
      </div>
      <div className={`${styles.row} ${styles.row3}`}>
        <FollowUps followUps={data.follow_ups} />
        <RecentActivity entries={data.recent_activity} />
      </div>
    </>
  );
}

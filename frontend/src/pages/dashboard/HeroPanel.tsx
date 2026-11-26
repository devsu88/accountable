import { Link } from "react-router-dom";
import type { Dashboard } from "../../api/types";
import { PanelTitle, Panel } from "../../components/ui/Panel";
import { money, shortMoney } from "../../lib/format";
import { STAGE_NAMES } from "../../lib/rules";
import { RevenueChart } from "./RevenueChart";
import styles from "./Dashboard.module.css";

function Kpi({
  label,
  value,
  caption,
  tone,
  extra,
  title,
  testId,
}: {
  label: string;
  value: string;
  caption: string;
  tone?: "good";
  extra?: React.ReactNode;
  title?: string;
  testId: string;
}) {
  return (
    <div className={styles.kpi}>
      <div className={styles.kpiLabel}>
        {label}
        {extra}
      </div>
      <div className={`${styles.kpiValue} ${tone ? styles[tone] : ""}`} title={title} data-testid={testId}>
        {value}
      </div>
      <div className={styles.kpiCap}>{caption}</div>
    </div>
  );
}

export function HeroPanel({ data }: { data: Dashboard }) {
  const { open_pipeline, expected_revenue, won_this_month: won, win_rate: rate } = data;
  const change = won.change_percent;
  const monthName = new Date(`${data.today}T00:00:00`).toLocaleString("en-US", { month: "long" });
  return (
    <Panel className={styles.hero}>
      <div className={styles.kpis}>
        <Kpi
          testId="kpi-open"
          label="Open pipeline"
          value={shortMoney(open_pipeline.value)}
          title={money(open_pipeline.value)}
          caption={`${open_pipeline.count} open ${open_pipeline.count === 1 ? "deal" : "deals"}`}
        />
        <Kpi
          testId="kpi-expected"
          label="Expected revenue"
          value={shortMoney(expected_revenue)}
          title={money(expected_revenue)}
          caption="Value × probability of close"
        />
        <Kpi
          testId="kpi-won"
          label="Won this month"
          tone="good"
          value={shortMoney(won.value)}
          title={money(won.value)}
          extra={
            change !== null && (
              <span className={styles.change} data-down={change < 0}>
                {change < 0 ? `down ${-change}%` : `up ${change}%`}
              </span>
            )
          }
          caption={`${won.count} ${won.count === 1 ? "deal" : "deals"} closed in ${monthName}`}
        />
        <Kpi
          testId="kpi-win-rate"
          label="Win rate"
          value={rate.percent === null ? "None yet" : `${rate.percent}%`}
          caption={`${rate.won} won, ${rate.lost} lost in 12 months`}
        />
      </div>

      <div
        className={styles.strip}
        role="img"
        aria-label={`Open pipeline by stage. ${data.open_by_stage.map((s) => `${STAGE_NAMES[s.stage]}: ${money(s.value)}`).join(". ")}`}
        data-testid="pipeline-bar"
      >
        {data.open_by_stage
          .filter((s) => s.value > 0)
          .map((s) => (
            <Link
              key={s.stage}
              to="/pipeline"
              data-stage={s.stage}
              style={{ flex: s.value }}
              title={`${STAGE_NAMES[s.stage]}: ${money(s.value)}. Open the pipeline`}
              aria-label={`${STAGE_NAMES[s.stage]}, open the pipeline`}
            />
          ))}
      </div>
      <div className={styles.legend}>
        <span>Open pipeline by stage</span>
        {data.open_by_stage.map((s) => (
          <Link key={s.stage} to="/pipeline" data-stage={s.stage}>
            <span className={styles.dot} /> {STAGE_NAMES[s.stage]} <b title={money(s.value)}>{shortMoney(s.value)}</b> ·{" "}
            {shortMoney(s.expected)} expected
          </Link>
        ))}
      </div>

      <div className={styles.chartTitle}>
        <PanelTitle title="Revenue won" note={`${shortMoney(data.revenue_12_months)} over the last 12 months`} />
      </div>
      <RevenueChart months={data.months} />
    </Panel>
  );
}

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Dashboard } from "../../api/types";
import styles from "./Dashboard.module.css";

type Month = Dashboard["months"][number];

function Tip({ active, payload }: { active?: boolean; payload?: { payload: Month }[] }) {
  if (!active || !payload?.length) return null;
  const m = payload[0].payload;
  return (
    <div className={styles.tip}>
      <div>{m.label}</div>
      <div>
        <b>{m.won_count}</b> won
      </div>
      <div>
        <b>{m.lost_count}</b> lost
      </div>
    </div>
  );
}

const tick = { fontFamily: "var(--font-mono)", fontSize: 11, fill: "var(--ink-muted)" };

export function WonLostChart({ months }: { months: Month[] }) {
  const summary = months.map((m) => `${m.label}: ${m.won_count} won, ${m.lost_count} lost`).join(". ");
  return (
    <figure className={styles.chartWrap} style={{ margin: 0 }}>
      <div role="img" aria-label={`Deals won and lost per month. ${summary}`} data-testid="won-lost-chart">
        <ResponsiveContainer width="100%" height={250}>
          <BarChart
            data={months}
            margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            barGap={2}
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke="var(--divider)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={tick} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={tick} />
            <Tooltip content={<Tip />} cursor={{ fill: "var(--page)" }} />
            <Bar
              dataKey="won_count"
              fill="var(--ink)"
              radius={[7, 7, 0, 0]}
              maxBarSize={14}
              isAnimationActive={false}
            />
            <Bar
              dataKey="lost_count"
              fill="var(--neutral)"
              radius={[7, 7, 0, 0]}
              maxBarSize={14}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">{summary}</figcaption>
    </figure>
  );
}

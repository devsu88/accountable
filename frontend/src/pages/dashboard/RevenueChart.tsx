import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Dashboard } from "../../api/types";
import { money, shortMoney } from "../../lib/format";
import styles from "./Dashboard.module.css";

type Month = Dashboard["months"][number];

function Tip({ active, payload }: { active?: boolean; payload?: { payload: Month }[] }) {
  if (!active || !payload?.length) return null;
  const m = payload[0].payload;
  return (
    <div className={styles.tip}>
      <div>{m.label}</div>
      <b>{money(m.revenue)}</b>
      <div>{m.won_count} {m.won_count === 1 ? "deal" : "deals"} won</div>
    </div>
  );
}

const tick = { fontFamily: "var(--font-mono)", fontSize: 11, fill: "var(--ink-muted)" };

/** Revenue won per month, with a dot on every month and a light fill under the line. */
export function RevenueChart({ months }: { months: Month[] }) {
  const summary = months.map((m) => `${m.label}: ${money(m.revenue)} from ${m.won_count} deals`).join(". ");
  return (
    <figure className={styles.chartWrap} style={{ margin: 0 }}>
      <div role="img" aria-label={`Revenue won per month. ${summary}`} data-testid="revenue-chart">
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={months} margin={{ top: 12, right: 12, left: 0, bottom: 0 }} accessibilityLayer={false}>
            <defs>
              <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--divider)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={tick} />
            <YAxis tickLine={false} axisLine={false} tick={tick} tickFormatter={shortMoney} width={56} />
            <Tooltip content={<Tip />} cursor={{ stroke: "var(--divider)" }} />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="var(--primary)"
              strokeWidth={2.5}
              fill="url(#revenue-fill)"
              dot={{ r: 4, fill: "#fff", stroke: "var(--primary)", strokeWidth: 2 }}
              activeDot={{ r: 6 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">{summary}</figcaption>
    </figure>
  );
}

import type { Stage } from "../../api/types";
import { money, percent, shortMoney } from "../../lib/format";
import { STAGE_NAMES } from "../../lib/rules";
import styles from "./Dashboard.module.css";

interface Props {
  data: { stage: Stage; value: number; count: number }[];
  width?: number;
  height?: number;
}

const MIN_HEIGHT = 18;

/**
 * A funnel that flows left to right: one section per stage, as tall as the value that reached it,
 * with the edges curving from one stage's height to the next. Recharts has no such chart.
 */
export function Funnel({ data, width = 680, height = 180 }: Props) {
  const sectionWidth = width / data.length;
  const max = Math.max(...data.map((d) => d.value), 1);
  const mid = height / 2;
  const heightAt = (i: number) => Math.max(MIN_HEIGHT, (data[Math.min(i, data.length - 1)].value / max) * height);
  const summary = data.map((d) => `${STAGE_NAMES[d.stage]}: ${d.count} deals, ${money(d.value)}`).join(". ");

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label={`Sales funnel. ${summary}`}>
        {data.map((d, i) => {
          const x0 = i * sectionWidth + (i ? 2 : 0);
          const x1 = (i + 1) * sectionWidth - 2;
          const a = heightAt(i) / 2;
          const b = heightAt(i + 1) / 2;
          const bend = (x0 + x1) / 2;
          return (
            <g key={d.stage} data-stage={d.stage}>
              <path
                data-testid={`funnel-section-${d.stage}`}
                data-height={heightAt(i)}
                d={`M${x0},${mid - a} C${bend},${mid - a} ${bend},${mid - b} ${x1},${mid - b} L${x1},${mid + b} C${bend},${mid + b} ${bend},${mid + a} ${x0},${mid + a} Z`}
                fill="var(--stage)"
              />
              <text
                x={x0 + 12}
                y={mid + 5}
                className="mono"
                fontSize="13"
                fontWeight="600"
                fill={d.stage === "won" ? "var(--on-ink)" : "var(--on-bright)"}
              >
                {d.count}
              </text>
            </g>
          );
        })}
      </svg>
      <div className={styles.funLabels} style={{ gridTemplateColumns: `repeat(${data.length}, 1fr)` }}>
        {data.map((d, i) => (
          <div key={d.stage} data-stage={d.stage}>
            <div className={styles.funName}>{STAGE_NAMES[d.stage]}</div>
            <div className={`${styles.funValue} mono`} title={money(d.value)}>
              {shortMoney(d.value)}
            </div>
            <div className={styles.funNote}>
              {i === 0
                ? `${d.count} deals`
                : `${data[i - 1].value ? percent((d.value / data[i - 1].value) * 100) : "0%"} of ${STAGE_NAMES[data[i - 1].stage]}`}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

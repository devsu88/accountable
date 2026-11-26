import { useDeals } from "../api/hooks";
import { PageHeader } from "../components/layout/PageHeader";
import { Loading, LoadFailed } from "../components/ui/Loading";
import { money, shortMoney } from "../lib/format";
import { boardTotals } from "../lib/board";
import { Board } from "./pipeline/Board";
import styles from "./Pages.module.css";

export function PipelinePage() {
  const { data, isLoading, isError, refetch } = useDeals();
  const totals = data ? boardTotals(data) : null;
  return (
    <>
      <PageHeader title="Pipeline" subtitle="Drag a card to change its stage or its place in a column">
        {totals && (
          <div className={styles.figures}>
            <div className={styles.figure}>
              <div className={styles.l}>Open value</div>
              <div className={styles.v} title={money(totals.value)} data-testid="board-value">
                {shortMoney(totals.value)}
              </div>
            </div>
            <div className={styles.figure}>
              <div className={styles.l}>Expected revenue</div>
              <div className={`${styles.v} ${styles.good}`} title={money(totals.expected)} data-testid="board-expected">
                {shortMoney(totals.expected)}
              </div>
            </div>
            <div className={styles.figure}>
              <div className={styles.l}>Open deals</div>
              <div className={styles.v} data-testid="board-count">
                {totals.count}
              </div>
            </div>
          </div>
        )}
      </PageHeader>
      {isLoading ? <Loading /> : isError ? <LoadFailed onRetry={() => refetch()} /> : <Board deals={data!} />}
    </>
  );
}

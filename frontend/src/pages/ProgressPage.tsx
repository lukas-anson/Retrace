import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useApi } from '../api/client';
import type { Progress } from '../api/types';
import styles from './ProgressPage.module.css';

/** Brighter cells mean more repeats; the step size is coarse on purpose so habits stand out. */
function heatLevel(count: number): number {
  return Math.min(count, 3);
}

export function ProgressPage() {
  const api = useApi();
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    api.getProgress().then(setProgress);
  }, [api]);

  if (!progress) return <main className={styles.page} aria-busy="true" />;

  const columnTotals = progress.errorTypes.map((_, column) =>
    progress.rows.reduce((sum, row) => sum + row.counts[column], 0),
  );

  return (
    <main className={styles.page}>
      <div>
        <h1 className={styles.heading}>Where your mistakes repeat</h1>
        <p className={styles.lede}>
          Each cell counts attempts with that pattern and error type. Bright cells are habits, not accidents.
        </p>
      </div>

      <div className={styles.columns}>
        <div className={styles.tableWrap}>
          <table className={styles.heatmap}>
            <thead>
              <tr>
                <th scope="col">Pattern</th>
                {progress.errorTypes.map((errorType) => (
                  <th key={errorType} scope="col">
                    {errorType}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {progress.rows.map((row) => (
                <tr key={row.pattern}>
                  <th scope="row">{row.pattern}</th>
                  {row.counts.map((count, column) => (
                    <td key={progress.errorTypes[column]} data-level={heatLevel(count)}>
                      {count === 0 ? <span aria-label="none">·</span> : count}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">All {progress.totalAttempts} attempts</th>
                {columnTotals.map((total, column) => (
                  <td key={progress.errorTypes[column]}>{total}</td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>

        <aside className={styles.aside}>
          <section aria-labelledby="study-next-heading" className={styles.studyNext}>
            <div className={styles.eyebrow}>Study next</div>
            <h2 id="study-next-heading" className={styles.studyTitle}>
              {progress.studyNext.title}
            </h2>
            <p className={styles.reason}>{progress.studyNext.reason}</p>
            <ul className={styles.problems}>
              {progress.studyNext.problems.map((problem) => (
                <li key={problem.title}>
                  <a href={problem.url}>{problem.title}</a>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="recent-heading">
            <h2 id="recent-heading" className={styles.recentHeading}>
              Recent attempts
            </h2>
            {progress.recent.map((attempt) => (
              <Link key={attempt.title} to={`/attempts/${attempt.attemptId}`} className={styles.recentRow}>
                <span className={styles.recentTitle}>{attempt.title}</span>
                <span className={styles.recentMeta}>
                  {attempt.date} · {attempt.closeness}
                </span>
              </Link>
            ))}
          </section>
        </aside>
      </div>
    </main>
  );
}

import { useMemo, type CSSProperties } from 'react';
import type { Step } from '../../api/attempts';
import styles from './GridView.module.css';
import { Legend } from './Legend';
import { buildLegend, cellKeys, markOf, readNodeState } from './nodeState';
import { useCurrentInView } from './useCurrentInView';
import { findVariable, formatValue } from './values';
import type { ViewProps } from './viewProps';

function readRows(step: Step | undefined, source: string | null): unknown[][] | null {
  const value = step && source !== null ? findVariable(step, source)?.value : undefined;
  return Array.isArray(value) && value.every(Array.isArray) ? value : null;
}

const showCell = (value: unknown) => (typeof value === 'string' ? value : formatValue(value));

export function GridView({ structure, steps, index, isBug }: ViewProps) {
  const { source } = structure;
  const canvasRef = useCurrentInView(index);
  // Sized for the largest step, so a table that grows doesn't move the page.
  const [rowCount, columnCount] = useMemo(() => {
    const grids = steps.flatMap((step) => {
      const rows = readRows(step, source);
      return rows ? [rows] : [];
    });
    return [
      grids.reduce((most, rows) => Math.max(most, rows.length), 0),
      grids.reduce((most, rows) => Math.max(most, ...rows.map((row) => row.length)), 0),
    ];
  }, [steps, source]);

  const rows = readRows(steps[index], source);
  const previousRows = readRows(steps[index - 1], source);
  const state = readNodeState(steps, index, structure, cellKeys);
  const outside = [...state.pointers].filter(([key]) => {
    const [row, column] = key.split(',').map(Number);
    return rows !== null && rows[row]?.[column] === undefined;
  });
  const indexes = (length: number) => Array.from({ length }, (_, number) => number);

  return (
    <figure className={styles.figure}>
      <div ref={canvasRef} className={styles.canvas}>
        <table
          className={styles.grid}
          style={{ '--row-count': rowCount, '--column-count': columnCount } as CSSProperties}
        >
          <caption className="visually-hidden">{source}</caption>
          <thead>
            <tr>
              <td />
              {indexes(columnCount).map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {indexes(rowCount).map((row) => (
              <tr key={row}>
                <th scope="row">{row}</th>
                {indexes(columnCount).map((column) => {
                  const value = rows?.[row]?.[column];
                  if (value === undefined) return <td key={column} className={styles.cell} data-mark="missing" />;
                  const mark = markOf(`${row},${column}`, state);
                  const isChanged = previousRows !== null && showCell(previousRows[row]?.[column]) !== showCell(value);
                  return (
                    <td
                      key={column}
                      className={styles.cell}
                      data-mark={mark === 'current' && isBug ? 'bug' : mark}
                      data-changed={isChanged}
                    >
                      {showCell(value)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.caption} data-bug={isBug}>
        {rows === null
          ? `${source} has no value yet`
          : [...state.pointers].map(([key, names]) => `${names.join(', ')} = ${key.replace(',', ', ')}`).join(', ')}
        {outside.length > 0 && ` (outside ${source})`}
      </p>
      <Legend items={buildLegend(steps, structure)} />
    </figure>
  );
}

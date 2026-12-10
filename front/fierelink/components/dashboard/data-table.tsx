import type { ReactNode } from "react";

export type Column<T> = {
  key: string;
  header: string;
  /** First column renders as a row header for screen-reader navigation. */
  isRowHeader?: boolean;
  cell: (row: T) => ReactNode;
};

/**
 * Accessible horizontal-scrolling data table shared across dashboard CRUD screens.
 * Keyboard users can tab into the scroll region and scroll horizontally on narrow screens.
 */
export function DataTable<T>({
  id,
  caption,
  columns,
  rows,
  rowKey,
  minWidth = "min-w-[44rem]",
}: {
  id: string;
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  minWidth?: string;
}) {
  return (
    <div
      role="region"
      aria-labelledby={`${id}-caption`}
      tabIndex={0}
      className="overflow-x-auto rounded-xl border-2 border-secondary"
    >
      <table className={`w-full ${minWidth} border-collapse text-left text-lg`}>
        <caption id={`${id}-caption`} className="sr-only">
          {caption}
        </caption>
        <thead>
          <tr className="border-b-2 border-text-dark bg-secondary-light/50">
            {columns.map((column) => (
              <th key={column.key} scope="col" className="p-3 font-bold text-text-dark">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-secondary last:border-b-0">
              {columns.map((column) =>
                column.isRowHeader ? (
                  <th key={column.key} scope="row" className="p-3 font-semibold text-text-dark">
                    {column.cell(row)}
                  </th>
                ) : (
                  <td key={column.key} className="p-3 align-top">
                    {column.cell(row)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

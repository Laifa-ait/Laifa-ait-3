import React from "react";

export interface Column<T> {
  header: React.ReactNode;
  accessor: keyof T | ((item: T) => React.ReactNode);
  className?: string;
  mobileLabel?: string;
}

interface AdminDataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (item: T) => string;
  emptyState?: React.ReactNode;
  onRowClick?: (item: T) => void;
  isLoading?: boolean;
  skeletonRows?: number;
}

export function AdminDataTable<T>({
  data,
  columns,
  keyExtractor,
  emptyState,
  onRowClick,
  isLoading,
  skeletonRows = 6,
}: AdminDataTableProps<T>) {
  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-[#E3E9E5] overflow-hidden" aria-busy="true">
        <div className="hidden md:block">
          <div className="bg-[#F7F8F6] border-b border-[#E3E9E5] px-4 py-3 grid gap-4" style={{ gridTemplateColumns: `repeat(${Math.max(1, columns.length)}, minmax(0, 1fr))` }}>
            {columns.map((_, idx) => (
              <div key={idx} className="h-3 w-20 bg-[#E3E9E5] rounded animate-pulse" />
            ))}
          </div>
          <div className="divide-y divide-[#E3E9E5]">
            {Array.from({ length: skeletonRows }).map((_, rowIdx) => (
              <div
                key={rowIdx}
                className="px-4 py-3.5 grid gap-4 items-center"
                style={{ gridTemplateColumns: `repeat(${Math.max(1, columns.length)}, minmax(0, 1fr))` }}
              >
                {columns.map((_, colIdx) => (
                  <div
                    key={colIdx}
                    className={`h-3.5 rounded bg-[#EFF3F1] animate-pulse ${colIdx === 0 ? "w-24" : "w-3/4"}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="md:hidden divide-y divide-[#E3E9E5]">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="p-4 space-y-2.5">
              <div className="h-3.5 w-1/3 bg-[#EFF3F1] rounded animate-pulse" />
              <div className="h-3 w-2/3 bg-[#EFF3F1] rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-[#E3E9E5] p-8 md:p-10 text-center flex flex-col items-center justify-center">
        {emptyState || (
          <div className="text-[#5F7073] font-medium text-sm">Aucune donnée disponible.</div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-[#E3E9E5] overflow-hidden">
      {/* Mobile stacked list (zero horizontal overflow) */}
      <div className="md:hidden divide-y divide-[#E3E9E5]">
        {data.map((item) => (
          <div
            key={keyExtractor(item)}
            onClick={() => onRowClick?.(item)}
            className={`p-3.5 space-y-2 transition-colors ${
              onRowClick ? "cursor-pointer active:bg-[#F7F8F6]" : ""
            }`}
          >
            {columns.map((col, colIdx) => {
              const cellValue =
                typeof col.accessor === "function"
                  ? col.accessor(item)
                  : (item[col.accessor] as React.ReactNode);
              const isHeaderString = typeof col.header === "string";

              return (
                <div
                  key={colIdx}
                  className="flex items-start justify-between gap-3 text-xs tabular-nums"
                >
                  <div className="text-[11px] font-semibold text-[#5F7073] shrink-0 pt-0.5 max-w-[42%]">
                    {col.mobileLabel ||
                      (isHeaderString ? col.header : colIdx === 0 ? "Sélection" : col.header)}
                  </div>
                  <div className="text-right font-medium text-[#0F1B1D] min-w-0 flex-1 flex justify-end">
                    {cellValue}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Desktop & Tablet high-density table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-[#F7F8F6] border-b border-[#E3E9E5]">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  className={`admin-table-th px-4 py-3 text-xs font-semibold text-[#5F7073] whitespace-nowrap ${
                    col.className || ""
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3E9E5] tabular-nums">
            {data.map((item) => (
              <tr
                key={keyExtractor(item)}
                onClick={() => onRowClick?.(item)}
                className={`hover:bg-[#F7F8F6]/80 transition-colors ${
                  onRowClick ? "cursor-pointer" : ""
                }`}
              >
                {columns.map((col, colIdx) => (
                  <td
                    key={colIdx}
                    className={`admin-table-td px-4 py-3 text-sm text-[#0F1B1D] ${col.className || ""}`}
                  >
                    {typeof col.accessor === "function"
                      ? col.accessor(item)
                      : (item[col.accessor] as React.ReactNode)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const Pagination = ({
  pagination,
  onPageChange,
  limit,
  onLimitChange,
  limitOptions = [6, 9, 12, 24],
}) => {
  if (!pagination || (pagination.totalPages <= 1 && !onLimitChange)) {
    return null;
  }

  return (
    <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-800/80 pt-5 sm:flex-row">
      <div className="text-xs text-slate-400">
        Showing page <span className="text-slate-200">{pagination.page}</span>{" "}
        of <span className="text-slate-200">{Math.max(1, pagination.totalPages)}</span>{" "}
        ({pagination.total} total)
      </div>

      <div className="flex items-center gap-3">
        {onLimitChange && (
          <select
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            aria-label="Items per page"
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            {limitOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt} / page
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          disabled={!pagination.hasPrevPage}
          onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
          className="cursor-pointer rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>

        <button
          type="button"
          disabled={!pagination.hasNextPage}
          onClick={() => onPageChange(pagination.page + 1)}
          className="cursor-pointer rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
};

import { Link } from "react-router";

export const RepoCard = ({ repo, onQuickAdd }) => {
  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onQuickAdd?.(repo);
  };

  return (
    <Link
      to={`/repos/${repo._id}`}
      className="repo-card group relative flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-indigo-500/60 hover:bg-slate-900"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <h2 className="truncate text-base font-semibold text-white group-hover:text-indigo-400">
            {repo.name}
          </h2>
          <span className="shrink-0 rounded-full border border-slate-700 px-2 py-0.5 text-xs text-slate-300">
            ★ {repo.stars ?? 0}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-sm text-slate-400">
          {repo.summary || repo.description || "No description provided."}
        </p>

        {repo.notes && (
          <p className="mt-2 line-clamp-1 text-xs text-emerald-300/90">
            Note: {repo.notes}
          </p>
        )}
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {repo.language && (
            <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-xs font-medium text-indigo-300">
              {repo.language}
            </span>
          )}
          {repo.tags?.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300"
            >
              #{tag}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={handleQuickAdd}
          className="shrink-0 cursor-pointer rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100 hover:bg-indigo-500"
        >
          + Add Repo
        </button>
      </div>
    </Link>
  );
};

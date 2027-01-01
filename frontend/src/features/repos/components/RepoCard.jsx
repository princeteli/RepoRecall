import { Link } from "react-router";

export const RepoCard = ({ repo }) => {
  return (
    <Link
      to={`/repos/${repo._id}`}
      className="repo-card group flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-indigo-500/60 hover:bg-slate-900"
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
          {repo.description || "No description provided."}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {repo.language && (
          <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-xs font-medium text-indigo-300">
            {repo.language}
          </span>
        )}
        {repo.tags?.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300"
          >
            #{tag}
          </span>
        ))}
      </div>
    </Link>
  );
};

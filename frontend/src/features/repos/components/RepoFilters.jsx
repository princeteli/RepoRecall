export const RepoFilters = ({
  search,
  language,
  sort,
  onSearchChange,
  onLanguageChange,
  onSortChange,
}) => {
  return (
    <div className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:grid-cols-4">
      <input
        type="text"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search name, description, topics..."
        className="sm:col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
      />

      <input
        type="text"
        value={language}
        onChange={(e) => onLanguageChange(e.target.value)}
        placeholder="Language (e.g. JavaScript)"
        className="rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
      />

      <select
        value={sort}
        onChange={(e) => onSortChange(e.target.value)}
        className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
      >
        <option value="-pushedAt">Recently Pushed</option>
        <option value="-stars">Most Stars</option>
        <option value="name">Name (A-Z)</option>
        <option value="-createdAt">Newest Synced</option>
      </select>
    </div>
  );
};

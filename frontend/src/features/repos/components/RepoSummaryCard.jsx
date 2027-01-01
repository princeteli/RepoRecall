export const RepoSummaryCard = ({ repo, summarizing, onGenerate }) => {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-white">AI Summary</h2>
        <button
          type="button"
          onClick={onGenerate}
          disabled={summarizing}
          className="cursor-pointer rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {summarizing
            ? "Generating..."
            : repo.summary
              ? "Refresh Summary"
              : "Generate Summary"}
        </button>
      </div>

      {repo.summary ? (
        <div className="mt-4 space-y-4">
          <p className="text-sm leading-relaxed text-slate-200">
            {repo.summary}
          </p>

          {repo.techStack?.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Tech Stack
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {repo.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-300"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}

          {repo.mainFeatures?.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Main Features
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300">
                {repo.mainFeatures.map((feature, idx) => (
                  <li key={idx}>{feature}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-400">
          No summary generated yet. Click &quot;Generate Summary&quot; to
          analyze the README and metadata.
        </p>
      )}
    </section>
  );
};

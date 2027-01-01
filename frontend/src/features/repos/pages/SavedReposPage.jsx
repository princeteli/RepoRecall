import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import gsap from "gsap";
import { useRepos } from "../hooks/useRepos";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { RepoFilters } from "../components/RepoFilters";
import { RepoQuickSaveModal } from "../components/RepoQuickSaveModal";

export const SavedReposPage = () => {
  const {
    repos,
    pagination,
    loading,
    summarizing,
    saving,
    fetchRepos,
    generateSummary,
    saveNotesAndTags,
  } = useRepos();

  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState("-pushedAt");
  const [page, setPage] = useState(1);
  const [editingRepo, setEditingRepo] = useState(null);
  const [activeSummaryId, setActiveSummaryId] = useState(null);

  const debouncedSearch = useDebounce(search, 400);
  const debouncedLanguage = useDebounce(language, 400);

  const listRef = useRef(null);

  useEffect(() => {
    fetchRepos({
      saved: true,
      search: debouncedSearch || undefined,
      language: debouncedLanguage || undefined,
      sort,
      page,
      limit: 9,
    });
  }, [debouncedSearch, debouncedLanguage, sort, page, fetchRepos]);

  useEffect(() => {
    if (!repos.length) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".saved-repo-card",
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.35,
          stagger: 0.06,
          ease: "power2.out",
          clearProps: "all",
        }
      );
    }, listRef);

    return () => ctx.revert();
  }, [repos]);

  const handleGenerateSummary = async (repoId) => {
    setActiveSummaryId(repoId);
    await generateSummary(repoId);
    setActiveSummaryId(null);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Saved Repositories</h1>
          <p className="mt-1 text-sm text-slate-400">
            {pagination?.total ?? 0} repositories with saved notes, tags, or AI
            summaries
          </p>
        </div>

        <Link
          to="/repos"
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
        >
          Browse All Repos
        </Link>
      </div>

      <RepoFilters
        search={search}
        language={language}
        sort={sort}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onLanguageChange={(val) => {
          setLanguage(val);
          setPage(1);
        }}
        onSortChange={(val) => {
          setSort(val);
          setPage(1);
        }}
      />

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-400">
          Loading saved repositories...
        </div>
      ) : repos.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/40 p-10 text-center">
          <p className="text-sm text-slate-300">
            No saved repositories yet. Go to{" "}
            <Link to="/repos" className="text-indigo-400 hover:underline">
              Repos
            </Link>{" "}
            and hover over any card to click &quot;+ Add Repo&quot;.
          </p>
        </div>
      ) : (
        <>
          <div ref={listRef} className="mt-6 grid gap-5 md:grid-cols-2">
            {repos.map((repo) => (
              <article
                key={repo._id}
                className="saved-repo-card flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      to={`/repos/${repo._id}`}
                      className="text-lg font-semibold text-white hover:text-indigo-400"
                    >
                      {repo.name}
                    </Link>
                    <div className="flex items-center gap-2">
                      {repo.language && (
                        <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-xs font-medium text-indigo-300">
                          {repo.language}
                        </span>
                      )}
                      <span className="rounded-full border border-slate-700 px-2 py-0.5 text-xs text-slate-300">
                        ★ {repo.stars ?? 0}
                      </span>
                    </div>
                  </div>

                  {/* AI Summary */}
                  <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                        AI Summary
                      </span>
                      <button
                        type="button"
                        disabled={summarizing && activeSummaryId === repo._id}
                        onClick={() => handleGenerateSummary(repo._id)}
                        className="cursor-pointer text-xs font-medium text-indigo-300 hover:text-indigo-200 disabled:opacity-50"
                      >
                        {summarizing && activeSummaryId === repo._id
                          ? "Generating..."
                          : repo.summary
                            ? "Refresh Summary"
                            : "Generate Summary"}
                      </button>
                    </div>

                    {repo.summary ? (
                      <>
                        <p className="mt-2 text-sm leading-relaxed text-slate-200">
                          {repo.summary}
                        </p>
                        {repo.techStack?.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {repo.techStack.map((tech) => (
                              <span
                                key={tech}
                                className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="mt-2 text-xs text-slate-400">
                        No summary yet. Click &quot;Generate Summary&quot; to
                        summarize this repo.
                      </p>
                    )}
                  </div>

                  {/* Personal Notes & Tags */}
                  {repo.notes && (
                    <div className="mt-4">
                      <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                        Your Notes
                      </span>
                      <p className="mt-1 text-sm text-slate-300">{repo.notes}</p>
                    </div>
                  )}

                  {repo.tags?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {repo.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-xs text-emerald-300"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4 text-xs">
                  <button
                    type="button"
                    onClick={() => setEditingRepo(repo)}
                    className="cursor-pointer font-medium text-indigo-400 hover:text-indigo-300"
                  >
                    Edit Notes &amp; Tags
                  </button>
                  <div className="flex items-center gap-4">
                    <Link
                      to={`/practice?repoId=${repo._id}`}
                      className="font-medium text-emerald-400 hover:text-emerald-300"
                    >
                      Practice Now
                    </Link>
                    <Link
                      to={`/repos/${repo._id}`}
                      className="text-slate-300 hover:text-white"
                    >
                      Full Details →
                    </Link>
                    <a
                      href={repo.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-slate-400 hover:text-white"
                    >
                      GitHub ↗
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {pagination?.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={!pagination.hasPrevPage}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="cursor-pointer rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-slate-400">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
                className="cursor-pointer rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {editingRepo && (
        <RepoQuickSaveModal
          repo={editingRepo}
          saving={saving}
          onClose={() => setEditingRepo(null)}
          onSave={saveNotesAndTags}
        />
      )}
    </main>
  );
};

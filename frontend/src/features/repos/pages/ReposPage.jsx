import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRepos } from "../hooks/useRepos";
import { RepoFilters } from "../components/RepoFilters";
import { RepoCard } from "../components/RepoCard";

gsap.registerPlugin(ScrollTrigger);

export const ReposPage = () => {
  const { repos, pagination, loading, syncing, fetchRepos, syncRepos } =
    useRepos();

  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState("-pushedAt");
  const [page, setPage] = useState(1);

  const gridRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRepos({
        search: search || undefined,
        language: language || undefined,
        sort,
        page,
        limit: 9,
      });
    }, 250);

    return () => clearTimeout(timer);
  }, [search, language, sort, page, fetchRepos]);

  useEffect(() => {
    if (!repos.length) return;
    const ctx = gsap.context(() => {
      gsap.from(".repo-card", {
        y: 18,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: "power2.out",
        scrollTrigger: {
          trigger: gridRef.current,
          start: "top 90%",
          once: true,
        },
      });
    }, gridRef);

    return () => ctx.revert();
  }, [repos]);

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleLanguageChange = (value) => {
    setLanguage(value);
    setPage(1);
  };

  const handleSortChange = (value) => {
    setSort(value);
    setPage(1);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Your Repositories</h1>
          <p className="mt-1 text-sm text-slate-400">
            {pagination?.total ?? 0} synced repositories
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            syncRepos({
              search: search || undefined,
              language: language || undefined,
              sort,
              page,
              limit: 9,
            })
          }
          disabled={syncing}
          className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {syncing ? "Syncing GitHub..." : "Sync GitHub Repos"}
        </button>
      </div>

      <RepoFilters
        search={search}
        language={language}
        sort={sort}
        onSearchChange={handleSearchChange}
        onLanguageChange={handleLanguageChange}
        onSortChange={handleSortChange}
      />

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-400">
          Loading repositories...
        </div>
      ) : repos.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/40 p-10 text-center">
          <p className="text-sm text-slate-300">
            No repositories found. Click &quot;Sync GitHub Repos&quot; to
            import your public repositories.
          </p>
        </div>
      ) : (
        <>
          <div
            ref={gridRef}
            className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {repos.map((repo) => (
              <RepoCard key={repo._id} repo={repo} />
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
    </main>
  );
};

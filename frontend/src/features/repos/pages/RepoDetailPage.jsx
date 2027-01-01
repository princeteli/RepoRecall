import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router";
import gsap from "gsap";
import { useRepos } from "../hooks/useRepos";
import { RepoSummaryCard } from "../components/RepoSummaryCard";
import { RepoNotesForm } from "../components/RepoNotesForm";
import { RepoDetailSkeleton } from "../../../shared/components/Skeleton";

export const RepoDetailPage = () => {
  const { id } = useParams();
  const {
    selectedRepo,
    loading,
    summarizing,
    saving,
    fetchRepoById,
    generateSummary,
    saveNotesAndTags,
  } = useRepos();

  const detailRef = useRef(null);

  useEffect(() => {
    if (id) {
      fetchRepoById(id);
    }
  }, [id, fetchRepoById]);

  useEffect(() => {
    if (!selectedRepo) return;
    const ctx = gsap.context(() => {
      gsap.from(".detail-section", {
        y: 18,
        opacity: 0,
        duration: 0.45,
        stagger: 0.1,
        ease: "power2.out",
      });
    }, detailRef);

    return () => ctx.revert();
  }, [selectedRepo?._id]);

  if (loading && !selectedRepo) {
    return <RepoDetailSkeleton />;
  }

  if (!selectedRepo) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-sm text-slate-400">Repository not found.</p>
        <Link
          to="/repos"
          className="mt-3 inline-block text-sm text-indigo-400 hover:underline"
        >
          Back to Repositories
        </Link>
      </div>
    );
  }

  return (
    <main ref={detailRef} className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <Link
        to="/repos"
        className="inline-block text-sm text-slate-400 hover:text-white"
      >
        ← Back to Repositories
      </Link>

      <section className="detail-section rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">
              {selectedRepo.name}
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              {selectedRepo.description || "No description provided."}
            </p>
          </div>
          <a
            href={selectedRepo.url}
            target="_blank"
            rel="noreferrer"
            className="w-full rounded-lg border border-slate-700 px-3.5 py-2 text-center text-sm font-medium text-slate-200 transition hover:bg-slate-800 sm:w-auto"
          >
            View on GitHub ↗
          </a>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          {selectedRepo.language && (
            <span className="rounded-md bg-indigo-500/15 px-2.5 py-1 font-medium text-indigo-300">
              {selectedRepo.language}
            </span>
          )}
          <span className="rounded-md border border-slate-700 px-2.5 py-1 text-slate-300">
            ★ {selectedRepo.stars ?? 0}
          </span>
          {selectedRepo.topics?.map((topic) => (
            <span
              key={topic}
              className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300"
            >
              {topic}
            </span>
          ))}
        </div>
      </section>

      <div className="detail-section">
        <RepoSummaryCard
          repo={selectedRepo}
          summarizing={summarizing}
          onGenerate={() => generateSummary(selectedRepo._id)}
        />
      </div>

      <div className="detail-section">
        <RepoNotesForm
          repo={selectedRepo}
          saving={saving}
          onSave={(payload) => saveNotesAndTags(selectedRepo._id, payload)}
        />
      </div>
    </main>
  );
};

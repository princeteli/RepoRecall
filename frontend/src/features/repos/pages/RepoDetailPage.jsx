import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router";
import gsap from "gsap";
import { useRepos } from "../hooks/useRepos";
import { RepoSummaryCard } from "../components/RepoSummaryCard";
import { RepoNotesForm } from "../components/RepoNotesForm";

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
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-slate-400">
        Loading repository...
      </div>
    );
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
    <main ref={detailRef} className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <Link
        to="/repos"
        className="inline-block text-sm text-slate-400 hover:text-white"
      >
        ← Back to Repositories
      </Link>

      <section className="detail-section rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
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
            className="rounded-lg border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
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

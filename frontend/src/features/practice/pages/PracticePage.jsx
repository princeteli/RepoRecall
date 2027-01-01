import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import gsap from "gsap";
import { useRepos } from "../../repos/hooks/useRepos";
import { usePractice } from "../hooks/usePractice";
import { Pagination } from "../../../shared/components/Pagination";
import { PracticeSkeleton } from "../../../shared/components/Skeleton";

export const PracticePage = () => {
  const [searchParams] = useSearchParams();
  const initialRepoId = searchParams.get("repoId") || "";

  const { repos, fetchRepos } = useRepos();
  const {
    sessions,
    activeSession,
    setActiveSession,
    progress,
    pagination,
    generating,
    submitting,
    fetchHistory,
    startPractice,
    submitAnswers,
  } = usePractice();

  const [selectedRepoId, setSelectedRepoId] = useState(initialRepoId);
  const [historyPage, setHistoryPage] = useState(1);
  const [answers, setAnswers] = useState(["", ""]);
  const [codeSolution, setCodeSolution] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    fetchRepos({ saved: true, limit: 50 });
  }, [fetchRepos]);

  useEffect(() => {
    fetchHistory({ page: historyPage, limit: 5 });
  }, [fetchHistory, historyPage]);

  useEffect(() => {
    if (!selectedRepoId && repos.length > 0) {
      setSelectedRepoId(initialRepoId || repos[0]._id);
    }
  }, [repos, selectedRepoId, initialRepoId]);

  useEffect(() => {
    if (activeSession) {
      setAnswers(
        activeSession.userAnswers?.answers?.length === 2
          ? activeSession.userAnswers.answers
          : ["", ""]
      );
      setCodeSolution(activeSession.userAnswers?.codeSolution || "");
    }
  }, [activeSession]);

  useEffect(() => {
    if (!activeSession) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".practice-block",
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.35,
          stagger: 0.08,
          clearProps: "all",
        }
      );
    }, containerRef);
    return () => ctx.revert();
  }, [activeSession?._id]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!activeSession) return;
    submitAnswers(activeSession._id, { answers, codeSolution });
  };

  return (
    <main ref={containerRef} className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Revision &amp; Practice Coach
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Pick a saved repo — RepoRecall finds an older folder/topic, gives
            notes, 2 questions &amp; 1 coding challenge, and grades your work.
          </p>
        </div>
      </div>

      {/* Repo Selector */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center">
        <select
          value={selectedRepoId}
          onChange={(e) => setSelectedRepoId(e.target.value)}
          className="w-full min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none sm:min-w-60"
        >
          {repos.length === 0 ? (
            <option value="">No saved repos yet</option>
          ) : (
            repos.map((r) => (
              <option key={r._id} value={r._id}>
                {r.name} {r.language ? `(${r.language})` : ""}
              </option>
            ))
          )}
        </select>

        <button
          type="button"
          disabled={generating || !selectedRepoId}
          onClick={() => startPractice(selectedRepoId)}
          className="w-full cursor-pointer rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {generating ? "Scanning Repo..." : "What Should I Revise?"}
        </button>
      </div>

      {/* Active Revision Session */}
      {generating ? (
        <PracticeSkeleton />
      ) : activeSession && (
        <div className="space-y-5">
          {/* Reminder Banner */}
          <div className="practice-block rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-300">
                  Folder: {activeSession.folderPath}
                </span>
                <span className="rounded-md bg-purple-500/20 px-2.5 py-1 text-xs font-semibold capitalize text-purple-200">
                  {activeSession.mode === "spaced_revision"
                    ? "Spaced Revision"
                    : "New Topic"}
                </span>
                <span className="rounded-md bg-rose-500/20 px-2.5 py-1 text-xs font-semibold capitalize text-rose-200">
                  Importance: {activeSession.importance || "medium"}
                </span>
                {progress && (
                  <span className="rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-medium text-indigo-200">
                    Studied: {progress.completedFoldersCount} /{" "}
                    {progress.totalFolders} folders
                    {progress.dueCount > 0 ? ` (${progress.dueCount} due)` : ""}
                  </span>
                )}
              </div>
              <span className="text-xs text-amber-200/80">
                Last touched ~{activeSession.daysSinceStudied} day(s) ago
              </span>
            </div>
            <p className="mt-3 text-base font-medium text-amber-100">
              {activeSession.reminderMessage}
            </p>
          </div>

          {/* Topics & Short Notes */}
          <div className="practice-block grid gap-5 md:grid-cols-2">
            <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-indigo-400">
                Topics to Revise
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {activeSession.topics?.map((topic) => (
                  <span
                    key={topic}
                    className="rounded-md bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-200"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-400">
                Short Revision Notes
              </h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-300">
                {activeSession.shortNotes?.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </section>
          </div>

          {/* 2 Questions + 1 Coding Challenge Form */}
          <form
            onSubmit={handleSubmit}
            className="practice-block space-y-5 rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
          >
            <h2 className="text-lg font-semibold text-white">
              Quick Revision Check
            </h2>

            {activeSession.questions?.map((q, idx) => (
              <div key={idx} className="space-y-2">
                <label className="block text-sm font-medium text-slate-200">
                  Q{idx + 1}. {q.question}
                </label>
                <textarea
                  rows={3}
                  value={answers[idx] || ""}
                  onChange={(e) => {
                    const next = [...answers];
                    next[idx] = e.target.value;
                    setAnswers(next);
                  }}
                  placeholder="Write your answer..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            ))}

            {/* 1 Coding Challenge */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <h3 className="text-sm font-semibold text-indigo-300">
                Coding Challenge: {activeSession.codingChallenge?.title}
              </h3>
              <p className="mt-1.5 text-sm text-slate-300">
                {activeSession.codingChallenge?.description}
              </p>
              {activeSession.codingChallenge?.starterHint && (
                <p className="mt-2 text-xs text-slate-400">
                  Hint: {activeSession.codingChallenge.starterHint}
                </p>
              )}

              <textarea
                rows={6}
                value={codeSolution}
                onChange={(e) => setCodeSolution(e.target.value)}
                placeholder="// Write your solution code here..."
                className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 font-mono text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Grading..." : "Complete & Get Grade"}
            </button>
          </form>

          {/* Grade Result */}
          {activeSession.status === "completed" && activeSession.grade && (
            <section className="practice-block rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Revision Grade
                  </h2>
                  <p className="mt-1 text-sm text-emerald-100">
                    {activeSession.grade.feedback}
                  </p>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-emerald-500/40 bg-slate-950/70 px-4 py-2.5">
                  <span className="text-2xl font-extrabold text-emerald-400">
                    {activeSession.grade.letter}
                  </span>
                  <span className="text-sm text-slate-300">
                    {activeSession.grade.score}/100
                  </span>
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {activeSession.grade.strengths?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                      Strengths
                    </h3>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-200">
                      {activeSession.grade.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {activeSession.grade.improvements?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                      To Improve
                    </h3>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-200">
                      {activeSession.grade.improvements.map((imp, i) => (
                        <li key={i}>{imp}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Past Sessions */}
      {sessions.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Recent Revision Sessions
          </h2>
          <div className="mt-3 space-y-2">
            {sessions.map((s) => (
              <button
                key={s._id}
                type="button"
                onClick={() => setActiveSession(s)}
                className="flex w-full cursor-pointer flex-col gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-2.5 text-left text-sm transition hover:border-indigo-500/50 sm:flex-row sm:items-center sm:justify-between"
              >
                <span>
                  <span className="font-medium text-white">
                    {s.repo?.name || "Repo"}
                  </span>{" "}
                  <span className="text-slate-400">/ {s.folderPath}</span>
                </span>
                <span className="text-xs">
                  {s.status === "completed" ? (
                    <span className="font-semibold text-emerald-400">
                      Grade: {s.grade?.letter} ({s.grade?.score}/100)
                    </span>
                  ) : (
                    <span className="text-amber-300">Pending</span>
                  )}
                </span>
              </button>
            ))}
          </div>
          <Pagination
            pagination={pagination}
            onPageChange={setHistoryPage}
          />
        </section>
      )}
    </main>
  );
};

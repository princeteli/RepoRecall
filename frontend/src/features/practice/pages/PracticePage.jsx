import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import gsap from "gsap";
import { useRepos } from "../../repos/hooks/useRepos";
import { usePractice } from "../hooks/usePractice";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { Pagination } from "../../../shared/components/Pagination";
import { PracticeSkeleton } from "../../../shared/components/Skeleton";
import { FocusTimer } from "../components/FocusTimer";
import { DailyReminderCard } from "../components/DailyReminderCard";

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
  const [repoSearch, setRepoSearch] = useState("");
  const [historyPage, setHistoryPage] = useState(1);
  const [answers, setAnswers] = useState(["", ""]);
  const [codeSolution, setCodeSolution] = useState("");
  const [workspaceOpen, setWorkspaceOpen] = useState(false);

  const debouncedRepoSearch = useDebounce(repoSearch, 300);
  const containerRef = useRef(null);
  const workspaceRef = useRef(null);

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
    if (!activeSession || !workspaceOpen) return;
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
  }, [activeSession?._id, workspaceOpen]);

  const filteredRepos = useMemo(() => {
    const q = debouncedRepoSearch.trim().toLowerCase();
    if (!q) return repos;
    return repos.filter(
      (r) =>
        r.name?.toLowerCase().includes(q) ||
        r.language?.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q)
    );
  }, [repos, debouncedRepoSearch]);

  const selectedRepo = useMemo(
    () => repos.find((r) => r._id === selectedRepoId) || repos[0] || null,
    [repos, selectedRepoId]
  );

  // Hero card displays activeSession or latest session for the selected repo
  const heroSession = activeSession || sessions[0] || null;

  const handleStartRevision = async () => {
    if (activeSession) {
      setWorkspaceOpen(true);
      setTimeout(() => {
        workspaceRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 50);
      return;
    }
    const created = await startPractice(selectedRepoId);
    if (created) {
      setWorkspaceOpen(true);
      setTimeout(() => {
        workspaceRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }
  };

  const handleAnotherTopic = async () => {
    const created = await startPractice(selectedRepoId);
    if (created) {
      setWorkspaceOpen(true);
      setTimeout(() => {
        workspaceRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }
  };

  const handleResumeSession = (session) => {
    setActiveSession(session);
    setWorkspaceOpen(true);
    setTimeout(() => {
      workspaceRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!activeSession) return;
    submitAnswers(activeSession._id, { answers, codeSolution });
  };

  return (
    <main
      ref={containerRef}
      className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Main Column */}
        <div className="space-y-6 lg:col-span-2">
          {/* Hero: AAJ KA REVISION */}
          <section className="rounded-2xl border border-indigo-500/40 bg-linear-to-br from-indigo-950/60 via-slate-900/80 to-slate-900 p-6 shadow-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
              AAJ KA REVISION
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              {heroSession?.folderPath ||
                (selectedRepo
                  ? `${selectedRepo.name} — Next Topic`
                  : "Pick a saved repo")}
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">
              {heroSession?.repo?.name || selectedRepo?.name || "RepoRecall"} ·
              Detailed notes, 2 questions, 1 coding challenge
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={generating || !selectedRepoId}
                onClick={handleStartRevision}
                className="cursor-pointer rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {generating ? "Generating..." : "Start revision"}
              </button>
              <button
                type="button"
                disabled={generating || !selectedRepoId}
                onClick={handleAnotherTopic}
                className="cursor-pointer rounded-lg border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Another topic
              </button>
            </div>
          </section>

          {/* Choose a repo */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="text-sm font-semibold text-slate-200">
              Choose a repo
            </h2>

            <input
              type="text"
              value={repoSearch}
              onChange={(e) => setRepoSearch(e.target.value)}
              placeholder="Search saved repos..."
              className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {filteredRepos.slice(0, 5).map((r) => {
                const isSelected = r._id === selectedRepoId;
                return (
                  <button
                    key={r._id}
                    type="button"
                    onClick={() => setSelectedRepoId(r._id)}
                    className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-500/10"
                        : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                    }`}
                  >
                    <p className="truncate text-sm font-semibold text-white">
                      {r.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-400">
                      {r.language || "Repository"}
                    </p>
                  </button>
                );
              })}

              <Link
                to="/repos"
                className="flex flex-col justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/40 p-3.5 text-left transition hover:border-indigo-500/60 hover:bg-slate-900"
              >
                <p className="text-sm font-semibold text-slate-200">
                  + Save a repo
                </p>
                <p className="mt-0.5 text-xs text-slate-400">From GitHub</p>
              </Link>
            </div>
          </section>

          {/* Active Revision Workspace */}
          <div ref={workspaceRef}>
            {generating ? (
              <PracticeSkeleton />
            ) : (
              workspaceOpen &&
              activeSession && (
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

                  {/* Topics */}
                  <section className="practice-block rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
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

                  {/* Detailed Revision Notes */}
                  <section className="practice-block rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-400">
                      Detailed Revision Notes
                    </h2>
                    <div className="mt-3 space-y-3">
                      {activeSession.shortNotes?.map((note, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-sm leading-relaxed text-slate-200"
                        >
                          <span className="mr-2 font-semibold text-emerald-400">
                            {idx + 1}.
                          </span>
                          {note}
                        </div>
                      ))}
                    </div>
                  </section>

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
                      className="w-full cursor-pointer rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                      {submitting ? "Grading..." : "Complete & Get Grade"}
                    </button>
                  </form>

                  {/* Grade Result */}
                  {activeSession.status === "completed" &&
                    activeSession.grade && (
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
                                {activeSession.grade.improvements.map(
                                  (imp, i) => (
                                    <li key={i}>{imp}</li>
                                  )
                                )}
                              </ul>
                            </div>
                          )}
                        </div>
                      </section>
                    )}
                </div>
              )
            )}
          </div>

          {/* Recent sessions */}
          {sessions.length > 0 && (
            <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <h2 className="text-sm font-semibold text-slate-200">
                Recent sessions
              </h2>
              <div className="mt-3 space-y-2">
                {sessions.map((s) => (
                  <button
                    key={s._id}
                    type="button"
                    onClick={() => handleResumeSession(s)}
                    className="flex w-full cursor-pointer flex-col gap-1 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-left text-sm transition hover:border-indigo-500/50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="truncate font-medium text-slate-200">
                      {s.repo?.name ? `${s.repo.name} / ` : ""}
                      {s.folderPath}
                    </span>
                    <span className="shrink-0 text-xs font-medium">
                      {s.status === "completed" ? (
                        <span className="text-emerald-400">
                          Grade {s.grade?.letter} · {s.grade?.score}/100
                        </span>
                      ) : (
                        <span className="text-amber-300">Resume →</span>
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
        </div>

        {/* Right Sidebar: Focus Timer + Daily Reminder */}
        <aside className="space-y-5">
          <FocusTimer />
          <DailyReminderCard
            topicLabel={
              heroSession?.topics?.slice(0, 2).join(" + ") ||
              heroSession?.folderPath
            }
          />
        </aside>
      </div>
    </main>
  );
};

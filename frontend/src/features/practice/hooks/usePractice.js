import { useCallback, useContext } from "react";
import toast from "react-hot-toast";
import { PracticeContext } from "../state/practice.context";
import {
  generatePracticeApi,
  getPracticeHistoryApi,
  submitPracticeApi,
} from "../api/practice.api";

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.msg || err?.message || fallback;

export const usePractice = () => {
  const ctx = useContext(PracticeContext);
  if (!ctx) {
    throw new Error("usePractice must be used inside PracticeProvider");
  }

  const {
    sessions,
    setSessions,
    activeSession,
    setActiveSession,
    progress,
    setProgress,
    pagination,
    setPagination,
    loading,
    setLoading,
    generating,
    setGenerating,
    submitting,
    setSubmitting,
    error,
    setError,
  } = ctx;

  const fetchHistory = useCallback(
    async (params = {}) => {
      setLoading(true);
      setError(null);
      try {
        const data = await getPracticeHistoryApi(params);
        setSessions(data.sessions || []);
        if (data.pagination) {
          setPagination(data.pagination);
        }
        return data.sessions || [];
      } catch (err) {
        const msg = getErrorMessage(err, "Failed to load practice history");
        setError(msg);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, setSessions, setPagination]
  );

  const startPractice = useCallback(
    async (repoId) => {
      if (!repoId) {
        toast.error("Please select a repository first");
        return null;
      }
      setGenerating(true);
      setError(null);
      try {
        const data = await generatePracticeApi(repoId);
        setActiveSession(data.session);
        setProgress(data.progress || null);
        setSessions((prev) => [data.session, ...prev]);
        toast.success(`Revision ready: ${data.session.folderPath}`);
        return data.session;
      } catch (err) {
        const msg = getErrorMessage(err, "Failed to generate revision plan");
        setError(msg);
        toast.error(msg);
        return null;
      } finally {
        setGenerating(false);
      }
    },
    [setGenerating, setError, setActiveSession, setSessions]
  );

  const submitAnswers = useCallback(
    async (sessionId, { answers, codeSolution }) => {
      setSubmitting(true);
      setError(null);
      try {
        const data = await submitPracticeApi(sessionId, {
          answers,
          codeSolution,
        });
        setActiveSession(data.session);
        setSessions((prev) =>
          prev.map((s) => (s._id === sessionId ? data.session : s))
        );
        const daysMsg = data.schedule?.intervalDays
          ? ` — next review in ${data.schedule.intervalDays}d`
          : "";
        toast.success(
          `Graded: ${data.session.grade?.letter} (${data.session.grade?.score}/100)${daysMsg}`
        );
        return data.session;
      } catch (err) {
        const msg = getErrorMessage(err, "Failed to submit practice");
        setError(msg);
        toast.error(msg);
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [setSubmitting, setError, setActiveSession, setSessions]
  );

  return {
    sessions,
    activeSession,
    setActiveSession,
    progress,
    pagination,
    loading,
    generating,
    submitting,
    error,
    fetchHistory,
    startPractice,
    submitAnswers,
  };
};

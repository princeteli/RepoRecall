import { useCallback, useContext } from "react";
import toast from "react-hot-toast";
import { ReposContext } from "../state/repos.context";
import {
  getRepoByIdApi,
  getReposApi,
  summarizeRepoApi,
  syncReposApi,
  updateRepoApi,
} from "../api/repos.api";

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.msg || err?.message || fallback;

export const useRepos = () => {
  const ctx = useContext(ReposContext);
  if (!ctx) {
    throw new Error("useRepos must be used inside ReposProvider");
  }

  const {
    repos,
    setRepos,
    selectedRepo,
    setSelectedRepo,
    pagination,
    setPagination,
    loading,
    setLoading,
    syncing,
    setSyncing,
    summarizing,
    setSummarizing,
    saving,
    setSaving,
    fromCache,
    setFromCache,
    error,
    setError,
  } = ctx;

  const fetchRepos = useCallback(
    async (params = {}) => {
      setLoading(true);
      setError(null);
      try {
        const data = await getReposApi(params);
        setRepos(data.repos || []);
        setPagination(data.pagination);
        setFromCache(Boolean(data.cached));
        return data;
      } catch (err) {
        const msg = getErrorMessage(err, "Failed to load repositories");
        setError(msg);
        toast.error(msg);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, setRepos, setPagination, setFromCache]
  );

  const syncRepos = useCallback(
    async (currentParams = {}) => {
      setSyncing(true);
      setError(null);
      try {
        const data = await syncReposApi();
        toast.success(
          `Synced ${data.syncedCount} repos (${data.upsertedCount} new)`
        );
        await fetchRepos(currentParams);
        return data;
      } catch (err) {
        const msg = getErrorMessage(err, "Sync failed");
        setError(msg);
        toast.error(msg);
        return null;
      } finally {
        setSyncing(false);
      }
    },
    [setSyncing, setError, fetchRepos]
  );

  const fetchRepoById = useCallback(
    async (id) => {
      setLoading(true);
      setError(null);
      try {
        const data = await getRepoByIdApi(id);
        setSelectedRepo(data.repo);
        return data.repo;
      } catch (err) {
        const msg = getErrorMessage(err, "Failed to load repository");
        setError(msg);
        toast.error(msg);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, setSelectedRepo]
  );

  const generateSummary = useCallback(
    async (id) => {
      setSummarizing(true);
      setError(null);
      try {
        const data = await summarizeRepoApi(id);
        setSelectedRepo(data.repo);
        setRepos((prev) =>
          prev.map((item) => (item._id === id ? data.repo : item))
        );
        toast.success(
          data.cached ? "Loaded cached summary" : "AI summary generated!"
        );
        return data.repo;
      } catch (err) {
        const msg = getErrorMessage(err, "Failed to generate summary");
        setError(msg);
        toast.error(msg);
        return null;
      } finally {
        setSummarizing(false);
      }
    },
    [setSummarizing, setError, setSelectedRepo]
  );

  const saveNotesAndTags = useCallback(
    async (id, { notes, tags }) => {
      setSaving(true);
      setError(null);
      try {
        const data = await updateRepoApi(id, { notes, tags });
        setSelectedRepo(data.repo);
        setRepos((prev) =>
          prev.map((item) => (item._id === id ? data.repo : item))
        );
        toast.success("Notes & tags saved");
        return data.repo;
      } catch (err) {
        const msg = getErrorMessage(err, "Failed to save notes");
        setError(msg);
        toast.error(msg);
        return null;
      } finally {
        setSaving(false);
      }
    },
    [setSaving, setError, setSelectedRepo, setRepos]
  );

  return {
    repos,
    selectedRepo,
    pagination,
    loading,
    syncing,
    summarizing,
    saving,
    fromCache,
    error,
    fetchRepos,
    syncRepos,
    fetchRepoById,
    generateSummary,
    saveNotesAndTags,
  };
};

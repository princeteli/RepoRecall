import { createContext, useState } from "react";

export const ReposContext = createContext(null);

export const ReposProvider = ({ children }) => {
  const [repos, setRepos] = useState([]);
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 9,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState(null);

  return (
    <ReposContext.Provider
      value={{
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
      }}
    >
      {children}
    </ReposContext.Provider>
  );
};

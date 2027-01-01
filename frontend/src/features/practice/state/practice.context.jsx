import { createContext, useState } from "react";

export const PracticeContext = createContext(null);

export const PracticeProvider = ({ children }) => {
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [progress, setProgress] = useState(null);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 5,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  return (
    <PracticeContext.Provider
      value={{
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
      }}
    >
      {children}
    </PracticeContext.Provider>
  );
};

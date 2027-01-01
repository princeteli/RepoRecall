import { api } from "../../../shared/api/axios";

export const getPracticeHistoryApi = async (params) => {
  const { data } = await api.get("/practice", { params });
  return data;
};

export const generatePracticeApi = async (repoId) => {
  const { data } = await api.post(`/practice/${repoId}/generate`);
  return data;
};

export const submitPracticeApi = async (sessionId, payload) => {
  const { data } = await api.post(`/practice/${sessionId}/submit`, payload);
  return data;
};

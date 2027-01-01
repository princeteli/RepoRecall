import { api } from "../../../shared/api/axios";

export const syncReposApi = async () => {
  const { data } = await api.post("/repos/sync");
  return data;
};

export const getReposApi = async (params) => {
  const { data } = await api.get("/repos", { params });
  return data;
};

export const getRepoByIdApi = async (id) => {
  const { data } = await api.get(`/repos/${id}`);
  return data;
};

export const summarizeRepoApi = async (id) => {
  const { data } = await api.post(`/repos/${id}/summary`);
  return data;
};

export const updateRepoApi = async (id, payload) => {
  const { data } = await api.patch(`/repos/${id}`, payload);
  return data;
};

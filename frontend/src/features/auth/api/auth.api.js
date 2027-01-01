import { api, API_BASE_URL } from "../../../shared/api/axios";

export const loginApi = async (credentials) => {
  const { data } = await api.post("/users/login", credentials);
  return data;
};

export const registerApi = async (payload) => {
  const { data } = await api.post("/users/register", payload);
  return data;
};

export const logoutApi = async () => {
  const { data } = await api.post("/users/logout");
  return data;
};

export const getMeApi = async () => {
  const { data } = await api.get("/users/me");
  return data;
};

export const updateAvatarApi = async (avatar) => {
  const { data } = await api.patch("/users/avatar", { avatar });
  return data;
};

export const getGithubLoginUrl = () => `${API_BASE_URL}/users/github`;

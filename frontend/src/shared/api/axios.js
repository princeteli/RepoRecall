import axios from "axios";

const envApiUrl = import.meta.env.VITE_API_URL;
const isLocalhostUrl =
  envApiUrl?.includes("localhost") || envApiUrl?.includes("127.0.0.1");

const API_BASE_URL =
  import.meta.env.PROD && (!envApiUrl || isLocalhostUrl)
    ? "/api"
    : envApiUrl || "http://localhost:5000/api";

const getCookie = (name) => {
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=")[1]) : "";
};

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const method = config.method?.toLowerCase();
  if (method && ["post", "put", "patch", "delete"].includes(method)) {
    const csrfToken = getCookie("csrf_token");
    if (csrfToken) {
      config.headers["X-CSRF-Token"] = csrfToken;
    }
  }
  return config;
});

export { API_BASE_URL };

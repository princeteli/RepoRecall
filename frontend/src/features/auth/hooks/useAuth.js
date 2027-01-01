import { useCallback, useContext } from "react";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import { AuthContext } from "../state/auth.context";
import {
  getGithubLoginUrl,
  getMeApi,
  loginApi,
  logoutApi,
  registerApi,
  updateAvatarApi,
} from "../api/auth.api";
import { convertImageToWebp } from "../../../shared/utils/convertToWebp";

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.msg || err?.message || fallback;

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  const {
    user,
    setUser,
    loading,
    setLoading,
    error,
    setError,
    initialized,
    setInitialized,
  } = ctx;

  const navigate = useNavigate();

  const checkAuth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMeApi();
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
      setInitialized(true);
    }
  }, [setLoading, setError, setUser, setInitialized]);

  const login = async (credentials) => {
    setLoading(true);
    setError(null);
    try {
      const data = await loginApi(credentials);
      setUser(data.user);
      setInitialized(true);
      toast.success("Welcome back!");
      navigate("/repos", { replace: true });
      return true;
    } catch (err) {
      const msg = getErrorMessage(err, "Login failed");
      setError(msg);
      toast.error(msg);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    setError(null);
    try {
      const data = await registerApi(payload);
      setUser(data.user);
      setInitialized(true);
      toast.success("Account created successfully!");
      navigate("/repos", { replace: true });
      return true;
    } catch (err) {
      const msg = getErrorMessage(err, "Registration failed");
      setError(msg);
      toast.error(msg);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    setError(null);
    try {
      await logoutApi();
      setUser(null);
      toast.success("Logged out");
      navigate("/login", { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, "Logout failed");
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const loginWithGithub = () => {
    window.location.href = getGithubLoginUrl();
  };

  const updateAvatar = async (file) => {
    setLoading(true);
    setError(null);
    try {
      const { dataUrl, originalSize, webpSize } = await convertImageToWebp(
        file,
        { quality: 0.82, maxDimension: 512 }
      );
      const data = await updateAvatarApi(dataUrl);
      setUser(data.user);
      const savedPct = originalSize
        ? Math.max(0, Math.round((1 - webpSize / originalSize) * 100))
        : 0;
      toast.success(`Converted to WebP (${savedPct}% smaller) & saved!`);
      return true;
    } catch (err) {
      const msg = getErrorMessage(err, "Failed to update avatar");
      setError(msg);
      toast.error(msg);
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    user,
    loading,
    error,
    initialized,
    login,
    register,
    logout,
    checkAuth,
    loginWithGithub,
    updateAvatar,
  };
};

import { Navigate, Route, Routes } from "react-router";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { RegisterPage } from "../features/auth/pages/RegisterPage";
import { AuthCallbackPage } from "../features/auth/pages/AuthCallbackPage";
import { ProtectedRoute } from "../features/auth/components/ProtectedRoute";
import { ReposPage } from "../features/repos/pages/ReposPage";
import { RepoDetailPage } from "../features/repos/pages/RepoDetailPage";
import { SavedReposPage } from "../features/repos/pages/SavedReposPage";
import { PracticePage } from "../features/practice/pages/PracticePage";

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/repos" element={<ReposPage />} />
        <Route path="/saved" element={<SavedReposPage />} />
        <Route path="/repos/:id" element={<RepoDetailPage />} />
        <Route path="/practice" element={<PracticePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/repos" replace />} />
    </Routes>
  );
};

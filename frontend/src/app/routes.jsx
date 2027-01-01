import { Navigate, Route, Routes } from "react-router";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { RegisterPage } from "../features/auth/pages/RegisterPage";
import { AuthCallbackPage } from "../features/auth/pages/AuthCallbackPage";
import { DashboardPlaceholderPage } from "../features/auth/pages/DashboardPlaceholderPage";
import { ProtectedRoute } from "../features/auth/components/ProtectedRoute";

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/repos" element={<DashboardPlaceholderPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/repos" replace />} />
    </Routes>
  );
};

import { useEffect } from "react";
import { AppProviders } from "./providers";
import { AppRoutes } from "./routes";
import { Navbar } from "../shared/components/Navbar";
import { useAuth } from "../features/auth/hooks/useAuth";

const AppShell = () => {
  const { checkAuth } = useAuth();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <AppRoutes />
    </div>
  );
};

export default function App() {
  return (
    <AppProviders>
      <AppShell />
    </AppProviders>
  );
}

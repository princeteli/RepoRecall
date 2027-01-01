import { Link } from "react-router";
import { useAuth } from "../../features/auth/hooks/useAuth";

export const Navbar = () => {
  const { user, logout, loading } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link
          to={user ? "/repos" : "/login"}
          className="text-lg font-bold tracking-tight text-white"
        >
          Repo<span className="text-indigo-400">Recall</span>
        </Link>

        {user ? (
          <div className="flex items-center gap-4">
            <Link
              to="/repos"
              className="text-sm text-slate-300 transition hover:text-white"
            >
              Repos
            </Link>
            <Link
              to="/saved"
              className="text-sm text-slate-300 transition hover:text-white"
            >
              Saved Repos
            </Link>
            <Link
              to="/practice"
              className="text-sm text-slate-300 transition hover:text-white"
            >
              Practice
            </Link>
            <span className="hidden text-sm text-slate-400 sm:inline">
              {user.name}
            </span>
            <button
              type="button"
              onClick={logout}
              disabled={loading}
              className="cursor-pointer rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 transition hover:bg-slate-800 disabled:opacity-60"
            >
              Logout
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm text-slate-300 transition hover:text-white"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-500"
            >
              Register
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};

import { useRef, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { LazyImage } from "./LazyImage";

export const Navbar = () => {
  const { user, logout, updateAvatar, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      updateAvatar(file);
    }
    e.target.value = "";
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          to={user ? "/repos" : "/login"}
          onClick={() => setMenuOpen(false)}
          className="text-lg font-bold tracking-tight text-white"
        >
          Repo<span className="text-indigo-400">Recall</span>
        </Link>

        {user ? (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Desktop Nav */}
            <nav className="hidden items-center gap-5 md:flex">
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

              <div className="flex items-center gap-2 border-l border-slate-800 pl-4">
                <button
                  type="button"
                  title="Upload photo (auto-converted to WebP)"
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer rounded-full transition hover:ring-2 hover:ring-indigo-400"
                >
                  <LazyImage
                    src={user.avatar}
                    alt={user.name}
                    className="h-7 w-7 rounded-full border border-slate-700"
                    fallback={
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                        {user.name?.charAt(0)?.toUpperCase() || "U"}
                      </span>
                    }
                  />
                </button>
                <span className="text-sm text-slate-400">{user.name}</span>
              </div>

              <button
                type="button"
                onClick={logout}
                disabled={loading}
                className="cursor-pointer rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 transition hover:bg-slate-800 disabled:opacity-60"
              >
                Logout
              </button>
            </nav>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="cursor-pointer rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-900 md:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 fill-none stroke-current"
                strokeWidth="2"
              >
                {menuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </>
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

      {/* Mobile Dropdown Menu */}
      {user && menuOpen && (
        <div className="border-t border-slate-800 bg-slate-950 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              to="/repos"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-2 py-1.5 text-sm text-slate-200 hover:bg-slate-900"
            >
              Repos
            </Link>
            <Link
              to="/saved"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-2 py-1.5 text-sm text-slate-200 hover:bg-slate-900"
            >
              Saved Repos
            </Link>
            <Link
              to="/practice"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-2 py-1.5 text-sm text-slate-200 hover:bg-slate-900"
            >
              Practice
            </Link>

            <div className="mt-2 flex items-center justify-between border-t border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer items-center gap-2 text-sm text-slate-300"
              >
                <LazyImage
                  src={user.avatar}
                  alt={user.name}
                  className="h-7 w-7 rounded-full border border-slate-700"
                  fallback={
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                      {user.name?.charAt(0)?.toUpperCase() || "U"}
                    </span>
                  }
                />
                <span>{user.name}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
                disabled={loading}
                className="cursor-pointer rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

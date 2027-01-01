import { useAuth } from "../hooks/useAuth";

export const DashboardPlaceholderPage = () => {
  const { user } = useAuth();

  return (
    <main className="mx-auto max-w-4xl px-4 py-12">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <h1 className="text-xl font-semibold text-white">
          Logged in as {user?.name}
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Auth layer is active with httpOnly cookie + CSRF protection. Next
          features: Repos &amp; Recall.
        </p>
      </div>
    </main>
  );
};

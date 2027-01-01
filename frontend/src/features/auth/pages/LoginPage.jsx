import { useEffect, useRef } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import toast from "react-hot-toast";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useAuth } from "../hooks/useAuth";
import { AuthForm } from "../components/AuthForm";
import { GithubLoginButton } from "../components/GithubLoginButton";

gsap.registerPlugin(ScrollTrigger);

export const LoginPage = () => {
  const { user, login, loginWithGithub, loading, error } = useAuth();
  const [searchParams] = useSearchParams();
  const containerRef = useRef(null);

  useEffect(() => {
    const oauthError = searchParams.get("error");
    if (oauthError) {
      toast.error(oauthError);
    }
  }, [searchParams]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".auth-card", {
        y: 24,
        opacity: 0,
        duration: 0.6,
        ease: "power3.out",
      });

      gsap.from(".auth-highlight", {
        y: 20,
        opacity: 0,
        duration: 0.5,
        stagger: 0.12,
        scrollTrigger: {
          trigger: ".auth-highlights",
          start: "top 85%",
          once: true,
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  if (user) {
    return <Navigate to="/repos" replace />;
  }

  return (
    <main ref={containerRef} className="mx-auto max-w-md px-4 py-14">
      <div className="auth-card rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
        <h1 className="text-2xl font-bold text-white">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-400">
          Sign in to access your synced GitHub repositories and AI recall.
        </p>

        <div className="mt-6">
          <GithubLoginButton onClick={loginWithGithub} disabled={loading} />
        </div>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-800" />
          <span className="text-xs uppercase tracking-wider text-slate-500">
            or email
          </span>
          <div className="h-px flex-1 bg-slate-800" />
        </div>

        <AuthForm mode="login" onSubmit={login} loading={loading} error={error} />

        <p className="mt-5 text-center text-sm text-slate-400">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="text-indigo-400 hover:underline">
            Register
          </Link>
        </p>
      </div>

      <section className="auth-highlights mt-10 grid gap-3 text-xs text-slate-400">
        <div className="auth-highlight rounded-xl border border-slate-800/80 bg-slate-900/40 p-3.5">
          <span className="font-semibold text-slate-200">Sync Repos:</span>{" "}
          Import your public GitHub repositories in one click.
        </div>
        <div className="auth-highlight rounded-xl border border-slate-800/80 bg-slate-900/40 p-3.5">
          <span className="font-semibold text-slate-200">AI Recall:</span> Ask
          natural questions across summaries, notes, and tags.
        </div>
      </section>
    </main>
  );
};

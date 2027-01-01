import { useEffect, useRef } from "react";
import { Link, Navigate } from "react-router";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useAuth } from "../hooks/useAuth";
import { AuthForm } from "../components/AuthForm";
import { GithubLoginButton } from "../components/GithubLoginButton";

gsap.registerPlugin(ScrollTrigger);

export const RegisterPage = () => {
  const { user, register, loginWithGithub, loading, error } = useAuth();
  const containerRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".auth-card", {
        y: 24,
        opacity: 0,
        duration: 0.6,
        ease: "power3.out",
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
        <h1 className="text-2xl font-bold text-white">Create your account</h1>
        <p className="mt-1 text-sm text-slate-400">
          Start organizing and recalling your GitHub projects.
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

        <AuthForm
          mode="register"
          onSubmit={register}
          loading={loading}
          error={error}
        />

        <p className="mt-5 text-center text-sm text-slate-400">
          Already have an account?{" "}
          <Link to="/login" className="text-indigo-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
};

import { useEffect } from "react";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import { useAuth } from "../hooks/useAuth";

export const AuthCallbackPage = () => {
  const { checkAuth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const verify = async () => {
      const user = await checkAuth();
      if (user) {
        toast.success(`Signed in as ${user.name}`);
        navigate("/repos", { replace: true });
      } else {
        toast.error("GitHub authentication failed");
        navigate("/login", { replace: true });
      }
    };
    verify();
  }, [checkAuth, navigate]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center text-slate-300">
      Completing GitHub sign in...
    </div>
  );
};

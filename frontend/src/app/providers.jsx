import { BrowserRouter } from "react-router";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "../features/auth/state/auth.context";
import { ReposProvider } from "../features/repos/state/repos.context";
import { PracticeProvider } from "../features/practice/state/practice.context";

export const AppProviders = ({ children }) => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ReposProvider>
          <PracticeProvider>
            {children}
            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  background: "#0f172a",
                  color: "#f1f5f9",
                  border: "1px solid #334155",
                },
              }}
            />
          </PracticeProvider>
        </ReposProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

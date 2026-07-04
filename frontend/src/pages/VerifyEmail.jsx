import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { verifyEmail } from "../services/authService";
import { useTheme } from "../context/ThemeContext";

function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const { theme } = useTheme();

  const [status, setStatus] = useState("loading"); // loading | success | error
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("No verification token found in the link.");
      return;
    }
    verifyEmail(token)
      .then((data) => {
        setStatus("success");
        setMessage(data.message || "Email verified successfully!");
      })
      .catch((err) => {
        setStatus("error");
        setMessage(err.message || "Verification failed. The link may be invalid or expired.");
      });
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <div className="w-full max-w-md rounded-2xl p-8 shadow-2xl text-center
        bg-white dark:bg-white/[0.04]
        border border-slate-200 dark:border-white/[0.08]">

        <div className="w-10 h-10 bg-brand-600 rounded-xl flex items-center justify-center text-white font-bold text-sm mx-auto mb-6">
          SC
        </div>

        {status === "loading" && (
          <>
            <div className="w-10 h-10 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm text-slate-500 dark:text-slate-400">Verifying your email...</p>
          </>
        )}

        {status === "success" && (
          <>
            <p className="text-4xl mb-3">✅</p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Email Verified!</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{message}</p>
            <Link to="/login" className="btn-primary inline-block px-6">Go to Login</Link>
          </>
        )}

        {status === "error" && (
          <>
            <p className="text-4xl mb-3">⚠️</p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Verification Failed</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{message}</p>
            <Link to="/login" className="btn-secondary inline-block px-6">Back to Login</Link>
          </>
        )}
      </div>
    </div>
  );
}

export default VerifyEmail;